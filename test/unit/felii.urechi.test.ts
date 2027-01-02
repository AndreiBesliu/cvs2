/**
 * Urechile conturului feliilor (ADR 0394, „Taie în felii…”), după recenzia lotului: feliile ies la export și cu o freză a
 * conturului mai groasă decât urechea de pornire (21.C↑f), pe o buclă prea scurtă pentru patru urechi (21.C↑g), iar culoarul
 * unei urechi nu lasă lemn peste altă insulă a aceleiași felii (21.C↑h).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { executa, istoricNou } from '../../src/model/jurnal.ts';
import { comenziFelii, urechiCareIncap, urechiGol } from '../../src/cam/feliiPiese.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import { PLAFON, type Document, type ElementNod, type Operatie } from '../../src/model/document.ts';
import { createHash } from 'node:crypto';
import { desfa, desfaMiscari } from '../../src/ir/blocuri.ts';
import type { Program } from '../../src/ir/ir.ts';
import { materialSecventaO, type PasO } from '../oracles/relief3d.ts';
import { pePeScula, suprafata } from './ajutor-felii.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const CM = 0.5;
/** Amprenta programului cupolei cu inelul de la 26 (degroșarea Ø10), înaintea lui 21.C↑i (felia doar spune). */
const AMPRENTA_INEL_26 = '22178cadbb922e47';
/**
 * Amprenta aceluiași program cu 21.C↑j (urechea tăiată la golul dintre insule), cu marginea insulei tăiată exact la cilindru
 * (21.C↑j-2): programul de azi, fără zonă, pe care îl țin octet cu octet și probele zonelor (ADR 0350). Din 28.9↑g-8 (ADR 0133,
 * precizarea din 02.01), cupola, insula din golul inelului, se taie înaintea golului: aceleași blocuri, octet cu octet, doar în
 * altă ordine (socotit față de 83a007ce0).
 */
const AMPRENTA_INEL_26_J = 'b7c2cf03b3014be0';
/**
 * Amprentele martorilor (degroșarea Ø10), luate pe codul de dinaintea lui 21.C↑j: inelul de la 27 (discul urechilor se oprește
 * la 26,5), inelul de la 32 și insula de lângă culoar. Pe ele, discul nu intră în altă insulă: programul rămâne octet cu octet.
 * Inelele, din 28.9↑g-8 cu cupola tăiată înaintea golului (aceleași blocuri, în altă ordine, ca mai sus).
 */
const AMPRENTA_INEL_27 = 'b70c40663331d5cc', AMPRENTA_INEL_32 = '8a13063efed49742', AMPRENTA_INSULA = '4110a0e60ed79680';

const plata = (diametru: number): Liber => ({ numar: 1, nume: `plata ${diametru}`, diametru });
const bila = { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } };
const operatii = (deg: Liber): Liber[] => [
  {
    id: 'deg', tip: 'degrosare', noduri: ['m'], scula: deg, latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 2.4,
    degrosare: { adaos: 0.5, unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
  },
  {
    id: 'fin', tip: 'finisare', noduri: ['m'], scula: bila, latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 1.5,
    finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
  },
];

/** Un relief pe grila dată (în mm, NaN = fără model), pus pe foaia f1 (300 × 200) la (40, 40), cu degroșarea și finisarea. */
async function reliefPe(v: Float64Array, nx: number, ny: number, deg: Liber, grosime: number): Promise<{ doc: Document; rs: ResurseRelief }> {
  const st = await stratDinGrila(v, nx, ny);
  const forma = { tip: 'relief', nx, ny, celula: CM, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: st.amprenta }] };
  const r = incarca({
    schema: 47, rev: 0,
    piese: [{
      id: 'p', nume: 'Relief', operatii: operatii(deg),
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma, matrice: { ...I } }] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime }, material: 'MDF', instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return { doc: r.doc, rs: { [st.amprenta]: { text: st.text, octeti: Object.fromEntries(st.octeti) } } };
}

/** Semisfera de rază R, centrată pe o grilă de (2R + 4) / CM celule pe latură (NaN în afara ei). */
function semisfera(R: number): { v: Float64Array; n: number } {
  const n = Math.round((2 * R + 4) / CM), c = n * CM / 2, v = new Float64Array(n * n).fill(NaN);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const r = Math.hypot((i + 0.5) * CM - c, (j + 0.5) * CM - c);
      if (r <= R) v[j * n + i] = Math.sqrt(R * R - r * r);
    }
  }
  return { v, n };
}

const profilulFeliei = (d: Document, idFoaie: string): Operatie => {
  const f = d.foi.find((x) => x.id === idFoaie)!;
  return d.piese.find((p) => p.id === f.instante[0]!.piesa)!.operatii.find((o) => o.tip === 'profil' && o.latura === 'exterior')!;
};

test('21.C↑f: cu o plată Ø10 a degroșării, urechile conturului au cel puțin Ø + 2 (12 mm), iar fiecare felie iese la export', async () => {
  const { v, n } = semisfera(20);
  const { doc, rs } = await reliefPe(v, n, n, plata(10), 8);
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 8 } });
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.felii.length, 3);
  const d = executa(istoricNou(doc), r.comanda).doc;
  for (const [k, idF] of r.foi.entries()) {
    const pr = programDinDocument(doarFoaia(d, idF), REGIM_IMPLICIT, 0, false, undefined, rs);
    assert.ok(pr.ok, `felia ${k + 1}: ${pr.ok ? '' : pr.motiv}`);
    const prof = profilulFeliei(d, idF);
    assert.equal(prof.scula.diametru, 10, `felia ${k + 1}: freza conturului e plata degroșării`);
    assert.equal(prof.urechi?.latime, 12, `felia ${k + 1}: urechea, Ø + 2`);
  }
});

test('21.C↑f: cu freza Ø6 (sau mai subțire), urechea rămâne de 8 mm, ca până acum', async () => {
  const { v, n } = semisfera(20);
  for (const D of [3, 6]) {
    const { doc } = await reliefPe(v, n, n, plata(D), 8);
    const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 8 } });
    if (!r.ok) assert.fail(r.motiv);
    const d = executa(istoricNou(doc), r.comanda).doc;
    for (const idF of r.foi) assert.equal(profilulFeliei(d, idF).urechi?.latime, 8, `Ø${D}`);
  }
});

/** Conul de rază R și înălțime H, pe aceeași grilă ca semisfera. */
function con(R: number, H: number): { v: Float64Array; n: number } {
  const n = Math.round((2 * R + 4) / CM), c = n * CM / 2, v = new Float64Array(n * n).fill(NaN);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const r = Math.hypot((i + 0.5) * CM - c, (j + 0.5) * CM - c);
      if (r <= R) v[j * n + i] = H * (1 - r / R);
    }
  }
  return { v, n };
}

test('21.C↑g: un con de 40 mm feliat la 18: vârful (o buclă mică) primește câte urechi încap, la distanțe egale, și fiecare felie iese', async () => {
  const { v, n } = con(20, 40);
  const { doc, rs } = await reliefPe(v, n, n, plata(6), 18);
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 18 } });
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.felii.length, 3);
  const d = executa(istoricNou(doc), r.comanda).doc;
  const numere: number[] = [];
  for (const [k, idF] of r.foi.entries()) {
    const pr = programDinDocument(doarFoaia(d, idF), REGIM_IMPLICIT, 0, false, undefined, rs);
    assert.ok(pr.ok, `felia ${k + 1}: ${pr.ok ? '' : pr.motiv}`);
    const u = profilulFeliei(d, idF).urechi!;
    assert.equal(u.mod, 'alese');
    const l = Object.values(u.locuri ?? {});
    assert.equal(l.length, 1, `felia ${k + 1}: un singur contur`);
    numere.push(l[0]!.length);
  }
  // Feliile late au patru urechi; vârful (conturul de rază ~2, drumul frezei de ~5) doar câte încap pe drum, cel puțin una.
  assert.deepEqual(numere.slice(0, 2), [4, 4]);
  assert.ok(numere[2]! >= 1 && numere[2]! < 4, `vârful: ${numere[2]} urechi`);
});

test('21.C↑g, pe hârtie: pe un pătrat de 40, patru urechi la mijlocul laturilor; pe unul de 0,4 cu Ø1, niciuna (drumul de ~4,7 mm e sub 8,89)', () => {
  const patrat = (a: number): ElementNod => ({
    tip: 'element', id: 'c', matrice: { ...I },
    forma: { tip: 'cale', inchis: true, varfuri: [[0, 0], [a, 0], [a, a], [0, a]].map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' } })) },
  });
  assert.deepEqual(urechiCareIncap(patrat(40), { ...I }, 6, 8), [{ x: 20, y: 0 }, { x: 40, y: 20 }, { x: 20, y: 40 }, { x: 0, y: 20 }]);
  // Scalat cu 0,1, pătratul de 40 are drumul de 16 + 6π ≈ 34,8 mm: trei urechi (11,6 între centre), nu patru (8,7 < 8,89).
  assert.equal(urechiCareIncap(patrat(40), { ...I, a: 0.1, d: 0.1 }, 6, 8).length, 3);
  assert.deepEqual(urechiCareIncap(patrat(0.4), { ...I }, 1, 8), []);
});

test('21.C↑l, pe hârtie: urechile golului stau în dreptul urechilor insulei; fără insule, la distanțe egale, câte încap pe drumul dinăuntru', () => {
  const patrat = (id: string, x0: number, a: number): ElementNod => ({
    tip: 'element', id, matrice: { ...I },
    forma: { tip: 'cale', inchis: true, varfuri: [[x0, x0], [x0 + a, x0], [x0 + a, x0 + a], [x0, x0 + a]].map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' } })) },
  });
  // Insula [20, 40]², golul [0, 60]². Urechile insulei, la mijlocul laturilor (21.C↑g); cele ale golului, pe normala laturii
  // insulei, la mijlocul laturilor golului.
  const insula = patrat('i', 20, 20), gol = patrat('g', 0, 60);
  const ui = urechiCareIncap(insula, { ...I }, 6, 8);
  assert.deepEqual(ui, [{ x: 30, y: 20 }, { x: 40, y: 30 }, { x: 30, y: 40 }, { x: 20, y: 30 }]);
  assert.deepEqual(urechiGol(gol, [{ el: insula, locuri: ui }], { ...I }, 6, 8), [{ x: 30, y: 0 }, { x: 60, y: 30 }, { x: 30, y: 60 }, { x: 0, y: 30 }]);
  // Fără insule: drumul dinăuntru e pătratul [3, 57]² (216 mm), deci patru urechi, la mijlocul laturilor golului.
  assert.deepEqual(urechiGol(gol, [], { ...I }, 6, 8), [{ x: 30, y: 0 }, { x: 60, y: 30 }, { x: 30, y: 60 }, { x: 0, y: 30 }]);
  // Pe un gol de 14 cu Ø6, drumul dinăuntru e pătratul de 8 (32 mm): trei urechi (10,7 între centre), nu patru (8 < 8,89); pe
  // drumul de afară (56 + 6π ≈ 74,8 mm) ar fi încăput patru.
  assert.equal(urechiGol(patrat('m', 0, 14), [], { ...I }, 6, 8).length, 3);
  // Două insule pe latura de jos a golului: urechea primei, [10, 20]², la (16, 10), dă pe gol (16, 0). Cu a doua la [22, 32]² și
  // urechea la (27, 32) (latura de sus), golul o primește sus, la (27, 60): rămân amândouă. Cu a doua lipită de prima, de la
  // x = 20,5, și urechea la (24,5, 10), golul ar primi-o la (24,5, 0): pe drumul golului (y = 3), la 8,5 mm de (16, 3), sub
  // W / 0,9 = 8,89, deci una pleacă.
  const a = patrat('a', 10, 10);
  const doua = urechiGol(gol, [{ el: a, locuri: [{ x: 16, y: 10 }] }, { el: patrat('b', 22, 10), locuri: [{ x: 27, y: 32 }] }], { ...I }, 6, 8);
  assert.deepEqual(doua, [{ x: 16, y: 0 }, { x: 27, y: 60 }]);
  const lipita: ElementNod = {
    tip: 'element', id: 'c', matrice: { ...I },
    forma: { tip: 'cale', inchis: true, varfuri: [[20.5, 10], [44.5, 10], [44.5, 22], [20.5, 22]].map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' } })) },
  };
  const aproape = urechiGol(gol, [{ el: a, locuri: [{ x: 16, y: 10 }] }, { el: lipita, locuri: [{ x: 24.5, y: 10 }] }], { ...I }, 6, 8);
  assert.equal(aproape.length, 1, JSON.stringify(aproape));
  assert.ok([16, 24.5].some((x) => Math.abs(aproape[0]!.x - x) < 1e-9 && Math.abs(aproape[0]!.y) < 1e-9), JSON.stringify(aproape));
  // Golul prea strâmt pentru freză (un pătrat de 5 cu Ø6): niciuna (lucrarea refuză oricum golul).
  assert.deepEqual(urechiGol(patrat('s', 0, 5), [{ el: patrat('t', 2, 1), locuri: [{ x: 2.5, y: 2 }] }], { ...I }, 6, 8), []);
  // Și fără insule (recenzia lui 21.C↑l, constatarea 5): drumul dinăuntru nu iese, deci niciuna, nu cele patru de până acum.
  assert.deepEqual(urechiGol(patrat('s', 0, 5), [], { ...I }, 6, 8), []);
  assert.deepEqual(urechiCareIncap(patrat('s', 0, 5), { ...I }, 6, 8, 'interior'), []);
});

test('21.C↑l-2, pe hârtie: un gol cu foarte multe insule primește cel mult PLAFON.urechi urechi (ușa documentului nu primește mai multe)', () => {
  // Recenzia lui 21.C↑l, constatarea 4: golul [0, 1200]² și câte 80 de insule de 9 × 9 de-a lungul laturilor de jos și de sus,
  // la 14 mm una de alta, cu urechea la mijlocul laturii dinspre perete (mai late decât urechea, deci normala e a laturii): pe
  // drumul golului, 14 > 8,89 între vecine, deci rămân toate, 160, peste 100.
  const cale = (id: string, pts: number[][]): ElementNod => ({
    tip: 'element', id, matrice: { ...I }, forma: { tip: 'cale', inchis: true, varfuri: pts.map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' } })) },
  });
  const gol = cale('g', [[0, 0], [1200, 0], [1200, 1200], [0, 1200]]);
  const insule: { el: ElementNod; locuri: { x: number; y: number }[] }[] = [];
  for (let k = 0; k < 80; k++) {
    const x = 10 + 14 * k;
    insule.push({ el: cale(`j${k}`, [[x, 10], [x + 9, 10], [x + 9, 19], [x, 19]]), locuri: [{ x: x + 4.5, y: 10 }] });
    insule.push({ el: cale(`s${k}`, [[x, 1181], [x + 9, 1181], [x + 9, 1190], [x, 1190]]), locuri: [{ x: x + 4.5, y: 1190 }] });
  }
  const u = urechiGol(gol, insule, { ...I }, 6, 8);
  assert.ok(u.length > 0 && u.length <= PLAFON.urechi, `${u.length} urechi`);
  // Cele rămase sunt tot în dreptul insulelor (pe laturile de jos și de sus ale golului).
  assert.ok(u.every((q) => (Math.abs(q.y) < 1e-9 || Math.abs(q.y - 1200) < 1e-9) && insule.some((i) => Math.abs(i.locuri[0]!.x - q.x) < 1e-6)), JSON.stringify(u.slice(0, 5)));
});

/**
 * O singură felie de 10: o cupolă de rază 10 (vârful la față) și, în jurul ei, un inel plat între razele `rInel` și `rExt`, înalt
 * de 1,5. Urechile cupolei au 2 mm, deci vârful lor (la −8) e peste inel (la −8,5). Degroșarea e cu `deg` (plata Ø6, implicit),
 * finisarea cu bila Ø6, dacă nu e scoasă. Suprafețele tăiate cu urechi și fără, centrul cupolei în lume și avertismentele
 * programului cu urechi.
 *
 * Probele 21.C↑h–j judecă urechile cupolei (și ale conturului de afară), deci programul „cu urechi” e fără urechile golului
 * (felia 21.C↑l), ca înaintea lor: octet cu octet programul de atunci. Cu `golCuUrechi`, programul întreg, cum iese la export.
 */
async function cupolaCuInel(rInel: number, deg: Liber = plata(6), rExt = 40, faraFinisare = false, zona?: Liber, golCuUrechi = false, inelDublat = false): Promise<{
  cu: (x: number, y: number) => number; fr: (x: number, y: number) => number; X: number; Y: number; avertismente: readonly string[];
  /** Amprenta programului cu urechi (IR-ul desfăcut, sha256, primele 16 cifre): aceeași, același G-code. */
  amprenta: string;
  /** Programul cu urechi. */
  program: Program;
  /** Documentul feliei cu urechi (cel din care iese `cu`). */
  doc: Document;
}> {
  const n = 2 * Math.round(rExt + 2) / CM, c = n * CM / 2, v = new Float64Array(n * n).fill(NaN);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const r = Math.hypot((i + 0.5) * CM - c, (j + 0.5) * CM - c);
      if (r <= 10) v[j * n + i] = 10 * Math.sqrt(1 - (r / 10) ** 2);
      else if (r >= rInel && r <= rExt) v[j * n + i] = 1.5;
    }
  }
  const rp = await reliefPe(v, n, n, deg, 10), rs = rp.rs;
  const cuZona: Document = zona ? { ...rp.doc, piese: rp.doc.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ({ ...o, zona } as Operatie)) })) } : rp.doc;
  const doc: Document = faraFinisare ? { ...cuZona, piese: cuZona.piese.map((p) => ({ ...p, operatii: p.operatii.filter((o) => o.tip !== 'finisare') })) } : cuZona;
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 10 } });
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.felii.length, 1);
  const d = executa(istoricNou(doc), r.comanda).doc;
  const dfSimplu = doarFoaia(d, r.foi[0]!);
  // Cu `inelDublat`, conturul de afară al inelului mai are un profil exterior, fără urechi (recenzia lui 21.C↑l-2, constatarea 1).
  const exteriorS = dfSimplu.piese[0]!.operatii.find((o) => o.tip === 'profil' && o.latura === 'exterior')!;
  const elsS = (dfSimplu.piese[0]!.radacina as unknown as { copii: { id: string; forma: { varfuri?: { p: { x: number; y: number } }[] } }[] }).copii;
  const razaS = (id: string): number => Math.max(...(elsS.find((e) => e.id === id)!.forma.varfuri ?? []).map((q) => Math.hypot(q.p.x - c, q.p.y - c)));
  const dfTot: Document = !inelDublat ? dfSimplu : {
    ...dfSimplu, piese: dfSimplu.piese.map((p) => ({ ...p, operatii: [...p.operatii, { ...exteriorS, id: 'dublat', noduri: [[...exteriorS.noduri].sort((a, b) => razaS(b) - razaS(a))[0]!], urechi: null }] })),
  };
  const df: Document = golCuUrechi ? dfTot : {
    ...dfTot, piese: dfTot.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => (o.tip === 'profil' && o.latura === 'interior' ? { ...o, urechi: null } : o)) })),
  };
  const fara: Document = { ...df, piese: df.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => (o.tip === 'profil' ? { ...o, urechi: null } : o)) })) };
  let avertismente: readonly string[] = [], amprenta = '', program: Program | undefined;
  const sup = (dd: Document, tine: boolean): ((x: number, y: number) => number) => {
    const pr = programDinDocument(dd, REGIM_IMPLICIT, 0, false, undefined, rs);
    if (!pr.ok) assert.fail(pr.motiv);
    if (tine) {
      avertismente = pr.avertismente;
      amprenta = createHash('sha256').update(JSON.stringify(desfa(pr.program))).digest('hex').slice(0, 16);
      program = pr.program;
    }
    const fs = [...pePeScula(pr.program).values()].map(({ freza, pasi }) => suprafata(pasi, freza));
    return (x, y) => Math.min(0, ...fs.map((f) => f(x, y)));
  };
  const cu = sup(df, true);
  return { cu, fr: sup(fara, false), X: 40 + c, Y: 40 + c, avertismente, amprenta, program: program!, doc: df };
}

/**
 * Cupola de rază 10 și o insulă mică (un disc de rază 3, înalt de 1,5) cu centrul la (ix, iy) față de centrul cupolei, pe o
 * grilă de 92 mm. Cu degroșarea dată și finisarea cu bila Ø6; întoarce suprafețele cu urechi și fără, centrul și avertismentele.
 */
async function cupolaCuInsula(ix: number, iy: number, deg: Liber): Promise<{
  cu: (x: number, y: number) => number; fr: (x: number, y: number) => number; X: number; Y: number; avertismente: readonly string[];
  /** Amprenta programului cu urechi, ca la `cupolaCuInel`. */
  amprenta: string;
}> {
  const n = 184, c = n * CM / 2, v = new Float64Array(n * n).fill(NaN);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * CM - c, y = (j + 0.5) * CM - c, r = Math.hypot(x, y);
      if (r <= 10) v[j * n + i] = 10 * Math.sqrt(1 - (r / 10) ** 2);
      else if (Math.hypot(x - ix, y - iy) <= 3) v[j * n + i] = 1.5;
    }
  }
  const { doc, rs } = await reliefPe(v, n, n, deg, 10);
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 10 } });
  if (!r.ok) assert.fail(r.motiv);
  const d = executa(istoricNou(doc), r.comanda).doc;
  const df = doarFoaia(d, r.foi[0]!);
  const fara: Document = { ...df, piese: df.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => (o.tip === 'profil' ? { ...o, urechi: null } : o)) })) };
  let avertismente: readonly string[] = [], amprenta = '';
  const sup = (dd: Document, tine: boolean): ((x: number, y: number) => number) => {
    const pr = programDinDocument(dd, REGIM_IMPLICIT, 0, false, undefined, rs);
    if (!pr.ok) assert.fail(pr.motiv);
    if (tine) {
      avertismente = pr.avertismente;
      amprenta = createHash('sha256').update(JSON.stringify(desfa(pr.program))).digest('hex').slice(0, 16);
    }
    const fs = [...pePeScula(pr.program).values()].map(({ freza, pasi }) => suprafata(pasi, freza));
    return (x, y) => Math.min(0, ...fs.map((f) => f(x, y)));
  };
  return { cu: sup(df, true), fr: sup(fara, false), X: 40 + c, Y: 40 + c, avertismente, amprenta };
}


test('21.C↑h: culoarul urechilor unei cupole nu trece peste inelul din jurul ei (alt platou al feliei): acolo, lemnul ca fără urechi', async () => {
  // Un culoar care ar trece peste inel (de la raza 22) l-ar ține la −8 pe o fâșie cât raza lui (W / 2 + Ø / 2 + 0,5 = 7,5).
  const { cu, fr, X, Y, avertismente } = await cupolaCuInel(22);
  // Pe inel, între razele 27 și 31: departe de marginile lui (fanta golului, la 22, și urechile conturului lui de afară, de la
  // ~35,5 înăuntru), plus raza bilei. Marginea dinăuntru o judecă proba următoare, pe un inel mai depărtat de cupolă.
  let peInel = 0, intre = 0;
  for (let x = X - 32; x <= X + 32; x += 0.5) {
    for (let y = Y - 32; y <= Y + 32; y += 0.5) {
      const rc = Math.hypot(x - X, y - Y), a = cu(x, y), b = fr(x, y);
      if (rc >= 27 && rc <= 31) {
        peInel++;
        // Cât creasta bilei între liniile finisării (urechile pot muta puțin pornirea unei linii): 0,01; culoarul ar da 0,5.
        assert.ok(a <= b + 0.01, `(${x}, ${y}), raza ${rc.toFixed(2)}: pe inel, cu urechi ${a}, fără ${b}`);
      }
      // Între cupolă și inel, urechile țin lemnul la vârful lor (altfel n-ar lăsa nimic).
      if (rc > 14 && rc < 20 && a > b + 1e-6) intre++;
    }
  }
  assert.ok(peInel > 1000, `${peInel} puncte pe inel`);
  assert.ok(intre > 20, `${intre} puncte cu lemnul urechilor între cupolă și inel`);
  // Culoarele se opresc înaintea inelului, deci urechile nu ajung la foaia întreagă: exportul o spune, o dată pe tăietură.
  const opriti = avertismente.filter((a) => a.includes('foaia întreagă'));
  assert.equal(opriti.length, 1, JSON.stringify(avertismente));
  assert.match(opriti[0]!, /fâșie/);
});

test('21.C↑h-3: culoarul se oprește cu banda frezei departe de cealaltă insulă: pe marginea inelului, lemnul ca fără urechi', async () => {
  // Recenzia reparațiilor (15.12), constatarea 5: degroșarea și finisarea țin freza sus cât vârful ei e la cel mult raza ei de
  // discul culoarului (bila Ø6: 3; plata Ø6 cu adaosul 0,5: 3,5). Inelul de la raza 26: culoarul de la urechi (raza 13) are loc
  // să meargă. Cu discul oprit la jumătate de pas de inel, freza ar rămâne sus pe o fâșie de ~1,7 mm de pe marginea inelului
  // (măsurat: 0,52 mm de lemn peste model); cu banda frezei ținută afară, marginea inelului se taie ca fără urechi. De la 26,25:
  // marginea grilei (celula 0,5) e la jumătate de celulă de raza 26; dedesubt, pe peretele inelului, bila lasă colțul ei ca de
  // obicei, iar degroșarea ridicată lângă inel (peste piele, nu peste model) schimbă doar piciorul peretelui, cu cel mult 0,1 mm.
  const { cu, fr, X, Y } = await cupolaCuInel(26);
  let peMargine = 0;
  for (let x = X - 31; x <= X + 31; x += 0.25) {
    for (let y = Y - 31; y <= Y + 31; y += 0.25) {
      const rc = Math.hypot(x - X, y - Y);
      if (rc < 26.25 || rc > 31) continue;
      peMargine++;
      const a = cu(x, y), b = fr(x, y);
      assert.ok(a <= b + 0.01, `(${x}, ${y}), raza ${rc.toFixed(2)}: pe marginea inelului, cu urechi ${a}, fără ${b}`);
    }
  }
  assert.ok(peMargine > 5000, `${peMargine} puncte pe marginea inelului`);
});

/** Pe marginea dinăuntru a inelului (de la `rInel` + 0,25 la `pana`), lemnul ca fără urechi; întoarce câte puncte a judecat. */
function margineCurata(o: { cu: (x: number, y: number) => number; fr: (x: number, y: number) => number; X: number; Y: number }, rInel: number, pana: number): number {
  let n = 0;
  for (let x = o.X - pana; x <= o.X + pana; x += 0.25) {
    for (let y = o.Y - pana; y <= o.Y + pana; y += 0.25) {
      const rc = Math.hypot(x - o.X, y - o.Y);
      if (rc < rInel + 0.25 || rc > pana) continue;
      n++;
      const a = o.cu(x, y), b = o.fr(x, y);
      assert.ok(a <= b + 0.01, `(${x}, ${y}), raza ${rc.toFixed(2)}: pe marginea inelului, cu urechi ${a}, fără ${b}`);
    }
  }
  return n;
}

test('21.C↑h-4: cu degroșarea Ø10 și finisarea cu bila Ø6, banda e a finisării: marginea inelului se taie ca fără urechi', async () => {
  // Observația recenziei reparațiilor (15.12): finisarea vine după degroșare și pornește tot de la fața plăcii (ADR 0313 §8),
  // deci ce lasă degroșarea ridicată lângă culoar, în afara benzii finisării, finisarea taie. Urechile au 12 mm (21.C↑f), raza
  // culoarului 6 + 5 + 0,5 = 11,5; cu banda finisării (3), culoarul merge 2 mm spre inelul de la raza 32 (cu a degroșării, 5,
  // n-ar porni deloc). Inelul ține până la 50: urechile conturului lui de afară (drumul la 55) nu ajung sub raza 40,5.
  const o = await cupolaCuInel(32, plata(10), 50);
  assert.ok(margineCurata(o, 32, 38) > 15000);
  assert.equal(o.avertismente.filter((a) => a.includes('foaia întreagă')).length, 1, JSON.stringify(o.avertismente));
});

test('21.C↑h-4: doar cu degroșarea, banda e a degroșării: marginea inelului se taie ca fără urechi', async () => {
  // Fără finisare, nimic nu taie după degroșare: cu banda zero, culoarul ar merge până la jumătate de pas de inel, iar degroșarea
  // ridicată ar lăsa 0,5 mm de lemn peste suprafața ei pe marginea inelului (măsurat).
  const o = await cupolaCuInel(32, plata(10), 50, true);
  assert.ok(margineCurata(o, 32, 38) > 15000);
});

test('21.C↑h-4: banda e a finisării, nu a degroșării: culoarul trece pe lângă o insulă la 15,5 mm de el', async () => {
  // Urechea cupolei de la 33,2° are culoarul spre 28,5°; insula (un disc de rază 3) stă alături, cu marginea la 15,5 mm de axa
  // lui, pe la jumătatea drumului. Discul culoarului cu banda finisării (11,5 + 3 + 0,125 = 14,625) trece pe lângă ea și ajunge la
  // foaia întreagă; cu banda degroșării (11,5 + 5 + 0,125 = 16,625) s-ar opri după 13 mm, cu avertismentul.
  const u = 28.5 * Math.PI / 180, c0 = 33.2 * Math.PI / 180, t = 20, dd = 18.5;
  const ix = 15.04 * Math.cos(c0) + t * Math.cos(u) - dd * Math.sin(u), iy = 15.04 * Math.sin(c0) + t * Math.sin(u) + dd * Math.cos(u);
  const o = await cupolaCuInsula(ix, iy, plata(10));
  assert.deepEqual(o.avertismente.filter((a) => a.includes('foaia întreagă')), []);
});

/** Lemnul urechilor peste insula vecină, din avertismentul lui 21.C↑i („cel mult N mm”); avertismentele lui. */
const peste = (a: readonly string[]): string[] => a.filter((x) => x.includes('peste model'));
const lemnSpus = (a: string): number => Number(/cel mult ([\d.]+) mm/.exec(a)?.[1] ?? NaN);

test('21.C↑i, cu 21.C↑j: discul urechilor intră pe inelul de la 26 (degroșarea Ø10): pe inel rămâne doar fâșia de lângă gol, iar exportul o spune', async () => {
  // Cazul măsurat la recenzia lui 21.C↑h-2 (ADR 0394): urechile au 12 mm, raza discului 11,5 în jurul drumului (raza 15), deci
  // discul ajunge la raza 26,5, peste marginea inelului de la 26. Cu 21.C↑i (varianta a), pe inel rămâneau 0,50 mm (vârful
  // urechii peste el); cu 21.C↑j (varianta b), partea discului de pe inel nu mai e ocrotită: rămâne doar fâșia de lângă gol,
  // unde freza ar atinge urechea, deci mai puțin. Avertismentul numește inelul și lemnul, iar programul nu mai e cel de dinainte.
  const o = await cupolaCuInel(26, plata(10), 50);
  // Lemnul lăsat de urechi pe inel, măsurat cu simularea: cât e suprafața cu urechi peste cea fără, pe inel, de la o celulă a
  // reliefului înăuntrul lui (pe margine, la piciorul peretelui, lemnul nu e peste model).
  let M = 0;
  for (let x = o.X - 31; x <= o.X + 31; x += 0.25) {
    for (let y = o.Y - 31; y <= o.Y + 31; y += 0.25) {
      const rc = Math.hypot(x - o.X, y - o.Y);
      if (rc < 26 + CM || rc > 31) continue;
      M = Math.max(M, o.cu(x, y) - o.fr(x, y));
    }
  }
  assert.ok(M > 0.05, `lemnul urechilor pe inel, măsurat: ${M}`);
  const a = peste(o.avertismente);
  assert.equal(a.length, 1, JSON.stringify(o.avertismente));
  assert.match(a[0]!, /urechi alese ajung peste insula/);
  // „Cel mult”: cât lemnul măsurat (cu creasta simulării între pași, 0,02), rotunjit în sus.
  const N = lemnSpus(a[0]!);
  assert.ok(N >= M - 0.02 && N <= M + 0.05, `spus ${N}, măsurat ${M}`);
  // Lângă gol, fâșia ajunge aproape la vârful urechii (cel mult 0,50 peste inel; marginea inelului vine din celulele reliefului,
  // deci partea din gol ajunge până aproape de 26,25, iar măsura începe la 26,5); programul s-a schimbat chiar acolo.
  assert.ok(N <= 0.5 + 0.01, `spus ${N}`);
  assert.notEqual(o.amprenta, AMPRENTA_INEL_26);
  assert.equal(o.amprenta, AMPRENTA_INEL_26_J);
});

test('21.C↑i: inelul de la 27 e dincolo de disc (26,5), dar în urma bilei ridicate lângă el: lemnul de acolo se spune și el', async () => {
  // Discul ajunge la raza 26,5; bila finisării (Ø6) ține vârful urechii până la 3 mm de el, iar urma ei încă 3: inelul de la 27
  // (judecat de la 27,5, o celulă înăuntru) primește lemn doar din urma frezei. Punctele insulei se caută până la raza discului
  // plus două raze ale frezei.
  const o = await cupolaCuInel(27, plata(10), 50);
  let M = 0;
  for (let x = o.X - 33; x <= o.X + 33; x += 0.25) {
    for (let y = o.Y - 33; y <= o.Y + 33; y += 0.25) {
      const rc = Math.hypot(x - o.X, y - o.Y);
      if (rc < 27 + CM || rc > 33) continue;
      M = Math.max(M, o.cu(x, y) - o.fr(x, y));
    }
  }
  assert.ok(M > 0.05, `lemnul urechilor pe inel, măsurat: ${M}`);
  const a = peste(o.avertismente);
  assert.equal(a.length, 1, JSON.stringify(o.avertismente));
  const N = lemnSpus(a[0]!);
  assert.ok(N >= M - 0.02 && N <= M + 0.05, `spus ${N}, măsurat ${M}`);
  // Martorul lui 21.C↑j: discul nu intră în inel (doar urma bilei), deci programul rămâne octet cu octet.
  assert.equal(o.amprenta, AMPRENTA_INEL_27);
});

test('21.C↑i, martorii: inelul de la 32 și insula de alături (la 15,5 mm de culoar) nu primesc lemn, deci nimic de spus', async () => {
  const o = await cupolaCuInel(32, plata(10), 50);
  assert.deepEqual(peste(o.avertismente), []);
  const u = 28.5 * Math.PI / 180, c0 = 33.2 * Math.PI / 180, t = 20, dd = 18.5;
  const ix = 15.04 * Math.cos(c0) + t * Math.cos(u) - dd * Math.sin(u), iy = 15.04 * Math.sin(c0) + t * Math.sin(u) + dd * Math.cos(u);
  const i = await cupolaCuInsula(ix, iy, plata(10));
  assert.deepEqual(peste(i.avertismente), []);
  // Martorii lui 21.C↑j: discul nu intră în altă insulă, deci programul rămâne octet cu octet.
  assert.equal(o.amprenta, AMPRENTA_INEL_32);
  assert.equal(i.amprenta, AMPRENTA_INSULA);
});

/** Mișcările unui bloc al programului (de la eticheta lui până la următoarea): tăierile și rapidele, ca în probele degroșării. */
function blocProgram(p: Program, re: RegExp): PasO[] {
  let x = 0, y = 0, z = p.zSigur, aici = false;
  const out: PasO[] = [];
  for (const m of desfaMiscari(p.miscari)) {
    if (m.tip === 'eticheta') {
      if (aici) break;
      aici = re.test(m.text);
      if (aici) out.push({ x, y, z: p.zSigur, rapida: true });
      continue;
    }
    if (m.tip !== 'rapida' && m.tip !== 'taiere') continue;
    x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
    if (aici) out.push({ x, y, z, rapida: m.tip === 'rapida' });
  }
  return out;
}

/**
 * Suprafața lăsată doar de degroșarea (plata Ø10) și de finisarea (bila Ø6) reliefului, fără profile: în gol, profilul golului
 * unui inel apropiat taie prin foaie (cu Ø10, inelul de la 22 are drumul la 17), deci acolo se judecă doar ce lasă relieful.
 */
function suprafataRelief(p: Program): (x: number, y: number) => number {
  const d = suprafata(blocProgram(p, /degro[sș]area reliefului/), { fel: 'plata', R: 5 });
  const f = suprafata(blocProgram(p, /finisarea reliefului/), { fel: 'bila', R: 3 });
  return (x, y) => Math.min(0, d(x, y), f(x, y));
}

/**
 * Unghiurile urechilor cupolei (grade): unde, la raza 20 de centrul ei (în disc, în gol), relieful a lăsat vârful urechii (−8).
 * Mai aproape de cupolă, freza ține singură lângă peretele ei (la raza 16, și între urechi rămâne ~−8).
 */
function axeleUrechilor(rel: (x: number, y: number) => number, X: number, Y: number): number[] {
  const peUreche = (g: number): boolean => rel(X + 20 * Math.cos(g * Math.PI / 180), Y + 20 * Math.sin(g * Math.PI / 180)) >= -8.01;
  // Pornește dintr-un unghi fără ureche, ca un grup să nu fie tăiat la 0°.
  let g0 = 0;
  while (g0 < 360 && peUreche(g0)) g0 += 0.5;
  const axe: number[] = [];
  let start = -1;
  for (let k = 0; k <= 720; k++) {
    const g = g0 + k * 0.5, da = k < 720 && peUreche(g);
    if (da && start < 0) start = g;
    if (!da && start >= 0) { axe.push(((start + g - 0.5) / 2) % 360); start = -1; }
  }
  return axe;
}

test('21.C↑j: discul urechilor intră adânc în inelul de la 22 (degroșarea Ø10): în gol, lemnul urechii rămâne la vârful ei; pe inel, dincolo de fâșia cât raza bilei, ca fără urechi', async () => {
  // Discul (raza 11,5 în jurul drumului de la raza 15) ajunge la 26,5: 4,5 mm pe inel. Varianta b: partea de pe inel nu mai e
  // ocrotită. Ce rămâne pe inel e fâșia de lângă partea urechii din gol: bila finisării (Ø6) nu-i poate tăia marginea fără să
  // atingă urechea, deci dincolo de raza 22 + 3 (plus marginea celulei și a eșantionării, 0,5) inelul se taie ca fără urechi.
  const o = await cupolaCuInel(22, plata(10), 50);
  const rel = suprafataRelief(o.program), axe = axeleUrechilor(rel, o.X, o.Y);
  // Patru urechi, la 90° una de alta (drumul cupolei, la raza 15).
  assert.equal(axe.length, 4, `urechile găsite: ${JSON.stringify(axe)}`);
  // În gol, pe tot discul fiecărei urechi (raza 11,5 în jurul drumului cupolei, cu un sfert de milimetru pentru axa găsită pe
  // grilă), până la 0,75 mm de inel (marginea lui vine din celulele reliefului): relieful lasă vârful urechii, −8 (profilul
  // golului inelului taie apoi prin foaie, dar el nu ține de urechile reliefului). Nu doar pe axe: o parte ocrotită mai îngustă
  // lateral ar trece pe ele (recenzia lui 21.C↑j).
  let inGol = 0, lateral = 0;
  for (const g of axe) {
    const t = g * Math.PI / 180, cx = o.X + 15 * Math.cos(t), cy = o.Y + 15 * Math.sin(t);
    for (let x = cx - 11.5; x <= cx + 11.5; x += 0.25) {
      for (let y = cy - 11.5; y <= cy + 11.5; y += 0.25) {
        const rc = Math.hypot(x - o.X, y - o.Y), dc = Math.hypot(x - cx, y - cy);
        if (dc > 11.5 - 0.25 || rc < 11 || rc > 21.25) continue;
        inGol++;
        // Departe de axă (peste 5 mm lateral): partea pe care proba de pe axe n-o vedea.
        if (Math.abs(-(x - cx) * Math.sin(t) + (y - cy) * Math.cos(t)) > 5) lateral++;
        const z = rel(x, y);
        assert.ok(z >= -8 - 0.01, `urechea de la ${g}°, (${x.toFixed(2)}, ${y.toFixed(2)}), raza ${rc.toFixed(2)}: în gol ${z}, sub vârful urechii`);
      }
    }
  }
  assert.ok(inGol > 4000 && lateral > 1000, `${inGol} puncte în gol, ${lateral} departe de axă`);
  // Pe inel, dincolo de fâșie: ca fără urechi (cu urechile ocrotite pe inel, aici ar fi 0,5 mm peste model).
  let peInel = 0;
  for (let x = o.X - 30; x <= o.X + 30; x += 0.25) {
    for (let y = o.Y - 30; y <= o.Y + 30; y += 0.25) {
      const rc = Math.hypot(x - o.X, y - o.Y);
      if (rc < 22 + 3 + 0.5 || rc > 30) continue;
      peInel++;
      const a = o.cu(x, y), b = o.fr(x, y);
      assert.ok(a <= b + 0.01, `(${x}, ${y}), raza ${rc.toFixed(2)}: pe inel, dincolo de fâșie, cu urechi ${a}, fără ${b}`);
    }
  }
  // Inelul dintre 25,5 și 30, din 0,25 în 0,25 mm: π · (30² − 25,5²) / 0,0625 ≈ 12 550 de puncte.
  assert.ok(peInel > 12000, `${peInel} puncte pe inel`);
  // Fâșia: lemnul ei, măsurat de la o celulă înăuntrul inelului, e cel spus de export (cel mult vârful urechii peste inel, 0,5).
  let M = 0;
  for (let x = o.X - 30; x <= o.X + 30; x += 0.25) {
    for (let y = o.Y - 30; y <= o.Y + 30; y += 0.25) {
      const rc = Math.hypot(x - o.X, y - o.Y);
      if (rc < 22 + CM || rc > 30) continue;
      M = Math.max(M, o.cu(x, y) - o.fr(x, y));
    }
  }
  const a = peste(o.avertismente);
  assert.equal(a.length, 1, JSON.stringify(o.avertismente));
  const N = lemnSpus(a[0]!);
  assert.ok(M > 0.05 && M <= 0.5 + 0.01, `lemnul fâșiei, măsurat: ${M}`);
  assert.ok(N >= M - 0.02 && N <= M + 0.05, `spus ${N}, măsurat ${M}`);
  // Niciodată mai adânc decât pasul pe trecere (4 mm), pe materialul simulat: degroșarea, apoi finisarea, în jurul unei urechi.
  const t = axe[0]! * Math.PI / 180, cx = o.X + 15 * Math.cos(t), cy = o.Y + 15 * Math.sin(t);
  const zona = { x0: cx - 16, y0: cy - 16, x1: cx + 16, y1: cy + 16 };
  const sec = materialSecventaO([
    { pasi: blocProgram(o.program, /degro[sș]area reliefului/), f: { fel: 'plata', R: 5 } },
    { pasi: blocProgram(o.program, /finisarea reliefului/), f: { fel: 'bila', R: 3 } },
  ], zona, 0.25, 0, 0.05);
  assert.ok(sec.blocuri[0]!.taiere > 1, `degroșarea taie: ${sec.blocuri[0]!.taiere}`);
  for (const [k, b] of sec.blocuri.entries()) {
    assert.ok(b.taiere <= 4 + 0.05, `blocul ${k}: ${b.taiere} mm într-o mutare, peste pasul de 4`);
    assert.equal(b.rapida, 0, `blocul ${k}: o rapidă atinge lemnul`);
  }
});

/**
 * Un inel plat între razele 27 și 30, înalt de 1,5: o singură felie, cât inelul. Urechile sunt pe conturul lui de afară, cu
 * drumul frezei Ø6 la raza 33; golul inelului (raza 27) e la 6 mm de el, sub raza culoarului (7,5). Grila reliefului e lată
 * (120 mm), ca degroșarea și finisarea să treacă și departe de inel. `schimba` primește documentul feliei, cu urechile ei.
 * Întoarce câte puncte au lemn în plus (vârful urechii, peste pielea de la fund) între razele 50 și 58 și avertismentele.
 */
async function inelSubtire(schimba: (d: Document, idFoaie: string) => Document = (d) => d): Promise<{ dincolo: number; avertismente: readonly string[] }> {
  const n = 240, c = n * CM / 2, v = new Float64Array(n * n).fill(NaN);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const r = Math.hypot((i + 0.5) * CM - c, (j + 0.5) * CM - c);
      if (r >= 27 && r <= 30) v[j * n + i] = 1.5;
    }
  }
  const { doc, rs } = await reliefPe(v, n, n, plata(6), 10);
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 10 } });
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.felii.length, 1);
  const d = executa(istoricNou(doc), r.comanda).doc;
  const df = schimba(doarFoaia(d, r.foi[0]!), r.foi[0]!);
  const u = profilulFeliei(df, r.foi[0]!).urechi!;
  assert.equal(u.mod, 'alese');
  assert.ok(Object.values(u.locuri ?? {}).flat().length > 0, 'conturul feliei are urechi alese');
  const fara: Document = { ...df, piese: df.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => (o.tip === 'profil' ? { ...o, urechi: null } : o)) })) };
  let avertismente: readonly string[] = [];
  const sup = (dd: Document, tine: boolean): ((x: number, y: number) => number) => {
    const pr = programDinDocument(dd, REGIM_IMPLICIT, 0, false, undefined, rs);
    if (!pr.ok) assert.fail(pr.motiv);
    if (tine) avertismente = pr.avertismente;
    const fs = [...pePeScula(pr.program).values()].map(({ freza, pasi }) => suprafata(pasi, freza));
    return (x, y) => Math.min(0, ...fs.map((f) => f(x, y)));
  };
  const cu = sup(df, true), fr = sup(fara, false);
  // Discul urechii are raza 7,5 în jurul drumului (raza 33); cu liniile degroșării și ale finisării care îl ocolesc, lemnul lui
  // în plus ajunge cel mult pe la raza 46. Între razele 50 și 58 rămâne lemn în plus doar dacă un culoar trece mai departe de
  // disc.
  const X = 40 + c, Y = 40 + c;
  let dincolo = 0;
  for (let x = X - 58; x <= X + 58; x += 0.5) {
    for (let y = Y - 58; y <= Y + 58; y += 0.5) {
      const rc = Math.hypot(x - X, y - Y);
      if (rc > 50 && rc < 58 && cu(x, y) > fr(x, y) + 0.1) dincolo++;
    }
  }
  return { dincolo, avertismente };
}

test('21.C↑h: golurile insulei urechii nu opresc culoarul: pe un inel subțire, lemnul urechilor merge spre afară', async () => {
  // Golul e al insulei urechii, nu altă insulă: culoarul trece de disc și ține lemnul la vârful urechii până departe, spre
  // marginea foii. Cu golul inelului luat drept altă insulă, culoarul s-ar opri pe loc.
  const { dincolo, avertismente } = await inelSubtire();
  assert.ok(dincolo > 300, `${dincolo} puncte cu lemnul culoarelor dincolo de discurile urechilor`);
  // Culoarele ajung la foaia întreagă: nimic de spus.
  assert.deepEqual(avertismente.filter((a) => a.includes('foaia întreagă')), []);
});

test('21.C↑h-3: un al doilea profil exterior pe același contur nu e altă insulă: culoarul merge spre afară ca înainte', async () => {
  // Recenzia reparațiilor (15.12), constatarea 3: cu încă un profil exterior pe conturul feliei (o trecere de 1 mm, fără
  // urechi), conturul propriu intra printre „celelalte insule”, deci toate culoarele ieșeau 0.
  const { dincolo } = await inelSubtire((d, idFoaie) => {
    const op = profilulFeliei(d, idFoaie), piesa = d.foi.find((f) => f.id === idFoaie)!.instante[0]!.piesa;
    const doi: Operatie = { ...op, id: `${op.id}-2`, adancime: 1, urechi: null };
    return { ...d, piese: d.piese.map((p) => (p.id === piesa ? { ...p, operatii: [...p.operatii, doi] } : p)) };
  });
  assert.ok(dincolo > 300, `${dincolo} puncte cu lemnul culoarelor dincolo de discurile urechilor`);
});

test('mărunțișul 6: urechile feliei trecute pe „egale” nu mai sunt ocrotite de degroșare și finisare; exportul o spune', async () => {
  const { v, n } = semisfera(20);
  const { doc, rs } = await reliefPe(v, n, n, plata(6), 8);
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 8 } });
  if (!r.ok) assert.fail(r.motiv);
  const d = executa(istoricNou(doc), r.comanda).doc;
  const df = doarFoaia(d, r.foi[0]!);
  const egale: Document = {
    ...df,
    piese: df.piese.map((p) => ({
      ...p,
      operatii: p.operatii.map((o) => (o.tip === 'profil' && o.urechi ? { ...o, urechi: { numar: 4, latime: 8, grosime: o.urechi.grosime } } : o)),
    })),
  };
  const cu = programDinDocument(df, REGIM_IMPLICIT, 0, false, undefined, rs);
  const fara = programDinDocument(egale, REGIM_IMPLICIT, 0, false, undefined, rs);
  if (!cu.ok || !fara.ok) assert.fail(`${cu.ok ? '' : cu.motiv} ${fara.ok ? '' : fara.motiv}`);
  const despre = (a: readonly string[]): string[] => a.filter((x) => x.includes('alese pe desen'));
  assert.deepEqual(despre(cu.avertismente), [], 'cu urechile alese pe desen, nimic de spus');
  const a = despre(fara.avertismente);
  assert.equal(a.length, 1, `un singur avertisment, nu câte unul pe operație: ${JSON.stringify(fara.avertismente)}`);
  assert.match(a[0]!, /urechile .*cât pielea/);
});

test('21.C↑i cu zone (ADR 0350): lemnul urechilor se judecă pe liniile tăiate la zonă; o zonă care nu ajunge la inel nu mai spune nimic', async () => {
  // Cupola de la 21.C↑i, cu inelul de la 26 (degroșarea Ø10). Pătratul zonei, de 34 mm, centrat pe cupolă (colțurile la raza
  // 24, sub inel): freza nu taie nimic pe inel, deci lemnul urechilor de acolo nu e al programului. Măsura pe toate liniile
  // planului l-ar fi spus.
  const n = 2 * Math.round(50 + 2) / CM, c = n * CM / 2;
  const z = await cupolaCuInel(26, plata(10), 50, false, { fel: 'dreptunghi', x: c - 17, y: c - 17, w: 34, h: 34 });
  assert.deepEqual(peste(z.avertismente), [], JSON.stringify(z.avertismente));
  // Jumătatea stângă a plăcii (x < centrul cupolei): inelul se taie doar acolo, deci lemnul spus nu crește față de fără zonă.
  const fara = await cupolaCuInel(26, plata(10), 50);
  const jum = await cupolaCuInel(26, plata(10), 50, false, { fel: 'dreptunghi', x: 0, y: 0, w: c, h: n * CM });
  const a = peste(jum.avertismente), b = peste(fara.avertismente);
  assert.equal(b.length, 1);
  for (const x of a) assert.ok(lemnSpus(x) <= lemnSpus(b[0]!) + 1e-9, `${x} față de ${b[0]}`);
  // Martorul fără zonă, neschimbat: programul de azi (cu 21.C↑j, urechea tăiată la gol), octet cu octet.
  assert.equal(fara.amprenta, AMPRENTA_INEL_26_J);
});

test('21.C↑l: urechile golului (inelul de la 32, degroșarea Ø10) țin lemnul la vârful lor în gol; pe piesă lasă doar umărul discului lor', async () => {
  // Felia cu urechi pe gol, cum iese la export. Urechile au 12 mm (21.C↑f), discul lor raza 12 / 2 + 10 / 2 + 0,5 = 11,5, iar
  // finisarea (bila Ø6) mai ține freza sus o rază de 3 în jurul lui. Pe piesă (inelul, înalt de 1,5, sub vârful urechii, la 2),
  // umărul rămâne cel mult 2 − 1,5 = 0,5 peste model, ca la urechile conturului de afară (ADR 0394, întrebarea 7, a).
  const z = await cupolaCuInel(32, plata(10), 50, false, undefined, true);
  const op = z.doc.piese[0]!.operatii, locuri = (latura: string): { x: number; y: number }[] => op
    .filter((o) => o.tip === 'profil' && o.latura === latura)
    .flatMap((o) => Object.values(o.urechi?.locuri ?? {}).flat().map((q) => ({ x: q.x + 40, y: q.y + 40 })));
  const gol = locuri('interior'), toate = [...gol, ...locuri('exterior')];
  assert.equal(gol.length, 4, JSON.stringify(gol));
  // În dreptul cupolei: fiecare ureche a golului pe aceeași rază cu o ureche a cupolei (la 1°).
  const unghi = (q: { x: number; y: number }): number => Math.atan2(q.y - z.Y, q.x - z.X);
  const cupola = locuri('exterior').filter((q) => Math.hypot(q.x - z.X, q.y - z.Y) < 12);
  for (const q of gol) {
    assert.ok(cupola.some((u) => Math.abs(Math.atan2(Math.sin(unghi(q) - unghi(u)), Math.cos(unghi(q) - unghi(u)))) < Math.PI / 180), `${JSON.stringify(q)}`);
  }
  // În gol, la 2 mm de perete, pe raza urechii: lemnul la vârful ei (−8), nu pielea (−9,5) de fără urechi.
  for (const q of gol) {
    const u = { x: (q.x - z.X) / Math.hypot(q.x - z.X, q.y - z.Y), y: (q.y - z.Y) / Math.hypot(q.x - z.X, q.y - z.Y) };
    const x = q.x - 2 * u.x, y = q.y - 2 * u.y;
    assert.ok(z.cu(x, y) >= -8 - 0.05 && z.fr(x, y) <= -9.5 + 0.05, `(${x}, ${y}): cu ${z.cu(x, y)}, fără ${z.fr(x, y)}`);
  }
  // Pe inel, pe partea golului (până la raza 42, înaintea umărului urechilor conturului de afară, de la ~40,5): lemnul în plus cel
  // mult umărul (0,5), plus creasta bilei peste vârful urechii (pasul 1,5: 3 − √(9 − 0,75²) ≈ 0,095); pe tot inelul, dincolo de
  // 11,5 + 3 + 5 de orice ureche, deloc; pe cupolă (raza sub 8), deloc: discul urechilor golului e tăiat la golul dintre insule
  // (21.C↑j).
  let departe = 0;
  for (let x = z.X - 52; x <= z.X + 52; x += 0.5) {
    for (let y = z.Y - 52; y <= z.Y + 52; y += 0.5) {
      const rc = Math.hypot(x - z.X, y - z.Y), a = z.cu(x, y), b = z.fr(x, y);
      if (rc >= 32.5 && rc <= 49.5) {
        if (rc <= 42) assert.ok(a <= b + 0.5 + 0.1, `(${x}, ${y}), raza ${rc.toFixed(2)}: pe inel, cu urechi ${a}, fără ${b}`);
        if (toate.every((q) => Math.hypot(q.x - x, q.y - y) > 19.5)) {
          departe++;
          assert.ok(a <= b + 0.01, `(${x}, ${y}), raza ${rc.toFixed(2)}: departe de urechi, cu ${a}, fără ${b}`);
        }
      }
      if (rc < 8) assert.ok(a <= b + 0.01, `(${x}, ${y}): pe cupolă, cu ${a}, fără ${b}`);
    }
  }
  assert.ok(departe > 1000, `${departe} puncte pe inel departe de urechi`);
  // Culoarul unui gol se oprește mereu (la peretele opus sau la cupolă): avertismentul „foaia întreagă” rămâne doar al cupolei.
  const opriti = z.avertismente.filter((a) => a.includes('foaia întreagă'));
  assert.equal(opriti.length, 1, JSON.stringify(z.avertismente));
});

test('21.C↑l-2: golurile în goluri: golul de afară primește urechi doar în dreptul insulelor direct din el, nu și ale celor din golurile lor', async () => {
  // Recenzia lui 21.C↑l, constatarea 3: un platou eliptic de 8 × 3 (înalt de 8), un inel între 15 și 22, alt inel între 34 și 44.
  // Golul de afară (raza 34) ține inelul de la 15–22; elipsa stă în golul acestuia, nu direct în golul de afară. Urechile golului
  // de afară stau în dreptul urechilor inelului (raza 22). Normalele elipsei la urechile ei ar da pe golul de afară departe de ele
  // (una la ~28°), deci cu elipsa luată drept insulă a golului de afară ar ieși urechi în plus.
  const ext = 44, n = Math.round((2 * ext + 4) / CM), c = n * CM / 2, v = new Float64Array(n * n).fill(NaN);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * CM - c, y = (j + 0.5) * CM - c, r = Math.hypot(x, y);
      if ((x / 8) ** 2 + (y / 3) ** 2 <= 1) v[j * n + i] = 8;
      else if ((r >= 15 && r <= 22) || (r >= 34 && r <= 44)) v[j * n + i] = 1.5;
    }
  }
  const { doc } = await reliefPe(v, n, n, plata(6), 10);
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 10 } });
  if (!r.ok) assert.fail(r.motiv);
  const df = doarFoaia(executa(istoricNou(doc), r.comanda).doc, r.foi[0]!);
  const els = (df.piese[0]!.radacina as unknown as { copii: { id: string; forma: { varfuri?: { p: { x: number; y: number } }[] } }[] }).copii;
  const raza = (id: string): number => Math.max(...(els.find((e) => e.id === id)!.forma.varfuri ?? []).map((q) => Math.hypot(q.p.x - c, q.p.y - c)));
  const ops = df.piese[0]!.operatii;
  const locuri = (latura: string, rMin: number, rMax: number): number[] => {
    const o = ops.find((x) => x.tip === 'profil' && x.latura === latura)!;
    const id = o.noduri.find((x) => raza(x) > rMin && raza(x) < rMax)!;
    return (o.urechi?.locuri?.[id] ?? []).map((q) => (Math.atan2(q.y - c, q.x - c) * 180) / Math.PI);
  };
  const golAfara = locuri('interior', 30, 40), inel = locuri('exterior', 20, 25), elipsa = locuri('exterior', 6, 10);
  assert.ok(inel.length === 4 && elipsa.length === 4, `inel ${inel}, elipsa ${elipsa}`);
  const dif = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);
  // Câte una pe ureche a inelului, fiecare în dreptul uneia.
  assert.equal(golAfara.length, inel.length, JSON.stringify({ golAfara, inel, elipsa }));
  for (const a of golAfara) assert.ok(inel.some((b) => dif(a, b) < 1), `${a}°: departe de urechile inelului ${inel}`);
});

/**
 * Recenzia lui 21.C↑l (16.12), constatarea 1: un inel subțire (razele 15 și 16, înalt de 1,5) în jurul unei elipse de 9 × 4
 * (înaltă de 8), cu degroșarea plată Ø2 și finisarea cu bila Ø6, și o insulă vecină de dincolo de inel (un disc de rază 15, cu
 * centrul la 33,3 mm, pe direcția unei urechi a golului, 106,6°), la ~2,3 mm de inel. Discul urechii golului trece de peretele
 * subțire al inelului și ajunge pe vecin. Întoarce suprafețele cu toate urechile (`cu`), fără urechile golului (`fg`), centrul,
 * vecinul (centrul și raza), id-urile golului și ale vecinului și avertismentele.
 */
async function inelCuVecin(rama = false, ramaDublata = false): Promise<{
  cu: (x: number, y: number) => number; fg: (x: number, y: number) => number; X: number; Y: number;
  vx: number; vy: number; vr: number; gol: string; vecin: string; avertismente: readonly string[];
  /** Urechile golului, în lume. */
  urechiGol: { x: number; y: number }[];
}> {
  const ext = rama ? 58 : 52, n = Math.round((2 * ext + 4) / CM), c = n * CM / 2, v = new Float64Array(n * n).fill(NaN);
  const ung = (106.6 * Math.PI) / 180, vx = 33.3 * Math.cos(ung), vy = 33.3 * Math.sin(ung), vr = 15;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * CM - c, y = (j + 0.5) * CM - c, r = Math.hypot(x, y);
      if ((x / 9) ** 2 + (y / 4) ** 2 <= 1) v[j * n + i] = 8;
      else if ((r >= 15 && r <= 16) || Math.hypot(x - vx, y - vy) <= vr || (rama && r >= 51 && r <= 55)) v[j * n + i] = 1.5;
    }
  }
  // Pasul lateral al degroșării cel mult cât freza (Ø2): 1,6.
  const rp = await reliefPe(v, n, n, plata(2), 10), rs = rp.rs;
  const doc: Document = { ...rp.doc, piese: rp.doc.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => (o.tip === 'degrosare' ? { ...o, pasLateral: 1.6 } : o)) })) };
  const r = comenziFelii(doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 10 } });
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.felii.length, 1);
  const df0 = doarFoaia(executa(istoricNou(doc), r.comanda).doc, r.foi[0]!);
  const ops0 = df0.piese[0]!.operatii, interior = ops0.find((o) => o.tip === 'profil' && o.latura === 'interior')!;
  // Golul inelului: cel cu raza ~15 (cu rama, și golul ramei e un gol al feliei).
  const els0 = (df0.piese[0]!.radacina as unknown as { copii: { id: string; forma: { varfuri?: { p: { x: number; y: number } }[] } }[] }).copii;
  const raza0 = (id: string): number => Math.max(...(els0.find((e) => e.id === id)!.forma.varfuri ?? []).map((q) => Math.hypot(q.p.x - c, q.p.y - c)));
  const gol = interior.noduri.find((x) => raza0(x) > 14 && raza0(x) < 17)!;
  // Rama cu încă un profil exterior, fără urechi (recenzia lui 21.C↑l-2, constatarea 1).
  const exterior0 = ops0.find((o) => o.tip === 'profil' && o.latura === 'exterior')!;
  const df: Document = !ramaDublata ? df0 : {
    ...df0, piese: df0.piese.map((p) => ({ ...p, operatii: [...p.operatii, { ...exterior0, id: 'dublat', noduri: [[...exterior0.noduri].sort((a, b) => raza0(b) - raza0(a))[0]!], urechi: null }] })),
  };
  const ops = df.piese[0]!.operatii;
  assert.ok(Object.values(interior.urechi?.locuri ?? {}).flat().length > 0, 'golul are urechi');
  // Vecinul: conturul exterior al cărui vârf e cel mai departe de centru (raza ~48,5).
  const els = (df.piese[0]!.radacina as unknown as { copii: { id: string; forma: { varfuri?: { p: { x: number; y: number } }[] } }[] }).copii;
  const raza = (id: string): number => Math.max(...(els.find((e) => e.id === id)!.forma.varfuri ?? []).map((q) => Math.hypot(q.p.x - c, q.p.y - c)));
  const exterior = ops.find((o) => o.tip === 'profil' && o.latura === 'exterior')!;
  // Vecinul: conturul exterior cu centrul (media vârfurilor) cel mai aproape de centrul discului vecin.
  const centru = (id: string): { x: number; y: number } => {
    const vs = (els.find((e) => e.id === id)!.forma.varfuri ?? []).map((q) => q.p);
    return { x: vs.reduce((a, q) => a + q.x, 0) / vs.length - c, y: vs.reduce((a, q) => a + q.y, 0) / vs.length - c };
  };
  const vecin = [...exterior.noduri].sort((a, b) => Math.hypot(centru(a).x - vx, centru(a).y - vy) - Math.hypot(centru(b).x - vx, centru(b).y - vy))[0]!;
  assert.ok(raza(vecin) > 40 && Math.hypot(centru(vecin).x - vx, centru(vecin).y - vy) < 2, `vecinul ${vecin}: raza ${raza(vecin)}`);
  const fg: Document = { ...df, piese: df.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => (o.tip === 'profil' && o.latura === 'interior' ? { ...o, urechi: null } : o)) })) };
  let avertismente: readonly string[] = [];
  const sup = (dd: Document, tine: boolean): ((x: number, y: number) => number) => {
    const pr = programDinDocument(dd, REGIM_IMPLICIT, 0, false, undefined, rs);
    if (!pr.ok) assert.fail(pr.motiv);
    if (tine) avertismente = pr.avertismente;
    const fs = [...pePeScula(pr.program).values()].map(({ freza, pasi }) => suprafata(pasi, freza));
    return (x, y) => Math.min(0, ...fs.map((f) => f(x, y)));
  };
  const urechiGol = (interior.urechi?.locuri?.[gol] ?? []).map((q) => ({ x: 40 + q.x, y: 40 + q.y }));
  return { cu: sup(df, true), fg: sup(fg, false), X: 40 + c, Y: 40 + c, vx, vy, vr, gol, vecin, avertismente, urechiGol };
}

/** Puntea urechilor golului rămâne în gol: la 1 și la 2 mm de perete, spre centru, lemnul cel puțin cu 1,5 peste cel fără ele. */
function punteaInGol(o: Awaited<ReturnType<typeof inelCuVecin>>): void {
  assert.ok(o.urechiGol.length > 0, 'golul are urechi');
  for (const q of o.urechiGol) {
    const d = Math.hypot(o.X - q.x, o.Y - q.y), ux = (o.X - q.x) / d, uy = (o.Y - q.y) / d;
    for (const k of [1, 2]) {
      const x = q.x + k * ux, y = q.y + k * uy;
      assert.ok(o.cu(x, y) >= o.fg(x, y) + 1.5, `(${x.toFixed(2)}, ${y.toFixed(2)}), la ${k} mm în gol: cu urechi ${o.cu(x, y)}, fără ${o.fg(x, y)}`);
    }
  }
}

test('21.C↑l-2: discul unei urechi a golului care trece de peretele inelului pe o insulă vecină e tăiat la golul dintre ele, iar lemnul rămas se spune', async () => {
  const o = await inelCuVecin();
  // Lemnul urechilor golului pe vecin, măsurat cu simularea: cât e suprafața cu ele peste cea fără ele, de la o celulă a
  // reliefului înăuntrul vecinului.
  let M = 0;
  for (let x = o.vx - o.vr; x <= o.vx + o.vr; x += 0.25) {
    for (let y = o.vy - o.vr; y <= o.vy + o.vr; y += 0.25) {
      if (Math.hypot(x - o.vx, y - o.vy) > o.vr - CM) continue;
      M = Math.max(M, o.cu(o.X + x, o.Y + y) - o.fg(o.X + x, o.Y + y));
    }
  }
  // Înaintea reparației, discul întreg era ocrotit pe vecin: 0,185 mm de lemn în plus, nespus. Tăiat la golul dintre insule, rămâne
  // cel mult fâșia de lângă partea din gol (21.C↑j), ca la urechile de afară.
  assert.ok(M < 0.185 - 0.02, `lemnul urechilor golului pe vecin: ${M}`);
  // Ce rămâne se spune: avertismentul golului peste vecin, cu lemnul cel puțin cât cel măsurat (creasta simulării, 0,02).
  const spuse = peste(o.avertismente).filter((a) => a.startsWith(`${a.split(':')[0]!.replace(/[^/]*$/, '')}${o.gol}:`) && a.includes(`/${o.vecin}:`));
  if (M > 0.02) {
    assert.equal(spuse.length, 1, JSON.stringify(o.avertismente));
    assert.ok(lemnSpus(spuse[0]!) >= M - 0.02, `spus ${lemnSpus(spuse[0]!)}, măsurat ${M}`);
  }
  // Tăiat la golul dintre insule, cilindrul își păstrează partea din gol: puntea urechii rămâne (recenzia lui 21.C↑l-2,
  // constatarea 3: fără asta, o ocrotire pusă pe dos trecea).
  punteaInGol(o);
});

test('21.C↑l-3: un profil dublat pe conturul de afară al inelului nu schimbă tăietura și nici avertismentele urechilor cupolei', async () => {
  // Recenzia lui 21.C↑l-2, constatarea 1, partea veche: la urechile de afară, „celelalte insule” numărau de două ori conturul cu
  // două profile, deci inelul de la 22 ieșea „gol”. Culoarul se oprește pe distanța la contururi, deci programul ieșea același
  // (recenzia lui 21.C↑l-3, constatarea 2); se schimba avertismentul: „4 urechi … 1,51 mm” în loc de „2 urechi … 0,04 mm”. Pe
  // inel, de la gol până la 30 (înaintea conturului de afară, tăiat de două ori), suprafața rămâne aceeași, iar avertismentele, la
  // fel.
  const a = await cupolaCuInel(22), b = await cupolaCuInel(22, plata(6), 40, false, undefined, false, true);
  let n = 0;
  for (let x = a.X - 30; x <= a.X + 30; x += 0.5) {
    for (let y = a.Y - 30; y <= a.Y + 30; y += 0.5) {
      const rc = Math.hypot(x - a.X, y - a.Y);
      if (rc < 22.5 || rc > 30) continue;
      n++;
      assert.ok(Math.abs(b.cu(x, y) - a.cu(x, y)) <= 0.01, `(${x}, ${y}), raza ${rc.toFixed(2)}: cu profilul dublat ${b.cu(x, y)}, fără ${a.cu(x, y)}`);
    }
  }
  assert.ok(n > 1000, `${n} puncte pe inel`);
  assert.deepEqual(peste(b.avertismente), peste(a.avertismente));
});

test('21.C↑l-3: o ramă cu încă un profil exterior nu întoarce ocrotirea urechilor golului', async () => {
  // Recenzia lui 21.C↑l-2, constatarea 1: cazul de mai sus, cu o ramă (razele 51–55) care mai are un profil exterior, fără urechi.
  // Numărată de două ori, rama și golul ei întorceau par-imparul „celorlalte insule”: golul inelului ieșea insulă, deci urechea
  // golului era tăiată acolo, iar puntea ei scădea de la 2 la 1 mm.
  const o = await inelCuVecin(true, true);
  punteaInGol(o);
});
