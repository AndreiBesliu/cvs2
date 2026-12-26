import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Clasicul, felia 28.2↑-3 (ADR 0254 §2): bara de meniuri. Fiecare rând e o acțiune a registrului, cu starea și motivul ei;
 * un rând al unui modul nemontat (Mașina) apare oprit, cu motivul lui. Tastatura: Alt + litera, F10, săgețile, Enter,
 * Escape. Ales din stocare: Aspectul îl oferă abia de la 28.2↑-4.
 */
test.use({ locale: 'ro-RO', viewport: { width: 1280, height: 800 } });

const CLASIC = '{"v":1,"aranjament":"clasic","densitate":"normala"}';
const bara = (page: Page) => page.locator('[data-loc="meniuri"] [role="menubar"]');
const titlu = (page: Page, nume: string) => bara(page).locator(':scope > [role="menuitem"]', { hasText: nume });
const meniu = (page: Page) => page.locator('.meniu-clasic[role="menu"]').first();
const rand = (page: Page, id: string) => page.locator(`.meniu-clasic [data-actiune="${id}"]`);

async function deschide(page: Page): Promise<void> {
  await page.addInitScript((v) => { localStorage.setItem('cncvs2.aranjament', v); }, CLASIC);
  await page.goto('/');
  await expect(bara(page).locator(':scope > [role="menuitem"]')).toHaveCount(7);
}

test('un clic deschide meniul; rândurile vin din registru, cu tasta și motivul; un rând activ rulează acțiunea', async ({ page }) => {
  await deschide(page);
  // Numele scheletului s-au ascuns sub bară: aceleași nume, nicio dublură vizibilă.
  await expect(page.locator('[data-loc="meniuri"] .titlu-loc').first()).toBeHidden();
  await titlu(page, 'Editare').click();
  await expect(meniu(page)).toBeVisible();
  await expect(rand(page, 'istoric.anuleaza')).toHaveAttribute('aria-disabled', 'true');
  await expect(rand(page, 'document.copiaza')).toContainText('Selectează întâi');
  // Un rând oprit nu rulează: meniul rămâne deschis, fără niciun refuz spus.
  // `aria-disabled` îl face „oprit” pentru Playwright: clicul se dă oricum, ca al omului.
  await rand(page, 'document.copiaza').click({ force: true });
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  // Mausul trece pe alt titlu: meniul lui se deschide în locul celui de acum.
  await titlu(page, 'Vectori').hover();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.vectori');
  await page.keyboard.press('Escape');
  await expect(meniu(page)).toHaveCount(0);
  // O formă, apoi Editare › Copiază: activ, cu tasta lui; ales, închide meniul și rulează (clipboardul sistemului spune).
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await adauga(page, 'cerc');
  await titlu(page, 'Editare').click();
  await expect(rand(page, 'document.copiaza')).toHaveAttribute('aria-disabled', 'false');
  // Tasta fiecărui rând, din registru sau din tabelul scurtăturilor, ca în paletă (recenzia lui 28.2↑-3).
  await expect(rand(page, 'document.copiaza').locator('kbd')).toHaveText('Ctrl+C');
  await expect(rand(page, 'document.duplica-selectia').locator('kbd')).toHaveText('Ctrl+D');
  await expect(rand(page, 'document.sterge-selectia').locator('kbd')).toHaveText('Delete');
  await rand(page, 'document.copiaza').click();
  await expect(meniu(page)).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('CNC Vector Studio: 1 piesă copiată');
  // Ales cu mausul, rândul nu lasă focusul pe titlul meniului: se întoarce pe pagină, unde ascultă tastele desenului.
  await expect(titlu(page, 'Editare')).not.toBeFocused();
  expect(await page.evaluate(() => document.activeElement?.closest('[role="menubar"]') ?? null)).toBeNull();
  // Fișier și Trasee: tastele vederii, din tabel.
  await titlu(page, 'Trasee').click();
  await expect(rand(page, 'vedere.traseu').locator('kbd')).toHaveText('T');
  // Ca în Safari, unde un clic nu focusează butonul: rândul primește doar `click`, iar focusul era pe titlul din bară.
  // Fără grija din `ruleaza`, focusul ar rămâne pe titlu (otrava F01 a lui 28.2↑-12).
  await expect(titlu(page, 'Trasee')).toBeFocused();
  await rand(page, 'vedere.traseu').dispatchEvent('click');
  await expect(meniu(page)).toHaveCount(0);
  await expect(titlu(page, 'Trasee')).not.toBeFocused();
  expect(await page.evaluate(() => document.activeElement?.closest('[role="menubar"]') ?? null)).toBeNull();
});

test('„Salvează ca rol…”, oprit, spune de unde se salvează rolul, nu „Selectează întâi ceva” (recenzia lui 28.2↑-3)', async ({ page }) => {
  await deschide(page);
  await titlu(page, 'Trasee').click();
  await expect(rand(page, 'taiere.salveaza-rol')).toHaveAttribute('aria-disabled', 'true');
  await expect(rand(page, 'taiere.salveaza-rol')).toContainText('Alege întâi o formă cu o tăiere: rolul se salvează din secțiunea Tăierea a proprietăților.');
  await expect(rand(page, 'taiere.salveaza-rol')).not.toContainText('Selectează întâi');
});

test('Alt + T deschide Trasee și nu comută „Arată traseul”, oricare ascultător ar veni întâi (recenzia lui 28.2↑-3)', async ({ page }) => {
  await deschide(page);
  const comutator = page.locator('[data-actiune="vedere.traseu"]').first();
  await expect(comutator).toHaveAttribute('aria-pressed', 'false');
  // Ordinea ascultătorilor tastaturii se schimbă la fiecare randare a carcasei: o formă nouă o re-randează între încercări.
  for (let k = 0; k < 4; k++) {
    await page.keyboard.press('Alt+t');
    await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.trasee');
    await expect(comutator).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(meniu(page)).toHaveCount(0);
    await adauga(page, 'cerc');
  }
  // Fără Alt, T rămâne „Arată traseul”.
  await page.locator('body').focus();
  await page.keyboard.press('t');
  await expect(comutator).toHaveAttribute('aria-pressed', 'true');
});

test('cu o cale începută cu Pen, Escape și Enter dintr-un meniu sunt ale meniului, nu ale căii (recenzia lui 28.2↑-3)', async ({ page }) => {
  await deschide(page);
  await page.locator('[data-unealta="pen"]').click();
  await page.mouse.click(600, 420);
  await page.mouse.click(700, 440);
  const pen = page.getByTestId('pen');
  await expect(pen).toHaveAttribute('data-noduri', '2');
  // Editare, deschis din tastatură: primul rând (Anulează) e oprit; Enter nu-l rulează și nu termină calea.
  await page.keyboard.press('Alt+e');
  await expect(rand(page, 'istoric.anuleaza')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await expect(pen).toHaveAttribute('data-noduri', '2');
  // Escape închide meniul, iar calea rămâne începută.
  await page.keyboard.press('Escape');
  await expect(meniu(page)).toHaveCount(0);
  await expect(pen).toHaveAttribute('data-noduri', '2');
});

test('cu o cale Pen începută, mausul pe alt titlu duce focusul pe el: Escape și Enter rămân ale meniului (recenziile lui 28.2↑-12 și -13)', async ({ page }) => {
  await deschide(page);
  await page.locator('[data-unealta="pen"]').click();
  await page.mouse.click(600, 420);
  await page.mouse.click(700, 440);
  const pen = page.getByTestId('pen');
  await expect(pen).toHaveAttribute('data-noduri', '2');
  // Editare din tastatură, apoi mausul pe Vectori: rândul focusat pleacă, iar focusul merge pe titlul Vectori, nu pe `body`.
  await page.keyboard.press('Alt+e');
  await expect(rand(page, 'istoric.anuleaza')).toBeFocused();
  await titlu(page, 'Vectori').hover();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.vectori');
  await expect(titlu(page, 'Vectori')).toBeFocused();
  // Enter nu termină calea; Escape închide meniul și nu aruncă calea.
  await page.keyboard.press('Enter');
  await expect(pen).toHaveAttribute('data-noduri', '2');
  await page.keyboard.press('Escape');
  await expect(meniu(page)).toHaveCount(0);
  await expect(pen).toHaveAttribute('data-noduri', '2');
  // Încă un Escape dă focusul paginii, iar fără meniu tastele sunt din nou ale căii: Enter o termină.
  await expect(titlu(page, 'Vectori')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(pen).toHaveAttribute('data-noduri', '2');
  await page.keyboard.press('Enter');
  await expect(pen).toHaveAttribute('data-noduri', '0');
});

/**
 * Un clic ca în Safari (WebKit): `mousedown` pe un buton nu-l focusează și scoate focusul de pe elementul curent; abia apoi
 * vin `mouseup` și `click`. Între ele, o macrosarcină (unde un `setTimeout` al aplicației ar apuca să ruleze).
 */
async function clicSafari(page: Page, selector: string): Promise<void> {
  await page.evaluate(async (sel) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) throw new Error(`lipsește ${sel}`);
    const ev = { bubbles: true, cancelable: true, composed: true, button: 0 };
    el.dispatchEvent(new PointerEvent('pointerdown', { ...ev, pointerType: 'mouse', isPrimary: true }));
    el.dispatchEvent(new MouseEvent('mousedown', ev));
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    await new Promise((ok) => { setTimeout(ok, 30); });
    el.dispatchEvent(new PointerEvent('pointerup', { ...ev, pointerType: 'mouse', isPrimary: true }));
    el.dispatchEvent(new MouseEvent('mouseup', ev));
    el.dispatchEvent(new MouseEvent('click', ev));
  }, selector);
}

test('un clic ca în Safari (blur la mousedown) rulează rândul, deschide submeniul și închide meniul o singură dată (recenzia lui 28.2↑-16)', async ({ page }) => {
  await deschide(page);
  // Titlul: clicul ca în Safari deschide meniul.
  await clicSafari(page, '[data-loc="meniuri"] [data-meniu="clasic.meniu.trasee"]');
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.trasee');
  // Un rând: rulează acțiunea (Arată traseul se comută), iar meniul se închide.
  const traseu = page.locator('[data-actiune="vedere.traseu"]:not(.meniu-clasic *)').first();
  const inainte = await traseu.getAttribute('aria-pressed');
  await clicSafari(page, '.meniu-clasic [data-actiune="vedere.traseu"]');
  await expect(meniu(page)).toHaveCount(0);
  await expect(traseu).not.toHaveAttribute('aria-pressed', inainte ?? '');
  // Titlul unui submeniu: îl deschide.
  await clicSafari(page, '[data-loc="meniuri"] [data-meniu="clasic.meniu.vectori"]');
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.vectori');
  await clicSafari(page, '.meniu-clasic [data-sub="clasic.sub.unelte"]');
  await expect(page.locator('.submeniu')).toHaveCount(1);
  // Titlul meniului deschis: îl închide, o singură dată (nu-l închide și redeschide).
  await clicSafari(page, '[data-loc="meniuri"] [data-meniu="clasic.meniu.vectori"]');
  await expect(meniu(page)).toHaveCount(0);
  await page.evaluate(() => new Promise((ok) => { setTimeout(ok, 50); }));
  await expect(meniu(page)).toHaveCount(0);
});

test('focusul căzut pe pagină nu închide meniul (separatorul, marginea); focusul dus pe un element din afară, da', async ({ page }) => {
  await deschide(page);
  await titlu(page, 'Vectori').click();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.vectori');
  // Clicul pe un separator și pe marginea meniului mută focusul pe `body`: meniul rămâne deschis.
  await page.locator('.meniu-clasic > .meniu-separator').first().click({ force: true });
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.vectori');
  const m = await meniu(page).boundingBox();
  if (!m) throw new Error('meniul n-are cutie');
  await page.mouse.click(m.x + 2, m.y + 2);
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.vectori');
  // Mausul pe un rând îl focusează; trecut pe alt titlu, focusul îl urmează.
  const unelte = page.locator('.meniu-clasic [data-sub="clasic.sub.unelte"]');
  await unelte.hover();
  await expect(unelte).toBeFocused();
  await titlu(page, 'Editare').hover();
  await expect(titlu(page, 'Editare')).toBeFocused();
  // Focusul dus pe un element din afara barei și a meniurilor (un câmp, un dialog, paleta) închide meniul.
  await page.locator('[data-actiune="import.svg"]').focus();
  await expect(meniu(page)).toHaveCount(0);
  // Fereastra browserului care pierde focusul închide meniul (ca meniul contului).
  await titlu(page, 'Editare').click();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')); });
  await expect(meniu(page)).toHaveCount(0);
  // Un rând al unui submeniu, focusat din tastatură, pleacă sub maus: focusul merge pe rândul de sub maus.
  await page.keyboard.press('Alt+v');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.submeniu [data-actiune="unealta.selectie"]')).toBeFocused();
  await rand(page, 'vectori.verifica').hover();
  await expect(page.locator('.submeniu')).toHaveCount(0);
  await expect(rand(page, 'vectori.verifica')).toBeFocused();
});

test('cu un meniu deschis și focusul pe pagină, Escape e al meniului: calea Pen și unealta rămân (recenzia lui 28.2↑-16)', async ({ page }) => {
  await deschide(page);
  await page.locator('[data-unealta="pen"]').click();
  await page.mouse.click(600, 420);
  await page.mouse.click(700, 440);
  const pen = page.getByTestId('pen');
  await expect(pen).toHaveAttribute('data-noduri', '2');
  await titlu(page, 'Editare').click();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  // Focusul pe `body` (blur-ul WebKit, clicul pe separator): meniul rămâne deschis.
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  // Enter nu termină calea; Escape închide meniul, iar unealta (Pen) și calea rămân.
  await page.keyboard.press('Enter');
  await expect(pen).toHaveAttribute('data-noduri', '2');
  await page.keyboard.press('Escape');
  await expect(meniu(page)).toHaveCount(0);
  await expect(pen).toHaveAttribute('data-noduri', '2');
  await expect(page.locator('[data-unealta="pen"]')).toHaveAttribute('aria-pressed', 'true');
  // Escape a dus focusul pe titlul Editare; încă un Escape îl dă paginii, apoi Enter termină calea.
  await expect(titlu(page, 'Editare')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  await expect(pen).toHaveAttribute('data-noduri', '0');
});

test('cu un meniu deschis, tastele nu ajung la unelte, oricare ar fi focusul în pagină (recenzia lui 28.2↑-17)', async ({ page }) => {
  await deschide(page);
  // Selecția: săgețile, cu focusul pe pagină (după clicul pe separator), nu mută forma aleasă.
  await adauga(page, 'cerc');
  const selectie = page.getByTestId('selectie');
  const inainte = await selectie.textContent();
  await titlu(page, 'Vectori').click();
  await page.locator('.meniu-clasic > .meniu-separator').first().click({ force: true });
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.vectori');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowLeft');
  await expect(selectie).toHaveText(inainte ?? '');
  await page.keyboard.press('Escape');
  await expect(meniu(page)).toHaveCount(0);
  await expect(selectie).toHaveText(inainte ?? '');
  // Arcul: un punct pus; Escape și Delete, cu focusul pe pagină sau într-un rând, sunt ale meniului, nu ale arcului.
  await page.locator('[data-unealta="arc"]').click();
  await page.mouse.click(600, 420);
  const arc = page.getByTestId('arc');
  await expect(arc).toHaveAttribute('data-puse', '1');
  await titlu(page, 'Editare').click();
  await page.locator('.meniu-clasic > .meniu-separator').first().click({ force: true });
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await page.keyboard.press('Delete');
  await expect(arc).toHaveAttribute('data-puse', '1');
  await page.keyboard.press('Escape');
  await expect(meniu(page)).toHaveCount(0);
  await expect(arc).toHaveAttribute('data-puse', '1');
  await page.keyboard.press('Alt+e');
  await expect(rand(page, 'istoric.anuleaza')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(meniu(page)).toHaveCount(0);
  await expect(arc).toHaveAttribute('data-puse', '1');
});

test('cu un meniu deschis, Delete și Escape nu ajung la unealta Noduri, nici cu focusul pe un rând, nici pe pagină (recenzia lui 28.2↑-17)', async ({ page }) => {
  await deschide(page);
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="noduri"]').click();
  const noduri = page.getByTestId('noduri');
  await expect(noduri).toHaveAttribute('data-noduri', '4');
  const colt = (await ecran(page, await vedere(page)))(20, 20);
  await page.mouse.click(colt.x, colt.y);
  await expect(noduri).toHaveAttribute('data-ales', '0');
  // Focusul pe un rând (Alt + E): Delete nu scoate nodul, Escape închide meniul și nu lasă nodul.
  await page.keyboard.press('Alt+e');
  await expect(rand(page, 'istoric.anuleaza')).toBeFocused();
  await page.keyboard.press('Delete');
  await expect(noduri).toHaveAttribute('data-noduri', '4');
  await page.keyboard.press('Escape');
  await expect(meniu(page)).toHaveCount(0);
  await expect(noduri).toHaveAttribute('data-ales', '0');
  // Focusul pe pagină (clicul pe separator): la fel.
  await titlu(page, 'Editare').click();
  await page.locator('.meniu-clasic > .meniu-separator').first().click({ force: true });
  await page.keyboard.press('Delete');
  await expect(noduri).toHaveAttribute('data-noduri', '4');
  await page.keyboard.press('Escape');
  await expect(meniu(page)).toHaveCount(0);
  await expect(noduri).toHaveAttribute('data-ales', '0');
});

test('cu un meniu deschis, Ctrl+Z îl închide și anulează nodul căii Pen, nu documentul (recenzia lui 28.2↑-17)', async ({ page }) => {
  await deschide(page);
  await page.locator('[data-unealta="pen"]').click();
  await page.mouse.click(600, 420);
  await page.mouse.click(700, 440);
  await page.mouse.click(700, 520);
  const pen = page.getByTestId('pen');
  await expect(pen).toHaveAttribute('data-noduri', '3');
  await titlu(page, 'Editare').click();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  // Tastele ținute singure (Shift, Ctrl, Alt) nu închid meniul și nu mută nimic.
  for (const t of ['Shift', 'Control', 'Alt']) await page.keyboard.press(t);
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await page.keyboard.press('Control+z');
  await expect(meniu(page)).toHaveCount(0);
  await expect(pen).toHaveAttribute('data-noduri', '2');
});

/** Calea Pen cu trei noduri, peste un cerc al documentului (anularea documentului l-ar scoate). */
async function caleCuTreiNoduri(page: Page) {
  await adauga(page, 'cerc');
  const cercuri = page.getByTestId('lista-vectori').locator('button[data-instanta]');
  const inainte = await cercuri.count();
  expect(inainte).toBeGreaterThan(0);
  await page.locator('[data-unealta="pen"]').click();
  await page.mouse.click(600, 420);
  await page.mouse.click(700, 440);
  await page.mouse.click(700, 520);
  const pen = page.getByTestId('pen');
  await expect(pen).toHaveAttribute('data-noduri', '3');
  return { pen, cercuri, inainte };
}

test('meniul deschis din tastatură de pe pagină: Ctrl+Z îl închide și anulează nodul căii Pen, nu documentul (recenzia lui 28.2↑-18)', async ({ page }) => {
  await deschide(page);
  const { pen, cercuri, inainte } = await caleCuTreiNoduri(page);
  // Focusul pe pagină (pânza n-are focus): Alt + E deschide Editare cu focusul pe primul rând; locul de întoarcere e `body`.
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await page.keyboard.press('Alt+e');
  await expect(rand(page, 'istoric.anuleaza')).toBeFocused();
  await page.keyboard.press('Control+z');
  await expect(meniu(page)).toHaveCount(0);
  await expect(pen).toHaveAttribute('data-noduri', '2');
  await expect(cercuri).toHaveCount(inainte);
});

test('meniul deschis cu un clic ca în Safari: Ctrl+Z îl închide și anulează nodul căii Pen (recenzia lui 28.2↑-18)', async ({ page }) => {
  await deschide(page);
  const { pen, cercuri, inainte } = await caleCuTreiNoduri(page);
  await clicSafari(page, '[data-loc="meniuri"] [data-meniu="clasic.meniu.editare"]');
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await page.keyboard.press('Control+z');
  await expect(meniu(page)).toHaveCount(0);
  await expect(pen).toHaveAttribute('data-noduri', '2');
  await expect(cercuri).toHaveCount(inainte);
});

test('pe un meniu deja deschis, jos sau Alt + litera cu focusul pe pagină duc focusul pe primul rând (recenzia lui 28.2↑-18)', async ({ page }) => {
  await deschide(page);
  const pePagina = () => page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await page.keyboard.press('Alt+e');
  await expect(rand(page, 'istoric.anuleaza')).toBeFocused();
  await pePagina();
  await page.keyboard.press('ArrowDown');
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await expect(rand(page, 'istoric.anuleaza')).toBeFocused();
  await pePagina();
  await page.keyboard.press('Alt+e');
  await expect(rand(page, 'istoric.anuleaza')).toBeFocused();
  // Nimic agățat: în Vectori, după jos de pe pagină, mausul pe submeniul Aliniere îl deschide cu focusul pe titlul lui, nu
  // pe primul rând al meniului (o cerere rămasă ar fi mutat focusul pe Unelte, la randarea submeniului).
  await page.keyboard.press('Escape');
  await page.keyboard.press('Alt+v');
  await expect(page.locator('.meniu-clasic [data-sub="clasic.sub.unelte"]')).toBeFocused();
  await pePagina();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.meniu-clasic [data-sub="clasic.sub.unelte"]')).toBeFocused();
  await page.locator('.meniu-clasic [data-sub="clasic.sub.aliniere"]').hover();
  await expect(page.locator('.meniu-clasic [data-sub="clasic.sub.aliniere"]')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.meniu-clasic [data-sub="clasic.sub.aliniere"]')).toBeFocused();
});

test('un câmp care își ia singur focusul închide meniul, și de pe pagină; Escape e al câmpului', async ({ page }) => {
  await deschide(page);
  await titlu(page, 'Editare').click();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  // Focusul pe `body`, apoi un câmp care își ia singur focusul (ca un dialog nemodal cu autofocus): de pe `body` nu pleacă
  // niciun `focusout`, dar câmpul primește `focusin`, deci meniul se închide.
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const c = document.createElement('input');
    c.id = 'camp-proba';
    (window as unknown as { escCamp: number }).escCamp = 0;
    c.addEventListener('keydown', (e) => { if (e.key === 'Escape') (window as unknown as { escCamp: number }).escCamp++; });
    document.body.append(c);
    c.focus();
  });
  await expect(page.locator('#camp-proba')).toBeFocused();
  await expect(meniu(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => (window as unknown as { escCamp: number }).escCamp)).toBe(1);
});

test('paleta deschisă peste un meniu deschis cu mausul: meniul se închide, iar Enter și Escape sunt ale paletei (recenzia lui 28.2↑-13)', async ({ page }) => {
  await deschide(page);
  const vectori = page.getByTestId('lista-vectori').locator('button[data-instanta]');
  await expect(vectori).toHaveCount(0);
  await titlu(page, 'Editare').click();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await page.keyboard.press('Control+k');
  const paleta = page.getByRole('dialog', { name: 'Paleta de comenzi' });
  await expect(paleta).toBeVisible();
  await expect(meniu(page)).toHaveCount(0);
  // Escape închide paleta (nu un meniu din spate), iar focusul se întoarce în pagină, în afara paletei.
  await page.keyboard.press('Escape');
  await expect(paleta).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement !== null && document.activeElement.closest('[role="dialog"]') === null)).toBe(true);
  // Din nou, cu Enter: comanda aleasă rulează.
  await titlu(page, 'Editare').click();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await expect(meniu(page)).toHaveCount(0);
  await paleta.getByRole('combobox').fill('Adaugă cerc');
  await expect(page.locator('[id="paleta-document.adauga-cerc"]')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(paleta).toHaveCount(0);
  await expect(vectori).toHaveCount(1);
});

test('Mașina: rândurile ei sunt oprite cât fereastra n-a fost deschisă, cu motivul; după, vin din registru', async ({ page }) => {
  await deschide(page);
  await titlu(page, 'Mașina').click();
  await expect(rand(page, 'masina.porneste')).toHaveAttribute('aria-disabled', 'true');
  await expect(rand(page, 'masina.porneste')).toContainText('Deschide întâi fereastra Mașina');
  await rand(page, 'vedere.masina').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  // Bara de meniuri rămâne în fereastra Mașina; montat panoul, rândurile Mașinii vin din registru, cu motivul lor. Meniul își
  // citește rândurile la deschidere, deci se deschide după ce panoul a venit.
  await expect(page.locator('.fereastra-masina').getByRole('button', { name: /Conectează/ }).first()).toBeVisible();
  await titlu(page, 'Mașina').click();
  await expect(rand(page, 'masina.porneste')).toContainText('Leagă întâi mașina');
  await expect(rand(page, 'masina.conecteaza-wifi')).toHaveAttribute('aria-disabled', 'false');
});

test('tastatura: Alt + V deschide Vectori pe primul rând; săgețile; dreapta deschide un submeniu; Enter rulează; Escape întoarce focusul', async ({ page }) => {
  await deschide(page);
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Alt+v');
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.vectori');
  // Primul rând e submeniul Unelte: dreapta îl deschide, cu focusul pe prima unealtă; stânga se întoarce.
  await expect(page.locator('.meniu-clasic [data-sub="clasic.sub.unelte"]')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.submeniu [data-actiune="unealta.selectie"]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.submeniu [data-actiune="unealta.noduri"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(meniu(page)).toHaveCount(0);
  await expect(page.locator('[data-actiune="unealta.noduri"][aria-pressed="true"], [data-unealta="noduri"][aria-pressed="true"]').first()).toBeVisible();
  // Focusul s-a întors unde era.
  await expect(page.locator('[data-actiune="import.svg"]')).toBeFocused();
  // F10: focusul pe Fișier; dreapta trece pe Editare; jos îl deschide; Escape închide și lasă focusul pe Editare; încă un
  // Escape îl întoarce unde era.
  await page.keyboard.press('F10');
  await expect(titlu(page, 'Fișier')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(titlu(page, 'Editare')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await expect(rand(page, 'istoric.anuleaza')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(meniu(page)).toHaveCount(0);
  await expect(titlu(page, 'Editare')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-actiune="import.svg"]')).toBeFocused();
});

test('Ajutor › Manualul deschide manualul; un clic în afara barei închide meniul', async ({ page }) => {
  await deschide(page);
  await titlu(page, 'Ajutor').click();
  await expect(meniu(page)).toBeVisible();
  await page.mouse.click(640, 500);
  await expect(meniu(page)).toHaveCount(0);
  await titlu(page, 'Ajutor').click();
  await rand(page, 'ajutor.manual').click();
  await expect(page.getByRole('dialog', { name: /Manual/ })).toBeVisible();
});

test('în Insule nu e nicio bară de meniuri; Alt + F rămâne al browserului', async ({ page }) => {
  // Ascultătorul probei stă pe `window`, la captură, pus înaintea aplicației: vede tasta oricum ar opri-o aplicația
  // (recenzia lui 28.2↑-12). Se uită după toate ascultătoarele, la `setTimeout`.
  await page.addInitScript(() => {
    const w = window as unknown as { oprite: string[]; vazute: string[] };
    w.oprite = [];
    w.vazute = [];
    window.addEventListener('keydown', (e) => {
      w.vazute.push(e.key);
      setTimeout(() => { if (e.defaultPrevented) w.oprite.push(e.key); }, 0);
    }, true);
  });
  await page.goto('/');
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await expect(page.locator('[role="menubar"]')).toHaveCount(0);
  // Alt + F: aplicația nu-l ia (nicio oprire a lui, niciun meniu deschis), deci rămâne al browserului.
  await page.keyboard.press('Alt+f');
  await expect.poll(() => page.evaluate(() => (window as unknown as { vazute: string[] }).vazute)).toContain('f');
  await expect.poll(() => page.evaluate(() => (window as unknown as { oprite: string[] }).oprite)).toEqual([]);
  await expect(page.locator('.meniu-clasic')).toHaveCount(0);
});

test('un clic pe un titlu, apoi Enter pe un rând care deschide o fereastră: la Escape, focusul revine pe titlu (recenzia lui 28.1↑v-6)', async ({ page }) => {
  test.setTimeout(60_000); // patru ferestre aduse la cerere
  await deschide(page);
  // Focusul revine doar cu modulul editării montat (`focusInapoi`).
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await adauga(page, 'cerc'); // „Exportă” cere forme pe foaie
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  const cazuri = [
    { titlu: 'Fișier', rand: 'vedere.setari', fereastra: page.getByTestId('dialog-setari') },
    { titlu: 'Fișier', rand: 'vedere.aspect', fereastra: page.getByTestId('dialog-aspect') },
    { titlu: 'Fișier', rand: 'export.gcode', fereastra: page.locator('[aria-modal="true"]').first() },
    { titlu: 'Ajutor', rand: 'ajutor.manual', fereastra: page.getByTestId('manual') },
  ];
  for (const c of cazuri) {
    await titlu(page, c.titlu).click();
    await expect(meniu(page)).toBeVisible();
    await rand(page, c.rand).focus();
    await page.keyboard.press('Enter');
    await expect(c.fereastra).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(c.fereastra).toHaveCount(0);
    await expect(titlu(page, c.titlu), c.rand).toBeFocused();
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  }
});

test('un clic pe al doilea titlu, ← pe „Fișier”, Enter pe „Setări…”: la Escape, focusul revine pe „Fișier” (recenzia lui 28.1↑v-7)', async ({ page }) => {
  await deschide(page);
  await expect(page.locator('[data-editare="lipire"]').first()).toBeAttached();
  await titlu(page, 'Editare').click();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await page.keyboard.press('ArrowLeft');
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.fisier');
  await rand(page, 'vedere.setari').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('dialog-setari')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await expect(titlu(page, 'Fișier')).toBeFocused();
});
