import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Mărunțișurile din constatarea 10 a auditului cotelor (felia 10.4↑p, `docs/linii/audit-cote.md`), fără decizie:
 * - linia unei cote trasă cu mausul se lipește la 1 mm (cu Alt, liberă), nu iese la 29,216 mm;
 * - la Automată, pe cadranul unui cerc (punctul numit bate cercul, deci o cotă între puncte), sfatul spune „Shift + clic:
 *   diametrul”, iar Shift + clic chiar dă diametrul;
 * - la primul clic pe un vârf, sfatul pomenește latura (pe o formă rotită, o orizontală pe două vârfuri arată proiecția).
 * Dreptunghiul de probă: „Adaugă dreptunghi” (100 × 60 din (20, 20)); cercul: „Adaugă cerc” (raza 15, centrul în (70, 50)).
 */
test.use({ locale: 'ro-RO', viewport: { width: 1280, height: 720 } });

type P = { readonly x: number; readonly y: number };
const strat = (page: Page) => page.getByTestId('strat-cote');
const cote = (page: Page) => page.locator('[data-testid="strat-cote"] g[data-cota]');
const sfat = (page: Page) => page.getByTestId('cote-sfat');

async function peEcran(page: Page, p: P): Promise<P> {
  return (await ecran(page, await vedere(page)))(p.x, p.y);
}
async function clic(page: Page, p: P, cu?: 'Shift'): Promise<void> {
  const s = await peEcran(page, p);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  if (cu) await page.keyboard.down(cu);
  await page.mouse.click(s.x, s.y);
  if (cu) await page.keyboard.up(cu);
}
async function alegeCote(page: Page, fel: string): Promise<void> {
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
  await page.getByTestId(`cote-fel-${fel}`).click();
  await expect(strat(page)).toHaveAttribute('data-fel', fel);
}
/** Distanța liniei, din panoul cotei alese, ca număr. */
async function distanta(page: Page): Promise<number> {
  const v = await page.locator('[data-camp="cota-distanta"]').inputValue();
  return Number(v.replace(',', '.'));
}

test('linia trasă cu mausul se lipește la 1 mm; cu Alt, rămâne unde e lăsată', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await alegeCote(page, 'orizontala');
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 120, y: 80 });
  await clic(page, { x: 70, y: 95 });
  await expect(cote(page)).toHaveCount(1);
  // Aleasă: un clic pe cifră.
  await clic(page, { x: 70, y: 96 });
  await expect(strat(page)).toHaveAttribute('data-aleasa', /.+/);
  // Trasă la y ≈ 107,37 (o fracțiune de milimetru): distanța iese întreagă.
  for (const [y, alt] of [[107.37, false], [104.63, true]] as const) {
    const inainte = await distanta(page);
    const a = await peEcran(page, { x: 70, y: inainte + 80 + 1 });
    const b = await peEcran(page, { x: 70, y });
    await page.mouse.move(a.x, a.y, { steps: 2 });
    await page.mouse.down();
    if (alt) await page.keyboard.down('Alt');
    await page.mouse.move(b.x, b.y, { steps: 6 });
    await page.mouse.up();
    if (alt) await page.keyboard.up('Alt');
    // Panoul se reface după scrierea documentului: sub încărcare, citit imediat după eliberare, arăta încă distanța de dinainte.
    await expect.poll(() => distanta(page), 'panoul, cu distanța nouă').not.toBe(inainte);
    const d = await distanta(page);
    if (alt) {
      expect(Math.abs(d - Math.round(d)), `cu Alt, ${d} rămâne liberă`).toBeGreaterThan(0.01);
    } else {
      expect(d, 'fără Alt, un milimetru întreg').toBe(Math.round(d));
      expect(Math.abs(d - 27)).toBeLessThanOrEqual(1);
    }
  }
});

test('la Automată, pe cadranul unui cerc: sfatul spune Shift + clic, iar Shift + clic dă diametrul', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await alegeCote(page, 'automata');
  // Cursorul pe cadranul din dreapta (85, 50).
  const q = await peEcran(page, { x: 85, y: 50 });
  await page.mouse.move(q.x, q.y, { steps: 3 });
  await expect(page.getByTestId('cote-lipire')).toHaveAttribute('data-fel', 'cadran');
  await expect(sfat(page)).toContainText('Shift + clic: diametrul');
  // Fără Shift, cadranul începe o cotă între puncte (sfatul cere al doilea punct).
  await page.mouse.click(q.x, q.y);
  await expect(strat(page)).toHaveAttribute('data-puse', '1');
  await page.keyboard.press('Escape');
  await expect(strat(page)).toHaveAttribute('data-puse', '0');
  // Cu Shift, cercul: diametrul, apoi locul cifrei.
  await clic(page, { x: 85, y: 50 }, 'Shift');
  await expect(strat(page)).toHaveAttribute('data-cerc', '');
  await clic(page, { x: 100, y: 60 });
  await expect(cote(page)).toHaveCount(1);
  await expect(cote(page).first()).toHaveAttribute('data-fel', 'diametru');
  // Pe alt punct numit (centrul cercului) și departe de cerc, sfatul obișnuit.
  const centru = await peEcran(page, { x: 70, y: 50 });
  await page.mouse.move(centru.x, centru.y, { steps: 3 });
  await expect(page.getByTestId('cote-lipire')).toHaveAttribute('data-fel', 'centru');
  await expect(sfat(page)).not.toContainText('Shift + clic: diametrul');
  const g = await peEcran(page, { x: 150, y: 150 });
  await page.mouse.move(g.x, g.y, { steps: 3 });
  await expect(sfat(page)).not.toContainText('Shift + clic: diametrul');
});

test('primul clic pe un vârf: sfatul pomenește latura (lungimea adevărată a unei laturi oblice)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  for (const fel of ['automata', 'orizontala', 'verticala'] as const) {
    await alegeCote(page, fel);
    await clic(page, { x: 20, y: 20 });
    await expect(strat(page)).toHaveAttribute('data-puse', '1');
    await expect(sfat(page)).toContainText('clic pe latură');
    await page.keyboard.press('Escape');
    await page.locator('[data-unealta="selectie"]').click();
  }
  // Pe un punct care nu e vârf (mijlocul laturii de jos), sfatul obișnuit.
  await alegeCote(page, 'orizontala');
  await clic(page, { x: 70, y: 20 });
  await expect(strat(page)).toHaveAttribute('data-puse', '1');
  await expect(sfat(page)).not.toContainText('clic pe latură');
});

test('sfatul pentru al doilea punct, după un vârf, încape întreg la 1280 px, cu fontul lat, în ambele limbi (ADR 0333 §5)', async ({ page }) => {
  // Cipul sfatului are cel mult 36 rem; fontul lat al probelor (13.A↑c): Verdana aici, DejaVu Sans pe Linux.
  for (const limba of ['ro', 'en'] as const) {
    await page.goto('/');
    await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
    if (limba === 'en') await page.locator('[data-limba="en"], button:has-text("EN")').first().click();
    await adauga(page, 'dreptunghi');
    for (const fel of ['orizontala', 'verticala', 'automata'] as const) {
      await alegeCote(page, fel);
      await clic(page, { x: 20, y: 20 });
      await expect(strat(page)).toHaveAttribute('data-puse', '1');
      const taiat = await sfat(page).evaluate((e) => e.scrollWidth > e.clientWidth + 1);
      expect(taiat, `${limba} ${fel}: ${await sfat(page).innerText()}`).toBe(false);
      await page.keyboard.press('Escape');
      await page.locator('[data-unealta="selectie"]').click();
    }
  }
});
