/**
 * Straturile laserului în fereastra „Exportă” (ADR 0390 §2, felia 17.D↑b): felul fiecărei forme (din rolul CNC și adâncime),
 * stratul implicit al felului, schimbarea stratului unui fel întreg doar pentru export (nu intră în document) și rezumatul pe
 * feluri pe care îl arată tabelul ferestrei. Valorile sunt scrise din descrierea corpusului (`CORPUS_LASER`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  exportaLaser, FELURI_LASER, felLaser, rezumatLaser, STRAT_IMPLICIT, stratLaser, vectoriLaser, type SchimbariLaser,
} from '../../src/io/laser.ts';
import type { Entitate } from '../../src/io/vectori.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Operatie } from '../../src/model/document.ts';
import { CORPUS_LASER } from '../../scripts/export2d-corpus.ts';

const doc = (x: unknown) => {
  const r = incarca(structuredClone(x));
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};
const op = (x: Partial<Operatie>): Operatie => ({
  id: 'o', tip: 'profil', noduri: ['e'], scula: { numar: 1, diametru: 6 }, latura: 'exterior', sens: 'urcare', adancime: 3, pas: 3,
  urechi: null, rampa: null, intrari: null, colturi: null, ...x,
}) as Operatie;
const nod = (e: Entitate): string => e.element.split('/').pop()!;

test('felul laserului al unei forme: din tipul operației și adâncime; stratul implicit al fiecărui fel e cel din ADR 0390 §2', () => {
  assert.equal(felLaser(op({ adancime: 18 }), 18), 'profil-prin');
  assert.equal(felLaser(op({ latura: 'pe-linie', adancime: 3 }), 18), 'profil');
  assert.equal(felLaser(op({ tip: 'buzunar', latura: 'interior', adancime: 18 }), 18), 'buzunar-prin');
  assert.equal(felLaser(op({ tip: 'buzunar', latura: 'interior', adancime: 3 }), 18), 'buzunar');
  const gaura = { fel: 'drept', locas: 'gaura' } as unknown as NonNullable<Operatie['incrustatie']>;
  assert.equal(felLaser(op({ tip: 'buzunar', latura: 'interior', adancime: 3, incrustatie: gaura }), 18), 'buzunar-prin');
  for (const tip of ['vcarve', 'tesire', 'textura'] as const) assert.equal(felLaser(op({ tip, latura: 'interior' }), 18), tip);
  for (const tip of ['gaurire', 'finisare', 'degrosare'] as const) assert.equal(felLaser(op({ tip, latura: 'interior' }), 18), null);
  assert.equal(felLaser(undefined, 18), null);
  assert.deepEqual(FELURI_LASER, ['profil-prin', 'profil', 'buzunar-prin', 'buzunar', 'vcarve', 'tesire', 'textura']);
  assert.deepEqual(STRAT_IMPLICIT, {
    'profil-prin': 'TAIERE', profil: 'MARCARE', 'buzunar-prin': 'TAIERE', buzunar: 'GRAVARE', vcarve: 'GRAVARE', tesire: 'GRAVARE',
    textura: 'GRAVARE',
  });
});

test('schimbarea stratului unui fel doar pentru export: alt strat sau „nu iese”; fără schimbare, cel implicit', () => {
  const puțin = op({ latura: 'pe-linie', adancime: 3 });
  assert.equal(stratLaser(puțin, 18), 'MARCARE');
  assert.equal(stratLaser(puțin, 18, { profil: 'TAIERE' }), 'TAIERE');
  assert.equal(stratLaser(puțin, 18, { profil: null }), null);
  // Schimbarea altui fel nu-l atinge.
  assert.equal(stratLaser(puțin, 18, { buzunar: 'TAIERE', 'profil-prin': null }), 'MARCARE');
  // O formă care nu iese (găurirea) nu iese nici cu schimbări.
  assert.equal(stratLaser(op({ tip: 'gaurire', latura: 'interior' }), 18, { profil: 'TAIERE' }), null);
});

test('rezumatul foii, pe feluri, în ordinea tabelului: câte forme are fiecare fel și pe ce strat merge', () => {
  const d = doc(CORPUS_LASER);
  assert.deepEqual(rezumatLaser(d, 0), [
    // rama, gaura, fanta, fanta2, prin, margine, traversa, sus, dreapta (P), q, qg (Q), cresta, prinvarf (R), es, pes (S) și
    // eo, peo (O)
    { fel: 'profil-prin', forme: 17, strat: 'TAIERE' },
    { fel: 'profil', forme: 2, strat: 'MARCARE' }, // linie, treapta
    { fel: 'buzunar-prin', forme: 1, strat: 'TAIERE' }, // gol
    { fel: 'buzunar', forme: 1, strat: 'GRAVARE' }, // rotund
    { fel: 'vcarve', forme: 1, strat: 'GRAVARE' }, // v
  ]);
  assert.deepEqual(rezumatLaser(d, 0, { profil: 'TAIERE', buzunar: null }).map((r) => [r.fel, r.strat]), [
    ['profil-prin', 'TAIERE'], ['profil', 'TAIERE'], ['buzunar-prin', 'TAIERE'], ['buzunar', null], ['vcarve', 'GRAVARE'],
  ]);
  // O foaie fără nimic de tăiat: niciun rând.
  assert.deepEqual(rezumatLaser({ ...d, piese: d.piese.map((p) => ({ ...p, operatii: [] })) }, 0), []);
});

test('vectorii cu schimbări: profilele puțin adânci tăiate, dinăuntru în afară; buzunarul prin foaie scos', () => {
  const d = doc(CORPUS_LASER);
  const s: SchimbariLaser = { profil: 'TAIERE', 'buzunar-prin': null };
  const v = vectoriLaser(d, 0, s);
  assert.deepEqual(v.entitati.map((e) => [nod(e), e.strat]), [
    ['rotund', 'GRAVARE'], ['v', 'GRAVARE'],
    // Pe tăiere, cele dinăuntru întâi, în ordinea arborelui: și linia, și treapta (acum tăiate) sunt înăuntrul ramei.
    ['gaura', 'TAIERE'], ['fanta', 'TAIERE'], ['linie', 'TAIERE'], ['treapta', 'TAIERE'], ['fanta2', 'TAIERE'],
    ['margine', 'TAIERE'], ['traversa', 'TAIERE'], ['sus', 'TAIERE'], ['dreapta', 'TAIERE'], ['qg', 'TAIERE'],
    ['prinvarf', 'TAIERE'], ['pes', 'TAIERE'], ['peo', 'TAIERE'], ['rama', 'TAIERE'], ['prin', 'TAIERE'], ['q', 'TAIERE'],
    ['cresta', 'TAIERE'], ['es', 'TAIERE'], ['eo', 'TAIERE'],
  ]);
  const f = exportaLaser(d, 0, 'svg', s);
  assert.deepEqual([f.entitati, f.straturi], [21, 2]);
  assert.ok(!f.text.includes('id="MARCARE"'));
  // Fără schimbări, exportul de până acum (22 de forme, 3 straturi).
  const fara = exportaLaser(d, 0, 'svg');
  assert.deepEqual([fara.entitati, fara.straturi], [22, 3]);
  assert.equal(exportaLaser(d, 0, 'svg', {}).text, fara.text);
});
