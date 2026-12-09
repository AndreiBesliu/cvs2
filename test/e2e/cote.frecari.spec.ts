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

test('Măsoară pe un colț jos pe foaie: cipul unghiului stă și el deasupra sfatului (recenzia lui 10.4↑o)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await alegeCote(page);
  await page.getByTestId('cote-fel-masoara').click();
  // Cursorul pe colțul din dreapta-jos (120, 20): unghiul lui, fără clic, într-un cip pus sub cursor.
  const s = (await ecran(page, await vedere(page)))(120, 20);
  await page.mouse.move(s.x, s.y, { steps: 3 });
  const cip = page.getByTestId('masura-colt');
  await expect(cip).toContainText('90');
  const sfat = await cutie(page.getByTestId('cote-sfat'));
  const c = await cutie(cip);
  expect(seSuprapun(c, sfat), `cipul ${JSON.stringify(c)} nu atinge sfatul ${JSON.stringify(sfat)}`).toBe(false);
  // Cipul e doar de citit: un clic chiar pe el ajunge la pânză și pune primul punct al măsurii (cipul nu-l ia).
  const sub = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[data-testid="masura-colt"]') !== null, [c.x + c.width / 2, c.y + c.height / 2] as const);
  expect(sub, 'sub mijlocul cipului e pânza, nu cipul').toBe(false);
  await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
  // Primul punct pus: măsura începe (cipul ei urmează cursorul), iar cipul colțului pleacă.
  await expect(page.getByTestId('masura')).toBeVisible();
  await expect(cip).toHaveCount(0);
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

/**
 * Recenzia lui 10.4↑o (48266461435): eticheta ținută pe un rând (max-content) împingea câmpul numeric (6rem și unitatea) afară din
 * panou pe rândurile cu etichete lungi: „Locul cifrei (de la cerc)” la rază și diametru, „Figure position (from the circle)” în
 * engleză, abaterile toleranței. Proba: pe fiecare fel de cotă (liniară, rază, diametru, unghi), cu toleranța cu abateri, în
 * ambele limbi, cu fontul lat, și în Atelier, nimic din panoul cotei nu iese din el și nicio valoare nu stă peste eticheta ei.
 */
const LAT = "Verdana, 'DejaVu Sans', sans-serif";
const pePolar = (c: P, r: number, grade: number): P => ({ x: c.x + r * Math.cos((grade * Math.PI) / 180), y: c.y + r * Math.sin((grade * Math.PI) / 180) });

async function panouIntreg(page: Page, cum: string): Promise<void> {
  const panou = page.getByTestId('panou-cota');
  await expect(panou).toBeVisible();
  // Toleranța cu abateri: rândurile „Abaterea de sus / de jos” (cele mai lungi etichete, cu câmp numeric).
  await panou.locator('[data-camp="cota-toleranta-fel"]').selectOption('abateri');
  await expect(panou.locator('[data-camp="cota-toleranta-jos"]')).toHaveCount(1);
  const rez = await panou.evaluate((sec) => {
    const p = sec.getBoundingClientRect();
    const rele: string[] = [];
    // Panoul (și ce îl derulează) nu are derulare pe orizontală.
    for (let e: Element | null = sec; e; e = e.parentElement) {
      if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') rele.push(`derulare ${e.className} ${e.scrollWidth}>${e.clientWidth}`);
      if (e.classList.contains('proprietati')) break;
    }
    for (const r of sec.querySelectorAll('.prop-rand')) {
      const dt = r.querySelector('dt')?.getBoundingClientRect(), eticheta = r.querySelector('dt')?.textContent ?? '';
      for (const x of r.querySelectorAll('dd *')) {
        const b = x.getBoundingClientRect();
        if (b.width === 0 || b.height === 0) continue;
        if (b.right > p.right + 0.5) rele.push(`„${eticheta}”: ${x.tagName} iese cu ${(b.right - p.right).toFixed(1)} px`);
        if (dt && b.left < dt.right - 0.5 && dt.left < b.right && b.top < dt.bottom && dt.top < b.bottom) rele.push(`„${eticheta}”: ${x.tagName} peste etichetă`);
      }
      if (dt && r.querySelector('dt') && (r.querySelector('dt') as HTMLElement).scrollWidth > dt.width + 1) rele.push(`„${eticheta}”: eticheta tăiată`);
    }
    return { n: sec.querySelectorAll('.prop-rand').length, rele };
  });
  expect(rez.n, `${cum}: rândurile panoului`).toBeGreaterThan(6);
  expect(rez.rele, cum).toEqual([]);
}

async function alegeDinLista(page: Page, k: number): Promise<void> {
  const lista = page.getByTestId('lista-cote');
  if (await lista.locator('[data-cota-lista]').count() === 0) await lista.getByTestId('lista-cote-comuta').click();
  await lista.locator('[data-cota-lista]').nth(k).click();
  await expect(strat(page)).toHaveAttribute('data-aleasa', /.+/);
}

for (const caz of [
  { nume: 'română, fontul lat', locale: 'ro-RO', atelier: false },
  { nume: 'engleză, fontul lat', locale: 'en-US', atelier: false },
  { nume: 'engleză, fontul lat, în Atelier', locale: 'en-US', atelier: true },
] as const) {
  test.describe(caz.nume, () => {
    test.use({ locale: caz.locale });
    test(`panoul cotei: liniară, rază, diametru și unghi, cu abateri; nimic nu iese din panou (${caz.nume})`, async ({ page }) => {
      test.setTimeout(60_000); // patru cote, fiecare aleasă și judecată, cu toleranța schimbată: ~25 s în CI
      if (caz.atelier) await page.addInitScript(() => { localStorage.setItem('cncvs2.aranjament', '{"v":1,"aranjament":"atelier","densitate":"mare"}'); });
      await page.goto('/');
      await page.evaluate((f) => { document.documentElement.style.setProperty('--font', f); }, LAT);
      // Dreptunghiul cu colțurile rotunjite (20): colțul din stânga-jos e un arc cu centrul în (40, 40).
      await adauga(page, 'dreptunghi');
      const colt = page.locator('[data-camp="forma-raza-colt"]');
      await colt.fill('20');
      await colt.press('Enter');
      await alegeCote(page);
      const cote = strat(page).locator('g[data-cota]');
      // Liniară, pe latura de jos (dreaptă între x = 40 și 100).
      await page.getByTestId('cote-fel-orizontala').click();
      await clic(page, { x: 40, y: 20 });
      await clic(page, { x: 100, y: 20 });
      await clic(page, { x: 70, y: 8 });
      await expect(cote).toHaveCount(1);
      // Raza și diametrul, pe arcul colțului.
      for (const [fel, n, unghi] of [['raza', 2, 225], ['diametru', 3, 210]] as const) {
        await page.getByTestId(`cote-fel-${fel}`).click();
        await clic(page, pePolar({ x: 40, y: 40 }, 20, unghi));
        await clic(page, pePolar({ x: 40, y: 40 }, 32, unghi));
        await expect(cote).toHaveCount(n);
      }
      // Unghiul, lângă colțul din dreapta-sus: colțul e rotunjit (raza 20, ca toate), deci vârful (119,5; 79,5) e un punct liber,
      // iar celelalte două stau pe porțiunile drepte ale laturilor de sus și din dreapta; apoi arcul.
      await page.getByTestId('cote-fel-unghi').click();
      await clic(page, { x: 119.5, y: 79.5 });
      await clic(page, { x: 70, y: 79.5 });
      await clic(page, { x: 119.5, y: 50 });
      await clic(page, { x: 110, y: 70 });
      await expect(cote).toHaveCount(4);
      // Felul fiecărei cote, citit de pe desenul ei (`data-cota` al panoului e doar id-ul): exact cele patru, în ordinea punerii.
      const feluri = await cote.evaluateAll((g) => g.map((e) => e.getAttribute('data-fel')));
      expect(feluri).toEqual(['orizontala', 'raza', 'diametru', 'unghi']);
      const locul = caz.locale === 'en-US' ? 'Figure position (from the circle)' : 'Locul cifrei (de la cerc)';
      for (let k = 0; k < 4; k += 1) {
        await page.keyboard.press('Escape');
        await alegeDinLista(page, k);
        const panou = page.getByTestId('panou-cota');
        // Panoul e al cotei alese, cu felul ei (rândul „Locul cifrei”, pentru care a fost reparația, doar la rază și diametru).
        const id = await panou.getAttribute('data-cota');
        await expect(strat(page).locator(`g[data-cota="${id ?? ''}"]`)).toHaveAttribute('data-fel', feluri[k] ?? '');
        await expect(panou.locator('dt', { hasText: locul })).toHaveCount(feluri[k] === 'raza' || feluri[k] === 'diametru' ? 1 : 0);
        await panouIntreg(page, `${caz.nume}, cota ${k + 1} (${feluri[k] ?? ''})`);
      }
    });
  });
}
