import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Cifra vie între primul și al doilea punct (ADR 0333 §1, felia 10.4↑z-11): după primul clic, lângă linia punctată, valoarea
 * pe care o va avea cota, în felul ales (orizontală: |Δx|; verticală: |Δy|; aliniată: distanța; automată: Δx și Δy, fiindcă
 * felul se alege abia după locul liniei). Dreptunghiul „Adaugă dreptunghi”: 100 × 60 din (20, 20).
 */
test.use({ locale: 'ro-RO', viewport: { width: 1280, height: 720 } });

type P = { readonly x: number; readonly y: number };
const cifra = (page: Page) => page.getByTestId('cota-elastic-cifra');

async function laPunct(page: Page, p: P, apasa: boolean): Promise<void> {
  const s = (await ecran(page, await vedere(page)))(p.x, p.y);
  await page.mouse.move(s.x, s.y, { steps: 3 });
  if (apasa) await page.mouse.click(s.x, s.y);
}
async function pornesteCota(page: Page, fel: string): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="cote"]').click();
  await page.getByTestId(`cote-fel-${fel}`).click();
  await expect(page.getByTestId('strat-cote')).toHaveAttribute('data-fel', fel);
  await expect(cifra(page)).toHaveCount(0);
  await laPunct(page, { x: 20, y: 20 }, true);
  await laPunct(page, { x: 100, y: 80 }, false);
}

for (const [fel, text] of [['orizontala', '80'], ['verticala', '60'], ['aliniata', '100'], ['automata', 'Δx 80 · Δy 60']] as const) {
  test(`${fel}: după primul punct, cifra vie spune ${text}`, async ({ page }) => {
    await pornesteCota(page, fel);
    await expect(cifra(page)).toHaveText(text);
  });
}

test('cifra urmează cursorul și pleacă la al doilea punct; cota pusă are aceeași valoare', async ({ page }) => {
  await pornesteCota(page, 'orizontala');
  await expect(cifra(page)).toHaveText('80');
  await laPunct(page, { x: 120, y: 80 }, false);
  await expect(cifra(page)).toHaveText('100');
  await laPunct(page, { x: 120, y: 80 }, true);
  await expect(cifra(page)).toHaveCount(0);
  await laPunct(page, { x: 70, y: 95 }, true);
  const cota = page.locator('[data-testid="strat-cote"] g[data-cota]');
  await expect(cota).toHaveCount(1);
  await expect(cota).toHaveAttribute('data-text', '100');
  await expect(cifra(page)).toHaveCount(0);
});

test('Escape după primul punct scoate cifra', async ({ page }) => {
  await pornesteCota(page, 'verticala');
  await expect(cifra(page)).toHaveText('60');
  await page.keyboard.press('Escape');
  await expect(cifra(page)).toHaveCount(0);
});

test('spre stânga și în jos, cifra rămâne pozitivă', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="cote"]').click();
  await page.getByTestId('cote-fel-automata').click();
  await laPunct(page, { x: 120, y: 80 }, true);
  await laPunct(page, { x: 40, y: 20 }, false);
  await expect(cifra(page)).toHaveText('Δx 80 · Δy 60');
});
