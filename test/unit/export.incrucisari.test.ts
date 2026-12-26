/**
 * Încrucișările împletite în fereastra exportului (ADR 0306 §2, felia 16.B↑c), partea pură:
 *
 * - **unde se aplică** (`incrucisariAplicabile`): un profil pe linie, cu căi deschise sau închise; pe o parte sau pe alte
 *   operații, grupul nu apare și nimic nu se scrie;
 * - **refuzul pe rând** (`motivIncrucisariRand`) e al lucrării, cât se judecă fără desen: jocul în [0, 50], rampa pozitivă și cel
 *   mult plafonul laturii, fără rampa intrării, fără despărțirea foii; unde rândul refuză, lucrarea refuză și ea;
 * - **ce scrie Exportă** (`incrucisariDinRand`, `operatieDinDialog`): nebifate = câmpul pleacă; forma lină se scrie, cea liniară
 *   (implicită) nu; inversările și un câmp necunoscut din document rămân; un Exportă fără schimbare dă aceeași operație; pe
 *   celelalte operații, nimic;
 * - **grupul**: „Încrucișările”, cu câmpurile și verdictul lui.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incrucisariAplicabile, incrucisariDinRand, motivIncrucisariRand, type Rand } from '../../src/ui/exportRand.ts';
import { GRUP_CAMP, GRUP_VERDICT } from '../../src/ui/exportGrupuri.ts';
import { operatieDinDialog } from '../../src/app/valoriOperatii.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { VERSIUNE_SCHEMA, type Operatie } from '../../src/model/document.ts';

type Liber = Record<string, unknown>;
/** Partea rândului pe care o citesc regulile încrucișărilor. */
type RandInc = Pick<Rand, 'tip' | 'latura' | 'incrucisari' | 'jocIncrucisari' | 'lungimeIncrucisari' | 'formaIncrucisari' | 'rampa' | 'despartire' | 'urechi'>;
const rand = (p: Partial<RandInc> = {}): RandInc => ({
  tip: 'profil', latura: 'pe-linie', incrucisari: true, jocIncrucisari: '0.5', lungimeIncrucisari: '10', formaIncrucisari: 'liniar',
  rampa: false, despartire: false, urechi: false, ...p,
});

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const linie = (dx: number, dy: number): Liber => ({
  tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: dx, y: dy }, s: { tip: 'L' } }],
});
const opInc = (incrucisari?: Liber, extra: Liber = {}): Liber => ({
  id: 'o', tip: 'profil', noduri: ['a', 'b'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'pe-linie', sens: 'urcare',
  adancime: 3, pas: 1, urechi: null, rampa: null, intrari: null, colturi: null, ...(incrucisari ? { incrucisari } : {}), ...extra,
});
function motivLucrare(incrucisari: Liber, extra: Liber = {}): string {
  const d = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', operatii: [opInc(incrucisari, extra)],
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [
        { tip: 'element', id: 'a', forma: linie(100, 0), matrice: { ...I, e: 10, f: 60 } },
        { tip: 'element', id: 'b', forma: linie(0, 100), matrice: { ...I, e: 60, f: 10 } },
      ] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 120, inaltime: 120, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!d.ok) assert.fail(d.motiv);
  const r = programDinDocument(d.doc, REGIM_IMPLICIT);
  return r.ok ? '' : r.motiv;
}

test('unde se aplică: profilul pe linie (căi deschise sau închise); nu pe o parte, nu pe celelalte operații', () => {
  assert.equal(incrucisariAplicabile({ tip: 'profil', latura: 'pe-linie' }), true);
  for (const latura of ['exterior', 'interior', 'stanga', 'dreapta'] as const) assert.equal(incrucisariAplicabile({ tip: 'profil', latura }), false, latura);
  for (const tip of ['buzunar', 'gaurire', 'vcarve'] as const) assert.equal(incrucisariAplicabile({ tip, latura: 'pe-linie' }), false, tip);
});

test('refuzul pe rând: jocul în [0, 50], rampa pozitivă, fără rampa intrării, fără despărțire și fără urechi; nebifate, nimic', () => {
  assert.equal(motivIncrucisariRand(rand()), null);
  assert.equal(motivIncrucisariRand(rand({ incrucisari: false, jocIncrucisari: 'x' })), null);
  assert.equal(motivIncrucisariRand(rand({ latura: 'exterior', jocIncrucisari: 'x' })), null);
  for (const joc of ['0', '0,25', '50']) assert.equal(motivIncrucisariRand(rand({ jocIncrucisari: joc })), null, joc);
  for (const joc of ['', 'x', '-0.1', '50.01']) assert.equal(motivIncrucisariRand(rand({ jocIncrucisari: joc })), 'joc', joc);
  for (const L of ['', '0', '-1', '10001']) assert.equal(motivIncrucisariRand(rand({ lungimeIncrucisari: L })), 'lungime', L);
  assert.equal(motivIncrucisariRand(rand({ rampa: true })), 'rampa');
  assert.equal(motivIncrucisariRand(rand({ despartire: true })), 'despartire');
  // Auditul din 21.12, constatarea 8 (felia 3.Bt): cu urechile bifate, rândul refuză, cum refuză și lucrarea.
  assert.equal(motivIncrucisariRand(rand({ urechi: true })), 'urechi');
  assert.equal(motivIncrucisariRand(rand({ urechi: true, incrucisari: false })), null);
});

test('refuzul pe rând e al lucrării: rampa intrării, despărțirea și urechile, refuzate și de programDinDocument', () => {
  assert.equal(motivLucrare({ joc: 0.5, lungimeRampa: 10 }), '');
  assert.match(motivLucrare({ joc: 0.5, lungimeRampa: 10 }, { rampa: { lungime: 10 } }), /nu merg cu rampa intrării/);
  assert.match(motivLucrare({ joc: 0.5, lungimeRampa: 10 }, { despartire: true }), /nu merg cu despărțirea foii/);
  assert.match(motivLucrare({ joc: 0.5, lungimeRampa: 10 }, { urechi: { numar: 3, latime: 4, grosime: 2 } }), /nu merg cu urechile/);
  // Jocul 0 trece și la lucrare.
  assert.equal(motivLucrare({ joc: 0, lungimeRampa: 10 }), '');
});

test('ce scrie Exportă: nebifate pleacă; forma lină se scrie, cea liniară nu; unde nu se aplică, nimic', () => {
  assert.equal(incrucisariDinRand(rand({ incrucisari: false })), undefined);
  assert.deepEqual(incrucisariDinRand(rand()), { joc: 0.5, lungimeRampa: 10 });
  assert.deepEqual(incrucisariDinRand(rand({ jocIncrucisari: '0', lungimeIncrucisari: '12,5', formaIncrucisari: 'lin' })), { joc: 0, lungimeRampa: 12.5, forma: 'lin' });
  assert.equal(incrucisariDinRand(rand({ latura: 'stanga' })), undefined);
  assert.equal(incrucisariDinRand(rand({ tip: 'buzunar' })), undefined);
});

test('operația scrisă: încrucișările la locul lor, fără schimbare la octet; inversările rămân; pleacă nebifate și de pe celelalte operații', () => {
  const scula = { numar: 1, diametru: 6 };
  const inversate = [{ x: 60, y: 60 }];
  const cu = opInc({ joc: 0.5, lungimeRampa: 10, forma: 'lin', inversate }) as unknown as Operatie;
  const fara = opInc() as unknown as Operatie;
  const valori = { latura: 'pe-linie' as const, sens: 'urcare' as const, adancime: 3, pas: 1, urechi: null, rampa: null, intrari: null, colturi: null, tip: 'profil' as const };
  const chei = (o: object): string[] => Object.keys(o).filter((k) => k !== 'tip');
  for (const scrisa of [operatieDinDialog(cu, undefined, scula), operatieDinDialog(cu, { ...valori, incrucisari: { joc: 0.5, lungimeRampa: 10, forma: 'lin' } }, scula)]) {
    assert.deepEqual(scrisa, cu);
    assert.deepEqual(chei(scrisa), chei(cu));
  }
  // Alt joc: inversările rămân; forma lipsă (liniară) scoate forma lină.
  assert.deepEqual(operatieDinDialog(cu, { ...valori, incrucisari: { joc: 1, lungimeRampa: 8 } }, scula).incrucisari, { joc: 1, lungimeRampa: 8, inversate });
  assert.equal('incrucisari' in operatieDinDialog(cu, valori, scula), false);
  assert.deepEqual(operatieDinDialog(fara, { ...valori, incrucisari: { joc: 0.2, lungimeRampa: 5 } }, scula).incrucisari, { joc: 0.2, lungimeRampa: 5 });
  // Forma liniară scrisă în document și un câmp necunoscut rămân.
  const cuNecunoscut = opInc({ joc: 0.5, lungimeRampa: 10, forma: 'liniar', viitor: 1 }) as unknown as Operatie;
  assert.deepEqual(operatieDinDialog(cuNecunoscut, { ...valori, incrucisari: { joc: 0.5, lungimeRampa: 10 } }, scula), cuNecunoscut);
  for (const tip of ['buzunar', 'gaurire', 'vcarve'] as const) {
    const scrisa = operatieDinDialog(cu, { ...valori, tip, latura: 'interior', incrucisari: { joc: 0.5, lungimeRampa: 10 } }, scula);
    assert.equal('incrucisari' in scrisa, false, tip);
  }
});

test('grupul: câmpurile încrucișărilor și verdictul lor stau în grupul „Încrucișările”', () => {
  for (const c of ['incrucisari', 'incrucisari-joc', 'incrucisari-lungime', 'incrucisari-forma']) assert.deepEqual(GRUP_CAMP[c], ['incrucisari'], c);
  assert.equal(GRUP_VERDICT.incrucisari, 'incrucisari');
});
