/**
 * Clasicul, felia 28.2↑-4 (ADR 0254 §2, întrebarea 5, a): bara de stare și alegerea din Aspectul. Clasicul se alege din
 * fereastra Aspectul și rămâne după reîncărcare; bara de stare are Lipire, Grilă (și Ghidaje, cât foaia are ghidaje) cu numele,
 * pasul grilei, cursorul și zoomul ca listă, la înălțimea ei din schelet; bara de jos păstrează starea aplicației.
 */
import { test, expect, type Page } from '@playwright/test';
import { deschideMeniulContului } from './ajutor-panza.ts';

const CHEIE = 'cncvs2.aranjament';

test.use({ locale: 'ro-RO' });

async function cuClasic(page: Page, lat = false, limba: 'ro' | 'en' = 'ro'): Promise<void> {
  await page.addInitScript(([cheie, l, fl]) => {
    localStorage.setItem(cheie, '{"v":1,"aranjament":"clasic","densitate":"normala"}');
    localStorage.setItem('cncvs2.limba', l);
    if (fl) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  }, [CHEIE, limba, lat] as const);
}

test('Clasicul se alege din Aspectul, rămâne după reîncărcare, iar Lipire și Grilă trec din bara de sus în bara de stare', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  const meniu = await deschideMeniulContului(page);
  await meniu.locator('[data-meniu-cont="aspect"]').click();
  const f = page.getByRole('dialog', { name: 'Aspectul interfeței' });
  // Alegerea se aplică după ce sosește bucata Clasicului: întâi clicul, apoi radio-ul ales.
  await f.getByRole('radio', { name: 'Clasic', exact: true }).click();
  await expect(f.getByRole('radio', { name: 'Clasic', exact: true })).toBeChecked();
  // Se aplică pe loc: bara de meniuri și bara de stare apar, Lipire stă în bara de stare, nu lângă uneltele de desen.
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', 'clasic');
  const stare = page.locator('[data-loc="stare"]');
  await expect(stare.locator('[data-editare="lipire"]')).toBeVisible();
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toHaveCount(0);
  await f.getByRole('button', { name: 'Păstrează' }).click();
  await expect(f).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', 'clasic');
  await expect(stare.locator('[data-editare="lipire"]')).toBeVisible();
  expect(await page.evaluate((k) => localStorage.getItem(k), CHEIE)).toContain('"clasic"');
});

test('bara de stare: comutatoarele cu numele, pasul grilei, cursorul și zoomul ca listă, la înălțimea ei; jos rămâne starea', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await cuClasic(page);
  await page.goto('/');
  const stare = page.locator('[data-loc="stare"]');
  await expect(stare.locator('[data-editare="lipire"]')).toHaveText('Lipire');
  await expect(stare.locator('[data-editare="grila"]')).toHaveText('Grilă');
  // Zoomul ca listă la capăt, în locul cipului; vederea nu mai e în bara de jos.
  const zoom = stare.locator('[data-clasic="zoom"]');
  await expect(zoom).toBeVisible();
  await expect(stare.locator('[data-testid="zoom"]')).toBeHidden();
  await expect(page.locator('footer.jos [data-testid="zoom"], footer.jos [data-testid="cursor"]')).toHaveCount(0);
  await expect(page.locator('footer.jos [data-testid="jurnal"]')).toBeVisible();
  // Grila pornită din bara de stare: pasul ei apare alături, iar bara nu-și schimbă înălțimea.
  await stare.locator('[data-editare="grila"]').click();
  await expect(stare.locator('[data-editare="grila"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(stare.locator('[data-editare="pas-grila"]')).toHaveValue('10');
  expect((await stare.boundingBox())?.height).toBe(28);
  // Zoomul: o treaptă aleasă e zoomul de după; „Toată foaia” îl potrivește din nou.
  const inainte = await zoom.inputValue();
  await zoom.selectOption('200');
  await expect(zoom).toHaveValue('200');
  await zoom.selectOption('foaia');
  await expect(zoom).toHaveValue(inainte);
  // Lipire comutată din bara de stare e aceeași stare ca în paletă (o singură acțiune a registrului).
  const lipire = stare.locator('[data-editare="lipire"]');
  const era = await lipire.getAttribute('aria-pressed');
  await lipire.click();
  await expect(lipire).toHaveAttribute('aria-pressed', era === 'true' ? 'false' : 'true');
});

test('la 1024 px, cu fontul lat și în engleză, bara de stare încape pe rândul ei', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await cuClasic(page, true, 'en');
  await page.goto('/');
  const stare = page.locator('[data-loc="stare"]');
  await expect(stare.locator('[data-editare="lipire"]')).toHaveText('Snap');
  await stare.locator('[data-editare="grila"]').click();
  await expect(stare.locator('[data-clasic="zoom"]')).toBeVisible();
  const rand = await stare.boundingBox();
  if (!rand) throw new Error('fără bara de stare');
  expect(rand.height).toBe(28);
  const cutii = await stare.locator('button:visible, input:visible, select:visible').evaluateAll((es) => es.map((e) => {
    const r = e.getBoundingClientRect();
    return { y: r.y, b: r.bottom, d: r.right };
  }));
  expect(cutii.length).toBeGreaterThan(3);
  for (const c of cutii) {
    expect(c.y).toBeGreaterThanOrEqual(rand.y);
    expect(c.b).toBeLessThanOrEqual(rand.y + rand.height + 0.5);
    expect(c.d).toBeLessThanOrEqual(1024);
  }
});
