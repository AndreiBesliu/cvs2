import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { adauga, ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import type { RetetaStrat } from '../../src/model/document.ts';
import { formaDinReteta } from '../../src/relief/reteta.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';

/**
 * Netezirea și subțierea pe strat, în aplicația construită (ADR 0325 §4, felia 19.1↑g), și pantele pereților (§5, 19.1↑h-1): relieful din imagine (160 × 80 mm, 64 × 32
 * de celule de 2,5 mm, cele 32 de coloane din stânga la 5 mm, restul la 0) și cupola de 6 mm din cercul R15 din (70, 50). Pe cupolă
 * (un strat care adună), golul netezirii se umple implicit; netezită cu raza 5 de două ori, apoi subțiată cu o celulă, fiecare hartă
 * e cea pe care o dă și Node, iar înălțimile compusului se văd pe hârtie (jumătatea imaginii plus stratul). Conturul crește la
 * netezire și scade la subțiere. Refuzurile: de câte ori 0 (înaintea calculului), o rază sub o celulă (de la worker). Anularea
 * întoarce netezirea; cu stratul pus pe „cel mai înalt”, golul implicit devine „rămâne gol”. Pantele pereților (felia 19.1↑h-1) pe
 * aceeași cupolă, la 60°: harta din Node, conturul care crește, vârful care rămâne; un unghi de 90°, refuzat înaintea calculului.
 */

test.use({ locale: 'ro-RO' });

type Strat = { readonly id: string; readonly nume?: string; readonly mod: string; readonly vizibil: boolean; readonly dale: string; readonly reteta?: RetetaStrat };
type Salvat = { piese: Array<{ radacina: { copii?: Array<{ forma: { tip: string; nx: number; ny: number; celula: number; straturi?: Strat[] } }> } }> };
const relief = (text: string): { readonly nx: number; readonly ny: number; readonly celula: number; readonly straturi: Strat[] } => {
  const d = JSON.parse(text) as Salvat;
  for (const p of d.piese) for (const c of p.radacina.copii ?? []) if (c.forma.tip === 'relief') return { ...c.forma, straturi: c.forma.straturi ?? [] };
  throw new Error('fără relief');
};
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
type StratNode = { readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string; readonly v: Float32Array };
const strat = (r: RaspunsRelief, nx: number, ny: number): StratNode => {
  if (!r.ok || r.tip !== 'din-imagine') throw new Error(JSON.stringify(r));
  const h = hartaDinText(r.harta), d = h ? daleDinHarta(h, (a) => r.octeti[a]) : null;
  if (!d?.ok) throw new Error('dalele');
  return { harta: r.harta, octeti: { ...r.octeti }, amprenta: r.amprenta, v: grilaDinDale(nx, ny, d.dale) };
};
const pline = (v: Float32Array): number => v.reduce((s, x) => (x === x ? s + 1 : s), 0);
/** Înălțimile compusului pe hârtie: jumătatea imaginii (5 în stânga, 0 în dreapta) plus stratul (golul nu-l atinge). */
const inaltimiText = (v: Float32Array, nx: number): string => {
  let jos = Infinity, sus = -Infinity;
  for (let k = 0; k < v.length; k++) { const x = v[k]!, z = (k % nx < nx / 2 ? 5 : 0) + (x === x ? x : 0); jos = Math.min(jos, z); sus = Math.max(sus, z); }
  return `de la ${jos.toFixed(2)} la ${sus.toFixed(2)} mm`.replaceAll('.', ',');
};

type Operatie = { fel: 'netezire'; raza: number; ori: number; umple: boolean } | { fel: 'offset'; r: number } | { fel: 'panta'; unghi: number; umple: boolean };

/** Relieful din imagine și cupola din cerc (stratul de sus, în modul „adună”), cu harta ei din Node; apoi doar relieful ales. */
async function cuCupola(page: Page): Promise<{ readonly g: { nx: number; ny: number; celula: number }; readonly cupola: Strat; readonly dom: StratNode }> {
  await page.goto('/');
  await importaRelief(page, 160);
  await adauga(page, 'cerc');
  await randuri(page).first().click();
  await expect(page.locator('[data-editare="lipire"]')).toBeAttached();
  const pe = (await ecran(page, await vedere(page)))(85, 50);
  await page.keyboard.down('Shift');
  await page.mouse.click(pe.x, pe.y);
  await page.keyboard.up('Shift');
  const forma = page.getByTestId('prop-relief-forma');
  await forma.locator('[data-camp="relief-forma-profil"]').selectOption('cupola');
  await forma.locator('[data-camp="relief-forma-inaltime"]').fill('6');
  await forma.locator('[data-camp="relief-forma-start"]').fill('0');
  await forma.locator('[data-camp="relief-forma-scara"]').fill('1');
  await forma.locator('[data-camp="relief-forma-limita"]').fill('');
  await forma.locator('[data-buton="relief-din-forma"]').click();
  await expect(page.getByTestId('relief-forma-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 2)).straturi.length).toBe(2);
  const r0 = relief(await documentSalvat(page, 2)), cupola = r0.straturi[1]!, g = { nx: r0.nx, ny: r0.ny, celula: r0.celula };
  if (!cupola.reteta) throw new Error('cupola fără rețetă');
  const dom = strat(await reliefInBazin({ tip: 'din-forma', ...g, ...formaDinReteta(cupola.reteta) }), g.nx, g.ny);
  expect(dom.amprenta).toBe(cupola.dale);
  await randuri(page).first().click();
  return { g, cupola, dom };
}
const cere = (g: { nx: number; ny: number; celula: number }, s: StratNode, o: Operatie) =>
  reliefInBazin({ tip: 'operatie', ...g, strat: { mod: 'aduna', vizibil: true, harta: s.harta, octeti: s.octeti }, operatie: o });

test('netezirea și subțierea pe cupolă: hărțile din Node, compusul pe hârtie, conturul; refuzurile; anularea; golul după mod', async ({ page }) => {
  const { g, cupola, dom } = await cuCupola(page);

  // Doar relieful ales: netezirea pe stratul de sus, cu golul umplut (stratul adună).
  const op = page.getByTestId('prop-relief-operatii'), stare = page.getByTestId('relief-op-stare');
  await expect(op.locator('[data-camp="relief-op-strat"]')).toHaveValue(cupola.id);
  await op.locator('[data-camp="relief-op-fel"]').selectOption('netezire');
  await expect(op.locator('[data-camp="relief-op-gol"]')).toHaveValue('umple');
  await expect(page.getByTestId('relief-op-nota')).toContainText('Volumul stratului rămâne același');
  // Refuzurile: de câte ori 0, înaintea calculului; o rază sub o celulă (2,5 mm), de la worker.
  await op.locator('[data-camp="relief-op-ori"]').fill('0');
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(stare).toHaveText('„De câte ori” trebuie să fie un număr întreg de la 1 la 20.');
  await op.locator('[data-camp="relief-op-ori"]').fill('2');
  await op.locator('[data-camp="relief-op-raza"]').fill('1,5');
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'refuz', { timeout: 30_000 });
  await expect(stare).toContainText('raza netezirii e mai mică decât o celulă a reliefului (2,5 mm)');
  await op.locator('[data-camp="relief-op-raza"]').fill('5');
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect(page.getByTestId('relief-op-copt')).toHaveCount(0);
  await expect.poll(async () => relief(await documentSalvat(page, 3)).straturi[1]?.dale).not.toBe(cupola.dale);
  const net = relief(await documentSalvat(page, 3)).straturi[1]!;
  expect([net.id, net.nume, net.mod, 'reteta' in net]).toEqual([cupola.id, 'Cupolă', 'aduna', false]);
  const n = strat(await cere(g, dom, { fel: 'netezire', raza: 5, ori: 2, umple: true }), g.nx, g.ny);
  expect(net.dale, 'netezirea: harta din browser = harta din Node').toBe(n.amprenta);
  expect(pline(n.v), 'golul umplut: conturul crește').toBeGreaterThan(pline(dom.v));
  const inaltimi = page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Înălțimile' }).locator('dd');
  const zNet = inaltimiText(n.v, g.nx);
  await expect(inaltimi).toHaveText(zNet);

  // Subțierea cu o celulă: conturul scade.
  await op.locator('[data-camp="relief-op-fel"]').selectOption('offset');
  await expect(page.getByTestId('relief-op-nota')).toContainText('subțierea îl micșorează');
  await op.locator('[data-camp="relief-op-sens"]').selectOption('subtiaza');
  await op.locator('[data-camp="relief-op-distanta"]').fill('2,5');
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 4)).straturi[1]?.dale).not.toBe(net.dale);
  const sub = relief(await documentSalvat(page, 4)).straturi[1]!, s = strat(await cere(g, n, { fel: 'offset', r: -2.5 }), g.nx, g.ny);
  expect(sub.dale, 'subțierea: harta din browser = harta din Node').toBe(s.amprenta);
  expect(pline(s.v), 'subțiat: conturul scade').toBeLessThan(pline(n.v));
  await expect(inaltimi).toHaveText(inaltimiText(s.v, g.nx));

  // Anularea întoarce netezirea.
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(inaltimi).toHaveText(zNet);
  // Cu stratul pus pe „cel mai înalt”, golul netezirii, neales de om, devine „rămâne gol”.
  await page.locator(`[data-strat="${cupola.id}"] [data-camp="strat-mod"]`).selectOption('inalt');
  await op.locator('[data-camp="relief-op-fel"]').selectOption('netezire');
  await expect(op.locator('[data-camp="relief-op-gol"]')).toHaveValue('ramane');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('pantele pereților pe cupolă, la 60°: harta din Node, conturul crește, vârful rămâne; unghiul de 90°, refuzat', async ({ page }) => {
  const { g, cupola, dom } = await cuCupola(page);
  const op = page.getByTestId('prop-relief-operatii'), stare = page.getByTestId('relief-op-stare');
  await op.locator('[data-camp="relief-op-fel"]').selectOption('panta');
  await expect(op.locator('[data-camp="relief-op-gol"]')).toHaveValue('umple');
  await expect(page.getByTestId('relief-op-nota')).toContainText('vârfurile rămân');
  await op.locator('[data-camp="relief-op-unghiPanta"]').fill('90');
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(stare).toHaveText('„Unghiul față de verticală (°)” trebuie să fie sub 90°.');
  // La 60°, panta cea mai mare e cot 60° ≈ 0,58: marginea cupolei (pe celule de 2,5 mm, ~0,96) e mai abruptă.
  await expect(op.locator('[data-camp="relief-op-strat"]')).toHaveValue(cupola.id);
  await op.locator('[data-camp="relief-op-unghiPanta"]').fill('60');
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 3)).straturi[1]?.dale).not.toBe(cupola.dale);
  const nou = relief(await documentSalvat(page, 3)).straturi[1]!, p = strat(await cere(g, dom, { fel: 'panta', unghi: 60, umple: true }), g.nx, g.ny);
  expect(nou.dale, 'pantele: harta din browser = harta din Node').toBe(p.amprenta);
  expect(pline(p.v), 'pereții se întind în afară: conturul crește').toBeGreaterThan(pline(dom.v));
  const varf = (v: Float32Array): number => v.reduce((m, x) => (x === x && x > m ? x : m), -Infinity);
  expect(varf(p.v), 'vârful rămâne').toBe(varf(dom.v));
  const inaltimi = page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Înălțimile' }).locator('dd');
  await expect(inaltimi).toHaveText(inaltimiText(p.v, g.nx));
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
