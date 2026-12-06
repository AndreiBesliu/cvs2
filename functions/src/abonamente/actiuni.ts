import { createHash } from 'node:crypto';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { abonamentExistent, CALE_CATALOG, catalogDin, type Catalog, type Nivel, type Perioada, type Reducere } from '../../../shared/abonamente.ts';
import {
  cerereAbonamenteDin, combinaPasi, pasiDePastrat, pasiDin, pregatesteCatalog, stabil, stareSincronizare,
  type PasStripe, type RaspunsCatalog, type RaspunsScrieCatalog,
} from '../../../shared/abonamenteCatalog.ts';
import { COLECTIE_CONTURI } from '../../../shared/conturiPlan.ts';
import { scrieAudit } from '../audit.ts';
import { abonamentDinDocument } from '../conturi/drept.ts';
import { logServerError } from '../erori/jurnal.ts';
import { drepturiIn } from '../personal/drepturi.ts';

/**
 * Catalogul abonamentelor (ADR 0400 §G): citit și scris din admin, de owner și de cine are `abonamente.administreaza`
 * (Q11 b), pe versiunea văzută, cu auditul și istoricul în aceeași tranzacție. Pașii din Stripe se fac înaintea scrierii,
 * prin `PortStripe`, cu chei de idempotență din conținutul pasului (aceeași cerere refolosește obiectul făcut, una schimbată
 * nu se ciocnește cu ea). O cădere la jumătate scrie catalogul cu id-urile obținute până atunci, iar pașii rămași se țin în
 * `abonamente/sincronizare` și se refac la scrierea următoare (§G 19). Fără port (fără cheie, sau pe live până la CAEN,
 * Q5 a), pașii se țin la fel, deci nimic nu se pierde.
 */

/** Ce face serverul în Stripe; cel adevărat cheamă API-ul, probele au unul fals. */
export interface PortStripe {
  produs(n: Nivel, cheie: string): Promise<string>;
  produsLaZi(produs: string, n: Nivel, cheie: string): Promise<void>;
  produsArhivat(produs: string, preturi: readonly string[], cheie: string): Promise<void>;
  /** Un preț recurent în EUR, cu `lookup_key` `<nivel>_<perioada>` mutat pe el; cel vechi, arhivat. */
  pret(produs: string, nivel: string, perioada: Perioada, suma: number, vechi: string | null, cheie: string): Promise<string>;
  /** Un preț vechi rămas de arhivat după o cădere. */
  pretArhivat(pret: string, cheie: string): Promise<void>;
  /** Un cupon cu codul lui promoțional, pe produsele date (toate, dacă lista e goală); codul vechi, oprit. */
  reducere(r: Reducere, produse: readonly string[], vechiCod: string | null, cheie: string): Promise<{ readonly cupon: string; readonly cod: string }>;
  codActiv(cod: string, activ: boolean, cheie: string): Promise<void>;
}

const refCatalog = (db: Firestore) => db.collection(CALE_CATALOG.colectie).doc(CALE_CATALOG.id);
const refSincronizare = (db: Firestore) => db.collection(CALE_CATALOG.colectie).doc('sincronizare');

/**
 * Câți abonați are fiecare nivel din catalog: orice abonament care încă există în Stripe (`abonamentExistent`), chiar fără
 * drept acum, fiindcă plata lui poate reveni (§G 21).
 */
async function numaraAbonati(db: Firestore, catalog: Catalog | null): Promise<Record<string, number>> {
  const r: Record<string, number> = {};
  for (const n of catalog?.niveluri ?? []) {
    const q = await db.collection(COLECTIE_CONTURI).where('abonament.nivel', '==', n.id).select('abonament').get();
    r[n.id] = q.docs.filter((d) => {
      const a = abonamentDinDocument(d.get('abonament'));
      return a !== null && abonamentExistent(a);
    }).length;
  }
  return r;
}

async function cerePermisiunea(db: Firestore, uid: string) {
  return db.runTransaction(async (tx) => {
    const eu = await drepturiIn(tx, db, uid);
    if (!eu.permisiuni.has('abonamente.administreaza')) throw new HttpsError('permission-denied', 'rolul tău nu administrează abonamentele');
    const k = await tx.get(refCatalog(db));
    const s = await tx.get(refSincronizare(db));
    const eroare: unknown = s.get('eroare');
    return {
      rol: eu.rol, catalog: k.exists ? catalogDin(k.data()) : null, existent: k.exists,
      ramasi: pasiDin(s.get('ramasi')), eroare: typeof eroare === 'string' ? eroare : null,
    };
  });
}

/** Ce trimite pasul în Stripe: cheia lui de idempotență vine din asta, deci o cerere schimbată are altă cheie. */
function continutPas(p: PasStripe, niveluri: ReadonlyMap<string, Nivel>, reduceri: ReadonlyMap<string, Reducere>, versiune: number): unknown {
  switch (p.fel) {
    case 'produs': {
      const n = niveluri.get(p.nivel)!;
      return { p, nume: n.nume, descriere: n.descriere };
    }
    case 'pret':
      return { p, produs: niveluri.get(p.nivel)!.stripeProdus };
    case 'reducere': {
      const r = reduceri.get(p.reducere)!;
      const { activa: _a, stripeCupon: _c, stripeCod: _d, ...conditii } = r;
      return { p, conditii, produse: r.niveluri.map((id) => niveluri.get(id)?.stripeProdus ?? null) };
    }
    case 'produs-la-zi': {
      // O actualizare se poate repeta fără rău; versiunea o deosebește de una identică de mai demult (A → B → A).
      const n = niveluri.get(p.nivel)!;
      return { p, produs: n.stripeProdus, nume: n.nume, descriere: n.descriere, vizibil: n.vizibil, versiune };
    }
    default:
      return { p, versiune };
  }
}

const cheiePas = (continut: unknown) => `cncvs2-${createHash('sha256').update(stabil(continut)).digest('hex').slice(0, 40)}`;

type Facut = { readonly catalog: Catalog; readonly facuti: number; readonly eroare: unknown };

/** Pașii, în ordine, cu id-urile Stripe puse în catalog; la o cădere, catalogul cu id-urile de până atunci. */
async function faInStripe(stripe: PortStripe, catalog: Catalog, pasi: readonly PasStripe[]): Promise<Facut> {
  const niveluri = new Map(catalog.niveluri.map((n) => [n.id, n]));
  const reduceri = new Map(catalog.reduceri.map((r) => [r.id, r]));
  const gata = (): Catalog => ({
    ...catalog, niveluri: catalog.niveluri.map((n) => niveluri.get(n.id)!), reduceri: catalog.reduceri.map((r) => reduceri.get(r.id)!),
  });
  for (const [i, p] of pasi.entries()) {
    const cheie = cheiePas(continutPas(p, niveluri, reduceri, catalog.versiune));
    try {
      switch (p.fel) {
        case 'produs': {
          const n = niveluri.get(p.nivel)!;
          niveluri.set(n.id, { ...n, stripeProdus: await stripe.produs(n, cheie) });
          break;
        }
        case 'produs-la-zi': {
          const n = niveluri.get(p.nivel)!;
          await stripe.produsLaZi(n.stripeProdus!, n, cheie);
          break;
        }
        case 'produs-arhivat':
          await stripe.produsArhivat(p.produs, p.preturi, cheie);
          break;
        case 'pret': {
          const n = niveluri.get(p.nivel)!;
          const id = await stripe.pret(n.stripeProdus!, n.id, p.perioada, p.suma, p.vechi, cheie);
          niveluri.set(n.id, { ...n, preturi: { ...n.preturi, [p.perioada]: { suma: p.suma, stripe: id } } });
          break;
        }
        case 'pret-arhivat':
          await stripe.pretArhivat(p.pret, cheie);
          break;
        case 'reducere': {
          const r = reduceri.get(p.reducere)!;
          const produse = r.niveluri.map((id) => niveluri.get(id)?.stripeProdus).filter((x): x is string => typeof x === 'string');
          const { cupon, cod } = await stripe.reducere(r, produse, p.vechiCod, cheie);
          reduceri.set(r.id, { ...r, stripeCupon: cupon, stripeCod: cod });
          break;
        }
        case 'cod-activ':
          await stripe.codActiv(p.cod, p.activ, cheie);
          break;
      }
    } catch (e) {
      return { catalog: gata(), facuti: i, eroare: e };
    }
  }
  return { catalog: gata(), facuti: pasi.length, eroare: null };
}

const EROARE_STRIPE = 'Stripe n-a dus toți pașii; catalogul e salvat cu ce s-a făcut, iar restul se reia la salvarea următoare';

async function scrie(
  db: Firestore, uid: string, cerut: Catalog, vazuta: number, confirmat: boolean, stripe: PortStripe | null, acum: Date,
): Promise<RaspunsScrieCatalog> {
  const inceput = await cerePermisiunea(db, uid);
  const versiune = inceput.catalog?.versiune ?? 0;
  if (inceput.existent && inceput.catalog === null) throw new HttpsError('failed-precondition', 'catalogul din bază e stricat; vezi jurnalul');
  if (vazuta !== versiune) throw new HttpsError('aborted', 'catalogul s-a schimbat de când l-ai deschis; reîncarcă-l');
  const abonati = await numaraAbonati(db, inceput.catalog);
  const p = pregatesteCatalog(inceput.catalog, cerut, abonati, confirmat);
  if (p.fel === 'confirma') return { ok: false, confirmari: p.confirmari };
  if (p.fel === 'refuz') {
    throw new HttpsError('invalid-argument', p.motiv === 'catalog' ? `catalogul: ${p.probleme.join(', ')}` : `nivelul „${p.nivel}” are abonați: ascunde-l, nu-l șterge`);
  }
  const pasi = combinaPasi(inceput.ramasi, p.pasi);
  // Același catalog nu face o versiune nouă; doar reluarea pașilor rămași, când există portul.
  if (inceput.catalog !== null && stabil({ ...p.catalog, versiune }) === stabil(inceput.catalog) && (stripe === null || pasi.length === 0)) {
    return { ok: true, schimbat: false, catalog: inceput.catalog, stripe: stareSincronizare(inceput.catalog, inceput.ramasi) };
  }
  const f: Facut = stripe ? await faInStripe(stripe, p.catalog, pasi) : { catalog: p.catalog, facuti: 0, eroare: null };
  const catalog = f.catalog;
  const ramasi = pasiDePastrat(pasi.slice(f.facuti));
  const stare = stareSincronizare(catalog, ramasi);
  const eroare = f.eroare === null ? null : EROARE_STRIPE;
  if (f.eroare !== null) await logServerError('callable:administreazaAbonamentele', f.eroare, { uid, pas: f.facuti, pasi: pasi.length }, db, acum);
  return db.runTransaction(async (tx) => {
    const k = await tx.get(refCatalog(db));
    const acum2 = k.exists ? catalogDin(k.data())?.versiune ?? -1 : 0;
    if (acum2 !== versiune) throw new HttpsError('aborted', 'catalogul s-a schimbat între timp; reîncarcă-l');
    const cand = Timestamp.fromDate(acum);
    tx.set(refCatalog(db), catalog);
    tx.set(refSincronizare(db), { ramasi, eroare, cand, versiune: catalog.versiune });
    tx.create(refCatalog(db).collection('istoric').doc(String(catalog.versiune)), { catalog, cand, cine: uid, stripe: stare, ramasi: ramasi.length });
    scrieAudit(tx, db, {
      cand, cine: uid, rol: inceput.rol, actiune: 'abonamente.catalog', tinta: `${CALE_CATALOG.colectie}/${CALE_CATALOG.id}`,
      inainte: inceput.catalog, dupa: { catalog, confirmari: p.confirmari, pasi: pasi.length, facuti: f.facuti, stripe: stare },
    });
    const r = { ok: true, schimbat: true, catalog, stripe: stare } as const;
    return eroare === null ? r : { ...r, eroare };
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
      const raspuns = { ok: true, catalog: r.catalog, abonati: await numaraAbonati(db, r.catalog), stripe: stareSincronizare(r.catalog, r.ramasi) } as const;
      return r.eroare === null ? raspuns : { ...raspuns, eroare: r.eroare };
    }
    return await scrie(db, uid, c.catalog, c.vazuta, c.confirmat, stripe, acum);
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    await logServerError('callable:administreazaAbonamentele', e, { uid, actiune: c.actiune }, db, acum);
    throw new HttpsError('internal', 'acțiunea n-a reușit; eroarea e în jurnal');
  }
}
