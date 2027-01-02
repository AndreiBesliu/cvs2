/**
 * Textele ferestrei exportului, la zi (audit, felia 28.9↑h-3): R7 („Ce mai scrie programul”), M3 (numele de pe RichAuto
 * care ies, nu mereu CNCVS2.NC), M6 (explicația găuririi pe elice, nu a ciocănirii).
 */
import { test, expect } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';
import { alege } from './ajutor-export.ts';

test.use({ locale: 'ro-RO' });

test('R7: „Ce mai scrie programul” nu mai spune că turația, avansul și Z-ul sigur sunt fixe', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-nav="masina"]').click();
  const setari = page.locator('[data-fisa="masina"] [data-grup="setari"]');
  // Textul e lung, deci prescurtat: întâi „Mai mult” (`TextScurt`).
  await setari.locator('[data-mai-mult]').first().click();
  const grup = setari.locator('[data-explicatie]');
  await expect(grup).toContainText('$$');
  await expect(grup).not.toContainText('fixe');
});

test('M3: pe RichAuto cu două freze, nota numește fișierele care ies; cu una singură, CNCVS2.NC', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-camp="post"]').selectOption('richauto');
  const nota = page.locator('[data-nume-rezultat]');
  await expect(nota).toContainText('CNCVS2.NC');
  const cerc = page.locator('[data-fisa="op"][data-operatie="e2/e2"]');
  await cerc.locator('[data-camp="scula"]').fill('2');
  await cerc.locator('[data-camp="diametru"]').fill('3');
  await expect(nota).not.toContainText('CNCVS2.NC');
  await expect(nota).toContainText('CV1T….NC, CV2T….NC');
});

test('M6: găurirea pe elice își explică elicea, nu ciocănirea', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"][data-operatie="e1/e1"]');
  await alege(rand, 'latura', 'gaurire');
  // Freza Ø16 pe cercul de R15 (Ø30): până la 2 × freza, deci pe elice.
  await rand.locator('[data-camp="diametru"]').fill('16');
  const text = rand.locator('[data-grup="gaurire"] [data-explicatie]');
  await expect(text).toContainText('elice');
  await expect(text).not.toContainText('se ridică 1 mm');
  // Freza Ø30 (cât cercul): ciocănire, explicația ei.
  await rand.locator('[data-camp="diametru"]').fill('30');
  await expect(text).toContainText('se ridică 1 mm');
});
