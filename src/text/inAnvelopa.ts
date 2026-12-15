/**
 * Textul în anvelopă (ADR 0184, felia 10.6↑b): textul așezat drept trece prin harta anvelopei din bloc. Cutia e a tuturor
 * contururilor textului drept (ca la «Deformează» din panoul Convertește, cu textul ales singur), ghidurile sunt copiile din
 * bloc (în sistemul așezării), iar fiecare contur iese din linii și cubice, la cel mult toleranța blocului de hartă. Aceeași
 * hartă ca a conversiei (`model/anvelopa.ts`), deci textul editat iese la fel cu cel deformat întâi.
 */
import type { Contur, Varf } from '../geom/contur.ts';
import { cutieContur } from '../geom/cutie.ts';
import { anvelopaContur, citesteGhid, hartaGhiduri, type StareAnvelopa } from '../model/anvelopa.ts';
import type { AnvelopaText } from '../model/blocText.ts';
import type { TextAsezat } from './asezare.ts';

/** Textul `drept` trecut prin anvelopa `a`, sau `'anvelopa'` dacă harta nu se poate face (ghidurile, cutia, prea multe segmente). */
export function aseazaInAnvelopa(drept: TextAsezat, a: AnvelopaText): TextAsezat | 'anvelopa' {
  const jos = citesteGhid({ inchis: false, varfuri: a.jos }), sus = citesteGhid({ inchis: false, varfuri: a.sus });
  if (!jos || !sus) return 'anvelopa';
  let k = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const g of drept.glife) {
    for (const c of g.cai) {
      const b = cutieContur(c);
      k = { minX: Math.min(k.minX, b.minX), minY: Math.min(k.minY, b.minY), maxX: Math.max(k.maxX, b.maxX), maxY: Math.max(k.maxY, b.maxY) };
    }
  }
  if (!(k.maxX - k.minX > 1e-9 && k.maxY - k.minY > 1e-9)) return 'anvelopa';
  const H = hartaGhiduri(jos, sus, k, a.ghidare);
  if (typeof H === 'string') return 'anvelopa';
  const st: StareAnvelopa = { abatere: 0, curbe: 0, linii: 0 };
  const glife: TextAsezat['glife'][number][] = [];
  for (const g of drept.glife) {
    const cai: { varfuri: Varf[]; inchis: boolean }[] = [];
    for (const c of g.cai) {
      const v = anvelopaContur(c as Contur, H, a.toleranta, st);
      if (v === null || v === 'prea-multe' || v.length < 2) return 'anvelopa';
      cai.push({ inchis: c.inchis, varfuri: v as Varf[] });
    }
    // Cutia literei deformate (ADR 0142 o citește pentru așezare; aici doar ca informație, după așezare).
    const cutie = cai.length > 0
      ? cai.map((c) => cutieContur(c)).reduce((x, y) => ({ minX: Math.min(x.minX, y.minX), minY: Math.min(x.minY, y.minY), maxX: Math.max(x.maxX, y.maxX), maxY: Math.max(x.maxY, y.maxY) }))
      : g.cutie;
    glife.push({ ...g, cai, cutie });
  }
  return { ...drept, glife };
}
