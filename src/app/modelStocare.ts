/**
 * Baza modelelor 3D (ADR 0350 §2, felia 20.1↑c): rețelele canonice („CVM1”…, ADR 0351) stau în afara documentului, în
 * IndexedDB `cncvs2-modele`, după amprenta SHA-256 (cheia), ca dalele reliefului și imaginile foilor (ADR 0272). Documentul
 * ține doar amprenta (`forma.retea`); versiunile proiectului și pașii de anulare împart aceeași rețea.
 *
 * Curățarea (`curataLaPornire`) se face la pornire, în fila care scrie: o rețea pe care n-o folosește nici documentul, nici
 * vreo versiune păstrată, pusă de cel puțin o zi, se șterge. Cele folosite se citesc din textul documentelor, fără ușă, deci
 * modulul nu depinde de schema documentului. În timpul lucrului nu se șterge nimic (Ctrl+Z poate aduce un model înapoi).
 */
import { citesteVersiunile } from './proiectVersiuni.ts';
import { PASTRATA_CEL_PUTIN_MS } from './imaginiFoaie.ts';

const BAZA = 'cncvs2-modele';
const RETELE = 'retele';
const AMPRENTA = /^[0-9a-f]{64}$/;

/** O rețea păstrată: octeții ei canonici („CVM1”…) și când a fost pusă întâi. */
export interface ReteaPastrata { readonly amprenta: string; readonly octeti: Uint8Array<ArrayBuffer>; readonly la: number }

const cerere = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, eroare) => {
  r.onsuccess = () => { ok(r.result); };
  r.onerror = () => { eroare(r.error); };
});
const gata = (tx: IDBTransaction): Promise<void> => new Promise((ok, eroare) => {
  tx.oncomplete = () => { ok(); };
  tx.onerror = () => { eroare(tx.error); };
  tx.onabort = () => { eroare(tx.error ?? new Error('tranzacția s-a oprit')); };
});

function deschide(idb: IDBFactory): Promise<IDBDatabase> {
  const r = idb.open(BAZA, 1);
  // Indexul orei: curățarea citește cheile și orele fără octeți (o rețea poate avea sute de MB).
  r.onupgradeneeded = () => { r.result.createObjectStore(RETELE, { keyPath: 'amprenta' }).createIndex('la', 'la'); };
  return cerere(r);
}

const esteRetea = (x: unknown): x is ReteaPastrata => typeof x === 'object' && x !== null
  && typeof (x as ReteaPastrata).amprenta === 'string' && (x as ReteaPastrata).octeti instanceof Uint8Array && typeof (x as ReteaPastrata).la === 'number';

/** Păstrează o rețea (octeții canonici, după amprentă). Una deja păstrată rămâne, cu ora primei puneri. */
export async function pastreazaRetea(amprenta: string, octeti: Uint8Array<ArrayBuffer>, idb: IDBFactory = indexedDB): Promise<void> {
  const db = await deschide(idb);
  try {
    const tx = db.transaction(RETELE, 'readwrite'), st = tx.objectStore(RETELE);
    if ((await cerere(st.count(amprenta))) === 0) st.put({ amprenta, octeti, la: Date.now() } satisfies ReteaPastrata);
    await gata(tx);
  } finally {
    db.close();
  }
}

/** Octeții unei rețele păstrate, sau null dacă lipsește (ștearsă, sau un proiect adus din alt browser). */
export async function citesteRetea(amprenta: string, idb: IDBFactory = indexedDB): Promise<Uint8Array<ArrayBuffer> | null> {
  const db = await deschide(idb);
  try {
    const r: unknown = await cerere(db.transaction(RETELE).objectStore(RETELE).get(amprenta));
    return esteRetea(r) ? r.octeti : null;
  } finally {
    db.close();
  }
}

/**
 * Pură: amprentele rețelelor din textele documentelor (JSON-ul salvat), citite fără ușă: orice obiect `tip: 'model'` cu
 * `retea` care arată ca o amprentă. Un text stricat ori străin nu are niciuna.
 */
export function modeleDinTexte(texte: Iterable<unknown>): Set<string> {
  const s = new Set<string>();
  const umbla = (x: unknown, adancime: number): void => {
    if (adancime > 256 || typeof x !== 'object' || x === null) return;
    if (Array.isArray(x)) { for (const e of x as unknown[]) umbla(e, adancime + 1); return; }
    const o = x as Record<string, unknown>;
    const r = o['retea'];
    if (o['tip'] === 'model' && typeof r === 'string' && AMPRENTA.test(r)) s.add(r);
    for (const v of Object.values(o)) umbla(v, adancime + 1);
  };
  for (const t of texte) {
    if (typeof t !== 'string' || !t.includes('"model"')) continue;
    try { umbla(JSON.parse(t), 0); } catch { /* un text stricat nu are modele */ }
  }
  return s;
}

/** Pură: ce se șterge: rețelele nefolosite, puse înainte de `pana`. */
export function modeleDeSters(pastrate: Iterable<{ readonly amprenta: string; readonly la: number }>, folosite: ReadonlySet<string>, pana: number): string[] {
  const s: string[] = [];
  for (const r of pastrate) if (r.la < pana && !folosite.has(r.amprenta)) s.push(r.amprenta);
  return s;
}

/**
 * Curățarea la pornire (ADR 0350 §2), în fila care scrie: rețelele pe care nu le folosește nici documentul de acum, nici
 * vreo versiune păstrată, puse de cel puțin o zi. O bază care nu există nu se creează.
 */
export async function curataLaPornire(doc: unknown, idb: IDBFactory = indexedDB): Promise<number> {
  if (typeof idb.databases === 'function' && !(await idb.databases()).some((d) => d.name === BAZA)) return 0;
  const folosite = modeleDinTexte([JSON.stringify(doc)]);
  // Versiunile tuturor proiectelor (ADR 0370): o rețea folosită de alt proiect nu se șterge.
  await citesteVersiunile((text) => { for (const r of modeleDinTexte([text])) folosite.add(r); }, idb);
  const db = await deschide(idb);
  try {
    const tx = db.transaction(RETELE, 'readwrite');
    const pastrate: { amprenta: string; la: number }[] = [];
    await new Promise<void>((ok, eroare) => {
      const r = tx.objectStore(RETELE).index('la').openKeyCursor();
      r.onsuccess = () => {
        const c = r.result;
        if (!c) { ok(); return; }
        if (typeof c.primaryKey === 'string' && typeof c.key === 'number') pastrate.push({ amprenta: c.primaryKey, la: c.key });
        c.continue();
      };
      r.onerror = () => { eroare(r.error); };
    });
    const s = modeleDeSters(pastrate, folosite, Date.now() - PASTRATA_CEL_PUTIN_MS);
    for (const k of s) tx.objectStore(RETELE).delete(k);
    await gata(tx);
    return s.length;
  } finally {
    db.close();
  }
}
