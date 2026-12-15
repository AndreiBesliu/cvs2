import { test, expect, type Page } from '@playwright/test';
import { ecran, vedere } from './ajutor-panza.ts';

/**
 * Comutatorul Ghidaje (ADR 0250, felia 28.1↑t; răspunsul owner-ului din 14.12, „Da la amândouă”), în Edge: lângă Lipire și
 * Grilă, ascunde ghidajele doar pe ecran (și nu se mai lipește nimic de ele); documentul le păstrează. Apare doar cât foaia
 * are ghidaje (altfel n-ar avea ce ascunde). Alegerea se ține în browser, pe proiect, deci rămâne după reîncărcare. Un
 * ghidaj nou tras din riglă le arată din nou. Bara de sus încape tot pe un rând la 1280 px cu fontul lat, iar în Atelier
 * comutatorul stă pe planșă, cu numele.
 */
test.use({ locale: 'ro-RO' });

const rigle = (page: Page) => page.getByTestId('rigle');
const comutator = (page: Page) => page.locator('[data-editare="ghidaje"]');

async function trageEcran(page: Page, a: { x: number; y: number }, b: { x: number; y: number }): Promise<void> {
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.mouse.up();
}

async function ghidajNou(page: Page, y: number): Promise<void> {
  const b = await page.getByTestId('rigla-sus').boundingBox();
  if (!b) throw new Error('rigla de sus n-are cutie');
  const la = await ecran(page, await vedere(page));
  await trageEcran(page, { x: b.x + b.width / 2, y: b.y + b.height / 2 }, { x: b.x + b.width / 2, y: la(0, y).y });
}

/** Câte ghidaje are prima foaie în ultima versiune salvată. */
async function ghidajeSalvate(page: Page): Promise<number> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const v = await new Promise<unknown>((ok, eroare) => {
      const r = db.transaction('versiuni').objectStore('versiuni').openCursor(null, 'prev');
      r.onsuccess = () => { ok(r.result?.value ?? null); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    if (typeof v !== 'string') return -1;
    return (JSON.parse(v) as { foi?: Array<{ ghidaje?: unknown[] }> }).foi?.[0]?.ghidaje?.length ?? 0;
  });
}

test('Ghidaje: le ascunde doar pe ecran, ținut după reîncărcare; un ghidaj nou le arată din nou', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-editare="lipire"]')).toBeVisible();
  await expect(comutator(page)).toHaveCount(0);
  await ghidajNou(page, 150);
  await expect(comutator(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(rigle(page)).toHaveAttribute('data-ghidaje', '1');
  await expect.poll(() => ghidajeSalvate(page)).toBe(1);

  await comutator(page).click();
  await expect(comutator(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(rigle(page)).toHaveAttribute('data-ghidaje', '0');
  await expect(page.locator('[data-ghidaj]')).toHaveCount(0);
  // Documentul nu se schimbă: nicio acțiune în zona mesajelor, ghidajul rămâne salvat.
  await expect(page.getByTestId('mesaj-unealta')).toHaveCount(0);
  expect(await ghidajeSalvate(page)).toBe(1);

  await page.reload();
  await expect(comutator(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(rigle(page)).toHaveAttribute('data-ghidaje', '0');

  // Un ghidaj nou tras din riglă: se văd amândouă.
  await ghidajNou(page, 100);
  await expect(comutator(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(rigle(page)).toHaveAttribute('data-ghidaje', '2');
  await expect.poll(() => ghidajeSalvate(page)).toBe(2);

  await comutator(page).click();
  await comutator(page).click();
  await expect(rigle(page)).toHaveAttribute('data-ghidaje', '2');
});

for (const en of [false, true]) {
  test(`bara de sus încape pe un rând la 1280 px, cu fontul lat și cu Ghidaje${en ? ' (engleză)' : ''}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    if (en) await page.addInitScript(() => { localStorage.setItem('cncvs2.limba', 'en'); });
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
    });
    await page.goto('/');
    await ghidajNou(page, 150);
    await expect(comutator(page)).toBeVisible();
    const bara = await page.locator('.insula.bara').first().boundingBox();
    expect(bara).not.toBeNull();
    expect(bara!.height).toBeLessThan(60);
    expect(bara!.x + bara!.width).toBeLessThanOrEqual(1280);
  });
}

test('Atelier, 1024 px: Ghidaje stă pe planșă lângă Lipire și Grilă, cu numele', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.addInitScript(() => { localStorage.setItem('cncvs2.aranjament', '{"v":1,"aranjament":"atelier","densitate":"normala"}'); });
  await page.goto('/');
  await expect(page.locator('[data-editare="lipire"]')).toBeVisible();
  await ghidajNou(page, 150);
  await expect(comutator(page)).toBeVisible();
  await expect(comutator(page)).toContainText('Ghidaje');
  const g = await comutator(page).boundingBox();
  const l = await page.locator('[data-editare="lipire"]').boundingBox();
  expect(g && l).toBeTruthy();
  expect(Math.abs(g!.y - l!.y)).toBeLessThan(80);
});

test('lipirea: un dreptunghi tras lângă un ghidaj arătat se lipește de el; lângă unul ascuns, nu', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-editare="lipire"]')).toHaveAttribute('aria-pressed', 'true');
  await ghidajNou(page, 150);
  await expect(rigle(page)).toHaveAttribute('data-ghidaje', '1');
  const la = await ecran(page, await vedere(page));
  const randuri = page.getByTestId('lista-vectori').locator('button[data-instanta]');
  const deseneaza = async (): Promise<void> => {
    await page.locator('[data-unealta="dreptunghi"]').click();
    await trageEcran(page, la(20, 20), la(60, 151.5));
  };
  await deseneaza();
  await expect(randuri.last()).toContainText('× 130,00');
  // Primul dreptunghi pleacă (marginea lui de sus, la y = 150, ar fi și ea o țintă a lipirii).
  await page.keyboard.press('Control+z');
  await expect(randuri).toHaveCount(0);
  await comutator(page).click();
  await expect(rigle(page)).toHaveAttribute('data-ghidaje', '0');
  await deseneaza();
  await expect(randuri).toHaveCount(1);
  await expect(randuri.last()).not.toContainText('× 130,00');
});

test('lipirea la mutare: dreptunghiul mutat lângă un ghidaj arătat se lipește de el; lângă unul ascuns, nu', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-editare="lipire"]')).toHaveAttribute('aria-pressed', 'true');
  const la = await ecran(page, await vedere(page));
  const randuri = page.getByTestId('lista-vectori').locator('button[data-instanta]');
  await page.locator('[data-unealta="dreptunghi"]').click();
  await trageEcran(page, la(20, 20), la(60, 60));
  await expect(randuri).toHaveCount(1);
  await ghidajNou(page, 150);
  await expect(rigle(page)).toHaveAttribute('data-ghidaje', '1');
  await page.locator('[data-unealta="selectie"]').click();
  // Mutat cu 91,5 mm în sus: marginea de sus ajunge la 151,5, lângă ghidaj.
  const muta = async (): Promise<void> => { await trageEcran(page, la(40, 40), la(40, 131.5)); };
  await muta();
  await expect(randuri.first()).toContainText('Y 110,00');
  await page.keyboard.press('Control+z');
  await expect(randuri.first()).toContainText('Y 20,00');
  await comutator(page).click();
  await expect(rigle(page)).toHaveAttribute('data-ghidaje', '0');
  await muta();
  await expect(randuri.first()).not.toContainText('Y 20,00');
  await expect(randuri.first()).not.toContainText('Y 110,00');
});
