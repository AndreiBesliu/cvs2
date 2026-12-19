import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Offsetul formelor în desen (felia 6.J↑, ADR 0064), în Edge: panoul din extensia barei (secțiunea Offset), previzualizarea
 * conturului nou, Aplică (o formă nouă, aleasă, un pas de anulare); spre interior, prea adânc = motivul, Aplică oprit;
 * distanța greșită; o cale deschisă dă banda sau o cale paralelă (ADR 0186), Ascuțite cu limita; Esc închide panoul.
 */
test.use({ locale: 'ro-RO' });

const panou = (page: Page) => page.getByTestId('panou-offset');
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const motiv = (page: Page) => page.getByTestId('motiv-offset');

test('dreptunghiul spre exterior cu 5 mm: previzualizarea, Aplică dă calea 110 × 70, aleasă; un pas de anulare', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-editare="offset"]').click();
  await expect(panou(page)).toBeVisible();
  await expect(page.locator('[data-offset-sens="exterior"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('[data-offset="distanta"]')).toHaveValue('5');
  await expect(page.getByTestId('offset-previzualizare')).toHaveAttribute('data-contururi', '1');
  await expect(motiv(page)).toHaveCount(0);
  await page.locator('[data-offset="aplica"]').click();
  await expect(panou(page)).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(2);
  await expect(randuri(page).nth(1)).toContainText('110,00 × 70,00');
  await expect(randuri(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page)).toHaveCount(1);
});

test('spre interior: 5 mm dă 90 × 50; 31 mm nu încape (Aplică oprit); distanța greșită; Esc închide panoul', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-editare="offset"]').click();
  await page.locator('[data-offset-sens="interior"]').click();
  await expect(page.getByTestId('offset-previzualizare')).toHaveAttribute('data-contururi', '1');
  const camp = page.locator('[data-offset="distanta"]');
  await camp.fill('31');
  await expect(motiv(page)).toHaveText('Spre interior, o formă e prea mică pentru distanța cerută.');
  await expect(page.locator('[data-offset="aplica"]')).toBeDisabled();
  await expect(page.getByTestId('offset-previzualizare')).toHaveCount(0);
  await camp.fill('abc');
  await expect(motiv(page)).toHaveText('Distanța: un număr între 0,01 și 1000 mm.');
  await camp.fill('5');
  await page.locator('[data-offset="aplica"]').click();
  await expect(randuri(page).nth(1)).toContainText('90,00 × 50,00');
  await page.locator('[data-editare="offset"]').click();
  await expect(panou(page)).toBeVisible();
  await expect(page.locator('[data-offset-sens="interior"]')).toHaveAttribute('aria-checked', 'true', { timeout: 2000 });
  await camp.press('Escape');
  await expect(panou(page)).toHaveCount(0);
});

test('colțurile (ADR 0074 §2): implicit ca originalul (4 segmente), Rotunjite (8); un clic dinăuntru alege dreptunghiul, nu conturul nou', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-editare="offset"]').click();
  await expect(page.locator('[data-offset-colturi="ca-originalul"]')).toHaveAttribute('aria-checked', 'true');
  await page.locator('[data-offset="aplica"]').click();
  await expect(randuri(page).nth(1)).toContainText('110,00 × 70,00, 4 segmente');
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page)).toHaveCount(1);
  await randuri(page).first().click();
  await page.locator('[data-editare="offset"]').click();
  await page.locator('[data-offset-colturi="rotunjite"]').click();
  await page.locator('[data-offset="aplica"]').click();
  await expect(randuri(page).nth(1)).toContainText('110,00 × 70,00, 8 segmente');
  // Selecția la clic (ADR 0074 §1): înăuntrul ambelor, cea mică; între contururi, cea mare.
  const e = await ecran(page, await vedere(page));
  const centru = e(70, 50), intre = e(17.5, 50);
  await page.mouse.click(centru.x, centru.y);
  await expect(randuri(page).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(randuri(page).nth(1)).toHaveAttribute('aria-pressed', 'false');
  await page.mouse.click(intre.x, intre.y);
  await expect(randuri(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(randuri(page).first()).toHaveAttribute('aria-pressed', 'false');
});

test('o cale deschisă (Pen, ADR 0186): implicit banda, închisă; pe stânga, o cale paralelă deschisă; Ascuțite cere limita; fără nimic ales, motivul', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-editare="lipire"]').click();
  await page.locator('[data-unealta="pen"]').click();
  const e = await ecran(page, await vedere(page));
  for (const [x, y] of [[20, 20], [80, 40]] as const) {
    const s = e(x, y);
    await page.mouse.click(s.x, s.y);
  }
  await page.keyboard.press('Enter');
  await expect(randuri(page)).toHaveCount(1);
  await page.locator('[data-editare="offset"]').click();
  await expect(page.locator('[data-offset-deschise="banda"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('offset-previzualizare')).toHaveAttribute('data-contururi', '1');
  await expect(motiv(page)).toHaveCount(0);
  await page.locator('[data-offset="aplica"]').click();
  await expect(randuri(page)).toHaveCount(2);
  // Banda unei linii: două laturi și două semicercuri, o cale închisă.
  await expect(randuri(page).nth(1)).toContainText('4 segmente');
  await expect(randuri(page).nth(1)).not.toContainText('deschisă');
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page)).toHaveCount(1);
  await randuri(page).first().click();
  await page.locator('[data-editare="offset"]').click();
  await page.locator('[data-offset-deschise="stanga"]').click();
  await expect(page.getByTestId('offset-previzualizare')).toHaveAttribute('data-contururi', '1');
  // Ascuțite: limita apare; una în afara marginilor oprește Aplică, cu motivul.
  await expect(page.locator('[data-offset="limita"]')).toHaveCount(0);
  await page.locator('[data-offset-colturi="ascutite"]').click();
  await expect(page.locator('[data-offset="limita"]')).toHaveValue('4');
  await page.locator('[data-offset="limita"]').fill('0,5');
  await expect(motiv(page)).toHaveText('Limita colțurilor: un număr între 1 și 100 (de câte ori distanța).');
  await expect(page.locator('[data-offset="aplica"]')).toBeDisabled();
  await page.locator('[data-offset="limita"]').fill('4');
  await expect(motiv(page)).toHaveCount(0);
  await page.locator('[data-offset="aplica"]').click();
  await expect(randuri(page)).toHaveCount(2);
  await expect(randuri(page).nth(1)).toContainText('cale deschisă');
  await page.locator('[data-unealta="selectie"]').click();
  const gol = e(250, 150);
  await page.mouse.click(gol.x, gol.y);
  await expect(randuri(page).first()).toHaveAttribute('aria-pressed', 'false');
  await page.locator('[data-editare="offset"]').click();
  await expect(motiv(page)).toHaveText('Alege formele cărora să le faci offsetul.');
});

test('un formular salvat înaintea căilor deschise (fără câmpul lor) pornește pe Bandă, cu colțurile lui', async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem('cncvs2.offset', JSON.stringify({ distanta: '3', sens: 'interior', colturi: 'rotunjite' })); } catch { /* fără stocare */ }
  });
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-editare="offset"]').click();
  await expect(page.locator('[data-offset="distanta"]')).toHaveValue('3');
  await expect(page.locator('[data-offset-colturi="rotunjite"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('[data-offset-deschise="banda"]')).toHaveAttribute('aria-checked', 'true');
});

test('la o fereastră îngustă, panourile Offset, Copiază în rețea și Înclină rămân în fereastră', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 820 });
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  for (const [buton, id] of [['offset', 'panou-offset'], ['retea', 'panou-retea'], ['inclinare', 'panou-inclinare']] as const) {
    await page.locator(`[data-editare="${buton}"]`).click();
    const cutie = await page.getByTestId(id).boundingBox();
    expect(cutie, id).not.toBeNull();
    expect(cutie!.x, `${id}: marginea stângă`).toBeGreaterThanOrEqual(0);
    expect(cutie!.x + cutie!.width, `${id}: marginea dreaptă`).toBeLessThanOrEqual(720);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId(id)).toHaveCount(0);
  }
});
