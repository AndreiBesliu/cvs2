import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

/**
 * Guilloche-ul (ADR 0188, felia 10.9↑c), în Edge: dreptunghiul 100 × 60 din (20, 20), ales; panoul „Copiază în rețea”, felul
 * Guilloche. Hipotrohoida implicită (R 50, r 30, d 20) stă în centrul lui (70, 50) și ajunge la 40 mm de el, deci iese din
 * dreptunghi pe sus și pe jos: se decupează în bucăți deschise. „Fă guilloche-ul” pune o piesă nouă, aleasă; dreptunghiul
 * rămâne; un pas de anulare. Un r mai mare decât R e refuzat cu motivul lui. Rozeta dreptunghiului, de 12 ori în jurul
 * centrului lui: 12 căi.
 */
test.use({ locale: 'ro-RO' });

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function deschide(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  await page.locator('[data-unealta="selectie"]').click();
  await randuri(page).first().click();
  await expect(randuri(page).first()).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-editare="retea"]').click();
  await page.locator('[data-retea-fel="guilloche"]').click();
  await expect(page.locator('[data-retea-fel="guilloche"]')).toHaveAttribute('aria-checked', 'true');
}

test('hipotrohoida decupată la dreptunghiul ales: previzualizarea, piesa nouă aleasă; un pas de anulare', async ({ page }) => {
  await deschide(page);
  await expect(page.getByTestId('rezultat-guilloche')).toContainText('Căi, după decupare:');
  await expect(page.getByTestId('motiv-retea')).toHaveCount(0);
  const n = Number(await page.getByTestId('guilloche-previzualizare').getAttribute('data-forme'));
  expect(n).toBeGreaterThan(1);
  await expect(page.getByTestId('rezultat-guilloche')).toHaveText(`Căi, după decupare: ${n}`);
  await page.locator('[data-retea="guilloche"]').click();
  await expect(page.getByTestId('panou-retea')).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(2);
  await expect(randuri(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(randuri(page).nth(0)).toHaveAttribute('aria-pressed', 'false');
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page)).toHaveCount(1);
});

test('r mai mare decât R: motivul razelor, butonul oprit; rozeta dreptunghiului: 12 căi', async ({ page }) => {
  await deschide(page);
  await page.locator('[data-retea="rGuilloche"]').fill('60');
  await expect(page.getByTestId('motiv-retea')).toHaveText('Razele: numere peste 0, iar la hipotrohoidă r mai mic decât R.');
  await expect(page.getByTestId('rezultat-guilloche')).toHaveCount(0);
  await expect(page.getByTestId('guilloche-previzualizare')).toHaveCount(0);
  await expect(page.locator('[data-retea="guilloche"]')).toBeDisabled();
  await page.locator('[data-retea-alegere="felGuilloche"] [data-retea-valoare="rozeta"]').click();
  await expect(page.getByTestId('rezultat-guilloche')).toHaveText('Căi: 12');
  await expect(page.getByTestId('guilloche-previzualizare')).toHaveAttribute('data-forme', '12');
  await expect(page.locator('[data-retea="guilloche"]')).toBeEnabled();
});
