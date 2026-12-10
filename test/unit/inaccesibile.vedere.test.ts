/**
 * Zonele inaccesibile în vederea 3D (ADR 0393 §4, felia 21.B↑c), partea pură: masca texturii (prioritatea ascuns, îngust,
 * nejudecat; blocurile texturii reduse; pragurile pe foaie), numerele de pe bandă și frezele finisărilor modelului.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document, FormaModel } from '../../src/model/document.ts';
import {
  cheieDeJudecat, frezeInaccesibil, insumeazaInaccesibil, MASCA, mascaInaccesibil, modeleDeJudecat, numereInaccesibil, partiBanda, type NumereInaccesibil,
  type RestLucru,
} from '../../src/app/inaccesibileCalcul.ts';
import { NEJUDECAT } from '../../src/model3d/ascunse.ts';
import { cheieCampModel } from '../../src/model/finisare.ts';

// Câmpul de 4 × 2 celule (rândul j = 0 întâi): aerul și restul pe aceeași grilă (q = 1).
const AER = Float32Array.from([0.1, NaN, NEJUDECAT, 0, 0, 0, 0.01, NaN]);
const REST: RestLucru = { v: Float32Array.from([0, 0.2, 0, 0.3, 0, 0, 0, 0]), nx: 4, ny: 2, q: 1 };

test('masca: pe fiecare celulă, ascuns peste îngust peste nejudecat; în blocul texturii, la fel', () => {
  const unu = mascaInaccesibil(4, 2, 1, AER, REST);
  assert.deepEqual([...unu], [MASCA.ascuns, MASCA.ingust, MASCA.nejudecat, MASCA.ingust, 0, 0, 0, 0]);
  // Textura redusă cu k = 2: blocul (0, 0) are o celulă ascunsă, blocul (1, 0) una îngustă și una nejudecată.
  assert.deepEqual([...mascaInaccesibil(4, 2, 2, AER, REST)], [MASCA.ascuns, MASCA.ingust]);
  // Fără rest (nicio finisare), îngustul dispare; fără aer, doar îngustul.
  assert.deepEqual([...mascaInaccesibil(4, 2, 2, AER, null)], [MASCA.ascuns, MASCA.nejudecat]);
  assert.deepEqual([...mascaInaccesibil(4, 2, 1, null, REST)], [0, MASCA.ingust, 0, MASCA.ingust, 0, 0, 0, 0]);
});

test('masca: pragurile sunt pe foaie (împărțite la scara elementului); restul vine din grila de lucru (q)', () => {
  // La s = 2, aerul de 0,03 (0,06 pe foaie) trece de prag; la s = 1, nu.
  const aer = Float32Array.from([0.03, 0, 0, 0]);
  assert.equal(mascaInaccesibil(2, 2, 1, aer, null, 1)[0], 0);
  assert.equal(mascaInaccesibil(2, 2, 1, aer, null, 2)[0], MASCA.ascuns);
  // Grila de lucru cu q = 2: o singură celulă (0, 0) acoperă tot câmpul de 2 × 2.
  const rest: RestLucru = { v: Float32Array.from([0.04]), nx: 1, ny: 1, q: 2 };
  assert.deepEqual([...mascaInaccesibil(2, 2, 1, null, rest, 1)], [0, 0, 0, 0]);
  assert.deepEqual([...mascaInaccesibil(2, 2, 1, null, rest, 2)], [MASCA.ingust, MASCA.ingust, MASCA.ingust, MASCA.ingust]);
});

test('numerele: aria ascunsă, volumul, aria îngustă și cea nejudecată, pe foaie (celula c, scara s)', () => {
  const n = numereInaccesibil(4, 2, 0.5, AER, REST);
  assert.equal(n.ariaAscunsa, 0.25);
  assert.ok(Math.abs(n.volumAscuns - 0.1 * 0.25) < 1e-9);
  assert.equal(n.ariaIngusta, 0.5);
  assert.equal(n.ariaNejudecata, 0.25);
  const s2 = numereInaccesibil(4, 2, 0.5, AER, REST, 2);
  assert.equal(s2.ariaAscunsa, 1, 'celula de 1 mm pe foaie');
  assert.ok(Math.abs(s2.volumAscuns - 0.1 * 1 * 2) < 1e-7);
});

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const MODEL = {
  tip: 'model', retea: 'a'.repeat(64), fisier: 'ciuperca.stl', triunghiuri: 24,
  cutie: { min: [0, 0, 0], max: [10, 10, 10] }, asezare: {}, celula: 0.5, marime: [10, 10, 10],
};
const op = (id: string, tip: string, noduri: string[], scula: Record<string, unknown>): Record<string, unknown> => ({
  id, tip, noduri, scula: { nume: id, ...scula }, latura: 'pe-linie', sens: 'urcare', adancime: 10, pas: 3, pasLateral: 0.5,
  ...(tip === 'finisare' ? { finisare: { unghi: 0 } } : { degrosare: { adaos: 0.5, unghi: 0 } }), urechi: null, rampa: null, intrari: null, colturi: null,
});

function doc(): Document {
  const d = {
    schema: 43, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma: MODEL, matrice: { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 } }] },
      operatii: [
        op('f1', 'finisare', ['m'], { numar: 2, diametru: 6, forma: { tip: 'bila' } }),
        op('f2', 'finisare', ['m'], { numar: 2, diametru: 6, forma: { tip: 'bila' } }),
        op('f3', 'finisare', ['m'], { numar: 4, diametru: 8, forma: { tip: 'toroidala', raza: 2 } }),
        op('d1', 'degrosare', ['m'], { numar: 1, diametru: 10 }),
      ],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 30 }, instante: [{ id: 'i', piesa: 'p', x: 20, y: 40, rotire: 0 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

test('frezele: ale finisărilor modelului, fiecare o dată, în mm ai modelului (raza / s); degroșarea nu', () => {
  const r = frezeInaccesibil(doc(), 'p', 'm', 2);
  assert.deepEqual(r.freze, [{ fel: 'bila', raza: 1.5 }, { fel: 'toroidala', raza: 2, colt: 1 }]);
  assert.deepEqual(r.vazute, [{ numar: 2, diametru: 6, forma: 'bila' }, { numar: 4, diametru: 8, forma: 'toroidala' }]);
  assert.deepEqual(frezeInaccesibil(doc(), 'p', 'alt', 2), { freze: [], vazute: [] });
  assert.deepEqual(frezeInaccesibil(doc(), 'q', 'm', 2), { freze: [], vazute: [] });
});

// Felia 21.B↑c-2 (recenzia 48058245978): modelele de judecat, cu de câte ori e pus fiecare pe foaie, cheia lor (care ține și
// numărul T al frezei) și numerele însumate pe instanțe.
const loc = (slot: string, s = 2): { readonly slot: string; readonly fel: 'model'; readonly piesa: string; readonly nod: string; readonly forma: FormaModel; readonly s: number } => ({
  slot, fel: 'model', piesa: slot.split('/')[0]!, nod: slot.split('/')[1]!, forma: MODEL as unknown as FormaModel, s,
});

test('modelele de judecat: fiecare loc o dată, cu de câte ori e pus pe foaie; un relief fără finisare, deloc', () => {
  const r = modeleDeJudecat(doc(), [loc('p/m'), { ...loc('p/x'), fel: 'relief' as const }, loc('p/m')]);
  assert.equal(r.length, 1);
  assert.equal(r[0]!.ori, 2, 'piesa pusă de două ori');
  assert.deepEqual(r[0]!.freze, [{ fel: 'bila', raza: 1.5 }, { fel: 'toroidala', raza: 2, colt: 1 }]);
});

test('cheia modelelor de judecat se schimbă cu numărul T al frezei și cu numărul instanțelor, nu doar cu forma și raza', () => {
  const unu = modeleDeJudecat(doc(), [loc('p/m')]), doi = modeleDeJudecat(doc(), [loc('p/m'), loc('p/m')]);
  const altT = unu.map((x) => ({ ...x, vazute: x.vazute.map((f) => ({ ...f, numar: f.numar + 3 })) }));
  assert.notEqual(cheieDeJudecat(unu), cheieDeJudecat(altT));
  assert.notEqual(cheieDeJudecat(unu), cheieDeJudecat(doi));
  assert.equal(cheieDeJudecat(unu), cheieDeJudecat(modeleDeJudecat(doc(), [loc('p/m')])));
});

test('numerele însumate: fiecare model de câte ori e pus; frezele o dată; pasul, cel mai mare', () => {
  const n = (a: number): NumereInaccesibil => ({ ariaAscunsa: a, volumAscuns: 10 * a, ariaIngusta: a / 2, ariaNejudecata: 1 });
  const bila = { numar: 2, diametru: 6, forma: 'bila' as const }, plata = { numar: 1, diametru: 3, forma: 'plata' as const };
  const s = insumeazaInaccesibil([
    { numere: n(4), ori: 2, vazute: [bila], pas: 1 },
    { numere: n(1), ori: 1, vazute: [bila, plata], pas: 0.5 },
    { numere: n(3), ori: 3, vazute: [], pas: null },
  ]);
  assert.deepEqual(s.numere, { ariaAscunsa: 4 * 2 + 1 + 9, volumAscuns: 80 + 10 + 90, ariaIngusta: 4 + 0.5 + 4.5, ariaNejudecata: 2 + 1 + 3 });
  // Pasul spus e cel mai mare (al primului model), nu al ultimului cu rest.
  assert.deepEqual(s.vazute, [bila, plata]);
  assert.equal(s.pas, 1);
  assert.deepEqual(insumeazaInaccesibil([]), { numere: { ariaAscunsa: 0, volumAscuns: 0, ariaIngusta: 0, ariaNejudecata: 0 }, vazute: [], pas: null });
});

// Banda (felia 21.B↑e-2, recenzia lui 21.B↑d): spune doar ce s-a judecat. Un relief n-are ascuns, deci fără „Nimic ascuns de
// sus”; ce lipsește din browser se spune pe nume (straturile unui relief, rețeaua unui model), nu ca rețeaua unui model.
const ZERO: NumereInaccesibil = { ariaAscunsa: 0, volumAscuns: 0, ariaIngusta: 0, ariaNejudecata: 0 };
const BILA = { numar: 2, diametru: 6, forma: 'bila' as const };
const banda = (b: Partial<Parameters<typeof partiBanda>[0]>): string[] =>
  partiBanda({ numere: ZERO, vazute: [], pas: null, ascuns: false, lipsaRetea: false, lipsaRelief: false, ...b }).map((p) => p.fel);

test('banda: un relief cu straturile lipsă spune doar că lipsesc, fără ascuns și fără rețea', () => {
  assert.deepEqual(banda({ lipsaRelief: true }), ['lipsa-relief']);
  assert.deepEqual(banda({ lipsaRetea: true }), ['lipsa-retea']);
  assert.deepEqual(banda({ lipsaRelief: true, lipsaRetea: true }), ['lipsa-retea', 'lipsa-relief']);
});

test('banda: pe un relief judecat, doar prea îngustul (cu pasul); pe un model, și ascunsul', () => {
  const ingust = { ...ZERO, ariaIngusta: 60 };
  assert.deepEqual(banda({ numere: ingust, vazute: [BILA], pas: 1 }), ['ingust', 'pas']);
  assert.deepEqual(banda({ vazute: [BILA], pas: 1 }), ['ingust-nimic', 'pas']);
  assert.deepEqual(banda({ numere: ingust, vazute: [BILA], pas: 1, ascuns: true }), ['ascuns-nimic', 'ingust', 'pas']);
  // Un model fără finisare: ascunsul, iar „doar ascunsul” doar cât ascunsul chiar s-a citit.
  assert.deepEqual(banda({ ascuns: true }), ['ascuns-nimic', 'fara-finisare']);
  assert.deepEqual(banda({ numere: { ...ZERO, ariaAscunsa: 12, volumAscuns: 3400 }, ascuns: true }), ['ascuns', 'fara-finisare']);
  // Un model cu rețeaua lipsă și cu finisare: prea îngustul, fără „Nimic ascuns de sus”.
  assert.deepEqual(banda({ vazute: [BILA], pas: 1, lipsaRetea: true }), ['ingust-nimic', 'pas', 'lipsa-retea']);
  // Un model și un relief lipsă: ascunsul modelului, apoi lipsa.
  assert.deepEqual(banda({ ascuns: true, vazute: [BILA], pas: 1, numere: { ...ZERO, ariaNejudecata: 3 }, lipsaRelief: true }),
    ['ascuns-nimic', 'ingust-nimic', 'pas', 'nejudecat', 'lipsa-relief']);
  const p = partiBanda({ numere: { ariaAscunsa: 12, volumAscuns: 3400, ariaIngusta: 60, ariaNejudecata: 3 }, vazute: [BILA], pas: 0.5, ascuns: true, lipsaRetea: false, lipsaRelief: false });
  assert.deepEqual(p, [
    { fel: 'ascuns', aria: 12, volum: 3400 }, { fel: 'ingust', aria: 60 }, { fel: 'pas', pas: 0.5 }, { fel: 'nejudecat', aria: 3 },
  ]);
});

test('pe o felie (felia 21.C↑c-4): cheia locului ține fereastra feliei; fără felie, cheia câmpului, ca înainte', () => {
  const fara = modeleDeJudecat(doc(), [loc('p/m')])[0]!;
  assert.equal(fara.cheie, cheieCampModel(MODEL as unknown as FormaModel));
  const cu = (jos: number, sus: number): string => modeleDeJudecat(doc(), [{ ...loc('p/m'), forma: { ...MODEL, felie: { jos, sus } } as unknown as FormaModel }])[0]!.cheie;
  const a = cu(0, 6), b = cu(6, 12);
  assert.notEqual(a, fara.cheie);
  assert.notEqual(a, b);
  assert.equal(a, cu(0, 6));
  assert.notEqual(cheieDeJudecat([fara]), cheieDeJudecat([{ ...fara, cheie: a }]));
});
