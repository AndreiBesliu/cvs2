import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { adauga, ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import type { RetetaStrat } from '../../src/model/document.ts';
import { operatieDinAlegere } from '../../src/relief/operatii.ts';
import { formaDinReteta } from '../../src/relief/reteta.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';

/**
 * Operațiile pe strat, în aplicația construită (ADR 0325 §4, felia 19.1↑f): relieful din imagine (160 × 80 mm, 64 × 32 de
 * celule, cele 32 de coloane din stânga la 5 mm, restul la 0) și cupola de 6 mm din cercul R15 din (70, 50), care trece și în
 * jumătatea de 0 mm. Negativul pe cupolă: vârful compusului rămâne 5, iar cel mai jos punct e jumătatea imaginii plus negativul
 * cupolei, socotit din harta lui. Stratul își pierde rețeta (spus înainte): e copt. Apoi un plan prin trei puncte, în locul valorilor stratului.
 * Fiecare hartă e cea pe care o dă și Node: cupola din rețetă, negativul, apoi planul, dus în grilă cu matricea reliefului din
 * documentul salvat, după ce relieful a fost mutat. O limită peste tot stratul nu face niciun pas. Refuzurile: trei puncte pe o
 * dreaptă, un câmp greșit. Anularea întoarce negativul.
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
const strat = (r: RaspunsRelief): { readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string } => {
  if (!r.ok || r.tip !== 'din-imagine') throw new Error(JSON.stringify(r));
  return { harta: r.harta, octeti: { ...r.octeti }, amprenta: r.amprenta };
};

test('negativul pe cupolă: compusul pe hârtie, stratul copt, harta din Node; planul prin trei puncte; refuzurile; anularea', async ({ page }) => {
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
  const r0 = relief(await documentSalvat(page, 2)), cupola = r0.straturi[1]!;
  if (!cupola.reteta) throw new Error('cupola fără rețetă');

  // Doar relieful ales: operațiile pe strat, cu stratul de sus ales, care își pierde rețeta.
  await randuri(page).first().click();
  const op = page.getByTestId('prop-relief-operatii');
  await expect(op.locator('[data-camp="relief-op-strat"]')).toHaveValue(cupola.id);
  await expect(page.getByTestId('relief-op-copt')).toContainText('„Cupolă” își pierde rețeta');
  await op.locator('[data-camp="relief-op-fel"]').selectOption('negativ');
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(page.getByTestId('relief-op-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect(page.getByTestId('relief-op-copt')).toHaveCount(0);
  const inaltimi = page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Înălțimile' }).locator('dd');
  await expect.poll(async () => relief(await documentSalvat(page, 3)).straturi[1]?.dale).not.toBe(cupola.dale);
  const t3 = await documentSalvat(page, 3), r = relief(t3), neg = r.straturi[1]!;
  expect([neg.id, neg.nume, neg.mod, 'reteta' in neg]).toEqual([cupola.id, 'Cupolă', 'aduna', false]);
  // Același calcul în Node: cupola din rețetă, apoi negativul.
  const g = { nx: r.nx, ny: r.ny, celula: r.celula };
  const dom = strat(await reliefInBazin({ tip: 'din-forma', ...g, ...formaDinReteta(cupola.reteta) }));
  expect(dom.amprenta).toBe(cupola.dale);
  const n = strat(await reliefInBazin({ tip: 'operatie', ...g, strat: { mod: 'aduna', vizibil: true, harta: dom.harta, octeti: dom.octeti }, operatie: { fel: 'negativ' } }));
  expect(neg.dale, 'negativul: harta din browser = harta din Node').toBe(n.amprenta);
  // Compusul pe hârtie: jumătatea imaginii (5 în stânga, 0 în dreapta) plus negativul cupolei (golul nu-l atinge).
  const h = hartaDinText(n.harta), dl = h ? daleDinHarta(h, (a) => n.octeti[a]) : null;
  if (!dl?.ok) throw new Error('dalele negativului');
  const v = grilaDinDale(r.nx, r.ny, dl.dale);
  let jos = Infinity;
  for (let k = 0; k < v.length; k++) { const x = v[k]!; jos = Math.min(jos, (k % r.nx < r.nx / 2 ? 5 : 0) + (x === x ? x : 0)); }
  expect(jos).toBeLessThan(-1);
  const zText = `de la ${jos.toFixed(2).replace('.', ',')} la 5,00 mm`;
  await expect(inaltimi).toHaveText(zText);

  // O limită peste tot stratul: aceeași hartă, deci niciun pas.
  await op.locator('[data-camp="relief-op-fel"]').selectOption('limita');
  await op.locator('[data-camp="relief-op-sus"]').fill('100');
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(page.getByTestId('relief-op-stare')).toHaveAttribute('data-stare', 'acelasi', { timeout: 30_000 });
  // Refuzurile: un factor greșit (înainte de calcul), trei puncte pe o dreaptă.
  await op.locator('[data-camp="relief-op-fel"]').selectOption('scara');
  await op.locator('[data-camp="relief-op-k"]').fill('0');
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(page.getByTestId('relief-op-stare')).toHaveText('„Factorul (×)” trebuie să fie mai mare decât 0.');
  await op.locator('[data-camp="relief-op-fel"]').selectOption('plan');
  await op.locator('[data-camp="relief-op-prin"]').selectOption('puncte');
  const puncte = async (p: readonly (readonly [number, number, number])[]): Promise<void> => {
    for (const [i, q] of p.entries()) for (const [j, a] of (['x', 'y', 'z'] as const).entries()) await op.locator(`[data-camp="relief-op-p${i + 1}-${a}"]`).fill(String(q[j]));
  };
  await puncte([[10, 10, 1], [40, 20, 2], [70, 30, 3]]);
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(page.getByTestId('relief-op-stare')).toHaveAttribute('data-stare', 'plan');

  // Relieful mutat cu 15 mm în sus: planul, dat pe foaie, cade altfel pe grila lui (matricea nu mai e identitatea).
  const y = page.locator('[data-camp="pozitie-y"]'), y0 = Number((await y.inputValue()).replace(',', '.'));
  await y.fill(String(y0 + 15));
  await y.press('Enter');
  await expect(y).toHaveValue(String(y0 + 15));
  // Planul prin trei puncte, în locul valorilor stratului: z = 1 + (y − 10) / 30.
  const P = [[10, 10, 1], [150, 10, 1], [10, 70, 3]] as const;
  await puncte(P);
  await op.locator('[data-camp="relief-op-inlocuieste"]').check();
  await op.locator('[data-buton="relief-op-aplica"]').click();
  await expect(page.getByTestId('relief-op-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 5)).straturi[1]?.dale).not.toBe(neg.dale);
  const t4 = await documentSalvat(page, 5), plan = relief(t4).straturi[1]!;
  const d = incarca(JSON.parse(t4));
  if (!d.ok) throw new Error(d.motiv);
  const el = elementeFoaie(d.doc, 0).find((e) => e.forma.tip === 'relief');
  if (!el) throw new Error('relieful');
  const o = operatieDinAlegere({ fel: 'plan-puncte', puncte: [{ x: P[0][0], y: P[0][1], z: P[0][2] }, { x: P[1][0], y: P[1][1], z: P[1][2] }, { x: P[2][0], y: P[2][1], z: P[2][2] }], inlocuieste: true }, el.matrice, g);
  if (!o) throw new Error('planul');
  const pl = strat(await reliefInBazin({ tip: 'operatie', ...g, strat: { mod: 'aduna', vizibil: true, harta: n.harta, octeti: n.octeti }, operatie: o }));
  expect(plan.dale, 'planul: harta din browser = harta din Node').toBe(pl.amprenta);

  // Anularea întoarce negativul.
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(inaltimi).toHaveText(zText);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
