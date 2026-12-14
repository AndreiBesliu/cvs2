import { expect, test, type Page } from '@playwright/test';
import { CATALOG_PORNIRE } from '../../shared/abonamente.ts';

/**
 * Filele Utilizatori și Setări (ADR 0116 §19, §20; felia 14.C↑b; așezarea Utilizatorilor: ADR 0260 §5, felia A.5) cap-coadă,
 * pe emulatoare, pe build-ul real: owner-ul vede conturile clienților într-un tabel, cele mai noi întâi, cu planul de acum,
 * filtrele pe plan (cu numere) și căutarea; contul ales stă alături, cu schimbarea planului și istoricul lui din audit; dă o
 * probă de 30 de zile unui cont expirat, planul gratuit, dezactivează și reactivează, iar documentul și auditul urmează; un
 * plan schimbat între timp e refuzat lângă formular. Setările: implicitele, apoi valorile noi, salvate pe server, cu istoricul
 * fiecărei setări sub butonul ei (ADR 0260 §9, felia A.6). Un rol care
 * doar citește conturile vede fila fără schimbări și fără istoric (nicio citire din audit). Un cont găsit de căutarea din
 * antet vine ales.
 */

test.use({ locale: 'ro-RO' });

const PROIECT = 'demo-cncvs2';
const FS = `http://127.0.0.1:8085/v1/projects/${PROIECT}/databases/(default)/documents`;
const AUTH = 'http://127.0.0.1:9095';
const CONFIG = {
  instanta: 'local',
  firebase: { apiKey: 'demo-cheie', authDomain: `${PROIECT}.firebaseapp.com`, projectId: PROIECT, appId: '1:1:web:1' },
  emulatoare: { auth: AUTH, firestore: '127.0.0.1:8085', functions: '127.0.0.1:5005' },
};
/** Prima chemare a unui callable după pornirea emulatorului de funcții trece de 5 s. */
const LENT = { timeout: 30_000 };
const ZI = 86_400_000;
const CONT_CIT = 'RContCit000000000000';

test.beforeEach(async () => {
  await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`${AUTH}/emulator/v1/projects/${PROIECT}/accounts`, { method: 'DELETE' });
});

/** O valoare JS în forma REST a Firestore. */
function val(x: unknown): unknown {
  if (x === null) return { nullValue: null };
  if (typeof x === 'string') return { stringValue: x };
  if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return { integerValue: String(x) };
  if (x instanceof Date) return { timestampValue: x.toISOString() };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(val) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(x as object).map(([k, v]) => [k, val(v)])) } };
}

/** Scrie un document întreg ocolind regulile („Bearer owner” e cheia de administrare a emulatorului). */
async function scrie(cale: string, d: Record<string, unknown>): Promise<void> {
  const r = await fetch(`${FS}/${cale}`, {
    method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, val(v)])) }),
  });
  expect(r.status, await r.clone().text()).toBe(200);
}

type Camp = { stringValue?: string; integerValue?: string; booleanValue?: boolean; nullValue?: null; timestampValue?: string };
async function citeste(cale: string): Promise<Record<string, Camp>> {
  const r = await fetch(`${FS}/${cale}`, { headers: { Authorization: 'Bearer owner' } });
  return ((await r.json()) as { fields?: Record<string, Camp> }).fields ?? {};
}

async function actiuniAudit(): Promise<string[]> {
  const r = await fetch(`${FS}/audit?pageSize=100`, { headers: { Authorization: 'Bearer owner' } });
  const docs = ((await r.json()) as { documents?: Array<{ fields: Record<string, Camp> }> }).documents ?? [];
  return docs.map((d) => d.fields['actiune']?.stringValue ?? '').sort();
}

/** Un cont de client, cum îl scrie callable-ul `cont` la prima deschidere. */
async function puneCont(uid: string, creatLa: Date, probaPana: Date): Promise<void> {
  await scrie(`conturi/${uid}`, {
    schema: 1, email: `${uid}@exemplu.ro`, nume: uid.toUpperCase(), creatLa, ultimaLogare: creatLa, plan: 'proba', probaPana,
    drept: { plan: 'proba', capabilitati: ['desen', 'cam', 'export-gcode', 'export-vectori', 'masina'], pana: probaPana.getTime(), calculatLa: creatLa.getTime(), zileOffline: 7 },
  });
}

async function deschide(page: Page): Promise<void> {
  await page.route('**/config.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(CONFIG) }));
  await page.goto('/admin');
}

/** Login-ul Google al emulatorului: un cont nou, cu adresa generată. */
async function intraCuGoogle(page: Page): Promise<string> {
  const [fereastra] = await Promise.all([page.waitForEvent('popup'), page.locator('[data-admin="intra"]').click()]);
  await fereastra.waitForLoadState();
  await fereastra.locator('#add-account-button').click();
  await fereastra.locator('#autogen-button').click();
  await fereastra.locator('#sign-in').click();
  return (await page.locator('[data-admin="uid"]').textContent()) ?? '';
}

/** Un om fără rol primește documentul de personal pus de mână (ca primul owner, în consolă), apoi „Verifică din nou”. */
async function puneRolul(page: Page, uid: string, rol: string): Promise<void> {
  await scrie(`staff/${uid}`, { rol });
  await page.locator('[data-admin="reincearca"]').click();
}

const file = async (page: Page): Promise<string[]> => page.locator('[data-fila]').evaluateAll((b) => b.map((x) => x.getAttribute('data-fila') ?? ''));
const rand = (page: Page, email: string) => page.locator(`tr[data-cont="${email}"]`);
const detaliu = (page: Page) => page.locator('[data-util="detaliu"]');
const filtru = (page: Page, plan: string) => page.locator(`[data-filtru-plan="${plan}"]`);
const aratate = (page: Page): Promise<(string | null)[]> => page.locator('tr[data-cont]').evaluateAll((l) => l.map((x) => x.getAttribute('data-cont')));
const pasi = (page: Page): Promise<(string | null)[]> => detaliu(page).locator('[data-pas]').evaluateAll((l) => l.map((x) => x.getAttribute('data-pas')));

/** Alege contul din tabel (panoul lui vine alături). */
async function alege(page: Page, email: string): Promise<void> {
  await rand(page, email).locator('[data-util="alege"]').click();
  await expect(rand(page, email)).toHaveAttribute('data-ales', 'true');
  await expect(detaliu(page).locator('h3')).toHaveText(email);
}

/** Schimbă planul contului din panoul lui. */
async function schimba(page: Page, email: string, fel: string, zile?: number): Promise<void> {
  await alege(page, email);
  await detaliu(page).locator('[data-util="schimbare"]').selectOption(fel);
  if (zile !== undefined) await detaliu(page).locator('[data-util="zile"]').fill(String(zile));
  await detaliu(page).locator('[data-util="salveaza-plan"]').click();
}

test('owner-ul vede conturile în tabel, cu filtrele pe plan și căutarea; contul ales alături, cu istoricul din audit; dă o probă, planul gratuit, dezactivează și reactivează; serverul refuză un plan văzut vechi', async ({ page }) => {
  const erori: string[] = [];
  page.on('pageerror', (e) => { erori.push(e.message); });
  const acum = Date.now();
  await puneCont('ana', new Date(acum - 2 * ZI), new Date(acum + 5 * ZI));
  await puneCont('bob', new Date(acum - ZI), new Date(acum - 3_600_000));
  // Deschiderea contului Anei, cum o scrie callable-ul `cont` la prima logare.
  await scrie('audit/Creare00000000000Ana', {
    schema: 1, cand: new Date(acum - 2 * ZI), cine: 'ana', rol: null, actiune: 'conturi.creeaza', tinta: 'conturi/ana', inainte: null,
    dupa: { email: 'ana@exemplu.ro', plan: 'proba', probaPana: acum + 5 * ZI },
  });
  // Un rând de audit al altui cont și unul de nume nu intră în istoricul planului Anei.
  await scrie('audit/Nume000000000000Ana', { schema: 1, cand: new Date(acum - ZI), cine: 'ana', rol: null, actiune: 'conturi.nume', tinta: 'conturi/ana', inainte: { nume: 'A' }, dupa: { nume: 'ANA' } });
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), 'owner');
  // Filele apar după citirea rolului (asincronă): întâi una vizibilă, apoi lista lor.
  await expect(page.locator('[data-fila="setari"]')).toBeVisible(LENT);
  // Bara laterală (ADR 0260): Azi, apoi grupurile (Probleme, Produs, Clienți, Echipa) și Contul meu la capăt; owner-ul vede și Utilizare (ADR 0262).
  expect(await file(page)).toEqual(['azi', 'erori', 'tichete', 'diagnoza', 'sugestii', 'utilizare', 'roadmap', 'documentatie', 'utilizatori', 'venituri', 'abonamente', 'personal', 'setari', 'cont']);
  await page.locator('[data-fila="utilizatori"]').click();

  // Cele mai noi întâi; planul de acum: proba lui Bob a trecut. Primul cont vine ales, cu panoul lui alături.
  await expect(page.locator('tr[data-cont]')).toHaveCount(2, LENT);
  expect(await aratate(page)).toEqual(['bob@exemplu.ro', 'ana@exemplu.ro']);
  await expect(rand(page, 'bob@exemplu.ro').locator('[data-util="plan"]')).toHaveAttribute('data-plan', 'expirat');
  await expect(rand(page, 'bob@exemplu.ro').locator('[data-util="drept"]')).toHaveText(/^din \d/);
  await expect(rand(page, 'ana@exemplu.ro').locator('[data-util="plan"]')).toHaveText('Probă');
  await expect(rand(page, 'ana@exemplu.ro').locator('[data-util="drept"]')).toHaveText('încă 5 zile');
  await expect(rand(page, 'bob@exemplu.ro')).toHaveAttribute('data-ales', 'true');
  await expect(detaliu(page).locator('h3')).toHaveText('bob@exemplu.ro');
  await expect(detaliu(page)).toContainText('Proba a expirat pe ');
  await expect(detaliu(page).locator('[data-util="istoric-gol"]')).toHaveText('Nicio schimbare de plan în audit.', LENT);
  // Panoul stă alături de tabel, nu sub el, și nimic nu iese din ecran.
  const tabel = await page.locator('[data-util="tabel"]').boundingBox();
  const panou = await detaliu(page).boundingBox();
  if (!tabel || !panou) throw new Error('tabelul și panoul nu sunt pe pagină');
  expect(panou.x, 'panoul e la dreapta tabelului').toBeGreaterThanOrEqual(tabel.x + tabel.width);
  expect(Math.abs(panou.y - tabel.y), 'pe același rând').toBeLessThan(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Filtrele pe plan, cu numărul fiecăruia; unul care ascunde contul ales mută alegerea pe primul arătat, fără s-o mute înapoi.
  await expect(page.locator('[data-filtru-plan]')).toHaveText(['Toate (2)', 'Abonament (0)', 'Probă (1)', 'Gratuit (0)', 'Expirat (1)', 'Dezactivat (0)', 'Personal (0)']);
  await expect(filtru(page, 'toate')).toHaveAttribute('aria-pressed', 'true');
  await filtru(page, 'proba').click();
  expect(await aratate(page)).toEqual(['ana@exemplu.ro']);
  await expect(detaliu(page).locator('h3')).toHaveText('ana@exemplu.ro');
  // Istoricul Anei: deschiderea contului, din audit; numele schimbat nu e al planului.
  await expect(detaliu(page).locator('[data-pas]')).toHaveText(/^\S+ · Probă până pe \S+ · Cont nou$/, LENT);
  await filtru(page, 'toate').click();
  expect(await aratate(page)).toEqual(['bob@exemplu.ro', 'ana@exemplu.ro']);
  await expect(rand(page, 'ana@exemplu.ro')).toHaveAttribute('data-ales', 'true');
  await filtru(page, 'gratuit').click();
  await expect(page.locator('[data-util="gol-filtru"]')).toHaveText('Niciun cont nu se potrivește.');
  await expect(detaliu(page)).toHaveCount(0);
  await filtru(page, 'toate').click();

  // Căutarea în conturile încărcate: după adresă sau nume, fără majuscule; numerele filtrelor o urmează.
  await page.locator('[data-util="cauta"]').fill('BOB');
  expect(await aratate(page)).toEqual(['bob@exemplu.ro']);
  await expect(page.locator('[data-filtru-plan]')).toHaveText(['Toate (1)', 'Abonament (0)', 'Probă (0)', 'Gratuit (0)', 'Expirat (1)', 'Dezactivat (0)', 'Personal (0)']);
  await expect(page.locator('[data-util="numar"]')).toHaveText('2');
  await page.locator('[data-util="cauta"]').fill('nimeni');
  await expect(page.locator('[data-util="gol-filtru"]')).toBeVisible();
  await page.locator('[data-util="cauta"]').fill('');
  expect(await aratate(page)).toEqual(['bob@exemplu.ro', 'ana@exemplu.ro']);

  // O probă nouă de 30 de zile, de azi, pentru contul expirat; istoricul lui o arată, făcută de tine.
  await schimba(page, 'bob@exemplu.ro', 'proba', 30);
  await expect(page.locator('[data-util="gata"]')).toHaveText('Planul contului bob@exemplu.ro: Probă.', LENT);
  await expect(rand(page, 'bob@exemplu.ro').locator('[data-util="drept"]')).toHaveText('încă 30 de zile');
  await expect(detaliu(page)).toContainText('Probă: încă 30 de zile');
  await expect(detaliu(page).locator('[data-pas]')).toHaveText(/^\S+ · Probă până pe \S+ · tu$/, LENT);
  const pana = Date.parse((await citeste('conturi/bob'))['probaPana']?.timestampValue ?? '');
  expect(Math.abs(pana - (acum + 30 * ZI))).toBeLessThan(5 * 60_000);

  // Gratuit, apoi dezactivat (lista oferă reactivarea întâi), apoi reactivat: înapoi la gratuit. Cât lista se recitește
  // după schimbare (citirea e ținută aici), nimic nu pleacă: planul arătat ar fi cel vechi, iar serverul l-ar refuza.
  let elibereaza = (): void => {};
  const tinut = new Promise<void>((ok) => { elibereaza = ok; });
  const citire = (u: URL): boolean => u.pathname.endsWith('/documents:runQuery');
  let tinute = 0;
  await page.route(citire, async (r) => {
    if ((r.request().postData() ?? '').includes('"conturi"')) { tinute += 1; await tinut; }
    await r.continue();
  });
  await schimba(page, 'ana@exemplu.ro', 'gratuit');
  await expect(page.locator('[data-util="gata"]')).toHaveText('Planul contului ana@exemplu.ro: Gratuit.', LENT);
  await expect.poll(() => tinute, { message: 'citirea listei e ținută' }).toBe(1);
  await expect(rand(page, 'ana@exemplu.ro')).toHaveAttribute('data-plan', 'proba');
  await expect(detaliu(page).locator('[data-util="salveaza-plan"]')).toBeDisabled();
  elibereaza();
  await page.unroute(citire);
  await expect(rand(page, 'ana@exemplu.ro')).toHaveAttribute('data-plan', 'gratuit', LENT);
  await expect(detaliu(page).locator('[data-util="salveaza-plan"]')).toBeEnabled();
  await expect(rand(page, 'ana@exemplu.ro').locator('[data-util="drept"]')).toHaveText('nelimitat');
  await schimba(page, 'ana@exemplu.ro', 'dezactiveaza');
  await expect(rand(page, 'ana@exemplu.ro')).toHaveAttribute('data-plan', 'dezactivat', LENT);
  await expect(rand(page, 'ana@exemplu.ro').locator('[data-util="drept"]')).toHaveText('—');
  expect((await citeste('conturi/ana'))['planInainte']).toBeTruthy();
  // Formularul pornește din nou la planul nou al contului: pe unul dezactivat, reactivarea e prima.
  await expect(detaliu(page).locator('[data-util="schimbare"]')).toHaveValue('reactiveaza', LENT);
  await detaliu(page).locator('[data-util="salveaza-plan"]').click();
  await expect(rand(page, 'ana@exemplu.ro')).toHaveAttribute('data-plan', 'gratuit', LENT);
  const ana = await citeste('conturi/ana');
  expect([ana['plan']?.stringValue, ana['planInainte']?.nullValue]).toEqual(['gratuit', null]);
  expect(await actiuniAudit()).toEqual(['conturi.creeaza', 'conturi.dezactiveaza', 'conturi.gratuit', 'conturi.nume', 'conturi.proba', 'conturi.reactiveaza']);
  // Istoricul Anei, cel mai nou întâi: reactivat (gratuit), dezactivat, gratuit, deschiderea contului (proba).
  await expect.poll(() => pasi(page), LENT).toEqual(['gratuit', 'dezactivat', 'gratuit', 'proba']);
  await expect(page.locator('[data-filtru-plan]')).toHaveText(['Toate (2)', 'Abonament (0)', 'Probă (1)', 'Gratuit (1)', 'Expirat (0)', 'Dezactivat (0)', 'Personal (0)']);

  // Planul lui Bob se schimbă pe server (alt om din personal) cât lista îl arată pe cel vechi: cererea e refuzată.
  await scrie('conturi/bob', { schema: 1, email: 'bob@exemplu.ro', nume: 'BOB', creatLa: new Date(acum - ZI), plan: 'gratuit', probaPana: new Date(pana) });
  await schimba(page, 'bob@exemplu.ro', 'dezactiveaza');
  await expect(detaliu(page).locator('[data-util="eroare"]')).toContainText('planul contului s-a schimbat', LENT);
  expect((await citeste('conturi/bob'))['plan']?.stringValue).toBe('gratuit');
  await page.locator('[data-util="reincarca"]').click();
  await expect(rand(page, 'bob@exemplu.ro')).toHaveAttribute('data-plan', 'gratuit', LENT);

  // Sub 1 100 px, panoul trece sub tabel și nimic nu iese din ecran.
  await page.setViewportSize({ width: 1000, height: 900 });
  const tabel2 = await page.locator('[data-util="tabel"]').boundingBox();
  const panou2 = await detaliu(page).boundingBox();
  if (!tabel2 || !panou2) throw new Error('tabelul și panoul nu sunt pe pagină');
  expect(panou2.y, 'panoul e sub tabel').toBeGreaterThanOrEqual(tabel2.y + tabel2.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(erori).toEqual([]);
});

test('abonamentele (ADR 0400 §G 22, felia 29.A↑f-5): planul „Abonament” cât dreptul serverului ține, cu nivelul și starea pe rând; filtrul lui; abonamentul contului ales, și încheiat', async ({ page }) => {
  const acum = Date.now();
  const cap = ['desen', 'cam', 'export-gcode', 'export-vectori', 'masina'];
  const abonat = async (uid: string, creatLa: number, abonament: Record<string, unknown> | null, drept: Record<string, unknown>): Promise<void> => {
    await scrie(`conturi/${uid}`, {
      schema: 1, email: `${uid}@exemplu.ro`, nume: uid.toUpperCase(), creatLa: new Date(creatLa), ultimaLogare: new Date(creatLa),
      plan: 'gratuit', probaPana: new Date(creatLa + 14 * ZI), ...(abonament === null ? {} : { abonament }), drept,
    });
  };
  const ab = (d: Record<string, unknown>) => ({ nivel: 'pro', perioada: 'luna', stare: 'active', perioadaDe: acum - 10 * ZI, perioadaPana: acum + 20 * ZI, anulatLaCapat: false, ...d });
  const dreptAb = (pana: number) => ({ plan: 'abonament', capabilitati: cap, pana, calculatLa: acum - ZI, zileOffline: 7, nivel: 'pro' });
  const gratuit = { plan: 'gratuit', capabilitati: cap, pana: null, calculatLa: acum - ZI, zileOffline: 7 };
  // Cele mai noi întâi: Cora (încheiat), Bob (plata eșuată, încă în grație), Ana (activ, anual).
  await abonat('ana', acum - 3 * ZI, ab({ perioada: 'an' }), dreptAb(acum + 21 * ZI));
  await abonat('bob', acum - 2 * ZI, ab({ stare: 'past_due' }), dreptAb(acum + ZI));
  // Dreptul ținut e încă cel de abonament, dar capătul lui a trecut: fără drept acum.
  await abonat('cora', acum - ZI, ab({ stare: 'canceled', perioadaPana: acum - 5 * ZI }), dreptAb(acum - 4 * ZI));
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), 'owner');
  await page.locator('[data-fila="utilizatori"]').click();
  await expect(page.locator('tr[data-cont]')).toHaveCount(3, LENT);

  await expect(page.locator('[data-filtru-plan]')).toHaveText(['Toate (3)', 'Abonament (2)', 'Probă (0)', 'Gratuit (1)', 'Expirat (0)', 'Dezactivat (0)', 'Personal (0)']);
  await expect(rand(page, 'ana@exemplu.ro').locator('[data-util="plan"]')).toHaveText('Abonament');
  await expect(rand(page, 'ana@exemplu.ro').locator('[data-util="nivel"]')).toHaveText(' · pro');
  await expect(rand(page, 'ana@exemplu.ro').locator('[data-util="drept"]')).toHaveText(/^activ, până la \S/);
  await expect(rand(page, 'bob@exemplu.ro').locator('[data-util="drept"]')).toHaveAttribute('data-stare', 'esuat');
  await expect(rand(page, 'bob@exemplu.ro').locator('[data-util="drept"]')).toHaveText(/^plata eșuată, până la \S/);
  // Cora: abonamentul s-a încheiat, deci planul ei ținut; fără nivel pe rând.
  await expect(rand(page, 'cora@exemplu.ro').locator('[data-util="plan"]')).toHaveText('Gratuit');
  await expect(rand(page, 'cora@exemplu.ro').locator('[data-util="nivel"]')).toHaveCount(0);

  await filtru(page, 'abonament').click();
  expect(await aratate(page)).toEqual(['bob@exemplu.ro', 'ana@exemplu.ro']);
  await alege(page, 'ana@exemplu.ro');
  const a = detaliu(page).locator('[data-util="abonament"]');
  await expect(a.locator('[data-util="ab-nivel"]')).toHaveText('Nivelul pro, plătit anual · activ');
  await expect(a.locator('[data-util="ab-perioada"]')).toHaveText(/^Perioada curentă: \S+ – \S+$/);
  await expect(a.locator('[data-util="ab-drept"]')).toContainText('Dreptul, după server: nivelul pro, până la ');

  await filtru(page, 'toate').click();
  await alege(page, 'cora@exemplu.ro');
  await expect(detaliu(page).locator('[data-util="ab-stare"]')).toHaveText('încheiat');
  await expect(detaliu(page).locator('[data-util="ab-fara-drept"]')).toHaveText('Nu dă drept acum: contul are planul lui.');
  await expect(detaliu(page).locator('[data-util="ab-drept"]')).toHaveCount(0);
});

test('reducerea pe un cont (ADR 0400 §G 22, felia 29.A↑f-6): ce ține contul; cine scrie catalogul alege una de pe nivelul abonamentului; fără Stripe, refuzul serverului', async ({ page }) => {
  const acum = Date.now();
  const red = (id: string, cod: string, d: Record<string, unknown>) => ({
    id, cod, fel: 'procent', valoare: 20, durata: { fel: 'luni', luni: 3 }, niveluri: [], pana: null, maxFolosiri: null, activa: true,
    stripeCupon: `cupon_${id}`, stripeCod: `promo_${id}`, ...d,
  });
  await scrie('abonamente/catalog', {
    ...CATALOG_PORNIRE, versiune: 2,
    reduceri: [
      red('atelier20', 'ATELIER20', {}),
      red('vara', 'VARA', { fel: 'suma', valoare: 500, niveluri: ['hobby'] }),
      red('pro10', 'PRO10', { valoare: 10, durata: { fel: 'o-data' }, niveluri: ['pro'] }),
      red('oprita', 'OPRITA', { activa: false }),
    ],
  });
  const cap = ['desen', 'cam', 'export-gcode', 'export-vectori', 'masina'];
  const abonat = async (uid: string, creatLa: number, abonament: Record<string, unknown>, pana: number): Promise<void> => {
    await scrie(`conturi/${uid}`, {
      schema: 1, email: `${uid}@exemplu.ro`, nume: uid.toUpperCase(), creatLa: new Date(creatLa), ultimaLogare: new Date(creatLa),
      plan: 'gratuit', abonament: { nivel: 'pro', perioada: 'luna', stare: 'active', perioadaDe: acum - 10 * ZI, perioadaPana: acum + 20 * ZI, anulatLaCapat: false, ...abonament },
      stripe: { client: `cus_${uid}`, abonament: `sub_${uid}` },
      drept: { plan: 'abonament', capabilitati: cap, pana, calculatLa: acum - ZI, zileOffline: 7, nivel: 'pro' },
    });
  };
  await abonat('ana', acum - 3 * ZI, { reducere: 'atelier20' }, acum + 21 * ZI);
  await abonat('bob', acum - 2 * ZI, { reducere: '?' }, acum + 21 * ZI);
  await abonat('cora', acum - ZI, { stare: 'canceled', perioadaPana: acum - 5 * ZI, reducere: null }, acum - 4 * ZI);
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), 'owner');
  await page.locator('[data-fila="utilizatori"]').click();
  await expect(page.locator('tr[data-cont]')).toHaveCount(3, LENT);

  await alege(page, 'ana@exemplu.ro');
  const b = detaliu(page).locator('[data-util="ab-reducere-bloc"]');
  await expect(b.locator('[data-util="ab-reducere"]')).toHaveText('Reducerea ATELIER20: 20 %, 3 luni.', LENT);
  // Doar reducerile pornite, duse în Stripe și pe nivelul abonamentului (pro): nu VARA (hobby), nu OPRITA.
  await expect(b.locator('[data-util="ab-reducere-alege"] option')).toHaveText(['ATELIER20 · 20 % · 3 luni', 'PRO10 · 10 % · o dată']);
  await expect(b.locator('[data-util="ab-reducere-pune"]')).toBeDisabled();
  await b.locator('[data-util="ab-reducere-alege"]').selectOption('pro10');
  await b.locator('[data-util="ab-reducere-pune"]').click();
  // Pe emulator, funcția n-are Stripe (cheia vine în 29.A↑b-3): serverul refuză, nimic în audit, contul neschimbat.
  await expect(b.locator('[data-util="ab-reducere-eroare"]')).toContainText('plata nu e pornită încă pe această instanță', LENT);
  await expect(b.locator('[data-util="ab-reducere-trimisa"]')).toHaveCount(0);
  expect(await actiuniAudit()).toEqual([]);
  await expect(b.locator('[data-util="ab-reducere-scoate"]')).toBeVisible();

  await alege(page, 'bob@exemplu.ro');
  await expect(detaliu(page).locator('[data-util="ab-reducere"]')).toHaveText('Are o reducere din afara catalogului (pusă direct în Stripe).');
  // Cora: abonamentul s-a încheiat în Stripe, deci nimic de pus pe el.
  await alege(page, 'cora@exemplu.ro');
  await expect(detaliu(page).locator('[data-util="ab-reducere"]')).toHaveText('Fără reducere.');
  await expect(detaliu(page).locator('[data-util="ab-reducere-incheiat"]')).toHaveText('Abonamentul nu mai e în Stripe: nicio reducere de pus pe el.');
  await expect(detaliu(page).locator('[data-util="ab-reducere-alege"], [data-util="ab-reducere-pune"], [data-util="ab-reducere-scoate"]')).toHaveCount(0);
});

test('reducerea pe un cont, pentru un rol care doar citește conturile: ce ține contul, cu id-ul (catalogul nu-i e dat), fără butoane', async ({ page }) => {
  const acum = Date.now();
  await scrie('conturi/ana', {
    schema: 1, email: 'ana@exemplu.ro', nume: 'ANA', creatLa: new Date(acum - ZI), ultimaLogare: new Date(acum - ZI), plan: 'gratuit',
    abonament: { nivel: 'pro', perioada: 'luna', stare: 'active', perioadaDe: acum - 10 * ZI, perioadaPana: acum + 20 * ZI, anulatLaCapat: false, reducere: 'atelier20' },
    stripe: { client: 'cus_ana', abonament: 'sub_ana' },
    drept: { plan: 'abonament', capabilitati: ['desen'], pana: acum + 21 * ZI, calculatLa: acum - ZI, zileOffline: 7, nivel: 'pro' },
  });
  await scrie(`roluri/${CONT_CIT}`, { nume: 'Conturi', permisiuni: ['conturi.citeste'] });
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), CONT_CIT);
  await page.locator('[data-fila="utilizatori"]').click();
  await expect(detaliu(page).locator('[data-util="ab-reducere"]')).toHaveText('Reducerea atelier20 (catalogul nu e citit).', LENT);
  await expect(detaliu(page).locator('[data-util="ab-reducere-alege"], [data-util="ab-reducere-pune"], [data-util="ab-reducere-scoate"], [data-util="ab-reducere-catalog"]')).toHaveCount(0);
});

test('setările: implicitele până la prima salvare; valorile din margini se salvează pe server, cu auditul; în afara lor, nu', async ({ page }) => {
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), 'owner');
  await page.locator('[data-fila="setari"]').click();
  await expect(page.locator('[data-set="sursa"]')).toHaveText('Nesalvate încă: merg implicitele.', LENT);
  const istoric = page.locator('[data-set-istoric="conturi"]');
  await expect(istoric.locator('[data-ist="gol"]')).toHaveText('Nicio schimbare în audit.');
  await expect(page.locator('[data-set="zile-offline"]')).toHaveValue('7');
  await expect(page.locator('[data-set="zile-tichete"]')).toHaveValue('365');
  await expect(page.locator('[data-set="spatiu-proiecte"]')).toHaveValue('500');
  await page.locator('[data-set="spatiu-proiecte"]').fill('9');
  await expect(page.locator('[data-set="salveaza"]')).toBeDisabled();
  await page.locator('[data-set="spatiu-proiecte"]').fill('2000');
  await page.locator('[data-set="zile-offline"]').fill('61');
  await expect(page.locator('[data-set="salveaza"]')).toBeDisabled();
  await page.locator('[data-set="zile-offline"]').fill('3');
  await page.locator('[data-set="zile-tichete"]').fill('90');
  await page.locator('[data-set="salveaza"]').click();
  await expect(page.locator('[data-set="gata"]')).toHaveText('Setările sunt salvate.', LENT);
  await expect(page.locator('[data-set="sursa"]')).toContainText('Schimbate ultima dată pe ');
  // Fără reîncărcare, formularul arată valorile salvate (21.11, A.3: se remonta din cele de dinainte și le ținea).
  await expect(page.locator('[data-set="zile-offline"]')).toHaveValue('3');
  await expect(page.locator('[data-set="zile-tichete"]')).toHaveValue('90');
  await expect(page.locator('[data-set="spatiu-proiecte"]')).toHaveValue('2000');
  const s = await citeste('setari/conturi');
  expect([s['zileOffline']?.integerValue, s['zilePastrareTichete']?.integerValue, s['spatiuProiecteMb']?.integerValue]).toEqual(['3', '90', '2000']);
  expect(await actiuniAudit()).toEqual(['setari.conturi']);
  // Sub buton, istoricul citit din nou: prima salvare, de la implicite (ADR 0260 §9).
  await expect(istoric.locator('[data-pas]')).toHaveText([/ · tu · zilele offline: 7 → 3; păstrarea raportărilor rezolvate: 365 → 90; spațiul proiectelor din cont: 500 → 2000 MB$/]);
  // Reîncărcată, fila citește valorile salvate.
  await page.reload();
  await page.locator('[data-fila="setari"]').click();
  await expect(page.locator('[data-set="zile-offline"]')).toHaveValue('3', LENT);
});

test('istoricul setărilor (ADR 0260 §9): rândurile de audit ale fiecărei setări sub butonul ei, cea mai nouă întâi; o salvare nouă urcă în capul lui', async ({ page }) => {
  const acum = Date.now();
  const r = (eticheta: string, ro: string) => ({ eticheta, ro, en: '' });
  await scrie('setari/conturi', { schema: 1, zileOffline: 10, zilePastrareTichete: 90, modificatLa: new Date(acum - 2 * ZI), modificatDe: 'om0' });
  await scrie('setari/raspunsuriRapide', { schema: 1, versiune: 2, lista: [r('A', 'a'), r('B', 'b2')], modificatLa: new Date(acum - ZI), modificatDe: 'om0' });
  const audit = (id: string, zile: number, actiune: string, tinta: string, inainte: unknown, dupa: unknown) => scrie(`audit/${id}`, {
    schema: 1, cand: new Date(acum - zile * ZI), cine: 'om0', rol: 'owner', actiune, tinta, inainte, dupa,
  });
  await audit('c1', 5, 'setari.conturi', 'setari/conturi', null, { zileOffline: 10, zilePastrareTichete: 365 });
  await audit('c2', 2, 'setari.conturi', 'setari/conturi', { zileOffline: 10, zilePastrareTichete: 365 }, { zileOffline: 10, zilePastrareTichete: 90 });
  await audit('r1', 4, 'setari.raspunsuriRapide', 'setari/raspunsuriRapide', null, [r('A', 'a'), r('B', 'b')]);
  await audit('r2', 1, 'setari.raspunsuriRapide', 'setari/raspunsuriRapide', [r('A', 'a'), r('B', 'b')], [r('A', 'a'), r('B', 'b2')]);
  // Alt document (un cont) nu intră în istoricul setărilor.
  await audit('x1', 0, 'conturi.gratuit', 'conturi/client1', { plan: 'proba' }, { plan: 'gratuit' });

  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), 'owner');
  await page.locator('[data-fila="setari"]').click();
  const conturi = page.locator('[data-set-istoric="conturi"] [data-pas]');
  const rapide = page.locator('[data-set-istoric="rapide"] [data-pas]');
  await expect(conturi).toHaveText([
    /^\d{2}\.\d{2}\.\d{4} · personalul · păstrarea raportărilor rezolvate: 365 → 90$/,
    /^\d{2}\.\d{2}\.\d{4} · personalul · zilele offline: 7 → 10$/,
  ], LENT);
  await expect(rapide).toHaveText([/ · personalul · schimbat „B”$/, / · personalul · adăugat „A”; adăugat „B”$/], LENT);
  // Istoricul stă sub butonul setării lui.
  const sub = async (buton: string, istoric: string) => {
    const b = await page.locator(buton).boundingBox();
    const i = await page.locator(istoric).boundingBox();
    return b !== null && i !== null && i.y >= b.y + b.height;
  };
  expect(await sub('[data-set="salveaza"]', '[data-set-istoric="conturi"]')).toBe(true);
  expect(await sub('[data-set="rapide-salveaza"]', '[data-set-istoric="rapide"]')).toBe(true);

  // O salvare nouă, a mea, urcă în capul istoricului ei, fără reîncărcare; celălalt istoric rămâne cum era.
  await page.locator('[data-set="zile-offline"]').fill('5');
  await page.locator('[data-set="salveaza"]').click();
  await expect(page.locator('[data-set="gata"]')).toHaveText('Setările sunt salvate.', LENT);
  await expect(conturi).toHaveCount(3);
  await expect(conturi.first()).toHaveText(/ · tu · zilele offline: 10 → 5$/);
  await expect(rapide).toHaveCount(2);
  // Răspunsurile rapide doar mutate: „ordinea”.
  await page.locator('[data-rapid-rand="0"] [data-set="rapid-jos"]').click();
  await page.locator('[data-set="rapide-salveaza"]').click();
  await expect(page.locator('[data-set="rapide-gata"]')).toBeVisible(LENT);
  await expect(rapide).toHaveCount(3);
  await expect(rapide.first()).toHaveText(/ · tu · ordinea$/);
  await expect(conturi).toHaveCount(3);
});

test('setările utilizării (ADR 0262 §8): implicitele până la prima salvare; owner-ul oprește colectarea și schimbă numerele, pe server, cu auditul și istoricul; în afara marginilor, nu', async ({ page }) => {
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), 'owner');
  await page.locator('[data-fila="setari"]').click();
  const util = page.locator('[data-set="utilizare"]');
  const camp = (n: string) => util.locator(`[data-set-util="${n}"]`);
  const salveaza = util.locator('[data-set="util-salveaza"]');
  await expect(util.locator('[data-set="util-sursa"]')).toHaveText('Nesalvate încă: merg implicitele.', LENT);
  await expect(camp('colectare')).toBeChecked();
  await expect(camp('clicuri')).toBeChecked();
  const IMPLICITE: Record<string, string> = { lot: '5', evenimente: '90', sume: '730', pasi: '30' };
  for (const [n, v] of Object.entries(IMPLICITE)) await expect(camp(n)).toHaveValue(v);
  const istoric = page.locator('[data-set-istoric="utilizare"]');
  await expect(istoric.locator('[data-ist="gol"]')).toHaveText('Nicio schimbare în audit.');
  // Implicitele, salvate fără nicio schimbare: nimic scris, nici audit.
  await salveaza.click();
  await expect(util.locator('[data-set="util-gata"]')).toHaveText('Nimic schimbat.', LENT);
  expect(await actiuniAudit()).toEqual([]);
  // În afara marginilor sau gol: butonul oprit.
  for (const [n, v] of [['lot', '61'], ['lot', '0'], ['evenimente', '6'], ['evenimente', '366'], ['sume', '89'], ['sume', '1096'], ['pasi', '101'], ['pasi', ''], ['lot', '2.5']] as const) {
    await camp(n).fill(v);
    await expect(salveaza, `${n} = ${v}`).toBeDisabled();
    await camp(n).fill(IMPLICITE[n] ?? '');
    await expect(salveaza).toBeEnabled();
  }
  await camp('colectare').uncheck();
  await camp('lot').fill('10');
  await camp('pasi').fill('0');
  await salveaza.click();
  await expect(util.locator('[data-set="util-gata"]')).toHaveText('Setările utilizării sunt salvate.', LENT);
  await expect(util.locator('[data-set="util-sursa"]')).toContainText('Schimbate ultima dată pe ');
  // Fără reîncărcare, formularul arată valorile salvate.
  await expect(camp('colectare')).not.toBeChecked();
  await expect(camp('lot')).toHaveValue('10');
  await expect(camp('pasi')).toHaveValue('0');
  const s = await citeste('setari/utilizare');
  expect([s['colectare']?.booleanValue, s['clicuri']?.booleanValue, s['lotMinute']?.integerValue, s['pasiEroare']?.integerValue, s['versiune']?.integerValue])
    .toEqual([false, true, '10', '0', '1']);
  expect(await actiuniAudit()).toEqual(['setari.utilizare']);
  await expect(istoric.locator('[data-pas]')).toHaveText([/^\d{2}\.\d{2}\.\d{4} · tu · colectarea oprită; lotul: 5 → 10 min; pașii dinaintea unei erori: 30 → 0$/]);
  // Istoricul stă sub butonul secțiunii lui; al conturilor n-a primit nimic.
  const b = await salveaza.boundingBox();
  const i = await istoric.boundingBox();
  expect(b !== null && i !== null && i.y >= b.y + b.height).toBe(true);
  await expect(page.locator('[data-set-istoric="conturi"] [data-ist="gol"]')).toBeVisible();
  // A doua salvare, pe versiunea citită după prima: colectarea pornește la loc.
  await camp('colectare').check();
  await salveaza.click();
  await expect(istoric.locator('[data-pas]')).toHaveCount(2, LENT);
  await expect(istoric.locator('[data-pas]').first()).toHaveText(/ · tu · colectarea pornită$/);
  expect((await citeste('setari/utilizare'))['versiune']?.integerValue).toBe('2');
  // Reîncărcată, fila citește valorile salvate.
  await page.reload();
  await page.locator('[data-fila="setari"]').click();
  await expect(camp('lot')).toHaveValue('10', LENT);
  await expect(camp('colectare')).toBeChecked();
});

test('setările aplicației (felia 10.4↑l): pragul de zoom al cotelor, 6 % până la prima salvare; owner-ul îl schimbă, pe server, cu auditul și istoricul; în afara marginilor, nu', async ({ page }) => {
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), 'owner');
  await page.locator('[data-fila="setari"]').click();
  const apl = page.locator('[data-set="aplicatie"]');
  const prag = apl.locator('[data-set-apl="prag"]');
  const salveaza = apl.locator('[data-set="apl-salveaza"]');
  await expect(apl.locator('[data-set="apl-sursa"]')).toHaveText('Nesalvate încă: merg implicitele.', LENT);
  await expect(prag).toHaveValue('6');
  const istoric = page.locator('[data-set-istoric="aplicatie"]');
  await expect(istoric.locator('[data-ist="gol"]')).toHaveText('Nicio schimbare în audit.');
  // Implicitul, salvat fără nicio schimbare: nimic scris, nici audit.
  await salveaza.click();
  await expect(apl.locator('[data-set="apl-gata"]')).toHaveText('Nimic schimbat.', LENT);
  expect(await actiuniAudit()).toEqual([]);
  // În afara marginilor (1–100), cu mai mult de o zecimală sau gol: butonul oprit.
  for (const v of ['0', '0.9', '100.1', '7.25', '']) {
    await prag.fill(v);
    await expect(salveaza, `prag = „${v}”`).toBeDisabled();
  }
  await prag.fill('8.5');
  await expect(salveaza).toBeEnabled();
  await salveaza.click();
  await expect(apl.locator('[data-set="apl-gata"]')).toHaveText('Setările aplicației sunt salvate.', LENT);
  await expect(apl.locator('[data-set="apl-sursa"]')).toContainText('Schimbate ultima dată pe ');
  // Fără reîncărcare, formularul arată valoarea salvată.
  await expect(prag).toHaveValue('8.5');
  const s = (await citeste('setari/aplicatie')) as Record<string, { doubleValue?: number; integerValue?: string; stringValue?: string }>;
  expect([s['pragZoomCote']?.doubleValue, s['versiune']?.integerValue, s['schema']?.integerValue]).toEqual([8.5, '1', '1']);
  expect(await actiuniAudit()).toEqual(['setari.aplicatie']);
  await expect(istoric.locator('[data-pas]')).toHaveText([/^\d{2}\.\d{2}\.\d{4} · tu · pragul de zoom al cotelor: 6 → 8,5 %$/]);
  // Istoricul stă sub butonul secțiunii lui; al utilizării n-a primit nimic.
  const b = await salveaza.boundingBox();
  const i = await istoric.boundingBox();
  expect(b !== null && i !== null && i.y >= b.y + b.height).toBe(true);
  await expect(page.locator('[data-set-istoric="utilizare"] [data-ist="gol"]')).toBeVisible();
  // A doua salvare, pe versiunea citită după prima.
  await prag.fill('12');
  await salveaza.click();
  await expect(istoric.locator('[data-pas]')).toHaveCount(2, LENT);
  await expect(istoric.locator('[data-pas]').first()).toHaveText(/ · tu · pragul de zoom al cotelor: 8,5 → 12 %$/);
  expect((await citeste('setari/aplicatie'))['versiune']?.integerValue).toBe('2');
  // Reîncărcată, fila citește valoarea salvată.
  await page.reload();
  await page.locator('[data-fila="setari"]').click();
  await expect(prag).toHaveValue('12', LENT);
});

test('mesajul de după „Salvează” vine abia cu citirea de după: când apare, formularul e deja cel umplut din nou din ea, deci ce scrie owner-ul imediat după nu se pierde (conturile, utilizarea, răspunsurile rapide)', async ({ page }) => {
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), 'owner');
  await page.locator('[data-fila="setari"]').click();
  const util = page.locator('[data-set="utilizare"]');
  await expect(page.locator('[data-set="sursa"]')).toHaveText('Nesalvate încă: merg implicitele.', LENT);
  await expect(util.locator('[data-set="util-sursa"]')).toHaveText('Nesalvate încă: merg implicitele.', LENT);
  // De aici, citirea unui document de setări întârzie 1,5 s. În CI a întârziat singură (24.11, completul 45449914076):
  // mesajul apărea la răspunsul salvării, iar formularul se umplea din nou la citirea de după, peste ce scrisese proba.
  const sosite: string[] = [];
  await page.route((u) => u.port === '8085' && u.pathname.endsWith(':batchGet'), async (ruta) => {
    const corp = ruta.request().postData() ?? '';
    const care = ['setari/conturi', 'setari/utilizare', 'setari/raspunsuriRapide'].find((c) => corp.includes(c));
    if (care === undefined) {
      await ruta.continue();
      return;
    }
    await new Promise((gata) => { setTimeout(gata, 1500); });
    const raspuns = await ruta.fetch();
    sosite.push(care);
    await ruta.fulfill({ response: raspuns });
  });
  for (const f of [
    { doc: 'setari/conturi', camp: page.locator('[data-set="zile-offline"]'), salveaza: page.locator('[data-set="salveaza"]'), gata: page.locator('[data-set="gata"]'), mesaj: 'Setările sunt salvate.', scris: '9' },
    { doc: 'setari/utilizare', camp: util.locator('[data-set-util="lot"]'), salveaza: util.locator('[data-set="util-salveaza"]'), gata: util.locator('[data-set="util-gata"]'), mesaj: 'Nimic schimbat.', scris: '7' },
  ]) {
    // Câmpul de dinaintea salvării poartă un semn: formularul umplut din nou e altul, fără semn.
    await f.camp.evaluate((e) => { e.setAttribute('data-de-dinainte', ''); });
    await f.salveaza.click();
    // Prima salvare a setărilor conturilor le scrie (documentul nu există încă); a utilizării, cu implicitele, nu scrie nimic.
    await expect(f.gata).toHaveText(f.mesaj, LENT);
    // Mesajul la vedere: citirea de după a sosit deja, iar formularul e cel nou.
    expect(sosite, f.doc).toContain(f.doc);
    expect(await f.camp.getAttribute('data-de-dinainte'), f.doc).toBeNull();
    await expect(f.salveaza).toBeEnabled();
    // Ce se scrie acum rămâne: nicio altă citire nu mai vine peste formular.
    await f.camp.fill(f.scris);
    await page.waitForTimeout(2000);
    await expect(f.camp).toHaveValue(f.scris);
  }
  // Răspunsurile rapide: exemplele puse în listă, salvate; la mesaj, editorul e cel umplut din lista citită.
  const rapide = page.locator('[data-set="rapide"]');
  await rapide.locator('[data-set="rapide-exemple"]').click();
  const eticheta = rapide.locator('[data-rapid-rand="0"] [data-set="rapid-eticheta"]');
  await eticheta.evaluate((e) => { e.setAttribute('data-de-dinainte', ''); });
  await rapide.locator('[data-set="rapide-salveaza"]').click();
  await expect(rapide.locator('[data-set="rapide-gata"]')).toHaveText('Răspunsurile rapide sunt salvate.', LENT);
  expect(sosite).toContain('setari/raspunsuriRapide');
  expect(await eticheta.getAttribute('data-de-dinainte')).toBeNull();
  await eticheta.fill('Scris după salvare');
  await page.waitForTimeout(2000);
  await expect(eticheta).toHaveValue('Scris după salvare');
});

test('citirea de după „Salvează”, căzută: mesajul salvării apare oricum, lângă eroarea citirii, iar după „Reîncarcă” formularul nu rămâne ocupat', async ({ page }) => {
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), 'owner');
  await page.locator('[data-fila="setari"]').click();
  const util = page.locator('[data-set="utilizare"]');
  await expect(util.locator('[data-set="util-sursa"]')).toHaveText('Nesalvate încă: merg implicitele.', LENT);
  // De aici, citirea setărilor utilizării cade (rețeaua), până la „Reîncarcă”.
  let cade = true;
  await page.route((u) => u.port === '8085' && u.pathname.endsWith(':batchGet'), async (ruta) => {
    if (cade && (ruta.request().postData() ?? '').includes('setari/utilizare')) await ruta.abort('connectionfailed');
    else await ruta.continue();
  });
  await util.locator('[data-set-util="lot"]').fill('10');
  await util.locator('[data-set="util-salveaza"]').click();
  // Salvarea s-a făcut: mesajul ei apare, deși citirea de după a căzut.
  await expect(util.locator('[data-set="util-gata"]')).toHaveText('Setările utilizării sunt salvate.', LENT);
  const eroare = util.locator('[data-set="util-eroare-citire"]');
  await expect(eroare).toBeVisible();
  expect((await citeste('setari/utilizare'))['lotMinute']?.integerValue).toBe('10');
  // „Reîncarcă”, cu rețeaua la loc: formularul vine cu valoarea salvată și cu butonul liber, nu „ocupat”.
  cade = false;
  await eroare.getByRole('button', { name: 'Reîncarcă' }).click();
  await expect(util.locator('[data-set-util="lot"]')).toHaveValue('10', LENT);
  await expect(util.locator('[data-set="util-salveaza"]')).toBeEnabled();
});

test('un rol care doar citește conturile vede fila Utilizatori, fără schimbarea planului și fără istoric (nicio citire din audit), și nu vede Setările', async ({ page }) => {
  await puneCont('ana', new Date(Date.now() - ZI), new Date(Date.now() + 9 * ZI));
  await scrie('audit/Creare00000000000Ana', {
    schema: 1, cand: new Date(Date.now() - ZI), cine: 'ana', rol: null, actiune: 'conturi.creeaza', tinta: 'conturi/ana', inainte: null,
    dupa: { email: 'ana@exemplu.ro', plan: 'proba', probaPana: Date.now() + 9 * ZI },
  });
  await scrie(`roluri/${CONT_CIT}`, { nume: 'Conturi', permisiuni: ['conturi.citeste'] });
  await scrie('conturi/ana/sincron/proiecte', { folosit: 3_250_000, numar: 2 });
  // Fără „Audit: citește”, nimic nu se cere din audit (regulile ar refuza oricum): nici în adresă, nici în corpul cererii.
  const dinAudit: string[] = [];
  page.on('request', (q) => { if (new URL(q.url()).port === '8085' && `${q.url()} ${q.postData() ?? ''}`.includes('audit')) dinAudit.push(q.url()); });
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), CONT_CIT);
  await expect(page.locator('[data-admin="cont"]')).toContainText('Conturi', LENT);
  // Citirea conturilor dă și cifra conturilor noi în fila Azi (ADR 0260), deschisă întâi.
  expect(await file(page)).toEqual(['azi', 'utilizatori', 'cont']);
  await page.locator('[data-fila="utilizatori"]').click();
  await expect(rand(page, 'ana@exemplu.ro')).toHaveAttribute('data-plan', 'proba', LENT);
  await expect(detaliu(page).locator('h3')).toHaveText('ana@exemplu.ro');
  await expect(detaliu(page)).toContainText('Probă: încă 9 zile');
  // Proiectele din cont ale contului ales (ADR 0371 §4, felia 15.C↑e-4), citite prin server (`sincron/proiecte` e închis clientului).
  await expect(detaliu(page).locator('[data-util="proiecte"]')).toHaveText('2 proiecte în cont · 3,1 MB din 500 MB', LENT);
  await expect(page.locator('[data-util="formular-plan"], [data-util="salveaza-plan"]')).toHaveCount(0);
  await expect(page.locator('[data-util="text"]')).toHaveText('Cele mai noi conturi întâi. Rolul tău le citește, fără să schimbe planuri.');
  await expect(detaliu(page).locator('h4')).toHaveCount(0);
  await expect(page.locator('[data-util="istoric"], [data-util="istoric-gol"], [data-util="istoric-eroare"]')).toHaveCount(0);
  expect(dinAudit).toEqual([]);
});

test('un cont găsit de căutarea din antet vine ales, cu panoul lui; un rol care administrează conturile fără audit schimbă planul, fără istoric', async ({ page }) => {
  const acum = Date.now();
  await puneCont('ana', new Date(acum - 3 * ZI), new Date(acum + 5 * ZI));
  await puneCont('bob', new Date(acum - 2 * ZI), new Date(acum + 5 * ZI));
  await puneCont('cristi', new Date(acum - ZI), new Date(acum + 5 * ZI));
  await scrie(`roluri/${CONT_CIT}`, { nume: 'Conturi', permisiuni: ['conturi.administreaza'] });
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), CONT_CIT);
  await expect(page.locator('[data-fila="utilizatori"]')).toBeVisible(LENT);
  await page.locator('[data-fila="utilizatori"]').click();
  await expect(rand(page, 'cristi@exemplu.ro')).toHaveAttribute('data-ales', 'true', LENT);
  await page.locator('[data-fila="azi"]').click();
  await page.locator('[data-admin="cauta"]').fill('ana@');
  await page.locator('[data-gasit="conturi:ana"]').click();
  await expect(page.locator('[data-fila="utilizatori"]')).toHaveAttribute('aria-current', 'page');
  await expect(rand(page, 'ana@exemplu.ro')).toHaveAttribute('data-ales', 'true', LENT);
  await expect(rand(page, 'ana@exemplu.ro')).toHaveAttribute('data-gasit-aici', 'true');
  await expect(detaliu(page).locator('h3')).toHaveText('ana@exemplu.ro');
  // Administrarea fără „Audit: citește”: planul se schimbă din panou, iar istoricul nu se arată.
  await detaliu(page).locator('[data-util="schimbare"]').selectOption('gratuit');
  await detaliu(page).locator('[data-util="salveaza-plan"]').click();
  await expect(rand(page, 'ana@exemplu.ro')).toHaveAttribute('data-plan', 'gratuit', LENT);
  await expect(page.locator('[data-util="istoric"], [data-util="istoric-gol"], [data-util="istoric-eroare"]')).toHaveCount(0);
  expect((await citeste('conturi/ana'))['plan']?.stringValue).toBe('gratuit');
});

test('activitatea unui om (ADR 0262, A.11c): doar cu „Utilizare: sesiuni”, citită la cerere; sesiunile cele mai noi întâi, cu pașii și numele lor; citirea în audit', async ({ page, browser }) => {
  const ACT = 'RActivitate000000000';
  await puneCont('ana', new Date(Date.now() - ZI), new Date(Date.now() + 9 * ZI));
  const CTX = { versiune: 'ed4c30c777de', limba: 'ro', aranjament: 'insule', tema: 'deschisa', ecran: 'laptop', browser: 'edge', atingere: false, online: true };
  const lot = (sesiune: string, nr: number, primit: number, evenimente: unknown[]) => scrie(`utilizare/${sesiune}-${nr}`, {
    schema: 1, uid: 'ana', sesiune, nr, instanta: 'local', plan: 'proba', personal: false, primit: new Date(primit), inceput: new Date(primit - 120_000),
    context: CTX, evenimente, aruncate: 0, expiraLa: new Date(primit + 90 * ZI),
  });
  const A = (t: number, id: string, rez = 'ok') => ({ fel: 'actiune', t, id, de: 'bara', rez });
  await lot('anaaaaaaaaaaaaa1', 1, Date.now() - 2 * ZI, [A(1_000, 'document.importa'), A(5_000, 'document.taie', 'motiv.nimic-ales')]);
  await lot('anaaaaaaaaaaaaa2', 1, Date.now() - 3_600_000, [A(2_000, 'document.rol'), { fel: 'unealta', t: 3_000, id: 'noduri', de: 'tasta' }]);
  await lot('anaaaaaaaaaaaaa2', 2, Date.now() - 3_000_000, [A(65_000, 'export.gcode')]);
  // O sesiune veche, de 20 de loturi: cu ea, cronologia are două pagini.
  for (let i = 1; i <= 20; i++) await lot('anaaaaaaaaaaaaa0', i, Date.now() - 5 * ZI + i * 60_000, [A(i * 1_000, 'document.roteste')]);
  await scrie(`roluri/${ACT}`, { nume: 'Activitate', permisiuni: ['conturi.citeste', 'utilizare.sesiuni'] });
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), ACT);
  await page.locator('[data-fila="utilizatori"]').click();
  await expect(detaliu(page).locator('h3')).toHaveText('ana@exemplu.ro', LENT);
  // Nimic citit până la clic; apoi sesiunile, cea mai nouă întâi.
  const act = detaliu(page).locator('[data-util="activitate"]');
  await expect(act.locator('[data-sesiune]')).toHaveCount(0);
  await act.locator('[data-util="arata-activitatea"]').click();
  // Prima pagină (20 de loturi): cele două sesiuni noi și 17 loturi ale celei vechi; „Mai vechi” aduce restul, fără dubluri.
  await expect(act.locator('[data-sesiune]')).toHaveCount(3, LENT);
  await expect(act.locator('[data-sesiune]').first()).toHaveAttribute('data-sesiune', 'anaaaaaaaaaaaaa2');
  await expect(act.locator('[data-sesiune="anaaaaaaaaaaaaa0"] summary')).toContainText('17 pași');
  await act.locator('[data-util="mai-vechi"]').click();
  await expect(act.locator('[data-sesiune="anaaaaaaaaaaaaa0"] summary')).toContainText('20 de pași', LENT);
  await expect(act.locator('[data-sesiune]')).toHaveCount(3);
  await expect(act.locator('[data-sesiune]').first().locator('summary')).toContainText('versiunea ed4c30c777de · 3 pași · 1:03');
  await act.locator('[data-sesiune="anaaaaaaaaaaaaa2"] summary').click();
  await expect(act.locator('[data-sesiune="anaaaaaaaaaaaaa2"] li')).toHaveText([
    // „Exportă” din bară (`export.gcode`) deschide fereastra cu formatele (ADR 0294): numele lui întreg, fără „…”.
    '+0:02 Rolul de tăiere · acțiune', '+0:03 Noduri · unealtă', '+1:05 Exportă G-code / DXF / SVG / PDF / EPS / laser · acțiune',
  ]);
  await act.locator('[data-sesiune="anaaaaaaaaaaaaa1"] summary').click();
  await expect(act.locator('[data-sesiune="anaaaaaaaaaaaaa1"] li').nth(1)).toHaveText('+0:05 Taie vectorii · acțiune · motiv.nimic-ales');
  await expect(act.locator('[data-util="mai-vechi"]')).toHaveCount(0);
  // Citirea e în audit (cine, al cui).
  await expect.poll(actiuniAudit, LENT).toContain('utilizare.cronologie');

  // Un rol doar cu conturile: fără activitate (nici butonul).
  await scrie(`roluri/${CONT_CIT}`, { nume: 'Conturi', permisiuni: ['conturi.citeste'] });
  const alta = await browser.newPage();
  await deschide(alta);
  await puneRolul(alta, await intraCuGoogle(alta), CONT_CIT);
  await alta.locator('[data-fila="utilizatori"]').click();
  await expect(alta.locator('[data-util="detaliu"] h3')).toHaveText('ana@exemplu.ro', LENT);
  await expect(alta.locator('[data-util="activitate"]')).toHaveCount(0);
  await alta.close();
});

test('disocierea (ADR 0262, A.11e): cine administrează conturile desparte utilizarea de cont, cu confirmare; activitatea nu mai găsește nimic; contul rămâne cu data', async ({ page }) => {
  await puneCont('ana', new Date(Date.now() - ZI), new Date(Date.now() + 9 * ZI));
  await scrie('utilizare/anaaaaaaaaaaaaa1-1', {
    schema: 1, uid: 'ana', sesiune: 'anaaaaaaaaaaaaa1', nr: 1, primit: new Date(Date.now() - 3_600_000), inceput: new Date(Date.now() - 3_700_000),
    evenimente: [{ fel: 'actiune', t: 1_000, id: 'document.roteste', de: 'bara', rez: 'ok' }], aruncate: 0,
  });
  await deschide(page);
  await puneRolul(page, await intraCuGoogle(page), 'owner');
  await page.locator('[data-fila="utilizatori"]').click();
  await expect(detaliu(page).locator('h3')).toHaveText('ana@exemplu.ro', LENT);
  const dis = detaliu(page).locator('[data-util="disociere"]');
  // Întâi întreabă; „Renunță” nu face nimic.
  await dis.locator('[data-util="disociaza"]').click();
  await expect(dis.locator('[data-util="confirma-disocierea"]')).toBeEnabled();
  await expect(dis).toContainText('Nu se poate desface din aplicație.');
  await dis.getByRole('button', { name: 'Renunță' }).click();
  await expect(dis.locator('[data-util="disociaza"]')).toBeVisible();
  await dis.locator('[data-util="disociaza"]').click();
  await dis.locator('[data-util="confirma-disocierea"]').click();
  await expect(dis.locator('[data-util="disociat-acum"]')).toHaveText('Gata: un lot despărțit de cont.', LENT);
  await expect(dis.locator('[data-util="disociat"]')).toContainText('Despărțită de cont din', LENT);
  await expect(dis.locator('[data-util="disociaza"]')).toHaveCount(0);
  // Lotul are acum pseudonimul, nu contul; activitatea contului nu mai găsește nimic.
  const lot = await citeste('utilizare/anaaaaaaaaaaaaa1-1');
  expect(lot['uid']?.stringValue).toMatch(/^p[0-9a-f]{32}$/);
  await detaliu(page).locator('[data-util="arata-activitatea"]').click();
  await expect(detaliu(page).locator('[data-util="activitate-gol"]')).toBeVisible(LENT);
  await expect.poll(actiuniAudit, LENT).toContain('utilizare.disociaza');
});
