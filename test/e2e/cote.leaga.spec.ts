import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * „Leagă din nou” (ADR 0333 §2, felia 10.4↑z-12): dreptunghiul 100 × 60 din (20, 20), cotat pe latura de sus (y = 80); după
 * „Unește” cu cercul din mijloc, forma e înlocuită de o cale cât dreptunghiul, iar cota rămâne dezlegată. „Leagă din nou”
 * o leagă de colțurile căii, într-un pas de anulare. Mutată forma pe altă foaie, nimic nu mai e acolo: refuzul spune de ce.
 */
test.use({ locale: 'ro-RO', viewport: { width: 1280, height: 720 } });

type P = { readonly x: number; readonly y: number };
const strat = (page: Page) => page.getByTestId('strat-cote');
const cote = (page: Page) => page.locator('[data-testid="strat-cote"] > svg > g[data-cota]');
const buton = (page: Page) => page.locator('[data-buton="cota-leaga"]');
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function clic(page: Page, p: P, shift = false): Promise<void> {
  const s = (await ecran(page, await vedere(page)))(p.x, p.y);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  if (shift) await page.keyboard.down('Shift');
  await page.mouse.click(s.x, s.y);
  if (shift) await page.keyboard.up('Shift');
}
async function cotaPeDreptunghi(page: Page, cuCerc: boolean): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  if (cuCerc) await adauga(page, 'cerc');
  await page.locator('[data-unealta="cote"]').click();
  await page.getByTestId('cote-fel-orizontala').click();
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 120, y: 80 });
  await clic(page, { x: 70, y: 95 });
  await expect(cote(page)).toHaveCount(1);
  await expect(cote(page)).toHaveAttribute('data-stare', 'legata');
  await page.keyboard.press('Escape');
}
async function alegeCota(page: Page): Promise<void> {
  await page.locator('[data-unealta="cote"]').click();
  await clic(page, { x: 50, y: 95 });
  await expect(strat(page)).toHaveAttribute('data-aleasa', /c\d+/);
}

test('după Unește, cota dezlegată se leagă de colțurile formei noi; Ctrl+Z o dezleagă iar', async ({ page }) => {
  await cotaPeDreptunghi(page, true);
  await expect(buton(page)).toHaveCount(0);
  await page.locator('[data-unealta="selectie"]').click();
  await randuri(page).first().click();
  await expect(page.locator('[data-editare="lipire"]')).toBeAttached();
  await clic(page, { x: 85, y: 50 }, true);
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(2);
  await page.locator('[data-editare="boolean-uneste"]').click();
  await expect(randuri(page)).toHaveCount(1);
  await expect(cote(page)).toHaveAttribute('data-stare', 'dezlegata');

  await alegeCota(page);
  await expect(buton(page)).toBeVisible();
  await buton(page).click();
  await expect(cote(page)).toHaveAttribute('data-stare', 'legata');
  await expect(cote(page)).toHaveAttribute('data-text', '100');
  await expect(buton(page)).toHaveCount(0);
  await expect(page.getByTestId('cota-mesaj')).toHaveCount(0);

  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveAttribute('data-stare', 'dezlegata');
});

test('forma mutată pe altă foaie: nimic acolo, „Leagă din nou” spune de ce, iar cota rămâne dezlegată', async ({ page }) => {
  await cotaPeDreptunghi(page, false);
  await page.locator('[data-unealta="selectie"]').click();
  const s = (await ecran(page, await vedere(page)))(20, 50);
  await page.mouse.click(s.x, s.y, { button: 'right' });
  await page.locator('[data-meniu="muta-pe-noua"]').click();
  await expect(cote(page)).toHaveAttribute('data-stare', 'dezlegata');
  await alegeCota(page);
  await buton(page).click();
  await expect(page.getByTestId('cota-mesaj')).toContainText('Niciun capăt dezlegat nu stă pe un punct al unei forme');
  await expect(cote(page)).toHaveAttribute('data-stare', 'dezlegata');
});
