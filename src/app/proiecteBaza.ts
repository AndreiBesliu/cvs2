/**
 * Baza listei proiectelor (ADR 0370 §1, felia 15.C↑a-2): IndexedDB `cncvs2-proiecte-lista`, cu o înregistrare pe proiect
 * (id-ul, numele, când a fost făcut și când a fost schimbat ultima oară). E doar un catalog: versiunile stau în
 * `cncvs2-proiecte` (`proiectLocal.ts`), iar o listă care lipsește sau e stricată se reface din cheile lor. Nimic de aici
 * nu e cerut la pornire: fereastra „Proiectele” și nota fiecărei salvări o aduc la cerere.
 *
 * De ce altă bază, nu un magazin nou în `cncvs2-proiecte`: baza aceea ar trece la versiunea 2, iar o filă rămasă deschisă
 * pe aplicația veche i-ar bloca deschiderea (ADR 0370, „Ce am respins”).
 */
import { CHEIE_PROIECT } from './proiectFila.ts';
import { parteTitlu } from './titluFila.ts';
import { esteProiectListat, idProiectNou, numeCurat, numeLiber, numeNou, refaLista, type ProiectListat } from './proiecteLista.ts';

const BAZA = 'cncvs2-proiecte-lista';
const PROIECTE = 'proiecte';
/** Făcut de pe acum pentru lista versiunilor (15.C↑c): un magazin adăugat mai târziu ar cere altă versiune a bazei. */
const VERSIUNI = 'versiuni';
const BAZA_VERSIUNI = 'cncvs2-proiecte';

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
  r.onupgradeneeded = () => {
    r.result.createObjectStore(PROIECTE, { keyPath: 'id' });
    r.result.createObjectStore(VERSIUNI);
  };
  return cerere(r);
}

/**
 * Id-urile proiectelor care au versiuni păstrate, din cheile `[id, rev]`. Baza versiunilor se deschide exact cum o face
 * aplicația (`proiectLocal.ts`): dacă n-ar exista încă, se creează cu magazinul ei, nu goală.
 */
async function idCuVersiuni(idb: IDBFactory): Promise<string[]> {
  const r = idb.open(BAZA_VERSIUNI, 1);
  r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(VERSIUNI)) r.result.createObjectStore(VERSIUNI); };
  const db = await cerere(r);
  try {
    const chei = await cerere(db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).getAllKeys());
    return chei.map((k) => (Array.isArray(k) ? String(k[0]) : ''));
  } finally {
    db.close();
  }
}

/**
 * Lista proiectelor din browser. Proiectele care au versiuni, dar nu sunt în listă (browserul de dinaintea listei, o
 * listă pierdută), primesc `prefix N` și se scriu în ea, ca numele să nu se schimbe de la o deschidere la alta. La fel
 * proiectul deschis în filă (`deschis`): există și înaintea primei lui salvări, deci stă mereu în listă.
 */
export async function citesteLista(prefix: string, deschis: string | null = null, idb: IDBFactory = indexedDB): Promise<ProiectListat[]> {
  const cuVersiuni = [...await idCuVersiuni(idb), ...(deschis === null ? [] : [deschis])];
  const db = await deschide(idb);
  try {
    const tx = db.transaction(PROIECTE, 'readwrite');
    const m = tx.objectStore(PROIECTE);
    const stiute = (await cerere(m.getAll())).filter(esteProiectListat);
    const lista = refaLista(stiute, cuVersiuni, prefix);
    for (const p of lista.slice(stiute.length)) m.put(p);
    await gata(tx);
    return lista;
  } finally {
    db.close();
  }
}

async function scrie(schimba: (lista: readonly ProiectListat[]) => ProiectListat | null, prefix: string, idb: IDBFactory): Promise<ProiectListat | null> {
  const lista = await citesteLista(prefix, null, idb);
  const p = schimba(lista);
  if (!p) return null;
  const db = await deschide(idb);
  try {
    const tx = db.transaction(PROIECTE, 'readwrite');
    tx.objectStore(PROIECTE).put(p);
    await gata(tx);
    return p;
  } finally {
    db.close();
  }
}

/** Un proiect nou în listă, cu numele dat (curățat; unul folosit primește „(2)”) sau, fără nume, cu `prefix N`. */
export async function adaugaProiect(nume: string, prefix: string, acum: number, idb: IDBFactory = indexedDB): Promise<ProiectListat> {
  const p = await scrie((lista) => {
    const nume_ = lista.map((x) => x.nume);
    const curat = numeCurat(nume);
    return { id: idProiectNou(lista.map((x) => x.id)), nume: curat === null ? numeNou(nume_, prefix) : numeLiber(curat, nume_), creat: acum, schimbat: null };
  }, prefix, idb);
  if (!p) throw new Error('proiectul nu s-a putut adăuga');
  return p;
}

/** Numele nou al unui proiect; null dacă textul nu e un nume sau proiectul nu e în listă (nimic nu se scrie). */
export function redenumeste(id: string, nume: string, prefix: string, idb: IDBFactory = indexedDB): Promise<ProiectListat | null> {
  return scrie((lista) => {
    const p = lista.find((x) => x.id === id);
    const curat = numeCurat(nume);
    return p && curat !== null ? { ...p, nume: numeLiber(curat, lista.filter((x) => x.id !== id).map((x) => x.nume)) } : null;
  }, prefix, idb);
}

/** Proiectul a fost salvat acum: lista ține minte când (ordinea din fereastră). Un proiect care nu e în listă intră în ea. */
export async function noteazaSalvarea(id: string, acum: number, prefix: string, idb: IDBFactory = indexedDB): Promise<void> {
  // Drumul obișnuit, la fiecare salvare: proiectul e în listă, deci o singură tranzacție, fără baza versiunilor.
  const db = await deschide(idb);
  try {
    const tx = db.transaction(PROIECTE, 'readwrite');
    const m = tx.objectStore(PROIECTE);
    const p: unknown = await cerere(m.get(id));
    if (esteProiectListat(p)) m.put({ ...p, schimbat: acum } satisfies ProiectListat);
    await gata(tx);
    if (esteProiectListat(p)) return;
  } finally {
    db.close();
  }
  // Proiectul nu e încă în listă (browserul de dinaintea ei): lista se reface din versiuni, apoi ține minte salvarea.
  await citesteLista(prefix, id, idb);
  await scrie((lista) => {
    const p = lista.find((x) => x.id === id);
    return p ? { ...p, schimbat: acum } : null;
  }, prefix, idb);
}

/** Adresa la care fila deschide proiectul `id` (ancora câștigă în fața proiectului ținut de filă și de browser). */
export const adresaProiect = (id: string): string => `${location.pathname}${location.search}#proiect=${id}`;

/**
 * Trece fila pe proiectul `id`: îl ține minte și reîncarcă. Reîncărcarea pornește curat stiva de anulare, workerele și
 * memoriile de calcul (ADR 0370 §2); totul e deja salvat, fiindcă fiecare schimbare se salvează singură.
 */
export function treciPeProiect(id: string): void {
  for (const m of [() => sessionStorage, () => localStorage]) {
    try { m().setItem(CHEIE_PROIECT, id); } catch { /* fără memorie: ancora îl duce */ }
  }
  location.hash = `#proiect=${id}`;
  location.reload();
}

/** Numele proiectului filei, în titlul filei browserului (ADR 0370 §6): „Raft · CNC Vector Studio”. */
export const titluProiect = (nume: string | null): void => { parteTitlu('proiect', nume); };

/** Citește numele proiectului filei din listă și îl pune în titlul filei; fără listă (browserul fără memorie), titlul rămâne. */
export async function puneTitlulProiectului(id: string, prefix: string, idb: IDBFactory = indexedDB): Promise<void> {
  titluProiect((await citesteLista(prefix, id, idb)).find((p) => p.id === id)?.nume ?? null);
}

