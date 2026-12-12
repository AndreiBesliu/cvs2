import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Notele operațiilor (ADR 0332 §2, felia 10.4↑z): cu bifa din Setări › Cotele › Comportament, deasupra fiecărei piese cu
 * operații, felul tăieturii și adâncimea, din document, la fiecare desen. „Adaugă dreptunghi” are exteriorul la 3 mm, „Adaugă
 * cerc” interiorul la 8 mm (operația implicită). Oprită (implicit), nicio notă; nimic nu intră în document.
 */
test.use({ viewport: { width: 1280, height: 720 } });

const note = (page: Page) => page.locator('[data-testid="note-operatii"] text.nota-operatie');
const pornite = async (page: Page): Promise<void> => {
  await page.addInitScript(() => { localStorage.setItem('cncvs2.cote', JSON.stringify({ v: 1, comportament: { note: true } })); });
};

test.describe('în română', () => {
  test.use({ locale: 'ro-RO' });

  test('pornite: nota fiecărei piese, ținută la zi când se adaugă alta; fără cote pe foaie', async ({ page }) => {
    await pornite(page);
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    await expect(note(page)).toHaveCount(1);
    await expect(note(page).first()).toHaveText('Exterior 3 mm');
    await adauga(page, 'cerc');
    await expect(note(page)).toHaveCount(2);
    await expect(note(page).nth(1)).toHaveText('Interior 8 mm');
    // Nota stă deasupra piesei ei, centrată: dreptunghiul e (20, 20)–(120, 80), deci sub notă e latura de sus, y = 80, iar
    // mijlocul notei e la x = 70.
    const r = await note(page).first().boundingBox();
    const sus = (await ecran(page, await vedere(page)))(70, 80);
    expect(r).not.toBeNull();
    expect(r!.y + r!.height, 'nota, deasupra laturii de sus').toBeLessThanOrEqual(sus.y + 1);
    expect(Math.abs(r!.x + r!.width / 2 - sus.x), 'nota, centrată pe piesă').toBeLessThan(2);
    await expect(page.locator('[data-testid="strat-cote"] [data-cota]')).toHaveCount(0);
  });

  test('oprite (implicit): nicio notă, nici cu stratul cotelor pus (unealta Cote)', async ({ page }) => {
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    // Unealta Cote pune stratul cotelor oricum: abia cu el de față, lipsa notelor spune ceva.
    await page.locator('[data-unealta="cote"]').click();
    await expect(page.getByTestId('cote-bara')).toBeVisible();
    await expect(page.getByTestId('strat-cote')).toBeAttached();
    await expect(page.getByTestId('note-operatii')).toHaveCount(0);
  });
});

test.describe('în engleză', () => {
  test.use({ locale: 'en-US' });

  test('textele englezești', async ({ page }) => {
    await pornite(page);
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    await expect(note(page).first()).toHaveText('Outside 3 mm');
  });
});
