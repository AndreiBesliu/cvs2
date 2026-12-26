/**
 * Programul unui caz din `ajutor-buzunar-legare.ts`, exportat ca la Exportă, cu oracolul buzunarului judecat pe G-code (felia
 * 3.Bt-6). Stă separat de forme, ca probele care nu cer oracolul să nu-l încarce.
 */
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { judecaBuzunarele, type DocumentOracol } from '../oracles/buzunar.ts';
import { docCaz, type Caz, type Liber } from './ajutor-buzunar-legare.ts';

/** Programul cazului se face (fără refuz), iar oracolul buzunarului nu găsește nimic pe G-code-ul exportat. */
export async function programCurat(caz: Caz, k: number, coborare: Liber): Promise<string> {
  const r = incarca(docCaz(caz, k, coborare));
  if (!r.ok) assert.fail(r.motiv);
  const j = programDinDocument(r.doc);
  if (!j.ok) assert.fail(j.motiv);
  const e = await calculeazaExportul(r.doc, { origine: 'stanga-jos', z0: 'sus' });
  if (!e.ok) assert.fail(e.motiv);
  const text = textProgram(e.program);
  const o = judecaBuzunarele({ document: r.doc as unknown as DocumentOracol, program: text, montaj: { origine: 'stanga-jos', z0: 'sus' } });
  assert.deepEqual(o.refuz, []);
  assert.deepEqual(o.probleme.map((p) => `${p.fel} ${p.buzunar}: ${p.mesaj}`), []);
  return text;
}
