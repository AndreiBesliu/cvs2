/**
 * Lipirea oracolelor cu aplicația (nu e un test): documentul oracolului dat aplicației prin ușă (`incarca`), cum îl
 * primește interfața, și programul exportat (`calculeazaExport`, cu confirmarea ieșirii din foaie când o cere). Doar
 * testele din `test/unit` îl importă; oracolele (`test/oracles`) rămân fără `src/`.
 */
import type { DocV4O, DocV5O, DocV6O, DocV7O, DocV8O, DocV9O, Liber } from '../oracles/document.ts';
import { textProgram } from '../../src/post/octeti.ts';

/** Versiunea schemei pe care o primește ușa aplicației (4 = ADR 0027, …, 8 = ADR 0032, 9 = ADR 0034, 10 = ADR 0037), aflată cu un document minim. */
export async function schemaAplicatiei(): Promise<number> {
  const { incarca } = await import('../../src/model/incarcare.ts');
  const r = incarca({
    schema: 4, rev: 0, piese: [], foi: [{ id: 'f1', stoc: { latime: 10, inaltime: 10, grosime: 1 }, instante: [] }],
  });
  return r.ok ? (r.doc as unknown as Liber)['schema'] as number : 3;
}

/**
 * Documentul dat aplicației, prin ușă (`incarca`). O aplicație mai veche decât documentul îl refuză; atunci primește
 * același document coborât cât se poate fără să piardă nimic din ce taie: un v9 fără nicio cale devine v8 (doar numărul,
 * ADR 0034 §3; un v9 CU căi nu se coboară), un v8 fără nicio degajare devine v7
 * (`colturi` scos), un v7 fără nicio intrare devine v6
 * (`intrari` scos), un v6 fără nicio rampă devine v5 (`rampa` scos), un v5 fără nicio ureche devine v4 (`urechi` scos),
 * un v4 devine v3 (`sens` scos; invariantele 1–8 nu depind de el). Un v8 CU degajări, un v7 CU intrări, un v6 CU rampă
 * sau un v5 CU urechi nu se coboară: refuzul ușii e o eroare.
 */
export async function pentruAplicatie<D>(doc: DocV4O | DocV5O | DocV6O | DocV7O | DocV8O | DocV9O): Promise<D> {
  const { incarca } = await import('../../src/model/incarcare.ts');
  const r = incarca(structuredClone(doc));
  if (r.ok) return r.doc as unknown as D;
  let jos = structuredClone(doc) as Liber;
  const operatii = (): Liber[] => (jos['piese'] as Liber[]).flatMap((p) => p['operatii'] as Liber[]);
  if (jos['schema'] === 9) {
    if (JSON.stringify(jos['piese']).includes('"tip":"cale"')) throw new Error(`incarca a refuzat un document v9 cu căi: ${String(r.motiv)}`);
    jos['schema'] = 8;
    const r8 = incarca(structuredClone(jos));
    if (r8.ok) return r8.doc as unknown as D;
  }
  if (jos['schema'] === 8) {
    if (operatii().some((o) => o['colturi'] !== null)) throw new Error(`incarca a refuzat un document v8 cu degajări: ${String(r.motiv)}`);
    jos['schema'] = 7;
    for (const o of operatii()) delete o['colturi'];
    const r7 = incarca(structuredClone(jos));
    if (r7.ok) return r7.doc as unknown as D;
  }
  if (jos['schema'] === 7) {
    if (operatii().some((o) => o['intrari'] !== null)) throw new Error(`incarca a refuzat un document v7 cu intrări: ${String(r.motiv)}`);
    jos['schema'] = 6;
    for (const o of operatii()) delete o['intrari'];
    const r6 = incarca(structuredClone(jos));
    if (r6.ok) return r6.doc as unknown as D;
  }
  if (jos['schema'] === 6) {
    if (operatii().some((o) => o['rampa'] !== null)) throw new Error(`incarca a refuzat un document v6 cu rampă: ${String(r.motiv)}`);
    jos['schema'] = 5;
    for (const o of operatii()) delete o['rampa'];
    const r5 = incarca(structuredClone(jos));
    if (r5.ok) return r5.doc as unknown as D;
  }
  if (jos['schema'] === 5) {
    if (operatii().some((o) => o['urechi'] !== null)) throw new Error(`incarca a refuzat un document v5 cu urechi: ${String(r.motiv)}`);
    jos['schema'] = 4;
    for (const o of operatii()) delete o['urechi'];
    const r4 = incarca(structuredClone(jos));
    if (r4.ok) return r4.doc as unknown as D;
    jos = structuredClone(jos);
  }
  const v3 = jos;
  v3['schema'] = 3;
  for (const p of v3['piese'] as Liber[]) for (const o of p['operatii'] as Liber[]) delete o['sens'];
  const r3 = incarca(v3);
  if (!r3.ok) throw new Error(`incarca a refuzat documentul: ${String(r.motiv)} / ${String(r3.motiv)}`);
  return r3.doc as unknown as D;
}

/**
 * `avertismente`: câmpul nou din ADR 0030 §3 (intrarea omisă pe o buclă); lipsă la o aplicație care nu-l scrie încă
 * (`null`, ca testele să poată spune diferența dintre „niciun avertisment” și „câmpul nu există”).
 */
export type IesireAplicatie =
  | { readonly ok: true; readonly text: string; readonly avertismente: readonly string[] | null }
  | { readonly ok: false; readonly motiv: string };

/**
 * Programul aplicației pentru un document v4 … v9 și un montaj, cu confirmarea ieșirii din foaie dacă o cere.
 * `supracursa` (ADR 0028 §2, mm) se dă exportului doar când e cerută (implicit, ca din interfață, nu se trimite).
 */
export async function programulAplicatiei(
  doc: DocV4O | DocV5O | DocV6O | DocV7O | DocV8O | DocV9O,
  montaj: { readonly origine: 'stanga-jos' | 'dreapta-jos' | 'dreapta-sus' | 'stanga-sus' | 'centru'; readonly z0: 'sus' | 'jos' },
  o: { readonly supracursa?: number } = {},
): Promise<IesireAplicatie> {
  const { calculeazaExport } = await import('../../src/ui/actiuniExportCalcul.ts');
  type DocApp = Parameters<typeof calculeazaExport>[0];
  type Optiuni = Parameters<typeof calculeazaExport>[1];
  const d = await pentruAplicatie<DocApp>(doc);
  const optiuni = (o.supracursa === undefined ? { ...montaj } : { ...montaj, supracursa: o.supracursa }) as Optiuni;
  let r = await calculeazaExport(d, optiuni);
  if (!r.ok && 'cereConfirmare' in r && r.cereConfirmare) r = await calculeazaExport(d, { ...optiuni, confirmareIesire: r.cereConfirmare });
  if (!r.ok) return { ok: false, motiv: r.motiv };
  const av = (r as { avertismente?: unknown }).avertismente;
  return { ok: true, text: textProgram(r.program), avertismente: Array.isArray(av) ? av.map(String) : null };
}
