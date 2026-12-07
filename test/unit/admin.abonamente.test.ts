import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_PORNIRE, type Catalog } from '../../shared/abonamente.ts';
import {
  catalogDinFormular, centiDin, cuCapabilitate, cuNivelNou, cuReducereNoua, durataNoua, formularDin, schimbat, sfarsitZi, textEuro, ziDin,
  type Formular,
} from '../../src/admin/abonamente/formular.ts';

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
  assert.deepEqual(!r.ok && r.greseli.campuri, { 'nou:nivel-1': ['luna', 'an'] });
  assert.ok(!r.ok && r.greseli.probleme.includes('nivel-nume'));
  const plin = {
    ...f, niveluri: f.niveluri.map((x) => (x.cheie === 'nou:nivel-1'
      ? { ...x, luna: '29,99', an: '299', nivel: { ...cuCapabilitate(x.nivel, 'cam', true), nume: { ro: 'Școală', en: 'School' }, descriere: { ro: 'Pentru ateliere de școală.', en: 'For school workshops.' } } }
      : x)),
  };
  const c = gata(plin);
  assert.deepEqual(c.niveluri[3]?.capabilitati, ['desen', 'cam']);
  assert.equal(c.niveluri[3]?.preturi.luna.suma, 2999);
  assert.equal(cuNivelNou(plin).niveluri.at(-1)?.nivel.id, 'nivel-2');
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
  pune({ valoare: '20', pana: '2027-03-01', maxFolosiri: '100' }, { cod: 'atelier20', durata: durataNoua('luni', 3), niveluri: ['pro'] });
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
