/**
 * Felia 28.9↑g-8 (ADR 0133, precizarea din 02.01; dubla recenzie a lui 28.9↑g-7): nivelul cuibăririi, pe tăietură. În fereastra
 * exportului: insula din gaura aceleiași piese (o piesă-grup: rama, gaura, insula) se taie întâi, iar pe „A mea” nemutată nu e un
 * risc fals; gaura mutată înaintea ei e riscul găurii. Piesa cu două elemente, doar unul în gaură: elementul din gaură se taie
 * întâi, iar gaura mutată înaintea piesei e un risc. O gaură de 17,9996 pe 18 (scrisă cât foaia) e „prin foaie” și în fereastră.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

test.use({ locale: 'ro-RO' });
// Fiecare probă deschide fereastra, calculează și descarcă programul: ~10 s; pe o mașină încărcată (poarta otrăvurilor), peste 30.
test.setTimeout(60_000);

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const STOC = { latime: 400, inaltime: 300, grosime: 18 };
const op = (id: string, noduri: string[], latura: 'exterior' | 'interior', adancime = 18) => ({
  id, tip: 'profil', noduri, scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura, sens: 'urcare', adancime, pas: 6,
  urechi: null, rampa: null, intrari: null, colturi: null,
});
const dr = (id: string, x: number, y: number, l: number, h: number) => ({ tip: 'element', id, matrice: { ...I, e: x, f: y }, forma: { tip: 'dreptunghi', latime: l, inaltime: h, razaColt: 0 } });
const rama = (gaura = 18) => ({
  id: 'p', radacina: { tip: 'grup', id: 'g', matrice: I, copii: [dr('a', -80, -60, 160, 120), dr('b', -40, -30, 80, 60)] },
  operatii: [op('ext', ['a'], 'exterior'), op('gaura', ['b'], 'interior', gaura)],
});
const doc = (piese: unknown[], instante: unknown[]) => ({ schema: 13, rev: 1, piese, foi: [{ id: 'f1', stoc: STOC, instante }] });

/** Rama, gaura și insula (50 × 36) în aceeași piesă, cu operații separate. */
const insula = doc([{
  id: 'p', radacina: { tip: 'grup', id: 'g', matrice: I, copii: [dr('a', -80, -60, 160, 120), dr('b', -40, -30, 80, 60), dr('c', -25, -18, 50, 36)] },
  operatii: [op('ext', ['a'], 'exterior'), op('gaura', ['b'], 'interior'), op('ins', ['c'], 'exterior')],
}], [{ id: 'p1', piesa: 'p', x: 200, y: 150, rotire: 0 }]);

/** Rama P și M cu două elemente: e2 în afara ramei (primul în operație), e1 în gaură. */
const douaElemente = doc([rama(), {
  id: 'm', radacina: { tip: 'grup', id: 'g', matrice: I, copii: [dr('e2', 90, -10, 20, 20), dr('e1', -25, -18, 50, 36)] },
  operatii: [op('ext', ['e2', 'e1'], 'exterior')],
}], [{ id: 'p1', piesa: 'p', x: 150, y: 150, rotire: 0 }, { id: 'm1', piesa: 'm', x: 150, y: 150, rotire: 0 }]);

async function deschide(page: Page, d: unknown): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.evaluate(async (x) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok, eroare) => {
      const tx = db.transaction('versiuni', 'readwrite');
      tx.objectStore('versiuni').put(JSON.stringify(x), ['proiect', (x as { rev: number }).rev]);
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, d);
  await page.reload();
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-nav-op]').first()).toBeVisible();
}

const randuri = (page: Page): Promise<string[]> => page.locator('[data-nav-op]').evaluateAll((r) => r.map((x) => x.getAttribute('data-nav-op') ?? ''));

/** Etichetele programului descărcat, în ordine (`<instanță>/<nod>`), fără repetiții consecutive. */
async function etichete(page: Page): Promise<string[]> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await d).path(), 'utf8');
  return text.split('\n').flatMap((l) => ((m) => (m ? [m[1]!] : []))(/^\(([a-z0-9]+\/[a-z0-9]+): /.exec(l))).filter((x, i, a) => a[i - 1] !== x);
}

test('insula din gaura aceleiași piese: automată insula, gaura, rama; „A mea” nemutată fără risc; gaura sus, riscul găurii', async ({ page }) => {
  await deschide(page, insula);
  expect(await randuri(page)).toEqual(['p/ins', 'p/gaura', 'p/ext']);
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
  expect(await etichete(page)).toEqual(['p1/c', 'p1/b', 'p1/a']);
  await page.locator('[data-ordine="a-mea"]').click();
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
  await page.locator('[data-sus="p/gaura"]').click();
  expect(await randuri(page)).toEqual(['p/gaura', 'p/ins', 'p/ext']);
  await expect(page.getByTestId('risc-ordine')).toContainText(
    'Gaura prin foaie din rândul 1 se taie înaintea rândului 2, care stă în ea: piesa lui se decupează dintr-o bucată deja eliberată.');
});

test('piesa cu două elemente, doar unul în gaură: automată elementul din gaură întâi; gaura sus, riscul găurii', async ({ page }) => {
  await deschide(page, douaElemente);
  expect(await randuri(page)).toEqual(['m/ext', 'p/gaura', 'p/ext']);
  expect(await etichete(page)).toEqual(['m1/e1', 'p1/b', 'p1/a', 'm1/e2']);
  await page.locator('[data-ordine="a-mea"]').click();
  await page.locator('[data-sus="p/gaura"]').click();
  expect(await randuri(page)).toEqual(['p/gaura', 'm/ext', 'p/ext']);
  await expect(page.getByTestId('risc-ordine')).toContainText('Gaura prin foaie din rândul 1 se taie înaintea rândului 2');
});

test('gaura de 17,9996 pe 18 e prin foaie și în fereastră: mutată înaintea piesei din ea, riscul găurii', async ({ page }) => {
  await deschide(page, doc([rama(17.9996), { id: 'm', radacina: dr('a', -25, -18, 50, 36), operatii: [op('ext', ['a'], 'exterior')] }],
    [{ id: 'p1', piesa: 'p', x: 200, y: 150, rotire: 0 }, { id: 'm1', piesa: 'm', x: 200, y: 150, rotire: 0 }]));
  expect(await randuri(page)).toEqual(['m/ext', 'p/gaura', 'p/ext']);
  await page.locator('[data-ordine="a-mea"]').click();
  await page.locator('[data-sus="p/gaura"]').click();
  await expect(page.getByTestId('risc-ordine')).toContainText('Gaura prin foaie din rândul 1 se taie înaintea rândului 2');
});
