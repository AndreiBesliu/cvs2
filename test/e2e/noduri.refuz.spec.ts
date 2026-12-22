/**
 * Felia 28.2↑-40 (recenzia 51057399355): Delete pe un nod pe care documentul îl refuză (literele șablonului unor plăcuțe,
 * cu fontul cu o singură linie) spune motivul și păstrează nodul ales, ca „Scoate nodul”; al doilea Delete nu ajunge la ștergerea selecției.
 */
import { test, expect, type Page } from '@playwright/test';
import { ecran, vedere } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const lista = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const camp = (page: Page) => page.getByTestId('prop-placuta').locator('[data-camp="placuta-nr"]');

test('Delete pe un nod al unui șablon de plăcuțe: motivul, nodul rămâne ales, iar al doilea Delete nu șterge selecția', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await page.locator('[data-unealta="text"]').click();
  // Fontul cu o singură linie: literele lui au noduri între două linii (le-ar putea scoate unealta).
  await page.locator('select[data-text="font"]').selectOption('relief-singleline');
  await page.locator('[data-text="continut"]').fill('MI {nr}');
  const la = await ecran(page, await vedere(page));
  const a = la(180, 60);
  await page.mouse.click(a.x, a.y);
  await page.click('[data-text="adauga"]');
  await page.keyboard.press('Escape');
  await lista(page).first().click();
  await camp(page).fill('7');
  await camp(page).press('Enter');
  await expect(lista(page)).toHaveText(['MI 7']);
  await page.locator('[data-unealta="noduri"]').click();
  // Un colț (pătrat), dintre două linii: unealta l-ar putea scoate, deci refuzul vine doar de la document.
  const mesaj = page.getByTestId('mesaj-unealta').getByTestId('mesaj-text');
  await expect(page.getByTestId('noduri')).toHaveAttribute('data-noduri', /^[1-9]/);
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
