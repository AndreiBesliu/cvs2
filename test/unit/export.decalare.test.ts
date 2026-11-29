/**
 * Decalarea marginii profilate în fereastra exportului (ADR 0306 §5, felia 16.B↑a), partea pură:
 *
 * - **unde se aplică** (`decalareAplicabila`): doar un profil pe o parte cu freza profilată; pe linie, cu altă freză sau pe alte
 *   operații câmpul nu se arată și nu se scrie;
 * - **refuzul pe rând** (`motivDecalareRand`), cu semnul citit (spre piesă e negativ), e același cu al lucrării: pe o grilă de
 *   valori și adâncimi, rândul refuză exact când `programDinDocument` refuză (spre piesă cât fundul plat r(0) sau mai mult, spre
 *   deșeu cât retragerea muchiei r(d) − r(0) sau mai mult: freza ar rămâne toată în deșeu);
 * - **ce scrie Exportă** (`decalareDinRand`, `operatieDinDialog`): 0 sau gol = câmpul pleacă; pe profil, valoarea; un Exportă
 *   fără schimbare dă aceeași operație, cu decalarea la locul ei; buzunarul, găurirea și V-carve-ul nu primesc decalarea;
 * - **pe hârtie** (`hartieRand`): muchia de sus se retrage cu decalarea mai puțin, iar spre piesă umărul e lat cât decalarea;
 * - **grupul**: câmpul stă în grupul adâncimii, cu verdictul lui.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decalareAplicabila, decalareDinRand, motivDecalareRand, retragereProfilRand, type FormaRand, type Rand } from '../../src/ui/exportRand.ts';
import { GRUP_CAMP, GRUP_VERDICT } from '../../src/ui/exportGrupuri.ts';
import { hartieRand } from '../../src/app/hartieExport.ts';
import { operatieDinDialog } from '../../src/app/valoriOperatii.ts';
import { fundProfil, retragereMuchie } from '../../src/model/profilMargine.ts';
import { puncteProfil } from '../../src/model/profilFreza.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { VERSIUNE_SCHEMA, type Operatie } from '../../src/model/document.ts';
import type { Freza } from '../../src/model/freza.ts';

const ROT3: Freza = { nume: 'Rotunjire R3', fel: 'rotunjire', diametru: 12, raza: 3, taisuri: 2, numar: 2, turatie: 18000, avans: 1000, plonjare: 300, pas: 3, pasLateral: 40 };
const PR3 = puncteProfil(ROT3)!;
const F3: FormaRand = { tip: 'profil', puncte: PR3 };
const R0 = fundProfil(PR3);

/** Un rând de margine profilată (profil pe exterior, freza Rotunjire R3 Ø12), peste care se pun valorile date. */
function rand(p: Partial<Rand> = {}): Rand {
  return {
    numarScula: '2', diametruScula: '12', origineScula: null, regimMana: { turatie: '', avans: '', plonjare: '' }, formaScula: 'profil', profil: PR3,
    unghiV: '60', varfV: '0', razaColt: '1', directie: '', latura: 'exterior',
    sens: 'urcare', adancime: '2', pas: '1', urechi: false, numarUrechi: '4', latimeUreche: '8', grosimeUreche: '2', modUrechi: 'egale',
    rampa: false, lungimeRampa: '10', intrari: false, razaIntrare: '3', colturi: '', despartire: false, tip: 'profil', retragereCompleta: '1',
    pasLateral: '2.4', coborare: 'plonjare', unghiCoborare: '3', lungimeZigzag: '20', razaElice: '3',
    fundPlat: false, numarSculaFund: '3', diametruSculaFund: '3.175', pasLateralFund: '1.2', origineFund: null, rest: [], restFund: [],
    strategie: 'inele', unghiParalel: '0', incrustatie: false, jocInc: '0.5', fierastrauInc: '2', margineInc: '5', acelasiSpatiu: false,
    jurDop: 'fata', latimeBanda: '', decupareBanda: true, placaBanda: '', frezaBanda: false, numarSculaBanda: '8', diametruSculaBanda: '3',
    origineBanda: null, numarPunti: '4', latimePunti: '4', grosimePunti: '1', incrustatieDreapta: false, lateralInc: '0.1', dopInc: 'ridicat',
    sprijinInc: 'fund', locasInc: 'buzunar', treaptaInc: 'fara', adancimeTreapta: '1.5', latimeTreapta: '3', frezaDop: false,
    numarSculaDop: '5', diametruSculaDop: '3', pasLateralDop: '1.2', origineDop: null, restDop: [], ...p,
  };
}

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const opMargine = (decalare?: number, adancime = 2): Record<string, unknown> => ({
  id: 'o', tip: 'profil', noduri: ['e'], scula: { numar: 2, nume: 'Rotunjire R3', diametru: 12, forma: F3 }, latura: 'exterior', sens: 'urcare',
  adancime, pas: 1, ...(decalare !== undefined ? { decalare } : {}), urechi: null, rampa: null, intrari: null, colturi: null,
});
function motivLucrare(decalare: number, adancime = 2): string {
  const d = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', operatii: [opMargine(decalare, adancime)],
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'e', forma: { tip: 'dreptunghi', latime: 60, inaltime: 40, razaColt: 0 }, matrice: { ...I, e: 20, f: 20 } }] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 80, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!d.ok) assert.fail(d.motiv);
  const r = programDinDocument(d.doc, REGIM_IMPLICIT);
  return r.ok ? '' : r.motiv;
}

test('unde se aplică: doar profilul pe o parte, cu freza profilată', () => {
  assert.equal(decalareAplicabila(rand()), true);
  assert.equal(decalareAplicabila(rand({ latura: 'interior' })), true);
  assert.equal(decalareAplicabila(rand({ latura: 'stanga' })), true);
  assert.equal(decalareAplicabila(rand({ latura: 'pe-linie' })), false);
  for (const formaScula of ['plata', 'v', 'bila', 'toroidala'] as const) assert.equal(decalareAplicabila(rand({ formaScula })), false, formaScula);
  for (const tip of ['buzunar', 'gaurire', 'vcarve'] as const) assert.equal(decalareAplicabila(rand({ tip, latura: 'interior' })), false, tip);
});

test('retragerea muchiei pe rând e cea a modelului (limita spre deșeu)', () => {
  for (const d of [0, 0.01, 0.5, 1, 1.5, 2, 2.5, 2.99, 3, 3.5]) assert.equal(retragereProfilRand(PR3, d), retragereMuchie(PR3, d), `d ${d}`);
  const desenata = [[0, 0], [1, 0], [1.5, 1], [2, 1], [3, 4]] as const;
  for (const d of [0, 0.5, 1, 2, 4]) assert.equal(retragereProfilRand(desenata, d), retragereMuchie(desenata, d), `desenată, d ${d}`);
});

test('refuzul pe rând e al lucrării: pe o grilă de valori și adâncimi, rândul refuză exact când programul refuză', () => {
  for (const adancime of [1, 2, 3]) {
    const L = retragereMuchie(PR3, adancime);
    const valori = [-R0 - 0.5, -R0, -R0 + 0.01, -1.4, -0.5, 0, 0.1, L - 0.01, L, L + 0.01, L + 0.3];
    for (const d of valori) {
      const rândul = motivDecalareRand(rand({ decalare: String(d), adancime: String(adancime) }));
      const lucrarea = motivLucrare(d, adancime);
      assert.equal(rândul === null, lucrarea === '', `la ${adancime} mm, decalare ${d}: rândul ${rândul}, lucrarea „${lucrarea}”`);
      if (rândul !== null) assert.equal(rândul, d < 0 ? 'piesa' : 'deseu', `la ${adancime} mm, decalare ${d}`);
    }
  }
  // O adâncime de necitit (cu greșeala ei pe câmp): spre deșeu, limita înălțimii pline, R − r(0).
  assert.equal(motivDecalareRand(rand({ decalare: '2.9', adancime: 'x' })), null);
  assert.equal(motivDecalareRand(rand({ decalare: '3', adancime: 'x' })), 'deseu');
  // Gol = 0 (merge); un text care nu e număr se spune; în afara marginii profilate nu se judecă (nu se scrie).
  assert.equal(motivDecalareRand(rand({ decalare: '' })), null);
  assert.equal(motivDecalareRand(rand({ decalare: '  ' })), null);
  assert.equal(motivDecalareRand(rand({ decalare: 'x' })), 'numar');
  assert.equal(motivDecalareRand(rand({ decalare: '-9', latura: 'pe-linie' })), null);
  assert.equal(motivDecalareRand(rand({ decalare: 'x', formaScula: 'plata' })), null);
  // Virgula zecimală, ca în celelalte câmpuri.
  assert.equal(motivDecalareRand(rand({ decalare: '-2,99' })), null);
  assert.equal(motivDecalareRand(rand({ decalare: '-3,0' })), 'piesa');
});

test('ce scrie Exportă: 0 sau gol pleacă; pe margine, valoarea; în rest, nimic', () => {
  assert.equal(decalareDinRand(rand({ decalare: '' })), undefined);
  assert.equal(decalareDinRand(rand({ decalare: '0' })), undefined);
  assert.equal(decalareDinRand(rand()), undefined);
  assert.equal(decalareDinRand(rand({ decalare: '-0,8' })), -0.8);
  assert.equal(decalareDinRand(rand({ decalare: '1.25' })), 1.25);
  assert.equal(decalareDinRand(rand({ decalare: '-0.8', latura: 'pe-linie' })), undefined);
  assert.equal(decalareDinRand(rand({ decalare: '-0.8', formaScula: 'plata' })), undefined);
});

test('operația scrisă: decalarea la locul ei, fără schimbare la octet; pleacă la 0 și de pe celelalte operații', () => {
  const scula = { numar: 2, diametru: 12, forma: F3 };
  const cu = opMargine(-0.5) as unknown as Operatie, fara = opMargine() as unknown as Operatie;
  const valori = { latura: 'exterior' as const, sens: 'urcare' as const, adancime: 2, pas: 1, urechi: null, rampa: null, intrari: null, colturi: null, tip: 'profil' as const };
  // Cheile în ordinea documentului (`tip` se scrie la capăt pe orice operație, ca până la felie).
  const chei = (o: object): string[] => Object.keys(o).filter((k) => k !== 'tip');
  // Fără valori din dialog și cu aceleași valori: aceeași operație, cu decalarea la locul ei.
  for (const scrisa of [operatieDinDialog(cu, undefined, scula), operatieDinDialog(cu, { ...valori, decalare: -0.5 }, scula)]) {
    assert.deepEqual(scrisa, cu);
    assert.deepEqual(chei(scrisa), chei(cu));
  }
  // Altă decalare: la locul ei.
  const alta = operatieDinDialog(cu, { ...valori, decalare: 1 }, scula);
  assert.equal(alta.decalare, 1);
  assert.deepEqual(chei(alta), chei(cu));
  // Rândul fără decalare (0 sau gol): câmpul pleacă.
  assert.equal('decalare' in operatieDinDialog(cu, valori, scula), false);
  // O operație fără decalare primește una nouă.
  assert.equal(operatieDinDialog(fara, { ...valori, decalare: -0.25 }, scula).decalare, -0.25);
  // Buzunarul, găurirea și V-carve-ul nu o primesc, nici din document, nici din dialog.
  for (const tip of ['buzunar', 'gaurire', 'vcarve'] as const) {
    const scrisa = operatieDinDialog(cu, { ...valori, tip, latura: 'interior', decalare: -0.5 }, { numar: 2, diametru: 6 });
    assert.equal('decalare' in scrisa, false, tip);
  }
});

test('pe hârtie: muchia de sus se retrage cu decalarea mai puțin; spre piesă, umărul cât decalarea', () => {
  const intrare = {
    tip: 'profil' as const, adancime: 2, incrustatie: 'fara' as const, pas: 1, grosime: 18, supracursa: 0, prinFoaie: false, diametruScula: 12,
    retragere: null, diametre: [], forma: F3, peOParte: true,
  };
  const baza = retragereMuchie(PR3, 2);
  const fara = hartieRand(intrare).margine!;
  assert.ok(Math.abs(fara.retragere - baza) < 1e-12 && fara.umar === 0, JSON.stringify(fara));
  const piesa = hartieRand({ ...intrare, decalare: -0.8 }).margine!;
  assert.ok(Math.abs(piesa.retragere - (baza + 0.8)) < 1e-12, JSON.stringify(piesa));
  assert.equal(piesa.umar, 0.8);
  const deseu = hartieRand({ ...intrare, decalare: 0.6 }).margine!;
  assert.ok(Math.abs(deseu.retragere - (baza - 0.6)) < 1e-12, JSON.stringify(deseu));
  assert.equal(deseu.umar, 0);
});

test('grupul: câmpul și verdictul stau în grupul adâncimii', () => {
  assert.deepEqual(GRUP_CAMP.decalare, ['adancime']);
  assert.equal(GRUP_VERDICT.decalare, 'adancime');
});
