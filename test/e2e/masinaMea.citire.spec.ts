import { test, expect, type Locator, type Page } from '@playwright/test';
import { adauga, deschideMeniulContului } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/**
 * „Ia setările de la mașină” (ADR 0295, alegerea 6a; felia 28.9↑d), în Setări › Mașina mea: cu mașina simulată legată în
 * fereastra Mașina (emulatorul GRBL 1.1h), butonul citește `$$` și pune setările în câmpul lor, în locul celor lipite de mână;
 * fereastra exportului pornește cu ele. Controlerului îi pleacă doar citirea (în jurnalul Mașinii, nicio scriere `$N=…`).
 * Fără fereastra Mașina sau fără legătură, butonul e oprit, cu motivul spus.
 */
const SETARI_EMULATOR = [
  '$0=10', '$1=25', '$2=0', '$3=0', '$4=0', '$5=0', '$6=0', '$10=1', '$11=0.010', '$12=0.002', '$13=0', '$20=0', '$21=0', '$22=0',
  '$23=0', '$24=25.000', '$25=500.000', '$26=250', '$27=1.000', '$30=1000', '$31=0', '$32=0', '$100=250.000', '$101=250.000',
  '$102=250.000', '$110=500.000', '$111=500.000', '$112=500.000', '$120=10.000', '$121=10.000', '$122=10.000', '$130=200.000',
  '$131=200.000', '$132=200.000',
].join('\n');

const dialog = (page: Page): Locator => page.getByTestId('dialog-setari');
const sectiune = (page: Page): Locator => dialog(page).locator('[data-sectiune="masina"]');

async function deschide(page: Page): Promise<Locator> {
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).locator('[data-setari-sectiune="masina"]').click();
  await expect(sectiune(page)).toBeVisible();
  return sectiune(page);
}

test('„Ia setările de la mașină”: oprit fără Mașina; cu mașina simulată citește $$ și le pune în Mașina mea; doar citire', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');

  // Fără fereastra Mașina nu există sesiune: butonul e oprit, cu motivul.
  let s = await deschide(page);
  const buton = s.locator('[data-setari-masina="citeste"]');
  const citire = s.getByTestId('masina-citire');
  await expect(buton).toBeDisabled();
  await expect(citire).toHaveText('Deschide fereastra Mașina și leagă mașina, apoi citește setările ei.');
  await s.locator('[data-setare="masina.setari"]').fill('$110=3000.000');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);

  // Fereastra Mașina, încă nelegată: oprit, cu alt motiv.
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(page.getByTestId('masina-conexiune')).toHaveText('Neconectat');
  s = await deschide(page);
  await expect(buton).toBeDisabled();
  await expect(citire).toHaveText('Mașina nu e legată: leag-o în fereastra Mașina, apoi citește setările ei.');
  await page.keyboard.press('Escape');

  // Legată la mașina simulată: citirea merge.
  await page.locator('[data-masina="viteza"]').selectOption('100');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  s = await deschide(page);
  await expect(buton).toBeEnabled();
  await expect(citire).toHaveCount(0);
  await buton.click();
  await expect(citire).toHaveText('Am pus 34 de setări citite de la mașină în câmpul de mai sus.');
  await expect(s.locator('[data-setare="masina.setari"]')).toHaveValue(SETARI_EMULATOR);
  await page.keyboard.press('Escape');

  // În jurnalul Mașinii: citirea trimisă, răspunsul ei; controlerului nu i-a plecat nicio setare.
  const jurnal = page.getByTestId('masina-jurnal');
  // Liniile trimise se arată cu „> ” în față.
  await expect(jurnal.locator('li[data-fel="trimis"]').filter({ hasText: /^> \$\$$/ })).toHaveCount(1);
  await expect(jurnal.locator('li[data-fel="raspuns"]').filter({ hasText: /^\$110=500\.000$/ })).toHaveCount(1);
  const trimise = (await jurnal.locator('li[data-fel="trimis"]').allTextContents()).map((x) => x.replace(/^> /, ''));
  expect(trimise.length).toBeGreaterThan(0);
  expect(trimise.filter((x) => /^\$\d+=/.test(x))).toEqual([]);
  expect(trimise.every((x) => x === '$G' || x === '$$'), trimise.join(' | ')).toBe(true);

  // Fereastra exportului pornește cu setările citite.
  await page.locator('[data-masina="deconecteaza"]').click();
  await expect(page.getByTestId('masina-conexiune')).toHaveText('Neconectat');
  await page.locator('[data-actiune="vedere.proiectare"]').click();
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-camp="setari-masina"]')).toHaveValue(SETARI_EMULATOR);
});
