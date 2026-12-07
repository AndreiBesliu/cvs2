import { test, expect, type Page } from '@playwright/test';

/**
 * OBJ și 3MF în fereastra „Model 3D” (ADR 0350 §5, felia 20.1↑e), în aplicația construită: un `.obj` și un `.3mf` aleși în
 * „Importă…” se citesc (3MF-ul desfăcut în fereastră, partea de model în workerul modelului), cu triunghiurile, felul, ce
 * s-a sărit și mărimea așezată; unitatea unui 3MF e cea din fișier (alegerea ei, oprită); refuzurile spun formatul. Valorile,
 * din corpusul modelelor (`test/fixtures/model3d/asteptat.json`), pe hârtie.
 */

test.use({ locale: 'ro-RO' });

async function deschide(page: Page, fisier: string): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles(`test/fixtures/model3d/${fisier}`);
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
}

test('un OBJ: tetraedrul cu indici negativi, cele două elemente fără suprafață sărite, unitatea la alegere; „Importă” îl pune pe planșă', async ({ page }) => {
  await deschide(page, 'tetraedru-negativ.obj');
  await expect(page.getByTestId('model-triunghiuri')).toHaveText('4 triunghiuri (OBJ)');
  await expect(page.getByTestId('model-sarite')).toHaveText('2 elemente fără suprafață (linii, puncte sau suporturi) au fost sărite.');
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 4 × 3 × 2 mm');
  await expect(page.getByTestId('model-unitate-sfat')).toHaveText('STL-ul și OBJ-ul nu își spun unitatea: alege-o după programul care l-a scris.');
  await expect(page.locator('[data-camp="model-unitate-inch"]')).toBeEnabled();
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await expect(page.getByTestId('prop-model')).toContainText('tetraedru-negativ.obj');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('un 3MF: componentele cu transformările lor, în centimetri (citite în mm), suportul sărit; unitatea nu se mai alege', async ({ page }) => {
  // Întâi un OBJ deschis în inch: alegerea se ține minte în pagină, dar nu trece peste unitatea scrisă în 3MF.
  await deschide(page, 'tetraedru-negativ.obj');
  await page.locator('[data-camp="model-unitate-inch"]').check();
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 101,6 × 76,2 × 50,8 mm');
  await page.locator('[data-buton="renunta"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/componente.3mf');
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  await expect(page.getByTestId('model-triunghiuri')).toHaveText('24 de triunghiuri (3MF)');
  await expect(page.getByTestId('model-sarite')).toHaveText('1 element fără suprafață (o linie, un punct sau un suport) a fost sărit.');
  // Pe hârtie: cutia 2 × 1 × 0,5 cm și a doua ei copie rotită, unite: 3,5 × 2,25 × 0,5 cm.
  await expect(page.getByTestId('model-marime')).toHaveText('Mărimea așezată: 35 × 22,5 × 5 mm');
  await expect(page.getByTestId('model-unitate-sfat')).toHaveText('Unitatea e scrisă în fișier (centimeter): modelul e citit în mm.');
  await expect(page.locator('[data-camp="model-unitate-mm"]')).toBeChecked();
  await expect(page.locator('[data-camp="model-unitate-inch"]')).toBeDisabled();
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await expect(page.getByTestId('prop-model')).toContainText('componente.3mf');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('refuzurile spun formatul fișierului: un OBJ cu o față spre un vârf lipsă, un 3MF cu DTD, o arhivă stricată', async ({ page }) => {
  await deschide(page, 'refuzat-index.obj');
  await expect(page.getByTestId('model-refuz')).toHaveText('Fișierul nu e un OBJ citibil: o față trimite la un vârf care nu există, ori un vârf are mai puțin de trei numere.');
  for (const f of ['refuzat-doctype.3mf', 'refuzat-nu-zip.3mf']) {
    await deschide(page, f);
    await expect(page.getByTestId('model-refuz'), f).toHaveText('Fișierul nu e un 3MF citibil: arhiva e stricată sau n-are partea de model, ori modelul are un DTD sau o față care trimite la un vârf care nu există.');
    await expect(page.locator('[data-buton="importa"]')).toBeDisabled();
  }
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
