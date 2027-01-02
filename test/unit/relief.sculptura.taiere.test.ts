/**
 * Sculptura reliefului, felia 22.A↑-4 (recenzia lui 22.A↑-3): tușa trasă dincolo de relief (ADR 0381 §1, „Punctele tușei”).
 * Punctele stau în dreptunghiul grilei lărgit cu 2R pe fiecare parte; modul taie fiecare segment al tușei la dreptunghi
 * (`taietorTusa`), nu mută punctele separat pe fiecare axă (aceea strica drumul dinăuntru: un salt mare își schimba panta, iar un
 * drum tot în afară tăia colțul), iar o ieșire urmată de o intrare se leagă pe marginea dreptunghiului, ocolind colțurile.
 * - Marginea dreptunghiului e la cel puțin 2R + c / 2 de orice centru: un segment de pe ea nu atinge nicio celulă și nu intră în
 *   lanțul egalității (R + 10⁻⁹).
 * - Cu 2R (nu R), lungimea tușei σ (Întinde) e aceeași: după orice tăietură, piciorul unei celule e la cel puțin R de marginea
 *   dreptunghiului, deci σ ≥ R pe ambele drumuri, iar Întinde citește min(σ, R).
 * Proba: aceleași valori ca drumul adevărat (punctele netăiate, prin aceeași funcție pură) până la ultimul bit al rotunjirii, pe
 * tușe la întâmplare cu ieșiri, intrări și colțuri, la toate pensulele; plus cazurile recenzentului, cu numărul celulelor pe hârtie
 * ale drumului adevărat. „Până la ultimul bit” (felia 22.A↑-5, recenzia lui 22.A↑-4): o celulă de la marginea razei poate ieși cu o
 * unitate Float32 alta (distanța la segmentul tăiat se rotunjește altfel decât la cel întreg), deci valorile se compară la cel mult
 * o unitate Float32, iar cele două cazuri ale recenziei o arată.
 * Tăietorul e al tușei (`Tusa.taie`, felia 22.A↑-5): raza lui e a pensulei tușei, deci modul nu-i poate da alta.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dale as numarDale } from '../../src/relief/grila.ts';
import { aplicaTusa, MARGINE_RAZE, motivTusa, taietorTusa, tusaNoua, type Cadere, type FelPensula, type Pensula, type TusaDate } from '../../src/relief/sculptura.ts';
import { distantaTusaO } from '../oracles/sculptura.ts';

type G = { readonly nx: number; readonly ny: number; readonly celula: number };
const pensula = (p: Partial<Pensula>): Pensula => ({ fel: 'adauga', raza: 3, taria: 1, inaltime: 1, cadere: 'plata', spre: 'zero', ...p });

/** Valorile z(i, j) ale stratului (Float32), pe dale. */
function stratDe(g: G, z: (i: number, j: number) => number): (k: number) => Float32Array {
  const { tx } = numarDale(g.nx, g.ny);
  return (k) => {
    const ti = k % tx, tj = Math.floor(k / tx), o = new Float32Array(65_536).fill(NaN);
    for (let b = 0; b < 256; b++) for (let a = 0; a < 256; a++) {
      const i = ti * 256 + a, j = tj * 256 + b;
      if (i < g.nx && j < g.ny) o[b * 256 + a] = Math.fround(z(i, j));
    }
    return o;
  };
}

/** Punctele tăiate de modul, la fel ca la mausul tras (unul câte unul). */
function taiate(g: G, raza: number, puncte: readonly number[]): number[] {
  const t = taietorTusa(g, raza), r: number[] = [];
  for (let q = 0; q + 1 < puncte.length; q += 2) r.push(...t.adauga(puncte[q]!, puncte[q + 1]!));
  return r;
}

/** Celulele schimbate de tușă (cheia „i,j” → valoarea nouă). */
function schimbate(g: G, strat: (k: number) => Float32Array, d: TusaDate): Map<string, number> {
  const { tx } = numarDale(g.nx, g.ny), m = new Map<string, number>();
  if (d.puncte.length === 0) return m;
  for (const [k, v] of aplicaTusa(g, d, { strat }).dale()) {
    const vechi = strat(k);
    for (let q = 0; q < 65_536; q++) {
      const a = v[q]!, b = vechi[q]!;
      if (a === b || (a !== a && b !== b)) continue;
      m.set(`${(k % tx) * 256 + (q % 256)},${Math.floor(k / tx) * 256 + Math.floor(q / 256)}`, a);
    }
  }
  return m;
}

/** O unitate Float32 la mărimea lui x (ultimul bit al mantisei; 2⁻¹⁴⁹ la zero). */
const unitate = (x: number): number => (x === 0 ? 2 ** -149 : 2 ** (Math.floor(Math.log2(Math.abs(x))) - 23));

/**
 * Celulele în care două rezultate diferă cu mai mult de o unitate Float32 (o celulă schimbată doar într-unul, sau cu altă valoare
 * dincolo de ultimul bit al rotunjirii); `exact`: și cele care diferă doar în ultimul bit.
 */
function diferente(a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): number {
  return diferenteCu(a, b).peste;
}
function diferenteCu(a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): { readonly peste: number; readonly exact: number } {
  let peste = 0, exact = 0;
  for (const [k, x] of a) {
    const y = b.get(k);
    if (y === undefined) { peste++; exact++; continue; }
    if (x === y || (x !== x && y !== y)) continue;
    exact++;
    if (!(Math.abs(x - y) <= unitate(Math.max(Math.abs(x), Math.abs(y))))) peste++;
  }
  for (const k of b.keys()) if (!a.has(k)) { peste++; exact++; }
  return { peste, exact };
}

test('cazurile recenzentului: un salt mare și un drum tot în afară dau aceleași celule ca drumul adevărat', () => {
  const g: G = { nx: 160, ny: 80, celula: 1 }, R = 3, strat = stratDe(g, () => 1), p = pensula({ raza: R });
  for (const puncte of [[90, 25, 200, 40], [153, 20, 50, 103]]) {
    // Pe hârtie (oracolul): celulele cu centrul la mai puțin de R de drumul adevărat (căderea plată, tăria 1: toate cresc cu 1).
    let celule = 0;
    for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) if (distantaTusaO(i + 0.5, j + 0.5, puncte) < R) celule++;
    const adevarat = schimbate(g, strat, { pensula: p, mod: 'aduna', puncte });
    assert.equal(adevarat.size, celule, `drumul adevărat ${puncte.join(', ')}`);
    assert.ok(celule > 50, `${celule}`);
    const t = taiate(g, R, puncte);
    assert.equal(motivTusa({ pensula: p, mod: 'aduna', puncte: t }, g.celula, g), null, `${t.join(', ')}`);
    assert.equal(diferente(adevarat, schimbate(g, strat, { pensula: p, mod: 'aduna', puncte: t })), 0, `${puncte.join(', ')} → ${t.join(', ')}`);
  }
});

test('ieșirea și intrarea pe lângă un colț: legătura merge pe margine, nu taie colțul', () => {
  const g: G = { nx: 64, ny: 64, celula: 1 }, R = 4, strat = stratDe(g, () => 0), p = pensula({ raza: R });
  // Iese prin stânga, ocolește colțul de jos-stânga pe departe, intră prin jos.
  const puncte = [6, 20, -50, 20, -50, -50, 20, -50, 20, 6];
  const t = taiate(g, R, puncte);
  // Colțul dreptunghiului (−2R, −2R) e pe drum: legătura ocolește colțul.
  assert.ok(t.some((_, q) => q % 2 === 0 && t[q] === -2 * R && t[q + 1] === -2 * R), `${t.join(', ')}`);
  assert.equal(diferente(schimbate(g, strat, { pensula: p, mod: 'aduna', puncte }), schimbate(g, strat, { pensula: p, mod: 'aduna', puncte: t })), 0);
  // O tușă tot în afară nu dă niciun punct (nimic de pus).
  assert.deepEqual(taiate(g, R, [-30, -30, -40, 90, 200, 300]), []);
});

test('tușe la întâmplare cu ieșiri și intrări: aceleași valori ca drumul adevărat (până la ultimul bit al rotunjirii), la toate pensulele (și Întinde, cu σ)', () => {
  let seed = 7;
  const rnd = (): number => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  const feluri: readonly FelPensula[] = ['adauga', 'scoate', 'netezeste', 'sterge', 'intinde'];
  const caderi: readonly Cadere[] = ['plata', 'neteda', 'liniara', 'sferica'];
  let cazuri = 0, cuIesiri = 0, rele = 0, celule = 0, total = 0;
  for (let caz = 0; caz < 120; caz++) {
    const c = [0.5, 1, 0.75][caz % 3]!, nx = 96 + Math.floor(rnd() * 64), ny = 64 + Math.floor(rnd() * 64), g: G = { nx, ny, celula: c };
    const W = nx * c, H = ny * c, R = c * (1 + rnd() * 10);
    const z = (i: number, j: number): number => 0.3 * i * c + 0.2 * j * c + 2 * ((i * 7 + j * 13) % 5);
    const strat = stratDe(g, z);
    const puncte: number[] = [];
    let x = W * rnd(), y = H * rnd();
    for (let k = 0; k < 6 + Math.floor(rnd() * 10); k++) {
      puncte.push(x, y);
      // Pași mari, des dincolo de relief (până la ~3 laturi), cu întoarceri.
      x = -W + 3 * W * rnd();
      y = -H + 3 * H * rnd();
    }
    puncte.push(x, y);
    const p = pensula({ fel: feluri[caz % 5]!, raza: R, cadere: caderi[Math.floor(rnd() * 4)]!, taria: 0.3 + 0.7 * rnd(), spre: 'zero' });
    const t = taiate(g, R, puncte);
    if (puncte.some((v, q) => (q % 2 === 0 ? v < -2 * R || v > W + 2 * R : v < -2 * R || v > H + 2 * R))) cuIesiri++;
    if (t.length > 0) assert.equal(motivTusa({ pensula: p, mod: 'aduna', puncte: t }, c, g), null, `cazul ${caz}`);
    const a = schimbate(g, strat, { pensula: p, mod: 'aduna', puncte }), b = schimbate(g, strat, { pensula: p, mod: 'aduna', puncte: t });
    total += a.size;
    const n = diferente(a, b);
    if (n > 0) { rele++; celule += n; }
    cazuri++;
  }
  assert.ok(cuIesiri > 100, `${cuIesiri} tușe cu puncte dincolo de margine`);
  assert.ok(total > 50_000, `${total} celule schimbate`);
  assert.equal(rele, 0, `${rele} din ${cazuri} cazuri, ${celule} celule diferite de drumul adevărat`);
});

test('Întinde, tușa pornită chiar dincolo de margine și intrată pieziș: σ e aceeași, până la ultimul bit (de aceea marginea e 2R, nu R)', () => {
  let seed = 23;
  const rnd = (): number => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  let rele = 0, celule = 0, total = 0;
  for (let caz = 0; caz < 200; caz++) {
    const c = [0.5, 1][caz % 2]!, g: G = { nx: 120, ny: 120, celula: c }, W = 120 * c, H = 120 * c, R = c * (4 + rnd() * 12);
    const strat = stratDe(g, (i, j) => 0.4 * i * c + 3 * ((i * 5 + j * 3) % 4));
    // Pornește la o fracțiune de R dincolo de marginea din stânga (MARGINE_RAZE · R), oriunde în înălțime, și merge spre un punct
    // al grilei: unele intră aproape paralel cu latura, cu piciorul unor celule la mai puțin de R de intrare.
    const x = -MARGINE_RAZE * R - R * 0.3 * rnd(), y = H * rnd(), ux = W * 0.4 * rnd(), uy = H * rnd();
    const puncte = [x, y, ux, uy];
    const p = pensula({ fel: 'intinde', raza: R, cadere: 'plata', taria: 1 });
    const a = schimbate(g, strat, { pensula: p, mod: 'aduna', puncte }), b = schimbate(g, strat, { pensula: p, mod: 'aduna', puncte: taiate(g, R, puncte) });
    total += a.size;
    const n = diferente(a, b);
    if (n > 0) { rele++; celule += n; }
  }
  assert.ok(total > 5_000, `${total} celule schimbate`);
  assert.equal(rele, 0, `${rele} din 200 de cazuri, ${celule} celule diferite de drumul adevărat`);
});

test('cazurile recenziei lui 22.A↑-4: pe un strat gol, la marginea razei, o celulă iese cu o unitate Float32 alta (nu mai mult)', () => {
  const cazuri = [
    { c: 10, nx: 150, ny: 185, R: 22.780208587646484, h: 601.282124042511, cadere: 'liniara' as const, puncte: [745.33826, 1031.278247, 4949.000629, -574.717607], celula: '103,94' },
    { c: 3.1, nx: 176, ny: 129, R: 6.975455284118652, h: 650.1100096702576, cadere: 'neteda' as const, puncte: [272.667858, 58.214719, 1718.517704, 825.438587], celula: '120,33' },
  ];
  for (const k of cazuri) {
    const g: G = { nx: k.nx, ny: k.ny, celula: k.c }, strat = (): Float32Array => new Float32Array(65_536).fill(NaN);
    const p = pensula({ raza: k.R, taria: 1, inaltime: k.h, cadere: k.cadere });
    const a = schimbate(g, strat, { pensula: p, mod: 'aduna', puncte: k.puncte }), b = schimbate(g, strat, { pensula: p, mod: 'aduna', puncte: taiate(g, k.R, k.puncte) });
    const d = diferenteCu(a, b);
    assert.deepEqual(d, { peste: 0, exact: 1 }, `cazul celulei ${k.celula}`);
    const x = a.get(k.celula)!, y = b.get(k.celula)!;
    assert.notEqual(x, y, k.celula);
    assert.ok(Math.abs(x - y) <= unitate(Math.max(Math.abs(x), Math.abs(y))), `${x} față de ${y}`);
  }
});

test('tăietorul e al tușei: `taie` are raza pensulei tușei (aceleași puncte ca `taietorTusa` cu ea, nu cu altă rază)', () => {
  let seed = 41;
  const rnd = (): number => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  let cazuri = 0, diferite = 0;
  for (let caz = 0; caz < 60; caz++) {
    const c = [0.5, 1][caz % 2]!, g: G = { nx: 80, ny: 60, celula: c }, W = 80 * c, H = 60 * c, R = c * (2 + rnd() * 20);
    const t = tusaNoua(g, { pensula: pensula({ raza: R }), mod: 'aduna' }, { strat: stratDe(g, () => 0) });
    const ref = taietorTusa(g, R), jum = taietorTusa(g, R / 2);
    for (let k = 0; k < 8; k++) {
      const x = -W + 3 * W * rnd(), y = -H + 3 * H * rnd();
      const a = t.taie(x, y), b = ref.adauga(x, y), j = jum.adauga(x, y);
      assert.deepEqual(a, b, `cazul ${caz}, punctul ${k}`);
      if (JSON.stringify(a) !== JSON.stringify(j)) diferite++;
    }
    cazuri++;
  }
  // Martorul: cu altă rază, punctele tăiate ar fi altele (deci proba ar vedea raza greșită).
  assert.ok(diferite > 100, `${diferite} din ${cazuri * 8} puncte`);
});

test('`vechi`: valoarea celulei de dinaintea tușei, și pe celulele schimbate (cu ea se șterge peticul unei tușe renunțate)', () => {
  const g: G = { nx: 70, ny: 50, celula: 1 }, z = (i: number, j: number): number => 0.25 * i + 0.5 * j, strat = stratDe(g, z);
  const t = tusaNoua(g, { pensula: pensula({ raza: 4, cadere: 'neteda', inaltime: 2 }), mod: 'aduna' }, { strat });
  for (const [x, y] of [[10, 10], [40, 30], [60, 12]] as const) t.adauga(x, y);
  let schimbatePeTusa = 0;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
    const inainte = Math.fround(z(i, j));
    assert.equal(t.vechi(i, j), inainte, `${i},${j}`);
    if (t.valoare(i, j) !== inainte) schimbatePeTusa++;
  }
  assert.ok(schimbatePeTusa > 200, `${schimbatePeTusa}`);
});
