import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judeca } from '../oracles/simulare.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/**
 * Decalarea marginii profilate (ADR 0306 §5, felia 16.B↑a), în Edge: pe dreptunghiul 100 × 60 (colțul în (20, 20)), profilul pe
 * exterior cu rotunjirea R3 Ø12 din „Frezele mele”, la 2 mm. Pe hârtie: fundul plat până la 3 mm de axă, apoi sfertul de cerc cu
 * centrul în (6, 0), h(x) = √(9 − (6 − x)²); la 2 mm muchia se retrage cu r(2) − 3 = 3 − √5 = 0,764 mm.
 *
 * - **−1 (spre piesă):** centrul la 3 − 1 = 2 mm de desen (y = 18 sub latura de jos); nota spune umărul de 1 mm și retragerea
 *   1,764; oracolul simulării dă secțiunea, cu umărul plat la −2 între y = 20 și 21 și nimic tăiat în piesă dincolo de muchie;
 *   redeschisă, fereastra arată decalarea scrisă în document;
 * - **+0,5 (spre deșeu):** nota „Spre deșeu”, retragerea 0,264;
 * - **+1 (spre deșeu, peste retragerea de la 2 mm) și −3 (spre piesă, cât fundul plat):** exportul se oprește, cu limita în motiv;
 * - **pe linie:** câmpul nu se arată.
 */
const ROTUNJIRE = {
  id: 'r3', rev: 1, schimbatLa: 1_000, nume: 'Rotunjire R3', fel: 'rotunjire', diametru: 12, raza: 3, numar: 7,
  turatie: 18000, avans: 1000, plonjare: 300, pas: 3, pasLateral: 40,
};

async function bibliotecaCuRotunjire(page: Page): Promise<void> {
  await page.evaluate((f) => new Promise<void>((rezolva, respinge) => {
    const r = indexedDB.open('cncvs2-freze', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('biblioteci'); };
    r.onerror = () => { respinge(r.error ?? new Error('IndexedDB')); };
    r.onsuccess = () => {
      const db = r.result;
      const tx = db.transaction('biblioteci', 'readwrite');
      tx.objectStore('biblioteci').put({ v: 1, freze: [f], standard: true }, 'local');
      tx.oncomplete = () => { db.close(); rezolva(); };
      tx.onerror = () => { respinge(tx.error ?? new Error('IndexedDB')); };
    };
  }), ROTUNJIRE);
  await page.reload();
}

const lista = (f: Locator): Locator => f.locator('[data-camp="freza-biblioteca"]');

test('decalarea marginii profilate: umărul spre piesă tăiat pe hârtie, rotunjirea mai mică spre deșeu, limitele refuzate', async ({ page }) => {
  await page.goto('/');
  await bibliotecaCuRotunjire(page);
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"]').first();
  const decalare = rand.locator('[data-camp="decalare"]');
  const nota = rand.locator('[data-nota="margine-profil"]');
  const exporta = page.locator('[data-buton="exporta"]');
  await rand.locator('input[data-camp="latura"][value="pe-linie"]').check();
  await lista(rand).selectOption({ label: 'Rotunjire R3' });
  await expect(rand.locator('[data-camp="forma-scula"]')).toHaveValue('profil');
  await rand.locator('[data-camp="adancime"]').fill('2');
  // Pe linie (canelura), decalarea nu se aplică: câmpul nu apare.
  await expect(decalare).toHaveCount(0);
  await rand.locator('input[data-camp="latura"][value="exterior"]').check();
  await expect(decalare).toHaveValue('0');
  await expect(nota).toHaveText(/^La fund, peretele cade pe desen; muchia de sus se retrage cu 0,76[45] mm, după silueta frezei\.$/);

  // Spre piesă, −1: umărul de 1 mm, muchia retrasă cu 1,764.
  await decalare.fill('-1');
  await expect(nota).toHaveText(/^La fund, freza lasă un umăr plat de 1 mm, în piesă, deasupra peretelui de pe desen; muchia de sus se retrage cu 1,76[45] mm\.$/);
  await expect(exporta).toBeEnabled();
  const descarcare = page.waitForEvent('download');
  await exporta.click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  expect(text).toContain('Rotunjire R3 D12');
  // Silueta adevărată, din arcul pe hârtie (200 de pași: coarda la sub 0,00003 mm de arc).
  const puncte: Array<readonly [number, number]> = [[0, 0]];
  for (let k = 0; k <= 200; k++) {
    const phi = (k / 200) * (Math.PI / 2);
    puncte.push([6 - 3 * Math.cos(phi), 3 * Math.sin(phi)]);
  }
  const h = (x: number): number => (x <= 3 ? 0 : Math.sqrt(Math.max(0, 9 - (6 - x) ** 2)));
  // Fâșia de sub latura de jos (y = 20), departe de colțuri: centrul frezei la y = 20 − (3 − 1) = 18, piesa deasupra lui y = 20.
  const g = { x0: 49.75, y0: 8, latime: 0.5, inaltime: 20, celula: 0.05 };
  const o = judeca(text, g, { tip: 'profil', diametru: 12, puncte });
  const i = Math.floor(o.nx / 2);
  let abatere = 0, umar = 0;
  const muchie = 20 + 1 + (3 - Math.sqrt(5));
  for (let j = 0; j < o.ny; j++) {
    const y = g.y0 + (j + 0.5) * g.celula, rho = Math.abs(y - 18), z = o.z[j * o.nx + i]!;
    const hartie = rho <= 6 ? Math.min(0, -2 + h(rho)) : 0;
    abatere = Math.max(abatere, Math.abs(z - hartie));
    // Umărul: în piesă, între desen și decalare, plat la adâncimea 2.
    if (y > 20 + g.celula && y < 21 - g.celula) {
      umar++;
      expect(z, `umărul la y = ${y.toFixed(3)}`).toBeCloseTo(-2, 3);
    }
    // În piesă, dincolo de muchia retrasă (cu o celulă), nimic tăiat.
    if (y > muchie + g.celula) expect(z, `tăiat în piesă la y = ${y.toFixed(3)}`).toBeGreaterThan(-1e-9);
  }
  expect(abatere).toBeLessThanOrEqual(1e-3);
  expect(umar).toBeGreaterThanOrEqual(16);
  // Redeschisă, fereastra citește decalarea scrisă în document.
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-fisa="op"]')).toHaveCount(0);
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(decalare).toHaveValue('-1');

  // Spre deșeu, +0,5: rotunjirea mai mică, muchia retrasă cu 0,764 − 0,5 = 0,264 (pe linii, 0,265).
  await decalare.fill('0,5');
  await expect(nota).toHaveText(/^Spre deșeu: arcul taie desenul deasupra fundului, iar muchia de sus se retrage cu 0,26[45] mm\.$/);
  await expect(exporta).toBeEnabled();
  // Spre deșeu, +1: la 2 mm freza ajunge doar la 0,764 mm dincolo de fundul plat, deci ar rămâne toată în deșeu.
  await decalare.fill('1');
  await expect(exporta).toBeDisabled();
  await expect(decalare).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByTestId('export-invalid')).toContainText(/la această adâncime, decalarea rămâne sub 0,76[45] mm/);
  // Spre piesă, −3: cât fundul plat, centrul frezei ar ajunge pe desen.
  await decalare.fill('-3');
  await expect(exporta).toBeDisabled();
  await expect(rand.locator('[data-grup="adancime"] [data-greseala]')).toContainText(['decalarea rămâne sub fundul plat al siluetei (3 mm)']);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
