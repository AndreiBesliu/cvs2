/**
 * Greutatea cu care e judecată fiecare piesă în verificarea din vederea „Modelul” (ADR 0414; feliile 3.Cg-14 și 3.Cg-15), ca
 * proprietate, pe scene din sămânță, **în ambele sensuri**: nicio piesă nu e judecată cu mai mult decât apasă pe ea, dar nici
 * cu mai puțin. O bucată își dă toată greutatea, cu ce poartă, pieselor pe care stă (ADR 0348): pe una singură, toată, în
 * centrul ei; pe mai multe locuri, ca o pârghie, în mijlocul fiecăruia. Ele o duc mai departe, în jos. O bucată aplecată
 * până pe o vecină îi dă vecinei și o parte laterală (ADR 0414): partea ei din pârghia aplecării, w·V, înmulțită cu 1 − f,
 * unde f e partea din greutatea bucății care ajunge chiar în vecină pe lanțul de suporturi (decizia 4, din 3.Cg-15).
 *
 * Judecățile le spune motorul prin al șaselea argument al lui `verificaModel` (`jurnal`): grupul judecat, sarcinile de
 * deasupra (cu locul lor) și părțile laterale, fiecare cu bucata care a dat-o. Restul îl socotește proba singură, din cutiile
 * scenei: greutatea și centrul fiecărei piese (volumul cutiilor, lemnul are aceeași densitate peste tot), mijlocul fiecărui
 * contact (dreptunghiul comun al fețelor de jos și de sus), pârghia între două contacte (pe dreapta mijloacelor, cu centrul
 * proiectat pe ea; dincolo de un capăt, totul la el) și, din ele, f pe fiecare lanț. Din verificare ia doar cine stă pe cine
 * (`staPe`) și cine a căzut (cine cade de la prima judecată nu-și dă greutatea mai departe). Trei judecăți:
 * - **sarcinile de deasupra**: fiecare grup e judecat exact cu greutatea care ajunge în el pe lanțuri, în același loc (suma,
 *   momentele pe x și pe y), iar unul care primește ceva și stă singur e judecat cu ea;
 * - **partea laterală**: niciodată peste V·(1 − f), cu V greutatea bucății cu ce poartă;
 * - **geamănul**: pe o scenă cu turn, aceeași scenă cu turnul despărțit de piesa în L, pus pe masă lângă ea (aplecarea e
 *   aceeași, dar turnul nu mai e pe lanț, deci primește toată partea): partea primită de piesa în L e exact a turnului liber
 *   înmulțită cu 1 − f, iar fără parte la geamăn, nici piesa în L nu primește.
 *
 * Scenele: o piesă în L (talpa, puntea, uneori turnul), pe masă sau pe un bloc; pe punte, 0–2 cărămizi una peste alta, fiecare
 * stând uneori și pe un bloc din spate (pe y), care o ține de jos; deasupra, o bucată cu talpa îngustă și brațul spre dreapta,
 * uneori și pe un bloc al ei din spate, care se apleacă până pe turn sau, fără turn, până pe consola unui stâlp vecin; uneori,
 * un al doilea stâlp cu consolă lângă talpa piesei în L. Până la 3.Cg-15, o bucată nu dădea nimic lateral pieselor de sub ea,
 * oricât de puțin din greutatea ei ajungea în ele pe lanț (o cărămidă pe punte și pe un bloc din spate); până la 3.Cg-14,
 * suportul suportului primea și toată partea, pe lângă greutatea ajunsă prin lanț.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L, type P3, type Tri } from './ajutor-plasa-lego.ts';

type Prindere = { fel: string; p: number[]; d: number[]; lung: number };
type Transf = { m: number[]; t: number[] };
type DeVerificat = { T: Transf; tri: readonly Tri[]; prinderi: readonly Prindere[]; cheie?: string };
type Sarcina = { v: number; p: readonly number[] };
type Judecata = { g: number; sus: readonly Sarcina[]; lat: readonly { v: number; de: number }[] };
type Stare = { prinsa: number[]; staPe: number[]; pluteste: boolean; cade: boolean; rastoarna: boolean; greutate: boolean; sprijinita: boolean; vecinaCade: boolean; trasa?: boolean };
const Lm = L as unknown as {
  verificaModel(piese: readonly DeVerificat[], memo?: undefined, memoPe?: undefined, memoSprijin?: undefined, memoMasa?: undefined, jurnal?: (j: Judecata) => void): { piese: Stare[]; bucati: number };
};

type Cutie = [P3, P3];
type Desen = { cheie: string; cutii: Cutie[] };
function cutie([a, b]: Cutie): Tri[] {
  const v = (k: number): P3 => [k & 1 ? b[0] : a[0], k & 2 ? b[1] : a[1], k & 4 ? b[2] : a[2]];
  const fete = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  const tri: Tri[] = [];
  for (const [p, q, r, s] of fete) tri.push([v(p!), v(q!), v(r!)], [v(p!), v(r!), v(s!)]);
  return tri;
}
const deVerificat = (d: Desen): DeVerificat => ({ T: { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }, tri: d.cutii.flatMap(cutie), prinderi: [], cheie: d.cheie });
/** Un generator de numere din sămânță (mulberry32). */
function aleator(samanta: number): (a: number, b: number) => number {
  let s = samanta >>> 0;
  return (a, b) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a);
  };
}
const r1 = (x: number) => Math.round(x * 10) / 10;

/** O scenă din sămânță; `geaman`: turnul despărțit de piesa în L (puntea scurtată la 25,5), pus pe masă, ca piesă aparte
 *  (ultima); restul, la fel. `turn` spune dacă scena are turn (altfel, stâlpul vecin). */
function scena(samanta: number, geaman = false): { desene: Desen[]; turn: boolean } {
  const r = aleator(samanta), desene: Desen[] = [];
  const bloc = r(0, 1) < 0.4, z0 = bloc ? r1(r(3, 6)) : 0, t = r1(r(10, 16)), turn = r(0, 1) < 0.65, nc = Math.floor(r(0, 3));
  // cărămizile de pe punte, una peste alta; una cu bloc din spate se întinde pe y până la el (blocurile, tot mai în spate)
  let z = z0 + 16, ymax = 10;
  const caramizi: Desen[] = [], spate: Desen[] = [];
  for (let k = 0; k < nc; k++) {
    const h = r1(r(3, 6)), x0 = r1(r(10.5, 11.8)), x1 = r1(r(16, 25 - 2 * k)), cuSpate = r(0, 1) < 0.55, dy = r1(r(2, 8));
    let Y = 10;
    if (cuSpate) {
      const y0 = ymax + 0.5;
      Y = r1(y0 + dy);
      spate.push({ cheie: `T${k}|${samanta}`, cutii: [[[x0, y0, 0], [x1, Y, z]]] });
      ymax = Y;
    }
    caramizi.push({ cheie: `c${k}|${samanta}`, cutii: [[[x0, 0, z], [x1, Y, z + h]]] });
    z += h;
  }
  // bucata: talpa x 12 … 14, brațul x 14 … capăt, gros de g; uneori, cu talpa întinsă pe y până pe blocul ei din spate
  const hB = r1(r(18, 24)), g = r1(r(2, 6)), capat = turn ? 28 : r1(r(32, 40)), sub = r1(r(0.3, 3)), peSpate = r(0, 1) < 0.35, dyB = r1(r(2, 8));
  const jos = z + hB;
  let YB = 10;
  if (peSpate) {
    const y0 = ymax + 0.5;
    YB = r1(y0 + dyB);
    spate.push({ cheie: `TB|${samanta}`, cutii: [[[11.5, y0, 0], [14.5, YB, z]]] });
  }
  if (bloc) desene.push({ cheie: `bloc|${samanta}`, cutii: [[[-t, 0, 0], [10, 10, z0]]] });
  const talpa: Cutie = [[-t, 0, z0], [10, 10, z0 + 12]], punte: Cutie = [[-t, 0, z0 + 12], [turn && geaman ? 25.5 : 30, 10, z0 + 16]];
  desene.push({ cheie: `L|${samanta}`, cutii: turn && !geaman ? [talpa, punte, [[26, 0, z0 + 16], [30, 10, jos - sub]]] : [talpa, punte] });
  desene.push(...spate, ...caramizi);
  desene.push({ cheie: `B|${samanta}`, cutii: [[[12, 0, z], [14, YB, jos + g]], [[14, 0, jos], [capat, 10, jos + g]]] });
  // fără turn, stâlpul vecin cu consola sub capătul brațului (stâlpul la dreapta punții, x ≥ 31)
  if (!turn) {
    const x = Math.max(31, capat + 1), sus = jos - sub;
    desene.push({ cheie: `N|${samanta}`, cutii: [[[x, 0, 0], [x + r1(r(3, 6)), 10, sus]], [[capat - r1(r(3, 6)), 0, sus - 4], [x, 10, sus]]] });
  }
  // uneori, un al doilea stâlp cu consolă la stânga tălpii
  if (r(0, 1) < 0.3) {
    const x = -t - r1(r(8, 12)), h = r1(r(20, 40));
    desene.push({ cheie: `M|${samanta}`, cutii: [[[x, 0, 0], [x + 4, 10, h]], [[x + 4, 0, h - 4], [-t - 0.5, 10, h]]] });
  }
  // turnul liber, cu un cub de 0,1 mm departe, sus, deasupra capătului tălpii: atingerea se citește pe o grilă a părții
  // comune a cutiilor (`seCiocnesc`), deci cu cutia turnului liber întinsă pe x cât a piesei în L, aplecarea e chiar aceeași
  if (turn && geaman) desene.push({ cheie: `P|${samanta}`, cutii: [[[26, 0, 0], [30, 10, jos - sub]], [[-t, 0, jos - sub - 0.1], [-t + 0.1, 0.1, jos - sub]]] });
  return { desene, turn };
}

/** Greutatea și centrul (x, y) unei piese, din cutiile ei (lipite, fără lemn comun). */
function masa(d: Desen): { W: number; x: number; y: number } {
  let W = 0, x = 0, y = 0;
  for (const [a, b] of d.cutii) {
    const v = (b[0] - a[0]) * (b[1] - a[1]) * (b[2] - a[2]);
    W += v; x += v * (a[0] + b[0]) / 2; y += v * (a[1] + b[1]) / 2;
  }
  return { W, x: x / W, y: y / W };
}
/** Mijlocul contactului piesei `sus` pe piesa `jos`: colțurile dreptunghiurilor comune ale fețelor de jos ale lui `sus` și de
 *  sus ale lui `jos`, la aceeași cotă; centrul ariei învelitorii lor (pe scenele de aici, un singur dreptunghi). */
function mijlocContact(sus: Desen, jos: Desen): [number, number] | null {
  const pt: [number, number][] = [];
  for (const [a, b] of sus.cutii) for (const [c, d] of jos.cutii) {
    if (Math.abs(a[2] - d[2]) > 1e-9) continue;
    const x0 = Math.max(a[0], c[0]), x1 = Math.min(b[0], d[0]), y0 = Math.max(a[1], c[1]), y1 = Math.min(b[1], d[1]);
    if (x1 - x0 > 1e-9 && y1 - y0 > 1e-9) pt.push([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  }
  if (!pt.length) return null;
  // învelitoarea (lanțul monoton), apoi centrul ariei ei
  const p = [...pt].sort((u, v) => u[0] - v[0] || u[1] - v[1]), cr = (o: number[], a: number[], b: number[]) => (a[0]! - o[0]!) * (b[1]! - o[1]!) - (a[1]! - o[1]!) * (b[0]! - o[0]!);
  const jum = (q: [number, number][]) => { const h: [number, number][] = []; for (const x of q) { while (h.length >= 2 && cr(h[h.length - 2]!, h[h.length - 1]!, x) <= 0) h.pop(); h.push(x); } return h; };
  const jo = jum(p), su = jum([...p].reverse()), inv = [...jo.slice(0, -1), ...su.slice(0, -1)];
  let A = 0, X = 0, Y = 0;
  for (let k = 0; k < inv.length; k++) {
    const u = inv[k]!, v = inv[(k + 1) % inv.length]!, c = u[0] * v[1] - v[0] * u[1];
    A += c; X += (u[0] + v[0]) * c; Y += (u[1] + v[1]) * c;
  }
  return [X / (3 * A), Y / (3 * A)];
}

/** Ce socotește proba singură: pe grupuri, greutatea primită (cu locul ei), greutatea cu ce poartă și, pentru fiecare grup
 *  care stă pe piese, partea din greutatea lui care ajunge în fiecare grup de sub el. */
function socoteste(desene: readonly Desen[], out: readonly Stare[]) {
  const grup = desene.map((_, i) => i), rad = (i: number): number => (grup[i] === i ? i : (grup[i] = rad(grup[i]!)));
  out.forEach((p, i) => p.prinsa.forEach(j => { grup[rad(i)] = rad(j); }));
  const membri = new Map<number, number[]>();
  desene.forEach((_, i) => { const l = membri.get(rad(i)); if (l) l.push(i); else membri.set(rad(i), [i]); });
  const peMasa = (g: number) => membri.get(g)!.some(i => Math.min(...desene[i]!.cutii.map(c => c[0][2])) <= 1e-9);
  // a căzut la prima judecată (singur sau cu sarcinile): nu-și dă greutatea mai departe. Una care cade abia după altele
  // (`trasa`, 3.Cg-16, ADR 0415) a stat la prima judecată și și-a dat greutatea
  const cazut = (g: number) => membri.get(g)!.some(i => { const o = out[i]!; return (o.cade || o.rastoarna) && !o.sprijinita && !o.vecinaCade && !o.trasa; });
  const sta = (g: number) => !membri.get(g)!.some(i => out[i]!.pluteste);
  // pe ce piese stă fiecare grup care stă pe piese, și cine stă pe fiecare grup
  const pe = new Map<number, { i: number; j: number }[]>(), peste = new Map<number, Set<number>>();
  for (const [g, m] of membri) {
    if (!sta(g) || peMasa(g)) continue;
    const l: { i: number; j: number }[] = [];
    for (const i of m) for (const j of out[i]!.staPe) if (sta(rad(j)) && rad(j) !== g) { l.push({ i, j }); const s = peste.get(rad(j)) ?? new Set(); s.add(g); peste.set(rad(j), s); }
    pe.set(g, l);
  }
  // de sus în jos: un grup după toate cele care stau pe el
  const primit = new Map<number, { v: number; x: number; y: number }[]>(), V = new Map<number, number>(), parti = new Map<number, Map<number, number>>();
  const gata = new Set<number>(), rand = [...membri.keys()];
  for (let pas = 0; gata.size < rand.length; pas++) {
    assert.ok(pas <= rand.length, 'un cerc în cine stă pe cine');
    for (const g of rand) {
      if (gata.has(g) || [...(peste.get(g) ?? [])].some(x => !gata.has(x))) continue;
      gata.add(g);
      const m = membri.get(g)!, sarc = primit.get(g) ?? [];
      let W = 0, X = 0, Y = 0;
      for (const i of m) { const q = masa(desene[i]!); W += q.W; X += q.W * q.x; Y += q.W * q.y; }
      for (const s of sarc) { W += s.v; X += s.v * s.x; Y += s.v * s.y; }
      V.set(g, W);
      const l = pe.get(g);
      if (!l?.length || cazut(g)) continue;
      const C: [number, number] = [X / W, Y / W], supus = new Set(l.map(c => rad(c.j))), dati = new Map<number, number>();
      parti.set(g, dati);
      const da = (s: number, w: number, p: [number, number]) => {
        dati.set(s, (dati.get(s) ?? 0) + w);
        const x = primit.get(s) ?? [];
        x.push({ v: W * w, x: p[0], y: p[1] });
        primit.set(s, x);
      };
      if (supus.size === 1) { da([...supus][0]!, 1, C); continue; }
      // pârghia între două locuri (pe scenele de aici, câte o pereche de piese pe fiecare suport)
      const loc = l.map(c => ({ s: rad(c.j), p: mijlocContact(desene[c.i]!, desene[c.j]!)! }));
      assert.equal(loc.length, 2, `grupul ${g} stă pe ${loc.length} locuri`);
      const [a, b] = loc as [typeof loc[0], typeof loc[0]], dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1];
      const wb = Math.min(1, Math.max(0, ((C[0] - a.p[0]) * dx + (C[1] - a.p[1]) * dy) / (dx * dx + dy * dy)));
      if (1 - wb > 0) da(a.s, 1 - wb, a.p);
      if (wb > 0) da(b.s, wb, b.p);
    }
  }
  // partea din greutatea lui g care ajunge în fiecare grup de sub el (produsul părților pe fiecare drum, adunat pe drumuri)
  const ajunge = (g: number): Map<number, number> => {
    const m = new Map<number, number>();
    for (const [s, w] of parti.get(g) ?? []) {
      m.set(s, (m.get(s) ?? 0) + w);
      for (const [q, f] of ajunge(s)) m.set(q, (m.get(q) ?? 0) + w * f);
    }
    return m;
  };
  return { rad, membri, cazut, primit, V, ajunge };
}

const judeca = (desene: readonly Desen[]) => {
  const jur: Judecata[] = [], out = Lm.verificaModel(desene.map(deVerificat), undefined, undefined, undefined, undefined, j => jur.push(j)).piese;
  return { jur, out };
};
/** Părțile laterale primite de fiecare grup, pe bucata care le-a dat (de la judecata cu ele). */
function laterale(jur: readonly Judecata[], rad: (i: number) => number): Map<number, Map<number, number>> {
  const m = new Map<number, Map<number, number>>();
  for (const j of jur) for (const l of j.lat) {
    const g = rad(j.g), x = m.get(g) ?? new Map<number, number>();
    x.set(rad(l.de), (x.get(rad(l.de)) ?? 0) + l.v);
    m.set(g, x);
  }
  return m;
}

/** Judecățile unei scene: sarcinile de deasupra și partea laterală (primele două judecăți ale probei). */
function judecati(desene: readonly Desen[]) {
  const { jur, out } = judeca(desene), { rad, membri, cazut, primit, V, ajunge } = socoteste(desene, out);
  const incalcari: string[] = [], tol = (x: number) => 1e-6 * Math.max(1, x);
  let cuSarcini = 0, laterali = 0;
  // sarcinile de deasupra: prima judecată a fiecărui grup (cea fără părți laterale), față de ce socotește proba
  const prima = new Map<number, Judecata>();
  for (const j of jur) if (!j.lat.length && !prima.has(rad(j.g))) prima.set(rad(j.g), j);
  for (const g of membri.keys()) {
    const s = primit.get(g) ?? [], j = prima.get(g), v = s.reduce((a, x) => a + x.v, 0);
    // a stat singur: nu cade fără să fi primit ceva sau doar cu sarcinile (`greutate`)
    const singur = !(cazut(g) && !membri.get(g)!.some(i => out[i]!.greutate));
    if (!j) { if (v > 1e-9 && singur) incalcari.push(`grupul ${g} primește ${v.toFixed(1)} mm³, dar nu e judecat cu ele`); continue; }
    cuSarcini++;
    const jv = j.sus.reduce((a, x) => a + x.v, 0), jx = j.sus.reduce((a, x) => a + x.v * x.p[0]!, 0), jy = j.sus.reduce((a, x) => a + x.v * x.p[1]!, 0);
    const sx = s.reduce((a, x) => a + x.v * x.x, 0), sy = s.reduce((a, x) => a + x.v * x.y, 0);
    if (Math.abs(jv - v) > tol(v)) incalcari.push(`grupul ${g} judecat cu ${jv.toFixed(2)} mm³ de deasupra, pe lanțuri ${v.toFixed(2)}`);
    else if (Math.abs(jx - sx) > tol(Math.abs(sx)) || Math.abs(jy - sy) > tol(Math.abs(sy))) incalcari.push(`grupul ${g} judecat cu sarcinile în alt loc`);
  }
  // partea laterală: niciodată peste V·(1 − f); nicio bucată nu-și dă ei însăși
  for (const [g, x] of laterale(jur, rad)) for (const [b, v] of x) {
    laterali++;
    if (b === g) incalcari.push(`grupul ${g} își dă singur o parte laterală`);
    const voie = V.get(b)! * (1 - (ajunge(b).get(g) ?? 0));
    if (v > voie + tol(V.get(b)!)) incalcari.push(`grupul ${g} primește lateral de la ${b} ${v.toFixed(2)} mm³, voie ${voie.toFixed(2)}`);
  }
  return { incalcari, cuSarcini, laterali };
}

/** Geamănul unei scene cu turn: partea laterală a piesei în L față de a turnului liber; `f` doar când turnul liber
 *  primește ceva și piesa în L e judecată cu părțile primite. */
function geaman(samanta: number): { incalcare: string | null; f: number | null } {
  const o = scena(samanta).desene, d = scena(samanta, true).desene;
  const jo = judeca(o), jd = judeca(d), so = socoteste(o, jo.out), sd = socoteste(d, jd.out);
  const iL = o.findIndex(p => p.cheie.startsWith('L|')), iB = o.findIndex(p => p.cheie.startsWith('B|')), iP = d.findIndex(p => p.cheie.startsWith('P|'));
  const gL = so.rad(iL), gB = so.rad(iB);
  if (so.cazut(gB) || sd.cazut(sd.rad(iB))) return { incalcare: null, f: null };
  const lo = laterale(jo.jur, so.rad).get(gL)?.get(gB) ?? 0, ld = laterale(jd.jur, sd.rad).get(sd.rad(iP))?.get(sd.rad(iB)) ?? 0;
  const f = so.ajunge(gB).get(gL) ?? 0, tol = 1e-6 * so.V.get(gB)!;
  // piesa în L e judecată cu părțile primite doar dacă n-a căzut înainte (singură sau cu sarcinile)
  if (so.cazut(gL)) return { incalcare: lo > 0 ? `piesa în L a căzut, dar primește lateral ${lo.toFixed(2)}` : null, f: null };
  const asteptat = ld * (1 - f);
  if (Math.abs(lo - asteptat) > tol) return { incalcare: `piesa în L primește lateral ${lo.toFixed(2)} mm³, turnul liber ${ld.toFixed(2)}, f = ${f.toFixed(4)}: aștepta ${asteptat.toFixed(2)}`, f };
  return { incalcare: null, f: ld > 0 ? f : null };
}

test('sarcinile de deasupra și părțile laterale: nici mai mult, nici mai puțin decât apasă (scene din sămânță)', () => {
  let cuSarcini = 0, laterali = 0;
  const rele: string[] = [];
  for (let s = 1; s <= 400; s++) {
    const j = judecati(scena(s).desene);
    cuSarcini += j.cuSarcini; laterali += j.laterali;
    for (const m of j.incalcari) rele.push(`sămânța ${s}: ${m}`);
  }
  // scenele chiar ajung la judecăți cu sarcini și la părți laterale
  assert.ok(cuSarcini >= 1000, `judecăți cu sarcini: ${cuSarcini}`);
  assert.ok(laterali >= 250, `părți laterale: ${laterali}`);
  assert.deepEqual(rele, []);
});

test('geamănul: piesa în L primește lateral exact partea turnului liber, înmulțită cu 1 − f (scene din sămânță)', () => {
  let partial = 0, tot = 0;
  const rele: string[] = [];
  for (let s = 1; s <= 400; s++) {
    if (!scena(s).turn) continue;
    const { incalcare, f } = geaman(s);
    if (incalcare) rele.push(`sămânța ${s}: ${incalcare}`);
    if (f === null) continue;
    if (f > 1 - 1e-9) tot++; else if (f > 1e-9) partial++;
  }
  // scenele chiar ajung la ambele feluri de lanț: toată bucata ajunge în piesa în L (f = 1: nimic lateral) și doar o parte
  // (0 < f < 1: acolo, până la 3.Cg-15, piesa în L nu primea nimic)
  assert.ok(tot >= 50, `cu f = 1: ${tot}`);
  assert.ok(partial >= 100, `cu 0 < f < 1: ${partial}`);
  assert.deepEqual(rele, []);
});
