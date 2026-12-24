/**
 * Numerele din panoul Proprietăți, în formatul limbii (felia 28.1↑v-2, punctul 7 al feliei 11 din auditul din 21.12): în
 * română cu virgula zecimală, ca numele elementului din bara de jos și din listă (3.Av), în engleză cu punct; și la limba
 * schimbată pe loc, fără reîncărcare. Câmpurile de scris citeau deja ambele forme (`citesteNumar`).
 */
import { test, expect } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

test('cutia din panou are virgula în română și punctul în engleză, și după schimbarea limbii pe loc', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('pornit')) { sessionStorage.setItem('pornit', '1'); localStorage.setItem('cncvs2.limba', 'ro'); } });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  const cutie = page.locator('.prop-rand').filter({ hasText: 'Cutia' }).locator('dd');
  await expect(cutie).toHaveText('100,00 × 60,00 mm');
  await page.locator('nav[aria-label="Limba"] button', { hasText: 'EN' }).click();
  const box = page.locator('.prop-rand').filter({ hasText: 'Bounding box' }).locator('dd');
  await expect(box).toHaveText('100.00 × 60.00 mm');
  await page.locator('nav[aria-label="Language"] button', { hasText: 'RO' }).click();
  await expect(cutie).toHaveText('100,00 × 60,00 mm');
});
