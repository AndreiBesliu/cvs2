/**
 * Clasicul, felia 28.2↑-31 (ADR 0254 §2): grila proprietăților. Aceleași date ca panoul din Insule, alt randament: fiecare
 * rând e o celulă de etichetă și una de valoare, cu linia dintre ele; coloana etichetelor e aceeași pe tot panoul; titlurile
 * secțiunilor sunt bare de grup. Insulele rămân cum erau. Grila încape la 1280 și la 1024 px, cu fontul lat, în ambele limbi.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

async function cuAranjament(page: Page, aranjament: 'clasic' | 'modern', lat = false, limba: 'ro' | 'en' = 'ro'): Promise<void> {
  await page.addInitScript(([a, l, fl]) => {
    localStorage.setItem('cncvs2.aranjament', `{"v":1,"aranjament":"${a}","densitate":"normala"}`);
    localStorage.setItem('cncvs2.limba', l);
    if (fl) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  }, [aranjament, limba, lat] as const);
}

const panou = (page: Page) => page.locator('.proprietati');

/** Pentru fiecare rând: cutia etichetei, a valorii și grosimea liniei din dreapta etichetei. */
async function randuri(page: Page) {
  return panou(page).locator('.prop-rand').evaluateAll((rs) => rs.map((r) => {
    const dt = r.querySelector('dt')!.getBoundingClientRect(), dd = r.querySelector('dd')!.getBoundingClientRect();
    const rr = r.getBoundingClientRect();
    // Aerul celulelor, sus și jos: rândul e strâns dacă ele sunt strânse (înălțimea textului depinde de font, deci de sistem).
    const sd = getComputedStyle(r.querySelector('dt')!), sv = getComputedStyle(r.querySelector('dd')!);
    const aer = { dt: parseFloat(sd.paddingTop) + parseFloat(sd.paddingBottom), dd: parseFloat(sv.paddingTop) + parseFloat(sv.paddingBottom) };
    return { dt: { x: dt.x, y: dt.y, r: dt.right, h: dt.height }, dd: { x: dd.x, y: dd.y, r: dd.right }, h: rr.height, aer,
      linie: parseFloat(getComputedStyle(r.querySelector('dt')!).borderRightWidth) };
  }));
}

async function cuForma(page: Page): Promise<void> {
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  await expect(panou(page).locator('[data-camp="pozitie-x"]')).toBeVisible();
}

test('în Clasic, panoul e o grilă: eticheta și valoarea pe același rând, cu linia dintre ele, aceeași coloană pe tot panoul', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  // Fără selecție: foaia.
  await expect(panou(page).locator('[data-camp="foaie-latime"]')).toBeVisible();
  for (const stare of ['foaia', 'forma'] as const) {
    if (stare === 'forma') await cuForma(page);
    const rs = await randuri(page);
    expect(rs.length).toBeGreaterThanOrEqual(4);
    const x0 = rs[0]!.dd.x;
    for (const r of rs) {
      expect(Math.abs(r.dt.y - r.dd.y)).toBeLessThanOrEqual(3);
      expect(r.dt.r).toBeLessThanOrEqual(r.dd.x + 0.5);
      expect(Math.abs(r.dd.x - x0)).toBeLessThanOrEqual(1);
      expect(r.linie).toBeGreaterThanOrEqual(1);
      // Strâns: cel mult 4 px de aer pe fiecare parte a etichetei, 2 px a valorii (câmpul își are ținta lui).
      expect(r.aer.dt).toBeLessThanOrEqual(8);
      expect(r.aer.dd).toBeLessThanOrEqual(4);
    }
  }
  // Titlul unei secțiuni e o bară de grup: cât panoul, cu fundal.
  const h3 = panou(page).locator('section > h3').first();
  const [lh, lp, fond] = await h3.evaluate((e) => [e.getBoundingClientRect().width, e.closest('.proprietati')!.getBoundingClientRect().width,
    getComputedStyle(e).backgroundColor]);
  expect(lh).toBeGreaterThanOrEqual(lp - 2);
  expect(fond).not.toBe('rgba(0, 0, 0, 0)');
});

test('Insulele păstrează panoul de până acum: fără linia dintre etichetă și valoare, valorile la dreapta', async ({ page }) => {
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await cuForma(page);
  for (const r of await randuri(page)) expect(r.linie).toBe(0);
  // Valorile stau la dreapta rândului, ca până acum (în Clasic, grila le pune la stânga, în celula lor).
  const aliniere = await panou(page).locator('.prop-rand > dd').evaluateAll((ds) => ds.map((d) => getComputedStyle(d).textAlign));
  expect(aliniere.length).toBeGreaterThan(0);
  for (const a of aliniere) expect(a).toBe('right');
});

test('pe telefon, Clasicul e Insulele: panoul fără grilă', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  // Panoul stă strâns pe telefon: îl deschide butonul lui.
  await page.locator('[data-actiune="vedere.proprietati"]').first().click();
  await expect(panou(page).locator('.prop-rand').first()).toBeVisible();
  for (const r of await randuri(page)) expect(r.linie).toBe(0);
});

for (const limba of ['ro', 'en'] as const) {
  for (const latime of [1280, 1024]) {
    test(`grila încape (${limba}, ${latime} px, fontul lat)`, async ({ page }) => {
      await cuAranjament(page, 'clasic', true, limba);
      await page.setViewportSize({ width: latime, height: 720 });
      await page.goto('/');
      await cuForma(page);
      const p = await panou(page).boundingBox();
      if (!p) throw new Error('panoul n-are cutie');
      for (const el of await panou(page).locator('.prop-rand input, .prop-rand dd').all()) {
        const r = await el.boundingBox();
        if (!r) continue;
        expect(r.x).toBeGreaterThanOrEqual(p.x - 0.5);
        expect(r.x + r.width).toBeLessThanOrEqual(p.x + p.width + 0.5);
      }
      // O listă (rolul din Tăierea) umple celula valorii, ca un câmp al grilei.
      const liste = await panou(page).locator('.prop-rand dd > select').evaluateAll((ls) => ls.map((l) => {
        const dd = l.parentElement!, r = dd.getBoundingClientRect(), st = getComputedStyle(dd);
        return { lat: l.getBoundingClientRect().width, loc: r.width - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight) };
      }));
      expect(liste.length).toBeGreaterThan(0);
      for (const l of liste) expect(l.lat).toBeGreaterThanOrEqual(l.loc - 1);
      const [sw, cw] = await panou(page).evaluate((e) => [e.scrollWidth, e.clientWidth]);
      expect(sw).toBeLessThanOrEqual(cw);
    });
  }
}
