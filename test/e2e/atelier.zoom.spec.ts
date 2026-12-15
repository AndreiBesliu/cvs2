import { test, expect, type Locator, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Felia zoomului (ADR 0250, ideile turei a zecea, felia 28.1↑e; tabla „Navigarea” a schițelor):
 * - în Atelier, pe planșă: Lipire și Grilă cu numele, de 56 px, sus, în stânga; zoomul mare (+, − de 64 × 56 px și „Arată toată
 *   foaia”), jos, în dreapta. Nimic nu iese din zona liberă, nimic nu se acoperă, în ambele limbi, cu fontul lat, la 1280 px și
 *   pe telefon;
 * - butoanele − / + schimbă zoomul cu un pas (25 %), în jurul mijlocului zonei libere;
 * - în orice aranjament, două degete pe pânză mută și apropie planșa.
 */
test.use({ locale: 'ro-RO' });

const CHEIE = 'cncvs2.aranjament';
const ATELIER = '{"v":1,"aranjament":"atelier","densitate":"mare"}';

async function cuAtelier(page: Page): Promise<void> {
  await page.addInitScript(([cheie, v]) => { localStorage.setItem(cheie, v); }, [CHEIE, ATELIER] as const);
}

/** Fontul lat al probelor de așezare (13.A↑c): Verdana aici, DejaVu Sans pe Linux, unde `system-ui` e oricum lat. */
async function fontLat(page: Page): Promise<void> {
  await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
}

async function cutie(l: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const c = await l.boundingBox();
  if (c === null) throw new Error('fără cutie');
  return c;
}

/** Centrul elementului e chiar el (sau un copil al lui): nimic nu-l acoperă acolo. */
async function seNimereste(l: Locator): Promise<boolean> {
  return l.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const sus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return sus !== null && (sus === e || e.contains(sus));
  });
}

const inauntru = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean =>
  a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.width <= b.x + b.width + 0.5 && a.y + a.height <= b.y + b.height + 0.5;

const seAting = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const zoom = (page: Page): Locator => page.locator('.pe-panza [data-grup="zoom"]');
const ajutoare = (page: Page): Locator => page.locator('.pe-panza [data-grup="ajutoare"]');

/** Atelierul, cu modulul editării venit (Lipire și Grilă sunt ale lui). */
async function deschide(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', 'atelier');
  await expect(ajutoare(page).locator('[data-editare="lipire"]')).toBeVisible();
}

/** Așezarea de pe planșă: tot în zona liberă, fiecare buton nimerit, nimic peste altceva, pagina fără derulare în lat. */
async function asezareBuna(page: Page, latime: number): Promise<void> {
  const zona = await cutie(page.locator('.zona-libera'));
  const z = await cutie(zoom(page));
  const a = await cutie(ajutoare(page));
  expect(inauntru(z, zona), 'zoomul în zona liberă').toBe(true);
  expect(inauntru(a, zona), 'Lipire și Grilă în zona liberă').toBe(true);
  expect(seAting(a, z), 'Lipire și Grilă peste zoom').toBe(false);
  for (const b of await zoom(page).locator('button').all()) expect(await seNimereste(b)).toBe(true);
  for (const b of await ajutoare(page).locator('button').all()) expect(await seNimereste(b)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(latime);
}

for (const limba of ['ro', 'en'] as const) {
  test(`Atelier, la 1280 × 720, în ${limba}, cu fontul lat: Lipire și Grilă cu nume de 56 px, sus; +, − de 64 × 56 px și „Arată toată foaia”, jos`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await cuAtelier(page);
    if (limba === 'en') await page.addInitScript(() => { localStorage.setItem('cncvs2.limba', 'en'); });
    await deschide(page);
    await fontLat(page);
    const nume = limba === 'ro' ? { lipire: 'Lipire', grila: 'Grilă', plus: 'Mărește', minus: 'Micșorează', tot: 'Arată toată foaia' }
      : { lipire: 'Snap', grila: 'Grid', plus: 'Zoom in', minus: 'Zoom out', tot: 'Show the whole sheet' };
    const lipire = ajutoare(page).locator('[data-editare="lipire"]');
    const grila = ajutoare(page).locator('[data-editare="grila"]');
    await expect(lipire).toHaveText(nume.lipire);
    await expect(grila).toHaveText(nume.grila);
    for (const b of [lipire, grila]) expect((await cutie(b)).height).toBeGreaterThanOrEqual(55.5);
    // Nu și în coloana uneltelor: o singură Lipire, o singură Grilă pe pagină.
    await expect(page.locator('[data-editare="lipire"]')).toHaveCount(1);
    await expect(page.locator('[data-editare="grila"]')).toHaveCount(1);
    const plus = zoom(page).locator('[data-actiune="vedere.mareste"]');
    const minus = zoom(page).locator('[data-actiune="vedere.micsoreaza"]');
    const tot = zoom(page).locator('[data-actiune="vedere.potriveste"]');
    await expect(plus).toHaveAccessibleName(nume.plus);
    await expect(minus).toHaveAccessibleName(nume.minus);
    await expect(tot.locator('.eticheta')).toHaveText(nume.tot);
    for (const b of [plus, minus]) {
      const c = await cutie(b);
      expect(c.width).toBeGreaterThanOrEqual(63.5);
      expect(c.height).toBeGreaterThanOrEqual(55.5);
    }
    expect((await cutie(tot)).height).toBeGreaterThanOrEqual(55.5);
    // Pe calculator, numele se vede (Insulele îl țin doar în sfat, felia 28.5↑), iar butoanele stau unul sub altul.
    await expect(tot.locator('.eticheta')).toBeVisible();
    expect((await cutie(tot.locator('.eticheta'))).width).toBeGreaterThan(40);
    expect((await cutie(minus)).y).toBeGreaterThan((await cutie(plus)).y + 50);
    expect((await cutie(tot)).y).toBeGreaterThan((await cutie(minus)).y + 50);
    // „Arată toată foaia” a trecut de jos pe planșă: o singură dată pe pagină.
    await expect(page.locator('[data-actiune="vedere.potriveste"]')).toHaveCount(1);
    // Grila pornită își arată pasul lângă ea, tot pe planșă, tot în zona liberă.
    await grila.click();
    await expect(grila).toHaveAttribute('aria-pressed', 'true');
    await expect(ajutoare(page).locator('[data-editare="pas-grila"]')).toBeVisible();
    await asezareBuna(page, 1280);
    await expect(page.getByTestId('jurnal')).toHaveText(limba === 'ro' ? '0 erori în jurnalul local' : '0 errors in the local log');
  });
}

for (const latime of [390, 360, 320]) {
  test(`Atelier pe telefon, la ${latime} px, cu fontul lat: zoomul și Lipire / Grilă stau în planșă, nimerite`, async ({ page }) => {
    await page.setViewportSize({ width: latime, height: 780 });
    await cuAtelier(page);
    await deschide(page);
    await fontLat(page);
    await ajutoare(page).locator('[data-editare="grila"]').click();
    await asezareBuna(page, latime);
  });
}

test('Mărește și Micșorează: câte un pas de 25 %, în jurul mijlocului zonei libere; „Arată toată foaia” pune foaia la loc', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await cuAtelier(page);
  await deschide(page);
  const v0 = await vedere(page);
  const zona = await cutie(page.locator('.zona-libera'));
  const panza = await cutie(page.getByTestId('panza'));
  const mijloc = { x: zona.x + zona.width / 2 - panza.x, y: zona.y + zona.height / 2 - panza.y };
  const subMijloc = (v: { scara: number; tx: number; ty: number }): { x: number; y: number } => ({ x: (mijloc.x - v.tx) / v.scara, y: (v.ty - mijloc.y) / v.scara });
  await zoom(page).locator('[data-actiune="vedere.mareste"]').click();
  await expect.poll(async () => (await vedere(page)).scara).toBeCloseTo(v0.scara * 1.25, 6);
  const v1 = await vedere(page);
  expect(subMijloc(v1).x).toBeCloseTo(subMijloc(v0).x, 6);
  expect(subMijloc(v1).y).toBeCloseTo(subMijloc(v0).y, 6);
  await zoom(page).locator('[data-actiune="vedere.micsoreaza"]').click();
  await zoom(page).locator('[data-actiune="vedere.micsoreaza"]').click();
  await expect.poll(async () => (await vedere(page)).scara).toBeCloseTo(v0.scara / 1.25, 6);
  // Cipul din bara de jos urmează zoomul.
  await expect(page.getByTestId('zoom')).toHaveText(`Zoom ${String(Math.round((v0.scara / 1.25 / (96 / 25.4)) * 100))} %`);
  await zoom(page).locator('[data-actiune="vedere.potriveste"]').click();
  await expect.poll(async () => (await vedere(page)).scara).toBeCloseTo(v0.scara, 6);
});

test('Insulele: pe planșă doar zoomul (felia 28.5↑, `insule.zoom.spec.ts`); Lipire și Grilă rămân în bara de sus, fără nume; Mărește din paletă', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await expect(page.locator('.pe-panza [data-grup="ajutoare"]')).toHaveCount(0);
  await expect(page.locator('.pe-panza [data-grup="zoom"]')).toBeVisible();
  await expect(page.locator('.nume-ajutor')).toHaveCount(0);
  await expect(page.locator('[data-actiune="vedere.potriveste"]')).toHaveCount(1);
  const v0 = await vedere(page);
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+k');
  const optiune = page.locator('[id="paleta-vedere.mareste"]');
  await expect(optiune).toHaveText(/Mărește/);
  await optiune.click();
  await expect.poll(async () => (await vedere(page)).scara).toBeCloseTo(v0.scara * 1.25, 6);
});

/** Două atingeri adevărate (prin CDP, ca de pe un ecran tactil): de la `a0`, `b0` la `a1`, `b1`, în câțiva pași. */
async function douaDegete(page: Page, a0: { x: number; y: number }, b0: { x: number; y: number }, a1: { x: number; y: number }, b1: { x: number; y: number }): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const puncte = (k: number) => [
    { x: a0.x + (a1.x - a0.x) * k, y: a0.y + (a1.y - a0.y) * k, id: 1 },
    { x: b0.x + (b1.x - b0.x) * k, y: b0.y + (b1.y - b0.y) * k, id: 2 },
  ];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: puncte(0) });
  for (let i = 1; i <= 8; i += 1) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: puncte(i / 8) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

for (const aranjament of ['Insule', 'Atelier'] as const) {
  test(`două degete, în ${aranjament}: depărtate de două ori măresc de două ori, iar punctul foii de sub ele le urmează`, async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 720 }, locale: 'ro-RO' });
    const page = await context.newPage();
    if (aranjament === 'Atelier') await cuAtelier(page);
    await page.goto('/');
    await expect(page.locator('[data-editare="lipire"]')).toBeVisible();
    const v0 = await vedere(page);
    const la = await ecran(page, v0);
    // Degetele pe foaie, în jurul punctului (150, 100) al foii; apoi depărtate de două ori și mutate cu 40 px la dreapta.
    const m = la(150, 100);
    await douaDegete(page, { x: m.x - 50, y: m.y }, { x: m.x + 50, y: m.y }, { x: m.x - 60, y: m.y }, { x: m.x + 140, y: m.y });
    await expect.poll(async () => (await vedere(page)).scara).toBeCloseTo(v0.scara * 2, 4);
    const v1 = await vedere(page);
    const p = (await ecran(page, v1))(150, 100);
    expect(p.x).toBeCloseTo(m.x + 40, 1);
    expect(p.y).toBeCloseTo(m.y, 1);
    // Nimic din document nu s-a schimbat: gestul e doar al vederii.
    await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
    await context.close();
  });
}

test('două degete, primul pus pe o formă: primul deget singur o alege; după gest forma n-a fost mutată, iar mausul nu mai trage nimic', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 720 }, locale: 'ro-RO' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('[data-editare="lipire"]')).toBeVisible();
  await adauga(page, 'dreptunghi');
  const randuri = page.getByTestId('lista-vectori').locator('button[data-instanta]');
  const LOC = 'dreptunghi 100,00 × 60,00 la X 20,00, Y 20,00';
  await expect(randuri).toHaveText([LOC]);
  // Nimic ales la început (`adauga` îl alege: un clic pe gol îl lasă).
  const v0 = await vedere(page);
  const la = await ecran(page, v0);
  const gol = la(250, 150);
  await page.mouse.click(gol.x, gol.y);
  await expect(page.getByTestId('selectie')).toContainText('Nimic selectat');
  // Primul deget singur pe dreptunghi, fără să se miște: îl alege (ca un clic), fără să-l mute.
  const pe = la(70, 50);
  const cdp = await context.newCDPSession(page);
  const unu = (dx: number, dy: number) => ({ x: pe.x + dx, y: pe.y + dy, id: 1 });
  const doi = (dx: number, dy: number) => ({ x: pe.x + 120 + dx, y: pe.y + dy, id: 2 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [unu(0, 0)] });
  await expect(page.getByTestId('selectie')).not.toContainText('Nimic selectat');
  // Al doilea deget, separat; apoi amândouă se mută și se depărtează (primul, singur, ar fi tras dreptunghiul).
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [unu(0, 0), doi(0, 0)] });
  for (const k of [1, 2, 3, 4]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [unu(-8 * k, 10 * k), doi(12 * k, 10 * k)] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
  await expect.poll(async () => (await vedere(page)).scara).not.toBeCloseTo(v0.scara, 3);
  await expect(randuri).toHaveText([LOC]);
  // Nimic agățat (otrava U07 din `test/otravuri/28.1e.py`): mausul trecut peste pânză, fără niciun buton apăsat, nu mută
  // dreptunghiul.
  const acum = (await ecran(page, await vedere(page)))(70, 50);
  await page.mouse.move(acum.x, acum.y);
  await page.mouse.move(acum.x + 150, acum.y + 90, { steps: 6 });
  await expect(randuri).toHaveText([LOC]);
  // Și bara selecției e la locul ei: pânza o ascunde cât ține o mutare a selecției, deci una rămasă agățată o ține ascunsă.
  await expect(page.locator('.bara-selectie')).toBeVisible();
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
  await context.close();
});

test('unealta Cote: un capăt tras de primul deget, apoi al doilea deget: tragerea se lasă, cota rămâne cum era (recenzia 47508029922)', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 720 }, locale: 'ro-RO' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('[data-editare="lipire"]')).toBeVisible();
  await adauga(page, 'dreptunghi');
  const strat = page.getByTestId('strat-cote');
  const cote = strat.locator('g[data-cota]');
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat).toHaveAttribute('data-fel', /.+/);
  // Cota orizontală pe vârfurile de sus ale dreptunghiului (20, 80) – (120, 80), cu linia la Y 95 (ca în `cote.spec.ts`).
  for (const p of [{ x: 21, y: 79 }, { x: 119, y: 80.5 }, { x: 70, y: 95 }]) {
    const s = (await ecran(page, await vedere(page)))(p.x, p.y);
    await page.mouse.move(s.x, s.y, { steps: 2 });
    await page.mouse.click(s.x, s.y);
  }
  await expect(cote).toHaveCount(1);
  await expect(cote.first()).toHaveAttribute('data-text', '100');
  const v0 = await vedere(page);
  const la = await ecran(page, v0);
  // Alegerea cotei: un clic pe linia ei.
  const linie = la(70, 95);
  await page.mouse.click(linie.x, linie.y);
  await expect(strat).toHaveAttribute('data-aleasa', /.+/);
  // Primul deget pe capătul din dreapta, tras 60 px la dreapta: tragerea a pornit.
  const capat = la(120, 80);
  const cdp = await context.newCDPSession(page);
  const unu = (dx: number) => ({ x: capat.x + dx, y: capat.y, id: 1 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [unu(0)] });
  for (const dx of [10, 30, 60]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [unu(dx)] });
  await expect(strat).toHaveAttribute('data-trage', '');
  // Al doilea deget, apoi amândouă se depărtează și se ridică.
  const doi = (dx: number) => ({ x: capat.x - 150 - dx, y: capat.y + 80, id: 2 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [unu(60), doi(0)] });
  for (const k of [1, 2, 3, 4]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [unu(60 + 20 * k), doi(20 * k)] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
  await expect.poll(async () => (await vedere(page)).scara).not.toBeCloseTo(v0.scara, 3);
  // Nimic agățat: tragerea s-a lăsat, iar cota din document e cea de dinainte.
  await expect(strat).not.toHaveAttribute('data-trage', '');
  await expect(cote).toHaveCount(1);
  await expect(cote.first()).toHaveAttribute('data-text', '100');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
  await context.close();
});

/**
 * Unde elementul `l` se suprapune cu grupul de pe planșă, punctele unei grile de 5 × 5 (cu 2 px înăuntru) cad pe `l`: nimic de
 * pe planșă nu-l acoperă acolo. Întoarce punctele rele (gol: bine) și câte s-au judecat.
 */
async function libereLaGrup(l: Locator, grup: Locator): Promise<{ rele: string[]; judecate: number }> {
  const g = await cutie(grup);
  return l.evaluate((e, g) => {
    const r = e.getBoundingClientRect();
    const x0 = Math.max(r.left, g.x) + 2, x1 = Math.min(r.right, g.x + g.width) - 2;
    const y0 = Math.max(r.top, g.y) + 2, y1 = Math.min(r.bottom, g.y + g.height) - 2;
    const rele: string[] = [];
    let judecate = 0;
    if (x1 <= x0 || y1 <= y0) return { rele, judecate };
    for (let i = 0; i < 5; i += 1) for (let j = 0; j < 5; j += 1) {
      const x = x0 + ((x1 - x0) * i) / 4, y = y0 + ((y1 - y0) * j) / 4;
      const sus = document.elementFromPoint(x, y);
      judecate += 1;
      if (sus === null || !(sus === e || e.contains(sus))) rele.push(`${Math.round(x)},${Math.round(y)}: ${sus?.tagName ?? ''} ${sus?.getAttribute('class') ?? ''}`);
    }
    return { rele, judecate };
  }, g);
}

test('meniul de clic dreapta, deschis lângă butoanele de pe planșă, stă deasupra lor (recenzia 47515899312)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await cuAtelier(page);
  await deschide(page);
  const zona = await cutie(page.locator('.zona-libera'));
  const meniu = page.getByTestId('meniu-context');
  // La stânga zoomului, jos (meniul, deschis spre dreapta și urcat cât să încapă în fereastră, trece peste zoom), apoi sus, în
  // stânga (sub Lipire și Grilă). Din felia 28.1↑f, meniul nu se mai lipește de colțul zonei libere: plutește peste panouri.
  const z = await cutie(zoom(page));
  const stangaZoom = Math.min(z.x, ...await Promise.all((await zoom(page).locator('button').all()).map(async (b) => (await cutie(b)).x)));
  for (const [x, y, grup] of [[stangaZoom - 30, z.y + 10, zoom(page)], [zona.x + 6, zona.y + 6, ajutoare(page)]] as const) {
    await page.mouse.click(x, y, { button: 'right' });
    await expect(meniu).toBeVisible();
    const { rele, judecate } = await libereLaGrup(meniu, grup);
    expect(judecate, 'meniul ajunge peste grupul de pe planșă').toBe(25);
    expect(rele).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(meniu).toHaveCount(0);
  }
});

test('bara selecției, adusă lângă zoom, stă deasupra butoanelor de pe planșă (recenzia 47515899312)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await cuAtelier(page);
  await deschide(page);
  await adauga(page, 'dreptunghi');
  // Dreptunghiul tras cu mausul până când mijlocul marginii lui de jos stă chiar deasupra coloanei zoomului: bara selecției
  // se pune sub el, peste zoom.
  const z = await cutie(zoom(page));
  const la = await ecran(page, await vedere(page));
  const centru = la(70, 50), jos = la(70, 20);
  const dx = z.x + z.width / 2 - jos.x, dy = z.y - 10 - jos.y;
  await page.mouse.move(centru.x, centru.y);
  await page.mouse.down();
  await page.mouse.move(centru.x + dx / 2, centru.y + dy / 2, { steps: 4 });
  await page.mouse.move(centru.x + dx, centru.y + dy, { steps: 4 });
  await page.mouse.up();
  const bara = page.locator('.bara-selectie');
  await expect(bara).toBeVisible();
  const { rele, judecate } = await libereLaGrup(bara, zoom(page));
  expect(judecate, 'bara ajunge peste zoom').toBe(25);
  expect(rele).toEqual([]);
});

test('vederea 3D deschisă acoperă și butoanele de pe planșă: ele lucrează pe planșa 2D, ascunsă dedesubt', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await cuAtelier(page);
  await deschide(page);
  await adauga(page, 'dreptunghi');
  await expect(zoom(page)).toBeVisible();
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(page.getByTestId('vedere-3d')).toBeVisible();
  await expect(zoom(page)).toBeHidden();
  await expect(ajutoare(page)).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('vedere-3d')).toHaveCount(0);
  await expect(zoom(page)).toBeVisible();
  await expect(ajutoare(page).locator('[data-editare="lipire"]')).toBeVisible();
});
