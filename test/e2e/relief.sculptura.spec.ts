import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';

/**
 * Sculptura reliefului (ADR 0381, felia 22.A↑c), în aplicația construită, pe relieful de probă al importului: 160 × 80 mm, 64 × 32
 * de celule de 2,5 mm, cele 32 de coloane din stânga la 5 mm, restul la 0, mutat la (50, 40).
 *
 * Pe hârtie (ADR 0381 §4):
 * - **Adaugă**, căderea plată, tăria 100 %, înălțimea 2, raza 10, pe un **strat nou**: tușa de la (40, 40) la (60, 40), în sistemul
 *   reliefului, pune exact 2 pe fiecare celulă cu centrul la cel mult 10 mm de segment și lasă golul în rest (stratul nou adună).
 *   Cu marja ecranului (un punct al mausului e la o fracțiune de mm de cel cerut): 2 până la 9 mm, gol de la 11 mm. Compusul:
 *   de la 0 la 5 + 2 = 7 mm.
 * - **Netezește**, plată, 100 %, raza 10 (fereastra 5 × 5, k = 2), pe stratul imaginii, de-a lungul treptei (x = 80, de la y = 20
 *   la 60): pe rândurile din mijlocul tușei, coloanele 29 … 34 dau 5, 4, 3, 2, 1, 0 (media a 5 celule, din care 5, 4, … 0 la 5 mm).
 */
test.use({ locale: 'ro-RO' });

const piese = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

type Strat = { readonly id: string; readonly nume?: string; readonly mod: string; readonly vizibil: boolean; readonly dale: string; readonly reteta?: unknown };
type Salvat = { piese: Array<{ radacina: { copii?: Array<{ forma: { tip: string; nx: number; ny: number; celula: number; straturi?: Strat[] } }> } }> };
const relief = (text: string): { readonly nx: number; readonly ny: number; readonly celula: number; readonly straturi: Strat[] } => {
  const d = JSON.parse(text) as Salvat;
  for (const p of d.piese) for (const c of p.radacina.copii ?? []) if (c.forma.tip === 'relief') return { ...c.forma, straturi: c.forma.straturi ?? [] };
  throw new Error('fără relief');
};

/** Valorile unui strat, din baza reliefurilor a browserului (harta și dalele ei), decodate aici. */
async function valoriStrat(page: Page, amprenta: string, nx: number, ny: number): Promise<Float32Array> {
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

/** Relieful din imagine, mutat la (50, 40), ales; modul sculpturii pornit din panou. */
async function cuSculptura(page: Page): Promise<void> {
  await page.goto('/');
  await importaRelief(page, 160);
  for (const [camp, v] of [['pozitie-x', '50'], ['pozitie-y', '40']] as const) {
    const c = page.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
    await expect(c).toHaveValue(v);
  }
  await expect(page.getByTestId('prop-relief-sculptura-nota')).toBeVisible();
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(page.getByTestId('banda-sculptura')).toBeVisible();
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
}

/** O tușă trasă cu mausul pe foaie, de la (x0, y0) la (x1, y1) mm. */
async function tusa(page: Page, x0: number, y0: number, x1: number, y1: number): Promise<void> {
  const pe = await ecran(page, await vedere(page)), a = pe(x0, y0), b = pe(x1, y1);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
}

const distantaSegment = (px: number, py: number, ax: number, ay: number, bx: number, by: number): number => {
  const ux = bx - ax, uy = by - ay, l2 = ux * ux + uy * uy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * ux + (py - ay) * uy) / l2)) : 0;
  return Math.hypot(px - (ax + t * ux), py - (ay + t * uy));
};

test('adaugă pe un strat nou: 2 mm în capsula tușei, gol în rest; Înălțimile 0–7; o anulare scoate stratul, iar tușa următoare face din nou unul', async ({ page }) => {
  // Importul, calculul în worker și două tușe: singur ~10–15 s, pe un runner încărcat mai mult decât limita de 30 s a testului.
  test.setTimeout(120_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare');
  await expect(banda.locator('[data-camp="sculptura-pensula"][value="adauga"]')).toBeChecked();
  await expect(banda.locator('[data-camp="sculptura-inaltime"]')).toHaveValue('0,5');
  // O rază sub o jumătate de celulă: marginile, în mm pe foaie, înaintea oricărei tușe.
  await banda.locator('[data-camp="sculptura-raza"]').fill('0,5');
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'raza');
  await expect(stare).toHaveText('Pe acest relief, raza e între 1,25 și 1280 mm.');
  await banda.locator('[data-camp="sculptura-strat"]').selectOption('nou');
  await banda.locator('[data-camp="sculptura-raza"]').fill('10');
  await banda.locator('[data-camp="sculptura-taria"]').fill('100');
  await banda.locator('[data-camp="sculptura-inaltime"]').fill('2');
  await banda.locator('[data-camp="sculptura-cadere"]').selectOption('plata');
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 4)).straturi.length, { timeout: 30_000 }).toBe(2);
  const r = relief(await documentSalvat(page, 4)), nou = r.straturi[1]!;
  expect([nou.nume, nou.mod, nou.vizibil, 'reteta' in nou]).toEqual(['Sculptură', 'aduna', true, false]);
  // Ținta e acum stratul făcut de tușă.
  await expect(banda.locator('[data-camp="sculptura-strat"]')).toHaveValue(nou.id);
  const v = await valoriStrat(page, nou.dale, r.nx, r.ny);
  let doi = 0;
  for (let j = 0; j < r.ny; j++) {
    for (let i = 0; i < r.nx; i++) {
      const x = v[j * r.nx + i]!, d = distantaSegment((i + 0.5) * r.celula, (j + 0.5) * r.celula, 40, 40, 60, 40);
      if (x === x) { expect(x, `celula (${i}, ${j})`).toBe(2); doi++; }
      if (d <= 9) expect(x, `celula (${i}, ${j}), la ${d.toFixed(2)} mm`).toBe(2);
      if (d >= 11) expect(Number.isNaN(x), `celula (${i}, ${j}), la ${d.toFixed(2)} mm`).toBe(true);
    }
  }
  // Capsula: (20 · 20 + π · 10²) / 2,5² ≈ 114 de celule.
  expect(doi).toBeGreaterThan(100);
  expect(doi).toBeLessThan(130);
  const inaltimi = page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Înălțimile' }).locator('dd');
  await expect(inaltimi).toHaveText('de la 0,00 la 7,00 mm');

  // Anularea scoate stratul nou; ținta lui a plecat, deci modul se întoarce la „Strat nou de sculptură”, nu la alt strat.
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(inaltimi).toHaveText('de la 0,00 la 5,00 mm');
  await expect(banda.locator('[data-camp="sculptura-strat"]')).toHaveValue('nou');
  await expect(stare).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  // Două tușe una după alta, a doua începută cât prima e la rând (cererea ei către worker, ținută 1,5 s): un singur strat nou,
  // cu amândouă (otrava E05 a scăpat cât tușele nu se suprapuneau).
  await page.evaluate(() => {
    const w = window as unknown as { __intarzieSculptura?: boolean };
    const o = Worker.prototype.postMessage as (this: Worker, m: unknown, t?: Transferable[]) => void;
    Worker.prototype.postMessage = function (this: Worker, m: unknown, t?: Transferable[]) {
      if (w.__intarzieSculptura && (m as { tip?: unknown } | null)?.tip === 'sculptura') { setTimeout(() => { o.call(this, m, t ?? []); }, 1500); return; }
      o.call(this, m, t ?? []);
    } as typeof Worker.prototype.postMessage;
    w.__intarzieSculptura = true;
  });
  const pe = await ecran(page, await vedere(page));
  for (const y of [60, 100]) {
    const a = pe(90, y), b = pe(110, y);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 6 });
    await page.mouse.up();
  }
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await page.evaluate(() => { (window as unknown as { __intarzieSculptura?: boolean }).__intarzieSculptura = false; });
  await expect.poll(async () => {
    const x = relief(await documentSalvat(page, 6));
    return x.straturi.length === 2 ? (await valoriStrat(page, x.straturi[1]!.dale, x.nx, x.ny)).reduce((s, z) => (z === z ? s + 1 : s), 0) : -1;
  }, { timeout: 30_000 }).toBeGreaterThan(200);
  expect(relief(await documentSalvat(page, 6)).straturi).toHaveLength(2);
  // Editorul e oprit cât ține modul: o tușă începută pe foaia goală, la stânga reliefului, nu golește selecția (otrava E01).
  await expect(piese(page).first()).toHaveAttribute('aria-pressed', 'true');
  await tusa(page, 35, 80, 60, 80);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect(piese(page).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('prop-relief')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('banda-sculptura')).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('netezește treapta stratului imaginii: coloanele 29 … 34 dau 5, 4, 3, 2, 1, 0; Gata iese, iar editorul lucrează iar', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare');
  const r0 = relief(await documentSalvat(page, 3)), imagine = r0.straturi[0]!;
  await expect(banda.locator('[data-camp="sculptura-strat"]')).toHaveValue(imagine.id);
  await banda.locator('label').filter({ has: page.locator('[data-camp="sculptura-pensula"][value="netezeste"]') }).click();
  await expect(banda.locator('[data-camp="sculptura-inaltime"]')).toHaveCount(0);
  await banda.locator('[data-camp="sculptura-raza"]').fill('10');
  await banda.locator('[data-camp="sculptura-taria"]').fill('100');
  await banda.locator('[data-camp="sculptura-cadere"]').selectOption('plata');
  await tusa(page, 130, 60, 130, 100);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 4)).straturi[0]?.dale, { timeout: 30_000 }).not.toBe(imagine.dale);
  const r = relief(await documentSalvat(page, 4)), s = r.straturi[0]!;
  expect([s.id, s.mod, r.straturi.length]).toEqual([imagine.id, imagine.mod, 1]);
  const v = await valoriStrat(page, s.dale, r.nx, r.ny);
  // Rândurile 10 … 21 (centrele la 26,25 … 53,75 mm): toată fereastra 5 × 5 a fiecărei celule e în tușă.
  for (let j = 10; j <= 21; j++) {
    const rand = [29, 30, 31, 32, 33, 34].map((i) => v[j * r.nx + i]!);
    rand.forEach((x, k) => { expect(Math.abs(x - (5 - k)), `rândul ${j}, coloana ${29 + k}: ${x}`).toBeLessThan(1e-4); });
  }
  // Departe de tușă, treapta rămâne.
  expect(Math.abs(v[2 * r.nx + 31]! - 5)).toBeLessThan(1e-4);
  expect(Math.abs(v[2 * r.nx + 32]!)).toBeLessThan(1e-4);
  await banda.locator('[data-buton="sculptura-gata"]').click();
  await expect(page.getByTestId('banda-sculptura')).toHaveCount(0);
  // Ieșit din mod, editorul lucrează iar: Ctrl+Z întoarce netezirea.
  await page.keyboard.press('Control+z');
  await expect.poll(async () => relief(await documentSalvat(page, 5)).straturi[0]?.dale).toBe(imagine.dale);
});

/** Cererile tușelor către workerul reliefului, ținute 1,5 s cât e pornit (ca a doua tușă să înceapă cât prima e la rând). */
async function intarzieWorkerul(page: Page, pornit: boolean): Promise<void> {
  await page.evaluate((p) => {
    const w = window as unknown as { __intarzieSculptura?: boolean; __intarziereLegata?: boolean };
    if (!w.__intarziereLegata) {
      const o = Worker.prototype.postMessage as (this: Worker, m: unknown, t?: Transferable[]) => void;
      Worker.prototype.postMessage = function (this: Worker, m: unknown, t?: Transferable[]) {
        if (w.__intarzieSculptura && (m as { tip?: unknown } | null)?.tip === 'sculptura') { setTimeout(() => { o.call(this, m, t ?? []); }, 1500); return; }
        o.call(this, m, t ?? []);
      } as typeof Worker.prototype.postMessage;
      w.__intarziereLegata = true;
    }
    w.__intarzieSculptura = p;
  }, pornit);
}

test('tușele la rând: alegerea făcută între timp rămâne, Ctrl+Z le oprește, Escape le așteaptă; un strat ascuns, refuzat; Înălțimea nu oprește Netezește', async ({ page }) => {
  test.setTimeout(150_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), stare = page.getByTestId('sculptura-stare'), alegere = banda.locator('[data-camp="sculptura-strat"]');
  const imagine = relief(await documentSalvat(page, 3)).straturi[0]!;
  await alegere.selectOption('nou');
  await banda.locator('[data-camp="sculptura-raza"]').fill('8');
  await banda.locator('[data-camp="sculptura-taria"]').fill('100');
  await banda.locator('[data-camp="sculptura-inaltime"]').fill('1');
  await banda.locator('[data-camp="sculptura-cadere"]').selectOption('plata');
  // O tușă pusă: stratul „Sculptură” (rev. 4).
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 4)).straturi.length, { timeout: 30_000 }).toBe(2);
  // Încă o tușă pe „Strat nou”, la rând; între timp omul alege stratul imaginii: la sosire, alegerea lui rămâne (rev. 5).
  await alegere.selectOption('nou');
  await intarzieWorkerul(page, true);
  await tusa(page, 90, 60, 110, 60);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await alegere.selectOption(imagine.id);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 5)).straturi.length, { timeout: 30_000 }).toBe(3);
  await expect(alegere).toHaveValue(imagine.id);
  // Ctrl+Z cât o tușă pe stratul imaginii e la rând: anularea (a stratului nou de mai sus) rămâne, iar tușa de la rând nu se
  // mai pune (relieful s-a schimbat între timp; rev. 6). Focusul lăsat în listă nu ia Ctrl+Z: apăsarea pe pânză îl scoate.
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await page.keyboard.press('Control+z');
  await expect(stare).toHaveAttribute('data-stare', 'schimbat', { timeout: 30_000 });
  await page.waitForTimeout(2500);
  const r6 = relief(await documentSalvat(page, 6));
  expect([r6.straturi.length, r6.straturi[0]!.dale]).toEqual([2, imagine.dale]);
  // Escape cu o tușă la rând: banda rămâne (Gata oprit) până se pune tușa, apoi modul iese (rev. 7); Ctrl+Z o scoate (rev. 8).
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'lucru');
  await page.keyboard.press('Escape');
  await expect(banda).toBeVisible();
  await expect(banda.locator('[data-buton="sculptura-gata"]')).toBeDisabled();
  await expect(banda).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 7)).straturi[0]?.dale, { timeout: 30_000 }).not.toBe(imagine.dale);
  await intarzieWorkerul(page, false);
  await page.keyboard.press('Control+z');
  await expect.poll(async () => relief(await documentSalvat(page, 8)).straturi[0]?.dale, { timeout: 30_000 }).toBe(imagine.dale);
  // Un strat ascuns: în listă, „(ascuns)”; tușa pe el e refuzată, fără nicio schimbare (rev. 9).
  await page.locator(`[data-strat="${imagine.id}"] [data-buton="strat-ochi"]`).click();
  await expect.poll(async () => relief(await documentSalvat(page, 9)).straturi[0]?.vizibil).toBe(false);
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await alegere.selectOption(imagine.id);
  await expect(alegere.locator('option:checked')).toHaveText(/\(ascuns\)$/);
  await tusa(page, 90, 80, 110, 80);
  await expect(stare).toHaveAttribute('data-stare', 'ascuns');
  await expect(stare).toContainText('e ascuns');
  const r9 = relief(await documentSalvat(page, 9));
  expect([r9.straturi.length, r9.straturi[0]!.dale]).toEqual([2, imagine.dale]);
  // Arătat din nou (rev. 10): o înălțime greșită rămasă de la Adaugă nu oprește Netezește (câmpul ei nici nu se vede; rev. 11).
  await page.locator(`[data-strat="${imagine.id}"] [data-buton="strat-ochi"]`).click();
  await expect.poll(async () => relief(await documentSalvat(page, 10)).straturi[0]?.vizibil).toBe(true);
  await banda.locator('[data-camp="sculptura-inaltime"]').fill('x');
  await banda.locator('label').filter({ has: page.locator('[data-camp="sculptura-pensula"][value="netezeste"]') }).click();
  await tusa(page, 130, 60, 130, 100);
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 11)).straturi[0]?.dale, { timeout: 30_000 }).not.toBe(imagine.dale);
});

test('„Sculptează…” pe alt relief, cu modul deschis, îl pornește din nou: alegerea stratului e a fiecărui relief', async ({ page }) => {
  test.setTimeout(120_000);
  await cuSculptura(page);
  const banda = page.getByTestId('banda-sculptura'), alegere = banda.locator('[data-camp="sculptura-strat"]');
  await alegere.selectOption('nou');
  // Al doilea relief, la (0, 0); modul rămâne pe primul până la „Sculptează…”.
  await importaRelief(page, 40);
  await expect(piese(page)).toHaveCount(2);
  await page.locator('[data-buton="relief-sculptura"]').click();
  await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  // Pe al doilea relief, ținta e stratul lui de sus (implicitul), nu „nou” rămas de la primul.
  await expect(alegere).not.toHaveValue('nou');
});

test.describe('în engleză', () => {
  test.use({ locale: 'en-GB' });
  test('înălțimea implicită și marginile razei, cu punct', async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => { localStorage.setItem('cncvs2.limba', 'en'); });
    await cuSculptura(page);
    const banda = page.getByTestId('banda-sculptura');
    await expect(banda.locator('[data-camp="sculptura-inaltime"]')).toHaveValue('0.5');
    await banda.locator('[data-camp="sculptura-raza"]').fill('2000');
    await tusa(page, 90, 80, 110, 80);
    await expect(page.getByTestId('sculptura-stare')).toHaveText('On this relief, the radius is between 1.25 and 1280 mm.');
    await expect(piese(page)).toHaveCount(1);
  });
});
