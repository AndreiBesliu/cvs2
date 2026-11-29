import { test, expect, type Page } from '@playwright/test';

/**
 * Fereastra „Model 3D” în aplicația construită (ADR 0350 §8, felia 20.1↑c): un `.stl` ales în „Importă…” se citește în
 * workerul modelului; fereastra spune triunghiurile, mărimea așezată și câmpul, cu modelul văzut de sus, umbrit; unitatea,
 * fața de sus, „Rotește 90°”, oglindirea, mărimea și precizia schimbă ce se arată; refuzurile au motivul lor; Escape și
 * Renunță nu lasă nimic. Valorile, din corpusul modelelor (`test/fixtures/model3d/asteptat.json`), pe hârtie.
 */

test.use({ locale: 'ro-RO' });

async function deschide(page: Page, fisier: string): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles(`test/fixtures/model3d/${fisier}`);
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
}

test('treptele: 48 de triunghiuri, 40 × 40 × 12 mm, câmpul la precizia aleasă singură, modelul umbrit', async ({ page }) => {
  await deschide(page, 'trepte.stl');
  await expect(page.getByTestId('model-triunghiuri')).toHaveText('48 de triunghiuri (STL binar)');
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 40 × 40 × 12 mm');
  // 40 / 4000 = 0,01 → cel puțin 0,05 mm: 800 × 800 de celule.
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 800 × 800 celule de 0,05 mm');
  await expect(page.locator('[data-camp="model-celula"]')).toHaveValue('0,05');
  await expect(page.getByTestId('model-previz')).toBeVisible();
  // „Importă” vine cu documentul (forma `model`), în felia următoare.
  await expect(page.locator('[data-buton="importa"]')).toBeDisabled();
  await expect(page.getByTestId('model-scoase')).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('unitatea, fața de sus, rotirea, mărimea și precizia schimbă mărimea și câmpul', async ({ page }) => {
  await deschide(page, 'tetraedru-solid-binar.stl');
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 4 × 3 × 2 mm');
  // Față (−Y) sus: Y devine Z.
  await page.locator('[data-camp="model-fata-fata"]').check();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 4 × 2 × 3 mm');
  // Un sfert de tură în jurul lui Z: X și Y se schimbă.
  await page.locator('[data-buton="model-roteste"]').click();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 2 × 4 × 3 mm');
  // Inch: de 25,4 ori; precizia se alege din nou: 101,6 / 4000 → 0,05.
  await page.locator('[data-camp="model-unitate-inch"]').check();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 50,8 × 101,6 × 76,2 mm');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 1016 × 2032 celule de 0,05 mm');
  // Mărimea 200 %: celula 203,2 / 4000 = 0,0508 → 0,1.
  await page.locator('[data-camp="model-scara"]').fill('200');
  await page.locator('[data-camp="model-scara"]').press('Enter');
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 101,6 × 203,2 × 152,4 mm');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 1016 × 2032 celule de 0,1 mm');
  // Precizia scrisă de mână rămâne.
  await page.locator('[data-camp="model-celula"]').fill('1');
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 102 × 204 celule de 1 mm');
  // Oglindirea nu schimbă mărimea.
  await page.locator('[data-camp="model-oglX"]').check();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 101,6 × 203,2 × 152,4 mm');
  await expect(page.getByTestId('model-surplus')).toContainText('cam 1 mm');
  // O altă unitate alege din nou precizia (cea scrisă era pentru inch): 8 / 4000 → 0,05 mm.
  await page.locator('[data-camp="model-unitate-mm"]').check();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 4 × 8 × 6 mm');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 80 × 160 celule de 0,05 mm');
});

test('triunghiurile stricate se numără; refuzurile au motivul lor; Escape și Renunță nu lasă nimic în document', async ({ page }) => {
  await deschide(page, 'stricate.stl');
  await expect(page.getByTestId('model-triunghiuri')).toHaveText('12 triunghiuri (STL text)');
  await expect(page.getByTestId('model-scoase')).toHaveText('3 triunghiuri fără arie sau cu numere stricate au fost scoase.');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  for (const [f, text] of [
    ['refuzat-text.stl', 'nu e un STL'],
    ['refuzat-degenerat.stl', 'niciun triunghi cu arie'],
  ] as const) {
    await page.locator('[data-camp="fisier-svg"]').setInputFiles(`test/fixtures/model3d/${f}`);
    await expect(page.getByTestId('model-refuz')).toContainText(text);
    await page.locator('[data-buton="renunta"]').click();
    await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  }
  await expect(page.getByTestId('lista-vectori').locator('li')).toHaveCount(0);
});
