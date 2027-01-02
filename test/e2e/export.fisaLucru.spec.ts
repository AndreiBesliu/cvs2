/**
 * „Tipărește fișa de lucru” (ADR 0293, felia 28.8↑u): după Exportă, în Rezultat › Fișierele, butonul pune sub `body` fișa de
 * lucru și cheamă tipărirea browserului. Pe ecran fișa nu se vede; la tipar se vede doar ea. Ce scrie e al programului
 * exportat: frezele în ordinea montării și operațiile în ordinea tăierii, cu timpii din rezumatul jobului, fișierul cu
 * începutul amprentei lui, originea și Z0, desenul foii. După tipărire (`afterprint`), fișa pleacă.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test, expect, type Download, type Page } from '@playwright/test';
import { citesteZip } from '../../src/extensii/zip.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/** Dreptunghiul (e1/e1, T1 Ø6) și cercul din el (e2/e2, T2 Ø3), apoi fereastra exportului. */
async function deschide(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  const cerc = page.locator('[data-fisa="op"][data-operatie="e2/e2"]');
  await cerc.locator('[data-camp="scula"]').fill('2');
  await cerc.locator('[data-camp="diametru"]').fill('3');
}

/** Exportă și întoarce octeții fișierului descărcat. */
async function exporta(page: Page): Promise<Buffer> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  await expect(page.getByTestId('export-stare')).toContainText('Descărcat');
  return readFileSync((await (await d as Download).path())!);
}

/** `window.print` înlocuit cu un numărător (tipărirea adevărată ar deschide fereastra browserului). */
const fara = (page: Page): Promise<void> => page.evaluate(() => {
  const w = window as unknown as { __tiparit: number };
  w.__tiparit = 0;
  window.print = () => { w.__tiparit += 1; };
});
const tiparit = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as { __tiparit: number }).__tiparit);

test('fișa de lucru: frezele și operațiile din rezumat, fișierul cu amprenta, originea și Z0, desenul foii; doar ea la tipar', async ({ page }) => {
  await deschide(page);
  const buton = page.locator('[data-buton="tipareste-fisa"]');
  // Înainte de export nu există nimic de tipărit.
  await expect(buton).toHaveCount(0);
  const octeti = await exporta(page);
  await fara(page);
  await expect(buton).toHaveText('Tipărește fișa de lucru');
  await buton.click();
  await expect.poll(() => tiparit(page)).toBe(1);
  const fisa = page.locator('body > [data-fisa-lucru]');
  await expect(fisa).toHaveCount(1);
  // Cu foaia activă, o singură pagină (ADR 0293, 2a; „Toate foile” are câte una pe foaie, mai jos).
  await expect(fisa.locator('[data-fisa-pagina]')).toHaveCount(1);
  // Pe ecran, fișa nu se vede (fereastra exportului rămâne cum era).
  await expect(fisa).toBeHidden();
  await expect(page.locator('.dialog-export')).toBeVisible();

  // Frezele: în ordinea rezumatului (a montării), cu timpul lui.
  const rezumat = page.getByTestId('export-rezumat');
  const sculeRezumat = await rezumat.locator('[data-rezumat="scule"] tbody tr').evaluateAll((r) => r.map((x) => [
    /T(\d+)/.exec(x.querySelector('th')?.textContent ?? '')?.[1] ?? '?', x.querySelector('td')?.textContent?.trim() ?? '',
  ]));
  expect(sculeRezumat.length).toBe(2);
  const sculeFisa = await fisa.locator('[data-fisa-lucru-tabel="scule"] tbody tr').evaluateAll((r) => r.map((x) => [
    x.querySelector('[data-coloana="t"]')?.textContent?.replace('T', '') ?? '?', x.querySelector('[data-coloana="timp"]')?.textContent?.trim() ?? '',
  ]));
  expect(sculeFisa).toEqual(sculeRezumat);
  // Numele implicit al frezei, în limba omului, cu diacritice (28.9↑h-2: M9, decizia 5a); în program rămâne ASCII.
  await expect(fisa.locator('[data-fisa-lucru-tabel="scule"] [data-coloana="freza"]')).toHaveText(['freză plată', 'freză plată']);
  await expect(rezumat.locator('[data-rezumat="scule"] tbody th').first()).toContainText('freză plată');
  // Operațiile: întâi cercul (interiorul), apoi dreptunghiul, cu freza și timpul din rezumat.
  const ops = fisa.locator('[data-fisa-lucru-tabel="operatii"] tbody tr[data-operatie]');
  await expect(ops).toHaveCount(2);
  await expect(ops.nth(0)).toHaveAttribute('data-operatie', 'e2/e2');
  await expect(ops.nth(1)).toHaveAttribute('data-operatie', 'e1/e1');
  await expect(ops.nth(0).locator('[data-coloana="nume"]')).toContainText('cerc');
  await expect(ops.nth(0).locator('[data-coloana="freza"]')).toHaveText('T2 Ø3');
  await expect(ops.nth(1).locator('[data-coloana="freza"]')).toHaveText('T1 Ø6');
  for (const cheie of ['e2/e2', 'e1/e1']) {
    const timp = await rezumat.locator(`[data-rezumat="operatii"] tr[data-operatie="${cheie}"] td`).first().textContent();
    await expect(fisa.locator(`tr[data-operatie="${cheie}"] [data-coloana="timp"]`)).toHaveText(timp?.trim() ?? '?');
  }
  await expect(ops.nth(1).locator('[data-coloana="adancime"]')).toHaveText(/^\d+(,\d+)? mm$/);
  // Timpul întreg, ca în rezumat.
  const total = /Timpul estimat: (.+)/.exec(await rezumat.locator('[data-rezumat="timp"]').innerText())?.[1];
  expect(total).toBeTruthy();
  await expect(fisa.locator('[data-fisa-lucru="total"]')).toContainText(total!);
  // Fișierul descărcat, cu începutul amprentei lui (de comparat cu cel din mașină).
  const sha = createHash('sha256').update(octeti).digest('hex');
  await expect(fisa.locator('[data-fisa-lucru="fisiere"]')).toContainText(`cncvs2-stanga-jos.nc · ${sha.slice(0, 12)}`);
  // Originea și Z0, cu foaia (mărimea din document, cu grosimea).
  await expect(fisa.locator('[data-fisa-lucru="origine"]')).toContainText('stânga-jos');
  await expect(fisa.locator('[data-fisa-lucru="z0"]')).toContainText('Z0 pe față');
  await expect(fisa.locator('[data-fisa-lucru="foaia"]')).toHaveText(/^\d+ × \d+ × \d+(,\d+)? mm/);
  await expect(fisa.locator('[data-fisa-lucru="desen"]')).toHaveAttribute('src', /^data:image\/svg\+xml/);

  // La tipar se vede doar fișa.
  await page.emulateMedia({ media: 'print' });
  await expect(fisa).toBeVisible();
  await expect(page.locator('.dialog-export')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });

  // După tipărire, fișa pleacă; butonul rămâne, pentru încă o tipărire.
  await page.evaluate(() => { window.dispatchEvent(new Event('afterprint')); });
  await expect(page.locator('[data-fisa-lucru]')).toHaveCount(0);
  await buton.click();
  await expect.poll(() => tiparit(page)).toBe(2);
});

test('un parametru schimbat după export face vechi rezultatul: butonul fișei pleacă odată cu el', async ({ page }) => {
  await deschide(page);
  await exporta(page);
  await expect(page.locator('[data-buton="tipareste-fisa"]')).toBeVisible();
  await page.locator('[data-grup="aer"] [data-camp="z-sigur"]').fill('15');
  await expect(page.locator('[data-buton="tipareste-fisa"]')).toHaveCount(0);
});

/** Foaia 1 cu un dreptunghi (e1/e1), foaia 2 copia ei legată, foaia 3 cu un cerc (activă), ca în `export.toateFoile.spec.ts`. */
async function treiFoi(page: Page): Promise<void> {
  const lista = page.getByTestId('lista-vectori');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await lista.locator('[data-foaie-meniu="f1"]').click();
  await lista.locator('[data-meniu-foaie="f1"] [data-meniu-foaie-articol="foaie.duplica-legat"]').click();
  await expect(lista.locator('[data-foaie]')).toHaveCount(2);
  await lista.locator('[data-actiune="foaie.adauga"]').click();
  await expect(lista.locator('[data-foaie]')).toHaveCount(3);
  await adauga(page, 'cerc');
}

test('cu „Toate foile”, o pagină pe foaie: frezele, operațiile și timpul foii, foile identice, fișierele ei cu amprenta lor, desenul ei', async ({ page }) => {
  await treiFoi(page);
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-foi="toate"]').click();
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const zip = await citesteZip(new Uint8Array(readFileSync((await (await d).path())!)), { fisiere: 100, octetiFisier: 50_000_000, octetiTotal: 200_000_000 });
  expect(zip.ok).toBe(true);
  if (!zip.ok) return;
  const sha = (nume: string): string => createHash('sha256').update(zip.intrari.find((x) => x.nume === nume)!.octeti).digest('hex').slice(0, 12);
  const nume = zip.intrari.map((x) => x.nume);
  // Foaia 1 (cu foaia 2, identică) și foaia 3: câte un fișier, cu numărul foii în nume.
  const [n1, n3] = [nume.find((n) => /foaia-1-x2\.nc$/.test(n)), nume.find((n) => /foaia-3\.nc$/.test(n))];
  expect(n1 && n3).toBeTruthy();

  await fara(page);
  await page.locator('[data-buton="tipareste-fisa"]').click();
  await expect.poll(() => tiparit(page)).toBe(1);
  const pagini = page.locator('body > [data-fisa-lucru] [data-fisa-pagina]');
  await expect(pagini).toHaveCount(2);
  const [p1, p3] = [pagini.nth(0), pagini.nth(1)];
  // Titlul: foaia, cu cele identice ei.
  await expect(p1.locator('h1')).toContainText('Foaia 1');
  await expect(p1.locator('h1')).toContainText('Foaia 2');
  await expect(p3.locator('h1')).toContainText('Foaia 3');
  await expect(p3.locator('h1')).not.toContainText('Foaia 1');
  // Operațiile fiecărei foi: dreptunghiul pe prima pagină, cercul pe a doua.
  const ops = (p: typeof p1) => p.locator('[data-fisa-lucru-tabel="operatii"] tbody tr[data-operatie]').evaluateAll((r) => r.map((x) => x.getAttribute('data-operatie')));
  expect(await ops(p1)).toEqual(['e1/e1']);
  const cerc = await ops(p3);
  expect(cerc).toHaveLength(1);
  expect(cerc[0]).not.toBe('e1/e1');
  // Fișierele foii, fiecare cu amprenta lui din arhivă (cea pe care o vede mașina), cu arhiva numită.
  await expect(p1.locator('[data-fisa-lucru="fisiere"]')).toHaveText(`${n1!} · ${sha(n1!)}`);
  await expect(p3.locator('[data-fisa-lucru="fisiere"]')).toHaveText(`${n3!} · ${sha(n3!)}`);
  await expect(p1.locator('[data-fisa-lucru="arhiva"]')).toContainText('.zip');
  // Timpul fiecărei pagini e al foii ei din Rezultat.
  for (const [k, p] of [[0, p1], [1, p3]] as const) {
    const total = /Timpul estimat: (.+)/.exec((await page.locator(`[data-rezumat-foaie="${k}"] [data-rezumat="timp"]`).textContent()) ?? '')?.[1];
    expect(total).toBeTruthy();
    await expect(p.locator('[data-fisa-lucru="total"]')).toContainText(total!);
  }
  // Desenul fiecărei foi, al ei.
  const desen = async (p: typeof p1): Promise<string> => (await p.locator('[data-fisa-lucru="desen"]').getAttribute('src')) ?? '';
  expect(await desen(p1)).toMatch(/^data:image\/svg\+xml/);
  expect(await desen(p3)).toMatch(/^data:image\/svg\+xml/);
  expect(await desen(p1)).not.toBe(await desen(p3));
  // La tipar, fiecare foaie începe pe pagina ei.
  await page.emulateMedia({ media: 'print' });
  await expect(pagini.first()).toBeVisible();
  expect(await p1.evaluate((e) => getComputedStyle(e).breakBefore)).not.toBe('page');
  expect(await p3.evaluate((e) => getComputedStyle(e).breakBefore)).toBe('page');
  await page.emulateMedia({ media: 'screen' });
});

/**
 * Fișa dopurilor (ADR 0293, felia 28.8↑z): pe cercul R15, incrustația în V din panou (adâncimea 3, fierăstrăul 2); după pagina
 * foii, pagina dopului: numărul și incrustația, semifabricatul, Z0 pe fața lui, fișierul dopului cu amprenta octeților
 * descărcați, frezele programului lui și timpul lui; fișierul dopului nu mai stă pe pagina foii.
 */
test('incrustația: după pagina foii, pagina dopului, cu semifabricatul, Z0 pe fața lui, fișierul și frezele lui', async ({ page }) => {
  test.setTimeout(90_000); // Exportul dopului în V, cu fundul plat, ia câteva secunde în plus.
  await page.goto('/');
  await adauga(page, 'cerc');
  const taierea = page.getByTestId('prop-taierea');
  await taierea.locator('[data-camp="rol"]').selectOption('incrustatie');
  for (const [camp, v] of [['adancime', '3'], ['inc-fierastrau', '2']] as const) {
    const c = taierea.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
  }
  await page.locator('[data-actiune="export.gcode"]').click();
  const descarcari: Download[] = [];
  page.on('download', (d) => { descarcari.push(d); });
  await page.locator('[data-buton="exporta"]').click();
  await expect(page.getByTestId('export-dopuri')).toBeVisible();
  await expect.poll(() => descarcari.length).toBe(2);
  const dopDescarcat = descarcari.find((d) => /dop-1/.test(d.suggestedFilename()));
  expect(dopDescarcat).toBeTruthy();
  const octetiDop = readFileSync((await dopDescarcat!.path())!);
  const sha = createHash('sha256').update(octetiDop).digest('hex').slice(0, 12);
  const sculeDop = [...new Set([...octetiDop.toString('utf8').matchAll(/\bT(\d+)\b/g)].map((m) => `T${m[1]}`))].sort();

  await fara(page);
  await page.locator('[data-buton="tipareste-fisa"]').click();
  await expect.poll(() => tiparit(page)).toBe(1);
  const pagini = page.locator('body > [data-fisa-lucru] [data-fisa-pagina]');
  await expect(pagini).toHaveCount(2);
  const [foaia, dop] = [pagini.nth(0), pagini.nth(1)];
  // Pagina foii: fără fișierul dopului.
  await expect(foaia.locator('[data-fisa-lucru="fisiere"]')).not.toContainText('dop-1');
  // Pagina dopului: numărul, incrustația, semifabricatul, Z0 pe fața lui, fișierul cu amprenta lui.
  await expect(dop).toHaveAttribute('data-fisa-dop', '1');
  await expect(dop.locator('h1')).toContainText('Dopul 1');
  await expect(dop.locator('[data-fisa-lucru="pentru"]')).toContainText('cerc');
  await expect(dop.locator('[data-fisa-lucru="semifabricat"]')).toHaveText(/\d+(,\d+)? × \d+(,\d+)? mm, gros de cel puțin \d+(,\d+)? mm/);
  await expect(dop.locator('[data-fisa-lucru="z0"]')).toContainText('fața semifabricatului');
  await expect(dop.locator('[data-fisa-lucru="fisiere"]')).toHaveText(`${dopDescarcat!.suggestedFilename()} · ${sha}`);
  // Frezele dopului: ale programului lui; fără tabelul operațiilor (e tot incrustația), cu timpul întreg.
  const t = await dop.locator('[data-fisa-lucru-tabel="scule"] [data-coloana="t"]').allTextContents();
  expect(t.length).toBeGreaterThan(0);
  expect([...t].sort()).toEqual(sculeDop);
  await expect(dop.locator('[data-fisa-lucru-tabel="operatii"]')).toHaveCount(0);
  await expect(dop.locator('[data-fisa-lucru="total"]')).toContainText('Timpul estimat');
  // Timpul e al programului dopului, nu al foii.
  expect(await dop.locator('[data-fisa-lucru="total"]').textContent()).not.toBe(await foaia.locator('[data-fisa-lucru="total"]').textContent());
  await expect(dop.locator('[data-fisa-lucru="desen"]')).toHaveCount(0);
});

test('posturile atelierelor (28.9↑h): NcStudio și Syntec au timpul în Rezultat, fără eroarea cititorului, și fișa de lucru', async ({ page }) => {
  await deschide(page);
  for (const post of ['ncstudio', 'syntec', 'mach4']) {
    await page.locator('[data-camp="post"]').selectOption(post);
    await exporta(page);
    await expect(page.getByTestId('export-rezumat')).toContainText('Timp');
    await expect(page.getByTestId('export-rezumat')).not.toContainText('Fără estimarea timpului');
    await expect(page.locator('[data-buton="tipareste-fisa"]'), post).toHaveCount(1);
  }
});
