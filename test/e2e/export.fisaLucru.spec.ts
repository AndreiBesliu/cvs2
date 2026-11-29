/**
 * „Tipărește fișa de lucru” (ADR 0293, felia 28.8↑u): după Exportă, în Rezultat › Fișierele, butonul pune sub `body` fișa de
 * lucru și cheamă tipărirea browserului. Pe ecran fișa nu se vede; la tipar se vede doar ea. Ce scrie e al programului
 * exportat: frezele în ordinea montării și operațiile în ordinea tăierii, cu timpii din rezumatul jobului, fișierul cu
 * începutul amprentei lui, originea și Z0, desenul foii. După tipărire (`afterprint`), fișa pleacă.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test, expect, type Download, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/** Dreptunghiul (e1/e1, T1 Ø6) și cercul din el (e2/e2, T2 Ø3), apoi fereastra exportului. */
async function deschide(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  const cerc = page.locator('[data-fisa="op"][data-operatie="e2/e2"]');
  await cerc.locator('[data-camp="scula"]').fill('2');
  await cerc.locator('[data-camp="diametru"]').fill('3');
}

/** Exportă și întoarce octeții fișierului descărcat. */
async function exporta(page: Page): Promise<Buffer> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  await expect(page.getByTestId('export-stare')).toContainText('Descărcat');
  return readFileSync((await (await d as Download).path())!);
}

/** `window.print` înlocuit cu un numărător (tipărirea adevărată ar deschide fereastra browserului). */
const fara = (page: Page): Promise<void> => page.evaluate(() => {
  const w = window as unknown as { __tiparit: number };
  w.__tiparit = 0;
  window.print = () => { w.__tiparit += 1; };
});
const tiparit = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as { __tiparit: number }).__tiparit);

test('fișa de lucru: frezele și operațiile din rezumat, fișierul cu amprenta, originea și Z0, desenul foii; doar ea la tipar', async ({ page }) => {
  await deschide(page);
  const buton = page.locator('[data-buton="tipareste-fisa"]');
  // Înainte de export nu există nimic de tipărit.
  await expect(buton).toHaveCount(0);
  const octeti = await exporta(page);
  await fara(page);
  await expect(buton).toHaveText('Tipărește fișa de lucru');
  await buton.click();
  await expect.poll(() => tiparit(page)).toBe(1);
  const fisa = page.locator('body > [data-fisa-lucru]');
  await expect(fisa).toHaveCount(1);
  // Pe ecran, fișa nu se vede (fereastra exportului rămâne cum era).
  await expect(fisa).toBeHidden();
  await expect(page.locator('.dialog-export')).toBeVisible();

  // Frezele: în ordinea rezumatului (a montării), cu timpul lui.
  const rezumat = page.getByTestId('export-rezumat');
  const sculeRezumat = await rezumat.locator('[data-rezumat="scule"] tbody tr').evaluateAll((r) => r.map((x) => [
    /T(\d+)/.exec(x.querySelector('th')?.textContent ?? '')?.[1] ?? '?', x.querySelector('td')?.textContent?.trim() ?? '',
  ]));
  expect(sculeRezumat.length).toBe(2);
  const sculeFisa = await fisa.locator('[data-fisa-lucru-tabel="scule"] tbody tr').evaluateAll((r) => r.map((x) => [
    x.querySelector('[data-coloana="t"]')?.textContent?.replace('T', '') ?? '?', x.querySelector('[data-coloana="timp"]')?.textContent?.trim() ?? '',
  ]));
  expect(sculeFisa).toEqual(sculeRezumat);
  // Operațiile: întâi cercul (interiorul), apoi dreptunghiul, cu freza și timpul din rezumat.
  const ops = fisa.locator('[data-fisa-lucru-tabel="operatii"] tbody tr[data-operatie]');
  await expect(ops).toHaveCount(2);
  await expect(ops.nth(0)).toHaveAttribute('data-operatie', 'e2/e2');
  await expect(ops.nth(1)).toHaveAttribute('data-operatie', 'e1/e1');
  await expect(ops.nth(0).locator('[data-coloana="nume"]')).toContainText('cerc');
  await expect(ops.nth(0).locator('[data-coloana="freza"]')).toHaveText('T2 Ø3');
  await expect(ops.nth(1).locator('[data-coloana="freza"]')).toHaveText('T1 Ø6');
  for (const cheie of ['e2/e2', 'e1/e1']) {
    const timp = await rezumat.locator(`[data-rezumat="operatii"] tr[data-operatie="${cheie}"] td`).first().textContent();
    await expect(fisa.locator(`tr[data-operatie="${cheie}"] [data-coloana="timp"]`)).toHaveText(timp?.trim() ?? '?');
  }
  await expect(ops.nth(1).locator('[data-coloana="adancime"]')).toHaveText(/^\d+(,\d+)? mm$/);
  // Timpul întreg, ca în rezumat.
  const total = /Timpul estimat: (.+)/.exec(await rezumat.locator('[data-rezumat="timp"]').innerText())?.[1];
  expect(total).toBeTruthy();
  await expect(fisa.locator('[data-fisa-lucru="total"]')).toContainText(total!);
  // Fișierul descărcat, cu începutul amprentei lui (de comparat cu cel din mașină).
  const sha = createHash('sha256').update(octeti).digest('hex');
  await expect(fisa.locator('[data-fisa-lucru="fisiere"]')).toContainText(`cncvs2-stanga-jos.nc · ${sha.slice(0, 12)}`);
  // Originea și Z0, cu foaia (mărimea din document, cu grosimea).
  await expect(fisa.locator('[data-fisa-lucru="origine"]')).toContainText('stânga-jos');
  await expect(fisa.locator('[data-fisa-lucru="z0"]')).toContainText('Z0 pe față');
  await expect(fisa.locator('[data-fisa-lucru="foaia"]')).toHaveText(/^\d+ × \d+ × \d+(,\d+)? mm/);
  await expect(fisa.locator('[data-fisa-lucru="desen"]')).toHaveAttribute('src', /^data:image\/svg\+xml/);

  // La tipar se vede doar fișa.
  await page.emulateMedia({ media: 'print' });
  await expect(fisa).toBeVisible();
  await expect(page.locator('.dialog-export')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });

  // După tipărire, fișa pleacă; butonul rămâne, pentru încă o tipărire.
  await page.evaluate(() => { window.dispatchEvent(new Event('afterprint')); });
  await expect(page.locator('[data-fisa-lucru]')).toHaveCount(0);
  await buton.click();
  await expect.poll(() => tiparit(page)).toBe(2);
});

test('un parametru schimbat după export face vechi rezultatul: butonul fișei pleacă odată cu el', async ({ page }) => {
  await deschide(page);
  await exporta(page);
  await expect(page.locator('[data-buton="tipareste-fisa"]')).toBeVisible();
  await page.locator('[data-grup="aer"] [data-camp="z-sigur"]').fill('15');
  await expect(page.locator('[data-buton="tipareste-fisa"]')).toHaveCount(0);
});
