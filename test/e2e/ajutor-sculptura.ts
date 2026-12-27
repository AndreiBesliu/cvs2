import { expect, type Page } from '@playwright/test';
import { ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';

/**
 * Ajutoarele probelor din browser ale modului Sculptează (ADR 0381, felia 22.A↑-4): relieful de probă al importului (160 × 80 mm,
 * mutat la (50, 40)), pensula, o tușă trasă cu mausul și cererea tușei către worker ținută anume (`intarzie`).
 */
export type Strat = { readonly id: string; readonly dale: string };
type Salvat = { rev: number; piese: Array<{ radacina: { copii?: Array<{ forma: { tip: string; straturi?: Strat[] } }> } }> };

/** Straturile primului relief din documentul salvat. */
export const straturi = (text: string): Strat[] => {
  const d = JSON.parse(text) as Salvat, r: Strat[][] = [];
  for (const p of d.piese) for (const c of p.radacina.copii ?? []) if (c.forma.tip === 'relief') r.push(c.forma.straturi ?? []);
  return r[0] ?? [];
};
export const rev = (text: string): number => (JSON.parse(text) as Salvat).rev;

/** Poziția piesei alese, din panou. */
export async function pozitie(page: Page, x: string, y: string): Promise<void> {
  for (const [camp, v] of [['pozitie-x', x], ['pozitie-y', y]] as const) {
    const c = page.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
    await expect(c).toHaveValue(v);
  }
}

/** Relieful de probă la (50, 40), cu modul Sculptează deschis și gata. */
export async function cuSculptura(page: Page): Promise<void> {
  await page.goto('/');
  await importaRelief(page, 160);
  await pozitie(page, '50', '40');
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(page.getByTestId('banda-sculptura')).toBeVisible();
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
}

/** Pensula: rază, tărie, înălțime, căderea plată; ținta „Strat nou” sau un strat. */
export async function pensula(page: Page, tinta: 'nou' | string, raza = '8'): Promise<void> {
  const banda = page.getByTestId('banda-sculptura');
  await banda.locator('[data-camp="sculptura-strat"]').selectOption(tinta);
  await banda.locator('[data-camp="sculptura-raza"]').fill(raza);
  await banda.locator('[data-camp="sculptura-taria"]').fill('100');
  await banda.locator('[data-camp="sculptura-inaltime"]').fill('1');
  await banda.locator('[data-camp="sculptura-cadere"]').selectOption('plata');
}

/** O tușă de la (x0, y0) la (x1, y1), în mm pe foaie. */
export async function tusa(page: Page, x0: number, y0: number, x1: number, y1: number): Promise<void> {
  const pe = await ecran(page, await vedere(page)), a = pe(x0, y0), b = pe(x1, y1);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
}

/** Cererea `sculptura` către worker, ținută `ms` (0: nu mai e ținută). */
export async function intarzie(page: Page, ms: number): Promise<void> {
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
