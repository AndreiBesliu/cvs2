import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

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

test('un meniu deschis nu rămâne fără focus: titlul îl ia și la un clic fără focus (Safari); focusul plecat îl închide', async ({ page }) => {
  await deschide(page);
  // Ca în Safari, unde un clic nu focusează butonul: titlul primește doar `click`, iar meniul deschis are focusul pe el.
  await page.locator('body').focus();
  await titlu(page, 'Vectori').dispatchEvent('click');
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.vectori');
  await expect(titlu(page, 'Vectori')).toBeFocused();
  // Mausul pe un rând îl focusează; trecut pe alt titlu, focusul îl urmează.
  const unelte = page.locator('.meniu-clasic [data-sub="clasic.sub.unelte"]');
  await unelte.hover();
  await expect(unelte).toBeFocused();
  await titlu(page, 'Editare').hover();
  await expect(titlu(page, 'Editare')).toBeFocused();
  // Focusul plecat din bară și din meniuri (aici, programat, ca după un clic pe pânză) închide meniul.
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await expect(meniu(page)).toHaveCount(0);
  // Un rând al unui submeniu, focusat din tastatură, pleacă sub maus (mausul pe un rând al meniului închide submeniul):
  // focusul merge pe rândul de sub maus, nu pe `body`.
  await page.keyboard.press('Alt+v');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.submeniu [data-actiune="unealta.selectie"]')).toBeFocused();
  await rand(page, 'vectori.verifica').hover();
  await expect(page.locator('.submeniu')).toHaveCount(0);
  await expect(rand(page, 'vectori.verifica')).toBeFocused();
  // Aplicația devenită inertă (un dialog al ei) închide meniul, și cu focusul încă în bară.
  await page.keyboard.press('Escape');
  await titlu(page, 'Editare').click();
  await expect(meniu(page)).toHaveAttribute('data-meniu-deschis', 'clasic.meniu.editare');
  await page.evaluate(() => { document.querySelector('[data-loc="meniuri"]')?.setAttribute('inert', ''); });
  await expect(meniu(page)).toHaveCount(0);
  await page.evaluate(() => { document.querySelector('[data-loc="meniuri"]')?.removeAttribute('inert'); });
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
  // Escape închide paleta (nu un meniu din spate), iar focusul se întoarce în pagină.
  await page.keyboard.press('Escape');
  await expect(paleta).toHaveCount(0);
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
