/**
 * „Pune-o înapoi în bibliotecă” pentru o freză profilată (ADR 0304 §5, felia 16.A↑f-6), pe hârtie:
 *
 * - **copia de pe rând** (`copieDeReadus`): pe un profil cu origine, copia ține silueta proiectului, punct cu punct;
 * - **freza din copie** (`frezaDinCopie`): felul „Desenată” (ADR 0304 §5, f-5), cu silueta ținută (`puncteDesenate`: rotunjită
 *   la `PAS_PUNCT`, cu punctele strânse peste r scoase) și diametrul copiei; trece de judecata bibliotecii;
 * - **aceeași siluetă** (`formeEgale`, `siluetaTinuta`): două profiluri sunt aceeași freză când silueta lor ținută e aceeași,
 *   deci copia și freza pusă înapoi nu fac două freze pe T și nota spune „la zi”; un profil mutat cu 0,001 mm rămâne altul;
 * - **rândurile după** (`cuFrezaPusaInapoi`, `cuValorileNoi`): locul apăsat și cele cu aceeași copie iau originea, dar își țin
 *   punctele de până acum, deci Exportă scrie aceeași siluetă și programul nu se schimbă, octet cu octet;
 * - **paza** (`siluetaTinuta` din interfață = `puncteDesenate` din model): pe toate profilurile catalogului și pe siluete
 *   strânse anume, cu puncte care se adună la rotunjire.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  copieDeReadus, cuFrezaPusaInapoi, cuValorileNoi, diferenteFreza, formeEgale, locuriFreze, numarPentruRand, siluetaTinuta,
  stareOrigine, type FrezaOferita, type FormaRand, type OrigineFreza, type Rand,
} from '../../src/ui/exportRand.ts';
import {
  cuFrezaReadusa, frezaDinCopie, problemeFreza, puncteDesenate, sculaDinFreza, PAS_PUNCT, type Freza, type FrezaSalvata,
} from '../../src/model/freza.ts';
import { puncteProfil } from '../../src/model/profilFreza.ts';
import { CATALOG_FREZE } from '../../src/model/catalogFreze.ts';
import { operatieDinDialog } from '../../src/app/valoriOperatii.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { posteaza } from '../../src/post/post.ts';
import { GRBL_11 } from '../../src/post/contracte/grbl11.ts';
import type { Operatie } from '../../src/model/document.ts';
import { textProgram } from '../../src/post/octeti.ts';

const PLATA6: Freza = { nume: 'Plată Ø6', fel: 'plata', diametru: 6, tais: 22, taisuri: 2, numar: 2, turatie: 18000, avans: 1000, plonjare: 300, pas: 3, pasLateral: 40 };
const ROT3: Freza = { ...PLATA6, nume: 'Rotunjire R3', fel: 'rotunjire', diametru: 12, raza: 3, tais: undefined };
const PR3 = puncteProfil(ROT3)!;
const O3: OrigineFreza = { nume: 'Rotunjire R3', biblioteca: { id: 'r3', rev: 2 }, regim: { turatie: 18000, avans: 1000, plonjare: 300 } };

/** Un rând de canelură (profil pe linie), cu freza profilată R3 Ø12 din bibliotecă, peste care se pun valorile date. */
function rand(p: Partial<Rand> = {}): Rand {
  return {
    numarScula: '4', diametruScula: '12', origineScula: O3, regimMana: { turatie: '', avans: '', plonjare: '' }, formaScula: 'profil', profil: PR3,
    unghiV: '60', varfV: '0', razaColt: '1', directie: '', latura: 'pe-linie',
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

/** Freza pusă înapoi din copia rândului `r`, ca o oferă aplicația ferestrei (id-ul originii, versiunea peste a copiei). */
function pusaInapoi(r: Rand, nume = 'Rotunjire R3'): { readonly salvata: FrezaSalvata; readonly oferita: FrezaOferita } {
  const copie = copieDeReadus(r, 'scula');
  if (!copie) assert.fail('copia lipsește');
  const rez = cuFrezaReadusa([], copie.id, copie.rev + 1, frezaDinCopie(copie), 5_000);
  if (!rez.ok) assert.fail(JSON.stringify(rez.probleme));
  const s = rez.freza;
  const scula = sculaDinFreza(s);
  return {
    salvata: s,
    oferita: {
      id: s.id, nume: s.nume, pas: s.pas, pasLateral: s.pasLateral,
      scula: { numar: scula.numar, diametru: scula.diametru, ...(scula.forma?.tip === 'profil' ? { forma: scula.forma } : {}), origine: { nume, biblioteca: { id: s.id, rev: s.rev }, regim: { turatie: s.turatie, avans: s.avans, plonjare: s.plonjare } } },
    },
  };
}

test('copia de pe rând ține silueta proiectului, punct cu punct', () => {
  const c = copieDeReadus(rand(), 'scula');
  assert.deepEqual(c, {
    id: 'r3', rev: 2, nume: 'Rotunjire R3', numar: 4, diametru: 12, forma: { tip: 'profil', puncte: PR3 }, regim: O3.regim, pas: 1, pasLateral: null,
  });
  // Fără origine, tot nimic.
  assert.equal(copieDeReadus(rand({ origineScula: null }), 'scula'), null);
});

test('freza din copie: „Desenată”, cu silueta ținută (rotunjită la 0,0001 mm) și diametrul copiei; trece de judecată', () => {
  const c = copieDeReadus(rand(), 'scula')!;
  const f = frezaDinCopie(c);
  assert.equal(f.fel, 'desenata');
  assert.equal(f.diametru, 12);
  assert.deepEqual(f.puncte, puncteDesenate({ fel: 'desenata', diametru: 12, puncte: PR3 }));
  assert.deepEqual(problemeFreza(f), {});
  assert.equal(f.nume, 'Rotunjire R3');
  assert.deepEqual([f.numar, f.turatie, f.avans, f.plonjare, f.pas], [4, 18000, 1000, 300, 1]);
  // Unghiul, vârful și raza nu sunt ale unei siluete desenate.
  assert.equal(f.unghi, undefined);
  assert.equal(f.raza, undefined);
  // Fiecare punct al siluetei ținute stă la cel mult o jumătate de pas de copie (afară de capăt, exact Ø / 2).
  const P = f.puncte!;
  assert.equal(P.length, PR3.length);
  for (let i = 0; i < P.length; i++) {
    assert.ok(Math.abs(P[i]![0] - PR3[i]![0]) <= PAS_PUNCT / 2 + 1e-12, `r la ${i}`);
    assert.ok(Math.abs(P[i]![1] - PR3[i]![1]) <= PAS_PUNCT / 2 + 1e-12, `h la ${i}`);
  }
  assert.equal(P[P.length - 1]![0], 6);
});

test('aceeași siluetă: copia și freza pusă înapoi sunt aceeași freză; un profil mutat cu 0,001 mm rămâne altul', () => {
  const { oferita } = pusaInapoi(rand());
  const F3: FormaRand = { tip: 'profil', puncte: PR3 };
  const forma = oferita.scula.forma!;
  // Punctele diferă (rotunjite), dar silueta ținută e aceeași.
  assert.notDeepEqual(forma, F3);
  assert.equal(formeEgale(F3, forma), true);
  assert.equal(formeEgale(forma, F3), true);
  // Martorul: un punct al siluetei mutat cu 0,001 mm (de zece ori pasul) e altă freză; la fel un punct în plus.
  const mutat: FormaRand = { tip: 'profil', puncte: PR3.map(([r, h], i) => [r, i === 5 ? h + 0.001 : h]) };
  assert.equal(formeEgale(F3, mutat), false);
  const maiMulte: FormaRand = { tip: 'profil', puncte: [[0, 0], [1, 0.5], [6, 3]] };
  assert.equal(formeEgale(maiMulte, { tip: 'profil', puncte: [[0, 0], [6, 3]] }), false);
  // Numărul T: copia de pe un rând și freza pusă înapoi pe altul stau pe același T.
  assert.equal(numarPentruRand([{ numar: 4, diametru: 12, forma: F3, turatie: 18000 }], { numar: 4, diametru: 12, forma, turatie: 18000 }), 4);
  assert.equal(numarPentruRand([{ numar: 4, diametru: 12, forma: mutat }], { numar: 4, diametru: 12, forma: F3 }), 1);
});

test('rândurile după: locul apăsat și cele cu aceeași copie iau originea, cu punctele de până acum; nota spune „la zi”', () => {
  const r = rand(), alt = rand({ numarScula: '7' });
  const { oferita } = pusaInapoi(r, 'Rotunjire R3 (2)');
  const dupa = cuFrezaPusaInapoi({ a: r, b: alt }, 'a', 'scula', oferita);
  for (const k of ['a', 'b'] as const) {
    const p = dupa[k]!;
    assert.equal(p.origineScula?.nume, 'Rotunjire R3 (2)', k);
    assert.deepEqual(p.origineScula?.biblioteca, { id: 'r3', rev: 3 }, k);
    assert.equal(p.profil, PR3, `${k}: aceleași puncte (același obiect)`);
    assert.equal(p.formaScula, 'profil');
    assert.equal(p.diametruScula, '12');
    const loc = locuriFreze(p)[0]!;
    assert.deepEqual(diferenteFreza(loc, oferita), []);
    assert.deepEqual(stareOrigine(loc, [oferita]), { fel: 'la-zi' });
  }
  // „Ia valorile noi” cu o siluetă schimbată în bibliotecă pune punctele noi (nu e aceeași siluetă).
  const PR4 = puncteProfil({ ...ROT3, raza: 4 })!;
  const alta: FrezaOferita = { ...oferita, scula: { ...oferita.scula, forma: { tip: 'profil', puncte: PR4 } } };
  assert.equal(cuValorileNoi(r, 'scula', alta).profil, PR4);
  // Cu aceeași siluetă ținută, punctele rândului rămân.
  assert.equal(cuValorileNoi(r, 'scula', oferita).profil, undefined);
});

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

test('Exportă scrie aceeași siluetă după punerea înapoi: programul, octet cu octet', () => {
  const op: Operatie = {
    id: 'o', tip: 'profil', noduri: ['e'], latura: 'pe-linie', sens: 'urcare', adancime: 2, pas: 1, urechi: null, rampa: null, intrari: null, colturi: null,
    scula: { numar: 4, nume: 'Rotunjire R3', diametru: 12, forma: { tip: 'profil', puncte: PR3.map(([a, b]): [number, number] => [a, b]) }, biblioteca: { id: 'r3', rev: 2 }, regim: O3.regim! },
  } as Operatie;
  const r = rand();
  const { oferita } = pusaInapoi(r);
  const p = cuFrezaPusaInapoi({ a: r }, 'a', 'scula', oferita)['a']!;
  const forma = p.formaScula === 'profil' && p.profil ? { tip: 'profil' as const, puncte: p.profil } : undefined;
  const scris = operatieDinDialog(op, undefined, { numar: 4, diametru: 12, ...(forma ? { forma } : {}), origine: p.origineScula });
  assert.deepEqual(scris.scula.forma, op.scula.forma);
  assert.deepEqual(scris.scula.biblioteca, { id: 'r3', rev: 3 });
  const program = (o: Operatie): string => {
    const doc = {
      schema: 33, rev: 0,
      piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'e', forma: { tip: 'dreptunghi', latime: 60, inaltime: 40, razaColt: 0 }, matrice: { ...I, e: 20, f: 20 } }] }, operatii: [o] }],
      foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 80, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
    };
    const d = incarca(doc);
    if (!d.ok) assert.fail(d.motiv);
    const pr = programDinDocument(d.doc, REGIM_IMPLICIT);
    if (!pr.ok) assert.fail(pr.motiv);
    const t = posteaza(pr.program, { foaie: { latime: 100, inaltime: 80, grosime: 18 }, origine: 'stanga-jos', z0: 'sus' }, GRBL_11, { asteptareAx: 3 });
    if (!t.ok) assert.fail('postul a refuzat');
    return textProgram(t);
  };
  assert.equal(program(scris), program(op));
});

test('paza: silueta ținută din interfață e a modelului, pe toate profilurile catalogului și pe siluete strânse anume', () => {
  let n = 0;
  for (const c of CATALOG_FREZE) {
    const P = puncteProfil(c);
    if (!P) continue;
    n++;
    assert.deepEqual(siluetaTinuta(P), puncteDesenate({ fel: 'desenata', diametru: c.diametru, puncte: P }), c.id);
    // Și fiecare profil al catalogului se pune înapoi: freza trece de judecată și e aceeași siluetă cu copia.
    const f = frezaDinCopie({ nume: 'x', numar: 1, diametru: c.diametru, forma: { tip: 'profil', puncte: P }, pas: 1, pasLateral: null });
    assert.deepEqual(problemeFreza(f), {}, c.id);
    assert.equal(formeEgale({ tip: 'profil', puncte: P }, sculaDinFreza(f).forma as FormaRand), true, c.id);
  }
  assert.equal(n, CATALOG_FREZE.filter((c) => ['rotunjire', 'ogee', 'ogee-roman', 'panou'].includes(c.fel)).length);
  assert.ok(n >= 30, `profiluri în catalog: ${n}`);
  // Puncte care se adună la rotunjire (r la mai puțin de un pas) și un h care scade (ținut la cel de dinainte).
  const stranse: Array<[number, number]>[] = [
    [[0, 0], [1.00001, 0.2], [1.00004, 0.3], [2, 0.29999], [3, 1]],
    [[0, 0], [1, 0.5], [2, 0.3], [3, 1]],
    [[0, 0], [0.00003, 0.00002], [2.5, 1.23456789], [2.50004, 1.2345], [4, 2]],
    [[0, 0], [5.99996, 0.5], [6, 0.7]],
  ];
  for (const P of stranse) assert.deepEqual(siluetaTinuta(P), puncteDesenate({ fel: 'desenata', diametru: P[P.length - 1]![0] * 2, puncte: P }), JSON.stringify(P));
});
