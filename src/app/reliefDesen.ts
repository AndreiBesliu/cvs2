/**
 * Reliefurile foii pe planșă (ADR 0310 §7, felia 18.1↑a): pentru fiecare element `relief` din lume, locul imaginii umbrite
 * (centrul, mărimea, rotirea, oglindirea) și cheia desenului (grila și straturile: aceleași straturi, același desen, oricâte
 * instanțe). Ușor, în pornire: verificarea „documentul are relief?” e doar o trecere prin elementele foii; desenul (baza,
 * workerul) vine la cerere, prin `useDesenReliefuri`, doar când foaia are un relief.
 */
import { useEffect, useMemo, useState } from 'react';
import type { ImaginePeFoaie } from '../canvas/protocol.ts';
import type { Matrice } from '../geom/matrice.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import { elementeFoaie } from '../model/lume.ts';
import { pragDinFreza } from '../relief/analiza.ts';
import type { HartaDesen } from '../jobs/calculRelief.ts';
import type { AnalizaTinuta } from './analizaReliefTinuta.ts';
import type { DesenFacut } from './reliefDesenCalcul.ts';

export type { DesenFacut } from './reliefDesenCalcul.ts';

/**
 * Un relief pe foaie: id-ul lui în lume, forma, cheia desenului (grila și straturile), harta arătată (null: umbrirea; ADR 0325
 * §6), cheia imaginii (desenul cu harta lui) și locul imaginii.
 */
export type ReliefPeFoaie = {
  readonly id: string; readonly forma: FormaRelief; readonly cheie: string;
  readonly harta: HartaDesen | null; readonly imagine: string;
  readonly x: number; readonly y: number; readonly latime: number; readonly inaltime: number; readonly rotire: number;
  readonly oglindita: boolean;
};

/** Cheia desenului unui relief: grila și straturile (modul, vizibilitatea, harta), în ordine. */
export function cheieDesen(f: FormaRelief): string {
  const grila = [f.nx, f.ny, f.celula, f.straturi.map((s) => [s.mod, s.vizibil, s.dale])];
  // O felie (ADR 0394 §4, felia 21.C↑c-3) se desenează pe fereastra ei: altă felie, alt desen.
  return JSON.stringify(f.felie ? [...grila, [f.felie.jos, f.felie.sus]] : grila);
}

/**
 * Locul imaginii umbrite a unui relief cu matricea `m` (o asemănare, ADR 0310 §1): centrul dreptunghiului lui, mărimea,
 * rotirea (grade, trigonometric) și oglindirea (determinantul negativ: întâi oglinda pe orizontala imaginii, apoi rotirea).
 */
export function asezareRelief(f: FormaRelief, m: Matrice): Pick<ReliefPeFoaie, 'x' | 'y' | 'latime' | 'inaltime' | 'rotire' | 'oglindita'> {
  return asezareDreptunghi(f.nx * f.celula, f.ny * f.celula, m);
}

/**
 * Locul unei imagini de L × H mm cu colțul stânga-jos în originea elementului, sub matricea `m` (o asemănare): centrul,
 * mărimea, rotirea și oglindirea, ca la relief. Comună desenului modelelor 3D (ADR 0350 §8).
 */
export function asezareDreptunghi(L: number, H: number, m: Matrice): Pick<ReliefPeFoaie, 'x' | 'y' | 'latime' | 'inaltime' | 'rotire' | 'oglindita'> {
  const s = Math.hypot(m.a, m.b), oglindita = m.a * m.d - m.b * m.c < 0;
  const teta = oglindita ? Math.atan2(-m.b, -m.a) : Math.atan2(m.b, m.a);
  return {
    x: m.a * (L / 2) + m.c * (H / 2) + m.e, y: m.b * (L / 2) + m.d * (H / 2) + m.f,
    latime: s * L, inaltime: s * H, rotire: (teta * 180) / Math.PI, oglindita,
  };
}

/**
 * Pragul pantei după freza finisării elementului `nod` al piesei (ADR 0325 §6): cel mai strâmt dintre V-urile finisărilor lui
 * (90° − α / 2), sau null dacă nicio finisare a lui nu e cu V (bila, toroidala și plata urmează orice pantă).
 */
export function pragFinisare(doc: Document, piesa: string, nod: string): number | null {
  let prag: number | null = null;
  for (const o of doc.piese.find((p) => p.id === piesa)?.operatii ?? []) {
    if (o.tip !== 'finisare' || !o.noduri.includes(nod)) continue;
    const p = pragDinFreza(o.scula.forma);
    if (p !== null && (prag === null || p < prag)) prag = p;
  }
  return prag;
}

/**
 * Planul zero al reliefului (ADR 0310 §6): al finisărilor elementului `nod`, altfel al degroșărilor lui (lucrarea le cere egale);
 * lipsă: vârful compusului la fața plăcii.
 */
export function planZeroRelief(doc: Document, piesa: string, nod: string): number | undefined {
  const operatii = (doc.piese.find((p) => p.id === piesa)?.operatii ?? []).filter((o) => o.noduri.includes(nod));
  const o = operatii.find((x) => x.tip === 'finisare') ?? operatii.find((x) => x.tip === 'degrosare');
  return o?.tip === 'finisare' ? o.finisare?.planZero : o?.degrosare?.planZero;
}

/** Separă cheia desenului de harta din cheia imaginii (JSON nu scrie niciodată caracterul 0). */
const SEP = '\u0000';

/**
 * Reliefurile foii `indexFoaie`, în ordinea elementelor (fără niciunul: lista goală, fără alt calcul), cu harta arătată după
 * vederea ținută (`vedere`; lipsă: umbrirea).
 */
export function reliefuriFoaie(doc: Document, indexFoaie: number, vedere?: AnalizaTinuta): ReliefPeFoaie[] {
  const r: ReliefPeFoaie[] = [];
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (e.forma.tip !== 'relief') continue;
    const harta: HartaDesen | null = vedere?.harta === 'inaltimi' ? { fel: 'inaltimi' }
      : vedere?.harta === 'pante'
        ? { fel: 'pante', prag: vedere.prag === 'freza' ? pragFinisare(doc, e.piesa, e.nod) : vedere.prag === 'fara' ? null : vedere.prag }
        : null;
    const cheie = cheieDesen(e.forma);
    r.push({ id: e.idLume, forma: e.forma, cheie, harta, imagine: `${cheie}${SEP}${JSON.stringify(harta)}`, ...asezareRelief(e.forma, e.matrice) });
  }
  return r;
}

/**
 * Desenul de arătat pentru relieful `r`: cel cu harta lui, sau, cât acela se calculează, unul al aceleiași grile cu altă hartă
 * (planșa nu clipește la schimbarea hărții). Cu cheia imaginii lui.
 */
export function desenPentru(desene: ReadonlyMap<string, DesenFacut | null>, r: Pick<ReliefPeFoaie, 'cheie' | 'imagine'>): { readonly cheie: string; readonly desen: DesenFacut | null } | undefined {
  const d = desene.get(r.imagine);
  if (d !== undefined) return { cheie: r.imagine, desen: d };
  for (const [k, v] of desene) if (v && k.startsWith(r.cheie + SEP)) return { cheie: k, desen: v };
  return undefined;
}

/** Desenele după cheia desenului (fără hartă), pentru Z-ul din panou: al reliefurilor de acum întâi, altfel oricare făcut. */
export function desenePeCheie(desene: ReadonlyMap<string, DesenFacut | null>, reliefuri: readonly ReliefPeFoaie[]): ReadonlyMap<string, DesenFacut | null> {
  const m = new Map<string, DesenFacut | null>();
  for (const [k, v] of desene) {
    const c = k.slice(0, k.indexOf(SEP));
    if (!m.has(c) || (v && !m.get(c))) m.set(c, v);
  }
  for (const r of reliefuri) { const d = desene.get(r.imagine); if (d !== undefined) m.set(r.cheie, d); }
  return m;
}

const FARA: readonly ImaginePeFoaie[] = [];

/** Pură: imaginile reliefurilor pentru pânză, peste imaginile foii; un desen care lipsește încă arată doar locul, punctat. */
export function imaginiReliefuri(reliefuri: readonly ReliefPeFoaie[], desene: ReadonlyMap<string, DesenFacut | null>): readonly ImaginePeFoaie[] {
  if (reliefuri.length === 0) return FARA;
  return reliefuri.map((r) => {
    const d = desenPentru(desene, r), u = d?.desen?.umbrit ?? null;
    return {
      id: r.id, sursa: `relief:${d?.cheie ?? r.imagine}`, x: r.x, y: r.y, latime: r.latime, inaltime: r.inaltime, rotire: r.rotire, opacitate: 1, octeti: null,
      ...(u ? { pixeli: { latime: u.latime, inaltime: u.inaltime, rgba: u.rgba } } : {}),
      ...(r.oglindita ? { oglindita: true } : {}), cuSelectia: true,
    };
  });
}

const GOALA: ReadonlyMap<string, DesenFacut | null> = new Map();

/**
 * Desenele reliefurilor date, după cheia imaginii (desenul cu harta lui): imaginea și Z-ul, ori null dacă straturile lipsesc din browser (ori desenul a căzut);
 * ce încă se calculează nu e în hartă. Calculul vine la cerere (`reliefDesenCalcul.ts`: baza și workerul), doar cu un relief
 * pe foaie; un desen făcut rămâne cât stă aplicația deschisă (Ctrl+Z îl poate aduce înapoi), cu un plafon.
 */
export function useDesenReliefuri(reliefuri: readonly ReliefPeFoaie[], jurnal: (e: unknown) => void): ReadonlyMap<string, DesenFacut | null> {
  const [harta, setHarta] = useState(GOALA);
  const lipsa = useMemo(() => {
    const m = new Map<string, Pick<ReliefPeFoaie, 'forma' | 'harta'>>();
    for (const r of reliefuri) if (!harta.has(r.imagine)) m.set(r.imagine, r);
    return m;
  }, [reliefuri, harta]);
  const cheie = [...lipsa.keys()].sort().join('\n');
  const folosite = new Set(reliefuri.map((r) => r.imagine));
  useEffect(() => {
    if (lipsa.size === 0) return undefined;
    let viu = true;
    import('./reliefDesenCalcul.ts').then(async (m) => {
      const facute = await Promise.all([...lipsa].map(async ([k, r]) => [k, await m.deseneazaRelief(r.forma, r.harta).catch((e: unknown) => { jurnal(e); return null; })] as const));
      if (viu) setHarta((h) => m.cuPlafon(h, facute, folosite));
    }).catch((e: unknown) => { jurnal(e); });
    return () => { viu = false; };
  }, [cheie]);
  return harta;
}
