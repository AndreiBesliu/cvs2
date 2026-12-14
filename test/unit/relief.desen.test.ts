/**
 * Reliefurile pe planșă (ADR 0310 §7, felia 18.1↑a), partea pură: locul imaginii umbrite din matricea elementului (centrul,
 * mărimea, rotirea, oglindirea), reliefurile foii cu instanța lor, cheia desenului (aceleași straturi, aceeași imagine),
 * imaginile pentru pânză și plafonul desenelor ținute. Pe hârtie: un relief de 40 × 20 mm.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asezareRelief, cheieDesen, desenePeCheie, desenPentru, imaginiReliefuri, planZeroRelief, pragFinisare, reliefuriFoaie } from '../../src/app/reliefDesen.ts';
import { cerereAnaliza, cerereDesen, cuPlafon } from '../../src/app/reliefDesenCalcul.ts';
import { VERSIUNE_SCHEMA, type Document, type FormaRelief, type Matrice } from '../../src/model/document.ts';

const H = 'a'.repeat(64);
const F: FormaRelief = { tip: 'relief', nx: 400, ny: 200, celula: 0.1, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: H }] };
const I: Matrice = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const aproape = (x: number, v: number): void => { assert.ok(Math.abs(x - v) < 1e-9, `${x} ≠ ${v}`); };

test('așezarea: fără transformare, centrul dreptunghiului; mutat; rotit cu 90°; scalat uniform', () => {
  assert.deepEqual(asezareRelief(F, I), { x: 20, y: 10, latime: 40, inaltime: 20, rotire: 0, oglindita: false });
  assert.deepEqual(asezareRelief(F, { ...I, e: 100, f: 50 }), { x: 120, y: 60, latime: 40, inaltime: 20, rotire: 0, oglindita: false });
  // Rotit cu 90° în jurul originii: colțul (40, 20) ajunge în (−20, 40); centrul (20, 10) în (−10, 20).
  const r = asezareRelief(F, { a: 0, b: 1, c: -1, d: 0, e: 0, f: 0 });
  aproape(r.x, -10); aproape(r.y, 20); aproape(r.rotire, 90);
  assert.equal(r.latime, 40);
  assert.equal(r.oglindita, false);
  const s = asezareRelief(F, { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 });
  assert.deepEqual([s.x, s.y, s.latime, s.inaltime], [40, 20, 80, 40]);
});

test('așezarea: oglindit pe X (determinantul negativ), fără rotire; oglindit pe Y = oglindit pe X rotit cu 180°', () => {
  // x → −x: centrul (−20, 10); imaginea oglindită pe orizontala ei, nerotită.
  const x = asezareRelief(F, { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 });
  aproape(x.x, -20); aproape(x.y, 10); aproape(x.rotire, 0);
  assert.equal(x.oglindita, true);
  const y = asezareRelief(F, { a: 1, b: 0, c: 0, d: -1, e: 0, f: 0 });
  aproape(y.x, 20); aproape(y.y, -10); aproape(Math.abs(y.rotire), 180);
  assert.equal(y.oglindita, true);
});

test('reliefurile foii: fiecare instanță, cu matricea ei; cheia desenului ține doar grila și straturile', () => {
  const doc: Document = {
    schema: VERSIUNE_SCHEMA, rev: 1,
    piese: [{
      id: 'p1', nume: 'p', operatii: [],
      radacina: { tip: 'grup', id: 'g', matrice: I, copii: [
        { tip: 'element', id: 'r1', matrice: I, forma: F },
        { tip: 'element', id: 'c1', matrice: I, forma: { tip: 'dreptunghi', latime: 5, inaltime: 5, razaColt: 0 } },
      ] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 600, inaltime: 400, grosime: 18 }, instante: [
      { id: 'i1', piesa: 'p1', x: 100, y: 100, rotire: 0 },
      { id: 'i2', piesa: 'p1', x: 300, y: 100, rotire: 0 },
    ] }],
  };
  const r = reliefuriFoaie(doc, 0);
  assert.deepEqual(r.map((x) => [x.id, x.x, x.y]), [['i1/r1', 120, 110], ['i2/r1', 320, 110]]);
  assert.equal(r[0]?.cheie, r[1]?.cheie);
  assert.equal(cheieDesen(F), cheieDesen({ ...F, straturi: [{ ...F.straturi[0]!, nume: 'alt nume', id: 's9' }] }), 'numele și id-ul stratului nu schimbă desenul');
  assert.notEqual(cheieDesen(F), cheieDesen({ ...F, straturi: [{ ...F.straturi[0]!, vizibil: false }] }));
  assert.notEqual(cheieDesen(F), cheieDesen({ ...F, celula: 0.2 }));
  // O felie (ADR 0394 §4, felia 21.C↑c-3) se desenează pe fereastra ei: altă felie, alt desen.
  assert.notEqual(cheieDesen(F), cheieDesen({ ...F, felie: { jos: 0, sus: 2 } }));
  assert.notEqual(cheieDesen({ ...F, felie: { jos: 0, sus: 2 } }), cheieDesen({ ...F, felie: { jos: 2, sus: 4 } }));
  assert.deepEqual(reliefuriFoaie({ ...doc, piese: [{ ...doc.piese[0]!, radacina: { tip: 'grup', id: 'g', matrice: I, copii: [] } }] }, 0), []);
});

test('imaginile pentru pânză: pixelii desenului, ori doar locul (fără octeți); se mută cu selecția; oglindirea dusă mai departe', () => {
  const [a] = reliefuriFoaie({
    schema: VERSIUNE_SCHEMA, rev: 1,
    piese: [{ id: 'p1', operatii: [], radacina: { tip: 'element', id: 'r1', matrice: { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 }, forma: F } }],
    foi: [{ id: 'f1', stoc: { latime: 600, inaltime: 400, grosime: 18 }, instante: [{ id: 'i1', piesa: 'p1', x: 0, y: 0, rotire: 0 }] }],
  }, 0);
  assert.ok(a);
  const [fara] = imaginiReliefuri([a], new Map());
  assert.equal(fara?.octeti, null);
  assert.equal(fara?.pixeli, undefined);
  assert.equal(fara?.oglindita, true);
  assert.equal(fara?.cuSelectia, true);
  assert.equal(fara?.opacitate, 1);
  const u = { latime: 2, inaltime: 1, rgba: new Uint8ClampedArray(8) };
  const [cu] = imaginiReliefuri([a], new Map([[a.imagine, { umbrit: u, z: { min: 0, max: 1 } }]]));
  assert.equal(cu?.pixeli?.rgba, u.rgba);
  assert.equal(cu?.sursa, `relief:${a.imagine}`);
  assert.equal(imaginiReliefuri([], new Map()).length, 0);
});

test('plafonul desenelor ținute: cele mai vechi pleacă, afară de cele folosite pe foaie', () => {
  const h = new Map([['a', 1], ['b', 2], ['c', 3]]);
  assert.deepEqual([...cuPlafon(h, [['d', 4]], new Set(['d']), 3).keys()], ['b', 'c', 'd']);
  assert.deepEqual([...cuPlafon(h, [['d', 4]], new Set(['a', 'd']), 3).keys()], ['a', 'c', 'd']);
  // Toate folosite: peste plafon, dar nimic nu pleacă (altfel s-ar recalcula una pe alta).
  assert.deepEqual([...cuPlafon(h, [['d', 4]], new Set(['a', 'b', 'c', 'd']), 3).keys()], ['a', 'b', 'c', 'd']);
  // Una recalculată trece la capăt.
  assert.deepEqual([...cuPlafon(h, [['a', 9]], new Set(), 3).entries()], [['b', 2], ['c', 3], ['a', 9]]);
});

/** Un relief cu două finisări (V90 și V60) pe elementul r1 și una cu bila pe r2, pentru pragul „după freza finisării”. */
function cuFinisari(): Document {
  const fin = (id: string, noduri: string[], forma: Record<string, unknown> | undefined) => ({
    id, tip: 'finisare' as const, noduri, scula: { numar: 1, diametru: 6, ...(forma ? { forma } : {}) }, latura: 'pe-linie' as const, sens: 'urcare' as const,
    adancime: 1, pas: 1, urechi: null, rampa: null, intrari: null, colturi: null, pasLateral: 0.5, finisare: {},
  });
  return {
    schema: VERSIUNE_SCHEMA, rev: 1,
    piese: [{
      id: 'p1', operatii: [fin('o1', ['r1'], { tip: 'v', unghi: 90 }), fin('o2', ['r1'], { tip: 'v', unghi: 60 }), fin('o3', ['r2'], { tip: 'bila' })] as never,
      radacina: { tip: 'grup', id: 'g', matrice: I, copii: [
        { tip: 'element', id: 'r1', matrice: I, forma: F },
        { tip: 'element', id: 'r2', matrice: { ...I, e: 50 }, forma: F },
        { tip: 'element', id: 'r3', matrice: { ...I, e: 100 }, forma: F },
      ] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 600, inaltime: 400, grosime: 18 }, instante: [{ id: 'i1', piesa: 'p1', x: 0, y: 0, rotire: 0 }] }],
  };
}

test('planul zero al reliefului (ADR 0310 §6, pentru suprafața și volumul, ADR 0325 §7): al finisării, altfel al degroșării, al elementului', () => {
  const doc = cuFinisari(), p = doc.piese[0]!;
  // Fără plan zero scris: vârful la față (lipsă).
  assert.equal(planZeroRelief(doc, 'p1', 'r1'), undefined);
  // Finisarea lui r1 cu planul zero la 4; o degroșare a lui r2 la 7; nimic pe r3; altă piesă, nimic.
  p.operatii[0] = { ...p.operatii[0]!, finisare: { unghi: 0, planZero: 4 } } as never;
  p.operatii.push({ ...p.operatii[2]!, id: 'o4', tip: 'degrosare', noduri: ['r2'], scula: { numar: 2, diametru: 6 }, finisare: undefined,
    degrosare: { adaos: 0.5, unghi: 0, planZero: 7 } } as never);
  assert.equal(planZeroRelief(doc, 'p1', 'r1'), 4);
  // r2 are o finisare (bila, fără plan zero) și o degroșare la 7: finisarea întâi, deci lipsă.
  assert.equal(planZeroRelief(doc, 'p1', 'r2'), undefined);
  p.operatii.splice(2, 1);
  assert.equal(planZeroRelief(doc, 'p1', 'r2'), 7);
  assert.equal(planZeroRelief(doc, 'p1', 'r3'), undefined);
  assert.equal(planZeroRelief(doc, 'p9', 'r1'), undefined);
});

test('analiza pe planșă (ADR 0325 §6): harta din vedere, pragul după freza finisării (cel mai strâmt V), cheia imaginii', () => {
  const doc = cuFinisari();
  // V90 → 45°, V60 → 60°: cel mai strâmt, 45°. Bila nu are prag; un element fără finisare, nici el.
  assert.equal(pragFinisare(doc, 'p1', 'r1'), 45);
  assert.equal(pragFinisare(doc, 'p1', 'r2'), null);
  assert.equal(pragFinisare(doc, 'p1', 'r3'), null);
  assert.equal(pragFinisare(doc, 'p9', 'r1'), null);
  const umbrit = reliefuriFoaie(doc, 0), fara = reliefuriFoaie(doc, 0, { harta: 'umbrit', prag: 'freza' });
  assert.deepEqual(umbrit.map((r) => r.harta), [null, null, null]);
  assert.deepEqual(fara.map((r) => r.imagine), umbrit.map((r) => r.imagine));
  assert.deepEqual(reliefuriFoaie(doc, 0, { harta: 'inaltimi', prag: 30 }).map((r) => r.harta), [{ fel: 'inaltimi' }, { fel: 'inaltimi' }, { fel: 'inaltimi' }]);
  const pante = reliefuriFoaie(doc, 0, { harta: 'pante', prag: 'freza' });
  assert.deepEqual(pante.map((r) => r.harta), [{ fel: 'pante', prag: 45 }, { fel: 'pante', prag: null }, { fel: 'pante', prag: null }]);
  assert.deepEqual(reliefuriFoaie(doc, 0, { harta: 'pante', prag: 30 }).map((r) => r.harta), Array(3).fill({ fel: 'pante', prag: 30 }));
  assert.deepEqual(reliefuriFoaie(doc, 0, { harta: 'pante', prag: 'fara' }).map((r) => r.harta), Array(3).fill({ fel: 'pante', prag: null }));
  // Aceeași grilă și aceleași straturi: aceeași cheie a desenului; cheia imaginii ține și harta.
  assert.equal(pante[0]!.cheie, umbrit[0]!.cheie);
  assert.notEqual(pante[0]!.imagine, umbrit[0]!.imagine);
  assert.notEqual(pante[0]!.imagine, pante[1]!.imagine);
  assert.equal(pante[1]!.imagine, pante[2]!.imagine);
});

test('desenul arătat: cel cu harta lui, altfel unul al aceleiași grile (planșa nu clipește); Z-ul din panou, pe cheia desenului', () => {
  const doc = cuFinisari(), [u] = reliefuriFoaie(doc, 0), [p] = reliefuriFoaie(doc, 0, { harta: 'pante', prag: 'freza' });
  assert.ok(u && p);
  const d = (k: number) => ({ umbrit: { latime: 1, inaltime: 1, rgba: new Uint8ClampedArray([k, 0, 0, 255]) }, z: { min: 0, max: k } });
  const vechi = d(1), nou = d(2);
  // Doar umbrirea făcută: pantele o arată pe ea, cu cheia ei (pânza nu decodează nimic nou).
  assert.deepEqual(desenPentru(new Map([[u.imagine, vechi]]), p), { cheie: u.imagine, desen: vechi });
  const [im] = imaginiReliefuri([p], new Map([[u.imagine, vechi]]));
  assert.equal(im?.sursa, `relief:${u.imagine}`);
  // Cu pantele făcute, ele.
  assert.deepEqual(desenPentru(new Map([[u.imagine, vechi], [p.imagine, nou]]), p), { cheie: p.imagine, desen: nou });
  // Un desen lipsă din browser (null) nu ține loc altui relief; nimic făcut: nimic.
  assert.equal(desenPentru(new Map([['alt', vechi]]), p), undefined);
  // Z-ul din panou: pe cheia desenului, al hărții de acum întâi.
  const z = desenePeCheie(new Map([[u.imagine, vechi], [p.imagine, nou]]), [p]);
  assert.equal(z.get(p.cheie), nou);
  assert.equal(desenePeCheie(new Map([[u.imagine, vechi]]), [p]).get(p.cheie), vechi);
});

test('cererile spre worker (felia 21.C↑c-3): desenul și analiza unei felii poartă fereastra ei; fără felie, nimic în plus', () => {
  const felie = { jos: 1, sus: 3 };
  assert.deepEqual(cerereDesen({ ...F, felie }, [], null), { tip: 'desen', nx: 400, ny: 200, celula: 0.1, straturi: [], felie });
  assert.deepEqual(cerereDesen(F, [], { fel: 'inaltimi' }), { tip: 'desen', nx: 400, ny: 200, celula: 0.1, straturi: [], harta: { fel: 'inaltimi' } });
  assert.deepEqual(cerereAnaliza({ ...F, felie }, [], 35), { tip: 'analiza', nx: 400, ny: 200, celula: 0.1, straturi: [], prag: 35, felie });
  assert.equal('felie' in cerereAnaliza(F, [], null), false);
});
