/**
 * ORACOLUL OCOLIRII MANDRINEI (ADR 0395 §2, felia 21.D↑b): judecă un program ocolit față de programul de azi, pe invariantele
 * ADR-ului, brut, pe G-code-ul scris. Scris doar din ADR 0395 (și din ADR 0392, pentru judecata coliziunii), înaintea ocolirii
 * aplicației (`src/sim/ocolire.ts`): ZERO importuri din `src/`. Din oracolul coliziunii ia judecata (independentă de aplicație), din
 * oracolul simulării silueta sculei; cititorul G-code-ului (doar G0 / G1: ocolirea e doar pe linii, ADR 0395 §3), legarea celor două
 * drumuri și simularea mușcăturilor sunt ale lui.
 *
 * Ce judecă, pe fiecare pereche (programul de azi, programul ocolit) a aceleiași freze, în ordinea în care rulează:
 * 0. **Drumul.** Drumul XY al programului ocolit e al celui de azi: fiecare mutare ocolită stă pe o singură mutare de azi (o bucată
 *    din ea), iar mutările ocolite doar pe Z (legăturile dintre bucăți, urcarea și coborârea unei rapide rescrise) stau într-un punct
 *    al drumului de azi. Fără asta, restul nu se poate compara; fiecare mutare ocolită primește locul ei pe drumul de azi.
 * 1. **Nimic nu atinge** (§2.1): oracolul coliziunii, pe programele ocolite, nu găsește nicio atingere cu lipsa peste `tolAtingere`
 *    (eșantionarea lui lasă lemn în plus între eșantioane, deci poate vedea câțiva micrometri unde exactul nu vede nimic).
 * 2. **Niciodată sub traseul de azi** (§2.2): în fiecare punct al drumului, Z-ul ocolit ≥ Z-ul de azi din același punct − `tolZ`
 *    (rotunjirea postului); într-un vârf al drumului de azi (unde azi poate fi o plonjare), față de cel mai jos Z de azi de acolo.
 *    Postul rotunjește și X și Y (`rotunjireXY`), deci pe o mutare abruptă de azi „același punct” e oricare de la cel mult
 *    `rotunjireXY` de el: Z-ul de azi e cel mai jos de acolo (pe o pantă de 50, 0,0005 în X fac 0,025 în Z; găsit pe placa 21).
 * 3. **Mușcătura** (§2.3): pe fiecare eșantion al unei tăieri ocolite, cât lemn e deasupra sculei (max, pe celulele de sub ea, al lui
 *    v − (z + h(d))) e cel mult max(p, mușcătura programului de azi în același loc al drumului) + `tolMusc`: unde lemnul e cel de
 *    azi, nu mai mult ca azi; unde ocolirea a lăsat lemn, nu mai mult decât pasul. Ca în oracolul reliefului, v e lemnul de
 *    dinaintea mutării, nu al eșantionului de dinainte (o plonjare de 6 mm măsoară 6, nu pasul eșantionului); mutarea e aici
 *    mutarea de azi pe care stă cea ocolită (toate bucățile și legăturile ei), sau mutările doar pe Z dintr-un vârf al drumului,
 *    luate împreună, deci o plonjare tăiată în bucăți măsoară tot cât plonjarea.
 * 4. **Rapidele** (§2.4): o rapidă ocolită nu mușcă mai mult decât programul de azi în același loc (+ `tolMusc`).
 * 5. **Fără atingeri, același program** (§2.5): dacă oracolul coliziunii nu vede nicio atingere pe programele de azi până la cel
 *    curent inclusiv (judecate cu marja mărită cu `tolAtingere`, ca o atingere de câțiva micrometri să nu decidă), programul ocolit
 *    e același text.
 * Plus, pentru probe: ridicarea cea mai mare (Z ocolit − Z de azi, în vârfurile mutărilor ocolite) și lungimea XY a drumului ridicat.
 */
import { judecaColiziunea, type AnsambluO, type AtingereO, type MasinaO } from './coliziune.ts';
import { dimensiuni, silueta, type GrilaOracol, type P3 } from './simulare.ts';

/** O mutare G0 / G1, de la a la b. */
export type MutareO = { readonly rapida: boolean; readonly a: P3; readonly b: P3; readonly linie: number };

/** O pereche: programul de azi și cel ocolit, ale aceleiași freze; `pas`: pasul pe trecere al operației (mm). */
export type PerecheO = {
  readonly azi: string;
  readonly ocolit: string;
  readonly ansamblu: AnsambluO;
  readonly pas: number;
  readonly deplasare?: P3;
};

export type AbatereO = { readonly program: number; readonly linie: number; readonly x: number; readonly y: number; readonly z: number; readonly zAzi: number };
export type MuscaturaO = {
  readonly program: number; readonly linie: number; readonly x: number; readonly y: number; readonly z: number;
  readonly musc: number; readonly voie: number;
};
export type RidicareO = { readonly program: number; readonly max: number; readonly lungime: number };

export type RezultatOcolireO = {
  /** Invariantul 0: unde drumul ocolit nu e al celui de azi (gol: același drum). */
  readonly drum: readonly string[];
  /** Invariantul 1: atingerile programelor ocolite, cu lipsa peste toleranță. */
  readonly atingeri: readonly AtingereO[];
  /** Invariantul 2: punctele ocolite sub traseul de azi. */
  readonly subTraseu: readonly AbatereO[];
  /** Invariantul 3: eșantioanele de tăiere care mușcă prea mult. */
  readonly muscaturi: readonly MuscaturaO[];
  /** Invariantul 4: eșantioanele rapidelor care mușcă mai mult ca azi. */
  readonly rapide: readonly MuscaturaO[];
  /** Invariantul 5: programele schimbate deși nimic nu atingea. */
  readonly schimbate: readonly number[];
  /** Ridicarea cea mai mare și lungimea XY ridicată, pe fiecare program. */
  readonly ridicari: readonly RidicareO[];
};

export type OptiuniOcolireO = {
  /** Eșantioane pe celulă (pasul = celula / div), și la coliziune, și la mușcături. Implicit 4. */
  readonly div?: number;
  readonly tolAtingere?: number;
  readonly tolZ?: number;
  readonly tolMusc?: number;
  /** Abaterea XY admisă între drumuri (rotunjirea postului). */
  readonly tolXY?: number;
  /** Cât mută rotunjirea postului un punct în XY (implicit 0,0005 · √2, la trei zecimale): invariantul 2, pe mutările abrupte. */
  readonly rotunjireXY?: number;
};

/**
 * Cititorul G-code-ului: G0 / G1 în coordonate absolute, în mm. Cuvintele de pregătire (G17, G21, G40, G49, G54, G80, G90, G94),
 * pauza (G4), turația, avansul și codurile M se trec; arcele (G2 / G3), coordonatele relative (G91) și țolii (G20) se refuză: ocolirea
 * e doar pe linii. O mutare dintr-o poziție încă necunoscută (după pornire) nu se întoarce, dar poziția se ține.
 */
export function citesteMutari(text: string, deplasare: P3 = [0, 0, 0]): MutareO[] {
  const out: MutareO[] = [];
  let modal: 0 | 1 = 0;
  const poz: [number, number, number] = [Number.NaN, Number.NaN, Number.NaN];
  const linii = text.split(/\r\n|\n|\r/);
  for (let idx = 0; idx < linii.length; idx++) {
    const nr = idx + 1;
    const curat = (linii[idx] ?? '').replace(/\([^)]*\)/g, '').replace(/;.*$/, '').toUpperCase().replace(/\s+/g, '');
    if (curat === '') continue;
    const cuvinte = [...curat.matchAll(/([A-Z])([-+]?(?:\d+\.?\d*|\.\d+))/g)];
    if (cuvinte.map((m) => m[0]).join('') !== curat) throw new Error(`linia ${nr}: nu înțeleg „${curat}”`);
    const coord: { X?: number; Y?: number; Z?: number } = {};
    let pauza = false;
    for (const [, lit, val] of cuvinte) {
      const v = Number(val);
      if (lit === 'G') {
        if (v === 0 || v === 1) modal = v;
        else if (v === 4) pauza = true;
        else if (v === 2 || v === 3) throw new Error(`linia ${nr}: arcul (G${v}) nu e al ocolirii`);
        else if (v === 91) throw new Error(`linia ${nr}: coordonatele relative (G91) nu sunt citite`);
        else if (v === 20) throw new Error(`linia ${nr}: țolii (G20) nu sunt citiți`);
        else if (![17, 21, 40, 49, 54, 80, 90, 94].includes(v)) throw new Error(`linia ${nr}: G${v} necunoscut`);
      } else if (lit === 'X' || lit === 'Y' || lit === 'Z') coord[lit] = v;
    }
    if (pauza || (coord.X === undefined && coord.Y === undefined && coord.Z === undefined)) continue;
    const a: P3 = [poz[0], poz[1], poz[2]];
    if (coord.X !== undefined) poz[0] = coord.X + deplasare[0];
    if (coord.Y !== undefined) poz[1] = coord.Y + deplasare[1];
    if (coord.Z !== undefined) poz[2] = coord.Z + deplasare[2];
    const b: P3 = [poz[0], poz[1], poz[2]];
    if (a.some((x) => Number.isNaN(x)) || b.some((x) => Number.isNaN(x))) continue;
    out.push({ rapida: modal === 0, a, b, linie: nr });
  }
  return out;
}

/** Locul unei mutări ocolite pe drumul de azi: pe mutarea XY `j`, de la parametrul `ta` la `tb`; `varf`: într-un vârf al drumului. */
type Loc = { readonly j: number; readonly ta: number; readonly tb: number; readonly varf: number | null };

type DrumAzi = {
  /** Mutările XY de azi (cu lungime în plan). */
  readonly xy: readonly MutareO[];
  /** Cel mai jos Z de azi în fiecare vârf: vârful k e începutul mutării XY k (k = xy.length: capătul). */
  readonly varfMin: Float64Array;
  /** Punctul de pornire (pentru un drum fără nicio mutare XY, doar plonjări). */
  readonly start: P3 | null;
};

const lungXY = (m: MutareO): number => Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]);

function drumAzi(m: readonly MutareO[], eps: number): DrumAzi {
  const xy: MutareO[] = [];
  const varf: number[] = [Infinity];
  for (const u of m) {
    const k = xy.length;
    if (lungXY(u) <= eps) { varf[k] = Math.min(varf[k]!, u.a[2], u.b[2]); continue; }
    varf[k] = Math.min(varf[k]!, u.a[2]);
    xy.push(u);
    varf[k + 1] = Math.min(varf[k + 1] ?? Infinity, u.b[2]);
  }
  return { xy, varfMin: Float64Array.from(varf), start: m[0]?.a ?? null };
}

/** Parametrul proiecției lui (px, py) pe mutarea XY `u` și distanța până la dreapta ei. */
function proiectie(u: MutareO, px: number, py: number): { readonly t: number; readonly d: number } {
  const ex = u.b[0] - u.a[0], ey = u.b[1] - u.a[1], l2 = ex * ex + ey * ey;
  const t = ((px - u.a[0]) * ex + (py - u.a[1]) * ey) / l2;
  return { t, d: Math.hypot(u.a[0] + ex * t - px, u.a[1] + ey * t - py) };
}

const zPe = (u: MutareO, t: number): number => u.a[2] + (u.b[2] - u.a[2]) * t;

/**
 * Invariantul 0: așază fiecare mutare ocolită pe drumul de azi. Întoarce locurile (sau greșelile).
 */
function leaga(azi: DrumAzi, ocolit: readonly MutareO[], tolXY: number, program: number): { locuri: Loc[]; gresite: string[] } {
  const locuri: Loc[] = [], gresite: string[] = [];
  const { xy } = azi;
  // Locul de acum: pe mutarea j, la parametrul t; `varf` ≠ null cât stăm exact într-un vârf (k).
  let j = 0, t = 0, varf: number | null = 0;
  const greseala = (c: MutareO, ce: string): void => { gresite.push(`programul ${program}, linia ${c.linie}: ${ce}`); };
  for (const c of ocolit) {
    if (gresite.length > 0) break;
    if (lungXY(c) <= tolXY / 4) {
      // Doar pe Z: în punctul de acum.
      const u = xy[Math.min(j, xy.length - 1)];
      const [px, py] = !u ? [azi.start?.[0] ?? c.a[0], azi.start?.[1] ?? c.a[1]]
        : varf !== null && j === xy.length ? [u.b[0], u.b[1]] : [u.a[0] + (u.b[0] - u.a[0]) * t, u.a[1] + (u.b[1] - u.a[1]) * t];
      if (Math.hypot(c.a[0] - px, c.a[1] - py) > tolXY) { greseala(c, `mutarea pe Z nu stă pe drumul de azi (${c.a[0]}, ${c.a[1]})`); continue; }
      locuri.push({ j: Math.max(0, Math.min(j, xy.length - 1)), ta: t, tb: t, varf });
      continue;
    }
    if (j >= xy.length) { greseala(c, 'drumul ocolit merge mai departe decât cel de azi'); continue; }
    const u = xy[j]!;
    const pa = proiectie(u, c.a[0], c.a[1]), pb = proiectie(u, c.b[0], c.b[1]);
    const lu = lungXY(u), tolT = tolXY / lu;
    if (pa.d > tolXY || Math.abs(pa.t - t) > tolT) { greseala(c, `mutarea nu pornește din locul ei pe drumul de azi (linia de azi ${u.linie})`); continue; }
    if (pb.d > tolXY || pb.t < t - tolT || pb.t > 1 + tolT) { greseala(c, `mutarea iese de pe mutarea de azi (linia ${u.linie})`); continue; }
    const tb = Math.min(1, Math.max(t, pb.t));
    locuri.push({ j, ta: t, tb, varf: null });
    if (Math.hypot(c.b[0] - u.b[0], c.b[1] - u.b[1]) <= tolXY) { j++; t = 0; varf = j; } else { t = tb; varf = null; }
  }
  if (gresite.length === 0 && j < xy.length) gresite.push(`programul ${program}: drumul ocolit se oprește înaintea celui de azi (${xy.length - j} mutări XY lipsă)`);
  return { locuri, gresite };
}

type Simulare = {
  /** Mușcătura cea mai mare a eșantioanelor, pe fiecare mutare XY de azi, pe bucăți de parametru. */
  readonly muscXY: Float64Array[];
  /** Mușcătura cea mai mare a eșantioanelor din fiecare vârf (mutări doar pe Z și capetele mutărilor XY). */
  readonly muscVarf: Float64Array;
};

/**
 * Simularea mușcăturilor: lemnul plin până la fața grilei, tăiat de eșantioanele programelor în ordine. Mușcătura unui eșantion e
 * față de lemnul de dinaintea grupului mutării lui (`grupuri[k]`: mutări la rând cu același grup sunt o singură mutare): fiecare
 * celulă ține valoarea ei de la începutul grupului de acum. O rapidă se judecă pe lemnul de acum: orice lemn atins e o greșeală.
 */
function simuleaza(
  grila: GrilaOracol, programe: readonly { readonly m: readonly MutareO[]; readonly scula: AnsambluO['scula']; readonly grupuri: readonly number[] }[], div: number,
  pe: (program: number, k: number, s: number, musc: number, rapida: boolean, p: P3) => void,
): void {
  const { nx, ny } = dimensiuni(grila);
  const c = grila.celula, x0 = grila.x0, y0 = grila.y0, sus = grila.sus ?? 0;
  const z = new Float64Array(nx * ny).fill(sus);
  // Epoca grupului în care s-a ținut valoarea de dinainte a fiecărei celule (−1: niciuna) și valoarea.
  const epoca = new Int32Array(nx * ny).fill(-1), inainte = new Float64Array(nx * ny);
  const pas = c / div;
  let ep = -1, grupAcum = Number.NaN;
  programe.forEach((prog, pi) => {
    const S = silueta(prog.scula), R = S.raza;
    grupAcum = Number.NaN;
    prog.m.forEach((mut, k) => {
      if (prog.grupuri[k] !== grupAcum) { grupAcum = prog.grupuri[k]!; ep++; }
      if (Math.min(mut.a[2], mut.b[2]) >= sus) { pe(pi, k, 0, 0, mut.rapida, mut.a); pe(pi, k, 1, 0, mut.rapida, mut.b); return; }
      const len = Math.hypot(mut.b[0] - mut.a[0], mut.b[1] - mut.a[1], mut.b[2] - mut.a[2]);
      const n = Math.max(1, Math.ceil(len / pas));
      for (let q = 0; q <= n; q++) {
        const s = q / n;
        const px = mut.a[0] + (mut.b[0] - mut.a[0]) * s, py = mut.a[1] + (mut.b[1] - mut.a[1]) * s, pz = mut.a[2] + (mut.b[2] - mut.a[2]) * s;
        const i0 = Math.max(0, Math.floor((px - R - x0) / c)), i1 = Math.min(nx - 1, Math.ceil((px + R - x0) / c));
        const j0 = Math.max(0, Math.floor((py - R - y0) / c)), j1 = Math.min(ny - 1, Math.ceil((py + R - y0) / c));
        let musc = 0;
        if (pz < sus) {
          for (let j = j0; j <= j1; j++) {
            const cy = y0 + (j + 0.5) * c;
            for (let i = i0; i <= i1; i++) {
              const cx = x0 + (i + 0.5) * c, d = Math.hypot(cx - px, cy - py);
              if (d > R) continue;
              const idx = j * nx + i, zt = pz + S.h(d), v = z[idx]!;
              // O rapidă nu are voie să atingă niciun lemn: mușcătura ei e față de lemnul de acum, nu de la începutul grupului
              // (o rapidă care urcă din gaura tăiată chiar de coborârea de dinainte nu mușcă nimic).
              const vi = !mut.rapida && epoca[idx] === ep ? inainte[idx]! : v;
              if (vi - zt > musc) musc = vi - zt;
              if (zt < v) {
                if (epoca[idx] !== ep) { epoca[idx] = ep; inainte[idx] = v; }
                z[idx] = zt;
              }
            }
          }
        }
        pe(pi, k, s, musc, mut.rapida, [px, py, pz]);
      }
    });
  });
}

/**
 * Judecata ocolirii (ADR 0395 §2), pe perechile în ordinea în care rulează, pe aceeași placă (`grila`).
 */
export function judecaOcolirea(
  grila: GrilaOracol, perechi: readonly PerecheO[], masina: MasinaO, o: OptiuniOcolireO = {},
): RezultatOcolireO {
  const div = o.div ?? 4, tolAtingere = o.tolAtingere ?? 0.05, tolZ = o.tolZ ?? 0.002, tolMusc = o.tolMusc ?? 0.05;
  const tolXY = o.tolXY ?? 0.003, rotunjireXY = o.rotunjireXY ?? 0.0005 * Math.SQRT2;
  const azi = perechi.map((p) => citesteMutari(p.azi, p.deplasare));
  const ocolit = perechi.map((p) => citesteMutari(p.ocolit, p.deplasare));

  // 0. Drumul.
  const drumuri = azi.map((m) => drumAzi(m, tolXY / 4));
  const drum: string[] = [];
  const locuri = ocolit.map((m, k) => {
    const r = leaga(drumuri[k]!, m, tolXY, k);
    drum.push(...r.gresite);
    return r.locuri;
  });

  // 1. Coliziunea, pe programele ocolite.
  const col = judecaColiziunea(grila, perechi.map((p) => ({ text: p.ocolit, ansamblu: p.ansamblu, ...(p.deplasare ? { deplasare: p.deplasare } : {}) })), masina, { div });
  const atingeri = col.maxime.filter((a) => a.lipsa > tolAtingere);

  // 5. Fără atingeri azi (cu marja mărită), același text.
  const colAzi = judecaColiziunea(grila, perechi.map((p) => ({ text: p.azi, ansamblu: p.ansamblu, ...(p.deplasare ? { deplasare: p.deplasare } : {}) })),
    { ...masina, marja: masina.marja + tolAtingere }, { div });
  const primaAtinsa = colAzi.prime.reduce((k, a) => Math.min(k, a.program), Infinity);
  const schimbate = perechi.flatMap((p, k) => (k < primaAtinsa && p.ocolit !== p.azi ? [k] : []));

  if (drum.length > 0) return { drum, atingeri, subTraseu: [], muscaturi: [], rapide: [], schimbate, ridicari: [] };

  // 2. Niciodată sub traseul de azi; ridicarea.
  const subTraseu: AbatereO[] = [];
  const ridicari: RidicareO[] = [];
  ocolit.forEach((m, k) => {
    const { xy, varfMin } = drumuri[k]!;
    let max = 0, lungime = 0;
    // Cel mai jos Z ocolit din fiecare vârf (mutările doar pe Z de acolo): ridicarea în vârf e față de cel mai jos Z de azi.
    const varfOcolit = new Float64Array(varfMin.length).fill(Infinity);
    m.forEach((c, i) => {
      const l = locuri[k]![i]!;
      const zAzi = (t: number): number => (l.varf !== null ? varfMin[l.varf]! : zPe(xy[l.j]!, t));
      /** Cel mai jos Z de azi la cel mult `rotunjireXY` de punct, pe mutarea lui (în vârf, același). */
      const zAziJos = (t: number): number => {
        if (l.varf !== null) return varfMin[l.varf]!;
        const u = xy[l.j]!, dt = rotunjireXY / lungXY(u);
        return Math.min(zPe(u, Math.max(0, t - dt)), zPe(u, Math.min(1, t + dt)));
      };
      const capete: readonly [P3, number][] = [[c.a, l.ta], [c.b, l.tb]];
      let ridicat = true;
      for (const [p, t] of capete) {
        const za = zAzi(t), dif = p[2] - za;
        if (p[2] - zAziJos(t) < -tolZ) subTraseu.push({ program: k, linie: c.linie, x: p[0], y: p[1], z: p[2], zAzi: za });
        if (l.varf === null && dif > max) max = dif;
        if (!(dif > tolZ)) ridicat = false;
      }
      if (l.varf !== null) varfOcolit[l.varf] = Math.min(varfOcolit[l.varf]!, c.a[2], c.b[2]);
      if (ridicat && l.varf === null) lungime += lungXY(c);
    });
    varfOcolit.forEach((z, v) => { if (Number.isFinite(z) && z - varfMin[v]! > max) max = z - varfMin[v]!; });
    ridicari.push({ program: k, max, lungime });
  });

  // 3, 4. Mușcăturile: întâi ale programelor de azi, pe drumul lor, apoi ale celor ocolite, pe locurile lor.
  const BIN = (grila.celula / div) * 2;
  const binuri = drumuri.map((d) => d.xy.map((u) => new Float64Array(Math.max(1, Math.ceil(lungXY(u) / BIN))).fill(0)));
  const muscVarf = drumuri.map((d) => new Float64Array(d.xy.length + 1).fill(0));
  // Locul eșantioanelor de azi: indicele mutării XY (sau vârful, pentru mutările doar pe Z).
  const locAzi = azi.map((m) => {
    const loc: { j: number | null; varf: number }[] = [];
    let n = 0;
    for (const u of m) {
      if (lungXY(u) <= tolXY / 4) { loc.push({ j: null, varf: n }); continue; }
      loc.push({ j: n, varf: n });
      n++;
    }
    return loc;
  });
  // Grupurile: mutarea XY de azi j, sau vârful v (mutările doar pe Z de acolo), cu numere care nu se ciocnesc.
  const grupVarf = (pi: number, v: number): number => drumuri[pi]!.xy.length + 1 + v;
  const grupuriAzi = locAzi.map((loc, pi) => loc.map((l) => (l.j !== null ? l.j : grupVarf(pi, l.varf))));
  const grupuriOcolit = locuri.map((loc, pi) => loc.map((l) => (l.varf !== null ? grupVarf(pi, l.varf) : l.j)));
  simuleaza(grila, azi.map((m, k) => ({ m, scula: perechi[k]!.ansamblu.scula, grupuri: grupuriAzi[k]! })), div, (pi, k, s, musc) => {
    const l = locAzi[pi]![k]!;
    if (l.j === null) { muscVarf[pi]![l.varf] = Math.max(muscVarf[pi]![l.varf]!, musc); return; }
    const b = binuri[pi]![l.j]!, bi = Math.min(b.length - 1, Math.floor(s * b.length));
    b[bi] = Math.max(b[bi]!, musc);
    if (s === 0) muscVarf[pi]![l.j] = Math.max(muscVarf[pi]![l.j]!, musc);
    if (s === 1) muscVarf[pi]![l.j + 1] = Math.max(muscVarf[pi]![l.j + 1]!, musc);
  });
  /** Mușcătura de azi cea mai mare din jurul locului (j, t) (bucata lui și vecinele, plus vârfurile din apropiere). */
  const aziLanga = (pi: number, j: number, t: number, varf: number | null): number => {
    const bs = binuri[pi]!, mv = muscVarf[pi]!;
    if (varf !== null) {
      let v = mv[varf] ?? 0;
      const dupa = bs[varf], inainte = bs[varf - 1];
      if (dupa) v = Math.max(v, dupa[0]!, dupa[1] ?? 0);
      if (inainte) v = Math.max(v, inainte[inainte.length - 1]!, inainte[inainte.length - 2] ?? 0);
      return v;
    }
    const b = bs[j]!, bi = Math.min(b.length - 1, Math.floor(t * b.length));
    let v = Math.max(b[bi]!, b[bi - 1] ?? 0, b[bi + 1] ?? 0);
    if (bi <= 1) v = Math.max(v, aziLanga(pi, j, 0, j));
    if (bi >= b.length - 2) v = Math.max(v, aziLanga(pi, j, 1, j + 1));
    return v;
  };
  const muscaturi: MuscaturaO[] = [], rapide: MuscaturaO[] = [];
  simuleaza(grila, ocolit.map((m, k) => ({ m, scula: perechi[k]!.ansamblu.scula, grupuri: grupuriOcolit[k]! })), div, (pi, k, s, musc, rapida, p) => {
    if (!(musc > tolMusc)) return;
    const l = locuri[pi]![k]!, c = ocolit[pi]![k]!;
    const t = l.ta + (l.tb - l.ta) * s;
    // Capetele unei mutări XY cad într-un vârf când parametrul lor e 0 sau 1.
    const varf = l.varf ?? (t <= 0 ? l.j : t >= 1 ? l.j + 1 : null);
    const ref = aziLanga(pi, l.j, t, varf);
    const voie = rapida ? ref + tolMusc : Math.max(perechi[pi]!.pas, ref) + tolMusc;
    if (musc > voie) (rapida ? rapide : muscaturi).push({ program: pi, linie: c.linie, x: p[0], y: p[1], z: p[2], musc, voie });
  });

  return { drum, atingeri, subTraseu, muscaturi, rapide, schimbate, ridicari };
}
