/**
 * Zona unei finisări sau degroșări a reliefului sau modelului, din document (câmpul `zona`, ADR 0350, „Forma în document
 * (20.1↑f-3)”), în forma lucrării (`ZonaCam`, `zonaRelief.ts`): inelele în lume, lărgirea și regula marginii. Și nivelul din
 * jur, pus în câmpul lucrării pe celulele goale. Pur.
 */
import type { FinisareFoaie } from '../model/finisare.ts';
import { aplica } from '../geom/matrice.ts';
import { conturDeTaiat } from './contur.ts';
import { poligon } from './partiUrechi.ts';
import { inelePeCelule, type ZonaCam } from './zonaRelief.ts';
import type { ReliefCam } from './reliefFinisare.ts';

/** Toleranța aplatizării arcelor zonei `vectori` (mm), ca a proiectului. */
const TOLERANTA_ZONA = 0.001;

/** O grilă a operației, cu silueta ei (1 = celulă goală), ca din `reliefElement`. */
export type GrilaZona = { readonly r: ReliefCam & { readonly z: Float64Array }; readonly gol: Uint8Array };

export type ZonaOperatie = { readonly ok: true; readonly zona: ZonaCam | undefined } | { readonly ok: false; readonly motiv: string };

/** Inelele siluetei grilei, în lume (marginile celulelor pline, ca poligoane închise). */
function silueta(g: GrilaZona): Float64Array[] {
  const { nx, ny, celula, m } = g.r;
  const inele = inelePeCelule((i, j) => g.gol[j * nx + i] === 0, nx, ny, celula);
  for (const inel of inele) {
    for (let k = 0; k < inel.length; k += 2) {
      const lx = inel[k]!, ly = inel[k + 1]!;
      inel[k] = m.a * lx + m.c * ly + m.e;
      inel[k + 1] = m.b * lx + m.d * ly + m.f;
    }
  }
  return inele;
}

/**
 * Zona operației `f` (lipsă: toată, `zona` nedefinită), cu grilele ei, în ordinea reliefurilor operației. Refuzul spune de ce
 * (un nod al zonei care nu e un contur închis al piesei, o siluetă pe mai multe elemente).
 */
export function zonaOperatiei(f: FinisareFoaie, grile: readonly GrilaZona[]): ZonaOperatie {
  const z = f.operatie.zona;
  if (z === undefined) return { ok: true, zona: undefined };
  const unde = `${f.piesa}/${f.operatie.id}`;
  const margine = z.margine ?? 'inauntru';
  if (z.fel === 'dreptunghi') {
    const { x, y, w, h } = z as { x: number; y: number; w: number; h: number };
    const u = ((z.unghi ?? 0) * Math.PI) / 180, cu = Math.cos(u), su = Math.sin(u);
    // Colțul (x, y), laturile w și h rotite cu unghiul în jurul colțului, în sistemul piesei; apoi în lume.
    const local: ReadonlyArray<readonly [number, number]> = [[0, 0], [w, 0], [w, h], [0, h]];
    const inel = new Float64Array(8);
    local.forEach(([lx, ly], k) => {
      const p = aplica(f.matricePiesa, { x: x + cu * lx - su * ly, y: y + su * lx + cu * ly });
      inel[2 * k] = p.x; inel[2 * k + 1] = p.y;
    });
    return { ok: true, zona: { inele: [inel], d: 0, margine } };
  }
  if (z.fel === 'vectori') {
    const inele: Float64Array[] = [];
    for (const n of z.noduri ?? []) {
      const e = f.vectoriZona.find((v) => v.nod === n);
      if (!e) return { ok: false, motiv: `${unde}: nodul ${n} al zonei nu e în piesă` };
      const c = conturDeTaiat(e);
      if (!c.ok) return { ok: false, motiv: `${unde}: nodul ${n} al zonei nu e un contur (${c.motiv})` };
      if (!c.contur.inchis) return { ok: false, motiv: `${unde}: nodul ${n} al zonei e o cale deschisă: zona cere contururi închise` };
      inele.push(poligon(c.contur, TOLERANTA_ZONA));
    }
    return { ok: true, zona: { inele, d: 0, margine } };
  }
  // `contur`: silueta, pe o operație cu un singur element (două siluete citite par-impar s-ar anula).
  if (grile.length !== 1) {
    return { ok: false, motiv: `${unde}: zona „în jurul modelului” cere un singur model sau relief pe operație (are ${grile.length})` };
  }
  return { ok: true, zona: { inele: silueta(grile[0]!), d: z.distanta ?? 0, margine } };
}

/**
 * Nivelul din jur (ADR 0350, v43): celulele goale ale grilei primesc în câmpul lucrării `−nivel` (`inJur: 'nivel'`) sau fața
 * plăcii (`'fata'`); fără `inJur`, câmpul rămâne cum e. Schimbă grila pe loc.
 */
export function cuNivelulDinJur(g: GrilaZona, inJur: 'nivel' | 'fata' | undefined, nivel: number | undefined): void {
  if (inJur === undefined) return;
  const v = inJur === 'fata' ? 0 : -(nivel ?? 0);
  for (let k = 0; k < g.gol.length; k++) if (g.gol[k] === 1) g.r.z[k] = v;
}
