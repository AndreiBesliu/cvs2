import { test, expect } from '@playwright/test';
import { ecran, vedere } from './ajutor-panza.ts';
import { importaRelief, rolFinisare } from './ajutor-relief.ts';

/**
 * Traseul și animația unui relief, după timpul de lângă traseu (felia 18.1↑h-18, recenzia lui 18.1↑h-11…h-16), în Edge.
 * Timpul se calculează singur, în workerul CAM, din programul traseului. Programul rămâne al aplicației: desenul, refăcut la
 * altă treaptă de zoom, are aceleași tăieri ale finisării, iar animația are toți pașii finisării. Înainte, calculul timpului
 * transfera tablourile blocurilor de tăieri: la treapta următoare traseul reliefului dispărea, iar animația rula fără el, fără
 * nicio eroare.
 *
 * Relieful e cel din `importaRelief` (64 × 32 mm, 5 mm adâncime), cu rolul „finisarea reliefului” (bila Ø6, pasul lateral
 * 0,6 mm): ~53 de linii, fiecare cu zeci de tăieri, deci mii de pași, nu câțiva.
 */
test.use({ locale: 'ro-RO' });

test('după timpul jobului, traseul reliefului rămâne pe pânză la orice treaptă de zoom, iar animația are pașii finisării', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await rolFinisare(page);
  await page.keyboard.press('Home');
  const strat = page.getByTestId('strat-traseu');
  await page.locator('[data-actiune="vedere.traseu"]').click();
  await expect(page.getByTestId('traseu-timp')).toHaveText(/^Timpul jobului: /, { timeout: 30_000 });
  await expect(strat).toHaveAttribute('data-varfuri', /^[1-9]/);
  const varfuri = Number(await strat.getAttribute('data-varfuri'));
  // Mii de vârfuri: liniile finisării, nu doar coborârile și ridicările.
  expect(varfuri).toBeGreaterThan(1000);
  // Desenul se reface din program la fiecare treaptă de zoom: mărit, apoi „Arată toată foaia”, înapoi la aceeași treaptă.
  // Rotița pe mijlocul reliefului (64 × 32 mm, în colțul foii): punctul rămâne sub cursor, deci liniile lui rămân în vedere.
  const p = (await ecran(page, await vedere(page)))(32, 16);
  await page.mouse.move(p.x, p.y);
  await page.mouse.wheel(0, -900);
  // Stratul numără vârfurile bucăților din vedere. Între trepte e gol cât se pregătesc bucățile noi: se așteaptă desenul
  // treptei noi (liniile finisării, sute de vârfuri și în colțul mărit), nu doar schimbarea.
  await expect.poll(async () => Number(await strat.getAttribute('data-varfuri'))).toBeGreaterThan(200);
  await page.keyboard.press('Home');
  await expect(strat).toHaveAttribute('data-varfuri', String(varfuri));

  // Animația pornește din cipul timpului, cu programul traseului: pașii finisării sunt acolo.
  await page.getByTestId('animatie-porneste').click();
  const pas = page.locator('[data-animatie="pas"]');
  await expect(pas).toHaveText(/^Pasul \d+ din \d+$/);
  const din = Number(/din (\d+)$/.exec((await pas.textContent()) ?? '')?.[1]);
  expect(din).toBeGreaterThan(1000);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
