import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { abonamentInVigoare, CALE_CATALOG, catalogDin, type Catalog, type Nivel, type Perioada, type Reducere } from '../../../shared/abonamente.ts';
import {
  cerereAbonamenteDin, pregatesteCatalog, type PasStripe, type RaspunsCatalog, type RaspunsScrieCatalog, type StareStripe,
} from '../../../shared/abonamenteCatalog.ts';
import { COLECTIE_CONTURI } from '../../../shared/conturiPlan.ts';
import { scrieAudit } from '../audit.ts';
import { abonamentDinDocument, contextDrept } from '../conturi/drept.ts';
import { logServerError } from '../erori/jurnal.ts';
import { drepturiIn } from '../personal/drepturi.ts';

/**
 * Catalogul abonamentelor (ADR 0400 §G): citit și scris din admin, de owner și de cine are `abonamente.administreaza`
 * (Q11 b), pe versiunea văzută, cu auditul și istoricul în aceeași tranzacție. Pașii din Stripe se fac înaintea scrierii,
 * prin `PortStripe`, cu chei de idempotență din versiunea nouă (o reluare după o cădere refolosește obiectele făcute); fără
 * port (fără cheie, sau pe live până la CAEN, Q5 a), catalogul se scrie fără Stripe.
 */

/** Ce face serverul în Stripe; cel adevărat cheamă API-ul, probele au unul fals. */
export interface PortStripe {
  produs(n: Nivel, cheie: string): Promise<string>;
  produsLaZi(produs: string, n: Nivel, cheie: string): Promise<void>;
  produsArhivat(produs: string, preturi: readonly string[], cheie: string): Promise<void>;
  /** Un preț recurent în EUR, cu `lookup_key` `<nivel>_<perioada>` mutat pe el; cel vechi, arhivat. */
  pret(produs: string, nivel: string, perioada: Perioada, suma: number, vechi: string | null, cheie: string): Promise<string>;
  /** Un cupon cu codul lui promoțional, pe produsele date (toate, dacă lista e goală); codul vechi, oprit. */
  reducere(r: Reducere, produse: readonly string[], vechiCod: string | null, cheie: string): Promise<{ readonly cupon: string; readonly cod: string }>;
  codActiv(cod: string, activ: boolean, cheie: string): Promise<void>;
}

const refCatalog = (db: Firestore) => db.collection(CALE_CATALOG.colectie).doc(CALE_CATALOG.id);

/** Câți au un abonament în vigoare pe fiecare nivel (abonamentele de pe nivelurile din catalog). */
async function numaraAbonati(db: Firestore, catalog: Catalog | null, zileGratie: number, acum: number): Promise<Record<string, number>> {
  const r: Record<string, number> = {};
  for (const n of catalog?.niveluri ?? []) {
    const q = await db.collection(COLECTIE_CONTURI).where('abonament.nivel', '==', n.id).select('abonament').get();
    r[n.id] = q.docs.filter((d) => {
      const a = abonamentDinDocument(d.get('abonament'));
      return a !== null && abonamentInVigoare(a, zileGratie, acum);
    }).length;
  }
  return r;
}

async function cerePermisiunea(db: Firestore, uid: string) {
  return db.runTransaction(async (tx) => {
    const eu = await drepturiIn(tx, db, uid);
    if (!eu.permisiuni.has('abonamente.administreaza')) throw new HttpsError('permission-denied', 'rolul tău nu administrează abonamentele');
    const k = await tx.get(refCatalog(db));
    const ctx = await contextDrept(tx, db);
    return { rol: eu.rol, catalog: k.exists ? catalogDin(k.data()) : null, existent: k.exists, zileGratie: ctx.zileGratie };
  });
}

/** Pașii, în ordine, cu id-urile Stripe puse în catalog. */
async function faInStripe(stripe: PortStripe, catalog: Catalog, pasi: readonly PasStripe[]): Promise<Catalog> {
  const niveluri = new Map(catalog.niveluri.map((n) => [n.id, n]));
  const reduceri = new Map(catalog.reduceri.map((r) => [r.id, r]));
  const cheie = (i: number) => `cncvs2-catalog-${catalog.versiune}-${i}`;
  for (const [i, p] of pasi.entries()) {
    switch (p.fel) {
      case 'produs': {
        const n = niveluri.get(p.nivel)!;
        niveluri.set(n.id, { ...n, stripeProdus: await stripe.produs(n, cheie(i)) });
        break;
      }
      case 'produs-la-zi': {
        const n = niveluri.get(p.nivel)!;
        await stripe.produsLaZi(n.stripeProdus!, n, cheie(i));
        break;
      }
      case 'produs-arhivat':
        await stripe.produsArhivat(p.produs, p.preturi, cheie(i));
        break;
      case 'pret': {
        const n = niveluri.get(p.nivel)!;
        const id = await stripe.pret(n.stripeProdus!, n.id, p.perioada, p.suma, p.vechi, cheie(i));
        niveluri.set(n.id, { ...n, preturi: { ...n.preturi, [p.perioada]: { suma: p.suma, stripe: id } } });
        break;
      }
      case 'reducere': {
        const r = reduceri.get(p.reducere)!;
        const produse = r.niveluri.map((id) => niveluri.get(id)?.stripeProdus).filter((x): x is string => typeof x === 'string');
        const { cupon, cod } = await stripe.reducere(r, produse, p.vechiCod, cheie(i));
        reduceri.set(r.id, { ...r, stripeCupon: cupon, stripeCod: cod });
        break;
      }
      case 'cod-activ':
        await stripe.codActiv(p.cod, p.activ, cheie(i));
        break;
    }
  }
  return { ...catalog, niveluri: catalog.niveluri.map((n) => niveluri.get(n.id)!), reduceri: catalog.reduceri.map((r) => reduceri.get(r.id)!) };
}

/** JSON cu cheile în ordine: documentul citit din Firestore nu păstrează ordinea cheilor. */
function stabil(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(stabil).join(',')}]`;
  if (typeof x === 'object' && x !== null) {
    return `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${stabil((x as Record<string, unknown>)[k])}`).join(',')}}`;
  }
  return JSON.stringify(x);
}

/** Fără cheie (sau pe live până la CAEN), catalogul se scrie fără Stripe: id-urile rămân cele din bază sau null. */
const stareStripe = (stripe: PortStripe | null): StareStripe => (stripe ? 'sincronizat' : 'fara-stripe');

async function scrie(
  db: Firestore, uid: string, cerut: Catalog, vazuta: number, confirmat: boolean, stripe: PortStripe | null, acum: Date,
): Promise<RaspunsScrieCatalog> {
  const inceput = await cerePermisiunea(db, uid);
  const versiune = inceput.catalog?.versiune ?? 0;
  if (inceput.existent && inceput.catalog === null) throw new HttpsError('failed-precondition', 'catalogul din bază e stricat; vezi jurnalul');
  if (vazuta !== versiune) throw new HttpsError('aborted', 'catalogul s-a schimbat de când l-ai deschis; reîncarcă-l');
  const abonati = await numaraAbonati(db, inceput.catalog, inceput.zileGratie, acum.getTime());
  const p = pregatesteCatalog(inceput.catalog, cerut, abonati, confirmat);
  if (p.fel === 'confirma') return { ok: false, confirmari: p.confirmari };
  if (p.fel === 'refuz') {
    throw new HttpsError('invalid-argument', p.motiv === 'catalog' ? `catalogul: ${p.probleme.join(', ')}` : `nivelul „${p.nivel}” are abonați: ascunde-l, nu-l șterge`);
  }
  // Fără Stripe, pașii rămân mereu de făcut (id-urile lipsesc): o schimbare e doar una a catalogului.
  const faraPasi = stripe === null || p.pasi.length === 0;
  if (faraPasi && inceput.catalog !== null && stabil({ ...p.catalog, versiune }) === stabil(inceput.catalog)) {
    return { ok: true, schimbat: false, catalog: inceput.catalog, stripe: stareStripe(stripe) };
  }
  const catalog = stripe ? await faInStripe(stripe, p.catalog, p.pasi) : p.catalog;
  return db.runTransaction(async (tx) => {
    const k = await tx.get(refCatalog(db));
    const acum2 = k.exists ? catalogDin(k.data())?.versiune ?? -1 : 0;
    if (acum2 !== versiune) throw new HttpsError('aborted', 'catalogul s-a schimbat între timp; reîncarcă-l');
    const cand = Timestamp.fromDate(acum);
    tx.set(refCatalog(db), catalog);
    tx.create(refCatalog(db).collection('istoric').doc(String(catalog.versiune)), { catalog, cand, cine: uid, stripe: stareStripe(stripe) });
    scrieAudit(tx, db, {
      cand, cine: uid, rol: inceput.rol, actiune: 'abonamente.catalog', tinta: `${CALE_CATALOG.colectie}/${CALE_CATALOG.id}`,
      inainte: inceput.catalog, dupa: { catalog, confirmari: p.confirmari, pasi: p.pasi.length },
    });
    return { ok: true, schimbat: true, catalog, stripe: stareStripe(stripe) };
  });
}

/** Callable-ul `administreazaAbonamentele`: `{ actiune: 'citeste' }` sau `{ actiune: 'scrie', catalog, vazuta, confirmat }`. */
export async function trateazaAbonamentele(
  db: Firestore, uid: string | null, data: unknown, acum: Date = new Date(), stripe: PortStripe | null = null,
): Promise<RaspunsCatalog | RaspunsScrieCatalog> {
  if (!uid) throw new HttpsError('unauthenticated', 'intră în cont');
  const c = cerereAbonamenteDin(data);
  if (!c) throw new HttpsError('invalid-argument', 'cererea');
  try {
    if (c.actiune === 'citeste') {
      const r = await cerePermisiunea(db, uid);
      return { ok: true, catalog: r.catalog, abonati: await numaraAbonati(db, r.catalog, r.zileGratie, acum.getTime()), stripe: stareStripe(stripe) };
    }
    return await scrie(db, uid, c.catalog, c.vazuta, c.confirmat, stripe, acum);
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    await logServerError('callable:administreazaAbonamentele', e, { uid, actiune: c.actiune }, db, acum);
    throw new HttpsError('internal', 'acțiunea n-a reușit; eroarea e în jurnal');
  }
}

