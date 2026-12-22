/**
 * Felia 28.2↑-39 (cererea owner-ului din 22.12, cu o captură a Insulelor la ~1000 px: „astea 3 ar trebui sa stea
 * impreuna”): în Insule, peste telefon, „Arată traseul” stă în extensia barei de sus, între „Verifică vectorii” și „3D”, iar
 * grupurile lor sunt lipite, fără linie despărțitoare. Bara de jos nu-l mai are. Pe telefon, în Atelier și în Clasic, rămâne
 * unde era. Tasta T îl comută ca înainte.
 */
import { test, expect, type Page } from '@playwright/test';

test.use({ locale: 'ro-RO' });

async function cuAranjament(page: Page, aranjament: 'modern' | 'atelier' | 'clasic'): Promise<void> {
  await page.addInitScript((a) => {
    localStorage.setItem('cncvs2.aranjament', `{"v":1,"aranjament":"${a}","densitate":"normala"}`);
    localStorage.setItem('cncvs2.limba', 'ro');
  }, aranjament);
}

const traseu = (page: Page) => page.locator('[data-actiune="vedere.traseu"]');

for (const latime of [1280, 1000]) {
  test(`în Insule (${latime} px), Verifică, Arată traseul și 3D stau împreună, în extensia barei`, async ({ page }) => {
    await cuAranjament(page, 'modern');
    await page.setViewportSize({ width: latime, height: 720 });
    await page.goto('/');
    await expect(page.locator('[data-editare="vedere-3d"]')).toBeVisible();
    await expect(traseu(page)).toHaveCount(1);
    await expect(page.locator('#loc-extensie [data-actiune="vedere.traseu"]')).toBeVisible();
    const [v, tr, d3] = await Promise.all([page.locator('[data-editare="verificare"]').boundingBox(), traseu(page).boundingBox(),
      page.locator('[data-editare="vedere-3d"]').boundingBox()]);
    // În ordine, pe același rând.
    expect(v!.x).toBeLessThan(tr!.x);
    expect(tr!.x).toBeLessThan(d3!.x);
    for (const b of [tr!, d3!]) expect(Math.abs((b.y + b.height / 2) - (v!.y + v!.height / 2))).toBeLessThanOrEqual(2);
    // Grupurile Verifică și vederea sunt lipite: fără linie despărțitoare și fără gol între ele.
    const ver = page.locator('#loc-extensie .grup-extensie[data-categorie="verificare"]');
    const ved = page.locator('#loc-extensie .grup-extensie[data-categorie="vedere"]');
    const [a, b] = [(await ver.boundingBox())!, (await ved.boundingBox())!];
    expect(Math.abs(b.x - (a.x + a.width))).toBeLessThanOrEqual(1);
    expect(await ver.evaluate((e) => e.nextElementSibling === e.parentElement?.querySelector('[data-categorie="vedere"]'))).toBe(true);
    // Bara de jos nu-l mai are; butonul și tasta T comută traseul.
    await expect(page.locator('.jos [data-actiune="vedere.traseu"]')).toHaveCount(0);
    await traseu(page).click();
    await expect(traseu(page)).toHaveAttribute('aria-pressed', 'true');
    // Cât se calculează, încă o apăsare pornește calculul din nou (ADR 0038 §2); pe foaia goală, calculul se termină cu un refuz.
    await expect(page.getByTestId('traseu-stare')).not.toHaveAttribute('data-stare', 'traseu.calcul');
    await page.keyboard.press('t');
    await expect(traseu(page)).toHaveAttribute('aria-pressed', 'false');
  });
}

test('pe telefon, „Arată traseul” rămâne în bara de jos', async ({ page }) => {
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await expect(page.locator('.jos [data-actiune="vedere.traseu"]')).toHaveCount(1);
  await expect(page.locator('#loc-extensie [data-actiune="vedere.traseu"]')).toHaveCount(0);
});

test('în Atelier, „Arată traseul” rămâne în bara de jos', async ({ page }) => {
  await cuAranjament(page, 'atelier');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.locator('[data-editare="vedere-3d"]')).toBeVisible();
  await expect(page.locator('.jos [data-actiune="vedere.traseu"]')).toHaveCount(1);
  await expect(page.locator('#loc-extensie [data-actiune="vedere.traseu"]')).toHaveCount(0);
});

test('în Clasic, „Arată traseul” rămâne în bara de stare', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.locator('[data-editare="vedere-3d"]')).toBeVisible();
  await expect(page.locator('#loc-stare [data-actiune="vedere.traseu"]')).toHaveCount(1);
  await expect(page.locator('#loc-extensie [data-actiune="vedere.traseu"]')).toHaveCount(0);
});
