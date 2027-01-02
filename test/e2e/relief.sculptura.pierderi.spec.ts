import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { deschideMeniulContului, ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { cuSculptura, elibereaza, pensula, pozitie, rev, straturi, tine, tinute, tusa } from './ajutor-sculptura.ts';

/**
 * Nicio tușă pierdută pe tăcute (ADR 0381 §5, felia 22.A↑-4, recenzia lui 22.A↑-3), în aplicația construită, cu cererile
 * tușelor către worker ținute până le eliberează proba (`tine`, `elibereaza`), deci fără să depindă de cât de repede merge mașina:
 * - un dialog deschis cât tușa e la rând (Setări peste modul deschis; „Exportă” după ieșirea în vederea 3D): tușa așteaptă și se
 *   pune la închiderea lui; Escape închide dialogul, nu modul;
 * - mesajul unei tușe oprite după ieșire (vederea 3D, „Sculptează…” pe alt relief) ajunge în bara de jos la întoarcere;
 * - o tușă trasă cât relieful se schimbă (o anulare în timpul tragerii; aceeași piesă sculptată pe altă instanță) se spune;
 * - tușele oprite se numără („2 tușe n-au fost puse”);
 * - Clasicul: stratul blocat al reliefului oprește tușa; bagheta pornită oprește modul; cursorul pânzei revine după două moduri;
 * - același relief cerut din nou cât modul lui pleacă îl redeschide, cu coada lui.
 */
test.use({ locale: 'ro-RO' });

const mesaj = (page: Page): ReturnType<Page['getByTestId']> => page.getByTestId('mesaj-text');

test('Setări deschise cât tușa e la rând: tușa se pune la închidere; Escape închide dialogul, nu modul', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  const r0 = rev(await documentSalvat(page, 0));
  await tine(page);
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  await expect(page.getByTestId('dialog-setari')).toBeVisible();
  // Tușa vine din worker cât dialogul e deschis: își așteaptă pasul de anulare (nicio schimbare, nimic refuzat).
  await elibereaza(page);
  await page.waitForTimeout(2500);
  expect(straturi(await documentSalvat(page, r0))).toHaveLength(1);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  // Escape e al dialogului de deasupra: îl închide, iar modul rămâne deschis.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await expect(banda).toBeVisible();
  await expect.poll(async () => straturi(await documentSalvat(page, r0)).length, { timeout: 30_000 }).toBe(2);
  expect(rev(await documentSalvat(page, r0 + 1))).toBe(r0 + 1);
  await expect(stare).toHaveAttribute('data-stare', 'ok');
});

test('vederea 3D, apoi fereastra exportului cât tușa e la rând: tușa se pune după Escape', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  await pensula(page, 'nou');
  const r0 = rev(await documentSalvat(page, 0));
  await tine(page);
  await tusa(page, 90, 80, 110, 80);
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'lucru');
  const v3d = page.locator('[data-editare="vedere-3d"]');
  await v3d.click();
  await expect(v3d).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-actiune="export.gcode"]').first().click();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await elibereaza(page);
  await page.waitForTimeout(2500);
  expect(straturi(await documentSalvat(page, r0))).toHaveLength(1);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(async () => straturi(await documentSalvat(page, r0)).length, { timeout: 30_000 }).toBe(2);
  expect(rev(await documentSalvat(page, r0 + 1))).toBe(r0 + 1);
});

test('a doua tușă la rând, vederea 3D, Ctrl+Z: mesajul tușei oprite se vede la întoarcerea în 2D', async ({ page }) => {
  test.setTimeout(150_000);
  await cuSculptura(page);
  const stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  const r1 = rev(await documentSalvat(page, 0));
  await tine(page);
  await tusa(page, 90, 60, 110, 60);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  const v3d = page.locator('[data-editare="vedere-3d"]');
  await v3d.click();
  await expect(v3d).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Control+z');
  await expect.poll(async () => rev(await documentSalvat(page, 0))).toBe(r1 + 1);
  await elibereaza(page);
  await expect(page.getByTestId('mod-sculptura')).toHaveCount(0, { timeout: 30_000 });
  // Clicul pe butonul 3D (o apăsare) nu strânge mesajul pe care omul încă nu l-a văzut.
  await v3d.click();
  await expect(v3d).toHaveAttribute('aria-pressed', 'false');
  await expect(mesaj(page)).toHaveText('Relieful s-a schimbat între timp: 1 tușă n-a fost pusă.');
  const t = await documentSalvat(page, 0);
  expect(rev(t)).toBe(r1 + 1);
  expect(straturi(t)).toHaveLength(1);
});

test('tușa modului care pleacă, oprită cât e deschis modul altui relief: mesajul se vede după Gata', async ({ page }) => {
  test.setTimeout(150_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare');
  await importaRelief(page, 40);
  const randuri = page.getByTestId('lista-vectori').locator('button[data-instanta]');
  await randuri.nth(0).click();
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await pensula(page, 'nou');
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  const r1 = rev(await documentSalvat(page, 0));
  await tine(page);
  await tusa(page, 90, 60, 110, 60);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await randuri.nth(1).click();
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await page.keyboard.press('Control+z');
  await expect.poll(async () => rev(await documentSalvat(page, 0))).toBe(r1 + 1);
  await elibereaza(page);
  await expect(page.getByTestId('mod-sculptura')).toHaveCount(1, { timeout: 30_000 });
  await banda.locator('[data-buton="sculptura-gata"]').click();
  await expect(banda).toHaveCount(0);
  await expect(mesaj(page)).toHaveText('Relieful s-a schimbat între timp: 1 tușă n-a fost pusă.');
});

test('Ctrl+Z în timpul tragerii: tușa trasă nu dispare pe tăcute, banda o spune', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  const r1 = rev(await documentSalvat(page, 0));
  const pe = await ecran(page, await vedere(page)), a = pe(90, 60), b = pe(110, 60);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, a.y, { steps: 6 });
  await page.keyboard.press('Control+z');
  await expect.poll(async () => rev(await documentSalvat(page, 0)), { timeout: 15_000 }).toBe(r1 + 1);
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  await expect(stare).toHaveAttribute('data-stare', 'schimbat');
  await expect(stare).toHaveText('Relieful s-a schimbat între timp: 1 tușă n-a fost pusă.');
  await page.waitForTimeout(1500);
  const t = await documentSalvat(page, 0);
  expect(rev(t)).toBe(r1 + 1);
  expect(straturi(t)).toHaveLength(1);
});

test('aceeași piesă de două ori: tușa trasă pe a doua cât sosește tușa primei se spune, nu se pierde pe tăcute', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/');
  await importaRelief(page, 60);
  await pozitie(page, '20', '20');
  await page.locator('[data-buton="plus-unu"]').click();
  const randuri = page.getByTestId('lista-vectori').locator('button[data-instanta]');
  await expect(randuri).toHaveCount(2);
  const loc = async (): Promise<{ readonly x: number; readonly y: number }> => ({
    x: Number((await page.locator('[data-camp="pozitie-x"]').inputValue()).replace(',', '.')),
    y: Number((await page.locator('[data-camp="pozitie-y"]').inputValue()).replace(',', '.')),
  });
  await randuri.nth(0).click();
  const p1 = await loc();
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await pensula(page, 'nou', '4');
  const r0 = rev(await documentSalvat(page, 0));
  await tine(page);
  await tusa(page, p1.x + 20, p1.y + 15, p1.x + 40, p1.y + 15);
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'lucru');
  await randuri.nth(1).click();
  await expect(randuri.nth(1)).toHaveAttribute('aria-pressed', 'true');
  const p2 = await loc();
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await pensula(page, 'nou', '4');
  const pe = await ecran(page, await vedere(page)), a = pe(p2.x + 20, p2.y + 10), b = pe(p2.x + 40, p2.y + 10);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, a.y, { steps: 6 });
  // Tușa primei instanțe (aceeași piesă) sosește cât mausul e apăsat: relieful celei de-a doua se schimbă sub tragere.
  await elibereaza(page);
  await expect.poll(async () => rev(await documentSalvat(page, r0)), { timeout: 15_000 }).toBeGreaterThan(r0);
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  const st = page.getByTestId('sculptura-stare');
  await expect(st).toHaveAttribute('data-stare', 'schimbat');
  await page.waitForTimeout(1500);
  const t = await documentSalvat(page, r0);
  expect(rev(t)).toBe(r0 + 1);
});

test('două tușe la rând oprite de Ctrl+Z: banda le numără', async ({ page }) => {
  test.setTimeout(150_000);
  await cuSculptura(page);
  const stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await tine(page);
  await tusa(page, 90, 60, 110, 60);
  await tusa(page, 90, 100, 110, 100);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await expect.poll(() => tinute(page)).toBe(1);
  await page.keyboard.press('Control+z');
  await expect(stare).toHaveText('Relieful s-a schimbat între timp: 2 tușe n-au fost puse.', { timeout: 30_000 });
  await elibereaza(page);
  await page.waitForTimeout(2500);
  await expect(stare).toHaveText('Relieful s-a schimbat între timp: 2 tușe n-au fost puse.');
});

test('Clasicul: stratul de pe ecran al reliefului blocat cât modul e deschis oprește tușa', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => { localStorage.setItem('cncvs2.aranjament', '{"v":1,"aranjament":"clasic","densitate":"normala"}'); });
  await page.setViewportSize({ width: 1400, height: 900 });
  await cuSculptura(page);
  const stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  await page.locator('.doc-stanga [data-panou="lista"]').getByRole('tab', { name: 'Vectori', exact: true }).click();
  const lacat = page.locator('[data-strat-lacat]').first();
  await lacat.click();
  await expect(lacat).toHaveAttribute('aria-pressed', 'true');
  const r0 = rev(await documentSalvat(page, 0));
  // Refuzată pe loc, la apăsare (cu cererile către worker ținute, un refuz la pasul de anulare n-ar mai veni).
  await tine(page);
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'refuz', { timeout: 1000 });
  await expect(stare).toContainText('strat blocat');
  await page.waitForTimeout(2000);
  const t = await documentSalvat(page, 0);
  expect(rev(t)).toBe(r0);
  expect(straturi(t)).toHaveLength(1);
});

test('bagheta pornită cât modul Sculptează e deschis îl oprește; tușa de la rând se pune', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  await pensula(page, 'nou');
  const r0 = rev(await documentSalvat(page, 0));
  await tine(page);
  await tusa(page, 90, 80, 110, 80);
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'lucru');
  await page.locator('[data-buton="relief-bagheta"]').click();
  await expect(page.getByTestId('banda-bagheta')).toBeVisible();
  await expect(page.getByTestId('banda-sculptura')).toHaveCount(0);
  await elibereaza(page);
  await expect.poll(async () => straturi(await documentSalvat(page, r0)).length, { timeout: 30_000 }).toBe(2);
  await expect(page.getByTestId('mod-sculptura')).toHaveCount(0);
});

test('cursorul pânzei după „Sculptează…” pe alt relief, apoi Gata: cruce cât e deschis, apoi cel de dinainte', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const panza = page.locator('canvas.panza');
  const inainte = '';
  await expect.poll(() => panza.evaluate((e) => (e as HTMLElement).style.cursor)).toBe('crosshair');
  await importaRelief(page, 40);
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(page.getByTestId('mod-sculptura')).toHaveCount(1);
  await expect.poll(() => panza.evaluate((e) => (e as HTMLElement).style.cursor)).toBe('crosshair');
  await page.getByTestId('banda-sculptura').locator('[data-buton="sculptura-gata"]').click();
  await expect(page.getByTestId('banda-sculptura')).toHaveCount(0);
  await expect.poll(() => panza.evaluate((e) => (e as HTMLElement).style.cursor)).toBe(inainte);
});

test('același relief cerut din nou cât modul lui pleacă: modul se redeschide, cu tușa lui la rând', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  const r0 = rev(await documentSalvat(page, 0));
  await tine(page);
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  const v3d = page.locator('[data-editare="vedere-3d"]');
  await v3d.click();
  await expect(v3d).toHaveAttribute('aria-pressed', 'true');
  await v3d.click();
  await expect(v3d).toHaveAttribute('aria-pressed', 'false');
  await page.locator('[data-buton="relief-sculptura"]').click();
  // Un singur mod montat (cel care pleca s-a redeschis), cu tușa lui încă la rând.
  await expect(page.getByTestId('mod-sculptura')).toHaveCount(1);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await elibereaza(page);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  expect(straturi(await documentSalvat(page, r0 + 1))).toHaveLength(2);
  await expect(page.getByTestId('banda-sculptura')).toBeVisible();
});

test('Clasicul: stratul blocat cât două tușe sunt la rând: prima se refuză la pasul de anulare, a doua se numără', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => { localStorage.setItem('cncvs2.aranjament', '{"v":1,"aranjament":"clasic","densitate":"normala"}'); });
  await page.setViewportSize({ width: 1400, height: 900 });
  await cuSculptura(page);
  const stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  await page.locator('.doc-stanga [data-panou="lista"]').getByRole('tab', { name: 'Vectori', exact: true }).click();
  const r0 = rev(await documentSalvat(page, 0));
  await tine(page);
  await tusa(page, 90, 80, 110, 80);
  await tusa(page, 90, 60, 110, 60);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await expect.poll(() => tinute(page)).toBe(1);
  const lacat = page.locator('[data-strat-lacat]').first();
  await lacat.click();
  await expect(lacat).toHaveAttribute('aria-pressed', 'true');
  await elibereaza(page);
  await expect(stare).toHaveText('Tușa nu s-a pus: Relieful e pe un strat blocat: deblochează stratul ca să-l sculptezi. Încă 1 tușă de la rând n-a fost pusă.', { timeout: 30_000 });
  await page.waitForTimeout(3000);
  const t = await documentSalvat(page, 0);
  expect(rev(t)).toBe(r0);
  expect(straturi(t)).toHaveLength(1);
});

test('o tușă trasă de departe din afara reliefului intră pe el: se taie la margine și se pune', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  const r0 = rev(await documentSalvat(page, 0));
  // Relieful e la (50, 40), 160 × 80; raza 8: pornește la x = 5, dincolo de 50 − 2R.
  await tusa(page, 5, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  expect(straturi(await documentSalvat(page, r0 + 1))).toHaveLength(2);
});

test('„Sculptează…” pornit din panou cu vederea 3D deschisă o închide, iar modul rămâne deschis (ADR 0350, 20.1↑l-2)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await importaRelief(page, 160);
  await pozitie(page, '50', '40');
  const v3d = page.locator('[data-editare="vedere-3d"]');
  await v3d.click();
  await expect(v3d).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(v3d).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('banda-sculptura')).toBeVisible();
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await page.waitForTimeout(500);
  await expect(page.getByTestId('mod-sculptura')).toHaveCount(1);
  await expect(page.getByTestId('banda-sculptura')).toBeVisible();
});
