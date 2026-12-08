import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_PORNIRE, type Catalog } from '../../shared/abonamente.ts';
import {
  catalogDinFormular, centiDin, cuCapabilitate, cuNivelNou, cuReducereNoua, durataNoua, formularDin, schimbat, sfarsitZi, textEuro, ziDin,
  type Formular,
} from '../../src/admin/abonamente/formular.ts';
import { adaugaMesaje, traduce } from '../../src/i18n/t.ts';
import { roAdmin } from '../../src/i18n/admin.ro.ts';
import { enAdmin } from '../../src/i18n/admin.en.ts';

/**
 * Formularul filei Abonamente (ADR 0400 §G 25, felia 29.A↑d): prețurile în euro, ca text, cu virgula limbii; ziua de sfârșit
 * a unei reduceri; un nivel și o reducere noi; catalogul cerut din câmpuri, cu greșelile pe câmp și codurile judecății;
 * „schimbat” față de catalogul citit.
 */

const CATALOG: Catalog = {
  ...CATALOG_PORNIRE, versiune: 3,
  niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({ ...n, stripeProdus: `prod_${n.id}`, preturi: { luna: { ...n.preturi.luna, stripe: `price_${n.id}l` }, an: { ...n.preturi.an, stripe: `price_${n.id}a` } } })),
};

const gata = (f: Formular): Catalog => {
  const r = catalogDinFormular(f);
  assert.equal(r.ok, true, JSON.stringify(!r.ok && r.greseli));
  return (r as { catalog: Catalog }).catalog;
};

test('prețurile: textul în cenți (virgulă sau punct, până la 2 zecimale), înapoi cu separatorul limbii', () => {
  assert.equal(centiDin('9,99'), 999);
  assert.equal(centiDin('9.99'), 999);
  assert.equal(centiDin(' 199 '), 19900);
  assert.equal(centiDin('0,5'), 50);
  assert.equal(centiDin('1 000'), 100000);
  for (const rau of ['', '-5', '9,999', 'abc', '9,', ',5', '1e3', '9,9,9']) assert.equal(centiDin(rau), null, rau);
  assert.equal(textEuro(999, 'ro'), '9,99');
  assert.equal(textEuro(999, 'en'), '9.99');
  assert.equal(textEuro(19900, 'ro'), '199');
  assert.equal(textEuro(50, 'ro'), '0,50');
});

test('ziua de sfârșit a reducerii: sfârșitul zilei (UTC); o zi care nu există e refuzată', () => {
  assert.equal(sfarsitZi('2027-01-31'), Date.UTC(2027, 0, 31) + 86_400_000 - 1);
  assert.equal(ziDin(sfarsitZi('2027-01-31')!), '2027-01-31');
  for (const rau of ['2027-02-30', '31.01.2027', '2027-1-1', '']) assert.equal(sfarsitZi(rau), null, rau);
});

test('catalogul citit, neschimbat, dă exact catalogul (cu id-urile Stripe); „schimbat” e fals', () => {
  for (const limba of ['ro', 'en'] as const) {
    const f = formularDin(CATALOG, limba);
    assert.equal(f.niveluri[0]?.luna, limba === 'ro' ? '9,99' : '9.99');
    assert.deepEqual(gata(f), CATALOG);
    assert.equal(schimbat(f, CATALOG), false);
  }
  assert.equal(schimbat(formularDin(CATALOG, 'ro'), null), true, 'fără catalog în bază, totul e de salvat');
});

test('un preț schimbat: suma nouă, id-ul Stripe rămâne (serverul face prețul nou); un preț de neînțeles e greșeala câmpului', () => {
  const f = formularDin(CATALOG, 'ro');
  const g = { ...f, niveluri: f.niveluri.map((n) => (n.nivel.id === 'pro' ? { ...n, an: '179' } : n)) };
  const c = gata(g);
  assert.equal(c.niveluri[1]?.preturi.an.suma, 17900);
  assert.equal(c.niveluri[1]?.preturi.an.stripe, 'price_proa');
  assert.equal(schimbat(g, CATALOG), true);
  const rau = { ...f, niveluri: f.niveluri.map((n) => (n.nivel.id === 'pro' ? { ...n, luna: '19,999' } : n)) };
  const r = catalogDinFormular(rau);
  assert.equal(r.ok, false);
  assert.deepEqual(!r.ok && r.greseli.campuri, { 'n:pro': ['luna'] });
});

test('un nivel nou: id liber, ascuns, fără nume și fără preț: greșelile judecății, până se completează', () => {
  const f = cuNivelNou(formularDin(CATALOG, 'ro'));
  const n = f.niveluri.at(-1)!;
  assert.equal(n.nivel.id, 'nivel-1');
  assert.equal(n.existent, false);
  assert.equal(n.nivel.vizibil, false);
  assert.equal(n.nivel.ordine, 4);
  const r = catalogDinFormular(f);
  assert.equal(r.ok, false);
  assert.deepEqual(!r.ok && r.greseli.campuri, { 'nou-n:1': ['luna', 'an'] });
  assert.ok(!r.ok && r.greseli.probleme.includes('nivel-nume'));
  const plin = {
    ...f, niveluri: f.niveluri.map((x) => (x.cheie === 'nou-n:1'
      ? { ...x, luna: '29,99', an: '299', nivel: { ...cuCapabilitate(x.nivel, 'cam', true), nume: { ro: 'Școală', en: 'School' }, descriere: { ro: 'Pentru ateliere de școală.', en: 'For school workshops.' } } }
      : x)),
  };
  const c = gata(plin);
  assert.deepEqual(c.niveluri[3]?.capabilitati, ['desen', 'cam']);
  assert.equal(c.niveluri[3]?.preturi.luna.suma, 2999);
  assert.equal(cuNivelNou(plin).niveluri.at(-1)?.nivel.id, 'nivel-2');
});

test('un nivel nou ia ordinea după cea scrisă în câmpuri, nu după cea citită (recenzia 47959268906)', () => {
  const f0 = formularDin(CATALOG, 'ro');
  const ultim = f0.niveluri.length - 1;
  const f = { ...f0, niveluri: f0.niveluri.map((n, i) => (i === ultim ? { ...n, ordine: '10' } : n)) };
  const n = cuNivelNou(f).niveluri.at(-1)!;
  assert.equal(n.nivel.ordine, 11);
  assert.equal(n.ordine, '11');
  // Un câmp golit (greșeală pe câmp) nu strică ordinea nivelului nou: se ia cea citită a acelui rând.
  const g = { ...f0, niveluri: f0.niveluri.map((x, i) => (i === ultim ? { ...x, ordine: '' } : x)) };
  assert.equal(cuNivelNou(g).niveluri.at(-1)!.nivel.ordine, 4);
});

test('capabilitățile: bifate în ordinea catalogului din cod, oricum ar fi bifate', () => {
  const n = CATALOG.niveluri[0]!;
  assert.deepEqual(cuCapabilitate(cuCapabilitate(n, 'cloud', true), 'desen', false).capabilitati, ['cam', 'export-gcode', 'export-vectori', 'masina', 'cloud']);
  const doua = { ...n, capabilitati: ['desen', 'cloud'] as const };
  assert.deepEqual(cuCapabilitate(doua, 'cam', true).capabilitati, ['desen', 'cam', 'cloud'], 'una bifată la urmă intră la locul ei');
});

test('o reducere nouă: procentul ca întreg, suma în euro, ziua de sfârșit și folosirile; codul în majuscule', () => {
  let f = cuReducereNoua(formularDin(CATALOG, 'ro'));
  const k = f.reduceri[0]!.cheie;
  const pune = (o: Partial<Formular['reduceri'][number]>, r: Partial<Formular['reduceri'][number]['reducere']> = {}) => {
    f = { ...f, reduceri: f.reduceri.map((x) => (x.cheie === k ? { ...x, ...o, reducere: { ...x.reducere, ...r } } : x)) };
  };
  pune({ valoare: '20', pana: '2027-03-01', maxFolosiri: '100', luni: '3' }, { cod: 'atelier20', durata: durataNoua('luni', 3), niveluri: ['pro'] });
  let c = gata(f);
  assert.deepEqual(c.reduceri[0], {
    id: 'reducere-1', cod: 'ATELIER20', fel: 'procent', valoare: 20, durata: { fel: 'luni', luni: 3 }, niveluri: ['pro'],
    pana: Date.UTC(2027, 2, 1) + 86_400_000 - 1, maxFolosiri: 100, activa: true, stripeCupon: null, stripeCod: null,
  });
  pune({ valoare: '5,50' }, { fel: 'suma' });
  c = gata(f);
  assert.equal(c.reduceri[0]?.valoare, 550);
  pune({ valoare: '20,5' }, { fel: 'procent' });
  pune({ pana: 'mâine', maxFolosiri: 'multe' });
  const r = catalogDinFormular(f);
  assert.deepEqual(!r.ok && r.greseli.campuri, { [k]: ['valoare', 'pana', 'maxFolosiri'] });
  assert.deepEqual(durataNoua('o-data', 3), { fel: 'o-data' });
});

test('cheile rândurilor noi sunt unice și nu țin de id: un nivel nou după unul redenumit nu-i ia cheia (recenzia 47930612569)', () => {
  const unic = (chei: readonly string[]): void => assert.equal(new Set(chei).size, chei.length, `chei repetate: ${chei.join(', ')}`);
  let f = cuNivelNou(formularDin(CATALOG, 'ro'));
  const prima = f.niveluri.at(-1)!.cheie;
  // Id-ul schimbat din câmpul „Id”: primul id liber e iar `nivel-1`.
  f = { ...f, niveluri: f.niveluri.map((x) => (x.cheie === prima ? { ...x, nivel: { ...x.nivel, id: 'scoala' } } : x)) };
  f = cuNivelNou(f);
  assert.equal(f.niveluri.at(-1)?.nivel.id, 'nivel-1');
  unic(f.niveluri.map((x) => x.cheie));
  assert.equal(f.niveluri.find((x) => x.cheie === prima)?.nivel.id, 'scoala', 'cheia primului rămâne a lui');
  // La fel la reduceri; și cheile noi nu se ciocnesc cu cele ale rândurilor din catalog.
  let g = cuReducereNoua(formularDin(CATALOG, 'ro'));
  const r1 = g.reduceri.at(-1)!.cheie;
  g = { ...g, reduceri: g.reduceri.map((x) => (x.cheie === r1 ? { ...x, reducere: { ...x.reducere, id: 'vara' } } : x)) };
  g = cuReducereNoua(cuReducereNoua(g));
  unic(g.reduceri.map((x) => x.cheie));
  unic([...g.niveluri, ...g.reduceri].map((x) => x.cheie));
});

test('numărul abonaților, cu plural (recenzia 47930612569): „1 abonat”, „3 abonați”, „20 de abonați”', () => {
  adaugaMesaje({ ro: roAdmin, en: enAdmin });
  const ro = (n: number) => traduce('ro', 'admin.ab.abonati', { n });
  assert.deepEqual([ro(1), ro(3), ro(19), ro(20), ro(101)], ['1 abonat', '3 abonați', '19 abonați', '20 de abonați', '101 abonați']);
  assert.equal(traduce('ro', 'admin.ab.confirma.rand', { nivel: 'pro', n: 1 }), '„pro”: 1 abonat.');
  assert.equal(traduce('ro', 'admin.ab.confirma.rand', { nivel: 'pro', n: 20 }), '„pro”: 20 de abonați.');
  assert.equal(traduce('en', 'admin.ab.abonati', { n: 1 }), '1 subscriber');
  assert.equal(traduce('en', 'admin.ab.confirma.rand', { nivel: 'pro', n: 2 }), '“pro”: 2 subscribers.');
});

test('„Ordinea” și „Luni” se pot goli în timp ce scrii: golul e o greșeală pe câmp, nu o valoare păstrată pe tăcute', () => {
  const f0 = formularDin(CATALOG, 'ro');
  let f: Formular = { ...f0, niveluri: f0.niveluri.map((n, i) => (i === 0 ? { ...n, ordine: '' } : n)) };
  let r = catalogDinFormular(f);
  assert.deepEqual(!r.ok && r.greseli.campuri, { [f0.niveluri[0]!.cheie]: ['ordine'] });
  f = { ...f0, niveluri: f0.niveluri.map((n, i) => (i === 0 ? { ...n, ordine: '7' } : n)) };
  r = catalogDinFormular(f);
  assert.ok(r.ok);
  assert.equal(r.ok && r.catalog.niveluri.find((n) => n.id === f0.niveluri[0]!.nivel.id)?.ordine, 7);
  // O reducere pe un număr de luni: golul, apoi o valoare.
  let g = cuReducereNoua(f0);
  const k = g.reduceri.at(-1)!.cheie;
  const cu = (luni: string): Formular => ({ ...g, reduceri: g.reduceri.map((x) => (x.cheie === k
    ? { ...x, valoare: '10', reducere: { ...x.reducere, cod: 'VARA', durata: { fel: 'luni', luni: 3 } }, luni } : x)) });
  r = catalogDinFormular(cu(''));
  assert.deepEqual(!r.ok && r.greseli.campuri, { [k]: ['luni'] });
  r = catalogDinFormular(cu('6'));
  assert.deepEqual(r.ok && r.catalog.reduceri.find((x) => x.cod === 'VARA')?.durata, { fel: 'luni', luni: 6 });
  g = formularDin(CATALOG, 'ro');
  assert.ok(g.niveluri.every((n) => n.ordine === String(n.nivel.ordine)), 'ordinea citită din catalog');
});
