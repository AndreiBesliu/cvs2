import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';

/**
 * Ieșirile modului Sculptează cu tușe la rând (ADR 0381 §5, felia 22.A↑-3, recenzia lui 22.A↑-2), în aplicația construită, pe
 * relieful de probă al importului (160 × 80 mm, mutat la (50, 40)), cu cererea tușei către worker ținută anume (`intarzie`):
 * - vederea 3D, fereastra Mașina, „Sculptează…” pe alt relief: tușa trimisă se pune, iar ieșirea vine după ea; modul nou rămâne;
 * - altă foaie (relieful nu mai e pe foaia activă): tușa nu se pune, iar bara de jos spune „1 tușă nepusă: …”;
 * - „Renunță la tușele de la rând”, după Gata: modul iese pe loc, cu mesajul lui, iar tușa nu se mai pune;
 * - Gata, apoi tușa oprită (un Ctrl+Z între timp): mesajul ei rămâne în bara de jos;
 * - un șir de tușe spune rezultatul întregului șir („1 tușă pusă; 1 fără nicio schimbare”), nu doar al ultimei.
 */
test.use({ locale: 'ro-RO' });

type Strat = { readonly id: string; readonly dale: string };
type Salvat = { rev: number; piese: Array<{ radacina: { copii?: Array<{ forma: { tip: string; straturi?: Strat[] } }> } }> };
const straturi = (text: string): Strat[] => {
  const d = JSON.parse(text) as Salvat, r: Strat[][] = [];
  for (const p of d.piese) for (const c of p.radacina.copii ?? []) if (c.forma.tip === 'relief') r.push(c.forma.straturi ?? []);
  return r[0] ?? [];
};
const rev = (text: string): number => (JSON.parse(text) as Salvat).rev;

async function cuSculptura(page: Page): Promise<void> {
  await page.goto('/');
  await importaRelief(page, 160);
  for (const [camp, v] of [['pozitie-x', '50'], ['pozitie-y', '40']] as const) {
    const c = page.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
    await expect(c).toHaveValue(v);
  }
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(page.getByTestId('banda-sculptura')).toBeVisible();
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
}

/** Pensula: rază, tărie, înălțime, căderea plată; ținta „Strat nou” sau stratul imaginii. */
async function pensula(page: Page, tinta: 'nou' | string, raza = '8'): Promise<void> {
  const banda = page.getByTestId('banda-sculptura');
  await banda.locator('[data-camp="sculptura-strat"]').selectOption(tinta);
  await banda.locator('[data-camp="sculptura-raza"]').fill(raza);
  await banda.locator('[data-camp="sculptura-taria"]').fill('100');
  await banda.locator('[data-camp="sculptura-inaltime"]').fill('1');
  await banda.locator('[data-camp="sculptura-cadere"]').selectOption('plata');
}

async function tusa(page: Page, x0: number, y0: number, x1: number, y1: number): Promise<void> {
  const pe = await ecran(page, await vedere(page)), a = pe(x0, y0), b = pe(x1, y1);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
}

/** Cererea `sculptura` către worker, ținută `ms` (0: nu mai e ținută). */
async function intarzie(page: Page, ms: number): Promise<void> {
  await page.evaluate((ms) => {
    const w = window as unknown as { __intarziere?: number; __intarziereLegata?: boolean };
    w.__intarziere = ms;
    if (w.__intarziereLegata) return;
    w.__intarziereLegata = true;
    const o = Worker.prototype.postMessage as (this: Worker, m: unknown, t?: Transferable[]) => void;
    Worker.prototype.postMessage = function (this: Worker, m: unknown, t?: Transferable[]) {
      const d = w.__intarziere ?? 0;
      if (d > 0 && (m as { tip?: unknown } | null)?.tip === 'sculptura') { setTimeout(() => { o.call(this, m, t ?? []); }, d); return; }
      o.call(this, m, t ?? []);
    } as typeof Worker.prototype.postMessage;
  }, ms);
}

test('o tușă la rând, apoi vederea 3D: tușa se pune (un pas), modul iese după ea', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  const r0 = rev(await documentSalvat(page, 0));
  await intarzie(page, 1500);
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(page.locator('[data-editare="vedere-3d"]')).toHaveAttribute('aria-pressed', 'true');
  // Tușa trimisă se pune cât e deschisă vederea 3D: un strat nou, o singură revizie.
  await expect.poll(async () => straturi(await documentSalvat(page, r0)).length, { timeout: 30_000 }).toBe(2);
  expect(rev(await documentSalvat(page, r0 + 1))).toBe(r0 + 1);
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(page.locator('[data-editare="vedere-3d"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(banda).toHaveCount(0);
});

test('fereastra Mașina cu o tușă la rând: tușa așteaptă și se pune la întoarcere, iar modul rămâne, cu stratul ales', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  const r0 = rev(await documentSalvat(page, 0));
  await intarzie(page, 1500);
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  // Cât Proiectarea e acoperită, tușa (venită din worker după 1,5 s) își așteaptă pasul de anulare: nicio schimbare încă.
  await page.waitForTimeout(3000);
  expect(straturi(await documentSalvat(page, r0))).toHaveLength(1);
  await page.locator('[data-actiune="vedere.proiectare"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare');
  await expect.poll(async () => straturi(await documentSalvat(page, r0)).length, { timeout: 30_000 }).toBe(2);
  await expect(banda).toBeVisible();
  const nou = straturi(await documentSalvat(page, r0 + 1))[1]!;
  await expect(banda.locator('[data-camp="sculptura-strat"]')).toHaveValue(nou.id);
  await expect(stare).toHaveAttribute('data-stare', 'ok');
});

test('Gata cu o tușă la rând, apoi „Sculptează…” pe alt relief: modul nou rămâne deschis, tușa veche se pune pe primul relief', async ({ page }) => {
  test.setTimeout(150_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare');
  await importaRelief(page, 40);
  await pensula(page, 'nou');
  const r0 = rev(await documentSalvat(page, 0));
  await intarzie(page, 2500);
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await banda.locator('[data-buton="sculptura-gata"]').click();
  await expect(banda.locator('[data-buton="sculptura-gata"]')).toBeDisabled();
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  // Tușa veche sosește și se pune pe relieful ei (un strat nou acolo); ieșirea ei amânată nu închide modul nou.
  await expect.poll(async () => straturi(await documentSalvat(page, r0)).length, { timeout: 30_000 }).toBe(2);
  await page.waitForTimeout(1500);
  await expect(banda).toBeVisible();
  await expect(banda.locator('[data-buton="sculptura-gata"]')).toBeEnabled();
});

test('altă foaie cu o tușă la rând: tușa nu se pune, iar bara de jos spune „1 tușă nepusă: …”', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  await intarzie(page, 1500);
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
  await expect(page.getByTestId('banda-sculptura')).toHaveCount(0);
  await expect(page.getByTestId('mesaj-text')).toHaveText('1 tușă nepusă: relieful nu mai e pe foaia activă.');
  await page.waitForTimeout(3000);
  const t = await documentSalvat(page, 0);
  expect(straturi(t)).toHaveLength(1);
});

test('„Renunță la tușele de la rând”, după Gata: modul iese pe loc, cu mesajul lui, iar tușa nu se mai pune', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  await intarzie(page, 3000);
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await expect(banda.locator('[data-buton="sculptura-renunta"]')).toHaveCount(0);
  await banda.locator('[data-buton="sculptura-gata"]').click();
  await banda.locator('[data-buton="sculptura-renunta"]').click();
  await expect(banda).toHaveCount(0);
  await expect(page.getByTestId('mesaj-text')).toHaveText('1 tușă nepusă: ai renunțat la ea.');
  await page.waitForTimeout(4500);
  expect(straturi(await documentSalvat(page, 0))).toHaveLength(1);
});

test('Gata, apoi tușa oprită de un Ctrl+Z: mesajul ei rămâne în bara de jos', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare');
  await pensula(page, 'nou');
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  const r1 = rev(await documentSalvat(page, 0));
  await intarzie(page, 2000);
  await tusa(page, 90, 60, 110, 60);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await banda.locator('[data-buton="sculptura-gata"]').click();
  await page.keyboard.press('Control+z');
  await expect(banda).toHaveCount(0, { timeout: 30_000 });
  await expect(page.getByTestId('mesaj-text')).toHaveText('Relieful s-a schimbat între timp: 1 tușă n-a fost pusă.');
  await page.waitForTimeout(1000);
  expect(straturi(await documentSalvat(page, r1 + 1))).toHaveLength(1);
});

test('un șir de tușe spune rezultatul întregului șir: una pusă, una fără nicio schimbare', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare');
  const imagine = straturi(await documentSalvat(page, 0))[0]!;
  await pensula(page, imagine.id);
  await intarzie(page, 1500);
  // Prima adaugă 1 mm pe jumătatea dreaptă (la 0); a doua netezește jumătatea stângă, plată (5 mm): nimic de schimbat.
  await tusa(page, 150, 80, 170, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await banda.locator('label').filter({ has: page.locator('[data-camp="sculptura-pensula"][value="netezeste"]') }).click();
  await tusa(page, 70, 60, 90, 60);
  await expect(stare).toHaveAttribute('data-stare', 'sir', { timeout: 30_000 });
  await expect(stare).toHaveText('1 tușă pusă; 1 fără nicio schimbare (niciun pas de anulare).');
});
