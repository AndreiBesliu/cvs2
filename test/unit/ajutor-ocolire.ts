/**
 * Ajutoarele probelor ocolirii (ADR 0395, felia 21.D↑b): programul IR din bucăți de puncte (ca în probele coliziunii, cu eticheta
 * operației în față) și textul G-code al unui program IR, câte unul pe freză (despărțit la schimbarea sculei), cu 4 zecimale, ca
 * oracolul să citească exact ce a scris ocolirea.
 */
import type { Miscare, Program, Scula } from '../../src/ir/ir.ts';
import type { Punct } from './ajutor-coliziune.ts';

/** Bucățile unei operații: eticheta ei, apoi fiecare bucată cu rapida la Z 5, rapida în XY, coborârea și punctele (G1). */
export function miscariOperatie(operatie: string, bucati: readonly (readonly Punct[])[], avans = 1000, plonjare = 300): Miscare[] {
  const out: Miscare[] = [{ tip: 'eticheta', text: operatie, operatie, element: `el-${operatie}` }];
  for (const b of bucati) {
    if (b.length === 0) continue;
    out.push({ tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: b[0]![0], Y: b[0]![1] } });
    out.push({ tip: 'taiere', la: { Z: b[0]![2] }, avans: plonjare });
    for (const [x, y, z] of b.slice(1)) out.push({ tip: 'taiere', la: { X: x, Y: y, Z: z }, avans });
    out.push({ tip: 'rapida', la: { Z: 5 } });
  }
  return out;
}

export const programDin = (scula: Scula, miscari: readonly Miscare[]): Program => ({ axe: ['X', 'Y', 'Z'], scula, turatie: 18000, zSigur: 5, miscari });

const f = (x: number): string => (Math.round(x * 10000) / 10000).toFixed(4);

/** Textul G-code al programului, câte unul pe freză. Arcele nu se scriu (ocolirea e doar pe linii). */
export function gcodeDinIR(p: Program): string[] {
  const texte: string[] = [];
  let linii = ['G21', 'G90', 'G94'];
  for (const m of p.miscari) {
    if (m.tip === 'schimba-scula') { linii.push('M2'); texte.push(`${linii.join('\n')}\n`); linii = ['G21', 'G90', 'G94']; continue; }
    if (m.tip === 'eticheta') { linii.push(`(${m.text})`); continue; }
    if (m.tip === 'arc') throw new Error('arcul nu e al ocolirii');
    if (m.tip !== 'rapida' && m.tip !== 'taiere') continue;
    const ax = (['X', 'Y', 'Z'] as const).filter((a) => m.la[a] !== undefined).map((a) => `${a}${f(m.la[a]!)}`).join(' ');
    linii.push(m.tip === 'rapida' ? `G0 ${ax}` : `G1 ${ax} F${m.avans}`);
  }
  linii.push('M2');
  texte.push(`${linii.join('\n')}\n`);
  return texte;
}
