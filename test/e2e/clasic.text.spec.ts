/**
 * Clasicul, felia 28.2↑-35 (ADR 0254 §2): panoul unealtei Text, în grila proprietăților, pe grupuri: Textul, Forma literelor,
 * Așezarea. Aceleași câmpuri ca panoul plutitor din Insule, cu eticheta și valoarea pe același rând. Textul se adaugă și se
 * editează din grilă, ca din panou. În Insule (și pe telefon, unde Clasicul e Insulele), panoul rămâne cel plutitor.
 */
import { test, expect, type Page } from '@playwright/test';
import { ecran, vedere } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

async function cuAranjament(page: Page, aranjament: 'clasic' | 'modern', lat = false, limba: 'ro' | 'en' = 'ro'): Promise<void> {
  await page.addInitScript(([a, l, fl]) => {
    localStorage.setItem('cncvs2.aranjament', `{"v":1,"aranjament":"${a}","densitate":"normala"}`);
    localStorage.setItem('cncvs2.limba', l);
    if (fl) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  }, [aranjament, limba, lat] as const);
}

const panou = (page: Page) => page.getByTestId('panou-text');
const grupa = (page: Page, g: string) => page.locator(`.proprietati [data-grup-text="${g}"]`);

async function deschide(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await page.locator('[data-unealta="text"]').click();
  await expect(panou(page)).toBeVisible();
}

test('în Clasic, panoul textului stă în grila proprietăților, pe trei grupuri, cu eticheta și valoarea pe același rând', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await deschide(page);
  // Nu plutește peste pânză: e în panoul Proprietăți.
  await expect(page.locator('.proprietati [data-testid="panou-text"]')).toHaveCount(1);
  await expect(page.locator('.insula.panou-text')).toHaveCount(0);
  await expect(panou(page).locator('section > h3')).toHaveText(['Textul', 'Forma literelor', 'Așezarea']);
  // Câmpurile stau în grupul lor.
  await expect(grupa(page, 'textul').locator('[data-text="continut"]')).toHaveCount(1);
  await expect(grupa(page, 'textul').locator('[data-text="font"]')).toHaveCount(1);
  await expect(grupa(page, 'forma').locator('[data-text="aldin"]')).toHaveCount(1);
  await expect(grupa(page, 'forma').locator('[data-text="inaltime"]')).toHaveCount(1);
  await expect(grupa(page, 'forma').locator('[data-text="crenare"]')).toHaveCount(1);
  await expect(grupa(page, 'asezarea').locator('[data-text="vertical"]')).toHaveCount(1);
  await expect(grupa(page, 'asezarea').locator('[data-text="caseta"]')).toHaveCount(1);
  await expect(grupa(page, 'asezarea').locator('[data-text="interlinie"]')).toHaveCount(1);
  await expect(grupa(page, 'asezarea').locator('[data-text-aliniere="stanga"]')).toHaveCount(1);
  // Rândurile grilei: eticheta în coloana etichetelor, valoarea alături, pe același rând; aceeași coloană pe tot panoul.
  const randuri = await panou(page).locator('.camp-retea').all();
  expect(randuri.length).toBeGreaterThanOrEqual(5);
  const coloane = new Set<number>();
  for (const r of randuri) {
    const e = await r.locator('> :first-child').boundingBox();
    const v = await r.locator('> :nth-child(2)').boundingBox();
    expect(Math.abs((e!.y + e!.height / 2) - (v!.y + v!.height / 2))).toBeLessThanOrEqual(4);
    expect(v!.x).toBeGreaterThanOrEqual(e!.x + e!.width - 1);
    coloane.add(Math.round(v!.x));
  }
  expect(coloane.size).toBe(1);
  const linie = await randuri[0]!.locator('> :first-child').evaluate((el) => getComputedStyle(el).borderRightStyle);
  expect(linie).toBe('solid');
});

test('din grilă, textul se adaugă și se editează ca din panou; Escape închide unealta', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await deschide(page);
  await panou(page).locator('[data-text="continut"]').fill('LEMN');
  const la = await ecran(page, await vedere(page));
  const a = la(60, 60);
  await page.mouse.click(a.x, a.y);
  await expect(page.getByTestId('ancora-text')).toBeVisible();
  await panou(page).locator('[data-text="adauga"]').click();
  await expect(page.getByTestId('text-stare')).toContainText('Editezi textul ales');
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]').first()).toHaveText('LEMN');
  // Înălțimea cutiei piesei, din grila proprietăților (rândul Cutia).
  const cutia = page.locator('.proprietati .prop-rand').filter({ has: page.locator('dt', { hasText: /^Cutia$/ }) }).locator('dd');
  const inaltime = async (): Promise<number> => Number((await cutia.textContent())?.match(/× ([\d.,]+) mm/)?.[1]?.replace(',', '.'));
  await expect.poll(inaltime).toBeCloseTo(20, 0);
  // O înălțime nouă, aplicată din grupul Forma literelor.
  await grupa(page, 'forma').locator('[data-text="inaltime"]').fill('30');
  await panou(page).locator('[data-text="aplica"]').click();
  await expect.poll(inaltime).toBeCloseTo(30, 0);
  await panou(page).locator('[data-text="continut"]').press('Escape');
  await expect(panou(page)).toHaveCount(0);
  await expect(page.locator('[data-unealta="selectie"]')).toHaveAttribute('aria-pressed', 'true');
});

test('în Insule, panoul textului rămâne cel plutitor, fără grupuri', async ({ page }) => {
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await deschide(page);
  await expect(page.locator('.insula.panou-text')).toHaveCount(1);
  await expect(page.locator('.proprietati [data-testid="panou-text"]')).toHaveCount(0);
  await expect(panou(page).locator('h3')).toHaveCount(0);
});

for (const [limba, latime] of [['ro', 1280], ['ro', 1024], ['en', 1280], ['en', 1024]] as const) {
  test(`grila textului încape în panou, cu fontul lat (${limba}, ${latime} px)`, async ({ page }) => {
    await cuAranjament(page, 'clasic', true, limba);
    await page.setViewportSize({ width: latime, height: 900 });
    await deschide(page);
    await panou(page).locator('[data-text="aldin"]').check();
    await panou(page).locator('[data-text="cursiv"]').check();
    // În editare (felia 28.2↑-40), rândul de jos are toate butoanele: Adaugă, Aplică, Relief din text, Închide.
    await panou(page).locator('[data-text="continut"]').fill('LEMN');
    const a = (await ecran(page, await vedere(page)))(60, 60);
    await page.mouse.click(a.x, a.y);
    await panou(page).locator('[data-text="adauga"]').click();
    await expect(panou(page).locator('[data-text="aplica"]')).toBeVisible();
    await expect(panou(page).locator('[data-text="relief"]')).toBeVisible();
    const p = (await page.locator('.proprietati').boundingBox())!;
    for (const el of await panou(page).locator('.camp-retea > *, .bifa-retea, h3, .continut-text, button').all()) {
      if (!(await el.isVisible())) continue;
      const b = (await el.boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(p.x - 1);
      expect(b.x + b.width).toBeLessThanOrEqual(p.x + p.width + 1);
    }
    // Textul fiecărui buton încape în butonul lui (nu doar cutia butonului în panou).
    for (const el of await panou(page).locator('.butoane-retea button').all()) {
      const [sw, cw] = await el.evaluate((x) => [x.scrollWidth, x.clientWidth]);
      expect(sw, await el.textContent() ?? '').toBeLessThanOrEqual(cw + 1);
    }
    // Nicio etichetă nu iese din celula ei.
    for (const e of await panou(page).locator('.camp-retea > :first-child').all()) {
      const [sw, cw] = await e.evaluate((el) => [el.scrollWidth, el.clientWidth]);
      expect(sw).toBeLessThanOrEqual(cw + 1);
    }
  });
}
