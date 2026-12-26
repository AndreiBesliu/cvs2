/**
 * Felia 10.9↑g-8 (ADR 0032 §5 a): lângă o tăietură care nu e profil (buzunarul cu frezele lui de rest, V-carve-ul, teșirea,
 * găurirea, textura, perna), o degajare se judecă față de ce taie vecina de fapt (conturul ei desenat, plus cât iese freza
 * peste el), cu pragul R + peste + 1: între crestătură și golul vecinei rămâne 1 mm de material. Pragul lui g-7, (D + D_b) / 2
 * + 1 față de bucla vecinei, presupunea că fanta ei e bucla ± D_b / 2: adevărat doar la profile.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import type { Document, Operatie } from '../../src/model/document.ts';
import { docDin, ID } from './ajutor-document.ts';
import { judecaFoaia } from '../oracles/degajari.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';

type Forma = Parameters<typeof docDin>[1]['forma'];
type Vecina = { readonly forma: Forma; readonly x: number; readonly y: number; readonly op: (o: Operatie) => Operatie };

/**
 * A, o gaură 30 × 30 la (10; 10), tăiată pe interior cu Ø12 și cu degajări dog-bone; vecina C, cu operația dată. Pe hârtie:
 * colțul din dreapta-sus al găurii e V = (40; 40), drumul degajării merge din Q = (34; 34) spre colț, până în
 * E = V − (6/√2)(1; 1) = (35,7574; 35,7574); discul ei atinge V.
 */
function documentCuVecina(v: Vecina, dA = 12): Document {
  const d = docDin({ latime: 140, inaltime: 140, grosime: 12 },
    { id: 'A', forma: { tip: 'dreptunghi', latime: 30, inaltime: 30, razaColt: 0 }, matrice: { ...ID, e: 10, f: 10 } },
    { id: 'C', forma: v.forma, matrice: { ...ID, e: v.x, f: v.y } });
  return {
    ...d,
    piese: d.piese.map((p) => ({
      ...p,
      operatii: p.operatii.map((o) => (p.id === 'A'
        ? { ...o, latura: 'interior' as const, adancime: 12, pas: 6, scula: { ...o.scula, diametru: dA, numar: 1 }, colturi: { tip: 'dog-bone' as const } }
        : v.op(o))),
    })),
  };
}

const COLT = '(40.000, 40.000)';

function omise(doc: Document): string[] {
  const j = programDinDocument(doc);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return [];
  return j.avertismente.filter((a) => a.startsWith('A/A') && a.includes('prea aproape de altă buclă')).map((a) => a.replace(/^.*colțul /, '').replace(/:.*$/, ''));
}

/** Verdictul oracolului pe colțul din dreapta-sus al găurii (cu raza porții dată; fiecare tăietură se judecă cu a ei). */
function verdictOracol(doc: Document, Rpoarta: number): string {
  const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
  const j = judecaFoaia(reg, Rpoarta, { latime: 140, inaltime: 140 }, new Map());
  const c = (j.colturi.get('A/A|interior|0') ?? []).find((q) => q.V.x > 39 && q.V.y > 39);
  assert.ok(c, 'colțul din dreapta-sus al găurii');
  return c!.verdict;
}

/** Buzunarul C, 20 × 20 la (40 + g; 40 + g), cu freza principală dată și o freză de rest Ø1,5, prin foaie. */
const buzunar = (g: number, d = 6): Vecina => ({
  forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 }, x: 40 + g, y: 40 + g,
  op: (o) => ({
    ...o, tip: 'buzunar', latura: 'interior', adancime: 12, pas: 6, pasLateral: d * 0.4, scula: { ...o.scula, diametru: d, numar: 2 },
    rest: [{ scula: { ...o.scula, diametru: 1.5, numar: 3 }, pasLateral: 0.6 }],
  }),
});

test('felia 10.9↑g-8 (cazul A al recenziei lui g-7): lângă un buzunar cu rest, degajarea ține 1 mm de conturul lui', () => {
  // Colțul lui C e la (40 + g; 40 + g): E e la (6/√2 + g)·√2 = 6 + g√2 de el, deci între disc și colțul buzunarului
  // rămâne g√2 (restul scoate până în colț). Se cere ≥ 1: g ≥ 0,7071. Pe g-7 (pragul 10 față de bucla Ø6, la 3 de contur),
  // la 0,05 rămâneau 0,38 mm, iar la 0,3, 0,74.
  assert.deepEqual(omise(documentCuVecina(buzunar(0.05))), [COLT], 'g = 0,05');
  assert.deepEqual(omise(documentCuVecina(buzunar(0.3))), [COLT], 'g = 0,3');
  assert.deepEqual(omise(documentCuVecina(buzunar(0.65))), [COLT], 'g = 0,65: rămân 0,92 mm');
  assert.deepEqual(omise(documentCuVecina(buzunar(0.75))), [], 'g = 0,75: rămân 1,06 mm');
  // Cu freza principală egală (Ø12 + rest), tot conturul: defectul era mai vechi decât g-7.
  assert.deepEqual(omise(documentCuVecina(buzunar(0.05, 12))), [COLT], 'Ø12 + rest, g = 0,05');
  assert.deepEqual(omise(documentCuVecina(buzunar(0.75, 12))), [], 'Ø12 + rest, g = 0,75');
});

test('felia 10.9↑g-8 (cazul B): lângă un V-carve, degajarea ține 1 mm de conturul lui (V-ul taie la față până în colț)', () => {
  const vcarve = (s: number): Vecina => ({
    forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 }, x: 40 + s, y: 40 + s,
    op: (o) => ({ ...o, tip: 'vcarve', latura: 'interior', adancime: 3, pas: 3, scula: { ...o.scula, diametru: 6, numar: 2, forma: { tip: 'v', unghi: 90 } } }),
  });
  assert.deepEqual(omise(documentCuVecina(vcarve(0.05))), [COLT], 's = 0,05: rămân 0,07 mm');
  assert.deepEqual(omise(documentCuVecina(vcarve(0.65))), [COLT]);
  assert.deepEqual(omise(documentCuVecina(vcarve(0.75))), []);
});

test('felia 10.9↑g-8: lângă un colț ascuțit de 40° al unui buzunar cu rest, pragul e tot față de conturul desenat', () => {
  // C, un triunghi isoscel cu vârful spre V, pe diagonală, la w de V: vârful (40 + w/√2; 40 + w/√2), unghiul de 40°,
  // înălțimea 20. Discul degajării e la w de vârf; bucla frezei Ø6 a buzunarului stă la 3 / sin 20° = 8,77 mm în spatele
  // vârfului, deci pragul lui g-7 (10) față de ea lăsa degajarea și la w = 0,3, unde restul Ø1 scoate până aproape de vârf.
  const triunghi = (w: number): Vecina => {
    const a = 20 * Math.tan((20 * Math.PI) / 180);
    // În sistemul lui: vârful în (0; 0), baza la distanța 20 pe bisectoarea (1; 1)/√2.
    const u = { x: Math.SQRT1_2, y: Math.SQRT1_2 }, n = { x: -Math.SQRT1_2, y: Math.SQRT1_2 };
    const b1 = { x: 20 * u.x + a * n.x, y: 20 * u.y + a * n.y }, b2 = { x: 20 * u.x - a * n.x, y: 20 * u.y - a * n.y };
    return {
      forma: { tip: 'cale', inchis: true, varfuri: [{ x: 0, y: 0 }, b2, b1].map((p) => ({ p, s: { tip: 'L' as const } })) } as unknown as Forma,
      x: 40 + w * Math.SQRT1_2, y: 40 + w * Math.SQRT1_2,
      op: (o) => ({
        ...o, tip: 'buzunar', latura: 'interior', adancime: 12, pas: 6, pasLateral: 2.4, scula: { ...o.scula, diametru: 6, numar: 2 },
        rest: [{ scula: { ...o.scula, diametru: 1, numar: 3 }, pasLateral: 0.4 }],
      }),
    };
  };
  assert.deepEqual(omise(documentCuVecina(triunghi(0.3))), [COLT], 'w = 0,3');
  assert.deepEqual(omise(documentCuVecina(triunghi(0.9))), [COLT], 'w = 0,9');
  assert.deepEqual(omise(documentCuVecina(triunghi(1.1))), [], 'w = 1,1');
});

test('felia 10.9↑g-8: o găurire se vede (bucla unei ciocăniri e degenerată, dar cercul ei e gol)', () => {
  // A, cu Ø3: E = V − (1,5/√2)(1; 1); C, un cerc Ø6 găurit cu Ø6, cu marginea la w de V, pe diagonală: discul degajării e la
  // w de gaură. Pe g-7, găurirea nu exista pentru degajări: la w = 0,3, crestătura rămânea la 0,3 mm de gaura găurită.
  const gaura = (w: number): Vecina => {
    const c = 40 + (w + 3) * Math.SQRT1_2;
    return {
      forma: { tip: 'cerc', raza: 3 }, x: c, y: c,
      op: (o) => ({ ...o, tip: 'gaurire', latura: 'interior', adancime: 12, pas: 3, scula: { ...o.scula, diametru: 6, numar: 2 } }),
    };
  };
  assert.deepEqual(omise(documentCuVecina(gaura(0.3), 3)), [COLT], 'w = 0,3');
  assert.deepEqual(omise(documentCuVecina(gaura(0.9), 3)), [COLT], 'w = 0,9');
  assert.deepEqual(omise(documentCuVecina(gaura(1.1), 3)), [], 'w = 1,1');
});

test('felia 10.9↑g-8: oracolul vede tăieturile neprofil și dă verdictul aplicației (buzunarul cu rest)', () => {
  for (const [g, asteptat] of [[0.05, 'nu'], [0.3, 'nu'], [0.65, 'nu'], [0.75, 'da'], [2, 'da']] as const) {
    const doc = documentCuVecina(buzunar(g));
    const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
    assert.deepEqual(reg.neprofile?.map((n) => [n.idLume, n.tip, n.peste]), [['C/C', 'buzunar', 0]], 'buzunarul e în regiune');
    for (const Rpoarta of [6, 3]) assert.equal(verdictOracol(doc, Rpoarta), asteptat, `g = ${g}, R ${Rpoarta}`);
    assert.equal(omise(doc).length, asteptat === 'nu' ? 1 : 0, `g = ${g}: aplicația`);
  }
});

/** C, un pătrat 20 × 20 cu colțul la V + (w + peste)/√2 · (1; 1): discul degajării e la w de ce iese peste conturul lui. */
const patratPeDiagonala = (w: number, peste: number, op: (o: Operatie) => Operatie): Vecina => {
  const c = 40 + (w + peste) * Math.SQRT1_2;
  return { forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 }, x: c, y: c, op };
};

test('felia 10.9↑g-8: lângă o pernă ridicată, degajarea ține 1 mm de marginea din afară a benzii (marginea 8)', () => {
  const perna = (o: Operatie): Operatie => ({
    ...o, tip: 'tesire', latura: 'interior', adancime: 4, pas: 2, pasLateral: 0.5, scula: { ...o.scula, numar: 3, diametru: 6, forma: { tip: 'bila' } },
    tesire: { sectiune: { fel: 'v', unghi: 90 } }, perna: { sens: 'ridicat', inaltime: 'distanta', margine: 8 },
  } as unknown as Operatie);
  for (const [w, omisa] of [[0.3, true], [0.9, true], [1.1, false]] as const) {
    const doc = documentCuVecina(patratPeDiagonala(w, 8, perna));
    assert.deepEqual(omise(doc), omisa ? [COLT] : [], `w = ${w}`);
    const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
    assert.deepEqual(reg.neprofile?.map((n) => [n.tip, n.peste]), [['tesire', 8]]);
    assert.equal(verdictOracol(doc, 6), omisa ? 'nu' : 'da', `oracolul, w = ${w}`);
  }
});

test('felia 10.9↑g-8: lângă o textură „Centrul pe desen”, degajarea ține 1 mm de cât iese ea peste contur', () => {
  // Bila Ø6 la 0,8 mm: raza tăieturii la față √(0,8 · 5,2) = 2,0396 (ADR 0307 §3), peste conturul desenat.
  const r = Math.sqrt(0.8 * 5.2);
  const textura = (o: Operatie): Operatie => ({
    ...o, tip: 'textura', latura: 'interior', adancime: 0.8, pas: 1, pasLateral: 3.5, scula: { ...o.scula, numar: 3, diametru: 6, forma: { tip: 'bila' } },
    textura: { unghi: 30, lungimeMin: 5, lungimeMax: 9, suprapunere: 1, adancimeMin: 0.3, samanta: 77, forma: 'v', margine: 'centru' },
  } as unknown as Operatie);
  for (const [w, omisa] of [[0.3, true], [0.9, true], [1.1, false]] as const) {
    const doc = documentCuVecina(patratPeDiagonala(w, r, textura));
    assert.deepEqual(omise(doc), omisa ? [COLT] : [], `w = ${w}`);
    const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
    assert.equal(reg.neprofile?.length, 1);
    assert.ok(Math.abs((reg.neprofile?.[0]?.peste ?? 0) - r) < 1e-12, 'peste = raza tăieturii la față');
    assert.equal(verdictOracol(doc, 6), omisa ? 'nu' : 'da', `oracolul, w = ${w}`);
  }
});

test('felia 10.9↑g-8: oracolul dă verdictul aplicației și lângă V-carve, găurire și colțul de 40° (pragul R + 1, la contur)', () => {
  const vc = (s: number): Vecina => ({
    forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 }, x: 40 + s, y: 40 + s,
    op: (o) => ({ ...o, tip: 'vcarve', latura: 'interior', adancime: 3, pas: 3, scula: { ...o.scula, diametru: 6, numar: 2, forma: { tip: 'v', unghi: 90 } } }),
  });
  for (const [s, v] of [[0.05, 'nu'], [0.65, 'nu'], [0.75, 'da']] as const) assert.equal(verdictOracol(documentCuVecina(vc(s)), 6), v, `V-carve, s = ${s}`);
  const gaura = (w: number): Vecina => {
    const c = 40 + (w + 3) * Math.SQRT1_2;
    return {
      forma: { tip: 'cerc', raza: 3 }, x: c, y: c,
      op: (o) => ({ ...o, tip: 'gaurire', latura: 'interior', adancime: 12, pas: 3, scula: { ...o.scula, diametru: 6, numar: 2 } }),
    };
  };
  for (const [w, v] of [[0.3, 'nu'], [0.9, 'nu'], [1.1, 'da']] as const) assert.equal(verdictOracol(documentCuVecina(gaura(w), 3), 1.5), v, `găurirea, w = ${w}`);
});
