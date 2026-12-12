import { expect, test, type Page } from '@playwright/test';
import { CATALOG_PORNIRE } from '../../shared/abonamente.ts';

/**
 * Fila Abonamente din `/admin` (ADR 0400 §G 25, felia 29.A↑d), pe emulatoare, prin callable-ul `administreazaAbonamentele`
 * (fără Stripe încă, deci „Fără Stripe încă”): catalogul de pornire pus din filă, un preț schimbat, o greșeală pe câmp care
 * oprește „Salvează”, istoricul versiunilor; o capabilitate scoasă dintr-un nivel cu abonați cere confirmarea, cu numărul lor
 * și ce pierd; un rol cu „Abonamente: administrează” vede fila, unul fără ea, nu.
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
const LENT = { timeout: 60_000 };
const ABONAMENTE = 'RAbonamente000000000';
const ERORI = 'RErori00000000000000';

test.beforeEach(async () => {
  await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`${AUTH}/emulator/v1/projects/${PROIECT}/accounts`, { method: 'DELETE' });
});

function val(x: unknown): unknown {
  if (x === null) return { nullValue: null };
  if (typeof x === 'string') return { stringValue: x };
  if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(val) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(x as object).map(([k, v]) => [k, val(v)])) } };
}
async function scrie(cale: string, d: Record<string, unknown>): Promise<void> {
  const r = await fetch(`${FS}/${cale}`, {
    method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, val(v)])) }),
  });
  expect(r.status, await r.clone().text()).toBe(200);
}

async function intraCuRolul(page: Page, rol: string): Promise<void> {
  await page.route('**/config.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(CONFIG) }));
  await page.goto('/admin');
  const [fereastra] = await Promise.all([page.waitForEvent('popup'), page.locator('[data-admin="intra"]').click()]);
  await fereastra.waitForLoadState();
  await fereastra.locator('#add-account-button').click();
  await fereastra.locator('#autogen-button').click();
  await fereastra.locator('#sign-in').click();
  const uid = (await page.locator('[data-admin="uid"]').textContent()) ?? '';
  await scrie(`staff/${uid}`, { rol });
  await page.locator('[data-admin="reincearca"]').click();
  await expect(page.locator('[data-fila="cont"]')).toBeVisible(LENT);
}

const nivel = (page: Page, id: string) => page.locator(`[data-nivel="${id}"]`);

test('owner-ul: catalogul de pornire pus din filă, un preț schimbat, o greșeală care oprește „Salvează”, istoricul', async ({ page }) => {
  test.setTimeout(120_000);
  await intraCuRolul(page, 'owner');
  await page.locator('[data-fila="abonamente"]').first().click();
  await expect(page.locator('[data-ab="fara-catalog"]')).toBeVisible(LENT);
  await expect(page.locator('[data-ab="stare"]')).toHaveAttribute('data-stare', 'fara-stripe');
  await expect(page.locator('[data-ab="fara-istoric"]')).toBeVisible();
  await page.locator('[data-ab="porneste"]').click();
  await expect(page.locator('[data-nivel]')).toHaveCount(3);
  await expect(nivel(page, 'pro').locator('[data-camp="an"]')).toHaveValue('199');
  await expect(nivel(page, 'hobby').locator('[data-camp="luna"]')).toHaveValue('9,99');
  await page.locator('[data-ab="salveaza"]').click();
  await expect(page.locator('[data-ab="gata"]')).toContainText('versiunea 1', LENT);
  await expect(page.locator('[data-ab="istoric"] [data-versiune]')).toHaveCount(1);
  await expect(page.locator('[data-ab="salveaza"]')).toBeDisabled();
  // Un preț de neînțeles: câmpul roșu, „Salvează” oprit; unul bun: versiunea 2.
  const an = nivel(page, 'pro').locator('[data-camp="an"]');
  await an.fill('179,999');
  await expect(an).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('[data-ab="salveaza"]')).toBeDisabled();
  await an.fill('179');
  await page.locator('[data-ab="salveaza"]').click();
  await expect(page.locator('[data-ab="gata"]')).toContainText('versiunea 2', LENT);
  await expect(page.locator('[data-ab="istoric"] [data-versiune]')).toHaveCount(2);
  await expect(page.locator('[data-ab="istoric"] [data-versiune]').first()).toHaveAttribute('data-versiune', '2');
  // Un nivel nou, fără nume: greșeala judecății, spusă în cuvinte.
  await page.locator('[data-ab="nivel-nou"]').click();
  await expect(page.locator('[data-ab="probleme"] [data-problema="nivel-nume"]')).toBeVisible();
  await page.locator('[data-ab="renunta"]').click();
  await expect(page.locator('[data-nivel]')).toHaveCount(3);
});

test('recenzia 47930612569: două niveluri noi rămân două; „Ordinea” se poate goli; „Salvează” oprit cât se recitește catalogul', async ({ page }) => {
  test.setTimeout(120_000);
  await intraCuRolul(page, 'owner');
  await page.locator('[data-fila="abonamente"]').first().click();
  await page.locator('[data-ab="porneste"]').click();
  await page.locator('[data-ab="salveaza"]').click();
  await expect(page.locator('[data-ab="gata"]')).toContainText('versiunea 1', LENT);
  // Un nivel nou, redenumit, apoi încă unul (primul id liber e iar `nivel-1`): scrisul în al doilea nu-l atinge pe primul.
  await page.locator('[data-ab="nivel-nou"]').click();
  await nivel(page, 'nivel-1').locator('[data-camp="id"]').fill('scoala');
  await page.locator('[data-ab="nivel-nou"]').click();
  await expect(page.locator('[data-nivel]')).toHaveCount(5);
  await nivel(page, 'nivel-1').locator('[data-camp="nume-ro"]').fill('Doi');
  await expect(nivel(page, 'scoala')).toHaveCount(1);
  await expect(nivel(page, 'scoala').locator('[data-camp="nume-ro"]')).toHaveValue('');
  await expect(page.locator('[data-nivel]')).toHaveCount(5);
  await nivel(page, 'scoala').locator('[data-ab="scoate-nivel"]').click();
  await expect(page.locator('[data-nivel]')).toHaveCount(4);
  await expect(nivel(page, 'nivel-1').locator('[data-camp="nume-ro"]')).toHaveValue('Doi');
  await page.locator('[data-ab="renunta"]').click();
  // „Ordinea” golită: câmpul roșu, „Salvează” oprit; scrisă din nou, merge.
  const ordine = nivel(page, 'pro').locator('[data-camp="ordine"]');
  await ordine.fill('');
  await expect(ordine).toHaveValue('');
  await expect(ordine).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('[data-ab="salveaza"]')).toBeDisabled();
  await ordine.fill('5');
  await expect(ordine).toHaveAttribute('aria-invalid', 'false');
  // Salvată, cu citirea de după ținută: butonul rămâne oprit și mesajul nu apare până sosește ea.
  let elibereaza = (): void => {};
  const tinut = new Promise<void>((ok) => { elibereaza = ok; });
  let tinute = 0;
  const citire = (u: URL): boolean => u.pathname.endsWith('/administreazaAbonamentele');
  await page.route(citire, async (r) => {
    if ((r.request().postData() ?? '').includes('"citeste"')) { tinute += 1; await tinut; }
    await r.continue();
  });
  await page.locator('[data-ab="salveaza"]').click();
  await expect.poll(() => tinute, { message: 'citirea de după e ținută', ...LENT }).toBe(1);
  await expect(page.locator('[data-ab="salveaza"]')).toBeDisabled();
  await expect(page.locator('[data-ab="gata"]')).toHaveCount(0);
  // Cât se recitește, nimic din formular nu se poate scrie: citirea l-ar arunca (recenzia 47959268906).
  await expect(page.locator('[data-ab="nivel-nou"]')).toBeDisabled();
  await expect(page.locator('[data-ab="reducere-noua"]')).toBeDisabled();
  await expect(nivel(page, 'pro').locator('[data-camp="nume-ro"]')).toBeDisabled();
  await expect(nivel(page, 'pro').locator('[data-ab="scoate-nivel"]')).toBeDisabled();
  elibereaza();
  await page.unroute(citire);
  await expect(page.locator('[data-ab="gata"]')).toContainText('versiunea 2', LENT);
  await expect(nivel(page, 'pro').locator('[data-camp="ordine"]')).toHaveValue('5');
  // După citire, formularul se poate scrie din nou.
  await expect(page.locator('[data-ab="nivel-nou"]')).toBeEnabled();
  await expect(nivel(page, 'pro').locator('[data-camp="nume-ro"]')).toBeEnabled();
});

test('o capabilitate scoasă dintr-un nivel cu abonați cere confirmarea, cu numărul lor și ce pierd; nivelul nu se scoate', async ({ page }) => {
  test.setTimeout(120_000);
  await intraCuRolul(page, 'owner');
  await page.locator('[data-fila="abonamente"]').first().click();
  await page.locator('[data-ab="porneste"]').click();
  await page.locator('[data-ab="salveaza"]').click();
  await expect(page.locator('[data-ab="gata"]')).toContainText('versiunea 1', LENT);
  const acum = Date.now();
  await scrie('conturi/abonata', {
    email: 'a@exemplu.ro', plan: 'proba', probaPana: acum - 1,
    abonament: { nivel: 'pro', perioada: 'luna', stare: 'active', perioadaDe: acum - 86_400_000, perioadaPana: acum + 29 * 86_400_000, anulatLaCapat: false },
  });
  await page.reload();
  await page.locator('[data-fila="abonamente"]').first().click();
  await expect(nivel(page, 'pro').locator('[data-ab="abonati"]')).toHaveText('1 abonat', LENT);
  await expect(nivel(page, 'pro').locator('[data-ab="scoate-nivel"]')).toBeDisabled();
  await nivel(page, 'pro').locator('[data-cap="cloud"]').uncheck();
  await page.locator('[data-ab="salveaza"]').click();
  const confirma = page.locator('[data-ab="confirma"]');
  await expect(confirma).toBeVisible(LENT);
  await expect(confirma.locator('[data-confirmare="pro"]')).toContainText('„pro”: 1 abonat.');
  await expect(confirma.locator('[data-confirmare="pro"]')).toContainText('Pierd: Biblioteca în cont');
  await page.locator('[data-ab="confirma-da"]').click();
  await expect(page.locator('[data-ab="gata"]')).toContainText('versiunea 2', LENT);
  await expect(nivel(page, 'pro').locator('[data-cap="cloud"]')).not.toBeChecked();
});

test('diferit de catalog (ADR 0400 §G 23, felia 29.A↑f-7): ce e în Stripe și nu e în catalog se vede în filă; „Lasă” îl ascunde', async ({ page }) => {
  test.setTimeout(120_000);
  await scrie('abonamente/catalog', {
    ...CATALOG_PORNIRE, versiune: 1,
    niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({
      ...n, stripeProdus: `prod_${n.id}`,
      preturi: { luna: { ...n.preturi.luna, stripe: `price_${n.id}luna` }, an: { ...n.preturi.an, stripe: `price_${n.id}an` } },
    })),
  });
  const copie = (id: string, d: Record<string, unknown>) => scrie(`stripeObiecte/${id}`, {
    id, activ: true, sters: false, alNostru: false, produs: null, suma: null, moneda: null, interval: null, la: Date.now(), lasat: false, ...d,
  });
  await copie('price_mana', { fel: 'pret', produs: 'prod_pro', suma: 2490, moneda: 'eur', interval: 'luna' });
  await copie('VARA', { fel: 'cupon' });
  await copie('VECHI', { fel: 'cupon', lasat: true });
  await copie('price_nou', { fel: 'pret', produs: 'prod_pro', alNostru: true });
  await intraCuRolul(page, 'owner');
  await page.locator('[data-fila="abonamente"]').first().click();
  const dif = page.locator('[data-ab="diferente"]');
  await expect(dif.locator('h3')).toHaveText('Diferit de catalog în Stripe (2)', LENT);
  await expect(dif.locator('[data-id="price_mana"] span')).toHaveText('Un preț făcut în Stripe pe nivelul pro: 24,90 EUR, lunar; catalogul nu-l ține.');
  await expect(dif.locator('[data-id="VARA"] span')).toHaveText('Un cupon făcut în Stripe, din afara catalogului.');
  await expect(dif.locator('[data-id="VECHI"], [data-id="price_nou"]')).toHaveCount(0);
  await dif.locator('[data-id="VARA"] [data-ab="lasa"]').click();
  await expect(dif.locator('h3')).toHaveText('Diferit de catalog în Stripe (1)', LENT);
  await expect(dif.locator('[data-id="VARA"]')).toHaveCount(0);
});

test('„Ia-l în catalog” (ADR 0400 §G 23, felia 29.A↑f-8): prețul făcut în Stripe devine prețul nivelului, după confirmare', async ({ page }) => {
  test.setTimeout(120_000);
  await scrie('abonamente/catalog', {
    ...CATALOG_PORNIRE, versiune: 1,
    niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({
      ...n, stripeProdus: `prod_${n.id}`,
      preturi: { luna: { ...n.preturi.luna, stripe: `price_${n.id}luna` }, an: { ...n.preturi.an, stripe: `price_${n.id}an` } },
    })),
  });
  const copie = (id: string, d: Record<string, unknown>) => scrie(`stripeObiecte/${id}`, {
    id, activ: true, sters: false, alNostru: false, produs: null, suma: null, moneda: null, interval: null, la: Date.now(), lasat: false, ...d,
  });
  await copie('price_mana', { fel: 'pret', produs: 'prod_pro', suma: 2490, moneda: 'eur', interval: 'luna' });
  await copie('price_usd', { fel: 'pret', produs: 'prod_pro', suma: 2490, moneda: 'usd', interval: 'luna' });
  await copie('VARA', { fel: 'cupon' });
  await intraCuRolul(page, 'owner');
  await page.locator('[data-fila="abonamente"]').first().click();
  const dif = page.locator('[data-ab="diferente"]');
  await expect(dif.locator('h3')).toHaveText('Diferit de catalog în Stripe (3)', LENT);
  // Doar prețul în euro se poate lua; cel în dolari își spune motivul; cuponul are doar „Lasă”.
  await expect(dif.locator('[data-id="price_usd"] [data-ab="ia"]')).toHaveCount(0);
  await expect(dif.locator('[data-id="price_usd"] [data-ab="nu-se-ia"]')).toHaveText('Nu se poate lua în catalog: prețul nu e în euro.');
  await expect(dif.locator('[data-id="VARA"] [data-ab="ia"]')).toHaveCount(0);
  // Cu o schimbare nesalvată în formular, „Ia-l în catalog” e oprit.
  const luna = nivel(page, 'pro').locator('[data-camp="luna"]');
  await expect(luna).toHaveValue('19,99');
  await luna.fill('21');
  await expect(dif.locator('[data-id="price_mana"] [data-ab="ia"]')).toBeDisabled();
  await page.locator('[data-ab="renunta"]').click();
  await dif.locator('[data-id="price_mana"] [data-ab="ia"]').click();
  await expect(dif.locator('[data-ab="ia-confirmare"]')).toHaveText(
    'Prețul lunar al nivelului pro devine 24,90 EUR, cu prețul acesta din Stripe. Prețul de acum se arhivează în Stripe; abonații de acum rămân pe prețul lor.',
  );
  await dif.locator('[data-ab="ia-da"]').click();
  await expect(page.locator('[data-ab="gata"]')).toContainText('versiunea 2', LENT);
  await expect(luna).toHaveValue('24,90');
  await expect(dif.locator('h3')).toHaveText('Diferit de catalog în Stripe (2)');
  await expect(dif.locator('[data-id="price_mana"]')).toHaveCount(0);
  await expect(page.locator('[data-ab="istoric"] [data-versiune]').first()).toHaveAttribute('data-versiune', '2');
});

test('un rol cu „Abonamente: administrează” vede fila; unul doar cu erori, nu', async ({ page, browser }) => {
  test.setTimeout(120_000);
  await scrie(`roluri/${ABONAMENTE}`, { nume: 'Vânzări', permisiuni: ['abonamente.administreaza'] });
  await scrie(`roluri/${ERORI}`, { nume: 'Erori', permisiuni: ['erori.citeste'] });
  await intraCuRolul(page, ABONAMENTE);
  await expect(page.locator('[data-fila="abonamente"]').first()).toBeVisible();
  await page.locator('[data-fila="abonamente"]').first().click();
  await expect(page.locator('[data-ab="fara-catalog"]')).toBeVisible(LENT);
  const alta = await browser.newPage({ locale: 'ro-RO' });
  await intraCuRolul(alta, ERORI);
  await expect(alta.locator('[data-fila="erori"]').first()).toBeVisible();
  await expect(alta.locator('[data-fila="abonamente"]')).toHaveCount(0);
  await alta.close();
});
