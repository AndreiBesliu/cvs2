import { test, expect, type Page } from '@playwright/test';
import { adauga, deschideMeniulContului, ecran, vedere } from './ajutor-panza.ts';

/**
 * Previzualizarea vie a transformării (ADR 0330, cererile owner-ului din 29.11.2026, felia 10.4↑j), în browser: cât se trage
 * de un mâner, forma aleasă se desenează cum ar ieși, iar cotele legate de ea arată măsura de atunci; la eliberare,
 * transformarea intră în document, la Escape nu rămâne nimic. Comutatorul din Setări › Pânza o oprește (atunci se vede doar
 * conturul cutiei, ca înainte). Proba: dreptunghiul „Adaugă dreptunghi” (100 × 60 din (20, 20)), cu o cotă orizontală de 100
 * pe vârfurile lui de sus.
 */
test.use({ locale: 'ro-RO' });

type P = { readonly x: number; readonly y: number };
const strat = (page: Page) => page.getByTestId('strat-cote');
const cota = (page: Page) => page.locator('[data-testid="strat-cote"] g[data-cota]:not(.cota-noua)').first();
const previz = (page: Page) => page.getByTestId('transformare-previzualizare');
const dialog = (page: Page) => page.getByTestId('dialog-setari');

async function laEcran(page: Page, p: P): Promise<P> {
  return (await ecran(page, await vedere(page)))(p.x, p.y);
}
async function clic(page: Page, p: P): Promise<void> {
  const s = await laEcran(page, p);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  await page.mouse.click(s.x, s.y);
}

/**
 * Dreptunghiul cu cota lui de sus, apoi unealta Transformare, cu dreptunghiul ales (mânerele la vedere). Cu `cuCerc`, pe foaie
 * mai stă un cerc (R15, în (70, 50), înăuntrul dreptunghiului), nealese: previzualizarea nu-l desenează.
 */
async function cuCotaSiManere(page: Page, cuCerc = false): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  if (cuCerc) await adauga(page, 'cerc');
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
  await clic(page, { x: 21, y: 79 });
  await clic(page, { x: 119, y: 80.5 });
  await clic(page, { x: 70, y: 100 });
  await expect(cota(page)).toHaveAttribute('data-text', '100');
  await alegeDreptunghiul(page);
}

/**
 * Dreptunghiul, ales cu Selecția (un clic pe latura lui din stânga: sub o formă aleasă stă bara plutitoare a selecției, iar
 * un clic pe latura de jos, sub cerc, ar cădea pe butoanele ei), apoi unealta Transformare, cu mânerele lui la vedere.
 */
async function alegeDreptunghiul(page: Page): Promise<void> {
  await page.locator('[data-unealta="selectie"]').click();
  await clic(page, { x: 20, y: 50 });
  await expect(page.getByTestId('lista-vectori').locator('[data-instanta]').first()).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-unealta="transformare"]').click();
  await expect(page.locator('[data-unealta="transformare"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-maner="e"]')).toBeVisible();
}

/** Apasă pe mânerul din dreapta și îl trage până la X-ul dat al foii, fără să-l elibereze. */
async function tragePana(page: Page, x: number): Promise<void> {
  const b = await page.locator('[data-maner="e"]').boundingBox();
  if (!b) throw new Error('mânerul e n-are cutie');
  const de = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  const la = await laEcran(page, { x, y: 50 });
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move((de.x + la.x) / 2, de.y, { steps: 3 });
  await page.mouse.move(la.x, de.y, { steps: 3 });
}

/** Marginea din dreapta a formei previzualizate, în mm pe foaie, citită din drumul ei (un dreptunghi: doar M și L). */
async function dreaptaPrevizualizarii(page: Page): Promise<number> {
  const d = (await previz(page).locator('path').first().getAttribute('d')) ?? '';
  const xs = [...d.matchAll(/[ML] (-?[\d.]+(?:e-?\d+)?) (-?[\d.]+(?:e-?\d+)?)/g)].map((m) => Number(m[1]));
  if (xs.length < 4) throw new Error(`drumul previzualizării: ${d}`);
  const v = await vedere(page);
  return (Math.max(...xs) - v.tx) / v.scara;
}

test('cât se trage de mâner, forma se vede cum ar ieși, iar cota legată arată măsura de atunci; la eliberare intră în document', async ({ page }) => {
  await cuCotaSiManere(page, true);
  await expect(page.getByTestId('lista-vectori').locator('[data-instanta]')).toHaveCount(2);
  await expect(previz(page)).toHaveCount(0);
  // Mânerul din dreapta, dus de la X 120 la X 170: lățimea trece de la 100 la 150 (lipirea poate rotunji la grilă: se citește
  // din cotă, apoi se compară cu forma previzualizată).
  await tragePana(page, 170);
  // Doar forma aleasă se previzualizează (cercul nealese, nu).
  await expect(previz(page).locator('path')).toHaveCount(1);
  await expect.poll(async () => Number(await cota(page).getAttribute('data-valoare'))).toBeGreaterThan(140);
  const latime = Number(await cota(page).getAttribute('data-valoare'));
  expect(latime).toBeLessThan(160);
  expect(Math.abs((await dreaptaPrevizualizarii(page)) - (20 + latime)), 'forma previzualizată are lățimea din cotă').toBeLessThan(0.6);
  // Mai departe, la X 220: amândouă urmează.
  const la = await laEcran(page, { x: 220, y: 50 });
  await page.mouse.move(la.x, la.y, { steps: 3 });
  await expect.poll(async () => Number(await cota(page).getAttribute('data-valoare'))).toBeGreaterThan(190);
  const latime2 = Number(await cota(page).getAttribute('data-valoare'));
  expect(Math.abs((await dreaptaPrevizualizarii(page)) - (20 + latime2))).toBeLessThan(0.6);
  // Eliberat: previzualizarea pleacă, documentul are forma nouă, cota rămâne la măsura ei.
  await page.mouse.up();
  await expect(previz(page)).toHaveCount(0);
  await expect(cota(page)).toHaveAttribute('data-valoare', String(latime2));
  await expect(page.getByTestId('lista-vectori').locator('[data-instanta]').first()).toContainText(`dreptunghi ${latime2.toFixed(2).replace('.', ',')} × 60,00`);
  // O anulare întoarce forma și cota.
  await page.keyboard.press('Control+z');
  await expect(cota(page)).toHaveAttribute('data-valoare', '100');
});

test('Escape în timpul tragerii: previzualizarea pleacă, forma și cota rămân cum erau', async ({ page }) => {
  await cuCotaSiManere(page);
  await tragePana(page, 170);
  await expect(previz(page).locator('path')).toHaveCount(1);
  await expect.poll(async () => Number(await cota(page).getAttribute('data-valoare'))).toBeGreaterThan(140);
  await page.keyboard.press('Escape');
  await expect(previz(page)).toHaveCount(0);
  await expect(cota(page)).toHaveAttribute('data-valoare', '100');
  await page.mouse.up();
  await expect(cota(page)).toHaveAttribute('data-valoare', '100');
  await expect(page.getByTestId('lista-vectori').locator('[data-instanta]').first()).toContainText('dreptunghi 100,00 × 60,00');
});

test('Setări › Pânza: cu „Previzualizarea vie” oprită, cât se trage se vede doar conturul cutiei, iar cota se schimbă la eliberare; setarea se ține', async ({ page }) => {
  await cuCotaSiManere(page);
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).locator('[data-setari-sectiune="panza"]').click();
  const bifa = dialog(page).locator('[data-setare="panza.previzualizare"]');
  await expect(bifa).toBeChecked();
  await bifa.uncheck();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await page.reload();
  await alegeDreptunghiul(page);
  await tragePana(page, 170);
  await expect(page.getByTestId('manere-contur')).toHaveCount(1);
  await expect(previz(page)).toHaveCount(0);
  await expect(cota(page)).toHaveAttribute('data-valoare', '100');
  await page.mouse.up();
  await expect.poll(async () => Number(await cota(page).getAttribute('data-valoare'))).toBeGreaterThan(140);
});
