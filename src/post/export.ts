import type { Program, Scula } from '../ir/ir.ts';
import type { Montaj } from '../ir/montaj.ts';
import type { Contract } from './contract.ts';
import { posteaza, posteazaPeScule, type OptiuniPost, type Sectiune } from './post.ts';
import { bazaFisier } from './numeFisier.ts';
import { cutiaProgramului, type Cutie } from './cutie.ts';

/**
 * Exportul: octeții exacți ai programului și amprenta lor SHA-256. Senderul trimite exact octeții ăștia și arată același
 * hash (T20), iar placa de probă îi leagă de cotele măsurate. Din felia 18.1↑h-14 (ADR 0324), fără text: octeții vin
 * direct din post, trec granița workerului transferați, iar textul îl face, la cerere, `textProgram` (`./octeti.ts`).
 */
export type ProgramExportat = {
  readonly octeti: Uint8Array<ArrayBuffer>;
  readonly sha256: string;
  readonly linii: number;
  readonly extensie: string;
  /** Arcele scrise ca segmente G1 (raza peste garda contractului), cu abaterea ≤ `TOLERANTA_APROXIMARE` (T2). */
  readonly aproximari: number;
  /** Unde începe în program lucrarea fiecărei operații, apoi finalul (ADR 0046): pentru rezumatul jobului. */
  readonly sectiuni: readonly Sectiune[];
  /** Unde ajunge freza (ADR 0297, S2): cutia programului scris; null fără nicio mișcare (sau pentru o arhivă). */
  readonly cutie: Cutie | null;
};

/**
 * Un fișier al exportului: cu strategia „fișiere separate” (ADR 0084), scula lui; altfel null (programul întreg). `nume`:
 * numele descărcării (`numeFisier`).
 */
export type FisierExportat = ProgramExportat & { readonly scula: Scula | null; readonly nume: string; readonly banca?: true };

/**
 * Numele unui fișier exportat: `cncvs2-<origine>.<ext>`, sau, pe sculă, `cncvs2-<origine>-<ordinea>-T<n>.<ext>` (aceeași
 * freză poate reveni: interioarele, apoi exterioarele); fișierul băncii de burghie (ADR 0309 §5), `…-<ordinea>-banca.<ext>`.
 * Pe un controler care citește de pe un stick FAT (`numeScurt`, RichAuto), cel mult 8 caractere ASCII cu majuscule:
 * `CNCVS2.NC`, `CV<ordinea>T<n>.NC`, `CV<ordinea>B.NC` (s8 Anexa B).
 */
export function numeFisier(contract: Contract, origine: string, index: number, scula: Scula | null, banca = false): string {
  if (contract.numeScurt) {
    const ext = contract.extensie.toUpperCase();
    if (banca) return `CV${index + 1}B.${ext}`;
    return scula ? `CV${index + 1}T${scula.numar}.${ext}` : `CNCVS2.${ext}`;
  }
  const baza = bazaFisier(origine);
  if (banca) return `${baza}-${index + 1}-banca.${contract.extensie}`;
  return scula ? `${baza}-${index + 1}-T${scula.numar}.${contract.extensie}` : `${baza}.${contract.extensie}`;
}

export async function sha256Hex(octeti: Uint8Array<ArrayBuffer>): Promise<string> {
  const rezumat = await crypto.subtle.digest('SHA-256', octeti);
  return [...new Uint8Array(rezumat)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Amprenta octeților scriși de post (ASCII strict: altfel, nimic). Octeții nu se copiază. */
async function codifica(
  r: { readonly octeti: Uint8Array<ArrayBuffer>; readonly ascii: boolean; readonly linii: number; readonly aproximari: number; readonly sectiuni: readonly Sectiune[] },
  contract: Contract,
): Promise<ProgramExportat | null> {
  if (!r.ascii) return null;
  return {
    octeti: r.octeti, sha256: await sha256Hex(r.octeti), linii: r.linii, extensie: contract.extensie, aproximari: r.aproximari, sectiuni: r.sectiuni,
    cutie: cutiaProgramului(r.octeti, contract.comentariu),
  };
}

/**
 * Exportul: `fisiere` sunt fișierele de descărcat (unul, sau câte unul pe sculă cu strategia `fisiere-separate`), iar
 * `exportat` e primul dintre ele (singurul, în afara fișierelor separate).
 */
export async function exporta(
  program: Program, montaj: Montaj, contract: Contract, optiuni: OptiuniPost,
): Promise<
  | { readonly ok: true; readonly exportat: ProgramExportat; readonly fisiere: readonly FisierExportat[] }
  | { readonly ok: false; readonly motiv: string }
> {
  const ascii = { ok: false, motiv: 'programul conține caractere în afara ASCII' } as const;
  if (optiuni.strategieScula === 'fisiere-separate') {
    const r = posteazaPeScule(program, montaj, contract, optiuni);
    if (!r.ok) return r;
    const fisiere: FisierExportat[] = [];
    for (const f of r.fisiere) {
      const c = await codifica(f, contract);
      if (!c) return ascii;
      fisiere.push({
        ...c, scula: f.scula, nume: numeFisier(contract, montaj.origine, fisiere.length, f.scula, f.banca === true),
        ...(f.banca ? { banca: true as const } : {}),
      });
    }
    const prim = fisiere[0];
    if (!prim) return { ok: false, motiv: 'programul n-are nicio tăiere' };
    return { ok: true, exportat: prim, fisiere };
  }
  const r = posteaza(program, montaj, contract, optiuni);
  if (!r.ok) return r;
  const c = await codifica(r, contract);
  if (!c) return ascii;
  return { ok: true, exportat: c, fisiere: [{ ...c, scula: null, nume: numeFisier(contract, montaj.origine, 0, null) }] };
}
