/**
 * Feliile pe Z în cartonașul „Laser” (ADR 0390 §5, felia 17.D↑d-2): relieful de 64 × 32 mm al probelor (stânga albă, dreapta
 * neagră, 5 mm, celula de 1 mm), cu rolul „Relief 3D”. Vârful e la fața plăcii, deci jumătatea din dreapta e adâncă de 5 mm, iar
 * cea din stânga de 0: cu pasul 1, cinci felii, fiecare cât jumătatea din dreapta (32 × 32, ± o celulă), pe straturile `FELIA-01`…
 * `FELIA-05`; cu pasul 0,5, zece (româna: „10 felii”, „50 de felii”). Peste 27 de felii, arhiva; pasul greșit oprește „Exportă”. Fără relief, nimic din toate astea.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { importaRelief, rolRelief3d } from './ajutor-relief.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const fisa = (page: Page) => page.locator('[data-fisa-laser]');
const felii = (page: Page) => fisa(page).locator('[data-laser-felii]');
const stare = (page: Page) => felii(page).locator('[data-laser-felii-stare]');
const pas = (page: Page) => felii(page).locator('[data-laser-felii-pas]');

async function deschideLaser(page: Page): Promise<void> {
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-format="laser"]').click();
  await expect(fisa(page).locator('[data-laser-profil]')).toBeVisible();
}

/** Grupurile SVG-ului, cu cutia punctelor fiecăruia (din atributele `d`, perechi x y). */
function grupuri(svg: string): Map<string, { w: number; h: number; cai: number }> {
  const r = new Map<string, { w: number; h: number; cai: number }>();
  for (const m of svg.matchAll(/<g id="([^"]+)"[^>]*>([\s\S]*?)<\/g>/g)) {
    const xs: number[] = [], ys: number[] = [];
    let cai = 0;
    for (const d of m[2]!.matchAll(/ d="([^"]+)"/g)) {
      cai++;
      const n = [...d[1]!.matchAll(/-?\d+(?:\.\d+)?/g)].map((x) => Number(x[0]));
      for (let i = 0; i + 1 < n.length; i += 2) { xs.push(n[i]!); ys.push(n[i + 1]!); }
    }
    r.set(m[1]!, { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), cai });
  }
  return r;
}

test('Laser cu un relief: pasul, câte felii ies, straturile FELIA-NN în SVG, arhiva peste 27, pasul greșit', async ({ page }) => {
  // Relieful, rolul, fereastra și calculul feliilor în workerul CAM: ca proba degroșării, se lungește sub încărcare.
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await rolRelief3d(page);
  await deschideLaser(page);
  await expect(felii(page)).toBeVisible();
  await expect(pas(page)).toHaveValue('0.5');
  await expect(stare(page)).toHaveText('Ies 10 felii.', { timeout: 30_000 });
  await expect(page.locator('[data-laser="exporta"]')).toBeEnabled();

  await pas(page).fill('1');
  await expect(stare(page)).toHaveText('Ies 5 felii.', { timeout: 30_000 });
  const d = page.waitForEvent('download');
  await page.locator('[data-laser="exporta"]').click();
  const f = await d;
  expect(f.suggestedFilename()).toBe('cncvs2-laser-foaia-1.svg');
  const g = grupuri(await readFile((await f.path())!, 'utf8'));
  expect([...g.keys()]).toEqual(['FELIA-01', 'FELIA-02', 'FELIA-03', 'FELIA-04', 'FELIA-05']);
  for (const [nume, c] of g) {
    expect(c.cai, nume).toBe(1);
    expect(Math.abs(c.w - 32), `${nume}: lățimea ${c.w}`).toBeLessThanOrEqual(1);
    expect(Math.abs(c.h - 32), `${nume}: înălțimea ${c.h}`).toBeLessThanOrEqual(1);
  }
  await expect(page.getByTestId('stare-laser')).toContainText('straturi: 5');

  // Pasul 0,1: 50 de felii nu încap într-un fișier, deci vine arhiva.
  await pas(page).fill('0.1');
  await expect(stare(page)).toHaveText('Ies 50 de felii.', { timeout: 30_000 });
  await expect(felii(page).locator('[data-laser-felii-arhiva]')).toContainText('Peste 27 de felii');
  const z = page.waitForEvent('download');
  await page.locator('[data-laser="exporta"]').click();
  expect((await z).suggestedFilename()).toBe('cncvs2-laser-foaia-1.zip');
  await expect(page.getByTestId('stare-laser')).toContainText('câte un fișier pe strat (entități: 50, straturi: 50)');

  // Pasul greșit: spus în cartonaș, cu „Exportă” oprit.
  await pas(page).fill('0');
  await expect(stare(page)).toHaveText('Pasul trebuie să fie între 0,05 și 10 mm.');
  await expect(page.locator('[data-laser="exporta"]')).toBeDisabled();
});

test('Laser cu un Personalizat care ia o culoare a listei: nota arhivei la culorile rămase (26), nu la 27', async ({ page }) => {
  // Recenzia 47662658644: GRAVAREA cu prima culoare a listei feliilor lasă 26; a 27-a felie ar lua culoarea primei.
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await rolRelief3d(page);
  await deschideLaser(page);
  await fisa(page).locator('[data-laser-profil]').selectOption('personalizat');
  await fisa(page).locator('input[data-laser-culoare="GRAVARE"]').fill('#00e000');
  // 5 mm cu pasul 0,185: 27 de felii ((27 − ½) · 0,185 = 4,90 ≤ 5 < (28 − ½) · 0,185).
  await pas(page).fill('0.185');
  await expect(stare(page)).toHaveText('Ies 27 de felii.', { timeout: 30_000 });
  await expect(felii(page).locator('[data-laser-felii-arhiva]')).toContainText('Peste 26 de felii');
  const z = page.waitForEvent('download');
  await page.locator('[data-laser="exporta"]').click();
  expect((await z).suggestedFilename()).toBe('cncvs2-laser-foaia-1.zip');
  // LightBurn (culorile convenției, niciuna din listă): toate 27 încap într-un fișier.
  await fisa(page).locator('[data-laser-profil]').selectOption('lightburn');
  await expect(stare(page)).toHaveText('Ies 27 de felii.');
  await expect(felii(page).locator('[data-laser-felii-arhiva]')).toHaveCount(0);
  const f = page.waitForEvent('download');
  await page.locator('[data-laser="exporta"]').click();
  expect((await f).suggestedFilename()).toBe('cncvs2-laser-foaia-1.svg');
});

test('Laser fără relief: nicio secțiune a feliilor', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await deschideLaser(page);
  await expect(fisa(page).locator('[data-laser-strat]')).toHaveCount(3);
  await expect(felii(page)).toHaveCount(0);
});

test('Laser cu un relief, pe telefon, cu fontul lat: secțiunea feliilor încape în lățime', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  // Relieful și rolul pe ecranul mare (pe telefon, panoul de proprietăți nu stă deschis), apoi fereastra exportului pe 390 px.
  await importaRelief(page);
  await rolRelief3d(page);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  await deschideLaser(page);
  await pas(page).fill('0.1');
  await expect(felii(page).locator('[data-laser-felii-arhiva]')).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const sel of ['[data-laser-felii]', '[data-laser-felii-pas]', '[data-laser-felii-stare]', '[data-laser-felii-arhiva]']) {
    const b = await fisa(page).locator(sel).boundingBox();
    expect(b, sel).not.toBeNull();
    expect(b!.x + b!.width, sel).toBeLessThanOrEqual(390);
  }
});
