import { test, expect, type Locator, type Page } from '@playwright/test';
import { cerc, dxf, lwpolilinie } from '../unit/ajutor-dxf.ts';

/**
 * Problemele verificării ca carduri, în Atelier (ADR 0250, ideea 64, felia 28.1↑s), în Edge: fiecare problemă e un card, cu
 * „Arată” (alege formele și mărește cercul, ca un clic pe rând) și reparațiile ca butoane mari, de cel puțin 64 px; cardul și
 * butoanele lui încap în panou la 1280 și la 1024 px, cu fontul lat, în română și în engleză. În Insule lista rămâne ca înainte.
 * Pe foaie: două cercuri identice, o fundiță, două pătrate care se suprapun și o cale deschisă cu golul de 0,05 mm.
 */
test.use({ locale: 'ro-RO' });

const ATELIER = '{"v":1,"aranjament":"atelier","densitate":"normala"}';
const fisierDxf = (nume: string, text: string) => ({ name: nume, mimeType: 'application/dxf', buffer: Buffer.from(text, 'utf8') });
const ENTITATI = [
  cerc(40, 40, 10, { strat: 'CERC1' }),
  cerc(40, 40, 10, { strat: 'CERC2' }),
  lwpolilinie([[80, 30], [100, 50], [100, 30], [80, 50]], true, { strat: 'FUNDITA' }),
  lwpolilinie([[130, 30], [150, 30], [150, 50], [130, 50]], true, { strat: 'P1' }),
  lwpolilinie([[140, 40], [160, 40], [160, 60], [140, 60]], true, { strat: 'P2' }),
  lwpolilinie([[190, 30], [230, 30], [230, 60], [190, 60], [190, 30.05]], false, { strat: 'DESCHIS' }),
].join('');
const lista = (page: Page): Locator => page.getByTestId('verificare-lista');

async function deschide(page: Page, o: { readonly atelier: boolean; readonly latime: number; readonly en?: boolean }): Promise<void> {
  await page.setViewportSize({ width: o.latime, height: o.latime === 1024 ? 768 : 800 });
  if (o.atelier) await page.addInitScript((v) => { localStorage.setItem('cncvs2.aranjament', v); }, ATELIER);
  if (o.en) await page.addInitScript(() => { localStorage.setItem('cncvs2.limba', 'en'); });
  // Fontul lat (Verdana aici, DejaVu Sans pe Linux): textele lungi ale cardurilor trebuie să încapă și cu el.
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  });
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles(fisierDxf('probleme.dxf', dxf({ antet: [['$INSUNITS', 70, 4]], entitati: ENTITATI })));
  await page.click('[data-buton="importa"]');
  await expect(page.locator('.dialog')).toHaveCount(0);
  await page.locator('[data-editare="verificare"]').click();
  await expect(lista(page).locator('li').first()).toBeVisible();
}

/** Fiecare card: margine, „Arată” la vedere, butoanele de cel puțin 64 px, totul înăuntrul cardului și al panoului. */
async function carduriBune(page: Page): Promise<void> {
  const panou = await page.getByTestId('panou-verificare').boundingBox();
  expect(panou).not.toBeNull();
  const carduri = await lista(page).locator('li').all();
  expect(carduri.length).toBeGreaterThan(0);
  for (const c of carduri) {
    await c.scrollIntoViewIfNeeded();
    const cutie = await c.boundingBox();
    expect(cutie).not.toBeNull();
    expect(await c.evaluate((e) => parseFloat(getComputedStyle(e).borderTopWidth))).toBeGreaterThanOrEqual(1);
    expect(cutie!.x).toBeGreaterThanOrEqual(panou!.x - 0.5);
    expect(cutie!.x + cutie!.width).toBeLessThanOrEqual(panou!.x + panou!.width + 0.5);
    await expect(c.locator('[data-arata]')).toBeVisible();
    const butoane = await c.locator('[data-arata], [data-repara]').all();
    for (const b of butoane) {
      const bc = await b.boundingBox();
      expect(bc).not.toBeNull();
      expect(bc!.height).toBeGreaterThanOrEqual(64);
      expect(bc!.x).toBeGreaterThanOrEqual(cutie!.x - 0.5);
      expect(bc!.x + bc!.width).toBeLessThanOrEqual(cutie!.x + cutie!.width + 0.5);
      // Textul butonului încape în el (nu iese în dreapta).
      expect(await b.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    }
  }
}

for (const latime of [1280, 1024] as const) {
  test(`Atelier, ${latime} px: problemele sunt carduri, cu „Arată” și reparațiile de 64 px; „Arată” alege problema`, async ({ page }) => {
    await deschide(page, { atelier: true, latime });
    await carduriBune(page);
    const card = lista(page).locator('section[data-fel="deschis"] li').first();
    await card.locator('[data-arata]').click();
    await expect(card.locator('button[data-problema]').first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(1);
    // Reparația din card merge ca înainte.
    await card.locator('[data-repara="inchide"]').click();
    await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toHaveText('Reparat: 1. Anulezi cu Ctrl+Z.');
  });
}

test.describe('în engleză', () => {
  test.use({ locale: 'en-US' });
  test('Atelier, 1024 px, în engleză: cardurile încap, cu „Show”', async ({ page }) => {
    await deschide(page, { atelier: true, latime: 1024, en: true });
    await carduriBune(page);
    await expect(lista(page).locator('[data-arata]').first()).toHaveText('Show');
  });
});

test('Insule: lista rămâne ca înainte, fără „Arată” și cu butoanele mici', async ({ page }) => {
  await deschide(page, { atelier: false, latime: 1280 });
  await expect(lista(page).locator('[data-arata]').first()).toBeHidden();
  const b = await lista(page).locator('[data-repara="inchide"]').boundingBox();
  expect(b).not.toBeNull();
  expect(b!.height).toBeLessThan(64);
});
