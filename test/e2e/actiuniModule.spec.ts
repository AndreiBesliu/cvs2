import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';
import { pagina } from './ajutor-biblioteca.ts';

/**
 * Restul rândurilor „buton sau panou azi” în registru (ADR 0254 §2, felia 28.2↑-7): exportul (vectorii, ordinea tăierii,
 * „Deschide programul în Mașina”), extensiile (instalarea din fișier, Easy 3Draw), Mașina (USB, WiFi, Pornește, Pauză,
 * Oprește), „Salvează ca rol…” și „Animează”. Din paletă, fiecare face ce face butonul lui; un rând oprit spune de ce.
 */
test.use({ locale: 'ro-RO' });

const editareGata = (page: Page) => expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();

async function paleta(page: Page): Promise<void> {
  await page.keyboard.press('Control+k');
  await expect(page.locator('.paleta-optiune').first()).toBeVisible();
}

async function dinPaleta(page: Page, id: string): Promise<void> {
  await paleta(page);
  const o = page.locator(`[id="paleta-${id}"]`);
  await expect(o).not.toHaveAttribute('aria-disabled', 'true');
  await o.click();
  await expect(o).toHaveCount(0);
}

async function oprit(page: Page, id: string, motiv: string): Promise<void> {
  await paleta(page);
  const o = page.locator(`[id="paleta-${id}"]`);
  await expect(o).toHaveAttribute('aria-disabled', 'true');
  await expect(o).toContainText(motiv);
  await page.keyboard.press('Escape');
}

test('exportul din paletă: vectorii deschid fereastra pe DXF', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await dinPaleta(page, 'export.vectori');
  await expect(page.locator('[data-format="dxf"]')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-format="dxf"]')).toHaveCount(0);
});

test('„Ordinea tăierii” deschide fereastra exportului pe G-code, chiar după vectori', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await dinPaleta(page, 'export.vectori');
  await expect(page.locator('[data-format="dxf"]')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-format="dxf"]')).toHaveCount(0);
  await dinPaleta(page, 'export.ordine');
  await expect(page.locator('[data-format="gcode"]')).toHaveAttribute('aria-pressed', 'true');
});

test('extensiile din paletă: „Instalează din fișier…” cere fișierul, „Easy 3Draw” neinstalat arată pagina lui', async ({ page }) => {
  await page.goto('/');
  await editareGata(page);
  const alegere = page.waitForEvent('filechooser');
  await dinPaleta(page, 'extensii.din-fisier');
  await alegere;
  await dinPaleta(page, 'extensii.easy3draw');
  await expect(pagina(page)).toHaveAttribute('data-id', 'trenulet');
});

test('Mașina din paletă: oprită cât nu e legată; WiFi deschide formularul; legată, Oprește și Pauză merg, Pornește cere un program', async ({ page }) => {
  await page.goto('/');
  await editareGata(page);
  await dinPaleta(page, 'vedere.masina');
  await expect(page.locator('[data-masina="conecteaza-wifi"]')).toBeVisible();
  await oprit(page, 'masina.porneste', 'Leagă întâi mașina');
  await oprit(page, 'masina.opreste', 'Leagă întâi mașina');
  await oprit(page, 'masina.deschide-program', 'Exportă întâi un program');
  await dinPaleta(page, 'masina.conecteaza-wifi');
  await expect(page.locator('[data-masina="conecteaza-wifi"]')).toHaveAttribute('aria-expanded', 'true');
  await page.locator('[data-masina="conecteaza-wifi"]').click();
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-conexiune')).not.toHaveText(/Deconectat|neconectat/i);
  await oprit(page, 'masina.conecteaza-usb', 'deja legată');
  await oprit(page, 'masina.porneste', 'Încarcă întâi un program');
  // Din fereastra Mașina, rândurile ei nu trec întâi prin Proiectare (felia 28.2↑-9): fereastra ținută nu devine Proiectarea.
  await page.evaluate(() => {
    const w = window as unknown as { ferestre: string[] };
    w.ferestre = [];
    const scrie = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (k === 'cncvs2.fereastra') w.ferestre.push(v);
      scrie.call(this, k, v);
    };
  });
  await dinPaleta(page, 'masina.pauza');
  await expect(page.locator('[data-masina="eliberare"]')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { ferestre: string[] }).ferestre)).not.toContain('proiectare');
  await expect(page.getByTestId('masina-stare')).toHaveText(/^Hold/);
  // Oprește: mașina simulată primește repornirea, deci pauza nu mai e (felia 28.2↑-9: proba vede oprirea).
  await dinPaleta(page, 'masina.opreste');
  await expect(page.locator('[data-masina="eliberare"]')).toHaveCount(0);
  await expect(page.getByTestId('masina-stare')).not.toHaveText(/^Hold/);
});

test('„Salvează ca rol…” din paletă deschide numele rolului; fără formă aleasă, rândul lipsește', async ({ page }) => {
  await page.goto('/');
  await editareGata(page);
  await paleta(page);
  await expect(page.locator('[id="paleta-taiere.salveaza-rol"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await adauga(page, 'cerc');
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  await dinPaleta(page, 'taiere.salveaza-rol');
  await expect(page.locator('[data-camp="nume-rol"]')).toBeVisible();
  // Cu forma ștearsă, panoul rolurilor pleacă, iar rândul lui iese din registru.
  await page.locator('[data-camp="nume-rol"]').press('Escape');
  await dinPaleta(page, 'document.sterge-selectia');
  await paleta(page);
  await expect(page.locator('[id="paleta-taiere.salveaza-rol"]')).toHaveCount(0);
});

test('„Animează” din paletă deschide animația traseului', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await dinPaleta(page, 'vedere.traseu');
  await expect(page.getByTestId('animatie-porneste')).toBeVisible({ timeout: 30_000 });
  await dinPaleta(page, 'trasee.animeaza');
  await expect(page.getByTestId('animatie')).toBeVisible();
  await expect(page.getByTestId('animatie-porneste')).toHaveAttribute('aria-expanded', 'true');
});
