import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

/**
 * Felia 28.1↑h (ADR 0250, ideile turei a noua): zona „mesaj”. După o acțiune care schimbă documentul, numele ei (același
 * text ca în lista versiunilor proiectului) apare jos, în mijlocul zonei libere, cu „Anulează” (Ctrl Z) lângă el. Anularea,
 * refacerea și documentul venit din baza proiectului nu scriu nimic; mesajul pleacă singur după câteva secunde.
 */
test.use({ locale: 'ro-RO' });

const ATELIER = '{"v":1,"aranjament":"atelier","densitate":"mare"}';

async function deschide(page: Page, aranjament: 'modern' | 'atelier', limba: 'ro' | 'en' = 'ro'): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  if (aranjament === 'atelier') await page.addInitScript((a) => { localStorage.setItem('cncvs2.aranjament', a); }, ATELIER);
  if (limba === 'en') await page.addInitScript(() => { localStorage.setItem('cncvs2.limba', 'en'); });
  await page.goto('/');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', aranjament);
  await expect(page.locator('.insula.bara [data-editare="lipire"], .pe-panza [data-editare="lipire"]').first()).toBeVisible();
}

/** Cutia mesajului întreagă în zona liberă (nu sub bare sau panouri) și butonul „Anulează” cel puțin cât ținta (0: fără buton). */
async function inZona(page: Page, tinta: number): Promise<void> {
  const z = await page.locator('.zona-libera').boundingBox();
  const m = await page.getByTestId('mesaj-unealta').boundingBox();
  const b = tinta > 0 ? await page.getByTestId('mesaj-anuleaza').boundingBox() : null;
  if (!z || !m || (tinta > 0 && !b)) throw new Error('fără cutie');
  expect(m.x, 'mesajul începe în zona liberă').toBeGreaterThanOrEqual(z.x - 0.5);
  expect(m.x + m.width, 'mesajul se termină în zona liberă').toBeLessThanOrEqual(z.x + z.width + 0.5);
  expect(m.y, 'mesajul e în zona liberă (sus)').toBeGreaterThanOrEqual(z.y - 0.5);
  expect(m.y + m.height, 'mesajul e în zona liberă (jos)').toBeLessThanOrEqual(z.y + z.height + 0.5);
  // Jos, la mijloc: centrul mesajului pe mijlocul zonei, cel mult 2 px.
  expect(Math.abs(m.x + m.width / 2 - (z.x + z.width / 2)), 'mesajul stă la mijlocul zonei').toBeLessThan(2);
  expect(z.y + z.height - (m.y + m.height), 'mesajul stă jos în zonă').toBeLessThan(40);
  if (b) expect(b.height, 'ținta lui „Anulează”').toBeGreaterThanOrEqual(tinta - 0.5);
}

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

for (const aranjament of ['modern', 'atelier'] as const) {
  test(`${aranjament}: după o acțiune, numele ei și „Anulează” stau jos în zona liberă; „Anulează” o anulează`, async ({ page }) => {
    await deschide(page, aranjament);
    const mesaj = page.getByTestId('mesaj-unealta');
    await expect(mesaj, 'nimic înainte de vreo acțiune').toHaveCount(0);
    await adauga(page, 'dreptunghi');
    await expect(randuri(page)).toHaveCount(1);
    await expect(mesaj).toBeVisible();
    await expect(mesaj).toHaveAttribute('role', 'status');
    await expect(mesaj.getByTestId('mesaj-text')).toHaveText('Adaugă dreptunghi');
    await expect(page.getByTestId('mesaj-anuleaza')).toHaveText(/Anulează/);
    await expect(page.getByTestId('mesaj-anuleaza')).toHaveAttribute('aria-keyshortcuts', 'Control+Z');
    await inZona(page, aranjament === 'atelier' ? 48 : 28);
    await page.getByTestId('mesaj-anuleaza').click();
    await expect(randuri(page), '„Anulează” scoate dreptunghiul').toHaveCount(0);
    await expect(mesaj, 'anularea nu scrie mesaj').toHaveCount(0);
    // Refacerea nu scrie nici ea.
    await page.locator('body').focus();
    await page.keyboard.press('Control+Shift+Z');
    await expect(randuri(page)).toHaveCount(1);
    await page.evaluate(() => new Promise<void>((ok) => { setTimeout(ok, 300); }));
    await expect(mesaj).toHaveCount(0);
  });
}

test('apăsarea sub mesaj ajunge la pânză și strânge mesajul (gesturile nu se împiedică de el)', async ({ page }) => {
  await deschide(page, 'modern');
  await adauga(page, 'dreptunghi');
  const alese = page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]');
  await expect(alese, 'dreptunghiul nou e ales').toHaveCount(1);
  const text = await page.getByTestId('mesaj-text').boundingBox();
  if (!text) throw new Error('fără mesaj');
  // Pe textul mesajului, sub el e pânza goală: clicul ajunge la ea și golește selecția; mesajul pleacă la apăsare.
  await page.mouse.move(text.x + text.width / 2, text.y + text.height / 2);
  await page.mouse.down();
  await expect(page.getByTestId('mesaj-unealta'), 'apăsarea strânge mesajul').toHaveCount(0);
  await page.mouse.up();
  await expect(alese, 'clicul a ajuns la pânză').toHaveCount(0);
  await expect(randuri(page)).toHaveCount(1);
});

test('un refuz (gruparea cu o singură formă) stă în zonă, fără „Anulează” și fără ceas, până la altă selecție', async ({ page }) => {
  await page.clock.install();
  await deschide(page, 'modern');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  const alese = page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]');
  await expect(alese).toHaveCount(1);
  await page.locator('body').focus();
  await page.keyboard.press('Control+g');
  const mesaj = page.getByTestId('mesaj-unealta');
  await expect(mesaj).toHaveAttribute('data-fel', 'refuz');
  await expect(mesaj.getByTestId('mesaj-text')).toHaveText('Alege cel puțin două forme: gruparea le face o singură piesă.');
  await expect(page.getByTestId('mesaj-anuleaza'), 'un refuz n-are ce anula').toHaveCount(0);
  await inZona(page, 0);
  // Culorile cipului roșu, deci altă culoare a textului decât a paginii.
  const [culoare, pagina] = await mesaj.evaluate((e) => [getComputedStyle(e).color, getComputedStyle(document.body).color]);
  expect(culoare, 'refuzul are culoarea lui').not.toBe(pagina);
  await page.clock.runFor(10_000);
  await expect(mesaj, 'refuzul nu pleacă singur').toBeVisible();
  // Altă selecție, din tastatură (rândul celeilalte forme din listă, cu Enter: fără apăsare de maus), îl scoate.
  const id = await page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="false"]').first().getAttribute('data-instanta');
  const neales = page.getByTestId('lista-vectori').locator(`button[data-instanta="${id}"]`);
  await neales.focus();
  await page.keyboard.press('Enter');
  await expect(neales).toHaveAttribute('aria-pressed', 'true');
  await expect(alese).toHaveCount(1);
  await expect(mesaj).toHaveCount(0);
});

test('altă selecție scoate doar un refuz: mesajul unei acțiuni rămâne', async ({ page }) => {
  await deschide(page, 'modern');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  const mesaj = page.getByTestId('mesaj-unealta');
  await expect(mesaj.getByTestId('mesaj-text')).toHaveText('Adaugă cerc');
  const lista = page.getByTestId('lista-vectori');
  const id = await lista.locator('button[data-instanta][aria-pressed="false"]').first().getAttribute('data-instanta');
  const neales = lista.locator(`button[data-instanta="${id}"]`);
  await neales.focus();
  await page.keyboard.press('Enter');
  await expect(neales).toHaveAttribute('aria-pressed', 'true');
  await expect(mesaj, 'mesajul acțiunii nu e un refuz').toHaveAttribute('data-fel', 'actiune');
  await expect(mesaj.getByTestId('mesaj-text')).toHaveText('Adaugă cerc');
});

test('mesajul pleacă singur după câteva secunde, iar unul nou ia locul celui vechi', async ({ page }) => {
  await page.clock.install();
  await deschide(page, 'modern');
  const mesaj = page.getByTestId('mesaj-unealta');
  await adauga(page, 'dreptunghi');
  await expect(mesaj.getByTestId('mesaj-text')).toHaveText('Adaugă dreptunghi');
  await page.clock.runFor(3_000);
  // A doua acțiune din tastatură (Ctrl+D): o apăsare a mausului ar strânge întâi mesajul vechi, deci nu s-ar mai vedea
  // înlocuirea.
  await page.locator('body').focus();
  await page.keyboard.press('Control+d');
  await expect(mesaj.getByTestId('mesaj-text'), 'al doilea îl înlocuiește pe primul').toHaveText('Duplică');
  await expect(mesaj).toHaveCount(1);
  // Ceasul pornește din nou cu mesajul nou: la 5 s după el e încă acolo, la 6 s nu.
  await page.clock.runFor(5_000);
  await expect(mesaj).toBeVisible();
  await page.clock.runFor(1_100);
  await expect(mesaj).toHaveCount(0);
});

test('în engleză, cu fontul lat, mesajul încape în zona liberă', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  });
  await deschide(page, 'atelier', 'en');
  await adauga(page, 'dreptunghi');
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toHaveText('Add rectangle');
  await expect(page.getByTestId('mesaj-anuleaza')).toHaveText(/Undo/);
  await inZona(page, 48);
});

test('fila care doar citește primește documentul scriitorului fără mesaj', async ({ page, context }) => {
  await deschide(page, 'modern');
  await adauga(page, 'dreptunghi');
  await expect(page.getByTestId('mesaj-unealta')).toBeVisible();
  const a2 = await context.newPage();
  await a2.setViewportSize({ width: 1280, height: 800 });
  await a2.goto('/');
  await expect(a2.getByTestId('proiect')).toContainText('doar te uiți');
  await expect(randuri(a2)).toHaveCount(1);
  // Scriitorul mai adaugă o formă: cititorul o primește, fără mesaj.
  await page.bringToFront();
  await adauga(page, 'cerc');
  await expect(randuri(a2)).toHaveCount(2);
  await a2.evaluate(() => new Promise<void>((ok) => { setTimeout(ok, 300); }));
  await expect(a2.getByTestId('mesaj-unealta')).toHaveCount(0);
});
