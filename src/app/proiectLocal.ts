import type { Document } from '../model/document.ts';
import type { RezultatIncarcare } from '../model/usaCurenta.ts';
import { jsonCanonic } from '../model/jsonCanonic.ts';
import { PROIECT_IMPLICIT, numeBlocare, numeCanal } from './proiectFila.ts';

/**
 * Proiectele salvate în browser (`PLAN.md` §3.6, ADR 0016; mai multe, din ADR 0370): o singură bază IndexedDB, cu nume nou
 * (datele aplicației vechi rămân neatinse), și un singur scriitor pe proiect între file (Web Locks).
 *
 * - **Proiectele:** fiecare are id-ul lui (`proiectFila.ts`), versiunile lui, blocarea și canalul lui. Două file pot scrie
 *   două proiecte; proiectul de dinaintea ADR 0370 e `proiect`, cu cheile, blocarea și canalul de atunci.
 * - **Versiunile:** fiecare schimbare scrie documentul ca JSON canonic sub cheia `[id, rev]`, într-o tranzacție. O
 *   tranzacție întreruptă lasă versiunea dinainte întreagă. Se păstrează ultimele `VERSIUNI_PASTRATE` ale proiectului.
 * - **Scrierea compară revizia:** se scrie doar peste versiunea pe care fila a citit-o sau a scris-o ultima. Dacă între timp
 *   a scris altcineva (fără Web Locks, două file pot crede că scriu), nu se acoperă nimic: scrierea e refuzată.
 * - **Deschiderea** trece prin singura ușă (`incarca`). Un proiect care nu se poate deschide (scris de o versiune mai
 *   nouă, stricat) NU se acoperă: fila lucrează în memorie și o spune. Blocarea de scriitor se cere abia după o citire
 *   reușită, și se eliberează dacă deschiderea a depășit timpul.
 * - **A doua filă** doar citește: primește fiecare versiune salvată de scriitor (BroadcastChannel) și devine ea scriitorul
 *   când fila care scria se închide.
 */
export const BAZA = 'cncvs2-proiecte';
const VERSIUNE_BAZA = 1;
const VERSIUNI = 'versiuni';
export const VERSIUNI_PASTRATE = 20;
/** Peste atât, deschiderea bazei se consideră blocată: aplicația pornește în memorie, nu rămâne albă. */
const TERMEN_MS = 4000;

/** Altă filă a salvat între timp: fila asta nu mai scrie, ca să nu acopere versiunea aceea. */
export class ConflictDeScriere extends Error {}

/** Scrierea dă documentul chiar scris: cât una e pe drum, cele cerute între timp se strâng într-una singură, a celui mai nou. */
export type DepozitProiect = { readonly scrie: (doc: Document) => Promise<Document> };

export type Urmarire = {
  /** Fila care scrie a salvat o versiune nouă. */
  readonly laVersiune: (doc: Document) => void;
  /** Fila care scria s-a închis: fila asta devine scriitorul, de la ultima versiune salvată. */
  readonly laScriitor: (depozit: DepozitProiect, doc: Document | null) => void;
  /**
   * Ultima versiune salvată nu se poate deschide aici (de exemplu, a scris-o o versiune mai nouă a aplicației). Fila nu
   * mai scrie și o spune; dacă primise blocarea, o eliberează, ca o filă care o poate citi să devină scriitorul.
   */
  readonly laNecitita: (motiv: string) => void;
};

export type ProiectDeschis =
  /** Fila asta scrie proiectul; `doc` e cel salvat, sau null dacă nu e niciunul. */
  | { readonly mod: 'scriitor'; readonly doc: Document | null; readonly depozit: DepozitProiect }
  /** Altă filă scrie: aici se citește ultima versiune salvată, ținută la zi prin `urmareste`. */
  | { readonly mod: 'doar-citire'; readonly doc: Document | null; readonly urmareste: (u: Urmarire) => () => void }
  /** Proiectul salvat nu s-a putut deschide; fila lucrează în memorie, fără să-l acopere. */
  | { readonly mod: 'nu-se-deschide'; readonly motiv: string }
  /**
   * Proiectul salvat n-a putut fi citit ACUM (ușa de încărcare n-a venit: rețeaua, o versiune nouă a aplicației; sau baza
   * n-a răspuns la timp): fila lucrează în memorie, fără să-l acopere, iar o reîncărcare îl aduce (recenzia A).
   * `mediu`: cauza e mediul omului (termenul), nu ușa care lipsește (ADR 0043: doar mediul rămâne „doar local”).
   */
  | { readonly mod: 'necitit-acum'; readonly motiv: string; readonly mediu?: true }
  /**
   * Browserul nu dă memorie locală (fereastră privată, date blocate), sau deschiderea a eșuat. `mediu`: cauza e a browserului
   * (`eroareDeMediu`); fără el, deschiderea a căzut din alt motiv (o bază la altă versiune, codul nostru) și eroarea pleacă.
   */
  | { readonly mod: 'fara-memorie'; readonly motiv: string; readonly mediu?: true };

/**
 * Erorile IndexedDB care descriu mediul omului, nu un defect (ADR 0039 §6, reverificarea 3.2): baza blocată de setările
 * browserului (`SecurityError`), indisponibilă în fereastra privată (`InvalidStateError`), discul plin
 * (`QuotaExceededError`), sau stricată în profil (`UnknownError`). Restul (`VersionError`, un magazin lipsă, un `TypeError`)
 * sunt ale noastre.
 */
const ERORI_DE_MEDIU: ReadonlySet<string> = new Set(['SecurityError', 'InvalidStateError', 'QuotaExceededError', 'UnknownError']);

export function eroareDeMediu(e: unknown): boolean {
  return e instanceof Error && ERORI_DE_MEDIU.has(e.name);
}

/** O cerere IndexedDB ca promisiune (comună și bazei imaginilor). */
export function cerere<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((ok, eroare) => {
    r.onsuccess = () => { ok(r.result); };
    r.onerror = () => { eroare(r.error ?? new Error('IndexedDB')); };
  });
}

function deschideBaza(idb: IDBFactory): Promise<IDBDatabase> {
  return new Promise((ok, eroare) => {
    const r = idb.open(BAZA, VERSIUNE_BAZA);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(VERSIUNI)) r.result.createObjectStore(VERSIUNI);
    };
    r.onsuccess = () => { ok(r.result); };
    r.onerror = () => { eroare(r.error ?? new Error('IndexedDB')); };
    r.onblocked = () => { eroare(new Error('baza e blocată de altă filă')); };
  });
}

/** Cheile versiunilor unui proiect: `[id, rev]`. Id-urile au lungimea fixă, deci intervalul unuia nu atinge altul. */
const INTERVAL = (id: string): IDBKeyRange => IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]);

type Versiune = { readonly rev: number; readonly valoare: unknown };

/** Ultima versiune salvată a proiectului (cea cu revizia cea mai mare), sau null. */
async function ultimaVersiune(store: IDBObjectStore, id: string): Promise<Versiune | null> {
  const cursor = await cerere(store.openCursor(INTERVAL(id), 'prev'));
  if (!cursor) return null;
  const cheie = cursor.key as [string, number];
  return { rev: cheie[1], valoare: cursor.value };
}

type Usa = (brut: unknown) => RezultatIncarcare | Promise<RezultatIncarcare>;

/**
 * Ușa de încărcare vine la cerere: e nevoie de ea doar când există o versiune salvată, iar deschiderea e oricum
 * asincronă. Așa nu ocupă pachetul de pornire. Întâi doar ușa documentului curent (ADR 0070); migrările (`incarcare.ts`)
 * se aduc abia pentru un document mai vechi, o dată după o actualizare a aplicației. Workerul PWA (ADR 0017) le ține pe
 * amândouă în cache, cu celelalte bucăți încărcate la cerere: altfel, offline, proiectul salvat nu s-ar deschide.
 */
const usaLaCerere = (): Promise<Usa> => import('../model/usaCurenta.ts').then((m) => (brut: unknown) => {
  const deschide = (): RezultatIncarcare | Promise<RezultatIncarcare> => m.incarcaCurent(brut) ?? import('../model/incarcare.ts').then((x) => x.incarca(brut));
  // Un document cu plăcuțe (v23) sau cu cote (ADR 0330): întâi judecata lor, adusă la cerere ca migrările (ADR 0070).
  const judecati = [m.cuPlacute(brut) ? import('../model/judecataTexte.ts') : null, m.cuCote(brut) ? import('../model/judecataCote.ts') : null]
    .filter((x) => x !== null);
  return judecati.length > 0 ? Promise.all(judecati).then(deschide) : deschide();
});

/**
 * Versiunea citită, prin singura ușă. Orice valoare care nu e text e un proiect care nu se deschide, nu „niciun proiect”.
 * O ușă care nu s-a putut aduce aruncă: deschiderea cade pe „fără memorie”, cu motivul, nu pe un proiect gol.
 */
async function documentDin(
  v: Versiune | null, usa: () => Promise<Usa>,
): Promise<{ readonly ok: true; readonly doc: Document | null } | { readonly ok: false; readonly motiv: string }> {
  if (!v) return { ok: true, doc: null };
  if (typeof v.valoare !== 'string') return { ok: false, motiv: 'versiunea salvată nu e text' };
  let brut: unknown;
  try {
    brut = JSON.parse(v.valoare);
  } catch {
    return { ok: false, motiv: 'textul salvat nu e JSON' };
  }
  const r = await (await usa())(brut);
  return r.ok ? { ok: true, doc: r.doc } : r;
}

/** Documentul dintr-un text, prin aceeași ușă ca proiectul salvat (un fișier `.cvs2` deschis, ADR 0370 §3). */
export async function documentDinText(text: string): Promise<{ readonly ok: true; readonly doc: Document } | { readonly ok: false; readonly motiv: string }> {
  const r = await documentDin({ rev: 0, valoare: text }, usaLaCerere);
  return r.ok ? (r.doc ? { ok: true, doc: r.doc } : { ok: false, motiv: 'documentul lipsește' }) : r;
}

/**
 * Textele versiunilor păstrate ale TUTUROR proiectelor din browser, fără ușă, date pe rând lui `laText` (ADR 0272, ADR 0310:
 * curățarea imaginilor și a reliefurilor le citește amprentele). **Toate proiectele, nu doar cel al filei** (ADR 0370 §7):
 * altfel fila unui proiect ar șterge resursele celorlalte. Pe rând, cu un cursor: cu multe proiecte, toate textele deodată
 * ar ține zeci de MB. `laText` e sincronă (tranzacția se închide dacă se așteaptă altceva între două texte). O bază fără
 * proiecte nu dă niciun text.
 */
export async function citesteVersiunile(laText: (text: unknown) => void, idb: IDBFactory = indexedDB): Promise<void> {
  const db = await deschideBaza(idb);
  try {
    await new Promise<void>((ok, eroare) => {
      const r = db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).openCursor();
      r.onsuccess = () => {
        const c = r.result;
        if (!c) { ok(); return; }
        try {
          laText(c.value);
        } catch (e) {
          eroare(e);
          return;
        }
        c.continue();
      };
      r.onerror = () => { eroare(r.error ?? new Error('IndexedDB')); };
    });
  } finally {
    db.close();
  }
}

async function citeste(db: IDBDatabase, id: string): Promise<Versiune | null> {
  return ultimaVersiune(db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI), id);
}

/** Sfârșitul unei tranzacții ca promisiune. */
export function terminata(tx: IDBTransaction): Promise<void> {
  return new Promise((ok, eroare) => {
    tx.oncomplete = () => { ok(); };
    tx.onerror = () => { eroare(tx.error ?? new Error('IndexedDB')); };
    tx.onabort = () => { eroare(tx.error ?? new Error('tranzacția a fost întreruptă')); };
  });
}

/**
 * Textele pieselor și ale foilor din ultima salvare, pe obiect (felia 3.Bv): documentul nu se schimbă pe loc (comenzile fac
 * obiecte noi), deci ce n-a fost atins nu se serializează din nou (la 100 000 de noduri, ~180 ms pe salvare). Se țin doar
 * cele de acum (felia 3.Bv-2): un text ținut cât obiectul ar fi crescut cu istoricul de anulare, ~1 GB după zeci de pași.
 */
let texte = new Map<object, string>();

/** JSON-ul canonic al documentului (aceiași octeți ca `jsonCanonic`), cu piesele și foile neatinse luate din salvarea de dinainte. */
export function textDocument(doc: Document): string {
  // Peste 2⁵², ușa nu-l mai primește (ADR 0155): o versiune care nu se mai deschide nu se scrie.
  if (doc.rev > 2 ** 52) throw Error('rev');
  const vechi = texte;
  texte = new Map();
  const tinut = (x: object): string => texte.set(x, vechi.get(x) ?? jsonCanonic(x)).get(x)!;
  const o = doc as unknown as Record<string, unknown>;
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) =>
    `${JSON.stringify(k)}:${k === 'piese' || k === 'foi' ? `[${(o[k] as object[]).map(tinut)}]` : jsonCanonic(o[k])}`)}}`;
}

function depozit(db: IDBDatabase, id: string, revCitita: number | null, canal: BroadcastChannel | null): DepozitProiect {
  // Scrierile pleacă în ordine: o salvare lentă nu e întrecută de una mai nouă. Cât o scriere e pe drum, cele cerute între
  // timp nu se mai adună fiecare: rămâne una singură, cu documentul cel mai nou (felia 3.Bv), și toate o așteaptă pe ea.
  let coada: Promise<unknown> = Promise.resolve();
  let urmator: Promise<Document> | null = null;
  let ultimul: Document;
  let asteptata = revCitita;
  return {
    scrie: (doc) => {
      ultimul = doc;
      urmator ??= coada.catch(() => undefined).then(async (): Promise<Document> => {
        urmator = null;
        const d = ultimul;
        // JSON-ul canonic aici, în coadă: o eroare a lui e o salvare eșuată, cu motiv, nu o cădere a aplicației.
        const text = textDocument(d);
        const tx = db.transaction(VERSIUNI, 'readwrite');
        const terminare = terminata(tx);
        const versiuni = tx.objectStore(VERSIUNI);
        const ultima = await ultimaVersiune(versiuni, id);
        if ((ultima?.rev ?? null) !== asteptata || (ultima && d.rev <= ultima.rev)) {
          tx.abort();
          await terminare.catch(() => undefined);
          throw new ConflictDeScriere('altă filă a salvat proiectul între timp');
        }
        versiuni.put(text, [id, d.rev]);
        // Versiunile mai vechi decât ultimele păstrate pleacă în aceeași tranzacție; cea scrisă acum e cea mai nouă.
        const chei = await cerere(versiuni.getAllKeys(INTERVAL(id)));
        for (const k of chei.slice(0, Math.max(0, chei.length - VERSIUNI_PASTRATE))) versiuni.delete(k);
        await terminare;
        asteptata = d.rev;
        canal?.postMessage({ rev: d.rev });
        return d;
      });
      return coada = urmator;
    },
  };
}

type Blocare = { readonly elibereaza: () => void };

/** Cere blocarea de scriitor a proiectului; `ifAvailable` nu așteaptă. Se ține până la `elibereaza` (sau închiderea filei). */
function cereBlocarea(id: string, asteapta: boolean, semnal?: AbortSignal): Promise<Blocare | null> {
  const locks = (navigator as Navigator & { locks?: LockManager }).locks;
  // Fără Web Locks (o origine nesigură), fila scrie, iar compararea reviziei la scriere o oprește să acopere pe altcineva.
  if (!locks) return Promise.resolve({ elibereaza: () => undefined });
  return new Promise((ok, eroare) => {
    let elibereaza = (): void => undefined;
    const tinut = new Promise<void>((r) => { elibereaza = r; });
    const optiuni: LockOptions = asteapta ? (semnal ? { signal: semnal } : {}) : { ifAvailable: true };
    locks.request(numeBlocare(id), optiuni, (lock) => {
      if (!lock) {
        ok(null);
        return undefined;
      }
      ok({ elibereaza });
      return tinut;
    }).catch((e: unknown) => { eroare(e); });
  });
}

function canalNou(id: string): BroadcastChannel | null {
  return typeof BroadcastChannel === 'function' ? new BroadcastChannel(numeCanal(id)) : null;
}

async function deschide(idb: IDBFactory, expirat: () => boolean, id: string): Promise<ProiectDeschis> {
  // Ușa pleacă odată cu baza, nu după citire: aduse în paralel, deschiderea nu așteaptă două drumuri unul după altul.
  const usa = usaLaCerere();
  usa.catch(() => undefined);
  const db = await deschideBaza(idb);
  const citita = await citeste(db, id);
  let d: Awaited<ReturnType<typeof documentDin>>;
  try {
    d = await documentDin(citita, () => usa);
  } catch (e) {
    db.close();
    return { mod: 'necitit-acum', motiv: `ușa de încărcare nu s-a putut aduce (${e instanceof Error ? e.message : String(e)})` };
  }
  if (!d.ok) {
    db.close();
    return { mod: 'nu-se-deschide', motiv: d.motiv };
  }
  const blocare = await cereBlocarea(id, false);
  if (expirat()) {
    // Răspunsul a venit după termen: aplicația a pornit deja în memorie. Nimic nu rămâne ținut.
    blocare?.elibereaza();
    db.close();
    return { mod: 'fara-memorie', motiv: 'deschiderea a depășit timpul', mediu: true };
  }
  if (blocare) {
    void navigator.storage?.persist?.().catch(() => false);
    return { mod: 'scriitor', doc: d.doc, depozit: depozit(db, id, citita?.rev ?? null, canalNou(id)) };
  }
  return {
    mod: 'doar-citire',
    doc: d.doc,
    urmareste: (u) => {
      const canal = canalNou(id);
      const oprire = new AbortController();
      let blocareTinuta: Blocare | null = null;
      let oprit = false;
      // Recitirea nu aruncă: o ușă care nu se poate aduce (rețeaua, o versiune nouă a aplicației; browserul ține minte
      // importul eșuat) devine „necitit”, cu motivul, nu o tăcere (recenzia A: fila rămânea pe versiunea veche, iar la
      // preluare ținea blocarea de scriitor fără să scrie).
      const reciteste = async (): Promise<{ ok: true; v: Versiune | null; doc: Document | null } | { ok: false; motiv: string }> => {
        try {
          const v = await citeste(db, id);
          const r = await documentDin(v, usaLaCerere);
          return r.ok ? { ok: true, v, doc: r.doc } : r;
        } catch (e) {
          return { ok: false, motiv: `proiectul nu s-a putut citi acum (rețeaua sau o versiune nouă a aplicației): reîncarcă pagina (${e instanceof Error ? e.message : String(e)})` };
        }
      };
      // Revizia pe care fila o are deja: o versiune se dă mai departe o singură dată.
      let revVazuta = citita?.rev ?? null;
      const urmeaza = (): void => {
        void reciteste().then((r) => {
          if (oprit) return;
          if (!r.ok) u.laNecitita(r.motiv);
          else if (r.doc && (r.v?.rev ?? null) !== revVazuta) {
            revVazuta = r.v?.rev ?? null;
            u.laVersiune(r.doc);
          }
        }, () => undefined);
      };
      if (canal) canal.onmessage = urmeaza;
      // Fila se abonează abia după prima desenare (`useEffect`): o versiune salvată între deschidere și abonare n-a avut
      // cui să-și trimită mesajul. O citire acum o prinde, altfel fila ar rămâne pe versiunea veche până la salvarea
      // următoare (văzut ca test instabil, o dată din zece).
      urmeaza();
      // Când fila care scrie se închide, blocarea vine aici: fila asta devine scriitorul, de la ultima versiune.
      cereBlocarea(id, true, oprire.signal).then(async (b) => {
        if (!b) return;
        if (oprit) { b.elibereaza(); return; }
        blocareTinuta = b;
        const r = await reciteste();
        if (oprit) return;
        if (!r.ok) {
          // Fila asta n-ar putea scrie fără să acopere o versiune pe care n-o înțelege: lasă blocarea altei file.
          b.elibereaza();
          blocareTinuta = null;
          if (canal) canal.onmessage = null;
          u.laNecitita(r.motiv);
          return;
        }
        // De-acum fila asta scrie: nu mai ascultă versiunile altora.
        if (canal) canal.onmessage = null;
        u.laScriitor(depozit(db, id, r.v?.rev ?? null, canal), r.doc);
      }, () => undefined);
      return () => {
        oprit = true;
        oprire.abort();
        blocareTinuta?.elibereaza();
        if (canal) canal.onmessage = null;
      };
    },
  };
}

/** Deschide proiectul cu id-ul dat (cel al filei, `proiectulFileiAcum`); fără id, proiectul de dinaintea ADR 0370. */
export async function deschideProiect(id: string = PROIECT_IMPLICIT): Promise<ProiectDeschis> {
  const idb = globalThis.indexedDB;
  if (!idb) return { mod: 'fara-memorie', motiv: 'browserul n-are IndexedDB', mediu: true };
  let expirat = false;
  let ceas: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      deschide(idb, () => expirat, id),
      new Promise<ProiectDeschis>((_, eroare) => {
        ceas = setTimeout(() => { expirat = true; eroare(new Error('deschiderea a depășit timpul')); }, TERMEN_MS);
      }),
    ]);
  } catch (e) {
    // Termenul: baza (sau ușa) n-a răspuns la timp. Proiectul poate exista: nu e „browserul fără memorie”.
    if (expirat) return { mod: 'necitit-acum', motiv: 'deschiderea a depășit timpul', mediu: true };
    const motiv = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    return eroareDeMediu(e) ? { mod: 'fara-memorie', motiv, mediu: true } : { mod: 'fara-memorie', motiv };
  } finally {
    clearTimeout(ceas);
  }
}
