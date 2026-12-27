/**
 * Felia 28.9↑g-2 (auditul ferestrei exportului din 26.12, constatările R3 și M2): cât se calculează programul, fereastra spune
 * „Se calculează programul…”, butonul Exportă e oprit, iar rezultatul de dinainte nu mai stă la vedere (un fișier vechi nu se
 * poate lua drept nou); o editare care oprește calculul o spune; „Exportă” de pe o foaie activă goală, cu piese pe alte foi,
 * deschide fereastra pe „Toate foile”. Workerul CAM e ținut de probă: vine abia când îl lăsăm.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { citesteZip } from '../../src/extensii/zip.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const lista = (page: Page) => page.getByTestId('lista-vectori');
const LIMITE = { fisiere: 100, octetiFisier: 50_000_000, octetiTotal: 200_000_000 };
const exporta = (page: Page) => page.locator('[data-buton="exporta"]');

/** Workerul CAM, ținut: fiecare calcul așteaptă până la `elibereaza()`; după ea, vin toate. */
async function tineWorkerul(page: Page): Promise<() => void> {
  let elibereaza = (): void => {};
  const tinut = new Promise<void>((ok) => { elibereaza = ok; });
  await page.route(/lucratorCam-[^/]*\.js$/, async (r) => { await tinut; await r.continue(); });
  return elibereaza;
}

/** Descărcările paginii, numărate de la apel. */
function numara(page: Page): { readonly n: () => number } {
  let n = 0;
  page.on('download', () => { n++; });
  return { n: () => n };
}

test('R3: cât se calculează, fereastra o spune, Exportă e oprit (un al doilea clic nu mai pornește nimic), apoi vine un singur fișier', async ({ page }) => {
  const elibereaza = await tineWorkerul(page);
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const d = numara(page);
  await exporta(page).click();
  const calcul = page.getByTestId('export-calcul');
  await expect(calcul).toHaveText('Se calculează programul…');
  await expect(calcul).toHaveAttribute('role', 'status');
  await expect(exporta(page)).toBeDisabled();
  // Al doilea clic, dat oricum: butonul oprit nu pornește alt calcul.
  await exporta(page).click({ force: true });
  elibereaza();
  await expect(page.getByTestId('export-stare')).toContainText('Descărcat');
  await expect(calcul).toHaveCount(0);
  await expect(exporta(page)).toBeEnabled();
  await page.waitForTimeout(1000);
  expect(d.n()).toBe(1);
});

test('R3: o editare în timpul calculului îl oprește și o spune; nimic nu se descarcă până la un Exportă nou', async ({ page }) => {
  const elibereaza = await tineWorkerul(page);
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const d = numara(page);
  await exporta(page).click();
  await expect(page.getByTestId('export-calcul')).toBeVisible();
  await page.locator('[data-fisa="op"][data-operatie="e1/e1"] [data-camp="adancime"]').fill('5');
  const oprit = page.getByTestId('export-calcul-oprit');
  await expect(oprit).toHaveText('Exportul s-a oprit la schimbare; apasă din nou Exportă.');
  await expect(page.getByTestId('export-calcul')).toHaveCount(0);
  await expect(exporta(page)).toBeEnabled();
  // Workerul vine acum, dar calculul de dinainte nu mai scrie nimic.
  elibereaza();
  await page.waitForTimeout(1500);
  expect(d.n()).toBe(0);
  await expect(oprit).toBeVisible();
  // Exportă din nou: fișierul cu adâncimea nouă; nota pleacă.
  const descarcare = page.waitForEvent('download');
  await exporta(page).click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  expect(text).toMatch(/Z-5(\.0+)?\b/);
  await expect(oprit).toHaveCount(0);
});

test('R3: rezultatul de dinainte nu stă la vedere cât se calculează unul nou (un fișier vechi nu se ia drept nou)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const d1 = page.waitForEvent('download');
  await exporta(page).click();
  await d1;
  await expect(page.getByTestId('export-stare')).toContainText('Descărcat');
  const elibereaza = await tineWorkerul(page);
  await exporta(page).click();
  await expect(page.getByTestId('export-calcul')).toBeVisible();
  await expect(page.getByTestId('export-stare')).toHaveCount(0);
  await expect(page.locator('[data-buton="in-masina"]')).toHaveCount(0);
  const d2 = page.waitForEvent('download');
  elibereaza();
  await d2;
  await expect(page.getByTestId('export-stare')).toContainText('Descărcat');
});

/** Foaia 1 cu un dreptunghi, foaia 2 cu un cerc, foaia 3 nouă, goală și activă. */
async function treiFoiUltimaGoala(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await lista(page).locator('[data-actiune="foaie.adauga"]').click();
  await expect(lista(page).locator('[data-foaie]')).toHaveCount(2);
  await adauga(page, 'cerc');
  await lista(page).locator('[data-actiune="foaie.adauga"]').click();
  await expect(lista(page).locator('[data-foaie]')).toHaveCount(3);
}

test('M2: de pe o foaie activă goală, cu piese pe celelalte, „Exportă” deschide fereastra pe „Toate foile”; arhiva are celelalte foi', async ({ page }) => {
  await treiFoiUltimaGoala(page);
  const buton = page.locator('[data-actiune="export.gcode"]');
  await expect(buton).toBeEnabled();
  await buton.click();
  await expect(page.locator('[data-foi="toate"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('export-gcode-oprit')).toHaveCount(0);
  // Nota: foaia activă n-are nimic de tăiat, deci Mașina nu primește nimic.
  await expect(page.getByTestId('export-foaia-goala')).toHaveText('Foaia 3 n-are nimic de tăiat: arhiva are celelalte foi, iar Mașina nu primește niciun program.');
  const d = page.waitForEvent('download');
  await exporta(page).click();
  const zip = new Uint8Array(readFileSync(await (await d).path()));
  const z = await citesteZip(zip, LIMITE);
  expect(z.ok).toBe(true);
  if (!z.ok) return;
  expect(z.intrari.map((x) => x.nume)).toEqual(['cncvs2-stanga-jos-foaia-1.nc', 'cncvs2-stanga-jos-foaia-2.nc']);
  await expect(page.getByTestId('export-foi')).toBeVisible();
  // Nimic pentru Mașina: nici „Deschide în Mașina”.
  await expect(page.locator('[data-buton="in-masina"]')).toHaveCount(0);
  // Pe „Foaia activă”: nimic de tăiat, Exportă oprit, cu motivul.
  await page.locator('[data-foi="activa"]').click();
  await expect(exporta(page)).toBeDisabled();
  await expect(page.getByTestId('export-foaia-goala')).toHaveText('Foaia 3 n-are nimic de tăiat: alege „Toate foile” ca să exporți celelalte foi.');
});

test('M2, pe vectori: de pe o foaie activă goală, fereastra o spune și nu scrie un fișier gol (felia 28.9↑g-5)', async ({ page }) => {
  await treiFoiUltimaGoala(page);
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-format="dxf"]').click();
  await expect(page.getByTestId('vectori-foaia-goala')).toHaveText('Foaia activă n-are nicio formă, deci fișierul ar ieși gol. Treci pe foaia cu desenul și deschide din nou „Exportă”; „Toate foile” e doar pentru G-code.');
  await page.locator('[data-vectori="foaia"]').check();
  await expect(page.locator('[data-vectori="exporta"]')).toBeDisabled();
  // Formatul ținut minte: la redeschidere, tot vectorii, tot oprit.
  await page.locator('[data-vectori="inchide"]').click();
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.getByTestId('vectori-foaia-goala')).toBeVisible();
  await expect(page.locator('[data-vectori="exporta"]')).toBeDisabled();
  // Pe foaia cu desenul, vectorii se scriu.
  await page.locator('[data-vectori="inchide"]').click();
  await lista(page).locator('[data-foaie="f1"]').click();
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.getByTestId('vectori-foaia-goala')).toHaveCount(0);
  await expect(page.locator('[data-vectori="exporta"]')).toBeEnabled();
});

test('M2: „Trimite la mașină” de pe o foaie activă goală nu trimite altă foaie: butonul e „Exportă”, iar fereastra rămâne', async ({ page }) => {
  await treiFoiUltimaGoala(page);
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+k');
  const optiune = page.locator('[id="paleta-export.trimite"]');
  await expect(optiune).toBeEnabled();
  await optiune.click();
  await expect(page.locator('[data-foi="toate"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(exporta(page)).toHaveText('Exportă');
  const d = page.waitForEvent('download');
  await exporta(page).click();
  await d;
  await expect(page.getByTestId('export-foi')).toBeVisible();
  await expect(page.locator('[data-actiune="vedere.proiectare"]')).toHaveAttribute('aria-current', 'page');
});
