/**
 * Perna în document (ADR 0306 §4, documentul v39; felia 16.B↑e-4): o teșire cu `perna` trece prin lucrare și prin postul real.
 * - Perna ridicată, înălțimea din distanță: programul exportat, tăiat la `T… M6` și simulat pe sculă de oracol, nu taie sub
 *   ținta pe hârtie (min(H, S(w − σ)) pe insulă, H pe bandă, 0 dincolo de ea), coboară banda la −H și lasă neatinse fața
 *   insulei (σ ≥ w) și foaia de dincolo de margine.
 * - Perna ridicată scalată pe lățime: banda la −H, creasta pe axa medială la față, foaia de dincolo de margine neatinsă, nimic
 *   sub −H.
 * - Perna adâncită din distanță e chiar teșirea: aceleași mișcări.
 * - Refuzurile: perna pe altă operație, marginea lipsă sau sub diametrul frezei, banda care ar intra în altă piesă (invarianta
 *   2, regiunea păstrată, ADR 0026); banda în piesa pernei sau în foaia liberă e voie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';
import { textProgram } from '../../src/post/octeti.ts';

type Op = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BILA = { numar: 3, nume: 'bila 6', diametru: 6, forma: { tip: 'bila' } };
const DREAPTA = { numar: 2, nume: 'freza dreapta', diametru: 6 };
const PLATA = { numar: 1, nume: 'freza plata', diametru: 6 };
/** Teșirea `t` a dreptunghiului `a` (V la 90°, la 4 mm cu pasul 2, inelele la 0,5 mm), cu bila și fundul plat. */
const tesire = (extra: Op = {}): Op => ({
  id: 't', tip: 'tesire', noduri: ['a'], scula: BILA, latura: 'interior', sens: 'urcare', adancime: 4, pas: 2, pasLateral: 0.5,
  urechi: null, rampa: null, intrari: null, colturi: null, tesire: { sectiune: { fel: 'v', unghi: 90 } },
  fundPlat: { scula: DREAPTA, pasLateral: 2.4 }, ...extra,
});
const ridicata = (extra: Op = {}): Op => ({ sens: 'ridicat', inaltime: 'distanta', margine: 8, ...extra });
type Copil = { tip: 'element'; id: string; matrice: typeof I; forma: Record<string, unknown> };
const dreptunghi = (id: string, x: number, y: number, latime: number, inaltime: number): Copil => ({
  tip: 'element', id, matrice: { ...I, e: x, f: y }, forma: { tip: 'dreptunghi', latime, inaltime, razaColt: 0 },
});
/** Dreptunghiul `a` de 24 × 16 la (20, 20), pe o foaie de 80 × 60 × 18, cu alte elemente și operații. */
function doc(operatii: Op[], alte: Copil[] = []): unknown {
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'r', matrice: { ...I }, copii: [dreptunghi('a', 20, 20, 24, 16), ...alte] }, operatii }],
    foi: [{ id: 'f1', stoc: { latime: 80, inaltime: 60, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}
const deschis = (d: unknown) => {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};
const motivJob = (d: unknown): string => { const r = programDinDocument(deschis(d)); return r.ok ? '' : r.motiv; };
const exterior = (id: string, noduri: string[]): Op => ({
  id, tip: 'profil', noduri, scula: PLATA, latura: 'exterior', sens: 'urcare', adancime: 4, pas: 2, urechi: null, rampa: null, intrari: null, colturi: null,
});

/** σ, distanța cu semn la dreptunghiul (20, 20)–(44, 36): pozitivă înăuntru. */
function sigma(x: number, y: number): number {
  const dx = Math.max(20 - x, 0, x - 44), dy = Math.max(20 - y, 0, y - 36);
  if (dx > 0 || dy > 0) return -Math.hypot(dx, dy);
  return Math.min(x - 20, 44 - x, y - 20, 36 - y);
}

/** Suprafața simulată a programului exportat, pe sculele lui, unite prin minim. */
async function simulat(d: unknown, scule: SculaOracol[], G: GrilaOracol): Promise<{ readonly z: Float64Array; readonly nx: number; readonly marja: number; readonly text: string }> {
  const r = await calculeazaExport(deschis(d), { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  const bucati = textProgram(r.program).split(/^T\d+ M6$/m);
  assert.equal(bucati.length, scule.length, `${scule.length} freze`);
  let z: Float64Array | null = null, nx = 0, marja = 0;
  bucati.forEach((b, k) => {
    const o = judeca(b, G, scule[k]!);
    nx = o.nx; marja = Math.max(marja, o.marja);
    z = z === null ? Float64Array.from(o.z) : z.map((v, i) => Math.min(v, o.z[i]!));
  });
  return { z: z as unknown as Float64Array, nx, marja, text: textProgram(r.program) };
}
const G: GrilaOracol = { x0: 4, y0: 4, latime: 56, inaltime: 48, celula: 0.1 };

test('perna ridicată din distanță, pe oracol: nimic sub ținta pe hârtie, banda la −H, fața insulei și foaia de dincolo neatinse', async () => {
  const { z, nx, marja, text } = await simulat(doc([tesire({ perna: ridicata() })]), [{ tip: 'plata', diametru: 6 }, { tip: 'bila', diametru: 6 }], G);
  // Comentariile programului sunt fără diacritice.
  assert.match(text, /perna ridicata, pana la 4 mm/);
  assert.match(text, /perna, fundul plat cu T2/);
  // w = H·tan(45°) = 4; ținta: w − σ pe 0 < σ < 4, 0 pe σ ≥ 4, 4 pe −8 ≤ σ ≤ 0, 0 dincolo.
  const tinta = (s: number): number => (s >= 4 ? 0 : s > 0 ? -(4 - s) : s >= -8 ? -4 : 0);
  let sub = 0, banda = [Infinity, -Infinity], fata = Infinity, foaie = Infinity;
  for (let k = 0; k < z.length; k++) {
    const x = G.x0 + ((k % nx) + 0.5) * G.celula, y = G.y0 + (Math.floor(k / nx) + 0.5) * G.celula;
    const s = sigma(x, y);
    sub = Math.max(sub, tinta(s) - z[k]!);
    if (s <= -0.5 && s >= -7.5) { banda[0] = Math.min(banda[0]!, z[k]!); banda[1] = Math.max(banda[1]!, z[k]!); }
    if (s >= 4.05) fata = Math.min(fata, z[k]!);
    if (s <= -8.05) foaie = Math.min(foaie, z[k]!);
  }
  assert.ok(sub <= marja + 1e-3, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(banda[0]! >= -4 - marja - 1e-3 && banda[1]! <= -4 + marja + 1e-3, `banda între ${banda[0]} și ${banda[1]}`);
  assert.ok(fata >= -marja - 1e-3, `fața insulei atinsă: ${fata}`);
  assert.ok(foaie >= -marja - 1e-3, `foaia de dincolo de bandă atinsă: ${foaie}`);
});

test('perna ridicată scalată pe lățime, pe oracol: banda la −H, creasta pe axă la față, foaia de dincolo neatinsă, nimic sub −H', async () => {
  const { z, nx, marja } = await simulat(doc([tesire({ perna: ridicata({ inaltime: 'latime' }) })]), [{ tip: 'plata', diametru: 6 }, { tip: 'bila', diametru: 6 }], G);
  let jos = Infinity, banda = [Infinity, -Infinity], creasta = -Infinity, foaie = Infinity;
  for (let k = 0; k < z.length; k++) {
    const x = G.x0 + ((k % nx) + 0.5) * G.celula, y = G.y0 + (Math.floor(k / nx) + 0.5) * G.celula;
    const s = sigma(x, y);
    jos = Math.min(jos, z[k]!);
    if (s <= -3.5 && s >= -7.5) { banda[0] = Math.min(banda[0]!, z[k]!); banda[1] = Math.max(banda[1]!, z[k]!); }
    // Axa medială a dreptunghiului: segmentul y = 28 de la x = 28 la x = 36; creasta e acolo, la față.
    if (Math.abs(y - 28) < 0.06 && x > 28.5 && x < 35.5) creasta = Math.max(creasta, -z[k]!);
    if (s <= -8.05) foaie = Math.min(foaie, z[k]!);
  }
  assert.ok(jos >= -4 - marja - 1e-3, `sub −H: ${jos}`);
  assert.ok(banda[0]! >= -4 - marja - 1e-3 && banda[1]! <= -4 + marja + 1e-3, `banda între ${banda[0]} și ${banda[1]}`);
  assert.ok(creasta <= marja + 0.06, `creasta pe axă coborâtă cu ${creasta} mm`);
  assert.ok(foaie >= -marja - 1e-3, `foaia de dincolo de bandă atinsă: ${foaie}`);
});

test('perna adâncită din distanță e chiar teșirea: aceleași mișcări (fără etichete)', () => {
  const fara = (d: unknown) => {
    const r = programDinDocument(deschis(d));
    if (!r.ok) assert.fail(r.motiv);
    return r.program.miscari.filter((m) => m.tip !== 'eticheta');
  };
  assert.deepEqual(fara(doc([tesire({ perna: { sens: 'adancit', inaltime: 'distanta' } })])), fara(doc([tesire()])));
});

test('fără `perna`, teșirea are eticheta de până acum; cu ea, eticheta pernei', () => {
  const etichete = (d: unknown): string[] => {
    const r = programDinDocument(deschis(d));
    if (!r.ok) assert.fail(r.motiv);
    return r.program.miscari.flatMap((m) => (m.tip === 'eticheta' ? [m.text] : []));
  };
  assert.ok(etichete(doc([tesire()])).some((e) => /teșire, până la 4 mm/.test(e)));
  assert.ok(etichete(doc([tesire({ perna: { sens: 'adancit', inaltime: 'latime' }, fundPlat: undefined })])).some((e) => /pernă adâncită, până la 4 mm/.test(e)));
});

test('lucrarea refuză perna pe altă operație și marginea lipsă sau sub diametrul frezei, cu motiv', () => {
  assert.match(motivJob(doc([{ ...exterior('x', ['a']), perna: ridicata() }])), /perna e doar a unei teșiri/);
  assert.match(motivJob(doc([tesire({ perna: { sens: 'ridicat', inaltime: 'distanta' } })])), /cere marginea benzii/);
  assert.match(motivJob(doc([tesire({ perna: ridicata({ margine: 5 }) })])), /sub diametrul frezei/);
});

test('banda pernei ridicate nu intră în altă piesă (invarianta 2): refuz la 5 mm de o piesă tăiată pe exterior, voie la 10 mm', () => {
  // Piesa `b`, 10 × 16, tăiată pe exterior, la 5 mm în dreapta pernei: banda de 8 mm ar intra 3 mm în ea.
  const aproape = motivJob(doc([tesire({ perna: ridicata() }), exterior('pb', ['b'])], [dreptunghi('b', 49, 20, 10, 16)]));
  assert.match(aproape, /regiunea păstrată: banda pernei lui i\/a intră în piesa i\/b cu cel puțin 3\.000 mm/);
  // La 7,5 mm, banda intră doar 0,5 mm: tot refuz (discul frezei, nu centrul ei, ajunge la margine).
  assert.match(motivJob(doc([tesire({ perna: ridicata() }), exterior('pb', ['b'])], [dreptunghi('b', 51.5, 20, 10, 16)])), /intră în piesa i\/b cu 0\.500 mm/);
  // La 10 mm (dincolo de margine), e voie.
  assert.equal(motivJob(doc([tesire({ perna: ridicata() }), exterior('pb', ['b'])], [dreptunghi('b', 54, 20, 10, 16)])), '');
  // O piesă înăuntrul benzii (nicio latură prin banda tăiată, dar toată în ea) e prinsă și ea.
  assert.match(motivJob(doc([tesire({ perna: ridicata() }), exterior('pb', ['b'])], [dreptunghi('b', 46, 26, 2, 2)])), /regiunea păstrată: banda pernei lui i\/a (intră|stă) în piesa i\/b/);
});

test('banda pernei ridicate în piesa ei (tăiată pe exterior) e voie, și când trece de conturul piesei în deșeu', () => {
  // Piesa `c`, 60 × 40, tăiată pe exterior, cuprinde perna și banda.
  assert.equal(motivJob(doc([tesire({ perna: ridicata() }), exterior('pc', ['c'])], [dreptunghi('c', 8, 8, 60, 40)])), '');
  // Piesa `c` mai mică: banda trece de conturul ei, în deșeul foii.
  assert.equal(motivJob(doc([tesire({ perna: ridicata() }), exterior('pc', ['c'])], [dreptunghi('c', 16, 16, 32, 24)])), '');
  // Perna pe chiar conturul piesei tăiate pe exterior (același element): banda e în deșeu.
  assert.equal(motivJob(doc([tesire({ perna: ridicata() }), exterior('pa', ['a'])])), '');
});

test('banda: o piesă mică chiar lângă contur (σ între −1,5 și −0,5) e prinsă de buclele dinspre perna, nu doar de marginea benzii', () => {
  assert.match(motivJob(doc([tesire({ perna: ridicata() }), exterior('pb', ['b'])], [dreptunghi('b', 44.5, 27, 1, 1)])), /regiunea păstrată: banda pernei lui i\/a (intră|stă) în piesa i\/b/);
  // O fâșie la σ între −0,2 și −0,1: buclele de dincolo de −R (cea mai apropiată, la −3,243) n-o ajung; doar cele dintre −R și
  // contur o prind.
  assert.match(motivJob(doc([tesire({ perna: ridicata() }), exterior('pb', ['b'])], [dreptunghi('b', 44.1, 26, 0.1, 4)])), /regiunea păstrată: banda pernei lui i\/a (intră|stă) în piesa i\/b/);
});

test('banda: perna într-o gaură a altei piese intră în piesă dacă trece de marginea găurii; e voie dacă gaura e destul de mare', () => {
  const gaura = (id: string, noduri: string[]): Op => ({ ...exterior(id, noduri), latura: 'interior' });
  // Piesa Z (4, 4)–(72, 52), cu gaura H (14, 14)–(50, 42): conturul găurii e la 6 mm de pernă, banda de 8 mm trece 2 mm în Z,
  // deși centrele frezei (până la 5 mm) rămân toate în gaură: o prind doar marginile.
  const aproape = doc([tesire({ perna: ridicata() }), exterior('pz', ['z']), gaura('ph', ['h'])], [dreptunghi('z', 4, 4, 68, 48), dreptunghi('h', 14, 14, 36, 28)]);
  assert.match(motivJob(aproape), /regiunea păstrată: banda pernei lui i\/a intră în piesa i\/z cu 2\.000 mm/);
  // Gaura (10, 10)–(56, 46), la 10 mm de pernă: banda rămâne în gaură.
  const departe = doc([tesire({ perna: ridicata() }), exterior('pz', ['z']), gaura('ph', ['h'])], [dreptunghi('z', 4, 4, 70, 50), dreptunghi('h', 10, 10, 46, 36)]);
  assert.equal(motivJob(departe), '');
});
