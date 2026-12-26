import { expect, test, type Page } from '@playwright/test';
import { deschideMeniulContului } from '../e2e/ajutor-panza.ts';

/**
 * Panoul „Abonamentul” (ADR 0400 §D, felia 29.A↑e), pe emulatoare, pe build-ul real. Un client cu adresa confirmată intră din
 * panoul contului și deschide „Abonamentul…” din meniul contului. Întâi pe serverul adevărat (callable-ul `abonament`, prin
 * bucata contului; fără catalog și fără Stripe pe emulatoare): proba contului nou, „niciun plan de vânzare”, Escape închide
 * și dă focusul înapoi butonului Cont. Apoi cu răspunsurile callable-ului înlocuite în pagină (Stripe-ul de test nu e pe
 * emulatoare): eticheta modului de test, prețul lunar și anual, „Alege” duce la adresa plății, iar plata eșuată arată
 * sfârșitul grației și doar portalul.
 */

test.use({ locale: 'ro-RO' });

const PROIECT = 'demo-cncvs2';
const AUTH = 'http://127.0.0.1:9095';
const CONFIG = {
  instanta: 'local',
  firebase: { apiKey: 'demo-cheie', authDomain: `${PROIECT}.firebaseapp.com`, projectId: PROIECT, appId: '1:1:web:1' },
  emulatoare: { auth: AUTH, firestore: '127.0.0.1:8085', functions: '127.0.0.1:5005' },
};
/** Primul apel al unui callable după pornirea emulatorului de funcții trece de 5 s. */
const LENT = { timeout: 30_000 };

test.beforeEach(async () => {
  await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`${AUTH}/emulator/v1/projects/${PROIECT}/accounts`, { method: 'DELETE' });
});

async function clientConfirmat(email: string, parola: string): Promise<void> {
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-cheie`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: parola, returnSecureToken: true }),
  });
  expect(r.status, await r.clone().text()).toBe(200);
  const { localId } = (await r.json()) as { localId: string };
  const c = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROIECT}/accounts:update`, {
    method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ localId, emailVerified: true }),
  });
  expect(c.status, await c.clone().text()).toBe(200);
}

/** Clientul intră (contul se deschide pe server: proba de 14 zile), apoi deschide panoul abonamentului din meniul contului. */
async function intraSiDeschide(page: Page): Promise<ReturnType<Page['getByTestId']>> {
  await clientConfirmat('ana@exemplu.ro', 'parola-anei-1');
  await page.route('**/config.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(CONFIG) }));
  await page.goto('/');
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="intra"]').click();
  const d = page.getByTestId('dialog-cont');
  await d.locator('[data-camp="cont-email"]').fill('ana@exemplu.ro');
  await d.locator('[data-camp="cont-parola"]').fill('parola-anei-1');
  await d.locator('[data-buton="cont-intra"]').click();
  await expect(d.locator('[data-cont="intrat"]')).toBeVisible(LENT);
  await d.locator('[data-buton="inchide-cont"]').click();
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="abonament"]').click();
  const p = page.getByTestId('dialog-abonament');
  await expect(p).toBeVisible();
  return p;
}

/** Răspunsurile callable-ului `abonament`, înlocuite în pagină; cererile se țin minte. */
async function abonamentFals(page: Page, raspunde: (cerere: { actiune: string; nivel?: string; perioada?: string }) => unknown): Promise<string[]> {
  const cereri: string[] = [];
  await page.route('**/europe-central2/abonament', async (r) => {
    const { data } = r.request().postDataJSON() as { data: { actiune: string; nivel?: string; perioada?: string } };
    cereri.push([data.actiune, data.nivel, data.perioada].filter(Boolean).join(' '));
    await r.fulfill({ contentType: 'application/json', body: JSON.stringify({ result: raspunde(data) }) });
  });
  return cereri;
}

const NIVELURI = [
  { id: 'hobby', nume: { ro: 'Hobby', en: 'Hobby' }, descriere: { ro: 'Pentru acasă.', en: 'For home.' }, capabilitati: ['desen', 'export-gcode'], ordine: 1, preturi: { luna: 999, an: 9999 } },
  { id: 'pro', nume: { ro: 'Pro', en: 'Pro' }, descriere: { ro: '', en: '' }, capabilitati: ['desen', 'export-gcode', 'cloud'], ordine: 2, preturi: { luna: 1999, an: 19900 } },
];

test('pe serverul adevărat: proba contului nou, niciun plan de vânzare; Escape închide panoul și lasă focusul pe pagină', async ({ page }) => {
  test.setTimeout(90_000);
  const p = await intraSiDeschide(page);
  await expect(p.locator('[data-abonament="plan"]')).toHaveText('Ești în proba gratuită: mai sunt 14 zile.', LENT);
  await expect(p.locator('[data-abonament="fara-niveluri"]')).toBeVisible();
  // Fără cheia Stripe pe emulatoare: plata vine în curând, fără eticheta modului de test și fără portal.
  await expect(p.locator('[data-abonament="in-curand"]')).toBeVisible();
  await expect(p.locator('[data-abonament="mod-test"]')).toHaveCount(0);
  await expect(p.locator('[data-abonament="portal"]')).toHaveCount(0);
  await page.locator('body').focus();
  await page.keyboard.press('Escape');
  await expect(p).toHaveCount(0);
  // Deschis cu mausul din meniul contului: focusul rămâne pe pagină (felia 28.1↑v-5, „ca celelalte”).
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('modul de test, prețul lunar și anual, „Alege” duce la plată; plata eșuată: sfârșitul grației și doar portalul', async ({ page }) => {
  test.setTimeout(90_000);
  let abonament: unknown = null;
  const cereri = await abonamentFals(page, (c) => (c.actiune === 'catalog'
    ? { ok: true, niveluri: NIVELURI, plata: 'test', abonament, portal: abonament !== null }
    : { ok: true, fel: c.actiune === 'portal' ? 'portal' : 'checkout', url: `/?abonament=${c.actiune}` }));
  let p = await intraSiDeschide(page);
  await expect(p.locator('[data-abonament="mod-test"]')).toContainText('MOD DE TEST');
  await expect(p.locator('[data-nivel="hobby"] [data-pret]')).toHaveText('9,99 € / lună');
  await expect(p.locator('[data-nivel="pro"] [data-cap="cloud"]')).toHaveText('Biblioteca în cont');
  await p.locator('[data-perioada="an"]').click();
  await expect(p.locator('[data-perioada="an"]')).toHaveAttribute('aria-checked', 'true');
  await expect(p.locator('[data-nivel="pro"] [data-pret]')).toHaveText('199 € / an');
  await expect(p.locator('[data-abonament="portal"]')).toHaveCount(0);
  await p.locator('[data-nivel="pro"] [data-abonament="alege"]').click();
  await page.waitForURL(/\?abonament=plateste$/);
  expect(cereri).toContain('plateste pro an');

  // Plata eșuată: nivelul ținut e marcat, nimic de ales (a doua plată nu se dă), doar portalul.
  abonament = { nivel: 'hobby', perioada: 'luna', stare: 'past_due', perioadaDe: Date.now() - 30 * 864e5, perioadaPana: Date.now() + 864e5, anulatLaCapat: false };
  await page.goto('/');
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="abonament"]').click();
  p = page.getByTestId('dialog-abonament');
  await expect(p.locator('[data-abonament="are-abonament"]')).toBeVisible(LENT);
  await expect(p.locator('[data-nivel="hobby"]')).toHaveAttribute('data-al-tau', '');
  await expect(p.locator('[data-abonament="alege"]')).toHaveCount(0);
  // Dreptul ținut e încă proba (webhook-ul n-a scris nimic pe emulatoare): grația trecută, deci fără dată.
  await expect(p.locator('[data-abonament="plan"]')).toHaveText('Plata pentru Hobby a eșuat, iar grația a trecut. Actualizează cardul la „Gestionează plata și facturile”.');
  await p.locator('[data-abonament="portal"]').click();
  await page.waitForURL(/\?abonament=portal$/);
});

for (const plan of ['personal', 'dezactivat'] as const) {
  test(`${plan}: nimic de cumpărat, dar portalul rămâne cât există un client Stripe (29.A↑e-3)`, async ({ page }) => {
    test.setTimeout(90_000);
    // Dreptul dat de serverul adevărat (proba), schimbat în pagină pe planul de probat.
    await page.route('**/europe-central2/cont', async (r) => {
      const raspuns = await r.fetch();
      const j = (await raspuns.json()) as { result?: { drept?: Record<string, unknown> } };
      if (j.result?.drept) j.result.drept = { ...j.result.drept, plan, pana: null };
      await r.fulfill({ response: raspuns, json: j });
    });
    let portal = true;
    await abonamentFals(page, (c) => (c.actiune === 'catalog'
      ? { ok: true, niveluri: NIVELURI, plata: 'test', abonament: null, portal }
      : { ok: true, fel: 'portal', url: '/?abonament=portal' }));
    let p = await intraSiDeschide(page);
    await expect(p.locator('[data-abonament="plan"]')).toHaveText(plan === 'personal' ? 'Ești în echipă: ai totul.' : 'Contul tău e dezactivat.', LENT);
    await expect(p.locator('[data-abonament="alege"]')).toHaveCount(0);
    await expect(p.locator('[data-abonament="portal"]')).toBeVisible();
    // Fără client Stripe: fără portal.
    portal = false;
    await p.locator('[data-abonament="inchide"]').click();
    await (await deschideMeniulContului(page)).locator('[data-meniu-cont="abonament"]').click();
    p = page.getByTestId('dialog-abonament');
    await expect(p.locator('[data-abonament="plan"]')).toBeVisible(LENT);
    await expect(p.locator('[data-abonament="alege"]')).toHaveCount(0);
    await expect(p.locator('[data-abonament="portal"]')).toHaveCount(0);
  });
}

test('întoarcerea din Checkout (29.A↑e-2): panoul se deschide singur, așteaptă abonamentul, adresa se curăță; renunțarea o spune', async ({ page }) => {
  test.setTimeout(90_000);
  let catalog = 0;
  const activ = { nivel: 'pro', perioada: 'an', stare: 'active', perioadaDe: Date.now(), perioadaPana: Date.now() + 365 * 864e5, anulatLaCapat: false };
  // Webhook-ul scrie abonamentul abia după a doua citire: panoul trebuie să recitească până îl vede.
  const cereri = await abonamentFals(page, (c) => (c.actiune === 'catalog'
    ? { ok: true, niveluri: NIVELURI, plata: 'test', abonament: ++catalog > 2 ? activ : null, portal: catalog > 2 }
    : { ok: false }));
  let p = await intraSiDeschide(page);
  await p.locator('[data-abonament="inchide"]').click();
  catalog = 0;
  await page.goto('/?test&abonament=platit#x');
  p = page.getByTestId('dialog-abonament');
  await expect(p.locator('[data-abonament="intoarcere"]')).toHaveAttribute('data-plata', 'asteapta', LENT);
  await expect(page).toHaveURL(/\/\?test#x$/);
  await expect(p.locator('[data-abonament="intoarcere"]')).toHaveAttribute('data-plata', 'gata', { timeout: 20_000 });
  await expect(p.locator('[data-abonament="intoarcere"]')).toHaveText('Plata a ajuns: abonamentul e activ.');
  await expect(p.locator('[data-nivel="pro"]')).toHaveAttribute('data-al-tau', '');
  expect(cereri.filter((c) => c === 'catalog').length).toBeGreaterThanOrEqual(3);
  // O reîncărcare nu-l mai deschide: adresa nu mai are `abonament`.
  await page.reload();
  await expect(page.locator('[data-editare="cont"]')).toBeVisible();
  await expect(page.getByTestId('dialog-abonament')).toHaveCount(0);
  // Renunțarea: panoul o spune și nu așteaptă nimic.
  await page.goto('/?abonament=renuntat');
  p = page.getByTestId('dialog-abonament');
  await expect(p.locator('[data-abonament="intoarcere"]')).toHaveText('Plata a fost anulată; nimic nu s-a schimbat.', LENT);
  await expect(page).toHaveURL(/\/$/);
});

test('panoul redeschis după plată aduce la zi dreptul ținut, o singură dată, fără reîncărcare (29.A↑e-3)', async ({ page }) => {
  test.setTimeout(90_000);
  // Până la „plată”, serverul adevărat (proba). Apoi catalogul vede abonamentul din Stripe, iar contul îl spune abia după
  // webhook (`contPlatit`), ca în viața reală.
  let catalogPlatit = false;
  let contPlatit = false;
  let ceruteDupaPlata = 0;
  await page.route('**/europe-central2/cont', async (r) => {
    const raspuns = await r.fetch();
    const j = (await raspuns.json()) as { result?: { drept?: Record<string, unknown> } };
    if (catalogPlatit) ceruteDupaPlata++;
    if (contPlatit && j.result?.drept) j.result.drept = { ...j.result.drept, plan: 'abonament', nivel: 'pro', pana: Date.now() + 365 * 864e5, capabilitati: ['desen', 'export-gcode', 'cloud'] };
    await r.fulfill({ response: raspuns, json: j });
  });
  const activ = { nivel: 'pro', perioada: 'an', stare: 'active', perioadaDe: Date.now(), perioadaPana: Date.now() + 365 * 864e5, anulatLaCapat: false };
  await abonamentFals(page, (c) => (c.actiune === 'catalog'
    ? { ok: true, niveluri: NIVELURI, plata: 'test', abonament: catalogPlatit ? activ : null, portal: catalogPlatit }
    : { ok: false }));
  const planTinut = (): Promise<unknown> => page.evaluate(() => (JSON.parse(localStorage.getItem('cncvs2.cont') ?? 'null') as { drept?: { plan?: string } } | null)?.drept?.plan);
  const redeschide = async (): Promise<ReturnType<Page['getByTestId']>> => {
    await page.getByTestId('dialog-abonament').locator('[data-abonament="inchide"]').click();
    await (await deschideMeniulContului(page)).locator('[data-meniu-cont="abonament"]').click();
    const d = page.getByTestId('dialog-abonament');
    await expect(d.locator('[data-nivel="pro"]')).toBeVisible(LENT);
    return d;
  };
  // O cerere a contului pleacă în cel mult o secundă după ce panoul a citit catalogul; trei secunde fără una înseamnă că n-a plecat.
  const linisteContului = async (): Promise<void> => { await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000); };
  let p = await intraSiDeschide(page);
  await expect(p.locator('[data-abonament="alege"]').first()).toBeVisible(LENT);
  expect(await planTinut()).toBe('proba');
  // Catalogul vede abonamentul, contul încă nu (webhook-ul n-a ajuns): o singură cerere a contului pe deschidere, nu o buclă.
  catalogPlatit = true;
  p = await redeschide();
  await expect(p.locator('[data-nivel="pro"]')).toHaveAttribute('data-al-tau', '', LENT);
  await linisteContului();
  expect(ceruteDupaPlata).toBe(1);
  expect(await planTinut()).toBe('proba');
  // Webhook-ul a scris abonamentul în cont: panoul redeschis aduce dreptul ținut la zi, fără reîncărcare.
  contPlatit = true;
  p = await redeschide();
  await expect.poll(planTinut, LENT).toBe('abonament');
  await linisteContului();
  expect(ceruteDupaPlata).toBe(2);
  // La zi: panoul redeschis nu mai cere contul.
  p = await redeschide();
  await expect(p.locator('[data-nivel="pro"]')).toHaveAttribute('data-al-tau', '', LENT);
  await linisteContului();
  expect(ceruteDupaPlata).toBe(2);
});

test('fără cont deschis, întoarcerea din Checkout doar curăță adresa: niciun panou', async ({ page }) => {
  await page.route('**/config.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(CONFIG) }));
  await page.goto('/?abonament=platit');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('[data-editare="cont"]')).toBeVisible();
  // Un panou deschis greșit ar aduce întâi bucata lui (`lazy`): „niciun panou” se cere abia după ce rețeaua s-a liniștit și
  // pagina s-a desenat din nou, nu cât bucata ar fi încă pe drum (29.A↑e-3).
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => new Promise<void>((ok) => { requestAnimationFrame(() => { requestAnimationFrame(() => { ok(); }); }); }));
  await expect(page.getByTestId('dialog-abonament')).toHaveCount(0);
});
