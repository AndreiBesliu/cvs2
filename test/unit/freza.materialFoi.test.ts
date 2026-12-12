/**
 * Setul pe material, pe foaia fiecărui rând (ADR 0305 §3, felia 16.A↑g-4), pe hârtie. Cu „Toate foile”, un rând de pe o foaie
 * de fag vede biblioteca pe „Fag”, nu pe materialul foii active:
 *
 * - **biblioteca pe un material** (`bibliotecaPeMaterial`): frezele cu valorile setului potrivit etichetei și numele seturilor,
 *   aceleași ca socoteala de dinainte pe o singură etichetă (deci, pe o singură foaie, aceleași copii și același program),
 *   socotite o singură dată pe etichetă;
 * - **„Pe toate (N)”** (`cuAceeasiFreza`, `reliefCuAceeasiFreza`): fiecare rând se compară cu biblioteca materialului lui;
 * - **„Ia valorile noi” pe toate** (`cuValorileNoiPeToate`, `cuValorileNoiPeToateRelief`): fiecare rând ia valorile materialului
 *   lui, nu pe ale rândului pe care s-a apăsat.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bibliotecaPeMaterial, valoriPeMaterial, type FrezaSalvata, type SetMaterial } from '../../src/model/freza.ts';
import {
  cuAceeasiFreza, cuValorileNoiPeToate, type FrezaOferita, type OrigineFreza, type Rand,
} from '../../src/ui/exportRand.ts';
import { cuValorileNoiPeToateRelief, randRelief, reliefCuAceeasiFreza, type RandRelief } from '../../src/ui/exportRelief.ts';
import type { FinisareExport } from '../../src/ui/FisaFinisare.tsx';

const LUCRU = { turatie: 18000, avans: 1000, plonjare: 300, pas: 3, pasLateral: 40 } as const;
const MDF: SetMaterial = { material: 'MDF', turatie: 20000, avans: 2500, plonjare: 600, pas: 4, pasLateral: 45 };
const FAG: SetMaterial = { material: 'Fag', turatie: 16000, avans: 1200, plonjare: 250, pas: 2, pasLateral: 35 };
const PLATA: FrezaSalvata = {
  nume: 'Plată Ø6', fel: 'plata', diametru: 6, numar: 2, ...LUCRU, materiale: [MDF, FAG], id: 'p6', rev: 2, schimbatLa: 1_000,
};
const V60: FrezaSalvata = { nume: 'V60', fel: 'v', diametru: 6, unghi: 60, numar: 3, ...LUCRU, id: 'v60', rev: 1, schimbatLa: 1_000 };

/** Originea frezei Ø6 din bibliotecă, cu valorile date. */
const orig = (s: { readonly turatie: number; readonly avans: number; readonly plonjare: number }, rev = 2): OrigineFreza => ({
  nume: 'Plată Ø6', biblioteca: { id: 'p6', rev }, regim: { turatie: s.turatie, avans: s.avans, plonjare: s.plonjare },
});
/** Freza din bibliotecă, ca o oferă fereastra pe un material. */
const oferita = (o: OrigineFreza): FrezaOferita => ({ id: 'p6', nume: o.nume, pas: 3, pasLateral: 2.4, scula: { numar: 2, diametru: 6, origine: o } });

function rand(p: Partial<Rand> = {}): Rand {
  return {
    numarScula: '2', diametruScula: '6', origineScula: null, regimMana: { turatie: '', avans: '', plonjare: '' }, formaScula: 'plata', unghiV: '60', varfV: '0', razaColt: '1', directie: '', latura: 'exterior',
    sens: 'urcare', adancime: '3', pas: '1.5', urechi: false, numarUrechi: '4', latimeUreche: '8', grosimeUreche: '2', modUrechi: 'egale',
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

test('biblioteca pe un material: valorile setului potrivit și numele lui; fără etichetă sau fără potrivire, valorile de lucru', () => {
  const pe = bibliotecaPeMaterial([PLATA, V60]);
  const mdf = pe('MDF alb 18'), fag = pe('Fag aburit 20');
  assert.deepEqual(mdf.freze.map((f) => [f.id, f.turatie, f.avans, f.plonjare, f.pas, f.pasLateral]), [['p6', 20000, 2500, 600, 4, 45], ['v60', 18000, 1000, 300, 3, 40]]);
  assert.deepEqual([...mdf.seturi], [['p6', 'MDF']]);
  assert.deepEqual(fag.freze.map((f) => [f.id, f.turatie, f.avans, f.plonjare, f.pas, f.pasLateral]), [['p6', 16000, 1200, 250, 2, 35], ['v60', 18000, 1000, 300, 3, 40]]);
  assert.deepEqual([...fag.seturi], [['p6', 'Fag']]);
  for (const e of [null, 'Placaj 18']) {
    assert.deepEqual(pe(e).freze, [PLATA, V60]);
    assert.equal(pe(e).seturi.size, 0);
  }
  // O singură socoteală pe etichetă: aceeași etichetă, același obiect (listele ferestrei se refolosesc).
  assert.equal(pe('MDF alb 18'), mdf);
  assert.notEqual(pe('Fag aburit 20'), mdf);
});

test('pe o singură etichetă, biblioteca e chiar cea de dinainte: aceleași freze și aceleași seturi, deci același program', () => {
  for (const e of [null, 'MDF alb 18', 'fag', 'Placaj 18', 'MDF Fag']) {
    const inainte = [PLATA, V60].map((f) => valoriPeMaterial(f, e));
    const acum = bibliotecaPeMaterial([PLATA, V60])(e);
    assert.deepEqual(acum.freze, inainte.map((r) => r.freza), e ?? 'null');
    assert.deepEqual([...acum.seturi], inainte.flatMap((r, i) => (r.set !== null ? [[[PLATA, V60][i]!.id, r.set]] : [])), e ?? 'null');
  }
});

test('„Pe toate (N)” compară fiecare rând cu biblioteca materialului foii lui', () => {
  const pM = oferita(orig(MDF)), pF = oferita(orig(FAG));
  // Rândul `a` e pe MDF, rândul `b` pe fag, fiecare cu copia materialului lui: la zi amândouă.
  const param = { a: rand({ origineScula: orig(MDF) }), b: rand({ origineScula: orig(FAG) }) };
  const peFoaie = (k: string): readonly FrezaOferita[] => (k === 'a' ? [pM] : [pF]);
  assert.equal(cuAceeasiFreza(param, peFoaie, 'p6'), 0);
  // Cu biblioteca foii active (MDF) pe amândouă, cum făcea fereastra înainte, rândul de pe fag ar părea schimbat.
  assert.equal(cuAceeasiFreza(param, () => [pM], 'p6'), 1);
  // Setul „Fag” schimbat în bibliotecă: doar rândul de pe fag.
  const pF2 = oferita(orig({ ...FAG, avans: 1400 }, 3));
  assert.equal(cuAceeasiFreza(param, (k) => (k === 'a' ? [pM] : [pF2]), 'p6'), 1);
  // Biblioteca necitită: nimic de numărat.
  assert.equal(cuAceeasiFreza(param, () => null, 'p6'), 0);
});

test('„Ia valorile noi” pe toate: fiecare rând ia valorile materialului lui; T-ul și pașii rămân', () => {
  const vechi = orig(LUCRU, 1);
  const param = {
    a: rand({ origineScula: vechi, numarScula: '4', pas: '1.2' }),
    b: rand({ origineScula: vechi, numarScula: '5', pas: '0.9' }),
    c: rand({ origineScula: vechi }),
  };
  const pM = oferita(orig(MDF, 3)), pF = oferita(orig(FAG, 3));
  const peFoaie = (k: string): readonly FrezaOferita[] => (k === 'b' ? [pF] : [pM]);
  // S-a apăsat pe rândul `a` (MDF): freza arătată acolo e a MDF-ului.
  const nou = cuValorileNoiPeToate(param, new Set(['a', 'b']), pM, peFoaie);
  assert.deepEqual(nou.a?.origineScula, orig(MDF, 3));
  assert.deepEqual(nou.b?.origineScula, orig(FAG, 3));
  assert.deepEqual([nou.a?.numarScula, nou.a?.pas, nou.b?.numarScula, nou.b?.pas], ['4', '1.2', '5', '0.9']);
  // Un rând nevăzut (alt fel de foi) rămâne cum era.
  assert.equal(nou.c, param.c);
  // Biblioteca rândului fără freza aceea (necitită): freza arătată.
  assert.deepEqual(cuValorileNoiPeToate(param, new Set(['b']), pM, () => null).b?.origineScula, orig(MDF, 3));
});

const fin: FinisareExport = {
  cheie: 'p/f', fel: 'finisare', descriere: 'Relief', perechi: [],
  scula: { numar: 1, diametru: 6, forma: 'plata' }, pasLateral: 0.6, unghi: 0, aliniat: true, margine: 'perete', adancime: 18, pas: 3,
};

test('pe rândurile reliefului, la fel: „Pe toate (N)” și valorile noi după materialul foii fiecărui rând', () => {
  const ro = (x: number): string => String(x);
  const r = randRelief(fin, ro);
  const randuri: Record<string, RandRelief> = { a: { ...r, origineScula: orig(MDF) }, b: { ...r, origineScula: orig(FAG) } };
  const pM = oferita(orig(MDF)), pF = oferita(orig(FAG));
  const peFoaie = (k: string): readonly FrezaOferita[] => (k === 'a' ? [pM] : [pF]);
  assert.equal(reliefCuAceeasiFreza(randuri, peFoaie, 'p6'), 0);
  assert.equal(reliefCuAceeasiFreza(randuri, () => [pM], 'p6'), 1);
  const pM3 = oferita(orig(MDF, 3)), pF3 = oferita(orig(FAG, 3));
  const nou = cuValorileNoiPeToateRelief(randuri, new Set(['a', 'b']), pM3, (k) => (k === 'a' ? [pM3] : [pF3]), ro);
  assert.deepEqual(nou.a?.origineScula, orig(MDF, 3));
  assert.deepEqual(nou.b?.origineScula, orig(FAG, 3));
});
