import { test, expect, type Page } from '@playwright/test';
import { faraEroriInJurnal } from './ajutor-jurnal.ts';

/**
 * Vectorii unei piese 3D în foaie (ADR 0342, felia 3.Ct), în aplicația construită:
 * - un STL se deschide pe „Model 3D”, ca azi; „Vectori”, în capul ferestrei, aduce fereastra vectorilor: câte un contur pe
 *   fiecare treaptă (implicit), conturul văzut de sus, secțiunea la o înălțime; „Importă” pune câte o piesă pe treaptă,
 *   aliniate, cu înălțimile în nume;
 * - o plasă `.cvd` (cum o trimite Easy 3Draw) se deschide pe „Vectori”, fără unitate de ales, și trece și pe „Model 3D”;
 * - un `.cvd` stricat se refuză cu motivul lui.
 * Valorile, pe hârtie: `trepte.stl` are 4 terase pătrate de 40, 30, 20 și 10 mm, de câte 3 mm (corpusul modelelor).
 */

test.use({ locale: 'ro-RO' });

type P = [number, number, number];
/** Cutia, cu normalele în afară (două triunghiuri pe față). */
function cutie(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
  const q = (a: P, b: P, c: P, d: P): number[] => [...a, ...b, ...c, ...a, ...c, ...d];
  const p = (x: number, y: number, z: number): P => [x, y, z];
  return [
    ...q(p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), p(x1, y0, z0)), ...q(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)),
    ...q(p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)), ...q(p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)),
    ...q(p(x1, y1, z0), p(x0, y1, z0), p(x0, y1, z1), p(x1, y1, z1)), ...q(p(x0, y1, z0), p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1)),
  ];
}
/** Octeții unui `.cvd`: „CVD1”, numărul triunghiurilor, numerele Float64 (ca în ADR 0342). */
function cvd(numere: readonly number[]): Buffer {
  const b = Buffer.alloc(8 + 8 * numere.length);
  b.write('CVD1', 0, 'latin1');
  b.writeUInt32LE(numere.length / 9, 4);
  numere.forEach((x, k) => { b.writeDoubleLE(x, 8 + 8 * k); });
  return b;
}

async function alege(page: Page, fisier: string | { name: string; mimeType: string; buffer: Buffer }): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles(typeof fisier === 'string' ? `test/fixtures/model3d/${fisier}` : fisier);
}

test('un STL: „Vectori” dă treptele, umbra și secțiunea; „Importă” pune câte o piesă pe treaptă, cu înălțimile în nume', async ({ page }) => {
  await alege(page, 'trepte.stl');
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  await expect(page.locator('[data-camp="import-model-ce-model"]')).toBeChecked();
  await page.locator('[data-camp="import-model-ce-vectori"]').check();
  await expect(page.getByTestId('vectori3d-fereastra')).toBeVisible();
  await expect(page.locator('[data-camp="vectori3d-fel-trepte"]')).toBeChecked();
  await expect(page.getByTestId('vectori3d-triunghiuri')).toHaveText('48 de triunghiuri (STL binar)');
  await expect(page.getByTestId('vectori3d-piese')).toHaveText('4 piese: 40 × 40 mm');
  await expect(page.getByTestId('vectori3d-previz')).toHaveAttribute('data-grupuri', '4');
  await page.locator('[data-camp="vectori3d-fel-umbra"]').check();
  await expect(page.getByTestId('vectori3d-piese')).toHaveText('1 piesă: 40 × 40 mm');
  // secțiunea, implicit la mijlocul piesei (6 mm): regiunea de chiar sub 6, terasa de 30
  await page.locator('[data-camp="vectori3d-fel-sectiune"]').check();
  await expect(page.getByTestId('vectori3d-piese')).toHaveText('1 piesă: 30 × 30 mm');
  await page.locator('[data-camp="vectori3d-z"]').fill('10');
  await page.locator('[data-camp="vectori3d-z"]').press('Enter');
  await expect(page.getByTestId('vectori3d-piese')).toHaveText('1 piesă: 10 × 10 mm');
  // înapoi la trepte, apoi „Importă”: patru piese, aliniate, într-un pas
  await page.locator('[data-camp="vectori3d-fel-trepte"]').check();
  await expect(page.getByTestId('vectori3d-piese')).toHaveText('4 piese: 40 × 40 mm');
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('vectori3d-fereastra')).toHaveCount(0);
  const lista = page.getByTestId('lista-vectori');
  for (const nume of ['trepte 0–3 mm', 'trepte 3–6 mm', 'trepte 6–9 mm', 'trepte 9–12 mm']) await expect(lista.getByText(nume, { exact: true })).toHaveCount(1);
  await faraEroriInJurnal(page);
});

test('o plasă .cvd se deschide pe „Vectori”, fără unitate de ales, și trece și pe „Model 3D”', async ({ page }) => {
  const numere = [...cutie(0, 0, 0, 20, 20, 2), ...cutie(5, 5, 1.85, 15, 15, 5)];
  await alege(page, { name: 'turn.cvd', mimeType: 'application/octet-stream', buffer: cvd(numere) });
  await expect(page.getByTestId('vectori3d-fereastra')).toBeVisible();
  await expect(page.locator('[data-camp="import-model-ce-vectori"]')).toBeChecked();
  await expect(page.getByTestId('vectori3d-triunghiuri')).toHaveText('24 de triunghiuri (plasă trimisă din Easy 3Draw)');
  await expect(page.locator('[data-camp="vectori3d-unitate-mm"]')).toHaveCount(0);
  await expect(page.getByTestId('vectori3d-piese')).toHaveText('2 piese: 20 × 20 mm');
  await page.locator('[data-camp="import-model-ce-model"]').check();
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  await expect(page.getByTestId('model-triunghiuri')).toHaveText('24 de triunghiuri (plasă trimisă din Easy 3Draw)');
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 20 × 20 × 5 mm');
  await page.locator('[data-buton="renunta"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('lista-vectori').locator('li')).toHaveCount(0);
});

test('un .cvd stricat se refuză cu motivul lui, fără nimic în foaie', async ({ page }) => {
  await alege(page, { name: 'stricat.cvd', mimeType: 'application/octet-stream', buffer: Buffer.from('CVD1 nu e o plasă') });
  await expect(page.getByTestId('vectori3d-refuz')).toContainText('nu e o plasă .cvd întreagă');
  await expect(page.locator('[data-buton="importa"]')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('lista-vectori').locator('li')).toHaveCount(0);
});

/*
 * OBJ și 3MF pe „Vectori” (felia 20.1↑e-2): unitatea se alege la un OBJ, iar la un 3MF e cea din fișier (alegerea ascunsă);
 * arhiva 3MF se desface și aici; refuzurile spun formatul. Valorile, ca în `model3d.formate.spec.ts`.
 */
test('un OBJ pe „Vectori”: unitatea la alegere; un 3MF: unitatea din fișier, fără alegere', async ({ page }) => {
  await alege(page, 'tetraedru-negativ.obj');
  await page.locator('[data-camp="import-model-ce-vectori"]').check();
  await expect(page.getByTestId('vectori3d-fereastra')).toBeVisible();
  await expect(page.getByTestId('vectori3d-triunghiuri')).toHaveText('4 triunghiuri (OBJ)');
  await expect(page.locator('[data-camp="vectori3d-unitate-inch"]')).toHaveCount(1);
  await page.locator('[data-camp="vectori3d-fel-umbra"]').check();
  await expect(page.getByTestId('vectori3d-piese')).toHaveText('1 piesă: 4 × 3 mm');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/componente.3mf');
  await page.locator('[data-camp="import-model-ce-vectori"]').check();
  await expect(page.getByTestId('vectori3d-triunghiuri')).toHaveText('24 de triunghiuri (3MF)');
  await expect(page.locator('[data-camp="vectori3d-unitate-mm"]')).toHaveCount(0);
  await page.locator('[data-camp="vectori3d-fel-umbra"]').check();
  // Pe hârtie: cutia 2 × 1 cm și copia ei rotită, unite: 3,5 × 2,25 cm, în mm.
  await expect(page.getByTestId('vectori3d-piese')).toHaveText('1 piesă: 35 × 22,5 mm');
  await faraEroriInJurnal(page);
});

test('pe „Vectori”, refuzurile spun formatul: un OBJ cu un număr stricat, o arhivă 3MF stricată', async ({ page }) => {
  await alege(page, 'refuzat-numar.obj');
  await page.locator('[data-camp="import-model-ce-vectori"]').check();
  await expect(page.getByTestId('vectori3d-refuz')).toHaveText('Fișierul nu e un OBJ citibil: o față trimite la un vârf care nu există, ori un vârf are mai puțin de trei numere sau un număr stricat. La fel un număr de peste 4 096 de caractere.');
  await expect(page.locator('[data-buton="importa"]')).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/refuzat-nu-zip.3mf');
  await page.locator('[data-camp="import-model-ce-vectori"]').check();
  await expect(page.getByTestId('vectori3d-refuz')).toContainText('Fișierul nu e un 3MF citibil');
  await expect(page.locator('[data-buton="importa"]')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('lista-vectori').locator('li')).toHaveCount(0);
});
