/**
 * Traseul băncii de burghie (ADR 0309 §5, felia 17.C↑d), pur: coborârile planului (`planBanca`) în mișcări IR, înaintea
 * frezelor. Poziția din program e a vârfului sculei din ax; vârful unui burghiu coborât e la z + dz.
 * - motorul băncii pornit (`banca`), o singură dată;
 * - la fiecare coborâre: capul sus, la cota la care vârfurile coborâte stau la Z-ul sigur (zSigur − dz; cel puțin Z-ul sigur),
 *   apoi deasupra poziției axului; burghiele jos, pauza pistonului; ciocănirea, cu pașii și retragerile găuririi (ADR 0087,
 *   `pasiCiocanire`), mutate cu −dz; capul înapoi sus, burghiele ridicate, pauza;
 * - motorul oprit.
 * Capul nu coboară niciodată sub fața foii (planul cere −adâncime − dz ≥ 0; aici se refuză, cu motiv).
 */
import type { Miscare } from '../ir/ir.ts';
import type { Coborare } from './bancaPlan.ts';
import { pasiCiocanire } from './gaurireFel.ts';
import { adancimiTreceri } from './treceri.ts';

export type ParametriBanca = {
  readonly zSigur: number;
  readonly avansPlonjare: number;
  /** Pauza pistonului, după coborârea și după ridicarea burghielor, în secunde. */
  readonly pauza: number;
};

const mm = (x: number): string => String(Math.round(x * 1000) / 1000);

/** Mișcările băncii, sau motivul unei coborâri care nu se poate face. Fără coborâri, nimic. */
export function traseuBanca(coborari: readonly Coborare[], p: ParametriBanca): Miscare[] | string {
  if (coborari.length === 0) return [];
  const m: Miscare[] = [{ tip: 'banca', pornita: true }];
  for (const [k, c] of coborari.entries()) {
    if (-c.adancime - c.dz < -1e-9) return `coborârea ${k + 1}: capul ar ajunge sub fața foii (${mm(-c.adancime - c.dz)} mm)`;
    const adancimi = adancimiTreceri(c.adancime, c.pas);
    if (typeof adancimi === 'string') return `coborârea ${k + 1}: ${adancimi}`;
    // Cota capului pentru un vârf la z: z − dz. Sus: vârfurile coborâte la Z-ul sigur, iar capul cel puțin acolo.
    const cap = (z: number): number => z - c.dz;
    const sus = Math.max(p.zSigur, cap(p.zSigur));
    const burghie = c.perechi.map((x) => x.burghiu);
    m.push({ tip: 'eticheta', text: `banca: coborârea ${k + 1}, ${burghie.map((b) => `B${b}`).join(' ')}, ${mm(c.adancime)} mm` });
    m.push({ tip: 'rapida', la: { Z: sus } });
    m.push({ tip: 'rapida', la: { X: c.x, Y: c.y } });
    m.push({ tip: 'burghie', jos: burghie });
    m.push({ tip: 'pauza', secunde: p.pauza });
    for (const x of pasiCiocanire(adancimi, c.retragere)) {
      m.push(x.taie
        ? { tip: 'taiere', la: { Z: cap(x.z) }, avans: p.avansPlonjare }
        : { tip: 'rapida', la: { Z: x.z === 'sus' ? sus : cap(x.z) } });
    }
    m.push({ tip: 'rapida', la: { Z: sus } });
    m.push({ tip: 'burghie', jos: [] });
    m.push({ tip: 'pauza', secunde: p.pauza });
  }
  m.push({ tip: 'banca', pornita: false });
  return m;
}
