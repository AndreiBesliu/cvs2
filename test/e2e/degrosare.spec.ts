import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { importaRelief, rolRelief3d } from './ajutor-relief.ts';

/**
 * Degroșarea reliefului (ADR 0313, felia 18.1↑d-1), în Edge: imaginea de 64 × 32 px (stânga albă, dreapta neagră), relief la
 * 1 mm pe celulă și 5 mm înălțime. În secțiunea Tăierea, rolul „Relief 3D”: întâi degroșarea (freza plată Ø6, pasul lateral
 * 40 %, adaosul 0,5 mm), apoi finisarea (bila Ø6). În fereastra exportului, amândouă au rândul lor, degroșarea prima; fișa
 * ei are adaosul și pasul folosit (felia 18.1↑d-4). Planul zero, scris o dată în Tăierea, ajunge pe amândouă. Cu „A mea”, finisarea mutată
 * înaintea degroșării dă avertismentul, iar programul iese.
 * G-code-ul: degroșarea nu coboară sub −4,5 (partea neagră, la −5, plus adaosul), iar finisarea ajunge la −5. „Tăiat”, în
 * vederea 3D, simulează placa.
 */
test.use({ locale: 'ro-RO' });

test('rolul „Relief 3D”: câmpurile degroșării, rândurile în fereastra exportului, ordinea de mână, G-code-ul și „Tăiat”', async ({ page }) => {
  // Proba trece prin tot drumul (relieful, rolul, fereastra exportului, programul, vederea 3D, simularea) și se lungește
  // pe fiecare pas când runner-ul e încărcat: singură ține ~5 s, în CI a ținut între 4,8 și 41 s (29.11: căzută la limita
  // de 30 s a testului, cu aplicația în regulă). Așteptările ei pentru vederea 3D și simulare au deja 30 și 60 s.
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await rolRelief3d(page);
  await expect(page.locator('[data-camp="deg-diametru"]')).toHaveValue('6');
  await expect(page.locator('[data-camp="deg-pas-lateral"]')).toHaveValue('2,4');
  await expect(page.locator('[data-camp="deg-adaos"]')).toHaveValue('0,5');
  await expect(page.locator('[data-camp="deg-unghi"]')).toHaveValue('0');
  await expect(page.locator('[data-camp="fin-forma"]')).toHaveValue('bila');
  await expect(page.locator('[data-camp="fin-margine"]')).toHaveValue('perete');
  // Podeaua la planul zero (felia 19.1↑l), pusă de rol pe amândouă.
  await expect(page.locator('[data-camp="fin-podea"]')).toHaveValue('plan');
  // Arborele spune amândouă.
  await expect(page.locator('[data-nod="operatie"]')).toHaveCount(2);
  await expect(page.locator('[data-nod="operatie"]').first()).toContainText('Degroșare pe 1 relief');
  await expect(page.locator('[data-nod="operatie"]').nth(1)).toContainText('Finisare pe 1 relief');
  await page.locator('[data-camp="pas"]').fill('3');
  await page.locator('[data-camp="pas"]').press('Enter');
  // Planul zero, scris o dată, merge pe amândouă (altfel lucrarea ar refuza degroșarea): 5 mm, ca vârful la față.
  await page.locator('[data-camp="fin-z"]').selectOption('plan');
  await page.locator('[data-camp="fin-plan-zero"]').fill('5');
  await page.locator('[data-camp="fin-plan-zero"]').press('Enter');
  await expect(page.locator('[data-camp="fin-plan-zero"]')).toHaveValue('5');

  // Fereastra exportului: degroșarea, apoi finisarea, cu fișele lor.
  await page.locator('[data-actiune="export.gcode"]').click();
  const deg = page.locator('[data-nav-op][data-fel="degrosare"]'), fin = page.locator('[data-nav-op][data-fel="finisare"]');
  await expect(deg.locator('[data-loc]')).toHaveText('1');
  await expect(fin.locator('[data-loc]')).toHaveText('2');
  await expect(deg).toContainText('Degroșare · T');
  await expect(deg).toContainText('Ø6 plată');
  await deg.locator('[data-nav]').click();
  const fisa = page.locator('[data-fisa="op"][data-fel="degrosare"]');
  await expect(fisa.locator('[data-camp="relief-adaos"]')).toHaveValue('0,5');
  await expect(fisa.locator('[data-camp="relief-pas-lateral"]')).toHaveValue('2,4');
  // Pe celula de 1 mm, 2,4 mm se rotunjește în jos la 2 celule (ADR 0314).
  await expect(fisa.locator('[data-nota="relief-pas-folosit"]')).toContainText('2 mm, 2 celule de 1 mm');
  // Degroșarea merge doar cu freza plată: forma nu se alege.
  await expect(fisa.locator('[data-camp="relief-forma"]')).toHaveCount(0);
  await expect(fisa.locator('[data-nota="relief-plata"]')).toBeVisible();
  // Planul zero, scris în Tăierea, e pe amândouă; marginea și înălțimea sunt comune cu finisarea.
  await expect(fisa.locator('input[data-camp="relief-z"][value="plan"]')).toBeChecked();
  await expect(fisa.locator('[data-camp="relief-plan-zero"]')).toHaveValue('5');
  await expect(fisa.locator('[data-nota="relief-perechi"]')).toBeVisible();
  // Podeaua la planul zero (felia 19.1↑l), cu nota adâncimii ca margine de jos.
  await expect(fisa.locator('input[data-camp="relief-podea"][value="plan"]')).toBeChecked();
  await expect(fisa.locator('[data-nota="relief-podea-plan"]')).toBeVisible();

  // „A mea”: finisarea înaintea degroșării (avertismentul), apoi Exportă.
  await page.locator('[data-ordine="a-mea"]').click();
  await fin.locator('[data-sus]').click();
  await expect(fin.locator('[data-loc]')).toHaveText('1');
  await page.locator('[data-buton="exporta"]').click();
  const iesire = page.getByTestId('iesire-foaie');
  await expect(iesire).toBeVisible();
  await iesire.getByRole('checkbox').check();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-avertismente')).toContainText('înaintea degroșării');
  // Z-ul fiecărei tăieri, pe blocuri (după comentariul operației).
  const z = { d: [] as number[], f: [] as number[] };
  let bloc: 'd' | 'f' | null = null;
  for (const l of text.split('\n')) {
    if (/^\(.*degrosarea reliefului/.test(l)) bloc = 'd';
    else if (/^\(.*finisarea reliefului/.test(l)) bloc = 'f';
    const m = /^G1\b.*Z(-?\d+(?:\.\d+)?)/.exec(l);
    if (m && bloc) z[bloc].push(Number(m[1]));
  }
  expect(z.d.length).toBeGreaterThan(20);
  expect(Math.min(...z.d)).toBeGreaterThanOrEqual(-4.5001);
  expect(Math.min(...z.d)).toBeLessThan(-4.4);
  expect(Math.min(...z.f)).toBeLessThan(-4.9);
  // Finisarea întâi, cum a pus-o omul.
  expect(text.indexOf('finisarea reliefului')).toBeLessThan(text.indexOf('degrosarea reliefului'));
  await page.getByRole('button', { name: 'Închide' }).click();

  // „Tăiat”: placa simulată cu degroșarea și finisarea.
  await page.locator('[data-editare="vedere-3d"]').click();
  const p = page.getByTestId('panza-3d');
  await expect(p).toHaveAttribute('data-vedere', 'model', { timeout: 30_000 });
  await page.locator('[data-3d-vedere="taiat"]').click();
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 60_000 });
});
