/**
 * Catalogul abonamentelor scris din admin (ADR 0400 §G, felia 29.A↑b-2), pe hârtie: ce face serverul cu un catalog cerut
 * față de cel din bază. Id-urile Stripe le pune doar serverul; un preț schimbat face un preț nou (cel vechi se arhivează),
 * fiindcă în Stripe un preț nu se schimbă; o reducere cu alte condiții face un cupon și un cod nou (codul vechi se oprește);
 * revizia unui nivel crește când i se schimbă capabilitățile, iar schimbarea cere confirmarea cu numărul abonaților; un nivel
 * cu abonați nu se șterge.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  abonamentExistent, abonamentInVigoare, CATALOG_PORNIRE, catalogCurat, type Abonament, type Catalog, type Nivel, type Reducere,
} from '../../shared/abonamente.ts';
import { combinaPasi, pasiDePastrat, pasiDin, pregatesteCatalog, stabil, stareSincronizare, type PasStripe } from '../../shared/abonamenteCatalog.ts';

/** Catalogul din bază, cu id-urile Stripe puse (cum ar fi după prima sincronizare). */
const BAZA: Catalog = {
  ...CATALOG_PORNIRE,
  versiune: 3,
  niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({
    ...n, stripeProdus: `prod_${n.id}`,
    preturi: { luna: { ...n.preturi.luna, stripe: `price_${n.id}L` }, an: { ...n.preturi.an, stripe: `price_${n.id}A` } },
  })),
};
const RED: Reducere = {
  id: 'r1', cod: 'ATELIER20', fel: 'procent', valoare: 20, durata: { fel: 'luni', luni: 3 }, niveluri: ['atelier'], pana: null,
  maxFolosiri: 100, activa: true, stripeCupon: 'cup1', stripeCod: 'promo_1',
};
const fara = (c: Catalog): Catalog => ({
  ...c,
  niveluri: c.niveluri.map((n) => ({ ...n, stripeProdus: null, preturi: { luna: { ...n.preturi.luna, stripe: null }, an: { ...n.preturi.an, stripe: null } } })),
  reduceri: c.reduceri.map((r) => ({ ...r, stripeCupon: null, stripeCod: null })),
});
const cuNivel = (c: Catalog, id: string, f: (n: Nivel) => Nivel): Catalog => ({ ...c, niveluri: c.niveluri.map((n) => (n.id === id ? f(n) : n)) });
const nimeni = {};

test('catalogul gol: totul se face în Stripe (trei produse, șase prețuri), versiunea 1, revizia 0', () => {
  const r = pregatesteCatalog(null, CATALOG_PORNIRE, nimeni);
  assert.equal(r.fel, 'bun');
  if (r.fel !== 'bun') return;
  assert.equal(r.catalog.versiune, 1);
  assert.deepEqual(r.pasi.filter((p) => p.fel === 'produs').map((p) => p.nivel), ['hobby', 'pro', 'atelier']);
  assert.deepEqual(r.pasi.filter((p) => p.fel === 'pret').map((p) => p.fel === 'pret' && `${p.nivel}/${p.perioada}/${p.suma}/${p.vechi}`),
    ['hobby/luna/999/null', 'hobby/an/9999/null', 'pro/luna/1999/null', 'pro/an/19900/null', 'atelier/luna/4999/null', 'atelier/an/49900/null']);
  assert.ok(r.catalog.niveluri.every((n) => n.revizie === 0));
  assert.deepEqual(r.confirmari, []);
});

test('id-urile Stripe le pune doar serverul: cele trimise de admin se ignoră, cele din bază rămân; fără schimbare, niciun pas', () => {
  const r = pregatesteCatalog(BAZA, fara(BAZA), nimeni);
  assert.equal(r.fel, 'bun');
  if (r.fel !== 'bun') return;
  assert.deepEqual(r.pasi, []);
  assert.deepEqual(r.catalog.niveluri.map((n) => n.preturi.luna.stripe), ['price_hobbyL', 'price_proL', 'price_atelierL']);
  assert.equal(r.catalog.versiune, 4);
  // Un id inventat de admin nu trece.
  const minciuna = cuNivel(BAZA, 'pro', (n) => ({ ...n, preturi: { ...n.preturi, luna: { suma: 1999, stripe: 'price_ALTUL' } } }));
  const r2 = pregatesteCatalog(BAZA, minciuna, nimeni);
  assert.equal(r2.fel === 'bun' && r2.catalog.niveluri[1]?.preturi.luna.stripe, 'price_proL');
  // Nici id-ul unui produs: pe un nivel din bază rămâne cel din bază, pe unul nou produsul îl face serverul.
  const produs = cuNivel(BAZA, 'pro', (n) => ({ ...n, stripeProdus: 'prod_ALTUL' }));
  const r3 = pregatesteCatalog(BAZA, produs, nimeni);
  assert.equal(r3.fel === 'bun' && r3.catalog.niveluri[1]?.stripeProdus, 'prod_pro');
  const nou = pregatesteCatalog(null, cuNivel(CATALOG_PORNIRE, 'pro', (n) => ({ ...n, stripeProdus: 'prod_ALTUL' })), nimeni);
  assert.equal(nou.fel === 'bun' && nou.catalog.niveluri[1]?.stripeProdus, null);
  assert.ok(nou.fel === 'bun' && nou.pasi.some((p) => p.fel === 'produs' && p.nivel === 'pro'));
});

test('un preț schimbat: un preț nou, cu cel vechi de arhivat; numele schimbat: produsul la zi; restul neatins', () => {
  const cerut = cuNivel(BAZA, 'pro', (n) => ({ ...n, nume: { ro: 'Pro+', en: 'Pro+' }, preturi: { ...n.preturi, an: { suma: 17900, stripe: null } } }));
  const r = pregatesteCatalog(BAZA, cerut, nimeni);
  assert.equal(r.fel, 'bun');
  if (r.fel !== 'bun') return;
  assert.deepEqual(r.pasi, [
    { fel: 'produs-la-zi', nivel: 'pro' },
    { fel: 'pret', nivel: 'pro', perioada: 'an', suma: 17900, vechi: 'price_proA' },
  ]);
  assert.equal(r.catalog.niveluri[1]?.preturi.an.stripe, null, 'id-ul îl pune executorul, după Stripe');
  assert.equal(r.catalog.niveluri[1]?.preturi.luna.stripe, 'price_proL');
});

test('capabilitățile schimbate: revizia crește; cu abonați, cererea fără confirmare e oprită, cu numărul și ce câștigă sau pierd', () => {
  const cerut = cuNivel(BAZA, 'pro', (n) => ({ ...n, capabilitati: n.capabilitati.filter((c) => c !== '3d') }));
  const fara = pregatesteCatalog(BAZA, cerut, { pro: 7 });
  assert.deepEqual(fara, { fel: 'confirma', confirmari: [{ nivel: 'pro', abonati: 7, adaugate: [], scoase: ['3d'] }] });
  const da = pregatesteCatalog(BAZA, cerut, { pro: 7 }, true);
  assert.equal(da.fel, 'bun');
  if (da.fel !== 'bun') return;
  assert.equal(da.catalog.niveluri[1]?.revizie, 1);
  assert.equal(da.catalog.niveluri[0]?.revizie, 0);
  assert.deepEqual(da.confirmari, [{ nivel: 'pro', abonati: 7, adaugate: [], scoase: ['3d'] }]);
  // Fără abonați, nimic de confirmat; revizia tot crește.
  const gol = pregatesteCatalog(BAZA, cerut, nimeni);
  assert.equal(gol.fel === 'bun' && gol.catalog.niveluri[1]?.revizie, 1);
  // Aceleași capabilități în altă ordine nu sunt o schimbare.
  const ordine = cuNivel(BAZA, 'pro', (n) => ({ ...n, capabilitati: [...n.capabilitati].reverse() }));
  const o = pregatesteCatalog(BAZA, ordine, { pro: 7 });
  assert.equal(o.fel === 'bun' && o.catalog.niveluri[1]?.revizie, 0);
});

test('un nivel scos: cu abonați, refuzat (se ascunde, nu se șterge); fără, produsul se arhivează', () => {
  const cerut = { ...BAZA, niveluri: BAZA.niveluri.filter((n) => n.id !== 'hobby') };
  assert.deepEqual(pregatesteCatalog(BAZA, cerut, { hobby: 2 }), { fel: 'refuz', motiv: 'nivel-cu-abonati', nivel: 'hobby' });
  const r = pregatesteCatalog(BAZA, cerut, nimeni);
  assert.equal(r.fel, 'bun');
  if (r.fel !== 'bun') return;
  assert.deepEqual(r.pasi, [{ fel: 'produs-arhivat', nivel: 'hobby', produs: 'prod_hobby', preturi: ['price_hobbyL', 'price_hobbyA'] }]);
  // Ascuns, cu abonați: merge (doar produsul la zi).
  const ascuns = pregatesteCatalog(BAZA, cuNivel(BAZA, 'hobby', (n) => ({ ...n, vizibil: false })), { hobby: 2 });
  assert.equal(ascuns.fel === 'bun' && ascuns.pasi.length, 1);
});

test('reducerile: una nouă face cuponul și codul; alte condiții, altele noi (codul vechi se oprește); doar „activă”, codul pornit sau oprit', () => {
  const cu = { ...BAZA, reduceri: [RED] };
  const noua = pregatesteCatalog(BAZA, fara(cu), nimeni);
  assert.deepEqual(noua.fel === 'bun' && noua.pasi, [{ fel: 'reducere', reducere: 'r1', vechiCod: null }]);
  const schimbata = pregatesteCatalog(cu, { ...cu, reduceri: [{ ...RED, valoare: 25, stripeCupon: null, stripeCod: null }] }, nimeni);
  assert.deepEqual(schimbata.fel === 'bun' && schimbata.pasi, [{ fel: 'reducere', reducere: 'r1', vechiCod: 'promo_1' }]);
  const oprita = pregatesteCatalog(cu, { ...cu, reduceri: [{ ...RED, activa: false }] }, nimeni);
  assert.deepEqual(oprita.fel === 'bun' && oprita.pasi, [{ fel: 'cod-activ', reducere: 'r1', cod: 'promo_1', activ: false }]);
  assert.equal(oprita.fel === 'bun' && oprita.catalog.reduceri[0]?.stripeCod, 'promo_1');
  const scoasa = pregatesteCatalog(cu, BAZA, nimeni);
  assert.deepEqual(scoasa.fel === 'bun' && scoasa.pasi, [{ fel: 'cod-activ', reducere: 'r1', cod: 'promo_1', activ: false }]);
});

test('un catalog cerut stricat e refuzat cu greșelile lui', () => {
  const r = pregatesteCatalog(BAZA, { ...BAZA, niveluri: [] , reduceri: [{ ...RED, niveluri: ['nimic'] }] }, nimeni);
  assert.equal(r.fel, 'refuz');
  assert.equal(r.fel === 'refuz' && r.motiv, 'catalog');
});

/* ── Reparațiile recenziei 47688529399 ──────────────────────────────────────────────────────────────────────────────── */

test('abonații: orice abonament care încă există în Stripe, și fără drept acum (plata poate reveni); nu cel anulat sau expirat', () => {
  const a = (stare: Abonament['stare']): Abonament => ({ nivel: 'hobby', perioada: 'luna', stare, perioadaDe: 0, perioadaPana: 1, anulatLaCapat: false });
  for (const s of ['active', 'trialing', 'past_due', 'unpaid', 'incomplete', 'paused', 'altceva'] as const) assert.equal(abonamentExistent(a(s)), true, s);
  for (const s of ['canceled', 'incomplete_expired'] as const) assert.equal(abonamentExistent(a(s)), false, s);
  // Ana pe hobby, cu plata eșuată de 3 zile: fără drept (grația, 1 zi), dar încă abonată în Stripe.
  const ana = { ...a('past_due'), perioadaDe: 0 };
  assert.equal(abonamentInVigoare(ana, 1, 3 * 86_400_000), false);
  assert.equal(abonamentExistent(ana), true);
});

test('lista albă la scriere: un câmp necunoscut nu ajunge în catalog; capabilitățile și nivelurile reducerilor, în ordinea catalogului', () => {
  const strain = {
    ...BAZA, extra: 'x',
    niveluri: BAZA.niveluri.map((n) => ({ ...n, secret: 1, nume: { ...n.nume, alt: 'y' } } as unknown as Nivel)),
    reduceri: [{ ...RED, niveluri: ['pro', 'atelier'], ascuns: true } as unknown as Reducere],
  } as unknown as Catalog;
  const r = pregatesteCatalog(BAZA, strain, nimeni);
  assert.equal(r.fel, 'bun');
  if (r.fel !== 'bun') return;
  assert.equal(stabil(r.catalog).includes('secret') || stabil(r.catalog).includes('extra') || stabil(r.catalog).includes('ascuns') || stabil(r.catalog).includes('alt'), false);
  assert.deepEqual(r.catalog.reduceri[0]?.niveluri, ['atelier', 'pro']);
  const invers = cuNivel(BAZA, 'pro', (n) => ({ ...n, capabilitati: [...n.capabilitati].reverse() }));
  const o = pregatesteCatalog(BAZA, invers, nimeni);
  assert.equal(o.fel === 'bun' && stabil({ ...o.catalog, versiune: BAZA.versiune }), stabil(catalogCurat(BAZA)));
});

test('pașii păstrați după o cădere: doar cei care poartă ce catalogul nu mai spune (prețul vechi, codul vechi, actualizările)', () => {
  const pasi: PasStripe[] = [
    { fel: 'produs', nivel: 'pro' },
    { fel: 'pret', nivel: 'pro', perioada: 'luna', suma: 1, vechi: null },
    { fel: 'pret', nivel: 'pro', perioada: 'an', suma: 2, vechi: 'price_proA' },
    { fel: 'reducere', reducere: 'r1', vechiCod: null },
    { fel: 'reducere', reducere: 'r2', vechiCod: 'promo_2' },
    { fel: 'cod-activ', reducere: 'r3', cod: 'promo_3', activ: false },
    { fel: 'produs-la-zi', nivel: 'hobby' },
    { fel: 'produs-arhivat', nivel: 'x', produs: 'prod_x', preturi: [] },
  ];
  assert.deepEqual(pasiDePastrat(pasi), [pasi[2], pasi[4], pasi[5], pasi[6], pasi[7]]);
  assert.deepEqual(pasiDin(JSON.parse(JSON.stringify(pasi))), pasi);
  assert.deepEqual(pasiDin([{ fel: 'nimic' }, { fel: 'pret', nivel: 'pro' }, 3]), []);
});

test('pașii combinați: prețul și codul vechi rămase se mută pe pasul nou al aceluiași loc; altfel se arhivează sau se opresc; dublurile cad', () => {
  const ramasi: PasStripe[] = [
    { fel: 'pret', nivel: 'pro', perioada: 'an', suma: 17900, vechi: 'price_proA' },
    { fel: 'pret', nivel: 'hobby', perioada: 'luna', suma: 1099, vechi: 'price_hobbyL' },
    { fel: 'reducere', reducere: 'r1', vechiCod: 'promo_1' },
    { fel: 'reducere', reducere: 'r9', vechiCod: 'promo_9' },
    { fel: 'cod-activ', reducere: 'r3', cod: 'promo_3', activ: false },
    { fel: 'produs-la-zi', nivel: 'atelier' },
  ];
  const noi: PasStripe[] = [
    { fel: 'pret', nivel: 'pro', perioada: 'an', suma: 18900, vechi: null },
    { fel: 'produs-arhivat', nivel: 'hobby', produs: 'prod_hobby', preturi: ['price_hobbyA'] },
    { fel: 'reducere', reducere: 'r1', vechiCod: null },
    { fel: 'cod-activ', reducere: 'r3', cod: 'promo_3', activ: true },
    { fel: 'produs-la-zi', nivel: 'atelier' },
  ];
  assert.deepEqual(combinaPasi(ramasi, noi), [
    { fel: 'cod-activ', reducere: 'r9', cod: 'promo_9', activ: false },
    { fel: 'pret', nivel: 'pro', perioada: 'an', suma: 18900, vechi: 'price_proA' },
    { fel: 'produs-arhivat', nivel: 'hobby', produs: 'prod_hobby', preturi: ['price_hobbyA', 'price_hobbyL'] },
    { fel: 'reducere', reducere: 'r1', vechiCod: 'promo_1' },
    { fel: 'cod-activ', reducere: 'r3', cod: 'promo_3', activ: true },
    { fel: 'produs-la-zi', nivel: 'atelier' },
  ]);
  // Fără pași noi pe aceleași locuri: prețul vechi se arhivează singur, actualizările rămân.
  assert.deepEqual(combinaPasi([ramasi[0]!, ramasi[5]!], []), [{ fel: 'pret-arhivat', pret: 'price_proA' }, ramasi[5]]);
});

test('starea față de Stripe vine din catalog și din pașii rămași, nu din existența cheii', () => {
  assert.equal(stareSincronizare(BAZA, []), 'sincronizat');
  assert.equal(stareSincronizare(BAZA, [{ fel: 'pret-arhivat', pret: 'price_x' }]), 'de-reluat');
  assert.equal(stareSincronizare(fara(BAZA), []), 'fara-stripe');
  assert.equal(stareSincronizare(cuNivel(BAZA, 'pro', (n) => ({ ...n, stripeProdus: null })), []), 'de-reluat');
  assert.equal(stareSincronizare(null, []), 'fara-stripe');
});
