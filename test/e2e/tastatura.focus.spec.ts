/**
 * Felia 28.1↑v (felia 11 din auditul din 21.12, `docs/linii/audit-21-12.md`): tastatura, focusul și pânza. Fiecare caz a
 * fost reprodus întâi pe `main`:
 * - câmpul poziției exacte a unui ghidaj aplică valoarea și la ieșirea din câmp (nu doar la Enter); Escape o aruncă;
 * - Escape închide dialogul importului fără să ajungă la desen (unealta și selecția rămân);
 * - focusul se întoarce pe butonul care a deschis o fereastră (exportul, contul), nu cade pe pagină;
 * - meniul unei foi primește focusul la deschidere; Escape îl închide și întoarce focusul pe ⋯; întrebarea „Șterge foaia”
 *   ia focusul (pe „Renunță”), iar Escape o închide;
 * - pânza își reface mărimea când densitatea de pixeli se schimbă (fereastra mutată pe alt monitor), nu doar mărimea CSS;
 * - modul urechilor uită Spațiul când fereastra pierde focusul (Alt+Tab cu Spațiul ținut), ca pânza.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO', viewport: { width: 1400, height: 950 } });

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function centruRigla(page: Page, id: 'rigla-sus' | 'rigla-stanga'): Promise<{ x: number; y: number }> {
  const b = await page.getByTestId(id).boundingBox();
  if (!b) throw new Error(`${id} n-are cutie`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

test('câmpul ghidajului aplică valoarea la ieșirea din câmp; Escape o aruncă', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('rigla-stanga')).toBeVisible();
  const stanga = await centruRigla(page, 'rigla-stanga');
  await page.mouse.move(stanga.x, stanga.y);
  await page.mouse.down();
  await page.mouse.move(stanga.x + 150, stanga.y, { steps: 6 });
  await page.mouse.move(stanga.x + 300, stanga.y, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId('rigle')).toHaveAttribute('data-ghidaje', '1');
  const ghidaj = page.locator('[data-ghidaj]');
  const deschide = async (): Promise<void> => {
    const b = await ghidaj.boundingBox();
    if (!b) throw new Error('ghidajul n-are cutie');
    await page.mouse.dblclick(b.x + b.width / 2, b.y + b.height * 0.6);
  };
  await deschide();
  const camp = page.getByTestId('ghidaj-camp');
  await camp.fill('123,5');
  // Ieșirea din câmp (un clic pe lista vectorilor) aplică valoarea, ca orice câmp al aplicației.
  await camp.evaluate((e) => { (e as HTMLInputElement).blur(); });
  await expect(camp).toHaveCount(0);
  await expect(ghidaj).toHaveAttribute('data-poz', '123.5');
  // Escape aruncă ce s-a scris; Enter aplică o singură dată (un pas de anulare).
  // Dublul clic poate muta ghidajul cu o fracțiune de pixel (clicul îl prinde sub cursor), deci se compară cu poziția de după deschidere.
  await deschide();
  const inainte = await ghidaj.getAttribute('data-poz');
  await camp.fill('77');
  await camp.press('Escape');
  await expect(camp).toHaveCount(0);
  await expect(ghidaj).toHaveAttribute('data-poz', inainte ?? '');
  await deschide();
  const inainte2 = await ghidaj.getAttribute('data-poz');
  await camp.fill('140');
  await camp.press('Enter');
  await expect(ghidaj).toHaveAttribute('data-poz', '140');
  await page.keyboard.press('Control+z');
  await expect(ghidaj).toHaveAttribute('data-poz', inainte2 ?? '');
});

test('Escape închide dialogul importului fără să atingă unealta și selecția', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await randuri(page).first().click();
  await page.locator('[data-unealta="transformare"]').click();
  await expect(page.locator('[data-unealta="transformare"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/placi/placa-02/logo-80mm.svg');
  const dialog = page.locator('[role="dialog"]');
  await expect(dialog).toBeVisible();
  // Și cu focusul căzut pe pagină.
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('[data-unealta="transformare"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('selectie')).toContainText('dreptunghi 100,00 × 60,00');
});

test('focusul se întoarce pe butonul care a deschis fereastra: exportul și contul', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  const exporta = page.locator('.insula.bara [data-actiune="export.gcode"]').first();
  await exporta.focus();
  await page.keyboard.press('Enter');
  const fereastra = page.locator('.dialog-export');
  await expect(fereastra).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(fereastra).toHaveCount(0);
  await expect(exporta).toBeFocused();
  // Contul: din meniul contului, „Intră în cont”; după Escape, focusul e pe butonul Cont.
  const cont = page.locator('[data-editare="cont"]');
  await cont.click();
  await page.getByTestId('meniu-cont').locator('[data-meniu-cont="intra"]').click();
  const dialogCont = page.getByTestId('dialog-cont');
  await expect(dialogCont).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialogCont).toHaveCount(0);
  await expect(cont).toBeFocused();
});

test('meniul foii ia focusul, Escape îl închide și întoarce focusul; întrebarea „Șterge foaia” ia focusul', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
  const buton = page.locator('[data-foaie-meniu]').first();
  await expect(page.locator('[data-foaie-meniu]')).toHaveCount(2);
  const meniu = page.locator('.meniu-foaie');
  await buton.click();
  await expect(meniu).toBeVisible();
  await expect(meniu.locator('[role="menuitem"]').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(meniu).toHaveCount(0);
  await expect(buton).toBeFocused();
  // Întrebarea: focusul pe „Renunță”; Escape închide meniul și întoarce focusul pe ⋯, fără să șteargă foaia.
  await buton.click();
  await meniu.locator('[data-meniu-foaie-articol="foaie.sterge"]').focus();
  await page.keyboard.press('Enter');
  await expect(meniu.locator('.meniu-foaie-intrebare')).toBeVisible();
  await expect(meniu.locator('[data-meniu-foaie-articol="sterge-nu"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(meniu).toHaveCount(0);
  await expect(buton).toBeFocused();
  await expect(page.locator('[data-foaie-meniu]')).toHaveCount(2);
  // Rândul foii de pe pânză: aceeași întrebare, cu focusul pe „Renunță”; Escape renunță și întoarce focusul pe ștergere.
  const rand = page.locator('[data-controale-foaie="f1"]');
  const sterge = rand.locator('[data-meniu-foaie-articol="foaie.sterge"]');
  await sterge.focus();
  await page.keyboard.press('Enter');
  await expect(rand.locator('.controale-foaie-intrebare')).toBeVisible();
  await expect(rand.locator('[data-meniu-foaie-articol="sterge-nu"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(rand.locator('.controale-foaie-intrebare')).toHaveCount(0);
  await expect(sterge).toBeFocused();
  await expect(page.locator('[data-foaie-meniu]')).toHaveCount(2);
});

test('pânza își reface mărimea când densitatea de pixeli se schimbă', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  const masura = () => page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('[data-testid="panza"]');
    return c ? { w: c.width, cw: c.clientWidth, dpr: window.devicePixelRatio } : null;
  });
  await expect.poll(async () => (await masura())?.w).toBe((await masura())?.cw);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 2, mobile: false });
  await expect.poll(() => page.evaluate(() => window.devicePixelRatio)).toBe(2);
  // Emularea din DevTools schimbă densitatea fără niciun eveniment (nici al interogării, nici `resize`); la mutarea pe alt
  // monitor, browserul le trimite. Proba trimite ea `resize`, cum ar face fereastra.
  await page.evaluate(() => { window.dispatchEvent(new Event('resize')); });
  await expect.poll(async () => { const m = await masura(); return m ? m.w / m.cw : 0; }).toBe(2);
});

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const PIESA = {
  schema: 10, rev: 1,
  piese: [{
    id: 'p',
    radacina: { tip: 'element', id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: I },
    operatii: [{
      id: 'o1', tip: 'profil', noduri: ['r'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
      adancime: 18, pas: 6, urechi: { numar: 2, latime: 6, grosime: 2 }, rampa: null, intrari: null, colturi: null,
    }],
  }],
  foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 250, grosime: 18 }, instante: [{ id: 'e1', piesa: 'p', x: 20, y: 20, rotire: 0 }] }],
};

test('modul urechilor uită Spațiul când fereastra pierde focusul', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.evaluate(async (d) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok, eroare) => {
      const tx = db.transaction('versiuni', 'readwrite');
      tx.objectStore('versiuni').put(JSON.stringify(d), ['proiect', d.rev]);
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, PIESA);
  await page.reload();
  await expect(randuri(page)).toHaveCount(1);
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-urechi="p/o1"]');
  await rand.locator('[data-camp="urechi-alese"]').check();
  await rand.locator('[data-buton="urechi-alege"]').click();
  const mod = page.getByTestId('mod-urechi');
  await expect(mod.getByRole('toolbar')).toBeVisible();
  // Spațiul ținut, apoi fereastra pierde focusul (Alt+Tab): ridicarea tastei ajunge în altă fereastră, deci nu vine.
  await page.keyboard.down(' ');
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')); });
  const b = await mod.locator('path.urechi-contur').first().boundingBox();
  if (!b) throw new Error('conturul nu se vede');
  await page.mouse.click(b.x + 1, b.y + b.height / 2);
  await expect(mod.locator('circle.ureche-aleasa')).toHaveCount(1);
  // La fel când fila trece în fundal (alt tab, fereastra micșorată).
  await page.keyboard.down(' ');
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
  await page.mouse.click(b.x + b.width - 1, b.y + b.height / 2);
  await expect(mod.locator('circle.ureche-aleasa')).toHaveCount(2);
});
