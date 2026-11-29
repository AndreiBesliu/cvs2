/**
 * Capetele canelurii în fereastra exportului (ADR 0306 §1, felia 16.B↑b), partea pură:
 *
 * - **unde se aplică** (`caneluraAplicabila`): doar un profil pe linie, cu toate căile rândului deschise (o buclă închisă n-are
 *   capete); pe o parte, pe alte operații sau cu o buclă închisă printre căi, grupul nu apare și nimic nu se scrie;
 * - **refuzul pe rând** (`motivCaneluraRand`) e al lucrării: lungimea rampei de necitit sau în afara marginilor, despărțirea
 *   foii, rampele mai lungi decât calea (la „amândouă”, două rampe); pe o grilă de lungimi, rândul refuză exact când
 *   `programDinDocument` refuză;
 * - **ce scrie Exportă** (`caneluraDinRand`, `operatieDinDialog`): capetele drepte = câmpul pleacă; la „fus”, fără lungime; forma
 *   lină se scrie, cea liniară (implicită) nu; un Exportă fără schimbare dă aceeași operație; pe celelalte operații nimic;
 * - **pe hârtie** (`hartieRand`): trecerile canelurii sunt cele ale lucrării (`noduriTrecere`), pe lungimea căii rândului;
 * - **grupul**: „Capetele”, doar pe un profil pe linie cu căi deschise, cu câmpurile și verdictul lui.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caneluraAplicabila, caneluraDinRand, motivCaneluraRand, type Rand } from '../../src/ui/exportRand.ts';
import { GRUP_CAMP, GRUP_VERDICT, grupuriOperatie, type FelFisa } from '../../src/ui/exportGrupuri.ts';
import { hartieRand } from '../../src/app/hartieExport.ts';
import { operatieDinDialog } from '../../src/app/valoriOperatii.ts';
import { noduriTrecere } from '../../src/cam/canelura.ts';
import { EPS_CANELURA } from '../../src/cam/caneluraAdancime.ts';
import { EPS_RUPTURA, lungimeBucla } from '../../src/cam/parcurgere.ts';
import { lungimeCurba } from '../../src/model/curba.ts';
import type { Contur } from '../../src/geom/contur.ts';
import { adancimiTreceri } from '../../src/cam/treceri.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { VERSIUNE_SCHEMA, type Operatie } from '../../src/model/document.ts';

/** Un rând de canelură (profil pe linie, freza plată Ø6, pe o cale deschisă de 60 mm), peste care se pun valorile date. */
function rand(p: Partial<Rand> = {}): Rand {
  return {
    numarScula: '1', diametruScula: '6', origineScula: null, regimMana: { turatie: '', avans: '', plonjare: '' }, formaScula: 'plata',
    unghiV: '60', varfV: '0', razaColt: '1', directie: '', latura: 'pe-linie',
    sens: 'urcare', adancime: '3', pas: '1', urechi: false, numarUrechi: '4', latimeUreche: '8', grosimeUreche: '2', modUrechi: 'egale',
    rampa: false, lungimeRampa: '10', intrari: false, razaIntrare: '3', colturi: '', despartire: false, tip: 'profil', retragereCompleta: '1',
    pasLateral: '2.4', coborare: 'plonjare', unghiCoborare: '3', lungimeZigzag: '20', razaElice: '3',
    fundPlat: false, numarSculaFund: '3', diametruSculaFund: '3.175', pasLateralFund: '1.2', origineFund: null, rest: [], restFund: [],
    strategie: 'inele', unghiParalel: '0', incrustatie: false, jocInc: '0.5', fierastrauInc: '2', margineInc: '5', acelasiSpatiu: false,
    jurDop: 'fata', latimeBanda: '', decupareBanda: true, placaBanda: '', frezaBanda: false, numarSculaBanda: '8', diametruSculaBanda: '3',
    origineBanda: null, numarPunti: '4', latimePunti: '4', grosimePunti: '1', incrustatieDreapta: false, lateralInc: '0.1', dopInc: 'ridicat',
    sprijinInc: 'fund', locasInc: 'buzunar', treaptaInc: 'fara', adancimeTreapta: '1.5', latimeTreapta: '3', frezaDop: false,
    numarSculaDop: '5', diametruSculaDop: '3', pasLateralDop: '1.2', origineDop: null, restDop: [],
    capete: 'inceput', lungimeCanelura: '10', formaCanelura: 'liniar', caiDeschise: true, lungimeCale: 60, ...p,
  };
}

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
/** O linie deschisă de lungimea P, de la (10, 40). */
const linie = (P: number): Record<string, unknown> => ({
  tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: P, y: 0 }, s: { tip: 'L' } }],
});
const opCanelura = (canelura?: Record<string, unknown>, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'o', tip: 'profil', noduri: ['e'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'pe-linie', sens: 'urcare',
  adancime: 3, pas: 1, urechi: null, rampa: null, intrari: null, colturi: null, ...(canelura ? { canelura } : {}), ...extra,
});
function motivLucrare(P: number, canelura: Record<string, unknown>, extra: Record<string, unknown> = {}): string {
  const d = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', operatii: [opCanelura(canelura, extra)], radacina: { tip: 'element', id: 'e', forma: linie(P), matrice: { ...I, e: 10, f: 40 } } }],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 80, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!d.ok) assert.fail(d.motiv);
  const r = programDinDocument(d.doc, REGIM_IMPLICIT);
  return r.ok ? '' : r.motiv;
}

test('pragul de rupere al hârtiei canelurii e cel al parcurgerii', () => {
  assert.equal(EPS_CANELURA, EPS_RUPTURA);
});

test('lungimea căii a rândului (`lungimeCurba`, în fereastră) e cea pe care judecă lucrarea (`lungimeBucla`)', () => {
  const linie: Contur = { inchis: false, varfuri: [{ p: { x: 10, y: 40 }, s: { tip: 'L' } }, { p: { x: 70, y: 40 }, s: { tip: 'L' } }] };
  const semicerc: Contur = { inchis: false, varfuri: [{ p: { x: 20, y: 40 }, s: { tip: 'A', bulge: -1 } }, { p: { x: 60, y: 40 }, s: { tip: 'L' } }] };
  const sfert: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 30, y: 0 }, s: { tip: 'A', bulge: Math.tan(Math.PI / 8) } }, { p: { x: 40, y: 10 }, s: { tip: 'L' } }] };
  for (const [nume, c] of [['linie', linie], ['semicerc', semicerc], ['linie și sfert de cerc', sfert]] as const) {
    assert.ok(Math.abs(lungimeCurba(c) - lungimeBucla(c)) < 1e-9, `${nume}: ${lungimeCurba(c)} față de ${lungimeBucla(c)}`);
  }
});

test('unde se aplică: doar profilul pe linie, cu toate căile deschise', () => {
  assert.equal(caneluraAplicabila(rand()), true);
  for (const latura of ['stanga', 'dreapta', 'exterior', 'interior'] as const) assert.equal(caneluraAplicabila(rand({ latura })), false, latura);
  for (const tip of ['buzunar', 'gaurire', 'vcarve'] as const) assert.equal(caneluraAplicabila(rand({ tip })), false, tip);
  // O buclă închisă printre căi (sau toate închise): fără capete.
  assert.equal(caneluraAplicabila(rand({ caiDeschise: false })), false);
  // Orice freză: plată, în V, bilă, toroidală, profilată.
  for (const formaScula of ['plata', 'v', 'bila', 'toroidala', 'profil'] as const) assert.equal(caneluraAplicabila(rand({ formaScula })), true, formaScula);
});

test('refuzul pe rând e al lucrării: pe o grilă de lungimi și capete, rândul refuză exact când programul refuză', () => {
  for (const P of [20, 60]) {
    for (const capete of ['inceput', 'sfarsit', 'amandoua', 'fus'] as const) {
      for (const L of [0.5, 5, 10, P / 2 - 0.01, P / 2, P / 2 + 0.01, P - 0.01, P, P + 0.01, P + 5]) {
        const rândul = motivCaneluraRand(rand({ capete, lungimeCanelura: String(L), lungimeCale: P }));
        const lucrarea = motivLucrare(P, { capete, ...(capete !== 'fus' ? { lungimeRampa: L } : {}) });
        assert.equal(rândul === null, lucrarea === '', `P ${P}, ${capete}, L ${L}: rândul ${rândul}, lucrarea „${lucrarea}”`);
        if (rândul !== null) assert.equal(rândul, 'cale', `P ${P}, ${capete}, L ${L}`);
      }
    }
  }
  // Fus nu citește lungimea: orice text merge.
  assert.equal(motivCaneluraRand(rand({ capete: 'fus', lungimeCanelura: 'x' })), null);
  // Lungimea de necitit, zero, negativă sau peste plafon (10 000 mm, ca rampa intrării).
  for (const l of ['', 'x', '0', '-3', '10001']) assert.equal(motivCaneluraRand(rand({ lungimeCanelura: l })), 'lungime', `„${l}”`);
  assert.equal(motivCaneluraRand(rand({ lungimeCanelura: '2,5' })), null);
  // Despărțirea foii nu merge cu capetele în rampă (lucrarea o refuză).
  assert.equal(motivCaneluraRand(rand({ despartire: true })), 'despartire');
  assert.notEqual(motivLucrare(60, { capete: 'inceput', lungimeRampa: 10 }, { despartire: true }), '');
  // Capetele drepte și un rând unde nu se aplică nu se judecă.
  assert.equal(motivCaneluraRand(rand({ capete: 'drept', lungimeCanelura: 'x', despartire: true })), null);
  assert.equal(motivCaneluraRand(rand({ latura: 'stanga', lungimeCanelura: 'x' })), null);
  // Fără lungimea căii (necunoscută), doar lungimea rampei se judecă.
  const { lungimeCale: _l, ...faraCale } = rand({ lungimeCanelura: '500' });
  assert.equal(motivCaneluraRand(faraCale), null);
});

test('ce scrie Exportă: capetele drepte pleacă; la fus, fără lungime; forma lină se scrie, cea liniară nu', () => {
  assert.equal(caneluraDinRand(rand({ capete: 'drept' })), undefined);
  assert.deepEqual(caneluraDinRand(rand()), { capete: 'inceput', lungimeRampa: 10 });
  assert.deepEqual(caneluraDinRand(rand({ capete: 'amandoua', lungimeCanelura: '12,5', formaCanelura: 'lin' })), { capete: 'amandoua', lungimeRampa: 12.5, forma: 'lin' });
  assert.deepEqual(caneluraDinRand(rand({ capete: 'fus', lungimeCanelura: 'x' })), { capete: 'fus' });
  assert.deepEqual(caneluraDinRand(rand({ capete: 'fus', formaCanelura: 'lin' })), { capete: 'fus', forma: 'lin' });
  // Unde nu se aplică: nimic.
  assert.equal(caneluraDinRand(rand({ latura: 'stanga' })), undefined);
  assert.equal(caneluraDinRand(rand({ caiDeschise: false })), undefined);
  assert.equal(caneluraDinRand(rand({ tip: 'buzunar' })), undefined);
});

test('operația scrisă: canelura la locul ei, fără schimbare la octet; pleacă la capete drepte și de pe celelalte operații', () => {
  const scula = { numar: 1, diametru: 6 };
  const cu = opCanelura({ capete: 'amandoua', lungimeRampa: 8, forma: 'lin' }) as unknown as Operatie;
  const fara = opCanelura() as unknown as Operatie;
  const valori = { latura: 'pe-linie' as const, sens: 'urcare' as const, adancime: 3, pas: 1, urechi: null, rampa: null, intrari: null, colturi: null, tip: 'profil' as const };
  const chei = (o: object): string[] => Object.keys(o).filter((k) => k !== 'tip');
  for (const scrisa of [operatieDinDialog(cu, undefined, scula), operatieDinDialog(cu, { ...valori, canelura: { capete: 'amandoua', lungimeRampa: 8, forma: 'lin' } }, scula)]) {
    assert.deepEqual(scrisa, cu);
    assert.deepEqual(chei(scrisa), chei(cu));
  }
  const alta = operatieDinDialog(cu, { ...valori, canelura: { capete: 'fus' } }, scula);
  assert.deepEqual(alta.canelura, { capete: 'fus' });
  assert.deepEqual(chei(alta), chei(cu));
  assert.equal('canelura' in operatieDinDialog(cu, valori, scula), false);
  assert.deepEqual(operatieDinDialog(fara, { ...valori, canelura: { capete: 'inceput', lungimeRampa: 5 } }, scula).canelura, { capete: 'inceput', lungimeRampa: 5 });
  // Un câmp necunoscut al capetelor și forma liniară scrisă în document rămân; lungimea pleacă la „fus”.
  const cuNecunoscut = opCanelura({ capete: 'inceput', lungimeRampa: 6, forma: 'liniar', viitor: 1 }) as unknown as Operatie;
  assert.deepEqual(operatieDinDialog(cuNecunoscut, { ...valori, canelura: { capete: 'inceput', lungimeRampa: 6 } }, scula), cuNecunoscut);
  assert.deepEqual(operatieDinDialog(cuNecunoscut, { ...valori, canelura: { capete: 'fus', forma: 'lin' } }, scula).canelura, { capete: 'fus', forma: 'lin', viitor: 1 });
  assert.deepEqual(operatieDinDialog(cu, { ...valori, canelura: { capete: 'amandoua', lungimeRampa: 8 } }, scula).canelura, { capete: 'amandoua', lungimeRampa: 8 });
  for (const tip of ['buzunar', 'gaurire', 'vcarve'] as const) {
    const scrisa = operatieDinDialog(cu, { ...valori, tip, latura: 'interior', canelura: { capete: 'fus' } }, scula);
    assert.equal('canelura' in scrisa, false, tip);
  }
});

test('pe hârtie: trecerile canelurii sunt ale lucrării, pe lungimea căii', () => {
  const intrare = {
    tip: 'profil' as const, adancime: 3, incrustatie: 'fara' as const, pas: 1, grosime: 18, supracursa: 0, prinFoaie: false, diametruScula: 6,
    retragere: null, diametre: [], forma: null, peOParte: false,
  };
  assert.equal(hartieRand(intrare).canelura ?? null, null);
  for (const c of [{ capete: 'inceput', lungimeRampa: 10 }, { capete: 'amandoua', lungimeRampa: 12, forma: 'lin' }, { capete: 'fus', forma: 'lin' }] as const) {
    const h = hartieRand({ ...intrare, canelura: c, lungimeCale: 60 }).canelura!;
    assert.equal(h.lungime, 60);
    const treceri = adancimiTreceri(3, 1) as readonly number[];
    let aDe = 0;
    const asteptat = treceri.map((aLa) => { const n = noduriTrecere(c, 3, 60, aDe, aLa); aDe = aLa; return n; });
    assert.deepEqual(h.treceri, asteptat, JSON.stringify(c));
  }
  // Fără lungimea căii, o cale de schiță (cel puțin de patru ori rampa), doar pentru desen.
  const s = hartieRand({ ...intrare, canelura: { capete: 'inceput', lungimeRampa: 10 } }).canelura!;
  assert.ok(s.lungime >= 40, String(s.lungime));
  // O adâncime sau un pas de necitit: fără treceri.
  assert.equal(hartieRand({ ...intrare, pas: null, canelura: { capete: 'fus' }, lungimeCale: 60 }).canelura ?? null, null);
});

const fel = (f: Partial<FelFisa>): FelFisa => ({ tip: 'profil', deschis: false, inele: true, incrustatie: false, banda: false, incrustatieDreapta: false, ...f });

test('grupul „Capetele”: doar pe profilul pe linie cu căi deschise, cu câmpurile și verdictul lui', () => {
  assert.deepEqual(grupuriOperatie(fel({ deschis: true, capete: true })), ['taietura', 'freza', 'adancime', 'sens', 'capete']);
  assert.deepEqual(grupuriOperatie(fel({ deschis: true })), ['taietura', 'freza', 'adancime', 'sens']);
  for (const c of ['canelura-capete', 'canelura-lungime', 'canelura-forma']) assert.deepEqual(GRUP_CAMP[c], ['capete'], c);
  assert.equal(GRUP_VERDICT.canelura, 'capete');
});
