import { test, expect, type Locator, type Page } from '@playwright/test';
import { adauga, deschideMeniulContului } from './ajutor-panza.ts';
import { aleasa } from './ajutor-export.ts';

test.use({ locale: 'ro-RO' });

/**
 * Setări › Mașina mea (ADR 0295, felia 28.9↑b): aceleași valori ca „Mașina și fișierul” și „Foaia și originea” din fereastra
 * exportului, ținute în același loc (`cncvs2.masina`): o schimbare de aici o vede fereastra la deschidere, și invers; un număr în
 * afara marginilor e spus în roșu și nu se ține; „Înapoi la implicite” pune fereastra de dinainte.
 */
const dialog = (page: Page): Locator => page.getByTestId('dialog-setari');
const sectiune = (page: Page): Locator => dialog(page).locator('[data-sectiune="masina"]');
const camp = (s: Locator, c: string): Locator => s.locator(`[data-setare="masina.${c}"]`);

async function deschide(page: Page): Promise<Locator> {
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).locator('[data-setari-sectiune="masina"]').click();
  await expect(sectiune(page)).toBeVisible();
  return sectiune(page);
}

async function scrie(c: Locator, v: string): Promise<void> {
  await c.fill(v);
  await c.press('Enter');
}

test('Setări › Mașina mea: valorile ajung în fereastra exportului și înapoi; marginile; înapoi la implicite', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  let s = await deschide(page);
  // Implicitele: fereastra de azi; „Înapoi la implicite” oprit.
  await expect(camp(s, 'post')).toHaveValue('grbl-11');
  await expect(camp(s, 'origine')).toHaveValue('stanga-jos');
  await expect(camp(s, 'z-sigur')).toHaveValue('5');
  await expect(camp(s, 'supracursa')).toHaveValue('0');
  await expect(s.locator('[data-setari-implicit="masina"]')).toBeDisabled();
  await camp(s, 'post').selectOption('fluidnc');
  await camp(s, 'unitati').selectOption('inch');
  await camp(s, 'origine').selectOption('dreapta-sus');
  await camp(s, 'z0').selectOption('jos');
  await scrie(camp(s, 'z-sigur'), '15,5');
  await scrie(camp(s, 'supracursa'), '0,2');
  await camp(s, 'prin-foaie').uncheck();
  await camp(s, 'parcare').selectOption('punct');
  await scrie(camp(s, 'parcare-x'), '-20');
  await scrie(camp(s, 'parcare-y'), '300');
  await camp(s, 'setari').fill('$110=2500.000');
  // Un Z sigur peste 100: spus în roșu, nețiut.
  await scrie(camp(s, 'z-sigur'), '120');
  await expect(s.locator('[role="alert"]')).toHaveCount(1);
  await scrie(camp(s, 'z-sigur'), '15,5');
  await expect(s.locator('[role="alert"]')).toHaveCount(0);
  await expect(s.locator('[data-setari-implicit="masina"]')).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);

  // Fereastra exportului pornește cu ele.
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-camp="post"]')).toHaveValue('fluidnc');
  await expect(aleasa(page.locator('[data-grup="unitati"]'), 'unitati')).toHaveValue('inch');
  await expect(page.locator('[data-camp="origine"]')).toHaveValue('dreapta-sus');
  await expect(page.locator('[data-camp="z0"]')).toHaveValue('jos');
  await expect(page.locator('[data-camp="z-sigur"]')).toHaveValue('15,5');
  await expect(page.locator('[data-camp="supracursa"]')).toHaveValue('0,2');
  await expect(page.locator('[data-camp="supracursa-prin-foaie"]')).not.toBeChecked();
  await expect(aleasa(page.locator('[data-grup="aer"]'), 'parcare')).toHaveValue('punct');
  await expect(page.locator('[data-camp="parcare-x"]')).toHaveValue('-20');
  await expect(page.locator('[data-camp="parcare-y"]')).toHaveValue('300');
  await page.locator('[data-grup="setari"] summary').click();
  await expect(page.locator('[data-camp="setari-masina"]')).toHaveValue('$110=2500.000');
  // Nota din „Mașina și fișierul” spune unde stau.
  await expect(page.locator('[data-nota="masina-mea"]')).toContainText('Setări › Mașina mea');
  // Și invers: o schimbare din fereastră se vede în Setări.
  await page.locator('[data-camp="origine"]').selectOption('centru');
  await page.locator('.dialog-export .butoane button', { hasText: /^Închide$/ }).click();

  s = await deschide(page);
  await expect(camp(s, 'origine')).toHaveValue('centru');
  // Înapoi la implicite: fereastra de dinainte.
  await s.locator('[data-setari-implicit="masina"]').click();
  await expect(camp(s, 'post')).toHaveValue('grbl-11');
  await expect(camp(s, 'origine')).toHaveValue('stanga-jos');
  await expect(camp(s, 'z-sigur')).toHaveValue('5');
  await expect(camp(s, 'setari')).toHaveValue('');
  await expect(s.locator('[data-setari-implicit="masina"]')).toBeDisabled();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cncvs2.masina') ?? 'null') as { post: string } | null)).toMatchObject({ post: 'grbl-11' });
});
