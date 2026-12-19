import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Booleanul (felia 6.M↑, ADR 0067), în Edge: dreptunghiul 100 × 60 și cercul R15 din mijlocul lui, alese în ordine (cercul cu
 * Shift + clic): Scade lasă o singură formă (dreptunghiul cu gaura), aleasă, un pas de anulare; Unește le face una (cât
 * dreptunghiul); Intersectează lasă cercul; butoanele sunt oprite fără două forme alese; două forme care nu se ating = motiv;
 * din ADR 0186, dreptunghiul minus două cercuri, alese toate trei, dintr-un clic.
 */
test.use({ locale: 'ro-RO' });

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

/** Dreptunghiul (20, 20, 100 × 60) și cercul R15 cu centrul în (70, 50), aleși în ordinea asta. */
async function alegeDreptunghiulApoiCercul(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await randuri(page).first().click();
  // Shift + clic e un gest al modulului editării (la cerere): întâi montat, ca pentru omul care îi vede bara.
  await expect(page.locator('[data-editare="lipire"]')).toBeAttached();
  const pe = (await ecran(page, await vedere(page)))(85, 50);
  await page.keyboard.down('Shift');
  await page.mouse.click(pe.x, pe.y);
  await page.keyboard.up('Shift');
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(2);
}

test('Scade: dreptunghiul minus cercul = o formă cu gaură, aleasă; un pas de anulare readuce ambele', async ({ page }) => {
  await alegeDreptunghiulApoiCercul(page);
  await page.locator('[data-editare="boolean-scade"]').click();
  await expect(randuri(page)).toHaveCount(1);
  // O piesă cu două contururi: conturul (4 segmente) și gaura („+1”).
  await expect(randuri(page).first()).toContainText('cale 100,00 × 60,00, 4 segmente');
  await expect(randuri(page).first()).toContainText('(+1)');
  await expect(randuri(page).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-testid="mesaj-unealta"][data-fel="refuz"]')).toHaveCount(0);
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page)).toHaveCount(2);
  await expect(randuri(page).first()).toContainText('dreptunghi 100,00 × 60,00');
});

test('Unește dă o cale cât dreptunghiul (cercul e înăuntru); un pas de anulare', async ({ page }) => {
  await alegeDreptunghiulApoiCercul(page);
  await page.locator('[data-editare="boolean-uneste"]').click();
  await expect(randuri(page)).toHaveCount(1);
  await expect(randuri(page).first()).toContainText('cale 100,00 × 60,00');
  await expect(randuri(page).first()).not.toContainText('(+1)');
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page)).toHaveCount(2);
});

test('Intersectează lasă doar cercul (o cale de 30 × 30)', async ({ page }) => {
  await alegeDreptunghiulApoiCercul(page);
  await page.locator('[data-editare="boolean-intersecteaza"]').click();
  await expect(randuri(page)).toHaveCount(1);
  await expect(randuri(page).first()).toContainText('cale 30,00 × 30,00');
});

test('fără două forme alese, butoanele sunt oprite; două forme care nu se ating: motivul', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await expect(page.locator('[data-editare="boolean-uneste"]')).toBeDisabled();
  // Un cerc pus cu unealta Cerc (un clic, raza din câmp, 15 mm), cu centrul în (220, 50), departe de dreptunghi.
  await page.locator('[data-editare="lipire"]').click();
  await page.locator('[data-unealta="cerc"]').click();
  const e = await ecran(page, await vedere(page));
  const c = e(220, 50);
  await page.mouse.click(c.x, c.y);
  await expect(randuri(page).nth(1)).toContainText('X 220,00, Y 50,00');
  await page.locator('[data-unealta="selectie"]').click();
  await randuri(page).first().click();
  const pe = e(235, 50);
  await page.keyboard.down('Shift');
  await page.mouse.click(pe.x, pe.y);
  await page.keyboard.up('Shift');
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(2);
  await page.locator('[data-editare="boolean-uneste"]').click();
  // Din felia 28.1↑i, refuzul stă în zona „mesaj”, fără „Anulează”.
  await expect(page.locator('[data-testid="mesaj-unealta"][data-fel="refuz"]').getByTestId('mesaj-text')).toHaveText('Formele nu se ating: unirea și scăderea nu le-ar schimba.');
  await expect(page.getByTestId('mesaj-anuleaza')).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(2);
  // Felia 28.1↑l: același refuz, din meniul de clic dreapta, închide meniul și se spune o singură dată, în zonă.
  await page.mouse.click(pe.x, pe.y, { button: 'right' });
  const meniu = page.getByTestId('meniu-context');
  await expect(meniu).toBeVisible();
  await expect(page.getByTestId('mesaj-unealta')).toHaveCount(0);
  await meniu.locator('[data-meniu="uneste"]').click();
  await expect(page.locator('[data-testid="mesaj-unealta"][data-fel="refuz"]').getByTestId('mesaj-text')).toHaveText('Formele nu se ating: unirea și scăderea nu le-ar schimba.');
  await expect(meniu).toHaveCount(0);
  await expect(page.getByText('Formele nu se ating: unirea și scăderea nu le-ar schimba.')).toHaveCount(1);
});

test('mai multe forme (ADR 0186): dreptunghiul minus două cercuri dintr-un clic = o formă cu două găuri; un pas de anulare', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  // Două cercuri R15, puse cu unealta Cerc, cu centrele în (45, 50) și (95, 50), în dreptunghiul (20, 20, 100 × 60).
  await page.locator('[data-editare="lipire"]').click();
  await page.locator('[data-unealta="cerc"]').click();
  const e = await ecran(page, await vedere(page));
  for (const x of [45, 95]) { const c = e(x, 50); await page.mouse.click(c.x, c.y); }
  await expect(randuri(page)).toHaveCount(3);
  await page.locator('[data-unealta="selectie"]').click();
  await randuri(page).first().click();
  await expect(page.locator('[data-editare="boolean-scade"]')).toBeDisabled();
  for (const x of [60, 110]) {
    const pe = e(x, 50);
    await page.keyboard.down('Shift');
    await page.mouse.click(pe.x, pe.y);
    await page.keyboard.up('Shift');
  }
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(3);
  await page.locator('[data-editare="boolean-scade"]').click();
  await expect(randuri(page)).toHaveCount(1);
  await expect(randuri(page).first()).toContainText('cale 100,00 × 60,00');
  await expect(randuri(page).first()).toContainText('(+2)');
  await expect(page.locator('[data-testid="mesaj-unealta"][data-fel="refuz"]')).toHaveCount(0);
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page)).toHaveCount(3);
});

test('workerul CAM care nu se poate aduce (rețeaua, o versiune nouă): textul despre încărcare, nu „cu mai puține forme”', async ({ page, context }) => {
  // Recenzia lui 10.7↑a-2 (50499865346): căderea workerului (`w.onerror`) ajungea la textul erorii de calcul.
  await alegeDreptunghiulApoiCercul(page);
  await context.route(/\/assets\/lucratorCam-[^/]+\.js$/, (r) => r.abort());
  await page.locator('[data-editare="boolean-scade"]').click();
  await expect(page.locator('[data-testid="mesaj-unealta"][data-fel="refuz"]').getByTestId('mesaj-text')).toHaveText('Calculul booleanului nu s-a încărcat (rețeaua sau o versiune nouă); încearcă din nou.');
  await expect(randuri(page)).toHaveCount(2);
});
