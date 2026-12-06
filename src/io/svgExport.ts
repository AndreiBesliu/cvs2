/**
 * Scriitorul SVG al exportului 2D (ADR 0088): foaia în mm (`width` / `height` în mm, `viewBox` de aceeași mărime, deci
 * o unitate = 1 mm), cu axa Y întoarsă (SVG-ul are Y în jos, foaia în sus): y′ = înălțimea − y. Un strat = un grup
 * Inkscape (`inkscape:groupmode="layer"`), doar pentru straturile folosite. Fiecare entitate e exactă: cercul e
 * `<circle>`, arcul e `A` cu raza lui, cubica e `C`. Sensul arcului: după întoarcerea axei, un arc trigonometric al foii
 * (bulge > 0) se vede tot trigonometric, adică în sensul unghiurilor negative ale SVG-ului, deci steagul `sweep` e 0.
 * Cotele (ADR 0330 §7) au grupul lor, cu numele, culoarea și grosimea din setări; capetele pline sunt căi umplute, iar
 * punctele, discuri (calea cu lățimea lor). Cifrele scrise ca text (felia 10.4↑c-2) sunt `<text>` cu Helvetica (sau, fără ea,
 * fontul fără serife al programului), centrate pe mijlocul bazei, cât majuscula / 0,718, rotite în jurul acelui punct.
 */
import type { Cutie } from '../geom/cutie.ts';
import { marimeHelvetica } from './helvetica.ts';
import { peGrupeUmplere, straturiScrise, type Entitate, type Strat, type StratLaser, type VectoriFoaie } from './vectori.ts';

/**
 * Culoarea fiecărui strat (aceeași familie ca în DXF: exteriorul roșu, interiorul albastru…). Straturile laserului (ADR 0390
 * §3) au culorile pure ale primelor straturi din paleta LightBurn și ale convenției laserelor: tăierea roșie, marcarea
 * albastră, gravarea neagră.
 */
export const CULORI_SVG: Readonly<Record<Strat, string>> = {
  EXTERIOR: '#d62728', INTERIOR: '#1f77b4', PE_LINIE: '#2ca02c', PE_O_PARTE: '#ff7f0e', BUZUNAR: '#9467bd', GAURIRE: '#17becf',
  FARA_OPERATIE: '#000000', FOAIE: '#7f7f7f', COTE: '#006d8f', GRAVARE: '#000000', MARCARE: '#0000ff', TAIERE: '#ff0000',
};

/** Straturile laserului: fiecare formă își poartă și ea culoarea, pentru un program care nu moștenește stilul grupului. */
const LASER: ReadonlySet<Strat> = new Set(['GRAVARE', 'MARCARE', 'TAIERE']);

/** Un număr cu cel mult 6 zecimale (1 nm), fără zerourile de la coadă și fără „-0”. */
export function nr(x: number): string {
  const s = x.toFixed(6).replace(/\.?0+$/, '');
  return s === '-0' ? '0' : s;
}

/** Textul unui element SVG: `&`, `<`, `>` și orice semn din afara ASCII ca referință numerică (fișierul rămâne ASCII). */
const textXml = (t: string): string => [...t].map((c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c.codePointAt(0)! > 126 ? `&#${c.codePointAt(0)};` : c)).join('');

/** Cifra ca `<text>`: baza în (x, înălțimea − y), centrată, rotită cu −unghi (Y-ul SVG-ului e în jos). */
function text(e: Extract<Entitate, { fel: 'text' }>, H: number, culoare: string): string {
  const x = nr(e.p.x), y = nr(H - e.p.y);
  const rot = e.unghi === 0 ? '' : ` transform="rotate(${nr(-e.unghi)} ${x} ${y})"`;
  return `<text x="${x}" y="${y}" font-family="Helvetica, Arial, sans-serif" font-size="${nr(marimeHelvetica(e.inaltime))}" text-anchor="middle" fill="${culoare}" stroke="none"${rot}>${textXml(e.text)}</text>`;
}

function cale(e: Extract<Entitate, { fel: 'polilinie' | 'spline' | 'plin' }>, H: number): string {
  const y = (v: number): number => H - v;
  if (e.fel === 'plin') return `${e.puncte.map((p, k) => `${k === 0 ? 'M' : 'L'}${nr(p.x)} ${nr(y(p.y))}`).join('')}Z`;
  if (e.fel === 'spline') {
    const p = e.puncte;
    const d = [`M${nr(p[0]!.x)} ${nr(y(p[0]!.y))}`];
    for (let k = 1; k + 2 < p.length; k += 3) {
      d.push(`C${nr(p[k]!.x)} ${nr(y(p[k]!.y))} ${nr(p[k + 1]!.x)} ${nr(y(p[k + 1]!.y))} ${nr(p[k + 2]!.x)} ${nr(y(p[k + 2]!.y))}`);
    }
    return d.join('');
  }
  const v = e.varfuri;
  const d = [`M${nr(v[0]!.x)} ${nr(y(v[0]!.y))}`];
  const n = e.inchis ? v.length : v.length - 1;
  for (let i = 0; i < n; i++) {
    const a = v[i]!, b = v[(i + 1) % v.length]!;
    if (a.bulge === 0) {
      d.push(`L${nr(b.x)} ${nr(y(b.y))}`);
    } else {
      const teta = 4 * Math.atan(Math.abs(a.bulge));
      const raza = Math.hypot(b.x - a.x, b.y - a.y) / (2 * Math.sin(teta / 2));
      d.push(`A${nr(raza)} ${nr(raza)} 0 ${teta > Math.PI ? 1 : 0} ${a.bulge > 0 ? 0 : 1} ${nr(b.x)} ${nr(y(b.y))}`);
    }
  }
  if (e.inchis) d.push('Z');
  return d.join('');
}

type Bucata = Extract<Entitate, { fel: 'cerc' | 'polilinie' | 'spline' }>;
const capete = (e: Bucata): readonly [{ x: number; y: number }, { x: number; y: number }] | null =>
  e.fel === 'cerc' || (e.fel === 'polilinie' && e.inchis) ? null
    : e.fel === 'spline' ? [e.puncte[0]!, e.puncte[e.puncte.length - 1]!] : [e.varfuri[0]!, e.varfuri[e.varfuri.length - 1]!];
const acelasiPunct = (a: { x: number; y: number }, b: { x: number; y: number }): boolean => a.x === b.x && a.y === b.y;

/**
 * Bucățile gravării, legate înapoi în contururi (ADR 0391 §5): un contur amestecat iese în bucăți deschise, una după alta, ale
 * aceluiași element, cu capetele lipite (`bucatiContur`), deci bucățile la rând ale unui element care se leagă cap la cap fac o
 * sub-cale; e închisă când ultimul capăt e primul. Cercul și polilinia închisă sunt sub-căi închise singure: n-au capete, deci
 * bucata de după începe oricum o sub-cale nouă.
 */
export function subcai(din: readonly Entitate[]): { readonly inchise: Bucata[][]; readonly deschise: Bucata[][] } {
  const inchise: Bucata[][] = [], deschise: Bucata[][] = [];
  let g: Bucata[] = [];
  const gata = (): void => {
    if (g.length === 0) return;
    const a = capete(g[0]!), b = capete(g[g.length - 1]!);
    (a === null || (b !== null && acelasiPunct(b[1], a[0])) ? inchise : deschise).push(g);
    g = [];
  };
  for (const e of din) {
    if (e.fel !== 'cerc' && e.fel !== 'polilinie' && e.fel !== 'spline') continue;
    const c = capete(e), ultim = g[g.length - 1];
    const ultimCapete = ultim ? capete(ultim) : null;
    if (c === null || !ultim || ultim.element !== e.element || ultimCapete === null || !acelasiPunct(ultimCapete[1], c[0])) gata();
    g.push(e);
  }
  gata();
  return { inchise, deschise };
}

/** O sub-cale SVG din bucățile ei: prima cu „M”, celelalte fără (încep unde s-a oprit cea dinainte); închisă, cu „Z”. */
function subcaleSvg(g: readonly Bucata[], H: number): string {
  const d = g.map((e, k) => {
    if (e.fel === 'cerc') {
      const x = e.centru.x, y = H - e.centru.y, r = nr(e.raza);
      return `M${nr(x + e.raza)} ${nr(y)}A${r} ${r} 0 1 0 ${nr(x - e.raza)} ${nr(y)}A${r} ${r} 0 1 0 ${nr(x + e.raza)} ${nr(y)}Z`;
    }
    const c = cale(e, H);
    return k === 0 ? c : c.replace(/^M[^A-Za-z]*/, '');
  }).join('');
  const prim = capete(g[0]!), ultim = capete(g[g.length - 1]!);
  return prim !== null && ultim !== null && acelasiPunct(ultim[1], prim[0]) && !d.endsWith('Z') ? `${d}Z` : d;
}

/**
 * `grosime`: grosimea liniilor, în mm; implicit 0,1 (fișierul exportat). Previzualizarea mică a raportului foilor (ADR 0210
 * §6) le cere mai groase, cât să se vadă. `pagina`: cutia paginii, în coordonatele foii; implicit, foaia (fișierul exportat
 * are mărimea ei). Desenul raportului cu cotele o lărgește cât ies cotele din foaie (felia 10.4↑d-3).
 */
export function scrieSvg(v: VectoriFoaie, grosime = 0.1, pagina?: Cutie): string {
  const H = v.inaltime;
  const [x0, y0, w, h] = pagina ? [pagina.minX, H - pagina.maxY, pagina.maxX - pagina.minX, pagina.maxY - pagina.minY] : [0, 0, v.latime, H];
  const linii = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${nr(w)}mm" height="${nr(h)}mm" viewBox="${nr(x0)} ${nr(y0)} ${nr(w)} ${nr(h)}">`,
  ];
  for (const { strat: s, felie, entitati: din } of straturiScrise(v)) {
    const cote = s === 'COTE' ? v.stratCote : undefined;
    // Straturile laserului, cu stilul profilului programului (ADR 0391 §4): numele, culoarea, grosimea. O felie pe Z (ADR 0390
    // §5) are numele și culoarea ei și se gravează ca stratul GRAVARE.
    const stil = LASER.has(s) ? v.stilLaser : undefined;
    const sl = s as StratLaser, fz = felie !== undefined ? v.felii?.[felie - 1] : undefined;
    const nume = fz?.nume ?? cote?.nume ?? (stil ? stil.nume[sl] : s);
    const culoare = fz?.culoare ?? cote?.culoare ?? (stil ? stil.culori[sl] : CULORI_SVG[s]);
    linii.push(`<g id="${nume}" inkscape:groupmode="layer" inkscape:label="${nume}" fill="none" stroke="${culoare}" stroke-width="${nr(cote?.grosime ?? stil?.grosime ?? grosime)}">`);
    const pe = LASER.has(s) ? ` stroke="${culoare}"` : '';
    if (s === 'GRAVARE' && stil?.gravareUmpluta) {
      // Gravarea umplută (ADR 0391 §5): contururile închise ale fiecărei operații (cu insulele ei) într-o cale par-impar, fără
      // linie; două operații suprapuse nu se anulează. O cale deschisă rămâne linie.
      for (const grupa of peGrupeUmplere(v, din)) {
        const { inchise, deschise } = subcai(grupa);
        if (inchise.length > 0) {
          linii.push(`<path d="${inchise.map((g) => subcaleSvg(g, H)).join('')}" fill="${culoare}" fill-rule="evenodd" stroke="none"/>`);
        }
        for (const g of deschise) linii.push(`<path d="${subcaleSvg(g, H)}"${pe}/>`);
      }
      linii.push('</g>');
      continue;
    }
    for (const e of din) {
      linii.push(e.fel === 'cerc'
        ? `<circle cx="${nr(e.centru.x)}" cy="${nr(H - e.centru.y)}" r="${nr(e.raza)}"${pe}/>`
        : e.fel === 'text' ? text(e, H, culoare)
        : e.fel === 'plin' ? `<path d="${cale(e, H)}" fill="${culoare}" stroke="none"/>`
          : e.fel === 'polilinie' && e.latime ? `<path d="${cale(e, H)}" stroke-width="${nr(e.latime)}"/>`
            : `<path d="${cale(e, H)}"${pe}/>`);
    }
    linii.push('</g>');
  }
  linii.push('</svg>', '');
  return linii.join('\n');
}
