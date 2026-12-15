import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { importaRelief, rolRelief3d } from './ajutor-relief.ts';

/**
 * Zona finisării și a degroșării, din panou (felia 20.1↑f-4, ADR 0350, „Forma în document (20.1↑f-3)”), în Edge: un relief de
 * 64 × 32 mm cu rolul „Relief 3D”. „Zona: Un dreptunghi” pornește de la cutia reliefului (64 × 32), pe amândouă operațiile;
 * colțul mutat la X 24 și lățimea scrisă 20 (peste treapta dintre jumătăți), marginea „centrul frezei pe margine”: în G-code-ul exportat, nicio tăiere sub față nu iese din fâșia
 * [X, X + 20] pe X. „Contururile piesei” se refuză cu motivul (piesa n-are contururi); „În jurul modelului” arată distanța;
 * „În jur: până la un nivel” arată nivelul; „Tot elementul” scoate zona.
 */
test.use({ locale: 'ro-RO' });

test('zona din panou: dreptunghiul pe amândouă operațiile, G-code-ul doar în el; refuzul vectorilor; distanța, nivelul, „tot”', async ({ page }) => {
  // Exportul cu dalele reliefului din browser, pe două operații: sub încărcare, peste 30 s.
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await rolRelief3d(page);
  const fel = page.locator('[data-camp="zona-fel"]');
  await expect(fel).toHaveValue('tot');
  // Fără zonă, nimic desenat pe planșă (felia 20.1↑f-5).
  await expect(page.getByTestId('zona-plansa')).toHaveCount(0);
  await expect(page.locator('[data-camp="zona-margine"]')).toHaveCount(0);

  // Vectorii: piesa reliefului n-are contururi închise, deci refuzul spune ce să faci.
  await fel.selectOption('vectori');
  await expect(page.getByTestId('zona-motiv')).toContainText('n-are contururi închise');
  await expect(fel).toHaveValue('tot');

  // Dreptunghiul: cutia reliefului, în sistemul piesei.
  await fel.selectOption('dreptunghi');
  await expect(page.getByTestId('zona-motiv')).toHaveCount(0);
  await expect(page.locator('[data-camp="zona-w"]')).toHaveValue('64');
  await expect(page.locator('[data-camp="zona-h"]')).toHaveValue('32');
  await expect(page.locator('[data-camp="zona-x"]')).toHaveValue('0');
  // Pe planșă, dreptunghiul punctat al piesei alese (o singură zonă: finisarea și degroșarea au aceeași).
  const plansa = page.getByTestId('zona-plansa');
  await expect(plansa).toHaveAttribute('data-zone', '1');
  const lat64 = (await plansa.locator('path').boundingBox())!.width;
  // Jumătatea din stânga e albă (la față: nimic de tăiat), cea din dreapta neagră: fâșia [24, 44] trece peste treapta de la 32.
  const x0 = 24;
  await page.locator('[data-camp="zona-x"]').fill('24');
  await page.locator('[data-camp="zona-x"]').press('Enter');
  await page.locator('[data-camp="zona-w"]').fill('20');
  await page.locator('[data-camp="zona-w"]').press('Enter');
  await expect(page.locator('[data-camp="zona-w"]')).toHaveValue('20');
  await page.locator('[data-camp="zona-margine"]').selectOption('centru');
  await expect(page.locator('[data-camp="zona-margine"]')).toHaveValue('centru');
  // Dreptunghiul de pe planșă s-a îngustat odată cu lățimea: 20 din 64.
  await expect.poll(async () => (await plansa.locator('path').boundingBox())!.width / lat64).toBeCloseTo(20 / 64, 1);

  // Exportul: fiecare tăiere sub față cu X în [x0, x0 + 20] (centrul frezei pe margine), plus originea foii (colțul).
  await page.locator('[data-actiune="export.gcode"]').click();
  // Fișa finisării spune zona (se schimbă din panou).
  await expect(page.locator('[data-nota="relief-zona"]').first()).toContainText('într-un dreptunghi ales');
  // Fâșia ține toată înălțimea reliefului, care stă în colțul foii: bila (R3) iese 2,5 mm sub foaie, deci întâi confirmarea.
  await page.locator('[data-buton="exporta"]').click();
  const iesire = page.getByTestId('iesire-foaie');
  await expect(iesire).toContainText('2,500 mm');
  await iesire.getByRole('checkbox').check();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  let x = 0, z = 0, sub = 0;
  const rele: string[] = [];
  for (const l of text.split('\n')) {
    const mx = /X(-?\d+(?:\.\d+)?)/.exec(l), mz = /Z(-?\d+(?:\.\d+)?)/.exec(l);
    if (mx) x = Number(mx[1]);
    if (mz) z = Number(mz[1]);
    if (!/^G1\b/.test(l) || !(z < -0.001)) continue;
    sub++;
    if (x < x0 - 0.002 || x > x0 + 20 + 0.002) rele.push(l);
  }
  expect(sub).toBeGreaterThan(50);
  expect(rele.slice(0, 3)).toEqual([]);
  await page.keyboard.press('Escape');

  // În jurul modelului: distanța; nivelul din jur; „Tot elementul” scoate zona.
  await fel.selectOption('contur');
  await expect(page.locator('[data-camp="zona-distanta"]')).toHaveValue('0');
  await expect(page.locator('[data-camp="zona-margine"]')).toHaveValue('centru');
  await page.locator('[data-camp="zona-in-jur"]').selectOption('nivel');
  await expect(page.locator('[data-camp="zona-nivel"]')).toHaveValue('1');
  await page.locator('[data-camp="zona-nivel"]').fill('2,5');
  await page.locator('[data-camp="zona-nivel"]').press('Enter');
  await expect(page.locator('[data-camp="zona-nivel"]')).toHaveValue('2,5');
  await page.locator('[data-camp="zona-in-jur"]').selectOption('fata');
  await expect(page.locator('[data-camp="zona-nivel"]')).toHaveCount(0);
  // Zona „în jurul modelului” nu desenează nimic pe planșă.
  await expect(plansa).toHaveCount(0);
  await fel.selectOption('tot');
  await expect(page.locator('[data-camp="zona-margine"]')).toHaveCount(0);
  await expect(page.locator('[data-camp="zona-distanta"]')).toHaveCount(0);
});
