import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Unghiurile în unealta Măsoară (ADR 0330, cererile owner-ului din 29.11.2026, felia 10.4↑k), în browser:
 *
 * - cursorul pe un colț arată unghiul lui, fără niciun clic; Enter îl păstrează ca o cotă a unghiului;
 * - cu amândouă punctele măsurii apăsate pe laturi drepte, măsura spune și unghiul dintre ele (de la primul clic, și pentru
 *   latura de sub cursor); „Păstrează unghiul” pune cota unghiului; la laturi paralele, distanța dintre ele;
 * - punctele din vârfuri sau din afara laturilor măsoară ca înainte, fără unghi.
 *
 * Proba: dreptunghiul „Adaugă dreptunghi” (100 × 60 din (20, 20)), cu colțuri de 90°, și un triunghi dreptunghic isoscel tras
 * cu Pen-ul (colțuri de 45°, 90°, 45°; nodurile cad pe pixeli, deci unghiurile lui se compară în toleranță).
 */
test.use({ locale: 'ro-RO' });

type P = { readonly x: number; readonly y: number };
const strat = (page: Page) => page.getByTestId('strat-cote');
const cote = (page: Page) => page.locator('[data-testid="strat-cote"] g[data-cota]:not(.cota-noua)');

async function laEcran(page: Page, p: P): Promise<P> {
  return (await ecran(page, await vedere(page)))(p.x, p.y);
}
async function clic(page: Page, p: P): Promise<void> {
  const s = await laEcran(page, p);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  await page.mouse.click(s.x, s.y);
}
async function peste(page: Page, p: P): Promise<void> {
  const s = await laEcran(page, p);
  await page.mouse.move(s.x - 3, s.y - 3);
  await page.mouse.move(s.x, s.y, { steps: 3 });
}

async function masoara(page: Page): Promise<void> {
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
  await page.getByTestId('cote-fel-masoara').click();
  await expect(strat(page)).toHaveAttribute('data-fel', 'masoara');
}

async function cuDreptunghi(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await masoara(page);
}

/** Gradele dintr-un text ca „Colțul: 45,1°” (virgula sau punctul zecimal). */
const grade = (text: string | null): number => Number((/(-?[\d.,]+)\s*°/.exec(text ?? '')?.[1] ?? 'NaN').replace(',', '.'));

test('cursorul pe un colț arată unghiul lui, fără niciun clic; pe o latură sau în gol, nu; Enter îl păstrează ca o cotă a unghiului', async ({ page }) => {
  await cuDreptunghi(page);
  await expect(page.getByTestId('masura-colt')).toHaveCount(0);
  await peste(page, { x: 20, y: 20 });
  await expect(page.getByTestId('masura-colt')).toHaveText('Colțul: 90°');
  await expect(page.getByTestId('masura-colt-jos')).toHaveText('Colțul: 90°');
  await expect(page.getByTestId('masura-colt-desen').locator('path')).toHaveAttribute('d', /^M[\d. -]+ A[\d. -]+$/);
  // Mijlocul unei laturi nu e un colț; nici un loc gol.
  await peste(page, { x: 70, y: 20 });
  await expect(page.getByTestId('masura-colt')).toHaveCount(0);
  await peste(page, { x: 200, y: 150 });
  await expect(page.getByTestId('masura-colt')).toHaveCount(0);
  // Alt colț, apoi Enter: o cotă a unghiului, de 90°, într-un pas de anulare.
  await peste(page, { x: 120, y: 80 });
  await expect(page.getByTestId('masura-colt')).toHaveText('Colțul: 90°');
  await page.keyboard.press('Enter');
  await expect(cote(page)).toHaveCount(1);
  await expect(cote(page).first()).toHaveAttribute('data-fel', 'unghi');
  await expect(cote(page).first()).toHaveAttribute('data-valoare', '90');
  await expect(page.getByTestId('masura-colt')).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(0);
});

test('clic pe două laturi: măsura spune și unghiul dintre ele, încă de la trecerea peste a doua; „Păstrează unghiul” pune cota lui', async ({ page }) => {
  await cuDreptunghi(page);
  // Latura de jos (y = 20), într-un punct oarecare al ei.
  await clic(page, { x: 55, y: 20 });
  await expect(page.getByTestId('masura-laturi')).toHaveCount(0);
  // Cursorul peste latura din stânga (x = 20): unghiul se vede înaintea celui de-al doilea clic.
  await peste(page, { x: 20, y: 60 });
  await expect(page.getByTestId('masura-laturi')).toHaveText('Între laturi: 90°');
  await expect(page.getByTestId('masura-latura')).toHaveCount(2);
  // În gol, fără a doua latură: fără unghi.
  await peste(page, { x: 200, y: 150 });
  await expect(page.getByTestId('masura-laturi')).toHaveCount(0);
  await clic(page, { x: 20, y: 60 });
  await expect(page.getByTestId('masura-laturi')).toHaveText('Între laturi: 90°');
  await expect(page.getByTestId('masura-jos')).toContainText('Între laturi: 90°');
  // Distanța dintre cele două puncte rămâne în măsură, cu „Păstrează” al ei.
  await expect(page.getByTestId('masura-pastreaza')).toBeVisible();
  await page.getByTestId('masura-pastreaza-unghi').click();
  await expect(cote(page)).toHaveCount(1);
  await expect(cote(page).first()).toHaveAttribute('data-fel', 'unghi');
  await expect(cote(page).first()).toHaveAttribute('data-valoare', '90');
  await expect(page.getByTestId('masura')).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(0);
});

test('două laturi paralele: distanța dintre ele, fără „Păstrează unghiul”; aceeași latură de două ori: fără unghi', async ({ page }) => {
  await cuDreptunghi(page);
  await clic(page, { x: 45, y: 20 });
  await clic(page, { x: 95, y: 80 });
  await expect(page.getByTestId('masura-laturi')).toHaveText('Laturi paralele, la 60 mm');
  await expect(page.getByTestId('masura-pastreaza-unghi')).toHaveCount(0);
  await expect(page.getByTestId('masura-pastreaza')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('masura')).toHaveCount(0);
  // Două puncte pe aceeași latură: doar distanța dintre ele.
  await clic(page, { x: 45, y: 20 });
  await clic(page, { x: 95, y: 20 });
  await expect(page.getByTestId('masura')).toContainText('50');
  await expect(page.getByTestId('masura-laturi')).toHaveCount(0);
});

test('punctele din vârfuri sau din afara formei măsoară ca înainte: distanța, fără unghi între laturi', async ({ page }) => {
  await cuDreptunghi(page);
  // Din vârf în vârf: într-un vârf se întâlnesc două laturi, deci niciuna nu e „cea apăsată”.
  await clic(page, { x: 20, y: 20 });
  await clic(page, { x: 120, y: 80 });
  // Diagonala dreptunghiului: √(100² + 60²) = 116,619.
  await expect(page.getByTestId('masura')).toContainText('116,619 mm');
  await expect(page.getByTestId('masura-laturi')).toHaveCount(0);
  await expect(page.getByTestId('masura-pastreaza-unghi')).toHaveCount(0);
  await page.keyboard.press('Escape');
  // De pe o latură până într-un loc gol: fără unghi.
  await clic(page, { x: 55, y: 20 });
  await clic(page, { x: 200, y: 150 });
  await expect(page.getByTestId('masura')).toBeVisible();
  await expect(page.getByTestId('masura-laturi')).toHaveCount(0);
  // Cu o măsură pusă, colțul de sub cursor nu se mai anunță (cipul măsurii rămâne).
  await peste(page, { x: 120, y: 80 });
  await expect(page.getByTestId('masura-colt')).toHaveCount(0);
});

test('un triunghi tras cu Pen-ul: colțurile de 45° și 90°, iar între catetă și ipotenuză, 45° de partea în care s-a dat clic', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-unealta="pen"]').click();
  await expect(page.locator('[data-unealta="pen"]')).toHaveAttribute('aria-pressed', 'true');
  // (50, 40) → (150, 40) → (150, 140), închis pe primul nod: unghiul drept în (150, 40).
  for (const p of [{ x: 50, y: 40 }, { x: 150, y: 40 }, { x: 150, y: 140 }, { x: 50, y: 40 }]) await clic(page, p);
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(1);
  await masoara(page);
  await peste(page, { x: 50, y: 40 });
  await expect(page.getByTestId('masura-colt')).toBeVisible();
  expect(Math.abs(grade(await page.getByTestId('masura-colt').textContent()) - 45)).toBeLessThan(0.6);
  await peste(page, { x: 150, y: 40 });
  await expect(page.getByTestId('masura-colt')).toBeVisible();
  expect(Math.abs(grade(await page.getByTestId('masura-colt').textContent()) - 90)).toBeLessThan(0.6);
  // Cateta de jos și ipotenuza: se întâlnesc în (50, 40), la 45°.
  await clic(page, { x: 110, y: 40 });
  await clic(page, { x: 110, y: 100 });
  await expect(page.getByTestId('masura-laturi')).toBeVisible();
  expect(Math.abs(grade(await page.getByTestId('masura-laturi').textContent()) - 45)).toBeLessThan(0.6);
  await page.getByTestId('masura-pastreaza-unghi').click();
  await expect(cote(page)).toHaveCount(1);
  await expect(cote(page).first()).toHaveAttribute('data-fel', 'unghi');
  expect(Math.abs(Number(await cote(page).first().getAttribute('data-valoare')) - 45)).toBeLessThan(0.6);
});

/** Cutia unui element și cea a zonei libere a pânzei (între panouri), în pixeli. */
async function cutii(page: Page, testId: string): Promise<{ cip: DOMRect; zona: DOMRect }> {
  return page.evaluate((id) => {
    const cip = document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect();
    const zona = document.querySelector('.zona-libera')?.getBoundingClientRect();
    if (!cip || !zona) throw new Error('lipsește cipul sau zona liberă');
    return { cip: cip.toJSON() as DOMRect, zona: zona.toJSON() as DOMRect };
  }, testId);
}
const inZona = (c: { cip: DOMRect; zona: DOMRect }): boolean =>
  c.cip.left >= c.zona.left && c.cip.right <= c.zona.right && c.cip.top >= c.zona.top && c.cip.bottom <= c.zona.bottom;

test('cipul măsurii, cu butoanele lui, rămâne în zona liberă a pânzei, nu sub panouri, și cu un font lat (căderea din CI, 29.11)', async ({ page }) => {
  await page.goto('/');
  // Fontul lat al probelor de așezare (13.A↑c): pe Linux, `system-ui` e oricum lat, iar cipul ajungea sub panoul din dreapta.
  await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  await page.locator('[data-unealta="pen"]').click();
  await expect(page.locator('[data-unealta="pen"]')).toHaveAttribute('aria-pressed', 'true');
  for (const p of [{ x: 50, y: 40 }, { x: 150, y: 40 }, { x: 150, y: 140 }, { x: 50, y: 40 }]) await clic(page, p);
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(1);
  await masoara(page);
  await clic(page, { x: 110, y: 40 });
  await clic(page, { x: 110, y: 100 });
  await expect(page.getByTestId('masura-laturi')).toBeVisible();
  const c = await cutii(page, 'masura');
  expect(inZona(c), JSON.stringify(c)).toBe(true);
  // Butonul de la capătul cipului se poate apăsa.
  await page.getByTestId('masura-pastreaza-unghi').click({ timeout: 5000 });
  await expect(cote(page)).toHaveCount(1);
});

test('o măsură lângă colțul din dreapta-jos al foii: cipul vine înăuntrul zonei libere, cu „Păstrează” la îndemână', async ({ page }) => {
  await cuDreptunghi(page);
  // Lângă colțul din dreapta-jos, dar deasupra zoomului din colțul planșei (felia 28.5↑), care acoperă ultimii ~10 mm de jos.
  await clic(page, { x: 250, y: 30 });
  await clic(page, { x: 295, y: 16 });
  await expect(page.getByTestId('masura')).toBeVisible();
  const c = await cutii(page, 'masura');
  expect(inZona(c), JSON.stringify(c)).toBe(true);
  await page.getByTestId('masura-pastreaza').click({ timeout: 5000 });
  await expect(cote(page)).toHaveCount(1);
});

test('cipul unui colț de lângă marginea din dreapta a foii rămâne și el în zona liberă', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  await page.locator('[data-unealta="pen"]').click();
  await expect(page.locator('[data-unealta="pen"]')).toHaveAttribute('aria-pressed', 'true');
  for (const p of [{ x: 200, y: 40 }, { x: 298, y: 40 }, { x: 298, y: 140 }, { x: 200, y: 40 }]) await clic(page, p);
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(1);
  await masoara(page);
  await peste(page, { x: 298, y: 40 });
  await expect(page.getByTestId('masura-colt')).toBeVisible();
  const c = await cutii(page, 'masura-colt');
  expect(inZona(c), JSON.stringify(c)).toBe(true);
});

test.describe('în engleză', () => {
  test.use({ locale: 'en-US' });
  test('colțul și unghiul dintre laturi, cu textele englezești', async ({ page }) => {
    await cuDreptunghi(page);
    await peste(page, { x: 20, y: 20 });
    await expect(page.getByTestId('masura-colt')).toHaveText('Corner: 90°');
    await clic(page, { x: 55, y: 20 });
    await clic(page, { x: 20, y: 60 });
    await expect(page.getByTestId('masura-laturi')).toHaveText('Between the sides: 90°');
    await expect(page.getByTestId('masura-pastreaza-unghi')).toHaveText('Keep the angle');
    await page.keyboard.press('Escape');
    await clic(page, { x: 45, y: 20 });
    await clic(page, { x: 95, y: 80 });
    await expect(page.getByTestId('masura-laturi')).toHaveText('Parallel sides, 60 mm apart');
  });
});
