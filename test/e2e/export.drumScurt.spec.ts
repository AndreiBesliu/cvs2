/**
 * Felia 28.9↑s-1 (ADR 0297, S1): în fereastra exportului, „Piesele fiecărei operații, pe drumul cel mai scurt” e pornită
 * implicit. Pe grila de 20 de găuri din audit, amestecate ca într-un SVG, programul descărcat are aceleași linii de tăiere ca în
 * ordinea desenului, iar rapidele în plan scad de la peste 1,8 m la sub 1,1 m. Oprită, programul e cel de dinainte, octet cu
 * octet; bifa rămâne oprită la redeschidere (o ține „Mașina mea”) și se vede și în Setări. Felia 28.9↑s-1b: programul își
 * spune drumul scurt în antet, iar pe RichAuto (fără comentarii) bifa e oprită, cu nota, și piesele rămân în ordinea desenului.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { deschideMeniulContului } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const STOC = { latime: 300, inaltime: 250, grosime: 18 };

/** Grila de 5 × 4 găuri Ø6, la 50 mm, în ordinea unui fișier amestecat (Fisher–Yates cu sămânța 20). */
function grila(): unknown {
  let s = 20;
  const r = (): number => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const celule: [number, number][] = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) celule.push([i, j]);
  for (let i = celule.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [celule[i], celule[j]] = [celule[j] as [number, number], celule[i] as [number, number]]; }
  const copii = celule.map(([i, j], k) => ({ tip: 'element', id: `g${String(k)}`, matrice: { ...I, e: 50 * i + 20, f: 50 * j + 20 }, forma: { tip: 'cerc', raza: 3 } }));
  return {
    schema: 13, rev: 1,
    piese: [{
      id: 'g', radacina: { tip: 'grup', id: 'r', matrice: I, copii },
      operatii: [{
        id: 'o', tip: 'gaurire', noduri: copii.map((c) => c.id), scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'interior', sens: 'urcare',
        adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: STOC, instante: [{ id: 'g', piesa: 'g', x: 0, y: 0, rotire: 0 }] }],
  };
}

async function scrieVersiune(page: Page, doc: unknown): Promise<void> {
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.evaluate(async (d) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok, eroare) => {
      const tx = db.transaction('versiuni', 'readwrite');
      tx.objectStore('versiuni').put(JSON.stringify(d), ['proiect', (d as { rev: number }).rev]);
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, doc);
}

async function deschide(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await scrieVersiune(page, grila());
  await page.reload();
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-nav="masina"]')).toBeVisible();
}

async function descarca(page: Page): Promise<string> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  return readFileSync(await (await d).path(), 'utf8');
}

/** Rapidele în plan ale programului (G0 cu X și Y), urmărind poziția linie cu linie; prima, de la locul necunoscut, nu se numără. */
function rapide(text: string): number {
  let x: number | undefined, y: number | undefined, s = 0;
  for (const l of text.split('\n')) {
    const g0 = /^G0\b/.test(l), mx = /X(-?[\d.]+)/.exec(l), my = /Y(-?[\d.]+)/.exec(l);
    const nx = mx ? Number(mx[1]) : x, ny = my ? Number(my[1]) : y;
    if (g0 && (mx || my) && x !== undefined && y !== undefined && nx !== undefined && ny !== undefined) s += Math.hypot(nx - x, ny - y);
    x = nx; y = ny;
  }
  return s;
}

/** Liniile programului fără comentarii (antetul spune amprenta și data), sortate: aceleași tăieri, în orice ordine. */
const linii = (text: string): string[] => text.split('\n').filter((l) => !l.startsWith('(') && !l.startsWith(';')).sort();

test('pornită implicit: aceleași tăieri, rapidele în plan de la peste 1,8 m la sub 1,1 m; oprită, ordinea desenului; ținută la redeschidere', async ({ page }) => {
  await deschide(page);
  const bifa = page.locator('[data-camp="drum-scurt"]');
  await expect(bifa).toBeChecked();
  const scurt = await descarca(page);
  await bifa.uncheck();
  const desen = await descarca(page);
  expect(linii(scurt)).toEqual(linii(desen));
  // Antetul spune drumul scurt, o dată, înaintea primei mișcări; oprită, antetul de dinainte (felia 28.9↑s-1b).
  const ls = scurt.split('\n');
  expect(ls.filter((l) => l === '(drum scurt: piesele fiecarei operatii)')).toHaveLength(1);
  expect(ls.indexOf('(drum scurt: piesele fiecarei operatii)')).toBeLessThan(ls.findIndex((l) => /^G[0-3]\b/.test(l)));
  expect(desen).not.toContain('drum scurt');
  const rs = rapide(scurt), rd = rapide(desen);
  expect(rd, 'în ordinea desenului').toBeGreaterThan(1800);
  expect(rs, 'pe drumul cel mai scurt').toBeLessThan(1100);
  // Oprită se ține: la redeschiderea ferestrei și după reîncărcare.
  await page.keyboard.press('Escape');
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-camp="drum-scurt"]')).not.toBeChecked();
  expect(linii(await descarca(page))).toEqual(linii(desen));
  await page.reload();
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-camp="drum-scurt"]')).not.toBeChecked();
});

test('Setări › Mașina mea: aceeași bifă, văzută de fereastra exportului', async ({ page }) => {
  await deschide(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-nav="masina"]')).toHaveCount(0);
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  const dialog = page.getByTestId('dialog-setari');
  await dialog.locator('[data-setari-sectiune="masina"]').click();
  const s = dialog.locator('[data-sectiune="masina"] [data-setare="masina.drum-scurt"]');
  await expect(s).toBeChecked();
  await s.uncheck();
  await page.keyboard.press('Escape');
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-camp="drum-scurt"]')).not.toBeChecked();
});

test('pe RichAuto (fără comentarii), bifa e oprită, cu nota, iar piesele rămân în ordinea desenului; alegerea ținută rămâne pentru celelalte posturi (felia 28.9↑s-1b)', async ({ page }) => {
  await deschide(page);
  const bifa = page.locator('[data-camp="drum-scurt"]');
  await expect(bifa).toBeChecked();
  await page.locator('[data-camp="post"]').selectOption('richauto');
  await expect(bifa).toBeDisabled();
  await expect(bifa).not.toBeChecked();
  await expect(page.locator('[data-nota="drum-fara-comentarii"]')).toHaveText(
    'Pe RichAuto, programul n-are comentarii, deci n-ar putea spune drumul cel mai scurt: piesele se taie în ordinea desenului.');
  const ra = await descarca(page);
  expect(rapide(ra), 'pe RichAuto, ordinea desenului').toBeGreaterThan(1800);
  // Înapoi pe GRBL: bifa ținută e tot pornită, iar programul își spune drumul scurt.
  await page.locator('[data-camp="post"]').selectOption('grbl-11');
  await expect(bifa).toBeEnabled();
  await expect(bifa).toBeChecked();
  await expect(page.locator('[data-nota="drum-fara-comentarii"]')).toHaveCount(0);
  const g = await descarca(page);
  expect(g).toContain('\n(drum scurt: piesele fiecarei operatii)\n');
  expect(rapide(g)).toBeLessThan(1100);
});
