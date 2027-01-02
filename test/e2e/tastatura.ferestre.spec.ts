/**
 * Felia 28.1↑v-5 (decizia owner-ului din 24.12, „Ca celelalte”): ferestrele din meniul contului (Setări, Aspectul,
 * Proiectele, Frezele mele, Abonamentul) și paleta urmează regula celorlalte ferestre. Deschise cu mausul, lasă la închidere
 * focusul pe pagină: R alege dreptunghiul, iar Spațiul nu redeschide meniul. Deschise din tastatură, întorc focusul pe Cont,
 * respectiv pe butonul paletei. Până acum, ferestrele întorceau singure focusul pe butonul ales și cu mausul.
 * Probat în Insule, Atelier și Clasic.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';
import { CAPABILITATI } from '../../shared/capabilitati.ts';
import { impacheteaza } from '../../scripts/impacheteaza-extensie.ts';

test.use({ locale: 'ro-RO', viewport: { width: 1400, height: 950 } });

const ARANJAMENTE = ['modern', 'atelier', 'clasic'] as const;
const FERESTRE = [
  { rand: 'setari', dialog: 'dialog-setari' },
  { rand: 'aspect', dialog: 'dialog-aspect' },
  { rand: 'proiecte', dialog: 'dialog-proiecte' },
  { rand: 'freze', dialog: 'dialog-freze' },
  { rand: 'abonament', dialog: 'dialog-abonament' },
] as const;

async function pregateste(page: Page, aranjament: string): Promise<void> {
  await page.addInitScript(([a, capabilitati]) => {
    localStorage.setItem('cncvs2.aranjament', JSON.stringify({ v: 1, aranjament: a, densitate: 'normala' }));
    // Un cont în probă: „Abonamentul…” apare în meniu doar cu contul deschis.
    localStorage.setItem('cncvs2.cont', JSON.stringify({
      uid: 'u1', email: 'ana@exemplu.ro', nume: 'Ana',
      drept: { plan: 'proba', capabilitati, pana: Date.now() + 86_400_000, calculatLa: Date.now(), zileOffline: 7 },
    }));
  }, [aranjament, [...CAPABILITATI]] as const);
  // Interceptarea selectorului de fișiere, pornită înaintea oricărui gest (vezi `imprimanta.spec.ts`, `deschide`).
  page.on('filechooser', () => undefined);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-aranjament', aranjament);
  await expect(page.locator('[data-unealta="selectie"]').first()).toBeVisible();
}

/** Focusul pe pagină: Spațiul nu redeschide nimic, R alege dreptunghiul, V întoarce selecția. */
async function tastaturaPePagina(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  await expect(page.locator('[aria-modal="true"]')).toHaveCount(0);
  await expect(page.getByTestId('meniu-cont')).toHaveCount(0);
  await page.keyboard.press('r');
  await expect(page.locator('[data-unealta="dreptunghi"]').first()).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('v');
  await expect(page.locator('[data-unealta="selectie"]').first()).toHaveAttribute('aria-pressed', 'true');
}

for (const aranjament of ARANJAMENTE) {
  test(`${aranjament}: ferestrele meniului contului, cu mausul și din tastatură`, async ({ page }) => {
    test.setTimeout(60_000); // zece deschideri de ferestre aduse la cerere, în CI peste 15 s
    await pregateste(page, aranjament);
    const cont = page.locator('[data-editare="cont"]');
    for (const f of FERESTRE) {
      // Cu mausul: clic pe Cont, clic pe rând, Escape.
      await cont.click();
      await page.getByTestId('meniu-cont').locator(`[data-meniu-cont="${f.rand}"]`).click();
      await expect(page.getByTestId(f.dialog)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId(f.dialog)).toHaveCount(0);
      await tastaturaPePagina(page);
      // Din tastatură: Enter pe Cont, rândul ales cu tastatura, Escape: focusul înapoi pe Cont.
      await cont.focus();
      await page.keyboard.press('Enter');
      const rand = page.getByTestId('meniu-cont').locator(`[data-meniu-cont="${f.rand}"]`);
      await rand.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByTestId(f.dialog)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId(f.dialog)).toHaveCount(0);
      await expect(cont).toBeFocused();
      await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
    }
  });

  test(`${aranjament}: paleta, cu mausul și din tastatură`, async ({ page }) => {
    await pregateste(page, aranjament);
    // Bucata paletei vine la cerere: adusă întâi, o paletă care și-ar ține singură focusul de la deschidere (W08) l-ar găsi
    // încă pe butonul apăsat cu mausul, în orice aranjament (felia 28.1↑v-6).
    await page.keyboard.press('Control+k');
    await expect(page.locator('.paleta[role="dialog"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.paleta[role="dialog"]')).toHaveCount(0);
    const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
    await buton.click();
    await expect(page.locator('.paleta[role="dialog"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.paleta[role="dialog"]')).toHaveCount(0);
    await tastaturaPePagina(page);
    await buton.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.paleta[role="dialog"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.paleta[role="dialog"]')).toHaveCount(0);
    await expect(buton).toBeFocused();
  });
}

test('modern (Insule): după Setări deschise cu mausul, săgeata mută piesa aleasă', async ({ page }) => {
  await pregateste(page, 'modern');
  await adauga(page, 'dreptunghi');
  const randuri = page.getByTestId('lista-vectori').locator('button[data-instanta]');
  await randuri.first().click();
  await page.locator('[data-editare="cont"]').click();
  await page.getByTestId('meniu-cont').locator('[data-meniu-cont="setari"]').click();
  await expect(page.getByTestId('dialog-setari')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
  const inainte = await randuri.first().textContent();
  await page.keyboard.press('ArrowRight');
  await expect(randuri.first()).not.toHaveText(inainte ?? '');
});

test('gesturile amestecate: decide gestul care a ales fereastra (felia 28.1↑v-6)', async ({ page }) => {
  await pregateste(page, 'modern');
  const cont = page.locator('[data-editare="cont"]');
  const rand = page.getByTestId('meniu-cont').locator('[data-meniu-cont="setari"]');
  // Enter pe Cont, apoi un clic pe „Setări…”: aleasă cu mausul, focusul rămâne pe pagină.
  await cont.focus();
  await page.keyboard.press('Enter');
  await rand.click();
  await expect(page.getByTestId('dialog-setari')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await tastaturaPePagina(page);
  // Un clic pe Cont, apoi Enter pe „Setări…”: aleasă din tastatură, focusul revine pe Cont.
  await cont.click();
  await rand.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('dialog-setari')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await expect(cont).toBeFocused();
});

test('Manualul din meniul contului urmează regula: din tastatură, focusul revine pe Cont; cu mausul, rămâne pe pagină (felia 28.1↑v-6)', async ({ page }) => {
  await pregateste(page, 'modern');
  const cont = page.locator('[data-editare="cont"]');
  const rand = page.getByTestId('meniu-cont').locator('[data-meniu-cont="manual"]');
  await cont.focus();
  await page.keyboard.press('Enter');
  await rand.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('manual')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('manual')).toHaveCount(0);
  await expect(cont).toBeFocused();
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await cont.click();
  await rand.click();
  await expect(page.getByTestId('manual')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('manual')).toHaveCount(0);
  await tastaturaPePagina(page);
});

test('paleta urmează regula „gestul care alege”: rândul ales cu mausul lasă focusul pe pagină, cu Enter îl întoarce (recenzia lui 28.1↑v-6)', async ({ page }) => {
  await pregateste(page, 'modern');
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  const randAspect = paleta.locator('[role="option"][data-icona="vedere.aspect"]');
  // Ctrl+K de pe butonul paletei, apoi un clic pe „Aspectul…”: aleasă cu mausul, focusul rămâne pe pagină.
  await buton.focus();
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await page.keyboard.type('aspect');
  await randAspect.click();
  await expect(page.getByTestId('dialog-aspect')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-aspect')).toHaveCount(0);
  await tastaturaPePagina(page);
  // Un clic pe butonul paletei, apoi Enter pe „Aspectul…”: aleasă din tastatură, focusul revine pe buton.
  await buton.click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('aspect');
  await expect(randAspect).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('dialog-aspect')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-aspect')).toHaveCount(0);
  await expect(buton).toBeFocused();
});

for (const aranjament of ARANJAMENTE) {
  test(`${aranjament}: paleta deschisă cu mausul, Enter pe o comandă fără fereastră, lasă focusul pe pagină (recenzia lui 28.1↑v-7)`, async ({ page }) => {
    test.setTimeout(60_000);
    await pregateste(page, aranjament);
    await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
    const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
    const paleta = page.locator('.paleta[role="dialog"]');
    // (a) Grila și unealta Dreptunghi: nicio fereastră; plecarea paletei urmează clicul care a deschis-o.
    for (const cauta of ['grila', 'dreptunghi']) {
      await buton.click();
      await expect(paleta).toBeVisible();
      await page.keyboard.type(cauta);
      await page.keyboard.press('Enter');
      await expect(paleta).toHaveCount(0);
      await tastaturaPePagina(page);
    }
    // (b) Enter pe un rând oprit (nimic ales) nu alege nimic; Escape lasă focusul pe pagină.
    await buton.click();
    await expect(paleta).toBeVisible();
    await page.keyboard.type('duplica');
    await expect(paleta.locator('[role="option"][data-icona="document.duplica-selectia"]')).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Enter');
    await expect(paleta).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(paleta).toHaveCount(0);
    await tastaturaPePagina(page);
    // (c) Enter pe „Aspectul…” întoarce focusul pe buton; un clic pe rând îl lasă pe pagină.
    await buton.click();
    await expect(paleta).toBeVisible();
    await page.keyboard.type('aspect');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('dialog-aspect')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('dialog-aspect')).toHaveCount(0);
    await expect(buton).toBeFocused();
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
    await buton.click();
    await expect(paleta).toBeVisible();
    await page.keyboard.type('aspect');
    await paleta.locator('[role="option"][data-icona="vedere.aspect"]').click();
    await expect(page.getByTestId('dialog-aspect')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('dialog-aspect')).toHaveCount(0);
    await tastaturaPePagina(page);
  });
}

test('Ctrl+K de pe buton, apoi un clic pe o comandă fără fereastră: la plecarea paletei, focusul revine pe buton (recenzia lui 28.1↑v-7)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.focus();
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await page.keyboard.type('grila');
  await paleta.locator('[role="option"][data-icona="vedere.grila"]').click();
  await expect(paleta).toHaveCount(0);
  await expect(buton).toBeFocused();
});

test('un clic pe un rând oprit al paletei nu rămâne ales: Enter pe Cont și pe „Setări…” întoarce apoi focusul pe Cont (recenzia lui 28.1↑v-7)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const paleta = page.locator('.paleta[role="dialog"]');
  const cont = page.locator('[data-editare="cont"]');
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await page.keyboard.type('duplica');
  const oprit = paleta.locator('[role="option"][data-icona="document.duplica-selectia"]');
  await expect(oprit).toHaveAttribute('aria-disabled', 'true');
  await oprit.click({ force: true }); // oprit (`aria-disabled`): Playwright altfel nu dă clicul
  await expect(paleta).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(paleta).toHaveCount(0);
  await cont.focus();
  await page.keyboard.press('Enter');
  await page.getByTestId('meniu-cont').locator('[data-meniu-cont="setari"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('dialog-setari')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await expect(cont).toBeFocused();
});

const PATRAT_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="20mm" height="20mm" viewBox="0 0 20 20"><rect x="0" y="0" width="20" height="20"/></svg>';

/** Un SVG lăsat pe planșă, fără niciun clic sau tastă: deschide fereastra importului. */
async function lasaSvg(page: Page): Promise<void> {
  const panza = page.getByTestId('panza');
  await expect(panza).toHaveAttribute('data-scara', /\d/);
  const r = await panza.boundingBox();
  if (!r) throw new Error('pânza nu are cutie');
  const clientX = r.x + r.width / 2, clientY = r.y + r.height / 2;
  const dt = await page.evaluateHandle((text) => {
    const d = new DataTransfer();
    d.items.add(new File([text], 'patrat.svg', { type: 'image/svg+xml' }));
    return d;
  }, PATRAT_SVG);
  await panza.dispatchEvent('dragenter', { dataTransfer: dt, clientX, clientY });
  await panza.dispatchEvent('dragover', { dataTransfer: dt, clientX, clientY });
  await panza.dispatchEvent('drop', { dataTransfer: dt, clientX, clientY });
  await expect(page.locator('[aria-modal="true"][aria-labelledby="import-titlu"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[aria-modal="true"]')).toHaveCount(0);
}

for (const aranjament of ARANJAMENTE) {
  test(`${aranjament}: alegerea din paletă a unei comenzi fără fereastră nu trece la fereastra deschisă apoi fără gest (recenzia lui 28.1↑v-8)`, async ({ page }) => {
    test.setTimeout(60_000);
    await pregateste(page, aranjament);
    await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
    const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
    const paleta = page.locator('.paleta[role="dialog"]');
    // Paleta deschisă cu mausul, Enter pe „Grila”: focusul pe pagină. Un SVG lăsat apoi pe planșă deschide importul, fără
    // gest; închis cu Escape, focusul rămâne pe pagină (pe v-8 ajungea pe butonul paletei, deci Spațiul o redeschidea).
    await buton.click();
    await expect(paleta).toBeVisible();
    await page.keyboard.type('grila');
    await page.keyboard.press('Enter');
    await expect(paleta).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await lasaSvg(page);
    await tastaturaPePagina(page);
  });
}

test('Ctrl+K de pe buton, un clic pe o comandă fără fereastră, apoi un SVG lăsat pe planșă: focusul revine pe buton (recenzia lui 28.1↑v-8)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.focus();
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await page.keyboard.type('grila');
  await paleta.locator('[role="option"][data-icona="vedere.grila"]').click();
  await expect(paleta).toHaveCount(0);
  await expect(buton).toBeFocused();
  await lasaSvg(page);
  await expect(buton).toBeFocused();
});

test('paleta deschisă cu mausul, Enter pe „Importă” și un fișier ales: închisă, fereastra importului întoarce focusul pe butonul paletei (recenzia lui 28.1↑v-8)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('importa');
  await expect(paleta.locator('[role="option"][data-icona="import.svg"]')).toHaveAttribute('aria-selected', 'true');
  // Selectorul de fișiere stă între rând și fereastră: alegerea din tastatură trece de el.
  const alegere = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  const selector = await alegere;
  // Selectorul nativ ia focusul ferestrei (Playwright îl interceptează și nu-l ia): `blur` pe fereastră, ca el (recenzia lui
  // 28.1↑v-9). Nu e un cadru, deci nu e un gest.
  await page.evaluate(() => { window.dispatchEvent(new FocusEvent('blur')); });
  await selector.setFiles({ name: 'patrat.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(PATRAT_SVG) });
  await expect(page.locator('[aria-modal="true"][aria-labelledby="import-titlu"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[aria-modal="true"]')).toHaveCount(0);
  await expect(buton).toBeFocused();
});

test('Enter pe „Importă”, selectorul închis fără fișier: alegerea nu trece la fereastra deschisă apoi de un SVG lăsat (28.1↑v-10)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('importa');
  await expect(paleta.locator('[role="option"][data-icona="import.svg"]')).toHaveAttribute('aria-selected', 'true');
  const alegere = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  const selector = await alegere;
  // Renunță în selector: câmpul spune `cancel`, ca browserul.
  await selector.element().dispatchEvent('cancel');
  await expect(paleta).toHaveCount(0);
  await lasaSvg(page);
  await tastaturaPePagina(page);
});

test('Enter pe un rând oprit care ar deschide o fereastră, apoi Escape: nimic nu rămâne ales pentru fereastra de după (28.1↑v-10)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.click();
  // Paleta vine leneș: o tastă dinaintea ei ar cădea pe pagină și ar alege ea însăși (otrava V03 trecea așa).
  await expect(paleta).toBeVisible();
  await page.keyboard.type('exporta g');
  const rand = paleta.locator('[role="option"][data-icona="export.gcode"]');
  await expect(rand).toHaveAttribute('aria-selected', 'true');
  await expect(rand).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Enter');
  await expect(paleta).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(paleta).toHaveCount(0);
  await lasaSvg(page);
  await tastaturaPePagina(page);
});

test('paleta cu mausul, Enter pe „Grila”, apoi biblioteca deschisă din adresă: la Escape, focusul rămâne pe pagină (28.1↑v-10)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.click();
  await page.keyboard.type('grila');
  await page.keyboard.press('Enter');
  await expect(paleta).toHaveCount(0);
  await expect(page.locator('[data-extensii="buton"]')).toBeVisible();
  await page.evaluate(() => { location.hash = '#biblioteca=trenulet'; });
  await expect(page.getByTestId('fereastra-biblioteca')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('fereastra-biblioteca')).toHaveCount(0);
  await tastaturaPePagina(page);
});

test('paleta deschisă cu mausul, Enter pe „Raportul foilor”: la Escape, focusul revine pe butonul paletei (28.1↑v-10)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  // Raportul se deschide în timpul acțiunii, deci citește gestul ei: Enter, adică tastatura.
  await buton.click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('raport');
  await expect(paleta.locator('[role="option"][aria-selected="true"]')).toHaveAttribute('data-icona', 'export.raport');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('dialog-raport')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-raport')).toHaveCount(0);
  await expect(buton).toBeFocused();
});

test('paleta deschisă cu mausul, Enter pe „Exportă”: la Escape, focusul revine pe butonul paletei (28.1↑v-11)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await adauga(page, 'dreptunghi');
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('exporta g');
  const rand = paleta.locator('[role="option"][data-icona="export.gcode"]');
  await expect(rand).toHaveAttribute('aria-selected', 'true');
  await expect(rand).not.toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Enter');
  await expect(page.locator('.dialog-export')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.dialog-export')).toHaveCount(0);
  await expect(buton).toBeFocused();
});

test('„Salvează în fișier” pe un proiect nelegat deschide „Proiectele”: cu Enter focusul revine pe buton, cu un clic rămâne pe pagină (28.1↑v-11)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  const rand = paleta.locator('[role="option"][data-icona="vedere.salveaza-fisier"]');
  const proiecte = page.getByTestId('dialog-proiecte');
  // Paleta deschisă cu mausul, Enter pe rând: fereastra vine după o promisiune, cu gestul acțiunii (tastatura).
  await buton.click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('salveaza in fisier');
  await expect(rand).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(proiecte).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(proiecte).toHaveCount(0);
  await expect(buton).toBeFocused();
  // Ctrl+K de pe buton, un clic pe rând: gestul acțiunii e mausul, deci focusul rămâne pe pagină.
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await page.keyboard.type('salveaza in fisier');
  await rand.click();
  await expect(proiecte).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(proiecte).toHaveCount(0);
  await tastaturaPePagina(page);
});

/** Ține bucata lui Ctrl+S până la `da()`: fereastra „Proiectele” vine după promisiune, iar între timp vin alte gesturi. */
async function tineCtrlS(page: Page): Promise<() => void> {
  let da = (): void => undefined;
  const gata = new Promise<void>((r) => { da = r; });
  await page.route('**/assets/proiectLegat-*.js', async (ruta) => { await gata; await ruta.continue(); });
  return () => { da(); };
}

/** Ține bucata ferestrei „Proiectele” până la `da()`, deci fereastra nu apare până atunci. Bucata vine în fundal după pornire
 * (lista de preîncărcare), deci se ține înainte de pagină. */
async function tineFereastraProiecte(page: Page): Promise<() => void> {
  let da = (): void => undefined;
  const gata = new Promise<void>((r) => { da = r; });
  await page.route('**/assets/Proiectele-*.js', async (ruta) => { await gata; await ruta.continue(); });
  return () => { da(); };
}

async function enterPeCtrlS(page: Page): Promise<void> {
  const paleta = page.locator('.paleta[role="dialog"]');
  await page.locator('[data-actiune="vedere.paleta"]:visible').first().click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('salveaza in fisier');
  await expect(paleta.locator('[role="option"][aria-selected="true"]')).toHaveAttribute('data-icona', 'vedere.salveaza-fisier');
  await page.keyboard.press('Enter');
  await expect(paleta).toHaveCount(0);
}

test('Enter pe „Salvează în fișier”, apoi „Setări…” cu mausul cât se așteaptă: „Proiectele” nu iau gestul de dinainte (28.1↑v-12)', async ({ page }) => {
  // Bucata vine în fundal după pornire (lista de preîncărcare), deci se ține înainte de pagină.
  const da = await tineCtrlS(page);
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await enterPeCtrlS(page);
  await page.locator('[data-editare="cont"]').click();
  await page.getByTestId('meniu-cont').locator('[data-meniu-cont="setari"]').click();
  await expect(page.getByTestId('dialog-setari')).toBeVisible();
  da();
  await expect(page.getByTestId('dialog-proiecte')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-proiecte')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await tastaturaPePagina(page);
});

test('Enter pe „Salvează în fișier”, apoi un clic pe pagină cât se așteaptă: „Proiectele” nu iau gestul de dinainte (28.1↑v-12)', async ({ page }) => {
  // Bucata vine în fundal după pornire (lista de preîncărcare), deci se ține înainte de pagină.
  const da = await tineCtrlS(page);
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await enterPeCtrlS(page);
  await expect(page.getByTestId('dialog-proiecte')).toHaveCount(0);
  await page.getByTestId('panza').click();
  da();
  await expect(page.getByTestId('dialog-proiecte')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-proiecte')).toHaveCount(0);
  await tastaturaPePagina(page);
});

test('Enter pe „Salvează în fișier”, apoi un clic pe „Grila” cât se așteaptă: „Proiectele” nu iau gestul de dinainte (28.1↑v-12)', async ({ page }) => {
  // Bucata vine în fundal după pornire (lista de preîncărcare), deci se ține înainte de pagină.
  const da = await tineCtrlS(page);
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await enterPeCtrlS(page);
  // Clicul pe un buton îl ține: cu gestul de dinainte aplicat, focusul s-ar întoarce pe el.
  await page.locator('[data-editare="grila"]').first().click();
  da();
  await expect(page.getByTestId('dialog-proiecte')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-proiecte')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('clic pe „Salvează în fișier”, apoi o tastă pe „Grila” cât se așteaptă: „Proiectele” urmează tasta, nu clicul de dinainte (28.1↑v-12)', async ({ page }) => {
  const da = await tineCtrlS(page);
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const paleta = page.locator('.paleta[role="dialog"]');
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await page.keyboard.type('salveaza in fisier');
  await paleta.locator('[role="option"][data-icona="vedere.salveaza-fisier"]').click();
  await expect(paleta).toHaveCount(0);
  // O tastă pe un buton din afara ferestrelor (F2 nu face nimic acolo): fereastra de după a fost cerută din tastatură.
  const grila = page.locator('[data-editare="grila"]').first();
  await grila.focus();
  await page.keyboard.press('F2');
  da();
  await expect(page.getByTestId('dialog-proiecte')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-proiecte')).toHaveCount(0);
  await expect(grila).toBeFocused();
});

test('Enter pe „Salvează în fișier”, apoi biblioteca din adresă cât se așteaptă: „Proiectele” nu iau gestul peste ea (28.1↑v-12)', async ({ page }) => {
  // Bucata vine în fundal după pornire (lista de preîncărcare), deci se ține înainte de pagină.
  const da = await tineCtrlS(page);
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await enterPeCtrlS(page);
  await page.evaluate(() => { location.hash = '#biblioteca=trenulet'; });
  await expect(page.getByTestId('fereastra-biblioteca')).toBeVisible();
  da();
  await expect(page.getByTestId('dialog-proiecte')).toBeVisible();
  // Cele două se închid cu Escape, oricare întâi.
  const deschise = page.locator('[data-testid="dialog-proiecte"], [data-testid="fereastra-biblioteca"]');
  await page.keyboard.press('Escape');
  await expect(deschise).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(deschise).toHaveCount(0);
  await tastaturaPePagina(page);
});

test('paleta deschisă cu mausul, Enter pe „Frezele mele”, „Setări”, „Proiectele” și „Instalează din fișier”: la Escape, focusul revine pe butonul paletei (28.1↑v-12)', async ({ page }) => {
  test.setTimeout(60_000); // patru ferestre aduse la cerere, în CI peste 15 s
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  const ferestre = [
    ['frezele mele', 'vedere.freze', 'dialog-freze'],
    ['setari', 'vedere.setari', 'dialog-setari'],
    ['proiectele', 'vedere.proiecte', 'dialog-proiecte'],
    ['instaleaza din fisier', 'extensii.din-fisier', 'extensii-instalare'],
  ] as const;
  for (const [cauta, id, dialog] of ferestre) {
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
    await buton.click();
    await expect(paleta).toBeVisible();
    await page.keyboard.type(cauta);
    await expect(paleta.locator('[role="option"][aria-selected="true"]'), id).toHaveAttribute('data-icona', id);
    if (id === 'extensii.din-fisier') {
      const [alegere] = await Promise.all([page.waitForEvent('filechooser'), page.keyboard.press('Enter')]);
      await alegere.setFiles({ name: 'nu-e.zip', mimeType: 'application/zip', buffer: Buffer.from('nu e o arhivă') });
    } else await page.keyboard.press('Enter');
    await expect(page.getByTestId(dialog), id).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId(dialog)).toHaveCount(0);
    await expect(buton, id).toBeFocused();
  }
});

test('exportul deschis din tastatură, clic pe „Raportul foilor” din el: la Escape, focusul rămâne pe pagină (28.1↑v-12)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await adauga(page, 'dreptunghi');
  const exporta = page.locator('.insula.bara [data-actiune="export.gcode"]').first();
  await exporta.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.dialog-export')).toBeVisible();
  await page.locator('.dialog-export [data-buton="raport"]').click();
  await expect(page.getByTestId('dialog-raport')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-raport')).toHaveCount(0);
  await tastaturaPePagina(page);
});

test('un clic din tastatură (`detail` 0, ca al unui cititor de ecran) pe un rând al paletei e tastatura (28.1↑v-12)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  await buton.click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('setari');
  const rand = paleta.locator('[role="option"][data-icona="vedere.setari"]');
  await expect(rand).toHaveAttribute('aria-selected', 'true');
  await rand.evaluate((el) => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })); });
  await expect(page.getByTestId('dialog-setari')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await expect(buton).toBeFocused();
});

test('după Enter pe „Grila” în paletă, „Setări…” ales cu mausul din meniul contului lasă focusul pe pagină (28.1↑v-11)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  // Gestul acțiunii se uită la capătul ei: „Grila” nu deschide nimic, deci nu lasă „tastatura” pentru fereastra de după.
  await buton.click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('grila');
  await page.keyboard.press('Enter');
  await expect(paleta).toHaveCount(0);
  await page.locator('[data-editare="cont"]').click();
  await page.getByTestId('meniu-cont').locator('[data-meniu-cont="setari"]').click();
  await expect(page.getByTestId('dialog-setari')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await tastaturaPePagina(page);
});

test('paleta deschisă cu mausul, Enter pe „Biblioteca extensiilor” sau pe „Easy 3Draw” neinstalată: la Escape, focusul revine pe butonul paletei (28.1↑v-11)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  const biblioteca = page.getByTestId('fereastra-biblioteca');
  for (const [cauta, id] of [['biblioteca extensiilor', 'extensii.biblioteca'], ['easy 3draw', 'extensii.easy3draw']] as const) {
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
    await buton.click();
    await expect(paleta).toBeVisible();
    await page.keyboard.type(cauta);
    await expect(paleta.locator('[role="option"][aria-selected="true"]'), id).toHaveAttribute('data-icona', id);
    await page.keyboard.press('Enter');
    await expect(biblioteca, id).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(biblioteca).toHaveCount(0);
    await expect(buton, id).toBeFocused();
  }
});

test('Ctrl+K de pe buton, un clic pe „Grila”, apoi biblioteca din adresă: la Escape, focusul revine pe buton (28.1↑v-10)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
  const paleta = page.locator('.paleta[role="dialog"]');
  // Un clic pe un rând fără fereastră nu alege nimic: rămâne felul în care a fost deschisă paleta (tastatura).
  await buton.focus();
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await page.keyboard.type('grila');
  await paleta.locator('[role="option"][aria-selected="true"]').click();
  await expect(paleta).toHaveCount(0);
  await expect(buton).toBeFocused();
  await page.evaluate(() => { location.hash = '#biblioteca=trenulet'; });
  await expect(page.getByTestId('fereastra-biblioteca')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('fereastra-biblioteca')).toHaveCount(0);
  await expect(buton).toBeFocused();
});

test('biblioteca extensiilor deschisă cu mausul lasă la Escape focusul pe pagină (28.1↑v-10)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="biblioteca"]').click();
  await expect(page.getByTestId('fereastra-biblioteca')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('fereastra-biblioteca')).toHaveCount(0);
  await tastaturaPePagina(page);
});

test('o tastă pe Extensii, apoi instalarea deschisă din adresă: la Escape, focusul revine pe Extensii (28.1↑v-10)', async ({ page }) => {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const extensii = page.locator('[data-extensii="buton"]');
  await extensii.focus();
  await page.keyboard.press('a');
  await page.evaluate(() => { location.hash = `#instaleaza=${encodeURIComponent('https://extensii.test/salut.zip')}`; });
  await expect(page.getByTestId('extensii-adresa')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('extensii-adresa')).toHaveCount(0);
  await expect(extensii).toBeFocused();
});

test('„Din desen…” al imprimantei urmează regula: cu mausul, focusul rămâne pe pagină; din tastatură, revine pe buton (28.1↑v-10)', async ({ page }) => {
  await pregateste(page, 'modern');
  await page.locator('[data-actiune="vedere.imprimanta"]').click();
  await expect(page.getByTestId('imprimanta')).toBeVisible();
  const dinDesen = page.locator('[data-imprimanta="din-desen"]:visible').first();
  const felie = page.getByTestId('imprimanta-felie');
  await dinDesen.click();
  await expect(felie).toBeVisible();
  await felie.locator('[data-imprimanta="felie-renunta"]').click();
  await expect(felie).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await dinDesen.focus();
  await page.keyboard.press('Enter');
  await expect(felie).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(felie).toHaveCount(0);
  await expect(dinDesen).toBeFocused();
});

/** Un PNG mic, desenat de browser, ca octeți (pentru selectorul de fișiere). */
async function pngNegru(page: Page): Promise<Buffer> {
  const b64 = await page.evaluate(async () => {
    const c = new OffscreenCanvas(32, 16), g = c.getContext('2d');
    if (!g) throw new Error('fără 2D');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 32, 16);
    const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let s = '';
    for (const x of u) s += String.fromCharCode(x);
    return btoa(s);
  });
  return Buffer.from(b64, 'base64');
}

/** „Importă” cu Enter, apoi un PNG ales în selector: fereastra importului, deschisă din tastatură. */
async function importaPngDinTastatura(page: Page): Promise<Locator> {
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const importa = page.locator('.insula.bara [data-actiune="import.svg"]');
  const png = await pngNegru(page);
  await importa.focus();
  const alegere = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  const selector = await alegere;
  await page.evaluate(() => { window.dispatchEvent(new FocusEvent('blur')); });
  await selector.setFiles({ name: 'negru.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByTestId('import-rezultat')).toBeVisible();
  return importa;
}

test('Importă din tastatură, un PNG, un clic pe „Relief” (fereastra își schimbă rădăcina): la Escape, focusul revine pe „Importă” (28.1↑v-13)', async ({ page }) => {
  const importa = await importaPngDinTastatura(page);
  await page.getByTestId('import-rezultat').locator('label').filter({ has: page.locator('[data-camp="import-rezultat-relief"]') }).click();
  await expect(page.getByTestId('relief-fereastra')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[aria-modal="true"]')).toHaveCount(0);
  await expect(importa).toBeFocused();
});

test('Importă din tastatură, un PNG, fără clic: la Escape, focusul revine pe „Importă” (martorul lui 28.1↑v-13)', async ({ page }) => {
  const importa = await importaPngDinTastatura(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('[aria-modal="true"]')).toHaveCount(0);
  await expect(importa).toBeFocused();
});

test('Enter pe „Salvează în fișier”, apoi, cât se așteaptă, „Grila” din paleta redeschisă cu mausul: „Proiectele” nu iau gestul de dinainte (28.1↑v-13)', async ({ page }) => {
  // Bucata vine în fundal după pornire (lista de preîncărcare), deci se ține înainte de pagină.
  const da = await tineCtrlS(page);
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await enterPeCtrlS(page);
  // A doua acțiune din paletă pune și ea gestul (cu mausul): nu reface numărătoarea cererii de dinainte.
  const paleta = page.locator('.paleta[role="dialog"]');
  await page.locator('[data-actiune="vedere.paleta"]:visible').first().click();
  await expect(paleta).toBeVisible();
  await page.keyboard.type('grila');
  await paleta.locator('[role="option"][aria-selected="true"]').click();
  await expect(paleta).toHaveCount(0);
  da();
  await expect(page.getByTestId('dialog-proiecte')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-proiecte')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('Enter pe „Salvează în fișier”, apoi Escape oprit de unealta Arc cât se așteaptă: tasta e un gest, „Proiectele” nu iau gestul de dinainte (28.1↑v-13)', async ({ page }) => {
  // Bucata vine în fundal după pornire (lista de preîncărcare), deci se ține înainte de pagină.
  const da = await tineCtrlS(page);
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  // Un arc început: Escape e al lui (îl oprește la captură, pe fereastră).
  await page.locator('[data-unealta="arc"]').click();
  const r = await page.getByTestId('panza').boundingBox();
  if (!r) throw new Error('pânza nu are cutie');
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  await expect(page.getByTestId('arc')).toHaveAttribute('data-puse', '1');
  await enterPeCtrlS(page);
  await expect(page.getByTestId('arc')).toHaveAttribute('data-puse', '1');
  // Cu focusul pe pagină: un gest din tastatură fără element ținut, deci fereastra de după nu întoarce focusul nicăieri.
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('arc')).toHaveAttribute('data-puse', '0');
  da();
  await expect(page.getByTestId('dialog-proiecte')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-proiecte')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

// Două cereri Ctrl+S în zbor (recenzia lui 28.1↑v-13, R12a / R12b): fiecare cerere își ține numărătoarea gesturilor,
// deci a doua nu o reînarmează pe prima. Cu o singură numărătoare pe pagină, prima trecea uneori (3 din 4, 1 din 4).
for (const ordinea of ['Enter, apoi clic', 'clic, apoi Enter'] as const) {
  test(`două cereri „Salvează în fișier” în zbor (${ordinea}): „Proiectele” urmează a doua cerere (28.1↑v-14)`, async ({ page }) => {
    // Bucățile vin în fundal după pornire (lista de preîncărcare), deci se țin înainte de pagină.
    const da = await tineCtrlS(page);
    const daFereastra = await tineFereastraProiecte(page);
    await pregateste(page, 'modern');
    await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
    const buton = page.locator('[data-actiune="vedere.paleta"]:visible').first();
    const paleta = page.locator('.paleta[role="dialog"]');
    const rand = paleta.locator('[role="option"][data-icona="vedere.salveaza-fisier"]');
    const cuTasta = async (): Promise<void> => { await enterPeCtrlS(page); };
    const cuClic = async (): Promise<void> => {
      await buton.click();
      await expect(paleta).toBeVisible();
      await page.keyboard.type('salveaza in fisier');
      await rand.click();
      await expect(paleta).toHaveCount(0);
    };
    if (ordinea === 'Enter, apoi clic') { await cuTasta(); await cuClic(); } else { await cuClic(); await cuTasta(); }
    // Ordinea rea, forțată (recenzia lui 28.1↑v-14): prima cerere (cea veche) își face `gest.ceruta` după a doua, dar înainte
    // să apară fereastra. Fiecare `laCtrlS` întreabă întâi lista bazelor (`legatura`); prima întrebare se ține până după ce a
    // doua cerere a terminat, iar fereastra „Proiectele” așteaptă până după prima. Cu o singură numărătoare pe pagină (v-13),
    // cererea veche trecea mereu; fără forțare, doar uneori (3 din 6).
    await page.evaluate(() => {
      const w = window as unknown as { __prima?: () => void; __aDoua?: boolean };
      const orig = IDBFactory.prototype.databases;
      let n = 0;
      IDBFactory.prototype.databases = function (this: IDBFactory) {
        const p = orig.call(this);
        const i = n++;
        if (i === 0) return new Promise((r) => { w.__prima = () => { r(p); }; });
        if (i === 1) return p.then((v) => { w.__aDoua = true; return v; });
        return p;
      };
    });
    da();
    await expect.poll(() => page.evaluate(() => {
      const w = window as unknown as { __prima?: () => void; __aDoua?: boolean };
      return w.__aDoua === true && typeof w.__prima === 'function';
    })).toBe(true);
    await page.evaluate(async () => {
      const w = window as unknown as { __prima: () => void };
      await new Promise((r) => setTimeout(r, 50));
      w.__prima();
      await new Promise((r) => setTimeout(r, 50));
    });
    daFereastra();
    await expect(page.getByTestId('dialog-proiecte')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('dialog-proiecte')).toHaveCount(0);
    if (ordinea === 'Enter, apoi clic') await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
    else await expect(buton).toBeFocused();
  });
}

/** Ține bucata modulului editării (cu `focusInapoi`) până la `da()`. */
async function tineEditarea(page: Page): Promise<() => void> {
  let da = (): void => undefined;
  const gata = new Promise<void>((r) => { da = r; });
  await page.route('**/assets/Editare-*.js', async (ruta) => { await gata; await ruta.continue(); });
  return () => { da(); };
}

test('Enter pe „Salvează în fișier” înaintea modulului editării, apoi un clic pe „Grila” cât se așteaptă: „Proiectele” nu iau gestul de dinainte (28.1↑v-15)', async ({ page }) => {
  // Cererea citită înaintea lui `focusInapoi` e un șir, fără numărătoare: ordinea rea, forțată, ținând ambele bucăți.
  const daEditarea = await tineEditarea(page);
  const da = await tineCtrlS(page);
  await page.addInitScript(() => {
    localStorage.setItem('cncvs2.aranjament', JSON.stringify({ v: 1, aranjament: 'modern', densitate: 'normala' }));
  });
  await page.goto('/');
  await expect(page.locator('[data-actiune="vedere.paleta"]:visible').first()).toBeVisible();
  await expect(page.locator('[data-editare="lipire"]')).toHaveCount(0);
  await enterPeCtrlS(page);
  daEditarea();
  await page.locator('[data-editare="grila"]').first().click();
  da();
  await expect(page.getByTestId('dialog-proiecte')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-proiecte')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('o tastă pe Extensii, adresa din link, apoi „Descarcă” cu mausul: fereastra își păstrează rădăcina și gestul, deci la Escape focusul revine pe Extensii (28.1↑v-15)', async ({ page }) => {
  const salut = impacheteaza('extensii/salut').octeti;
  await page.route('https://extensii.test/**', (r) => r.fulfill({
    headers: { 'access-control-allow-origin': '*', 'content-type': 'application/zip' }, body: Buffer.from(salut),
  }));
  await pregateste(page, 'modern');
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  const extensii = page.locator('[data-extensii="buton"]');
  await extensii.focus();
  await page.keyboard.press('a');
  await page.evaluate(() => { location.hash = `#instaleaza=${encodeURIComponent('https://extensii.test/salut.zip')}`; });
  await expect(page.getByTestId('extensii-adresa')).toBeVisible();
  const radacina = await page.getByTestId('extensii-adresa').elementHandle();
  await page.locator('[data-extensii="descarca"]').click();
  await expect(page.getByTestId('extensii-instalare').locator('h2')).toHaveText('Instalezi „Salut”?');
  // Aceeași rădăcină DOM (React o refolosește), cu alt titlu: gestul ține de rădăcină, nu de titlu.
  expect(await radacina?.evaluate((n) => n.isConnected && n.getAttribute('data-testid'))).toBe('extensii-instalare');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
  await expect(extensii).toBeFocused();
});

test('o fereastră deschisă la pornire, înaintea modulului editării (biblioteca din adresă): la Escape, focusul rămâne pe pagină (28.1↑v-14)', async ({ page }) => {
  // Ordinea din titlu, forțată (recenzia lui 28.1↑v-14): modulul editării se ține până după ce apare biblioteca.
  const daEditarea = await tineEditarea(page);
  await page.addInitScript(() => {
    localStorage.setItem('cncvs2.aranjament', JSON.stringify({ v: 1, aranjament: 'modern', densitate: 'normala' }));
  });
  await page.goto('/#biblioteca=trenulet');
  await expect(page.getByTestId('fereastra-biblioteca')).toBeVisible();
  await expect(page.locator('[data-editare="lipire"]')).toHaveCount(0);
  daEditarea();
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('fereastra-biblioteca')).toHaveCount(0);
  await tastaturaPePagina(page);
});
