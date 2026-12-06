/**
 * Construcția ca fișier (ADR 0344, felia 3.Cx), pe funcțiile pure ale motorului Easy 3Draw:
 * - `constructieInFisier(nume, piese)`: textul fișierului, `{"format":"easy3draw-constructie","v":1,"nume":…,"piese":[…]}`,
 *   cu o piesă pe rând și câmpurile fiecărei piese în aceeași ordine (aceeași construcție dă același text);
 * - `constructieDinFisier(text, idNou, seFace?)`: construcția citită înapoi, sau refuzul, cu motivul (`mare`, `json`,
 *   `format`, `versiune`, `gol`, `multe`, `nimic`); piesele pe care motorul nu le știe sau pe care atelierul nu le poate face
 *   (`seFace`) sunt sărite și numărate, iar cele prinse de ele rămân, desprinse;
 * - `curataModel(lista, idNou)`: piesele unui model din stocare sau din fișier, doar cele care se pot citi (mutată din
 *   atelier, neschimbată: aceleași reguli ca la citirea din stocare din 3.Cf).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L } from './ajutor-plasa-lego.ts';

type Def = Record<string, unknown> & { tip: string };
type Piesa = { id: string; def: Def; x: number; y: number; z: number; rot: number; culoare: string;
  prins?: { de: string; a: number; b: number; unghi: number; alunec: number }; liber?: { m: number[]; t: number[] } };
type Citita = { ok: true; nume: string; piese: Piesa[]; sarite: number } | { ok: false; motiv: string };
const Lc = L as unknown as {
  FISIER_CONSTRUCTIE_MAX: number; FISIER_PIESE_MAX: number;
  constructieInFisier(nume: string, piese: readonly Piesa[]): string;
  constructieDinFisier(text: string, idNou: () => string, seFace?: (def: Def) => boolean): Citita;
  curataModel(lista: unknown, idNou: () => string): Piesa[];
};
// motorul rulează în alt context (vm): copiile lui se compară după ce trec prin JSON
const copie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** Id-uri noi, pe rând: n1, n2, … (ca să se vadă unde a pus motorul unul nou). */
function iduri(): () => string { let n = 0; return () => `n${++n}`; }

const CARAMIDA: Def = { tip: 'caramida', celule: [[0, 0], [1, 0], [0, 1], [1, 1]], placi: 3, stifturi: true, fund: 'tuburi' };
const PLACA: Def = { tip: 'caramida', celule: [[0, 0], [1, 0]], placi: 1, stifturi: true, fund: 'tuburi' };
const AX: Def = { tip: 'ax', lung: 4 };
/** O construcție: o cărămidă pe grilă, o placă prinsă de ea, un ax liber, rotit. */
const PIESE: Piesa[] = [
  { id: 'c1', def: CARAMIDA, x: 0, y: 0, z: 0, rot: 0, culoare: '#c8322b' },
  { id: 'p1', def: PLACA, x: 2, y: 1, z: 3, rot: 1, culoare: '#1f5fbf', prins: { de: 'c1', a: 0, b: 4, unghi: 90, alunec: 0 } },
  { id: 'a1', def: AX, x: 5, y: 5, z: 0, rot: 3, culoare: '#9aa3ab', liber: { m: [0, 0, 1, 0, 1, 0, -1, 0, 0], t: [12, 4, 2.5] } },
];

test('dus-întors: aceleași piese, în aceeași ordine, cu același nume; textul e același pentru aceeași construcție', () => {
  const t = Lc.constructieInFisier('Macara', PIESE);
  assert.equal(t, Lc.constructieInFisier('Macara', copie(PIESE)));
  const r = copie(Lc.constructieDinFisier(t, iduri()));
  assert.deepEqual(r, { ok: true, nume: 'Macara', piese: PIESE, sarite: 0 });
  // scris din nou, același text
  assert.ok(r.ok);
  assert.equal(Lc.constructieInFisier(r.nume, r.piese), t);
});

test('textul: capul cu formatul și versiunea, o piesă pe rând, câmpurile fiecărei piese în aceeași ordine', () => {
  const t = Lc.constructieInFisier('Macara', [{ culoare: '#c8322b', rot: 0, z: 0, y: 0, x: 0, def: AX, id: 'q' } as Piesa]);
  assert.equal(t, '{"format":"easy3draw-constructie","v":1,"nume":"Macara","piese":[\n'
    + '{"id":"q","def":{"tip":"ax","lung":4},"x":0,"y":0,"z":0,"rot":0,"culoare":"#c8322b"}\n]}\n');
  const randuri = Lc.constructieInFisier('', PIESE).split('\n');
  assert.equal(randuri.length, 2 + PIESE.length + 1);
  assert.equal(randuri[0], '{"format":"easy3draw-constructie","v":1,"nume":"","piese":[');
  assert.equal(randuri.at(-1), '');
  assert.deepEqual(randuri.slice(1, -2).map((r) => (JSON.parse(r.replace(/,$/, '')) as Piesa).id), ['c1', 'p1', 'a1']);
  // legătura și locul liber, cu câmpurile în altă ordine: același text
  const p = PIESE[1]!, a = PIESE[2]!;
  const altfel = [{ ...p, prins: { alunec: 0, unghi: 90, b: 4, a: 0, de: 'c1' } }, { ...a, liber: { t: a.liber!.t, m: a.liber!.m } }];
  assert.equal(Lc.constructieInFisier('M', altfel), Lc.constructieInFisier('M', [p, a]));
  // fără nume în fișier: construcția fără nume (atelierul îi dă „Construcția N”)
  const r = Lc.constructieDinFisier(Lc.constructieInFisier('', PIESE), iduri());
  assert.ok(r.ok);
  assert.equal(r.nume, '');
});

test('numele din fișier se curăță ca orice nume de construcție: fără spațiile de prisos, cel mult 60 de caractere', () => {
  const t = Lc.constructieInFisier('x', PIESE).replace('"nume":"x"', `"nume":${JSON.stringify(`  Macara   mare  ${'a'.repeat(80)}`)}`);
  const r = Lc.constructieDinFisier(t, iduri());
  assert.ok(r.ok);
  assert.equal(r.nume, `Macara mare ${'a'.repeat(48)}`);
  const n = Lc.constructieDinFisier(t.replace(/"nume":"[^"]*"/, '"nume":12'), iduri());
  assert.ok(n.ok);
  assert.equal(n.nume, '');
});

test('refuzurile, fiecare cu motivul lui: nu e JSON, nu e o construcție, versiune mai nouă, fără piese, prea multe, prea mare', () => {
  const bun = JSON.parse(Lc.constructieInFisier('M', PIESE)) as Record<string, unknown>;
  const cu = (o: Record<string, unknown>) => JSON.stringify({ ...bun, ...o });
  const motiv = (t: string) => { const r = Lc.constructieDinFisier(t, iduri()); return r.ok ? 'ok' : r.motiv; };
  assert.equal(motiv('{"format":"easy3draw-constructie"'), 'json');
  assert.equal(motiv(''), 'json');
  assert.equal(motiv('null'), 'format');
  assert.equal(motiv('[1,2]'), 'format');
  // circuitul exportat din planul 2D e alt JSON
  assert.equal(motiv(JSON.stringify({ nume: 'Circuit', piese: [{ tip: 'drept' }], v: 1 })), 'format');
  assert.equal(motiv(cu({ format: 'easy3draw-circuit' })), 'format');
  assert.equal(motiv(cu({ v: '1' })), 'format');
  assert.equal(motiv(cu({ v: 0 })), 'format');
  assert.equal(motiv(cu({ v: 1.5 })), 'format');
  assert.equal(motiv(cu({ v: 2 })), 'versiune');
  assert.equal(motiv(cu({ piese: 'c1' })), 'format');
  assert.equal(motiv(cu({ piese: [] })), 'gol');
  const multe = Array.from({ length: Lc.FISIER_PIESE_MAX + 1 }, (_, i) => ({ ...PIESE[0], id: `c${i}` }));
  assert.equal(motiv(cu({ piese: multe })), 'multe');
  assert.equal(motiv(cu({ piese: multe.slice(1) })), 'ok');
  assert.equal(Lc.FISIER_PIESE_MAX, 1000);
  assert.equal(Lc.FISIER_CONSTRUCTIE_MAX, 4 * 1024 * 1024);
  const mare = cu({ nume: 'M', umplutura: 'x'.repeat(Lc.FISIER_CONSTRUCTIE_MAX) });
  assert.equal(motiv(mare), 'mare');
});

test('piesele sărite: un fel necunoscut, una pe care atelierul n-o poate face, una stricată; cea prinsă de ele rămâne, desprinsă', () => {
  const piese = [
    ...copie(PIESE),
    { id: 'v1', def: { tip: 'navaSpatiala', lung: 3 }, x: 0, y: 0, z: 9, rot: 0, culoare: '#c8322b' },
    { id: 'r1', def: { tip: 'rotita', dinti: 7 }, x: 4, y: 0, z: 0, rot: 0, culoare: '#c8322b' },
    { id: 'u1', def: CARAMIDA, x: 'unu', y: 0, z: 0, rot: 0, culoare: '#c8322b' },
    { id: 'm1', def: PLACA, x: 7, y: 8, z: 1, rot: 0, culoare: '#2e8b4a', prins: { de: 'v1', a: 0, b: 0, unghi: 0, alunec: 0 } },
    { id: 'm2', def: PLACA, x: 1, y: 2, z: 6, rot: 0, culoare: '#2e8b4a', prins: { de: 'r1', a: 0, b: 0, unghi: 0, alunec: 0 } },
    'nimic', null, { id: 'f1', x: 0, y: 0, z: 0 },
  ];
  const t = JSON.stringify({ format: 'easy3draw-constructie', v: 1, nume: 'M', piese });
  // atelierul nu poate face o rotiță cu 7 dinți (proba stă în locul încercării lui de a o construi)
  const seFace = (d: Def) => !(d.tip === 'rotita' && d['dinti'] === 7);
  const r = copie(Lc.constructieDinFisier(t, iduri(), seFace));
  assert.ok(r.ok);
  assert.equal(r.sarite, 6);
  assert.deepEqual(r.piese.map((p) => p.id), ['c1', 'p1', 'a1', 'm1', 'm2']);
  // legătura dintre cele rămase se păstrează; cele prinse de piesele sărite rămân la locul lor de rezervă, fără legătură
  assert.deepEqual(r.piese[1]!.prins, PIESE[1]!.prins);
  assert.deepEqual(r.piese.slice(3).map((p) => [p.x, p.y, p.z, p.prins]), [[7, 8, 1, undefined], [1, 2, 6, undefined]]);
  // fără `seFace`, rotița rămâne (motorul o știe)
  const f = Lc.constructieDinFisier(t, iduri());
  assert.ok(f.ok);
  assert.equal(f.sarite, 5);
  // un fel care e un nume al obiectelor din JavaScript nu e o piesă
  for (const tip of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    const x = Lc.constructieDinFisier(JSON.stringify({ format: 'easy3draw-constructie', v: 1, nume: '', piese: [{ ...PIESE[0], def: { tip } }] }), iduri());
    assert.deepEqual(copie(x), { ok: false, motiv: 'nimic' }, tip);
  }
});

test('nicio piesă care se poate face: refuzul `nimic`, fără construcție nouă', () => {
  const t = JSON.stringify({ format: 'easy3draw-constructie', v: 1, nume: 'M', piese: [{ id: 'v', def: { tip: 'navaSpatiala' }, x: 0, y: 0, z: 0, rot: 0, culoare: '#c8322b' }] });
  assert.deepEqual(copie(Lc.constructieDinFisier(t, iduri())), { ok: false, motiv: 'nimic' });
});

test('un id dublat din fișier primește unul nou: legătura merge la prima piesă cu id-ul acela, nu la a doua', () => {
  const piese = [
    { ...copie(PIESE[0]!), id: 'x' },
    { ...copie(PIESE[0]!), id: 'x', x: 9 },
    { ...copie(PIESE[1]!), prins: { de: 'x', a: 0, b: 4, unghi: 90, alunec: 0 } },
    { ...copie(PIESE[2]!), id: '' },
    { ...copie(PIESE[2]!), id: 7 },
    { ...copie(PIESE[2]!), id: 'y'.repeat(65) },
  ];
  const r = copie(Lc.constructieDinFisier(JSON.stringify({ format: 'easy3draw-constructie', v: 1, nume: '', piese }), iduri()));
  assert.ok(r.ok);
  assert.deepEqual(r.piese.map((p) => p.id), ['x', 'n1', 'p1', 'n2', 'n3', 'n4']);
  assert.equal(r.piese[2]!.prins!.de, 'x');
  assert.equal(new Set(r.piese.map((p) => p.id)).size, r.piese.length);
});

test('curataModel: piesele din stocare, ca la citirea din 3.Cf (filtrul, rotunjirea, culoarea, legătura și locul liber)', () => {
  const brute = [
    { id: 'a', def: CARAMIDA, x: 1.4, y: 2.6, z: -0.6, rot: 6, culoare: '#C8322B' },
    { id: 'b', def: PLACA, x: 0, y: 0, z: 3, rot: -1, culoare: 'rosu', prins: { de: 'a', a: 1, b: 2, unghi: -90, alunec: 500 } },
    { id: '', def: AX, x: 0, y: 0, z: 0, rot: 2.6, culoare: '#9aa3ab', liber: { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [1, 2, 3] } },
    { id: 'd', def: AX, x: 0, y: 0, z: 0, rot: 0, culoare: '#9aa3ab', prins: { de: 'd', a: 0, b: 0 }, liber: { m: [1, 0, 0], t: [1, 2, 3] } },
    { id: 'e', def: AX, x: 0, y: 0, z: 0, rot: 0, culoare: '#9aa3ab', prins: { de: 'zz', a: 0, b: 0 } },
    { id: 'f', def: AX, x: 0, y: 0, z: 0, rot: 0, culoare: '#9aa3ab', prins: { de: 'a', a: -1, b: 0 }, liber: { m: [1, 0, 0, 0, 1, 0, 0, 0, Infinity], t: [1, 2, 3] } },
    { id: 'g', def: { tip: 'calibrare' }, x: 0, y: 0, z: 0, rot: 0, culoare: '#9aa3ab' },
    { id: 'h', def: {}, x: 0, y: 0, z: 0, rot: 0, culoare: '#9aa3ab' },
    { id: 'i', def: AX, x: NaN, y: 0, z: 0, rot: 0, culoare: '#9aa3ab' },
    null,
  ];
  const r = copie(Lc.curataModel(brute, iduri()));
  assert.deepEqual(r, [
    { id: 'a', def: CARAMIDA, x: 1, y: 3, z: -1, rot: 2, culoare: '#C8322B' },
    { id: 'b', def: PLACA, x: 0, y: 0, z: 3, rot: 3, culoare: '#c8322b', prins: { de: 'a', a: 1, b: 2, unghi: 270, alunec: 200 } },
    { id: 'n1', def: AX, x: 0, y: 0, z: 0, rot: 3, culoare: '#9aa3ab', liber: { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [1, 2, 3] } },
    { id: 'd', def: AX, x: 0, y: 0, z: 0, rot: 0, culoare: '#9aa3ab' },
    { id: 'e', def: AX, x: 0, y: 0, z: 0, rot: 0, culoare: '#9aa3ab' },
    { id: 'f', def: AX, x: 0, y: 0, z: 0, rot: 0, culoare: '#9aa3ab' },
  ]);
});
