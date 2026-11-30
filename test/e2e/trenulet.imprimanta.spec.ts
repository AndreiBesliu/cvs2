import { readFileSync } from 'node:fs';
import { test, expect, type FrameLocator, type Page } from '@playwright/test';
import { pachetTrenulet } from '../../scripts/construieste-trenulet.ts';
import { intraIn3D } from './ajutor-atelier.ts';
import { biblioteca, pagina } from './ajutor-biblioteca.ts';
import { faraEroriInJurnal } from './ajutor-jurnal.ts';

/**
 * Piesele din lista de printat a lui Easy 3Draw la imprimanta lui cvs2 (ADR 0342, răspunsurile 3B și 4, „din ambele locuri”;
 * felia 3.Cu-3), în aplicația construită, cu pachetul construit aici din sursele lui:
 * - „Trimite la imprimantă”, sub lista de printat (doar în cvs2, cu permisiunea `imprimanta`; oprit cât lista e goală): cvs2
 *   trece în fereastra Imprimanta, cu „Din Easy 3Draw” deschis pe piese (cărămida are consolă: STL; steaua e în trepte);
 * - „Din Easy 3Draw…”, lângă „Din desen…” în fereastra Imprimanta: cu Easy 3Draw deschis, îi cere lista fără să-l arate; cu
 *   lista goală, arată Easy 3Draw, în 3D, la lista de printat (pe o fereastră scundă, unde lista e sub margine); închis, îl
 *   pornește și îi cere lista; neinstalat, îi deschide pagina din bibliotecă.
 * Versiunea pachetului o ia din `extensie.json` (o probă nu ține scrisă versiunea unei extensii).
 */
test.use({ locale: 'ro-RO' });

const VERSIUNE = (JSON.parse(readFileSync('extensii/trenulet/extensie.json', 'utf8')) as { versiune: string }).versiune;
const ZIP = { name: `trenulet-${VERSIUNE}.zip`, mimeType: 'application/zip', buffer: Buffer.from(pachetTrenulet().octeti) };
const cadru = (page: Page): FrameLocator => page.frameLocator('iframe.cadru-extensie');

async function instaleaza(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await expect(page.getByTestId('extensii-permisiuni')).toContainText('Piesele la imprimantă');
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
}

async function deschide(page: Page): Promise<void> {
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="trenulet"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 20_000 });
  await expect(cadru(page).locator('#stare')).not.toHaveText('—');
  await intraIn3D(cadru(page));
}

/** Steaua (în trepte) în lista de printat, de `n` ori. */
async function adaugaSteaua(c: FrameLocator, n: number): Promise<void> {
  await c.locator('#at-cauta').fill('stea');
  await c.locator('#at-galerie [data-piesa="stea"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Stea cu 5 colțuri Ø70');
  await c.locator('#at-bucati').fill(String(n));
  await c.locator('#at-adauga').click();
}

const dialog = (page: Page) => page.getByTestId('imprimanta-felie');
const randuri = (page: Page) => page.getByTestId('imprimanta-e3d').locator('li');

test('„Trimite la imprimantă” din lista de printat: fereastra Imprimanta, cu „Din Easy 3Draw” pe piese', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  const c = cadru(page);
  const buton = c.locator('#at-la-imprimanta');
  await expect(buton).toBeVisible();
  await expect(buton).toHaveText('Trimite la imprimantă');
  await expect(buton).toBeDisabled();
  // cărămida de la pornire (are consolă: acoperișul cavității), apoi steaua, de două ori
  await c.locator('#at-adauga').click();
  await adaugaSteaua(c, 2);
  await expect(c.locator('#at-lista tr[data-id]')).toHaveCount(2);
  await expect(buton).toBeEnabled();
  await buton.click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByTestId('spatiu-extensie')).toBeHidden();
  await expect(dialog(page).locator('h3')).toHaveText('Din Easy 3Draw');
  await expect(page.getByTestId('imprimanta-e3d').locator('legend')).toHaveText('Piesele trimise din Easy 3Draw');
  await expect(randuri(page)).toHaveCount(2);
  await expect(randuri(page).nth(0)).toHaveAttribute('data-e3d', 'consola');
  await expect(randuri(page).nth(0)).toContainText('Cărămidă 2×4');
  await expect(randuri(page).nth(0)).toContainText('o bucată');
  // pe hârtie: cărămida are 9,6 mm, cu placa de sus de 1,0, deci acoperișul cavității e la 8,6; primul lui strat, [8,6; 8,8]
  await expect(randuri(page).nth(0)).toContainText('o consolă la 8,7 mm');
  await expect(randuri(page).nth(0).locator('[data-imprimanta="e3d-stl"]')).toBeVisible();
  await expect(randuri(page).nth(1)).toHaveAttribute('data-e3d', 'bun');
  await expect(randuri(page).nth(1)).toContainText('Stea cu 5 colțuri Ø70');
  await expect(randuri(page).nth(1)).toContainText('2 bucăți');
  await expect(dialog(page)).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await faraEroriInJurnal(page);
});

test('„Din Easy 3Draw…” cu Easy 3Draw deschis: îi cere lista, fără să-l arate', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  await adaugaSteaua(cadru(page), 1);
  await page.locator('[data-actiune="vedere.imprimanta"]').click();
  const buton = page.locator('[data-imprimanta="din-e3d"]');
  await expect(buton).toHaveText('Din Easy 3Draw…');
  await buton.click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByTestId('spatiu-extensie')).toBeHidden();
  await expect(randuri(page)).toHaveCount(1);
  await expect(randuri(page).nth(0)).toContainText('Stea cu 5 colțuri Ø70');
  await faraEroriInJurnal(page);
});

test('„Din Easy 3Draw…” cu lista goală: arată Easy 3Draw, în 3D, cu lista de printat la vedere', async ({ page }) => {
  // o fereastră scundă: în 3D, sus pe pagină, lista de printat e sub margine (condiția, spusă mai jos)
  await page.setViewportSize({ width: 1280, height: 560 });
  await instaleaza(page);
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#at-lista tr[data-id]')).toHaveCount(0);
  await c.locator('body').evaluate(() => { window.scrollTo(0, 0); });
  await expect(c.locator('#at-sectiune-lista'), 'în 3D, sus, lista e sub margine').not.toBeInViewport();
  // înapoi la planul 2D, unde lista nu se vede deloc
  await c.locator('[data-mod="2d"]').first().click();
  await expect(c.locator('#at-sectiune-lista'), 'în 2D, lista nu se vede').not.toBeInViewport();
  await page.locator('[data-actiune="vedere.imprimanta"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toBeHidden();
  await page.locator('[data-imprimanta="din-e3d"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toBeVisible();
  await expect(c.locator('[data-mod="3d"]').first()).toHaveAttribute('aria-pressed', 'true');
  await expect(c.locator('#at-sectiune-lista')).toBeInViewport();
  await expect(dialog(page)).toHaveCount(0);
  await faraEroriInJurnal(page);
});

test('„Din Easy 3Draw…” cu Easy 3Draw închis: îl pornește și îi cere lista ținută', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  await adaugaSteaua(cadru(page), 3);
  // lista se ține (salvarea amânată se face la închidere)
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveCount(0);
  await page.locator('[data-actiune="vedere.imprimanta"]').click();
  await page.locator('[data-imprimanta="din-e3d"]').click();
  await expect(dialog(page)).toBeVisible({ timeout: 30_000 });
  await expect(randuri(page)).toHaveCount(1);
  await expect(randuri(page).nth(0)).toContainText('3 bucăți');
  await expect(page.getByTestId('spatiu-extensie')).toBeHidden();
  await faraEroriInJurnal(page);
});

test('„Din Easy 3Draw…” fără Easy 3Draw instalat: pagina lui din bibliotecă', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-actiune="vedere.imprimanta"]').click();
  await page.locator('[data-imprimanta="din-e3d"]').click();
  await expect(pagina(page)).toHaveAttribute('data-id', 'trenulet');
  await expect(pagina(page).locator('h3').first()).toHaveText('Easy 3Draw');
  await expect(biblioteca(page).getByTestId('extensii-link')).toHaveCount(0);
  await expect(dialog(page)).toHaveCount(0);
  await faraEroriInJurnal(page);
});
