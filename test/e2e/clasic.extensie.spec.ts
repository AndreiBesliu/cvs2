import { test, expect, type Page } from '@playwright/test';
import { impacheteaza } from '../../scripts/impacheteaza-extensie.ts';

/**
 * Clasicul cu fereastra unei extensii deschisă (felia 28.2↑-33, recenzia lui -32): fereastra stă sub bara de meniuri, ca
 * Mașina și Imprimanta, deci meniurile rămân ale aplicației (regula din -3); filele foilor nu stau peste capătul ei (-32).
 * Extensia e cea de probă, `extensii/salut`, instalată din fișier.
 */

const SALUT = impacheteaza('extensii/salut').octeti;

test.use({ locale: 'ro-RO' });

async function cuClasic(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('cncvs2.aranjament', '{"v":1,"aranjament":"clasic","densitate":"normala"}');
    localStorage.setItem('cncvs2.limba', 'ro');
  });
}

const file = (page: Page) => page.getByTestId('file-foi');
const bara = (page: Page) => page.locator('[data-loc="meniuri"] [role="menubar"]');

test('cu o extensie deschisă, bara de meniuri rămâne deasupra ferestrei și primește clicul; filele foilor nu stau peste ea', async ({ page }) => {
  await cuClasic(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(bara(page)).toBeVisible();
  await expect(file(page).getByRole('tab')).toHaveCount(1);
  const loc = await page.locator('#loc-foi').boundingBox();
  const t0 = await file(page).getByRole('tab').first().boundingBox();
  if (!loc || !t0) throw new Error('locul filelor n-are cutie');

  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'salut-1.0.0.zip', mimeType: 'application/zip', buffer: Buffer.from(SALUT) });
  await page.locator('[data-extensii="instaleaza"]').click();
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="salut"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit');
  const fereastra = page.locator('.fereastra-extensie');
  await expect(fereastra).toBeVisible();

  // Fereastra începe sub bara de meniuri; mijlocul fiecărui titlu de meniu e al barei, nu al ferestrei.
  const b = await bara(page).boundingBox();
  const f = await fereastra.boundingBox();
  if (!b || !f) throw new Error('bara sau fereastra n-are cutie');
  expect(f.y).toBeGreaterThanOrEqual(b.y + b.height - 1);
  const titluri = bara(page).locator('[data-meniu]');
  expect(await titluri.count()).toBeGreaterThan(3);
  for (const c of await titluri.all()) {
    const r = await c.boundingBox();
    if (!r) throw new Error('un titlu n-are cutie');
    const al = await page.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest('[data-loc="meniuri"]')), { x: r.x + r.width / 2, y: r.y + r.height / 2 });
    expect(al).toBe(true);
  }
  // Un meniu se deschide peste extensie.
  await titluri.first().click();
  await expect(page.locator('.meniu-clasic[role="menu"]').first()).toBeVisible();
  await page.keyboard.press('Escape');

  // Filele foilor nu se văd; unde stăteau, e fereastra.
  await expect(file(page)).toBeHidden();
  const sus = (x: number, y: number) => page.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest('.fereastra-extensie')), { x, y });
  expect(await sus(t0.x + t0.width / 2, t0.y + t0.height / 2)).toBe(true);
  expect(await sus(loc.x + loc.width - 20, loc.y + loc.height / 2)).toBe(true);
});
