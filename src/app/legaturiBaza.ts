/**
 * Baza legăturilor proiect–fișier (ADR 0370 §4, felia 15.C↑d): IndexedDB `cncvs2-proiecte-fisiere`, cu o înregistrare pe
 * proiectul legat (mânerul fișierului, numele lui, ce s-a scris ultima oară). Mânerul (`FileSystemFileHandle`) se ține ca
 * atare: browserul îl păstrează între sesiuni și cere din nou voia de scriere când e nevoie.
 *
 * De ce altă bază, nu un magazin nou în lista proiectelor: baza listei ar trece la versiunea 2, iar o filă rămasă deschisă pe
 * aplicația veche i-ar bloca deschiderea (ca la ADR 0370, „Ce am respins”). Nimic de aici nu e cerut la pornire, iar baza se
 * face abia la prima legătură: cine doar citește sau șterge n-o creează.
 */
import { esteLegatura, type LegaturaFisier } from './legaturaFisier.ts';

const BAZA = 'cncvs2-proiecte-fisiere';
const LEGATURI = 'legaturi';

export type Legatura = LegaturaFisier<FileSystemFileHandle>;

const cerere = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, eroare) => {
  r.onsuccess = () => { ok(r.result); };
  r.onerror = () => { eroare(r.error ?? new Error('IndexedDB')); };
});
const gata = (tx: IDBTransaction): Promise<void> => new Promise((ok, eroare) => {
  tx.oncomplete = () => { ok(); };
  tx.onerror = () => { eroare(tx.error ?? new Error('IndexedDB')); };
  tx.onabort = () => { eroare(tx.error ?? new Error('tranzacția s-a oprit')); };
});

function deschide(idb: IDBFactory): Promise<IDBDatabase> {
  const r = idb.open(BAZA, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore(LEGATURI, { keyPath: 'id' }); };
  return cerere(r);
}

/** Baza există deja; fără lista bazelor (un browser vechi), se presupune că da. */
async function exista(idb: IDBFactory): Promise<boolean> {
  return typeof idb.databases !== 'function' || (await idb.databases()).some((b) => b.name === BAZA);
}

/** O înregistrare e o legătură doar cu forma ei și cu un mâner adevărat de fișier. */
const buna = (x: unknown): x is Legatura => esteLegatura(x) && typeof FileSystemFileHandle === 'function' && x.maner instanceof FileSystemFileHandle;

/** Toate legăturile ținute. Fără bază (nimeni n-a legat încă nimic), niciuna. */
export async function citesteLegaturile(idb: IDBFactory = indexedDB): Promise<Legatura[]> {
  if (!(await exista(idb))) return [];
  const db = await deschide(idb);
  try {
    return (await cerere(db.transaction(LEGATURI, 'readonly').objectStore(LEGATURI).getAll() as IDBRequest<unknown[]>)).filter(buna);
  } finally {
    db.close();
  }
}

/** Legătura unui proiect, sau null. */
export async function legatura(id: string, idb: IDBFactory = indexedDB): Promise<Legatura | null> {
  if (!(await exista(idb))) return null;
  const db = await deschide(idb);
  try {
    const l: unknown = await cerere(db.transaction(LEGATURI, 'readonly').objectStore(LEGATURI).get(id));
    return buna(l) ? l : null;
  } finally {
    db.close();
  }
}

/** Ține legătura (una pe proiect: cea nouă o înlocuiește pe cea veche). */
export async function tineLegatura(l: Legatura, idb: IDBFactory = indexedDB): Promise<void> {
  const db = await deschide(idb);
  try {
    const tx = db.transaction(LEGATURI, 'readwrite');
    tx.objectStore(LEGATURI).put(l);
    await gata(tx);
  } finally {
    db.close();
  }
}

/** Scoate legătura unui proiect; fișierul de pe disc nu se atinge. */
export async function dezleaga(id: string, idb: IDBFactory = indexedDB): Promise<void> {
  if (!(await exista(idb))) return;
  const db = await deschide(idb);
  try {
    const tx = db.transaction(LEGATURI, 'readwrite');
    tx.objectStore(LEGATURI).delete(id);
    await gata(tx);
  } finally {
    db.close();
  }
}
