/**
 * Plasa reliefului (ADR 0296, felia 24.1↑a), judecată din afara ei, fără să-i citească algoritmul:
 *
 * - **toleranța:** fiecare punct al grilei stă într-un triunghi al suprafeței, iar abaterea lui pe verticală față de planul
 *   triunghiului e cel mult toleranța (planul se socotește aici, din cele trei vârfuri);
 * - **etanșeitatea** (închisă): fiecare muchie e a exact două fețe, cu sensuri opuse; V − M + F = 2;
 * - **sensul fețelor:** suprafața privește în sus, baza în jos, pereții în afară; volumul din teorema divergenței e chiar
 *   Σ aria_xy · (z̄ − z_bază) pe triunghiurile suprafeței;
 * - **deschisă:** doar suprafața, cu marginea exact pe perimetrul grilei;
 * - **dalele:** reliefuri peste 257 de puncte pe latură (mai multe dale), cu marginea grilei în mijlocul unei dale, se lipesc
 *   fără găuri (aceeași probă a muchiilor);
 * - **plafonul, refuzurile, fișierele** (STL binar, OBJ), citite înapoi aici.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plasaRelief, varfPlasa, type PlasaRelief } from '../../src/relief/plasa.ts';
import { obj, stl } from '../../src/relief/fisierPlasa.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { compune } from '../../src/relief/compunere.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';

/** Generator determinist (LCG), ca probele să fie aceleași la fiecare rulare. */
function aleator(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/** Grila nx × ny (rândul 0 jos) din funcția indicilor (i, j). */
function grila(nx: number, ny: number, f: (i: number, j: number) => number): Float32Array {
  const z = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j * nx + i] = f(i, j);
  return z;
}

/** Un relief neted (câteva cocoașe) cu puțin zgomot, ca un relief adevărat. */
function reliefNeted(nx: number, ny: number, samanta: number, zgomot: number): Float32Array {
  const r = aleator(samanta);
  const cocoase = Array.from({ length: 5 }, () => ({ x: r() * nx, y: r() * ny, h: 1 + r() * 4, l: 20 + r() * 60 }));
  return grila(nx, ny, (i, j) => {
    let z = 0;
    for (const c of cocoase) { const d2 = ((i - c.x) ** 2 + (j - c.y) ** 2) / (c.l * c.l); z += c.h / (1 + d2); }
    return z + (r() - 0.5) * zgomot;
  });
}

type Punct = readonly [number, number, number];
const punct = (p: PlasaRelief, k: number): Punct => { const o = new Float64Array(3); varfPlasa(p, k, o); return [o[0]!, o[1]!, o[2]!]; };

/** Toleranța și acoperirea: fiecare punct al grilei, într-un triunghi al suprafeței, la cel mult `tol` de planul lui. */
function judecaToleranta(p: PlasaRelief, z: ArrayLike<number>, tol: number): number {
  const n = p.nx * p.ny, acoperit = new Uint8Array(n);
  let maxim = 0;
  for (let t = 0; t < p.sus; t++) {
    const k = [p.fete[3 * t]!, p.fete[3 * t + 1]!, p.fete[3 * t + 2]!];
    for (const x of k) assert.ok(x < n, `fața ${t} a suprafeței are un vârf care nu e al grilei (${x})`);
    const [ai, aj, bi, bj, ci, cj] = [k[0]! % p.nx, Math.floor(k[0]! / p.nx), k[1]! % p.nx, Math.floor(k[1]! / p.nx), k[2]! % p.nx, Math.floor(k[2]! / p.nx)];
    const d = (bi - ai) * (cj - aj) - (ci - ai) * (bj - aj);
    assert.ok(d > 0, `fața ${t} a suprafeței nu e în sens trigonometric (d = ${d})`);
    const [ha, hb, hc] = [z[k[0]!]!, z[k[1]!]!, z[k[2]!]!];
    for (let j = Math.min(aj, bj, cj); j <= Math.max(aj, bj, cj); j++) {
      for (let i = Math.min(ai, bi, ci); i <= Math.max(ai, bi, ci); i++) {
        const nb = (i - ai) * (cj - aj) - (ci - ai) * (j - aj), nc = (bi - ai) * (j - aj) - (i - ai) * (bj - aj);
        if (nb < 0 || nc < 0 || nb + nc > d) continue;
        const plan = ha + (nb / d) * (hb - ha) + (nc / d) * (hc - ha), ab = Math.abs(plan - z[j * p.nx + i]!);
        if (ab > maxim) maxim = ab;
        acoperit[j * p.nx + i] = 1;
      }
    }
  }
  assert.ok(maxim <= tol + 1e-9, `abaterea cea mai mare ${maxim} trece de toleranța ${tol}`);
  const lipsa = acoperit.indexOf(0);
  assert.equal(lipsa, -1, `punctul (${lipsa % p.nx}, ${Math.floor(lipsa / p.nx)}) nu e în niciun triunghi`);
  return maxim;
}

/** Muchiile orientate: fiecare o dată, iar inversa ei o dată (închisă), sau doar pe perimetru fără pereche (deschisă). */
function muchii(p: PlasaRelief): { readonly perechi: number; readonly libere: Array<readonly [number, number]>; readonly varfuri: number } {
  const m = new Map<number, number>(), varfuri = new Set<number>(), B = 2 ** 26;
  const tot = p.fete.length / 3;
  for (let t = 0; t < tot; t++) {
    for (let e = 0; e < 3; e++) {
      const a = p.fete[3 * t + e]!, b = p.fete[3 * t + (e + 1) % 3]!;
      varfuri.add(a);
      const c = a * B + b;
      assert.ok(!m.has(c), `muchia ${a} → ${b} e a două fețe în același sens`);
      m.set(c, t);
    }
  }
  let perechi = 0;
  const libere: Array<readonly [number, number]> = [];
  for (const c of m.keys()) {
    const a = Math.floor(c / B), b = c % B;
    if (m.has(b * B + a)) perechi++; else libere.push([a, b]);
  }
  return { perechi: perechi / 2, libere, varfuri: varfuri.size };
}

function normala(a: Punct, b: Punct, c: Punct): Punct {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
}

/** Închisă: etanșă, Euler, sensul fețelor și volumul. */
function judecaInchisa(p: PlasaRelief): void {
  assert.ok(p.zBaza !== null);
  const { libere, perechi, varfuri } = muchii(p), f = p.fete.length / 3;
  assert.deepEqual(libere.slice(0, 3), [], `${libere.length} muchii fără pereche`);
  assert.equal(varfuri - perechi + f, 2, `V − M + F = ${varfuri} − ${perechi} + ${f}`);
  const cx = (p.nx * p.celula) / 2, cy = (p.ny * p.celula) / 2;
  let vol = 0, asteptat = 0;
  for (let t = 0; t < f; t++) {
    const a = punct(p, p.fete[3 * t]!), b = punct(p, p.fete[3 * t + 1]!), c = punct(p, p.fete[3 * t + 2]!), n = normala(a, b, c);
    vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    if (t < p.sus) {
      assert.ok(n[2] > 0, `fața ${t} a suprafeței nu privește în sus`);
      asteptat += (n[2] / 2) * ((a[2] + b[2] + c[2]) / 3 - p.zBaza);
    } else if (a[2] === p.zBaza && b[2] === p.zBaza && c[2] === p.zBaza) {
      assert.ok(n[2] < 0, `fața ${t} a bazei nu privește în jos`);
    } else {
      assert.ok(Math.abs(n[2]) < 1e-12, `peretele ${t} nu e vertical`);
      const mx = (a[0] + b[0] + c[0]) / 3 - cx, my = (a[1] + b[1] + c[1]) / 3 - cy;
      assert.ok(n[0] * mx + n[1] * my > 0, `peretele ${t} nu privește în afară`);
    }
  }
  assert.ok(Math.abs(vol - asteptat) <= 1e-6 * Math.max(1, asteptat), `volumul ${vol}, așteptat ${asteptat}`);
}

test('suprafața stă la cel mult toleranța de fiecare punct al grilei, pe o dală, pe mai multe și cu marginea în mijlocul unei dale', () => {
  for (const [nx, ny, tol, s] of [[120, 90, 0.05, 1], [300, 270, 0.02, 2], [513, 260, 0.1, 3], [257, 257, 0.03, 4], [700, 40, 0.01, 5]] as const) {
    const z = reliefNeted(nx, ny, s, 0.01);
    const r = plasaRelief(z, nx, ny, 0.2, { toleranta: tol, baza: null });
    assert.ok(r.ok, `${nx} × ${ny}`);
    judecaToleranta(r.plasa, z, tol);
    // Simplificarea chiar simplifică: mult sub plasa întreagă.
    assert.ok(r.plasa.sus < 2 * (nx - 1) * (ny - 1), `${nx} × ${ny}: ${r.plasa.sus} triunghiuri`);
  }
});

test('la toleranța 0, suprafața trece prin fiecare punct: abaterea e 0, iar un relief zgomotos (fără puncte pe un plan cu vecinele) are plasa întreagă', () => {
  const nx = 60, ny = 45, r0 = aleator(9), z = grila(nx, ny, () => r0() * 3);
  const r = plasaRelief(z, nx, ny, 0.5, { toleranta: 0, baza: null });
  assert.ok(r.ok);
  assert.equal(judecaToleranta(r.plasa, z, 0), 0);
  assert.equal(r.plasa.sus, 2 * (nx - 1) * (ny - 1));
});

test('un relief plat iese cu foarte puține triunghiuri, și la toleranța 0 (și pe marginile comune ale dalelor)', () => {
  const nx = 600, ny = 300, z = grila(nx, ny, () => 1.25);
  const r = plasaRelief(z, nx, ny, 0.1, { toleranta: 0, baza: 2 });
  assert.ok(r.ok);
  judecaToleranta(r.plasa, z, 0);
  judecaInchisa(r.plasa);
  assert.ok(r.plasa.sus < 0.05 * 2 * (nx - 1) * (ny - 1), `${r.plasa.sus} triunghiuri pentru un relief plat`);
});

test('închisă: etanșă, cu Euler 2, suprafața în sus, baza în jos, pereții în afară, volumul exact; și peste mai multe dale', () => {
  for (const [nx, ny, tol, s] of [[80, 50, 0.05, 11], [300, 270, 0.02, 12], [513, 260, 0.1, 13], [2, 2, 0, 14], [2, 300, 0.01, 15]] as const) {
    const z = reliefNeted(nx, ny, s, 0.02);
    const r = plasaRelief(z, nx, ny, 0.25, { toleranta: tol, baza: 2 });
    assert.ok(r.ok, `${nx} × ${ny}`);
    judecaToleranta(r.plasa, z, tol);
    judecaInchisa(r.plasa);
  }
});

test('baza stă la grosimea aleasă sub cel mai jos punct dintre planul zero și relief', () => {
  const nx = 40, ny = 30;
  const sus = plasaRelief(grila(nx, ny, (i) => 1 + i / 40), nx, ny, 1, { toleranta: 0.01, baza: 3 });
  assert.ok(sus.ok);
  assert.equal(sus.plasa.zBaza, -3);
  const jos = plasaRelief(grila(nx, ny, (i, j) => (i === 5 && j === 7 ? -1.5 : 0.5)), nx, ny, 1, { toleranta: 0.01, baza: 2 });
  assert.ok(jos.ok);
  assert.equal(jos.plasa.zBaza, -3.5);
  judecaInchisa(jos.plasa);
});

test('deschisă: doar suprafața, iar muchiile fără pereche sunt exact perimetrul grilei', () => {
  const nx = 300, ny = 270, z = reliefNeted(nx, ny, 21, 0.01);
  const r = plasaRelief(z, nx, ny, 0.2, { toleranta: 0.05, baza: null });
  assert.ok(r.ok);
  assert.equal(r.plasa.zBaza, null);
  assert.equal(r.plasa.fete.length, 3 * r.plasa.sus);
  const { libere } = muchii(r.plasa);
  let lungime = 0;
  for (const [a, b] of libere) {
    const [ai, aj, bi, bj] = [a % nx, Math.floor(a / nx), b % nx, Math.floor(b / nx)];
    const pePerimetru = (ai === bi && (ai === 0 || ai === nx - 1)) || (aj === bj && (aj === 0 || aj === ny - 1));
    assert.ok(pePerimetru, `muchia liberă (${ai}, ${aj}) → (${bi}, ${bj}) nu e pe perimetru`);
    lungime += Math.abs(bi - ai) + Math.abs(bj - aj);
  }
  assert.equal(lungime, 2 * (nx - 1 + ny - 1));
});

test('vârfurile: în centrele celulelor, la celula dată, cu Z-ul compusului', () => {
  const nx = 10, ny = 8, z = grila(nx, ny, (i, j) => i * 0.1 + j);
  const r = plasaRelief(z, nx, ny, 0.4, { toleranta: 0, baza: 1 });
  assert.ok(r.ok);
  assert.deepEqual(punct(r.plasa, 3 * nx + 2), [(2 + 0.5) * 0.4, (3 + 0.5) * 0.4, z[3 * nx + 2]!]);
  const n = nx * ny;
  assert.deepEqual(punct(r.plasa, n + 3 * nx + 2), [(2 + 0.5) * 0.4, (3 + 0.5) * 0.4, r.plasa.zBaza!]);
});

test('refuzurile: grila prea mică, toleranța și baza greșite, plafonul (cu numărul adevărat)', () => {
  const z = reliefNeted(50, 40, 31, 0.5);
  assert.deepEqual(plasaRelief(new Float32Array(5), 1, 5, 1, { toleranta: 0, baza: 1 }), { ok: false, cod: 'mica' });
  assert.deepEqual(plasaRelief(z, 50, 40, 1, { toleranta: -0.1, baza: 1 }), { ok: false, cod: 'toleranta' });
  assert.deepEqual(plasaRelief(z, 50, 40, 1, { toleranta: Number.NaN, baza: 1 }), { ok: false, cod: 'toleranta' });
  assert.deepEqual(plasaRelief(z, 50, 40, 1, { toleranta: 0, baza: 0 }), { ok: false, cod: 'baza' });
  assert.deepEqual(plasaRelief(z, 50, 40, 1, { toleranta: 0, baza: Number.POSITIVE_INFINITY }), { ok: false, cod: 'baza' });
  const tot = plasaRelief(z, 50, 40, 1, { toleranta: 0, baza: 1 });
  assert.ok(tot.ok);
  const total = tot.plasa.fete.length / 3;
  assert.deepEqual(plasaRelief(z, 50, 40, 1, { toleranta: 0, baza: 1, plafon: total - 1 }), { ok: false, cod: 'prea-mare', triunghiuri: total });
  assert.ok(plasaRelief(z, 50, 40, 1, { toleranta: 0, baza: 1, plafon: total }).ok);
});

test('STL binar: antetul, numărul, normalele și vârfurile (Float32) citite înapoi', () => {
  const nx = 70, ny = 33, z = reliefNeted(nx, ny, 41, 0.01);
  const r = plasaRelief(z, nx, ny, 0.3, { toleranta: 0.02, baza: 2 });
  assert.ok(r.ok);
  const b = stl(r.plasa), f = r.plasa.fete.length / 3, dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  assert.equal(b.byteLength, 84 + 50 * f);
  const antet = new TextDecoder().decode(b.subarray(0, 80));
  assert.ok(antet.startsWith('cncvs2 relief, mm'), antet);
  assert.ok(!antet.startsWith('solid'));
  assert.equal(dv.getUint32(80, true), f);
  for (let t = 0; t < f; t++) {
    const o = 84 + 50 * t, n = [0, 1, 2].map((k) => dv.getFloat32(o + 4 * k, true));
    const v = [0, 1, 2].map((q) => [0, 1, 2].map((k) => dv.getFloat32(o + 12 + 12 * q + 4 * k, true)));
    for (let q = 0; q < 3; q++) assert.deepEqual(v[q], [...punct(r.plasa, r.plasa.fete[3 * t + q]!)].map(Math.fround));
    assert.ok(Math.abs(Math.hypot(n[0]!, n[1]!, n[2]!) - 1) < 1e-6);
    const c = normala(v[0] as unknown as Punct, v[1] as unknown as Punct, v[2] as unknown as Punct);
    assert.ok(c[0] * n[0]! + c[1] * n[1]! + c[2] * n[2]! > 0, `normala feței ${t} e întoarsă`);
    assert.equal(dv.getUint16(o + 48, true), 0);
  }
});

test('OBJ: fiecare vârf o dată, fețele cu indicii lor (de la 1), coordonatele la 0,0001 mm', () => {
  const nx = 50, ny = 20, z = reliefNeted(nx, ny, 51, 0.01);
  const r = plasaRelief(z, nx, ny, 0.3, { toleranta: 0.02, baza: 1.5 });
  assert.ok(r.ok);
  const text = new TextDecoder().decode(concat(obj(r.plasa, 'Relief „ă”\nlinia a doua')));
  const linii = text.split('\n').filter((l) => l !== '');
  assert.ok(linii[0]!.startsWith('# cncvs2 relief, mm'), linii[0] ?? '');
  // Numele stă într-un comentariu, pe un singur rând: un rând nou din nume nu începe o linie a fișierului.
  assert.ok(linii[1]!.startsWith('# Relief „ă” linia a doua'), linii[1] ?? '');
  assert.ok(linii.every((l) => l.startsWith('#') || l.startsWith('v ') || l.startsWith('f ')));
  const v = linii.filter((l) => l.startsWith('v ')).map((l) => l.slice(2).split(' ').map(Number));
  const fete = linii.filter((l) => l.startsWith('f ')).map((l) => l.slice(2).split(' ').map(Number));
  assert.equal(fete.length, r.plasa.fete.length / 3);
  const folosite = new Set(r.plasa.fete);
  assert.equal(v.length, folosite.size);
  for (let t = 0; t < fete.length; t++) {
    for (let q = 0; q < 3; q++) {
      const ix = fete[t]![q]!;
      assert.ok(Number.isInteger(ix) && ix >= 1 && ix <= v.length);
      const p = punct(r.plasa, r.plasa.fete[3 * t + q]!);
      for (let k = 0; k < 3; k++) assert.ok(Math.abs(v[ix - 1]![k]! - p[k]!) <= 0.00005 + 1e-12, `fața ${t}, vârful ${q}`);
    }
  }
});

function concat(parti: readonly Uint8Array[]): Uint8Array {
  const tot = new Uint8Array(parti.reduce((s, p) => s + p.byteLength, 0));
  let o = 0;
  for (const p of parti) { tot.set(p, o); o += p.byteLength; }
  return tot;
}

test('prin workerul reliefului: straturile vizibile compuse, plasa și fișierul, ca pe compusul calculat aici; refuzurile cu codul lor', async () => {
  const nx = 300, ny = 140, c = 0.3;
  const strat = async (v: Float32Array) => {
    const st = await stratDinGrila(v, nx, ny), octeti = Object.fromEntries(st.octeti), h = hartaDinText(st.text);
    const d = h ? daleDinHarta(h, (a) => octeti[a]) : null;
    assert.ok(d?.ok);
    return { harta: st.text, octeti, valori: grilaDinDale(nx, ny, d.dale) };
  };
  const a = await strat(reliefNeted(nx, ny, 61, 0)), b = await strat(reliefNeted(nx, ny, 62, 0)), ascuns = await strat(grila(nx, ny, () => 40));
  const cerere = (fisier: 'stl' | 'obj', toleranta: number, baza: number | null) => reliefInBazin({
    tip: 'spre-plasa', nx, ny, celula: c, fisier, toleranta, baza, nume: 'Probă',
    straturi: [
      { mod: 'aduna', vizibil: true, harta: a.harta, octeti: { ...a.octeti } },
      { mod: 'aduna', vizibil: false, harta: ascuns.harta, octeti: { ...ascuns.octeti } },
      { mod: 'aduna', vizibil: true, harta: b.harta, octeti: { ...b.octeti } },
    ],
  });
  const compus = compune(nx * ny, [{ mod: 'aduna', vizibil: true, valori: a.valori }, { mod: 'aduna', vizibil: true, valori: b.valori }]);
  const asteptat = plasaRelief(compus, nx, ny, c, { toleranta: 0.02, baza: 2 });
  assert.ok(asteptat.ok);
  const r = await cerere('stl', 0.02, 2);
  assert.ok(r.ok && r.tip === 'plasa', JSON.stringify(r).slice(0, 200));
  assert.equal(r.triunghiuri, asteptat.plasa.fete.length / 3);
  assert.equal(r.parti.length, 1);
  assert.deepEqual([...r.parti[0]!], [...stl(asteptat.plasa)]);
  const o = await cerere('obj', 0.02, null);
  assert.ok(o.ok && o.tip === 'plasa');
  const deschisa = plasaRelief(compus, nx, ny, c, { toleranta: 0.02, baza: null });
  assert.ok(deschisa.ok);
  assert.deepEqual([...concat(o.parti)], [...concat(obj(deschisa.plasa, 'Probă'))]);
  const rau = await cerere('stl', -1, 2);
  assert.deepEqual(rau, { ok: false, cod: 'plasa', detaliu: 'toleranta' });
});

test('în aplicație: refuzul workerului citit (plafonul cu numărul lui) și numele fișierului', async () => {
  const { dinRefuz, numePlasa } = await import('../../src/app/reliefPlasa.ts');
  assert.deepEqual(dinRefuz('plasa', 'prea-mare:12345678'), { stare: 'prea-mare', triunghiuri: 12345678 });
  assert.deepEqual(dinRefuz('plasa', 'toleranta'), { stare: 'toleranta' });
  assert.deepEqual(dinRefuz('plasa', 'baza'), { stare: 'baza' });
  assert.deepEqual(dinRefuz('dale-lipsa', 'a,b'), { stare: 'lipsa' });
  for (const [cod, d] of [['plasa', 'mica'], ['plasa', undefined], ['plasa', 'prea-mare:'], ['harta', undefined]] as const) {
    assert.deepEqual(dinRefuz(cod, d), { stare: 'eroare' }, `${cod} ${d}`);
  }
  assert.equal(numePlasa('jumatati.png', 'stl'), 'jumatati.stl');
  assert.equal(numePlasa('Plăcuță a/b:c', 'obj'), 'Plăcuță a-b-c.obj');
  assert.equal(numePlasa('   ', 'stl'), 'relief.stl');
});
