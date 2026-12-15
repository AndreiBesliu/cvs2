import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Cotele de poziție și „Cotează găurile” (ADR 0331 §4, documentul v46), în browser. Cercul de probă: „Adaugă cerc” (raza 15,
 * cu centrul în (70, 50)). Zero-ul cotelor noi e originea foii (răspunsul 4a); Shift + clic la Poziție alege altul.
 */
test.use({ locale: 'ro-RO' });

type P = { readonly x: number; readonly y: number };
const strat = (page: Page) => page.getByTestId('strat-cote');
const cote = (page: Page) => page.locator('[data-testid="strat-cote"] g[data-cota]:not(.cota-noua)');

async function clic(page: Page, p: P, shift = false): Promise<void> {
  const s = (await ecran(page, await vedere(page)))(p.x, p.y);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  if (shift) await page.keyboard.down('Shift');
  await page.mouse.click(s.x, s.y);
  if (shift) await page.keyboard.up('Shift');
}

async function poziție(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'cerc');
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
  await page.getByTestId('cote-fel-pozitie').click();
  await expect(strat(page)).toHaveAttribute('data-fel', 'pozitie');
}

test('Poziție: centrul, apoi linia în sus dă X (70), la stânga dă Y (50), legate de cerc; numele felului în sfat', async ({ page }) => {
  await poziție(page);
  await expect(page.getByTestId('cote-sfat')).toContainText('Poziție: Alege un punct');
  await clic(page, { x: 70, y: 50 });
  await expect(page.getByTestId('cote-sfat')).toContainText('în sus sau în jos (X)');
  await clic(page, { x: 70, y: 90 });
  await expect(cote(page)).toHaveCount(1);
  await expect(cote(page).first()).toHaveAttribute('data-fel', 'pozitie');
  await expect(cote(page).first()).toHaveAttribute('data-text', '70');
  await expect(cote(page).first()).toHaveAttribute('data-stare', 'legata');
  await clic(page, { x: 70, y: 50 });
  await clic(page, { x: 20, y: 50 });
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', '50');
  // Fiecare cotă e un pas de anulare.
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(1);
});

test('Poziție: Shift + clic alege zero-ul (semnul lui pe pânză), cotele noi pleacă de la el; din nou pe el, înapoi la originea foii', async ({ page }) => {
  await poziție(page);
  // Zero-ul în vârful de sus al cercului (70, 65): X-ul centrului față de el e 0, Y-ul −15.
  await clic(page, { x: 70, y: 65 }, true);
  await expect(page.getByTestId('cote-zero')).toHaveCount(1);
  await expect(page.getByTestId('cote-sfat')).toContainText('față de zero-ul ales');
  await clic(page, { x: 70, y: 50 });
  await clic(page, { x: 30, y: 50 });
  await expect(cote(page)).toHaveCount(1);
  await expect(cote(page).first()).toHaveAttribute('data-text', '-15');
  await clic(page, { x: 70, y: 65 }, true);
  await expect(page.getByTestId('cote-zero')).toHaveCount(0);
  await clic(page, { x: 70, y: 50 });
  await clic(page, { x: 30, y: 50 });
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', '50');
});

test('Cotează găurile (clic dreapta): X și Y ale centrului cercului ales, într-un pas; a doua oară, refuzul „deja”', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  const meniu = page.getByTestId('meniu-context');
  const rand = meniu.locator('[data-meniu="coteaza-gauri"]');
  const clicDreapta = async (p: P): Promise<void> => {
    const s = (await ecran(page, await vedere(page)))(p.x, p.y);
    await page.mouse.click(s.x, s.y, { button: 'right' });
  };
  await page.locator('[data-unealta="selectie"]').click();
  await clic(page, { x: 70, y: 35 });
  await clicDreapta({ x: 70, y: 35 });
  await expect(rand).toHaveText('Cotează găurile');
  await expect(rand).toBeEnabled();
  await rand.click();
  await expect(page.locator('[data-unealta="cote"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(0)).toHaveAttribute('data-fel', 'pozitie');
  await expect(cote(page).nth(0)).toHaveAttribute('data-text', '70');
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', '50');
  await expect(cote(page).nth(0)).toHaveAttribute('data-stare', 'legata');
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(0);
  await page.keyboard.press('Control+Shift+z');
  await expect(cote(page)).toHaveCount(2);
  // A doua oară: nimic nou, cu motivul.
  await page.locator('[data-unealta="selectie"]').click();
  await clic(page, { x: 70, y: 35 });
  await clicDreapta({ x: 70, y: 35 });
  await rand.click();
  await expect(cote(page)).toHaveCount(2);
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toContainText('au deja cotele lor de poziție');
});

test('Poziție: un zero liber se scoate cu Shift + clic și când clicul cade cu un pixel alături', async ({ page }) => {
  await poziție(page);
  // Departe de cerc, deci zero-ul nu se lipește de nimic: e un punct liber.
  const s = (await ecran(page, await vedere(page)))(200, 150);
  await page.keyboard.down('Shift');
  await page.mouse.click(s.x, s.y);
  await expect(page.getByTestId('cote-zero')).toHaveCount(1);
  await page.mouse.click(s.x + 1, s.y + 1);
  await page.keyboard.up('Shift');
  await expect(page.getByTestId('cote-zero')).toHaveCount(0);
});

test('Poziție: zero-ul ales nu trece pe altă foaie (o foaie nouă, activă): acolo, cotele pleacă de la originea ei', async ({ page }) => {
  await poziție(page);
  await clic(page, { x: 70, y: 65 }, true);
  await expect(page.getByTestId('cote-zero')).toHaveCount(1);
  await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
  await expect(page.getByTestId('cote-zero')).toHaveCount(0);
  await expect(page.getByTestId('cote-sfat')).not.toContainText('față de zero-ul ales');
});
