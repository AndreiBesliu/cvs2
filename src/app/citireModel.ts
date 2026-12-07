/**
 * Citirea unui fișier de model 3D (ADR 0350 §5, felia 20.1↑e), partea din fereastră: formatul după nume, iar la un 3MF
 * arhiva desfăcută aici (cititorul `.zip` al aplicației, `src/extensii/zip.ts`), ca workerul să primească doar partea de
 * model (`3D/3dmodel.model`, ori ținta relației `3dmodel` din `_rels/.rels`). Cititoarele formatelor stau în `src/model3d/`.
 */
import { citesteZip } from '../extensii/zip.ts';
import type { CerereModel } from '../jobs/calculModel.ts';
import { citeste3mf } from '../model3d/trimf.ts';
import { citesteObj } from '../model3d/obj.ts';
import { OCTETI_MAXIMI } from '../model3d/retea.ts';
import { citesteStl, type ModelCitit, type MotivStl } from '../model3d/stl.ts';

export type FormatModel = 'stl' | 'cvd' | 'obj' | '3mf';

/** Formatul unui model, după extensie (un STL fără extensie, după tipul MIME, rămâne al apelantului: `esteModel`). */
export function formatModel(nume: string): FormatModel | null {
  const m = /\.(stl|cvd|obj|3mf)$/i.exec(nume);
  return m ? (m[1]!.toLowerCase() as FormatModel) : null;
}

const RELATIE_MODEL = /<Relationship\b[^>]*>/gi;

/** Partea de model a unui 3MF, sau motivul refuzului (o arhivă stricată, fără model, prea mare). */
export async function parteModel3mf(octeti: Uint8Array): Promise<{ readonly ok: true; readonly model: Uint8Array<ArrayBuffer> } | { readonly ok: false; readonly motiv: MotivStl }> {
  const z = await citesteZip(octeti, { fisiere: 10_000, octetiFisier: OCTETI_MAXIMI, octetiTotal: OCTETI_MAXIMI });
  if (!z.ok) return { ok: false, motiv: z.motiv === 'prea-mare' || z.motiv === 'prea-multe' ? 'prea-mare' : 'format' };
  const dupa = new Map(z.intrari.map((i) => [i.nume.replace(/^\/+/, '').toLowerCase(), i.octeti]));
  let cale = '3d/3dmodel.model';
  const rels = dupa.get('_rels/.rels');
  if (rels) {
    const text = new TextDecoder().decode(rels);
    for (const r of text.match(RELATIE_MODEL) ?? []) {
      const tip = /\bType\s*=\s*["']([^"']*)["']/i.exec(r)?.[1] ?? '', tinta = /\bTarget\s*=\s*["']([^"']*)["']/i.exec(r)?.[1];
      if (tinta !== undefined && /\/3dmodel$/i.test(tip)) { cale = tinta.replace(/^\/+/, '').toLowerCase(); break; }
    }
  }
  const model = dupa.get(cale);
  return model ? { ok: true, model: new Uint8Array(model) } : { ok: false, motiv: 'format' };
}

/** Cererea de citire a workerului pentru fișierul `nume`, sau refuzul (la un 3MF: arhiva desfăcută întâi). */
export async function cerereCitire(nume: string, octeti: Uint8Array): Promise<CerereModel | { readonly refuz: MotivStl }> {
  const format = formatModel(nume) ?? 'stl';
  if (format !== '3mf') return { tip: 'citeste', format, fisier: new Uint8Array(octeti) };
  const p = await parteModel3mf(octeti);
  return p.ok ? { tip: 'citeste', format: '3mf', fisier: p.model } : { refuz: p.motiv };
}

/** Cheia textului unui refuz la citire, după formatul fișierului (doar „formatul” diferă). */
export function cheieRefuzCitire(format: FormatModel, motiv: MotivStl):
  'import.model.refuz.format' | 'import.model.refuz.format-obj' | 'import.model.refuz.format-3mf' | 'import.model.refuz.prea-mare' | 'import.model.refuz.fara-triunghiuri' {
  if (motiv === 'prea-mare') return 'import.model.refuz.prea-mare';
  if (motiv === 'fara-triunghiuri') return 'import.model.refuz.fara-triunghiuri';
  return format === 'obj' ? 'import.model.refuz.format-obj' : format === '3mf' ? 'import.model.refuz.format-3mf' : 'import.model.refuz.format';
}

/** Un fișier citit pe drumul aplicației, fără worker (probele corpusului). */
export async function citesteFisierModel(format: Exclude<FormatModel, 'cvd'>, octeti: Uint8Array): Promise<ModelCitit> {
  if (format === 'stl') return citesteStl(octeti);
  if (format === 'obj') return citesteObj(octeti);
  const p = await parteModel3mf(octeti);
  return p.ok ? citeste3mf(p.model) : { ok: false, motiv: p.motiv };
}
