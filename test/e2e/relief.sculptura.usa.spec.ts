import { test, expect } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { deschideMeniulContului, ecran, vedere } from './ajutor-panza.ts';
import { cuSculptura, elibereaza, pensula, rev, straturi, tine, tusa } from './ajutor-sculptura.ts';

/**
 * Modul Sculptează și dialogurile, după criteriul ușii (ADR 0381 §5, felia 22.A↑-5, recenzia lui 22.A↑-4): tușa își așteaptă pasul
 * de anulare cât ușa acțiunilor l-ar refuza pentru un dialog (`dialogDeschis` din `App`, nu un `[aria-modal]` văzut în pagină: un
 * dialog leneș stă fără nimic pe ecran cât i se încarcă bucata); tastele sunt ale dialogului sau ale meniului deschis.
 */
test.use({ locale: 'ro-RO' });

test('Setări cerute cât bucata lor încă se încarcă: tușa așteaptă (nu se refuză) și se pune la închiderea dialogului', async ({ page }) => {
  test.setTimeout(150_000);
  await cuSculptura(page);
  await pensula(page, 'nou');
  const stare = page.getByTestId('sculptura-stare');
  const r0 = rev(await documentSalvat(page, 0));
  let intarziate = 0;
  await page.route(/\/assets\/Setari[^/]*\.js(\?.*)?$/, async (r) => { intarziate++; await new Promise((ok) => setTimeout(ok, 6000)); await r.continue(); });
  await tine(page);
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await page.keyboard.press('Control+,');
  await page.waitForTimeout(300);
  // Dialogul nu se vede încă (bucata lui e întârziată), dar ușa refuză: tușa, venită acum din worker, așteaptă.
  expect(await page.locator('[role="dialog"][aria-modal="true"]').count()).toBe(0);
  await elibereaza(page);
  await page.waitForTimeout(2500);
  expect(intarziate).toBeGreaterThan(0);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  expect(straturi(await documentSalvat(page, r0))).toHaveLength(1);
  await expect(page.getByTestId('dialog-setari')).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await expect.poll(async () => rev(await documentSalvat(page, r0)), { timeout: 30_000 }).toBe(r0 + 1);
  await expect(stare).toHaveAttribute('data-stare', 'ok');
});

test('meniul contului deschis peste modul Sculptează: Escape închide meniul, nu modul', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const meniu = await deschideMeniulContului(page);
  await page.keyboard.press('Escape');
  await expect(meniu).toHaveCount(0);
  await expect(page.getByTestId('banda-sculptura')).toBeVisible();
  await expect(page.getByTestId('mod-sculptura')).toHaveCount(1);
});

test('spațiul ținut, apoi un dialog, apoi spațiul eliberat sub el: tușa de după se trage (spațiul nu rămâne ținut)', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  await pensula(page, 'nou');
  const r0 = rev(await documentSalvat(page, 0));
  // Focusul, scos din câmpurile benzii (spațiul e atunci al pânzei).
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  const pe = await ecran(page, await vedere(page)), a = pe(100, 100);
  await page.mouse.move(a.x, a.y);
  await page.keyboard.down(' ');
  await page.keyboard.press('Control+,');
  await expect(page.getByTestId('dialog-setari')).toBeVisible({ timeout: 20_000 });
  await page.keyboard.up(' ');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await tusa(page, 90, 80, 110, 80);
  // Tușa s-a pus (un strat nou): o apăsare oprită de spațiul rămas ținut ar ajunge la pânză (o alegere, tot o revizie).
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  expect(straturi(await documentSalvat(page, r0 + 1))).toHaveLength(2);
});
