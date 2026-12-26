/**
 * Clasicul, felia 28.2↑-49 (ADR 0254): reparațiile recenziei lui 28.2↑-38 (fila Unealta din docul din dreapta).
 * 1. Fila Unealta nu ascunde panourile Proprietăților cât unealta n-are opțiuni: după „Înclină” și „Aplică”, tasta X aduce
 *    panoul textului la vedere, nu în grila ascunsă.
 * 2. Cu docul din dreapta strâns, opțiunile Transformării și înclinarea rămân la îndemână, ca în Insule.
 * 3. „Înclină” cu panoul deschis în fila ascunsă îl arată, nu îl închide.
 * Plus: Escape pe butonul „Înclină…” închide panoul; iconița înclinării pleacă din extensie cât fila o ține.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

const CHEIE = 'cncvs2.aranjament';

test.use({ locale: 'ro-RO' });

async function clasic(page: Page): Promise<void> {
  await page.addInitScript(([cheie]) => {
    localStorage.setItem(cheie, '{"v":1,"aranjament":"clasic","densitate":"normala"}');
    localStorage.setItem('cncvs2.limba', 'ro');
  }, [CHEIE] as const);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
}

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const doc = (page: Page) => page.locator('.doc-dreapta [data-panou="proprietati"]');
const fila = (page: Page, f: 'proprietati' | 'unealta') => doc(page).locator(`[data-fila-dreapta="${f}"]`);
const panouUnealta = (page: Page) => page.getByTestId('fila-unealta');
const baraSus = (page: Page) => page.locator('.insula.bara');

async function inclinaDinMeniu(page: Page): Promise<void> {
  await page.keyboard.press('Alt+v');
  await page.locator('.meniu-clasic [data-actiune="vectori.inclinare"]').click();
}

test('după „Înclină” și „Aplică”, tasta X arată panoul textului (fila nu rămâne pe Unealta)', async ({ page }) => {
  await clasic(page);
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await inclinaDinMeniu(page);
  const panou = page.getByTestId('panou-inclinare');
  await expect(panou).toBeVisible();
  await panou.locator('[data-inclinare="x"]').fill('10');
  await panou.locator('[data-inclinare="y"]').fill('0');
  await panou.locator('[data-inclinare="aplica"]').click();
  await expect(panou).toHaveCount(0);
  // Fără opțiuni rămase (unealta e tot Selecția), fila se întoarce singură pe Proprietăți.
  await expect(fila(page, 'proprietati')).toHaveAttribute('aria-selected', 'true');
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await page.keyboard.press('x');
  await expect(page.getByTestId('panou-text')).toBeVisible();
  await expect(fila(page, 'proprietati')).toHaveAttribute('aria-selected', 'true');
  await page.locator('[data-text="continut"]').fill('LEMN');
  await expect(page.locator('[data-text="continut"]')).toBeVisible();
});

test('cu docul din dreapta strâns, ancora Transformării și înclinarea rămân la îndemână', async ({ page }) => {
  await clasic(page);
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await doc(page).locator(':scope > button[data-actiune]').click();
  await expect(doc(page)).toHaveAttribute('data-deschis', 'false');
  await page.locator('[data-unealta="transformare"]').click();
  await expect(baraSus(page).locator('[data-editare="ancora"]')).toBeVisible();
  await inclinaDinMeniu(page);
  await expect(page.getByTestId('panou-inclinare')).toBeVisible();
});

test('„Înclină” cu panoul deschis în fila ascunsă îl arată, nu îl închide', async ({ page }) => {
  await clasic(page);
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.locator('[data-unealta="transformare"]').click();
  await fila(page, 'unealta').click();
  await panouUnealta(page).locator('[data-editare="inclinare"]').click();
  await expect(page.getByTestId('panou-inclinare')).toBeVisible();
  await fila(page, 'proprietati').click();
  await inclinaDinMeniu(page);
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('panou-inclinare')).toBeVisible();
});

test('Escape pe butonul „Înclină…” închide panoul; iconița înclinării nu stă și în extensie', async ({ page }) => {
  await clasic(page);
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.locator('[data-unealta="transformare"]').click();
  await fila(page, 'unealta').click();
  const inclina = panouUnealta(page).locator('[data-editare="inclinare"]');
  await inclina.click();
  await expect(page.getByTestId('panou-inclinare')).toBeVisible();
  await inclina.focus();
  await inclina.press('Escape');
  await expect(page.getByTestId('panou-inclinare')).toHaveCount(0);
  await expect(inclina).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#loc-extensie [data-editare="inclinare"]')).toHaveCount(0);
});

test('cu înclinarea deschisă în fila Unealta, tasta X arată panoul textului (fila se întoarce la schimbarea uneltei)', async ({ page }) => {
  await clasic(page);
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.locator('[data-unealta="transformare"]').click();
  await fila(page, 'unealta').click();
  await panouUnealta(page).locator('[data-editare="inclinare"]').click();
  await expect(page.getByTestId('panou-inclinare')).toBeVisible();
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await page.keyboard.press('x');
  await expect(page.getByTestId('panou-text')).toBeVisible();
  await expect(fila(page, 'proprietati')).toHaveAttribute('aria-selected', 'true');
  // Înclinarea s-a închis cu schimbarea uneltei (28.2↑-50): nici panoul ascuns, nici previzualizarea rămasă pe pânză.
  await expect(page.getByTestId('panou-inclinare')).toHaveCount(0);
  await expect(page.getByTestId('inclinare-previzualizare')).toHaveCount(0);
});
