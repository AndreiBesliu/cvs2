/**
 * Clasicul, felia 28.2↑-50 (ADR 0254): reparațiile recenziei lui 28.2↑-49. Fila din dreapta urmează unealta, fără o stare
 * „deschis, dar ascuns”:
 * - trecerea pe Transformare aduce fila Unealta (b: fila aleasă de om nu mai sare pe Proprietăți);
 * - o unealtă fără opțiuni duce fila pe Proprietăți, iar înclinarea deschisă se închide, ca la Escape (a: fără panoul ascuns
 *   și previzualizarea rămasă pe pânză);
 * - docul strâns, Înclină, X, redeschiderea: panoul textului rămâne la vedere; Insule → Clasic cu înclinarea deschisă aduce fila
 *   Unealta;
 * - Escape pe fila Unealta duce focusul pe fila aleasă;
 * - panourile extensiei nu cad sub rândul contextului: fiecare câmp se poate apăsa, la 1280, 1024 și 900 px, cu fontul lat.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

const CHEIE = 'cncvs2.aranjament';

test.use({ locale: 'ro-RO' });

async function deschide(page: Page, aranjament: 'clasic' | 'insule', latime = 1280): Promise<void> {
  await page.addInitScript(([cheie, a]) => {
    if (sessionStorage.getItem('cncvs2.proba-pornit') === null) {
      localStorage.setItem(cheie, `{"v":1,"aranjament":"${a}","densitate":"normala"}`);
      sessionStorage.setItem('cncvs2.proba-pornit', '1');
    }
    localStorage.setItem('cncvs2.limba', 'ro');
  }, [CHEIE, aranjament] as const);
  await page.setViewportSize({ width: latime, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
}

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const doc = (page: Page) => page.locator('.doc-dreapta [data-panou="proprietati"]');
const fila = (page: Page, f: 'proprietati' | 'unealta') => doc(page).locator(`[data-fila-dreapta="${f}"]`);
const panouUnealta = (page: Page) => page.getByTestId('fila-unealta');
const blur = (page: Page) => page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });

/** Clasic, dreptunghiul ales, Transformare, fila Unealta, „Înclină…”, 20 la Orizontal. */
async function inclinaInFila(page: Page): Promise<void> {
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.locator('[data-unealta="transformare"]').click();
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await panouUnealta(page).locator('[data-editare="inclinare"]').click();
  const x = page.getByTestId('panou-inclinare').locator('[data-inclinare="x"]');
  await x.fill('20');
  await blur(page);
  await expect(page.getByTestId('inclinare-previzualizare')).toBeVisible();
}

test('(a) cu înclinarea deschisă în fila Unealta, X o închide: fără panoul ascuns și fără previzualizarea pe pânză', async ({ page }) => {
  await deschide(page, 'clasic');
  await inclinaInFila(page);
  await page.keyboard.press('x');
  await expect(fila(page, 'proprietati')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('panou-inclinare')).toHaveCount(0);
  await expect(page.getByTestId('inclinare-previzualizare')).toHaveCount(0);
  await expect(page.getByTestId('panou-text')).toBeVisible();
  // Înapoi pe Transformare: fila Unealta, cu „Înclină…” închis (nimic nu s-a aplicat).
  await blur(page);
  await page.keyboard.press('s');
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await expect(panouUnealta(page).locator('[data-editare="inclinare"]')).toHaveAttribute('aria-expanded', 'false');
});

test('(b) cu fila Unealta aleasă de om, trecerea pe Transformare o ține: ancora se vede', async ({ page }) => {
  await deschide(page, 'clasic');
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await fila(page, 'unealta').click();
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await blur(page);
  await page.keyboard.press('s');
  await expect(page.locator('[data-unealta="transformare"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await expect(panouUnealta(page).locator('[data-editare="ancora"]')).toBeVisible();
  // Și din Proprietăți: Transformarea aduce fila Unealta.
  await page.keyboard.press('v');
  await expect(fila(page, 'proprietati')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('s');
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
});

test('docul strâns: Înclină, X, apoi redeschiderea docului arată panoul textului', async ({ page }) => {
  await deschide(page, 'clasic');
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await doc(page).locator(':scope > button[data-actiune]').click();
  await expect(doc(page)).toHaveAttribute('data-deschis', 'false');
  await page.keyboard.press('Alt+v');
  await page.locator('.meniu-clasic [data-actiune="vectori.inclinare"]').click();
  await expect(page.getByTestId('panou-inclinare')).toBeVisible();
  await blur(page);
  await page.keyboard.press('x');
  await expect(page.getByTestId('panou-inclinare')).toHaveCount(0);
  await doc(page).locator(':scope > button[data-actiune]').click();
  await expect(doc(page)).toHaveAttribute('data-deschis', 'true');
  await expect(fila(page, 'proprietati')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('panou-text')).toBeVisible();
});

test('docul strâns, înclinarea deschisă, apoi redeschiderea docului: fila Unealta o arată', async ({ page }) => {
  await deschide(page, 'clasic');
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await doc(page).locator(':scope > button[data-actiune]').click();
  await page.keyboard.press('Alt+v');
  await page.locator('.meniu-clasic [data-actiune="vectori.inclinare"]').click();
  await expect(page.getByTestId('panou-inclinare')).toBeVisible();
  await doc(page).locator(':scope > button[data-actiune]').click();
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await expect(panouUnealta(page).getByTestId('panou-inclinare')).toBeVisible();
});

test('din Insule în Clasic, cu înclinarea deschisă: fila Unealta o arată', async ({ page }) => {
  await deschide(page, 'insule');
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.locator('#loc-extensie [data-editare="inclinare"]').click();
  await expect(page.getByTestId('panou-inclinare')).toBeVisible();
  // Clasicul, ales din Aspectul (din paletă: un clic pe un buton ar închide înclinarea la pointerdown, ca în Insule).
  await page.keyboard.press('Control+k');
  const paleta = page.getByRole('dialog', { name: 'Paleta de comenzi' });
  await paleta.getByRole('combobox').fill('aspectul');
  await page.locator('[id="paleta-vedere.aspect"]').click();
  const f = page.getByRole('dialog', { name: 'Aspectul interfeței' });
  await f.locator('[data-aspect="clasic"]').click();
  await f.getByRole('button', { name: 'Păstrează' }).click();
  await expect(f).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-aranjament', 'clasic');
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await expect(panouUnealta(page).getByTestId('panou-inclinare')).toBeVisible();
});

test('Escape pe fila Unealta cu înclinarea deschisă și o unealtă fără opțiuni: focusul trece pe fila aleasă', async ({ page }) => {
  await deschide(page, 'clasic');
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.keyboard.press('Alt+v');
  await page.locator('.meniu-clasic [data-actiune="vectori.inclinare"]').click();
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await fila(page, 'unealta').focus();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('panou-inclinare')).toHaveCount(0);
  await expect(fila(page, 'proprietati')).toHaveAttribute('aria-selected', 'true');
  await expect(fila(page, 'proprietati')).toBeFocused();
});

/** Controalele din panou acoperite de altceva în punctul lor din mijloc (ce ar primi un clic cu mausul). */
async function acoperite(page: Page, panou: string): Promise<string[]> {
  return page.evaluate((sel) => {
    const p = document.querySelector(sel);
    if (!p) return ['fără panou'];
    const rau: string[] = [];
    for (const el of p.querySelectorAll<HTMLElement>('input, button, select')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) continue;
      const lov = document.elementFromPoint(x, y);
      if (lov !== el && !el.contains(lov) && !(lov instanceof HTMLLabelElement && lov.contains(el))) {
        rau.push(`${el.outerHTML.slice(0, 60)} sub ${lov?.outerHTML.slice(0, 60) ?? 'nimic'}`);
      }
    }
    return rau;
  }, panou);
}

for (const latime of [1280, 1024, 900]) {
  test(`panourile extensiei nu cad sub rândul contextului, la ${latime} px, cu fontul lat`, async ({ page }) => {
    await deschide(page, 'clasic', latime);
    await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
    await adauga(page, 'dreptunghi');
    await randuri(page).first().click();
    // Docul din dreapta strâns: înclinarea stă în extensie (sub 64 rem pornește strâns).
    if ((await doc(page).getAttribute('data-deschis')) === 'true') await doc(page).locator(':scope > button[data-actiune]').click();
    await expect(doc(page)).toHaveAttribute('data-deschis', 'false');
    for (const [buton, panou] of [['inclinare', 'panou-inclinare'], ['retea', 'panou-retea'], ['offset', 'panou-offset']] as const) {
      await page.locator(`#loc-extensie [data-editare="${buton}"]`).click();
      await expect(page.getByTestId(panou)).toBeVisible();
      expect(await acoperite(page, `[data-testid="${panou}"]`), `${panou} la ${latime} px`).toEqual([]);
      await page.locator(`#loc-extensie [data-editare="${buton}"]`).click();
      await expect(page.getByTestId(panou)).toHaveCount(0);
    }
  });
}

test('Escape într-un câmp al înclinării, în fila Unealta: focusul trece pe fila aleasă, nu cade pe pagină (felia 28.1↑v-6)', async ({ page }) => {
  await deschide(page, 'clasic');
  await inclinaInFila(page);
  await page.getByTestId('panou-inclinare').locator('[data-inclinare="x"]').focus();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('panou-inclinare')).toHaveCount(0);
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await expect(fila(page, 'unealta')).toBeFocused();
});

test('din Insule în Clasic, cu Transformarea aleasă: fila Unealta, cu ancora la vedere (felia 28.1↑v-6)', async ({ page }) => {
  await deschide(page, 'insule');
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.locator('[data-unealta="transformare"]').click();
  await page.keyboard.press('Control+k');
  const paleta = page.getByRole('dialog', { name: 'Paleta de comenzi' });
  await paleta.getByRole('combobox').fill('aspectul');
  await page.locator('[id="paleta-vedere.aspect"]').click();
  const f = page.getByRole('dialog', { name: 'Aspectul interfeței' });
  await f.locator('[data-aspect="clasic"]').click();
  await f.getByRole('button', { name: 'Păstrează' }).click();
  await expect(f).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-aranjament', 'clasic');
  await expect(fila(page, 'unealta')).toHaveAttribute('aria-selected', 'true');
  await expect(panouUnealta(page)).toBeVisible();
});
