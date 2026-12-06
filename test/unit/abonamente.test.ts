/**
 * Abonamentele (ADR 0400, felia 29.A↑a), pe hârtie: catalogul de pornire (Q1 a, Q2 a), judecata unui catalog scris din
 * admin (§G), valabilitatea unui abonament Stripe cu grația de 1 zi (Q4) și planul efectiv cu abonamentul (§C, ordinea:
 * personal > dezactivat > abonament > gratuit > proba > expirat).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAPABILITATI } from '../../shared/capabilitati.ts';
import { capabilitatiPlan, dreptBun, dreptDin, dreptLaZi, permite, ZI_MS, type Drept } from '../../shared/conturi.ts';
import {
  abonamentDin, abonamentInVigoare, CATALOG_PORNIRE, catalogDin, dreptCalculat, GRATIE_IMPLICITA, planCuAbonament, problemeCatalog,
  zileGratieDin, type Abonament, type Catalog, type ProblemaCatalog,
} from '../../shared/abonamente.ts';

const T0 = Date.UTC(2026, 11, 6, 12, 0);
const caps = (id: string, c: Catalog = CATALOG_PORNIRE) => c.niveluri.find((n) => n.id === id)?.capabilitati;

test('capabilitățile noi: 3d, planse, posturi-atelier, în catalog; proba și gratuitul le au pe toate, expiratul le păstrează', () => {
  for (const c of ['3d', 'planse', 'posturi-atelier'] as const) assert.ok((CAPABILITATI as readonly string[]).includes(c));
  assert.deepEqual(capabilitatiPlan('proba'), [...CAPABILITATI]);
  assert.ok(capabilitatiPlan('expirat').includes('3d'));
  assert.ok(!capabilitatiPlan('expirat').includes('export-gcode'));
});

test('catalogul de pornire: Hobby, Pro, Atelier, prețurile ediției întâi în cenți EUR, capabilitățile din Q2 a', () => {
  assert.deepEqual(CATALOG_PORNIRE.niveluri.map((n) => n.id), ['hobby', 'pro', 'atelier']);
  const pret = (id: string) => CATALOG_PORNIRE.niveluri.find((n) => n.id === id)?.preturi;
  assert.deepEqual([pret('hobby')?.luna.suma, pret('hobby')?.an.suma], [999, 9999]);
  assert.deepEqual([pret('pro')?.luna.suma, pret('pro')?.an.suma], [1999, 19900]);
  assert.deepEqual([pret('atelier')?.luna.suma, pret('atelier')?.an.suma], [4999, 49900]);
  assert.deepEqual(caps('hobby'), ['desen', 'cam', 'export-gcode', 'export-vectori', 'masina']);
  assert.deepEqual(caps('pro'), ['desen', 'cam', 'export-gcode', 'export-vectori', 'masina', 'cloud', '3d', 'planse', 'posturi-atelier']);
  assert.deepEqual(caps('atelier'), [...CAPABILITATI]);
  assert.equal(CATALOG_PORNIRE.niveluri.every((n) => n.vizibil && n.stripeProdus === null && n.preturi.luna.stripe === null), true);
  assert.deepEqual(problemeCatalog(CATALOG_PORNIRE), []);
  assert.equal(GRATIE_IMPLICITA, 1);
});

/** O copie a catalogului de pornire, schimbată de `f`. */
function cu(f: (c: { niveluri: Record<string, unknown>[]; reduceri: Record<string, unknown>[] } & Record<string, unknown>) => void): unknown {
  const c = structuredClone(CATALOG_PORNIRE) as unknown as { niveluri: Record<string, unknown>[]; reduceri: Record<string, unknown>[] } & Record<string, unknown>;
  f(c);
  return c;
}
const reducere = (alt: Record<string, unknown> = {}) => ({
  id: 'r1', cod: 'ATELIER20', fel: 'procent', valoare: 20, durata: { fel: 'luni', luni: 3 }, niveluri: ['atelier'], pana: null,
  maxFolosiri: 100, activa: true, stripeCupon: null, stripeCod: null, ...alt,
});

test('judecata catalogului: un catalog bun trece întreg; fiecare greșeală are codul ei, iar catalogDin dă null', () => {
  const bun = cu((c) => { c.reduceri.push(reducere()); });
  assert.deepEqual(problemeCatalog(bun), []);
  assert.deepEqual(catalogDin(bun), bun);
  const cazuri: [string, unknown][] = [
    ['forma', null],
    ['forma', cu((c) => { c.versiune = -1; })],
    ['nivel-id', cu((c) => { c.niveluri[0]!.id = 'Hobby'; })],
    ['nivel-dublu', cu((c) => { c.niveluri[1]!.id = 'hobby'; })],
    ['nivel-nume', cu((c) => { c.niveluri[0]!.nume = { ro: '', en: 'Hobby' }; })],
    ['nivel-nume', cu((c) => { c.niveluri[0]!.nume = { ro: 'Ho\u0007bby', en: 'Hobby' }; })],
    ['nivel-descriere', cu((c) => { c.niveluri[0]!.descriere = { ro: 'x'.repeat(301), en: '' }; })],
    ['nivel-capabilitati', cu((c) => { c.niveluri[0]!.capabilitati = []; })],
    ['nivel-capabilitati', cu((c) => { c.niveluri[0]!.capabilitati = ['desen', 'zbor']; })],
    ['nivel-capabilitati', cu((c) => { c.niveluri[0]!.capabilitati = ['desen', 'desen']; })],
    ['nivel-pret', cu((c) => { (c.niveluri[0]!.preturi as { luna: { suma: number } }).luna.suma = 99; })],
    ['nivel-pret', cu((c) => { (c.niveluri[0]!.preturi as { an: { suma: number } }).an.suma = 9.5; })],
    ['nivel-pret', cu((c) => { (c.niveluri[0]!.preturi as { an: { suma: number } }).an.suma = 100_001; })],
    ['nivel-stripe', cu((c) => { (c.niveluri[0]!.preturi as { luna: { stripe: string } }).luna.stripe = 'prod_1'; })],
    ['nivel-stripe', cu((c) => { c.niveluri[0]!.stripeProdus = 'price_1'; })],
    ['niveluri-multe', cu((c) => { for (let i = 0; i < 10; i++) c.niveluri.push({ ...c.niveluri[0]!, id: `n${i}x` }); })],
    ['reducere-cod', cu((c) => { c.reduceri.push(reducere({ cod: 'atelier20' })); })],
    ['reducere-dubla', cu((c) => { c.reduceri.push(reducere(), reducere({ id: 'r2' })); })],
    ['reducere-valoare', cu((c) => { c.reduceri.push(reducere({ valoare: 0 })); })],
    ['reducere-valoare', cu((c) => { c.reduceri.push(reducere({ valoare: 101 })); })],
    ['reducere-valoare', cu((c) => { c.reduceri.push(reducere({ fel: 'suma', valoare: 100_001 })); })],
    ['reducere-durata', cu((c) => { c.reduceri.push(reducere({ durata: { fel: 'luni', luni: 37 } })); })],
    ['reducere-niveluri', cu((c) => { c.reduceri.push(reducere({ niveluri: ['nimic'] })); })],
    ['reducere-limite', cu((c) => { c.reduceri.push(reducere({ maxFolosiri: 0 })); })],
    ['reducere-stripe', cu((c) => { c.reduceri.push(reducere({ stripeCod: 'coupon_1' })); })],
  ];
  for (const [cod, x] of cazuri as [ProblemaCatalog, unknown][]) {
    assert.ok(problemeCatalog(x).includes(cod), `${cod}: ${JSON.stringify(problemeCatalog(x))}`);
    assert.equal(catalogDin(x), null, cod);
  }
  // O reducere fără niveluri merge pe toate; suma fixă, în cenți.
  assert.deepEqual(problemeCatalog(cu((c) => { c.reduceri.push(reducere({ niveluri: [], fel: 'suma', valoare: 500, durata: { fel: 'o-data' } })); })), []);
  assert.deepEqual(problemeCatalog(cu((c) => { c.reduceri.push(reducere({ durata: { fel: 'totdeauna' }, pana: T0, maxFolosiri: null })); })), []);
});

const abon = (alt: Partial<Abonament> = {}): Abonament => ({
  nivel: 'pro', perioada: 'luna', stare: 'active', perioadaDe: T0 - 10 * ZI_MS, perioadaPana: T0 + 20 * ZI_MS, anulatLaCapat: false, ...alt,
});

test('abonamentul în vigoare: activ sau în probă până la capătul perioadei (plus grația); cu plata eșuată, grația de la începutul perioadei neplătite', () => {
  const g = 1;
  assert.equal(abonamentInVigoare(abon(), g, T0), true);
  assert.equal(abonamentInVigoare(abon({ stare: 'trialing' }), g, T0), true);
  // Anulat la capăt: ține până la capătul perioadei plătite (Q4).
  assert.equal(abonamentInVigoare(abon({ anulatLaCapat: true }), g, T0 + 20 * ZI_MS - 1), true);
  assert.equal(abonamentInVigoare(abon({ anulatLaCapat: true }), g, T0 + 20 * ZI_MS), false);
  // Activ, dar reînnoirea n-a venit: grația peste capătul perioadei, apoi nu.
  assert.equal(abonamentInVigoare(abon(), g, T0 + 21 * ZI_MS - 1), true);
  assert.equal(abonamentInVigoare(abon(), g, T0 + 21 * ZI_MS), false);
  // Plata eșuată: o zi de la începutul perioadei neplătite.
  const eșuat = abon({ stare: 'past_due', perioadaDe: T0, perioadaPana: T0 + 30 * ZI_MS });
  assert.equal(abonamentInVigoare(eșuat, g, T0 + ZI_MS - 1), true);
  assert.equal(abonamentInVigoare(eșuat, g, T0 + ZI_MS), false);
  assert.equal(abonamentInVigoare(eșuat, 0, T0), false);
  assert.equal(abonamentInVigoare(eșuat, 3, T0 + 3 * ZI_MS - 1), true);
  for (const stare of ['canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused', 'altceva'] as const) {
    assert.equal(abonamentInVigoare(abon({ stare }), g, T0), false, stare);
  }
});

test('planul cu abonamentul: personal > dezactivat > abonament > gratuit > proba > expirat; capabilitățile vin din nivelul din catalog', () => {
  const c = CATALOG_PORNIRE;
  const plan = (o: Partial<Parameters<typeof planCuAbonament>[0]>) => planCuAbonament({
    tinut: 'proba', probaPana: null, personal: false, abonament: null, catalog: c, zileGratie: 1, acum: T0, ...o,
  });
  assert.deepEqual(plan({ personal: true, tinut: 'dezactivat', abonament: abon() }), { plan: 'personal', nivel: null, capabilitati: [...CAPABILITATI], pana: null });
  assert.equal(plan({ tinut: 'dezactivat', abonament: abon() }).plan, 'dezactivat');
  assert.deepEqual(plan({ tinut: 'gratuit', abonament: abon() }), { plan: 'abonament', nivel: 'pro', capabilitati: caps('pro'), pana: T0 + 21 * ZI_MS });
  assert.deepEqual(plan({ abonament: abon({ nivel: 'hobby' }), probaPana: T0 + ZI_MS }), { plan: 'abonament', nivel: 'hobby', capabilitati: caps('hobby'), pana: T0 + 21 * ZI_MS });
  // Anulat la capăt: dreptul ține exact până la capătul perioadei, fără grație.
  assert.equal(plan({ abonament: abon({ anulatLaCapat: true }) }).pana, T0 + 20 * ZI_MS);
  // Plata eșuată: până la sfârșitul grației.
  assert.equal(plan({ abonament: abon({ stare: 'past_due', perioadaDe: T0 - ZI_MS / 2 }) }).pana, T0 + ZI_MS / 2);
  // Un nivel ascuns rămâne al abonaților lui; unul care nu mai e în catalog nu dă nimic (cade pe planul ținut).
  const ascuns = { ...c, niveluri: c.niveluri.map((n) => n.id === 'pro' ? { ...n, vizibil: false } : n) };
  assert.equal(plan({ abonament: abon(), catalog: ascuns }).nivel, 'pro');
  const farăPro = { ...c, niveluri: c.niveluri.filter((n) => n.id !== 'pro') };
  assert.equal(plan({ tinut: 'gratuit', abonament: abon(), catalog: farăPro }).plan, 'gratuit');
  // Fără abonament în vigoare: ca azi.
  assert.deepEqual(plan({ tinut: 'gratuit', abonament: abon({ stare: 'canceled' }) }), { plan: 'gratuit', nivel: null, capabilitati: [...CAPABILITATI], pana: null });
  assert.deepEqual(plan({ probaPana: T0 + ZI_MS }), { plan: 'proba', nivel: null, capabilitati: [...CAPABILITATI], pana: T0 + ZI_MS });
  assert.deepEqual(plan({ probaPana: T0 }), { plan: 'expirat', nivel: null, capabilitati: capabilitatiPlan('expirat'), pana: null });
});

test('dreptul unui abonament: cu capabilitățile și id-ul nivelului, ținut de aplicație până la `pana`, apoi expirat (cu nivelul)', () => {
  const r = planCuAbonament({ tinut: 'proba', probaPana: null, personal: false, abonament: abon({ nivel: 'hobby' }), catalog: CATALOG_PORNIRE, zileGratie: 1, acum: T0 });
  const d: Drept = dreptCalculat(r, 30, T0);
  assert.equal(d.plan, 'abonament');
  assert.equal(d.nivel, 'hobby');
  assert.equal(d.pana, T0 + 21 * ZI_MS);
  assert.ok(dreptBun(d));
  assert.equal(permite(d, 'export-gcode', T0), true);
  assert.equal(permite(d, '3d', T0), false);
  assert.equal(permite(d, 'cloud', T0), false);
  assert.equal(dreptLaZi(d, T0 + 21 * ZI_MS - 1).plan, 'abonament');
  const dupa = dreptLaZi(d, T0 + 21 * ZI_MS);
  assert.equal(dupa.plan, 'expirat');
  assert.equal(dupa.nivel, 'hobby', 'expiratul ține minte că a fost un abonament');
  // În afara abonamentului: fără nivel.
  assert.equal('nivel' in dreptCalculat(planCuAbonament({ tinut: 'gratuit', probaPana: null, personal: false, abonament: null, catalog: CATALOG_PORNIRE, zileGratie: 1, acum: T0 }), 7, T0), false);
  assert.deepEqual(dreptDin('gratuit', null, 7, T0).capabilitati, [...CAPABILITATI]);
  // Un abonament fără `pana` sau fără nivel nu e un drept bun; un nivel greșit, nici.
  assert.equal(dreptBun({ ...d, pana: null }), false);
  const { nivel: _n, ...faraNivel } = d;
  assert.equal(dreptBun(faraNivel), false);
  assert.equal(dreptBun({ ...d, nivel: 'Hobby!' }), false);
});

test('capcana: planul `abonament` fără nivel n-are nicio capabilitate (un Hobby nu primește cloud din plan)', () => {
  assert.deepEqual(capabilitatiPlan('abonament'), []);
  assert.deepEqual(dreptDin('abonament', T0 + ZI_MS, 7, T0).capabilitati, []);
  const hobby = dreptCalculat(planCuAbonament({ tinut: 'gratuit', probaPana: null, personal: false, abonament: abon({ nivel: 'hobby' }), catalog: CATALOG_PORNIRE, zileGratie: 1, acum: T0 }), 7, T0);
  assert.equal(hobby.capabilitati.includes('cloud'), false);
  assert.equal(hobby.capabilitati.includes('3d'), false);
});

test('citirea din document: abonamentul (cu timpii în ms) și grația din setări, cu marginile lor', () => {
  const bun = { nivel: 'pro', perioada: 'an', stare: 'past_due', perioadaDe: T0, perioadaPana: T0 + ZI_MS, anulatLaCapat: false };
  assert.deepEqual(abonamentDin(bun), bun);
  assert.equal(abonamentDin({ ...bun, stare: 'ceva-nou' })?.stare, 'altceva');
  for (const rau of [null, {}, { ...bun, nivel: 'Pro' }, { ...bun, perioada: 'zi' }, { ...bun, perioadaPana: 'mâine' }, { ...bun, anulatLaCapat: 1 }]) {
    assert.equal(abonamentDin(rau), null, JSON.stringify(rau));
  }
  assert.equal(zileGratieDin(undefined), GRATIE_IMPLICITA);
  assert.equal(zileGratieDin({ zileGratie: 0 }), 0);
  assert.equal(zileGratieDin({ zileGratie: 30 }), 30);
  assert.equal(zileGratieDin({ zileGratie: 31 }), GRATIE_IMPLICITA);
  assert.equal(zileGratieDin({ zileGratie: 1.5 }), GRATIE_IMPLICITA);
});
