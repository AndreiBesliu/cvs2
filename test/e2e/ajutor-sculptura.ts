import { expect, type Page } from '@playwright/test';
import { ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';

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

export type StratSalvat = { readonly id: string; readonly nume?: string; readonly mod: string; readonly vizibil: boolean; readonly dale: string; readonly reteta?: unknown };
type SalvatRelief = { piese: Array<{ radacina: { copii?: Array<{ forma: { tip: string; nx: number; ny: number; celula: number; straturi?: StratSalvat[] } }> } }> };
/** Primul relief din documentul salvat: grila și straturile lui. */
export const relief = (text: string): { readonly nx: number; readonly ny: number; readonly celula: number; readonly straturi: StratSalvat[] } => {
  const d = JSON.parse(text) as SalvatRelief;
  for (const p of d.piese) for (const c of p.radacina.copii ?? []) if (c.forma.tip === 'relief') return { ...c.forma, straturi: c.forma.straturi ?? [] };
  throw new Error('fără relief');
};

/** Valorile unui strat, din baza reliefurilor a browserului (harta și dalele ei), decodate aici. */
export async function valoriStrat(page: Page, amprenta: string, nx: number, ny: number): Promise<Float32Array> {
  const s = await page.evaluate((a) => new Promise<{ text: string; octeti: Record<string, number[]> } | null>((ok, eroare) => {
    const r = indexedDB.open('cncvs2-relief', 1);
    r.onerror = () => { eroare(r.error); };
    r.onsuccess = () => {
      const db = r.result, tx = db.transaction(['harti', 'dale']);
      const h = tx.objectStore('harti').get(a);
      h.onsuccess = () => {
        const v = h.result as { text?: string } | undefined;
        if (!v?.text) { ok(null); return; }
        const text = v.text, octeti: Record<string, number[]> = {};
        const chei = (JSON.parse(text) as { dale: unknown[] }).dale.filter((x): x is string => typeof x === 'string');
        let ramase = chei.length;
        if (ramase === 0) { ok({ text, octeti }); return; }
        for (const k of chei) {
          const d = tx.objectStore('dale').get(k);
          d.onsuccess = () => {
            const o = (d.result as { octeti?: Uint8Array } | undefined)?.octeti;
            if (o) octeti[k] = Array.from(o);
            if (--ramase === 0) ok({ text, octeti });
          };
        }
      };
      tx.oncomplete = () => { db.close(); };
    };
  }), amprenta);
  if (!s) throw new Error(`harta ${amprenta} lipsește din browser`);
  const h = hartaDinText(s.text);
  if (!h) throw new Error('harta nu se citește');
  const d = daleDinHarta(h, (a) => (s.octeti[a] ? Uint8Array.from(s.octeti[a]) : undefined));
  if (!d.ok) throw new Error(`dalele lipsă: ${d.lipsa.join(', ')}`);
  return grilaDinDale(nx, ny, d.dale);
}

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

/**
 * Cererile `sculptura` către worker, ținute până la `elibereaza` (felia 22.A↑-4): o probă care pune un dialog, o ieșire sau o
 * anulare între trimiterea tușei și sosirea ei nu mai depinde de cât de repede merge mașina.
 */
export async function tine(page: Page): Promise<void> {
  await page.evaluate(() => {
    type W = { __tinute?: Array<readonly [Worker, unknown, Transferable[]]> | null; __tinereLegata?: boolean; __postOriginal?: (this: Worker, m: unknown, t?: Transferable[]) => void };
    const w = window as unknown as W;
    w.__tinute = [];
    if (w.__tinereLegata) return;
    w.__tinereLegata = true;
    const o = Worker.prototype.postMessage as (this: Worker, m: unknown, t?: Transferable[]) => void;
    w.__postOriginal = o;
    Worker.prototype.postMessage = function (this: Worker, m: unknown, t?: Transferable[]) {
      if (w.__tinute && (m as { tip?: unknown } | null)?.tip === 'sculptura') { w.__tinute.push([this, m, t ?? []]); return; }
      o.call(this, m, t ?? []);
    } as typeof Worker.prototype.postMessage;
  });
}

/** Câte cereri `sculptura` sunt ținute acum. */
export async function tinute(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __tinute?: unknown[] | null }).__tinute?.length ?? 0);
}

/** Trimite workerului cererile ținute, în ordine, și nu mai ține altele. */
export async function elibereaza(page: Page): Promise<void> {
  await page.evaluate(() => {
    type W = { __tinute?: Array<readonly [Worker, unknown, Transferable[]]> | null; __postOriginal?: (this: Worker, m: unknown, t?: Transferable[]) => void };
    const w = window as unknown as W, q = w.__tinute ?? [];
    w.__tinute = null;
    for (const [x, m, t] of q) w.__postOriginal?.call(x, m, t);
  });
}
