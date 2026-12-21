import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Contur } from '../../src/geom/conturBaza.ts';
import { decupeaza, rozeta, spirograf, OPTIUNI_SPIROGRAF, type Spirograf } from '../../src/model/guilloche.ts';
import { abatere, arie, punct, ture } from '../oracles/guilloche.ts';
import { poligon } from '../oracles/chenar.ts';

/**
 * Guilloche (ADR 0188, felia 10.9↑a), pe hârtie: spirograful (hipotrohoida R50 r30 d20 se închide după 3 ture și pornește din
 * centru + (R − r + d, 0); epitrohoida R60 r24 d10, după 2), cu fiecare eșantion la cel mult toleranța de curba exactă
 * (oracolul independent); straturile cu d pas cu pas; rotirea de pornire; refuzurile. Rozeta: un pătrat 10 × 10 repetat de
 * 6 ori pe cerc, micșorat până la 0,5: aria fiecărei copii 100 · f², centrul copiei k rotit cu k · 60° (plus răsucirea);
 * cercul rămâne arce, cu raza scalată.
 */

const C = { x: 150, y: 100 };
const S = (x: Partial<Spirograf> = {}): Spirograf => ({ fel: 'hipo', R: 50, r: 30, d: 20, centru: C, rotire: 0, ...x });
const aproape = (a: number, b: number, eps: number, m: string): void => { assert.ok(Math.abs(a - b) <= eps, `${m}: ${a} ≠ ${b}`); };

test('hipotrohoida R50 r30 d20: 3 ture, o cale închisă, pornește din (190, 100), la cel mult 0,01 mm de curba exactă', () => {
  const r = spirograf(S(), OPTIUNI_SPIROGRAF);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  assert.equal(r.ture, 3);
  assert.equal(ture(50, 30), 3);
  assert.equal(r.forme.length, 1);
  const f = r.forme[0]!;
  assert.ok(f.inchis);
  aproape(f.varfuri[0]!.p.x, 190, 1e-9, 'x0');
  aproape(f.varfuri[0]!.p.y, 100, 1e-9, 'y0');
  assert.ok(f.varfuri.some((v) => v.s.tip === 'C'), 'curbe, nu doar linii');
  const ab = abatere(f, S());
  assert.ok(ab <= 0.01 + 1e-9, `abaterea ${ab}`);
});

test('epitrohoida R60 r24 d10: 2 ture; toleranța 0,001 ține și ea; mai multe segmente decât la 0,01', () => {
  const s = S({ fel: 'epi', R: 60, r: 24, d: 10 });
  const a = spirograf(s, OPTIUNI_SPIROGRAF), b = spirograf(s, { ...OPTIUNI_SPIROGRAF, toleranta: 0.001 });
  assert.ok(a.ok && b.ok);
  if (!a.ok || !b.ok) return;
  assert.equal(a.ture, 2);
  aproape(a.forme[0]!.varfuri[0]!.p.x, 150 + 84 - 10, 1e-9, 'x0 = c + R + r − d');
  assert.ok(abatere(a.forme[0]!, s) <= 0.01 + 1e-9);
  assert.ok(abatere(b.forme[0]!, s) <= 0.001 + 1e-9);
  assert.ok(b.forme[0]!.varfuri.length > a.forme[0]!.varfuri.length);
});

test('straturile: 3 căi, cu d = 20, 22, 24, fiecare pe curba ei; rotirea de 90° pornește din (150, 140)', () => {
  const r = spirograf(S(), { ...OPTIUNI_SPIROGRAF, straturi: 3, pasD: 2 });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.forme.length, 3);
  r.forme.forEach((f, k) => { assert.ok(abatere(f, S({ d: 20 + 2 * k })) <= 0.01 + 1e-9, `stratul ${k}`); });
  const q = spirograf(S({ rotire: 90 }), OPTIUNI_SPIROGRAF);
  assert.ok(q.ok);
  if (!q.ok) return;
  const p0 = punct(S({ rotire: 90 }), 0);
  aproape(p0.x, 150, 1e-9, 'oracolul x'); aproape(p0.y, 140, 1e-9, 'oracolul y');
  aproape(q.forme[0]!.varfuri[0]!.p.x, 150, 1e-9, 'x0'); aproape(q.forme[0]!.varfuri[0]!.p.y, 140, 1e-9, 'y0');
});

test('refuzurile spirografului: r ≥ R la hipo, valori nepozitive sau neîntregi, prea multe ture, straturi greșite', () => {
  const o = OPTIUNI_SPIROGRAF;
  assert.deepEqual(spirograf(S({ r: 50 }), o), { ok: false, motiv: 'valori' });
  assert.deepEqual(spirograf(S({ r: 0 }), o), { ok: false, motiv: 'valori' });
  assert.deepEqual(spirograf(S({ d: -1 }), o), { ok: false, motiv: 'valori' });
  assert.deepEqual(spirograf(S({ R: Number.NaN }), o), { ok: false, motiv: 'valori' });
  assert.deepEqual(spirograf(S({ R: 100, r: 99.999 }), o), { ok: false, motiv: 'ture' });
  assert.deepEqual(spirograf(S(), { ...o, straturi: 0 }), { ok: false, motiv: 'valori' });
  assert.deepEqual(spirograf(S(), { ...o, straturi: 6 }), { ok: false, motiv: 'valori' });
  assert.deepEqual(spirograf(S(), { ...o, straturi: 1.5 }), { ok: false, motiv: 'valori' }, 'straturi neîntregi');
  assert.deepEqual(spirograf(S(), { ...o, toleranta: 0 }), { ok: false, motiv: 'valori' });
  // La epitrohoidă, r poate fi oricât (și peste R).
  assert.ok(spirograf(S({ fel: 'epi', R: 20, r: 30, d: 5 }), o).ok);
});

const patrat: Contur = {
  inchis: true,
  varfuri: [{ x: 155, y: 95 }, { x: 165, y: 95 }, { x: 165, y: 105 }, { x: 155, y: 105 }].map((p) => ({ p, s: { tip: 'L' as const } })),
};
const centruForma = (f: { varfuri: ReadonlyArray<{ p: { x: number; y: number } }> }): { x: number; y: number } => {
  const n = f.varfuri.length;
  return { x: f.varfuri.reduce((s, v) => s + v.p.x, 0) / n, y: f.varfuri.reduce((s, v) => s + v.p.y, 0) / n };
};

test('rozeta: pătratul de 6 ori pe cerc, micșorat până la 0,5: aria 100 · f², centrul copiei k la k · 60°, cu răsucirea', () => {
  const r = rozeta([patrat], { n: 6, centru: C, unghi: 360, scala: 0.5, rasucire: 0 });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.forme.length, 6);
  r.forme.forEach((f, k) => {
    const fk = 1 - (0.5 * k) / 5;
    aproape(arie(f), 100 * fk * fk, 1e-9, `aria copiei ${k}`);
    const c = centruForma(f), a = (k * 60 * Math.PI) / 180;
    aproape(c.x, 150 + 10 * fk * Math.cos(a), 1e-9, `x ${k}`);
    aproape(c.y, 100 + 10 * fk * Math.sin(a), 1e-9, `y ${k}`);
  });
  assert.deepEqual(r.forme[0], patrat, 'prima copie e chiar forma');
  const q = rozeta([patrat], { n: 4, centru: C, unghi: 360, scala: 1, rasucire: 10 });
  assert.ok(q.ok);
  if (!q.ok) return;
  q.forme.forEach((f, k) => {
    const c = centruForma(f), a = (k * 100 * Math.PI) / 180;
    aproape(c.x, 150 + 10 * Math.cos(a), 1e-9, `răsucit x ${k}`);
    aproape(c.y, 100 + 10 * Math.sin(a), 1e-9, `răsucit y ${k}`);
  });
  // Un unghi mai mic decât cercul: de la 0 la unghi, în n − 1 pași.
  const u = rozeta([patrat], { n: 3, centru: C, unghi: 90, scala: 1, rasucire: 0 });
  assert.ok(u.ok);
  if (!u.ok) return;
  const c2 = centruForma(u.forme[2]!);
  aproape(c2.x, 150, 1e-9, 'la 90°, x'); aproape(c2.y, 110, 1e-9, 'la 90°, y');
});

test('rozeta pe un cerc: arcele rămân arce, cu raza scalată; refuzurile', () => {
  const cerc: Contur = { inchis: true, varfuri: [{ p: { x: 165, y: 100 }, s: { tip: 'A', bulge: 1 } }, { p: { x: 155, y: 100 }, s: { tip: 'A', bulge: 1 } }] };
  const r = rozeta([cerc], { n: 3, centru: C, unghi: 360, scala: 0.5, rasucire: 0 });
  assert.ok(r.ok);
  if (!r.ok) return;
  const ultim = r.forme[2]!;
  assert.ok(ultim.varfuri.every((v) => v.s.tip === 'A'));
  const p = poligon(ultim, 64);
  const c = centruForma({ varfuri: p.map((x) => ({ p: x })) });
  for (const q of p) aproape(Math.hypot(q.x - c.x, q.y - c.y), 2.5, 1e-9, 'raza 5 · 0,5');
  assert.deepEqual(rozeta([cerc], { n: 1, centru: C, unghi: 360, scala: 1, rasucire: 0 }), { ok: false, motiv: 'valori' });
  assert.deepEqual(rozeta([cerc], { n: 361, centru: C, unghi: 360, scala: 1, rasucire: 0 }), { ok: false, motiv: 'valori' });
  assert.deepEqual(rozeta([cerc], { n: 4, centru: C, unghi: 360, scala: 0, rasucire: 0 }), { ok: false, motiv: 'valori' });
  assert.deepEqual(rozeta([cerc], { n: 4, centru: C, unghi: 0, scala: 1, rasucire: 0 }), { ok: false, motiv: 'valori' });
  assert.deepEqual(rozeta([], { n: 4, centru: C, unghi: 360, scala: 1, rasucire: 0 }), { ok: false, motiv: 'forma' });
});

test('martorul oracolului: un vârf mutat cu 0,1 mm se vede; o curbă cu alt d, la fel', () => {
  const r = spirograf(S(), OPTIUNI_SPIROGRAF);
  assert.ok(r.ok);
  if (!r.ok) return;
  const f = r.forme[0]!;
  const j = Math.floor(f.varfuri.length / 2);
  const mutat = { ...f, varfuri: f.varfuri.map((v, i) => (i === j ? { ...v, p: { x: v.p.x + 0.1, y: v.p.y } } : v)) };
  assert.ok(abatere(mutat, S()) >= 0.05, 'vârful mutat');
  assert.ok(abatere(f, S({ d: 20.2 })) >= 0.1, 'alt d');
});

test('din sămânță: 100 de încercări de spirografe la întâmplare (hipo și epi, până la 8 ture), fiecare la cel mult toleranța de curba exactă', () => {
  let x = 20261221;
  const aleator = (): number => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  let bune = 0;
  for (let i = 0; i < 100; i++) {
    const fel = aleator() < 0.5 ? 'hipo' : 'epi';
    const R = 20 + Math.round(aleator() * 60);
    // R și r întregi, la întâmplare; numărul de ture iese cât iese, iar cazurile cu peste 8 ture (sau r ≥ R la hipo) se sar.
    const r = fel === 'hipo' ? Math.max(1, Math.round((R * (1 + Math.floor(aleator() * 3))) / 5)) : 5 + Math.round(aleator() * 40);
    if (fel === 'hipo' && r >= R) continue;
    if (ture(R, r) > 8) continue;
    const d = Math.round(aleator() * r * 1.5 * 10) / 10;
    const tol = aleator() < 0.5 ? 0.01 : 0.003;
    const s = S({ fel, R, r, d, rotire: Math.round(aleator() * 360) });
    const rez = spirograf(s, { ...OPTIUNI_SPIROGRAF, toleranta: tol });
    assert.ok(rez.ok, `${JSON.stringify(s)}: ${rez.ok ? '' : rez.motiv}`);
    if (!rez.ok) continue;
    assert.equal(rez.ture, ture(R, r));
    const ab = abatere(rez.forme[0]!, s);
    assert.ok(ab <= tol + 1e-9, `${JSON.stringify(s)}, tol ${tol}: ${ab}`);
    bune++;
  }
  assert.ok(bune >= 30, `doar ${bune} cazuri`);
});

// --- 10.9↑b: decuparea la o regiune ---

const cercR = (cx: number, cy: number, r: number): Contur => ({ inchis: true, varfuri: [{ p: { x: cx + r, y: cy }, s: { tip: 'A', bulge: 1 } }, { p: { x: cx - r, y: cy }, s: { tip: 'A', bulge: 1 } }] });
const dreptunghiR = (x0: number, y0: number, x1: number, y1: number): Contur => ({
  inchis: true,
  varfuri: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }].map((p) => ({ p, s: { tip: 'L' as const } })),
});
const lungime = (f: Contur): number => { const p = poligon(f, 256); let l = 0; for (let i = 0; i + 1 < p.length; i++) l += Math.hypot(p[i + 1]!.x - p[i]!.x, p[i + 1]!.y - p[i]!.y); return l + (f.inchis ? Math.hypot(p[0]!.x - p.at(-1)!.x, p[0]!.y - p.at(-1)!.y) : Math.hypot(f.varfuri.at(-1)!.p.x - p.at(-1)!.x, f.varfuri.at(-1)!.p.y - p.at(-1)!.y)); };

test('decuparea: cercul R20 tăiat de jumătatea din dreapta: un arc deschis, de la (150, 80) la (150, 120), lung 20π', () => {
  const r = decupeaza([cercR(150, 100, 20)], [dreptunghiR(150, 50, 200, 150)]);
  assert.equal(r.length, 1);
  const a = r[0]!;
  assert.equal(a.inchis, false);
  assert.ok(a.varfuri.slice(0, -1).every((v) => v.s.tip === 'A'), 'arcele rămân arce');
  const capete = [a.varfuri[0]!.p, a.varfuri.at(-1)!.p].sort((u, v) => u.y - v.y);
  aproape(capete[0]!.x, 150, 1e-9, 'capătul de jos, x'); aproape(capete[0]!.y, 80, 1e-9, 'capătul de jos, y');
  aproape(capete[1]!.x, 150, 1e-9, 'capătul de sus, x'); aproape(capete[1]!.y, 120, 1e-9, 'capătul de sus, y');
  for (const q of poligon(a, 64)) assert.ok(q.x >= 150 - 1e-9, `${q.x}`);
  aproape(lungime(a), 20 * Math.PI, 1e-3, 'lungimea');
});

test('decuparea: toată înăuntru rămâne întreagă (închisă), toată afară pleacă; o linie deschisă tăiată în două', () => {
  assert.deepEqual(decupeaza([cercR(150, 100, 5)], [dreptunghiR(100, 50, 200, 150)]), [cercR(150, 100, 5)]);
  assert.deepEqual(decupeaza([cercR(150, 100, 5)], [dreptunghiR(0, 0, 10, 10)]), []);
  // O linie de la (0, 100) la (300, 100) prin două dreptunghiuri: două bucăți, [50, 100] și [200, 250].
  const linie: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 100 }, s: { tip: 'L' } }, { p: { x: 300, y: 100 }, s: { tip: 'L' } }] };
  const r = decupeaza([linie], [dreptunghiR(50, 50, 100, 150), dreptunghiR(200, 50, 250, 150)]);
  const capete = r.map((f) => [f.varfuri[0]!.p.x, f.varfuri.at(-1)!.p.x]).sort((u, v) => u[0]! - v[0]!);
  assert.equal(capete.length, 2);
  for (const [k, [a, b]] of [[50, 100], [200, 250]].entries()) { aproape(capete[k]![0]!, a!, 1e-9, `a ${k}`); aproape(capete[k]![1]!, b!, 1e-9, `b ${k}`); }
  // Regiunea cu o gaură (par-impar): linia tăiată în inelul dintre ele.
  const inel = decupeaza([linie], [dreptunghiR(50, 50, 250, 150), dreptunghiR(100, 60, 200, 140)]);
  assert.equal(inel.length, 2);
});

test('decuparea spirografului la un cerc R30: fiecare bucată înăuntru, capetele pe cerc, punctele pe curba exactă', () => {
  const s = S({ R: 50, r: 30, d: 20 });
  const g = spirograf(s, OPTIUNI_SPIROGRAF);
  assert.ok(g.ok);
  if (!g.ok) return;
  const r = decupeaza(g.forme, [cercR(150, 100, 30)]);
  assert.ok(r.length >= 2, `${r.length} bucăți`);
  for (const f of r) {
    assert.equal(f.inchis, false);
    for (const q of poligon(f, 32)) assert.ok(Math.hypot(q.x - 150, q.y - 100) <= 30 + 1e-6, 'înăuntru');
    for (const q of [f.varfuri[0]!.p, f.varfuri.at(-1)!.p]) aproape(Math.hypot(q.x - 150, q.y - 100), 30, 1e-6, 'capătul pe cerc');
  }
  // Fiecare punct al bucăților e pe spirograful exact (sub toleranță): o tăiere exactă nu mută curba.
  const pe = (q: { x: number; y: number }): number => { let m = Infinity; for (let k = 0; k <= 60000; k++) { const p = punct(s, (6 * Math.PI * k) / 60000); m = Math.min(m, Math.hypot(p.x - q.x, p.y - q.y)); } return m; };
  for (const f of r.slice(0, 2)) for (const q of poligon(f, 4)) assert.ok(pe(q) <= 0.01 + 2e-3, `${pe(q)}`);
});

test('decuparea: o fâșie de 0,8 mm pe o linie de 100 mm se găsește (pasul de judecată, nu doar capetele)', () => {
  const linie: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 100, y: 0 }, s: { tip: 'L' } }] };
  const r = decupeaza([linie], [dreptunghiR(40.3, -5, 41.1, 5)]);
  assert.equal(r.length, 1);
  aproape(r[0]!.varfuri[0]!.p.x, 40.3, 1e-9, 'începutul');
  aproape(r[0]!.varfuri.at(-1)!.p.x, 41.1, 1e-9, 'capătul');
});

test('decuparea: partea se schimbă doar într-un vârf (nicio trecere pe segmente): se taie în vârf', () => {
  // Deschisă: (0,0)→(10,0)→(20,0), regiunea x ≤ 10: rămâne doar primul segment.
  const des: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 10, y: 0 }, s: { tip: 'L' } }, { p: { x: 20, y: 0 }, s: { tip: 'L' } }] };
  const a = decupeaza([des], [dreptunghiR(-5, -5, 10, 5)]);
  assert.equal(a.length, 1);
  assert.deepEqual(a[0]!.varfuri.map((v) => v.p), [{ x: 0, y: 0 }, { x: 10, y: 0 }]);
  // Închisă: rombul (0,0), (5,5), (0,10), (−5,5); regiunea x ≤ 0 schimbă partea în vârfurile 0 și 2, deci și în vârful 0.
  const romb: Contur = { inchis: true, varfuri: [[0, 0], [5, 5], [0, 10], [-5, 5]].map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' as const } })) };
  const b = decupeaza([romb], [dreptunghiR(-20, -20, 0, 20)]);
  assert.equal(b.length, 1);
  assert.equal(b[0]!.inchis, false);
  assert.deepEqual(b[0]!.varfuri.map((v) => v.p), [{ x: 0, y: 10 }, { x: -5, y: 5 }, { x: 0, y: 0 }]);
});

// --- 10.9↑c-2: decuparea judecă după lungimea poligonului de control, nu după coardă (recenzia lui 10.9↑a–b) ---

const bucla: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'C', c1: { x: -30, y: 40 }, c2: { x: 30, y: 40 } } }, { p: { x: 0, y: 0 }, s: { tip: 'L' } }] };
const bez = (c: Contur, t: number): { x: number; y: number } => {
  const a = c.varfuri[0]!.p, b = c.varfuri[1]!.p, s = c.varfuri[0]!.s as { c1: { x: number; y: number }; c2: { x: number; y: number } }, u = 1 - t;
  return { x: u * u * u * a.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t * t * t * b.x, y: u * u * u * a.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t * t * t * b.y };
};
const inDreptunghi = (p: { x: number; y: number }, r: [number, number, number, number]): boolean => p.x > r[0] && p.x < r[2] && p.y > r[1] && p.y < r[3];

test('decuparea unei cubice închise în buclă (coarda 0): bucata dinăuntrul fâșiei x ∈ [1, 3], y ∈ [20, 50] rămâne', () => {
  const r = decupeaza([bucla], [dreptunghiR(1, 20, 3, 50)]);
  assert.ok(r.length >= 1, 'bucata dinăuntru nu se pierde');
  for (const f of r) for (const p of poligon(f, 64)) assert.ok(p.x >= 1 - 1e-6 && p.x <= 3 + 1e-6 && p.y >= 20 - 1e-6 && p.y <= 50 + 1e-6, `${p.x}, ${p.y}`);
});

test('decuparea cubicelor cu coarda mică, la întâmplare: aceleași bucăți înăuntru ca un eșantionaj dens pe lungime', () => {
  let x = 20261221;
  const aleator = (): number => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  let incercate = 0;
  for (let k = 0; k < 120; k++) {
    const a = { x: aleator() * 2, y: aleator() * 2 }, b = { x: a.x + aleator() * 2 - 1, y: a.y + aleator() * 2 - 1 };
    const c: Contur = { inchis: false, varfuri: [{ p: a, s: { tip: 'C', c1: { x: aleator() * 80 - 40, y: aleator() * 80 - 40 }, c2: { x: aleator() * 80 - 40, y: aleator() * 80 - 40 } } }, { p: b, s: { tip: 'L' } }] };
    const x0 = aleator() * 30 - 15, y0 = aleator() * 30 - 15, rd: [number, number, number, number] = [x0, y0, x0 + 1 + aleator() * 6, y0 + 1 + aleator() * 6];
    // Pe hârtie: câte intervale înăuntru dă un eșantionaj dens (20 000 de puncte), fără cele mai scurte de 3 pași.
    const N = 20000, ins: boolean[] = [];
    for (let i = 0; i <= N; i++) ins.push(inDreptunghi(bez(c, i / N), rd));
    let asteptat = 0;
    for (let i = 0; i <= N; i++) if (ins[i] && (i === 0 || !ins[i - 1])) { let j = i; while (j <= N && ins[j]) j++; if (j - i >= 3) asteptat++; }
    if (asteptat === 0) continue;
    incercate++;
    const r = decupeaza([c], [dreptunghiR(...rd)]);
    assert.equal(r.length, asteptat, `cazul ${k}`);
    for (const f of r) for (const p of poligon(f, 32)) assert.ok(p.x >= rd[0] - 1e-6 && p.x <= rd[2] + 1e-6 && p.y >= rd[1] - 1e-6 && p.y <= rd[3] + 1e-6, `cazul ${k}: ${p.x}, ${p.y}`);
  }
  assert.ok(incercate >= 20, `doar ${incercate} cazuri cu ceva înăuntru`);
});

test('decuparea unui arc de 350° cu coarda de 1 mm: o fâșie îngustă pe partea lui depărtată se găsește (nu doar unde cade un eșantion)', () => {
  const arc350: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'A', bulge: Math.tan((350 * Math.PI) / 180 / 4) } }, { p: { x: 1, y: 0 }, s: { tip: 'L' } }] };
  // Un punct de pe partea depărtată, la 52,3 % din arc (nu pe un pas rotund al vreunui eșantionaj), din eșantionarea
  // oracolului; fâșia verticală de 0,3 mm îl cuprinde (acolo arcul e aproape orizontal).
  const pts = poligon(arc350, 4096);
  const far = pts[Math.round(0.523 * (pts.length - 1))]!;
  const r = decupeaza([arc350], [dreptunghiR(far.x - 0.15, far.y - 1, far.x + 0.15, far.y + 1)]);
  assert.equal(r.length, 1);
  for (const p of poligon(r[0]!, 32)) assert.ok(Math.abs(p.x - far.x) <= 0.15 + 1e-6, `${p.x}`);
});

test('decuparea unei cubice aproape drepte, cu viteza neuniformă în t: o fâșie de 0,05 mm la mijloc se găsește (recenzia lui 10.9↑c-2)', () => {
  // a = c1 = (0, 0), c2 = b = (10, 0): x(t) = 10·(3t² − 2t³), viteza 15 la t = 0,5 (de 1,5 ori media). Fâșia x ∈ [5,01; 5,06]
  // cade între două puncte ale unui eșantionaj făcut din lungimea poligonului de control (200 de puncte, pasul 0,075 la mijloc).
  const c: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'C', c1: { x: 0, y: 0 }, c2: { x: 10, y: 0 } } }, { p: { x: 10, y: 0 }, s: { tip: 'L' } }] };
  const r = decupeaza([c], [dreptunghiR(5.01, -1, 5.06, 1)]);
  assert.equal(r.length, 1);
  aproape(r[0]!.varfuri[0]!.p.x, 5.01, 1e-9, 'începutul');
  aproape(r[0]!.varfuri.at(-1)!.p.x, 5.06, 1e-9, 'capătul');
});
