/**
 * Grila CAM-ului unui element-relief sau model 3D al unei operații de relief (ADR 0310 §4, 0312, 0350 §4), din resursele aduse
 * de firul principal: relieful, din compusul straturilor vizibile, cu Z-ul mutat de planul zero (lipsă: vârful la fața plăcii)
 * și celula scalată cu matricea; modelul, din câmpul lui (`reliefDinModel`). Aceeași grilă o folosesc finisarea, degroșarea
 * (`job.ts`) și feliile pe Z ale laserului (ADR 0390 §5, felia 17.D↑d-2). Cu o felie pe formă (ADR 0394 §2, documentul v43), grila
 * e fereastra ei, z′ = clamp(z, jos, sus) − jos (fără model, 0), înaintea planului zero și, la model, înaintea scării. Pur.
 */
import type { FormaRelief, Operatie } from '../model/document.ts';
import { citireRelief, motivCitire } from '../model/straturiRelief.ts';
import { cheieCampModel, type FinisareFoaie } from '../model/finisare.ts';
import { compusDinResurse, type ResurseRelief } from '../relief/resurse.ts';
import { hartaDinText } from '../relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../relief/strat.ts';
import { fereastraFelie } from './felii.ts';
import { reliefDinModel } from './modelCam.ts';
import type { ReliefCam } from './reliefFinisare.ts';

/**
 * Grila elementului; `gol` (1 = celulă goală) e silueta lui, pentru zona `contur` și nivelul din jur (ADR 0350, v44): la un
 * model, celulele fără rețea; la un relief, cele la cea mai joasă valoare a compusului (baza lui). `dz`: cota planului zero în
 * lume (Z mutat cu el; pentru podeaua „la planul zero”, felia 19.1↑l, v45).
 */
export type ReliefElement =
  | { readonly ok: true; readonly r: ReliefCam & { readonly z: Float64Array }; readonly dz: number; readonly gol: Uint8Array }
  | { readonly ok: false; readonly motiv: string };

export function reliefElement(
  r: FinisareFoaie['reliefuri'][number], planZero: number | undefined, resurse: ResurseRelief | undefined,
): ReliefElement {
  if (r.forma.tip === 'model') {
    // Modelul 3D (ADR 0350 §4, felia 20.1↑d): câmpul lui, adus de firul principal, la celula lui.
    const x = (resurse ?? {})[cheieCampModel(r.forma)], camp = x && 'camp' in x ? x.camp : undefined;
    if (x && 'motivCamp' in x) return { ok: false, motiv: `${r.idLume}: câmpul modelului „${r.forma.fisier}” nu s-a putut face: ${x.motivCamp}` };
    if (!camp) return { ok: false, motiv: `${r.idLume}: rețeaua modelului „${r.forma.fisier}” nu e în acest browser: importă din nou fișierul sau deschide proiectul unde a fost importat` };
    // Golul (ADR 0350 §6) e unde nu e model, oricare ar fi fereastra feliei: se citește din câmpul întreg.
    const gol = new Uint8Array(camp.nx * camp.ny);
    for (let k = 0; k < gol.length; k++) { const v = camp.v[k]!; if (v !== v) gol[k] = 1; }
    const f = r.forma.felie;
    const { dz, ...rm } = reliefDinModel(f ? { nx: camp.nx, ny: camp.ny, v: fereastraFelie(camp.v, f) } : camp, r.forma.celula, r.matrice, planZero);
    return { ok: true, r: rm, dz, gol };
  }
  // Cum se citește grila (documentul v47, ADR 0350, felia 20.1↑k): ca la model, doar cu stratul conservativ singur; un
  // amestec, refuzat; fără strat conservativ vizibil, citirea de azi, octet cu octet.
  const citire = citireRelief(r.forma);
  if (citire.fel === 'refuz') return { ok: false, motiv: `${r.idLume}: ${motivCitire(citire)}` };
  if (citire.fel === 'conservativ') {
    // Stratul singur, decodat o dată: compusul lui (de la 0, pe „Adună”) e chiar stratul, cu planul zero (0) în celulele fără
    // valoare, iar golul e ca la model: acele celule.
    const st = r.forma.straturi.find((x) => x.vizibil)!;
    const sc = stratConservativ(r.forma, st.dale, resurse ?? {});
    if (!sc) return { ok: false, motiv: `${r.idLume}: dalele reliefului nu sunt în acest browser: deschide proiectul unde a fost făcut relieful` };
    const valori = r.forma.felie ? fereastraFelie(sc.compus, r.forma.felie) : sc.compus;
    let max = -Infinity;
    for (const v of valori) if (v > max) max = v;
    const dz = planZero !== undefined ? -planZero : -(Number.isFinite(max) ? max : 0);
    const m = r.matrice, s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
    const z = new Float64Array(valori.length);
    for (let k = 0; k < z.length; k++) z[k] = valori[k]! + dz;
    return {
      ok: true, dz, gol: sc.gol,
      r: { nx: r.forma.nx, ny: r.forma.ny, celula: r.forma.celula * s, z, conservativ: true, m: { a: m.a / s, b: m.b / s, c: m.c / s, d: m.d / s, e: m.e, f: m.f } },
    };
  }
  const c = compusDinResurse(r.forma, resurse ?? {});
  if (!c.ok) {
    return { ok: false, motiv: `${r.idLume}: dalele reliefului nu sunt în acest browser (${c.lipsa.length} ${c.lipsa.length === 1 ? 'hartă sau dală lipsă' : 'hărți sau dale lipsă'}): deschide proiectul unde a fost făcut relieful` };
  }
  const valori = r.forma.felie ? fereastraFelie(c.valori, r.forma.felie) : c.valori;
  let max = -Infinity, min = Infinity;
  for (const v of valori) if (v > max) max = v;
  for (const v of c.valori) if (v < min) min = v;
  const dz = planZero !== undefined ? -planZero : -(Number.isFinite(max) ? max : 0);
  const m = r.matrice, s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  const z = new Float64Array(valori.length);
  // Golul (fundul reliefului întreg) nu ține de fereastra feliei.
  const gol = new Uint8Array(valori.length);
  for (let k = 0; k < z.length; k++) { z[k] = valori[k]! + dz; if (!(c.valori[k]! > min)) gol[k] = 1; }
  return {
    ok: true, dz, gol,
    r: { nx: r.forma.nx, ny: r.forma.ny, celula: r.forma.celula * s, z, m: { a: m.a / s, b: m.b / s, c: m.c / s, d: m.d / s, e: m.e, f: m.f } },
  };
}

/**
 * Podeaua „la planul zero” (felia 19.1↑l; placa 19, răspunsul „a” al owner-ului), în mm sub fața plăcii, pozitivă. Pe fiecare
 * relief: planul zero (cota 0 a compusului, `dz` în lume), dar niciodată mai sus de cel mai jos punct al reliefului, ca un
 * strat sub planul zero să nu fie tăiat de podea. Peste mai multe reliefuri: cea mai adâncă. Niciodată sub `adancime`
 * (marginea de jos, foaia). Celulele goale (NaN) nu intră. Null când nu e nimic de tăiat (relieful plat, la față; nicio grilă).
 */
export function adancimeLaPlanulZero(reliefuri: readonly { readonly z: ArrayLike<number>; readonly dz: number }[], adancime: number): number | null {
  let jos = Infinity;
  for (const { z, dz } of reliefuri) {
    let m = dz;
    for (let k = 0; k < z.length; k++) { const v = z[k]!; if (v < m) m = v; }
    if (m < jos) jos = m;
  }
  const a = Math.min(adancime, -jos);
  return a > 1e-3 ? a : null;
}

/**
 * Podeaua unei operații de relief (felia 19.1↑l): cu `podea: 'plan-zero'` pe finisare sau pe degroșare, la planul zero al
 * grilelor date (`adancimeLaPlanulZero`, niciodată sub adâncimea operației); fără câmp, adâncimea ei, ca până acum. Null: nimic
 * de tăiat (relieful plat, la fața plăcii).
 */
export function podeaOperatiei(o: Operatie, grile: readonly { readonly z: ArrayLike<number>; readonly dz: number }[]): number | null {
  const v = o.tip === 'degrosare' ? o.degrosare : o.finisare;
  return v?.['podea'] === 'plan-zero' ? adancimeLaPlanulZero(grile, o.adancime) : o.adancime;
}

/** Motivul refuzului când podeaua la planul zero ar sta la fața plăcii (`podeaOperatiei` dă null). */
export const MOTIV_PODEA_LA_FATA = 'podeaua la planul zero ar sta la fața plăcii: relieful n-are nimic de tăiat';

/**
 * Stratul conservativ `dale`, decodat o singură dată: compusul lui (ca `compune` pe un singur strat „Adună”: 0 + x, deci x, și
 * 0 unde stratul n-are valoare) și golul (1 unde n-are valoare); null dacă lipsesc dale.
 */
function stratConservativ(forma: FormaRelief, dale: string, resurse: ResurseRelief): { readonly compus: Float32Array; readonly gol: Uint8Array } | null {
  const x = resurse[dale], h = x && 'text' in x ? hartaDinText(x.text) : null;
  if (!x || !('text' in x) || !h || h.nx !== forma.nx || h.ny !== forma.ny) return null;
  const d = daleDinHarta(h, (a) => x.octeti[a]);
  if (!d.ok) return null;
  const compus = grilaDinDale(h.nx, h.ny, d.dale), gol = new Uint8Array(compus.length);
  for (let k = 0; k < compus.length; k++) if (compus[k] !== compus[k]) { compus[k] = 0; gol[k] = 1; }
  return { compus, gol };
}
