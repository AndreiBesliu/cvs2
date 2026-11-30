import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { ecran, vedere } from './ajutor-panza.ts';

/**
 * Unealta Arc (felia 6.X↑, cererea owner-ului din 30.11.2026), în Edge: A o alege; felul „prin trei puncte” (un capăt,
 * celălalt capăt, un punct de pe arc; Shift: semicercul de partea cursorului) și felul „din centru” (centrul, începutul,
 * sfârșitul, cu arcul care urmează mausul și trece de o jumătate de cerc). Arcul intră în proiect ca o cale deschisă, cu
 * originea în primul capăt; Backspace scoate ultimul punct, Esc renunță la arcul început, iar felul se ține în browser.
 */
test.use({ locale: 'ro-RO' });

type P = { readonly x: number; readonly y: number };
type Varf = { readonly p: P; readonly s: { readonly tip: string; readonly bulge?: number } };
type Salvat = {
  readonly rev: number;
  readonly piese: ReadonlyArray<{ readonly operatii: ReadonlyArray<Record<string, unknown>>; readonly radacina: { readonly forma: { readonly tip: string; readonly inchis?: boolean; readonly varfuri?: readonly Varf[] } } }>;
  readonly foi: ReadonlyArray<{ readonly instante: ReadonlyArray<{ readonly x: number; readonly y: number }> }>;
};
const arc = (page: Page) => page.getByTestId('arc');
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function peEcran(page: Page, p: P): Promise<P> {
  return (await ecran(page, await vedere(page)))(p.x, p.y);
}
async function clic(page: Page, p: P): Promise<void> {
  const s = await peEcran(page, p);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  await page.mouse.click(s.x, s.y);
}
async function muta(page: Page, p: P): Promise<void> {
  const s = await peEcran(page, p);
  await page.mouse.move(s.x, s.y, { steps: 3 });
}

/** Aplicația, fără lipire (punctele cad exact unde se apasă), cu unealta Arc aleasă din tastă. */
async function cuArc(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-editare="lipire"]').click();
  await page.locator('[data-unealta="selectie"]').focus();
  await page.keyboard.press('a');
  await expect(page.locator('[data-unealta="arc"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(arc(page)).toHaveAttribute('data-puse', '0');
}

async function salvat(page: Page, rev: number): Promise<Salvat> {
  return JSON.parse(await documentSalvat(page, rev)) as Salvat;
}
/** Un clic cade la cel mult un pixel de punctul cerut: în mm, sub o jumătate de milimetru la scara probei. */
const aproape = (a: number, b: number, tol = 0.6): void => { expect(Math.abs(a - b), `${a} ≠ ${b}`).toBeLessThanOrEqual(tol); };

test('A: arcul prin trei puncte (un capăt, celălalt capăt, un punct de pe arc) intră ca o cale deschisă cu un arc; anularea îl scoate', async ({ page }) => {
  await cuArc(page);
  await expect(page.locator('[data-editare="arc-fel"]')).toHaveValue('trei');
  await expect(page.getByTestId('arc-sfat')).toHaveText('Clic: primul capăt al arcului.');
  await clic(page, { x: 20, y: 20 });
  await expect(arc(page)).toHaveAttribute('data-puse', '1');
  await expect(page.getByTestId('arc-sfat')).toHaveText('Clic: celălalt capăt. Esc renunță.');
  await clic(page, { x: 60, y: 20 });
  await expect(arc(page)).toHaveAttribute('data-puse', '2');
  await expect(page.getByTestId('arc-sfat')).toContainText('un punct de pe arc');
  // Punctul de pe arc, la o rază deasupra mijlocului corzii: semicercul de sus, mers în sensul acelor (bulge −1).
  await muta(page, { x: 40, y: 40 });
  await expect(arc(page)).toHaveAttribute('data-arc', 'da');
  await clic(page, { x: 40, y: 40 });
  await expect(arc(page)).toHaveAttribute('data-puse', '0');
  await expect(randuri(page)).toHaveCount(1);
  await expect(randuri(page).first()).toContainText('cale');
  await expect(page.locator('[data-unealta="arc"]')).toHaveAttribute('aria-pressed', 'true');

  const d = await salvat(page, 1);
  const forma = d.piese[0]?.radacina.forma;
  expect(forma?.tip).toBe('cale');
  expect(forma?.inchis).toBe(false);
  expect(forma?.varfuri?.map((v) => v.s.tip)).toEqual(['A', 'L']);
  aproape(forma?.varfuri?.[0]?.s.bulge ?? 0, -1, 0.05);
  aproape(d.foi[0]?.instante[0]?.x ?? 0, 20);
  aproape(d.foi[0]?.instante[0]?.y ?? 0, 20);
  aproape(forma?.varfuri?.[1]?.p.x ?? 0, 40);
  aproape(forma?.varfuri?.[1]?.p.y ?? 0, 0);
  expect(d.piese[0]?.operatii.length).toBe(1);

  await page.locator('[data-unealta="selectie"]').focus();
  await page.keyboard.press('Control+z');
  await expect(randuri(page)).toHaveCount(0);
});

test('Shift face semicercul de partea cursorului; Backspace scoate ultimul punct; Esc renunță la arc și lasă unealta aleasă', async ({ page }) => {
  await cuArc(page);
  await clic(page, { x: 30, y: 50 });
  // Al doilea clic în același loc nu pune nimic: fără coardă nu e arc.
  await clic(page, { x: 30, y: 50 });
  await expect(arc(page)).toHaveAttribute('data-puse', '1');
  await clic(page, { x: 90, y: 50 });
  await expect(arc(page)).toHaveAttribute('data-puse', '2');
  await page.keyboard.press('Backspace');
  await expect(arc(page)).toHaveAttribute('data-puse', '1');
  await clic(page, { x: 90, y: 50 });
  await expect(arc(page)).toHaveAttribute('data-puse', '2');
  await page.keyboard.press('Escape');
  await expect(arc(page)).toHaveAttribute('data-puse', '0');
  await expect(page.locator('[data-unealta="arc"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(randuri(page)).toHaveCount(0);

  // Sub coardă, aproape de ea: fără Shift ar ieși un arc aproape drept; cu Shift, semicercul de jos (trigonometric: bulge 1).
  await clic(page, { x: 30, y: 50 });
  await clic(page, { x: 90, y: 50 });
  await page.keyboard.down('Shift');
  await clic(page, { x: 50, y: 47 });
  await page.keyboard.up('Shift');
  await expect(randuri(page)).toHaveCount(1);
  const d = await salvat(page, 1);
  expect(d.piese[0]?.radacina.forma.varfuri?.[0]?.s).toEqual({ tip: 'A', bulge: 1 });

  // Arcul pus rămâne ales; cu alt arc început, Delete scoate punctul lui, nu arcul ales.
  await clic(page, { x: 30, y: 80 });
  await expect(arc(page)).toHaveAttribute('data-puse', '1');
  await page.keyboard.press('Delete');
  await expect(arc(page)).toHaveAttribute('data-puse', '0');
  await expect(randuri(page)).toHaveCount(1);

  // Un al treilea punct chiar pe coardă nu face un arc: arcul început rămâne, pentru alt clic.
  await clic(page, { x: 30, y: 80 });
  await clic(page, { x: 90, y: 80 });
  await clic(page, { x: 60, y: 80 });
  await expect(arc(page)).toHaveAttribute('data-puse', '2');
  await expect(randuri(page)).toHaveCount(1);
});

test('din centru: centrul, începutul, apoi sfârșitul; arcul urmează mausul și trece de o jumătate de cerc; felul se ține în browser', async ({ page }) => {
  await cuArc(page);
  await page.locator('[data-editare="arc-fel"]').selectOption('centru');
  await expect(arc(page)).toHaveAttribute('data-fel', 'centru');
  await expect(page.getByTestId('arc-sfat')).toHaveText('Clic: centrul arcului.');
  await clic(page, { x: 60, y: 50 });
  await expect(page.getByTestId('arc-sfat')).toContainText('începutul arcului');
  await clic(page, { x: 80, y: 50 });
  await expect(arc(page)).toHaveAttribute('data-puse', '2');
  // În jurul centrului, în sens trigonometric, trei sferturi de cerc: sus, stânga, jos.
  for (const p of [{ x: 74, y: 64 }, { x: 60, y: 70 }, { x: 46, y: 64 }, { x: 40, y: 50 }, { x: 46, y: 36 }]) await muta(page, p);
  await expect(arc(page)).toHaveAttribute('data-arc', 'da');
  await clic(page, { x: 60, y: 30 });
  await expect(randuri(page)).toHaveCount(1);
  const d = await salvat(page, 1);
  const v = d.piese[0]?.radacina.forma.varfuri ?? [];
  // 270° trigonometric: două arce egale, fiecare cu bulge tan(270° / 8).
  expect(v.map((x) => x.s.tip)).toEqual(['A', 'A', 'L']);
  aproape(v[0]?.s.bulge ?? 0, Math.tan((270 * Math.PI) / 1440), 0.02);
  aproape(v[1]?.s.bulge ?? 0, Math.tan((270 * Math.PI) / 1440), 0.02);
  aproape(d.foi[0]?.instante[0]?.x ?? 0, 80);
  aproape(d.foi[0]?.instante[0]?.y ?? 0, 50);
  // Capătul, față de început: (60, 30) − (80, 50).
  aproape(v[2]?.p.x ?? 0, -20);
  aproape(v[2]?.p.y ?? 0, -20);

  await page.reload();
  await page.locator('[data-unealta="arc"]').click();
  await expect(page.locator('[data-editare="arc-fel"]')).toHaveValue('centru');
});
