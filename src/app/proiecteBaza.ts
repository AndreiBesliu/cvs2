/**
 * Baza listei proiectelor (ADR 0370 §1, felia 15.C↑a-2): IndexedDB `cncvs2-proiecte-lista`, cu o înregistrare pe proiect
 * (id-ul, numele, când a fost făcut și când a fost schimbat ultima oară). E doar un catalog: versiunile stau în
 * `cncvs2-proiecte` (`proiectLocal.ts`), iar o listă care lipsește sau e stricată se reface din cheile lor. Nimic de aici
 * nu e cerut la pornire: fereastra „Proiectele” și nota fiecărei salvări o aduc la cerere.
 *
 * De ce altă bază, nu un magazin nou în `cncvs2-proiecte`: baza aceea ar trece la versiunea 2, iar o filă rămasă deschisă
 * pe aplicația veche i-ar bloca deschiderea (ADR 0370, „Ce am respins”).
 */
import type { Document } from '../model/document.ts';
import { dezleaga } from './legaturiBaza.ts';
import { CHEIE_PROIECT, numeBlocare } from './proiectFila.ts';
import { parteTitlu } from './titluFila.ts';
import { VERSIUNI_PASTRATE } from './proiectLocal.ts';
import {
  active, deGolit, esteNotaVersiune, esteProiectListat, idProiectNou, notaVersiune, noteDeSters, numeCurat, numeLiber, numeNou, randuriVersiuni, refaLista,
  type LegaturaCont, type NotaVersiune, type ProiectListat, type RandVersiune,
} from './proiecteLista.ts';

const BAZA = 'cncvs2-proiecte-lista';
const PROIECTE = 'proiecte';
/**
 * Notele versiunilor (ADR 0370 §5, felia 15.C↑c): sub cheia `[id, rev]`, când a fost scrisă versiunea și de ce acțiune.
 * Magazinul are același nume ca al versiunilor din `cncvs2-proiecte` și e făcut odată cu baza listei.
 */
const VERSIUNI = 'versiuni';
const BAZA_VERSIUNI = 'cncvs2-proiecte';
/** Cheile unui proiect, `[id, rev]`, în baza versiunilor și în notele lor. */
const versiunile = (id: string): IDBKeyRange => IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]);
const revizia = (cheie: IDBValidKey): number => (Array.isArray(cheie) && typeof cheie[1] === 'number' ? cheie[1] : Number.NaN);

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
    const nume_ = active(lista).map((x) => x.nume);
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
    return p && curat !== null ? { ...p, nume: numeLiber(curat, active(lista).filter((x) => x.id !== id).map((x) => x.nume)) } : null;
  }, prefix, idb);
}

/** Versiunea abia salvată: revizia ei și acțiunea în timpul căreia s-a scris documentul (null: în afara oricărei acțiuni). */
export interface VersiuneSalvata {
  readonly rev: number;
  readonly actiune: string | null;
}

/**
 * Proiectul a fost salvat acum: lista ține minte când (ordinea din fereastră) și, pentru versiunea scrisă, nota ei (când
 * și de ce acțiune, ADR 0370 §5); notele se țin cât versiunile. Un proiect care nu e în listă intră în ea.
 */
export async function noteazaSalvarea(id: string, acum: number, prefix: string, versiune: VersiuneSalvata | null = null, idb: IDBFactory = indexedDB): Promise<void> {
  // Drumul obișnuit, la fiecare salvare: proiectul e în listă, deci o singură tranzacție, fără baza versiunilor.
  const db = await deschide(idb);
  try {
    const tx = db.transaction([PROIECTE, VERSIUNI], 'readwrite');
    const m = tx.objectStore(PROIECTE);
    const p: unknown = await cerere(m.get(id));
    if (esteProiectListat(p)) m.put({ ...p, schimbat: acum } satisfies ProiectListat);
    if (versiune) {
      const note = tx.objectStore(VERSIUNI);
      note.put(notaVersiune(acum, versiune.actiune), [id, versiune.rev]);
      const chei = await cerere(note.getAllKeys(versiunile(id)));
      for (const rev of noteDeSters(chei.map(revizia), VERSIUNI_PASTRATE)) note.delete([id, rev]);
    }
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

/**
 * Ține în listă foaia pe scurt și miniatura proiectului (ADR 0370 §1): desenul foii `indexFoaie` din documentul dat.
 * Desenul se face în bucata lui, adusă aici; înregistrarea se schimbă într-o singură tranzacție, ca o salvare, o
 * redenumire sau o ștergere venite între timp să nu se piardă.
 */
export async function tineMiniatura(id: string, doc: Document, indexFoaie: number, prefix: string, idb: IDBFactory = indexedDB): Promise<void> {
  const m = await import('./miniatura.ts');
  const foaie = m.foaiePeScurt(doc, indexFoaie), desen = m.miniatura(doc, indexFoaie);
  if (!foaie || desen === null) return;
  // Proiectul filei intră în listă și înaintea primei lui salvări.
  await citesteLista(prefix, id, idb);
  const db = await deschide(idb);
  try {
    const tx = db.transaction(PROIECTE, 'readwrite');
    const magazin = tx.objectStore(PROIECTE);
    const p: unknown = await cerere(magazin.get(id));
    if (esteProiectListat(p)) magazin.put({ ...p, foaie, miniatura: desen } satisfies ProiectListat);
    await gata(tx);
  } finally {
    db.close();
  }
}

/**
 * Leagă proiectul de cel din cont (ADR 0371 §1, felia 15.C↑e-3), după o salvare în cont sau o aducere de acolo; `null` îl
 * dezleagă. Într-o singură tranzacție, ca o salvare sau o redenumire venite între timp să nu se piardă. Un proiect care nu
 * e în listă rămâne neatins.
 */
export async function leagaDeCont(id: string, cont: LegaturaCont | null, idb: IDBFactory = indexedDB): Promise<void> {
  const db = await deschide(idb);
  try {
    const tx = db.transaction(PROIECTE, 'readwrite');
    const magazin = tx.objectStore(PROIECTE);
    const p: unknown = await cerere(magazin.get(id));
    if (esteProiectListat(p)) {
      const { cont: _vechi, ...rest } = p;
      magazin.put((cont === null ? rest : { ...rest, cont }) satisfies ProiectListat);
    }
    await gata(tx);
  } finally {
    db.close();
  }
}

/** Cât se așteaptă după ultima salvare până se face miniatura: cât omul desenează, nu se lucrează nimic în plus. */
const PAUZA_MINIATURA_MS = 3000;
let ceasMiniatura: ReturnType<typeof setTimeout> | undefined;

/**
 * După o salvare a proiectului filei: lista ține minte clipa și nota versiunii scrise (acțiunea care a scris documentul),
 * pe loc, și, la `PAUZA_MINIATURA_MS` după ultima salvare, desenul foii active (din documentul și foaia salvării aceleia).
 */
export function dupaSalvare(id: string, acum: number, prefix: string, doc: Document, indexFoaie: number, actiune: string | null = null): Promise<void> {
  clearTimeout(ceasMiniatura);
  ceasMiniatura = setTimeout(() => { void tineMiniatura(id, doc, indexFoaie, prefix).catch(() => undefined); }, PAUZA_MINIATURA_MS);
  return noteazaSalvarea(id, acum, prefix, { rev: doc.rev, actiune });
}

function deschideVersiunile(idb: IDBFactory): Promise<IDBDatabase> {
  const r = idb.open(BAZA_VERSIUNI, 1);
  r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(VERSIUNI)) r.result.createObjectStore(VERSIUNI); };
  return cerere(r);
}

/** Ultima versiune păstrată a proiectului: textul ei (JSON-ul canonic) și revizia; null dacă încă nu s-a desenat în el. */
export async function ultimaVersiune(id: string, idb: IDBFactory = indexedDB): Promise<{ readonly rev: number; readonly text: string } | null> {
  const db = await deschideVersiunile(idb);
  try {
    const c = await cerere(db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).openCursor(versiunile(id), 'prev'));
    return c && typeof c.value === 'string' ? { rev: (c.key as [string, number])[1], text: c.value } : null;
  } finally {
    db.close();
  }
}

/** Revizia ultimei versiuni păstrate a proiectului, fără textul ei; null dacă încă nu s-a desenat în el. */
export async function ultimaRevizie(id: string, idb: IDBFactory = indexedDB): Promise<number | null> {
  const db = await deschideVersiunile(idb);
  try {
    const c = await cerere(db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).openKeyCursor(versiunile(id), 'prev'));
    const rev = c ? revizia(c.key) : Number.NaN;
    return Number.isNaN(rev) ? null : rev;
  } finally {
    db.close();
  }
}

/**
 * Versiunile păstrate ale proiectului (ADR 0370 §5), cea mai nouă întâi, fiecare cu nota ei, cât o știe lista. O notă
 * stricată se sare: versiunea se vede doar cu revizia.
 */
export async function versiunileProiectului(id: string, idb: IDBFactory = indexedDB): Promise<RandVersiune[]> {
  const v = await deschideVersiunile(idb);
  let revizii: number[];
  try {
    revizii = (await cerere(v.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).getAllKeys(versiunile(id)))).map(revizia);
  } finally {
    v.close();
  }
  const db = await deschide(idb);
  try {
    const m = db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI);
    const [chei, valori] = await Promise.all([cerere(m.getAllKeys(versiunile(id))), cerere(m.getAll(versiunile(id)) as IDBRequest<unknown[]>)]);
    const note = new Map<number, NotaVersiune>();
    chei.forEach((k, i) => {
      const n = valori[i];
      if (esteNotaVersiune(n)) note.set(revizia(k), n);
    });
    return randuriVersiuni(revizii, note);
  } finally {
    db.close();
  }
}

/** Textul unei versiuni păstrate (JSON-ul canonic), sau null dacă nu mai e păstrată. */
export async function textVersiune(id: string, rev: number, idb: IDBFactory = indexedDB): Promise<string | null> {
  const db = await deschideVersiunile(idb);
  try {
    const v: unknown = await cerere(db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).get([id, rev]));
    return typeof v === 'string' ? v : null;
  } finally {
    db.close();
  }
}

/**
 * Un proiect nou din documentul unui fișier deschis (ADR 0370 §4): intră în listă cu numele dat (unul folosit primește
 * „(2)”), cu textul documentului ca primă versiune, sub revizia lui, și cu desenul primei foi pe cartonaș. Nu acoperă nimic.
 */
export async function proiectDinDocument(text: string, doc: Document, nume: string, prefix: string, acum: number, idb: IDBFactory = indexedDB): Promise<ProiectListat> {
  const p = await adaugaProiect(nume, prefix, acum, idb);
  const db = await deschideVersiunile(idb);
  try {
    const tx = db.transaction(VERSIUNI, 'readwrite');
    tx.objectStore(VERSIUNI).put(text, [p.id, doc.rev]);
    await gata(tx);
  } finally {
    db.close();
  }
  await tineMiniatura(p.id, doc, 0, prefix, idb);
  return (await citesteLista(prefix, null, idb)).find((x) => x.id === p.id) ?? p;
}

/**
 * Proiectul e deschis, cu scriere, în vreo filă a browserului: fila care îl scrie îi ține blocarea (`proiectLocal.ts`).
 * Fără Web Locks (o origine nesigură) nu se poate ști, deci nu oprește nimic.
 */
export async function eDeschis(id: string): Promise<boolean> {
  const locks = (navigator as Navigator & { locks?: LockManager }).locks;
  if (!locks) return false;
  return ((await locks.query()).held ?? []).some((l) => l.name === numeBlocare(id));
}

/**
 * O copie a proiectului (ADR 0370 §6): ultima lui versiune, sub un id nou, cu numele lui și „(2)”. Resursele (imaginile,
 * reliefurile) nu se copiază: stau în browser după amprentă, deci copia le folosește pe aceleași. Null dacă proiectul nu
 * e în listă.
 */
export async function duplica(id: string, prefix: string, acum: number, idb: IDBFactory = indexedDB): Promise<ProiectListat | null> {
  const lista = await citesteLista(prefix, id, idb);
  const sursa = lista.find((x) => x.id === id);
  if (!sursa) return null;
  const copie: ProiectListat = {
    id: idProiectNou(lista.map((x) => x.id)), nume: numeLiber(sursa.nume, active(lista).map((x) => x.nume)), creat: acum, schimbat: null,
    ...(sursa.foaie ? { foaie: sursa.foaie } : {}), ...(sursa.miniatura ? { miniatura: sursa.miniatura } : {}),
  };
  const db = await deschideVersiunile(idb);
  try {
    const tx = db.transaction(VERSIUNI, 'readwrite');
    const m = tx.objectStore(VERSIUNI);
    const ultima = await cerere(m.openCursor(versiunile(id), 'prev'));
    // Un proiect în care încă nu s-a desenat n-are versiuni: copia lui e tot un proiect gol.
    if (ultima) m.put(ultima.value, [copie.id, (ultima.key as [string, number])[1]]);
    await gata(tx);
  } finally {
    db.close();
  }
  await scrie(() => copie, prefix, idb);
  return copie;
}

/**
 * Mută proiectul în „Proiecte șterse” (ADR 0370 §8): versiunile și resursele lui rămân, iar de acolo se poate readuce
 * `ZILE_COS` zile. Unul deschis în vreo filă nu se șterge. Dacă era ultimul proiect deschis în browser, locul lui îl ia
 * proiectul filei din care a fost șters (`fila`): altfel o filă nouă s-ar deschide chiar pe proiectul șters.
 */
export async function sterge(id: string, prefix: string, acum: number, fila: string | null = null, idb: IDBFactory = indexedDB): Promise<'ok' | 'deschis' | 'lipsa'> {
  if (await eDeschis(id)) return 'deschis';
  const p = await scrie((lista) => {
    const x = lista.find((y) => y.id === id);
    return x && x.sters === undefined ? { ...x, sters: acum } : null;
  }, prefix, idb);
  if (!p) return 'lipsa';
  if (fila !== null && fila !== id) {
    try { if (localStorage.getItem(CHEIE_PROIECT) === id) localStorage.setItem(CHEIE_PROIECT, fila); } catch { /* fără memorie: nimic de mutat */ }
  }
  return 'ok';
}

/** Readuce un proiect din „Proiecte șterse”; dacă numele lui a fost luat între timp, primește „(2)”. */
export function readu(id: string, prefix: string, idb: IDBFactory = indexedDB): Promise<ProiectListat | null> {
  return scrie((lista) => {
    const x = lista.find((y) => y.id === id);
    if (!x || x.sters === undefined) return null;
    const { sters: _sters, ...rest } = x;
    return { ...rest, nume: numeLiber(x.nume, active(lista).map((y) => y.nume)) };
  }, prefix, idb);
}

/**
 * Șterge de tot un proiect: versiunile lui, înregistrarea din listă și legătura cu fișierul lui. Nu se mai poate readuce. Resursele pe care nu le
 * mai folosește niciun proiect pleacă la curățarea lor obișnuită. Unul deschis în vreo filă nu se șterge.
 */
export async function stergeDeTot(id: string, idb: IDBFactory = indexedDB): Promise<'ok' | 'deschis'> {
  if (await eDeschis(id)) return 'deschis';
  const v = await deschideVersiunile(idb);
  try {
    const tx = v.transaction(VERSIUNI, 'readwrite');
    tx.objectStore(VERSIUNI).delete(versiunile(id));
    await gata(tx);
  } finally {
    v.close();
  }
  const db = await deschide(idb);
  try {
    const tx = db.transaction([PROIECTE, VERSIUNI], 'readwrite');
    tx.objectStore(PROIECTE).delete(id);
    tx.objectStore(VERSIUNI).delete(versiunile(id));
    await gata(tx);
  } finally {
    db.close();
  }
  // Legătura cu fișierul lui (ADR 0370 §4, felia 15.C↑d); fișierul de pe disc rămâne.
  await dezleaga(id, idb);
  return 'ok';
}

/**
 * Golește coșul (ADR 0370 §8), la curățarea de la pornire: proiectele șterse de cel puțin `ZILE_COS` zile pleacă de tot.
 * Întoarce câte au plecat. O bază a listei care nu există nu se creează.
 */
export async function golesteCosul(acum: number, prefix: string, idb: IDBFactory = indexedDB): Promise<number> {
  if (typeof idb.databases === 'function' && !(await idb.databases()).some((d) => d.name === BAZA)) return 0;
  let plecate = 0;
  for (const id of deGolit(await citesteLista(prefix, null, idb), acum)) {
    if ((await stergeDeTot(id, idb)) === 'ok') plecate += 1;
  }
  return plecate;
}

/** Adresa la care fila deschide proiectul `id` (ancora câștigă în fața proiectului ținut de filă și de browser). */
export const adresaProiect = (id: string): string => `${location.pathname}${location.search}#proiect=${id}`;

/**
 * Trece fila pe proiectul `id`: îl ține minte și reîncarcă. Reîncărcarea pornește curat stiva de anulare, workerele și
 * memoriile de calcul (ADR 0370 §2); totul e deja salvat, fiindcă fiecare schimbare se salvează singură.
 */
export function treciPeProiect(id: string): void {
  const inainte = location.hash;
  const laLoc = [() => sessionStorage, () => localStorage].map((m) => {
    try {
      const s = m(), vechi = s.getItem(CHEIE_PROIECT);
      s.setItem(CHEIE_PROIECT, id);
      return () => { if (vechi === null) s.removeItem(CHEIE_PROIECT); else s.setItem(CHEIE_PROIECT, vechi); };
    } catch {
      return () => undefined;
    }
  });
  location.hash = `#proiect=${id}`;
  location.reload();
  // Alt `beforeunload` (o extensie cu lucru nesalvat) poate opri reîncărcarea. Semnul sigur că fila a rămas e un gest al
  // omului pe ea (cât e deschis dialogul browserului, pagina nu primește niciunul; felia 3.Bv-3): atunci adresa și memoria
  // se pun la loc. Dacă pagina pleacă, cererea ei are deja ancora nouă, iar pornirea o ține minte.
  const ramas = new AbortController();
  const laLocAcum = (): void => {
    ramas.abort();
    history.replaceState(history.state, '', `${location.pathname}${location.search}${inainte}`);
    for (const p of laLoc) p();
  };
  for (const tip of ['pointerdown', 'keydown']) addEventListener(tip, laLocAcum, { capture: true, signal: ramas.signal });
}

/** Numele proiectului filei, în titlul filei browserului (ADR 0370 §6): „Raft · CNC Vector Studio”. */
export const titluProiect = (nume: string | null): void => { parteTitlu('proiect', nume); };

/**
 * La pornirea filei: citește numele proiectului ei din listă și îl pune în titlul filei; fără listă (browserul fără
 * memorie), titlul rămâne. Un proiect din „Proiecte șterse”, deschis din nou (din adresa lui, dintr-o filă readusă de
 * browser), se întoarce întâi în listă: un proiect în care se lucrează nu e șters.
 */
/** Legătura proiectului cu cel din cont (ADR 0371 §3), din înregistrarea lui; fără ea (sau fără proiect), null. */
export async function legaturaContului(id: string, idb: IDBFactory = indexedDB): Promise<LegaturaCont | null> {
  const db = await deschide(idb);
  try {
    const p: unknown = await cerere(db.transaction(PROIECTE, 'readonly').objectStore(PROIECTE).get(id));
    return esteProiectListat(p) ? p.cont ?? null : null;
  } finally {
    db.close();
  }
}

export async function puneTitlulProiectului(id: string, prefix: string, idb: IDBFactory = indexedDB): Promise<void> {
  const lista = await citesteLista(prefix, id, idb);
  const p = lista.find((x) => x.id === id);
  titluProiect((p?.sters === undefined ? p : await readu(id, prefix, idb))?.nume ?? null);
}

