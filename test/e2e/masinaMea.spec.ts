/**
 * „Mașina mea” (ADR 0295, felia 28.9↑a): alegerile ferestrei exportului care sunt ale mașinii (postul, unitățile, originea,
 * Z0, Z-ul sigur și parcarea, supracursa cu bifa ei, `$$`-ul lipit) rămân la închiderea ferestrei și la reîncărcarea paginii,
 * ținute în browser (`cncvs2.masina`). Programul scris după reîncărcare are aceiași octeți ca cel de dinainte. Un text greșit
 * nu se ține; un text stricat în browser dă implicitele.
 */
import { readFileSync } from 'node:fs';
import { test, expect, type Download, type Page } from '@playwright/test';
import { adauga, deschideMeniulContului } from './ajutor-panza.ts';
import { alege, aleasa } from './ajutor-export.ts';
import { documentSalvat } from './ajutor-document.ts';

test.use({ locale: 'ro-RO' });

const text = async (d: Download): Promise<string> => readFileSync((await d.path())!, 'utf8');
const exporta = async (page: Page): Promise<string> => {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  return text(await d);
};
const deschide = (page: Page): Promise<void> => page.locator('[data-actiune="export.gcode"]').click();
const inchide = (page: Page): Promise<void> => page.locator('.dialog-export .butoane button', { hasText: /^Închide$/ }).click();
const tinuta = (page: Page): Promise<unknown> => page.evaluate(() => JSON.parse(localStorage.getItem('cncvs2.masina') ?? 'null'));

/** Valorile atelierului, așa cum le arată fereastra. */
async function arataAtelierul(page: Page): Promise<void> {
  await expect(page.locator('[data-camp="post"]')).toHaveValue('grblhal');
  await expect(aleasa(page.locator('[data-grup="unitati"]'), 'unitati')).toHaveValue('inch');
  await expect(page.locator('[data-camp="origine"]')).toHaveValue('centru');
  await expect(page.locator('[data-camp="z0"]')).toHaveValue('jos');
  await expect(page.locator('[data-camp="supracursa"]')).toHaveValue('0,3');
  await expect(page.locator('[data-camp="supracursa-prin-foaie"]')).not.toBeChecked();
  await expect(page.locator('[data-camp="z-sigur"]')).toHaveValue('12,5');
  await expect(aleasa(page.locator('[data-grup="aer"]'), 'parcare')).toHaveValue('punct');
  await expect(page.locator('[data-camp="parcare-x"]')).toHaveValue('-10');
  await expect(page.locator('[data-camp="parcare-y"]')).toHaveValue('250,5');
  await expect(page.locator('[data-camp="setari-masina"]')).toHaveValue('$110=3000.000\n$112=600.000');
}

test('alegerile mașinii rămân la închiderea ferestrei și la reîncărcare; programul, aceiași octeți', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await deschide(page);
  // Nota din „Mașina și fișierul” spune că alegerile se țin, pentru toate proiectele (ADR 0295, alegerea 5).
  await expect(page.locator('[data-fisa="masina"] [data-nota="masina-mea"]')).toHaveText(
    'Postul, unitățile, schimbarea frezei, originea, Z0, Z-ul sigur, parcarea, supracursa și setările $$ se țin pentru toate proiectele, în acest browser: fereastra pornește data viitoare cu ele; le găsești și în Setări › Mașina mea.',
  );
  // La prima deschidere, nimic ținut: fereastra de azi.
  await expect(page.locator('[data-camp="post"]')).toHaveValue('grbl-11');
  await expect(page.locator('[data-camp="origine"]')).toHaveValue('stanga-jos');
  await expect(page.locator('[data-camp="z-sigur"]')).toHaveValue('5');
  const azi = await exporta(page);
  expect(await tinuta(page), 'un export fără nicio schimbare nu ține nimic').toBeNull();

  // Mașina atelierului.
  await page.locator('[data-camp="post"]').selectOption('grblhal');
  await alege(page.locator('[data-grup="unitati"]'), 'unitati', 'inch');
  await page.locator('[data-camp="origine"]').selectOption('centru');
  await page.locator('[data-camp="z0"]').selectOption('jos');
  await page.locator('[data-camp="supracursa"]').fill('0,3');
  await page.locator('[data-camp="supracursa-prin-foaie"]').uncheck();
  await page.locator('[data-camp="z-sigur"]').fill('12,5');
  await alege(page.locator('[data-grup="aer"]'), 'parcare', 'punct');
  await page.locator('[data-camp="parcare-x"]').fill('-10');
  await page.locator('[data-camp="parcare-y"]').fill('250,5');
  await page.locator('[data-grup="setari"] summary').click();
  await page.locator('[data-camp="setari-masina"]').fill('$110=3000.000\n$112=600.000');
  const atelier = await exporta(page);
  expect(atelier).not.toBe(azi);
  expect(atelier).toMatch(/\bG20\b/);

  // Ținute în browser, cu versiunea.
  expect(await tinuta(page)).toEqual({
    v: 1, post: 'grblhal', unitati: 'inch', strategie: null, origine: 'centru', z0: 'jos',
    aer: { zSigur: '12,5', parcare: 'punct', x: '-10', y: '250,5' }, supracursa: '0,3', prinFoaie: false,
    setari: '$110=3000.000\n$112=600.000', drumScurt: true,
  });

  // Închisă și deschisă din nou.
  await inchide(page);
  await deschide(page);
  await page.locator('[data-grup="setari"] summary').click();
  await arataAtelierul(page);

  // Reîncărcată: proiectul și mașina rămân; programul are aceiași octeți.
  await inchide(page);
  await documentSalvat(page, 1);
  await page.reload();
  await deschide(page);
  await page.locator('[data-grup="setari"] summary').click();
  await arataAtelierul(page);
  expect(await exporta(page)).toBe(atelier);
  // Și `$$`-ul ținut ajunge la estimarea timpului: rezumatul spune că vitezele vin din setările lipite.
  await expect(page.getByTestId('export-rezumat').locator('[data-rezumat="masina"]')).toHaveAttribute('data-sursa', 'setari');
  await expect(page.getByTestId('export-rezumat').locator('[data-rezumat="masina"]')).toContainText('viteza maximă X 3.000');
});

test('un text greșit nu se ține: rămâne ultima valoare bună', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await deschide(page);
  await page.locator('[data-camp="z-sigur"]').fill('20');
  await page.locator('[data-camp="supracursa"]').fill('0,4');
  // Apoi greșite: fereastra le arată ca greșeli și oprește Exportă, ca azi.
  await page.locator('[data-camp="z-sigur"]').fill('0,5');
  await page.locator('[data-camp="supracursa"]').fill('3');
  await expect(page.locator('[data-camp="z-sigur"]')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('[data-camp="supracursa"]')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  const t = await tinuta(page) as { aer: { zSigur: string }; supracursa: string };
  expect(t.aer.zSigur).toBe('20');
  expect(t.supracursa).toBe('0,4');
  // Deschisă din nou: ultimele valori bune.
  await inchide(page);
  await deschide(page);
  await expect(page.locator('[data-camp="z-sigur"]')).toHaveValue('20');
  await expect(page.locator('[data-camp="supracursa"]')).toHaveValue('0,4');
  await expect(page.locator('[data-buton="exporta"]')).toBeEnabled();
});

test('un text stricat în browser dă implicitele; un post necunoscut, GRBL 1.1', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { localStorage.setItem('cncvs2.masina', '{"v":1,"post":'); });
  await page.reload();
  await adauga(page, 'dreptunghi');
  await deschide(page);
  await expect(page.locator('[data-camp="post"]')).toHaveValue('grbl-11');
  await expect(page.locator('[data-camp="z-sigur"]')).toHaveValue('5');
  await inchide(page);
  await documentSalvat(page, 1);
  // Un post scos din aplicație (sau al unei versiuni mai noi): GRBL 1.1; celelalte câmpuri bune rămân.
  await page.evaluate(() => {
    localStorage.setItem('cncvs2.masina', JSON.stringify({ v: 1, post: 'controler-viitor', origine: 'dreapta-sus', unitati: 'inch' }));
  });
  await page.reload();
  await deschide(page);
  await expect(page.locator('[data-camp="post"]')).toHaveValue('grbl-11');
  await expect(page.locator('[data-camp="origine"]')).toHaveValue('dreapta-sus');
  await expect(aleasa(page.locator('[data-grup="unitati"]'), 'unitati')).toHaveValue('inch');
});

test('două file ale aceluiași browser (felia 28.9↑e): o schimbare dintr-una se vede în cealaltă, iar cealaltă n-o mai acoperă', async ({ page, context }) => {
  /** Setări › Mașina mea, în fila dată. */
  const setari = async (p: Page) => {
    await p.bringToFront();
    await (await deschideMeniulContului(p)).locator('[data-meniu-cont="setari"]').click();
    const d = p.getByTestId('dialog-setari');
    await d.locator('[data-setari-sectiune="masina"]').click();
    return d.locator('[data-sectiune="masina"]');
  };
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  const a2 = await context.newPage();
  await a2.goto('/');
  // A doua filă a citit depozitul (Setări deschise o dată), cu implicitele.
  let s2 = await setari(a2);
  await expect(s2.locator('[data-setare="masina.z-sigur"]')).toHaveValue('5');
  await a2.keyboard.press('Escape');
  await page.bringToFront();
  await deschide(page);
  await page.locator('[data-camp="z-sigur"]').fill('20');
  await inchide(page);
  // Cealaltă filă vede Z-ul sigur nou, fără reîncărcare.
  s2 = await setari(a2);
  await expect(s2.locator('[data-setare="masina.z-sigur"]')).toHaveValue('20');
  // O schimbare a ei pe alt câmp nu-l întoarce pe cel scris de prima filă.
  await s2.locator('[data-setare="masina.origine"]').selectOption('centru');
  const t = await tinuta(a2) as { aer: { zSigur: string }; origine: string };
  expect(t.aer.zSigur).toBe('20');
  expect(t.origine).toBe('centru');
});

test('fereastra exportului deschisă urmează cealaltă filă (felia 28.9↑e-2): un câmp schimbat aici nu întoarce ce a scris cealaltă', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await deschide(page);
  const f = page.locator('.dialog-export');
  const rezultat = f.locator('[data-rezultat="fisiere"]');
  await expect(aleasa(f, 'parcare')).toHaveValue('nu');
  // A doua filă, cu Setări › Mașina mea deschise, cât fereastra primei e deschisă.
  const a2 = await context.newPage();
  await a2.goto('/');
  await (await deschideMeniulContului(a2)).locator('[data-meniu-cont="setari"]').click();
  const d = a2.getByTestId('dialog-setari');
  await d.locator('[data-setari-sectiune="masina"]').click();
  const s = d.locator('[data-sectiune="masina"]');
  // 1. Alegerile (originea, Z0, postul, unitățile): fereastra le arată, iar rezultatul de până acum devine vechi.
  await page.bringToFront();
  await exporta(page);
  await expect(rezultat).toBeVisible();
  await a2.bringToFront();
  await s.locator('[data-setare="masina.origine"]').selectOption('centru');
  await s.locator('[data-setare="masina.z0"]').selectOption('jos');
  await s.locator('[data-setare="masina.post"]').selectOption('grblhal');
  await s.locator('[data-setare="masina.unitati"]').selectOption('inch');
  await page.bringToFront();
  await expect(f.locator('[data-camp="origine"]')).toHaveValue('centru');
  await expect(f.locator('[data-camp="z0"]')).toHaveValue('jos');
  await expect(f.locator('[data-camp="post"]')).toHaveValue('grblhal');
  await expect(aleasa(f, 'unitati')).toHaveValue('inch');
  await expect(rezultat).toHaveCount(0);
  // 2. Parcarea, supracursa și `$$`-ul, la fel.
  await exporta(page);
  await expect(rezultat).toBeVisible();
  await a2.bringToFront();
  await s.locator('[data-setare="masina.parcare"]').selectOption('origine');
  await s.locator('[data-setare="masina.supracursa"]').fill('2');
  await s.locator('[data-setare="masina.supracursa"]').press('Enter');
  await s.locator('[data-setare="masina.setari"]').fill('$110=3000.000');
  await page.bringToFront();
  await expect(aleasa(f, 'parcare')).toHaveValue('origine');
  await expect(f.locator('[data-camp="supracursa"]')).toHaveValue('2');
  await expect(f.locator('[data-camp="setari-masina"]')).toHaveValue('$110=3000.000');
  await expect(rezultat).toHaveCount(0);
  // 2b. Doar bifa „și tăieturile cât foaia” (felia 28.9↑e-3): fereastra o arată, iar rezultatul devine vechi și de la ea.
  await expect(f.locator('[data-camp="supracursa-prin-foaie"]')).toBeChecked();
  await exporta(page);
  await expect(rezultat).toBeVisible();
  await a2.bringToFront();
  await s.locator('[data-setare="masina.prin-foaie"]').uncheck();
  await page.bringToFront();
  await expect(f.locator('[data-camp="supracursa-prin-foaie"]')).not.toBeChecked();
  await expect(rezultat).toHaveCount(0);
  // 3. Un alt câmp, schimbat aici: se scrie doar el, peste valorile de acum.
  await f.locator('[data-camp="z-sigur"]').fill('6');
  await expect.poll(() => tinuta(page)).toMatchObject({
    aer: { zSigur: '6', parcare: 'origine' }, origine: 'centru', z0: 'jos', post: 'grblhal', unitati: 'inch', supracursa: '2', prinFoaie: false,
    setari: '$110=3000.000',
  });
  // Programul scris din fereastră are valorile pe care le arată ea.
  expect(await exporta(page)).toMatch(/^\(origine centru, Z0 jos, /m);
});

test('nota „Mașina mea” spune „și în cont” doar când planul scrie în cont (capabilitatea cloud)', async ({ page }) => {
  const cu = async (capabilitati: readonly string[]): Promise<void> => {
    await page.evaluate((c) => {
      const acum = Date.now();
      localStorage.setItem('cncvs2.cont', JSON.stringify({
        uid: 'u1', email: 'ana@exemplu.ro', nume: 'Ana', drept: { plan: 'gratuit', capabilitati: c, pana: null, calculatLa: acum, zileOffline: 7 },
      }));
    }, capabilitati);
    await page.reload();
    await adauga(page, 'dreptunghi');
    await deschide(page);
  };
  const fara = ['desen', 'cam', 'export-gcode', 'export-vectori', 'masina'];
  await page.goto('/');
  await cu(fara);
  await expect(page.locator('[data-nota="masina-mea"]')).toContainText('în acest browser:');
  await expect(page.locator('[data-nota="masina-mea"]')).not.toContainText('în cont');
  await cu([...fara, 'cloud']);
  await expect(page.locator('[data-nota="masina-mea"]')).toContainText('în acest browser și în cont');
});

test('un câmp încă greșit al ferestrei (X-ul parcării gol) nu oprește ținerea altuia (Z-ul sigur)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await deschide(page);
  const f = page.locator('.dialog-export');
  await alege(f, 'parcare', 'punct');
  await f.locator('[data-camp="parcare-x"]').fill('15');
  await expect.poll(() => tinuta(page)).toMatchObject({ aer: { parcare: 'punct', x: '15' } });
  await f.locator('[data-camp="parcare-x"]').fill('');
  await f.locator('[data-camp="z-sigur"]').fill('8');
  // X-ul gol nu se ține (rămâne 15), dar Z-ul sigur scris după el, da.
  await expect.poll(() => tinuta(page)).toMatchObject({ aer: { zSigur: '8', parcare: 'punct', x: '15' } });
  await expect(f.locator('[data-camp="parcare-x"]')).toHaveValue('');
});
