/**
 * Clasicul, felia 28.2↑-15 (ADR 0254): filele foilor sub pânză, ca foile unui tabel. O filă pe foaie, cu numele ei; clicul
 * face foaia activă (cipul din bara de jos o spune); „+” adaugă o foaie; clic dreapta dă meniul foii (aceleași rânduri ca în
 * listă); săgețile, Home și End trec între file. Zona liberă se oprește deasupra lor, deci foaia potrivită nu intră sub ele.
 */
import { test, expect, type Page } from '@playwright/test';

const CHEIE = 'cncvs2.aranjament';

test.use({ locale: 'ro-RO' });

async function cuAranjament(page: Page, aranjament: 'clasic' | 'modern', lat = false, limba: 'ro' | 'en' = 'ro'): Promise<void> {
  await page.addInitScript(([cheie, a, l, fl]) => {
    localStorage.setItem(cheie, `{"v":1,"aranjament":"${a}","densitate":"normala"}`);
    localStorage.setItem('cncvs2.limba', l);
    if (fl) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  }, [CHEIE, aranjament, limba, lat] as const);
}

const file = (page: Page) => page.getByTestId('file-foi');
const fila = (page: Page, k: number) => file(page).getByRole('tab').nth(k);

test('filele foilor: o filă pe foaie, „+” adaugă, clicul activează, cipul spune foaia; săgețile trec între file', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(file(page).getByRole('tab')).toHaveCount(1);
  await expect(fila(page, 0)).toHaveText('Foaia 1');
  await expect(fila(page, 0)).toHaveAttribute('aria-selected', 'true');
  // Sfatul filei: numele, mărimea, câte piese.
  await expect(fila(page, 0)).toHaveAttribute('title', /^Foaia 1 · .+ · 0 piese$/);
  await file(page).getByRole('button', { name: 'Foaie nouă' }).click();
  await expect(file(page).getByRole('tab')).toHaveCount(2);
  await expect(fila(page, 1)).toHaveText('Foaia 2');
  await expect(fila(page, 1)).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('foaia-activa')).toHaveText('Foaia 2 · 2 din 2');
  await fila(page, 0).click();
  await expect(fila(page, 0)).toHaveAttribute('aria-selected', 'true');
  await expect(fila(page, 1)).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByTestId('foaia-activa')).toHaveText('Foaia 1 · 1 din 2');
  // Arborele urmează: foaia activă e prima.
  await expect(page.locator('.lista-vectori [data-foaie]').first()).toHaveAttribute('data-activa', 'da');
  // Doar fila activă e în ordinea Tab-ului; săgețile o mută și o activează, de la capăt la capăt.
  await expect(fila(page, 0)).toHaveAttribute('tabindex', '0');
  await expect(fila(page, 1)).toHaveAttribute('tabindex', '-1');
  await fila(page, 0).focus();
  await page.keyboard.press('ArrowRight');
  await expect(fila(page, 1)).toBeFocused();
  await expect(page.getByTestId('foaia-activa')).toHaveText('Foaia 2 · 2 din 2');
  await page.keyboard.press('ArrowRight');
  await expect(fila(page, 0)).toBeFocused();
  await expect(fila(page, 0)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End');
  await expect(fila(page, 1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  await expect(fila(page, 0)).toHaveAttribute('aria-selected', 'true');
});

test('clic dreapta pe o filă dă meniul foii: Duplică adaugă o filă; Escape închide meniul', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(file(page).getByRole('tab')).toHaveCount(1);
  await fila(page, 0).click({ button: 'right' });
  const meniu = page.locator('.file-foi-meniu [role="menu"]');
  await expect(meniu).toBeVisible();
  await expect(fila(page, 0)).toHaveAttribute('aria-expanded', 'true');
  // Meniul iese deasupra filei, peste pânză, întreg în fereastră.
  const m = await meniu.boundingBox();
  const f = await fila(page, 0).boundingBox();
  if (!m || !f) throw new Error('meniul sau fila n-are cutie');
  expect(m.y + m.height).toBeLessThanOrEqual(f.y + 1);
  expect(m.y).toBeGreaterThanOrEqual(0);
  await meniu.locator('[data-meniu-foaie-articol="foaie.duplica"]').click();
  await expect(meniu).toHaveCount(0);
  await expect(file(page).getByRole('tab')).toHaveCount(2);
  // Escape cu focusul pe filă (unde îl lasă clicul dreapta, tasta Meniu sau Shift+F10) închide meniul (felia 28.2↑-32).
  await fila(page, 1).click({ button: 'right' });
  await expect(meniu).toBeVisible();
  await expect(fila(page, 1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(meniu).toHaveCount(0);
  await expect(file(page).getByRole('tab')).toHaveCount(2);
  await expect(fila(page, 1)).toBeFocused();
});

test('cu meniul unei file deschis, săgețile, Home și End trec pe altă filă și închid meniul (recenzia lotului -15…-33)', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(file(page).getByRole('tab')).toHaveCount(1);
  await file(page).getByRole('button', { name: 'Foaie nouă' }).click();
  await file(page).getByRole('button', { name: 'Foaie nouă' }).click();
  await expect(file(page).getByRole('tab')).toHaveCount(3);
  const meniu = page.locator('.file-foi-meniu [role="menu"]');
  for (const tasta of ['ArrowRight', 'ArrowLeft', 'Home', 'End'] as const) {
    await fila(page, 1).click();
    await fila(page, 1).click({ button: 'right' });
    await expect(meniu).toBeVisible();
    await expect(fila(page, 1)).toBeFocused();
    await page.keyboard.press(tasta);
    const k = tasta === 'ArrowRight' || tasta === 'End' ? 2 : 0;
    await expect(fila(page, k)).toHaveAttribute('aria-selected', 'true');
    // Meniul foii vechi s-a închis: nicio filă nu-l mai spune deschis, deci Duplică sau Șterge n-ar lucra pe foaia veche.
    await expect(meniu).toHaveCount(0);
    for (let j = 0; j < 3; j++) await expect(fila(page, j)).toHaveAttribute('aria-expanded', 'false');
  }
});

for (const f of ['masina', 'imprimanta'] as const) {
  test(`cu fereastra ${f === 'masina' ? 'Mașina' : 'Imprimanta'} deschisă, filele foilor nu stau peste ea (felia 28.2↑-32)`, async ({ page }) => {
    await cuAranjament(page, 'clasic');
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await expect(file(page).getByRole('tab')).toHaveCount(1);
    const loc = await page.locator('#loc-foi').boundingBox();
    const t0 = await fila(page, 0).boundingBox();
    if (!loc || !t0) throw new Error('locul filelor n-are cutie');
    await page.locator(`[data-actiune="vedere.${f}"]`).click();
    const fereastra = page.locator(`.fereastra-${f}`);
    await expect(fereastra).toBeVisible();
    await expect(file(page)).toBeHidden();
    // Derulată la capăt, fereastra primește clicul și unde stăteau filele: nimic din rândul lor nu o acoperă.
    await fereastra.evaluate((e) => { e.scrollTop = e.scrollHeight; });
    const sus = (x: number, y: number) => page.evaluate(({ x, y, s }) => Boolean(document.elementFromPoint(x, y)?.closest(s)), { x, y, s: `.fereastra-${f}` });
    expect(await sus(t0.x + t0.width / 2, t0.y + t0.height / 2)).toBe(true);
    expect(await sus(loc.x + loc.width - 20, loc.y + loc.height / 2)).toBe(true);
    // Înapoi în Proiectare, filele se văd din nou, pe același loc.
    await page.locator('[data-actiune="vedere.proiectare"]').click();
    await expect(file(page)).toBeVisible();
    expect(await page.locator('#loc-foi').boundingBox()).toEqual(loc);
  });
}

test('zona liberă se oprește deasupra filelor; filele stau între docuri, cât ele, deasupra barei de stare', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(file(page).getByRole('tab')).toHaveCount(1);
  const r = await page.evaluate(() => {
    const cutie = (s: string) => document.querySelector(s)?.getBoundingClientRect() ?? null;
    return { zona: cutie('.zona-libera'), foi: cutie('#loc-foi'), stare: cutie('#loc-stare'), stanga: cutie('.doc-stanga'), dreapta: cutie('.doc-dreapta') };
  });
  if (!r.zona || !r.foi || !r.stare || !r.stanga || !r.dreapta) throw new Error('lipsește o cutie');
  // Între ele, doar golul grilei (12 px): foaia potrivită nu ajunge sub file, iar filele nu acoperă bara de stare.
  expect(r.zona.bottom).toBeLessThanOrEqual(r.foi.top);
  expect(r.foi.top - r.zona.bottom).toBeLessThanOrEqual(13);
  expect(r.foi.bottom).toBeLessThanOrEqual(r.stare.top);
  // Docurile coboară până la marginea de jos a filelor.
  expect(Math.abs(r.stanga.bottom - r.foi.bottom)).toBeLessThanOrEqual(1);
  expect(Math.abs(r.dreapta.bottom - r.foi.bottom)).toBeLessThanOrEqual(1);
  expect(Math.abs(r.foi.left - r.zona.left)).toBeLessThanOrEqual(1);
  expect(Math.abs(r.foi.right - r.zona.right)).toBeLessThanOrEqual(1);
  expect(r.foi.height).toBeGreaterThan(20);
});

test('Insulele n-au filele foilor', async ({ page }) => {
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.locator('[data-loc="stare"] [data-editare="lipire"], .insula.bara [data-editare="lipire"]').first()).toBeVisible();
  await expect(page.locator('#loc-foi')).toHaveCount(0);
  await expect(file(page)).toHaveCount(0);
});

for (const limba of ['ro', 'en'] as const) {
  test(`la 1024 px, cu fontul lat (${limba}) și 12 foi: rândul se derulează în locul lui, cu fila activă la vedere`, async ({ page }) => {
    test.setTimeout(60_000); // douăsprezece foi adăugate pe rând, în CI, cu fontul lat
    await cuAranjament(page, 'clasic', true, limba);
    await page.setViewportSize({ width: 1024, height: 720 });
    await page.goto('/');
    await expect(file(page).getByRole('tab')).toHaveCount(1);
    const plus = file(page).locator('.fila-foaie-noua');
    for (let k = 2; k <= 12; k++) {
      await plus.click();
      await expect(file(page).getByRole('tab')).toHaveCount(k);
    }
    const r = await page.evaluate(() => {
      const rand = document.querySelector<HTMLElement>('[data-testid="file-foi"]');
      const loc = document.getElementById('loc-foi');
      const activa = rand?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!rand || !loc || !activa) return null;
      const a = activa.getBoundingClientRect(), rr = rand.getBoundingClientRect(), l = loc.getBoundingClientRect();
      return { deruleaza: rand.scrollWidth > rand.clientWidth, randInLoc: rr.left >= l.left - 0.5 && rr.right <= l.right + 0.5,
        activaVazuta: a.left >= rr.left - 0.5 && a.right <= rr.right + 0.5, inaltime: l.height, pagina: document.documentElement.scrollWidth };
    });
    if (!r) throw new Error('lipsește rândul filelor');
    expect(r.deruleaza).toBe(true);
    expect(r.randInLoc).toBe(true);
    expect(r.activaVazuta).toBe(true);
    expect(r.inaltime).toBeLessThan(40);
    expect(r.pagina).toBeLessThanOrEqual(1024);
    // Meniul ultimei file (spre capătul din dreapta) rămâne întreg în locul filelor (felia 28.2↑-32).
    await fila(page, 11).click({ button: 'right' });
    const meniu = page.locator('.file-foi-meniu [role="menu"]');
    await expect(meniu).toBeVisible();
    await expect.poll(async () => {
      const m = await meniu.boundingBox(), l = await page.locator('#loc-foi').boundingBox();
      return m !== null && l !== null && m.width > 100 && m.x >= l.x - 0.5 && m.x + m.width <= l.x + l.width + 0.5;
    }).toBe(true);
  });
}
