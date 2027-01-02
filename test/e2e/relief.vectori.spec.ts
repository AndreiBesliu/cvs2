import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { conturElement, esteContur } from '../../src/model/forme.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { Vectori } from '../../src/jobs/calculRelief.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';
import { spreGrila } from '../../src/relief/vectori.ts';

/**
 * Relieful din vectori, în aplicația construită (ADR 0380, felia 21.E↑): relieful din imagine (160 × 80 mm, celula de 1,25 mm,
 * jumătatea stângă la 5 mm, cea dreaptă la 0), calea (o linie de la (20, 20) la (140, 20)) și profilul (o linie de la (40, 60)
 * la (60, 50): 20 mm lățime, 10 mm înălțime, mai înalt la stânga), aleși în ordinea aceasta (Shift + clic). „Extrudare”, centrat,
 * pune un strat nou, vizibil, „adună”, numit „Extrudare”, cu harta din Node (aceeași hartă în browser și în Node, ADR 0310 §3).
 * Apoi Spin (conul de rază 20 în jurul capătului din stânga al bazei, (40, 50)), cu calea sărită și spusă. Un profil care nu
 * atinge relieful e refuzat, cu motivul. Anularea scoate straturile. Două șine (liniile de la y = 20 și y = 45) și același profil
 * dau stratul „Două șine”, cu harta din Node.
 */

test.use({ locale: 'ro-RO' });

type Strat = { readonly id: string; readonly nume?: string; readonly mod: string; readonly vizibil: boolean; readonly dale: string };
type Salvat = { piese: Array<{ radacina: { tip: string; forma?: { tip: string; straturi?: Strat[] }; copii?: Array<{ forma: { tip: string; straturi?: Strat[] } }> } }> };
const straturi = (text: string): Strat[] => {
  const d = JSON.parse(text) as Salvat;
  for (const p of d.piese) {
    for (const c of [p.radacina, ...(p.radacina.copii ?? [])]) if (c.forma?.tip === 'relief') return c.forma.straturi ?? [];
  }
  return [];
};

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

/** O linie trasă cu unealta Linie, de la a la b (mm pe foaie), cu lipirea pornită (capetele cad exact pe grilă). */
async function linie(page: Page, a: { x: number; y: number }, b: { x: number; y: number }): Promise<void> {
  await page.locator('[data-unealta="linie"]').click();
  const e = await ecran(page, await vedere(page)), [sa, sb] = [e(a.x, a.y), e(b.x, b.y)];
  await page.mouse.move(sa.x, sa.y);
  await page.mouse.down();
  await page.mouse.move((sa.x + sb.x) / 2, (sa.y + sb.y) / 2, { steps: 4 });
  await page.mouse.move(sb.x, sb.y, { steps: 4 });
  await page.mouse.up();
}

/** Shift + clic pe foaie, în (x, y) mm. */
async function shiftClic(page: Page, x: number, y: number): Promise<void> {
  const pe = (await ecran(page, await vedere(page)))(x, y);
  await page.keyboard.down('Shift');
  await page.mouse.click(pe.x, pe.y);
  await page.keyboard.up('Shift');
}

/** Stratul calculat în Node din documentul salvat, cu aceeași cerere: amprenta și valorile lui. */
async function inNode(text: string, fel: 'extrudare' | 'spin' | 'turn' | 'sine'): Promise<{ readonly amprenta: string; readonly valori: Float32Array; readonly nx: number; readonly celula: number }> {
  const r = incarca(JSON.parse(text));
  if (!r.ok) throw new Error(r.motiv);
  const lume = elementeFoaie(r.doc, 0), rel = lume.find((e) => e.forma.tip === 'relief');
  if (!rel || rel.forma.tip !== 'relief') throw new Error('fără relief');
  const linii = lume.filter(esteContur).map(conturElement);
  const orizontale = linii.filter((c) => c.varfuri[0]!.p.y === c.varfuri[1]!.p.y).sort((a, b) => a.varfuri[0]!.p.y - b.varfuri[0]!.p.y);
  const cale = orizontale[0], profil = linii.find((c) => c.varfuri[0]!.p.y !== c.varfuri[1]!.p.y);
  if (!cale || !profil) throw new Error('fără cale sau profil');
  const G = spreGrila(rel.matrice), f = rel.forma, m = rel.matrice;
  if (!G) throw new Error('matricea');
  const inaltime = { start: 0, scara: 1 };
  // Două șine: liniile orizontale, de sus în jos pe foaie (în ordinea în care le alege proba).
  const vectori: Vectori = fel === 'extrudare'
    ? { fel, cale, profil, asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte', ...inaltime }
    : fel === 'sine' ? { fel, sina1: cale, sina2: orizontale[1] ?? cale, profil, inaltimeSine: 'scalata', ...inaltime }
      : fel === 'spin' ? { fel, profil, ...inaltime } : { fel: 'turn', profil, ...inaltime };
  const n = await reliefInBazin({ tip: 'din-vectori', nx: f.nx, ny: f.ny, celula: f.celula, celulaFoaie: f.celula * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), spreGrila: G, vectori });
  if (!n.ok || n.tip !== 'din-imagine') throw new Error(JSON.stringify(n));
  const h = hartaDinText(n.harta), d = h ? daleDinHarta(h, (a) => n.octeti[a]) : null;
  if (!d?.ok) throw new Error('dalele');
  return { amprenta: n.amprenta, valori: grilaDinDale(f.nx, f.ny, d.dale), nx: f.nx, celula: f.celula };
}

test('relieful, calea și profilul, aleși: extrudarea și Spin-ul sunt straturi vizibile, cu harta din Node; anularea le scoate', async ({ page }) => {
  test.setTimeout(90_000); // două straturi calculate în worker și refăcute în Node, plus importul reliefului
  await page.goto('/');
  await importaRelief(page, 160, 128);
  await page.locator('[data-editare="lipire"]').click();
  await linie(page, { x: 20, y: 20 }, { x: 140, y: 20 });
  await linie(page, { x: 40, y: 60 }, { x: 60, y: 50 });
  await expect(randuri(page)).toHaveCount(3);
  await page.locator('[data-unealta="selectie"]').click();
  // Ordinea alegerii: relieful, calea, profilul (ultimul ales).
  await randuri(page).first().click();
  await shiftClic(page, 80, 20);
  await expect(page.getByTestId('prop-relief-vectori')).toBeVisible();
  // Doar calea aleasă: e ultima, deci e luată drept profil; la extrudare lipsește calea.
  await expect(page.getByTestId('relief-vectori-roluri')).toHaveText('Pentru extrudare, alege calea înaintea profilului (Shift + clic).');
  await expect(page.locator('[data-buton="relief-din-vectori"]')).toBeDisabled();
  await shiftClic(page, 50, 55);
  await expect(randuri(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(3);
  const sectiune = page.getByTestId('prop-relief-vectori');
  await expect(page.getByTestId('relief-vectori-roluri')).toHaveText('Profilul: ultima formă aleasă; calea: forma aleasă înaintea lui (deschisă).');
  await expect(sectiune.locator('[data-camp="relief-vectori-fel"]')).toHaveValue('extrudare');
  await expect(sectiune.locator('[data-camp="relief-vectori-asezare"]')).toHaveValue('mijloc');
  await expect(sectiune.locator('[data-camp="relief-vectori-colturi"]')).toHaveValue('ascutite');
  await expect(sectiune.locator('[data-camp="relief-vectori-capete"]')).toHaveValue('drepte');
  // Un câmp greșit se spune înaintea calculului.
  await sectiune.locator('[data-camp="relief-vectori-scara"]').fill('0');
  await sectiune.locator('[data-buton="relief-din-vectori"]').click();
  await expect(page.getByTestId('relief-vectori-stare')).toHaveAttribute('data-stare', 'camp');
  await expect(page.getByTestId('relief-vectori-stare')).toHaveText('„Scara” trebuie să fie mai mare decât 0.');
  await sectiune.locator('[data-camp="relief-vectori-scara"]').fill('1');
  await sectiune.locator('[data-buton="relief-din-vectori"]').click();
  await expect(page.getByTestId('relief-vectori-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect(page.getByTestId('relief-vectori-stare')).toContainText('Stratul „Extrudare” e gata');
  await expect.poll(async () => straturi(await documentSalvat(page, 4)).map((s) => [s.nume ?? null, s.mod, s.vizibil]))
    .toEqual([['jumatati.png', 'aduna', true], ['Extrudare', 'aduna', true]]);
  const text = await documentSalvat(page, 4), n = await inNode(text, 'extrudare');
  expect(straturi(text)[1]!.dale, 'harta din browser = harta din Node').toBe(n.amprenta);
  // Compusul pe hârtie: jumătatea stângă la 5 mm (x < 80) plus stratul; vârful lui, ca în panoul reliefului.
  let max = 0;
  n.valori.forEach((v, k) => { if (v === v) max = Math.max(max, v + (((k % n.nx) + 0.5) * n.celula < 80 ? 5 : 0)); });
  expect(max).toBeGreaterThan(14);
  // Spin: profilul rotit în jurul capătului din stânga al bazei; calea e sărită (și spusă).
  await sectiune.locator('[data-camp="relief-vectori-fel"]').selectOption('spin');
  await expect(page.getByTestId('relief-vectori-roluri')).toHaveText('Profilul: ultima formă aleasă, citită ca grafic pe foaie (X lățimea, Y înălțimea). O formă aleasă în plus e sărită.');
  await expect(sectiune.locator('[data-camp="relief-vectori-360"]')).toBeChecked();
  await sectiune.locator('[data-buton="relief-din-vectori"]').click();
  await expect(page.getByTestId('relief-vectori-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => straturi(await documentSalvat(page, 5)).map((s) => s.nume ?? null)).toEqual(['jumatati.png', 'Extrudare', 'Spin']);
  const t2 = await documentSalvat(page, 5);
  expect(straturi(t2)[2]!.dale, 'conul: harta din browser = harta din Node').toBe((await inNode(t2, 'spin')).amprenta);
  // Doar relieful ales: lista straturilor (cu vectorii aleși alături, panoul arată selecția, nu straturile).
  await randuri(page).first().click();
  await expect(page.getByTestId('prop-relief-straturi').locator('li')).toHaveCount(3);
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(page.getByTestId('prop-relief-straturi').locator('li')).toHaveCount(2);
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(page.getByTestId('prop-relief-straturi').locator('li')).toHaveCount(1);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('un profil a cărui rotire nu atinge relieful e refuzat, cu motivul spus; relieful rămâne cu un strat', async ({ page }) => {
  await page.goto('/');
  await importaRelief(page, 160, 128);
  await page.locator('[data-editare="lipire"]').click();
  // Profilul departe de relief: Turn-ul lui (corpul culcat pe baza lui, la y = 120) nu atinge nicio celulă.
  await linie(page, { x: 20, y: 130 }, { x: 60, y: 120 });
  await page.locator('[data-unealta="selectie"]').click();
  await randuri(page).first().click();
  await shiftClic(page, 40, 125);
  const sectiune = page.getByTestId('prop-relief-vectori');
  await sectiune.locator('[data-camp="relief-vectori-fel"]').selectOption('turn');
  await sectiune.locator('[data-buton="relief-din-vectori"]').click();
  await expect(page.getByTestId('relief-vectori-stare')).toHaveAttribute('data-stare', 'forma', { timeout: 30_000 });
  await expect(page.getByTestId('relief-vectori-stare')).toHaveText('Stratul nu cuprinde centrul niciunei celule a reliefului: pune vectorii peste relief.');
  await randuri(page).first().click();
  await expect(page.getByTestId('prop-relief-straturi').locator('li')).toHaveCount(1);
});

test('două șine și profilul, aleși: stratul „Două șine”, cu harta din Node', async ({ page }) => {
  test.setTimeout(90_000); // stratul calculat în worker și refăcut în Node, plus importul reliefului
  await page.goto('/');
  await importaRelief(page, 160, 128);
  await page.locator('[data-editare="lipire"]').click();
  await linie(page, { x: 20, y: 20 }, { x: 140, y: 20 });
  await linie(page, { x: 20, y: 45 }, { x: 140, y: 45 });
  await linie(page, { x: 40, y: 60 }, { x: 60, y: 50 });
  await expect(randuri(page)).toHaveCount(4);
  await page.locator('[data-unealta="selectie"]').click();
  // Ordinea alegerii: relieful, prima șină, a doua, profilul (ultimul ales).
  await randuri(page).first().click();
  await shiftClic(page, 80, 20);
  await shiftClic(page, 80, 45);
  await shiftClic(page, 50, 55);
  const sectiune = page.getByTestId('prop-relief-vectori');
  await sectiune.locator('[data-camp="relief-vectori-fel"]').selectOption('sine');
  await expect(page.getByTestId('relief-vectori-roluri')).toHaveText('Profilul: ultima formă aleasă; șinele: cele două forme alese înaintea lui (deschise).');
  await expect(sectiune.locator('[data-camp="relief-vectori-inaltimeSine"]')).toHaveValue('scalata');
  await sectiune.locator('[data-buton="relief-din-vectori"]').click();
  await expect(page.getByTestId('relief-vectori-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => straturi(await documentSalvat(page, 5)).map((s) => s.nume ?? null)).toEqual(['jumatati.png', 'Două șine']);
  const text = await documentSalvat(page, 5), n = await inNode(text, 'sine');
  expect(straturi(text)[1]!.dale, 'harta din browser = harta din Node').toBe(n.amprenta);
  // Între șine, profilul (20 mm lățime, 10 înălțime, mai înalt la prima șină) întins pe 25 mm, cu înălțimea scalată cu 25 / 20:
  // în celula de la (80, 21,875), w = 0,075, u = 1,5, h = 9,25, scalată 11,5625 (păstrată ar fi 9,25).
  const j = Math.floor(21.25 / n.celula), i = Math.floor(80 / n.celula);
  expect(Math.abs(n.valori[j * n.nx + i]! - 11.5625)).toBeLessThan(0.01);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
