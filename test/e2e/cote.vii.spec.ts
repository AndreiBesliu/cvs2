import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Distanțele vii (ADR 0331 §2, feliile 10.4↑s și s-2): cât se trage o formă, cât se trage de un mâner și cât se desenează una
 * nouă, liniile până la marginea foii (stânga, jos) și până la vecinul cel mai apropiat, cu cifrele lor; la eliberare pleacă;
 * nimic nu intră în document. Oprite din Setări, nu apar.
 * Dreptunghiul: „Adaugă dreptunghi” (100 × 60 din (20, 20)), tras de latura de jos, din (70, 20), cu Alt (fără lipire).
 */
test.use({ locale: 'ro-RO', viewport: { width: 1280, height: 720 } });

type P = { readonly x: number; readonly y: number };
const linii = (page: Page) => page.locator('[data-testid="distante-vii"] g.distanta-vie');

async function peEcran(page: Page, p: P): Promise<P> {
  return (await ecran(page, await vedere(page)))(p.x, p.y);
}
/** Începe tragerea din `a` până în `b` (mm), fără să elibereze, cu Alt (lipirea oprită). */
async function trageFaraEliberare(page: Page, a: P, b: P): Promise<void> {
  const sa = await peEcran(page, a), sb = await peEcran(page, b);
  await page.mouse.move(sa.x, sa.y);
  await page.keyboard.down('Alt');
  await page.mouse.down();
  await page.mouse.move((sa.x + sb.x) / 2, (sa.y + sb.y) / 2, { steps: 4 });
  await page.mouse.move(sb.x, sb.y, { steps: 4 });
}
async function valoare(page: Page, fel: string, axa: string): Promise<number> {
  return Number(await linii(page).and(page.locator(`[data-fel="${fel}"][data-axa="${axa}"]`)).getAttribute('data-valoare'));
}

test('cât se trage: marginea foii în stânga și jos, cu cifrele; la eliberare, nimic', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await trageFaraEliberare(page, { x: 70, y: 20 }, { x: 100, y: 30 });
  await expect(linii(page)).toHaveCount(2);
  // Mutarea e cât a dus mausul pe ecran: în jur de (30, 10), deci stânga ≈ 50, jos ≈ 30.
  expect(Math.abs((await valoare(page, 'foaie', 'x')) - 50)).toBeLessThan(1);
  expect(Math.abs((await valoare(page, 'foaie', 'y')) - 30)).toBeLessThan(1);
  await expect(linii(page).and(page.locator('[data-axa="x"]')).locator('text')).toHaveText(/^\d+(,\d+)?$/);
  await page.mouse.up();
  await page.keyboard.up('Alt');
  await expect(page.getByTestId('distante-vii')).toHaveCount(0);
});

test('vecinul aproape: linia până la el; departe (peste pragul de 50 px), fără', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  // Cercul (55..85, 35..65) e ales: tras cu 70 mm la dreapta (125..155), lângă dreptunghi (până la 120): un gol de 5 mm.
  await trageFaraEliberare(page, { x: 70, y: 35 }, { x: 140, y: 35 });
  await expect(linii(page).and(page.locator('[data-fel="vecin"][data-axa="x"]'))).toHaveCount(1);
  const gol = await valoare(page, 'vecin', 'x');
  expect(gol).toBeGreaterThan(0);
  expect(gol).toBeLessThan(15);
  // Puțin mai departe decât pragul pe ecran (50 px, nu 50 mm: golul rămâne sub 50 mm): linia vecinului pleacă, marginea
  // foii rămâne.
  const s = await vedere(page);
  expect(50 / s.scara + 15, 'golul de probă, sub 50 mm').toBeLessThan(50);
  const departe = await peEcran(page, { x: 140 + 50 / s.scara + 10, y: 35 });
  await page.mouse.move(departe.x, departe.y, { steps: 4 });
  await expect(linii(page).and(page.locator('[data-fel="vecin"]'))).toHaveCount(0);
  await expect(linii(page).and(page.locator('[data-fel="foaie"]'))).toHaveCount(2);
  await page.mouse.up();
  await page.keyboard.up('Alt');
});

test('oprite din Setări › Cotele: nu apar', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cncvs2.cote', JSON.stringify({ v: 1, masurare: { vii: false } }));
  });
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await trageFaraEliberare(page, { x: 70, y: 20 }, { x: 100, y: 30 });
  // Mutarea chiar e în curs: bara selecției s-a ascuns.
  await page.waitForTimeout(300);
  await expect(page.getByTestId('distante-vii')).toHaveCount(0);
  await page.mouse.up();
  await page.keyboard.up('Alt');
});

test('cât se desenează un dreptunghi nou: marginea foii și forma de alături ca vecin; la eliberare, nimic', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="dreptunghi"]').click();
  // Noul dreptunghi, din (130, 30) până în (150, 60): stânga 130, jos 30, iar dreptunghiul de alături (până la 120) e la 10.
  const a = await peEcran(page, { x: 130, y: 30 }), b = await peEcran(page, { x: 150, y: 60 });
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await expect(page.getByTestId('desen-previzualizare')).toBeVisible();
  await expect(linii(page).and(page.locator('[data-fel="vecin"][data-axa="x"]'))).toHaveCount(1);
  expect(Math.abs((await valoare(page, 'foaie', 'x')) - 130)).toBeLessThan(1);
  expect(Math.abs((await valoare(page, 'foaie', 'y')) - 30)).toBeLessThan(1);
  expect(Math.abs((await valoare(page, 'vecin', 'x')) - 10)).toBeLessThan(1);
  await page.mouse.up();
  await expect(page.getByTestId('distante-vii')).toHaveCount(0);
});

test('cât se trage de un mâner: marginea foii după forma de atunci; la eliberare, nimic', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="transformare"]').click();
  await expect(page.locator('[data-maner="v"]')).toBeVisible();
  // Latura din stânga (20) trasă până la 45: stânga 45; jos rămâne 20.
  const m = await page.locator('[data-maner="v"]').boundingBox();
  if (!m) throw new Error('mânerul v n-are cutie');
  const de = { x: m.x + m.width / 2, y: m.y + m.height / 2 };
  const la = await peEcran(page, { x: 45, y: 50 });
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move((de.x + la.x) / 2, de.y, { steps: 3 });
  await page.mouse.move(la.x, de.y, { steps: 3 });
  await expect(linii(page)).toHaveCount(2);
  expect(Math.abs((await valoare(page, 'foaie', 'x')) - 45)).toBeLessThan(1);
  expect(Math.abs((await valoare(page, 'foaie', 'y')) - 20)).toBeLessThan(1e-6);
  await page.mouse.up();
  await expect(page.getByTestId('distante-vii')).toHaveCount(0);
});
