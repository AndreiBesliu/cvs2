import { test, expect, type Page } from '@playwright/test';
import { adauga, deschideMeniulContului, ecran, vedere } from './ajutor-panza.ts';

/**
 * Cotele pe pânză au mărimea fixă pe ecran (ADR 0330, completarea din 29.11, felia 10.4↑h), în browser: cifra are înălțimea
 * aleasă în pixeli (implicit 12) la orice zoom de la pragul aplicației (6 %) în sus, iar sub el se micșorează odată cu
 * desenul; săgețile și golul urmează cifra; înălțimea în mm din Setări e a hârtiei și nu schimbă pânza; distanța liniilor puse
 * de aplicație (linia de bază, „Cotează selecția”) urmează cifrele de pe ecran. Cota de probă: orizontala de 100 mm de pe
 * vârfurile de sus ale dreptunghiului „Adaugă dreptunghi” (100 × 60 din (20, 20)).
 */
test.use({ locale: 'ro-RO' });

type P = { readonly x: number; readonly y: number };
/** Pixeli pe mm la zoomul de 100 % (96 dpi), scris aici de mână: proba nu importă din aplicație. */
const PX_PE_MM = 96 / 25.4;
const PRAG = (6 / 100) * PX_PE_MM;
const strat = (page: Page) => page.getByTestId('strat-cote');
const cote = (page: Page) => page.locator('[data-testid="strat-cote"] g[data-cota]:not(.cota-noua)');
const cota = (page: Page) => cote(page).first();
const dialog = (page: Page) => page.getByTestId('dialog-setari');
const setare = (page: Page, s: string) => dialog(page).locator(`[data-setare="${s}"]`);

async function clic(page: Page, p: P): Promise<void> {
  const s = (await ecran(page, await vedere(page)))(p.x, p.y);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  await page.mouse.click(s.x, s.y);
}

async function cuCota(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
  await clic(page, { x: 21, y: 79 });
  await clic(page, { x: 119, y: 80.5 });
  await clic(page, { x: 70, y: 95 });
  await expect(cota(page)).toHaveAttribute('data-text', '100');
}

/** Rotița, cu mausul pe mijlocul dreptunghiului, până când scara trece de `tinta` (în jos sau în sus); întoarce scara. */
async function zoomPana(page: Page, tinta: number): Promise<number> {
  for (let k = 0; k < 40; k++) {
    const v = await vedere(page);
    if (Math.abs(Math.log(v.scara / tinta)) < 0.02) return v.scara;
    const m = (await ecran(page, v))(70, 50);
    await page.mouse.move(m.x, m.y);
    // scara nouă = scara · e^(−0,0015 · deltaY)
    const d = Math.log(v.scara / tinta) / 0.0015;
    await page.mouse.wheel(0, Math.max(-600, Math.min(600, d)));
    await expect.poll(async () => (await vedere(page)).scara).not.toBe(v.scara);
  }
  throw new Error(`zoomul n-a ajuns la ${tinta}`);
}

const inaltimeCifra = async (page: Page): Promise<number> => Number(await cota(page).locator('text').getAttribute('font-size'));

/** Lungimea pe ecran a primei săgeți (de la vârf la mijlocul bazei), în pixeli. */
async function lungimeSageata(page: Page): Promise<number> {
  const p = (await cota(page).locator('polygon.cota-capat').first().getAttribute('points')) ?? '';
  const [v, b1, b2] = p.split(' ').map((q) => q.split(',').map(Number));
  if (!v || !b1 || !b2) throw new Error(`săgeata n-are trei puncte: ${p}`);
  return Math.hypot((b1[0]! + b2[0]!) / 2 - v[0]!, (b1[1]! + b2[1]!) / 2 - v[1]!);
}

/** Lungimea pe ecran a liniei de cotă (capăt la capăt), în pixeli: 100 mm la scara vederii. */
async function lungimeLinie(page: Page): Promise<number> {
  const l = cota(page).locator('line.cota-linie').first();
  const n = async (a: string): Promise<number> => Number(await l.getAttribute(a));
  return Math.hypot((await n('x2')) - (await n('x1')), (await n('y2')) - (await n('y1')));
}

test('cifra și săgețile au aceeași mărime pe ecran la orice zoom de la prag în sus: 12 px, cu săgeata de 12 · 2,5 / 3,5', async ({ page }) => {
  await cuCota(page);
  const sageata = (12 * 2.5) / 3.5;
  for (const tinta of [(await vedere(page)).scara, 6, 0.9, PRAG * 1.3]) {
    const scara = await zoomPana(page, tinta);
    expect(scara, 'deasupra pragului de 6 %').toBeGreaterThan(PRAG);
    expect(Math.abs((await inaltimeCifra(page)) - 12), `cifra la ${scara} px/mm`).toBeLessThan(1e-6);
    expect(Math.abs((await lungimeSageata(page)) - sageata), `săgeata la ${scara} px/mm`).toBeLessThan(1e-3);
    // Linia de cotă rămâne a desenului: 100 mm la scara vederii.
    expect(Math.abs((await lungimeLinie(page)) - 100 * scara), `linia la ${scara} px/mm`).toBeLessThan(1e-3);
  }
});

test('sub pragul de zoom (6 %), cifra și săgețile se micșorează odată cu desenul; sub pragul cifrelor (6 px) rămâne doar titlul', async ({ page }) => {
  await cuCota(page);
  // La 4,5 %: trei sferturi din mărimea de pe ecran.
  const scara = await zoomPana(page, PRAG * 0.75);
  expect(scara).toBeLessThan(PRAG);
  const h = (12 * scara) / PRAG;
  expect(h).toBeGreaterThan(6);
  expect(Math.abs((await inaltimeCifra(page)) - h)).toBeLessThan(1e-6);
  expect(Math.abs((await lungimeSageata(page)) - (h * 2.5) / 3.5)).toBeLessThan(1e-3);
  // La 2,4 %: cifra ar avea 4,8 px, sub pragul cifrelor din Setări (6 px), deci nu se mai scrie; cota rămâne desenată.
  await zoomPana(page, PRAG * 0.4);
  await expect(cota(page).locator('text')).toHaveCount(0);
  await expect(cota(page).locator('title')).toHaveText('100');
  await expect(cota(page).locator('line.cota-linie')).toHaveCount(1);
  // Înapoi peste prag: 12 px.
  await zoomPana(page, 1.5);
  expect(Math.abs((await inaltimeCifra(page)) - 12)).toBeLessThan(1e-6);
});

test('Setări › Cotele: „Înălțimea pe ecran” schimbă pânza pe loc și se ține; înălțimea în mm e a hârtiei și n-o schimbă', async ({ page }) => {
  await cuCota(page);
  await page.locator('[data-unealta="selectie"]').click();
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  await expect(dialog(page)).toBeVisible();
  const ecranul = setare(page, 'cifre.ecran');
  await expect(ecranul).toHaveValue('12');
  await ecranul.fill('24');
  await ecranul.press('Enter');
  await expect(cota(page).locator('text')).toHaveAttribute('font-size', '24');
  expect(Math.abs((await lungimeSageata(page)) - (24 * 2.5) / 3.5)).toBeLessThan(1e-3);
  // În afara marginilor (8–32): spus, neținut.
  await ecranul.fill('40');
  await ecranul.press('Enter');
  await expect(ecranul).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog(page).locator('.setari-gresit')).toContainText('între 8 și 32');
  await expect(cota(page).locator('text')).toHaveAttribute('font-size', '24');
  await ecranul.fill('24');
  await ecranul.press('Enter');
  // Înălțimea în mm: a exportului și a raportului; pânza rămâne la 24 px.
  const mm = setare(page, 'cifre.inaltime');
  await mm.fill('7');
  await mm.press('Enter');
  await expect(mm).toHaveAttribute('aria-invalid', 'false');
  await expect(cota(page).locator('text')).toHaveAttribute('font-size', '24');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(cota(page).locator('text')).toHaveAttribute('font-size', '24');
});

test('„Cotează selecția” pune liniile la distanța din Setări, pe măsura cifrelor de pe ecran: 10 / 3,5 din înălțimea lor', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  const scara = await zoomPana(page, 0.9);
  // La 0,9 px pe mm, cifra de 12 px are 13,33 mm pe foaie, iar linia stă la 10 / 3,5 din ea: 38,1 mm sub dreptunghi.
  const d = ((12 / scara) * 10) / 3.5;
  await page.locator('[data-unealta="selectie"]').click();
  await clic(page, { x: 70, y: 20 });
  const m = (await ecran(page, await vedere(page)))(70, 20);
  await page.mouse.click(m.x, m.y, { button: 'right' });
  await page.getByTestId('meniu-context').locator('[data-meniu="coteaza-selectia"]').click();
  await expect(cote(page)).toHaveCount(2);
  const latime = page.locator('[data-testid="strat-cote"] g[data-cota][data-fel="orizontala"]');
  const v = await vedere(page);
  const y = (v.ty - Number(await latime.locator('line.cota-linie').first().getAttribute('y1'))) / v.scara;
  expect(Math.abs(y - (20 - d)), `linia lățimii la y = ${y}, așteptat ${20 - d}`).toBeLessThan(0.02);
});

test('Măsoară: „Păstrează” și Enter pun linia cotei la distanța din Setări, pe măsura cifrelor de pe ecran', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  const scara = await zoomPana(page, 0.9);
  const d = ((12 / scara) * 10) / 3.5;
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
  await page.getByTestId('cote-fel-masoara').click();
  await expect(strat(page)).toHaveAttribute('data-fel', 'masoara');
  /** Depărtarea liniei cotei puse față de latura de sus a dreptunghiului (y = 80), în mm. */
  const departare = async (): Promise<number> => {
    const v = await vedere(page);
    const y = (v.ty - Number(await cota(page).locator('line.cota-linie').first().getAttribute('y1'))) / v.scara;
    return Math.abs(y - 80);
  };
  for (const cum of ['buton', 'enter'] as const) {
    await clic(page, { x: 20, y: 80 });
    await clic(page, { x: 120, y: 80 });
    await expect(page.getByTestId('masura')).toContainText('100');
    if (cum === 'buton') await page.getByTestId('masura-pastreaza').click();
    else await page.keyboard.press('Enter');
    await expect(cote(page)).toHaveCount(1);
    await expect(cota(page)).toHaveAttribute('data-fel', 'aliniata');
    expect(Math.abs((await departare()) - d), `${cum}: linia la ${await departare()} mm de latură, așteptat ${d}`).toBeLessThan(0.01);
    await page.keyboard.press('Control+z');
    await expect(cote(page)).toHaveCount(0);
  }
});

test('pragul de zoom ținut în browser (hotărât de owner din /admin, venit din cont) mută locul de la care cifrele se micșorează', async ({ page }) => {
  // 20 % în loc de implicitul de 6 %.
  await page.addInitScript(() => { localStorage.setItem('cncvs2.cote.prag-zoom', '{"v":1,"pragZoomCote":20}'); });
  await cuCota(page);
  const prag20 = (20 / 100) * PX_PE_MM;
  // La 15 % (mult peste 6 %, dar sub 20 %): trei sferturi din mărimea de pe ecran.
  const scara = await zoomPana(page, prag20 * 0.75);
  expect(scara).toBeGreaterThan(PRAG);
  expect(scara).toBeLessThan(prag20);
  expect(Math.abs((await inaltimeCifra(page)) - (12 * scara) / prag20)).toBeLessThan(1e-6);
  expect(await inaltimeCifra(page)).toBeLessThan(10);
  // La 30 %: mărimea întreagă.
  expect(await zoomPana(page, prag20 * 1.5)).toBeGreaterThan(prag20);
  expect(Math.abs((await inaltimeCifra(page)) - 12)).toBeLessThan(1e-6);
});

test('un prag stricat în browser nu strică pânza: merge implicitul de 6 %', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('cncvs2.cote.prag-zoom', '{"v":1,"pragZoomCote":"mare"}'); });
  await cuCota(page);
  const scara = await zoomPana(page, PRAG * 1.3);
  expect(scara).toBeGreaterThan(PRAG);
  expect(Math.abs((await inaltimeCifra(page)) - 12)).toBeLessThan(1e-6);
  const mic = await zoomPana(page, PRAG * 0.75);
  expect(Math.abs((await inaltimeCifra(page)) - (12 * mic) / PRAG)).toBeLessThan(1e-6);
});

