import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

/**
 * Cutiile barei, mai strânse (felia 3.Bf, cererea owner-ului din 30.11.2026: „Pe unele aspecte meniul si uneltele lasa
 * foarte mult spatiu mort. Adica se poate restrange fiecare box.”; aleasă de owner pe 12.12: „mergem cu recomandarile
 * tale si la cele vechi”).
 *
 * - Butoanele extensiei au 36 px, cât ținta, la orice lățime: peste 95 rem aveau 42, iconița de 16 px cu 13 px de gol de
 *   fiecare parte.
 * - Când extensia nu încape pe un rând, grupurile ei stau pe două rânduri aproape egale, iar insula e cât ele, nu cât toată
 *   fereastra: înainte, al doilea rând avea câteva butoane și restul gol, pe toată lățimea.
 *
 * Proba măsoară insula extensiei și rândurile ei de butoane, în aranjamentul de azi și în Atelier, cu ambele densități.
 */
test.use({ locale: 'ro-RO' });

const EXTENSIE = '#loc-extensie';

type Rand = { readonly st: number; readonly dr: number; readonly cate: number };
type Masura = {
  readonly st: number;
  readonly dr: number;
  readonly randuri: readonly Rand[];
  /** Lățimile butoanelor vizibile. */
  readonly latimi: readonly number[];
  /** Lățimile butoanelor doar cu iconiță (fără text, ca săgeata „◂” care strânge extensia). */
  readonly iconite: readonly number[];
};

/** Insula extensiei și rândurile butoanelor ei (după marginea de sus, la 4 px). */
async function masoara(page: Page): Promise<Masura> {
  return page.evaluate((sel) => {
    const ext = document.querySelector<HTMLElement>(sel);
    if (!ext) throw new Error(`lipsește ${sel}`);
    const r = ext.getBoundingClientRect();
    const randuri: { sus: number; st: number; dr: number; cate: number }[] = [];
    const latimi: number[] = [], iconite: number[] = [];
    for (const b of Array.from(ext.querySelectorAll<HTMLElement>('button'))) {
      const c = b.getBoundingClientRect();
      if (c.width < 1 || c.height < 1 || getComputedStyle(b).visibility === 'hidden') continue;
      latimi.push(c.width);
      if ((b.textContent ?? '').trim() === '') iconite.push(c.width);
      const rand = randuri.find((x) => Math.abs(x.sus - c.top) <= 4);
      if (rand) { rand.st = Math.min(rand.st, c.left); rand.dr = Math.max(rand.dr, c.right); rand.cate++; }
      else randuri.push({ sus: c.top, st: c.left, dr: c.right, cate: 1 });
    }
    randuri.sort((a, b) => a.sus - b.sus);
    return { st: r.left, dr: r.right, randuri: randuri.map(({ st, dr, cate }) => ({ st, dr, cate })), latimi, iconite };
  }, EXTENSIE);
}

async function deschide(page: Page, latime: number, aranjament?: { readonly aranjament: string; readonly densitate: string }): Promise<void> {
  if (aranjament) {
    await page.addInitScript((a) => { localStorage.setItem('cncvs2.aranjament', JSON.stringify({ v: 1, ...a })); }, aranjament);
  }
  await page.setViewportSize({ width: latime, height: 800 });
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await expect(page.getByTestId('extensie-vedere')).toBeVisible();
}

/** Două rânduri aproape egale: niciunul nu e mai îngust decât 60 % din celălalt. */
function douaRanduriEgale(m: Masura, ce: string): void {
  expect(m.randuri.length, `${ce}: două rânduri`).toBe(2);
  const [a, b] = m.randuri.map((x) => x.dr - x.st) as [number, number];
  expect(Math.min(a, b) / Math.max(a, b), `${ce}: rândurile, aproape egale (${Math.round(a)} și ${Math.round(b)} px)`).toBeGreaterThanOrEqual(0.6);
}

test('la 1920 px, butoanele cu iconiță ale extensiei au 36 px, cât ținta, nu 42', async ({ page }) => {
  await deschide(page, 1920);
  const m = await masoara(page);
  expect(m.latimi.length, 'extensia are butoane').toBeGreaterThan(10);
  expect(m.iconite.length, 'butoane doar cu iconiță').toBeGreaterThan(10);
  expect(Math.max(...m.iconite), 'cel mai lat buton doar cu iconiță').toBeLessThanOrEqual(36.5);
  expect(Math.min(...m.latimi), 'niciunul sub ținta de 36 px').toBeGreaterThanOrEqual(36);
});

test('la 1100 px, extensia stă pe două rânduri aproape egale, iar insula e cât ele (cel mult 40 rem), nu cât fereastra', async ({ page }) => {
  await deschide(page, 1100);
  const m = await masoara(page);
  douaRanduriEgale(m, 'la 1100');
  expect(m.dr - m.st, 'insula, cel mult 40 rem și marginile ei').toBeLessThanOrEqual(640 + 1);
  expect(m.st, 'insula, în fereastră').toBeGreaterThanOrEqual(0);
});

test('cu densitatea mare, la 1280 px, extensia stă pe două rânduri aproape egale, cel mult 54 rem', async ({ page }) => {
  await deschide(page, 1280, { aranjament: 'modern', densitate: 'mare' });
  await expect(page.locator('html')).toHaveAttribute('data-densitate', 'mare');
  const m = await masoara(page);
  douaRanduriEgale(m, 'densitatea mare, la 1280');
  expect(m.dr - m.st, 'insula, cel mult 54 rem').toBeLessThanOrEqual(864 + 1);
});

test('în Atelier, la 1280 px, extensia stă pe două rânduri aproape egale, cel mult 40 rem', async ({ page }) => {
  await deschide(page, 1280, { aranjament: 'atelier', densitate: 'normala' });
  await expect(page.locator('html')).toHaveAttribute('data-aranjament', 'atelier');
  const m = await masoara(page);
  douaRanduriEgale(m, 'Atelier, la 1280');
  expect(m.dr - m.st, 'insula, cel mult 40 rem').toBeLessThanOrEqual(640 + 1);
});
