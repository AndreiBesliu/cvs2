/**
 * Felia 28.2↑-40 (recenzia 51057399355): Delete pe un nod pe care documentul îl refuză (literele șablonului unor plăcuțe,
 * cu fontul cu o singură linie) spune motivul și păstrează nodul ales, ca „Scoate nodul”; al doilea Delete nu ajunge la ștergerea selecției.
 */
import { test, expect, type Page } from '@playwright/test';
import { ecran, vedere } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const lista = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const camp = (page: Page) => page.getByTestId('prop-placuta').locator('[data-camp="placuta-nr"]');

async function sablon(page: Page, text = 'MI {nr}', rezultat = 'MI 7'): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await page.locator('[data-unealta="text"]').click();
  // Fontul cu o singură linie: literele lui au noduri între două linii (le-ar putea scoate unealta).
  await page.locator('select[data-text="font"]').selectOption('relief-singleline');
  await page.locator('[data-text="continut"]').fill(text);
  const la = await ecran(page, await vedere(page));
  const a = la(180, 60);
  await page.mouse.click(a.x, a.y);
  await page.click('[data-text="adauga"]');
  await page.keyboard.press('Escape');
  await lista(page).first().click();
  await camp(page).fill('7');
  await camp(page).press('Enter');
  await expect(lista(page)).toHaveText([rezultat]);
  await page.locator('[data-unealta="noduri"]').click();
  await expect(page.getByTestId('noduri')).toHaveAttribute('data-noduri', /^[1-9]/);
}

const REFUZ = 'Forma nu poate lua valoarea asta';

test('Delete pe un nod al unui șablon de plăcuțe: motivul, nodul rămâne ales, iar al doilea Delete nu șterge selecția', async ({ page }) => {
  await sablon(page);
  // Un colț (pătrat), dintre două linii: unealta l-ar putea scoate, deci refuzul vine doar de la document.
  const mesaj = page.getByTestId('mesaj-unealta').getByTestId('mesaj-text');
  const total = await page.getByTestId('noduri').getAttribute('data-noduri');
  const b = (await page.getByTestId('noduri').locator('rect.nod').first().boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.getByTestId('noduri')).toHaveAttribute('data-ales', /\d/);
  await expect(mesaj).toHaveCount(0);
  await page.keyboard.press('Delete');
  await expect(mesaj).toBeVisible();
  await expect(page.getByTestId('noduri')).toHaveAttribute('data-ales', /\d/);
  await expect(page.getByTestId('noduri')).toHaveAttribute('data-noduri', total!);
  await page.keyboard.press('Delete');
  await expect(page.getByTestId('noduri')).toHaveAttribute('data-ales', /\d/);
  await expect(lista(page)).toHaveText(['MI 7']);
});

// Felia 28.2↑-43 (recenzia 51150160226): dublul clic pe o latură și schimbarea tipului nodului, refuzate de document, spun
// motivul și păstrează nodul ales (înainte, rezultatul nu era citit: alt nod ales, fără niciun motiv).
test('dublu clic pe o latură a unui șablon de plăcuțe: motivul, niciun nod nou, nodul ales rămâne', async ({ page }) => {
  await sablon(page);
  const noduri = page.getByTestId('noduri');
  const total = await noduri.getAttribute('data-noduri');
  const n0 = (await noduri.locator('[data-contur="0"][data-nod="0"]').boundingBox())!;
  const n1 = (await noduri.locator('[data-contur="0"][data-nod="1"]').boundingBox())!;
  await page.mouse.click(n0.x + n0.width / 2, n0.y + n0.height / 2);
  await expect(noduri).toHaveAttribute('data-ales', '0');
  await page.mouse.dblclick((n0.x + n0.width / 2 + n1.x + n1.width / 2) / 2, (n0.y + n0.height / 2 + n1.y + n1.height / 2) / 2);
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toContainText(REFUZ);
  await expect(noduri).toHaveAttribute('data-noduri', total!);
  await expect(noduri).toHaveAttribute('data-ales', '0');
});

test('tipul unui nod al unui șablon de plăcuțe: motivul, tipul și nodul ales rămân', async ({ page }) => {
  await sablon(page);
  const noduri = page.getByTestId('noduri');
  // Un colț din mijlocul căii (nu un capăt, pe care unealta l-ar refuza singură).
  const b = (await noduri.locator('rect.nod[data-contur="0"][data-nod="1"]').boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(noduri).toHaveAttribute('data-ales', '1');
  await expect(noduri).toHaveAttribute('data-tip', 'colt');
  await page.locator('[data-editare="nod-ambele"]').click();
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toContainText(REFUZ);
  await expect(noduri).toHaveAttribute('data-ales', '1');
  await expect(noduri).toHaveAttribute('data-tip', 'colt');
});

// Felia 28.2↑-45 (recenzia 51209132910): un nod tras, refuzat de document, spune motivul, ca Delete, dublul clic și tipul
// (înainte, rezultatul nu era citit: nodul sărea înapoi fără niciun mesaj).
test('un nod tras al unui șablon de plăcuțe: motivul, nodul rămâne pe loc', async ({ page }) => {
  await sablon(page);
  const noduri = page.getByTestId('noduri');
  const total = await noduri.getAttribute('data-noduri');
  const nod = noduri.locator('rect.nod[data-contur="0"][data-nod="1"]');
  const b = (await nod.boundingBox())!;
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y + 15, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toContainText(REFUZ);
  await expect(noduri).toHaveAttribute('data-noduri', total!);
  const d = (await nod.boundingBox())!;
  expect(Math.abs(d.x - b.x) + Math.abs(d.y - b.y), 'nodul s-a mutat').toBeLessThan(1);
});

// Felia 28.2↑-46 (recenzia 51223283971): și un mâner tras, refuzat de document, își spune motivul. Litera O are noduri de
// curbă, cu mânere.
test('un mâner tras al unui șablon de plăcuțe: motivul, mânerul rămâne pe loc', async ({ page }) => {
  await sablon(page, 'O {nr}', 'O 7');
  const noduri = page.getByTestId('noduri');
  const maner = noduri.locator('circle.maner-nod[data-maner]').first();
  // Primul nod cu mânere.
  for (const n of await noduri.locator('rect.nod, circle.nod').all()) {
    const b = (await n.boundingBox())!;
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    if (await maner.count() > 0) break;
  }
  expect(await maner.count(), 'niciun nod cu mânere').toBeGreaterThan(0);
  const b = (await maner.boundingBox())!;
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 25, y - 18, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toContainText(REFUZ);
  const d = (await maner.boundingBox())!;
  expect(Math.abs(d.x - b.x) + Math.abs(d.y - b.y), 'mânerul s-a mutat').toBeLessThan(1);
});

