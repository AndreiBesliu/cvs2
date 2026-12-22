import { expect, test } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

// Felia 28.2↑-39: când bara selecției nu încape sub formă și urcă deasupra ei, nu acoperă mânerul de rotire al uneltei
// Transformare (pe 22.12 îl acoperea: cu extensia barei de sus mai lată, foaia s-a încadrat cu câțiva pixeli mai jos, iar
// bara a trecut deasupra dreptunghiului din colț, peste mâner; un clic pe el apăsa „Șterge”).
for (const latime of [1280, 1440]) {
  test(`la ${latime} px, mânerul de rotire rămâne liber și când bara selecției stă deasupra formei`, async ({ page }) => {
    await page.setViewportSize({ width: latime, height: 720 });
    await page.goto('/');
    await expect(page.getByTestId('bara-editare')).toBeVisible();
    await adauga(page, 'dreptunghi');
    // Forma jos, pe marginea foii: sub ea nu mai e loc de bară.
    await page.locator('[data-camp="pozitie-y"]').fill('0');
    await page.locator('[data-camp="pozitie-y"]').press('Enter');
    await expect(page.locator('[data-camp="pozitie-y"]')).toHaveValue('0');
    await page.locator('[data-unealta="transformare"]').click();
    const maner = page.locator('[data-maner="rotire"]');
    await expect(maner).toHaveCount(1);
    const b = (await maner.boundingBox())!;
    const bara = (await page.locator('.bara-selectie .insula').first().boundingBox())!;
    // Condiția probei: bara chiar stă deasupra formei (altfel n-ar dovedi nimic).
    expect(bara.y, 'bara selecției stă deasupra mânerului').toBeLessThan(b.y);
    const deasupra = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('.bara-selectie') !== null, [b.x + b.width / 2, b.y + b.height / 2]);
    expect(deasupra, 'bara selecției acoperă mânerul de rotire').toBe(false);
    expect(bara.y + bara.height).toBeLessThanOrEqual(b.y);
  });
}

// Felia 28.2↑-41: fără Transformare nu e niciun mâner de rotire, deci bara, deasupra formei, stă chiar lângă ea (fără golul
// de 32 px al mânerului).
test('fără Transformare, bara selecției, deasupra formei, stă lângă latura ei de sus', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await page.locator('[data-camp="pozitie-y"]').fill('0');
  await page.locator('[data-camp="pozitie-y"]').press('Enter');
  await expect(page.locator('[data-camp="pozitie-y"]')).toHaveValue('0');
  const sus = (await ecran(page, await vedere(page)))(70, 60).y;
  const bara = (await page.locator('.bara-selectie .insula').first().boundingBox())!;
  expect(bara.y, 'bara stă deasupra formei').toBeLessThan(sus);
  expect(sus - (bara.y + bara.height), 'golul dintre bară și formă').toBeLessThan(20);
});
