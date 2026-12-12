import { test, expect, type Page } from '@playwright/test';
import { adauga, deschideMeniulContului, ecran, vedere } from './ajutor-panza.ts';

/**
 * „Alege cota nouă după punere” (ADR 0332 §4, felia 10.4↑z-4): cu bifa din Setări › Cotele › Comportament, după ce pui o
 * cotă, panoul trece pe ea. Oprită (implicit), cota se pune și nu e aleasă, ca până acum. În lanț nu se alege: clicul
 * următor pune cota următoare.
 */
test.use({ viewport: { width: 1280, height: 720 }, locale: 'ro-RO' });

type P = { readonly x: number; readonly y: number };
const strat = (page: Page) => page.getByTestId('strat-cote');
// Cotele puse; cota următoare a seriei, desenată sub maus, nu e una dintre ele.
const cote = (page: Page) => page.locator('[data-testid="strat-cote"] g[data-cota]:not(.cota-noua)');

async function clic(page: Page, p: P): Promise<void> {
  const s = (await ecran(page, await vedere(page)))(p.x, p.y);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  await page.mouse.click(s.x, s.y);
}
async function cuSetare(page: Page, alege: boolean | null): Promise<void> {
  if (alege !== null) {
    await page.addInitScript((a) => { localStorage.setItem('cncvs2.cote', JSON.stringify({ v: 1, comportament: { alege: a } })); }, alege);
  }
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
}
/** O cotă orizontală pe vârfurile de sus ale dreptunghiului (20, 20)–(120, 80), cu linia deasupra. */
async function puneOrizontala(page: Page): Promise<void> {
  await clic(page, { x: 21, y: 79 });
  await expect(strat(page)).toHaveAttribute('data-puse', '1');
  await clic(page, { x: 119, y: 80.5 });
  await expect(strat(page)).toHaveAttribute('data-puse', '2');
  await clic(page, { x: 70, y: 95 });
  await expect(cote(page)).toHaveCount(1);
}

test('pornită: cota pusă e aleasă, cu panoul ei, iar unealta rămâne Cote', async ({ page }) => {
  await cuSetare(page, true);
  await puneOrizontala(page);
  const id = await cote(page).first().getAttribute('data-cota');
  await expect(page.getByTestId('panou-cota')).toHaveAttribute('data-cota', id!);
  await expect(page.locator('[data-unealta="cote"]')).toHaveAttribute('aria-pressed', 'true');
});

test('oprită (implicit): cota se pune, nu e aleasă', async ({ page }) => {
  await cuSetare(page, null);
  await puneOrizontala(page);
  await expect(page.locator('[data-unealta="cote"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('panou-cota')).toHaveCount(0);
});

test('pornită, în lanț: cotele se pun una după alta, fără să fie alese', async ({ page }) => {
  await cuSetare(page, true);
  await page.getByTestId('cote-fel-lant').click();
  await expect(strat(page)).toHaveAttribute('data-fel', 'lant');
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 70, y: 80 });
  await clic(page, { x: 70, y: 95 });
  await expect(cote(page)).toHaveCount(1);
  await expect(page.getByTestId('panou-cota')).toHaveCount(0);
  await expect(strat(page)).toHaveAttribute('data-serie', 'lant');
  await clic(page, { x: 120, y: 80 });
  await expect(cote(page)).toHaveCount(2);
  await expect(page.getByTestId('panou-cota')).toHaveCount(0);
});

test('bifa din Setări › Cotele', async ({ page }) => {
  await page.goto('/');
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  const bifa = page.getByTestId('dialog-setari').locator('[data-setare="comportament.alege"]');
  await expect(bifa).not.toBeChecked();
  await expect(page.getByTestId('dialog-setari')).toContainText('Alege cota nouă după punere');
  await bifa.check();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cncvs2.cote') ?? '{}')?.comportament ?? {}))
    .toMatchObject({ alege: true, gauri: false });
});
