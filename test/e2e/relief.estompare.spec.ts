import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { adauga, ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { conturElement, esteContur } from '../../src/model/forme.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { contururiPeGrila } from '../../src/relief/formaPeGrila.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';

/**
 * Estomparea, în aplicația construită (ADR 0325 §5, felia 19.1↑h-2): relieful din imagine (160 × 80 mm, 64 × 32 de celule de
 * 2,5 mm, cele 32 de coloane din stânga la 5 mm, restul la 0). Masca liniară cu reperele implicite (de la mijlocul laturii din
 * stânga la cel din dreapta) e 1 − (i + 0,5) / 64 pe fiecare coloană; cea radială, întoarsă, din centru (plină până la 5 mm,
 * ștearsă de la 40, jumătatea laturii mai mici), pe hârtie, pusă sub masca liniară; fiecare mască e cea pe care o dă și Node, în
 * modul „înmulțește”, chiar deasupra stratului ales, iar înălțimile compusului se văd pe hârtie. Refuzurile: o rază nu mai mare decât raza plină
 * (înaintea calculului), contururile lipsă (butonul oprit). Apoi între două cercuri concentrice (R15 și R6 din (70, 50)): întreg
 * pe cel mare, șters pe cel mic, ultimul ales, cu raportul distanțelor pe hârtie. Anularea scoate masca.
 */

test.use({ locale: 'ro-RO' });

type Strat = { readonly id: string; readonly nume?: string; readonly mod: string; readonly vizibil: boolean; readonly dale: string; readonly reteta?: unknown };
type Salvat = { piese: Array<{ radacina: { copii?: Array<{ forma: { tip: string; nx: number; ny: number; celula: number; straturi?: Strat[] } }> } }> };
const relief = (text: string): { readonly nx: number; readonly ny: number; readonly celula: number; readonly straturi: Strat[] } => {
  const d = JSON.parse(text) as Salvat;
  for (const p of d.piese) for (const c of p.radacina.copii ?? []) if (c.forma.tip === 'relief') return { ...c.forma, straturi: c.forma.straturi ?? [] };
  throw new Error('fără relief');
};
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const masca = (r: RaspunsRelief, nx: number, ny: number): { readonly amprenta: string; readonly v: Float32Array } => {
  if (!r.ok || r.tip !== 'din-imagine') throw new Error(JSON.stringify(r));
  const h = hartaDinText(r.harta), d = h ? daleDinHarta(h, (a) => r.octeti[a]) : null;
  if (!d?.ok) throw new Error('dalele');
  return { amprenta: r.amprenta, v: grilaDinDale(nx, ny, d.dale) };
};
/** Relieful din documentul salvat: matricea lui pe foaie și grila. */
function reliefPeFoaie(text: string) {
  const d = incarca(JSON.parse(text));
  if (!d.ok) throw new Error(d.motiv);
  const lume = elementeFoaie(d.doc, 0), el = lume.find((e) => e.forma.tip === 'relief');
  if (!el || el.forma.tip !== 'relief') throw new Error('relieful');
  return { lume, el, g: { nx: el.forma.nx, ny: el.forma.ny, celula: el.forma.celula } };
}
/** Pe hârtie, celulă cu celulă, cu toleranța cuantizării unei dale cu valori în [0, 1]. */
function peHartie(v: Float32Array, nx: number, ny: number, e: (i: number, j: number) => number, ce: string): void {
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) expect(Math.abs(v[j * nx + i]! - e(i, j)), `${ce}: (${i}, ${j})`).toBeLessThan(1e-4);
}
const inaltimiText = (z: (k: number) => number, n: number): string => {
  let jos = Infinity, sus = -Infinity;
  for (let k = 0; k < n; k++) { jos = Math.min(jos, z(k)); sus = Math.max(sus, z(k)); }
  return `de la ${jos.toFixed(2)} la ${sus.toFixed(2)} mm`.replaceAll('.', ',');
};

test('liniară și radială, cu reperele implicite: masca pe hârtie și din Node, compusul, refuzurile; anularea', async ({ page }) => {
  await page.goto('/');
  await importaRelief(page, 160);
  await randuri(page).first().click();
  const est = page.getByTestId('prop-relief-estompare'), stare = page.getByTestId('relief-est-stare');
  const inaltimi = page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Înălțimile' }).locator('dd');
  await expect(est.locator('[data-camp="relief-est-fel"]')).toHaveValue('liniara');
  await est.locator('[data-buton="relief-est-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 2)).straturi.length).toBe(2);
  const t2 = await documentSalvat(page, 2), r2 = relief(t2), m1 = r2.straturi[1]!;
  expect([m1.nume, m1.mod, m1.vizibil, 'reteta' in m1]).toEqual(['Estompare', 'inmulteste', true, false]);
  const { el, g } = reliefPeFoaie(t2), M = el.matrice, W = g.nx * g.celula, H = g.ny * g.celula;
  const pe = (u: number, v: number) => ({ x: M.a * u + M.c * v + M.e, y: M.b * u + M.d * v + M.f });
  const lin = masca(await reliefInBazin({ tip: 'estompare', ...g, matrice: M, estompare: { fel: 'liniara', a: pe(0, H / 2), b: pe(W, H / 2), intoarce: false } }), g.nx, g.ny);
  expect(m1.dale, 'liniară: masca din browser = masca din Node').toBe(lin.amprenta);
  peHartie(lin.v, g.nx, g.ny, (i) => 1 - (i + 0.5) / g.nx, 'liniară');
  const baza = (k: number): number => (k % g.nx < g.nx / 2 ? 5 : 0);
  await expect(inaltimi).toHaveText(inaltimiText((k) => baza(k) * lin.v[k]!, lin.v.length));

  // Radială, întoarsă, peste masca liniară: raza nescrisă e jumătatea laturii mai mici (40 mm); una nu mai mare decât raza
  // plină se refuză înaintea calculului.
  await est.locator('[data-camp="relief-est-fel"]').selectOption('radiala');
  await est.locator('[data-camp="relief-est-plina"]').fill('5');
  await est.locator('[data-camp="relief-est-raza"]').fill('5');
  await est.locator('[data-buton="relief-est-aplica"]').click();
  await expect(stare).toHaveText('„Șters de la raza (mm)” trebuie să fie mai mare decât raza plină.');
  await est.locator('[data-camp="relief-est-raza"]').fill('');
  await est.locator('[data-camp="relief-est-intoarce"]').check();
  // Deasupra stratului din imagine (sub masca liniară): masca nouă intră între ele.
  await expect(est.locator('[data-camp="relief-est-strat"]')).toHaveValue(m1.id);
  await est.locator('[data-camp="relief-est-strat"]').selectOption(r2.straturi[0]!.id);
  await est.locator('[data-buton="relief-est-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 3)).straturi.length).toBe(3);
  const s3 = relief(await documentSalvat(page, 3)).straturi, m2 = s3[1]!;
  expect(s3.map((x) => x.id), 'masca nouă stă chiar deasupra stratului din imagine').toEqual([r2.straturi[0]!.id, m2.id, m1.id]);
  const rad = masca(await reliefInBazin({ tip: 'estompare', ...g, matrice: M, estompare: { fel: 'radiala', centru: pe(W / 2, H / 2), plina: 5, raza: 40, intoarce: true } }), g.nx, g.ny);
  expect(m2.dale, 'radială: masca din browser = masca din Node').toBe(rad.amprenta);
  peHartie(rad.v, g.nx, g.ny, (i, j) => {
    const d = Math.hypot((i + 0.5) * g.celula - W / 2, (j + 0.5) * g.celula - H / 2);
    return 1 - (d <= 5 ? 1 : d >= 40 ? 0 : (40 - d) / 35);
  }, 'radială, întoarsă');
  await expect(inaltimi).toHaveText(inaltimiText((k) => baza(k) * lin.v[k]! * rad.v[k]!, lin.v.length));
  // Între contururi, fără vectori aleși: butonul e oprit, cu nota.
  await est.locator('[data-camp="relief-est-fel"]').selectOption('contururi');
  await expect(page.getByTestId('relief-est-contururi')).toContainText('Aleși acum: 0');
  await expect(est.locator('[data-buton="relief-est-aplica"]')).toBeDisabled();
  // Anularea scoate masca radială.
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(inaltimi).toHaveText(inaltimiText((k) => baza(k) * lin.v[k]!, lin.v.length));
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('între două cercuri concentrice: întreg pe R15, șters pe R6 (ultimul ales); masca pe hârtie și din Node', async ({ page }) => {
  await page.goto('/');
  await importaRelief(page, 160);
  await adauga(page, 'cerc');
  await adauga(page, 'cerc');
  // Al doilea cerc, ales după adăugare, devine R6, cu același centru.
  await randuri(page).nth(2).click();
  const raza = page.locator('[data-camp="forma-raza"]');
  await raza.fill('6');
  await raza.press('Enter');
  await expect(raza).toHaveValue('6');
  // Relieful, apoi cercul mare, apoi cel mic: ultimul ales e conturul unde se șterge.
  await randuri(page).first().click();
  const harta = await ecran(page, await vedere(page));
  for (const [x, y] of [[85, 50], [76, 50]] as const) {
    const p = harta(x, y);
    await page.keyboard.down('Shift');
    await page.mouse.click(p.x, p.y);
    await page.keyboard.up('Shift');
  }
  const est = page.getByTestId('prop-relief-estompare'), stare = page.getByTestId('relief-est-stare');
  await est.locator('[data-camp="relief-est-fel"]').selectOption('contururi');
  await expect(page.getByTestId('relief-est-contururi')).toContainText('Aleși acum: 2');
  await est.locator('[data-buton="relief-est-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 5)).straturi.length).toBe(2);
  const final = await documentSalvat(page, 5), m = relief(final).straturi[1]!, { lume, el, g } = reliefPeFoaie(final);
  // Cercurile, după rază: cel mare e primul (întreg), cel mic al doilea (șters).
  const cercuri = lume.filter((e) => e.forma.tip !== 'relief').filter(esteContur).map(conturElement);
  const latime = (c: (typeof cercuri)[number]): number => Math.max(...c.varfuri.map((v) => v.p.x)) - Math.min(...c.varfuri.map((v) => v.p.x));
  const [mare, mic] = [...cercuri].sort((a, b) => latime(b) - latime(a));
  const g1 = contururiPeGrila([mare!], el.matrice), g2 = contururiPeGrila([mic!], el.matrice);
  if (!g1.ok || !g2.ok) throw new Error('grila');
  const nod = masca(await reliefInBazin({
    tip: 'estompare-contururi', ...g, celulaFoaie: g.celula * g1.scara, contururi1: g1.contururi, contururi2: g2.contururi, intoarce: false,
  }), g.nx, g.ny);
  expect(m.dale, 'între contururi: masca din browser = masca din Node').toBe(nod.amprenta);
  const M = el.matrice;
  peHartie(nod.v, g.nx, g.ny, (i, j) => {
    const u = (i + 0.5) * g.celula, v = (j + 0.5) * g.celula, r = Math.hypot(M.a * u + M.c * v + M.e - 70, M.b * u + M.d * v + M.f - 50);
    return r <= 6 ? 0 : r >= 15 ? 1 : (r - 6) / 9;
  }, 'între contururi');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
