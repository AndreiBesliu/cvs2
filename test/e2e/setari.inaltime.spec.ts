import { test, expect, type Page } from '@playwright/test';
import { deschideMeniulContului } from './ajutor-panza.ts';

/**
 * Fereastra Setări are aceeași înălțime pe orice secțiune (felia 3.Bh, cererea owner-ului din 07.12: „ma deranjeaza cand
 * fereastra asta isi tot schimba inaltimea atat de mult, face navigarea foarte aiurea. vreau sa aiba inaltime fixa”). Lista
 * secțiunilor și „Închide” stau pe loc, la vedere; doar secțiunea aleasă se derulează, înăuntrul ei. Probată pe un ecran de
 * calculator, pe unul mare, pe telefon și cu fontul lat (Verdana aici, DejaVu Sans pe Linux, unde `system-ui` e oricum lat).
 */
test.use({ locale: 'ro-RO' });

const SECTIUNI = ['cote', 'panza', 'bara', 'masina', 'banca'] as const;
const dialog = (page: Page) => page.getByTestId('dialog-setari');
const cutie = (page: Page) => dialog(page).locator('.dialog-cutie');

interface Masura {
  readonly sus: number;
  readonly inaltime: number;
  /** Cât se derulează cutia însăși: 0 cât doar secțiunea se derulează. */
  readonly derulareCutie: number;
  readonly navSus: number;
  readonly inchideJos: number;
}

async function masura(page: Page): Promise<Masura> {
  return cutie(page).evaluate((c) => {
    const r = c.getBoundingClientRect();
    const nav = c.querySelector('.setari-sectiuni');
    const inchide = c.querySelector('[data-buton="setari-inchide"]');
    if (!(nav instanceof HTMLElement) || !(inchide instanceof HTMLElement)) throw new Error('fereastra fără listă sau fără Închide');
    return {
      sus: r.top,
      inaltime: r.height,
      derulareCutie: c.scrollHeight - c.clientHeight,
      navSus: nav.getBoundingClientRect().top,
      inchideJos: inchide.getBoundingClientRect().bottom,
    };
  });
}

async function deschide(page: Page): Promise<void> {
  await page.goto('/');
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  await expect(dialog(page)).toBeVisible();
}

/** Trece prin toate secțiunile, dus și întors, și cere aceeași cutie, cu lista și „Închide” la vedere. */
async function probaInaltimii(page: Page): Promise<void> {
  const vh = page.viewportSize()?.height ?? 0;
  const masuri: { readonly s: string; readonly m: Masura }[] = [];
  for (const s of [...SECTIUNI, ...[...SECTIUNI].reverse()]) {
    await dialog(page).locator(`[data-setari-sectiune="${s}"]`).click();
    await expect(dialog(page).locator(`[data-sectiune="${s}"]`)).toBeVisible();
    masuri.push({ s, m: await masura(page) });
  }
  expect(masuri.length).toBeGreaterThan(0);
  const prima = masuri[0]!.m;
  for (const { s, m } of masuri) {
    expect(Math.abs(m.inaltime - prima.inaltime), `înălțimea la „${s}”: ${m.inaltime} față de ${prima.inaltime}`).toBeLessThanOrEqual(0.5);
    expect(Math.abs(m.sus - prima.sus), `locul la „${s}”`).toBeLessThanOrEqual(0.5);
    expect(Math.abs(m.navSus - prima.navSus), `lista secțiunilor la „${s}”`).toBeLessThanOrEqual(0.5);
    expect(m.derulareCutie, `cutia însăși nu se derulează la „${s}”`).toBeLessThanOrEqual(1);
    expect(m.sus, `cutia începe în ecran la „${s}”`).toBeGreaterThanOrEqual(0);
    expect(m.inchideJos, `„Închide” în ecran la „${s}”`).toBeLessThanOrEqual(vh);
  }
  // Cotele sunt cele mai lungi: se derulează înăuntrul secțiunii, iar lista și „Închide” nu se mișcă.
  await dialog(page).locator('[data-setari-sectiune="cote"]').click();
  const sectiune = dialog(page).locator('[data-sectiune="cote"]');
  const inainte = await masura(page);
  const derulata = await sectiune.evaluate((el) => {
    const inainteDe = el.scrollTop;
    el.scrollTop = el.scrollHeight;
    return { inainteDe, dupa: el.scrollTop };
  });
  expect(derulata.dupa, 'secțiunea Cotele se derulează în ea').toBeGreaterThan(derulata.inainteDe);
  const dupa = await masura(page);
  expect(Math.abs(dupa.navSus - inainte.navSus)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(dupa.inchideJos - inainte.inchideJos)).toBeLessThanOrEqual(0.5);
  // Ultimul grup al Cotelor ajunge la vedere, întreg, deasupra lui „Închide”.
  const ultimul = await sectiune.evaluate((el) => {
    const g = el.querySelectorAll('.setari-grup');
    const u = g[g.length - 1];
    return u ? { jos: u.getBoundingClientRect().bottom, josSectiune: el.getBoundingClientRect().bottom } : null;
  });
  expect(ultimul).not.toBeNull();
  expect(ultimul!.jos).toBeLessThanOrEqual(ultimul!.josSectiune + 0.5);
  // Cota de probă rămâne lipită sus, întreagă la vedere, cât secțiunea e derulată până jos (3.Bh-2, recenzia 47855782226:
  // cu `top` socotit pentru vechiul container al derulării, ieșea tăiată cu 16 px).
  const proba = await sectiune.evaluate((el) => {
    const p = el.querySelector('[data-testid="setari-proba"]');
    if (!(p instanceof HTMLElement)) return null;
    return { sus: p.getBoundingClientRect().top, susSectiune: el.getBoundingClientRect().top };
  });
  expect(proba, 'cota de probă există').not.toBeNull();
  expect(proba!.sus, 'cota de probă nu iese deasupra secțiunii').toBeGreaterThanOrEqual(proba!.susSectiune - 0.5);
  expect(proba!.sus, 'cota de probă stă lipită sus').toBeLessThanOrEqual(proba!.susSectiune + 4);
}

test('pe calculator (1280 × 800 și 1920 × 1080): aceeași înălțime pe toate secțiunile; doar secțiunea se derulează', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await deschide(page);
  await probaInaltimii(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await probaInaltimii(page);
});

test('cu fontul lat și pe un ecran scund (1280 × 640): tot aceeași înălțime, în ecran', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await deschide(page);
  await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  await probaInaltimii(page);
});

test('pe telefon (390 × 844): aceeași înălțime, lista secțiunilor deasupra, „Închide” la vedere', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await deschide(page);
  await probaInaltimii(page);
});
