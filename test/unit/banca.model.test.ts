/**
 * Banca de burghie, modelul (ADR 0309 §2, felia 17.C↑b): o setare a aplicației, oprită implicit; burghiele (1–32), fiecare cu
 * numărul băncii, decalajul față de ax (dx, dy, dz), diametrul, unghiul vârfului și codurile care îl coboară și îl ridică;
 * pornirea și oprirea motorului și pauza. Codurile se judecă: doar `M<n>` (1–3 cifre), urmat cel mult de P, Q, E cu numere
 * întregi; altceva, refuzat pe câmp. Citirea din browser e îngăduitoare doar cu forma, nu cu valorile.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BANCA_IMPLICITA, bancaDinDate, codBancaBun, MARGINI_BANCA, problemeBanca, type BancaBurghie, type BurghiuBanca,
} from '../../src/model/bancaBurghie.ts';

const B = (numar: number, dx: number, extra: Partial<BurghiuBanca> = {}): BurghiuBanca => ({
  numar, dx, dy: 0, dz: 0, diametru: 5, unghi: 118, coboara: `M62 P${numar}`, ridica: `M63 P${numar}`, ...extra,
});
const BANCA: BancaBurghie = {
  pornita: true, burghie: [B(1, 0), B(2, 32), B(3, 64)], pornire: 'M64 P10', oprire: 'M65 P10', pauza: 0.5,
};

test('implicit: oprită, fără burghie, pauza 0,5 s; marginile', () => {
  assert.deepEqual(BANCA_IMPLICITA, { pornita: false, burghie: [], pornire: '', oprire: '', pauza: 0.5 });
  assert.deepEqual(MARGINI_BANCA, { burghie: 32, decalaj: 2000, dz: 100, pauza: 10, unghiMinim: 100, unghiMaxim: 179, diametru: 50 });
  assert.deepEqual(problemeBanca(BANCA_IMPLICITA), []);
});

test('codurile: doar M<n>, cu P / Q / E întregi; un singur cod pe câmp', () => {
  for (const c of ['M62 P1', 'M63 P12', 'M101', 'M7', 'M64 P3 Q1', 'M62 E2']) assert.equal(codBancaBun(c), true, c);
  for (const c of ['', 'M', 'M1234', 'G0 X1', 'M62 P1.5', 'M62 P-1', 'M62 X1', 'M62 P1; G0', 'M62 P1\nM5', 'm62 p1', ' M62 P1', 'M62  P1', '(M62)'])
    assert.equal(codBancaBun(c), false, JSON.stringify(c));
  // Codurile care opresc, încheie programul, schimbă scula (și M61, care o declară) sau pornesc axul nu pot fi ale băncii (cu zerouri în față, la fel):
  // un `M30` ar încheia programul, iar un `M0` sau `M6` l-ar opri la sender (bariera, ADR 0080).
  for (const c of ['M0', 'M00', 'M1', 'M01', 'M2', 'M3', 'M4', 'M5', 'M6', 'M06', 'M30', 'M030', 'M60', 'M61 Q2', 'M0 P1', 'M30 P2'])
    assert.equal(codBancaBun(c), false, `rezervat: ${c}`);
  for (const c of ['M7', 'M8', 'M9', 'M10', 'M31', 'M62 P0', 'M100']) assert.equal(codBancaBun(c), true, c);
});

test('problemele, pe câmp și pe burghiu: numerele unice, decalajele, diametrul, unghiul, codurile, pauza', () => {
  assert.deepEqual(problemeBanca(BANCA), []);
  const cu = (b: Partial<BancaBurghie>): BancaBurghie => ({ ...BANCA, ...b });
  assert.deepEqual(problemeBanca(cu({ pauza: -1 })), [{ camp: 'pauza' }]);
  assert.deepEqual(problemeBanca(cu({ pauza: 11 })), [{ camp: 'pauza' }]);
  assert.deepEqual(problemeBanca(cu({ pornire: 'G0' })), [{ camp: 'pornire' }]);
  // Pornirea și oprirea motorului pot lipsi (o bancă fără motor al ei); codurile burghielor, nu.
  assert.deepEqual(problemeBanca(cu({ pornire: '', oprire: '' })), []);
  assert.deepEqual(problemeBanca(cu({ burghie: [B(1, 0), B(1, 32)] })), [{ camp: 'numar', burghiu: 1 }]);
  assert.deepEqual(problemeBanca(cu({ burghie: [B(1, 0, { diametru: 0 })] })), [{ camp: 'diametru', burghiu: 0 }]);
  assert.deepEqual(problemeBanca(cu({ burghie: [B(1, 0, { unghi: 90 })] })), [{ camp: 'unghi', burghiu: 0 }]);
  assert.deepEqual(problemeBanca(cu({ burghie: [B(1, 2001)] })), [{ camp: 'dx', burghiu: 0 }]);
  assert.deepEqual(problemeBanca(cu({ burghie: [B(1, 0, { dz: -101 })] })), [{ camp: 'dz', burghiu: 0 }]);
  assert.deepEqual(problemeBanca(cu({ burghie: [B(1, 0, { coboara: '' })] })), [{ camp: 'coboara', burghiu: 0 }]);
  assert.deepEqual(problemeBanca(cu({ burghie: [B(1, 0, { ridica: 'M63 P1 X2' })] })), [{ camp: 'ridica', burghiu: 0 }]);
  assert.deepEqual(problemeBanca(cu({ burghie: [B(0, 0)] })), [{ camp: 'numar', burghiu: 0 }]);
  // Două burghie în același loc ar găuri de două ori în aceeași gaură.
  assert.deepEqual(problemeBanca(cu({ burghie: [B(1, 0), B(2, 0)] })), [{ camp: 'dx', burghiu: 1 }]);
  // Peste 32 de burghie, banca întreagă.
  assert.deepEqual(problemeBanca(cu({ burghie: Array.from({ length: 33 }, (_, k) => B(k + 1, 32 * k)) })), [{ camp: 'burghie' }]);
  // O bancă pornită fără burghie nu găurește nimic: refuzată; oprită, nu contează.
  assert.deepEqual(problemeBanca(cu({ burghie: [] })), [{ camp: 'burghie' }]);
  assert.deepEqual(problemeBanca(cu({ pornita: false, burghie: [] })), []);
});

test('citirea din browser: forma bună trece, cu valorile ei; altceva dă null (și valorile greșite rămân ale omului, cu problemele lor)', () => {
  assert.deepEqual(bancaDinDate(JSON.parse(JSON.stringify(BANCA))), BANCA);
  for (const x of [null, 1, 'x', [], {}, { ...BANCA, burghie: 'x' }, { ...BANCA, pornita: 'da' }, { ...BANCA, burghie: [{ numar: 1 }] }, { ...BANCA, pauza: '0,5' }])
    assert.equal(bancaDinDate(x), null, JSON.stringify(x));
  // Un cod greșit e tot o bancă (omul îl vede și îl repară); problemele o spun.
  const rea = bancaDinDate({ ...BANCA, pornire: 'G0' });
  assert.ok(rea);
  assert.deepEqual(problemeBanca(rea), [{ camp: 'pornire' }]);
});
