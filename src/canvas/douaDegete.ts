import type { Vedere } from './protocol.ts';
import { cuPunctul, inMargini, subPixel, type Punct } from './gesturi.ts';

/**
 * Două degete pe pânză (ADR 0250, felia 28.1↑e): mută și apropie planșa, în orice aranjament și cu orice unealtă. Adus la cerere
 * de pânză, care pune la montare doar un dispecer pe fereastră (la captură, deci înaintea uneltelor editării, care ascultă tot
 * acolo și opresc propagarea): ordinea rămâne a pânzei, oricând ar sosi bucata asta.
 *
 * Primul deget merge ca până acum (alege, începe cadrul, desenează); la al doilea, gestul lui primește un `pointercancel`: o
 * tragere, un cadru sau o formă începută se lasă. Ce a făcut o unealtă chiar la apăsare rămâne (selecția a ales forma de sub
 * deget, Arcul a pus un punct, Cote a pus primul capăt sau a ales o cotă): al doilea deget nu se poate ști dinainte. Cât stau
 * cele două degete jos, mișcările lor sunt doar ale gestului. Un deget ridicat îl
 * încheie; cel rămas nu mai pornește nimic până nu se ridică și el. Mausul și creionul nu trec pe aici.
 */

/**
 * Două degete pe pânză: de la `a0`, `b0` (vederea `v0`) la `a1`, `b1`. Punctul foii de sub mijlocul lor de la început ajunge
 * sub mijlocul de acum (planșa se mută cu degetele), iar scara urmează distanța dintre ele. Cu degetele în același punct la
 * început, doar mutarea (fără zoom: n-ar avea față de ce).
 */
export function vedereaCiupita(v0: Vedere, a0: Punct, b0: Punct, a1: Punct, b1: Punct): Vedere {
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y);
  const d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  const scara = d0 > 0 ? inMargini((v0.scara * d1) / d0) : v0.scara;
  const p = subPixel(v0, (a0.x + b0.x) / 2, (a0.y + b0.y) / 2);
  return cuPunctul(scara, p, (a1.x + b1.x) / 2, (a1.y + b1.y) / 2);
}

export type Ascultatori = {
  readonly jos: (e: PointerEvent) => void;
  readonly misca: (e: PointerEvent) => void;
  readonly sus: (e: PointerEvent) => void;
};

/** Ascultătorii gestului, pentru pânza `panza`, cu vederea ei de acum și schimbarea ei. */
export function douaDegete(panza: () => HTMLCanvasElement | null, vedere: () => Vedere | null, seteaza: (v: Vedere) => void): Ascultatori {
  const atingeri = new Map<number, Punct>();
  let ciupire: { readonly ids: readonly [number, number]; readonly a0: Punct; readonly b0: Punct; readonly v0: Vedere } | null = null;
  // Degetele unui gest încheiat, încă jos: evenimentele lor nu mai ajung la unelte.
  const ramase = new Set<number>();
  const anulate = new WeakSet<Event>();
  const inPanza = (p: Punct): Punct => {
    const r = panza()?.getBoundingClientRect();
    return { x: p.x - (r?.left ?? 0), y: p.y - (r?.top ?? 0) };
  };
  const opreste = (e: PointerEvent): void => { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
  const atingere = (e: PointerEvent): boolean => e.pointerType === 'touch' && !anulate.has(e);
  return {
    jos: (e) => {
      const el = panza();
      if (!atingere(e) || !el || e.target !== el) return;
      if (ciupire || ramase.size > 0) { ramase.add(e.pointerId); opreste(e); return; }
      atingeri.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const v = vedere();
      const [a, b] = [...atingeri];
      if (!a || !b || !v) return;
      opreste(e);
      // Gestul primului deget (al pânzei sau al unei unelte) se anulează, ca la o atingere pierdută.
      const c = new PointerEvent('pointercancel', { pointerId: a[0], pointerType: 'touch', bubbles: true, clientX: a[1].x, clientY: a[1].y });
      anulate.add(c);
      el.dispatchEvent(c);
      ciupire = { ids: [a[0], b[0]], a0: inPanza(a[1]), b0: inPanza(b[1]), v0: v };
    },
    misca: (e) => {
      if (!atingere(e)) return;
      if (ramase.has(e.pointerId)) { opreste(e); return; }
      if (!atingeri.has(e.pointerId)) return;
      atingeri.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!ciupire) return;
      opreste(e);
      const pa = atingeri.get(ciupire.ids[0]), pb = atingeri.get(ciupire.ids[1]);
      if (pa && pb) seteaza(vedereaCiupita(ciupire.v0, ciupire.a0, ciupire.b0, inPanza(pa), inPanza(pb)));
    },
    sus: (e) => {
      if (!atingere(e)) return;
      if (ramase.delete(e.pointerId)) { opreste(e); return; }
      if (!atingeri.delete(e.pointerId) || !ciupire) return;
      opreste(e);
      for (const id of atingeri.keys()) ramase.add(id);
      atingeri.clear();
      ciupire = null;
    },
  };
}
