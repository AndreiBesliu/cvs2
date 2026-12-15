import { expect, test, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { dxf, linie } from '../unit/ajutor-dxf.ts';
import { ecran, vedere } from './ajutor-panza.ts';

/**
 * Legarea căilor (ADR 0182, felia 10.3↑o): comanda „Leagă căile” (Ctrl+J, butonul din secțiunea booleanului, opțiunile de sub
 * săgeata ei) și legarea din panoul Verificare (rândul „Capetele a două căi” și „Leagă toate căile”). Căile vin dintr-un SVG
 * (importul DXF le leagă singur): un import e o piesă cu toate formele lui, iar degruparea le face piese singure.
 *
 * Felia 10.3↑p (ADR 0182 §5): în unealta Noduri, capătul unei linii, tras (cu lipirea) peste capătul altei linii, face activ
 * „Leagă”: cele două devin un L, aleasă rămâne calea legată, iar Anulează le pune la loc. Liniile vin dintr-un DXF, pe straturi
 * diferite (pe același strat, importul le-ar lega singur), degrupate.
 *
 * Felia 10.3↑q (ADR 0182 §7): din opțiunile legării, „Racordare” cu raza 20 nu încape (refuzul spune de ce), cu raza 4 leagă cu
 * un arc; felul și raza se țin după reîncărcare.
 *
 * Felia 10.3↑r (ADR 0182 §7): în fereastra importului unui SVG cu un pătrat din patru linii, bifa „Leagă capetele căilor” e
 * oprită; bifată, previzualizarea spune ce a legat, iar importul pune un pătrat închis, cu profilul pe exterior; bifa se ține
 * pentru importul următor.
 */

test.use({ locale: 'ro-RO' });

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
// Felia 28.1↑j: rezultatul legării stă în zona „mesaj” (jos, în mijlocul pânzei): reușita ca mesajul unei acțiuni, cu
// „Anulează”; refuzul, roșu, fără buton.
const zona = (page: Page) => page.getByTestId('mesaj-unealta');
const stare = (page: Page) => zona(page).getByTestId('mesaj-text');
async function mesajActiune(page: Page, text: string): Promise<void> {
  await expect(stare(page)).toHaveText(text);
  await expect(zona(page)).toHaveAttribute('data-fel', 'actiune');
  await expect(zona(page).getByTestId('mesaj-anuleaza')).toBeVisible();
}
async function refuzat(page: Page, text: string): Promise<void> {
  await expect(stare(page)).toHaveText(text);
  await expect(zona(page)).toHaveAttribute('data-fel', 'refuz');
  await expect(zona(page).getByTestId('mesaj-anuleaza')).toHaveCount(0);
}
type Nod = { tip: 'element'; forma: { tip: string; inchis?: boolean; varfuri?: unknown[] } } | { tip: 'grup'; copii: Nod[] };
type Doc = { piese: Array<{ radacina: Nod }> };
const elemente = (n: Nod): Array<Extract<Nod, { tip: 'element' }>> => (n.tip === 'element' ? [n] : n.copii.flatMap(elemente));
/** Căile proiectului salvat, ca [închisă, câte vârfuri], piesă cu piesă. */
const cai = async (page: Page): Promise<Array<Array<[boolean | undefined, number | undefined]>>> =>
  (JSON.parse(await documentSalvat(page, 0)) as Doc).piese.map((p) => elemente(p.radacina).map((e) => [e.forma.inchis, e.forma.varfuri?.length]));

/** Două linii dintr-un DXF, pe straturi diferite, degrupate: (10, 10)–(60, 10) și, peste un gol, `b`. */
async function douaLinii(page: Page, b: readonly [number, number, number, number]): Promise<void> {
  await page.goto('/');
  const text = dxf({ antet: [['$INSUNITS', 70, 4]], entitati: linie(10, 10, 60, 10, { strat: 'A' }) + linie(...b, { strat: 'B' }) });
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'linii.dxf', mimeType: 'application/dxf', buffer: Buffer.from(text, 'utf8') });
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(1);
  await page.keyboard.press('Control+Shift+KeyG');
  await expect(randuri(page)).toHaveCount(2);
}

async function importa(page: Page, corp: string): Promise<void> {
  await page.goto('/');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="200mm" viewBox="0 0 200 200">${corp}</svg>`;
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'linii.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg, 'utf8') });
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(1);
}

// Un pătrat de 50 × 50 din patru linii, a treia scrisă invers față de ocol.
const PATRAT = '<path d="M10 10 H60"/><path d="M60 10 V60"/><path d="M10 60 H60"/><path d="M10 60 V10"/>';

test('Ctrl+J: cele patru linii ale unui SVG devin un pătrat închis, în aceeași piesă; Anulează le pune la loc', async ({ page }) => {
  const erori: string[] = [];
  page.on('pageerror', (e) => { erori.push(e.message); });
  await importa(page, PATRAT);
  await randuri(page).first().click();
  await expect.poll(() => cai(page)).toEqual([[[false, 2], [false, 2], [false, 2], [false, 2]]]);
  await page.keyboard.press('Control+KeyJ');
  await mesajActiune(page, 'Legate: 4 căi, acum 1; închise: 1. Anulezi cu Ctrl+Z.');
  await expect(randuri(page)).toHaveCount(1);
  await expect.poll(() => cai(page)).toEqual([[[true, 4]]]);
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect.poll(() => cai(page)).toEqual([[[false, 2], [false, 2], [false, 2], [false, 2]]]);
  // Acțiunea următoare își spune numele ei, nu textul rămas de la legare.
  await randuri(page).first().click();
  await page.keyboard.press('Control+KeyD');
  await mesajActiune(page, 'Duplică');
  expect(erori).toEqual([]);
});

test('Leagă căile din bară, pe două căi singure, cu opțiunile golului: refuzul spune golul; până la 3 mm, legate; opțiunea, ținută', async ({ page }) => {
  await importa(page, '<path d="M10 10 H60"/><path d="M62 10 H110"/>');
  await page.keyboard.press('Control+Shift+KeyG');
  await expect(randuri(page)).toHaveCount(2);
  await page.locator('[data-editare="optiuni-legare"]').click();
  const panou = page.getByTestId('panou-legare');
  await expect(panou).toBeVisible();
  await expect(panou.locator('[data-legare="gol-linie"]')).toHaveAttribute('aria-checked', 'true');
  await panou.locator('[data-legare="gol-lipire"]').click();
  await panou.locator('[data-legare="leaga"]').click();
  await refuzat(page, 'Capetele sunt la 2 mm: mai departe decât lasă opțiunile legării.');
  await panou.locator('[data-legare="gol-prag"]').click();
  await expect(panou.locator('[data-legare="prag"]')).toHaveValue('1');
  await panou.locator('[data-legare="leaga"]').click();
  await refuzat(page, 'Capetele sunt la 2 mm: mai departe decât lasă opțiunile legării.');
  await expect(randuri(page)).toHaveCount(2);
  await panou.locator('[data-legare="prag"]').fill('3');
  await panou.locator('[data-legare="leaga"]').click();
  await mesajActiune(page, 'Legate: 2 căi, acum 1; închise: 0. Anulezi cu Ctrl+Z.');
  await expect(randuri(page)).toHaveCount(1);
  await expect.poll(() => cai(page)).toEqual([[[false, 4]]]);
  await page.keyboard.press('Escape');
  await expect(panou).toHaveCount(0);
  // Opțiunile se țin în browser: după reîncărcare, golul „până la 3 mm”.
  await page.reload();
  await expect(randuri(page)).toHaveCount(1);
  await page.locator('[data-editare="optiuni-legare"]').click();
  await expect(panou.locator('[data-legare="gol-prag"]')).toHaveAttribute('aria-checked', 'true');
  await expect(panou.locator('[data-legare="prag"]')).toHaveValue('3');
});

test('Verificarea: „Leagă” pe rândul capetelor a două căi, apoi „Leagă toate căile”; capetele rămase deschise se văd mai departe', async ({ page }) => {
  await importa(page, '<path d="M10 10 H60"/><path d="M60 10 V60"/><path d="M100 10 H150"/><path d="M150 10 V60"/>');
  await page.locator('[data-editare="verificare"]').click();
  const lista = page.getByTestId('verificare-lista');
  const capete = lista.locator('section[data-fel="noduri"] li');
  await expect(capete).toHaveCount(2);
  await expect(capete.first()).toContainText('Capetele a două căi, la 0 mm');
  await expect(lista.locator('[data-repara="leaga-toate"]')).toHaveText('Leagă toate căile (2)');
  await capete.first().locator('[data-repara="leaga"]').click();
  await mesajActiune(page, 'Legate: 2 căi, acum 1; închise: 0. Anulezi cu Ctrl+Z.');
  await expect(page.getByTestId('verificare-reparare')).toHaveCount(0);
  await expect(capete).toHaveCount(1);
  await lista.locator('[data-repara="leaga-toate"]').click();
  await mesajActiune(page, 'Legate: 2 căi, acum 1; închise: 0. Anulezi cu Ctrl+Z.');
  await expect(page.getByTestId('verificare-reparare')).toHaveCount(0);
  await expect(lista.locator('section[data-fel="noduri"]')).toHaveCount(0);
  await expect(lista.locator('section[data-fel="deschis"] li')).toHaveCount(2);
  await expect.poll(() => cai(page)).toEqual([[[false, 3], [false, 3]]]);
});

test('Noduri, Leagă: capătul tras peste capătul altei linii le leagă într-un L; rămâne aleasă calea legată; Anulează', async ({ page }) => {
  await douaLinii(page, [70, 10, 70, 60]);
  // Se editează a doua linie (cea de mai târziu în document): calea legată ajunge în prima, iar alegerea trece pe ea.
  await randuri(page).nth(1).click();
  await page.locator('[data-unealta="noduri"]').click();
  const leaga = page.locator('[data-editare="nod-leaga"]');
  await expect(leaga).toBeDisabled();
  const la = await ecran(page, await vedere(page));
  // Începutul ei, (70, 10), tras peste capătul primei linii, (60, 10): lipirea îl pune exact acolo.
  const a = la(70, 10), b = la(60, 10);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(a.x + 10, a.y, { steps: 3 });
  await page.mouse.move(b.x, b.y, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByTestId('noduri')).toHaveAttribute('data-ales', '0');
  await expect(leaga).toHaveAttribute('data-partener', 'da');
  await expect(leaga).toBeEnabled();
  await leaga.click();
  await expect(randuri(page)).toHaveCount(1);
  await expect(page.getByTestId('noduri')).toHaveAttribute('data-noduri', '3');
  await expect.poll(() => cai(page)).toEqual([[[false, 3]]]);
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(randuri(page)).toHaveCount(2);
});

test('Noduri, Leagă: lipirea schimbată din opțiunile legării schimbă pe loc butonul, fără altă schimbare a documentului (recenzia 10.3↑p)', async ({ page }) => {
  // Între capete, 0,5 mm: peste lipirea implicită (0,01), sub cea de 1 mm.
  await douaLinii(page, [60.5, 10, 60.5, 60]);
  await randuri(page).nth(1).click();
  await page.locator('[data-unealta="noduri"]').click();
  const leaga = page.locator('[data-editare="nod-leaga"]');
  const la = await ecran(page, await vedere(page));
  const a = la(60.5, 10);
  await page.mouse.click(a.x, a.y);
  await expect(page.getByTestId('noduri')).toHaveAttribute('data-ales', '0');
  await expect(leaga).toHaveAttribute('data-partener', 'nu');
  await expect(leaga).toBeDisabled();
  // Opțiunile legării se deschid și cu unealta Noduri activă; nodul ales rămâne.
  await page.locator('[data-editare="optiuni-legare"]').click();
  const panou = page.getByTestId('panou-legare');
  await expect(panou).toBeVisible();
  await panou.locator('[data-legare="toleranta"]').fill('1');
  await expect(leaga).toHaveAttribute('data-partener', 'da');
  await expect(leaga).toBeEnabled();
  await panou.locator('[data-legare="toleranta"]').fill('0,1');
  await expect(leaga).toHaveAttribute('data-partener', 'nu');
  await expect(leaga).toBeDisabled();
});

test('Racordarea din opțiunile legării: raza 20 nu încape, raza 4 leagă cu un arc; felul și raza se țin', async ({ page }) => {
  await douaLinii(page, [70, 20, 70, 60]);
  // După degrupare, amândouă rămân alese.
  await expect(randuri(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(2);
  await page.locator('[data-editare="optiuni-legare"]').click();
  const panou = page.getByTestId('panou-legare');
  await expect(panou.locator('[data-legare="legatura-linie"]')).toHaveAttribute('aria-checked', 'true');
  await panou.locator('[data-legare="legatura-racordare"]').click();
  await expect(panou.locator('[data-legare="raza"]')).toHaveValue('2');
  await panou.locator('[data-legare="raza"]').fill('20');
  await panou.locator('[data-legare="leaga"]').click();
  await refuzat(page, 'Racordarea sau teșitura e mai mare decât capetele prelungite: micșoreaz-o.');
  await panou.locator('[data-legare="raza"]').fill('4');
  await panou.locator('[data-legare="leaga"]').click();
  await mesajActiune(page, 'Legate: 2 căi, acum 1; închise: 0. Anulezi cu Ctrl+Z.');
  await expect(randuri(page)).toHaveCount(1);
  // Calea: (10, 10), (66, 10) cu arcul de 90° până în (70, 14), apoi (70, 60).
  await expect.poll(async () => {
    const d = JSON.parse(await documentSalvat(page, 0)) as { piese: Array<{ radacina: Nod }> };
    const e = elemente(d.piese[0]!.radacina)[0] as unknown as { forma: { varfuri: Array<{ p: { x: number; y: number }; s: { tip: string } }> } };
    return e.forma.varfuri.map((v) => `${v.s.tip}`).join('');
  }).toBe('LALL');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(randuri(page)).toHaveCount(1);
  await page.locator('[data-editare="optiuni-legare"]').click();
  await expect(panou.locator('[data-legare="legatura-racordare"]')).toHaveAttribute('aria-checked', 'true');
  await expect(panou.locator('[data-legare="raza"]')).toHaveValue('4');
});

for (const locale of ['ro-RO', 'en-US'] as const) {
  test.describe(locale, () => {
    test.use({ locale, viewport: { width: 1280, height: 720 } });
    test('panoul opțiunilor, cu racordarea aleasă, încape la 1280 × 720 cu fontul lat; textul felurilor legăturii stă în butoane', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
      await page.locator('[data-editare="optiuni-legare"]').click();
      const panou = page.getByTestId('panou-legare');
      await panou.locator('[data-legare="legatura-racordare"]').click();
      await panou.locator('[data-legare="gol-prag"]').click();
      await expect(panou.locator('[data-legare="raza"]')).toBeVisible();
      const cutie = await panou.boundingBox();
      expect(cutie !== null && cutie.y + cutie.height <= 720 && cutie.x + cutie.width <= 1280, `panoul în fereastră: ${JSON.stringify(cutie)}`).toBe(true);
      const butoane = panou.locator('[data-legare^="legatura-"]');
      await expect(butoane).toHaveCount(5);
      // Textul fiecărui fel stă în butonul lui (strânse pe un rând, „Prelungire” ieșea peste „Racordare”).
      const iesite = await butoane.evaluateAll((bs) => bs.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
      expect(iesite, 'felurile cu textul ieșit din buton').toEqual([]);
    });
  });
}

test('importul SVG: „Leagă capetele căilor”, oprită implicit; bifată, pătratul din patru linii intră închis, pe exterior; se ține', async ({ page }) => {
  await page.goto('/');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="200mm" viewBox="0 0 200 200">${PATRAT}</svg>`;
  const fisier = { name: 'linii.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg, 'utf8') };
  await page.locator('[data-camp="fisier-svg"]').setInputFiles(fisier);
  const bifa = page.locator('[data-camp="leaga-capetele"]');
  await expect(bifa).not.toBeChecked();
  await expect(page.getByTestId('import-deschise')).toContainText('4');
  await bifa.check();
  await expect(page.getByTestId('import-legate')).toHaveText('Legate: 4 căi, acum 1; închise: 1.');
  await expect(page.getByTestId('import-deschise')).toHaveCount(0);
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(() => cai(page)).toEqual([[[true, 4]]]);
  const d = JSON.parse(await documentSalvat(page, 0)) as { piese: Array<{ operatii: Array<{ latura: string }> }> };
  expect(d.piese[0]!.operatii.map((o) => o.latura)).toEqual(['exterior']);
  // Importul următor pornește cu bifa pusă.
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ ...fisier, name: 'din-nou.svg' });
  await expect(bifa).toBeChecked();
  await expect(page.getByTestId('import-legate')).toHaveText('Legate: 4 căi, acum 1; închise: 1.');
});
