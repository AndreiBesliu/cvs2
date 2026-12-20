import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

/**
 * Clipboardul aplicației (ADR 0254 §3, felia 28.2↑-1): Ctrl+C / Ctrl+X / Ctrl+V / Ctrl+Shift+V pe desen, în orice
 * aranjament; clipboardul se vede din altă filă a aplicației; un SVG lipit din alt program deschide Importă; un câmp își
 * păstrează lipirea; meniul de clic dreapta și paleta au aceleași acțiuni.
 */
test.use({ locale: 'ro-RO' });

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
});

test('Ctrl+C, apoi Ctrl+V: o copie decalată, aleasă (ca Ctrl+D); Ctrl+Shift+V, pe loc; clipboardul sistemului spune ce s-a copiat', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await page.keyboard.press('Control+c');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('CNC Vector Studio: 1 piesă copiată');
  await page.keyboard.press('Control+v');
  await expect(randuri(page)).toHaveText(['cerc R15,00 cu centrul la X 70,00, Y 50,00', 'cerc R15,00 cu centrul la X 90,00, Y 30,00']);
  await expect(page.getByTestId('selectie')).toHaveText('Selectat: cerc R15,00 cu centrul la X 90,00, Y 30,00');
  await page.keyboard.press('Control+Shift+v');
  await expect(randuri(page)).toHaveCount(3);
  await expect(randuri(page).nth(2)).toHaveText('cerc R15,00 cu centrul la X 70,00, Y 50,00');
  // Un pas de anulare pe lipire.
  await page.keyboard.press('Control+z');
  await expect(randuri(page)).toHaveCount(2);
});

test('Ctrl+X: piesa pleacă, iar Ctrl+Z o întoarce dintr-un singur pas; Ctrl+V o pune la loc, decalată', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.keyboard.press('Control+x');
  await expect(randuri(page)).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(randuri(page)).toHaveCount(1);
  await page.keyboard.press('Control+v');
  await expect(randuri(page)).toHaveCount(2);
});

test('din altă filă a aplicației: piesele copiate aici se lipesc acolo, în alt proiect', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await page.keyboard.press('Control+c');
  const alta = await context.newPage();
  await alta.goto('/#proiect=p0123456789ab');
  await expect(alta.getByRole('heading', { level: 1 })).toHaveText('CNC Vector Studio');
  await expect(randuri(alta)).toHaveCount(0);
  await alta.locator('[data-actiune="import.svg"]').focus();
  await alta.keyboard.press('Control+v');
  await expect(randuri(alta)).toHaveText(['cerc R15,00 cu centrul la X 90,00, Y 30,00']);
});

test('un SVG lipit din alt program deschide Importă cu el; alt text nu face nimic; într-un câmp, lipirea e a câmpului', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  const lipeste = (text: string) => page.evaluate((t) => {
    const dt = new DataTransfer();
    dt.setData('text/plain', t);
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  }, text);
  // Cu piese în clipboardul aplicației, un text străin tot nu le lipește: e al altui program.
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+c');
  await lipeste('o listă de cumpărături');
  await expect(page.locator('#import-titlu')).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(1);
  await lipeste('<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="20mm" viewBox="0 0 40 20"><rect width="40" height="20"/></svg>');
  await expect(page.locator('#import-titlu')).toHaveText('Importă: lipit.svg');
  await page.keyboard.press('Escape');
  await expect(page.locator('#import-titlu')).toHaveCount(0);
  // Un câmp din panoul de proprietăți își păstrează lipirea: primește textul din clipboardul sistemului, nicio piesă nouă.
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+c');
  const camp = page.locator('[data-panou="proprietati"] input[type="text"], [data-panou="proprietati"] input:not([type])').first();
  await expect(camp).toBeVisible();
  await camp.focus();
  await camp.fill('');
  await page.keyboard.press('Control+v');
  await expect(camp).toHaveValue('CNC Vector Studio: 1 piesă copiată');
  await expect(randuri(page)).toHaveCount(1);
});

test('meniul de clic dreapta are Decupează, Copiază, Lipește; paleta, și Lipește pe loc; clipboardul gol spune de ce', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { localStorage.removeItem('cncvs2.clipboard'); });
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+k');
  await expect(page.locator('[id="paleta-document.lipeste-pe-loc"]')).toBeVisible();
  await expect(page.locator('[id="paleta-document.lipeste"]')).toContainText('Lipește');
  await page.keyboard.press('Escape');
  const rand = randuri(page).first();
  const c = await page.locator('.panza-cutie canvas').first().boundingBox();
  if (!c) throw new Error('fără pânză');
  await rand.click();
  await rand.click({ button: 'right' });
  const meniu = page.getByTestId('meniu-context');
  if (await meniu.count() === 0) {
    // Meniul se deschide pe pânză, nu pe listă: clic dreapta pe cerc.
    await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2, { button: 'right' });
  }
  await expect(meniu).toBeVisible();
  await expect(meniu.getByRole('menuitem', { name: /^Lipește/ })).toBeVisible();
  await meniu.getByRole('menuitem', { name: /^Lipește/ }).click();
  const mesaj = page.getByTestId('mesaj-unealta');
  await expect(mesaj).toHaveAttribute('data-fel', 'refuz');
  await expect(mesaj).toContainText('Clipboardul e gol');
  await expect(randuri(page)).toHaveCount(1);
});

test('stocarea plină: Ctrl+C refuză cu motivul lui și nu pune marcajul în clipboardul sistemului; plicul vechi pleacă, deci Ctrl+V nu lipește piesele de dinainte', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await page.keyboard.press('Control+c');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('CNC Vector Studio: 1 piesă copiată');
  // Altceva copiat din alt program, apoi stocarea refuză plicul (ca la un DXF foarte mare).
  await page.evaluate(async () => {
    await navigator.clipboard.writeText('din alt program');
    const scrie = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (k === 'cncvs2.clipboard') throw new DOMException('plin', 'QuotaExceededError');
      scrie.call(this, k, v);
    };
  });
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+c');
  const mesaj = page.getByTestId('mesaj-unealta');
  await expect(mesaj).toHaveAttribute('data-fel', 'refuz');
  await expect(mesaj).toContainText('Browserul n-a putut ține');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('din alt program');
  // Decupează, la fel: nimic șters.
  await page.keyboard.press('Control+x');
  await expect(randuri(page)).toHaveCount(1);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('din alt program');
  // Ctrl+V cu marcajul vechi în clipboardul sistemului: nimic din plicul de dinainte.
  await page.evaluate(() => navigator.clipboard.writeText('CNC Vector Studio: 1 piesă copiată'));
  await page.keyboard.press('Control+v');
  await expect(mesaj).toContainText('Clipboardul e gol');
  await expect(randuri(page)).toHaveCount(1);
});

test('doar de citit: Ctrl+X e refuzat și nu pune marcajul în clipboardul sistemului; Ctrl+C merge', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  const alta = await context.newPage();
  // Ordinea rea, forțată (felia 28.2↑-20): lista e a carcasei, deci rândul se poate alege și Ctrl+X poate veni înaintea
  // modulului editării, ultimul care se încarcă. Bucata lui stă până după Ctrl+X; refuzul nu se pierde, ci se arată la montare.
  let elibereaza = (): void => undefined;
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  await alta.route(/\/assets\/Editare-[^/]*\.js$/, async (r) => { await tinut; await r.continue(); });
  await alta.goto('/');
  await expect(alta.getByTestId('proiect')).toContainText('aici doar te uiți');
  await expect(randuri(alta)).toHaveCount(1);
  await randuri(alta).first().click();
  await alta.locator('[data-actiune="import.svg"]').focus();
  // Ctrl+C merge și doar citind; repetat până ascultă tastele clipboardului (aduse după prima randare).
  await expect.poll(async () => {
    await alta.keyboard.press('Control+c');
    return alta.evaluate(() => navigator.clipboard.readText());
  }).toBe('CNC Vector Studio: 1 piesă copiată');
  await alta.evaluate(() => navigator.clipboard.writeText('din alt program'));
  await alta.keyboard.press('Control+x');
  expect(await alta.evaluate(() => navigator.clipboard.readText())).toBe('din alt program');
  await expect(randuri(alta)).toHaveCount(1);
  await expect(alta.getByTestId('mesaj-unealta')).toHaveCount(0);
  elibereaza();
  await expect(alta.getByTestId('mesaj-unealta')).toContainText('Proiectul e deschis în altă filă');
  await expect(alta.getByTestId('mesaj-unealta')).toHaveAttribute('data-fel', 'refuz');
});

/** O a doua filă, doar de citit, cu bucata editării ținută până la `elibereaza()` (ordinea rea, felia 28.2↑-20). */
async function filaFaraEditare(page: Page, context: BrowserContext): Promise<{ alta: Page; elibereaza: () => void }> {
  let elibereaza = (): void => undefined;
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  const alta = await context.newPage();
  await alta.route(/\/assets\/Editare-[^/]*\.js$/, async (r) => { await tinut; await r.continue(); });
  await alta.goto('/');
  await expect(alta.getByTestId('proiect')).toContainText('aici doar te uiți');
  await expect(randuri(alta)).toHaveCount(2);
  await randuri(alta).first().click();
  await alta.locator('[data-actiune="import.svg"]').focus();
  // Ctrl+C merge și doar citind; repetat până ascultă tastele clipboardului (aduse după prima randare).
  await expect.poll(async () => {
    await alta.keyboard.press('Control+c');
    return alta.evaluate(() => navigator.clipboard.readText());
  }).toBe('CNC Vector Studio: 1 piesă copiată');
  await alta.keyboard.press('Control+x');
  await expect(randuri(alta)).toHaveCount(2);
  return { alta, elibereaza };
}

for (const dupa of ['alt rând ales', 'Ctrl+C reușit'] as const) {
  test(`un refuz ținut înaintea editării pleacă după ${dupa} (28.2↑-23)`, async ({ page, context }) => {
    await page.goto('/');
    await adauga(page, 'cerc');
    await adauga(page, 'dreptunghi');
    const { alta, elibereaza } = await filaFaraEditare(page, context);
    if (dupa === 'alt rând ales') await randuri(alta).nth(1).click();
    else await alta.keyboard.press('Control+c');
    elibereaza();
    await expect(alta.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
    // Montarea a avut loc; un refuz vechi s-ar fi spus chiar atunci.
    await alta.waitForTimeout(500);
    await expect(alta.getByTestId('mesaj-unealta')).toHaveCount(0);
  });
}

test('un refuz pe care editarea nu-l arată nu-l acoperă pe cel care s-ar vedea (28.2↑-23)', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await adauga(page, 'dreptunghi');
  const { alta, elibereaza } = await filaFaraEditare(page, context);
  // Ctrl+Y (refacerea, fără nimic de refăcut și doar citind) e refuzat, dar editarea nu-l spune lângă butoane.
  await alta.keyboard.press('Control+y');
  elibereaza();
  await expect(alta.getByTestId('mesaj-unealta')).toContainText('Proiectul e deschis în altă filă');
  await expect(alta.getByTestId('mesaj-unealta')).toHaveAttribute('data-fel', 'refuz');
});

