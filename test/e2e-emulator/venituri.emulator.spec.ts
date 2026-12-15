import { expect, test, type Page } from '@playwright/test';

/**
 * Fila Venituri din `/admin` (ADR 0400 §E 13, felia 29.A↑f-2), pe emulatoare: sumele scrise de jobul de noapte în
 * `venituriZi`, citite de filă: cifrele zilei celei mai noi, diferența față de acum ~30 de zile, nivelurile cu numele din
 * catalog, „MOD DE TEST”, un document stricat numărat, nu socotit; un rol cu „Venituri: citește” vede fila, unul fără ea, nu.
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
const VENITURI = 'RVenituri0000000000A';
const ERORI = 'RErori00000000000000';

test.beforeEach(async () => {
  await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${PROIECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`${AUTH}/emulator/v1/projects/${PROIECT}/accounts`, { method: 'DELETE' });
});

function val(x: unknown): unknown {
  if (x === null) return { nullValue: null };
  if (x instanceof Date) return { timestampValue: x.toISOString() };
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


/** Ziua de azi, în fusul României (ca jobul), la clipa dată. */
const ziua = (t: number): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest' }).format(new Date(t));
/**
 * Ziua cu `n` zile în urmă, din calendar, nu în ore (recenzia 48081483086): `Date.now() − n · 24 h`, formatat în ora României,
 * ieșea după trecerea la ora de iarnă cu o zi mai târziu (pe 10.11, la 23:30, `zi(31)` dădea 11.10, deci nicio zi de comparat).
 */
function zi(n: number, azi = ziua(Date.now())): string {
  const [a, l, d] = azi.split('-').map(Number);
  return new Date(Date.UTC(a ?? 0, (l ?? 1) - 1, (d ?? 1) - n)).toISOString().slice(0, 10);
}
/** O noapte din fereastra în care proba veche cădea: 10.11.2026, 23:30 în ora României (21:30 UTC). */
const NOAPTE = Date.UTC(2026, 10, 10, 21, 30);
const nivelGol = { activi: 0, inProba: 0, esuate: 0, anulateLaCapat: 0, lunar: 0, anual: 0, mrr: 0 };
async function sume(z: string, d: Record<string, unknown>): Promise<void> {
  await scrie(`venituriZi/${z}`, {
    schema: 1, zi: z, mrr: 0, arpu: 0, platitori: 0, inProba: 0, esuate: 0, anulateLaCapat: 0, incheiate: 0, necunoscute: 0,
    sarite: 0, catalog: 3, mod: 'test', calculatLa: new Date(), peNivel: {}, numeNiveluri: {}, ...d,
  });
}

test('owner-ul: cifrele zilei celei mai noi, diferența față de acum 30 de zile, nivelurile, „MOD DE TEST”', async ({ page }) => {
  test.setTimeout(90_000);
  // Ceasul paginii, fixat în noaptea de după ora de iarnă în care zilele socotite în ore ieșeau greșit; zilele, din același ceas.
  await page.clock.setFixedTime(NOAPTE);
  const azi = ziua(NOAPTE);
  expect(azi).toBe('2026-11-10');
  // Ieri (ultima zi bună): 2 Pro lunare (19,99) + 1 Hobby anual (99,99): MRR 3998 + 833 = 4831, 3 plătitori, ARPU 1610; Atelier
  // fără plătitori. Ordinea cheilor hărții nu e garantată: ordinea catalogului e scrisă de job.
  await sume(zi(1, azi), {
    mrr: 4831, arpu: 1610, platitori: 3, inProba: 2, esuate: 1, anulateLaCapat: 1, incheiate: 4, necunoscute: 1,
    // Cheile scrise în altă ordine decât a catalogului (și decât a numelor): fila le așază după `ordineNiveluri`.
    peNivel: {
      atelier: { ...nivelGol },
      pro: { ...nivelGol, activi: 2, lunar: 2, inProba: 2, esuate: 1, anulateLaCapat: 1, mrr: 3998 },
      hobby: { ...nivelGol, activi: 1, anual: 1, mrr: 833 },
    },
    numeNiveluri: { hobby: { ro: 'Hobby', en: 'Hobby' }, pro: { ro: 'Profesional', en: 'Professional' }, atelier: { ro: 'Atelier', en: 'Workshop' } },
    ordineNiveluri: ['hobby', 'pro', 'atelier'],
  });
  // Acum 31 de zile: un singur Pro.
  await sume(zi(31, azi), { mrr: 1999, arpu: 1999, platitori: 1, peNivel: { pro: { ...nivelGol, activi: 1, lunar: 1, mrr: 1999 } } });
  // Azi, o zi cu o cifră stricată: nu e socotită, deci ultima zi rămâne ieri (recenzia 48051556799: proba pe ziua care contează).
  // Întreagă, cu o singură cifră stricată: citită, ar fi ultima zi.
  await sume(zi(0, azi), { mrr: 'mult', arpu: 1, platitori: 1 });

  await intraCuRolul(page, 'owner');
  await page.locator('[data-fila="venituri"]').first().click();
  await expect(page.locator('[data-ven="fila"]')).toBeVisible(LENT);
  await expect(page.locator('[data-ven="mod-test"]')).toHaveText('MOD DE TEST');
  await expect(page.locator('[data-ven="stripe"]')).toHaveAttribute('href', /dashboard\.stripe\.com\/test/);
  await expect(page.locator('[data-ven-cifra="mrr"] dd')).toContainText('48,31 €');
  await expect(page.locator('[data-ven="dif-mrr"]')).toHaveText(`+28,32 € față de ${zi(31, azi)}`);
  await expect(page.locator('[data-ven="dif-platitori"]')).toHaveText(`+2 față de ${zi(31, azi)}`);
  await expect(page.locator('[data-ven-cifra="arpu"] dd')).toHaveText('16,10 €');
  await expect(page.locator('[data-ven-cifra="proba"] dd')).toHaveText('2');
  await expect(page.locator('[data-ven-cifra="esuate"] dd')).toHaveText('1');
  await expect(page.locator('[data-ven-cifra="anulate"] dd')).toHaveText('1');
  await expect(page.locator('[data-ven-cifra="incheiate"] dd')).toHaveText('4');
  await expect(page.locator('[data-ven="necunoscute"]')).toContainText('Un abonament e pe un nivel care nu mai e în catalog');
  // În ordinea catalogului (Hobby, Pro, Atelier), nu în cea a cheilor din Firestore.
  expect(await page.locator('[data-ven-nivel]').evaluateAll((x) => x.map((e) => e.getAttribute('data-ven-nivel')))).toEqual(['hobby', 'pro', 'atelier']);
  await expect(page.locator('[data-ven-nivel="pro"]')).toContainText('Profesional');
  await expect(page.locator('[data-ven-nivel="pro"]')).toContainText('39,98 €');
  await expect(page.locator('[data-ven-nivel="hobby"]')).toContainText('8,33 €');
});

test('fără sume: fila spune că jobul de noapte n-a rulat încă', async ({ page }) => {
  await intraCuRolul(page, 'owner');
  await page.locator('[data-fila="venituri"]').first().click();
  await expect(page.locator('[data-ven="gol"]')).toContainText('02:45', LENT);
});

test('plățile (felia 29.A↑f-9): eșuatele încă neplătite și ultimele plăți, cele mai noi întâi, cu contul și linkul facturii', async ({ page }) => {
  test.setTimeout(90_000);
  const la = (zi: number, ora: number) => Date.UTC(2026, 11, zi, ora - 2, 0);
  const plata = (id: string, d: Record<string, unknown>) => scrie(`stripePlati/${id}`, { moneda: 'eur', live: false, uid: null, ...d });
  await plata('in_e1', { fel: 'esuata', suma: 4999, la: la(12, 10), uid: 'omUnu' });
  await plata('in_e2', { fel: 'esuata', suma: 1999, la: la(13, 9) });
  await plata('in_p1', { fel: 'platita', suma: 1999, la: la(11, 8), uid: 'omDoi' });
  await plata('in_p2', { fel: 'platita', suma: 9999, la: la(13, 11), moneda: 'usd' });
  await plata('in_rau', { fel: 'platita', suma: 'mult', la: la(13, 12) });
  // Fără sume ale zilei: listele se văd oricum.
  await intraCuRolul(page, 'owner');
  await page.locator('[data-fila="venituri"]').first().click();
  const plati = page.locator('[data-ven="plati"]');
  await expect(plati).toBeVisible(LENT);
  const ids = (fel: string) => plati.locator(`[data-ven-plati="${fel}"] [data-factura]`).evaluateAll((x) => x.map((e) => e.getAttribute('data-factura')));
  await expect.poll(() => ids('esuata')).toEqual(['in_e2', 'in_e1']);
  await expect.poll(() => ids('platita')).toEqual(['in_p2', 'in_p1']);
  const e1 = plati.locator('[data-factura="in_e1"]');
  await expect(e1).toContainText('49,99 €');
  await expect(e1).toContainText('12.12.2026');
  await expect(e1.locator('[data-ven="cont"]')).toHaveText('omUnu');
  await expect(plati.locator('[data-factura="in_e2"] [data-ven="cont"]')).toHaveText('—');
  await expect(plati.locator('[data-factura="in_p2"]')).toContainText('99,99 USD');
  await expect(e1.locator('a')).toHaveAttribute('href', 'https://dashboard.stripe.com/test/invoices/in_e1');
  await expect(plati.locator('[data-factura="in_rau"]')).toHaveCount(0);
});

test('fără plăți: listele spun că nu e niciuna', async ({ page }) => {
  await intraCuRolul(page, 'owner');
  await page.locator('[data-fila="venituri"]').first().click();
  await expect(page.locator('[data-ven-plati="esuata"] [data-ven="fara-plati"]')).toHaveText('Nicio plată eșuată.', LENT);
  await expect(page.locator('[data-ven-plati="platita"] [data-ven="fara-plati"]')).toHaveText('Nicio plată încă.');
});

test('un rol cu „Venituri: citește” vede fila și sumele; unul doar cu erori, nu', async ({ page, browser }) => {
  test.setTimeout(90_000);
  await sume(zi(0), { mrr: 1999, arpu: 1999, platitori: 1, peNivel: { pro: { ...nivelGol, activi: 1, lunar: 1, mrr: 1999 } } });
  await scrie(`roluri/${VENITURI}`, { nume: 'Contabilitate', permisiuni: ['venituri.citeste'] });
  await scrie(`roluri/${ERORI}`, { nume: 'Erori', permisiuni: ['erori.citeste'] });
  await intraCuRolul(page, VENITURI);
  await page.locator('[data-fila="venituri"]').first().click();
  await expect(page.locator('[data-ven-cifra="mrr"] dd')).toContainText('19,99 €', LENT);
  await expect(page.locator('[data-fila="abonamente"]')).toHaveCount(0);

  const ctx = await browser.newContext({ locale: 'ro-RO' });
  const alta = await ctx.newPage();
  await intraCuRolul(alta, ERORI);
  await expect(alta.locator('[data-fila="venituri"]')).toHaveCount(0);
  await ctx.close();
});
