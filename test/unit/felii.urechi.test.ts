/**
 * Urechile conturului feliilor (ADR 0394, „Taie în felii…”), după recenzia lotului: feliile ies la export și cu o freză a
 * conturului mai groasă decât urechea de pornire (21.C↑f), pe o buclă prea scurtă pentru patru urechi (21.C↑g), iar culoarul
 * unei urechi nu lasă lemn peste altă insulă a aceleiași felii (21.C↑h).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { executa, istoricNou } from '../../src/model/jurnal.ts';
import { comenziFelii, urechiCareIncap } from '../../src/cam/feliiPiese.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import type { Document, ElementNod, Operatie } from '../../src/model/document.ts';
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
 * (21.C↑j-2): programul de azi, fără zonă, pe care îl țin octet cu octet și probele zonelor (ADR 0350).
 */
const AMPRENTA_INEL_26_J = '58f4842f95a2ca0d';
/**
 * Amprentele martorilor (degroșarea Ø10), luate pe codul de dinaintea lui 21.C↑j: inelul de la 27 (discul urechilor se oprește
 * la 26,5), inelul de la 32 și insula de lângă culoar. Pe ele, discul nu intră în altă insulă: programul rămâne octet cu octet.
 */
const AMPRENTA_INEL_27 = '9ea288ffb0e0898d', AMPRENTA_INEL_32 = '8efa4df3d6a291aa', AMPRENTA_INSULA = '4110a0e60ed79680';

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

/**
 * O singură felie de 10: o cupolă de rază 10 (vârful la față) și, în jurul ei, un inel plat între razele `rInel` și `rExt`, înalt
 * de 1,5. Urechile cupolei au 2 mm, deci vârful lor (la −8) e peste inel (la −8,5). Degroșarea e cu `deg` (plata Ø6, implicit),
 * finisarea cu bila Ø6, dacă nu e scoasă. Suprafețele tăiate cu urechi și fără, centrul cupolei în lume și avertismentele
 * programului cu urechi.
 */
async function cupolaCuInel(rInel: number, deg: Liber = plata(6), rExt = 40, faraFinisare = false, zona?: Liber): Promise<{
  cu: (x: number, y: number) => number; fr: (x: number, y: number) => number; X: number; Y: number; avertismente: readonly string[];
  /** Amprenta programului cu urechi (IR-ul desfăcut, sha256, primele 16 cifre): aceeași, același G-code. */
  amprenta: string;
  /** Programul cu urechi. */
  program: Program;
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
  const df = doarFoaia(d, r.foi[0]!);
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
  return { cu, fr: sup(fara, false), X: 40 + c, Y: 40 + c, avertismente, amprenta, program: program! };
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
