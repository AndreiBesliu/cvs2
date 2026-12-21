import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Chenarul vectorial (ADR 0187, felia 10.8↑b), în Edge: motivul 10 × 10, desenat la (200, 150), apoi dreptunghiul 100 × 60
 * din (20, 20), ales al doilea (Shift + clic), deci conturul; panoul „Copiază în rețea”, felul Chenar, în afară: fără colț,
 * laturile se prelungesc pe bisectoare la 120 și 80, deci 12, 8, 12, 8 motive (40); previzualizarea are 40 de forme; „Fă
 * chenarul” pune o piesă nouă, aleasă, iar motivul și conturul rămân; un pas de anulare. Un număr ales de 1 motiv pe latură
 * le-ar întinde peste 50 %: panoul spune de ce, iar butonul rămâne oprit.
 */
test.use({ locale: 'ro-RO' });

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function trage(page: Page, a: { x: number; y: number }, b: { x: number; y: number }): Promise<void> {
  const e = await ecran(page, await vedere(page));
  const [sa, sb] = [e(a.x, a.y), e(b.x, b.y)];
  await page.mouse.move(sa.x, sa.y);
  await page.mouse.down();
  await page.mouse.move((sa.x + sb.x) / 2, (sa.y + sb.y) / 2, { steps: 4 });
  await page.mouse.move(sb.x, sb.y, { steps: 4 });
  await page.mouse.up();
}

async function alegeMotivulSiConturul(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-editare="lipire"]').click();
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="dreptunghi"]').click();
  await trage(page, { x: 200, y: 150 }, { x: 210, y: 160 });
  await expect(randuri(page)).toHaveCount(2);
  await expect(page.getByTestId('lista-vectori')).toContainText('dreptunghi 10,00 × 10,00 la X 200,00, Y 150,00');
  await page.locator('[data-unealta="selectie"]').click();
  // Întâi motivul (al doilea rând), apoi conturul cu Shift + clic pe latura lui de jos: conturul e ultimul ales.
  await randuri(page).nth(1).click();
  const pe = (await ecran(page, await vedere(page)))(70, 20);
  await page.keyboard.down('Shift');
  await page.mouse.click(pe.x, pe.y);
  await page.keyboard.up('Shift');
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(2);
  await page.locator('[data-editare="retea"]').click();
  await page.locator('[data-retea-fel="chenar"]').click();
  await expect(page.locator('[data-retea-fel="chenar"]')).toHaveAttribute('aria-checked', 'true');
}

test('dreptunghiul cu motivul 10 × 10, în afară: 40 de motive, previzualizarea, piesa nouă aleasă; un pas de anulare', async ({ page }) => {
  await alegeMotivulSiConturul(page);
  await expect(page.getByTestId('rezultat-chenar')).toHaveText('Motive: 40 · laturi: 4 · colțuri: 0');
  await expect(page.getByTestId('motiv-retea')).toHaveCount(0);
  await expect(page.getByTestId('chenar-previzualizare')).toHaveAttribute('data-forme', '40');
  await page.locator('[data-retea="chenar"]').click();
  await expect(page.getByTestId('panou-retea')).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(3);
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(1);
  await expect(randuri(page).nth(2)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page)).toHaveCount(2);
});

test('un singur motiv pe latură le-ar întinde peste 50 %: motivul în panou, butonul oprit; câmpul greșit, motivul lui', async ({ page }) => {
  await alegeMotivulSiConturul(page);
  await page.locator('[data-retea-alegere="numarChenar"] [data-retea-valoare="ales"]').click();
  await page.locator('[data-retea="nChenar"]').fill('1');
  await expect(page.getByTestId('motiv-retea')).toHaveText('Motivele ar trebui întinse sau strânse cu peste 50 %: schimbă numărul sau mărimea motivului.');
  await expect(page.locator('[data-retea="chenar"]')).toBeDisabled();
  await page.locator('[data-retea="nChenar"]').fill('abc');
  await expect(page.getByTestId('motiv-retea')).toHaveText('Motive pe latură: un număr întreg de la 1 la 1 000.');
  await page.locator('[data-retea-alegere="numarChenar"] [data-retea-valoare="intins"]').click();
  await expect(page.getByTestId('rezultat-chenar')).toHaveText('Motive: 40 · laturi: 4 · colțuri: 0');
  await expect(page.locator('[data-retea="chenar"]')).toBeEnabled();
});
