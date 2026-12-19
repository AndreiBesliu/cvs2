import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

/**
 * Acțiunile editării în registru (ADR 0254 §2, felia 28.2↑-2): paleta le are pe toate, cu tasta lor, iar o acțiune rulată
 * din paletă face ce face butonul ei (care trece acum prin aceeași acțiune). Un rând care nu se poate rula spune de ce.
 */
test.use({ locale: 'ro-RO' });

const editareGata = (page: Page) => expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();

async function paleta(page: Page): Promise<void> {
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+k');
  await expect(page.locator('.paleta-optiune').first()).toBeVisible();
}

async function dinPaleta(page: Page, id: string): Promise<void> {
  await paleta(page);
  const o = page.locator(`[id="paleta-${id}"]`);
  await o.click();
  await expect(o).toHaveCount(0);
}

test('paleta are uneltele, cu tasta lor, iar o unealtă aleasă de acolo e apăsată în bară', async ({ page }) => {
  await page.goto('/');
  await editareGata(page);
  await paleta(page);
  await expect(page.locator('[id="paleta-unealta.dreptunghi"]')).toContainText('Dreptunghi');
  await expect(page.locator('[id="paleta-unealta.dreptunghi"]')).toContainText('R');
  await expect(page.locator('[id="paleta-vectori.aliniaza-stanga"]')).toBeVisible();
  await expect(page.locator('[id="paleta-vectori.boolean-uneste"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await dinPaleta(page, 'unealta.dreptunghi');
  await expect(page.locator('[data-unealta="dreptunghi"]')).toHaveAttribute('aria-pressed', 'true');
  // Butonul din bară trece prin aceeași acțiune: Cerc apăsat îl alege pe el, nu altă unealtă.
  await page.locator('[data-unealta="cerc"]').click();
  await expect(page.locator('[data-unealta="cerc"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-unealta="dreptunghi"]')).toHaveAttribute('aria-pressed', 'false');
});

test('Lipire și Grilă, din paletă, schimbă comutatoarele din bară; vederea 3D se deschide', async ({ page }) => {
  await page.goto('/');
  await editareGata(page);
  const lipire = page.locator('.insula.bara [data-editare="lipire"]');
  const inainte = await lipire.getAttribute('aria-pressed');
  await dinPaleta(page, 'vedere.lipire');
  await expect(lipire).toHaveAttribute('aria-pressed', inainte === 'true' ? 'false' : 'true');
  const grila = page.locator('[data-editare="grila"]');
  const g = await grila.getAttribute('aria-pressed');
  await dinPaleta(page, 'vedere.grila');
  await expect(grila).toHaveAttribute('aria-pressed', g === 'true' ? 'false' : 'true');
  await dinPaleta(page, 'trasee.vedere-3d');
  await expect(page.locator('[data-editare="vedere-3d"]')).toHaveAttribute('aria-pressed', 'true');
});

test('alinierea din paletă mută piesa ca butonul; booleanul cu o singură formă e oprit, cu motivul', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  const rand = page.getByTestId('lista-vectori').locator('button[data-instanta]').first();
  const inainte = await rand.textContent();
  await dinPaleta(page, 'vectori.aliniaza-stanga');
  await expect(rand).not.toHaveText(inainte ?? '');
  await paleta(page);
  const boolean = page.locator('[id="paleta-vectori.boolean-uneste"]');
  await expect(boolean).toHaveAttribute('aria-disabled', 'true');
  await expect(boolean).toContainText('Alege cel puțin două forme închise');
});

test('un panou se deschide din paletă la fel ca din butonul lui: Offset, Înclinare, Verifică vectorii', async ({ page }) => {
  await page.goto('/');
  await editareGata(page);
  await dinPaleta(page, 'vectori.offset');
  await expect(page.locator('[data-editare="offset"]')).toHaveAttribute('aria-expanded', 'true');
  await dinPaleta(page, 'vectori.inclinare');
  await expect(page.locator('[data-editare="inclinare"]')).toHaveAttribute('aria-expanded', 'true');
  await dinPaleta(page, 'vectori.verifica');
  await expect(page.locator('#panou-verificare, [data-testid="panou-verificare"]').first()).toBeVisible();
});
