import { arieCuSemn, type Contur, type Punct } from '../geom/contur.ts';
import { cutieContur, largita, type Cutie } from '../geom/cutie.ts';
import { apropiereContururi, distantaCutii, type Apropiere } from '../geom/apropiere.ts';
import { inRegiune } from '../geom/distanta.ts';
import { TOLERANTA_PROIECT } from '../geom/toleranta.ts';
import { conturDeTaiat } from './contur.ts';
import type { Taietura } from '../model/lume.ts';

/**
 * Regiunea păstrată (ADR 0026): materialul care trebuie să rămână, din tăieturile foii și din laturile declarate.
 * - Inelele: elementele cu o operație `exterior` (piesă, se păstrează dinăuntru) sau `interior` (gol, dinăuntru e deșeu).
 * - K: un punct e păstrat dacă cel mai mic inel care îl conține e piesă.
 * - Partea proprie S(C): piesa își păstrează interiorul, golul exteriorul, doar pentru propriile tăieturi.
 * - Invarianta 2: discul sculei nu intră în K ∪ S(C), cu toleranța EPS_REGIUNE.
 * Totul se măsoară exact, pe linii și arce: distanța segment–segment, includerea cu `evenodd`. Inelul unei căi e conturul
 * ei de tăiat, cu cubicele ca biarce (ADR 0034 §6): același pe care îl taie freza.
 */

/** Rotunjirea postului la 3 zecimale, plus toleranța offsetului (0,002 mm): ADR 0026 §6. */
export const EPS_REGIUNE = 0.005;
/** Sub atât, două inele se ating (aceeași toleranță ca la offset). */
export const EPS_ATINGERE_INELE = 1e-6;
/** Începutul oricărui refuz al regiunii păstrate, ca testele să-l poată recunoaște (ADR 0026 §8). */
export const PREFIX_REGIUNE = 'regiunea păstrată:';

/**
 * Peretele unei tăieturi pe o parte (ADR 0037 §10): calea deschisă, în lume (conturul ei de tăiat), a cărei muchie e
 * promisă. Niciun disc de freză nu vine mai aproape de R − ε de el, nici al tăieturii lui (care stă la exact R).
 */
export type Perete = { readonly idLume: string; readonly contur: Contur; readonly cutie: Cutie };

export function perete(idLume: string, contur: Contur): Perete {
  return { idLume, contur, cutie: cutieContur(contur) };
}

export type Rol = 'piesa' | 'gol';

export type Inel = {
  readonly idLume: string;
  readonly rol: Rol;
  readonly contur: Contur;
  readonly cutie: Cutie;
  readonly arie: number;
  /** Indicele celui mai mic inel care îl conține, sau null. */
  readonly parinte: number | null;
};

export type Regiune = { readonly inele: readonly Inel[] };

const fmt = (x: number, z = 1): string => x.toFixed(z);

/**
 * Inelele foii, cu includerea lor, sau refuzul (o latură dublă, două inele care se ating, biarcele unei căi). `contururi`:
 * conturul de tăiat al fiecărui element, după id-ul în lume, dacă lucrarea l-a calculat deja; altfel, se calculează aici.
 */
export function regiunePastrata(taieturi: readonly Taietura[], contururi?: ReadonlyMap<string, Contur>):
  { readonly ok: true; readonly regiune: Regiune } | { readonly ok: false; readonly motiv: string } {
  const laturi = new Map<string, { exterior: boolean; interior: boolean; t: Taietura }>();
  for (const t of taieturi) {
    // Inelele vin doar din exterior / interior: pe linie nu păstrează nimic (ADR 0026 §6), iar o cale deschisă tăiată pe o
    // parte nu e inel (ADR 0037 §10: K nu se schimbă). Nici buzunarul (ADR 0069 §4): scoate material doar până la adâncimea
    // lui, deci nu desparte nimic de foaie. Nici găurirea (ADR 0087 §5): scoate material doar din cercul ei. Nici V-carve-ul
    // (ADR 0090): sapă doar înăuntrul regiunii lui.
    if (t.tip === 'buzunar' || t.tip === 'gaurire' || t.tip === 'vcarve' || t.tip === 'tesire' || t.tip === 'textura' || (t.latura !== 'exterior' && t.latura !== 'interior')) continue;
    const x = laturi.get(t.idLume) ?? { exterior: false, interior: false, t };
    x[t.latura] = true;
    laturi.set(t.idLume, x);
  }
  // `dinBiarce`: inelul unei căi cu cubice stă la cel mult TOLERANTA_PROIECT de desen (ADR 0033 §3), deci două desene care
  // se ating pot ieși, ca biarce, la până la o toleranță pe inel distanță (recenzia 2.7b: 71 din 160 de contacte scăpau).
  const brute: Array<Omit<Inel, 'parinte'> & { readonly dinBiarce: boolean }> = [];
  for (const [idLume, x] of laturi) {
    if (x.exterior && x.interior) {
      return { ok: false, motiv: `${PREFIX_REGIUNE} ${idLume} are operații și pe exterior, și pe interior: nu se știe ce parte se păstrează` };
    }
    let contur = contururi?.get(idLume);
    if (!contur) {
      const r = conturDeTaiat(x.t);
      if (!r.ok) return { ok: false, motiv: `${idLume}: ${r.motiv}` };
      contur = r.contur;
    }
    const dinBiarce = x.t.forma.tip === 'cale' && x.t.forma.varfuri.some((v) => v.s.tip === 'C');
    brute.push({ idLume, rol: x.exterior ? 'piesa' : 'gol', contur, cutie: cutieContur(contur), arie: Math.abs(arieCuSemn(contur)), dinBiarce });
  }
  for (let i = 0; i < brute.length; i++) {
    for (let j = i + 1; j < brute.length; j++) {
      const a = brute[i], b = brute[j];
      if (!a || !b) continue;
      const biarce = Number(a.dinBiarce) + Number(b.dinBiarce);
      const prag = EPS_ATINGERE_INELE + TOLERANTA_PROIECT * biarce;
      if (distantaCutii(a.cutie, b.cutie) >= prag) continue;
      const d = apropiereContururi(a.contur, b.contur, prag);
      if (d.distanta < prag) {
        const banda = biarce > 0 ? ` (sau stau la mai puțin de ${(prag).toFixed(3)} mm, abaterea biarcelor)` : '';
        return {
          ok: false,
          motiv: `${PREFIX_REGIUNE} ${a.idLume} și ${b.idLume} se ating sau se intersectează${banda} (lângă X ${fmt(d.p.x)}, Y ${fmt(d.p.y)}): nu se știe ce material rămâne între ele`,
        };
      }
    }
  }
  // Părintele: cel mai mic inel (după arie) care conține un punct al inelului. Inelele nu se ating, deci un punct ajunge.
  const inele: Inel[] = brute.map((x, i) => {
    let parinte: number | null = null;
    const p = x.contur.varfuri[0]?.p;
    for (let j = 0; j < brute.length; j++) {
      const y = brute[j];
      if (j === i || !y || !p || y.arie <= x.arie || !cuprinde(y.cutie, x.cutie) || !inRegiune(p, [y.contur])) continue;
      const curent = parinte === null ? undefined : brute[parinte];
      if (!curent || y.arie < curent.arie) parinte = j;
    }
    return { ...x, parinte };
  });
  return { ok: true, regiune: { inele } };
}

const cuprinde = (a: Cutie, b: Cutie): boolean => a.minX <= b.minX && a.minY <= b.minY && a.maxX >= b.maxX && a.maxY >= b.maxY;

/** Cel mai mic inel care conține punctul (care nu stă pe niciun inel), sau null. */
function celMaiMicInel(r: Regiune, p: Punct): number | null {
  let cel: number | null = null;
  r.inele.forEach((x, i) => {
    if (p.x < x.cutie.minX || p.x > x.cutie.maxX || p.y < x.cutie.minY || p.y > x.cutie.maxY) return;
    if (!inRegiune(p, [x.contur])) return;
    const c = cel === null ? undefined : r.inele[cel];
    if (!c || x.arie < c.arie) cel = i;
  });
  return cel;
}

/** Punctul e în regiunea păstrată K? */
export function inK(r: Regiune, p: Punct): boolean {
  const i = celMaiMicInel(r, p);
  return i !== null && r.inele[i]?.rol === 'piesa';
}

/** Inelul e o margine a lui K: de o parte e păstrat, de cealaltă nu. */
function margineK(r: Regiune, x: Inel): boolean {
  const inauntru = x.rol === 'piesa';
  const afara = x.parinte !== null && r.inele[x.parinte]?.rol === 'piesa';
  return inauntru !== afara;
}

/** A cui e materialul păstrat de lângă inelul x: al lui, dacă e piesă; altfel al piesei din jurul golului. */
function stapan(r: Regiune, x: Inel): string {
  if (x.rol === 'piesa' || x.parinte === null) return x.idLume;
  return r.inele[x.parinte]?.idLume ?? x.idLume;
}

/**
 * Invarianta 2 pe traseele unei tăieturi (contururile centrului sculei, la orice trecere): null, sau motivul. Pentru o
 * tăietură `pe-linie` nu se judecă nimic (ADR 0026 §6).
 * Traseul e în afara lui K ∪ S(C) dacă un punct al lui e afară și niciun punct nu vine mai aproape de R − ε de marginea
 * lui K ∪ S(C), care e făcută din marginile lui K și din C. Pereții tăieturilor pe o parte (ADR 0037 §10) se adaugă la
 * margini: pe exterior / interior și pe o parte. Pe o parte (stânga / dreapta), K se judecă la fel, fără partea proprie:
 * calea nu e inel; partea față de propriul perete o verifică offsetul deschis (§5).
 */
export function verificaTaietura(
  r: Regiune, idLume: string, latura: Taietura['latura'], trasee: readonly Contur[], raza: number, pereti: readonly Perete[] = [],
): string | null {
  if (latura === 'pe-linie') return null;
  if (latura === 'stanga' || latura === 'dreapta') {
    const margini = r.inele.filter((x) => margineK(r, x));
    for (const traseu of trasee) {
      const p0 = traseu.varfuri[0]?.p;
      if (!p0) continue;
      if (inK(r, p0)) return `${PREFIX_REGIUNE} tăietura lui ${idLume} stă în piesa ${piesaCare(r, p0)} (lângă X ${fmt(p0.x)}, Y ${fmt(p0.y)})`;
      const cea = margineAtinsa(traseu, margini, raza);
      if (cea) return `${PREFIX_REGIUNE} tăietura lui ${idLume} intră în piesa ${stapan(r, cea.d)} cu ${catIntra(cea.a, raza)} (lângă X ${fmt(cea.a.q.x)}, Y ${fmt(cea.a.q.y)})`;
      const p = pereteAtins(traseu, pereti, raza);
      if (p) return motivPerete(idLume, p, raza);
    }
    return null;
  }
  const c = r.inele.find((x) => x.idLume === idLume);
  if (!c) {
    // Un element care nu e inel n-are parte proprie; pereții se judecă totuși.
    for (const traseu of trasee) {
      const p = pereteAtins(traseu, pereti, raza);
      if (p) return motivPerete(idLume, p, raza);
    }
    return null;
  }
  const inS = (p: Punct): boolean => (c.rol === 'piesa' ? inRegiune(p, [c.contur]) : !inRegiune(p, [c.contur]));
  const margini = r.inele.filter((x) => x === c || margineK(r, x));
  for (const traseu of trasee) {
    const p0 = traseu.varfuri[0]?.p;
    if (!p0) continue;
    if (inS(p0)) {
      return `${PREFIX_REGIUNE} tăietura lui ${idLume} trece pe partea păstrată a propriului contur (lângă X ${fmt(p0.x)}, Y ${fmt(p0.y)})`;
    }
    if (inK(r, p0)) return `${PREFIX_REGIUNE} tăietura lui ${idLume} stă în piesa ${piesaCare(r, p0)} (lângă X ${fmt(p0.x)}, Y ${fmt(p0.y)})`;
    const cea = margineAtinsa(traseu, margini, raza);
    if (cea) {
      const { d, a } = cea;
      const cui = d === c ? `propria parte păstrată a lui ${idLume}` : `piesa ${stapan(r, d)}`;
      return `${PREFIX_REGIUNE} tăietura lui ${idLume} intră în ${cui} cu ${catIntra(a, raza)} (lângă X ${fmt(a.q.x)}, Y ${fmt(a.q.y)})`;
    }
    const p = pereteAtins(traseu, pereti, raza);
    if (p) return motivPerete(idLume, p, raza);
  }
  return null;
}

/**
 * Banda pernei ridicate (ADR 0306 §4, felia 16.B↑e-4): operația scoate material și în afara desenului, până la marginea benzii,
 * la adâncimea pernei. Ca la buzunar, ce rămâne de jur împrejur nu se desparte de foaie (nu e inel), dar discul frezei nu intră
 * în altă piesă: un punct atins de bandă e voie dacă nu e în K, sau dacă e în piesa în care stă perna (`interior`, un punct strict
 * înăuntrul desenului ei). Regiunile se schimbă doar peste un inel, deci se judecă: primul punct al fiecărei bucle (în ce
 * regiune începe) și marginile care despart o regiune voie de una oprită (discul nu vine la mai puțin de R − ε de ele). Buclele
 * benzii sunt centrele frezei la δ < 0, la cel mult pasul lateral (≤ R) una de alta: discurile lor acoperă toată banda.
 * Pereții tăieturilor pe o parte (ADR 0037 §10) se judecă la fel ca la orice traseu. Aceeași judecată pentru textura cu
 * „Centrul pe desen” (ADR 0307 §3): trasee = contururile desenului, raza = raza tăieturii la d_max; `ce` numește tăietura.
 */
export function verificaBanda(
  r: Regiune, idLume: string, interior: Punct | null, trasee: readonly Contur[], raza: number, pereti: readonly Perete[] = [],
  ce = 'banda pernei',
): string | null {
  const iProprie = interior === null ? null : celMaiMicInel(r, interior);
  const proprie = iProprie !== null && r.inele[iProprie]?.rol === 'piesa' ? iProprie : null;
  // Regiunea „cel mai mic inel i” (null = foaia liberă): voie dacă nu e piesă, sau dacă e piesa pernei.
  const voie = (i: number | null): boolean => i === null || r.inele[i]?.rol !== 'piesa' || i === proprie;
  const oprite = r.inele.filter((x, i) => !(voie(i) && voie(x.parinte)));
  // Pe toate buclele: cea mai adâncă intrare (prima găsită ar spune mai puțin decât intră banda).
  let cea: { readonly d: Inel; readonly a: Apropiere } | null = null;
  let perete: { readonly p: Perete; readonly a: Apropiere } | null = null;
  for (const traseu of trasee) {
    const p0 = traseu.varfuri[0]?.p;
    if (!p0) continue;
    const i0 = celMaiMicInel(r, p0);
    if (!voie(i0)) return `${PREFIX_REGIUNE} ${ce} lui ${idLume} stă în piesa ${piesaCare(r, p0)} (lângă X ${fmt(p0.x)}, Y ${fmt(p0.y)})`;
    const m = margineAtinsa(traseu, oprite, raza);
    if (m && (!cea || m.a.distanta < cea.a.distanta)) cea = m;
    const p = pereteAtins(traseu, pereti, raza);
    if (p && (!perete || p.a.distanta < perete.a.distanta)) perete = p;
  }
  if (cea) {
    const { d, a } = cea;
    const i = r.inele.indexOf(d);
    // Oprită e partea dinăuntru (o altă piesă) sau, dacă aceea e voie, partea dinafară (piesa din jurul inelului).
    const cui = !voie(i) || d.parinte === null ? d.idLume : (r.inele[d.parinte]?.idLume ?? d.idLume);
    return `${PREFIX_REGIUNE} ${ce} lui ${idLume} intră în piesa ${cui} cu ${catIntra(a, raza)} (lângă X ${fmt(a.q.x)}, Y ${fmt(a.q.y)})`;
  }
  return perete ? motivPerete(idLume, perete, raza) : null;
}

/** Cel mai apropiat perete de traseu, dacă discul de rază R purtat pe el vine mai aproape de R − ε, altfel null. */
function pereteAtins(traseu: Contur, pereti: readonly Perete[], raza: number): { readonly p: Perete; readonly a: Apropiere } | null {
  if (pereti.length === 0) return null;
  const prag = Math.max(raza - EPS_REGIUNE, EPS_ATINGERE_INELE);
  const cutie = largita(cutieContur(traseu), raza);
  let cel: { readonly p: Perete; readonly a: Apropiere } | null = null;
  for (const p of pereti) {
    if (!seAtingCutiile(cutie, p.cutie)) continue;
    const a = apropiereContururi(traseu, p.contur, prag);
    if (!cel || a.distanta < cel.a.distanta) cel = { p, a };
  }
  return cel && cel.a.distanta < prag ? cel : null;
}

function motivPerete(idLume: string, x: { readonly p: Perete; readonly a: Apropiere }, raza: number): string {
  const al = x.p.idLume === idLume ? 'propriul perete' : `peretele lui ${x.p.idLume}`;
  return `${PREFIX_REGIUNE} tăietura lui ${idLume} atinge ${al} cu ${catIntra(x.a, raza)} (lângă X ${fmt(x.a.q.x)}, Y ${fmt(x.a.q.y)}): muchia lui se promite exactă`;
}

/** Piesa în care stă un punct din K: cel mai mic inel care îl conține. */
function piesaCare(r: Regiune, p: Punct): string {
  const i = celMaiMicInel(r, p);
  return i === null ? '?' : (r.inele[i]?.idLume ?? '?');
}

/** Cât intră discul: un traseu care trece marginea (distanța 0) intră cel puțin cu R; cât, exact, ar cere adâncimea traversării. */
function catIntra(a: Apropiere, raza: number): string {
  return a.distanta < EPS_ATINGERE_INELE ? `cel puțin ${fmt(raza, 3)} mm` : `${fmt(raza - a.distanta, 3)} mm`;
}

/**
 * Cea mai apropiată margine de traseu, dacă discul de rază R purtat pe el intră în ea (distanța sub R − ε), altfel null.
 * Cutia traseului lărgită cu R: un inel a cărui cutie n-o atinge stă la mai mult de R de traseu. Se măsoară toate
 * marginile apropiate și se spune cea mai apropiată: ea dă cât intră discul cu adevărat (ADR 0026 §8). Apartenența se
 * probează doar în primul vârf, deci o traversare (distanța 0) trebuie să fie încălcare și la R = ε (freza Ø0,01), unde
 * R − ε = 0: pragul nu coboară sub atingere.
 */
function margineAtinsa(traseu: Contur, margini: readonly Inel[], raza: number): { readonly d: Inel; readonly a: Apropiere } | null {
  const prag = Math.max(raza - EPS_REGIUNE, EPS_ATINGERE_INELE);
  const cutie = largita(cutieContur(traseu), raza);
  let cea: { readonly d: Inel; readonly a: Apropiere } | null = null;
  for (const d of margini) {
    if (!seAtingCutiile(cutie, d.cutie)) continue;
    const a = apropiereContururi(traseu, d.contur, prag);
    if (!cea || a.distanta < cea.a.distanta) cea = { d, a };
  }
  return cea && cea.a.distanta < prag ? cea : null;
}

/**
 * Discul frezei purtat pe un traseu (o cale deschisă tăiată pe linie, ADR 0037 §8, §10) intră în K: primul punct stă în
 * K, sau traseul trece la mai puțin de R − ε de o margine a lui K. Întoarce piesa, cât intră și locul, ca text, sau null.
 * Pe linie, partea proprie nu există: se judecă doar K.
 */
export function discInK(r: Regiune, traseu: Contur, raza: number): { readonly piesa: string; readonly unde: string } | null {
  const p0 = traseu.varfuri[0]?.p;
  if (!p0) return null;
  if (inK(r, p0)) return { piesa: piesaCare(r, p0), unde: `lângă X ${fmt(p0.x)}, Y ${fmt(p0.y)}` };
  const cea = margineAtinsa(traseu, r.inele.filter((x) => margineK(r, x)), raza);
  if (!cea) return null;
  return { piesa: stapan(r, cea.d), unde: `cu ${catIntra(cea.a, raza)}, lângă X ${fmt(cea.a.q.x)}, Y ${fmt(cea.a.q.y)}` };
}

const seAtingCutiile = (a: Cutie, b: Cutie): boolean => a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;
