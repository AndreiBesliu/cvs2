import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Găurile numărate (ADR 0332 §1, felia 10.4↑z-2): cu bifa din Setări › Cotele › Comportament, cercurile cu același diametru și
 * aceeași tăiere, scrise o dată, lângă cel mai de sus, cu o săgeată spre el. „Adaugă cerc” pune cercul R15 (55..85, 35..65),
 * cu interiorul la 8 mm (operația implicită). Oprită (implicit), nimic; nimic nu intră în document.
 */
test.use({ viewport: { width: 1280, height: 720 } });

const grupuri = (page: Page) => page.locator('[data-testid="gauri-numarate"] g.gaura-numarata');
const pornite = async (page: Page): Promise<void> => {
  await page.addInitScript(() => { localStorage.setItem('cncvs2.cote', JSON.stringify({ v: 1, comportament: { gauri: true } })); });
};

test.describe('în română', () => {
  test.use({ locale: 'ro-RO' });

  test('pornite: un cerc, apoi doi la fel, numărați o dată; săgeata pleacă din cerc', async ({ page }) => {
    await pornite(page);
    await page.goto('/');
    await adauga(page, 'cerc');
    await expect(grupuri(page)).toHaveCount(1);
    await expect(grupuri(page).locator('text')).toHaveText('Ø30 adânc 8 mm');
    await adauga(page, 'cerc');
    await expect(grupuri(page)).toHaveCount(1);
    await expect(grupuri(page).locator('text')).toHaveText('2× Ø30 adânc 8 mm');
    await expect(grupuri(page)).toHaveAttribute('data-numar', '2');
    // Săgeata pleacă de pe cerc, la 45° (centrul (70, 50), raza 15): (70 + 15/√2, 50 + 15/√2), pe ecran.
    const linie = grupuri(page).locator('line').first();
    const x1 = Number(await linie.getAttribute('x1')), y1 = Number(await linie.getAttribute('y1'));
    const p = (await ecran(page, await vedere(page)))(70 + 15 * Math.SQRT1_2, 50 + 15 * Math.SQRT1_2);
    expect(Math.hypot(x1 - p.x, y1 - p.y), 'săgeata, din cerc').toBeLessThan(1);
    // Un dreptunghi nu e gaură.
    await adauga(page, 'dreptunghi');
    await expect(grupuri(page)).toHaveCount(1);
  });

  test('oprite (implicit): nimic, nici cu stratul cotelor pus (unealta Cote)', async ({ page }) => {
    await page.goto('/');
    await adauga(page, 'cerc');
    await page.locator('[data-unealta="cote"]').click();
    await expect(page.getByTestId('strat-cote')).toBeAttached();
    await expect(page.getByTestId('cote-bara')).toBeVisible();
    await expect(page.getByTestId('gauri-numarate')).toHaveCount(0);
  });
});

test.describe('în engleză', () => {
  test.use({ locale: 'en-US' });

  test('textele englezești', async ({ page }) => {
    await pornite(page);
    await page.goto('/');
    await adauga(page, 'cerc');
    await adauga(page, 'cerc');
    await expect(grupuri(page).locator('text')).toHaveText('2× Ø30 deep 8 mm');
  });
});
