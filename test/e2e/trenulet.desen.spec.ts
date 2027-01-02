import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { pachetTrenulet } from '../../scripts/construieste-trenulet.ts';
import { intraIn3D } from './ajutor-atelier.ts';
import { faraEroriInJurnal } from './ajutor-jurnal.ts';

/**
 * „În desenul cvs2” din atelierul Easy 3Draw (ADR 0342, felia 3.Ct), în aplicația construită, cu pachetul construit aici din
 * sursele lui: butonul stă lângă „Descarcă STL”, doar în cvs2; piesa de pe ecran pleacă ca plasă `.cvd` (dublă precizie) prin
 * `forme.propune` și ajunge în fereastra Importă a lui cvs2, pe „Vectori”, propusă de Easy 3Draw; „Importă” pune câte o
 * piesă pe treaptă. Versiunea pachetului o ia din `extensie.json` (o probă nu ține scrisă versiunea unei extensii).
 */
test.use({ locale: 'ro-RO' });

const VERSIUNE = (JSON.parse(readFileSync('extensii/trenulet/extensie.json', 'utf8')) as { versiune: string }).versiune;
const ZIP = { name: `trenulet-${VERSIUNE}.zip`, mimeType: 'application/zip', buffer: Buffer.from(pachetTrenulet().octeti) };
const cadru = (page: Page) => page.frameLocator('iframe.cadru-extensie');

async function deschide(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="trenulet"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 20_000 });
}

test('piesa de pe ecran ajunge în fereastra Importă, pe „Vectori”, propusă de Easy 3Draw, și intră în foaie', async ({ page }) => {
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  await intraIn3D(c);
  await expect(c.locator('#at-in-desen')).toBeVisible();
  await expect(c.locator('#at-in-desen')).toHaveText('În desenul cvs2');
  await c.locator('#at-in-desen').click();
  // în cvs2: fereastra vectorilor, cu plasa dublă (`.cvd`), propusă de Easy 3Draw
  await expect(page.getByTestId('vectori3d-fereastra')).toBeVisible();
  await expect(page.getByTestId('import-de')).toHaveText('Propus de Easy 3Draw');
  await expect(page.locator('#import-titlu')).toContainText('.cvd');
  await expect(page.locator('[data-camp="import-model-ce-vectori"]')).toBeChecked();
  await expect(page.getByTestId('vectori3d-triunghiuri')).toContainText('(plasă trimisă din Easy 3Draw)');
  await expect(page.getByTestId('vectori3d-piese')).toHaveText(/^\d+ (piesă|piese|de piese): /);
  await expect(page.getByTestId('vectori3d-refuz')).toHaveCount(0);
  const piese = Number(/^(\d+)/.exec((await page.getByTestId('vectori3d-piese').textContent()) ?? '')?.[1]);
  expect(piese).toBeGreaterThan(0);
  const randuri = await page.getByTestId('lista-vectori').locator('li').count();
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('lista-vectori').locator('li')).toHaveCount(randuri + piese);
  await faraEroriInJurnal(page);
});

test('o comandă fără fereastră aleasă din paletă nu trece la fereastra cerută apoi de extensie (recenzia lui 28.1↑v-8)', async ({ page }) => {
  test.setTimeout(90_000);
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  await intraIn3D(c);
  await expect(c.locator('#at-in-desen')).toBeVisible();
  // Paleta deschisă cu mausul, Enter pe „Tema”: nicio fereastră, iar fereastra extensiei rămâne (o comandă a desenului, ca
  // Grila, ar trece pe Proiectare).
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('tema');
  await expect(paleta.locator('[role="option"][data-icona="vedere.tema"]')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(paleta).toHaveCount(0);
  await expect(page.getByTestId('spatiu-extensie')).toBeVisible();
  // Fereastra cerută de extensie, dintr-un clic în cadrul ei (gestul nu ajunge în document): închisă cu Escape, focusul nu
  // ajunge pe butonul paletei (pe v-8 ajungea, deci Spațiul o redeschidea).
  await c.locator('#at-in-desen').click();
  await expect(page.getByTestId('vectori3d-fereastra')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('vectori3d-fereastra')).toHaveCount(0);
  await expect(buton).not.toBeFocused();
});

/** Fereastra cerută din cadrul extensiei, dintr-un clic acolo, apoi Escape. */
async function fereastraDinCadru(page: Page): Promise<void> {
  await cadru(page).locator('#at-in-desen').click();
  await expect(page.getByTestId('vectori3d-fereastra')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('vectori3d-fereastra')).toHaveCount(0);
}

test('focusul intrat în cadrul extensiei e un gest: după Ctrl+K și un clic pe „Tema”, fereastra cerută din cadru lasă focusul pe pagină (28.1↑v-10)', async ({ page }) => {
  test.setTimeout(90_000);
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  await intraIn3D(c);
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.focus();
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await page.keyboard.type('tema');
  await paleta.locator('[role="option"][data-icona="vedere.tema"]').click();
  await expect(paleta).toHaveCount(0);
  await expect(buton).toBeFocused();
  await fereastraDinCadru(page);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('o tastă pe fila extensiei, apoi un clic în cadru care cere o fereastră: la închidere, focusul rămâne pe pagină (28.1↑v-10)', async ({ page }) => {
  test.setTimeout(90_000);
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  await intraIn3D(c);
  const fila = page.locator('#loc-fila-extensie button').first();
  await fila.focus();
  await page.keyboard.press('a');
  await fereastraDinCadru(page);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('intrat cu Tab în cadrul extensiei, o fereastră deschisă apoi întoarce focusul pe cadru (28.1↑v-10)', async ({ page }) => {
  test.setTimeout(90_000);
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  await intraIn3D(c);
  // Din fila extensiei, Tab până în cadru (ultimul eveniment din pagină e Tab).
  await page.locator('#loc-fila-extensie button').first().focus();
  for (let i = 0; i < 40 && !(await page.evaluate(() => document.activeElement instanceof HTMLIFrameElement)); i++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement instanceof HTMLIFrameElement), 'focusul a intrat în cadru').toBe(true);
  // O fereastră deschisă fără gest, peste fereastra extensiei (biblioteca, din adresă; „În desenul cvs2” ar trece pe
  // Proiectare, unde cadrul nu se vede): la Escape, focusul revine în cadru.
  // Două rânduri: întoarcerea făcută de aplicație în cadru nu e un gest, deci cadrul rămâne ținut (recenzia lui 28.1↑v-10).
  for (let ciclu = 0; ciclu < 2; ciclu++) {
    await page.evaluate(() => { location.hash = ''; });
    await page.evaluate(() => { location.hash = '#biblioteca=trenulet'; });
    await expect(page.getByTestId('fereastra-biblioteca')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('fereastra-biblioteca')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.activeElement instanceof HTMLIFrameElement), `ciclul ${ciclu + 1}`).toBe(true);
  }
});

test('Tab, apoi un clic în cadru: clicul e un gest, deci fereastra deschisă apoi lasă focusul pe pagină (28.1↑v-11)', async ({ page }) => {
  test.setTimeout(90_000);
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  await intraIn3D(c);
  await page.locator('[data-actiune="vedere.paleta"]:visible').first().focus();
  await page.keyboard.press('Tab');
  // Tab a fost ultima tastă din pagină, dar focusul intră în cadru abia cu clicul de după.
  await page.waitForTimeout(200);
  await page.locator('iframe').first().click({ position: { x: 40, y: 40 } });
  await expect.poll(() => page.evaluate(() => document.activeElement instanceof HTMLIFrameElement)).toBe(true);
  await page.evaluate(() => { location.hash = '#biblioteca=trenulet'; });
  await expect(page.getByTestId('fereastra-biblioteca')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('fereastra-biblioteca')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('paleta deschisă cu mausul, Enter pe „Easy 3Draw” instalată (nicio fereastră), apoi biblioteca din adresă: focusul rămâne pe pagină (28.1↑v-11)', async ({ page }) => {
  test.setTimeout(90_000);
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('easy 3draw');
  await expect(paleta.locator('[role="option"][aria-selected="true"]')).toHaveAttribute('data-icona', 'extensii.easy3draw');
  await page.keyboard.press('Enter');
  await expect(paleta).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#biblioteca=trenulet'; });
  await expect(page.getByTestId('fereastra-biblioteca')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('fereastra-biblioteca')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('focusul întors pe un buton ascuns nu lasă semnul lui Tab: un clic în cadru, apoi biblioteca, lasă la Escape focusul pe pagină (28.1↑v-14)', async ({ page }) => {
  test.setTimeout(90_000);
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  await intraIn3D(c);
  // Paleta deschisă din tastatură, de pe buton: la închidere, aplicația ar întoarce focusul pe el. Ascuns între timp, focusul
  // nu ajunge acolo; semnul lui Tab, pus pentru el, ar rămâne și ar face din clicul de după în cadru o intrare cu Tab.
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.focus();
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await buton.evaluate((b) => { (b as HTMLElement).style.visibility = 'hidden'; });
  await page.keyboard.press('Escape');
  await expect(paleta).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await page.locator('iframe').first().click({ position: { x: 40, y: 40 } });
  await expect.poll(() => page.evaluate(() => document.activeElement instanceof HTMLIFrameElement)).toBe(true);
  await page.evaluate(() => { location.hash = '#biblioteca=trenulet'; });
  await expect(page.getByTestId('fereastra-biblioteca')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('fereastra-biblioteca')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});
