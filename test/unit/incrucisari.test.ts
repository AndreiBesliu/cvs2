/**
 * Încrucișările împletite (ADR 0306 §2 și precizarea din 29.11; felia 16.B↑c): pe un profil pe linie cu câmpul `incrucisari`
 * (`{ joc, lungimeRampa, forma?, inversate? }`), căile operației se taie exact unele cu altele; la fiecare încrucișare, o trecere
 * e deasupra (neschimbată) și una dedesubt, care nu taie în banda celei de deasupra lărgită cu jocul. Valorile de aici sunt pe
 * hârtie, din ADR, nu din cod:
 * - w (lățimea la față a frezei la adâncimea operației D): plata Ø; V-ul 2·D·tan(θ/2) + vârful; bila 2·√(D·(Ø − D)) sub rază;
 *   toroidala 2·(a + √(ρ² − (ρ − D)²)) sub ρ; profilul 2·r(D). R = w/2 + joc + R_d (aceeași freză: R_d = w/2);
 * - intervalul oprit pe calea de dedesubt: unde centrul frezei e la mai puțin de R de bucata de deasupra (la 90°, ±R; la α,
 *   ±R / sin α), cu adâncimea 0 acolo și rampa înapoi pe `lungimeRampa`;
 * - alternarea: căile în ordine, trecerile pe s, „următoarea” = deasupra la începutul fiecărei căi;
 * - inversările, la cel mult 0,5 mm, în coordonatele piesei; un punct fără încrucișare dă avertisment;
 * - refuzurile: tangenta, sub 10°, încrucișarea triplă, lângă capătul unei căi deschise, încrucișările prea apropiate, altă
 *   latură, rampa intrării, despărțirea foii;
 * - fără câmp, sau fără nicio trecere de dedesubt pe o cale, programul de azi, octet cu octet.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { latimeLaFata, planIncrucisari } from '../../src/cam/incrucisari.ts';
import { conturCerc, LINIE, type Contur, type Punct } from '../../src/geom/contur.ts';
import { campNou, compacteaza, valoare } from '../../src/sim/camp.ts';
import { ruleaza } from '../../src/sim/nucleu.ts';
import { pregatesteProgram } from '../../src/sim/program.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import type { Miscare, Program } from '../../src/ir/ir.ts';
import { poarta } from '../oracles/poarta.ts';
import { textProgram } from '../../src/post/octeti.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const PLATA = { numar: 1, nume: 'freza plata', diametru: 6 };
const linie = (dx: number, dy: number): Liber => ({
  tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: dx, y: dy }, s: { tip: 'L' } }],
});
const el = (id: string, forma: Liber, e: number, f: number): Liber => ({ tip: 'element', id, forma, matrice: { ...I, e, f } });
/** A: orizontală, de la (10, 60) la (110, 60); B: verticală, de la (60, 10) la (60, 110). Se taie în (60, 60), la s = 50 pe amândouă. */
const A = el('a', linie(100, 0), 10, 60);
const B = el('b', linie(0, 100), 60, 10);
const op = (v: Liber = {}): Liber => ({
  id: 'o', tip: 'profil', noduri: ['a', 'b'], scula: PLATA, latura: 'pe-linie', sens: 'urcare', adancime: 3, pas: 3,
  urechi: null, rampa: null, intrari: null, colturi: null, ...v,
});
const INC = { joc: 0.5, lungimeRampa: 10 };
function doc(o: Liber, copii: readonly Liber[] = [A, B], instanta: Liber = { x: 0, y: 0, rotire: 0 }): Liber {
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii }, operatii: [o] }],
    foi: [{ id: 'f1', stoc: { latime: 120, inaltime: 120, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', ...instanta }] }],
  };
}
const deschis = (d: Liber): Document => {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};
function rezultat(d: Liber): ReturnType<typeof programDinDocument> {
  return programDinDocument(deschis(d), REGIM_IMPLICIT);
}
function program(d: Liber): Program {
  const r = rezultat(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.program;
}
const motiv = (d: Liber): string => {
  const r = rezultat(d);
  return r.ok ? '' : r.motiv;
};
/** Mișcările unui element, de la eticheta lui până la următoarea. */
function aleElementului(p: Program, id: string): Miscare[] {
  const i = p.miscari.findIndex((m) => m.tip === 'eticheta' && m.element === id);
  if (i < 0) return [];
  const j = p.miscari.findIndex((m, k) => k > i && m.tip === 'eticheta');
  return p.miscari.slice(i + 1, j < 0 ? undefined : j);
}
/** Punctele (X, Y, Z) prin care trece freza tăind, în ordine, cu pozițiile de dinainte moștenite. */
function puncteTaiere(ms: readonly Miscare[]): Array<readonly [number, number, number]> {
  let x = NaN, y = NaN, z = NaN;
  const rez: Array<readonly [number, number, number]> = [];
  for (const m of ms) {
    if (!('la' in m)) continue;
    x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
    if (m.tip === 'taiere') rez.push([x, y, z]);
  }
  return rez;
}
const aproape = (a: number, b: number, tol = 1e-6): boolean => Math.abs(a - b) <= tol;
const cale = (puncte: readonly Punct[]): Contur => ({ inchis: false, varfuri: puncte.map((p) => ({ p, s: LINIE })) });

test('pe hârtie: lățimea la față a frezei la adâncimea operației (plata, V-ul cu și fără vârf, bila, toroidala, profilul)', () => {
  assert.equal(latimeLaFata({ diametru: 6 }, 3), 6);
  assert.ok(aproape(latimeLaFata({ diametru: 12, forma: { tip: 'v', unghi: 90 } }, 3), 6, 1e-12));
  assert.ok(aproape(latimeLaFata({ diametru: 12, forma: { tip: 'v', unghi: 60 } }, 3), 6 * Math.tan(Math.PI / 6), 1e-12));
  // Cu vârful plat de 0,5: conul pornește de la 0,5.
  assert.ok(aproape(latimeLaFata({ diametru: 12, forma: { tip: 'v', unghi: 90, varf: 0.5 } }, 2), 4.5, 1e-12));
  // Mai adânc decât conul: diametrul.
  assert.equal(latimeLaFata({ diametru: 6, forma: { tip: 'v', unghi: 90 } }, 5), 6);
  // Bila Ø10 la 2: 2·√(2·8) = 8; la rază și peste ea, diametrul.
  assert.ok(aproape(latimeLaFata({ diametru: 10, forma: { tip: 'bila' } }, 2), 8, 1e-12));
  assert.equal(latimeLaFata({ diametru: 10, forma: { tip: 'bila' } }, 5), 10);
  assert.equal(latimeLaFata({ diametru: 10, forma: { tip: 'bila' } }, 7), 10);
  // Toroidala Ø10, ρ = 2 (a = 3): la 1, 2·(3 + √(4 − 1)); la ρ și peste, diametrul.
  assert.ok(aproape(latimeLaFata({ diametru: 10, forma: { tip: 'toroidala', raza: 2 } }, 1), 2 * (3 + Math.sqrt(3)), 1e-12));
  assert.equal(latimeLaFata({ diametru: 10, forma: { tip: 'toroidala', raza: 2 } }, 2.5), 10);
  // Profilul (0, 0), (3, 0), (6, 3), Ø12: la 1,5, r = 4,5; peste înălțimea lui, raza frezei.
  const prof = { tip: 'profil' as const, puncte: [[0, 0], [3, 0], [6, 3]] as const };
  assert.ok(aproape(latimeLaFata({ diametru: 12, forma: prof }, 1.5), 9, 1e-12));
  assert.equal(latimeLaFata({ diametru: 12, forma: prof }, 4), 12);
});

test('planul, la 90°: A deasupra (prima cale, prima trecere), B dedesubt, cu intervalul oprit s ∈ [50 − R, 50 + R], R = 6,5', () => {
  const ca = cale([{ x: 10, y: 60 }, { x: 110, y: 60 }]), cb = cale([{ x: 60, y: 10 }, { x: 60, y: 110 }]);
  const p = planIncrucisari([ca, cb], INC, 6, 3);
  if (!p.ok) assert.fail(p.motiv);
  assert.equal(p.incrucisari.length, 1);
  const x = p.incrucisari[0]!;
  assert.ok(aproape(x.punct.x, 60) && aproape(x.punct.y, 60));
  // Trecerea de deasupra e pe A (calea 0).
  assert.equal(x.treceri[x.sus].cale, 0);
  assert.deepEqual(p.intervale[0], []);
  assert.equal(p.intervale[1]!.length, 1);
  const iv = p.intervale[1]![0]!;
  assert.ok(aproape(iv.a, 43.5) && aproape(iv.b, 56.5), `${iv.a} … ${iv.b}`);
  assert.deepEqual(p.avertismente, []);
});

test('planul, la 45°: intervalul oprit e ±R / sin 45° = ±R·√2 în jurul încrucișării', () => {
  const ca = cale([{ x: 0, y: 50 }, { x: 100, y: 50 }]), cb = cale([{ x: 0, y: 0 }, { x: 100, y: 100 }]);
  const p = planIncrucisari([ca, cb], INC, 6, 3);
  if (!p.ok) assert.fail(p.motiv);
  const s0 = 50 * Math.SQRT2, h = 6.5 * Math.SQRT2;
  const iv = p.intervale[1]![0]!;
  assert.ok(aproape(iv.a, s0 - h) && aproape(iv.b, s0 + h), `${iv.a} … ${iv.b}`);
});

test('alternarea pe hârtie: 3 orizontale, apoi 3 verticale; fiecare cale începe deasupra, iar verticalele iau ce rămâne', () => {
  const H = [1, 2, 3].map((k) => cale([{ x: 0, y: 20 * k }, { x: 80, y: 20 * k }]));
  const V = [1, 2, 3].map((k) => cale([{ x: 20 * k, y: 0 }, { x: 20 * k, y: 80 }]));
  const p = planIncrucisari([...H, ...V], INC, 6, 3);
  if (!p.ok) assert.fail(p.motiv);
  assert.equal(p.incrucisari.length, 9);
  for (const x of p.incrucisari) {
    const j = Math.round(x.punct.x / 20);
    const sus = x.treceri[x.sus].cale;
    // Pe fiecare orizontală: deasupra, dedesubt, deasupra (j = 1, 2, 3).
    assert.equal(sus < 3, j % 2 === 1, `(${x.punct.x}, ${x.punct.y})`);
  }
});

test('alternarea pe hârtie: un cerc și o linie; cercul întâi deasupra (prima lui trecere de la vârful 0, trigonometric)', () => {
  const cerc = conturCerc(50, 50, 20), l = cale([{ x: 0, y: 55 }, { x: 100, y: 55 }]);
  const p = planIncrucisari([cerc, l], INC, 6, 3);
  if (!p.ok) assert.fail(p.motiv);
  assert.equal(p.incrucisari.length, 2);
  const dx = Math.sqrt(400 - 25);
  for (const x of p.incrucisari) {
    const cercSus = x.treceri[x.sus].cale === 0;
    // Prima trecere a cercului (la 14,48°) e cea din dreapta: deasupra; a doua (la 165,52°), dedesubt.
    assert.equal(cercSus, aproape(x.punct.x, 50 + dx), `(${x.punct.x}, ${x.punct.y})`);
  }
  // Linia are o singură trecere de dedesubt (la dreapta), cercul pe una (la stânga).
  assert.equal(p.intervale[0]!.length, 1);
  assert.equal(p.intervale[1]!.length, 1);
});

test('o cale care se taie cu ea însăși (un opt): prima trecere deasupra, a doua dedesubt, cu intervalul doar în jurul ei', () => {
  // Optul: de la (0, 0) la (40, 40), (40, 0), (0, 40), înapoi la (0, 0); se taie în (20, 20).
  const opt: Contur = { inchis: true, varfuri: [{ x: 0, y: 0 }, { x: 40, y: 40 }, { x: 40, y: 0 }, { x: 0, y: 40 }].map((p) => ({ p, s: LINIE })) };
  const p = planIncrucisari([opt], INC, 6, 3);
  if (!p.ok) assert.fail(p.motiv);
  assert.equal(p.incrucisari.length, 1);
  const x = p.incrucisari[0]!;
  const s1 = 20 * Math.SQRT2, s2 = 40 * Math.SQRT2 + 40 + 20 * Math.SQRT2;
  assert.ok(aproape(x.treceri[x.sus].s, s1), `deasupra la ${x.treceri[x.sus].s}`);
  assert.ok(aproape(x.treceri[1 - x.sus as 0 | 1].s, s2), `dedesubt la ${x.treceri[1 - x.sus as 0 | 1].s}`);
  const iv = p.intervale[0]!;
  assert.equal(iv.length, 1);
  // La 90°: ±6,5 în jurul lui s2.
  assert.ok(aproape(iv[0]!.a, s2 - 6.5) && aproape(iv[0]!.b, s2 + 6.5), `${iv[0]!.a} … ${iv[0]!.b}`);
});

test('inversările: un punct la cel mult 0,5 mm întoarce încrucișarea; unul departe nu schimbă nimic și se spune', () => {
  const ca = cale([{ x: 10, y: 60 }, { x: 110, y: 60 }]), cb = cale([{ x: 60, y: 10 }, { x: 60, y: 110 }]);
  const p = planIncrucisari([ca, cb], { ...INC, inversate: [{ p: { x: 60.3, y: 59.7 }, eticheta: { x: 60.3, y: 59.7 } }] }, 6, 3);
  if (!p.ok) assert.fail(p.motiv);
  assert.equal(p.incrucisari[0]!.treceri[p.incrucisari[0]!.sus].cale, 1, 'B deasupra');
  assert.equal(p.intervale[0]!.length, 1);
  assert.deepEqual(p.intervale[1], []);
  const d = planIncrucisari([ca, cb], { ...INC, inversate: [{ p: { x: 61, y: 60 }, eticheta: { x: 51, y: 50 } }] }, 6, 3);
  if (!d.ok) assert.fail(d.motiv);
  assert.equal(d.incrucisari[0]!.treceri[d.incrucisari[0]!.sus].cale, 0, 'A rămâne deasupra');
  assert.equal(d.avertismente.length, 1);
  assert.match(d.avertismente[0]!, /încrucișarea de la \(51(,|\.)000, 50(,|\.)000\) nu mai e pe desen/);
});

test('inversările în document sunt în coordonatele piesei: cu instanța mutată, punctul piesei întoarce încrucișarea mutată', () => {
  const d = doc(op({ incrucisari: { ...INC, inversate: [{ x: 60, y: 60 }] } }), [A, B], { x: 5, y: -5, rotire: 0 });
  const p = program(d);
  // B deasupra: tăiată întreagă, la Z −3 de la un capăt la altul; A dedesubt, cu două bucăți.
  const b = puncteTaiere(aleElementului(p, 'i/b'));
  assert.ok(b.every(([, , z]) => z === -3), 'B neschimbată');
  const a = aleElementului(p, 'i/a').filter((m) => m.tip === 'taiere' && m.la.Z !== undefined && m.la.X === undefined);
  assert.equal(a.length, 2, 'A, două coborâri');
});

test('programul, la 90°: B în două bucăți, coborând la 0 cu rampa de 10 mm până la marginea intervalului oprit', () => {
  const p = program(doc(op({ incrucisari: INC })));
  const b = puncteTaiere(aleElementului(p, 'i/b'));
  const asteptat: Array<readonly [number, number, number]> = [[60, 10, -3], [60, 43.5, -3], [60, 53.5, 0], [60, 66.5, 0], [60, 76.5, -3], [60, 110, -3]];
  assert.equal(b.length, asteptat.length, JSON.stringify(b));
  for (let k = 0; k < b.length; k++) {
    const [x, y, z] = b[k]!, [ex, ey, ez] = asteptat[k]!;
    assert.ok(aproape(x, ex) && aproape(y, ey) && aproape(z, ez), `${k}: (${x}, ${y}, ${z}), pe hârtie (${ex}, ${ey}, ${ez})`);
  }
  // A, deasupra, e neschimbată: aceleași mișcări ca fără câmp.
  assert.deepEqual(aleElementului(p, 'i/a'), aleElementului(program(doc(op())), 'i/a'));
});

/** Adâncimea pe hârtie a canelurii de dedesubt B, d_B(c) la y = c (centrul frezei), cu intervalul [53,5; 66,5] și rampa de 10. */
const dB = (c: number): number => {
  if (c < 10 || c > 110) return 0;
  const dist = c < 53.5 ? 53.5 - c : c > 66.5 ? c - 66.5 : 0;
  return 3 * Math.min(1, dist / 10);
};

test('simularea, la 90°, cu freza plată: inelul dintre w/2 și w/2 + joc din jurul lui A e neatins; pe B, adâncimea e cea de pe hârtie', () => {
  const p = program(doc(op({ incrucisari: INC })));
  const s = pregatesteProgram(p, 0);
  if (!s.ok) assert.fail(s.motiv);
  const celula = 0.1;
  const F = campNou({ x0: 40, y0: 30, latime: 40, inaltime: 60, celula, sus: 0 });
  ruleaza(F, s.scula, s.mutari);
  compacteaza(F);
  let abatere = 0, unde = '';
  for (let i = 0; i < 400; i++) {
    for (let j = 0; j < 600; j++) {
      const x = 40 + (i + 0.5) * celula, y = 30 + (j + 0.5) * celula;
      const z = valoare(F, i, j);
      // Pe hârtie: A taie D cât |y − 60| ≤ 3; B, cea mai mare d_B(c) cu discul frezei peste punct.
      let d = Math.abs(y - 60) <= 3 ? 3 : 0;
      const dx = x - 60;
      if (Math.abs(dx) <= 3) {
        const r = Math.sqrt(9 - dx * dx);
        for (let c = y - r; c <= y + r + 1e-9; c += 0.01) d = Math.max(d, dB(Math.min(c, y + r)));
      }
      // Inelul din jurul lui A, pe ±w de încrucișare: nimic tăiat.
      const inel = Math.abs(dx) <= 6 && Math.abs(y - 60) > 3 && Math.abs(y - 60) < 3.5;
      if (inel) assert.equal(z, 0, `inelul: (${x.toFixed(2)}, ${y.toFixed(2)}) tăiat la ${z}`);
      const e = Math.abs(z + d);
      if (e > abatere) { abatere = e; unde = `(${x.toFixed(2)}, ${y.toFixed(2)}): z = ${z}, pe hârtie ${-d}`; }
    }
  }
  assert.ok(abatere <= 0.035, `abaterea ${abatere} (${unde})`);
});

test('trecerile: cu pasul 1, fiecare trecere k merge la max(−d, −k), doar unde d > k − 1, pornind pe fundul celei dinainte', () => {
  const p = program(doc(op({ pas: 1, incrucisari: INC })));
  const ms = aleElementului(p, 'i/b');
  // Coborârile (o tăiere doar pe Z, după o rapidă): 2 pe trecere, 3 treceri.
  const coborari = ms.flatMap((m, i) => (m.tip === 'taiere' && m.la.Z !== undefined && m.la.X === undefined && ms[i - 1]?.tip === 'rapida' ? [m.la.Z] : []));
  assert.deepEqual(coborari, [-1, 0, -2, -1, -3, -2]);
  // Pornirile: la a doua trecere, pe rampa din dreapta, unde d = 1 (y = 66,5 + 10/3); la a treia, unde d = 2.
  const porniri = ms.flatMap((m, i) => (m.tip === 'rapida' && m.la.X !== undefined && ms[i + 1]?.tip === 'taiere' ? [m.la.Y!] : []));
  const asteptat = [10, 66.5, 10, 66.5 + 10 / 3, 10, 66.5 + 20 / 3];
  assert.equal(porniri.length, asteptat.length, JSON.stringify(porniri));
  for (let k = 0; k < porniri.length; k++) assert.ok(aproape(porniri[k]!, asteptat[k]!), `${k}: ${porniri[k]} față de ${asteptat[k]}`);
  // Nicio cotă sub −3, nicio trecere mai adâncă de 1 sub cea dinainte (o verifică poarta).
  const z = ms.flatMap((m) => ('la' in m && m.la.Z !== undefined ? [m.la.Z] : []));
  assert.ok(Math.min(...z) >= -3 - 1e-12);
});

test('poarta: fiecare trecere scoate cel mult pasul, nimic sub adâncime, nimic peste foaie', async () => {
  for (const pas of [3, 1]) {
    const d = doc(op({ pas, incrucisari: { ...INC, forma: 'lin' } }));
    const r = await calculeazaExport(deschis(d), { origine: 'stanga-jos', z0: 'sus' });
    if (!r.ok) assert.fail(r.motiv);
    assert.deepEqual(poarta(textProgram(r.program), {
      foaie: { latime: 120, inaltime: 120, grosime: 18 }, origine: 'stanga-jos', z0: 'sus', diametruScula: 6, pas, supracursa: 0,
      asteptareAx: 3, avansPlonjare: REGIM_IMPLICIT.avansPlonjare,
    }), [], `pasul ${pas}`);
  }
});

test('fără câmp, cu căi care nu se taie, sau pe o cale doar deasupra: programul de azi, octet cu octet', () => {
  const fara = program(doc(op()));
  // Două linii paralele: nicio încrucișare.
  const C = el('b', linie(100, 0), 10, 90);
  assert.deepEqual(program(doc(op({ incrucisari: INC }), [A, C])).miscari, program(doc(op(), [A, C])).miscari);
  // A e doar deasupra: neschimbată (verificat și mai sus); o singură cale fără autoîncrucișare, la fel.
  const singur = doc(op({ noduri: ['a'], incrucisari: INC }));
  assert.deepEqual(program(singur).miscari, program(doc(op({ noduri: ['a'] }))).miscari);
  assert.ok(fara.miscari.length > 0);
});

test('cu capetele canelurii (§1): adâncimea pe calea de dedesubt e minimul dintre rampa capătului și cea a încrucișării', () => {
  // B cu capătul de la început în rampă pe 20 mm: d(s) = min(3·s/20, încrucișarea).
  const p = program(doc(op({ canelura: { capete: 'inceput', lungimeRampa: 20 }, incrucisari: INC })));
  const b = puncteTaiere(aleElementului(p, 'i/b'));
  const asteptat: Array<readonly [number, number, number]> = [[60, 10, 0], [60, 30, -3], [60, 43.5, -3], [60, 53.5, 0], [60, 66.5, 0], [60, 76.5, -3], [60, 110, -3]];
  assert.equal(b.length, asteptat.length, JSON.stringify(b));
  for (let k = 0; k < b.length; k++) {
    const [x, y, z] = b[k]!, [ex, ey, ez] = asteptat[k]!;
    assert.ok(aproape(x, ex) && aproape(y, ey) && aproape(z, ez), `${k}: (${x}, ${y}, ${z}), pe hârtie (${ex}, ${ey}, ${ez})`);
  }
});

test('un cerc dedesubt: bucla închisă se taie dintr-o margine a intervalului oprit până la cealaltă, într-o singură bucată', () => {
  // Linia y = 60, de la x = 5 la 115, prin centrul cercului de rază 30: linia e prima cale, deci deasupra la prima ei trecere
  // (x = 30) și dedesubt la a doua (x = 90); cercul pornește din (90, 60), deci e deasupra acolo și dedesubt la (30, 60).
  const L = el('a', linie(110, 0), 5, 60);
  const C = el('b', { tip: 'cerc', raza: 30 }, 60, 60);
  const p = program(doc(op({ incrucisari: INC }), [L, C]));
  const c = aleElementului(p, 'i/b');
  const coborari = c.filter((m, i) => m.tip === 'taiere' && m.la.Z !== undefined && m.la.X === undefined && c[i - 1]?.tip === 'rapida');
  assert.equal(coborari.length, 1, 'cercul: o singură bucată');
  const l = aleElementului(p, 'i/a');
  const coborariL = l.filter((m, i) => m.tip === 'taiere' && m.la.Z !== undefined && m.la.X === undefined && l[i - 1]?.tip === 'rapida');
  assert.equal(coborariL.length, 2, 'linia: două bucăți, oprită la x = 90');
});

test('refuzurile: tangenta, sub 10°, încrucișarea triplă, lângă capăt, prea aproape, altă latură, rampa intrării, despărțirea, urechile', () => {
  const cazuri: ReadonlyArray<readonly [string, Liber, RegExp]> = [
    ['tangenta', doc(op({ incrucisari: INC }), [A, el('b', { tip: 'cerc', raza: 10 }, 60, 70)]), /se ating fără să se taie/],
    ['o bucată comună', doc(op({ incrucisari: INC }), [A, el('b', linie(50, 0), 30, 60)]), /se ating fără să se taie \(o bucată comună/],
    ['sub 10°', doc(op({ incrucisari: INC }), [A, el('b', linie(100, 10), 10, 55)]), /se taie sub 10°/],
    ['triplă', doc(op({ noduri: ['a', 'b', 'c'], incrucisari: INC }), [A, B, el('c', linie(100, 100), 10, 10)]), /mai mult de două treceri/],
    ['lângă capăt', doc(op({ incrucisari: INC }), [A, el('b', linie(0, 50), 60, 59.995)]), /prea aproape de capătul/],
    ['prea aproape', doc(op({ noduri: ['a', 'b', 'c'], incrucisari: INC }), [A, B, el('c', linie(0, 100), 68, 10)]), /sunt prea aproape/],
    ['pe exterior', doc(op({ latura: 'exterior', noduri: ['r'], incrucisari: INC }), [el('r', { tip: 'dreptunghi', latime: 40, inaltime: 30, razaColt: 0 }, 20, 20)]), /încrucișările împletite sunt doar ale profilului pe linie/],
    ['cu rampa intrării', doc(op({ rampa: { lungime: 10 }, incrucisari: INC })), /încrucișările împletite nu merg cu rampa intrării/],
    ['cu despărțirea foii', doc(op({ despartire: true, incrucisari: INC })), /încrucișările împletite nu merg cu despărțirea foii/],
    // Auditul din 21.12, constatarea 8 (felia 3.Bt): urechile cerute dispăreau pe tăcute din program.
    ['cu urechile', doc(op({ urechi: { numar: 3, latime: 4, grosime: 2 }, incrucisari: INC })), /încrucișările împletite nu merg cu urechile/],
  ];
  for (const [nume, d, re] of cazuri) assert.match(motiv(d), re, nume);
});

test('auditul din 21.12, constatarea 8: două cercuri care se taie, prin foaie, cu 3 urechi; fără încrucișări urechile sunt în program, cu ele se refuză', () => {
  // Cercurile de rază 30, cu centrele la (45, 60) și (75, 60): se taie în (60, 60 ± √675). Foaia de 18, tăiată toată, urechile
  // de 4 mm grosime: palierul lor, pe hârtie, la Z = −18 + 4 = −14.
  const cercuri = [el('a', { tip: 'cerc', raza: 30 }, 45, 60), el('b', { tip: 'cerc', raza: 30 }, 75, 60)];
  const urechi = { numar: 3, latime: 6, grosime: 4 };
  const fara = program(doc(op({ adancime: 18, pas: 6, urechi }), cercuri));
  const paliere = fara.miscari.filter((m) => (m.tip === 'taiere' || m.tip === 'arc') && m.la.Z !== undefined && Math.abs(m.la.Z + 14) < 1e-9);
  assert.ok(paliere.length > 0, 'fără încrucișări, urechile sunt la Z −14');
  assert.match(motiv(doc(op({ adancime: 18, pas: 6, urechi, incrucisari: INC }), cercuri)), /încrucișările împletite nu merg cu urechile/);
});

test('cu freza în V: lățimea din con la D; arcele căilor cu treceri de dedesubt devin coarde (sub 0,001 mm)', () => {
  const v = { numar: 2, nume: 'freza V90', diametru: 12, forma: { tip: 'v', unghi: 90 } };
  // Un arc (semicerc de rază 30, pe deasupra) peste linia A: A deasupra, arcul dedesubt.
  const arcEl = el('b', { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'A', bulge: -1 } }, { p: { x: 60, y: 0 }, s: { tip: 'L' } }] }, 30, 40);
  // Arcul taie linia y = 60 în x = 60 ∓ √500: A e deasupra la prima (stânga), arcul la a doua (dreapta); fiecare cale are o
  // trecere de dedesubt.
  const p = program(doc(op({ scula: v, incrucisari: INC }), [A, arcEl]));
  const b = aleElementului(p, 'i/b');
  assert.equal(b.filter((m) => m.tip === 'arc').length, 0, 'nicio elice pe calea de dedesubt');
  // Vârfurile coardelor stau pe cerc, nodurile de pe coarde cel mult 0,001 mm înăuntru.
  const pt = puncteTaiere(b);
  assert.ok(pt.length > 20, `${pt.length} puncte`);
  for (const [x, y] of pt) {
    const r = Math.hypot(x - 60, y - 40);
    assert.ok(r <= 30 + 1e-9 && r >= 30 - 0.0011, `(${x}, ${y}): la ${r} de centru`);
  }
  assert.equal(aleElementului(p, 'i/a').filter((m) => m.tip === 'taiere' && m.la.Z !== undefined && m.la.X === undefined).length, 2);
});

/** Bucățile de tăiere ale unui element, ca segmente (de unde pornește freza, unde ajunge), cu pozițiile moștenite. */
function segmenteTaiere(ms: readonly Miscare[]): Array<readonly [readonly [number, number, number], readonly [number, number, number]]> {
  let x = NaN, y = NaN, z = NaN;
  const rez: Array<readonly [readonly [number, number, number], readonly [number, number, number]]> = [];
  for (const m of ms) {
    if (!('la' in m)) continue;
    const de = [x, y, z] as const;
    x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
    if (m.tip === 'taiere' && Number.isFinite(de[0]) && Number.isFinite(de[1]) && Number.isFinite(de[2])) rez.push([de, [x, y, z]]);
  }
  return rez;
}
/** Pe segmentele de pe dreapta cu coordonata `fixa` = `v` (axa 0 = x, 1 = y), Z cel mai adânc la poziția `t` a celeilalte axe. */
function zLa(seg: ReturnType<typeof segmenteTaiere>, fixa: 0 | 1, v: number, t: number): number | null {
  const alta = fixa === 0 ? 1 : 0;
  let z: number | null = null;
  for (const [a, b] of seg) {
    if (!aproape(a[fixa], v) || !aproape(b[fixa], v)) continue;
    const lo = Math.min(a[alta], b[alta]), hi = Math.max(a[alta], b[alta]);
    if (t < lo - 1e-9 || t > hi + 1e-9 || hi - lo < 1e-12) continue;
    const zz = a[2] + ((b[2] - a[2]) * (t - a[alta])) / (b[alta] - a[alta]);
    z = z === null ? zz : Math.min(z, zz);
  }
  return z;
}

test('planul unește intervalele care se suprapun: o orizontală dedesubt la două verticale la 10 mm dă un singur interval', () => {
  // A de la (20, 50); verticalele la x = 50 (întoarsă) și x = 60: [30 ± 6,5] ∪ [40 ± 6,5] = [23,5; 46,5].
  const a = cale([{ x: 20, y: 50 }, { x: 100, y: 50 }]), b = cale([{ x: 50, y: 20 }, { x: 50, y: 80 }]), c = cale([{ x: 60, y: 20 }, { x: 60, y: 80 }]);
  const p = planIncrucisari([a, b, c], { ...INC, inversate: [{ p: { x: 50, y: 50 }, eticheta: { x: 50, y: 50 } }] }, 6, 3);
  if (!p.ok) assert.fail(p.motiv);
  assert.equal(p.intervale[0]!.length, 1, JSON.stringify(p.intervale[0]));
  assert.ok(aproape(p.intervale[0]![0]!.a, 23.5) && aproape(p.intervale[0]![0]!.b, 46.5), JSON.stringify(p.intervale[0]));
});

test('pe o cale închisă, intervalul de peste primul vârf e unul singur: optul pornit din (22, 18), cu încrucișarea întoarsă', () => {
  // Trecerea de dedesubt e la s = 2√2 (de la (22, 18) spre (0, 40)), deci [2√2 − 6,5; 2√2 + 6,5] trece peste s = 0: un interval,
  // scris peste capătul buclei, [P + 2√2 − 6,5; P + 2√2 + 6,5].
  const opt: Contur = { inchis: true, varfuri: [{ x: 22, y: 18 }, { x: 0, y: 40 }, { x: 0, y: 0 }, { x: 40, y: 40 }, { x: 40, y: 0 }].map((p) => ({ p, s: LINIE })) };
  const P = 22 * Math.SQRT2 + 40 + 40 * Math.SQRT2 + 40 + 18 * Math.SQRT2;
  const p = planIncrucisari([opt], { ...INC, inversate: [{ p: { x: 20, y: 20 }, eticheta: { x: 20, y: 20 } }] }, 6, 3);
  if (!p.ok) assert.fail(p.motiv);
  const iv = p.intervale[0]!;
  assert.equal(iv.length, 1, JSON.stringify(iv));
  const s0 = 2 * Math.SQRT2;
  assert.ok(aproape(iv[0]!.a, P + s0 - 6.5) && aproape(iv[0]!.b, P + s0 + 6.5), JSON.stringify(iv));
});

test('pe o cale închisă, două intervale care se ating peste primul vârf se unesc într-unul', () => {
  // Dreptunghiul pornit din (50, 0), P = 320, tăiat de verticalele x = 57 (s = 7, întoarsă) și x = 47 (s = 317), ambele
  // dedesubt: [0,5; 13,5] și [310,5; 323,5] se ating peste s = 0, deci intervalul e [310,5; 333,5] (P − 9,5 … P + 13,5).
  const r: Contur = { inchis: true, varfuri: [{ x: 50, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 60 }, { x: 0, y: 60 }, { x: 0, y: 0 }].map((p) => ({ p, s: LINIE })) };
  const v1 = cale([{ x: 47, y: -20 }, { x: 47, y: 20 }]), v2 = cale([{ x: 57, y: -20 }, { x: 57, y: 20 }]);
  const p = planIncrucisari([r, v1, v2], { ...INC, inversate: [{ p: { x: 57, y: 0 }, eticheta: { x: 57, y: 0 } }] }, 6, 3);
  if (!p.ok) assert.fail(p.motiv);
  const iv = p.intervale[0]!;
  assert.equal(iv.length, 1, JSON.stringify(iv));
  assert.ok(aproape(iv[0]!.a, 310.5) && aproape(iv[0]!.b, 333.5), JSON.stringify(iv));
});

test('două intervale apropiate pe aceeași cale: între ele, freza coboară pe rampe până unde se întâlnesc, nu rămâne sus', () => {
  // A dedesubt la B (x = 60, întoarsă) și la C (x = 80): U = [43,5; 56,5] ∪ [63,5; 76,5]; rampa de 10 din fiecare margine; la
  // mijloc (s = 60, x = 70) rampele se întâlnesc: d = 3 · 3,5 / 10 = 1,05.
  const C = el('c', linie(0, 100), 80, 10);
  const p = program(doc(op({ noduri: ['a', 'b', 'c'], incrucisari: { ...INC, inversate: [{ x: 60, y: 60 }] } }), [A, B, C]));
  const seg = segmenteTaiere(aleElementului(p, 'i/a'));
  const dA = (x: number): number => {
    const s = x - 10, dist = s < 43.5 ? 43.5 - s : s > 76.5 ? s - 76.5 : s > 56.5 && s < 63.5 ? Math.min(s - 56.5, 63.5 - s) : 0;
    return 3 * Math.min(1, dist / 10);
  };
  const z70 = zLa(seg, 1, 60, 70);
  assert.ok(z70 !== null && aproape(z70, -1.05), `Z la x = 70: ${z70}, pe hârtie −1,05`);
  for (let x = 10; x <= 110; x += 0.25) {
    const z = zLa(seg, 1, 60, x);
    if (z !== null) assert.ok(z >= -dA(x) - 1e-6, `x = ${x}: Z ${z} sub hârtie (−${dA(x)})`);
  }
});

test('cu Direcția inversă, intervalul oprit rămâne sub calea de deasupra (pozițiile oglindite, s → P − s)', () => {
  // B de la (60, 30) la (60, 110), tăiată de la (60, 110) spre (60, 30); trecerea de dedesubt, sub A, la y = 60 (s = 30 pe B,
  // nesimetric): oprită pe y ∈ [53,5; 66,5], cu rampele de 10 mm.
  const B2 = el('b', linie(0, 80), 60, 30);
  const p = program(doc(op({ incrucisari: INC, directie: 'invers' }), [A, B2]));
  const seg = segmenteTaiere(aleElementului(p, 'i/b'));
  assert.ok(seg.length > 0 && aproape(seg[0]![0][1], 110), `B pornește din (60, 110): ${JSON.stringify(seg[0])}`);
  const dB2 = (y: number): number => 3 * Math.min(1, (y < 53.5 ? 53.5 - y : y > 66.5 ? y - 66.5 : 0) / 10);
  for (let y = 30; y <= 110; y += 0.25) {
    const z = zLa(seg, 0, 60, y);
    if (z !== null) assert.ok(z >= -dB2(y) - 1e-6, `y = ${y}: Z ${z} sub hârtie (−${dB2(y)})`);
  }
  const z40 = zLa(seg, 0, 60, 40);
  assert.ok(z40 !== null && aproape(z40, -3), `la y = 40, B la toată adâncimea: ${z40}`);
});
