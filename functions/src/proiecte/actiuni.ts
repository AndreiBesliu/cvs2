import { createHash, randomUUID } from 'node:crypto';
import { FieldValue, Timestamp, type DocumentReference, type DocumentSnapshot, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { CALE_SETARI, COLECTIE_CONTURI } from '../../../shared/conturiPlan.ts';
import {
  CALE_SINCRON_PROIECTE, cerereProiecteDin, CERERE_OCTETI, COLECTIE_CURATARE_PROIECTE, COLECTIE_FISIERE_PROIECTE, COLECTIE_PROIECTE_CONT,
  COLECTIE_URCARI_PROIECTE, marimeParte, PREFIX_STORAGE_PROIECTE, PROIECTE_IN_CONT, partiFisier, spatiuDin, URCARE_VALABILA_MS,
  URCARI_DESCHISE, URCARI_PE_ORA, PARTI_TRIMISE_MAX, VERSIUNI_IN_CONT, ZILE_COS_CONT,
  type CerereProiecte, type ConflictProiect, type FisierProiect, type ParteCeruta, type ParteTrimisa, type ProiectInCont,
  type RaspunsCos, type RaspunsDescarca, type RaspunsIncepe, type RaspunsIncheie, type RaspunsListaProiecte, type RaspunsTrimite,
  type VersiuneInCont,
} from '../../../shared/proiecteCont.ts';
import type { DetaliiRefuz, RefuzProiecte } from '../../../shared/refuzuri.ts';
import { contextDrept, contPlanDin, dreptulContului } from '../conturi/drept.ts';
import { logServerError } from '../erori/jurnal.ts';
import type { Fisiere } from '../fisiere.ts';
import { drepturiIn } from '../personal/drepturi.ts';

/**
 * Proiectele în cont (ADR 0371, felia 15.C↑e-1): callable-ul `proiecte`.
 *
 * În Firestore, sub `conturi/{uid}` (închise clientului: nicio regulă nu le deschide):
 * - `proiecte/{id}`: numele, ultima versiune și versiunile păstrate (cel mult `versiuni`, cea mai nouă întâi), fiecare cu
 *   scheletul ei, câte resurse numește, octeții ei și `lista`, id-ul urcării care a pus-o;
 * - `fisiereProiecte/{sha256}`: un fișier verificat al contului (scheletul unei versiuni sau o resursă), cu mărimea, câte
 *   părți are și prefixul părților din Storage; se pune o singură dată pe cont, oricâte versiuni îl numesc;
 * - `urcariProiecte/{id}`: o urcare începută (proiectul, versiunea văzută, ce lipsea, câți octeți s-au primit), ștearsă la
 *   încheiere;
 * - `sincron/proiecte`: spațiul folosit (octeții fișierelor verificate și ai listelor versiunilor păstrate), numărul proiectelor, fereastra ratei, numărul
 *   de schimbări ale urcărilor, `nrUrcari` (crește de două ori la fiecare `incepe` primit: înaintea verificării
 *   fișierelor din cont și la punerea urcării; un refuz de dinaintea primei creșteri nu îl atinge (unul de la pasul 3, sub concurență, poate veni după ea); curățarea de noapte se oprește pe un cont la care a început între timp una) și
 *   `deMaturat` (o versiune a ieșit din cele păstrate: curățarea de noapte are de lucru).
 *
 * În Storage, sub `proiecte/{uid}/`: părțile fiecărui fișier, `{urcare}/{sha256}/{n}`, și lista fiecărei urcări,
 * `liste/{urcare}.json` (scheletul, resursele declarate și cele lipsă), care rămâne lista versiunii puse de ea: curățarea de
 * noapte (15.C↑e-2) le citește pe ale versiunilor păstrate și ale urcărilor neexpirate, într-un instantaneu, ca să afle
 * ce fișiere se mai folosesc.
 *
 * Un fișier dintr-o singură parte se verifică la `trimite` (are octeții întregi); unul din mai multe, la `incheie`, citind
 * părțile la rând. `trimite` primește doar părți ale fișierelor lipsă din lista urcării, cu mărimea declarată la `incepe`.
 * `incheie` mai cere o dată fișierele pe care urcarea le-a găsit în cont: o curățare care a rulat între
 * verificare și punerea urcării le poate fi scos (cât urcarea e valabilă, curățarea le vede numite și nu le mai atinge;
 * o urcare expirată, scoasă de curățare, nu mai pune fișiere: loturile de mai jos o citesc). Din clipa în care începe
 * încheierea, urcarea e marcată (`incheiere`), iar `trimite` o refuză; fiecare `trimite` își lasă un marcaj (`scrieri.{id}`, cu
 * clipa lui) și îl scoate după scriere, iar încheierea refuză cât un marcaj e mai nou de `SCRIERE_MAX_MS` (unul rămas de la o
 * funcție moartă nu blochează urcarea). Un cont are cel mult `URCARI_DESCHISE` urcări deodată: o începere peste plafon
 * scoate întâi cele moarte (o încheiere căzută), apoi cele inactive, la urmă cele proaspete (o încheiere sau o scriere de
 * curând), în fiecare grupă cele mai vechi, iar cele expirate pleacă la prima începere, cu părțile lor (afară de ale
 * fișierelor puse deja în cont): sub un buget de timp, iar restul prin `curatareProiecte/{uid}.scoase`. O parte aflată în drum
 * când urcarea e scoasă se șterge de `trimite` însuși.
 * Spațiul se judecă înaintea scrierii (la începere și la încheiere), iar fișierele noi îl cresc când se pun;
 * K urcări deodată pot trece de plafon cu cel mult K − 1 dintre ele. Fără audit: sunt datele omului, nu acțiuni ale echipei.
 */

/** Plafoanele schimbate de probe (pe liste mici). */
export type LimiteProiecte = {
  readonly proiecte: number; readonly versiuni: number; readonly urcariPeOra: number; readonly deschise?: number;
  readonly bugetStergereMs?: number; readonly scriereMaxMs?: number; readonly bugetTrimiteMs?: number; readonly bugetIncheieMs?: number;
};
const LIMITE: LimiteProiecte = { proiecte: PROIECTE_IN_CONT, versiuni: VERSIUNI_IN_CONT, urcariPeOra: URCARI_PE_ORA, deschise: URCARI_DESCHISE };

/**
 * Cât se ține viu marcajul unui `trimite`: de două ori termenul funcției (300 s). Nu e o garanție: platforma răspunde 504 la
 * termen, dar nu oprește codul, iar o scriere începută nu se poate opri din cod (`save` din `@google-cloud/storage` nu
 * primește un semnal, iar `timeout`-ul lui nu ajunge la cerere). Ce se întâmplă dacă o scriere întârzie, în ADR 0156.
 */
export const SCRIERE_MAX_MS = 10 * 60 * 1000;
/** Cât ține cel mult ștergerea sincronă a părților urcărilor scoase; restul trece la curățarea de noapte. */
const BUGET_STERGERE_MS = 15 * 1000;
/**
 * Bugetele cererilor, pe ceasul lor: platforma răspunde 504 la termenul funcției (300 s), dar nu oprește codul, care ar putea
 * continua mult după ce omul a văzut eroarea. `trimite` nu mai pornește scrieri peste 240 s; `incheie` nu mai trece de 280 s
 * (clientul așteaptă 320 s), deci o versiune nu se pune după ce omul a renunțat.
 */
const BUGET_TRIMITE_MS = 240 * 1000;
const BUGET_INCHEIE_MS = 280 * 1000;
const preaTarziu = (): HttpsError => new HttpsError('deadline-exceeded', 'salvarea în cont a durat prea mult; pornește-o din nou', codRefuz('intrerupta'));
/** Ștergeri în Storage deodată. */
const STERGERI = 32;

/** Codul refuzului, în `details` (ADR 0156). */
const codRefuz = (refuz: RefuzProiecte, extra: Omit<DetaliiRefuz<RefuzProiecte>, 'refuz'> = {}): DetaliiRefuz<RefuzProiecte> => ({ refuz, ...extra });

const ORA_MS = 60 * 60 * 1000;
/** Fișierele verificate deodată în paralel la încheiere și documentele lor puse într-o tranzacție. */
const PARALEL = 8;
const LOT_DOCUMENTE = 400;
const ZIP = [0x50, 0x4b, 0x03, 0x04] as const;

export const intreg = (x: unknown): number => (typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : 0);
export const ms = (x: unknown): number => (x instanceof Timestamp ? x.toMillis() : intreg(x));
const ZI_MS = 24 * 60 * 60 * 1000;

type Sincron = {
  readonly folosit: number; readonly numar: number; readonly fereastraDe: number; readonly inFereastra: number; readonly nrUrcari: number;
};
const sincronDin = (x: Record<string, unknown> | undefined): Sincron => ({
  folosit: intreg(x?.['folosit']), numar: intreg(x?.['numar']), fereastraDe: intreg(x?.['fereastraDe']),
  inFereastra: intreg(x?.['inFereastra']), nrUrcari: intreg(x?.['nrUrcari']),
});

export const refCont = (db: Firestore, uid: string): DocumentReference => db.collection(COLECTIE_CONTURI).doc(uid);
export const refSincron = (db: Firestore, uid: string): DocumentReference =>
  refCont(db, uid).collection(CALE_SINCRON_PROIECTE.colectie).doc(CALE_SINCRON_PROIECTE.id);
export const colProiecte = (db: Firestore, uid: string) => refCont(db, uid).collection(COLECTIE_PROIECTE_CONT);
export const colFisiere = (db: Firestore, uid: string) => refCont(db, uid).collection(COLECTIE_FISIERE_PROIECTE);
export const colUrcari = (db: Firestore, uid: string) => refCont(db, uid).collection(COLECTIE_URCARI_PROIECTE);
const refSetari = (db: Firestore): DocumentReference => db.collection(CALE_SETARI.colectie).doc(CALE_SETARI.id);
export const refCuratare = (db: Firestore, uid: string): DocumentReference => db.collection(COLECTIE_CURATARE_PROIECTE).doc(uid);

export const prefixFisier = (uid: string, urcare: string, sha: string): string => `${PREFIX_STORAGE_PROIECTE}/${uid}/${urcare}/${sha}`;
export const caleLista = (uid: string, urcare: string): string => `${PREFIX_STORAGE_PROIECTE}/${uid}/liste/${urcare}.json`;

/** Lista unei urcări, ținută în Storage (poate numi zeci de mii de resurse: nu încape într-un document). */
export type ListaUrcare = {
  readonly schelet: FisierProiect; readonly resurse: readonly FisierProiect[]; readonly lipsa: readonly FisierProiect[];
};

/**
 * Curățarea de noapte are de lucru pe cont de la `dupa` (ms): marcajul ține cel mai devreme moment cerut și, în `scoase`, urcările
 * șterse ale căror părți n-au plecat încă. Se citește înaintea scrierilor tranzacției (cum cere Firestore), deci întoarce
 * scrierea, de pus la capăt.
 */
async function cereCuratare(tx: Transaction, db: Firestore, uid: string, dupa: number, scoase: readonly string[] = []): Promise<() => void> {
  const r = refCuratare(db, uid);
  const m = await tx.get(r);
  const d: unknown = m.get('dupa');
  // Un marcaj fără `dupa` (ori cu unul stricat) n-ar fi găsit de curățare (interogarea cere câmpul): ca unul care nu există.
  const vechi = typeof d === 'number' && d >= 0 ? d : Number.POSITIVE_INFINITY;
  // `cereri` spune curățării în curs că s-a cerut ceva după instantaneul ei.
  return () => {
    tx.set(r, { dupa: Math.min(dupa, vechi), cereri: FieldValue.increment(1), ...(scoase.length > 0 ? { scoase: FieldValue.arrayUnion(...scoase) } : {}) }, { merge: true });
  };
}

/**
 * Contul omului (deschis, altfel `failed-precondition`) și dacă poate scrie: capabilitatea `cloud`, din dreptul calculat ca
 * la deschiderea contului (cu abonamentul și personalul).
 */
async function poateScrie(tx: Transaction, db: Firestore, uid: string, acum: number): Promise<boolean> {
  const drepturi = await drepturiIn(tx, db, uid);
  const c = await tx.get(refCont(db, uid));
  if (!c.exists) throw new HttpsError('failed-precondition', 'contul nu e deschis încă; confirmă adresa', codRefuz('cont-neconfirmat'));
  const ctx = await contextDrept(tx, db);
  return dreptulContului(contPlanDin(c), drepturi.owner || drepturi.permisiuni.size > 0, ctx, acum).capabilitati.includes('cloud');
}

function versiuniDin(x: unknown): VersiuneInCont[] {
  if (!Array.isArray(x)) return [];
  return x.flatMap((v): VersiuneInCont[] => {
    if (typeof v !== 'object' || v === null) return [];
    const d = v as Record<string, unknown>;
    const s = d['schelet'] as Record<string, unknown> | undefined;
    if (typeof s?.['sha256'] !== 'string') return [];
    return [{
      v: intreg(d['v']), la: ms(d['la']), schelet: { sha256: s['sha256'], marime: intreg(s['marime']) },
      resurse: intreg(d['resurse']), marime: intreg(d['marime']),
    }];
  });
}

function proiectDin(d: DocumentSnapshot): ProiectInCont {
  const nume = d.get('nume');
  const sters = d.get('stersLa');
  return {
    id: d.id, nume: typeof nume === 'string' ? nume : '', versiune: intreg(d.get('versiune')), versiuni: versiuniDin(d.get('versiuni')),
    stersLa: sters === undefined || sters === null ? null : ms(sters),
  };
}

const inCos = (p: DocumentSnapshot | null): boolean => p !== null && p.exists && p.get('stersLa') instanceof Timestamp;
const refuzCos = (): HttpsError => new HttpsError('failed-precondition', 'proiectul e în coș; readu-l întâi', codRefuz('in-cos'));

/** Conflictul: versiunea din cont (0 = proiectul nu e în cont) și când a fost pusă. */
function conflict(p: DocumentSnapshot | null): ConflictProiect {
  const pr = p?.exists ? proiectDin(p) : null;
  return { ok: true, stare: 'conflict', versiune: pr?.versiune ?? 0, la: pr?.versiuni[0]?.la ?? 0 };
}

async function lista(db: Firestore, uid: string, acum: number): Promise<RaspunsListaProiecte> {
  return db.runTransaction(async (tx) => {
    const scrie = await poateScrie(tx, db, uid, acum);
    const s = sincronDin((await tx.get(refSincron(db, uid))).data());
    const setari = await tx.get(refSetari(db));
    const q = await tx.get(colProiecte(db, uid));
    const proiecte = q.docs.map(proiectDin).sort((a, b) => (b.versiuni[0]?.la ?? 0) - (a.versiuni[0]?.la ?? 0) || a.id.localeCompare(b.id));
    return { ok: true, proiecte, folosit: s.folosit, spatiu: spatiuDin(setari.data()), poateScrie: scrie };
  }, { readOnly: true });
}

/** Documentele fișierelor din cont, pentru amprentele date (în loturi: `getAll` are o limită pe cerere). */
async function fisiereInCont(db: Firestore, uid: string, sha: readonly string[]): Promise<Map<string, DocumentSnapshot>> {
  const col = colFisiere(db, uid);
  const harta = new Map<string, DocumentSnapshot>();
  for (let i = 0; i < sha.length; i += 500) {
    const docs = await db.getAll(...sha.slice(i, i + 500).map((h) => col.doc(h)));
    for (const d of docs) if (d.exists) harta.set(d.id, d);
  }
  return harta;
}

const nevoie = (fisiere: readonly FisierProiect[]): number => fisiere.reduce((s, f) => s + f.marime, 0);

/** Octeții listei unei urcări, cea ținută în Storage cât versiunea ei: intră în spațiul contului. */
const octetiLista = (c: { readonly schelet: FisierProiect; readonly resurse: readonly FisierProiect[] }, lipsa: readonly FisierProiect[]): Buffer =>
  Buffer.from(JSON.stringify({ schelet: c.schelet, resurse: c.resurse, lipsa } satisfies ListaUrcare));

/** Octeții listelor unor versiuni (cele dinaintea lui 3.Bw-9 n-au fost socotiți, deci nu se scad). */
export const octetiListe = (versiuni: readonly unknown[]): number => versiuni.reduce<number>((s, v) => s + intreg((v as Record<string, unknown> | null)?.['listaMarime']), 0);

function preaPlin(folosit: number, adaug: number, spatiu: number): HttpsError {
  return new HttpsError('resource-exhausted', `spațiul proiectelor din cont: ${folosit + adaug} octeți din ${spatiu}; o versiune scoasă își eliberează locul la curățarea de noapte`, codRefuz('plin-spatiu', { folosit: folosit + adaug, spatiu }));
}

/**
 * Plafonul proiectelor și rata urcărilor (ADR 0371 §4), judecate în aceeași tranzacție cu ce scrie; întoarce fereastra ratei.
 */
function plafoane(s: Sincron, existaProiectul: boolean, l: LimiteProiecte, acum: number): { fereastraNoua: boolean; inFereastra: number } {
  if (!existaProiectul && s.numar >= l.proiecte) {
    throw new HttpsError('resource-exhausted', `contul are deja ${s.numar} proiecte (cel mult ${l.proiecte}); șterge din cont unul de care nu mai ai nevoie`, codRefuz('plin-numar', { maxim: l.proiecte }));
  }
  const fereastraNoua = acum - s.fereastraDe >= ORA_MS;
  const inFereastra = fereastraNoua ? 0 : s.inFereastra;
  if (inFereastra >= l.urcariPeOra) throw new HttpsError('resource-exhausted', `cel mult ${l.urcariPeOra} salvări în cont pe oră; încearcă din nou mai târziu`, codRefuz('prea-des', { maxim: l.urcariPeOra }));
  return { fereastraNoua, inFereastra };
}

async function incepe(
  db: Firestore, f: Fisiere, uid: string, c: Extract<CerereProiecte, { actiune: 'incepe' }>, l: LimiteProiecte, acum: number,
): Promise<RaspunsIncepe> {
  // 1. Dreptul, versiunea văzută, rata și plafoanele, înaintea oricărei scrieri: un refuz nu atinge numărul urcărilor (altfel
  // cereri refuzate la rând ar ține curățarea contului oprită). Apoi numărul crește, înaintea verificării fișierelor: o
  // curățare cu instantaneul de dinainte nu mai scoate, de aici încolo, niciun fișier. Spațiul depinde de ce lipsește din
  // cont: dacă versiunea întreagă tot încape, se numără direct; altfel, întâi se vede ce lipsește.
  const toate = [c.schelet, ...c.resurse];
  const creste = (tx: Transaction): void => { tx.set(refSincron(db, uid), { nrUrcari: FieldValue.increment(1) }, { merge: true }); };
  const pre = await db.runTransaction(async (tx) => {
    if (!(await poateScrie(tx, db, uid, acum))) {
      throw new HttpsError('permission-denied', 'planul contului nu permite scrierea în cont; proiectele din cont se pot doar vedea și aduce', codRefuz('fara-drept'));
    }
    const p = c.proiect ? await tx.get(colProiecte(db, uid).doc(c.proiect)) : null;
    if (inCos(p)) throw refuzCos();
    if (p !== null && intreg(p.get('versiune')) !== c.vazuta) return { conflict: conflict(p), strans: null };
    const s = sincronDin((await tx.get(refSincron(db, uid))).data());
    const spatiu = spatiuDin((await tx.get(refSetari(db))).data());
    plafoane(s, p !== null && p.exists, l, acum);
    if (s.folosit + nevoie(toate) + octetiLista(c, toate).length > spatiu) return { conflict: null, strans: { folosit: s.folosit, spatiu } };
    creste(tx);
    return { conflict: null, strans: null };
  });
  if (pre.conflict) return pre.conflict;
  if (pre.strans) {
    const are = await fisiereInCont(db, uid, toate.map((x) => x.sha256));
    const lipsite = toate.filter((x) => !are.has(x.sha256));
    const deAdus = nevoie(lipsite) + octetiLista(c, lipsite).length;
    if (pre.strans.folosit + deAdus > pre.strans.spatiu) throw preaPlin(pre.strans.folosit, deAdus, pre.strans.spatiu);
    await db.runTransaction(async (tx) => { creste(tx); });
  }

  // 2. Ce lipsește din cont (scheletul și resursele, fiecare o dată).
  const inCont = await fisiereInCont(db, uid, toate.map((x) => x.sha256));
  const lipsa = toate.filter((x) => !inCont.has(x.sha256));
  const deUrcat = nevoie(lipsa);

  // 3. Lista urcării, în Storage, apoi urcarea însăși, cu plafoanele judecate din nou în tranzacție.
  const urcare = colUrcari(db, uid).doc();
  const proiect = c.proiect ?? colProiecte(db, uid).doc().id;
  const octeti = octetiLista(c, lipsa);
  await f.scrie(caleLista(uid, urcare.id), octeti, 'application/json');
  // Cele de scos (expirate, apoi, peste plafon, cele moarte și cele mai vechi), alese în tranzacție; părțile lor pleacă după ea.
  let scoase: { id: string; inDrum: boolean }[] = [];
  try {
    // Dreptul și versiunea văzută s-au judecat la pasul 1; încheierea le judecă din nou, în tranzacția ei (o schimbare de
    // plan sau o versiune pusă între timp din alt browser se văd acolo).
    const r = await db.runTransaction(async (tx): Promise<RaspunsIncepe> => {
      const rs = refSincron(db, uid);
      const s = sincronDin((await tx.get(rs)).data());
      const spatiu = spatiuDin((await tx.get(refSetari(db))).data());
      const p = await tx.get(colProiecte(db, uid).doc(proiect));
      const { fereastraNoua, inFereastra } = plafoane(s, p.exists, l, acum);
      if (s.folosit + deUrcat + octeti.length > spatiu) throw preaPlin(s.folosit, deUrcat + octeti.length, spatiu);
      // Fără cea de față: o reîncercare după un commit ambiguu și-ar putea scoate propria urcare.
      const vechi = (await tx.get(colUrcari(db, uid))).docs.filter((d) => d.id !== urcare.id);
      const expirate = vechi.filter((d) => intreg(d.get('expira')) < acum);
      // Întâi cele moarte (o încheiere căzută de peste 10 minute), apoi cele inactive, la urmă cele proaspete (o încheiere sau o
      // scriere din ultimele 10 minute); în fiecare grupă, cele mai vechi.
      // Aceeași fereastră ca a încheierii (probele o schimbă o dată pentru amândouă).
      const fereastra = l.scriereMaxMs ?? SCRIERE_MAX_MS;
      const marcajeProaspete = (d: DocumentSnapshot): boolean => Object.values((d.get('scrieri') ?? {}) as Record<string, unknown>).some((t) => acum - intreg(t) < fereastra);
      const rang = (d: DocumentSnapshot): number => {
        const incheiata = d.get('incheiere') === true;
        if (incheiata && acum - ms(d.get('incheiereLa')) >= fereastra) return 0;
        return incheiata || acum - intreg(d.get('scrisLa')) < fereastra ? 2 : 1;
      };
      const deschise = vechi.filter((d) => intreg(d.get('expira')) >= acum).sort((a, b) => rang(a) - rang(b) || ms(a.get('creatLa')) - ms(b.get('creatLa')));
      const peste = deschise.slice(0, Math.max(0, deschise.length - (l.deschise ?? URCARI_DESCHISE) + 1));
      // Una cu o parte poate în drum rămâne în `scoase` și după ștergere: curățarea de noapte o mai mătură o dată.
      scoase = [...expirate, ...peste].map((d) => ({
        id: d.id, inDrum: marcajeProaspete(d),
      }));
      const curata = await cereCuratare(tx, db, uid, scoase.length > 0 ? acum : acum + URCARE_VALABILA_MS, scoase.map((x) => x.id));
      for (const d of [...expirate, ...peste]) tx.delete(d.ref);
      tx.set(urcare, {
        proiect, nou: !p.exists, nume: c.nume, vazuta: c.vazuta, schelet: c.schelet, resurse: c.resurse.length,
        marime: nevoie(toate), nevoie: deUrcat, trimis: 0, creatLa: Timestamp.fromMillis(acum), expira: acum + URCARE_VALABILA_MS,
      });
      tx.set(rs, {
        fereastraDe: fereastraNoua ? acum : s.fereastraDe, inFereastra: inFereastra + 1, nrUrcari: s.nrUrcari + 1,
        schimbatLa: Timestamp.fromMillis(acum),
      }, { merge: true });
      curata();
      return { ok: true, stare: 'urca', urcare: urcare.id, proiect, lipsa };
    });
    // Deodată și sub buget: ce nu s-a terminat rămâne în `curatareProiecte/{uid}.scoase`, pe care curățarea îl termină.
    const pana = Date.now() + (l.bugetStergereMs ?? BUGET_STERGERE_MS);
    await cateK(scoase, 3, async (x) => {
      try {
        if (await stergePartileUrcarii(db, f, uid, x.id, pana) && !x.inDrum) await refCuratare(db, uid).set({ scoase: FieldValue.arrayRemove(x.id) }, { merge: true });
      } catch (e) {
        await logServerError('proiecte:urcare-scoasa', e, { uid }, db, new Date(acum));
      }
    });
    return r;
  } catch (e) {
    await f.sterge(caleLista(uid, urcare.id)).catch(() => undefined);
    throw e;
  }
}

/**
 * Părțile (și, `cuLista`, lista) unei urcări scoase (documentul ei nu mai există, deci nu mai pune fișiere): rămân doar părțile
 * fișierelor puse deja în cont din ea. Se oprește la `pana` (ms, `Date.now()`); întoarce dacă a terminat. Fără listă când nu e
 * sigur că urcarea n-a pus o versiune (lista ar fi a ei): pe cele nenumite le șterge curățarea, pe instantaneu.
 */
export async function stergePartileUrcarii(
  db: Firestore, f: Fisiere, uid: string, id: string, pana = Number.POSITIVE_INFINITY, cuLista = true,
): Promise<boolean> {
  if (Date.now() >= pana) return false;
  const pastrate = new Set((await colFisiere(db, uid).where('urcare', '==', id).get()).docs.map((d) => String(d.get('prefix'))));
  let dupa: string | null = null;
  do {
    if (Date.now() >= pana) return false;
    const pag = await f.pagina(`${PREFIX_STORAGE_PROIECTE}/${uid}/${id}/`, 1000, dupa);
    await cateK(pag.fisiere, STERGERI, async (x) => { if (Date.now() < pana && !pastrate.has(x.nume.slice(0, x.nume.lastIndexOf('/')))) await f.sterge(x.nume); });
    if (Date.now() >= pana) return false;
    dupa = pag.urmatoarea;
  } while (dupa !== null);
  if (cuLista) await f.sterge(caleLista(uid, id));
  return true;
}

/** Urcarea omului, încă valabilă (altfel `not-found`, sau `deadline-exceeded` dacă a expirat). */
async function urcareValabila(db: Firestore, uid: string, id: string, acum: number): Promise<DocumentSnapshot> {
  const u = await colUrcari(db, uid).doc(id).get();
  if (!u.exists) throw new HttpsError('not-found', 'salvarea în cont nu mai e în lucru; pornește-o din nou', codRefuz('intrerupta'));
  if (acum > intreg(u.get('expira'))) throw new HttpsError('deadline-exceeded', 'salvarea în cont a expirat; pornește-o din nou', codRefuz('intrerupta'));
  return u;
}

/** Octeții unei părți: base64 canonic, de mărimea părții (altfel `invalid-argument`). */
function octetiParte(p: ParteTrimisa): Buffer {
  const o = Buffer.from(p.date, 'base64');
  // Decodarea ignoră caracterele străine: doar textul canonic iese la fel întors în base64.
  if (o.length !== marimeParte(p.marime, p.n) || o.toString('base64') !== p.date) throw new HttpsError('invalid-argument', 'partea: base64', codRefuz('fisier-stricat'));
  return o;
}

const sha256 = (o: Buffer): string => createHash('sha256').update(o).digest('hex');

async function citesteListaCuMarime(f: Fisiere, uid: string, urcare: string): Promise<{ lista: ListaUrcare; octeti: number }> {
  const brut = await f.citeste(caleLista(uid, urcare));
  if (brut === null) throw new HttpsError('failed-precondition', 'lista salvării lipsește; pornește-o din nou', codRefuz('intrerupta'));
  return { lista: JSON.parse(brut.toString('utf8')) as ListaUrcare, octeti: brut.length };
}

/** Părțile tocmai scrise ale unei urcări scoase între timp: se șterg, afară de cele ale fișierelor puse în cont din ea. */
async function stergeScrise(db: Firestore, f: Fisiere, uid: string, urcare: string, parti: readonly ParteTrimisa[]): Promise<void> {
  const puse = await fisiereInCont(db, uid, [...new Set(parti.map((p) => p.sha256))]);
  await cateK(parti, PARALEL, async (p) => {
    const prefix = prefixFisier(uid, urcare, p.sha256);
    if (puse.get(p.sha256)?.get('prefix') !== prefix) await f.sterge(`${prefix}/${p.n}`);
  });
}

async function trimite(
  db: Firestore, f: Fisiere, uid: string, c: Extract<CerereProiecte, { actiune: 'trimite' }>, l: LimiteProiecte, acum: number,
): Promise<RaspunsTrimite> {
  const pornit = Date.now();
  await urcareValabila(db, uid, c.urcare, acum);
  // Doar fișiere lipsă ale acestei urcări, cu mărimea declarată (cea socotită în spațiu).
  const lipsa = new Map((await citesteListaCuMarime(f, uid, c.urcare)).lista.lipsa.map((x) => [x.sha256, x.marime]));
  const parti = c.parti.map((p) => {
    if (lipsa.get(p.sha256) !== p.marime) throw new HttpsError('invalid-argument', 'partea nu e a unui fișier cerut de salvare', codRefuz('fisier-stricat'));
    const o = octetiParte(p);
    if (partiFisier(p.marime) === 1 && sha256(o) !== p.sha256) throw new HttpsError('invalid-argument', 'partea: octeții nu au amprenta fișierului', codRefuz('fisier-stricat'));
    return { p, o };
  });
  const octeti = parti.reduce((s, x) => s + x.o.length, 0);
  // Cât primește o urcare: de două ori ce lipsea (o reîncercare întreagă), nu mai mult.
  // Id-ul marcajului e ales înaintea tranzacției: o reîncercare a ei (commit ambiguu) pune tot același marcaj.
  const scriere = randomUUID();
  await db.runTransaction(async (tx) => {
    const ref = colUrcari(db, uid).doc(c.urcare);
    const u = await tx.get(ref);
    if (!u.exists) throw new HttpsError('not-found', 'salvarea în cont nu mai e în lucru; pornește-o din nou', codRefuz('intrerupta'));
    if (u.get('incheiere') === true) throw new HttpsError('aborted', 'salvarea se încheie deja; părțile nu se mai rescriu', codRefuz('intrerupta'));
    const trimis = intreg(u.get('trimis'));
    if (trimis + octeti > 2 * intreg(u.get('nevoie'))) throw new HttpsError('resource-exhausted', 'salvarea a primit mai mult decât îi lipsea', codRefuz('intrerupta'));
    // Clipa marcajului e cea a tranzacției (ceasul cererii plus cât a trecut), nu cea de la intrarea cererii.
    const clipa = acum + (Date.now() - pornit);
    tx.update(ref, { trimis: trimis + octeti, scrisLa: clipa, [`scrieri.${scriere}`]: clipa });
  });
  try {
    for (const { p, o } of parti) {
      if (Date.now() - pornit >= (l.bugetTrimiteMs ?? BUGET_TRIMITE_MS)) throw preaTarziu();
      await f.scrie(`${prefixFisier(uid, c.urcare, p.sha256)}/${p.n}`, o, 'application/octet-stream');
    }
  } finally {
    // Urcarea poate să nu mai existe (scoasă, expirată, încheiată): părțile tocmai scrise ar rămâne orfane, deci pleacă aici (sau,
    // dacă nu se poate, la curățare). O altă cădere trece în jurnal; marcajul rămas expiră singur (`SCRIERE_MAX_MS`).
    await colUrcari(db, uid).doc(c.urcare).update({ [`scrieri.${scriere}`]: FieldValue.delete() }).catch(async (e: unknown) => {
      if ((e as { code?: unknown }).code !== 5) {
        await logServerError('proiecte:marcaj-scriere', e, { uid }, db, new Date(acum));
        return;
      }
      await stergeScrise(db, f, uid, c.urcare, c.parti).catch(async (er: unknown) => {
        await refCuratare(db, uid).set({ dupa: acum, scoase: FieldValue.arrayUnion(c.urcare) }, { merge: true });
        await logServerError('proiecte:urcare-scoasa', er, { uid }, db, new Date(acum));
      });
    });
  }
  return { ok: true, primite: parti.length };
}

/** Numele părților primite de o urcare, din Storage (pe pagini). */
async function partiPrimite(f: Fisiere, uid: string, urcare: string): Promise<Set<string>> {
  const nume = new Set<string>();
  let dupa: string | null = null;
  do {
    const pag = await f.pagina(`${PREFIX_STORAGE_PROIECTE}/${uid}/${urcare}/`, 1000, dupa);
    for (const x of pag.fisiere) nume.add(x.nume);
    dupa = pag.urmatoarea;
  } while (dupa !== null);
  return nume;
}

/**
 * Un fișier lipsă al urcării: toate părțile primite, amprenta octeților (citiți la rând, pentru unul din mai multe părți;
 * cel dintr-o parte s-a verificat la `trimite`), iar scheletul începe ca o arhivă.
 */
async function verifica(f: Fisiere, uid: string, urcare: string, x: FisierProiect, primite: Set<string>, eSchelet: boolean, inTermen: () => void): Promise<void> {
  const prefix = prefixFisier(uid, urcare, x.sha256);
  const n = partiFisier(x.marime);
  for (let i = 0; i < n; i++) {
    if (!primite.has(`${prefix}/${i}`)) throw new HttpsError('failed-precondition', `lipsește partea ${i + 1} din ${n} a unui fișier al salvării (${x.sha256.slice(0, 12)})`, codRefuz('intrerupta'));
  }
  if (n === 1 && !eSchelet) return;
  const h = createHash('sha256');
  for (let i = 0; i < n; i++) {
    inTermen();
    const o = await f.citeste(`${prefix}/${i}`);
    if (o === null || o.length !== marimeParte(x.marime, i)) throw new HttpsError('failed-precondition', `partea ${i + 1} a unui fișier al salvării nu e întreagă`, codRefuz('intrerupta'));
    if (i === 0 && eSchelet && !ZIP.every((b, k) => o[k] === b)) throw new HttpsError('invalid-argument', 'scheletul versiunii nu e o arhivă .cvs2', codRefuz('fisier-stricat'));
    h.update(o);
  }
  if (h.digest('hex') !== x.sha256) throw new HttpsError('invalid-argument', 'octeții unui fișier al salvării nu au amprenta lui', codRefuz('fisier-stricat'));
}

/** Lucrul pe o listă, câte `k` deodată. */
async function cateK<T>(lista: readonly T[], k: number, fn: (x: T) => Promise<void>): Promise<void> {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(k, lista.length) }, async () => {
    while (i < lista.length) await fn(lista[i++]!);
  }));
}

async function incheie(db: Firestore, f: Fisiere, uid: string, id: string, l: LimiteProiecte, acum: number): Promise<RaspunsIncheie> {
  const pornit = Date.now();
  const inTermen = (): void => { if (Date.now() - pornit >= (l.bugetIncheieMs ?? BUGET_INCHEIE_MS)) throw preaTarziu(); };
  const u = await urcareValabila(db, uid, id, acum);
  const { lista: lu, octeti: octetiListaUrcarii } = await citesteListaCuMarime(f, uid, id);
  // De aici, nicio parte nu se mai (re)scrie: cele verificate mai jos sunt cele care rămân. O parte încă pe drum oprește
  // încheierea (se reia după ce s-a scris).
  await db.runTransaction(async (tx) => {
    const ru = colUrcari(db, uid).doc(id);
    const ur = await tx.get(ru);
    if (!ur.exists) throw new HttpsError('not-found', 'salvarea în cont nu mai e în lucru; pornește-o din nou', codRefuz('intrerupta'));
    const marcaje = (ur.get('scrieri') ?? {}) as Record<string, unknown>;
    if (Object.values(marcaje).some((t) => acum - intreg(t) < (l.scriereMaxMs ?? SCRIERE_MAX_MS))) throw new HttpsError('aborted', 'o parte a salvării încă se scrie; încheie după ea', codRefuz('intrerupta'));
    tx.update(ru, { incheiere: true, incheiereLa: Timestamp.fromMillis(acum) });
  });

  // 1. Fișierele care încă lipsesc din cont (altă salvare le poate fi pus între timp): primite întregi, cu amprenta lor. Cele
  // pe care urcarea le-a găsit în cont trebuie să fie încă acolo.
  const toate = [lu.schelet, ...lu.resurse];
  const inCont = await fisiereInCont(db, uid, toate.map((x) => x.sha256));
  const lipsite = new Set(lu.lipsa.map((x) => x.sha256));
  if (toate.some((x) => !lipsite.has(x.sha256) && !inCont.has(x.sha256))) {
    throw new HttpsError('aborted', 'un fișier al salvării nu mai e în cont; pornește salvarea din nou', codRefuz('intrerupta'));
  }
  const deVerificat = lu.lipsa.filter((x) => !inCont.has(x.sha256));
  const primite = await partiPrimite(f, uid, id);
  await cateK(deVerificat, PARALEL, (x) => verifica(f, uid, id, x, primite, x.sha256 === lu.schelet.sha256, inTermen));

  // 2. Spațiul, din nou, apoi fișierele noi în cont, în loturi; fiecare îl crește cu mărimea lui o singură dată.
  await db.runTransaction(async (tx) => {
    const s = sincronDin((await tx.get(refSincron(db, uid))).data());
    const sp = spatiuDin((await tx.get(refSetari(db))).data());
    const adaug = nevoie(deVerificat) + octetiListaUrcarii;
    if (s.folosit + adaug > sp) throw preaPlin(s.folosit, adaug, sp);
  }, { readOnly: true });
  const col = colFisiere(db, uid);
  for (let i = 0; i < deVerificat.length; i += LOT_DOCUMENTE) {
    const lot = deVerificat.slice(i, i + LOT_DOCUMENTE);
    inTermen();
    await db.runTransaction(async (tx) => {
      // O urcare expirată în timpul unei curățări nu mai pune fișiere: curățarea le scoate părțile.
      if (!(await tx.get(colUrcari(db, uid).doc(id))).exists) throw new HttpsError('not-found', 'salvarea în cont nu mai e în lucru; pornește-o din nou', codRefuz('intrerupta'));
      const docs = await tx.getAll(...lot.map((x) => col.doc(x.sha256)));
      let adaug = 0;
      lot.forEach((x, k) => {
        if (docs[k]?.exists) return;
        adaug += x.marime;
        tx.create(col.doc(x.sha256), {
          marime: x.marime, parti: partiFisier(x.marime), prefix: prefixFisier(uid, id, x.sha256), urcare: id, creatLa: Timestamp.fromMillis(acum),
        });
      });
      if (adaug > 0) tx.set(refSincron(db, uid), { folosit: FieldValue.increment(adaug) }, { merge: true });
    });
  }

  // 3. Versiunea, pe versiunea văzută; cele păstrate, cele mai noi.
  inTermen();
  return db.runTransaction(async (tx): Promise<RaspunsIncheie> => {
    if (!(await poateScrie(tx, db, uid, acum))) throw new HttpsError('permission-denied', 'planul contului nu permite scrierea în cont', codRefuz('fara-drept'));
    const ru = colUrcari(db, uid).doc(id);
    const ur = await tx.get(ru);
    if (!ur.exists) throw new HttpsError('not-found', 'salvarea în cont nu mai e în lucru; pornește-o din nou', codRefuz('intrerupta'));
    const rs = refSincron(db, uid);
    const s = sincronDin((await tx.get(rs)).data());
    const proiect = String(u.get('proiect'));
    const rp = colProiecte(db, uid).doc(proiect);
    const p = await tx.get(rp);
    const vazuta = intreg(u.get('vazuta'));
    if (inCos(p)) throw refuzCos();
    const curata = await cereCuratare(tx, db, uid, acum);
    if (intreg(p.get('versiune')) !== vazuta || (!p.exists && u.get('nou') !== true)) {
      // Părțile și lista urcării rămân fără nimic care să le numească: curățarea de noapte le scoate.
      tx.delete(ru);
      tx.set(rs, { deMaturat: true, schimbatLa: Timestamp.fromMillis(acum) }, { merge: true });
      curata();
      return conflict(p);
    }
    if (!p.exists && s.numar >= l.proiecte) throw new HttpsError('resource-exhausted', `contul are deja ${s.numar} proiecte (cel mult ${l.proiecte})`, codRefuz('plin-numar', { maxim: l.proiecte }));
    const v = vazuta + 1;
    const vechi = p.exists ? (p.get('versiuni') as unknown[] | undefined) ?? [] : [];
    const noua = {
      v, la: Timestamp.fromMillis(acum), schelet: lu.schelet, resurse: lu.resurse.length, marime: intreg(u.get('marime')), lista: id,
      listaMarime: octetiListaUrcarii,
    };
    const versiuni = [noua, ...vechi].slice(0, l.versiuni);
    const scoase = vechi.length + 1 - versiuni.length;
    // Listele: a versiunii puse intră în spațiu, ale celor ieșite din cele păstrate ies.
    const listeSchimbare = octetiListaUrcarii - octetiListe([noua, ...vechi].slice(l.versiuni));
    tx.set(rp, {
      nume: u.get('nume'), versiune: v, versiuni, schimbatLa: Timestamp.fromMillis(acum),
      ...(p.exists ? {} : { creatLa: Timestamp.fromMillis(acum) }),
    });
    tx.set(rs, {
      ...(p.exists ? {} : { numar: s.numar + 1 }), ...(scoase > 0 ? { deMaturat: true } : {}), schimbatLa: Timestamp.fromMillis(acum),
      folosit: s.folosit + listeSchimbare,
    }, { merge: true });
    tx.delete(ru);
    if (scoase > 0) curata();
    return { ok: true, stare: 'pusa', proiect, versiune: v, folosit: s.folosit + listeSchimbare };
  });
}

async function descarca(db: Firestore, f: Fisiere, uid: string, cerute: readonly ParteCeruta[]): Promise<RaspunsDescarca> {
  if (!(await refCont(db, uid).get()).exists) throw new HttpsError('failed-precondition', 'contul nu e deschis încă; confirmă adresa', codRefuz('cont-neconfirmat'));
  const docs = await fisiereInCont(db, uid, [...new Set(cerute.map((p) => p.sha256))]);
  const parti: ParteTrimisa[] = [];
  let octeti = 0;
  for (const c of cerute) {
    const d = docs.get(c.sha256);
    if (!d) throw new HttpsError('not-found', 'un fișier cerut nu e în cont', codRefuz('lipsa-din-cont'));
    const marime = intreg(d.get('marime'));
    if (c.n >= partiFisier(marime)) throw new HttpsError('invalid-argument', 'partea cerută nu e a fișierului');
  }
  for (const c of cerute) {
    const d = docs.get(c.sha256)!;
    const marime = intreg(d.get('marime'));
    const m = marimeParte(marime, c.n);
    if (parti.length > 0 && octeti + m > CERERE_OCTETI) break;
    const o = await f.citeste(`${String(d.get('prefix'))}/${c.n}`);
    if (o === null || o.length !== m) throw new Error(`partea ${c.n} a fișierului ${c.sha256} lipsește din Storage`);
    parti.push({ sha256: c.sha256, marime, n: c.n, date: o.toString('base64') });
    octeti += m;
  }
  return { ok: true, parti };
}

/**
 * Coșul (15.C↑e-2). `sterge`: proiectul în coș (nu se mai scrie, nu se mai numără), cu curățarea cerută la 30 de zile;
 * fără `cloud` (omul își golește contul oricând). `readu`: înapoi, sub plafonul proiectelor, cu `cloud`. `stergeDeTot`: doar
 * din coș; fișierele lui pleacă la noapte, dacă nu le mai numește nimic.
 */
async function laCos(
  db: Firestore, uid: string, actiune: 'sterge' | 'readu' | 'stergeDeTot', proiect: string, l: LimiteProiecte, acum: number,
): Promise<RaspunsCos> {
  return db.runTransaction(async (tx): Promise<RaspunsCos> => {
    const scrie = await poateScrie(tx, db, uid, acum);
    const rs = refSincron(db, uid);
    const s = sincronDin((await tx.get(rs)).data());
    const rp = colProiecte(db, uid).doc(proiect);
    const p = await tx.get(rp);
    if (!p.exists) throw new HttpsError('not-found', 'proiectul nu e în cont', codRefuz('lipsa-din-cont'));
    const cand = Timestamp.fromMillis(acum);
    if (actiune === 'sterge') {
      if (inCos(p)) return { ok: true, proiect, stersLa: ms(p.get('stersLa')), sters: false };
      const curata = await cereCuratare(tx, db, uid, acum + ZILE_COS_CONT * ZI_MS);
      tx.update(rp, { stersLa: cand });
      tx.set(rs, { numar: Math.max(0, s.numar - 1), schimbatLa: cand }, { merge: true });
      curata();
      return { ok: true, proiect, stersLa: acum, sters: false };
    }
    if (!inCos(p)) {
      if (actiune === 'readu') return { ok: true, proiect, stersLa: null, sters: false };
      throw new HttpsError('failed-precondition', 'doar un proiect din coș se șterge de tot; șterge-l întâi', codRefuz('doar-din-cos'));
    }
    if (actiune === 'readu') {
      if (!scrie) throw new HttpsError('permission-denied', 'planul contului nu permite scrierea în cont', codRefuz('fara-drept'));
      if (s.numar >= l.proiecte) throw new HttpsError('resource-exhausted', `contul are deja ${s.numar} proiecte (cel mult ${l.proiecte})`, codRefuz('plin-numar', { maxim: l.proiecte }));
      tx.update(rp, { stersLa: FieldValue.delete() });
      tx.set(rs, { numar: s.numar + 1, schimbatLa: cand }, { merge: true });
      return { ok: true, proiect, stersLa: null, sters: false };
    }
    const curata = await cereCuratare(tx, db, uid, acum);
    tx.delete(rp);
    const liste = octetiListe((p.get('versiuni') as unknown[] | undefined) ?? []);
    tx.set(rs, { deMaturat: true, folosit: Math.max(0, s.folosit - liste), schimbatLa: cand }, { merge: true });
    curata();
    return { ok: true, proiect, stersLa: null, sters: true };
  });
}

/**
 * Callable-ul `proiecte`: `lista`, `incepe`, `trimite`, `incheie`, `descarca`, `sterge`, `readu`, `stergeDeTot` (contractul în `shared/proiecteCont.ts`);
 * refuzurile sunt `HttpsError`-uri cu motivul.
 */
export async function trateazaProiectele(
  db: Firestore, f: Fisiere, uid: string | null, data: unknown, acum: Date = new Date(), limite: LimiteProiecte = LIMITE,
): Promise<RaspunsListaProiecte | RaspunsIncepe | RaspunsTrimite | RaspunsIncheie | RaspunsDescarca | RaspunsCos> {
  if (!uid) throw new HttpsError('unauthenticated', 'intră în cont');
  const c = cerereProiecteDin(data);
  if (!c) {
    // Peste plafonul părților pe cerere, omul primește motivul, nu „cererea”.
    const d = data as { actiune?: unknown; parti?: unknown } | null;
    if (d?.actiune === 'trimite' && Array.isArray(d.parti) && d.parti.length > PARTI_TRIMISE_MAX) {
      throw new HttpsError('invalid-argument', 'salvarea a trimis prea multe părți deodată', codRefuz('prea-multe-parti'));
    }
    throw new HttpsError('invalid-argument', 'cererea');
  }
  const t = acum.getTime();
  try {
    switch (c.actiune) {
      case 'lista': return await lista(db, uid, t);
      case 'incepe': return await incepe(db, f, uid, c, limite, t);
      case 'trimite': return await trimite(db, f, uid, c, limite, t);
      case 'incheie': return await incheie(db, f, uid, c.urcare, limite, t);
      case 'descarca': return await descarca(db, f, uid, c.parti);
      default: return await laCos(db, uid, c.actiune, c.proiect, limite, t);
    }
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    await logServerError('callable:proiecte', e, { uid, actiune: c.actiune }, db, acum);
    throw new HttpsError('internal', 'acțiunea n-a reușit; eroarea e în jurnal');
  }
}
