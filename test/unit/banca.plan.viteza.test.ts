/**
 * Gruparea găurilor pe bancă, repede (felia 17.C↑e-1, ADR 0309 §4): aceeași alegere lacomă ca în 17.C↑c, dar fără căutarea
 * fiecărei găuri prin toată lista și fără refacerea tuturor coborârilor la fiecare pas. Planul trebuie să fie **exact** cel de
 * dinainte (programul băncii, octet cu octet): referința de aici e algoritmul din 17.C↑c, copiat neschimbat, comparat pe cazuri
 * la întâmplare care ating marginile (găuri la marginea lui `EPS_LOC`, găuri suprapuse, numere de burghie amestecate, alt dz,
 * aceleași diametre pe mai multe burghie). Apoi timpul: 800 de găuri cu 21 de burghie țineau ~75 s.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EPS_LOC, planBanca, type Coborare, type GauraBanca, type PlanBanca } from '../../src/cam/bancaPlan.ts';
import { TOLERANTA_GAURA } from '../../src/cam/gaurireFel.ts';

type Burghiu = { readonly numar: number; readonly dx: number; readonly dy: number; readonly dz: number; readonly diametru: number };

/** Algoritmul din 17.C↑c (`src/cam/bancaPlan.ts` la `b1e8c803`), neschimbat: referința. */
function planDeDinainte(gauri: readonly GauraBanca[], burghie: readonly Burghiu[]): PlanBanca {
  const potrivit = (b: Burghiu, g: GauraBanca): boolean => Math.abs(b.diametru - g.diametru) <= TOLERANTA_GAURA && -g.adancime - b.dz >= 0;
  const maiBuna = (a: Coborare, b: Coborare): boolean => {
    if (a.perechi.length !== b.perechi.length) return a.perechi.length > b.perechi.length;
    for (let k = 0; k < a.perechi.length; k++) {
      const x = a.perechi[k]!.burghiu, y = b.perechi[k]!.burghiu;
      if (x !== y) return x < y;
    }
    return a.y !== b.y ? a.y < b.y : a.x < b.x;
  };
  const ordonate = [...burghie].sort((a, b) => a.numar - b.numar);
  const ramase = gauri.filter((g) => !ordonate.some((b) => potrivit(b, g))).map((g) => g.id);
  let deFacut = gauri.filter((g) => !ramase.includes(g.id));
  const coborari: Coborare[] = [];
  while (deFacut.length > 0) {
    let cea: Coborare | null = null;
    for (const g of deFacut) {
      for (const b of ordonate) {
        if (!potrivit(b, g)) continue;
        const x = g.x - b.dx, y = g.y - b.dy;
        const perechi: Array<{ burghiu: number; gaura: string }> = [];
        for (const u of ordonate) {
          if (u.dz !== b.dz) continue;
          const h = deFacut.find((q) => q.adancime === g.adancime && q.pas === g.pas && q.retragere === g.retragere
            && potrivit(u, q) && Math.hypot(x + u.dx - q.x, y + u.dy - q.y) <= EPS_LOC && !perechi.some((p) => p.gaura === q.id));
          if (h) perechi.push({ burghiu: u.numar, gaura: h.id });
        }
        const c: Coborare = { x, y, adancime: g.adancime, dz: b.dz, pas: g.pas, retragere: g.retragere, perechi };
        if (cea === null || maiBuna(c, cea)) cea = c;
      }
    }
    if (cea === null) break;
    const facute = new Set(cea.perechi.map((p) => p.gaura));
    coborari.push(cea);
    deFacut = deFacut.filter((g) => !facute.has(g.id));
  }
  return { coborari, ramase };
}

function aleator(samanta: number): () => number {
  let s = samanta;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}
const alege = <T,>(r: () => number, v: readonly T[]): T => v[Math.floor(r() * v.length)]!;

/** Un caz la întâmplare: grila de 32 (cu baza oriunde, deci și pe marginile celulelor), abateri până dincolo de `EPS_LOC`. */
function caz(r: () => number): { gauri: GauraBanca[]; burghie: Burghiu[] } {
  const n = 1 + Math.floor(r() * 10);
  const numere = Array.from({ length: 32 }, (_, i) => i + 1).sort(() => r() - 0.5).slice(0, n);
  const burghie = numere.map((numar, i) => ({
    numar, dx: 32 * (i % 5) + (r() < 0.1 ? 0.004 : 0), dy: 32 * Math.floor(i / 5) + (r() < 0.1 ? -0.006 : 0),
    dz: alege(r, [-30, -30, -30, -25]), diametru: alege(r, [5, 5, 5, 8, 5.01]),
  }));
  const bx = alege(r, [0, 0.995, 1 - EPS_LOC / 2, 10.5, -7.25]), by = alege(r, [0, 0.9999, 3.005, -40]);
  const abatere = (): number => alege(r, [0, 0, 0, 0, 0.003, -0.005, 0.0099, -0.0101, 0.02]);
  const gauri: GauraBanca[] = [];
  const m = 1 + Math.floor(r() * 60);
  for (let k = 0; k < m; k++) {
    const i = Math.floor(r() * 12), j = Math.floor(r() * 4);
    const g = {
      id: `g${k}`, x: bx + 32 * i + abatere(), y: by + 32 * j + abatere(), diametru: alege(r, [5, 5, 5, 8, 5.03, 4.99]),
      adancime: alege(r, [12, 12, 12, 8, 26]), pas: alege(r, [6, 6, 3]), retragere: alege(r, [1, 1, 2]),
    };
    gauri.push(g);
    // O gaură peste alta (același loc sau la sub EPS_LOC), cu aceleași valori: căutarea ia mereu prima din listă.
    if (r() < 0.08) gauri.push({ ...g, id: `g${k}d`, x: g.x + alege(r, [0, 0.004]) });
  }
  return { gauri: gauri.sort(() => r() - 0.5), burghie };
}

test('același plan ca algoritmul din 17.C↑c, pe 600 de cazuri la întâmplare (marginile lui EPS_LOC, găuri suprapuse, alt dz)', () => {
  const r = aleator(20261206);
  let coborari = 0, cuMaiMulte = 0;
  for (let k = 0; k < 600; k++) {
    const { gauri, burghie } = caz(r);
    const vechi = planDeDinainte(gauri, burghie);
    assert.deepEqual(planBanca(gauri, burghie), vechi, `cazul ${k}`);
    coborari += vechi.coborari.length;
    cuMaiMulte += vechi.coborari.filter((c) => c.perechi.length > 1).length;
  }
  // Cazurile chiar grupează (nu doar câte o gaură pe coborâre).
  assert.ok(coborari > 3000 && cuMaiMulte > 500, `${coborari} coborâri, ${cuMaiMulte} cu mai multe găuri`);
});

test('același plan pe un atelier: 10 piese cu câte 2 șiruri de 20 de găuri la 32, banca de 21; și repede', () => {
  const gauri: GauraBanca[] = [];
  for (let p = 0; p < 10; p++) for (let s = 0; s < 2; s++) for (let k = 0; k < 20; k++) {
    gauri.push({ id: `${p}-${s}-${k}`, x: 50 + 700 * p + 32 * k, y: 37 + 200 * s, diametru: 5, adancime: 12, pas: 4, retragere: 1 });
  }
  const burghie = Array.from({ length: 21 }, (_, i) => ({ numar: i + 1, dx: 32 * i, dy: 0, dz: -30, diametru: 5 }));
  const t0 = performance.now();
  const nou = planBanca(gauri, burghie);
  const ms = performance.now() - t0;
  assert.equal(nou.coborari.length, 20);
  assert.deepEqual(nou.ramase, []);
  // 800 de găuri (cele 400 de mai sus, de două ori, pe alt rând): înainte, ~75 s.
  const dublu = [...gauri, ...gauri.map((g) => ({ ...g, id: `${g.id}'`, y: g.y + 400 }))];
  const t1 = performance.now();
  const p2 = planBanca(dublu, burghie);
  const ms2 = performance.now() - t1;
  assert.equal(p2.coborari.length, 40);
  assert.ok(ms < 500 && ms2 < 1000, `${ms.toFixed(0)} ms la 400 de găuri, ${ms2.toFixed(0)} ms la 800`);
});

test('același plan ca algoritmul din 17.C↑c pe atelierul de 400 de găuri (referința, o dată)', () => {
  const gauri: GauraBanca[] = [];
  for (let p = 0; p < 4; p++) for (let s = 0; s < 2; s++) for (let k = 0; k < 20; k++) {
    gauri.push({ id: `${p}-${s}-${k}`, x: 50 + 700 * p + 32 * k, y: 37 + 200 * s, diametru: k % 7 === 3 ? 8 : 5, adancime: 12, pas: 4, retragere: 1 });
  }
  const burghie = Array.from({ length: 9 }, (_, i) => ({ numar: 9 - i, dx: 32 * i, dy: 0, dz: -30, diametru: i === 4 ? 8 : 5 }));
  assert.deepEqual(planBanca(gauri, burghie), planDeDinainte(gauri, burghie));
});
