import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Cota conducătoare (ADR 0331 §1, felia 10.4↑r): dublu clic pe o cotă, în unealta Cote (sau „Schimbă valoarea…” din panou),
 * deschide un câmp peste cifră; valoarea scrisă mută forma de la capătul al doilea (răspunsul 1a al owner-ului) ori o
 * întinde, într-un singur pas de anulare. Dreptunghiul: „Adaugă dreptunghi” (100 × 60 din (20, 20)); cercul: „Adaugă cerc”
 * (raza 15, centrul în (70, 50)). Cota merge din colțul (20, 20) al dreptunghiului până în centrul cercului: 50.
 */
test.use({ locale: 'ro-RO', viewport: { width: 1280, height: 720 } });

type P = { readonly x: number; readonly y: number };
const strat = (page: Page) => page.getByTestId('strat-cote');
const cote = (page: Page) => page.locator('[data-testid="strat-cote"] g[data-cota]');
const valoare = (page: Page) => page.getByTestId('cota-valoare');
const camp = (page: Page) => page.getByTestId('cota-camp-valoare');

async function clic(page: Page, p: P): Promise<void> {
  const s = (await ecran(page, await vedere(page)))(p.x, p.y);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  await page.mouse.click(s.x, s.y);
}
async function alegeCote(page: Page, fel: string): Promise<void> {
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
  await page.getByTestId(`cote-fel-${fel}`).click();
  await expect(strat(page)).toHaveAttribute('data-fel', fel);
}
/** Dublu clic pe mijlocul cifrei cotei `k`. */
async function dubluPeCifra(page: Page, k = 0): Promise<void> {
  const b = await cote(page).nth(k).locator('text').first().boundingBox();
  expect(b, 'cifra se vede').not.toBeNull();
  if (!b) return;
  await page.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2);
}
/** Valoarea din panou, ca număr („80 mm” → 80). */
async function numar(page: Page): Promise<number> {
  return Number((await valoare(page).innerText()).replace(/\s*mm$/, '').replace(',', '.'));
}

async function douaForme(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
}

test('dublu clic pe cifră, o valoare nouă: cercul (capătul al doilea) se mută; Ctrl+Z o întoarce dintr-un pas', async ({ page }) => {
  await douaForme(page);
  await alegeCote(page, 'orizontala');
  await clic(page, { x: 20, y: 20 });
  await clic(page, { x: 70, y: 50 });
  await clic(page, { x: 45, y: 5 });
  await expect(cote(page)).toHaveCount(1);
  await dubluPeCifra(page);
  await expect(camp(page)).toBeVisible();
  await expect(camp(page)).toBeFocused();
  await expect(camp(page)).toHaveValue('50');
  await expect(valoare(page)).toHaveText('50 mm');
  await camp(page).fill('80');
  await camp(page).press('Enter');
  await expect(camp(page)).toHaveCount(0);
  await expect(valoare(page)).toHaveText('80 mm');
  // Dreptunghiul a rămas, iar centrul cercului e acum la (100, 50): o cotă din colțul (20, 80) până în centru măsoară 80.
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 100, y: 50 });
  await clic(page, { x: 60, y: 95 });
  await expect(cote(page)).toHaveCount(2);
  await expect(page.locator('[data-testid="strat-cote"] g[data-cota] text').nth(1)).toHaveText(/^80$/);
  // Două anulări: întâi cota nouă, apoi mutarea cercului (un singur pas).
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(page.locator('[data-testid="strat-cote"] g[data-cota] text').first()).toHaveText(/^50$/);
});

test('refuzul stă în câmp; Escape închide fără nicio schimbare', async ({ page }) => {
  await douaForme(page);
  await alegeCote(page, 'orizontala');
  await clic(page, { x: 20, y: 20 });
  await clic(page, { x: 70, y: 50 });
  await clic(page, { x: 45, y: 5 });
  await dubluPeCifra(page);
  await camp(page).fill('0');
  await camp(page).press('Enter');
  await expect(page.getByTestId('cota-camp-motiv')).toHaveText('Scrie un număr mai mare decât zero.');
  await expect(camp(page)).toBeVisible();
  await camp(page).fill('abc');
  await expect(page.getByTestId('cota-camp-motiv')).toHaveCount(0);
  await camp(page).press('Escape');
  await expect(camp(page)).toHaveCount(0);
  await expect(page.locator('[data-testid="strat-cote"] g[data-cota] text').first()).toHaveText(/^50$/);
  // Escape în câmp nu dezalege cota (ar fi apăsat și Escape-ul uneltei).
  await expect(strat(page)).toHaveAttribute('data-aleasa', /.+/);
});

test('„Schimbă valoarea…” din panou: lățimea dreptunghiului se întinde din colțul întâi', async ({ page }) => {
  // Cercul, adăugat la urmă, e forma aleasă: întinderea trebuie să ia instanța cotei, nu selecția de acum.
  await douaForme(page);
  await alegeCote(page, 'orizontala');
  await clic(page, { x: 20, y: 20 });
  await clic(page, { x: 120, y: 20 });
  await clic(page, { x: 70, y: 5 });
  await expect(cote(page)).toHaveCount(1);
  await clic(page, { x: 70, y: 6 });
  await expect(strat(page)).toHaveAttribute('data-aleasa', /.+/);
  const buton = page.locator('[data-buton="cota-schimba"]');
  await expect(buton).toBeEnabled();
  await buton.click();
  await expect(camp(page)).toBeFocused();
  await camp(page).fill('150,5');
  await camp(page).press('Enter');
  await expect(valoare(page)).toHaveText('150,5 mm');
  expect(await numar(page)).toBe(150.5);
  // Colțul din stânga a rămas: latura de sus, de la (20, 80) la (170,5, 80), măsoară tot 150,5.
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 170.5, y: 80 });
  await clic(page, { x: 90, y: 95 });
  await expect(page.locator('[data-testid="strat-cote"] g[data-cota] text').nth(1)).toHaveText(/^150,5$/);
});

test('o cotă cu un capăt liber: „Schimbă valoarea…” e oprit și spune de ce', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await alegeCote(page, 'orizontala');
  await clic(page, { x: 20, y: 20 });
  await clic(page, { x: 60, y: 140 });
  await clic(page, { x: 40, y: 160 });
  await expect(cote(page)).toHaveCount(1);
  await dubluPeCifra(page);
  await expect(page.locator('[data-buton="cota-schimba"]')).toBeDisabled();
  await expect(page.locator('[data-buton="cota-schimba"]')).toHaveAttribute('title', /cu punctele legate de forme/);
  // Câmpul se deschide oricum la dublu clic, iar Enter spune motivul.
  await camp(page).fill('50');
  await camp(page).press('Enter');
  await expect(page.getByTestId('cota-camp-motiv')).toContainText('nu e legat');
});

/**
 * Unghiul (felia 10.4↑z-9): vârful în colțul (20, 20) al dreptunghiului, latura întâi spre (120, 20), a doua spre centrul
 * cercului (70, 50): atan(30 / 50) = 30,96°. Scris 45°, cercul se rotește în jurul vârfului, iar dreptunghiul rămâne.
 */
test('unghi: dublu clic pe cifră, 45°: forma laturii a doua se rotește în jurul vârfului; Ctrl+Z o întoarce dintr-un pas', async ({ page }) => {
  await douaForme(page);
  await alegeCote(page, 'unghi');
  await clic(page, { x: 20, y: 20 });
  await clic(page, { x: 120, y: 20 });
  await clic(page, { x: 70, y: 50 });
  await clic(page, { x: 60, y: 30 });
  const c = cote(page).first();
  await expect(c).toHaveAttribute('data-fel', 'unghi');
  await expect(c).toHaveAttribute('data-text', '30,96°');
  await dubluPeCifra(page);
  await expect(camp(page)).toHaveValue('30,963757');
  await camp(page).fill('200');
  await camp(page).press('Enter');
  await expect(page.getByTestId('cota-camp-motiv')).toHaveText('Scrie un unghi mai mare decât 0° și mai mic decât 180°.');
  await camp(page).fill('45');
  await camp(page).press('Enter');
  await expect(camp(page)).toHaveCount(0);
  await expect(c).toHaveAttribute('data-text', '45°');
  // Centrul cercului, la aceeași distanță de vârf (√3400), pe direcția de 45°: o cotă orizontală din colțul (20, 20) îl
  // găsește la 41,23 pe X.
  const r = Math.sqrt(3400) / Math.SQRT2;
  // Cota unghiului rămâne aleasă (vârful e mânerul ei): Escape o lasă, ca primul clic să înceapă o cotă nouă.
  await page.keyboard.press('Escape');
  await expect(strat(page)).not.toHaveAttribute('data-aleasa', /.+/);
  await page.getByTestId('cote-fel-orizontala').click();
  await expect(strat(page)).toHaveAttribute('data-fel', 'orizontala');
  await clic(page, { x: 20, y: 20 });
  await clic(page, { x: 20 + r, y: 20 + r });
  await clic(page, { x: 40, y: 5 });
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', '41,23');
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(cote(page).first()).toHaveAttribute('data-text', '30,96°');
});

test('unghi pe o singură formă: refuzul stă în câmp, desenul nu se schimbă', async ({ page }) => {
  await douaForme(page);
  await alegeCote(page, 'unghi');
  await clic(page, { x: 20, y: 20 });
  await clic(page, { x: 120, y: 20 });
  await clic(page, { x: 120, y: 80 });
  await clic(page, { x: 60, y: 28 });
  await expect(cote(page).first()).toHaveAttribute('data-text', '30,96°');
  await dubluPeCifra(page);
  await camp(page).fill('45');
  await camp(page).press('Enter');
  await expect(page.getByTestId('cota-camp-motiv')).toHaveText(/trebuie să fie pe o singură formă, alta decât a laturii întâi/);
  await camp(page).press('Escape');
  await expect(cote(page).first()).toHaveAttribute('data-text', '30,96°');
});

test("unghi: „Schimbă valoarea…” din panou, scris în grade-minute-secunde („45°30'”)", async ({ page }) => {
  await douaForme(page);
  await alegeCote(page, 'unghi');
  await clic(page, { x: 20, y: 20 });
  await clic(page, { x: 120, y: 20 });
  await clic(page, { x: 70, y: 50 });
  await clic(page, { x: 60, y: 30 });
  const c = cote(page).first();
  await expect(c).toHaveAttribute('data-text', '30,96°');
  const b = await c.locator('text').first().boundingBox();
  expect(b, 'cifra se vede').not.toBeNull();
  if (b) await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(strat(page)).toHaveAttribute('data-aleasa', /.+/);
  const buton = page.locator('[data-buton="cota-schimba"]');
  await expect(buton).toBeEnabled();
  await buton.click();
  await expect(camp(page)).toBeFocused();
  await camp(page).fill("45°30'");
  await camp(page).press('Enter');
  await expect(camp(page)).toHaveCount(0);
  await expect(c).toHaveAttribute('data-text', '45,5°');
});

/**
 * Lungimea (felia 10.4↑z-10): latura de sus a dreptunghiului (de la (120, 80) la (20, 80)), din clic dreapta „Cotează
 * lungimea laturii”: 100. Scrisă 150, forma crește uniform din capătul întâi al laturii (120, 80): latura din dreapta, de la
 * (120, 80) în jos, are acum 90, tot pe X = 120.
 */
test('lungime: „Schimbă valoarea…”, 150: forma crește uniform din capătul întâi al laturii; Ctrl+Z o întoarce', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  const s = (await ecran(page, await vedere(page)))(70, 80);
  await page.mouse.click(s.x, s.y, { button: 'right' });
  await page.getByTestId('meniu-context').locator('[data-meniu="coteaza-latura"]').click();
  const c = cote(page).first();
  await expect(c).toHaveAttribute('data-text', '100');
  const buton = page.locator('[data-buton="cota-schimba"]');
  await expect(buton).toBeEnabled();
  await buton.click();
  await expect(camp(page)).toHaveValue('100');
  await camp(page).fill('150');
  await camp(page).press('Enter');
  await expect(camp(page)).toHaveCount(0);
  await expect(c).toHaveAttribute('data-text', '150');
  await page.keyboard.press('Escape');
  const d = (await ecran(page, await vedere(page)))(120, 35);
  await page.mouse.click(d.x, d.y, { button: 'right' });
  await page.getByTestId('meniu-context').locator('[data-meniu="coteaza-latura"]').click();
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', '90');
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(cote(page).first()).toHaveAttribute('data-text', '100');
});
