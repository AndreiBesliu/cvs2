/**
 * Numerele și literele ferestrei exportului (audit, felia 28.9↑h-4): M7 (miile fără separator, peste tot la fel, ca în
 * câmpuri, unde „18.000” e refuzat), M8 (același diametru scris la fel pe fișa de lucru), M10 (greșeala numelui stratului
 * laserului, fără majusculele antetului).
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';
import { alege } from './ajutor-export.ts';
import { scrieVersiune } from './ajutor-document.ts';

test.use({ locale: 'ro-RO' });

async function deschide(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
}

test('M7: miile fără separator: nota regimului, setările mașinii din Rezultat și lungimea tăiată', async ({ page }) => {
  await deschide(page);
  await page.locator('[data-nav="masina"]').click();
  await expect(page.locator('.dialog-export .nota', { hasText: 'Pe frezele fără valorile lor' })).toContainText('18000 rot/min');
  await page.locator('.setari-masina summary').click();
  await page.locator('[data-camp="setari-masina"]').fill('$110=5000\n$111=5000\n$112=1000\n$120=500\n$121=500\n$122=200\n');
  // Pas de 1 mm: 18 treceri pe fiecare contur, deci peste 1 000 mm de tăiat.
  for (const op of ['e1/e1', 'e2/e2']) {
    await page.locator(`[data-nav-op="${op}"]`).click();
    await page.locator(`[data-fisa="op"][data-operatie="${op}"] [data-camp="pas"]`).fill('1');
  }
  await page.locator('[data-buton="exporta"]').click();
  const rez = page.getByTestId('export-rezumat');
  await expect(rez.locator('[data-rezumat="masina"]')).toContainText('viteza maximă X 5000, Y 5000, Z 1000 mm/min');
  await expect(rez.locator('tr[data-rand="total"] td[data-col="taiere"]')).toHaveText(/^\d{4,}$/);
});

test('M8: freza Ø3,175 e scrisă la fel în tabelul frezelor și în cel al operațiilor de pe fișa de lucru', async ({ page }) => {
  await deschide(page);
  for (const op of ['e1/e1', 'e2/e2']) await page.locator(`[data-fisa="op"][data-operatie="${op}"] [data-camp="diametru"]`).fill('3.175');
  await page.locator('[data-buton="exporta"]').click();
  await expect(page.getByTestId('export-stare')).toContainText('Descărcat');
  await page.evaluate(() => { window.print = () => {}; });
  await page.locator('[data-buton="tipareste-fisa"]').click();
  const fisa = page.locator('body > [data-fisa-lucru]');
  await expect(fisa.locator('[data-fisa-lucru-tabel="scule"] tbody tr td').nth(3)).toHaveText('3,175');
  await expect(fisa.locator('[data-fisa-lucru-tabel="operatii"] tbody tr[data-operatie]').first()).toContainText('T1 Ø3,175');
});

test('M10: greșeala numelui stratului laserului e scrisă normal, nu cu majusculele antetului', async ({ page }) => {
  await deschide(page);
  await page.locator('[data-format="laser"]').click();
  await page.locator('[data-laser-profil]').selectOption('personalizat');
  await page.locator('input[data-laser-nume="TAIERE"]').fill('');
  const eroare = page.locator('[data-laser-problema="nume-TAIERE"]');
  await expect(eroare).toBeVisible();
  expect(await eroare.evaluate((e) => getComputedStyle(e).textTransform)).toBe('none');
});

test('M7: rezultatul simulării (celulele, timpul) fără separator de mii', async ({ page }) => {
  await deschide(page);
  await page.locator('[data-buton="exporta"]').click();
  const grila = page.locator('[data-simulare="grila"]');
  await expect(grila).toBeVisible({ timeout: 30_000 });
  // Grila foii de 300 × 200 are peste 999 de celule pe o latură.
  await expect(grila).toContainText(/\d{4}/);
  await expect(grila).not.toContainText(/\d\.\d{3}/);
});

test('„Toate foile”: numele foii rămâne cum l-a scris omul în avertismente, iar numerele lucrării primesc virgula', async ({ page }) => {
  test.setTimeout(90_000); // Două foi și un dop.
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  const lista = page.getByTestId('lista-vectori');
  await lista.locator('[data-foaie-meniu="f1"]').click();
  await lista.locator('[data-meniu-foaie="f1"] [data-meniu-foaie-articol="proprietati"]').click();
  const nume = page.locator('[data-camp="foaie-nume"]');
  await nume.fill('Raft 1.2');
  await nume.press('Enter');
  await lista.locator('[data-actiune="foaie.adauga"]').click();
  await expect(lista.locator('[data-foaie]')).toHaveCount(2);
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-foi="toate"]').click();
  await alege(page.locator('[data-fisa="op"][data-operatie="e1/e1"]'), 'latura', 'incrustatie-drept');
  await page.locator('[data-buton="exporta"]').click();
  const avert = page.getByTestId('export-avertismente');
  await expect(avert).toContainText('Raft 1.2: ', { timeout: 60_000 });
  await expect(avert).toContainText('1,243 mm');
  await expect(avert).not.toContainText('Raft 1,2');
});

/** Felia 28.9↑h-6: refuzul „Toate foile” e în limba ferestrei, iar numele foii rămâne cum l-a scris omul. */
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const IESE = {
  schema: 10, rev: 2,
  piese: [{
    id: 'p', radacina: { tip: 'element', id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: I },
    operatii: [{
      id: 'o1', tip: 'profil', noduri: ['r'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
      adancime: 3, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null,
    }],
  }],
  // Prima foaie, piesa la 1 mm de margine: freza Ø6 pe afară iese din ea.
  foi: [
    { id: 'f1', nume: 'Raft 1.2', stoc: { latime: 300, inaltime: 250, grosime: 18 }, instante: [{ id: 'e1', piesa: 'p', x: 1, y: 20, rotire: 0 }] },
    { id: 'f2', stoc: { latime: 300, inaltime: 250, grosime: 18 }, instante: [{ id: 'e2', piesa: 'p', x: 50, y: 50, rotire: 0 }] },
  ],
};
for (const [limba, text] of [
  ['ro-RO', 'Raft 1.2: freza iese din foaie; exportă foaia singură, cu confirmarea ei'],
  ['en-US', 'Raft 1.2: the cutter goes off the sheet; export the sheet on its own, with its confirmation'],
] as const) {
  test.describe(limba, () => {
    test.use({ locale: limba });
    test(`refuzul „Toate foile” în limba ferestrei, cu numele foii neatins (${limba})`, async ({ page }) => {
      await page.goto('/');
      await scrieVersiune(page, IESE);
      await page.reload();
      await page.locator('[data-actiune="export.gcode"]').click();
      await page.locator('[data-foi="toate"]').click();
      await page.locator('[data-buton="exporta"]').click();
      await expect(page.getByTestId('export-stare')).toContainText(text, { timeout: 30_000 });
    });
  });
}
