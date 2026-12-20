/**
 * Limita de 15° a căutării vecinelor, socotită exact (ADR 0413, felia 3.Cg-10): la fiecare pas al aplecării, vecinele se
 * caută până la unghiul la care înclinarea bucății ajunge la 15° în jurul axei pasului, nu doar „cât mai e” din înclinarea
 * de acum. Cu o axă neparalelă cu cea de dinainte, înclinarea crește mai încet decât unghiul, deci limita veche oprea
 * căutarea prea devreme și scăpa o vecină atinsă înainte de 15°.
 * Valorile sunt pe hârtie, din cutii: pe masă, o piesă cu piciorul A 0 … 10 × 0 … 10, înalt de 12, o placă 0 … 50 × 0 … 24,
 * groasă de 2, pe el, și un picior scurt B 48 … 50 × 0 … 2, de la 7 la 12, sub capătul plăcii; lângă ea, un stâlp de 2 × 2
 * (30 … 32 × 20 … 22) sub partea lată a plăcii.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly unknown[]; cheie?: string };
type Stare = { rastoarna: boolean; cade: boolean; intra: number[]; staPe: number[] };
const Lm = L as unknown as {
  verificaModel(piese: readonly DeVerificat[]): { piese: Stare[]; bucati: number };
};

const UNITATE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mutare = (x: number, y: number, z: number): Transf => ({ m: [...UNITATE], t: [x, y, z] });
function cutie(a: P3, b: P3): Tri[] {
  const v = (k: number): P3 => [k & 1 ? b[0] : a[0], k & 2 ? b[1] : a[1], k & 4 ? b[2] : a[2]];
  const fete = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  const tri: Tri[] = [];
  for (const [p, q, r, s] of fete) tri.push([v(p!), v(q!), v(r!)], [v(p!), v(r!), v(s!)]);
  return tri;
}
const CUTII: [P3, P3][] = [[[0, 0, 0], [10, 10, 12]], [[0, 0, 12], [50, 24, 14]], [[48, 0, 7], [50, 2, 12]]];
/** Piesa: piciorul A, placa, piciorul scurt B. */
const PIESA: DeVerificat = { T: mutare(0, 0, 0), tri: CUTII.flatMap(([a, b]) => cutie(a, b)), prinderi: [], cheie: 'limita15' };
/** Stâlpul de sub partea lată a plăcii, înalt de `h`. */
const stalp = (h: number): DeVerificat => ({ T: mutare(0, 0, 0), tri: cutie([30, 20, 0], [32, 22, h]), prinderi: [], cheie: `stalp${h}` });
const pusa = (a: P3, b: P3): DeVerificat => ({ T: mutare(0, 0, 0), tri: cutie(a, b), prinderi: [], cheie: `cutie|${a.join(',')}|${b.join(',')}` });
/** Ce spune verificarea despre fiecare piesă: stă (`''`), stă pe alta (`'pe'`), ar cădea, se răstoarnă. */
const verifica = (piese: readonly DeVerificat[]) => Lm.verificaModel(piese).piese.map((p) =>
  p.rastoarna ? 'rastoarna' : p.cade ? 'cade' : p.staPe.length ? 'pe' : '');
/** De ce parte a dreptei prin a și b e c (pozitiv: la stânga lui a → b). */
const parte = (a: readonly number[], b: readonly number[], c: readonly number[]) => (b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!);

// pe hârtie: rotația lui p cu f în jurul axei prin o, pe direcția unitară k (Rodrigues)
const roteste = (p: readonly number[], o: readonly number[], k: readonly number[], f: number): number[] => {
  const v = [p[0]! - o[0]!, p[1]! - o[1]!, p[2]! - o[2]!], c = Math.cos(f), s = Math.sin(f), kv = k[0]! * v[0]! + k[1]! * v[1]! + k[2]! * v[2]!;
  const x = [k[1]! * v[2]! - k[2]! * v[1]!, k[2]! * v[0]! - k[0]! * v[2]!, k[0]! * v[1]! - k[1]! * v[0]!];
  return [0, 1, 2].map(i => o[i]! + v[i]! * c + x[i]! * s + k[i]! * kv * (1 - c));
};
const GRAD = Math.PI / 180;
// centrul de greutate, din volume: A 1 200 la (5, 5, 6), placa 2 400 la (25, 12, 13), B 20 la (49, 1, 9,5)
const C = [66980 / 3620, 34820 / 3620, 38590 / 3620];
// prima aplecare: centrul e dincolo de marginea x = 10 a lui A (cu y între 0 și 10), deci se apleacă peste ea, în jurul
// axei pe y, până când colțul de jos al lui B, la 40 de axă și 7 deasupra mesei, ajunge pe masă
const T1 = Math.atan2(7, 40), O1 = [10, 0, 0], K1 = [0, 1, 0];
// atunci stă pe marginea lui A (10, 0), (10, 10) și pe colțurile lui B, mutate la x = 10 + 40·cos θ1 + 7·sin θ1
const BX = 10 + 40 * Math.cos(T1) + 7 * Math.sin(T1);
// a doua aplecare: peste marginea de la (10, 10) la (BX, 2), în jurul ei (amândouă pe masă, deci axa e orizontală)
const LM = Math.hypot(BX - 10, 8), N = [8 / LM, (BX - 10) / LM, 0], K2 = [-(BX - 10) / LM, 8 / LM, 0], O2 = [10, 10, 0];
const dupa = (p: readonly number[], f: number) => roteste(roteste(p, O1, K1, T1), O2, K2, f);
/** Verticala piesei după prima aplecare și încă f în jurul celei de-a doua axe. */
const sus = (f: number) => { const a = dupa([0, 0, 1], f), b = dupa([0, 0, 0], f); return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!]; };
// limita veche: cât mai e până la 15° din înclinarea de acum; cea exactă: verticala, rotită în jurul axei a doua, are
// componenta pe normala marginii sin θ1·n_x și pe z cos θ1, deci face cu z unghiul ψ0 + f, pe un cerc de raza r
const VECHE = 15 * GRAD - T1;
const R = Math.hypot(Math.cos(T1), Math.sin(T1) * N[0]!), PSI0 = Math.atan2(Math.sin(T1) * N[0]!, Math.cos(T1));
const EXACTA = Math.acos(Math.cos(15 * GRAD) / R) - PSI0;
/** Cât e fața de jos a plăcii (z = 12 în piesă) deasupra vârfului stâlpului înalt de h, la colțul lui cel mai apropiat. */
const golStalp = (f: number, h: number) => {
  const n = sus(f), p0 = dupa([0, 0, 12], f);
  let m = Infinity;
  for (const x of [30, 32]) for (const y of [20, 22]) m = Math.min(m, p0[2]! - (n[0]! * (x - p0[0]!) + n[1]! * (y - p0[1]!)) / n[2]! - h);
  return m;
};

test('pe hârtie: după prima aplecare, a doua axă nu e paralelă cu prima, iar înclinarea ajunge la 15° mult după limita veche', () => {
  assert.ok(Math.abs(C[0]! - 18.5028) < 1e-4 && Math.abs(C[1]! - 9.6188) < 1e-4 && C[0]! > 10 && C[1]! > 0 && C[1]! < 10);
  assert.ok(Math.abs(T1 / GRAD - 9.9262) < 1e-4);
  // colțul lui B ajunge exact pe masă
  assert.ok(Math.abs(roteste([50, 2, 7], O1, K1, T1)[2]!) < 1e-9 && Math.abs(BX - 50.6079) < 1e-4);
  // centrul, după prima aplecare, e de partea plăcii late a marginii (10, 10) → (BX, 2), proiectat între capetele ei
  const C1 = roteste(C, O1, K1, T1), t = ((C1[0]! - 10) * (BX - 10) - (C1[1]! - 10) * 8) / (LM * LM);
  assert.ok(parte([10, 10], [BX, 2], C1) > 0 && t > 0 && t < 1);
  // limita veche lasă 5,07°; înclinarea ajunge la 15° abia după 9,53°
  assert.ok(Math.abs(VECHE / GRAD - 5.0738) < 1e-4 && Math.abs(EXACTA / GRAD - 9.5282) < 1e-4);
  assert.ok(Math.abs(Math.acos(sus(EXACTA)[2]!) / GRAD - 15) < 1e-9);
  assert.ok(Math.acos(sus(VECHE)[2]!) / GRAD < 12.5);
});

test('fără stâlp se răstoarnă: masa n-o oprește înainte de 15°', () => {
  // pe toată a doua aplecare, până la limita exactă, fiecare vârf al piesei e fie pe axă (pe masă), fie deasupra mesei
  // (cel mai jos, colțul (50, 0) al lui B, de partea cealaltă a axei, urcă)
  for (let i = 1; i <= 20; i++) {
    const f = EXACTA * i / 20;
    for (const [a, b] of CUTII) for (let k = 0; k < 8; k++) {
      const z = dupa([k & 1 ? b[0] : a[0], k & 2 ? b[1] : a[1], k & 4 ? b[2] : a[2]], f)[2]!;
      assert.ok(Math.abs(z) < 1e-9 || z > 0.01, `vârful ${k} al cutiei ${a.join(',')}, la ${f / GRAD}°: ${z}`);
    }
  }
  assert.deepEqual(verifica([PIESA]), ['rastoarna']);
});

test('stâlpul atins după limita veche, dar înainte de 15°, o ține: stă (până acum, „se răstoarnă”)', () => {
  // stâlpul înalt de 6,5: la limita veche, fața de jos a plăcii e încă la 0,47 deasupra lui (peste sfertul de milimetru al
  // ciocnirii), iar la limita exactă intră 0,70 în el: îl atinge între cele două limite, deci căutarea veche nu-l vedea
  assert.ok(golStalp(VECHE, 6.5) > 0.4 && golStalp(EXACTA, 6.5) < -0.6);
  // oprită pe stâlp, stă pe marginea (10, 10) → (BX, 2), pe axă, și pe colțul stâlpului: centrul e în triunghiul lor
  // oricare ar fi colțul și oriunde între cele două limite
  for (const f of [VECHE, EXACTA]) {
    const c = dupa(C, f);
    for (const x of [30, 32]) for (const y of [20, 22]) {
      const p = [x, y];
      assert.ok(parte([10, 10], [BX, 2], c) > 0 && parte([BX, 2], p, c) > 0 && parte(p, [10, 10], c) > 0, `${f} ${p}`);
    }
  }
  assert.deepEqual(verifica([PIESA, stalp(6.5)]), ['', '']);
});

test('martorii: stâlpul atins înaintea limitei vechi o ține și până acum; cel atins după 15° n-o mai ține', () => {
  // înalt de 7,5: la limita veche, placa e deja cu peste o jumătate de milimetru în el
  assert.ok(golStalp(VECHE, 7.5) < -0.5);
  assert.deepEqual(verifica([PIESA, stalp(7.5)]), ['', '']);
  // înalt de 5,5: nici la limita exactă placa nu ajunge la el (0,3 deasupra): se răstoarnă
  assert.ok(golStalp(EXACTA, 5.5) > 0.25);
  assert.deepEqual(verifica([PIESA, stalp(5.5)]), ['rastoarna', '']);
});

/** Piesa în L de pe un bloc (ca în scenele la întâmplare ale feliei): piciorul 0 … px × 0 … py × 0 … h, brațul 0 … lx ×
 *  0 … ly, gros de g, pe picior; toată, ridicată cu z0, pe blocul −20 … px × −20 … py + 20 × 0 … z0. */
const peBloc = (px: number, py: number, h: number, lx: number, ly: number, g: number, z0: number): DeVerificat[] => [
  { T: mutare(0, 0, z0), tri: [...cutie([0, 0, 0], [px, py, h]), ...cutie([0, 0, h], [lx, ly, h + g])], prinderi: [], cheie: `bloc${px},${py},${h},${lx},${ly},${g},${z0}` },
  { T: mutare(0, 0, 0), tri: cutie([-20, -20, 0], [px, py + 20, z0]), prinderi: [], cheie: `blocSub${px},${py},${z0}` },
];

test('pe un bloc, a doua aplecare în jurul unei axe înclinate: stâlpul atins după limita veche o ține („stă pe”, până acum „ar cădea”)', () => {
  // L: piciorul 7,5 × 12, înalt de 5,5; brațul 58 × 25,5, gros de 2; pe un bloc înalt de 8. Centrul, din volume (piciorul 495
  // la (3,75; 6), brațul 2 958 la (29; 12,75)), e dincolo de marginea x = 7,5 a piciorului, cu y între 0 și 12: se apleacă
  // peste ea
  const c = [(495 * 3.75 + 2958 * 29) / 3453, (495 * 6 + 2958 * 12.75) / 3453];
  assert.ok(c[0]! > 7.5 && c[1]! > 0 && c[1]! < 12);
  const [L1, BLOC] = peBloc(7.5, 12, 5.5, 58, 25.5, 2, 8) as [DeVerificat, DeVerificat];
  const A = pusa([37, 6.5, 0], [40, 14.5, 8]), B = pusa([52.5, 3.5, 0], [56.5, 11, 6.5]);
  // măsurat pe motor: capătul brațului ajunge pe B după 8,72°; centrul iese din noul loc, deci se mai apleacă, în jurul
  // axei de la B (sub cota aplecării) la colțul (7,5, 12) al piciorului, înclinată. Limita veche lăsa 6,28° (15° − 8,72°);
  // înclinarea ajunge la 15° abia după 11,41°, iar brațul atinge A după 10,56°
  assert.deepEqual(verifica([L1, BLOC, A, B]), ['pe', '', '', '']);
  // martorii: fiecare stâlp, singur, nu-l ține
  assert.deepEqual(verifica([L1, BLOC, A]), ['cade', '', '']);
  assert.deepEqual(verifica([L1, BLOC, B]), ['cade', '', '']);
});

test('pe un bloc, după o aplecare peste un colț, axa a doua urcă abrupt: termenul constant al formulei contează', () => {
  // L: piciorul 6,5 × 11, înalt de 5; brațul 53 × 27,5, gros de 4; pe un bloc înalt de 7,5. Măsurat pe motor: se apleacă
  // peste colțul (6,5, 11) al piciorului și ajunge pe vârful stâlpului A după 2,26°; apoi, în jurul axei de la A (cu 3,87
  // peste cota aplecării) la colțul piciorului, axa urcă cu 6,7°: înclinarea ajunge la 15° după 14,38°, iar brațul atinge
  // stâlpul B după 12,28°. Fără termenul constant (componenta verticalei pe axă, înmulțită cu panta axei), limita ar ieși
  // 9,59° și n-ar mai vedea B
  const [L2, BLOC] = peBloc(6.5, 11, 5, 53, 27.5, 4, 7.5) as [DeVerificat, DeVerificat];
  const A = pusa([37, 4, 0], [39.5, 6.5, 11.5]), B = pusa([19, 22, 0], [21.5, 26.5, 8.5]);
  assert.deepEqual(verifica([L2, BLOC, A, B]), ['pe', '', '', '']);
  assert.deepEqual(verifica([L2, BLOC, A]), ['cade', '', '']);
});

// --- Axa aproape verticală (felia 3.Cg-11): înclinarea nu ajunge niciodată la 15°, deci căutarea merge un sfert de tură
/** Un stâlp subțire, 0 … 3,5 × 0 … 3,5, înalt de 28,5, cu o placă sus, −2 … 23 × 1 … 6,5, groasă de 3. */
const STALP_PLACA: [P3, P3][] = [[[0, 0, 0], [3.5, 3.5, 28.5]], [[-2, 1, 28.5], [23, 6.5, 31.5]]];
const PIESA_S: DeVerificat = { T: mutare(0, 0, 0), tri: STALP_PLACA.flatMap(([a, b]) => cutie(a, b)), prinderi: [], cheie: 'limitaSfert' };
/** Vecina de care se reazemă întâi: lipită de fața x = 3,5 a stâlpului doar pe 0 … 0,5 în y, mai înaltă decât el. */
const N1 = pusa([5, -1.5, 0], [9, 0.5, 29]);
// centrul, din volume: stâlpul 349,125 la (1,75; 1,75; 14,25), placa 412,5 la (10,5; 3,75; 30)
const CS = [(349.125 * 1.75 + 412.5 * 10.5) / 761.625, (349.125 * 1.75 + 412.5 * 3.75) / 761.625, (349.125 * 14.25 + 412.5 * 30) / 761.625];
// prima aplecare: peste marginea x = 3,5 a stâlpului (centrul are y între 0 și 3,5), în jurul axei pe y, până când muchia de
// sus a feței x = 3,5 a stâlpului (la 28,5 deasupra mesei) atinge fața x = 5 a lui N1
const O1S = [3.5, 0, 0], TT = Math.asin(1.5 / 28.5), KT = [5, 0.25, 28.5 * Math.cos(TT)];
const C1S = roteste(CS, O1S, K1, TT);
// a doua: peste marginea de la colțul (3,5; 3,5) al stâlpului, pe masă, la punctul de pe N1, la cota lui: o axă aproape verticală
const F2 = [3.5, 3.5, 0], KS = (() => {
  const d = [KT[0]! - F2[0]!, KT[1]! - F2[1]!, KT[2]! - F2[2]!], l = Math.hypot(d[0]!, d[1]!, d[2]!);
  const k = d.map(v => v / l);
  // în sensul în care centrul coboară
  return k[0]! * (C1S[1]! - F2[1]!) - k[1]! * (C1S[0]! - F2[0]!) > 0 ? k.map(v => -v) : k;
})();
const SUS1 = [Math.sin(TT), 0, Math.cos(TT)];
/** Înclinarea verticalei piesei după încă f în jurul axei a doua. */
const inclinareS = (f: number) => Math.acos(Math.min(1, roteste(SUS1, [0, 0, 0], KS, f)[2]!));
/** Piesa, după cele două aplecări (a doua cu f), atinge cutia [a, b]? Pe hârtie: muchiile cutiei, aduse în piesă, și
 *  muchiile piesei, duse în lume, eșantionate din 0,1 în 0,1. */
const atingeS = ([a, b]: [P3, P3], f: number): boolean => {
  const inCutie = (p: readonly number[], [u, v]: readonly [P3, P3]) => [0, 1, 2].every(i => p[i]! > u[i]! && p[i]! < v[i]!);
  const inPiesa = (p: readonly number[]) => roteste(roteste(p, F2, KS, -f), O1S, K1, -TT);
  for (const [x, y] of [[a[0], a[1]], [a[0], b[1]], [b[0], a[1]], [b[0], b[1]]] as [number, number][]) {
    for (let z = a[2]; z <= b[2]; z += 0.1) { const q = inPiesa([x, y, z]); if (STALP_PLACA.some(c => inCutie(q, c))) return true; }
  }
  for (const [p, r] of STALP_PLACA) for (let m = 0; m < 3; m++) {
    const [i, j] = [0, 1, 2].filter(n => n !== m) as [number, number];
    for (const u of [p[i]!, r[i]!]) for (const w of [p[j]!, r[j]!]) for (let s = p[m]!; s <= r[m]!; s += 0.1) {
      const q0 = [0, 0, 0]; q0[i] = u; q0[j] = w; q0[m] = s;
      if (inCutie(roteste(roteste(q0, O1S, K1, TT), F2, KS, f), [a, b])) return true;
    }
  }
  return false;
};
/** Primul unghi al celei de-a doua aplecări la care piesa atinge cutia (din jumătate în jumătate de grad, apoi înjumătățit). */
const primaAtingere = (c: [P3, P3]): number => {
  for (let f = 0.5 * GRAD; f <= Math.PI; f += 0.5 * GRAD) {
    if (!atingeS(c, f)) continue;
    let liber = f - 0.5 * GRAD, lovit = f;
    for (let k = 0; k < 20; k++) { const m = (liber + lovit) / 2; if (atingeS(c, m)) lovit = m; else liber = m; }
    return lovit;
  }
  return Infinity;
};
/** Stâlpul pe care îl atinge placa în rotire, înainte de un sfert de tură, și cel atins abia după. */
const P_SFERT: [P3, P3] = [[11, -7, 0], [13, -5, 32]], Q_SFERT: [P3, P3] = [[0, -17, 0], [2, -15, 35]];

test('pe hârtie (3.Cg-11): stâlpul sprijinit de N1 se rotește în jurul unei axe aproape verticale, iar înclinarea nu ajunge la 15°', () => {
  assert.ok(Math.abs(CS[0]! - 6.4890) < 1e-4 && Math.abs(CS[1]! - 2.8332) < 1e-4 && CS[0]! > 3.5 && CS[1]! > 0 && CS[1]! < 3.5);
  assert.ok(Math.abs(TT / GRAD - 3.0170) < 1e-4);
  // după prima aplecare stă pe colțurile (3,5; 0) și (3,5; 3,5) și pe N1; centrul e în afara triunghiului lor, cel mai aproape
  // de latura de la N1 la (3,5; 3,5), proiectat între capetele ei
  const e = [F2[0]! - KT[0]!, F2[1]! - KT[1]!], d = [C1S[0]! - KT[0]!, C1S[1]! - KT[1]!];
  const t = (d[0]! * e[0]! + d[1]! * e[1]!) / (e[0]! * e[0]! + e[1]! * e[1]!);
  const A0 = [3.5, 0];
  assert.ok(parte(KT, F2, C1S) * parte(KT, F2, A0) < 0, 'centrul e dincolo de latura N1 → (3,5; 3,5)');
  assert.ok(parte(A0, KT, C1S) * parte(A0, KT, F2) > 0 && C1S[0]! > 3.5, 'și înăuntrul celorlalte două');
  assert.ok(Math.abs(t - 0.3410) < 1e-4);
  // axa trece prin colțul de pe masă și prin punctul de pe N1, cu 28,46 mai sus: e la 7,17° de verticală
  const beta = Math.acos(Math.abs(KS[2]!));
  assert.ok(Math.abs(beta / GRAD - 7.1684) < 1e-4);
  // rotită o tură întreagă în jurul ei, verticala piesei rămâne pe un con în jurul axei: înclinarea cea mai mare e unghiul
  // axei cu verticala plus unghiul verticalei piesei cu axa, 13,67°, sub 15°. Deci înclinarea nu ajunge niciodată la 15°
  // (formula limitei n-are rădăcină), iar căutarea vecinelor merge un sfert de tură (ADR 0413, decizia 2)
  const sus = KS[2]! < 0 ? KS.map(v => -v) : KS, gama = Math.acos(SUS1[0]! * sus[0]! + SUS1[1]! * sus[1]! + SUS1[2]! * sus[2]!);
  let m = 0;
  for (let f = 0; f < 2 * Math.PI; f += 0.1 * GRAD) m = Math.max(m, inclinareS(f));
  assert.ok(Math.abs(m - (beta + gama)) < 1e-3 && Math.abs((beta + gama) / GRAD - 13.6742) < 1e-3 && m / GRAD < 14);
  // placa, rotită, atinge stâlpul P după 37,79°: după limita veche (15° − 3,02° = 11,98°), înainte de un sfert de tură;
  // stâlpul Q, abia după 101,91°, după sfertul de tură
  const p = primaAtingere(P_SFERT) / GRAD, q = primaAtingere(Q_SFERT) / GRAD;
  assert.ok(Math.abs(p - 37.79) < 0.01 && p > 15 - TT / GRAD + 20 && p < 90 - 40, `P la ${p}°`);
  assert.ok(Math.abs(q - 101.91) < 0.01 && q > 90 + 10, `Q la ${q}°`);
});

test('axa aproape verticală (3.Cg-11): stâlpul P, atins în rotire înainte de un sfert de tură, o ține: stă', () => {
  // măsurat pe motor: prima aplecare se oprește pe N1 după 3,88° (un sfert de milimetru după atingere), cu punctul la
  // (5,28; 0,28; 28,31); în jurul axei prin el, înclinarea cea mai mare ar fi 13,9°, deci tot fără rădăcină. Placa atinge P
  // după 41,8°; oprită acolo, centrul e în noul loc
  assert.deepEqual(verifica([PIESA_S, N1, pusa(P_SFERT[0], P_SFERT[1])]), ['', '', '']);
  // și cu stâlpul mutat cu un milimetru în fiecare parte (atins între 33° și 51° pe motor)
  for (const [dx, dy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as [number, number][]) {
    const a: P3 = [P_SFERT[0][0] + dx, P_SFERT[0][1] + dy, 0], b: P3 = [P_SFERT[1][0] + dx, P_SFERT[1][1] + dy, 32];
    assert.deepEqual(verifica([PIESA_S, N1, pusa(a, b)]), ['', '', ''], `${dx} ${dy}`);
  }
});

test('martorii (3.Cg-11): fără P se răstoarnă; stâlpul Q, atins abia după un sfert de tură, n-o ține', () => {
  // fără P, rotirea merge până pe masă (152,8° pe motor) și piesa se răstoarnă de acolo
  assert.deepEqual(verifica([PIESA_S, N1]), ['rastoarna', '']);
  // Q ar fi atins după 104,2° pe motor: căutarea se oprește la un sfert de tură, deci nu-l vede
  assert.deepEqual(verifica([PIESA_S, N1, pusa(Q_SFERT[0], Q_SFERT[1])]), ['rastoarna', '', '']);
});
