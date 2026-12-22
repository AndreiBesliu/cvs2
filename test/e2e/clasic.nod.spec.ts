/**
 * Clasicul, felia 28.2↑-34 (ADR 0254 §2): nodul ales al unealtei Noduri, în grila proprietăților. X și Y ale nodului, în
 * coordonatele foii; mânerele lui, unde are; „Scoate nodul”, ca Delete. O valoare scrisă mută nodul într-un pas de anulare.
 * În Insule (și pe telefon, unde Clasicul e Insulele), panoul rămâne cum era: nodul se editează doar pe pânză.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

type P = { readonly x: number; readonly y: number };

async function cuAranjament(page: Page, aranjament: 'clasic' | 'modern', lat = false, limba: 'ro' | 'en' = 'ro'): Promise<void> {
  await page.addInitScript(([a, l, fl]) => {
    localStorage.setItem('cncvs2.aranjament', `{"v":1,"aranjament":"${a}","densitate":"normala"}`);
    localStorage.setItem('cncvs2.limba', l);
    if (fl) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  }, [aranjament, limba, lat] as const);
}

const noduri = (page: Page) => page.getByTestId('noduri');
const sectiune = (page: Page) => page.locator('.proprietati [data-testid="prop-nod"]');
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function clic(page: Page, p: P): Promise<void> {
  const q = (await ecran(page, await vedere(page)))(p.x, p.y);
  await page.mouse.click(q.x, q.y);
}

/** Dreptunghiul 100 × 60 din (20, 20), fără lipire, cu unealta Noduri și colțul (120, 80) ales. */
async function colt(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await page.locator('[data-editare="lipire"]').click();
  await page.locator('[data-unealta="noduri"]').click();
  await expect(noduri(page)).toHaveAttribute('data-noduri', '4');
  await clic(page, { x: 120, y: 80 });
  await expect(noduri(page)).toHaveAttribute('data-ales', /\d/);
}

async function scrie(page: Page, camp: string, valoare: string): Promise<void> {
  const c = sectiune(page).locator(`[data-camp="${camp}"]`);
  await c.fill(valoare);
  await c.press('Enter');
}

test('în Clasic, nodul ales stă în grilă: X și Y în coordonatele foii; scris, nodul se mută într-un pas de anulare', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await colt(page);
  await expect(sectiune(page)).toBeVisible();
  await expect(sectiune(page).locator('h3')).toHaveText('Nodul ales');
  await expect(sectiune(page).locator('[data-camp="nod-x"]')).toHaveValue('120');
  await expect(sectiune(page).locator('[data-camp="nod-y"]')).toHaveValue('80');
  // Un colț de dreptunghi n-are mânere.
  await expect(sectiune(page).locator('[data-camp^="maner-"]')).toHaveCount(0);
  // Rândurile sunt ale grilei: eticheta și valoarea pe același rând.
  for (const r of await sectiune(page).locator('.prop-rand').all()) {
    const [dt, dd] = [await r.locator('dt').boundingBox(), await r.locator('dd').boundingBox()];
    expect(Math.abs(dt!.y - dd!.y)).toBeLessThanOrEqual(3);
  }
  await scrie(page, 'nod-x', '140');
  await expect(randuri(page).first()).toContainText('cale 120,00 × 60,00');
  await expect(sectiune(page).locator('[data-camp="nod-x"]')).toHaveValue('140');
  await expect(noduri(page)).toHaveAttribute('data-noduri', '4');
  await scrie(page, 'nod-y', '90');
  await expect(randuri(page).first()).toContainText('cale 120,00 × 70,00');
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page).first()).toContainText('cale 120,00 × 60,00');
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page).first()).toContainText('dreptunghi 100,00 × 60,00');
});

test('„Scoate nodul” face ce face Delete: nodul pleacă, forma rămâne; refuzul se spune în zona „mesaj”', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await colt(page);
  await sectiune(page).locator('[data-buton="scoate-nod"]').click();
  await expect(noduri(page)).toHaveAttribute('data-noduri', '3');
  await expect(randuri(page)).toHaveCount(1);
  await expect(sectiune(page)).toHaveCount(0);
  // Un triunghi: o cale închisă nu mai pierde un nod.
  await clic(page, { x: 20, y: 20 });
  await sectiune(page).locator('[data-buton="scoate-nod"]').click();
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toHaveText('Forma are prea puține noduri ca să mai scoți unul.');
  await expect(noduri(page)).toHaveAttribute('data-noduri', '3');
});

test('un nod cu curbă își arată mânerele; un mâner scris se mută, iar nodul rămâne', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await colt(page);
  await page.locator('[data-editare="nod-ambele"]').click();
  await expect(noduri(page)).toHaveAttribute('data-tip', 'ambele');
  for (const c of ['maner-inapoi-x', 'maner-inapoi-y', 'maner-inainte-x', 'maner-inainte-y']) {
    await expect(sectiune(page).locator(`[data-camp="${c}"]`)).toBeVisible();
  }
  const inainte = sectiune(page).locator('[data-camp="maner-inainte-x"]');
  const vechi = Number((await inainte.inputValue()).replace(',', '.'));
  const nou = String(Math.round(vechi) + 7);
  await scrie(page, 'maner-inainte-x', nou);
  await expect(inainte).toHaveValue(nou);
  await expect(sectiune(page).locator('[data-camp="nod-x"]')).toHaveValue('120');
  await expect(sectiune(page).locator('[data-camp="nod-y"]')).toHaveValue('80');
});

async function trage(page: Page, a: P, b: P): Promise<void> {
  const la = await ecran(page, await vedere(page));
  const [x, y] = [la(a.x, a.y), la(b.x, b.y)];
  await page.mouse.move(x.x, x.y);
  await page.mouse.down();
  await page.mouse.move(y.x, y.y, { steps: 6 });
  await page.mouse.up();
}

// Recenzia lui 28.2↑-34 (51028113664): unealta își ascultă apăsarea înaintea câmpului, deci ținea calea dinaintea valorii
// scrise, iar eliberarea scria peste ea.
test('o valoare scrisă și neconfirmată rămâne când tragi alt nod al aceleiași căi', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await colt(page);
  await sectiune(page).locator('[data-camp="nod-x"]').fill('140');
  await trage(page, { x: 20, y: 20 }, { x: 10, y: 10 });
  // Colțul (120, 80) e la X 140, iar (20, 20) a ajuns în (10, 10): cutia 130 × 70.
  await expect(randuri(page).first()).toContainText('cale 130,00 × 70,00');
});

test('o valoare refuzată de document rămâne în câmp, cu motivul; forma nu se schimbă', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await colt(page);
  await scrie(page, 'nod-x', '20000000');
  await expect(sectiune(page).locator('[data-motiv="nod-x"]')).toBeVisible();
  await expect(sectiune(page).locator('[data-camp="nod-x"]')).toHaveValue('20000000');
  await expect(randuri(page).first()).toContainText('dreptunghi 100,00 × 60,00');
});

test('cât tragi un mâner de pe arc, grila arată tot nodul ales; după, același nod, din calea cu curbe', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await page.locator('[data-editare="lipire"]').click();
  await adauga(page, 'cerc');
  await page.locator('[data-unealta="noduri"]').click();
  // Nodul din stânga: pe calea cu curbe are alt indice decât pe cerc.
  await clic(page, { x: 55, y: 50 });
  await expect(sectiune(page).locator('[data-camp="nod-x"]')).toHaveValue('55');
  const maner = (await noduri(page).locator('circle[data-maner="inainte"]').boundingBox())!;
  const spre = (await ecran(page, await vedere(page)))(45, 35);
  await page.mouse.move(maner.x + maner.width / 2, maner.y + maner.height / 2);
  await page.mouse.down();
  await page.mouse.move(spre.x, spre.y, { steps: 6 });
  await expect(sectiune(page).locator('[data-camp="nod-x"]')).toHaveValue('55');
  await expect(sectiune(page).locator('[data-camp="nod-y"]')).toHaveValue('50');
  await page.mouse.up();
  await expect(noduri(page)).toHaveAttribute('data-noduri', '6');
  await expect(sectiune(page).locator('[data-camp="nod-x"]')).toHaveValue('55');
  await expect(sectiune(page).locator('[data-camp="nod-y"]')).toHaveValue('50');
});

// Felia 28.2↑-40 (recenzia 51057399355): pe calea cu curbe, nodul din stânga are alt indice decât pe cerc. Cât tragi
// mânerul lui, pânza evidențiază tot el (nu nodul cu indicele vechi, de pe semicercul de sus), iar mânerul tras stă sub cursor.
for (const aranjament of ['clasic', 'modern'] as const) {
  test(`${aranjament}: cât tragi un mâner de pe arc, pânza arată nodul ales și mânerul sub cursor`, async ({ page }) => {
    await cuAranjament(page, aranjament);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await expect(page.getByTestId('bara-editare')).toBeVisible();
    await page.locator('[data-editare="lipire"]').click();
    await adauga(page, 'cerc');
    await page.locator('[data-unealta="noduri"]').click();
    await clic(page, { x: 55, y: 50 });
    const la = await ecran(page, await vedere(page));
    const stanga = la(55, 50);
    const centru = async (sel: string): Promise<P> => {
      const b = (await noduri(page).locator(sel).boundingBox())!;
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    const ales0 = await centru('.nod-ales');
    expect(Math.hypot(ales0.x - stanga.x, ales0.y - stanga.y)).toBeLessThan(1.5);
    const maner = await centru('circle[data-maner="inainte"]');
    const spre = la(45, 35);
    await page.mouse.move(maner.x, maner.y);
    await page.mouse.down();
    await page.mouse.move(spre.x, spre.y, { steps: 6 });
    await expect(noduri(page).locator('.nod')).toHaveCount(6);
    const ales = await centru('.nod-ales');
    expect(Math.hypot(ales.x - stanga.x, ales.y - stanga.y), 'nodul evidențiat e cel din stânga').toBeLessThan(1.5);
    const tras = await centru('circle[data-maner="inainte"]');
    expect(Math.hypot(tras.x - spre.x, tras.y - spre.y), 'mânerul tras stă sub cursor').toBeLessThan(3);
    await page.mouse.up();
    await expect(noduri(page)).toHaveAttribute('data-noduri', '6');
  });
}

test('X și Y ale nodului, cu toate zecimalele lui: o valoare cu patru zecimale se scrie și se arată întreagă', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await colt(page);
  await scrie(page, 'nod-x', '120,3456');
  await expect(sectiune(page).locator('[data-camp="nod-x"]')).toHaveValue('120,3456');
  await scrie(page, 'nod-x', '120,346');
  await expect(sectiune(page).locator('[data-camp="nod-x"]')).toHaveValue('120,346');
});

test('în Insule, panoul nu are nodul ales: nodul se editează pe pânză', async ({ page }) => {
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await colt(page);
  await expect(page.locator('.proprietati [data-camp="pozitie-x"]')).toBeVisible();
  await expect(sectiune(page)).toHaveCount(0);
});

for (const limba of ['ro', 'en'] as const) {
  for (const latime of [1280, 1024]) {
    test(`nodul ales încape în grilă, cu fontul lat (${limba}, ${latime} px)`, async ({ page }) => {
      await cuAranjament(page, 'clasic', true, limba);
      await page.setViewportSize({ width: latime, height: 720 });
      await colt(page);
      await page.locator('[data-editare="nod-ambele"]').click();
      await expect(sectiune(page).locator('[data-camp="maner-inainte-x"]')).toBeVisible();
      const p = (await page.locator('.proprietati').boundingBox())!;
      for (const el of await sectiune(page).locator('dt, dd, input, button').all()) {
        const b = (await el.boundingBox())!;
        expect(b.x).toBeGreaterThanOrEqual(p.x - 0.5);
        expect(b.x + b.width).toBeLessThanOrEqual(p.x + p.width + 0.5);
      }
      const dt = sectiune(page).locator('dt');
      for (const e of await dt.all()) expect(await e.evaluate((x) => x.scrollWidth <= x.clientWidth + 1)).toBe(true);
    });
  }
}
