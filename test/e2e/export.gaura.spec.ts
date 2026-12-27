/**
 * Felia 28.9↑g-7 (ADR 0133, precizarea din 27.12; constatarea 1 a dublei recenzii a lui 28.9↑g-6): piesa M stă în gaura prin
 * foaie a ramei P. În ordinea automată, M se taie toată înaintea găurii, oricare ar fi ordinea instanțelor; lista ferestrei o
 * arată, iar programul descărcat o taie așa (etichetele, în ordine). Pe „A mea”, gaura mutată înaintea lui M e un risc spus, cu
 * bifa; cu bifa, programul taie cum arată lista.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

test.use({ locale: 'ro-RO' });

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const STOC = { latime: 400, inaltime: 300, grosime: 18 };
const op = (id: string, nod: string, latura: 'exterior' | 'interior') => ({
  id, tip: 'profil', noduri: [nod], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura, sens: 'urcare', adancime: 18, pas: 6,
  urechi: null, rampa: null, intrari: null, colturi: null,
});
const dr = (id: string, x: number, y: number, l: number, h: number) => ({ tip: 'element', id, matrice: { ...I, e: x, f: y }, forma: { tip: 'dreptunghi', latime: l, inaltime: h, razaColt: 0 } });

/** Rama P (160 × 120, gaura 80 × 60 prin foaie) și M (50 × 36) în gaură; instanțele în ordinea dată. */
function document(mIntai: boolean): unknown {
  const p = { id: 'p', radacina: { tip: 'grup', id: 'g', matrice: I, copii: [dr('a', -80, -60, 160, 120), dr('b', -40, -30, 80, 60)] }, operatii: [op('ext', 'a', 'exterior'), op('gaura', 'b', 'interior')] };
  const m = { id: 'm', radacina: dr('a', -25, -18, 50, 36), operatii: [op('ext', 'a', 'exterior')] };
  const inst = { p: { id: 'p1', piesa: 'p', x: 200, y: 150, rotire: 0 }, m: { id: 'm1', piesa: 'm', x: 200, y: 150, rotire: 0 } };
  return { schema: 13, rev: 1, piese: [p, m], foi: [{ id: 'f1', stoc: STOC, instante: mIntai ? [inst.m, inst.p] : [inst.p, inst.m] }] };
}

async function deschide(page: Page, doc: unknown): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.evaluate(async (d) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok, eroare) => {
      const tx = db.transaction('versiuni', 'readwrite');
      tx.objectStore('versiuni').put(JSON.stringify(d), ['proiect', (d as { rev: number }).rev]);
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, doc);
  await page.reload();
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-nav-op]').first()).toBeVisible();
}

const randuri = (page: Page): Promise<string[]> => page.locator('[data-nav-op]').evaluateAll((r) => r.map((x) => x.getAttribute('data-nav-op') ?? ''));

/** Etichetele programului descărcat, în ordine (`<instanță>/<nod>`). */
async function etichete(page: Page): Promise<string[]> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await d).path(), 'utf8');
  return text.split('\n').flatMap((l) => ((m) => (m ? [m[1]!] : []))(/^\(([a-z0-9]+\/[a-z0-9]+): /.exec(l)));
}

for (const mIntai of [true, false]) {
  test(`automată (${mIntai ? 'M întâi în foaie' : 'rama întâi în foaie'}): M, apoi gaura, apoi rama, în listă și în program`, async ({ page }) => {
    await deschide(page, document(mIntai));
    expect(await randuri(page)).toEqual(['m/ext', 'p/gaura', 'p/ext']);
    await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
    expect(await etichete(page)).toEqual(['m1/a', 'p1/b', 'p1/a']);
  });
}

test('pe „A mea”, gaura mutată înaintea lui M: riscul spus, cu bifa; programul taie cum arată lista', async ({ page }) => {
  await deschide(page, document(true));
  await page.locator('[data-ordine="a-mea"]').click();
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
  await page.locator('[data-sus="p/gaura"]').click();
  expect(await randuri(page)).toEqual(['p/gaura', 'm/ext', 'p/ext']);
  await expect(page.getByTestId('risc-ordine')).toContainText(
    'Gaura prin foaie din rândul 1 se taie înaintea rândului 2, care stă în ea: piesa lui se decupează dintr-o bucată deja eliberată.');
  await expect(page.locator('[data-camp="confirma-ordine"]')).not.toBeChecked();
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  await page.locator('[data-camp="confirma-ordine"]').check();
  expect(await etichete(page)).toEqual(['p1/b', 'm1/a', 'p1/a']);
});
