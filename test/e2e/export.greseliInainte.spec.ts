/**
 * Felia 28.9↑g-3 (al doilea audit al ferestrei exportului, din 26.12, constatarea R5): două refuzuri veneau abia după clic, deși
 * fereastra avea toate datele: marginea dopului decupat față de freza lui și urechile față de adâncime. Acum se spun în grupul
 * lor înainte de clic, cu „Du-mă la …” și cu Exportă oprit, ca la găurire (28.8↑h); la „decupat”, fereastra propune o margine
 * care trece cu freza propusă, deci valorile ei se pot exporta.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';
import { alege } from './ajutor-export.ts';

test.use({ locale: 'ro-RO' });

const fisa = (page: Page, cheie: string) => page.locator(`[data-fisa="op"][data-operatie="${cheie}"]`);
const exporta = (page: Page) => page.locator('[data-buton="exporta"]');

async function deschideCu(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-nav="foaia"]')).toBeVisible();
  await page.mouse.move(2, 2);
}

test('R5 (a): la „decupat”, marginea propusă trece cu freza propusă (Ø6), iar exportul iese cu dopul; una mai mică se spune în Dopul, înainte de clic', async ({ page }) => {
  await deschideCu(page);
  const e1 = fisa(page, 'e1/e1');
  await alege(e1, 'latura', 'incrustatie-drept');
  await e1.locator('[data-camp="adancime"]').fill('6');
  await e1.locator('[data-camp="pas"]').fill('3');
  const margine = e1.locator('[data-camp="inc-margine"]');
  await expect(margine).toHaveValue('5');
  await alege(e1, 'inc-dop', 'decupat');
  await expect(margine).toHaveValue('6');
  await expect(e1.locator('[data-greseala]')).toHaveCount(0);
  await expect(exporta(page)).toBeEnabled();
  const d = page.waitForEvent('download');
  await exporta(page).click();
  await d;
  await expect(page.getByTestId('export-stare')).toContainText('Descărcat');
  await expect(page.getByTestId('export-dopuri')).toContainText('Dopul, descărcat');
  // Marginea 5, cu freza Ø6: greșeala în Dopul, Exportă oprit, „Du-mă la …” pune focusul pe margine.
  await margine.fill('5');
  const greseala = e1.locator('[data-grup="dop"] [data-greseala]');
  await expect(greseala).toHaveText('Marginea dopului decupat (5 mm) trebuie să fie cel puțin cât cea mai mică freză a lui (Ø6): altfel șanțul decupării iese din placă.');
  await expect(exporta(page)).toBeDisabled();
  await expect(page.getByTestId('export-invalid')).toContainText('Marginea dopului decupat (5 mm)');
  await expect(margine).toHaveAttribute('aria-invalid', 'true');
  await page.locator('[data-du="e1/e1"]').click();
  await expect(margine).toBeFocused();
  // Cât freza, trece.
  await margine.fill('6');
  await expect(greseala).toHaveCount(0);
  await expect(exporta(page)).toBeEnabled();
});

test('R5 (a): dopul decupat în trepte cere prima freză plus 0,5 mm; propunerea, 7 mm; 6 se spune înainte de clic', async ({ page }) => {
  await deschideCu(page);
  const e1 = fisa(page, 'e1/e1');
  await alege(e1, 'latura', 'incrustatie-drept');
  await e1.locator('[data-camp="adancime"]').fill('6');
  await e1.locator('[data-camp="pas"]').fill('3');
  await alege(e1, 'inc-treapta', 'interior');
  await e1.locator('[data-camp="inc-treapta-adancime"]').fill('2');
  await e1.locator('[data-camp="inc-treapta-latime"]').fill('4');
  const margine = e1.locator('[data-camp="inc-margine"]');
  await alege(e1, 'inc-dop', 'decupat');
  await expect(margine).toHaveValue('7');
  await expect(e1.locator('[data-greseala]')).toHaveCount(0);
  await margine.fill('6');
  await expect(e1.locator('[data-grup="dop"] [data-greseala]')).toHaveText(
    'Marginea dopului decupat în trepte (6 mm) trebuie să fie cel puțin 6,5 mm: prima lui freză (Ø6) ocolește tija până la 6,5 mm dincolo de flanșă.');
  await expect(exporta(page)).toBeDisabled();
  await margine.fill('6,5');
  await expect(e1.locator('[data-greseala]')).toHaveCount(0);
  await expect(exporta(page)).toBeEnabled();
});

test('R5 (b): urechile care n-ar exista (tăietura de 7 mm pe foaia de 18) se spun în Urechile, înainte de clic; tăiată mai adânc, exportul iese', async ({ page }) => {
  await deschideCu(page);
  const e1 = fisa(page, 'e1/e1');
  await e1.locator('[data-camp="adancime"]').fill('7');
  await e1.locator('[data-camp="pas"]').fill('3');
  await e1.locator('[data-camp="urechi"]').check();
  const greseala = e1.locator('[data-grup="urechi"] [data-greseala]');
  await expect(greseala).toHaveText('Tăietura de 7 mm nu ajunge la vârful urechilor (la 16 mm de fața de sus): urechile n-ar exista. Taie mai adânc de 16 mm sau fă urechile mai groase de 11 mm.');
  await expect(exporta(page)).toBeDisabled();
  await expect(page.getByTestId('export-invalid')).toContainText('Tăietura de 7 mm nu ajunge la vârful urechilor');
  const grosime = e1.locator('[data-camp="urechi-grosime"]');
  await expect(grosime).toHaveAttribute('aria-invalid', 'true');
  await page.locator('[data-du="e1/e1"]').click();
  await expect(grosime).toBeFocused();
  // Grosimea cât foaia: nu încap. Lungimea sub freză: puntea n-ar exista.
  await e1.locator('[data-camp="adancime"]').fill('18');
  await expect(greseala).toHaveCount(0);
  await grosime.fill('18');
  await expect(greseala).toHaveText('Urechile de 18 mm nu încap în foaia de 18 mm: fă-le mai subțiri.');
  await grosime.fill('2');
  const lungime = e1.locator('[data-camp="urechi-latime"]');
  await lungime.fill('5');
  await expect(greseala).toHaveText('Urechile de 5 mm sunt mai scurte decât freza (Ø6): puntea de peste tăietură ar fi mai subțire de 2 mm sau n-ar exista. Fă-le de cel puțin 6 mm.');
  await expect(lungime).toHaveAttribute('aria-invalid', 'true');
  await lungime.fill('8');
  await expect(e1.locator('[data-greseala]')).toHaveCount(0);
  await expect(exporta(page)).toBeEnabled();
  const d = page.waitForEvent('download');
  await exporta(page).click();
  await d;
  await expect(page.getByTestId('export-stare')).toContainText('Descărcat');
});
