import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

/**
 * Notele operațiilor și găurile numărate în raportul foilor (ADR 0332, răspunsul 3a; felia 10.4↑z-5), în browser: bifa „Cu
 * notele operațiilor (N)” apare doar când o foaie are operații sau găuri, pornește după Setări › Cotele › Raportul foilor
 * (oprită implicit) și scrie pe desenul foii, pe stratul cotelor, ce i se face fiecărei piese și găurile numărate; oprită,
 * desenul e exact cel de dinainte. Piesele de probă: „Adaugă dreptunghi” (exteriorul la 3 mm) și „Adaugă cerc” (Ø30,
 * interiorul la 8 mm): două note și un grup de găuri.
 */
const raport = (page: Page) => page.getByTestId('dialog-raport');
const bifa = (page: Page) => raport(page).locator('[data-raport="note"]');
const foaie = (page: Page) => raport(page).locator('[data-raport-foaie]').first();
const cod = (s: string): string => encodeURIComponent(s);

async function deschideRaportul(page: Page): Promise<void> {
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+k');
  await page.locator('[id="paleta-export.raport"]').click();
  await expect(raport(page)).toBeVisible();
}

test.describe('în română', () => {
  test.use({ locale: 'ro-RO' });

  test('bifa doar cu operații; pornită, notele și găurile pe desen; oprită, desenul de dinainte', async ({ page }) => {
    const erori: string[] = [];
    page.on('pageerror', (e) => { erori.push(e.message); });
    await page.goto('/');
    await deschideRaportul(page);
    await expect(bifa(page)).toHaveCount(0);
    await raport(page).locator('[data-raport="inchide"]').click();

    await adauga(page, 'dreptunghi');
    await adauga(page, 'cerc');
    await deschideRaportul(page);
    await expect(raport(page).locator('label:has([data-raport="note"])')).toHaveText('Cu notele operațiilor (3)');
    await expect(bifa(page)).not.toBeChecked();
    const fara = await foaie(page).locator('img').getAttribute('src');
    expect(fara).not.toContain(cod('Exterior'));

    await bifa(page).check();
    await expect(foaie(page)).toHaveAttribute('data-cu-cote', '');
    const cu = (await foaie(page).locator('img').getAttribute('src')) ?? '';
    expect(cu).toContain(cod('<g id="COTE"'));
    expect(cu).toContain(cod('>Exterior 3 mm<'));
    expect(cu).toContain(cod('>Interior 8 mm<'));
    expect(cu).toContain(cod('>&#216;30 ad&#226;nc 8 mm<'));

    await bifa(page).uncheck();
    await expect(foaie(page).locator('img')).toHaveAttribute('src', fara ?? '');
    await expect(foaie(page)).not.toHaveAttribute('data-cu-cote', /.*/);
    expect(erori).toEqual([]);
  });

  test('pornită din Setări › Cotele › Raportul foilor', async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem('cncvs2.cote', JSON.stringify({ v: 1, raport: { cuNote: true } })); });
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    await deschideRaportul(page);
    await expect(bifa(page)).toBeChecked();
    await expect(foaie(page)).toHaveAttribute('data-cu-cote', '');
    expect(await foaie(page).locator('img').getAttribute('src')).toContain(cod('>Exterior 3 mm<'));
  });
});

test.describe('în engleză', () => {
  test.use({ locale: 'en-US' });

  test('textele englezești', async ({ page }) => {
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    await deschideRaportul(page);
    await expect(raport(page).locator('label:has([data-raport="note"])')).toHaveText('With operation notes (1)');
    await bifa(page).check();
    await expect(foaie(page)).toHaveAttribute('data-cu-cote', '');
    expect(await foaie(page).locator('img').getAttribute('src')).toContain(cod('>Outside 3 mm<'));
  });
});
