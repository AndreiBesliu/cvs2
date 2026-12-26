/**
 * Numerele și literele ferestrei exportului (audit, felia 28.9↑h-4): M7 (miile fără separator, peste tot la fel, ca în
 * câmpuri, unde „18.000” e refuzat), M8 (același diametru scris la fel pe fișa de lucru), M10 (greșeala numelui stratului
 * laserului, fără majusculele antetului).
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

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
