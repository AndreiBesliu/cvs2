import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Ctrl+D duce cotele piesei (ADR 0333 §3, felia 10.4↑z-15, răspunsul 2a): dreptunghiul 100 × 60 din (20, 20), cotat pe latura
 * de sus (100); duplicat, copia (decalată 20 / −20) primește o cotă a ei, legată, cu aceeași valoare. Același lucru din meniul de
 * clic dreapta. Un singur pas de anulare: Ctrl+Z scoate și copia, și cota ei.
 */
test.use({ locale: 'ro-RO', viewport: { width: 1280, height: 720 } });

type P = { readonly x: number; readonly y: number };
const cote = (page: Page) => page.locator('[data-testid="strat-cote"] > svg > g[data-cota]');
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function clic(page: Page, p: P, buton: 'left' | 'right' = 'left'): Promise<void> {
  const s = (await ecran(page, await vedere(page)))(p.x, p.y);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  await page.mouse.click(s.x, s.y, { button: buton });
}
async function dreptunghiCotat(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="cote"]').click();
  await page.getByTestId('cote-fel-orizontala').click();
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 120, y: 80 });
  await clic(page, { x: 70, y: 95 });
  await expect(cote(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.locator('[data-unealta="selectie"]').click();
  await randuri(page).first().click();
  await expect(page.locator('[data-editare="lipire"]')).toBeAttached();
}
async function copiaAreCota(page: Page): Promise<void> {
  await expect(randuri(page)).toHaveCount(2);
  await expect(cote(page)).toHaveCount(2);
  for (const k of [0, 1]) {
    await expect(cote(page).nth(k)).toHaveAttribute('data-stare', 'legata');
    await expect(cote(page).nth(k)).toHaveAttribute('data-text', '100');
  }
  await page.locator('body').press('Control+z');
  await expect(randuri(page)).toHaveCount(1);
  await expect(cote(page)).toHaveCount(1);
}

test('Ctrl+D: copia dreptunghiului primește cota lui, legată; Ctrl+Z le scoate pe amândouă', async ({ page }) => {
  await dreptunghiCotat(page);
  await page.locator('body').press('Control+d');
  await copiaAreCota(page);
});

test('„Duplică” din meniul de clic dreapta: la fel', async ({ page }) => {
  await dreptunghiCotat(page);
  await clic(page, { x: 70, y: 50 }, 'right');
  const meniu = page.getByTestId('meniu-context');
  await meniu.locator('[data-meniu="duplica"]').click();
  await copiaAreCota(page);
});
