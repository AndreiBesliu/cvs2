/**
 * Felia 15.C↑a-1 (ADR 0370 §1–§2, §7): depozitul pe proiecte, fără interfață. Browserul ține mai multe proiecte, fiecare cu
 * versiunile lui sub cheia `[id, rev]`, cu blocarea de scriitor și canalul lui; proiectul de până acum rămâne sub `proiect`.
 * Un al doilea proiect se deschide deocamdată doar din adresă (`#proiect=<id>`): lista și fereastra vin în 15.C↑a-2.
 * Fiecare test are browserul lui, deci bazele lui.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const A = 'p0123456789ab';
const DOAR_CITIRE = 'Proiectul e deschis în altă filă: aici doar te uiți, iar nimic nu se salvează.';

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const banda = (page: Page) => page.getByTestId('proiect');

/** Fila a pornit și scrie: lista e la vedere, fără banda „doar te uiți”, iar butoanele care schimbă documentul merg. */
async function scrie(page: Page): Promise<void> {
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
  await expect(banda(page)).toHaveCount(0);
}

/** Cheile tuturor versiunilor din bază, în ordinea lor: `[id, rev]`. */
async function chei(page: Page): Promise<Array<[string, number]>> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const k = await new Promise<IDBValidKey[]>((ok, eroare) => {
      const r = db.transaction('versiuni').objectStore('versiuni').getAllKeys();
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return k as Array<[string, number]>;
  });
}
const revizii = async (page: Page, id: string): Promise<number[]> => (await chei(page)).filter(([p]) => p === id).map(([, r]) => r);

test('două proiecte în același browser: fiecare cu desenul lui, sub id-ul lui, scrise deodată din două file', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  // Alt proiect, în altă filă: gol, iar fila lui scrie (blocarea de scriitor e a proiectului, nu a browserului).
  const a2 = await context.newPage();
  await a2.goto(`/#proiect=${A}`);
  await scrie(a2);
  await expect(randuri(a2)).toHaveCount(0);
  await adauga(a2, 'dreptunghi');
  await adauga(a2, 'dreptunghi');
  await expect.poll(() => chei(a2)).toEqual([[A, 1], [A, 2], ['proiect', 1]]);
  // Prima filă scrie mai departe în proiectul ei: nu e niciun conflict între cele două.
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([[A, 1], [A, 2], ['proiect', 1], ['proiect', 2]]);
  await expect(banda(page)).toHaveCount(0);
  await expect(banda(a2)).toHaveCount(0);
  // După reîncărcare, fiecare filă are desenul proiectului ei.
  await page.reload();
  await a2.reload();
  await expect(randuri(page)).toHaveCount(2);
  await expect(randuri(page).first()).toContainText('cerc');
  await expect(randuri(a2)).toHaveCount(2);
  await expect(randuri(a2).first()).toContainText('dreptunghi');
});

test('fila își ține proiectul la reîncărcare și fără ancoră; o filă nouă îl deschide pe ultimul deschis în browser', async ({ page, context }) => {
  await page.goto(`/#proiect=${A}`);
  await scrie(page);
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([[A, 1]]);
  // Ancora pleacă din adresă (aplicația o schimbă când deschide biblioteca sau primește o lucrare): fila rămâne pe proiectul ei.
  await page.evaluate(() => { history.replaceState(null, '', '/'); });
  await page.reload();
  await scrie(page);
  await expect(randuri(page)).toHaveCount(1);
  // O filă nouă, fără ancoră: ultimul proiect deschis în browser, pe care prima filă îl scrie.
  const a2 = await context.newPage();
  await a2.goto('/');
  await expect(banda(a2)).toHaveText(DOAR_CITIRE);
  await expect(randuri(a2)).toHaveCount(1);
  // Ancora spre proiectul de până acum câștigă în fața amândurora: e gol, iar fila aceea îl scrie.
  const a3 = await context.newPage();
  await a3.goto('/#proiect=proiect');
  await scrie(a3);
  await expect(randuri(a3)).toHaveCount(0);
  await adauga(a3, 'dreptunghi');
  await expect.poll(() => chei(a3)).toEqual([[A, 1], ['proiect', 1]]);
});

test('a doua filă a aceluiași proiect doar citește, îi primește versiunile și preia scrierea; fila altui proiect nu e atinsă', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  const a1 = await context.newPage();
  await a1.goto(`/#proiect=${A}`);
  await scrie(a1);
  await adauga(a1, 'dreptunghi');
  await expect.poll(() => revizii(a1, A)).toEqual([1]);
  const a2 = await context.newPage();
  await a2.goto(`/#proiect=${A}`);
  await expect(banda(a2)).toHaveText(DOAR_CITIRE);
  await expect(randuri(a2)).toHaveCount(1);
  // Ce salvează scriitorul proiectului apare în fila care îl citește, fără reîncărcare.
  await adauga(a1, 'dreptunghi');
  await expect(randuri(a2)).toHaveCount(2);
  // O salvare în celălalt proiect nu schimbă nimic aici, iar fila lui a rămas scriitorul lui.
  await adauga(page, 'cerc');
  await expect.poll(() => revizii(page, 'proiect')).toEqual([1, 2]);
  await expect(banda(page)).toHaveCount(0);
  await expect(randuri(a2)).toHaveCount(2);
  await expect(randuri(a2).first()).toContainText('dreptunghi');
  // Scriitorul se închide: fila care citea preia scrierea proiectului ei, de la ultima versiune.
  await a1.close();
  await scrie(a2);
  await adauga(a2, 'dreptunghi');
  await expect.poll(() => revizii(a2, A)).toEqual([1, 2, 3]);
  expect(await revizii(a2, 'proiect')).toEqual([1, 2]);
});

test('ultimele 20 de versiuni se țin pe proiect: lucrul într-un proiect nu șterge versiunile altuia', async ({ page, context }) => {
  await page.goto('/');
  for (let i = 0; i < 3; i++) await adauga(page, 'cerc');
  await expect.poll(() => revizii(page, 'proiect')).toEqual([1, 2, 3]);
  const a2 = await context.newPage();
  await a2.goto(`/#proiect=${A}`);
  await scrie(a2);
  for (let i = 0; i < 23; i++) await adauga(a2, 'cerc');
  await expect.poll(() => revizii(a2, A)).toEqual(Array.from({ length: 20 }, (_, k) => k + 4));
  expect(await revizii(a2, 'proiect')).toEqual([1, 2, 3]);
  await a2.reload();
  await expect(randuri(a2)).toHaveCount(23);
});

test('o ancoră care nu e un id de proiect nu deschide și nu creează nimic: fila e pe proiectul de până acum', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  const a2 = await context.newPage();
  await a2.goto('/#proiect=../altceva');
  await expect(banda(a2)).toHaveText(DOAR_CITIRE);
  await expect(randuri(a2)).toHaveCount(1);
  expect(await chei(a2)).toEqual([['proiect', 1]]);
});

const hex = (c: string): string => c.repeat(64);

test('curățarea de la pornire ține imaginile și reliefurile folosite doar de alt proiect; cele nefolosite de niciunul pleacă', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await scrie(page);
  const X = hex('a'), Y = hex('b'), Z = hex('c'), H1 = hex('1'), H2 = hex('2'), D1 = hex('d'), D2 = hex('e');
  await page.evaluate(async ({ A, X, Y, Z, H1, H2, D1, D2 }) => {
    const deschide = (nume: string, creeaza: (db: IDBDatabase) => void): Promise<IDBDatabase> => new Promise((ok, eroare) => {
      const r = indexedDB.open(nume, 1);
      r.onupgradeneeded = () => { creeaza(r.result); };
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const scris = (tx: IDBTransaction): Promise<void> => new Promise((ok, eroare) => {
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    const demult = Date.now() - 2 * 24 * 60 * 60 * 1000;
    // Bazele resurselor, cum le face aplicația (`imaginiFoaie.ts`, `reliefStocare.ts`).
    const imagini = await deschide('cncvs2-imagini', (db) => { db.createObjectStore('imagini', { keyPath: 'sursa' }); });
    let tx = imagini.transaction('imagini', 'readwrite');
    const png = (): Blob => new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });
    tx.objectStore('imagini').put({ sursa: X, tip: 'image/png', octeti: png(), latimePx: 1, inaltimePx: 1, la: demult });
    tx.objectStore('imagini').put({ sursa: Y, tip: 'image/png', octeti: png(), latimePx: 1, inaltimePx: 1, la: demult });
    tx.objectStore('imagini').put({ sursa: Z, tip: 'image/png', octeti: png(), latimePx: 1, inaltimePx: 1, la: Date.now() });
    await scris(tx);
    imagini.close();
    const relief = await deschide('cncvs2-relief', (db) => {
      db.createObjectStore('dale', { keyPath: 'amprenta' }).createIndex('la', 'la');
      db.createObjectStore('harti', { keyPath: 'amprenta' });
    });
    tx = relief.transaction(['dale', 'harti'], 'readwrite');
    tx.objectStore('dale').put({ amprenta: D1, octeti: new Uint8Array([1]), la: demult });
    tx.objectStore('dale').put({ amprenta: D2, octeti: new Uint8Array([2]), la: demult });
    tx.objectStore('harti').put({ amprenta: H1, text: JSON.stringify({ dale: [D1] }), la: demult });
    tx.objectStore('harti').put({ amprenta: H2, text: JSON.stringify({ dale: [D2] }), la: demult });
    await scris(tx);
    relief.close();
    // O versiune a altui proiect, care folosește imaginea X și harta H1 (curățarea le citește din text, fără ușă). Înaintea
    // ei în bază, un al treilea proiect, fără resurse: curățarea trebuie să treacă de el, nu să se oprească la primul text.
    const proiecte = await deschide('cncvs2-proiecte', () => undefined);
    tx = proiecte.transaction('versiuni', 'readwrite');
    tx.objectStore('versiuni').put(JSON.stringify({ schema: 32, rev: 1, foi: [], piese: [] }), ['p000000000000', 1]);
    tx.objectStore('versiuni').put(JSON.stringify({
      schema: 32, rev: 1,
      foi: [{ imagini: [{ sursa: X }] }],
      piese: [{ radacina: { tip: 'element', forma: { tip: 'relief', straturi: [{ dale: H1 }] } } }],
    }), [A, 1]);
    await scris(tx);
    proiecte.close();
  }, { A, X, Y, Z, H1, H2, D1, D2 });

  // Fila proiectului de până acum pornește și scrie: curățarea ei vine la zece secunde după pornire.
  await page.reload();
  await scrie(page);
  const ramase = (): Promise<{ imagini: string[]; harti: string[]; dale: string[] }> => page.evaluate(async () => {
    const cheile = async (baza: string, magazin: string): Promise<string[]> => {
      const db = await new Promise<IDBDatabase>((ok, eroare) => {
        const r = indexedDB.open(baza, 1);
        r.onsuccess = () => { ok(r.result); };
        r.onerror = () => { eroare(r.error); };
      });
      const k = await new Promise<IDBValidKey[]>((ok, eroare) => {
        const r = db.transaction(magazin).objectStore(magazin).getAllKeys();
        r.onsuccess = () => { ok(r.result); };
        r.onerror = () => { eroare(r.error); };
      });
      db.close();
      return k as string[];
    };
    return { imagini: await cheile('cncvs2-imagini', 'imagini'), harti: await cheile('cncvs2-relief', 'harti'), dale: await cheile('cncvs2-relief', 'dale') };
  });
  // Y, H2 și D2 nu le folosește niciun proiect și sunt vechi: pleacă (dovada că a rulat curățarea). X, H1 și D1 sunt ale
  // celuilalt proiect: rămân. Z e nefolosită, dar pusă acum: rămâne (plasa de o zi).
  await expect.poll(ramase, { timeout: 40_000 }).toEqual({ imagini: [X, Z], harti: [H1], dale: [D1] });
});
