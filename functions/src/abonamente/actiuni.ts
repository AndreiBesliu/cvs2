import { createHash, randomUUID } from 'node:crypto';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { abonamentExistent, CALE_CATALOG, catalogDin, type Catalog, type Nivel, type Perioada, type Reducere } from '../../../shared/abonamente.ts';
import {
  cerereAbonamenteDin, combinaPasi, pasiDePastrat, pasiDin, pregatesteCatalog, stabil, stareSincronizare, VERSIUNI_ARATATE,
  type PasStripe, type RaspunsCatalog, type RaspunsLasaDiferenta, type RaspunsReducereCont, type RaspunsScrieCatalog, type StareSincronizare, type VersiuneCatalog,
} from '../../../shared/abonamenteCatalog.ts';
import {
  COLECTIE_OBIECTE_STRIPE, cerutCuPreluare, diferente, obiectStripeTinut, preluare, type MotivPreluare, type ObiectStripe, type PretPreluat,
} from '../../../shared/abonamenteDiferente.ts';
import { COLECTIE_CONTURI } from '../../../shared/conturiPlan.ts';
import { scrieAudit } from '../audit.ts';
import { abonamentDinDocument } from '../conturi/drept.ts';
import { logServerError } from '../erori/jurnal.ts';
import { drepturiIn } from '../personal/drepturi.ts';
import { reducereCont, type PortStripeReducereCont } from './reducereCont.ts';

/**
 * Catalogul abonamentelor (ADR 0400 §G): citit și scris din admin, de owner și de cine are `abonamente.administreaza`
 * (Q11 b), pe versiunea văzută, cu auditul și istoricul în aceeași tranzacție. Pașii din Stripe se fac înaintea scrierii,
 * prin `PortStripe`, cu chei de idempotență din conținutul pasului (aceeași cerere refolosește obiectul făcut, una schimbată
 * nu se ciocnește cu ea). O cădere la jumătate scrie catalogul cu id-urile obținute până atunci, iar pașii rămași se țin în
 * `abonamente/sincronizare` și se refac la scrierea următoare (§G 19). Fără port (fără cheie, sau pe live până la CAEN,
 * Q5 a), pașii se țin la fel, deci nimic nu se pierde.
 *
 * Două salvări deodată: înaintea pașilor din Stripe, salvarea își face o rezervare (în aceeași tranzacție cu versiunea
 * verificată), iar alta, cât rezervarea e în termen, e oprită. O rezervare trecută de termen (funcția a murit în Stripe) o
 * duce la capăt salvarea următoare, cu aceleași chei, deci cu obiectele făcute deja. Cheile pașilor care fac un obiect nou
 * (produsul, prețul, reducerea) poartă și generația locului: un nivel sau o reducere scoase și puse la loc primesc obiecte
 * noi, nu pe cele arhivate sau oprite, iar un răspuns pierdut (fără obiect trecut în catalog) refolosește obiectul făcut.
 */

/** Ce face serverul în Stripe; cel adevărat cheamă API-ul, probele au unul fals. */
export interface PortStripe extends PortStripeReducereCont {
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

/** Cât ține o rezervare: peste limita funcției (60 s), deci una vie nu e preluată. */
export const TERMEN_REZERVARE_MS = 5 * 60_000;

/** Câte obiecte s-au trecut în catalog pe fiecare loc (`produs:<nivel>`, `pret:<nivel>:<perioada>`, `reducere:<id>`). */
type Generatii = Readonly<Record<string, number>>;

/** O salvare în lucru în Stripe: destul cât s-o ducă la capăt alta, dacă funcția moare. */
type Rezervare = {
  readonly token: string; readonly pana: number; readonly cine: string; readonly rol: string | null;
  readonly catalog: Catalog; readonly inainte: Catalog | null; readonly pasi: readonly PasStripe[];
  readonly confirmari: unknown; readonly generatii: Generatii;
  /** Prețul din Stripe luat în catalog („Ia-l în catalog”, felia 29.A↑f-8), spus în audit; altfel null. */
  readonly preluat: string | null;
};

function generatiiDin(x: unknown): Record<string, number> {
  const r: Record<string, number> = {};
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return r;
  for (const [k, v] of Object.entries(x)) if (typeof v === 'number' && Number.isInteger(v) && v >= 0) r[k] = v;
  return r;
}

function rezervareDin(x: unknown): Rezervare | null {
  if (typeof x !== 'object' || x === null) return null;
  const o = x as Record<string, unknown>;
  const pana = o['pana'];
  const catalog = catalogDin(o['catalog']);
  if (typeof o['token'] !== 'string' || !(pana instanceof Timestamp) || catalog === null) return null;
  return {
    token: o['token'], pana: pana.toMillis(), cine: String(o['cine'] ?? ''), rol: typeof o['rol'] === 'string' ? o['rol'] : null, catalog,
    inainte: o['inainte'] === null ? null : catalogDin(o['inainte']), pasi: pasiDin(o['pasi']), confirmari: o['confirmari'] ?? [],
    generatii: generatiiDin(o['generatii']), preluat: typeof o['preluat'] === 'string' ? o['preluat'] : null,
  };
}

const rezervareScrisa = (r: Rezervare) => ({ ...r, pana: Timestamp.fromMillis(r.pana) });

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
      generatii: generatiiDin(s.get('generatii')),
      rezervata: s.get('rezervare') !== undefined,
    };
  });
}

/** Ce trimite pasul în Stripe: cheia lui de idempotență vine din asta, deci o cerere schimbată are altă cheie. */
/** Locul obiectului făcut de un pas (produsul, prețul, reducerea); `null` pentru pașii care nu fac un obiect nou. */
function locPas(p: PasStripe): string | null {
  switch (p.fel) {
    case 'produs': return `produs:${p.nivel}`;
    case 'pret': return `pret:${p.nivel}:${p.perioada}`;
    case 'reducere': return `reducere:${p.reducere}`;
    default: return null;
  }
}

function continutPas(
  p: PasStripe, niveluri: ReadonlyMap<string, Nivel>, reduceri: ReadonlyMap<string, Reducere>, versiune: number, generatii: Generatii,
): unknown {
  // Generația locului: un obiect trecut deja în catalog (apoi scos) nu se refolosește; unul cu răspunsul pierdut, da.
  const loc = locPas(p);
  const g = loc === null ? 0 : generatii[loc] ?? 0;
  switch (p.fel) {
    case 'produs': {
      const n = niveluri.get(p.nivel)!;
      return { p, nume: n.nume, descriere: n.descriere, g };
    }
    case 'pret':
      return { p, produs: niveluri.get(p.nivel)!.stripeProdus, g };
    case 'reducere': {
      const r = reduceri.get(p.reducere)!;
      const { activa: _a, stripeCupon: _c, stripeCod: _d, ...conditii } = r;
      return { p, conditii, produse: r.niveluri.map((id) => niveluri.get(id)?.stripeProdus ?? null), g };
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

type Facut = { readonly catalog: Catalog; readonly facuti: number; readonly eroare: unknown; readonly generatii: Generatii };

/** Pașii, în ordine, cu id-urile Stripe puse în catalog; la o cădere, catalogul cu id-urile de până atunci. */
async function faInStripe(stripe: PortStripe, catalog: Catalog, pasi: readonly PasStripe[], generatiiInainte: Generatii): Promise<Facut> {
  const generatii: Record<string, number> = { ...generatiiInainte };
  const niveluri = new Map(catalog.niveluri.map((n) => [n.id, n]));
  const reduceri = new Map(catalog.reduceri.map((r) => [r.id, r]));
  const gata = (): Catalog => ({
    ...catalog, niveluri: catalog.niveluri.map((n) => niveluri.get(n.id)!), reduceri: catalog.reduceri.map((r) => reduceri.get(r.id)!),
  });
  for (const [i, p] of pasi.entries()) {
    const cheie = cheiePas(continutPas(p, niveluri, reduceri, catalog.versiune, generatiiInainte));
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
      return { catalog: gata(), facuti: i, eroare: e, generatii };
    }
    const loc = locPas(p);
    if (loc !== null) generatii[loc] = (generatii[loc] ?? 0) + 1;
  }
  return { catalog: gata(), facuti: pasi.length, eroare: null, generatii };
}

const EROARE_STRIPE = 'Stripe n-a dus toți pașii; catalogul e salvat cu ce s-a făcut, iar restul se reia la salvarea următoare';

/**
 * Pașii din Stripe ai unei rezervări, apoi catalogul, pașii rămași, istoricul și auditul, într-o tranzacție care cere ca
 * rezervarea să fie încă a ei (altfel a dus-o la capăt alta, după termen).
 */
async function duceLaCapat(db: Firestore, r: Rezervare, stripe: PortStripe | null, acum: Date, preluata: string | null): Promise<RaspunsScrieCatalog> {
  const f: Facut = stripe ? await faInStripe(stripe, r.catalog, r.pasi, r.generatii) : { catalog: r.catalog, facuti: 0, eroare: null, generatii: r.generatii };
  const catalog = f.catalog;
  const ramasi = pasiDePastrat(r.pasi.slice(f.facuti));
  const stare = stareSincronizare(catalog, ramasi);
  const eroare = f.eroare === null ? null : EROARE_STRIPE;
  if (f.eroare !== null) await logServerError('callable:administreazaAbonamentele', f.eroare, { uid: r.cine, pas: f.facuti, pasi: r.pasi.length }, db, acum);
  return db.runTransaction(async (tx) => {
    const s = await tx.get(refSincronizare(db));
    if (rezervareDin(s.get('rezervare'))?.token !== r.token) {
      throw new HttpsError('aborted', 'salvarea a durat prea mult și a dus-o la capăt alta; reîncarcă catalogul');
    }
    const cand = Timestamp.fromDate(acum);
    tx.set(refCatalog(db), catalog);
    tx.set(refSincronizare(db), { ramasi, eroare, cand, versiune: catalog.versiune, generatii: f.generatii });
    tx.create(refCatalog(db).collection('istoric').doc(String(catalog.versiune)), { catalog, cand, cine: r.cine, stripe: stare, ramasi: ramasi.length });
    scrieAudit(tx, db, {
      cand, cine: r.cine, rol: r.rol, actiune: 'abonamente.catalog', tinta: `${CALE_CATALOG.colectie}/${CALE_CATALOG.id}`,
      inainte: r.inainte,
      dupa: { catalog, confirmari: r.confirmari, pasi: r.pasi.length, facuti: f.facuti, stripe: stare, ...(preluata ? { dusaDe: preluata } : {}),
        ...(r.preluat !== null ? { preluat: r.preluat } : {}) },
    });
    const rasp = { ok: true, schimbat: true, catalog, stripe: stare } as const;
    return eroare === null ? rasp : { ...rasp, eroare };
  });
}

const IN_LUCRU = 'altă salvare a catalogului e în lucru în Stripe; încearcă din nou peste un minut';

/** O rezervare trecută de termen (funcția a murit): o preia și o duce la capăt, cu aceleași chei. */
async function preiaRezervarea(db: Firestore, uid: string, stripe: PortStripe | null, acum: Date): Promise<void> {
  const r = await db.runTransaction(async (tx) => {
    const s = await tx.get(refSincronizare(db));
    if (s.get('rezervare') === undefined) return null;
    const v = rezervareDin(s.get('rezervare'));
    if (v === null) {
      // O rezervare de necitit nu se poate duce la capăt: se scoate, iar catalogul rămâne cel din bază.
      tx.update(refSincronizare(db), { rezervare: FieldValue.delete() });
      return null;
    }
    if (v.pana > acum.getTime()) throw new HttpsError('aborted', IN_LUCRU);
    const noua: Rezervare = { ...v, token: randomUUID(), pana: acum.getTime() + TERMEN_REZERVARE_MS };
    tx.update(refSincronizare(db), { rezervare: rezervareScrisa(noua) });
    return noua;
  });
  if (r !== null) await duceLaCapat(db, r, stripe, acum, uid);
}

/** Doar pentru probe: un loc în care o altă salvare poate trece între citire și rezervare (cursa pe care o oprește aceasta). */
export type CarligeProba = { readonly inainteDeRezervare?: () => Promise<void> };

async function scrie(
  db: Firestore, uid: string, cerut: Catalog, vazuta: number, confirmat: boolean, stripe: PortStripe | null, acum: Date,
  proba: CarligeProba, preluate: readonly PretPreluat[] = [],
): Promise<RaspunsScrieCatalog> {
  let inceput = await cerePermisiunea(db, uid);
  if (inceput.rezervata) {
    await preiaRezervarea(db, uid, stripe, acum);
    inceput = await cerePermisiunea(db, uid);
  }
  const versiune = inceput.catalog?.versiune ?? 0;
  if (inceput.existent && inceput.catalog === null) throw new HttpsError('failed-precondition', 'catalogul din bază e stricat; vezi jurnalul');
  if (vazuta !== versiune) throw new HttpsError('aborted', 'catalogul s-a schimbat de când l-ai deschis; reîncarcă-l');
  const abonati = await numaraAbonati(db, inceput.catalog);
  const p = pregatesteCatalog(inceput.catalog, cerut, abonati, confirmat, preluate);
  if (p.fel === 'confirma') return { ok: false, confirmari: p.confirmari };
  if (p.fel === 'refuz') {
    throw new HttpsError('invalid-argument', p.motiv === 'catalog' ? `catalogul: ${p.probleme.join(', ')}` : `nivelul „${p.nivel}” are abonați: ascunde-l, nu-l șterge`);
  }
  const pasi = combinaPasi(inceput.ramasi, p.pasi);
  // Același catalog nu face o versiune nouă; doar reluarea pașilor rămași, când există portul.
  if (inceput.catalog !== null && stabil({ ...p.catalog, versiune }) === stabil(inceput.catalog) && (stripe === null || pasi.length === 0)) {
    return { ok: true, schimbat: false, catalog: inceput.catalog, stripe: stareSincronizare(inceput.catalog, inceput.ramasi) };
  }
  const rez: Rezervare = {
    token: randomUUID(), pana: acum.getTime() + TERMEN_REZERVARE_MS, cine: uid, rol: inceput.rol,
    catalog: p.catalog, inainte: inceput.catalog, pasi, confirmari: p.confirmari, generatii: inceput.generatii,
    preluat: preluate[0]?.pret ?? null,
  };
  await proba.inainteDeRezervare?.();
  // Rezervarea, cu versiunea neschimbată de la citire și fără alta în lucru: altfel, altă salvare a trecut între timp.
  await db.runTransaction(async (tx) => {
    const k = await tx.get(refCatalog(db));
    const s = await tx.get(refSincronizare(db));
    if (s.get('rezervare') !== undefined) throw new HttpsError('aborted', IN_LUCRU);
    const acum2 = k.exists ? catalogDin(k.data())?.versiune ?? -1 : 0;
    if (acum2 !== versiune) throw new HttpsError('aborted', 'catalogul s-a schimbat între timp; reîncarcă-l');
    tx.set(refSincronizare(db), { rezervare: rezervareScrisa(rez) }, { merge: true });
  });
  return duceLaCapat(db, rez, stripe, acum, null);
}

const STARI_SINCRONIZARE: readonly StareSincronizare[] = ['sincronizat', 'de-reluat', 'fara-stripe'];

/** Ultimele versiuni publicate, după numărul lor (nu după ceas), cele stricate sărite. */
async function istoricul(db: Firestore): Promise<VersiuneCatalog[]> {
  const q = await refCatalog(db).collection('istoric').orderBy('catalog.versiune', 'desc').limit(VERSIUNI_ARATATE).get();
  return q.docs.flatMap((d): VersiuneCatalog[] => {
    const v: unknown = d.get('catalog.versiune');
    const cand: unknown = d.get('cand');
    const cine: unknown = d.get('cine');
    const stripe: unknown = d.get('stripe');
    const ramasi: unknown = d.get('ramasi');
    if (typeof v !== 'number' || !(cand instanceof Timestamp) || typeof cine !== 'string') return [];
    return [{
      versiune: v, cand: cand.toMillis(), cine,
      stripe: (STARI_SINCRONIZARE as readonly unknown[]).includes(stripe) ? stripe as StareSincronizare : 'fara-stripe',
      ramasi: typeof ramasi === 'number' ? ramasi : 0,
    }];
  });
}

/** Câte copii de obiecte Stripe se citesc pentru diferențe (catalogul are câteva niveluri și reduceri: zeci, nu sute). */
const PLAFON_OBIECTE = 500;

/** Copiile ținute de webhook (§G 23), cele mai noi întâi; o formă stricată se sare. */
async function obiecteleStripe(db: Firestore): Promise<ObiectStripe[]> {
  const q = await db.collection(COLECTIE_OBIECTE_STRIPE).orderBy('la', 'desc').limit(PLAFON_OBIECTE).get();
  return q.docs.map((d) => obiectStripeTinut(d.id, d.data())).filter((o): o is ObiectStripe => o !== null);
}

/** „Lasă” (§G 23, felia 29.A↑f-7): copia rămâne, marcată; o schimbare nouă a obiectului în Stripe o arată din nou. */
async function lasaDiferenta(db: Firestore, uid: string, id: string, acum: Date): Promise<RaspunsLasaDiferenta> {
  const ref = db.collection(COLECTIE_OBIECTE_STRIPE).doc(id);
  return db.runTransaction(async (tx) => {
    const eu = await drepturiIn(tx, db, uid);
    if (!eu.permisiuni.has('abonamente.administreaza')) throw new HttpsError('permission-denied', 'rolul tău nu administrează abonamentele');
    const o = await tx.get(ref);
    if (!o.exists) return { ok: true, lasat: false } as const;
    tx.update(ref, { lasat: true });
    scrieAudit(tx, db, {
      cand: Timestamp.fromDate(acum), cine: uid, rol: eu.rol, actiune: 'abonamente.lasa-diferenta', tinta: `${COLECTIE_OBIECTE_STRIPE}/${id}`,
      inainte: null, dupa: { fel: o.get('fel') ?? null, la: o.get('la') ?? null },
    });
    return { ok: true, lasat: true } as const;
  });
}

const MOTIVE_PRELUARE: Readonly<Record<MotivPreluare, string>> = {
  fel: 'doar un preț făcut în Stripe pe un nivel se poate lua în catalog',
  interval: 'prețul nu e lunar sau anual',
  moneda: 'prețul nu e în euro',
  suma: 'suma prețului e în afara marginilor catalogului',
  nivel: 'nivelul prețului nu mai e în catalog',
};

/**
 * „Ia-l în catalog” (§G 23, felia 29.A↑f-8): un preț făcut de mână în Stripe, pe produsul unui nivel, devine prețul nivelului
 * pe perioada lui. Trece prin scrierea catalogului (versiunea văzută, rezervarea, istoricul, auditul), cu prețul luat dat
 * pregătirii: prețul de până acum se arhivează în Stripe, fără un preț nou. Diferența se judecă din nou pe server, pe copia
 * ținută și pe catalogul din bază; una lăsată sau care nu mai e diferență se refuză.
 */
async function iaDiferenta(
  db: Firestore, uid: string, id: string, vazuta: number, stripe: PortStripe | null, acum: Date, proba: CarligeProba,
): Promise<RaspunsScrieCatalog> {
  const r = await cerePermisiunea(db, uid);
  if ((r.catalog?.versiune ?? 0) !== vazuta) throw new HttpsError('aborted', 'catalogul s-a schimbat de când l-ai deschis; reîncarcă-l');
  const d = await db.collection(COLECTIE_OBIECTE_STRIPE).doc(id).get();
  const copie = d.exists ? obiectStripeTinut(id, d.data()) : null;
  const dif = copie === null ? undefined : diferente(r.catalog, [copie])[0];
  if (dif === undefined || r.catalog === null) throw new HttpsError('failed-precondition', 'obiectul nu mai e o diferență față de catalog; reîncarcă');
  const p = preluare(r.catalog, dif);
  if (p.fel === 'refuz') throw new HttpsError('failed-precondition', MOTIVE_PRELUARE[p.motiv]);
  return scrie(db, uid, cerutCuPreluare(r.catalog, p), vazuta, false, stripe, acum, proba, [p]);
}

/**
 * Callable-ul `administreazaAbonamentele`: `{ actiune: 'citeste' }`, `{ actiune: 'scrie', catalog, vazuta, confirmat }`,
 * `{ actiune: 'reducere-cont', cont, reducere }` (felia 29.A↑f-6), `{ actiune: 'lasa-diferenta', id }` (felia 29.A↑f-7) sau
 * `{ actiune: 'ia-diferenta', id, vazuta }` (felia 29.A↑f-8).
 */
export async function trateazaAbonamentele(
  db: Firestore, uid: string | null, data: unknown, acum: Date = new Date(), stripe: PortStripe | null = null, proba: CarligeProba = {},
): Promise<RaspunsCatalog | RaspunsScrieCatalog | RaspunsReducereCont | RaspunsLasaDiferenta> {
  if (!uid) throw new HttpsError('unauthenticated', 'intră în cont');
  const c = cerereAbonamenteDin(data);
  if (!c) throw new HttpsError('invalid-argument', 'cererea');
  try {
    if (c.actiune === 'citeste') {
      const r = await cerePermisiunea(db, uid);
      // O salvare în lucru (sau oprită) în Stripe: catalogul din bază nu spune încă tot ce e acolo.
      const stare = r.rezervata ? 'de-reluat' : stareSincronizare(r.catalog, r.ramasi);
      const raspuns = {
        ok: true, catalog: r.catalog, abonati: await numaraAbonati(db, r.catalog), stripe: stare, istoric: await istoricul(db),
        diferente: diferente(r.catalog, await obiecteleStripe(db)),
      } as const;
      return r.eroare === null ? raspuns : { ...raspuns, eroare: r.eroare };
    }
    if (c.actiune === 'reducere-cont') return await reducereCont(db, uid, c.cont, c.reducere, stripe, acum);
    if (c.actiune === 'lasa-diferenta') return await lasaDiferenta(db, uid, c.id, acum);
    if (c.actiune === 'ia-diferenta') return await iaDiferenta(db, uid, c.id, c.vazuta, stripe, acum, proba);
    return await scrie(db, uid, c.catalog, c.vazuta, c.confirmat, stripe, acum, proba);
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    await logServerError('callable:administreazaAbonamentele', e, { uid, actiune: c.actiune }, db, acum);
    throw new HttpsError('internal', 'acțiunea n-a reușit; eroarea e în jurnal');
  }
}
