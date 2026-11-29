import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RetetaStrat } from '../../src/model/document.ts';
import { formaDinReteta } from '../../src/relief/reteta.ts';

/**
 * Relieful din text, în aplicația construită (ADR 0325 §3, răspunsul 4a, felia 19.1↑e): relieful din imagine (240 × 120 mm, din
 * 256 × 128 px, celula de 0,9375 mm, jumătatea stângă la 5 mm, cea dreaptă la 0) și textul „IL” de 40 mm, pus cu unealta Text în
 * jumătatea dreaptă (panoul textului acoperă stânga pânzei). „Relief din
 * text”, din panoul textului, alege textul și relieful și trece în Proprietăți: secțiunea „Relief din text”, cu Rotunjit și raza
 * din grosime. Stratul se numește „IL”, iar rețeta ține raza folosită ca număr: refăcută în Node, dă aceeași hartă. Un text cu
 * un font cu o singură linie (Relief SingleLine cu bucle, încărcat în Fonturile mele) n-are regiune, deși „O” e o buclă închisă:
 * din panoul textului, butonul e oprit, cu motivul; în Proprietăți, la fel.
 */

test.use({ locale: 'ro-RO' });

type Strat = { readonly id: string; readonly nume?: string; readonly mod: string; readonly vizibil: boolean; readonly dale: string; readonly reteta?: RetetaStrat };
type Salvat = { piese: Array<{ radacina: { copii?: Array<{ forma: { tip: string; nx: number; ny: number; celula: number; straturi?: Strat[] } }> } }> };
const relief = (text: string): { readonly nx: number; readonly ny: number; readonly celula: number; readonly straturi: Strat[] } => {
  const d = JSON.parse(text) as Salvat;
  for (const p of d.piese) for (const c of p.radacina.copii ?? []) if (c.forma.tip === 'relief') return { ...c.forma, straturi: c.forma.straturi ?? [] };
  throw new Error('fără relief');
};
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

/**
 * Un text nou, cu unealta Text: conținutul, înălțimea, fontul (unul inclus, sau un fișier din `test/fixtures/text/`, încărcat în
 * Fonturile mele), ancora pe foaie; panoul rămâne pe el („Editezi textul ales”).
 */
async function textNou(page: Page, continut: string, inaltime: number, font: string | { readonly fisier: string }, x: number, y: number): Promise<void> {
  await page.locator('[data-unealta="text"]').click();
  await expect(page.getByTestId('panou-text')).toBeVisible();
  await page.locator('[data-text="continut"]').fill(continut);
  await page.locator('[data-text="inaltime"]').fill(String(inaltime));
  if (typeof font === 'string') await page.locator('select[data-text="font"]').selectOption(font);
  else {
    // Fontul încărcat e ales singur în panou.
    await page.click('[data-text="fonturi"]');
    const dialog = page.getByTestId('dialog-fonturi');
    const buffer = readFileSync(new URL(`../fixtures/text/${font.fisier}`, import.meta.url));
    await dialog.locator('[data-camp="fisiere-fonturi"]').setInputFiles({ name: font.fisier, mimeType: 'font/ttf', buffer });
    await expect(dialog.getByTestId('fonturi-rezultat')).toContainText('în Fonturile mele');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('select[data-text="font"]')).toHaveValue(/^f:/);
  }
  const a = (await ecran(page, await vedere(page)))(x, y);
  await page.mouse.click(a.x, a.y);
  await expect(page.locator('[data-text="adauga"]')).toBeEnabled();
  await page.click('[data-text="adauga"]');
  await expect(page.getByTestId('text-stare')).toContainText('Editezi textul ales');
}

test('„Relief din text” din unealta Text: Rotunjit cu raza din grosime, stratul „IL” cu harta din Node; textul cu o linie, refuzat', async ({ page }) => {
  await page.goto('/');
  await importaRelief(page, 240, 256);
  await textNou(page, 'IL', 40, 'roboto', 170, 20);
  const buton = page.locator('[data-text="relief"]');
  await expect(buton).toBeEnabled();
  await expect(page.getByTestId('text-relief-nota')).toHaveCount(0);
  await buton.click();
  // Textul și relieful aleși, unealta de selecție, secțiunea „Relief din text” în Proprietăți.
  await expect(page.getByTestId('panou-text')).toHaveCount(0);
  await expect(randuri(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(2);
  const sectiune = page.getByTestId('prop-relief-forma');
  await expect(sectiune).toHaveAttribute('data-text', 'da');
  await expect(sectiune.locator('h3')).toHaveText('Relief din text');
  await expect(sectiune.locator('[data-camp="relief-forma-profil"]')).toHaveValue('rotunjit');
  await expect(sectiune.locator('[data-camp="relief-forma-raza-grosime"]')).toBeChecked();
  await expect(sectiune.locator('[data-camp="relief-forma-raza"]')).toBeDisabled();
  await expect(sectiune.locator('[data-camp="relief-forma-inaltime"]')).toHaveValue('2');
  await sectiune.locator('[data-buton="relief-din-forma"]').click();
  const stare = page.getByTestId('relief-forma-stare');
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 3)).straturi.length).toBe(2);
  const r = relief(await documentSalvat(page, 3)), s = r.straturi[1]!;
  expect([s.nume, s.mod, s.vizibil]).toEqual(['IL', 'aduna', true]);
  const reteta = s.reteta;
  if (!reteta) throw new Error('stratul textului fără rețetă');
  const profil = reteta.profil;
  if (profil.fel !== 'rotunjit') throw new Error(`profilul: ${profil.fel}`);
  expect(profil.inaltime).toBe(2);
  // Raza: jumătate din grosimea cea mai mare a literei (piciorul lui I, ~5,3 mm la 40 mm, deci ~2,7 mm, pe grila de 0,94 mm).
  expect(profil.raza).toBeGreaterThan(2);
  expect(profil.raza).toBeLessThan(3);
  await expect(stare).toContainText(`raza de ${String(Math.round(profil.raza * 1000) / 1000).replace('.', ',')} mm`);
  // Același calcul în Node: din rețetă, cu raza scrisă; și cu raza din grosime, aceeași rază.
  const f = formaDinReteta(reteta);
  const c = await reliefInBazin({ tip: 'din-forma', nx: r.nx, ny: r.ny, celula: r.celula, ...f });
  if (!c.ok || c.tip !== 'din-imagine') throw new Error(JSON.stringify(c));
  expect(s.dale, 'harta din browser = harta din rețetă, în Node').toBe(c.amprenta);
  const g = await reliefInBazin({ tip: 'din-forma', nx: r.nx, ny: r.ny, celula: r.celula, ...f, razaDinGrosime: true });
  expect(g.ok && g.tip === 'din-imagine' ? [g.amprenta, g.raza] : null).toEqual([s.dale, profil.raza]);

  // Textul cu un font cu o singură linie, cu bucle (Relief SingleLine, convenția „buclă”, ADR 0140): din panoul textului,
  // butonul e oprit, cu motivul. „O” e o buclă închisă: fără regula liniei, ar face o regiune.
  await textNou(page, 'HO', 20, { fisier: 'relief-bucle.ttf' }, 170, 85);
  await expect(page.locator('[data-text="relief"]')).toBeDisabled();
  await expect(page.getByTestId('text-relief-nota')).toHaveText('Un text cu o singură linie n-are regiune: nu face relief.');
  await page.click('[data-text="inchide"]');
  // În Proprietăți, cu relieful ales alături (Shift + clic pe el): „Relief din text”, oprit, cu motivul.
  await randuri(page).filter({ hasText: 'HO' }).click();
  const pe = (await ecran(page, await vedere(page)))(230, 8);
  await page.keyboard.down('Shift');
  await page.mouse.click(pe.x, pe.y);
  await page.keyboard.up('Shift');
  await expect(randuri(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(2);
  await expect(sectiune.locator('h3')).toHaveText('Relief din text');
  await expect(page.getByTestId('relief-text-linie')).toContainText('un font cu o singură linie');
  await expect(sectiune.locator('[data-buton="relief-din-forma"]')).toBeDisabled();
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
