import { test, expect, type Locator, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Frecările găsite de auditul cotelor (felia 10.4↑o, `docs/linii/audit-cote.md`), la 1280 × 720:
 * - bara plutitoare a selecției (Duplică, Șterge) stătea peste pânză și în unealta Cote, deci un clic pus pe un punct de sub ea
 *   o apăsa (în audit, un clic al unei cote în lanț a duplicat cercul ales) și acoperea sfatul uneltei;
 * - cipul măsurii, pus lângă cursor, cădea jos sub sfatul uneltei: cifra nu se vedea, iar „Păstrează” era pe jumătate acoperit;
 * - în panoul cotei, eticheta „Legătura” și „Textul” erau acoperite de valoare (coloana etichetei se strângea la zero).
 * Dreptunghiul de probă: „Adaugă dreptunghi” (100 × 60 din (20, 20)), deci vârfurile (20, 20), (120, 20), (120, 80), (20, 80).
 */
test.use({ locale: 'ro-RO', viewport: { width: 1280, height: 720 } });

type P = { readonly x: number; readonly y: number };
const strat = (page: Page) => page.getByTestId('strat-cote');
const baraSelectiei = (page: Page) => page.locator('.bara-selectie .insula');

async function clic(page: Page, p: P): Promise<void> {
  const s = (await ecran(page, await vedere(page)))(p.x, p.y);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  await page.mouse.click(s.x, s.y);
}

async function alegeCote(page: Page): Promise<void> {
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
}

/** Cutia unui element, cerută (altfel proba ar trece în gol). */
async function cutie(l: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const b = await l.boundingBox();
  expect(b, 'elementul are cutie').not.toBeNull();
  return b ?? { x: 0, y: 0, width: 0, height: 0 };
}

const seSuprapun = (a: { x: number; y: number; width: number; height: number }, b: typeof a): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('cu o formă aleasă, unealta Cote ascunde bara plutitoare a selecției; un clic sub locul ei pune punctul, nu duplică forma', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  // Cercul e ales (ultimul adăugat): bara lui stă sub el, în unealta Selecție.
  await expect(baraSelectiei(page)).toBeVisible();
  const loc = await cutie(baraSelectiei(page).locator('button').first());
  await alegeCote(page);
  await expect(baraSelectiei(page)).toBeHidden();
  // Un clic chiar unde era primul buton al barei (Duplică): începe cota (un punct, sau o latură întreagă la Automată), iar foaia
  // rămâne cu două piese.
  await page.mouse.move(loc.x + loc.width / 2, loc.y + loc.height / 2, { steps: 2 });
  await page.mouse.click(loc.x + loc.width / 2, loc.y + loc.height / 2);
  await expect(strat(page)).toHaveAttribute('data-puse', /^[12]$/);
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(2);
  // O cotă întreagă pe latura de sus: stratul cotelor rămâne pe pânză și după unealtă.
  await page.keyboard.press('Escape');
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 120, y: 80 });
  await clic(page, { x: 70, y: 95 });
  await expect(strat(page).locator('g[data-cota]')).toHaveCount(1);
  // Înapoi la Selecție, cu cercul ales din nou: bara se vede iar, cu cotele pe pânză.
  await page.locator('[data-unealta="selectie"]').click();
  await clic(page, { x: 70, y: 35 });
  await expect(page.getByTestId('strat-cote')).toHaveCount(1);
  await expect(baraSelectiei(page)).toBeVisible();
});

test('Măsoară jos pe foaie: cipul măsurii stă deasupra sfatului, cu cifra la vedere și „Păstrează” de apăsat', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await alegeCote(page);
  await page.getByTestId('cote-fel-masoara').click();
  // Al doilea punct, colțul din dreapta-jos: cipul, pus sub cursor, ar cădea pe rândul sfatului.
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 120, y: 20 });
  const cip = page.getByTestId('masura');
  await expect(cip).toContainText('116,619 mm');
  const sfat = await cutie(page.getByTestId('cote-sfat'));
  const c = await cutie(cip);
  expect(seSuprapun(c, sfat), `cipul ${JSON.stringify(c)} nu atinge sfatul ${JSON.stringify(sfat)}`).toBe(false);
  // „Păstrează” e chiar elementul de sub mijlocul lui: un clic acolo pune cota.
  const b = await cutie(page.getByTestId('masura-pastreaza'));
  const sub = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[data-testid="masura-pastreaza"]') !== null, [b.x + b.width / 2, b.y + b.height / 2] as const);
  expect(sub).toBe(true);
});

test('panoul cotei: etichetele rândurilor nu sunt acoperite de valori (Legătura, Textul, Distanța liniei)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await alegeCote(page);
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 120, y: 80 });
  await clic(page, { x: 70, y: 95 });
  await expect(strat(page).locator('g[data-cota]')).toHaveCount(1);
  // Un clic pe cifră (deasupra liniei de cotă, la y = 95) alege cota.
  await clic(page, { x: 70, y: 96 });
  await expect(strat(page)).toHaveAttribute('data-aleasa', /.+/);
  const panou = page.getByTestId('panou-cota');
  await expect(panou).toBeVisible();
  const randuri = panou.locator('.prop-rand');
  expect(await randuri.count()).toBeGreaterThan(4);
  for (const eticheta of ['Legătura', 'Textul', 'Distanța liniei']) {
    const r = randuri.filter({ has: page.locator('dt', { hasText: eticheta }) });
    await expect(r).toHaveCount(1);
    const dt = await cutie(r.locator('dt'));
    // Eticheta are loc pentru tot cuvântul ei (nu e strânsă la zero) …
    const nevoie = await r.locator('dt').evaluate((e) => e.scrollWidth);
    expect(dt.width, `„${eticheta}”: lățimea etichetei`).toBeGreaterThanOrEqual(nevoie - 1);
    // … și nicio parte a valorii (butoane, câmpuri, texte) nu stă peste ea.
    const parti = r.locator('dd *:is(button, input, select, output, span)');
    const n = await parti.count();
    expect(n, `„${eticheta}”: valoarea are părți`).toBeGreaterThan(0);
    // … iar valoarea stă în rândul ei, în panou (nu iese pe dreapta).
    const rand = await cutie(r);
    for (let i = 0; i < n; i += 1) {
      const p = await parti.nth(i).boundingBox();
      if (!p || p.width === 0) continue;
      expect(seSuprapun(dt, p), `„${eticheta}”: partea ${i} ${JSON.stringify(p)} peste eticheta ${JSON.stringify(dt)}`).toBe(false);
      expect(p.x + p.width, `„${eticheta}”: partea ${i} ${JSON.stringify(p)} iese din rândul ${JSON.stringify(rand)}`).toBeLessThanOrEqual(rand.x + rand.width + 0.5);
    }
  }
});
