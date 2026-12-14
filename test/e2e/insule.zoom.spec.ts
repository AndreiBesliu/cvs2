import { test, expect, type Locator, type Page } from '@playwright/test';
import { vedere } from './ajutor-panza.ts';

/**
 * Insula zoomului din Insule (ADR 0250, felia 28.5↑; răspunsul owner-ului din 14.12, „Da la amândouă”): aceleași trei
 * butoane ca în Atelier (+, − și „Arată toată foaia”), mai mici, în colțul din dreapta-jos al planșei. „Arată toată foaia”
 * trece din bara de jos acolo: o singură dată pe pagină. Nimic nu iese din zona liberă și nimic nu-l acoperă, la 1280 și la
 * 1024 px, cu fontul lat, în ambele limbi, și pe telefon.
 */
test.use({ locale: 'ro-RO' });

const zoom = (page: Page): Locator => page.locator('.pe-panza [data-grup="zoom"]');

async function cutie(l: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const c = await l.boundingBox();
  if (c === null) throw new Error('fără cutie');
  return c;
}

async function seNimereste(l: Locator): Promise<boolean> {
  return l.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const sus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return sus !== null && (sus === e || e.contains(sus));
  });
}

async function deschide(page: Page, latime: number, inaltime: number, en = false): Promise<void> {
  await page.setViewportSize({ width: latime, height: inaltime });
  if (en) await page.addInitScript(() => { localStorage.setItem('cncvs2.limba', 'en'); });
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  });
  await page.goto('/');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', 'modern');
  await expect(zoom(page)).toBeVisible();
}

async function asezareBuna(page: Page, latime: number): Promise<void> {
  const zona = await cutie(page.locator('.zona-libera'));
  const z = await cutie(zoom(page));
  expect(z.x).toBeGreaterThanOrEqual(zona.x - 0.5);
  expect(z.y).toBeGreaterThanOrEqual(zona.y - 0.5);
  expect(z.x + z.width).toBeLessThanOrEqual(zona.x + zona.width + 0.5);
  expect(z.y + z.height).toBeLessThanOrEqual(zona.y + zona.height + 0.5);
  // În colțul din dreapta-jos: mai aproape de marginea dreaptă și de cea de jos decât de cele opuse.
  expect(zona.x + zona.width - (z.x + z.width)).toBeLessThan(z.x - zona.x);
  expect(zona.y + zona.height - (z.y + z.height)).toBeLessThan(z.y - zona.y);
  for (const b of await zoom(page).locator('button').all()) {
    expect(await seNimereste(b)).toBe(true);
    // Mai mici decât în Atelier (56 px), doar cu iconița (numele, în sfat): înguste și „Arată toată foaia”.
    expect((await cutie(b)).height).toBeLessThan(55);
    expect((await cutie(b)).width).toBeLessThan(60);
  }
  // Un rând compact: cât un buton în înălțime.
  expect(z.height).toBeLessThan(55);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(latime);
}

for (const [latime, inaltime, en] of [[1280, 720, false], [1280, 720, true], [1024, 768, false], [1024, 768, true]] as const) {
  test(`Insule, ${latime} px${en ? ', engleză' : ''}, fontul lat: +, − și „Arată toată foaia” în colțul din dreapta-jos al planșei`, async ({ page }) => {
    await deschide(page, latime, inaltime, en);
    await expect(zoom(page).locator('[data-actiune="vedere.mareste"]')).toHaveAccessibleName(en ? 'Zoom in' : 'Mărește');
    await expect(zoom(page).locator('[data-actiune="vedere.micsoreaza"]')).toHaveAccessibleName(en ? 'Zoom out' : 'Micșorează');
    await expect(zoom(page).locator('[data-actiune="vedere.potriveste"] .eticheta')).toHaveText(en ? 'Show the whole sheet' : 'Arată toată foaia');
    // Din bara de jos a trecut pe planșă: o singură dată pe pagină.
    await expect(page.locator('[data-actiune="vedere.potriveste"]')).toHaveCount(1);
    await asezareBuna(page, latime);
  });
}

test('Insule: + mărește cu un pas, „Arată toată foaia” pune foaia la loc; Lipire și Grilă rămân în bara de sus', async ({ page }) => {
  await deschide(page, 1280, 720);
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await expect(page.locator('.nume-ajutor')).toHaveCount(0);
  const v0 = await vedere(page);
  await zoom(page).locator('[data-actiune="vedere.mareste"]').click();
  await expect.poll(async () => (await vedere(page)).scara).toBeCloseTo(v0.scara * 1.25, 6);
  await zoom(page).locator('[data-actiune="vedere.potriveste"]').click();
  await expect.poll(async () => (await vedere(page)).scara).toBeCloseTo(v0.scara, 6);
});

for (const latime of [390, 320]) {
  test(`Insule pe telefon, ${latime} px: zoomul stă în planșă, pe un rând, nimerit`, async ({ page }) => {
    await deschide(page, latime, 780);
    const z = await cutie(zoom(page));
    const butoane = await zoom(page).locator('button').all();
    const y = await Promise.all(butoane.map(async (b) => (await cutie(b)).y));
    expect(Math.max(...y) - Math.min(...y)).toBeLessThan(2);
    expect(z.x + z.width).toBeLessThanOrEqual(latime);
    await asezareBuna(page, latime);
  });
}

