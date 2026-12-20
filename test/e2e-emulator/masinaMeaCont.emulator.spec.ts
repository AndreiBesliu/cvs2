import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';
import { adauga, deschideMeniulContului } from '../e2e/ajutor-panza.ts';

/**
 * „Mașina mea” în cont (ADR 0295, alegerea 3b, felia 28.9↑e), cap-coadă, pe emulatoarele Auth, Firestore și Functions: două
 * browsere ale aceluiași cont. O schimbare din Setări › Mașina mea a primului ajunge în cont (după 2 s fără alta); al doilea o
 * primește singur, în fundal, după intrarea în cont, fără să deschidă Setările, iar fereastra exportului pornește cu ea; același
 * câmp schimbat altfel pe amândouă e o ciocnire, cu banda ei, până alege omul.
 */

const PROIECT = 'demo-cncvs2';
const FS = `http://127.0.0.1:8085/v1/projects/${PROIECT}/databases/(default)/documents`;
const AUTH = 'http://127.0.0.1:9095';
const CONFIG = {
  instanta: 'local',
  firebase: { apiKey: 'demo-cheie', authDomain: `${PROIECT}.firebaseapp.com`, projectId: PROIECT, appId: '1:1:web:1' },
  emulatoare: { auth: AUTH, firestore: '127.0.0.1:8085', functions: '127.0.0.1:5005' },
};
/** Prima chemare a unui callable pornește lucrătorul lui în emulator (secunde); trecerea vine la 2 s după o schimbare. */
const LENT = { timeout: 30_000 };

test.use({ locale: 'ro-RO' });

test.beforeEach(async () => {
  await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`${AUTH}/emulator/v1/projects/${PROIECT}/accounts`, { method: 'DELETE' });
});

/** Un client cu parolă și adresa confirmată, făcut prin API-ul emulatorului de cont (ca după linkul din e-mail). */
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

/** Setări › Mașina mea. */
async function masina(page: Page): Promise<Locator> {
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  const d = page.getByTestId('dialog-setari');
  await expect(d).toBeVisible();
  await d.locator('[data-setari-sectiune="masina"]').click();
  const s = d.locator('[data-sectiune="masina"]');
  await expect(s).toBeVisible();
  return s;
}

const zSigur = (s: Locator): Locator => s.locator('[data-setare="masina.z-sigur"]');
const stare = (s: Locator): Locator => s.getByTestId('masina-cont-stare');
async function scrie(c: Locator, v: string): Promise<void> {
  await c.fill(v);
  await c.press('Enter');
}

/** „Mașina mea” din cont, citită pe server (sau null: încă nimic). */
async function masinaDinCont(uid: string): Promise<{ readonly aer?: { readonly zSigur?: unknown }; readonly origine?: unknown } | null> {
  const r = await fetch(`${FS}/conturi/${uid}/preferinte/masina`, { headers: { Authorization: 'Bearer owner' } });
  if (r.status === 404) return null;
  const j = (await r.json()) as { fields?: { json?: { stringValue?: string } } };
  const s = j.fields?.json?.stringValue;
  return s ? JSON.parse(s) as { aer?: { zSigur?: unknown }; origine?: unknown } : null;
}

/** Z-ul sigur din „Mașina mea” din cont (sau null: încă nimic). */
const zSigurDinCont = async (uid: string): Promise<string | null> => {
  const m = await masinaDinCont(uid);
  return m ? String(m.aer?.zSigur) : null;
};

/** Z-ul sigur ținut în browser (`cncvs2.masina`), sau null. */
const zSigurTinut = (page: Page): Promise<string | null> => page.evaluate(() => {
  const t = localStorage.getItem('cncvs2.masina');
  return t === null ? null : String((JSON.parse(t) as { aer?: { zSigur?: unknown } }).aer?.zSigur);
});

async function alDoilea(browser: Browser): Promise<{ readonly page: Page; readonly inchide: () => Promise<void> }> {
  const ctx = await browser.newContext({ locale: 'ro-RO', baseURL: 'http://localhost:4173', serviceWorkers: 'block' });
  return { page: await ctx.newPage(), inchide: () => ctx.close() };
}

test('două browsere ale aceluiași cont: Mașina mea ajunge singură pe al doilea, în fereastra exportului; ciocnirea are banda ei', async ({ page, browser }) => {
  test.setTimeout(120_000); // Două browsere, cu callable-ul pornit în emulator la prima chemare și trecerile la 2 s.
  const uid = await clientConfirmat('ana@exemplu.ro', 'parola-buna-1');
  await deschide(page);
  // Fără cont, Setări › Mașina mea nu spune nimic despre cont.
  let a = await masina(page);
  await expect(stare(a)).toHaveCount(0);
  await page.getByTestId('dialog-setari').locator('[data-buton="setari-inchide"]').click();
  await intra(page);
  a = await masina(page);
  await expect(stare(a)).toHaveAttribute('data-stare', 'la-zi', LENT);
  // Implicitele, într-un cont gol: nimic de scris.
  expect(await zSigurDinCont(uid)).toBeNull();
  await scrie(zSigur(a), '12');
  await expect.poll(() => zSigurDinCont(uid), LENT).toBe('12');
  await expect(stare(a)).toHaveText('Valorile mașinii stau și în cont: pe alt calculator, cu același cont, vin singure.');

  const b2 = await alDoilea(browser);
  try {
    await deschide(b2.page);
    await intra(b2.page);
    // În fundal, fără Setări: Mașina mea vine din cont, iar fereastra exportului pornește cu ea.
    await expect.poll(() => zSigurTinut(b2.page), LENT).toBe('12');
    await adauga(b2.page, 'dreptunghi');
    await b2.page.locator('[data-actiune="export.gcode"]').click();
    await expect(b2.page.locator('[data-camp="z-sigur"]')).toHaveValue('12');
    await expect(b2.page.locator('[data-nota="masina-mea"]')).toContainText('și în cont');
    await b2.page.keyboard.press('Escape');

    // B e legat de mult (trecerea din fundal a rulat); A schimbă originea; la deschiderea Setărilor (ADR 0295, alegerea 2a),
    // B face o trecere și o aduce (felia 28.9↑e-2: legătura deja făcută de editare nu mai sare trecerea).
    await a.locator('[data-setare="masina.origine"]').selectOption('centru');
    await expect.poll(async () => (await masinaDinCont(uid))?.origine, LENT).toBe('centru');
    const b = await masina(b2.page);
    await expect(b.locator('[data-setare="masina.origine"]')).toHaveValue('centru', LENT);
    await expect(zSigur(b)).toHaveValue('12');

    // Același câmp, altfel pe amândouă: A întâi (ajunge în cont), apoi B, care primește ciocnirea.
    await scrie(zSigur(a), '20');
    await expect.poll(() => zSigurDinCont(uid), LENT).toBe('20');
    await scrie(zSigur(b), '25');
    const banda = b.getByTestId('masina-cont-ciocnire');
    await expect(banda).toContainText('O setare s-a schimbat altfel aici și în cont. Până alegi, rămâne cea de aici.', LENT);
    await expect(zSigur(b)).toHaveValue('25');
    expect(await zSigurDinCont(uid)).toBe('20');
    await banda.locator('[data-buton="masina-cont-din-cont"]').click();
    await expect(banda).toHaveCount(0);
    await expect(zSigur(b)).toHaveValue('20');
    await expect(stare(b)).toHaveAttribute('data-stare', 'la-zi', LENT);
    expect(await zSigurDinCont(uid)).toBe('20');
  } finally {
    await b2.inchide();
  }
});

test('cu proba trecută: Mașina mea din cont vine, iar o schimbare rămâne în browser („doar citire”)', async ({ page }) => {
  const uid = await clientConfirmat('ana@exemplu.ro', 'parola-buna-1');
  const trecut = new Date(Date.now() - 86_400_000).toISOString();
  const pune = async (cale: string, fields: Record<string, unknown>): Promise<void> => {
    const r = await fetch(`${FS}/${cale}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
    expect(r.status, await r.clone().text()).toBe(200);
  };
  await pune(`conturi/${uid}`, { schema: { integerValue: '1' }, email: { stringValue: 'ana@exemplu.ro' }, nume: { stringValue: 'Ana' }, plan: { stringValue: 'proba' }, probaPana: { timestampValue: trecut } });
  const json = JSON.stringify({ v: 1, aer: { zSigur: '30', parcare: 'nu', x: '0', y: '0' } });
  await pune(`conturi/${uid}/preferinte/masina`, { versiune: { integerValue: '1' }, json: { stringValue: json } });
  await deschide(page);
  await intra(page);
  const s = await masina(page);
  await expect(zSigur(s)).toHaveValue('30', LENT);
  await scrie(zSigur(s), '9');
  await expect(stare(s)).toHaveText('Planul contului nu scrie setările în cont: rămân în acest browser (cele din cont vin).', LENT);
  await expect(zSigur(s)).toHaveValue('9');
  expect(await zSigurDinCont(uid)).toBe('30');
});
