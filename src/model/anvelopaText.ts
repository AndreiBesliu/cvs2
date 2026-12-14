/**
 * Textul în anvelopă (ADR 0184, felia 10.6↑b): după «Deformează», un text ales singur între două ghiduri rămâne text. Workerul
 * deformează contururile ca la orice formă (felia 10.6↑a); aici, pe firul principal (blocul se citește cu valibot, pe care
 * workerul CAM nu-l are), blocul piesei primește anvelopa (copiile ghidurilor, în sistemul așezării textului, ghidarea,
 * toleranța) și amprenta contururilor deformate, deci se poate edita din nou: editarea îl așază drept și îl trece prin aceeași
 * hartă (`text/inAnvelopa.ts`).
 *
 * Rămâne text doar: un singur text ales în afară de ghiduri; cu blocul valid, fără curbă (ADR 0108) și fără altă anvelopă; nu
 * o plăcuță; cu instanța neîntoarsă și rădăcina fără matrice (sistemul așezării e atunci al foii, doar mutat, deci harta în
 * el e harta de pe foaie); cu fiecare contur deformat (un contur pe care conversia l-a sărit, rămas neschimbat, ar lăsa o literă
 * dreaptă într-un text cu anvelopă, pe care reașezarea l-ar refuza: felia 10.6↑b-2). Altfel, piesa rămâne cum a deformat-o
 * workerul: vectori, blocul nemaipotrivindu-se cu contururile.
 */
import * as v from 'valibot';
import type { Contur } from '../geom/contur.ts';
import { compune } from '../geom/matrice.ts';
import { citesteGhid } from './anvelopa.ts';
import { amprentaContururi, blocText, SchemaAnvelopaText, type AnvelopaText } from './blocText.ts';
import type { Document, Nod, Piesa, VarfDoc } from './document.ts';
import { conturGhid } from './ghidAnvelopa.ts';
import { elementeInstanta, matriceInstanta } from './lume.ts';

/** Cererea anvelopei, cât trebuie aici: ce s-a ales (ultimele două, ghidurile), ghidarea și toleranța. */
export type CerereAnvelopaText = { readonly alese: readonly string[]; readonly ghidare: AnvelopaText['ghidare']; readonly toleranta: number };

/** Frunzele unui arbore, după id. */
function frunze(n: Nod, rez = new Map<string, Nod>()): Map<string, Nod> {
  if (n.tip === 'grup') for (const c of n.copii) frunze(c, rez);
  else rez.set(n.id, n);
  return rez;
}

/** Un contur al piesei vechi a rămas neschimbat în cea deformată: conversia l-a sărit. */
function conturSarit(vechi: Nod, nou: Nod): boolean {
  const noi = frunze(nou);
  for (const [id, f] of frunze(vechi)) {
    const g = noi.get(id);
    if (!g || JSON.stringify(g) === JSON.stringify(f)) return true;
  }
  return false;
}

const peLoc = (w: Contur, dx: number, dy: number): VarfDoc[] => w.varfuri.map((x): VarfDoc => ({
  p: { x: x.p.x - dx, y: x.p.y - dy },
  s: x.s.tip === 'C' ? { tip: 'C', c1: { x: x.s.c1.x - dx, y: x.s.c1.y - dy }, c2: { x: x.s.c2.x - dx, y: x.s.c2.y - dy } }
    : x.s.tip === 'A' ? { tip: 'A', bulge: x.s.bulge } : { tip: 'L' },
}));

/**
 * Piesele deformate (`piese`, cu aceleași id-uri ca în `doc`), cu textul ales singur ținut text. `doc` e documentul pe care
 * s-a calculat (sau cel desprins, la «Desprinde și convertește»), iar `idFoaie`, foaia lucrului.
 */
export function cuTextInAnvelopa(doc: Document, c: CerereAnvelopaText, piese: readonly Piesa[], idFoaie: string): Piesa[] {
  const forme = c.alese.slice(0, -2);
  const foaie = doc.foi.find((f) => f.id === idFoaie);
  if (forme.length !== 1 || !foaie || c.alese.length < 3) return [...piese];
  const instanta = (id: string) => foaie.instante.find((i) => i.id === id);
  const inst = instanta(forme[0] as string);
  const vechi = inst ? doc.piese.find((p) => p.id === inst.piesa) : undefined;
  const nou = vechi ? piese.find((p) => p.id === vechi.id) : undefined;
  if (!inst || !vechi || !nou || inst.texte || nou.radacina.tip !== 'grup' || conturSarit(vechi.radacina, nou.radacina)) return [...piese];
  const b = blocText(vechi.radacina);
  if (!b || b.curba || b.anvelopa) return [...piese];
  const M = compune(matriceInstanta(inst), vechi.radacina.matrice);
  if (!(Math.abs(M.a - 1) <= 1e-12 && Math.abs(M.b) <= 1e-12 && Math.abs(M.c) <= 1e-12 && Math.abs(M.d - 1) <= 1e-12)) return [...piese];
  // Ghidurile pe foaie, ordonate ca în conversie (jos: media y pe lungime mai mică), apoi mutate în sistemul așezării.
  const ghid = (id: string): { readonly w: Contur; readonly y: number } | null => {
    const i = instanta(id);
    const p = i ? doc.piese.find((x) => x.id === i.piesa) : undefined;
    const w = i && p ? conturGhid(elementeInstanta(p.radacina, i, matriceInstanta(i))) : null;
    const g = w ? citesteGhid(w) : null;
    return w && g ? { w, y: g.mediaY } : null;
  };
  const g1 = ghid(c.alese[c.alese.length - 2] as string), g2 = ghid(c.alese[c.alese.length - 1] as string);
  if (!g1 || !g2) return [...piese];
  const [jos, sus] = g1.y <= g2.y ? [g1, g2] : [g2, g1];
  const anvelopa: AnvelopaText = { jos: peLoc(jos.w, M.e, M.f), sus: peLoc(sus.w, M.e, M.f), ghidare: c.ghidare, toleranta: c.toleranta };
  if (!v.safeParse(SchemaAnvelopaText, anvelopa).success) return [...piese];
  const { amprenta: _a, ...fara } = b;
  const radacina = { ...nou.radacina, text: { ...fara, anvelopa, amprenta: amprentaContururi(nou.radacina.copii) } } as Nod;
  return piese.map((p) => (p.id === nou.id ? { ...p, radacina } : p));
}
