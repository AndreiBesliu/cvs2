import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';
import { scrieCvs2 } from '../../src/app/fisierCvs2.ts';
import { jsonCanonic } from '../../src/model/jsonCanonic.ts';
import { adauga, deschideMeniulContului } from '../e2e/ajutor-panza.ts';

/**
 * Proiectele în cont, în fereastra „Proiectele” (ADR 0371 §1–§3, felia 15.C↑e-3), cap-coadă, pe emulatoarele Auth,
 * Firestore, Functions și Storage: două browsere ale aceluiași cont. Un proiect cu o imagine pe foaie, salvat în cont din A,
 * se aduce în B (cu imaginea, pusă în baza imaginilor), legat de cel din cont; o schimbare salvată din B face versiunea 2,
 * iar imaginea nu se urcă a doua oară; A, schimbat și el, află la salvare că în cont e o versiune mai nouă și o scrie pe a
 * lui ca versiunea 3. Nimic nu se îmbină.
 */

const PROIECT = 'demo-cncvs2';
const FS = `http://127.0.0.1:8085/v1/projects/${PROIECT}/databases/(default)/documents`;
const AUTH = 'http://127.0.0.1:9095';
const CONFIG = {
  instanta: 'local',
  firebase: { apiKey: 'demo-cheie', authDomain: `${PROIECT}.firebaseapp.com`, projectId: PROIECT, appId: '1:1:web:1' },
  emulatoare: { auth: AUTH, firestore: '127.0.0.1:8085', functions: '127.0.0.1:5005' },
};
/** Prima chemare a unui callable pornește lucrătorul lui în emulator (secunde). */
const LENT = { timeout: 30_000 };

test.use({ locale: 'ro-RO' });

test.beforeEach(async () => {
  await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`${AUTH}/emulator/v1/projects/${PROIECT}/accounts`, { method: 'DELETE' });
});

async function clientConfirmat(email: string, parola: string): Promise<string> {
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-cheie`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: parola, returnSecureToken: true }),
  });
  expect(r.status, await r.clone().text()).toBe(200);
  const { localId } = (await r.json()) as { localId: string };
  const c = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROIECT}/accounts:update`, {
    method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ localId, emailVerified: true }),
  });
  expect(c.status, await c.clone().text()).toBe(200);
  return localId;
}

async function deschide(page: Page): Promise<void> {
  await page.route('**/config.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(CONFIG) }));
  await page.goto('/');
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
}

async function intra(page: Page): Promise<void> {
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="intra"]').click();
  const d = page.getByTestId('dialog-cont');
  await d.locator('[data-camp="cont-email"]').fill('ana@exemplu.ro');
  await d.locator('[data-camp="cont-parola"]').fill('parola-buna-1');
  await d.locator('[data-buton="cont-intra"]').click();
  await expect(d.locator('[data-cont="intrat"]')).toBeVisible(LENT);
  await d.locator('[data-buton="inchide-cont"]').click();
}

const fereastra = (page: Page) => page.getByTestId('dialog-proiecte');
const exact = (nume: string): RegExp => new RegExp(`^${nume.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const carton = (page: Page, nume: string) => fereastra(page).locator('[data-proiect]').filter({ has: page.locator('.proiect-nume', { hasText: exact(nume) }) });
const dinCont = (page: Page) => page.getByTestId('proiecte-cont');
const stare = (page: Page) => page.getByTestId('proiecte-stare');
// Un lucru care nu trebuie să se întâmple (o fereastră adusă la cerere, o ștergere) nu se vede la prima privire:
// numărul trebuie să rămână același o vreme, nu doar să fie așa în clipa întrebării.
async function ramane(loc: Locator, n: number, ms = 2_000): Promise<void> {
  const pana = Date.now() + ms;
  while (Date.now() < pana) {
    expect(await loc.count()).toBe(n);
    await new Promise((r) => setTimeout(r, 100));
  }
}

async function deschideFereastra(page: Page): Promise<void> {
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+o');
  await expect(fereastra(page)).toBeVisible();
  await expect(fereastra(page).locator('[data-proiect]').first()).toBeVisible();
}

/** Textul ultimei versiuni a proiectului de la pornire (`proiect`), cum îl ține browserul. */
async function textTinut(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const v = await new Promise<unknown>((ok, eroare) => {
      const r = db.transaction('versiuni').objectStore('versiuni').openCursor(IDBKeyRange.bound(['proiect', 0], ['proiect', Number.MAX_SAFE_INTEGER]), 'prev');
      r.onsuccess = () => { ok(r.result?.value); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return typeof v === 'string' ? v : '';
  });
}

/** Imaginea din baza imaginilor a browserului, cu tipul, mărimea în pixeli și octeții ei; null dacă lipsește. */
async function imagineaDin(page: Page, cheie: string): Promise<{ tip: string; latimePx: number; inaltimePx: number; marime: number } | null> {
  return page.evaluate(async (k) => {
    // Baza nu se face din probă: dacă nu există, deschiderea se anulează (altfel aplicația ar găsi o bază goală, fără magazin).
    const db = await new Promise<IDBDatabase | null>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-imagini');
      r.onupgradeneeded = () => { r.transaction?.abort(); };
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { if (r.error?.name === 'AbortError') ok(null); else eroare(r.error); };
    });
    if (!db) return null;
    if (!db.objectStoreNames.contains('imagini')) {
      db.close();
      return null;
    }
    const x = await new Promise<{ tip: string; latimePx: number; inaltimePx: number; octeti: Blob } | undefined>((ok, eroare) => {
      const r = db.transaction('imagini').objectStore('imagini').get(k);
      r.onsuccess = () => { ok(r.result as never); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return x ? { tip: x.tip, latimePx: x.latimePx, inaltimePx: x.inaltimePx, marime: x.octeti.size } : null;
  }, cheie);
}

/** Câte fișiere ține contul (scheletele versiunilor și resursele, fiecare o dată), citite pe server. */
async function fisiereInCont(uid: string): Promise<number> {
  const r = await fetch(`${FS}/conturi/${uid}/fisiereProiecte?pageSize=300`, { headers: { Authorization: 'Bearer owner' } });
  const j = (await r.json()) as { documents?: unknown[] };
  return (j.documents ?? []).length;
}

async function alDoilea(browser: Browser): Promise<{ readonly page: Page; readonly inchide: () => Promise<void> }> {
  const ctx = await browser.newContext({ locale: 'ro-RO', baseURL: 'http://localhost:4173', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  return { page, inchide: () => ctx.close() };
}

test('două browsere ale aceluiași cont: salvarea în cont, aducerea cu imaginea, versiunea din B și „Scrie ca versiune nouă” în A', async ({ page, browser }) => {
  // Două browsere, emulatoarele și câteva urcări: mai mult decât limita obișnuită a unei probe.
  test.setTimeout(150_000);
  const uid = await clientConfirmat('ana@exemplu.ro', 'parola-buna-1');
  await deschide(page);
  await intra(page);
  // A: un proiect cu un dreptunghi și o imagine pe foaie, adus dintr-un fișier `.cvs2` făcut aici.
  const png = Buffer.from(await page.evaluate(async () => {
    const c = new OffscreenCanvas(4, 2), g = c.getContext('2d');
    if (!g) throw new Error('fără 2D');
    g.fillStyle = '#c33';
    g.fillRect(0, 0, 4, 2);
    return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer())];
  }));
  const sursa = createHash('sha256').update(png).digest('hex');
  await adauga(page, 'dreptunghi');
  await expect.poll(() => textTinut(page)).toContain('"piese":[{');
  const doc = JSON.parse(await textTinut(page)) as { schema: number; foi: Array<Record<string, unknown>> };
  doc.foi[0] = { ...doc.foi[0], imagini: [{ id: 'img1', sursa, nume: 'poza.png', x: 10, y: 10, latime: 40, inaltime: 20, rotire: 0, opacitate: 0.4, vizibila: true, fixata: true }] };
  const scris = scrieCvs2({
    nume: 'Cu poza', data: '2026-12-12T22:00:00.000Z', aplicatie: 'proba', schema: doc.schema, document: jsonCanonic(doc),
    resurse: [{ fel: 'imagine', amprenta: sursa, octeti: new Uint8Array(png), tip: 'image/png', latimePx: 4, inaltimePx: 2 }], miniatura: null, faraResurse: false,
  });
  if (!scris.ok) throw new Error(scris.motiv);
  await deschideFereastra(page);
  // Contul încă n-are proiecte.
  await expect(dinCont(page).locator('[data-cont-gol]')).toBeVisible(LENT);
  await fereastra(page).locator('[data-camp="fisier-proiect"]').setInputFiles({ name: 'cu-poza.cvs2', mimeType: 'application/octet-stream', buffer: Buffer.from(scris.octeti) });
  await expect(stare(page)).toHaveText('Am adus din fișier proiectul „Cu poza”.');

  // A îl salvează în cont: versiunea 1, cu scheletul și imaginea (două fișiere în cont).
  await carton(page, 'Cu poza').locator('[data-buton="salveaza-cont"]').click();
  await expect(stare(page)).toHaveText('„Cu poza” e în cont: versiunea 1.', LENT);
  await expect(carton(page, 'Cu poza').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'la-zi');
  await expect(carton(page, 'Cu poza').locator('[data-cont-stare]')).toHaveText('În cont, la zi');
  await expect(dinCont(page).locator('[data-proiect-cont]')).toHaveCount(1);
  await expect(dinCont(page).locator('[data-proiect-cont] .proiect-nume')).toHaveText('Cu poza');
  await expect(dinCont(page).locator('[data-cont-versiune]')).toHaveAttribute('data-cont-versiune', '1');
  expect(await fisiereInCont(uid)).toBe(2);
  // Un proiect nelegat de cont n-are stare pe cartonaș.
  await expect(fereastra(page).locator('[data-proiect]:not(:has(.proiect-nume:text-is("Cu poza"))) [data-cont-stare]')).toHaveCount(0);

  const b2 = await alDoilea(browser);
  try {
    const b = b2.page;
    await deschide(b);
    await intra(b);
    expect(await imagineaDin(b, sursa)).toBeNull();
    // B: „Adu aici” îl pune în listă, cu imaginea în baza imaginilor, legat de cel din cont.
    await deschideFereastra(b);
    await expect(dinCont(b).locator('[data-proiect-cont]')).toHaveCount(1, LENT);
    await dinCont(b).locator('[data-buton="adu-aici"]').click();
    await expect(stare(b)).toHaveText('„Cu poza” a fost adus din cont și e legat de proiectul de acolo.', LENT);
    await expect(carton(b, 'Cu poza').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'la-zi');
    expect(await imagineaDin(b, sursa)).toEqual({ tip: 'image/png', latimePx: 4, inaltimePx: 2, marime: png.length });
    // Deschis, e proiectul din A: dreptunghiul și imaginea, fără „lipsă”.
    await carton(b, 'Cu poza').locator('[data-buton="deschide"]').click();
    await expect(b).toHaveTitle('Cu poza · CNC Vector Studio');
    await expect(b.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(1);
    await expect(b.getByTestId('prop-imagini')).toBeVisible();
    await expect(b.locator('[data-motiv="imagine-lipsa"]')).toHaveCount(0);
    // B îl schimbă și îl salvează în cont: versiunea 2; imaginea nu se urcă din nou (doar scheletul nou).
    await adauga(b, 'cerc');
    await expect(b.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(2);
    await deschideFereastra(b);
    await expect(carton(b, 'Cu poza').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'aici-mai-nou', LENT);
    await carton(b, 'Cu poza').locator('[data-buton="salveaza-cont"]').click();
    await expect(stare(b)).toHaveText('„Cu poza” e în cont: versiunea 2.', LENT);
    expect(await fisiereInCont(uid)).toBe(3);
  } finally {
    await b2.inchide();
  }

  // A, schimbat și el: cartonașul spune că s-a lucrat și aici, și acolo; salvarea întreabă, nimic nu se scrie.
  await fereastra(page).locator('[data-buton="inchide"]').click();
  await fereastra(page).waitFor({ state: 'hidden' });
  await deschideFereastra(page);
  await carton(page, 'Cu poza').locator('[data-buton="deschide"]').click();
  await expect(page).toHaveTitle('Cu poza · CNC Vector Studio');
  await adauga(page, 'dreptunghi');
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(2);
  await deschideFereastra(page);
  await expect(carton(page, 'Cu poza').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'ambele', LENT);
  await carton(page, 'Cu poza').locator('[data-buton="salveaza-cont"]').click();
  const intrebare = page.getByTestId('proiecte-conflict');
  await expect(intrebare).toContainText('În cont, „Cu poza” are versiunea 2', LENT);
  await expect(intrebare.locator('[data-buton="conflict-renunta"]')).toBeFocused();
  await expect(dinCont(page).locator('[data-cont-versiune]')).toHaveAttribute('data-cont-versiune', '2');
  // „Scrie ca versiune nouă”: a lui A e versiunea 3; cea din B rămâne în lista versiunilor din cont.
  await intrebare.locator('[data-buton="conflict-scrie"]').click();
  await expect(stare(page)).toHaveText('„Cu poza” e în cont: versiunea 3.', LENT);
  await expect(intrebare).toHaveCount(0);
  await expect(carton(page, 'Cu poza').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'la-zi');
  await expect(dinCont(page).locator('[data-cont-versiune]')).toHaveAttribute('data-cont-versiune', '3');
  expect(await fisiereInCont(uid)).toBe(4);
});

test('versiunile și coșul din cont: o versiune veche adusă nelegată, ștergerea, readucerea, ștergerea de tot și salvarea din nou', async ({ page }) => {
  // Emulatoarele și câteva urcări și aduceri: mai mult decât limita obișnuită a unei probe.
  test.setTimeout(120_000);
  const uid = await clientConfirmat('ana@exemplu.ro', 'parola-buna-1');
  await deschide(page);
  await intra(page);
  await adauga(page, 'dreptunghi');
  await expect.poll(() => textTinut(page)).toContain('"piese":[{');
  // Versiunea 1, cu un dreptunghi; versiunea 2, cu un cerc în plus.
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="salveaza-cont"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” e în cont: versiunea 1.', LENT);
  await fereastra(page).locator('[data-buton="inchide"]').click();
  await fereastra(page).waitFor({ state: 'hidden' });
  await adauga(page, 'cerc');
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(2);
  await deschideFereastra(page);
  await expect(carton(page, 'Proiect 1').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'aici-mai-nou', LENT);
  await carton(page, 'Proiect 1').locator('[data-buton="salveaza-cont"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” e în cont: versiunea 2.', LENT);
  expect(await fisiereInCont(uid)).toBe(2);

  // Lista versiunilor din cont: cea mai nouă întâi, fără buton; versiunea 1 vine ca proiect nou, nelegat.
  const randCont = dinCont(page).locator('[data-proiect-cont]');
  const idCont = await randCont.getAttribute('data-proiect-cont');
  expect(idCont).toMatch(/^[A-Za-z0-9]{8,}$/);
  await randCont.locator('[data-buton="versiuni-cont"]').click();
  await expect(randCont.locator('[data-buton="versiuni-cont"]')).toHaveAttribute('aria-expanded', 'true');
  const versiuni = randCont.getByTestId('proiecte-cont-versiuni').locator('[data-versiune-cont]');
  await expect(versiuni).toHaveCount(2);
  await expect(versiuni.nth(0)).toHaveAttribute('data-versiune-cont', '2');
  await expect(versiuni.nth(0)).toContainText('cea de acum');
  await expect(versiuni.nth(0).locator('[data-buton="adu-versiunea"]')).toHaveCount(0);
  await versiuni.nth(1).locator('[data-buton="adu-versiunea"]').click();
  await expect(stare(page)).toHaveText('Versiunea 1 a lui „Proiect 1” e acum proiectul „Proiect 1 (versiunea 1 din cont)”, nelegat de cont.', LENT);
  await expect(carton(page, 'Proiect 1 (versiunea 1 din cont)')).toHaveCount(1);
  await expect(carton(page, 'Proiect 1 (versiunea 1 din cont)').locator('[data-cont-stare]')).toHaveCount(0);
  await expect(carton(page, 'Proiect 1').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'la-zi');
  // Deschis, are doar dreptunghiul versiunii 1.
  await carton(page, 'Proiect 1 (versiunea 1 din cont)').locator('[data-buton="deschide"]').click();
  await expect(page).toHaveTitle('Proiect 1 (versiunea 1 din cont) · CNC Vector Studio');
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(1);

  // „Șterge din cont”: proiectul trece în coșul contului; cel din browser rămâne, iar salvarea în cont e refuzată.
  await deschideFereastra(page);
  await expect(dinCont(page).locator('[data-proiect-cont]')).toHaveCount(1, LENT);
  await dinCont(page).locator('[data-proiect-cont] [data-buton="sterge-cont"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” e în coșul contului: se poate readuce 30 de zile.', LENT);
  await expect(dinCont(page).locator('[data-proiect-cont]')).toHaveCount(0);
  await expect(dinCont(page).locator('[data-cont-gol]')).toBeVisible();
  const cos = dinCont(page).getByTestId('proiecte-cont-cos');
  await expect(cos.locator('summary')).toHaveText('Coșul contului (1)');
  await cos.locator('summary').click();
  await expect(cos.locator('[data-proiect-cont-sters] .proiect-cand')).toHaveText('Se mai poate readuce 30 de zile');
  await expect(carton(page, 'Proiect 1').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'in-cos');
  await carton(page, 'Proiect 1').locator('[data-buton="salveaza-cont"]').click();
  await expect(fereastra(page).locator('.proiecte-eroare').first()).toHaveText('„Proiect 1” e în coșul contului, deci nu se poate salva acolo.', LENT);

  // „Readu”: înapoi în cont, la zi.
  await cos.locator('[data-buton="readu-cont"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” e din nou în cont.', LENT);
  await expect(cos).toHaveCount(0);
  await expect(dinCont(page).locator('[data-proiect-cont]')).toHaveCount(1);
  await expect(carton(page, 'Proiect 1').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'la-zi');

  // Șters din nou, apoi de tot, după întrebare (o dată „Renunță”).
  await dinCont(page).locator('[data-proiect-cont] [data-buton="sterge-cont"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” e în coșul contului: se poate readuce 30 de zile.', LENT);
  await cos.locator('summary').click();
  await cos.locator('[data-buton="sterge-de-tot-cont"]').click();
  await expect(cos.locator('[data-intrebare]')).toContainText('Ștergi de tot „Proiect 1” din cont');
  await cos.locator('[data-buton="nu-sterge-cont"]').click();
  await expect(cos.locator('[data-intrebare]')).toHaveCount(0);
  await cos.locator('[data-buton="sterge-de-tot-cont"]').click();
  await cos.locator('[data-buton="da-sterge-cont"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” nu mai e în cont. Spațiul lui se întoarce la curățarea de noapte.', LENT);
  await expect(cos).toHaveCount(0);
  await expect(dinCont(page).locator('[data-cont-gol]')).toBeVisible();
  await expect(carton(page, 'Proiect 1').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'lipsa');

  // Salvat din nou, e iar în cont, ca versiunea 1, cu același id. Scheletele celor două versiuni șterse rămân până la
  // curățarea de noapte; al versiunii noi e un fișier nou (alte date în manifest).
  await carton(page, 'Proiect 1').locator('[data-buton="salveaza-cont"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” e în cont: versiunea 1.', LENT);
  await expect(carton(page, 'Proiect 1').locator('[data-cont-stare]')).toHaveAttribute('data-cont-stare', 'la-zi');
  await expect(dinCont(page).locator('[data-cont-versiune]')).toHaveAttribute('data-cont-versiune', '1');
  await expect(dinCont(page).locator('[data-proiect-cont]')).toHaveAttribute('data-proiect-cont', idCont ?? '');
  expect(await fisiereInCont(uid)).toBe(3);
});

test('pe telefon: proiectele din cont la pornire, proiectul adus doar de citit, „Trimite la mașină” cu programul calculatorului', async ({ page, browser }) => {
  // Două browsere, emulatoarele, două exporturi: mai mult decât limita obișnuită a unei probe.
  test.setTimeout(150_000);
  await clientConfirmat('ana@exemplu.ro', 'parola-buna-1');
  // Calculatorul: un dreptunghi, salvat în cont; programul lui, exportat aici.
  await deschide(page);
  await intra(page);
  await adauga(page, 'dreptunghi');
  await expect.poll(() => textTinut(page)).toContain('"piese":[{');
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="salveaza-cont"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” e în cont: versiunea 1.', LENT);
  // Pe calculator, cartonașul n-are „Trimite la mașină” (exportul e în bară).
  await expect(fereastra(page).locator('[data-buton="trimite-masina"]')).toHaveCount(0);
  await fereastra(page).locator('[data-buton="inchide"]').click();
  await fereastra(page).waitFor({ state: 'hidden' });
  await page.locator('[data-actiune="export.gcode"]').click();
  const pePc = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const shaPc = createHash('sha256').update(readFileSync(await (await pePc).path())).digest('hex');

  const ctx = await browser.newContext({ locale: 'ro-RO', baseURL: 'http://localhost:4173', serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
  try {
    const b = await ctx.newPage();
    await deschide(b);
    // Fără cont, telefonul pornește pe planșă, cum pornea.
    await expect(fereastra(b)).toHaveCount(0);
    await intra(b);
    // Cu contul deschis, pornirea pe o planșă goală arată proiectele din cont, cu secțiunea lor în vedere.
    await b.reload();
    await expect(fereastra(b)).toBeVisible(LENT);
    await expect(dinCont(b).locator('[data-proiect-cont] .proiect-nume')).toHaveText('Proiect 1', LENT);
    await expect(b.locator('#proiecte-cont-titlu')).toBeFocused();
    await dinCont(b).locator('[data-buton="adu-aici"]').click();
    await expect(stare(b)).toHaveText('„Proiect 1 (2)” a fost adus din cont și e legat de proiectul de acolo.', LENT);
    await carton(b, 'Proiect 1 (2)').locator('[data-buton="deschide"]').click();
    await expect(b).toHaveTitle('Proiect 1 (2) · CNC Vector Studio');
    // Pe o planșă plină, fereastra nu se mai deschide singură; proiectul din cont e doar de citit.
    await expect(b.getByTestId('proiect')).toHaveText('Pe telefon, un proiect din cont e doar de citit: îl schimbi pe calculator, iar de aici îl trimiți la mașină.', LENT);
    await ramane(fereastra(b), 0);
    // Ștergerea e refuzată: dreptunghiul rămâne.
    const forme = b.getByTestId('lista-vectori').locator('button[data-instanta]');
    await expect(forme).toHaveCount(1);
    await forme.first().click();
    await expect(forme.first()).toHaveAttribute('aria-pressed', 'true');
    await b.keyboard.press('Delete');
    await ramane(forme, 1);
    // „Trimite la mașină”, de pe cartonașul proiectului filei: exportul cu butonul lui, apoi programul în Mașina.
    await b.locator('[data-actiune="import.svg"]').focus();
    await b.keyboard.press('Control+o');
    await expect(fereastra(b)).toBeVisible();
    await carton(b, 'Proiect 1 (2)').locator('[data-buton="trimite-masina"]').click();
    await expect(fereastra(b)).toHaveCount(0);
    await expect(b.locator('[data-buton="exporta"]')).toHaveText('Trimite la mașină');
    const peTelefon = b.waitForEvent('download');
    await b.locator('[data-buton="exporta"]').click();
    const shaTel = createHash('sha256').update(readFileSync(await (await peTelefon).path())).digest('hex');
    // Același program, octet cu octet, ca pe calculator; Mașina îl are, cu aceeași amprentă.
    expect(shaTel).toBe(shaPc);
    await expect(b.locator('.masina-sha')).toHaveAttribute('data-sha', shaPc, LENT);
  } finally {
    await ctx.close();
  }
});

test.describe('interfața în engleză', () => {
  test.use({ locale: 'en-US' });

  // Felia 3.Bw-4 (ADR 0156): refuzul serverului se spune în limba omului, după codul lui, nu cu mesajul în română.
  test('un refuz al contului (rata salvărilor) e în engleză', async ({ page }) => {
    const uid = await clientConfirmat('ana@exemplu.ro', 'parola-buna-1');
    await deschide(page);
    await intra(page);
    await adauga(page, 'dreptunghi');
    const r = await fetch(`${FS}/conturi/${uid}/sincron/proiecte`, {
      method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: { inFereastra: { integerValue: '60' }, fereastraDe: { integerValue: String(Date.now()) } } }),
    });
    expect(r.status, await r.clone().text()).toBe(200);
    await deschideFereastra(page);
    await carton(page, 'Project 1').locator('[data-buton="salveaza-cont"]').click();
    await expect(fereastra(page).locator('.proiecte-eroare').first()).toHaveText('Too many saves to the account (at most 60 an hour). Try again later.', LENT);
  });
});

test('„Salvează în cont” cu o imagine lipsă din browser întreabă întâi; „Renunță” lasă versiunea din cont, „Salvează fără ele” o face (felia 3.Bv)', async ({ page }) => {
  test.setTimeout(150_000);
  await clientConfirmat('ana@exemplu.ro', 'parola-buna-1');
  await deschide(page);
  await intra(page);
  await adauga(page, 'dreptunghi');
  await expect.poll(() => textTinut(page)).toContain('"piese":[{');
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="salveaza-cont"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” e în cont: versiunea 1.', LENT);
  // O imagine pe foaie, numită de document, dar pe care browserul n-o are: versiunea de acum a proiectului.
  await fereastra(page).locator('.butoane [data-buton="inchide"]').click();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok) => {
      const tx = db.transaction('versiuni', 'readwrite'), m = tx.objectStore('versiuni');
      const c = m.openCursor(IDBKeyRange.bound(['proiect', 0], ['proiect', Number.MAX_SAFE_INTEGER]), 'prev');
      c.onsuccess = () => {
        const d = JSON.parse(String(c.result?.value)) as { rev: number; foi: Array<Record<string, unknown>> };
        d.rev += 1;
        d.foi[0] = { ...d.foi[0], imagini: [{ id: 'img1', sursa: 'a'.repeat(64), nume: 'poza.png', x: 10, y: 10, latime: 40, inaltime: 20, rotire: 0, opacitate: 0.4, vizibila: true, fixata: true }] };
        m.put(JSON.stringify(d), ['proiect', d.rev]);
      };
      tx.oncomplete = () => { ok(); };
    });
    db.close();
  });
  await page.reload();
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await deschideFereastra(page);
  const intreaba = page.getByTestId('proiecte-lipsa');
  await carton(page, 'Proiect 1').locator('[data-buton="salveaza-cont"]').click();
  await expect(intreaba).toContainText('nu e în acest browser', LENT);
  await intreaba.locator('[data-buton="lipsa-renunta"]').click();
  await expect(dinCont(page).locator('[data-cont-versiune]')).toHaveAttribute('data-cont-versiune', '1');
  await carton(page, 'Proiect 1').locator('[data-buton="salveaza-cont"]').click();
  await intreaba.locator('[data-buton="lipsa-da"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” e în cont: versiunea 2.', LENT);
});

/** Un proiect cu o imagine, salvat în cont, apoi cu imaginea ștearsă din browser, o formă în plus și fereastra deschisă. */
async function salveazaFaraImagine(page: Page): Promise<{ readonly sursa: string; readonly png: number }> {
  await adauga(page, 'dreptunghi');
  await expect.poll(() => textTinut(page)).toContain('"piese":[{');
  // Proiectul cu o imagine, adus dintr-un fișier, apoi salvat în cont: scheletul și imaginea.
  const png = Buffer.from(await page.evaluate(async () => {
    const c = new OffscreenCanvas(4, 2), g = c.getContext('2d');
    if (!g) throw new Error('fără 2D');
    g.fillStyle = '#c33';
    g.fillRect(0, 0, 4, 2);
    return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer())];
  }));
  const sursa = createHash('sha256').update(png).digest('hex');
  const doc = JSON.parse(await textTinut(page)) as { schema: number; foi: Array<Record<string, unknown>> };
  doc.foi[0] = { ...doc.foi[0], imagini: [{ id: 'img1', sursa, nume: 'poza.png', x: 10, y: 10, latime: 40, inaltime: 20, rotire: 0, opacitate: 0.4, vizibila: true, fixata: true }] };
  const scris = scrieCvs2({
    nume: 'Cu poza', data: '2026-12-26T12:00:00.000Z', aplicatie: 'proba', schema: doc.schema, document: jsonCanonic(doc),
    resurse: [{ fel: 'imagine', amprenta: sursa, octeti: new Uint8Array(png), tip: 'image/png', latimePx: 4, inaltimePx: 2 }], miniatura: null, faraResurse: false,
  });
  if (!scris.ok) throw new Error(scris.motiv);
  await deschideFereastra(page);
  await fereastra(page).locator('[data-camp="fisier-proiect"]').setInputFiles({ name: 'cu-poza.cvs2', mimeType: 'application/octet-stream', buffer: Buffer.from(scris.octeti) });
  await expect(stare(page)).toHaveText('Am adus din fișier proiectul „Cu poza”.');
  await carton(page, 'Cu poza').locator('[data-buton="salveaza-cont"]').click();
  await expect(stare(page)).toHaveText('„Cu poza” e în cont: versiunea 1.', LENT);
  // Imaginea dispare din browser (curățare, memorie golită), iar proiectul primește o schimbare.
  await page.evaluate(async (k) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-imagini');
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok) => {
      const tx = db.transaction('imagini', 'readwrite');
      tx.objectStore('imagini').delete(k);
      tx.oncomplete = () => { ok(); };
    });
    db.close();
  }, sursa);
  await carton(page, 'Cu poza').locator('[data-buton="deschide"]').click();
  await expect(page).toHaveTitle('Cu poza · CNC Vector Studio');
  await adauga(page, 'cerc');
  await deschideFereastra(page);
  return { sursa, png: png.length };
}

test('„Salvează în cont” cu o imagine pe care browserul n-o mai are, dar contul o are deja: nu întreabă, iar versiunea o numește (felia 3.Bv-2)', async ({ page }) => {
  test.setTimeout(150_000);
  const uid = await clientConfirmat('ana@exemplu.ro', 'parola-buna-1');
  await deschide(page);
  await intra(page);
  await salveazaFaraImagine(page);
  await carton(page, 'Cu poza').locator('[data-buton="salveaza-cont"]').click();
  await expect(stare(page)).toHaveText('„Cu poza” e în cont: versiunea 2.', LENT);
  await expect(page.getByTestId('proiecte-lipsa')).toHaveCount(0);
  // Imaginea e tot în cont, o dată; versiunea nouă o numește (scheletul ei e al treilea fișier).
  expect(await fisiereInCont(uid)).toBe(3);
  await expect(dinCont(page).locator('[data-cont-versiune]')).toHaveAttribute('data-cont-versiune', '2');
});

test('versiunea salvată fără imagine în browser o numește: adusă într-un browser gol, imaginea vine cu ea (felia 3.Bv-3)', async ({ page, browser }) => {
  test.setTimeout(150_000);
  await clientConfirmat('ana@exemplu.ro', 'parola-buna-1');
  await deschide(page);
  await intra(page);
  const { sursa, png } = await salveazaFaraImagine(page);
  await carton(page, 'Cu poza').locator('[data-buton="salveaza-cont"]').click();
  await expect(stare(page)).toHaveText('„Cu poza” e în cont: versiunea 2.', LENT);
  const b2 = await alDoilea(browser);
  try {
    const b = b2.page;
    await deschide(b);
    await intra(b);
    expect(await imagineaDin(b, sursa)).toBeNull();
    await deschideFereastra(b);
    await expect(dinCont(b).locator('[data-cont-versiune]')).toHaveAttribute('data-cont-versiune', '2', LENT);
    await dinCont(b).locator('[data-buton="adu-aici"]').click();
    await expect(stare(b)).toHaveText('„Cu poza” a fost adus din cont și e legat de proiectul de acolo.', LENT);
    expect(await imagineaDin(b, sursa)).toEqual({ tip: 'image/png', latimePx: 4, inaltimePx: 2, marime: png });
  } finally {
    await b2.inchide();
  }
});
