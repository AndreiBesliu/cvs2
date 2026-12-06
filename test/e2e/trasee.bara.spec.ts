import { test, expect, type Page } from '@playwright/test';
import { adauga, alfaTraseu, ecran, vedere } from './ajutor-panza.ts';

/**
 * Bara traseului (ADR 0183 §1, §3, felia 10.5↑b), în Edge: cu „Arată traseul”, un clic pe linia traseului (la 3 mm de
 * contur, deci departe de el) alege piesa; sub bara selecției apare bara traseului, cu nota sensului; „Rotește 90°” schimbă
 * piesa, iar traseul se calculează din nou, rotit; „Unește cu freza lui” spune de ce nu are ce uni.
 * Pe foaie: dreptunghiul 100 × 60 din (20, 20), profilat pe exterior cu Ø6: traseul la x 17 / 123 și y 17 / 83.
 */
test.use({ locale: 'ro-RO' });

const alese = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]');
const strat = (page: Page) => page.getByTestId('strat-traseu');
const bara = (page: Page) => page.getByTestId('bara-traseu');

async function clic(page: Page, x: number, y: number): Promise<void> {
  const la = await ecran(page, await vedere(page));
  const p = la(x, y);
  await page.mouse.click(p.x, p.y);
}

async function arataTraseul(page: Page): Promise<void> {
  await page.locator('[data-actiune="vedere.traseu"]').click();
  await expect(strat(page)).toHaveAttribute('data-varfuri', /^[1-9]/);
  await expect(strat(page)).toHaveAttribute('data-stins', 'false');
}

test('un clic pe traseu alege piesa lui; fără traseu, același clic nu alege nimic', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.keyboard.press('Escape');
  await clic(page, 300, 150);
  await expect(alese(page)).toHaveCount(0);
  // La 3 mm sub latura de jos: nici conturul, nici înăuntru; fără traseu, nimic.
  await clic(page, 70, 17);
  await expect(alese(page)).toHaveCount(0);
  await arataTraseul(page);
  await clic(page, 70, 17);
  await expect(alese(page)).toHaveCount(1);
  await expect(bara(page)).toBeVisible();
  await expect(page.getByTestId('bara-traseu-sens')).toHaveText('Oglindirea păstrează sensul de tăiere: urcarea rămâne urcare.');
  for (const b of ['muta', 'roteste', 'oglindeste-orizontal', 'oglindeste-vertical', 'copiaza', 'uneste']) {
    await expect(bara(page).locator(`[data-traseu="${b}"]`)).toBeEnabled();
  }
  // Un clic pe gol golește selecția, iar bara pleacă odată cu ea.
  await clic(page, 300, 150);
  await expect(alese(page)).toHaveCount(0);
  await expect(bara(page)).toHaveCount(0);
});

test('„Rotește 90°” din bara traseului: traseul se calculează din nou, rotit în jurul centrului', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await arataTraseul(page);
  await page.keyboard.press('Escape');
  await clic(page, 70, 17);
  await expect(alese(page)).toHaveCount(1);
  expect(await alfaTraseu(page, 17, 50)).toBeGreaterThan(0);
  await bara(page).locator('[data-traseu="roteste"]').click();
  // Rotit în jurul centrului (70, 50): 60 × 100, de la x 40 la 100; traseul pe stânga la x 37, iar cel vechi (x 17) pleacă.
  await expect(strat(page)).toHaveAttribute('data-stins', 'false');
  await expect.poll(() => alfaTraseu(page, 37, 50)).toBeGreaterThan(0);
  await expect.poll(() => alfaTraseu(page, 17, 50)).toBe(0);
});

test('„Unește cu freza lui” pe singura piesă: bara spune că nicio altă tăietură nu folosește freza ei', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await arataTraseul(page);
  await page.keyboard.press('Escape');
  await clic(page, 70, 17);
  await bara(page).locator('[data-traseu="uneste"]').click();
  await expect(page.getByTestId('bara-traseu-mesaj')).toHaveText('Nicio altă tăietură a foii nu folosește freza ei.');
});

test('„Mută” pune unealta Transformare; „Copiază…” deschide panoul de copiere', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await arataTraseul(page);
  await page.keyboard.press('Escape');
  await clic(page, 70, 17);
  await bara(page).locator('[data-traseu="muta"]').click();
  await expect(bara(page).locator('[data-traseu="muta"]')).toHaveAttribute('aria-pressed', 'true');
  await bara(page).locator('[data-traseu="copiaza"]').click();
  await expect(page.locator('#panou-retea')).toBeVisible();
});

/**
 * Cu fontul lat (Verdana aici, DejaVu Sans pe Linux), pe ecranele de laptop: fiecare buton al barei traseului e întreg în
 * fereastră și nimic nu-l acoperă (bara de jos, alte bare): punctul din mijlocul lui e chiar el. Pe telefon nu se desenează
 * (ADR 0250 §7): acolo lista acoperă pânza, cu tot cu bara selecției.
 */
for (const [latime, inaltime] of [[1280, 720], [1024, 768]] as const) {
  test(`bara traseului încape și nu e acoperită, cu fontul lat, la ${latime} × ${inaltime}`, async ({ page }) => {
    await page.setViewportSize({ width: latime, height: inaltime });
    await page.goto('/');
    await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
    await adauga(page, 'dreptunghi');
    await arataTraseul(page);
    await page.keyboard.press('Escape');
    await clic(page, 70, 17);
    await expect(alese(page)).toHaveCount(1);
    const butoane = bara(page).locator('button[data-traseu]');
    await expect(butoane).toHaveCount(6);
    // Bara apare după 0,3 s (CSS `apare`), apoi locul ei se măsoară o dată.
    await expect(bara(page)).toBeVisible();
    await page.waitForTimeout(500);
    for (let i = 0; i < 6; i++) {
      const b = butoane.nth(i);
      const r = await b.boundingBox();
      expect(r, `butonul ${i}`).not.toBeNull();
      if (!r) continue;
      expect(r.x, `butonul ${i}, stânga`).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width, `butonul ${i}, dreapta`).toBeLessThanOrEqual(latime);
      expect(r.y + r.height, `butonul ${i}, jos`).toBeLessThanOrEqual(inaltime);
      const sus = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[data-traseu]')?.getAttribute('data-traseu') ?? null,
        [r.x + r.width / 2, r.y + r.height / 2] as const);
      expect(sus, `butonul ${i}, neacoperit`).toBe(await b.getAttribute('data-traseu'));
    }
  });
}
