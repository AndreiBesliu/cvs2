/**
 * Felia 10.9↑g-9 (ADR 0032 §5 a, precizarea din 26.12): vecinele care nu sunt profile și taie dincolo de conturul lor desenat.
 * - **Incrustația cu pereți drepți:** locașul e desenul închis cu ρ = max(0, r_dop − c) (umple colțurile intrânde) și, cu umărul
 *   spre exterior, nivelul de sus e desenul lărgit cu lățimea umărului (ADR 0175 §3). Degajarea se măsoară față de locaș.
 * - **Finisarea și degroșarea reliefului:** taie în dreptunghiul reliefului; cu marginea „trece”, freza iese peste el.
 * - **Găurirea:** freza (sau burghiul băncii) e cu până la 0,02 mm mai mare decât cercul, iar burghiul cade la 0,01 de centru.
 * Peste tot, între crestătura degajării și golul vecinei rămâne 1 mm (pragul R + 1, față de ce taie vecina).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document, Operatie } from '../../src/model/document.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import { docDin, ID } from './ajutor-document.ts';
import { judecaFoaia } from '../oracles/degajari.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';

type Forma = Parameters<typeof docDin>[1]['forma'];
type Vecina = { readonly forma: Forma; readonly x: number; readonly y: number; readonly op: (o: Operatie) => Operatie };

/** A, gaura 30 × 30 la (10; 10), pe interior cu Ø`dA`, cu dog-bone: discul degajării din dreapta-sus atinge V = (40; 40). */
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

function omise(doc: Document, resurse?: ResurseRelief): string[] {
  const j = programDinDocument(doc, REGIM_IMPLICIT, 0, false, undefined, resurse);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return [];
  return j.avertismente.filter((a) => a.startsWith('A/A') && a.includes('prea aproape de altă buclă')).map((a) => a.replace(/^.*colțul /, '').replace(/:.*$/, ''));
}

function verdictOracol(doc: Document, Rpoarta: number): string {
  const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
  const j = judecaFoaia(reg, Rpoarta, { latime: 140, inaltime: 140 }, new Map());
  const c = (j.colturi.get('A/A|interior|0') ?? []).find((q) => q.V.x > 39 && q.V.y > 39);
  assert.ok(c, 'colțul din dreapta-sus al găurii');
  return c!.verdict;
}

/** Incrustația cu pereți drepți: locașul Ø3, dopul Ø`dDop`, jocul lateral 0,1, dopul ridicat; umărul, dacă e dat. */
const incrustatie = (dDop: number, umar?: { readonly latime: number }) => (o: Operatie): Operatie => ({
  ...o, tip: 'buzunar', latura: 'interior', adancime: 12, pas: 3, pasLateral: 1.2, scula: { ...o.scula, diametru: 3, numar: 2 },
  incrustatie: {
    fel: 'drept', jocLateral: 0.1, dop: 'ridicat', sprijin: umar ? 'umar' : 'fund', joc: 0.5, fierastrau: 2, margine: 5,
    frezeDop: [{ scula: { ...o.scula, diametru: dDop, numar: 3 }, pasLateral: dDop * 0.4 }],
    ...(umar ? { treapta: { adancime: 3, latime: umar.latime, spre: 'exterior' } } : {}),
  },
} as unknown as Operatie);

test('felia 10.9↑g-9 (cazul 1 al recenziei lui g-8): umărul spre exterior al unei incrustații drepte iese peste desen', () => {
  // C, pătratul 20 × 20 la (40 + g; 40 + g); umărul de 2 mm: nivelul de sus e pătratul lărgit cu 2 (ρ = 2,9 nu schimbă un
  // contur convex), deci colțul lui e un arc de rază 2 în jurul colțului desenului, la g√2 − 2 de V. Se cere ≥ 1: g ≥ 2,1213.
  // Pe g-8 (desenul, fără umăr), degajarea rămânea de la g√2 ≥ 1: la g = 0,9, treapta intra 0,73 mm în crestătură.
  const umar = (g: number): Vecina => ({ forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 }, x: 40 + g, y: 40 + g, op: incrustatie(6, { latime: 2 }) });
  assert.deepEqual(omise(documentCuVecina(umar(0.9))), [COLT], 'g = 0,9: treapta trece de crestătură');
  assert.deepEqual(omise(documentCuVecina(umar(2))), [COLT], 'g = 2: rămân 0,83 mm');
  assert.deepEqual(omise(documentCuVecina(umar(2.2))), [], 'g = 2,2: rămân 1,11 mm');
  // Și cu Ø3 la A (crestătura mică): același prag față de locaș.
  assert.deepEqual(omise(documentCuVecina(umar(2), 3)), [COLT], 'A Ø3, g = 2');
  assert.deepEqual(omise(documentCuVecina(umar(2.2), 3)), [], 'A Ø3, g = 2,2');
});

test('felia 10.9↑g-9 (cazul 2): fără umăr, închiderea locașului umple colțul intrând al desenului spre crestătură', () => {
  // C, un L cu colțul intrând P = V + w(1; 1)/√2, cu sfertul lipsă spre V; dopul Ø8, deci ρ = 3,9: locașul umple colțul cu un
  // arc de rază 3,9, care iese spre V cu ρ(√2 − 1) = 1,6154 peste P. Discul degajării (A Ø3) atinge V: între el și locaș
  // rămân w − 1,6154; se cere ≥ 1, deci w ≥ 2,6154. Față de desen (g-8), cea mai apropiată e latura orizontală a L-ului, la
  // (w + R)/√2 − R de disc (R = 1,5): degajarea rămânea de la w ≥ 2,0355. Laturile, la w = 2,7, sunt la 1,47 (arcul e mai aproape).
  const L = (w: number): Vecina => {
    const p = 40 + w * Math.SQRT1_2;
    const v: ReadonlyArray<readonly [number, number]> = [[0, -10], [10, -10], [10, 10], [-10, 10], [-10, 0], [0, 0]];
    return {
      forma: { tip: 'cale', inchis: true, varfuri: v.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' as const } })) } as unknown as Forma,
      x: p, y: p, op: incrustatie(8),
    };
  };
  assert.deepEqual(omise(documentCuVecina(L(2.1), 3)), [COLT], 'w = 2,1: rămân 0,48 mm');
  assert.deepEqual(omise(documentCuVecina(L(2.5), 3)), [COLT], 'w = 2,5: rămân 0,88 mm');
  assert.deepEqual(omise(documentCuVecina(L(2.7), 3)), [], 'w = 2,7: rămân 1,08 mm');
});

test('felia 10.9↑g-9: oracolul judecă incrustația dreaptă între marginile pe hârtie ale locașului (umărul)', () => {
  // Locașul (ce măsoară aplicația) e între desenul lărgit cu s și desenul lărgit cu ρ + s (felia g-10: marginea de jos e s, nu
  // max(0, s − R_locaș), care ține de tăietură, nu de locaș): sub prima, „nu”; peste a doua, „da”; între, oricare. Cu s = 2,
  // ρ = 2,9: „nu” sub g√2 = 3.
  const umar = (g: number): Vecina => ({ forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 }, x: 40 + g, y: 40 + g, op: incrustatie(6, { latime: 2 }) });
  assert.equal(verdictOracol(documentCuVecina(umar(0.9)), 6), 'nu', 'g = 0,9');
  assert.equal(verdictOracol(documentCuVecina(umar(4.2)), 6), 'da', 'g = 4,2: peste ρ + s + 1 = 5,9');
  assert.equal(verdictOracol(documentCuVecina(umar(2)), 6), 'nu', 'g = 2: sub s + 1');
  assert.equal(verdictOracol(documentCuVecina(umar(2.2)), 6), 'banda', 'g = 2,2: între margini');
  assert.equal(omise(documentCuVecina(umar(4.2))).length, 0, 'aplicația, g = 4,2');
});

test('felia 10.9↑g-9: găurirea iese cu 0,02 mm peste cerc (toleranța frezei, căderea burghiului băncii)', () => {
  // A Ø3; C, un cerc Ø6 găurit cu Ø6, cu marginea la w de V pe diagonală: între disc și gaură rămân w − 0,02.
  const gaura = (w: number): Vecina => {
    const c = 40 + (w + 3) * Math.SQRT1_2;
    return {
      forma: { tip: 'cerc', raza: 3 }, x: c, y: c,
      op: (o) => ({ ...o, tip: 'gaurire', latura: 'interior', adancime: 12, pas: 3, scula: { ...o.scula, diametru: 6, numar: 2 } }),
    };
  };
  assert.deepEqual(omise(documentCuVecina(gaura(1.01), 3)), [COLT], 'w = 1,01: rămân 0,99 mm');
  assert.deepEqual(omise(documentCuVecina(gaura(1.03), 3)), [], 'w = 1,03');
  assert.equal(verdictOracol(documentCuVecina(gaura(1.01), 3), 1.5), 'nu', 'oracolul, w = 1,01');
  assert.equal(verdictOracol(documentCuVecina(gaura(1.03), 3), 1.5), 'da', 'oracolul, w = 1,03');
});

/** Un relief plat de 20 × 20 (40 × 40 celule de 0,5, la 2 mm), cu dalele lui. */
async function reliefPlat(): Promise<{ readonly amprenta: string; readonly resurse: ResurseRelief }> {
  const v = new Float64Array(40 * 40).fill(2);
  const s = await stratDinGrila(v, 40, 40);
  return { amprenta: s.amprenta, resurse: { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } } };
}

/**
 * O piesă cu gaura A (30 × 30, pe interior cu Ø12, dog-bone) și relieful (dreptunghiul [0; 20]², finisat cu bila Ø4), pusă la
 * (40; 40): colțul relief e la (40; 40), V la (40 − g; 40 − g).
 */
function documentCuRelief(amprenta: string, g: number, margine: 'perete' | 'trece'): Document {
  const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const d = {
    schema: 47, rev: 0,
    piese: [{
      id: 'p',
      radacina: {
        tip: 'grup', id: 'g', matrice: { ...I },
        copii: [
          { tip: 'element', id: 'a', forma: { tip: 'dreptunghi', latime: 30, inaltime: 30, razaColt: 0 }, matrice: { ...I, e: -30 - g, f: -30 - g } },
          { tip: 'element', id: 'r', forma: { tip: 'relief', nx: 40, ny: 40, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: amprenta }] }, matrice: { ...I } },
        ],
      },
      operatii: [
        { id: 'A', tip: 'profil', noduri: ['a'], scula: { numar: 1, nume: 'freza plata', diametru: 12 }, latura: 'interior', sens: 'urcare', adancime: 12, pas: 6,
          urechi: null, rampa: null, intrari: null, colturi: { tip: 'dog-bone' } },
        { id: 'f', tip: 'finisare', noduri: ['r'], scula: { numar: 2, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie', sens: 'urcare',
          adancime: 10, pas: 6, pasLateral: 0.5, finisare: { unghi: 0, ...(margine === 'trece' ? { margine } : {}) }, urechi: null, rampa: null, intrari: null, colturi: null },
      ],
    }],
    foi: [{ id: 'f1', stoc: { latime: 140, inaltime: 140, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

const omiseRelief = (doc: Document, resurse: ResurseRelief): string[] => {
  const j = programDinDocument(doc, REGIM_IMPLICIT, 0, false, undefined, resurse);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return [];
  return j.avertismente.filter((a) => a.includes('prea aproape de altă buclă')).map((a) => a.replace(/^.*colțul /, '').replace(/:.*$/, ''));
};

test('felia 10.9↑g-9: finisarea reliefului e vecină pentru degajări (dreptunghiul lui; cu „trece”, felia g-10)', async () => {
  const { amprenta, resurse } = await reliefPlat();
  // Cu „perete”, freza taie până în dreptunghi: între discul degajării (care atinge V) și relief rămân g√2; se cere ≥ 1.
  // Înainte, relieful nu era vecină: degajarea rămânea și la g = 0,3 (0,42 mm de relief).
  const colt = (g: number): string => `(${(40 - g).toFixed(3)}, ${(40 - g).toFixed(3)})`;
  assert.deepEqual(omiseRelief(documentCuRelief(amprenta, 0.3, 'perete'), resurse), [colt(0.3)], 'perete, g = 0,3');
  assert.deepEqual(omiseRelief(documentCuRelief(amprenta, 0.65, 'perete'), resurse), [colt(0.65)], 'perete, g = 0,65');
  assert.deepEqual(omiseRelief(documentCuRelief(amprenta, 0.75, 'perete'), resurse), [], 'perete, g = 0,75');
  // Cu „trece”, felia g-10: grila lărgită cu R, cu colțuri drepte (bila Ø4: (g − 2)√2 ≥ 3); la 3,6, omisă (pe g-9, primită).
  assert.deepEqual(omiseRelief(documentCuRelief(amprenta, 3.6, 'trece'), resurse), [colt(3.6)], 'trece, g = 3,6');
  assert.deepEqual(omiseRelief(documentCuRelief(amprenta, 4.2, 'trece'), resurse), [], 'trece, g = 4,2');
});
