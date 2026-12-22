/**
 * Clasicul, felia 28.2↑-5 (ADR 0254): bara de context a Transformării. Cu unealta Transformare și o formă aleasă, locul
 * `context` arată lățimea și înălțimea cutiei, lacătul proporției și rotirea scrisă; Enter aplică față de ancoră (centrul
 * cutiei, implicit), Escape pune valoarea la loc, un text greșit e refuzat cu motivul în zona „mesaj”. Insulele n-au locul.
 * Bara încape la 1280 și la 1024 px, cu fontul lat, în română și în engleză.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

const CHEIE = 'cncvs2.aranjament';

test.use({ locale: 'ro-RO' });

async function cuAranjament(page: Page, aranjament: 'clasic' | 'modern', lat = false, limba: 'ro' | 'en' = 'ro'): Promise<void> {
  await page.addInitScript(([cheie, a, l, fl]) => {
    localStorage.setItem(cheie, `{"v":1,"aranjament":"${a}","densitate":"normala"}`);
    localStorage.setItem('cncvs2.limba', l);
    if (fl) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  }, [CHEIE, aranjament, limba, lat] as const);
}

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const bara = (page: Page) => page.locator('[data-loc="context"] [data-clasic="context"]');
const camp = (page: Page, c: 'latime' | 'inaltime' | 'rotire') => bara(page).locator(`[data-camp="context-${c}"]`);

async function dreptunghiTransformat(page: Page): Promise<void> {
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.locator('[data-unealta="transformare"]').click();
  await expect(bara(page)).toBeVisible();
}

test('lățimea, înălțimea, lacătul și rotirea scrise transformă selecția față de ancoră; Escape și refuzul', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await dreptunghiTransformat(page);
  await expect(camp(page, 'latime')).toHaveValue('100');
  await expect(camp(page, 'inaltime')).toHaveValue('60');
  // Lacătul pornește închis: 150 de lățime aduce 90 de înălțime, în jurul centrului (70, 50).
  await expect(bara(page).locator('[data-clasic="context-lacat"]')).toHaveAttribute('aria-pressed', 'true');
  await camp(page, 'latime').fill('150');
  await camp(page, 'latime').press('Enter');
  await expect(randuri(page)).toHaveText(['dreptunghi 150,00 × 90,00 la X -5,00, Y 5,00']);
  await expect(camp(page, 'inaltime')).toHaveValue('90');
  // Deschis, doar înălțimea se schimbă; virgula zecimală se citește.
  await bara(page).locator('[data-clasic="context-lacat"]').click();
  await expect(bara(page).locator('[data-clasic="context-lacat"]')).toHaveAttribute('aria-pressed', 'false');
  await camp(page, 'inaltime').fill('30,5');
  await camp(page, 'inaltime').press('Enter');
  await expect(randuri(page)).toHaveText(['dreptunghi 150,00 × 30,50 la X -5,00, Y 34,75']);
  // Escape pune valoarea la loc, fără să schimbe nimic.
  await camp(page, 'latime').fill('999');
  await camp(page, 'latime').press('Escape');
  await expect(camp(page, 'latime')).toHaveValue('150');
  await expect(randuri(page)).toHaveText(['dreptunghi 150,00 × 30,50 la X -5,00, Y 34,75']);
  // Un text greșit e refuzat, cu motivul în zona „mesaj”; forma rămâne.
  await camp(page, 'latime').fill('abc');
  await camp(page, 'latime').press('Enter');
  await expect(page.getByText('Scrie un număr (de exemplu 12,5).')).toBeVisible();
  await expect(randuri(page)).toHaveText(['dreptunghi 150,00 × 30,50 la X -5,00, Y 34,75']);
  // Rotirea scrisă: 90° în jurul centrului; câmpul se golește, rotirea din panou spune 90.
  await camp(page, 'rotire').fill('90');
  await camp(page, 'rotire').press('Enter');
  await expect(page.locator('[data-camp="rotire"]')).toHaveValue('90');
  await expect(camp(page, 'rotire')).toHaveValue('');
  // Cutia rotită: 30,5 × 150.
  await expect(camp(page, 'latime')).toHaveValue('30,5');
  await expect(camp(page, 'inaltime')).toHaveValue('150');
  // Anularea întoarce rotirea, într-un pas (din afara câmpului: în câmp, Ctrl+Z e al textului).
  await camp(page, 'rotire').blur();
  await page.keyboard.press('Control+z');
  await expect(camp(page, 'latime')).toHaveValue('150');
  // Lacătul rămâne cum l-a lăsat omul, după reîncărcare.
  await page.reload();
  await dreptunghiTransformat(page);
  await expect(bara(page).locator('[data-clasic="context-lacat"]')).toHaveAttribute('aria-pressed', 'false');
});

test('bara se arată doar cu Transformarea și o selecție; Insulele n-au locul', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  // Unealta Selecție: locul rămâne gol.
  await expect(page.locator('[data-loc="context"]')).toBeVisible();
  await expect(bara(page)).toHaveCount(0);
  await page.locator('[data-unealta="transformare"]').click();
  await expect(bara(page)).toBeVisible();
  // Fără selecție, nimic.
  await page.keyboard.press('Escape');
  await expect(bara(page)).toHaveCount(0);
});

test('Insulele: fără locul barei de context', async ({ page }) => {
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await dreptunghiNu(page);
});

async function dreptunghiNu(page: Page): Promise<void> {
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.locator('[data-unealta="transformare"]').click();
  await expect(page.locator('[data-maner]').first()).toBeVisible();
  await expect(page.locator('[data-loc="context"]')).toHaveCount(0);
  await expect(page.locator('[data-clasic="context"]')).toHaveCount(0);
}

for (const limba of ['ro', 'en'] as const) {
  for (const latime of [1280, 1024]) {
    test(`bara de context încape (${limba}, ${latime} px, fontul lat)`, async ({ page }) => {
      await cuAranjament(page, 'clasic', true, limba);
      await page.setViewportSize({ width: latime, height: 720 });
      await page.goto('/');
      await dreptunghiTransformat(page);
      const loc = await page.locator('[data-loc="context"]').boundingBox();
      const b = await bara(page).boundingBox();
      expect(loc).not.toBeNull();
      expect(b).not.toBeNull();
      if (!loc || !b) return;
      // Fiecare câmp și lacătul stau întregi în loc, iar bara nu se derulează.
      for (const el of await bara(page).locator('input, button').all()) {
        const r = await el.boundingBox();
        expect(r).not.toBeNull();
        if (!r) continue;
        expect(r.x).toBeGreaterThanOrEqual(loc.x - 0.5);
        expect(r.x + r.width).toBeLessThanOrEqual(loc.x + loc.width + 0.5);
        expect(r.y).toBeGreaterThanOrEqual(loc.y - 0.5);
        expect(r.y + r.height).toBeLessThanOrEqual(loc.y + loc.height + 0.5);
      }
      const [sw, cw] = await bara(page).evaluate((e) => [e.scrollWidth, e.clientWidth]);
      expect(sw).toBeLessThanOrEqual(cw);
    });
  }
}
