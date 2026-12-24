/**
 * Felia 28.1↑v (felia 11 din auditul din 21.12, `docs/linii/audit-21-12.md`): tastatura, focusul și pânza. Fiecare caz a
 * fost reprodus întâi pe `main`:
 * - câmpul poziției exacte a unui ghidaj aplică valoarea și la ieșirea din câmp (nu doar la Enter); Escape o aruncă;
 * - Escape închide dialogul importului fără să ajungă la desen (unealta și selecția rămân);
 * - focusul se întoarce pe butonul care a deschis o fereastră din tastatură (exportul, contul), nu cade pe pagină; o
 *   fereastră deschisă cu mausul lasă focusul pe pagină, deci R și săgețile merg, iar Spațiul n-o redeschide (28.1↑v-3);
 * - meniul unei foi primește focusul la deschidere; Escape îl închide și întoarce focusul pe ⋯; întrebarea „Șterge foaia”
 *   ia focusul (pe „Renunță”), iar Escape o închide;
 * - pânza își reface mărimea când densitatea de pixeli se schimbă (fereastra mutată pe alt monitor), nu doar mărimea CSS;
 * - modul urechilor uită Spațiul când fereastra pierde focusul (Alt+Tab cu Spațiul ținut), ca pânza.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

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
  // Ieșirea din câmp (Tab) aplică valoarea, ca orice câmp al aplicației.
  await camp.press('Tab');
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
  // Un clic pe pânză (care nu ia focusul) aplică și el valoarea.
  await deschide();
  await camp.fill('150');
  const panza = await page.getByTestId('panza').boundingBox();
  if (!panza) throw new Error('pânza n-are cutie');
  await page.mouse.click(panza.x + panza.width * 0.6, panza.y + panza.height * 0.7);
  await expect(camp).toHaveCount(0);
  await expect(ghidaj).toHaveAttribute('data-poz', '150');
});

test('câmpul ghidajului deschis și părăsit fără nicio schimbare nu mută un ghidaj tras', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('rigla-stanga')).toBeVisible();
  const stanga = await centruRigla(page, 'rigla-stanga');
  // Un ghidaj tras la o poziție care nu e rotundă la 0,001 mm.
  await page.mouse.move(stanga.x, stanga.y);
  await page.mouse.down();
  await page.mouse.move(stanga.x + 137.3, stanga.y, { steps: 5 });
  await page.mouse.move(stanga.x + 271.7, stanga.y, { steps: 7 });
  await page.mouse.up();
  const ghidaj = page.locator('[data-ghidaj]');
  await expect(ghidaj).toHaveCount(1);
  const b = await ghidaj.boundingBox();
  if (!b) throw new Error('ghidajul n-are cutie');
  await page.mouse.dblclick(b.x + b.width / 2, b.y + b.height * 0.6);
  const camp = page.getByTestId('ghidaj-camp');
  await expect(camp).toBeVisible();
  const inainte = await ghidaj.getAttribute('data-poz');
  expect(inainte).toMatch(/\.\d{4,}/);
  await camp.press('Tab');
  await expect(camp).toHaveCount(0);
  await expect(ghidaj).toHaveAttribute('data-poz', inainte ?? '');
  await page.mouse.dblclick(b.x + b.width / 2, b.y + b.height * 0.6);
  await expect(camp).toBeVisible();
  await camp.press('Enter');
  await expect(camp).toHaveCount(0);
  await expect(ghidaj).toHaveAttribute('data-poz', inainte ?? '');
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

test('focusul se întoarce pe butonul care a deschis fereastra din tastatură: exportul și contul', async ({ page }) => {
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
  // Contul, din tastatură: Enter pe Cont, apoi „Intră în cont”; după Escape, focusul e pe butonul Cont.
  const cont = page.locator('[data-editare="cont"]');
  await cont.focus();
  await page.keyboard.press('Enter');
  const intra = page.getByTestId('meniu-cont').locator('[data-meniu-cont="intra"]');
  await intra.focus();
  await page.keyboard.press('Enter');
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
  // Felia 28.1↑v-3. În meniul din listă, „Renunță” duce focusul înapoi pe „Șterge foaia”, ca rândul de pe pânză.
  await buton.click();
  await meniu.locator('[data-meniu-foaie-articol="foaie.sterge"]').focus();
  await page.keyboard.press('Enter');
  await meniu.locator('[data-meniu-foaie-articol="sterge-nu"]').press('Enter');
  await expect(meniu.locator('[data-meniu-foaie-articol="foaie.sterge"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(meniu).toHaveCount(0);
  // Deschis cu clic dreapta pe numele foii: Escape întoarce focusul pe rândul apăsat, nu pe ⋯.
  const nume = page.getByTestId('lista-vectori').locator('[data-foaie="f1"] [data-nod="foaie"]');
  await nume.click({ button: 'right' });
  await expect(meniu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(meniu).toHaveCount(0);
  await expect(nume).toBeFocused();
});

test('trecerea de la întrebarea unei foi la a alteia nu fură focusul de pe „Renunță”', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
  await expect(page.locator('[data-foaie="f2"]')).toHaveAttribute('data-activa', 'da');
  await adauga(page, 'dreptunghi');
  const comutator = page.locator('[data-actiune="vedere.toate-foile"]');
  await comutator.click();
  await comutator.click();
  await expect(comutator).toHaveAttribute('aria-pressed', 'true');
  // Foaia 1 (vecină): mausul pe ea, apoi „Șterge foaia” din rândul ei; apoi „Șterge foaia” din rândul foii 2 (activă).
  const peFoaie = (await ecran(page, await vedere(page)))(-250, 100);
  await page.mouse.move(peFoaie.x, peFoaie.y);
  const r1 = page.locator('[data-controale-foaie="f1"]');
  const r2 = page.locator('[data-controale-foaie="f2"]');
  await r1.locator('[data-meniu-foaie-articol="foaie.sterge"]').click();
  await expect(r1.locator('[data-meniu-foaie-articol="sterge-nu"]')).toBeFocused();
  await r2.locator('[data-meniu-foaie-articol="foaie.sterge"]').click();
  await expect(r2.locator('.controale-foaie-intrebare')).toBeVisible();
  await expect(r2.locator('[data-meniu-foaie-articol="sterge-nu"]')).toBeFocused();
});

test('Clasicul: meniul unei file de foaie, deschis cu clic dreapta, întoarce la Escape focusul pe filă și din meniu', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('cncvs2.aranjament', '{"v":1,"aranjament":"clasic","densitate":"normala"}'); });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  const fila = page.locator('[data-fila-foaie]').first();
  await fila.click({ button: 'right' });
  const meniu = page.locator('.meniu-foaie');
  await expect(meniu).toBeVisible();
  // Cu focusul intrat în meniu (Tab), Escape îl închide și întoarce focusul pe filă, nu pe pagină.
  await meniu.locator('[role="menuitem"]').first().focus();
  await page.keyboard.press('Escape');
  await expect(meniu).toHaveCount(0);
  await expect(fila).toBeFocused();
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

/** După o fereastră deschisă cu mausul și închisă: focusul e pe pagină, R alege dreptunghiul, Spațiul nu redeschide nimic. */
async function tastaturaPePagina(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  await expect(page.locator('[aria-modal="true"]')).toHaveCount(0);
  await page.keyboard.press('r');
  await expect(page.locator('[data-unealta="dreptunghi"]')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('v');
  await expect(page.locator('[data-unealta="selectie"]')).toHaveAttribute('aria-pressed', 'true');
}

test('o fereastră deschisă cu mausul lasă, la închidere, tastatura desenului pe pagină: Exportă, Importă, contul', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  // O tastă apăsată cu focusul pe un buton îl ține; clicul de după (pe Exportă) îl uită, deci nu primește focusul înapoi.
  await page.locator('[data-unealta="selectie"]').focus();
  await page.keyboard.press('F2');
  // Exportă, cu un clic; închisă cu Escape, apoi cu „Închide”.
  const exporta = page.locator('.insula.bara [data-actiune="export.gcode"]').first();
  await exporta.click();
  await expect(page.locator('.dialog-export')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.dialog-export')).toHaveCount(0);
  await tastaturaPePagina(page);
  // Săgeata mută piesa aleasă.
  await randuri(page).first().click();
  await exporta.click();
  await page.getByRole('button', { name: 'Închide' }).click();
  await expect(page.locator('.dialog-export')).toHaveCount(0);
  const inainte = await randuri(page).first().textContent();
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await page.keyboard.press('ArrowRight');
  await expect(randuri(page).first()).not.toHaveText(inainte ?? '');
  // Importă, cu un clic: alegerea fișierului, dialogul, Escape; Spațiul nu cere din nou fișierul.
  const alegere = page.waitForEvent('filechooser');
  await page.locator('.insula.bara [data-actiune="import.svg"]').first().click();
  await (await alegere).setFiles('test/placi/placa-02/logo-80mm.svg');
  await expect(page.getByTestId('import-marime')).toBeVisible();
  let cerut = false;
  page.on('filechooser', () => { cerut = true; });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('import-marime')).toHaveCount(0);
  await tastaturaPePagina(page);
  expect(cerut).toBe(false);
  // Contul, cu mausul (felia 28.1↑v-4): fereastra contului, deschisă din meniul lui, lasă la închidere tastele desenului pe
  // pagină; Spațiul nu redeschide meniul contului.
  await page.locator('[data-editare="cont"]').click();
  await page.getByTestId('meniu-cont').locator('[data-meniu-cont="intra"]').click();
  await expect(page.getByTestId('dialog-cont')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-cont')).toHaveCount(0);
  await expect(page.getByTestId('meniu-cont')).toHaveCount(0);
  await tastaturaPePagina(page);
  await expect(page.getByTestId('meniu-cont')).toHaveCount(0);
});

test('Clasicul: după un rând ales cu mausul („Fișier” → „Exportă…”), focusul nu rămâne pe titlul meniului', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('cncvs2.aranjament', '{"v":1,"aranjament":"clasic","densitate":"normala"}'); });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await page.locator('[data-loc="meniuri"] [data-meniu="clasic.meniu.fisier"]').click();
  await page.locator('.meniu-clasic [data-actiune="export.gcode"]').click();
  await expect(page.locator('.dialog-export')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.dialog-export')).toHaveCount(0);
  await tastaturaPePagina(page);
});

test('o fereastră deschisă din tastatură întoarce focusul și după un clic pe un text din ea (felia 28.1↑v-5)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  // „Importă” are focusul; paleta, „raportul”, Enter: fereastra raportului.
  const importa = page.locator('.insula.bara [data-actiune="import.svg"]').first();
  await importa.focus();
  await page.keyboard.press('Control+k');
  await page.getByRole('dialog', { name: 'Paleta de comenzi' }).getByRole('combobox').fill('raportul');
  await page.keyboard.press('Enter');
  const raport = page.getByTestId('dialog-raport');
  await expect(raport).toBeVisible();
  // Un clic pe titlu lasă focusul pe pagină; Escape, apoi focusul înapoi pe „Importă”.
  await raport.locator('#raport-titlu').click();
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(raport).toHaveCount(0);
  await expect(importa).toBeFocused();
});

