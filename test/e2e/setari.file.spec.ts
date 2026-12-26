import { test, expect, type Locator, type Page } from '@playwright/test';
import { deschideMeniulContului } from './ajutor-panza.ts';

/**
 * Celelalte setări ale aplicației cu două file deschise în același browser (felia 3.Bz, aceeași scăpare ca a cotelor, 10.4↑g-2,
 * și a Mașinii mele, 28.9↑e): Pânza, Bara, Banca de burghie, Mandrina și motorul. Fiecare se citea din browser o singură dată
 * pe filă și se ținea în memorie; o schimbare făcută într-o filă nu ajungea în cealaltă, iar schimbarea următoare a celeilalte
 * scria întregi setările ei vechi peste cele noi. Aici: a doua filă are fereastra Setări deschisă de dinainte (a citit
 * setările), prima schimbă o valoare, a doua o vede fără reîncărcare, apoi schimbă alta, iar în browser rămân amândouă.
 */
test.use({ locale: 'ro-RO', viewport: { width: 1400, height: 900 } });

const dialog = (page: Page): Locator => page.getByTestId('dialog-setari');
const setare = (page: Page, s: string): Locator => dialog(page).locator(`[data-setare="${s}"]`);
const tinut = (page: Page, cheie: string): Promise<unknown> => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as unknown, cheie);

/** O filă cu aplicația pornită și fereastra Setări deschisă pe secțiune. */
async function cuSetari(page: Page, sectiune: string): Promise<void> {
  await page.goto('/');
  // Modulul editării pune uneltele în bară; abia apoi meniul contului e cel întreg.
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).locator(`[data-setari-sectiune="${sectiune}"]`).click();
  await expect(dialog(page).locator(`[data-sectiune="${sectiune}"]`)).toBeVisible();
}

async function scrie(c: Locator, v: string): Promise<void> {
  await c.fill(v);
  await c.press('Enter');
}

test('Pânza: previzualizarea oprită într-o filă se vede oprită în cealaltă, iar cealaltă o pornește la loc de acolo', async ({ page, context }) => {
  const b = await context.newPage();
  await cuSetari(b, 'panza');
  await expect(setare(b, 'panza.previzualizare')).toBeChecked();
  await page.bringToFront();
  await cuSetari(page, 'panza');
  await setare(page, 'panza.previzualizare').uncheck();
  await b.bringToFront();
  await expect(setare(b, 'panza.previzualizare')).not.toBeChecked();
  await setare(b, 'panza.previzualizare').check();
  expect(await tinut(b, 'cncvs2.panza')).toMatchObject({ previzualizare: true });
  await expect(setare(page, 'panza.previzualizare')).toBeChecked();
});

test('Bara: o culoare schimbată într-o filă se vede în cealaltă, în Setări și în bară; tăria schimbată acolo n-o întoarce', async ({ page, context }) => {
  const b = await context.newPage();
  await cuSetari(b, 'bara');
  await expect(setare(b, 'bara.culoare.aliniere')).toHaveValue('albastru');
  await page.bringToFront();
  await cuSetari(page, 'bara');
  await setare(page, 'bara.culoare.aliniere').selectOption('rosu');
  await b.bringToFront();
  await expect(setare(b, 'bara.culoare.aliniere')).toHaveValue('rosu');
  await expect(b.locator('#loc-extensie .grup-extensie[data-categorie="aliniere"]')).toHaveAttribute('data-culoare', 'rosu');
  await setare(b, 'bara.tarie').selectOption('puternica');
  expect(await tinut(b, 'cncvs2.bara')).toMatchObject({ tarie: 'puternica', categorii: { aliniere: 'rosu' } });
  // Iar prima filă își redesenează bara cu tăria celei de-a doua.
  await expect(page.locator('#loc-extensie .grup-extensie[data-categorie="aliniere"]')).toHaveAttribute('data-tarie', 'puternica');
  await expect(setare(page, 'bara.tarie')).toHaveValue('puternica');
});

test('Banca de burghie: burghiele adăugate într-o filă se văd în cealaltă, iar banca pornită acolo nu le scoate', async ({ page, context }) => {
  const b = await context.newPage();
  await cuSetari(b, 'banca');
  await expect(dialog(b).locator('[data-burghiu]')).toHaveCount(0);
  await page.bringToFront();
  await cuSetari(page, 'banca');
  await dialog(page).locator('[data-banca="adauga"]').click();
  await dialog(page).locator('[data-banca="adauga"]').click();
  await expect(dialog(page).locator('[data-burghiu]')).toHaveCount(2);
  await b.bringToFront();
  await expect(dialog(b).locator('[data-burghiu]')).toHaveCount(2);
  await setare(b, 'banca.pornita').check();
  const t = await tinut(b, 'cncvs2.banca') as { pornita: boolean; burghie: readonly unknown[] };
  expect(t.pornita).toBe(true);
  expect(t.burghie).toHaveLength(2);
  await expect(setare(page, 'banca.pornita')).toBeChecked();
  await expect(dialog(page).locator('[data-burghiu]')).toHaveCount(2);
});

test('Mandrina și motorul: motorul schimbat într-o filă se vede în cealaltă, iar marja schimbată acolo nu-l întoarce', async ({ page, context }) => {
  const b = await context.newPage();
  await cuSetari(b, 'mandrina');
  await expect(setare(b, 'mandrina.motor')).toHaveValue('80');
  await page.bringToFront();
  await cuSetari(page, 'mandrina');
  await scrie(setare(page, 'mandrina.motor'), '100');
  await expect(setare(page, 'mandrina.motor')).toHaveValue('100');
  await b.bringToFront();
  await expect(setare(b, 'mandrina.motor')).toHaveValue('100');
  await scrie(setare(b, 'mandrina.marja'), '2');
  expect(await tinut(b, 'cncvs2.mandrina')).toMatchObject({ motor: 100, marja: 2 });
  await expect(setare(page, 'mandrina.marja')).toHaveValue('2');
});
