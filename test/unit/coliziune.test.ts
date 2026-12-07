/**
 * Judecata coliziunii a aplicației (`src/sim/coliziune.ts`, ADR 0392 §2, felia 21.A↑a), pe aceleași programe ca oracolul
 * (`coliziune.oracol.test.ts`): valorile pe hârtie, apoi aceleași atingeri ca oracolul (părțile și lipsa cea mai mare), plus filtrul
 * (un program fără mutări sub prag nu se simulează) și frezele fără lungime liberă (nu se judecă).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Miscare, Program, Scula } from '../../src/ir/ir.ts';
import { judecaColiziunea, type AnsambluSim, type MasinaSim, type RezultatColiziune } from '../../src/sim/coliziune.ts';
import { judecaColiziunea as judecaOracol, type AnsambluO } from '../oracles/coliziune.ts';
import { bucatiBuzunar, bucatiVale, gcodeDinBucati, type OptiuniVale, type Punct } from './ajutor-coliziune.ts';

const MASINA: MasinaSim = { mandrina: { fel: 'cilindru', diametru: 32, inaltime: 20 }, motor: 80, marja: 1 };
const CON: MasinaSim = { ...MASINA, mandrina: { fel: 'con', jos: 12, sus: 32, inaltime: 20 } };
const PLATA6: Scula = { numar: 1, nume: 'plată Ø6', diametru: 6, forma: { tip: 'plata' } };
const PLATA10: Scula = { numar: 2, nume: 'plată Ø10', diametru: 10, forma: { tip: 'plata' } };

function miscari(bucati: readonly (readonly Punct[])[]): Miscare[] {
  const out: Miscare[] = [];
  for (const b of bucati) {
    if (b.length === 0) continue;
    out.push({ tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: b[0]![0], Y: b[0]![1] } });
    for (const [x, y, z] of b) out.push({ tip: 'taiere', la: { X: x, Y: y, Z: z }, avans: 1000 });
    out.push({ tip: 'rapida', la: { Z: 5 } });
  }
  return out;
}

const program = (scula: Scula, bucati: readonly (readonly Punct[])[], apoi?: { scula: Scula; bucati: readonly (readonly Punct[])[] }): Program => ({
  axe: ['X', 'Y', 'Z'], scula, turatie: 18000, zSigur: 5,
  miscari: [...miscari(bucati), ...(apoi ? [{ tip: 'schimba-scula' as const, scula: apoi.scula, turatie: 18000 }, ...miscari(apoi.bucati)] : [])],
});

const judeca = (latime: number, p: Program, freze: Record<number, AnsambluSim>, m: MasinaSim = MASINA): RezultatColiziune =>
  judecaColiziunea({ foaie: { latime, inaltime: latime }, program: p, freze: new Map(Object.entries(freze).map(([k, v]) => [Number(k), v])), masina: m });

function maxime(r: RezultatColiziune): Record<string, number> {
  assert.ok(r.judecata, r.judecata ? '' : r.motiv);
  const out: Record<string, number> = {};
  for (const a of r.atingeri) out[a.parte] = Math.max(out[a.parte] ?? 0, a.maxima.lipsa);
  return out;
}

const PLONJARE: Punct[][] = [[[30, 30, -30]]];
const vale = (panta: number): OptiuniVale => ({ cx: 50, adancime: 30, jumFund: 10, panta, R: 3, pas: 6, y0: -20, y1: 120, peste: 2 });

/** Aceleași atingeri ca oracolul (pe partea lui de grilă, la 0,5 mm): părțile, lipsa cea mai mare la 0,05 mm. */
function caOracolul(latime: number, programe: { bucati: Punct[][]; scula: Scula; a: AnsambluSim }[], m: MasinaSim, r: RezultatColiziune): void {
  const o = judecaOracol(
    { x0: 0, y0: 0, latime, inaltime: latime, celula: 0.5 },
    programe.map((p) => ({
      text: gcodeDinBucati(p.bucati),
      ansamblu: { scula: { tip: 'plata', diametru: p.scula.diametru }, lungime: p.a.lungime, ...(p.a.tais !== undefined ? { tais: p.a.tais } : {}) } satisfies AnsambluO,
    })),
    m,
  );
  const dinOracol: Record<string, number> = {};
  for (const a of o.maxime) dinOracol[a.parte] = Math.max(dinOracol[a.parte] ?? 0, a.lipsa);
  const aici = maxime(r);
  assert.deepEqual(Object.keys(aici).sort(), Object.keys(dinOracol).sort(), 'aceleași părți ating');
  for (const k of Object.keys(aici)) assert.ok(Math.abs(aici[k]! - dinOracol[k]!) <= 0.05, `${k}: ${aici[k]} față de oracol ${dinOracol[k]}`);
}

test('plonjarea la −30: coada (tăiș 10) lipsește cu 21, mandrina cu 6, motorul n-atinge; ca oracolul', () => {
  const a: AnsambluSim = { tais: 10, lungime: 25 };
  const r = judeca(60, program(PLATA6, PLONJARE), { 1: a });
  assert.deepEqual(maxime(r), { coada: 21, mandrina: 6 });
  caOracolul(60, [{ bucati: PLONJARE, scula: PLATA6, a }], MASINA, r);
  // Prima atingere a mandrinei: imediat sub −24 (bucățile au cel mult 1 mm), cu lipsa mică.
  const prima = r.judecata ? r.atingeri.find((x) => x.parte === 'mandrina')!.prima : null;
  assert.ok(prima && prima.z < -24 && prima.z >= -25.01 && prima.lipsa < 1.01, JSON.stringify(prima));
});

test('filtrul: fără nicio mutare sub prag, nimic nu se simulează (celula null); o freză fără lungime liberă nu se judecă', () => {
  const r = judeca(60, program(PLATA6, PLONJARE), { 1: { lungime: 35 } });
  assert.deepEqual(r, { judecata: true, atingeri: [], celula: null });
  assert.deepEqual(judeca(60, program(PLATA6, PLONJARE), {}), { judecata: true, atingeri: [], celula: null });
});

test('buzunarul adânc 20 × 20 × 30: mandrina lipsește cu 6; de 50: motorul cu 6 și mandrina cu 26; ca oracolul', () => {
  const b30 = bucatiBuzunar({ cx: 30, cy: 30, latura: 20, adancime: 30, pas: 6, R: 3, peste: 3 });
  const r30 = judeca(60, program(PLATA6, b30), { 1: { lungime: 25 } });
  assert.deepEqual(maxime(r30), { mandrina: 6 });
  caOracolul(60, [{ bucati: b30, scula: PLATA6, a: { lungime: 25 } }], MASINA, r30);
  // Fără coadă, mandrina e partea cea mai joasă: prima atingere vine în plonjarea treptei de −30, imediat sub −24 (marja).
  const prima = r30.judecata ? r30.atingeri.find((x) => x.parte === 'mandrina')!.prima : null;
  assert.ok(prima && prima.z < -24 && prima.z >= -25.01, JSON.stringify(prima));
  const b50 = bucatiBuzunar({ cx: 30, cy: 30, latura: 20, adancime: 50, pas: 10, R: 3, peste: 3 });
  const r50 = judeca(60, program(PLATA6, b50), { 1: { lungime: 25 } });
  assert.deepEqual(maxime(r50), { mandrina: 26, motorul: 6 });
});

test('valea îngustă (panta 3): mandrina lipsește cu 6, coada (tăiș 12) nu; ca oracolul', () => {
  const b = bucatiVale(vale(3)), a: AnsambluSim = { tais: 12, lungime: 25 };
  const r = judeca(100, program(PLATA6, b), { 1: a });
  assert.deepEqual(maxime(r), { mandrina: 6 });
  caOracolul(100, [{ bucati: b, scula: PLATA6, a }], MASINA, r);
});

test('valea largă (panta 1), mai adâncă decât tăișul și decât L: nimic; conul încape în valea îngustă; ca oracolul', () => {
  const a: AnsambluSim = { tais: 12, lungime: 25 };
  const larga = bucatiVale(vale(1));
  const r = judeca(100, program(PLATA6, larga), { 1: a });
  assert.deepEqual(maxime(r), {});
  assert.ok(r.judecata && r.celula !== null, 'mutările de sub prag s-au simulat');
  caOracolul(100, [{ bucati: larga, scula: PLATA6, a }], MASINA, r);
  const ingusta = bucatiVale(vale(3));
  assert.deepEqual(maxime(judeca(100, program(PLATA6, ingusta), { 1: { lungime: 25 } }, CON)), {});
});

test('două freze la rând: lemnul scos de prima nu mai atinge mandrina celei de-a doua; singură, a doua lipsește cu 6', () => {
  const golire = bucatiBuzunar({ cx: 60, cy: 60, latura: 100, adancime: 30, pas: 6, R: 5, peste: 5 });
  const plonjare: Punct[][] = [[[60, 60, -30]]];
  const r = judeca(120, program(PLATA10, golire, { scula: PLATA6, bucati: plonjare }), { 2: { lungime: 40 }, 1: { lungime: 25 } });
  assert.deepEqual(maxime(r), {});
  const singura = judeca(120, program(PLATA6, plonjare), { 1: { lungime: 25 } });
  assert.deepEqual(maxime(singura), { mandrina: 6 });
  const at = singura.judecata ? singura.atingeri[0]! : null;
  assert.equal(at?.numar, 1);
});

test('eticheta dă operația și elementul atingerii', () => {
  const p = program(PLATA6, PLONJARE);
  const cuEticheta: Program = { ...p, miscari: [{ tip: 'eticheta', text: 'gaura', element: 'e7', operatie: 'p1/o2' }, ...p.miscari] };
  const r = judeca(60, cuEticheta, { 1: { lungime: 25 } });
  assert.ok(r.judecata);
  assert.equal(r.atingeri.length, 1);
  assert.equal(r.atingeri[0]!.operatie, 'p1/o2');
  assert.equal(r.atingeri[0]!.element, 'e7');
});

test('coada mai groasă decât freza (Ø14 pe Ø6, tăiș 12) atinge peretele văii înguste; cu Ø6, nu', () => {
  // Pe fund, lângă perete: peretele la d e la −30 + 3·(d − 3); în raza cozii (7 + 1 + 0,177) e la −14,47, peste −30 + 12 − 1.
  const b = bucatiVale(vale(3));
  const groasa = maxime(judeca(100, program(PLATA6, b), { 1: { tais: 12, lungime: 25, coada: 14 } }));
  assert.ok(groasa.coada !== undefined && groasa.coada > 4 && groasa.coada < 5.2, JSON.stringify(groasa));
  assert.equal(maxime(judeca(100, program(PLATA6, b), { 1: { tais: 12, lungime: 25 } })).coada, undefined);
});

test('arcele (cerc întreg, pe trepte, ca G3): buzunarul rotund de 30 lipsește la mandrină cu 6; ca oracolul', () => {
  // Inele de rază 8, 5, 2 în jurul (30, 30), la fiecare treaptă de 6 până la −30, cu freza Ø6.
  const mi: Miscare[] = [{ tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 38, Y: 30 } }];
  const g = ['G21', 'G90', 'G94', 'G0 Z5', 'G0 X38.0000 Y30.0000'];
  for (let z = -6; z >= -30; z -= 6) {
    for (const r of [8, 5, 2]) {
      mi.push({ tip: 'taiere', la: { X: 30 + r, Y: 30, Z: z }, avans: 1000 }, { tip: 'arc', la: { X: 30 + r, Y: 30 }, centru: { x: 30, y: 30 }, sens: 'trigonometric', avans: 1000 });
      g.push(`G1 X${(30 + r).toFixed(4)} Y30.0000 Z${z.toFixed(4)} F1000`, `G3 X${(30 + r).toFixed(4)} Y30.0000 I${(-r).toFixed(4)} J0.0000`);
    }
    mi.push({ tip: 'taiere', la: { X: 38, Y: 30, Z: z }, avans: 1000 });
    g.push(`G1 X38.0000 Y30.0000 Z${z.toFixed(4)}`);
  }
  const p: Program = { axe: ['X', 'Y', 'Z'], scula: PLATA6, turatie: 18000, zSigur: 5, miscari: mi };
  const r = judeca(60, p, { 1: { lungime: 25 } });
  assert.deepEqual(maxime(r), { mandrina: 6 });
  const o = judecaOracol({ x0: 0, y0: 0, latime: 60, inaltime: 60, celula: 0.5 }, [{ text: `${[...g, 'M2'].join('\n')}\n`, ansamblu: { scula: { tip: 'plata', diametru: 6 }, lungime: 25 } }], MASINA);
  assert.deepEqual(o.maxime.map((a) => [a.parte, a.lipsa]), [['mandrina', 6]]);
});

test('mandrina con mai lată jos (Ø32 jos, Ø12 sus): după o golire de 31 × 31, plonjarea din mijloc atinge cu baza conului', () => {
  // Lemnul rămas e la 15,5 de axă, la fața plăcii (30 peste vârf). Baza conului (r 16 + 1 + 0,177) ajunge la el; sus, unde stă
  // lemnul, conul are doar 16 − 0,5·(30 − 25) = 13,5, care n-ar ajunge: raza judecată e cea mai mare de pe înălțimile de sub lemn.
  const golire = bucatiBuzunar({ cx: 30, cy: 30, latura: 31, adancime: 30, pas: 6, R: 5, peste: 5 });
  const conInvers: MasinaSim = { ...MASINA, mandrina: { fel: 'con', jos: 32, sus: 12, inaltime: 20 } };
  const r = judeca(60, program(PLATA10, golire, { scula: PLATA6, bucati: [[[30, 30, -30]]] }), { 2: { lungime: 40 }, 1: { lungime: 25 } }, conInvers);
  assert.deepEqual(maxime(r), { mandrina: 6 });
  assert.ok(r.judecata && r.atingeri.every((a) => a.numar === 1));
});
