/**
 * Câte găuri merg la banca de burghie și în câte coborâri, spus de fereastra exportului înainte de Exportă (ADR 0309 §3, felia
 * 17.C↑e-2). Fereastra îl socotește din cercurile foii și din valorile rândurilor, cu gruparea lucrării (`planBanca`); proba de
 * aici cere ca el să fie **exact ce face programul**: pe documente la întâmplare (operații cu alte adâncimi și pași, burghiul în
 * V, cercuri pe care freza le face în elice, piesa pusă de două ori, una rotită, tăieturile cât foaia cu supracursa), găurile și
 * coborârile din IR-ul lucrării (`burghie`, cu burghiele coborâte) sunt cele spuse de fereastră. Singura excepție, scrisă în
 * ADR: două găuri la sub 2·EPS_LOC una de alta, cu alte valori, unde gruparea depinde de ordinea tăierii (fereastra nu spune
 * atunci coborârile). O bancă cu greșeli e spusă ca greșeală (lucrarea o refuză).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foaieBanca, planFereastra } from '../../src/app/bancaFereastra.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import type { BancaBurghie } from '../../src/model/bancaBurghie.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { RandBanca } from '../../src/ui/exportRand.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const GROSIME = 18;

function aleator(samanta: number): () => number {
  let s = samanta;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}
const alege = <T,>(r: () => number, v: readonly T[]): T => v[Math.floor(r() * v.length)]!;

type Op = { id: string; noduri: string[]; d: number; v: boolean; adancime: number; pas: number; retragere: number };

function document(cercuri: Array<{ id: string; x: number; y: number; raza: number }>, ops: Op[], doua: boolean): Document {
  const brut = {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p',
      radacina: {
        tip: 'grup', id: 'r', matrice: { ...I },
        copii: cercuri.map((c) => ({ tip: 'element', id: c.id, matrice: { ...I, e: c.x, f: c.y }, forma: { tip: 'cerc', raza: c.raza } })),
      },
      operatii: ops.map((o) => ({
        id: o.id, tip: 'gaurire', noduri: o.noduri, latura: 'interior', sens: 'urcare', adancime: o.adancime, pas: o.pas,
        scula: { numar: o.v ? 2 : o.d === 8 ? 3 : 1, nume: o.v ? 'burghiu' : `plata ${o.d}`, diametru: o.d, ...(o.v ? { forma: { tip: 'v', unghi: 118 } } : {}) },
        urechi: null, rampa: null, intrari: null, colturi: null, ...(o.retragere !== 1 ? { retragereCompleta: o.retragere } : {}),
      })),
    }],
    foi: [{
      id: 'f1', stoc: { latime: 1400, inaltime: 800, grosime: GROSIME },
      instante: [
        { id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 },
        ...(doua ? [{ id: 'j', piesa: 'p', x: 1200, y: 20, rotire: 90 }] : []),
      ],
    }],
  };
  const r = incarca(brut);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

/** Ce face programul: câte găuri coboară burghiele și în câte coborâri (IR-ul lucrării). */
function dinProgram(doc: Document, banca: BancaBurghie, supracursa: number, prinFoaie: boolean): { gauri: number; coborari: number } {
  const r = programDinDocument(doc, { ...REGIM_IMPLICIT, banca }, supracursa, prinFoaie);
  if (!r.ok) assert.fail(r.motiv);
  const jos = r.program.miscari.flatMap((m) => (m.tip === 'burghie' && m.jos.length > 0 ? [m.jos.length] : []));
  return { gauri: jos.reduce((a, b) => a + b, 0), coborari: jos.length };
}

const randuri = (ops: readonly Op[]): RandBanca[] => ops.map((o) => ({
  cheie: `p/${o.id}`, diametruScula: o.d, burghiu: o.v, adancime: o.adancime, pas: o.pas, retragere: o.retragere,
}));

test('pe 150 de documente la întâmplare, fereastra spune găurile și coborârile programului', () => {
  const r = aleator(1712);
  let cuBanca = 0, coborari = 0;
  for (let k = 0; k < 150; k++) {
    const cercuri: Array<{ id: string; x: number; y: number; raza: number }> = [];
    for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) {
      if (r() < 0.45) cercuri.push({ id: `c${i}-${j}`, x: 40 + 32 * i, y: 40 + 32 * j, raza: alege(r, [2.5, 2.5, 2.5, 4, 2.51]) });
    }
    if (cercuri.length === 0) continue;
    // Fiecare cerc într-o singură operație (altfel, două găuri peste una: excepția, probată separat).
    const ops: Op[] = [];
    const n = 1 + Math.floor(r() * 3);
    for (let o = 0; o < n; o++) {
      const v = r() < 0.25;
      ops.push({ id: `o${o}`, noduri: [], d: v ? 5 : alege(r, [5, 5, 8]), v, adancime: alege(r, [12, 12, 8, GROSIME]), pas: alege(r, [6, 6, 4]), retragere: alege(r, [1, 1, 2]) });
    }
    for (const c of cercuri) {
      // Doar operațiile care pot găuri cercul (altfel lucrarea refuză exportul): freza cel mult cât cercul, cercul cel mult de
      // două ori freza; burghiul, doar pe un cerc cât el.
      const Dc = 2 * c.raza;
      const bune = ops.filter((o) => o.d <= Dc + 0.02 && (o.v ? Dc <= o.d + 0.02 : Dc <= 2 * o.d));
      if (bune.length > 0) bune[Math.floor(r() * bune.length)]!.noduri.push(c.id);
    }
    const folosite = ops.filter((o) => o.noduri.length > 0);
    if (folosite.length === 0) continue;
    const doc = document(cercuri, folosite, r() < 0.5);
    const banca: BancaBurghie = {
      pornita: true, pauza: 0.5, pornire: '', oprire: '',
      burghie: Array.from({ length: 1 + Math.floor(r() * 8) }, (_, i) => ({
        numar: i + 1, dx: 32 * (i % 4), dy: 32 * Math.floor(i / 4), dz: alege(r, [-30, -30, -20, -10]), diametru: alege(r, [5, 5, 8]),
        unghi: 118, coboara: `M64 P${i + 1}`, ridica: `M65 P${i + 1}`,
      })),
    };
    const supracursa = alege(r, [0, 0.3]), prinFoaie = r() < 0.5;
    const asteptat = dinProgram(doc, banca, supracursa, prinFoaie);
    assert.deepEqual(planFereastra([foaieBanca(doc, 0)], randuri(folosite), banca, supracursa, prinFoaie), asteptat, `documentul ${k}`);
    if (asteptat.gauri > 0) cuBanca++;
    coborari += asteptat.coborari;
  }
  assert.ok(cuBanca > 80 && coborari > 300, `${cuBanca} documente cu bancă, ${coborari} coborâri`);
});

test('excepția: două găuri suprapuse, cu alte adâncimi — fereastra spune găurile, nu și coborârile', () => {
  const cercuri = [{ id: 'a', x: 50, y: 50, raza: 2.5 }, { id: 'b', x: 82, y: 50, raza: 2.5 }];
  const ops: Op[] = [
    { id: 'o0', noduri: ['a', 'b'], d: 5, v: false, adancime: 12, pas: 6, retragere: 1 },
    { id: 'o1', noduri: ['a'], d: 5, v: false, adancime: 8, pas: 6, retragere: 1 },
  ];
  const doc = document(cercuri, ops, false);
  const banca: BancaBurghie = {
    pornita: true, pauza: 0.5, pornire: '', oprire: '',
    burghie: [1, 2].map((n) => ({ numar: n, dx: 32 * (n - 1), dy: 0, dz: -30, diametru: 5, unghi: 118, coboara: `M64 P${n}`, ridica: `M65 P${n}` })),
  };
  const program = dinProgram(doc, banca, 0, false);
  assert.deepEqual(planFereastra([foaieBanca(doc, 0)], randuri(ops), banca, 0, false), { gauri: program.gauri, coborari: null });
  assert.equal(program.gauri, 3);
});

test('o bancă cu greșeli: greșeala (lucrarea o refuză, oricâte găuri ar merge la ea)', () => {
  const doc = document([{ id: 'a', x: 50, y: 50, raza: 2.5 }], [{ id: 'o0', noduri: ['a'], d: 5, v: false, adancime: 12, pas: 6, retragere: 1 }], false);
  const banca: BancaBurghie = {
    pornita: true, pauza: 0.5, pornire: '', oprire: '',
    burghie: [{ numar: 1, dx: 0, dy: 0, dz: -30, diametru: 5, unghi: 118, coboara: 'M30', ridica: 'M65 P1' }],
  };
  assert.equal(planFereastra([foaieBanca(doc, 0)], randuri([{ id: 'o0', noduri: ['a'], d: 5, v: false, adancime: 12, pas: 6, retragere: 1 }]), banca, 0, false), 'gresita');
  const r = programDinDocument(doc, { ...REGIM_IMPLICIT, banca });
  assert.ok(!r.ok && r.motiv.includes('banca de burghie are o greșeală'));
});

test('mai multe foi: planul fiecărei foi, adunat; fără rânduri de găurire, nimic la bancă', () => {
  const cercuri = [0, 1, 2].map((k) => ({ id: `c${k}`, x: 50 + 32 * k, y: 50, raza: 2.5 }));
  const ops: Op[] = [{ id: 'o0', noduri: ['c0', 'c1', 'c2'], d: 5, v: false, adancime: 12, pas: 6, retragere: 1 }];
  const doc = document(cercuri, ops, false);
  const banca: BancaBurghie = {
    pornita: true, pauza: 0.5, pornire: '', oprire: '',
    burghie: [1, 2, 3].map((n) => ({ numar: n, dx: 32 * (n - 1), dy: 0, dz: -30, diametru: 5, unghi: 118, coboara: `M64 P${n}`, ridica: `M65 P${n}` })),
  };
  const f = foaieBanca(doc, 0);
  assert.deepEqual(planFereastra([f, f], randuri(ops), banca, 0, false), { gauri: 6, coborari: 2 });
  assert.deepEqual(planFereastra([f], [], banca, 0, false), { gauri: 0, coborari: 0 });
});
