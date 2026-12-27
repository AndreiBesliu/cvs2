import { test, expect, type Page } from '@playwright/test';
import { importaRelief } from './ajutor-relief.ts';
import { ecran, vedere } from './ajutor-panza.ts';

/**
 * „Contur din relief” (ADR 0328, felia 19.1↑m-2), în aplicația construită, pe relieful de probă al importului: 64 × 32 de celule
 * de 1 mm, jumătatea stângă la 5 mm, cea dreaptă la 0. Pe hârtie, conturul de la 2 mm în sus e dreptunghiul jumătății stângi,
 * lipit de marginile reliefului, cu latura din dreapta unde înălțimea trece prin 2 între centrele 31,5 (5) și 32,5 (0): la
 * 31,5 + 3/5 = 32,1 mm. Deci o piesă nouă de 32,10 × 32,00 mm, în colțul reliefului, fără operații, aleasă, într-un pas.
 *
 * Bagheta (felia 19.1↑m-3), cu toleranța 1: un clic pe jumătatea stângă ia zona legată de 5 ± 1, cu latura din dreapta unde
 * câmpul baghetei (1 pe zonă, −4 dincolo) trece prin 0: la 31,5 + 1/5 = 31,7 mm. Deci 31,70 × 32,00. Pe jumătatea dreaptă (la 0),
 * zona ei, de la 32,5 − 1/5 = 32,3 mm până la marginea reliefului: tot 31,70 × 32,00, la X 50 + 32,3.
 */
test.use({ locale: 'ro-RO' });

const piese = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function alegeRelieful(page: Page): Promise<void> {
  await piese(page).first().click();
  await expect(page.getByTestId('prop-relief-contur')).toBeVisible();
}

test('conturul de la 2 mm e jumătatea stângă (32,10 × 32,00, în colțul reliefului mutat): o piesă nouă, aleasă; o anulare o scoate', async ({ page }) => {
  // Un import și calculul în worker: singură ~5–10 s, pe un runner încărcat mai mult decât limita de 30 s a testului.
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await alegeRelieful(page);
  // Relieful mutat la (50, 40): conturul trece prin matricea elementului, deci ajunge acolo.
  for (const [camp, v] of [['pozitie-x', '50'], ['pozitie-y', '40']] as const) {
    const c = page.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
    await expect(c).toHaveValue(v);
  }
  const bloc = page.getByTestId('prop-relief-contur');
  await expect(page.getByTestId('relief-contur-nota')).toBeVisible();
  // „Până la” mai mic decât „De la”: greșeala, înaintea calculului, fără nicio piesă.
  await bloc.locator('[data-camp="relief-contur-jos"]').fill('4');
  await bloc.locator('[data-camp="relief-contur-sus"]').fill('3');
  await bloc.locator('[data-buton="relief-contur"]').click();
  await expect(page.getByTestId('relief-contur-stare')).toHaveAttribute('data-stare', 'scris');
  // Peste vârf: nicio celulă, refuzat din worker.
  await bloc.locator('[data-camp="relief-contur-jos"]').fill('6');
  await bloc.locator('[data-camp="relief-contur-sus"]').fill('');
  await bloc.locator('[data-buton="relief-contur"]').click();
  await expect(page.getByTestId('relief-contur-stare')).toHaveAttribute('data-stare', 'gol', { timeout: 30_000 });
  await expect(piese(page)).toHaveCount(1);
  // De la 2 mm (cu virgula zecimală), fără limită de sus.
  await bloc.locator('[data-camp="relief-contur-jos"]').fill('2,0');
  await bloc.locator('[data-buton="relief-contur"]').click();
  await expect(piese(page)).toHaveCount(2, { timeout: 30_000 });
  const nou = piese(page).nth(1);
  await expect(nou).toHaveAttribute('aria-pressed', 'true');
  await expect(nou).toContainText('32,10 × 32,00');
  await expect(nou).toContainText('X 50,00, Y 40,00');
  // Aleasă e piesa nouă, nu relieful (fără operații: proba unitară `conturRelief.piesa.test.ts`).
  await expect(page.locator('[data-testid="prop-relief"]')).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(piese(page)).toHaveCount(1);
});

async function clic(page: Page, x: number, y: number): Promise<void> {
  const s = (await ecran(page, await vedere(page)))(x, y);
  await page.mouse.click(s.x, s.y);
}

test('bagheta: un clic pe jumătatea stângă dă 31,70 × 32,00 în colțul reliefului, unul pe cea dreaptă zona ei; în afara lui, nimic; Escape iese', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await alegeRelieful(page);
  for (const [camp, v] of [['pozitie-x', '50'], ['pozitie-y', '40']] as const) {
    const c = page.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
    await expect(c).toHaveValue(v);
  }
  const bloc = page.getByTestId('prop-relief-contur');
  // Toleranța implicită, cu zecimala limbii (felia 28.1↑v-5; era „0,5” și în engleză).
  await expect(bloc.locator('[data-camp="relief-bagheta-toleranta"]')).toHaveValue('0,5');
  // O toleranță de necitit: spusă în panou, fără mod.
  await bloc.locator('[data-camp="relief-bagheta-toleranta"]').fill('x');
  await bloc.locator('[data-buton="relief-bagheta"]').click();
  await expect(page.getByTestId('relief-contur-stare')).toHaveAttribute('data-stare', 'toleranta');
  await expect(page.getByTestId('banda-bagheta')).toHaveCount(0);
  await bloc.locator('[data-camp="relief-bagheta-toleranta"]').fill('1');
  await bloc.locator('[data-buton="relief-bagheta"]').click();
  await expect(page.getByTestId('banda-bagheta')).toBeVisible();
  // În afara reliefului (pe foaie, la stânga lui; la dreapta stă panoul, peste pânză): refuzul, fără nicio piesă.
  await clic(page, 20, 60);
  await expect(page.getByTestId('bagheta-stare')).toHaveAttribute('data-stare', 'punct', { timeout: 30_000 });
  await expect(piese(page)).toHaveCount(1);
  // Editorul e oprit cât ține modul: clicul pe foaia goală nu golește selecția (relieful rămâne ales).
  await expect(piese(page).first()).toHaveAttribute('aria-pressed', 'true');
  // Pe jumătatea stângă (local (10, 10)): piesa nouă, aleasă; modul rămâne.
  await clic(page, 60, 50);
  await expect(piese(page)).toHaveCount(2, { timeout: 30_000 });
  await expect(page.getByTestId('bagheta-stare')).toHaveAttribute('data-stare', 'ok');
  const nou = piese(page).nth(1);
  await expect(nou).toHaveAttribute('aria-pressed', 'true');
  await expect(nou).toContainText('31,70 × 32,00');
  await expect(nou).toContainText('X 50,00, Y 40,00');
  await expect(page.getByTestId('banda-bagheta')).toBeVisible();
  // Pe jumătatea dreaptă (local (40, 10), la înălțimea 0): zona ei, de la 32,5 − 1/5 = 32,3 la marginea reliefului, 64.
  await clic(page, 90, 50);
  await expect(piese(page)).toHaveCount(3, { timeout: 30_000 });
  await expect(piese(page).nth(2)).toContainText('31,70 × 32,00');
  await expect(piese(page).nth(2)).toContainText('X 82,30, Y 40,00');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('banda-bagheta')).toHaveCount(0);
  // Ieșit din mod, editorul lucrează iar: Ctrl+Z scoate piesa.
  await page.keyboard.press('Control+z');
  await expect(piese(page)).toHaveCount(2);
});

test('modul baghetei uită Spațiul când fereastra pierde focusul (felia 28.1↑v-3)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await alegeRelieful(page);
  for (const [camp, v] of [['pozitie-x', '50'], ['pozitie-y', '40']] as const) {
    const c = page.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
    await expect(c).toHaveValue(v);
  }
  const bloc = page.getByTestId('prop-relief-contur');
  await bloc.locator('[data-camp="relief-bagheta-toleranta"]').fill('1');
  await bloc.locator('[data-buton="relief-bagheta"]').click();
  await expect(page.getByTestId('banda-bagheta')).toBeVisible();
  // Spațiul ținut, apoi fereastra pierde focusul: ridicarea nu vine, deci clicul pune piesa, nu mută vederea.
  await page.keyboard.down(' ');
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')); });
  await clic(page, 60, 50);
  await expect(piese(page)).toHaveCount(2, { timeout: 30_000 });
  await page.keyboard.down(' ');
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
  await clic(page, 90, 50);
  await expect(piese(page)).toHaveCount(3, { timeout: 30_000 });
});

test.describe('în engleză', () => {
  test.use({ locale: 'en-GB' });
  test('toleranța implicită a baghetei, cu punct (felia 28.1↑v-6; până în v-5 era „0,5” și în engleză)', async ({ page }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => { localStorage.setItem('cncvs2.limba', 'en'); });
    await page.goto('/');
    await importaRelief(page);
    await alegeRelieful(page);
    await expect(page.getByTestId('prop-relief-contur').locator('[data-camp="relief-bagheta-toleranta"]')).toHaveValue('0.5');
  });
});

test('vederea 3D nu se deschide cât ține bagheta: refuzul spune de ce; pornită din vedere, bagheta o închide', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await alegeRelieful(page);
  const buton = page.locator('[data-editare="vedere-3d"]');
  const bloc = page.getByTestId('prop-relief-contur');
  // Vederea deschisă, apoi bagheta pornită din panou: vederea se închide, banda rămâne singură.
  await buton.click();
  await expect(page.getByTestId('panza-3d')).toBeVisible();
  await bloc.locator('[data-buton="relief-bagheta"]').click();
  await expect(page.getByTestId('banda-bagheta')).toBeVisible();
  await expect(page.getByTestId('panza-3d')).toHaveCount(0);
  await expect(buton).toHaveAttribute('aria-disabled', 'true');
  await expect(buton).toHaveAttribute('title', /Întâi termină/);
  await expect(buton).toHaveAttribute('aria-label', /Întâi termină/);
  await buton.click({ force: true });
  await expect(page.getByTestId('panza-3d')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('banda-bagheta')).toHaveCount(0);
  // Refuzul spus în mod nu rămâne după el.
  await expect(page.getByTestId('mesaj-text')).toHaveCount(0);
  await expect(buton).toHaveAttribute('aria-disabled', 'false');
  await buton.click();
  await expect(page.getByTestId('panza-3d')).toBeVisible();
});
