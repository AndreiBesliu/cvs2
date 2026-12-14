/**
 * Un fișier de construcție pus direct ca șablon (felia 3.Cx-3, completarea lui ADR 0344), pe funcția pură a motorului
 * Easy 3Draw `sablonDinFisier(lista, text, numeFisier, idNou, seFace?)`:
 * - fișierul se citește cu regulile lui „Deschide un fișier…” (`constructieDinFisier`): piesele pe care atelierul nu le
 *   poate face rămân afară, numărate (`sarite`), iar refuzurile fișierului trec mai departe, cu motivul lor;
 * - apoi se pune ca la „Salvează ca șablon” (`sablonNou`): la capătul listei, cu fișierul scris din nou din piesele citite
 *   și cu primul nume liber; numele e al fișierului, apoi numele fișierului fără „.json”, apoi „Construcția”;
 * - lista plină (`plin`, 24 de șabloane) și trecerea de 2 MB (`greu`) se refuză; lista primită nu se schimbă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L } from './ajutor-plasa-lego.ts';

type Def = Record<string, unknown> & { tip: string };
type Piesa = { id: string; def: Def; x: number; y: number; z: number; rot: number; culoare: string;
  prins?: { de: string; a: number; b: number; unghi: number; alunec: number } };
type Sablon = { id: string; nume: string; fisier: string };
type DinFisier = { ok: true; lista: Sablon[]; sablon: Sablon; sarite: number } | { ok: false; motiv: string };
type Citita = { ok: true; nume: string; piese: Piesa[]; sarite: number } | { ok: false; motiv: string };
const Lm = L as unknown as {
  SABLOANE_MAX: number; SABLOANE_OCTETI_MAX: number; FISIER_CONSTRUCTIE_MAX: number;
  sablonDinFisier(lista: readonly Sablon[], text: string, numeFisier: string, idNou: () => string, seFace?: (def: Def) => boolean): DinFisier;
  constructieInFisier(nume: string, piese: readonly Piesa[]): string;
  constructieDinFisier(text: string, idNou: () => string): Citita;
};
// motorul rulează în alt context (vm): copiile lui se compară după ce trec prin JSON
const copie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** Id-uri noi, pe rând: s1, s2, … */
function iduri(): () => string { let n = 0; return () => `s${++n}`; }

const CARAMIDA: Def = { tip: 'caramida', celule: [[0, 0], [1, 0], [0, 1], [1, 1]], placi: 3, stifturi: true, fund: 'tuburi' };
const PLACA: Def = { tip: 'caramida', celule: [[0, 0], [1, 0]], placi: 1, stifturi: true, fund: 'tuburi' };
const PIESE: Piesa[] = [
  { id: 'c1', def: CARAMIDA, x: 0, y: 0, z: 0, rot: 0, culoare: '#c8322b' },
  { id: 'p1', def: PLACA, x: 2, y: 1, z: 3, rot: 1, culoare: '#1f5fbf', prins: { de: 'c1', a: 0, b: 4, unghi: 90, alunec: 0 } },
];
const FISIER = Lm.constructieInFisier('Macara', PIESE);
const umplut = (id: string, n: number): Sablon => ({ id, nume: id, fisier: 'x'.repeat(n) });

test('sablonDinFisier: fișierul devine un șablon la capătul listei, cu numele din el și aceleași piese', () => {
  const lista: Sablon[] = [{ id: 'a', nume: 'Pod', fisier: 'fa' }], inainte = copie(lista);
  const r = Lm.sablonDinFisier(lista, FISIER, 'oricum.json', iduri());
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(copie(r.sablon), { id: 's1', nume: 'Macara', fisier: FISIER });
  assert.deepEqual(copie(r.lista), [lista[0], copie(r.sablon)]);
  assert.equal(r.sarite, 0);
  assert.deepEqual(copie(lista), inainte);
  const c = Lm.constructieDinFisier(r.sablon.fisier, iduri());
  assert.ok(c.ok);
  if (c.ok) assert.deepEqual(copie(c.piese), PIESE);
  // un nume luat: următorul liber
  const doi = Lm.sablonDinFisier(r.lista, FISIER, 'oricum.json', () => 'b');
  assert.ok(doi.ok);
  if (doi.ok) assert.equal(doi.sablon.nume, 'Macara 2');
});

test('sablonDinFisier: fără nume în fișier, numele fișierului fără „.json”; fără nici unul, „Construcția”', () => {
  const fara = Lm.constructieInFisier('', PIESE);
  const r = Lm.sablonDinFisier([], fara, '  macara   mare.JSON', iduri());
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.sablon.nume, 'macara mare');
    // fișierul șablonului poartă numele ales
    assert.equal((JSON.parse(r.sablon.fisier) as { nume: string }).nume, 'macara mare');
  }
  const s = Lm.sablonDinFisier([], fara, '.json', iduri());
  assert.ok(s.ok);
  if (s.ok) assert.equal(s.sablon.nume, 'Construcția');
  const t = Lm.sablonDinFisier([], fara, '', iduri());
  assert.ok(t.ok);
  if (t.ok) assert.equal(t.sablon.nume, 'Construcția');
  // numele din fișier câștigă peste numele fișierului
  const u = Lm.sablonDinFisier([], FISIER, 'altul.json', iduri());
  assert.ok(u.ok);
  if (u.ok) assert.equal(u.sablon.nume, 'Macara');
});

test('sablonDinFisier: piesele care nu se pot face rămân afară, numărate; șablonul le are doar pe celelalte', () => {
  const necunoscuta = { id: 'n1', def: { tip: 'nava-spatiala' }, x: 5, y: 5, z: 0, rot: 0, culoare: '#000000' };
  const text = JSON.stringify({ format: 'easy3draw-constructie', v: 1, nume: 'Cu o piesă străină', piese: [...PIESE, necunoscuta] });
  const r = Lm.sablonDinFisier([], text, 'x.json', iduri());
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.sarite, 1);
  assert.equal(r.sablon.fisier, Lm.constructieInFisier('Cu o piesă străină', PIESE));
  // și ce spune atelierul că nu poate face (aici, plăcile)
  const s = Lm.sablonDinFisier([], FISIER, 'x.json', iduri(), (def) => def.placi !== 1);
  assert.ok(s.ok);
  if (!s.ok) return;
  assert.equal(s.sarite, 1);
  const c = Lm.constructieDinFisier(s.sablon.fisier, iduri());
  assert.ok(c.ok);
  if (c.ok) assert.deepEqual(copie(c.piese).map((p) => p.id), ['c1']);
});

test('sablonDinFisier: refuzurile fișierului trec mai departe, cu motivul lor, fără să schimbe lista', () => {
  const r = (text: string) => copie(Lm.sablonDinFisier([], text, 'x.json', iduri()));
  assert.deepEqual(r('{"format":"easy3draw-constructie","v":1,'), { ok: false, motiv: 'json' });
  assert.deepEqual(r('{"altceva":1}'), { ok: false, motiv: 'format' });
  assert.deepEqual(r('{"format":"easy3draw-constructie","v":2,"nume":"Din viitor","piese":[]}'), { ok: false, motiv: 'versiune' });
  assert.deepEqual(r('{"format":"easy3draw-constructie","v":1,"nume":"Gol","piese":[]}'), { ok: false, motiv: 'gol' });
  assert.deepEqual(r('{"format":"easy3draw-constructie","v":1,"nume":"Străin","piese":[{"id":"n","def":{"tip":"nava"},"x":0,"y":0,"z":0,"rot":0,"culoare":"#000"}]}'), { ok: false, motiv: 'nimic' });
  assert.deepEqual(r(' '.repeat(Lm.FISIER_CONSTRUCTIE_MAX + 1)), { ok: false, motiv: 'mare' });
});

test('sablonDinFisier: lista plină (24) și trecerea de 2 MB se refuză, cu motivul lor', () => {
  const plina = Array.from({ length: Lm.SABLOANE_MAX }, (_, k) => umplut(`t${k}`, 10));
  assert.deepEqual(copie(Lm.sablonDinFisier(plina, FISIER, 'x.json', iduri())), { ok: false, motiv: 'plin' });
  assert.ok(Lm.sablonDinFisier(plina.slice(1), FISIER, 'x.json', iduri()).ok);
  const aproape = [umplut('mare', Lm.SABLOANE_OCTETI_MAX - FISIER.length + 1)];
  assert.deepEqual(copie(Lm.sablonDinFisier(aproape, FISIER, 'x.json', iduri())), { ok: false, motiv: 'greu' });
  assert.ok(Lm.sablonDinFisier([umplut('mare', Lm.SABLOANE_OCTETI_MAX - FISIER.length)], FISIER, 'x.json', iduri()).ok);
});
