import { useLayoutEffect, type RefObject } from 'react';

/**
 * Un cip plutitor al pânzei (măsura, cu butoanele ei) rămâne în zona liberă, între panouri (ADR 0330, „Implementarea
 * (10.4↑k)”, reparația din 29.11): pânza se întinde și pe sub panourile din stânga și din dreapta, deci un cip pus lângă
 * cursor poate ajunge sub ele, cu butoanele de neapăsat.
 */
type Cutie = { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number };

/**
 * Pură: cât trebuie mutat dreptunghiul `r` ca să încapă în `zona`, cu marginea `m`. Ce iese pe dreapta sau jos vine înapoi
 * exact cât iese; unul mai mare decât zona se lipește de marginea stângă, respectiv de sus (începutul lui se vede).
 * Cipul stă la `decalaj` de punctul lui, în dreapta-jos: mutat pe amândouă axele l-ar acoperi (iar clicul următor ar cădea
 * pe cip), deci atunci sare deasupra punctului, dacă are loc.
 */
export function mutareInZona(r: Cutie, zona: Cutie, m: number, decalaj = 12): { readonly dx: number; readonly dy: number } {
  const pe = (a: number, b: number, za: number, zb: number): number => {
    let d = 0;
    if (b > zb - m) d = zb - m - b;
    if (a + d < za + m) d = za + m - a;
    return d;
  };
  const dx = pe(r.left, r.right, zona.left, zona.right), dy = pe(r.top, r.bottom, zona.top, zona.bottom);
  const deasupra = -(r.bottom - r.top + 2 * decalaj);
  return { dx, dy: dx !== 0 && dy !== 0 && r.top + deasupra >= zona.top + m ? deasupra : dy };
}

const MARGINE = 8;

/**
 * Ține elementul în zona liberă a pânzei (`.zona-libera`; fără ea, fereastra), după fiecare randare: întâi la locul lui din
 * stil, apoi mutat cât iese. Unul mai lat decât zona își rupe textul pe rânduri, cât zona. `jos` (px) e fâșia de jos a zonei
 * ținută de altceva (sfatul uneltei Cote, felia 10.4↑o): cipul nu coboară în ea.
 */
export function useInZona(ref: RefObject<HTMLElement | null>, jos = 0): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = '';
    el.style.whiteSpace = '';
    el.style.width = '';
    const z = document.querySelector('.zona-libera')?.getBoundingClientRect();
    const tot = z && z.width > 100 && z.height > 100 ? z : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    const zona = { left: tot.left, top: tot.top, right: tot.right, bottom: Math.max(tot.top + 100, tot.bottom - jos) };
    const loc = zona.right - zona.left - 2 * MARGINE;
    if (el.getBoundingClientRect().width > loc) {
      el.style.whiteSpace = 'normal';
      el.style.width = `${loc}px`;
    }
    const { dx, dy } = mutareInZona(el.getBoundingClientRect(), zona, MARGINE);
    if (dx !== 0 || dy !== 0) el.style.transform = `translate(${dx}px, ${dy}px)`;
  });
}
