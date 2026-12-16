/**
 * Conturul reliefului ca piesă pe foaie (ADR 0328, felia 19.1↑m-2): contururile din grila reliefului (milimetrii elementului,
 * originea în colțul din stânga-jos al grilei) duse pe foaie cu matricea elementului, ca o piesă nouă, fără operații, într-un
 * pas de anulare, aleasă după. Valorile pe hârtie: un pătrat de 10 mm din (2, 3) al grilei, pe un relief pus la (100, 50) și
 * rotit cu 90°, ajunge pe foaie cu colțurile (100 − 3, 50 + 2) … (100 − 13, 50 + 12).
 */
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { celulaDinPunct, formeContur } from '../../src/app/conturReliefForme.ts';
import type { ConturGrila } from '../../src/jobs/conturRelief.ts';
import { documentNou, type FormaDoc } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { anuleaza, istoricNou, type Istoric } from '../../src/model/jurnal.ts';
import { creeazaRegistru, ruleaza, stare } from '../../src/ui/actiuni.ts';
import { ACTIUNI_DOCUMENT, type ContextDocument } from '../../src/ui/actiuniDocument.ts';
import '../../src/ui/actiuniDocumentCalcul.ts';

const R = creeazaRegistru(ACTIUNI_DOCUMENT, () => true);

const L = { tip: 'L' } as const;
const PATRAT: ConturGrila = {
  inchis: true,
  varfuri: [
    { p: { x: 2, y: 3 }, s: L },
    { p: { x: 12, y: 3 }, s: { tip: 'C', c1: { x: 13, y: 6 }, c2: { x: 13, y: 10 } } },
    { p: { x: 12, y: 13 }, s: L },
    { p: { x: 2, y: 13 }, s: L },
  ],
};
// Pe foaie: x′ = 100 − y, y′ = 50 + x (rotirea cu 90° în sens trigonometric, apoi mutarea).
const ROTIT = { a: 0, b: 1, c: -1, d: 0, e: 100, f: 50 };

test('19.1↑m-2: conturul din grilă ajunge pe foaie prin matricea elementului, cu punctele de control ale cubicelor', () => {
  const forme = formeContur([PATRAT], ROTIT);
  assert.equal(forme.length, 1);
  const f = forme[0]!;
  assert.equal(f.tip, 'cale');
  if (f.tip !== 'cale') return;
  assert.equal(f.inchis, true);
  assert.deepEqual(f.varfuri.map((v) => v.p), [{ x: 97, y: 52 }, { x: 97, y: 62 }, { x: 87, y: 62 }, { x: 87, y: 52 }]);
  assert.deepEqual(f.varfuri.map((v) => v.s.tip), ['L', 'C', 'L', 'L']);
  const s = f.varfuri[1]!.s;
  assert.ok(s.tip === 'C');
  if (s.tip !== 'C') return;
  assert.deepEqual([s.c1, s.c2], [{ x: 94, y: 63 }, { x: 90, y: 63 }]);
});

test('19.1↑m-2: fiecare contur e o formă, în ordinea lor; nimic nu rămâne legat de obiectele din grilă', () => {
  const al2: ConturGrila = { inchis: true, varfuri: [{ p: { x: 0, y: 0 }, s: L }, { p: { x: 1, y: 0 }, s: L }, { p: { x: 0, y: 1 }, s: L }] };
  const forme = formeContur([PATRAT, al2], { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
  assert.equal(forme.length, 2);
  const g = forme[1]!;
  assert.ok(g.tip === 'cale' && g.varfuri.length === 3);
  assert.notEqual((forme[0] as { varfuri: unknown[] }).varfuri[0], PATRAT.varfuri[0]);
});

type Banc = ContextDocument & { readonly h: () => Istoric; readonly s: () => readonly string[] };

function banc(): Banc {
  let h = istoricNou(documentNou({ latime: 300, inaltime: 200, grosime: 18 }));
  let s: readonly string[] = [];
  return {
    istoric: () => h, scrie: (nou) => { h = nou; }, selectie: () => s, selecteaza: (ids) => { s = ids; }, doarCitire: () => false,
    h: () => h, s: () => s,
  };
}

test('19.1↑m-2: „Contur din relief” pune o piesă nouă, fără operații, aleasă, într-un pas de anulare', () => {
  const b = banc();
  const forme: readonly FormaDoc[] = formeContur([PATRAT], ROTIT);
  assert.deepEqual(stare(R, 'foaie.contur-relief', b), { ok: false, motiv: 'motiv.nimic-ales' });
  assert.deepEqual(ruleaza(R, 'foaie.contur-relief', { ...b, formeNoi: () => forme }), { ok: true });
  const d = b.h().doc;
  assert.equal(d.piese.length, 1);
  assert.deepEqual(d.piese[0]!.operatii, []);
  assert.equal(d.foi[0]!.instante.length, 1);
  assert.deepEqual(b.s(), [d.foi[0]!.instante[0]!.id]);
  assert.ok(incarca(JSON.parse(JSON.stringify(d))).ok, 'documentul de după se redeschide');
  // Un singur pas: anularea îl scoate de tot.
  assert.equal(anuleaza(b.h()).doc.piese.length, 0);
  // Fără forme (un relief fără niciun contur), nimic.
  assert.deepEqual(stare(R, 'foaie.contur-relief', { ...b, formeNoi: () => [] }), { ok: false, motiv: 'motiv.nimic-ales' });
});

test('19.1↑m-3: celula de sub un punct al foii, prin matricea inversă; în afara grilei, nimic', () => {
  const g = { nx: 64, ny: 32, celula: 0.5 };
  // Relieful rotit cu 90° și mutat la (100, 50): punctul local (x, y) e pe foaie la (100 − y, 50 + x).
  // Local (3,2; 1,7): celula (6, 3); pe foaie (98,3; 53,2).
  assert.deepEqual(celulaDinPunct({ x: 98.3, y: 53.2 }, ROTIT, g), { i: 6, j: 3 });
  // Local (3,4; 1,9): 6,8 și 3,8 celule; celula e cea de sub punct (6, 3), nu cea mai apropiată (7, 4).
  assert.deepEqual(celulaDinPunct({ x: 98.1, y: 53.4 }, ROTIT, g), { i: 6, j: 3 });
  // Colțul local (0, 0) e în celula (0, 0); marginea de sus-dreapta (32, 16), dincolo.
  assert.deepEqual(celulaDinPunct({ x: 100 - 0.01, y: 50 + 0.01 }, ROTIT, g), { i: 0, j: 0 });
  assert.equal(celulaDinPunct({ x: 100 - 16, y: 50 + 32 }, ROTIT, g), null);
  assert.equal(celulaDinPunct({ x: 101, y: 55 }, ROTIT, g), null);
  // O matrice care nu se inversează (relieful turtit la zero): nimic.
  assert.equal(celulaDinPunct({ x: 0, y: 0 }, { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0 }, g), null);
});

test('19.1↑m-3: panoul și editarea folosesc același eveniment al ferestrei pentru baghetă', () => {
  const nume = (f: string): string | undefined => /const EVENIMENT_BAGHETA = '([^']+)';/.exec(readFileSync(new URL(`../../src/app/${f}`, import.meta.url), 'utf8'))?.[1];
  const panou = nume('ConturReliefPanou.tsx'), editare = nume('Editare.tsx');
  assert.ok(panou && panou.length > 0, 'panoul își numește evenimentul');
  assert.equal(editare, panou);
});
