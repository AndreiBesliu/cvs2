import { test, expect, type Locator, type Page } from '@playwright/test';
import { deschideMeniulContului } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/**
 * Mandrina și motorul în Setări (ADR 0392 §1, §4, felia 21.A↑b-3): secțiunea nouă, cu valorile de pornire (cilindru Ø32 × 20,
 * motorul Ø80, marja 1) și nota că se măsoară pe mașină; conul la alegere, cu diametrele lui; o valoare în afara marginilor
 * spusă în roșu și neținută; totul ținut după reîncărcare, în browser; „Înapoi la implicit” pune valorile de pornire.
 */
const dialog = (page: Page): Locator => page.getByTestId('dialog-setari');
const sectiune = (page: Page): Locator => dialog(page).locator('[data-sectiune="mandrina"]');
const camp = (s: Locator, c: string): Locator => s.locator(`[data-setare="mandrina.${c}"]`);

async function deschide(page: Page): Promise<Locator> {
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).locator('[data-setari-sectiune="mandrina"]').click();
  await expect(sectiune(page)).toBeVisible();
  return sectiune(page);
}

async function scrie(c: Locator, v: string): Promise<void> {
  await c.fill(v);
  await c.press('Enter');
}

test('Setări › Mandrina și motorul: valorile de pornire, conul, marginile, ținute după reîncărcare, înapoi la implicit', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  let s = await deschide(page);
  await expect(dialog(page).locator('[data-setari-sectiune]')).toHaveText(['Cotele', 'Pânza', 'Bara', 'Mașina mea', 'Banca de burghie', 'Mandrina și motorul']);
  await expect(s.locator('h3')).toHaveText('Mandrina și motorul');
  await expect(s).toContainText('se măsoară pe mașina ta');
  // Valorile de pornire: cilindru Ø32 × 20, motorul Ø80, marja 1; fără diametrele conului.
  await expect(camp(s, 'fel')).toHaveValue('cilindru');
  await expect(camp(s, 'diametru')).toHaveValue('32');
  await expect(camp(s, 'inaltime')).toHaveValue('20');
  await expect(camp(s, 'motor')).toHaveValue('80');
  await expect(camp(s, 'marja')).toHaveValue('1');
  await expect(camp(s, 'jos')).toHaveCount(0);
  await expect(camp(s, 'sus')).toHaveCount(0);
  await expect(s.locator('[data-setari-implicit="mandrina"]')).toBeDisabled();
  await expect(s.locator('[data-mandrina="desen"]')).toHaveAttribute('data-fel', 'cilindru');
  // Conul: diametrele lui, cu cele de pornire; desenul îl urmează.
  await camp(s, 'fel').selectOption('con');
  await expect(camp(s, 'diametru')).toHaveCount(0);
  await expect(camp(s, 'jos')).toHaveValue('22');
  await expect(camp(s, 'sus')).toHaveValue('32');
  await expect(s.locator('[data-mandrina="desen"]')).toHaveAttribute('data-fel', 'con');
  await expect(s.locator('[data-setari-implicit="mandrina"]')).toBeEnabled();
  await scrie(camp(s, 'jos'), '12,5');
  await expect(camp(s, 'jos')).toHaveValue('12,5');
  // În afara marginilor: spus în roșu, neținut.
  await scrie(camp(s, 'marja'), '11');
  await expect(camp(s, 'marja')).toHaveAttribute('aria-invalid', 'true');
  await expect(s.locator('[role="alert"]')).toHaveText('Scrie un număr între 0 și 10.');
  await scrie(camp(s, 'motor'), '65');
  // Ținute în browser, cu versiunea; marja greșită n-a plecat.
  const tinut = await page.evaluate(() => JSON.parse(localStorage.getItem('cncvs2.mandrina') ?? 'null') as unknown);
  expect(tinut).toEqual({ v: 1, fel: 'con', diametru: 32, jos: 12.5, sus: 32, inaltime: 20, motor: 65, marja: 1 });
  await page.reload();
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  s = await deschide(page);
  await expect(camp(s, 'fel')).toHaveValue('con');
  await expect(camp(s, 'jos')).toHaveValue('12,5');
  await expect(camp(s, 'motor')).toHaveValue('65');
  await expect(camp(s, 'marja')).toHaveValue('1');
  // Înapoi la implicit: valorile de pornire.
  await s.locator('[data-setari-implicit="mandrina"]').click();
  await expect(camp(s, 'fel')).toHaveValue('cilindru');
  await expect(camp(s, 'diametru')).toHaveValue('32');
  await expect(camp(s, 'motor')).toHaveValue('80');
  await expect(s.locator('[data-setari-implicit="mandrina"]')).toBeDisabled();
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
