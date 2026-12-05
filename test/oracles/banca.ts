/**
 * Oracolul independent al băncii de burghie (ADR 0309 §4), scris din ADR, fără niciun import din `src/`: judecă un plan de
 * coborâri față de găurile și burghiele date, fără să știe cum a fost făcut.
 * - fiecare gaură e găurită o singură dată, de un burghiu cu diametrul ei (± 0,02), cu vârful în centrul ei (± 0,01);
 * - într-o coborâre, burghiele coborâte sunt doar cele din perechi (niciun burghiu coborât peste un loc fără gaura lui), câte o
 *   gaură pe burghiu și câte un burghiu pe gaură, toate cu aceeași adâncime, același pas, aceeași retragere și același dz;
 * - scula din ax rămâne deasupra feței: la fundul coborârii, capul e la −adâncime − dz ≥ 0;
 * - o gaură fără niciun burghiu potrivit rămâne în afara planului (o face freza, ca până acum).
 */

export type GauraO = {
  readonly id: string; readonly x: number; readonly y: number; readonly diametru: number;
  readonly adancime: number; readonly pas: number; readonly retragere: number;
};
export type BurghiuO = { readonly numar: number; readonly dx: number; readonly dy: number; readonly dz: number; readonly diametru: number };
export type CoborareO = {
  readonly x: number; readonly y: number; readonly adancime: number; readonly dz: number; readonly pas: number; readonly retragere: number;
  readonly perechi: ReadonlyArray<{ readonly burghiu: number; readonly gaura: string }>;
};

const EPS_LOC = 0.01, EPS_D = 0.02, EPS_Z = 1e-9;

/** Prima încălcare, în cuvinte, sau null. */
export function judecaBanca(
  gauri: readonly GauraO[], burghie: readonly BurghiuO[], coborari: readonly CoborareO[], ramase: readonly string[],
): string | null {
  const gaura = new Map(gauri.map((g) => [g.id, g]));
  const burghiu = new Map(burghie.map((b) => [b.numar, b]));
  const vazute = new Map<string, number>();
  for (const [k, c] of coborari.entries()) {
    if (c.perechi.length === 0) return `coborârea ${k}: fără nicio pereche`;
    const bs = new Set<number>(), gs = new Set<string>();
    if (-c.adancime - c.dz < -EPS_Z) return `coborârea ${k}: scula din ax ar intra în material (capul la ${-c.adancime - c.dz})`;
    for (const p of c.perechi) {
      const g = gaura.get(p.gaura), b = burghiu.get(p.burghiu);
      if (!g) return `coborârea ${k}: gaura ${p.gaura} nu există`;
      if (!b) return `coborârea ${k}: burghiul ${p.burghiu} nu există`;
      if (bs.has(b.numar)) return `coborârea ${k}: burghiul ${b.numar} de două ori`;
      if (gs.has(g.id)) return `coborârea ${k}: gaura ${g.id} de două ori`;
      bs.add(b.numar);
      gs.add(g.id);
      if (Math.hypot(c.x + b.dx - g.x, c.y + b.dy - g.y) > EPS_LOC) return `coborârea ${k}: burghiul ${b.numar} nu cade în centrul găurii ${g.id}`;
      if (Math.abs(b.diametru - g.diametru) > EPS_D) return `coborârea ${k}: burghiul ${b.numar} (Ø${b.diametru}) pe gaura ${g.id} (Ø${g.diametru})`;
      if (Math.abs(b.dz - c.dz) > EPS_Z) return `coborârea ${k}: burghiul ${b.numar} are alt dz`;
      if (Math.abs(g.adancime - c.adancime) > EPS_Z || g.pas !== c.pas || g.retragere !== c.retragere) return `coborârea ${k}: gaura ${g.id} are altă adâncime, alt pas sau altă retragere`;
      vazute.set(g.id, (vazute.get(g.id) ?? 0) + 1);
    }
  }
  for (const g of gauri) {
    const n = vazute.get(g.id) ?? 0, ramasa = ramase.includes(g.id);
    if (n + (ramasa ? 1 : 0) !== 1) return `gaura ${g.id}: găurită de ${n} ori${ramasa ? ' și rămasă' : ''}`;
    // Rămasă doar dacă niciun burghiu n-o poate găuri singur, în siguranță.
    const poate = burghie.some((b) => Math.abs(b.diametru - g.diametru) <= EPS_D && -g.adancime - b.dz >= -EPS_Z);
    if (ramasa && poate) return `gaura ${g.id}: rămasă, deși un burghiu o poate găuri`;
  }
  return null;
}

// ── Programul băncii, citit din G-code (ADR 0309 §5, §6) ───────────────────────────────────────────────────────────────

export type BurghiuProgramO = BurghiuO & { readonly coboara: string; readonly ridica: string };
export type GauraProgramO = { readonly x: number; readonly y: number; readonly diametru: number; readonly adancime: number; readonly pas: number };

/**
 * Judecă textul unui program cu bancă (coordonatele programului = ale foii: XY0 în colțul stânga-jos, Z0 pe față, mm, G90),
 * scris doar din ADR, fără să știe cum a fost făcut:
 * - o schimbare a burghielor vine după `G4 P0` (planificatorul gol) sau după alt cod al băncii din același grup;
 * - un burghiu coboară doar cu vârful deasupra feței; cât burghiele sunt jos, capul nu se mișcă în XY și rămâne deasupra feței;
 * - după o coborâre, o pauză de cel puțin `pauza` înaintea primei mișcări care duce un vârf sub față;
 * - un vârf coborât intră sub față doar în centrul unei găuri (± 0,01), cu un burghiu de diametrul ei (± 0,02), niciodată cu o
 *   rapidă sub fundul de până atunci și niciodată cu mai mult decât pasul găurii peste fundul de până atunci;
 * - fiecare gaură ajunge exact la adâncimea ei (± 0,001); la sfârșit, toate burghiele sunt sus.
 * Prima încălcare, cu linia ei, sau null.
 */
export function judecaProgramBanca(
  text: string, burghie: readonly BurghiuProgramO[], gauri: readonly GauraProgramO[], pauza: number,
): string | null {
  const cod = new Map<string, { readonly b: BurghiuProgramO; readonly jos: boolean }>();
  for (const b of burghie) {
    cod.set(b.coboara, { b, jos: true });
    cod.set(b.ridica, { b, jos: false });
  }
  const jos = new Set<number>();
  const fund = gauri.map(() => 0);
  let x: number | undefined, y: number | undefined, z: number | undefined;
  let miscare: 0 | 1 = 0;
  let sincron = false;
  let asteptare = 0;
  let deAsteptat = false;
  const linii = text.split('\n');
  for (const [n, brut] of linii.entries()) {
    const nr = n + 1;
    const linie = brut.replace(/\([^)]*\)/g, '').trim();
    if (linie === '') continue;
    const c = cod.get(linie);
    if (c) {
      if (!sincron) return `linia ${nr}: „${linie}” fără G4 P0 înainte (mașina poate fi încă în mișcare)`;
      if (c.jos) {
        if (z === undefined || z + c.b.dz < -EPS_Z) return `linia ${nr}: burghiul ${c.b.numar} coboară cu vârful în material (z ${z})`;
        jos.add(c.b.numar);
        deAsteptat = true;
        asteptare = 0;
      } else {
        jos.delete(c.b.numar);
      }
      continue;
    }
    sincron = false;
    const cuvinte = [...linie.toUpperCase().matchAll(/([A-Z])\s*([-+]?(?:\d+\.?\d*|\.\d+))/g)].map((m) => [m[1]!, Number(m[2])] as const);
    let nx = x, ny = y, nz = z, g4: number | null = null, areAxe = false;
    for (const [l, v] of cuvinte) {
      if (l === 'G') {
        if (v === 0 || v === 1) miscare = v;
        else if (v === 4) g4 = -1;
        else if (v === 91 || v === 20) return `linia ${nr}: G${v} nu e citit de oracol`;
      } else if (l === 'X') { nx = v; areAxe = true; } else if (l === 'Y') { ny = v; areAxe = true; } else if (l === 'Z') { nz = v; areAxe = true; } else if (l === 'P' && g4 !== null) g4 = v;
    }
    if (g4 !== null) {
      if (g4 === 0) sincron = true;
      asteptare += Math.max(0, g4);
      continue;
    }
    if (!areAxe) continue;
    if (jos.size > 0 && (nx !== x || ny !== y)) return `linia ${nr}: capul se mută în XY cu burghiele jos`;
    if (jos.size > 0 && nz !== undefined && nz < -EPS_Z) return `linia ${nr}: capul coboară sub față cu burghiele jos (z ${nz})`;
    if (nz !== undefined && z !== undefined && x !== undefined && y !== undefined) {
      for (const numar of jos) {
        const b = burghie.find((u) => u.numar === numar)!;
        const t1 = nz + b.dz;
        if (t1 >= -EPS_Z) continue;
        if (deAsteptat && asteptare < pauza - 1e-9) return `linia ${nr}: burghiul ${numar} intră în material înainte de pauza pistonului (${asteptare} s)`;
        const bx = x + b.dx, by = y + b.dy;
        const k = gauri.findIndex((g) => Math.hypot(g.x - bx, g.y - by) <= EPS_LOC);
        if (k < 0) return `linia ${nr}: burghiul ${numar} intră în material la (${bx}, ${by}), unde nu e nicio gaură`;
        const g = gauri[k]!;
        if (Math.abs(g.diametru - b.diametru) > EPS_D) return `linia ${nr}: burghiul ${numar} (Ø${b.diametru}) în gaura Ø${g.diametru}`;
        const pana = fund[k]!;
        if (t1 < pana - 1e-6) {
          if (miscare === 0) return `linia ${nr}: rapidă sub fundul găurii (${t1} < ${pana})`;
          if (pana - t1 > g.pas + 1e-6) return `linia ${nr}: pasul ${pana - t1} trece de ${g.pas}`;
          fund[k] = t1;
        }
      }
    }
    if (nz !== undefined && z !== undefined && nz + Math.min(0, ...[...jos].map((n2) => burghie.find((u) => u.numar === n2)!.dz)) < -EPS_Z) deAsteptat = false;
    x = nx; y = ny; z = nz;
  }
  if (jos.size > 0) return `burghiele ${[...jos].join(', ')} rămân jos la sfârșit`;
  for (const [k, g] of gauri.entries()) {
    if (Math.abs(fund[k]! + g.adancime) > 1e-3) return `gaura (${g.x}, ${g.y}): fundul la ${fund[k]}, nu la −${g.adancime}`;
  }
  return null;
}
