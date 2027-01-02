import { test, expect, type Page } from '@playwright/test';
import { importaRelief, rolRelief3d } from './ajutor-relief.ts';
import { adauga } from './ajutor-panza.ts';

/**
 * „Cu placa / Doar piesa” în vederea 3D (ADR 0350 §8, completarea din 26.12.2026), în Edge, cu WebGL2. Modelul e o prismă
 * dreaptă cu baza triunghi (0,0), (40,0), (0,40) și înaltă de 6 mm, pusă în colțul foii: un punct ca (32, 32) e în cutia ei,
 * dar în afara rețelei. Pe „Doar piesa”, în afara piesei nu se vede nimic (fundalul), pe „Modelul” și pe „Tăiat”; marginea
 * piesei are pereți. Alegerea se ține în browser.
 */
test.use({ locale: 'ro-RO' });

type Punct = readonly [number, number, number];
const panza3d = (page: Page) => page.getByTestId('panza-3d');

/** Prisma, ca STL text (normalele nu contează: cititorul le reface). */
function prisma(): Buffer {
  const a = [0, 0], b = [40, 0], c = [0, 40];
  const v = (p: number[], z: number): string => `vertex ${p[0]} ${p[1]} ${z}`;
  const tri = (x: string, y: string, z: string): string => `facet normal 0 0 0\nouter loop\n${x}\n${y}\n${z}\nendloop\nendfacet\n`;
  let s = 'solid prisma\n';
  s += tri(v(a, 6), v(b, 6), v(c, 6));
  s += tri(v(a, 0), v(c, 0), v(b, 0));
  for (const [p, q] of [[a, b], [b, c], [c, a]] as const) s += tri(v(p, 0), v(q, 0), v(q, 6)) + tri(v(p, 0), v(q, 6), v(p, 6));
  return Buffer.from(`${s}endsolid prisma\n`, 'utf8');
}

async function importaPrisma(page: Page, celula = '0,5', grila = '80 × 80'): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'prisma.stl', mimeType: 'model/stl', buffer: prisma() });
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  await expect(page.getByTestId('model-grila')).toHaveText(/^Câmpul: \d+ × \d+ celule/);
  await page.locator('[data-camp="model-celula"]').fill(celula);
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText(`Câmpul: ${grila} celule de ${celula} mm`);
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await expect(page.getByTestId('prop-model')).toBeVisible();
}

/** O plăcuță de 40 × 30 × 4 cu o piramidă până la 10: amprenta ei e tot dreptunghiul, fără nicio gaură. */
function placuta(): Buffer {
  type V = readonly [number, number, number];
  const tri: (readonly [V, V, V])[] = [];
  const q = (a: V, b: V, c: V, d: V): void => { tri.push([a, b, c], [a, c, d]); };
  const A: V = [0, 0, 4], B: V = [40, 0, 4], C: V = [40, 30, 4], D: V = [0, 30, 4], S: V = [20, 15, 10];
  const a: V = [0, 0, 0], b: V = [40, 0, 0], c: V = [40, 30, 0], d: V = [0, 30, 0];
  q(a, d, c, b);
  q(a, b, B, A);
  q(d, D, C, c);
  q(a, A, D, d);
  q(b, c, C, B);
  tri.push([A, B, S], [B, C, S], [C, D, S], [D, A, S]);
  const t = tri.map((v) => `facet normal 0 0 0\nouter loop\n${v.map((p) => `vertex ${p.join(' ')}`).join('\n')}\nendloop\nendfacet\n`);
  return Buffer.from(`solid placuta\n${t.join('')}endsolid placuta\n`, 'utf8');
}

/** Culoarea (RGB) pixelului de sub punctul (x, y, z) al lumii, după matricea ultimului cadru. */
async function culoareLa(page: Page, [x, y, z]: Punct): Promise<Punct> {
  return page.evaluate(([x, y, z]) => {
    const c = document.querySelector<HTMLCanvasElement>('[data-testid="panza-3d"]');
    if (!c?.dataset.pv) throw new Error('fără cadru');
    const m = c.dataset.pv.split(',').map(Number);
    const cx = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, cy = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
    const cw = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
    const px = Math.floor(((cx / cw + 1) / 2) * c.width), py = Math.floor(((1 - cy / cw) / 2) * c.height);
    if (px < 0 || py < 0 || px >= c.width || py >= c.height) throw new Error(`punctul (${x}, ${y}, ${z}) e în afara pânzei`);
    const d = document.createElement('canvas');
    d.width = c.width;
    d.height = c.height;
    const g = d.getContext('2d');
    if (!g) throw new Error('fără 2D');
    g.drawImage(c, 0, 0);
    const p = g.getImageData(px, py, 1, 1).data;
    return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0] as const;
  }, [x, y, z] as const);
}

/** Culoarea fundalului pânzei (`--panza-fundal`). */
async function fundal(page: Page): Promise<Punct> {
  return page.evaluate(() => {
    const e = document.createElement('div');
    e.style.color = 'var(--panza-fundal)';
    document.body.append(e);
    const c = getComputedStyle(e).color;
    e.remove();
    const d = document.createElement('canvas');
    d.width = d.height = 1;
    const g = d.getContext('2d')!;
    g.fillStyle = c;
    g.fillRect(0, 0, 1, 1);
    const p = g.getImageData(0, 0, 1, 1).data;
    return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0] as const;
  });
}

const departe = (a: Punct, b: Punct): number => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

/** E fundalul (cel mult 2 niveluri pe canal). */
async function eFundal(page: Page, p: Punct, ce: string): Promise<void> {
  const c = await culoareLa(page, p), f = await fundal(page);
  expect(departe(c, f), `${ce} (${p.join(', ')}): ${c.join(' ')} în loc de fundalul ${f.join(' ')}`).toBeLessThanOrEqual(2);
}

async function nuEFundal(page: Page, p: Punct, ce: string): Promise<void> {
  const c = await culoareLa(page, p), f = await fundal(page);
  expect(departe(c, f), `${ce} (${p.join(', ')}): ${c.join(' ')} e fundalul`).toBeGreaterThan(8);
}

// Puncte ale foii: departe de piesă; în cutia ei, dincolo de ipotenuză; în piesă; pe peretele din față (y = 0) și sub piesă.
const PLACA: Punct = [150, 120, 0], LANGA: Punct = [32, 32, 0], SUS: Punct = [8, 8, 0], PERETE: Punct = [20, 0, -3];

async function deschide(page: Page): Promise<void> {
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
}

test('„Modelul”: cu placa, placa din jur; „Doar piesa”, doar prisma, cu pereții ei, și ținut după reîncărcare', async ({ page }) => {
  test.setTimeout(60_000);
  await importaPrisma(page);
  await deschide(page);
  const p = panza3d(page), cu = page.locator('[data-3d-placa="cu"]'), doar = page.locator('[data-3d-placa="doar"]');
  await expect(cu).toHaveAttribute('aria-pressed', 'true');
  await expect(doar).toHaveText('Doar piesa');
  // Masca piesei se face doar cât „Doar piesa” e ales.
  await expect(p).toHaveAttribute('data-masti-piesa', '0');
  await expect(p).toHaveAttribute('data-doar', 'nu');
  await nuEFundal(page, PLACA, 'fața plăcii, cu placa');
  await nuEFundal(page, LANGA, 'golul din placă de lângă prismă, cu placa');
  const sus = await culoareLa(page, SUS);

  await doar.click();
  await expect(doar).toHaveAttribute('aria-pressed', 'true');
  await expect(p).toHaveAttribute('data-doar', 'da');
  await expect(p).toHaveAttribute('data-masti-piesa', '1');
  await expect.poll(async () => departe(await culoareLa(page, PLACA), await fundal(page))).toBeLessThanOrEqual(2);
  await eFundal(page, PLACA, 'fața plăcii');
  await eFundal(page, LANGA, 'lângă prismă, în cutia ei');
  await eFundal(page, [-1, 200, -9], 'marginea plăcii');
  expect(departe(await culoareLa(page, SUS), sus), 'vârful prismei, la fel').toBeLessThanOrEqual(4);
  await nuEFundal(page, PERETE, 'peretele prismei');
  await eFundal(page, [20, 0, -12], 'sub baza modelului');
  expect(Number(await p.getAttribute('data-pereti'))).toBeGreaterThan(0);

  // Ținut în browser.
  await page.reload();
  await deschide(page);
  await expect(doar).toHaveAttribute('aria-pressed', 'true');
  await expect(p).toHaveAttribute('data-doar', 'da');
  await eFundal(page, PLACA, 'fața plăcii, după reîncărcare');
  // Masca făcută la încărcare (alegerea ținută), nu doar cea de după clic: tot silueta.
  await eFundal(page, LANGA, 'lângă prismă, după reîncărcare');
  await nuEFundal(page, SUS, 'prisma, după reîncărcare');

  await cu.click();
  await expect(p).toHaveAttribute('data-doar', 'nu');
  await expect.poll(async () => departe(await culoareLa(page, PLACA), await fundal(page))).toBeGreaterThan(8);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('„Tăiat”: „Doar piesa” lasă lemnul prismei, fără blocul din jur, cu pereți până la fundul plăcii', async ({ page }) => {
  // Două simulări și un al doilea import, fiecare de zeci de secunde pe un runner încărcat (a căzut la 120 s sub încărcare).
  test.setTimeout(360_000);
  await importaPrisma(page);
  await rolRelief3d(page);
  await deschide(page);
  const p = panza3d(page);
  await page.locator('[data-3d-vedere="taiat"]').click();
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 60_000 });
  await expect(p).toHaveAttribute('data-doar', 'nu');
  await nuEFundal(page, PLACA, 'fața plăcii, cu placa');
  await nuEFundal(page, [32, 32, -6], 'tăietura de lângă prismă, cu placa');
  const sus = await culoareLa(page, SUS);

  await page.locator('[data-3d-placa="doar"]').click();
  await expect(p).toHaveAttribute('data-doar', 'da', { timeout: 30_000 });
  await eFundal(page, PLACA, 'fața plăcii');
  await eFundal(page, [32, 32, -6], 'tăietura de lângă prismă');
  await eFundal(page, [0, 70, -9], 'marginea blocului');
  expect(departe(await culoareLa(page, SUS), sus), 'vârful prismei, la fel').toBeLessThanOrEqual(4);
  await nuEFundal(page, PERETE, 'peretele prismei');
  await nuEFundal(page, [20, 0, -12], 'peretele până la fundul plăcii');
  // Un model nou pus cu vederea deschisă pe „Tăiat”: masca lui se încarcă și aici, deci „din nou” rămâne pe „Doar piesa”.
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'prisma-2.stl', mimeType: 'model/stl', buffer: prisma() });
  await expect(page.getByTestId('model-grila')).toHaveText(/^Câmpul: \d+ × \d+ celule/);
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await page.locator('[data-3d="din-nou"]').click();
  // Simularea din nou poate ține peste un minut pe un runner încărcat: se așteaptă starea, cu termen larg.
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 180_000 });
  await expect(p).toHaveAttribute('data-doar', 'da', { timeout: 30_000 });
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('marginea piesei nu coboară: celula din afară de lângă ea ia vârful vecinei din piesă', async ({ page }) => {
  test.setTimeout(60_000);
  // Celule de 4 mm: celula (5, 5), [20, 24]², atinge ipotenuza, iar vecina din dreapta e în afara piesei.
  await importaPrisma(page, '4', '10 × 10');
  await deschide(page);
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-doar', 'da');
  // Între centrul celulei (22) și marginea ei (24): pe vârf, ca (8, 8), nu pe o pantă spre baza din afară.
  const sus = await culoareLa(page, SUS);
  expect(departe(await culoareLa(page, [23.5, 22, 0]), sus), 'vârful până la marginea celulei').toBeLessThanOrEqual(4);
  await eFundal(page, [25.5, 22, 0], 'dincolo de celulă, în afara piesei');
});

test('pe un relief, „Doar piesa” lasă chenarul lui; fără relief sau model, comutatorul nu apare', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-vedere', 'taiat');
  await expect(page.getByTestId('vedere-3d-placa')).toHaveCount(0);
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(panza3d(page)).toHaveCount(0);
  await importaRelief(page);
  await deschide(page);
  await page.locator('[data-3d-placa="doar"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-doar', 'da');
  await eFundal(page, [150, 120, 0], 'fața plăcii');
  expect(Number(await p.getAttribute('data-pereti'))).toBeGreaterThan(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('o piesă cu amprenta plină: pe „Modelul”, pereții coboară până la baza ei, nu până la cel mai de jos vârf al suprafeței', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'placuta.stl', mimeType: 'model/stl', buffer: placuta() });
  await expect(page.getByTestId('model-grila')).toHaveText(/^Câmpul: \d+ × \d+ celule/);
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await deschide(page);
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-doar', 'da');
  // Vârful e la 0, baza modelului la −10; fundul de 4 mm al plăcuței e între −10 și −6.
  for (const z of [-7, -8, -9.5]) await nuEFundal(page, [20, 0, z], 'fundul plăcuței');
  await eFundal(page, [20, 0, -11], 'sub baza modelului');
});

test('un relief cu bază: pe „Modelul”, pereții coboară până la zero-ul lui, nu până la suprafața cea mai joasă', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page, 64, 64, 3);
  const x = Number((await page.locator('[data-camp="pozitie-x"]').inputValue()).replace(',', '.'));
  const y = Number((await page.locator('[data-camp="pozitie-y"]').inputValue()).replace(',', '.'));
  await deschide(page);
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-doar', 'da');
  // Vârful (jumătatea albă) e la 0, jumătatea neagră la −5 (baza 3 din 8), zero-ul la −8.
  await nuEFundal(page, [x + 16, y, -6.5], 'baza de sub jumătatea înaltă');
  await nuEFundal(page, [x + 48, y, -6.5], 'baza de sub jumătatea joasă');
  await eFundal(page, [x + 48, y, -9], 'sub zero-ul reliefului');
});

test('„Tăiat” cu rețeaua modelului lipsă din browser: piesa ei rămâne ca chenar, cu o notă', async ({ page }) => {
  // Un import, o reîncărcare și o simulare: peste 120 s sub încărcare.
  test.setTimeout(240_000);
  await importaPrisma(page);
  // O a doua formă, cu o tăietură: placa se poate simula și fără model.
  await adauga(page, 'dreptunghi');
  for (const [camp, v] of [['pozitie-x', '180'], ['pozitie-y', '150']] as const) {
    const c = page.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
    await expect(c).toHaveValue(v);
  }
  await page.locator('select[data-camp="rol"]').selectOption('exterior');
  // Rețeaua modelului pleacă din baza modelelor (alt browser, date șterse).
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, er) => {
      const r = indexedDB.open('cncvs2-modele');
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { er(r.error); };
    });
    await new Promise<void>((ok, er) => {
      const tx = db.transaction([...db.objectStoreNames], 'readwrite');
      for (const n of db.objectStoreNames) tx.objectStore(n).clear();
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { er(tx.error); };
    });
    db.close();
  });
  await page.reload();
  await page.locator('[data-editare="vedere-3d"]').click();
  await page.locator('[data-3d-vedere="taiat"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 60_000 });
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(p).toHaveAttribute('data-doar', 'da', { timeout: 30_000 });
  await expect(page.getByTestId('stare-3d-chenar')).toBeVisible({ timeout: 60_000 });
  await nuEFundal(page, [8, 8, 0], 'chenarul modelului');
  await nuEFundal(page, [32, 32, 0], 'chenarul modelului, lângă piesa din el');
  await eFundal(page, [150, 120, 0], 'restul plăcii');
  await page.locator('[data-3d-placa="cu"]').click();
  await expect(page.getByTestId('stare-3d-chenar')).toHaveCount(0);
});

test('o foaie schimbată cu vederea deschisă nu lasă pe pânză ultimul cadru al alteia', async ({ page }) => {
  test.setTimeout(60_000);
  await importaPrisma(page);
  await page.locator('[data-actiune="foaie.adauga"]').click();
  await page.keyboard.press('PageUp');
  await deschide(page);
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-doar', 'da');
  await nuEFundal(page, SUS, 'prisma, pe foaia ei');
  await page.keyboard.press('PageDown');
  await expect(page.getByTestId('stare-3d')).toContainText('nu se poate simula', { timeout: 30_000 });
  await eFundal(page, SUS, 'foaia goală, fără cadrul de dinainte');
  await expect(panza3d(page)).toHaveAttribute('data-doar', 'nu');
});

/** Numără cererile „imparte” către workerul modelului și le poate întârzia (un câmp lent). */
async function cuModelLent(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __imparte: number; __intarziere: number };
    w.__imparte = 0;
    w.__intarziere = 0;
    const orig = Worker.prototype.postMessage as (...a: unknown[]) => void;
    Worker.prototype.postMessage = function (this: Worker, m: unknown, t?: unknown): void {
      if ((m as { tip?: string } | null)?.tip === 'imparte') {
        w.__imparte += 1;
        if (w.__intarziere > 0) { setTimeout(() => { orig.call(this, m, t); }, w.__intarziere); return; }
      }
      orig.call(this, m, t);
    } as typeof Worker.prototype.postMessage;
  });
}
const imparte = (page: Page) => page.evaluate(() => (window as unknown as { __imparte: number }).__imparte);
const intarzie = (page: Page, ms: number) => page.evaluate((ms) => { const w = window as unknown as { __imparte: number; __intarziere: number }; w.__imparte = 0; w.__intarziere = ms; }, ms);

test('„Doar piesa” apăsat (și lăsat) cât se face câmpul modelului nu oprește calculul și nu-l reia', async ({ page }) => {
  test.setTimeout(90_000);
  await cuModelLent(page);
  await importaPrisma(page);
  await intarzie(page, 3000);
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect.poll(() => imparte(page)).toBe(1);
  await page.locator('[data-3d-placa="doar"]').click();
  await page.locator('[data-3d-placa="cu"]').click();
  await page.locator('[data-3d-placa="doar"]').click();
  // Și pe „Tăiat”, lăsat acolo cât se face câmpul: calculul merge mai departe.
  await page.locator('[data-3d-vedere="taiat"]').click();
  await page.locator('[data-3d-placa="cu"]').click();
  await page.locator('[data-3d-vedere="model"]').click();
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-doar', 'da', { timeout: 30_000 });
  await expect(panza3d(page)).toHaveAttribute('data-masti-piesa', '1');
  expect(await imparte(page)).toBe(1);
  await eFundal(page, PLACA, 'fața plăcii');
  await nuEFundal(page, SUS, 'prisma');
});

test('cu „Doar piesa” ținut din browser, placa rămâne întreagă cât se face câmpul modelului', async ({ page }) => {
  test.setTimeout(90_000);
  await cuModelLent(page);
  await importaPrisma(page);
  await page.evaluate(() => { localStorage.setItem('cncvs2.vedere3d-doar-piesa', JSON.stringify({ v: 1, doar: true })); });
  await page.reload();
  await intarzie(page, 4000);
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect.poll(() => imparte(page)).toBe(1);
  const p = panza3d(page);
  await expect(page.locator('[data-3d-placa="doar"]')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => departe(await culoareLa(page, PLACA), await fundal(page))).toBeGreaterThan(8);
  await expect(p).toHaveAttribute('data-doar', 'nu');
  await expect(p).toHaveAttribute('data-doar', 'da', { timeout: 30_000 });
  await eFundal(page, PLACA, 'fața plăcii, după încărcare');
});

test('eroarea unui relief nu strică modelul bun care aștepta: el rămâne încărcat', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'prisma.stl', mimeType: 'model/stl', buffer: prisma() });
  await expect(page.getByTestId('model-grila')).toHaveText(/^Câmpul: \d+ × \d+ celule/);
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  // Baza reliefului cade (o citire care aruncă), a modelului nu.
  await page.evaluate(() => {
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (this: IDBObjectStore, ...a: Parameters<typeof get>) {
      if (this.transaction.db.name === 'cncvs2-relief') throw new Error('relief stricat, de probă');
      return get.apply(this, a);
    };
  });
  await page.locator('[data-editare="vedere-3d"]').click();
  await page.locator('[data-3d-placa="doar"]').click();
  const p = panza3d(page);
  await expect(page.getByTestId('stare-3d-text')).toContainText('relief stricat', { timeout: 30_000 });
  await expect(p).toHaveAttribute('data-masti-piesa', '1');
  await expect(page.getByTestId('stare-3d')).not.toContainText('prisma.stl');
  // Relieful căzut e tot chenarul: comutatorul se aplică și pe „Modelul”.
  await expect(p).toHaveAttribute('data-doar', 'da');
  await eFundal(page, [150, 120, 0], 'fața plăcii');
  await nuEFundal(page, SUS, 'prisma');
});

/** Un triunghi asimetric (40 × 20 × 6), ca a doua piesă să nu semene cu prima. */
function prismaAsim(): Buffer {
  const a = [0, 0], b = [40, 0], c = [0, 20];
  const v = (p: number[], z: number): string => `vertex ${p[0]} ${p[1]} ${z}`;
  const tri = (x: string, y: string, z: string): string => `facet normal 0 0 0\nouter loop\n${x}\n${y}\n${z}\nendloop\nendfacet\n`;
  let s = 'solid asim\n';
  s += tri(v(a, 6), v(b, 6), v(c, 6));
  s += tri(v(a, 0), v(c, 0), v(b, 0));
  for (const [p, q] of [[a, b], [b, c], [c, a]] as const) s += tri(v(p, 0), v(q, 0), v(q, 6)) + tri(v(p, 0), v(q, 6), v(p, 6));
  return Buffer.from(`${s}endsolid asim\n`, 'utf8');
}

test('două modele: „Doar piesa” ales după încărcarea primului și înaintea celui de-al doilea își face amândouă măștile', async ({ page }) => {
  test.setTimeout(180_000);
  await cuModelLent(page);
  await importaPrisma(page);
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'asim.stl', mimeType: 'model/stl', buffer: prismaAsim() });
  await expect(page.getByTestId('model-grila')).toHaveText(/^Câmpul: \d+ × \d+ celule/);
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  for (const [camp, v] of [['pozitie-x', '150'], ['pozitie-y', '100']] as const) {
    const c = page.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
    await expect(c).toHaveValue(v);
  }
  await intarzie(page, 3000);
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect.poll(() => imparte(page), { timeout: 60_000 }).toBe(2);
  const p = panza3d(page);
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(p).toHaveAttribute('data-doar', 'da', { timeout: 60_000 });
  await expect(p).toHaveAttribute('data-masti-piesa', '2');
  expect(await imparte(page)).toBe(2);
  await eFundal(page, [250, 170, 0], 'fața plăcii');
  await eFundal(page, LANGA, 'lângă prima piesă');
  await nuEFundal(page, SUS, 'prima piesă');
  await nuEFundal(page, [156, 106, 0], 'a doua piesă');
});

test('„Modelul” cu rețeaua modelului lipsă: „Doar piesa” se aplică, nu așteaptă la nesfârșit', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'prisma.stl', mimeType: 'model/stl', buffer: prisma() });
  await expect(page.getByTestId('model-grila')).toHaveText(/^Câmpul: \d+ × \d+ celule/);
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, er) => {
      const r = indexedDB.open('cncvs2-modele');
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { er(r.error); };
    });
    await new Promise<void>((ok, er) => {
      const tx = db.transaction([...db.objectStoreNames], 'readwrite');
      for (const n of db.objectStoreNames) tx.objectStore(n).clear();
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { er(tx.error); };
    });
    db.close();
  });
  await page.reload();
  await page.locator('[data-editare="vedere-3d"]').click();
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-doar', 'da', { timeout: 30_000 });
});

test('câmpul pornit pe „Modelul”, lăsat pe „Tăiat”, se termină și nu se face din nou pentru „Doar piesa”', async ({ page }) => {
  test.setTimeout(120_000);
  await cuModelLent(page);
  await importaPrisma(page);
  await adauga(page, 'dreptunghi');
  for (const [camp, v] of [['pozitie-x', '180'], ['pozitie-y', '150']] as const) {
    const c = page.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
    await expect(c).toHaveValue(v);
  }
  await page.locator('select[data-camp="rol"]').selectOption('exterior');
  await intarzie(page, 6000);
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect.poll(() => imparte(page)).toBe(1);
  await page.locator('[data-3d-vedere="taiat"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 90_000 });
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(p).toHaveAttribute('data-doar', 'da', { timeout: 60_000 });
  expect(await imparte(page)).toBe(1);
});

// ---- Felia 20.1↑l-5: un element căzut se reîncearcă doar la o schimbare a documentului, nu la comutări ----

/** Baza reliefurilor: numără citirile și, cât `__strica`, aruncă (un relief stricat, de probă). */
async function cuRelief(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __citiri: number; __strica: boolean };
    w.__citiri = 0;
    w.__strica = true;
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (this: IDBObjectStore, ...a: Parameters<typeof get>) {
      if (this.transaction.db.name === 'cncvs2-relief') {
        w.__citiri += 1;
        if (w.__strica) throw new Error('relief stricat, de probă');
      }
      return get.apply(this, a);
    };
  });
}
const citiri = (page: Page) => page.evaluate(() => (window as unknown as { __citiri: number }).__citiri);
const numarul = async (page: Page, camp: string): Promise<number> => Number((await page.locator(`[data-camp="${camp}"]`).inputValue()).replace(',', '.'));
async function pune(page: Page, camp: string, v: number): Promise<void> {
  await page.locator(`[data-camp="${camp}"]`).fill(String(v));
  await page.locator(`[data-camp="${camp}"]`).press('Enter');
}
const lumina = (c: Punct): number => 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2];
/**
 * Chenarul pe cutia [x, x + w] × [y, y + h] a foii: centrul lui e desenat, în afara cutiei e fundalul, iar colțurile cutiei
 * (4 mm spre interior) sunt fundal doar la o piesă rotită oblic.
 */
async function chenarPe(page: Page, x: number, y: number, w: number, h: number, oblic: boolean): Promise<void> {
  // Se așteaptă toate punctele deodată: după o editare, cadrul de dinainte mai e pe pânză o clipă.
  const puncte: [number, number, boolean][] = [
    [x + w / 2, y + h / 2, false],
    [x - 4, y + h / 2, true], [x + w + 4, y + h / 2, true], [x + w / 2, y - 4, true], [x + w / 2, y + h + 4, true],
    [x + 4, y + 4, oblic], [x + w - 4, y + 4, oblic], [x + 4, y + h - 4, oblic], [x + w - 4, y + h - 4, oblic],
  ];
  await expect.poll(async () => {
    const f = await fundal(page), rele: string[] = [];
    for (const [px, py, gol] of puncte) {
      const d = departe(await culoareLa(page, [px, py, 0]), f);
      if (gol ? d > 2 : d <= 8) rele.push(`(${px.toFixed(1)}, ${py.toFixed(1)}) ${gol ? 'nu e' : 'e'} fundal`);
    }
    return rele;
  }, { timeout: 15_000 }).toEqual([]);
}
async function golesteRetelele(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, er) => {
      const r = indexedDB.open('cncvs2-modele');
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { er(r.error); };
    });
    await new Promise<void>((ok, er) => {
      const tx = db.transaction([...db.objectStoreNames], 'readwrite');
      for (const n of db.objectStoreNames) tx.objectStore(n).clear();
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { er(tx.error); };
    });
    db.close();
  });
}
/** De câte ori a fost raportată căderea reliefului. */
const numara = (page: Page) => page.evaluate(() => (window as unknown as { __caderi: number }).__caderi);
const cuCaderi = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { __caderi: number };
  w.__caderi = 0;
  window.addEventListener('error', (e) => { if (e.message.includes('vederea 3D, modelul')) w.__caderi += 1; });
});

/** Câte 3 treceri prin comutatoare: „Cu placa” ↔ „Doar piesa” pe „Tăiat”, apoi „Modelul” ↔ „Tăiat”. */
async function comutari(page: Page): Promise<void> {
  await page.locator('[data-3d-vedere="taiat"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', /^(gata|eroare|lipsa|refuz)$/, { timeout: 60_000 });
  for (let i = 0; i < 3; i++) {
    await page.locator('[data-3d-placa="doar"]').click();
    await page.locator('[data-3d-placa="cu"]').click();
  }
  for (let i = 0; i < 3; i++) {
    await page.locator('[data-3d-vedere="model"]').click();
    await page.locator('[data-3d-vedere="taiat"]').click();
  }
  await page.locator('[data-3d-vedere="model"]').click();
}

test('un relief căzut nu se recitește la comutări; după o editare se încearcă din nou, și se vede', async ({ page }) => {
  test.setTimeout(150_000);
  await cuCaderi(page);
  await page.goto('/');
  await importaRelief(page);
  await cuRelief(page);
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(page.getByTestId('stare-3d-text')).toContainText('relief stricat', { timeout: 30_000 });
  const c0 = await citiri(page), e0 = await numara(page);
  await comutari(page);
  await page.waitForTimeout(1500);
  expect([await citiri(page), await numara(page)], 'fără editare, nicio recitire').toEqual([c0, e0]);
  // O editare cu baza tot stricată: se încearcă din nou, dar aceeași cădere a aceluiași element nu se mai raportează.
  const x = await numarul(page, 'pozitie-x'), y = await numarul(page, 'pozitie-y');
  await pune(page, 'pozitie-x', x + 1);
  await expect.poll(() => citiri(page)).toBeGreaterThan(c0);
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'eroare', { timeout: 30_000 });
  expect(await numara(page), 'aceeași cădere, o singură intrare în jurnal').toBe(e0);
  const c1 = await citiri(page);
  // Baza se repară, iar documentul se schimbă: relieful se încearcă din nou, și se vede.
  await page.evaluate(() => { (window as unknown as { __strica: boolean }).__strica = false; });
  await pune(page, 'pozitie-x', x + 2);
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(page.getByTestId('stare-3d-text')).not.toContainText('relief stricat');
  expect(await citiri(page)).toBeGreaterThan(c1);
  // Jumătatea neagră a reliefului, la 5 mm sub fața plăcii: în gol, mai închisă decât fața (nedesenată, ar fi fața plăcii).
  await expect.poll(async () => lumina(await culoareLa(page, [150, 150, 0])) - lumina(await culoareLa(page, [x + 2 + 48, y + 16, -5])))
    .toBeGreaterThan(25);
});

test('un model cu câmpul căzut nu se reface la comutări; după o editare, da', async ({ page }) => {
  test.setTimeout(150_000);
  await page.addInitScript(() => {
    const w = window as unknown as { __imparte: number; __strica: boolean };
    w.__imparte = 0;
    w.__strica = false;
    const orig = Worker.prototype.postMessage as (...a: unknown[]) => void;
    Worker.prototype.postMessage = function (this: Worker, m: unknown, t?: unknown): void {
      if ((m as { tip?: string } | null)?.tip === 'imparte') {
        w.__imparte += 1;
        if (w.__strica) { orig.call(this, { ...(m as object), celula: -1 }); return; }
      }
      orig.call(this, m, t);
    } as typeof Worker.prototype.postMessage;
  });
  await importaPrisma(page);
  await page.evaluate(() => { const w = window as unknown as { __imparte: number; __strica: boolean }; w.__imparte = 0; w.__strica = true; });
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'eroare', { timeout: 60_000 });
  const n0 = await imparte(page);
  await comutari(page);
  await page.waitForTimeout(1500);
  expect(await imparte(page), 'fără editare, niciun câmp nou').toBe(n0);
  const x = Number((await page.locator('[data-camp="pozitie-x"]').inputValue()).replace(',', '.'));
  await page.evaluate(() => { (window as unknown as { __strica: boolean }).__strica = false; });
  await page.locator('[data-camp="pozitie-x"]').fill(String(x + 1));
  await page.locator('[data-camp="pozitie-x"]').press('Enter');
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'gata', { timeout: 60_000 });
  expect(await imparte(page)).toBe(n0 + 1);
});

test('un relief căzut se vede ca chenar pe „Modelul” cu „Doar piesa”, la locul și cu rotirea lui', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  // 64 × 32 mm din 128 de pixeli: celula de 0,5 mm, ca latura chenarului să nu fie numărul celulelor.
  await importaRelief(page, 64, 128);
  await pune(page, 'pozitie-x', 60);
  await pune(page, 'pozitie-y', 60);
  await pune(page, 'rotire', 30);
  await page.locator('[data-oglindeste="orizontal"]').click();
  await cuRelief(page);
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(page.getByTestId('stare-3d-text')).toContainText('relief stricat', { timeout: 30_000 });
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-doar', 'da');
  // Rotirea și oglindirea sunt în jurul centrului, care rămâne (92, 76).
  const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
  const w = 64 * c + 32 * s, h = 64 * s + 32 * c;
  await chenarPe(page, 92 - w / 2, 76 - h / 2, w, h, true);
  // O altă rotire, cu vederea deschisă: oglindită, piesa stă la 150° pe foaie; câmpul la 150 o duce la 270°, dreaptă.
  await pune(page, 'rotire', 150);
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'eroare', { timeout: 30_000 });
  await chenarPe(page, 92 - 16, 76 - 32, 32, 64, false);
});

// 2b: chenarul unui model fără rețea.
test('un model cu rețeaua lipsă se vede ca chenar pe „Modelul” cu „Doar piesa”', async ({ page }) => {
  test.setTimeout(90_000);
  await importaPrisma(page);
  const x = await numarul(page, 'pozitie-x'), y = await numarul(page, 'pozitie-y');
  await golesteRetelele(page);
  await page.reload();
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'lipsa', { timeout: 30_000 });
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-doar', 'da');
  // Chenarul de 40 × 40: și colțul de dincolo de ipotenuză; în afara lui, fundalul.
  await nuEFundal(page, [x + 8, y + 8, 0], 'chenarul modelului');
  await nuEFundal(page, [x + 32, y + 32, 0], 'chenarul modelului, colțul opus');
  await eFundal(page, [x + 60, y + 20, 0], 'lângă chenar');
});

// 1: relieful vechi păstrat după o formă nouă căzută.
test('relieful vechi păstrat după o formă nouă căzută își ține eroarea la comutări; anulată forma, o pierde', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/');
  await importaRelief(page);
  await cuRelief(page);
  await page.evaluate(() => { (window as unknown as { __strica: boolean }).__strica = false; });
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await page.evaluate(() => { (window as unknown as { __strica: boolean }).__strica = true; });
  await page.locator('[data-camp="strat-mod"]').first().selectOption('scade');
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'eroare', { timeout: 30_000 });
  await page.locator('[data-3d-vedere="taiat"]').click();
  await page.locator('[data-3d-vedere="model"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'eroare');
  await expect(page.getByTestId('stare-3d-text')).toContainText('relief stricat');
  await page.locator('[data-3d-placa="doar"]').click();
  await page.locator('[data-3d-placa="cu"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'eroare');
  // Înapoi la forma încărcată: nu mai e nimic căzut.
  await page.locator('[data-actiune="istoric.anuleaza"]').first().click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(page.getByTestId('stare-3d-text')).not.toContainText('relief stricat');
});
