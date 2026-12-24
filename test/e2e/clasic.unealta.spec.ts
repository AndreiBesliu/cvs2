/**
 * Clasicul, felia 28.2↑-38 (ADR 0254): fila Unealta în docul din dreapta. Docul are două file, Proprietăți și Unealta; cu
 * unealta Transformare, fila Unealta ține ancora (cele 9 puncte), colțurile la scalare, „Ce ține fix Alt” și înclinarea, care
 * pleacă din bara de sus. Cu altă unealtă, fila spune că unealta n-are opțiuni aici. Insulele rămân cum erau. Filele și
 * opțiunile încap la 1280 și la 1024 px, cu fontul lat, în română și în engleză.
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
const doc = (page: Page) => page.locator('.doc-dreapta [data-panou="proprietati"]');
const fila = (page: Page, f: 'proprietati' | 'unealta') => doc(page).locator(`[data-fila-dreapta="${f}"]`);
const panouUnealta = (page: Page) => page.getByTestId('fila-unealta');
const baraSus = (page: Page) => page.locator('.insula.bara');

async function dreptunghiTransformat(page: Page): Promise<void> {
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.locator('[data-unealta="transformare"]').click();
}

test('fila Unealta ține ancora, colțurile și „Ce ține fix Alt” ale Transformării, scoase din bara de sus', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await dreptunghiTransformat(page);
  await expect(fila(page, 'proprietati')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.proprietati')).toBeVisible();
  // Din bara de sus au plecat; în fila Unealta sunt.
  await expect(baraSus(page).locator('[data-editare="ancora"]')).toHaveCount(0);
  await expect(baraSus(page).locator('[data-editare="colturi"]')).toHaveCount(0);
  await expect(baraSus(page).locator('[data-editare="alt-fix"]')).toHaveCount(0);
  await fila(page, 'unealta').click();
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.proprietati')).toBeHidden();
  await expect(panouUnealta(page).locator('[data-editare="ancora"] [data-ancora]')).toHaveCount(9);
  await expect(panouUnealta(page).locator('[data-editare="colturi"]')).toBeVisible();
  await expect(panouUnealta(page).locator('[data-editare="alt-fix"]')).toBeVisible();
  // Ancora în stânga jos: lățimea scrisă în bara de context crește forma din colțul acela.
  await panouUnealta(page).locator('[data-ancora="sv"]').click();
  await expect(panouUnealta(page).locator('[data-ancora="sv"]')).toHaveAttribute('aria-pressed', 'true');
  const latime = page.locator('[data-loc="context"] [data-camp="context-latime"]');
  await latime.fill('150');
  await latime.press('Enter');
  await expect(randuri(page)).toHaveText(['dreptunghi 150,00 × 90,00 la X 20,00, Y 20,00']);
  // „Ce ține fix Alt” se ține în browser, ca în bara de sus.
  await panouUnealta(page).locator('[data-editare="alt-fix"]').selectOption('centru');
  await page.reload();
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await randuri(page).first().click();
  await page.locator('[data-unealta="transformare"]').click();
  await fila(page, 'unealta').click();
  await expect(panouUnealta(page).locator('[data-editare="alt-fix"]')).toHaveValue('centru');
});

test('înclinarea se deschide și se aplică în fila Unealta', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await dreptunghiTransformat(page);
  await fila(page, 'unealta').click();
  const inclina = panouUnealta(page).locator('[data-editare="inclinare"]');
  await expect(inclina).toHaveAttribute('aria-expanded', 'false');
  await inclina.click();
  await expect(inclina).toHaveAttribute('aria-expanded', 'true');
  const panou = panouUnealta(page).getByTestId('panou-inclinare');
  await expect(panou).toBeVisible();
  await panou.locator('[data-inclinare="x"]').fill('15');
  await panou.locator('[data-inclinare="y"]').fill('0');
  await panou.locator('[data-inclinare="aplica"]').click();
  // 60 · tan 15° = 16,08 mm în plus pe lățime; panoul se închide după aplicare.
  await expect(randuri(page).first()).toContainText('116,08 × 60,00');
  await expect(panou).toHaveCount(0);
  // Escape închide panoul deschis din nou, fără să schimbe nimic.
  await inclina.click();
  await panouUnealta(page).getByTestId('panou-inclinare').locator('[data-inclinare="x"]').press('Escape');
  await expect(panouUnealta(page).getByTestId('panou-inclinare')).toHaveCount(0);
  await expect(randuri(page).first()).toContainText('116,08 × 60,00');
  // „Înclină” din meniul Vectori aduce fila Unealta, cu panoul deschis în ea.
  await fila(page, 'proprietati').click();
  await page.keyboard.press('Alt+v');
  await page.locator('.meniu-clasic [data-actiune="vectori.inclinare"]').click();
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await expect(panouUnealta(page).getByTestId('panou-inclinare')).toBeVisible();
  await expect(page.getByTestId('panou-inclinare')).toHaveCount(1);
});

test('cu altă unealtă, fila Unealta spune că n-are opțiuni aici; Proprietăți arată din nou grila', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await fila(page, 'unealta').click();
  await expect(panouUnealta(page)).toContainText('n-are opțiuni');
  await expect(panouUnealta(page).locator('[data-editare="ancora"]')).toHaveCount(0);
  // Săgețile trec între file, ca la docul din stânga.
  await fila(page, 'unealta').press('ArrowLeft');
  await expect(fila(page, 'proprietati')).toHaveAttribute('aria-selected', 'true');
  await expect(fila(page, 'proprietati')).toBeFocused();
  await expect(page.locator('.proprietati')).toBeVisible();
});

test('Insulele: fără file în docul din dreapta, ancora rămâne în bara de sus', async ({ page }) => {
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await dreptunghiTransformat(page);
  await expect(baraSus(page).locator('[data-editare="ancora"]')).toBeVisible();
  await expect(page.locator('[data-fila-dreapta]')).toHaveCount(0);
});

for (const limba of ['ro', 'en'] as const) {
  for (const latime of [1280, 1024]) {
    test(`filele și opțiunile Transformării încap (${limba}, ${latime} px, fontul lat)`, async ({ page }) => {
      await cuAranjament(page, 'clasic', true, limba);
      await page.setViewportSize({ width: latime, height: 720 });
      await page.goto('/');
      await dreptunghiTransformat(page);
      await fila(page, 'unealta').click();
      await panouUnealta(page).locator('[data-editare="inclinare"]').click();
      await expect(panouUnealta(page).getByTestId('panou-inclinare')).toBeVisible();
      const cutie = await doc(page).boundingBox();
      if (!cutie) throw new Error('docul din dreapta nu se vede');
      const elemente = doc(page).locator('[data-fila-dreapta], [data-testid="fila-unealta"] :is(button, select, input)');
      const n = await elemente.count();
      expect(n).toBeGreaterThan(9);
      for (let k = 0; k < n; k++) {
        const e = elemente.nth(k);
        if (!(await e.isVisible())) continue;
        const b = await e.boundingBox();
        if (!b) continue;
        expect(b.x, `elementul ${k} iese la stânga`).toBeGreaterThanOrEqual(cutie.x - 0.5);
        expect(b.x + b.width, `elementul ${k} iese la dreapta`).toBeLessThanOrEqual(cutie.x + cutie.width + 0.5);
      }
      // Panoul înclinării stă în filă, în șirul ei, sub butonul lui (fila se derulează cu el), nu plutește peste ea.
      const pi = await panouUnealta(page).getByTestId('panou-inclinare').boundingBox();
      const bt = await panouUnealta(page).locator('[data-editare="inclinare"]').boundingBox();
      if (!pi || !bt) throw new Error('fila Unealta nu se vede întreagă');
      expect(pi.y).toBeGreaterThanOrEqual(bt.y + bt.height - 0.5);
      expect(await panouUnealta(page).getByTestId('panou-inclinare').evaluate((e) => getComputedStyle(e).position)).toBe('static');
      // Filele stau pe un rând.
      const [p, u] = [await fila(page, 'proprietati').boundingBox(), await fila(page, 'unealta').boundingBox()];
      expect(Math.abs((p?.y ?? 0) - (u?.y ?? 99))).toBeLessThan(1);
    });
  }
}
