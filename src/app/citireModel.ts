/**
 * Citirea unui fișier de model 3D (ADR 0350 §5, felia 20.1↑e), partea din fereastră: formatul după antet, apoi după nume
 * (felia 20.1↑e-2), iar la un 3MF arhiva desfăcută aici (cititorul `.zip` al aplicației, `src/extensii/zip.ts`), ca workerul
 * să primească doar părțile de model: cea principală (`3D/3dmodel.model`, ori ținta relației `3dmodel` din `_rels/.rels`) și
 * celelalte (`.model`), pentru componentele cu `p:path`. Cititoarele formatelor stau în `src/model3d/`.
 */
import { citesteZip } from '../extensii/zip.ts';
import type { CerereModel } from '../jobs/calculModel.ts';
import { caleParte, citeste3mf } from '../model3d/trimf.ts';
import { citesteObj } from '../model3d/obj.ts';
import { citeste3ds } from '../model3d/model3ds.ts';
import { citesteVrml } from '../model3d/vrml.ts';
import { citesteDxf3d } from '../model3d/dxf3d.ts';
import { CUVANT_MAXIM, OCTETI_MAXIMI } from '../model3d/retea.ts';
import { citesteStl, type ModelCitit, type MotivStl } from '../model3d/stl.ts';

export type FormatModel = 'stl' | 'cvd' | 'obj' | '3mf' | '3ds' | 'vrml' | 'dxf';

/**
 * Formatul unui model: după antet (o arhivă ZIP e un 3MF; un STL binar, după mărime; „solid” la început, un STL text), apoi
 * după extensie; un `.cvd` rămâne după nume (antetul lui îl judecă cititorul). Fără octeți, doar după extensie. Un STL fără
 * extensie, după tipul MIME, rămâne al apelantului (`esteModel`).
 */
export function formatModel(nume: string, octeti?: Uint8Array): FormatModel | null {
  const m = /\.(stl|cvd|obj|3mf|3ds|wrl|wrz|vrml|dxf)$/i.exec(nume), e = m?.[1]!.toLowerCase();
  const dupaNume = e === undefined ? null : e === 'wrl' || e === 'wrz' || e === 'vrml' ? 'vrml' : e as FormatModel;
  if (dupaNume === 'cvd' || !octeti) return dupaNume;
  const o = octeti;
  if (o.length >= 84 && 84 + 50 * new DataView(o.buffer, o.byteOffset, o.byteLength).getUint32(80, true) === o.length) return 'stl';
  if (o[0] === 0x50 && o[1] === 0x4b && o[2] === 0x03 && o[3] === 0x04) return '3mf';
  // Un 3DS (felia 20.1↑i-1): bucata principală, 0x4D4D, cu lungimea ei, cel mult cât fișierul.
  if (o.length >= 6 && o[0] === 0x4d && o[1] === 0x4d && new DataView(o.buffer, o.byteOffset, o.byteLength).getUint32(2, true) <= o.length) return '3ds';
  let i = o[0] === 0xef && o[1] === 0xbb && o[2] === 0xbf ? 3 : 0;
  // Un VRML (felia 20.1↑i-2): antetul „#VRML”; unul comprimat (gzip) rămâne după nume.
  if (new TextDecoder().decode(o.subarray(i, i + 5)) === '#VRML') return 'vrml';
  while (i < o.length && (o[i] === 0x20 || (o[i]! >= 0x09 && o[i]! <= 0x0d))) i++;
  if (new TextDecoder().decode(o.subarray(i, i + 6)).match(/^solid(?![\w])/)) return 'stl';
  return dupaNume;
}

const INCEPUT_RELATIE = /<Relationship(?![A-Za-z0-9_])/gi;
/** Cât poate avea `_rels/.rels` (unul obișnuit are sub 1 kB). */
const RELS_MAXIM = 8 * (1 << 20);

/** Etichetele `<Relationship …>`, în timp liniar (un `<Relationship[^>]*>` căuta pătratic într-un fișier fără `>`). */
function* relatii(text: string): Generator<string> {
  INCEPUT_RELATIE.lastIndex = 0;
  for (let m = INCEPUT_RELATIE.exec(text); m; m = INCEPUT_RELATIE.exec(text)) {
    const q = text.indexOf('>', m.index);
    if (q < 0) return;
    yield text.slice(m.index, q + 1);
    INCEPUT_RELATIE.lastIndex = q + 1;
  }
}

/** Numele unei intrări, citit ca UTF-8 (arhiva îl dă octet cu octet); ce nu e UTF-8 rămâne cum e. */
function numeUtf8(s: string): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0)));
  } catch {
    return s;
  }
}

/**
 * Partea de model a unui 3MF și celelalte părți de model ale arhivei (`.model`, după `caleParte`), sau motivul refuzului
 * (o arhivă stricată, fără model, prea mare).
 */
export async function parteModel3mf(octeti: Uint8Array): Promise<
  | { readonly ok: true; readonly model: Uint8Array<ArrayBuffer>; readonly cale: string; readonly parti: Readonly<Record<string, Uint8Array<ArrayBuffer>>> }
  | { readonly ok: false; readonly motiv: MotivStl }> {
  const z = await citesteZip(octeti, { fisiere: 10_000, octetiFisier: OCTETI_MAXIMI, octetiTotal: OCTETI_MAXIMI });
  if (!z.ok) return { ok: false, motiv: z.motiv === 'prea-mare' || z.motiv === 'prea-multe' ? 'prea-mare' : 'format' };
  // Un nume de intrare peste `CUVANT_MAXIM` nu poate fi arătat de nicio parte (și ar strica `Map`-ul, ADR 0158).
  const dupa = new Map(z.intrari.filter((i) => i.nume.length <= CUVANT_MAXIM).map((i) => [caleParte(numeUtf8(i.nume)), i.octeti]));
  let cale = '3d/3dmodel.model';
  const rels = dupa.get('_rels/.rels');
  if (rels) {
    if (rels.length > RELS_MAXIM) return { ok: false, motiv: 'format' };
    const text = new TextDecoder().decode(rels);
    for (const r of relatii(text)) {
      const tip = /\bType\s*=\s*["']([^"']*)["']/i.exec(r)?.[1] ?? '', tinta = /\bTarget\s*=\s*["']([^"']*)["']/i.exec(r)?.[1];
      if (tinta !== undefined && /\/3dmodel$/i.test(tip)) { cale = caleParte(tinta); break; }
    }
  }
  const model = dupa.get(cale);
  if (!model) return { ok: false, motiv: 'format' };
  const parti: Record<string, Uint8Array<ArrayBuffer>> = {};
  for (const [c, o] of dupa) if (c !== cale && c.endsWith('.model')) parti[c] = new Uint8Array(o);
  return { ok: true, model: new Uint8Array(model), cale, parti };
}

/**
 * Un VRML comprimat cu gzip (`.wrz`, sau un `.wrl` scris așa de multe programe) se desface întâi, cu plafonul octeților; unul
 * necomprimat trece neschimbat. O arhivă stricată e `format`.
 */
export async function desfaGzip(octeti: Uint8Array): Promise<{ readonly octeti: Uint8Array<ArrayBuffer> } | { readonly refuz: MotivStl }> {
  if (octeti[0] !== 0x1f || octeti[1] !== 0x8b) return { octeti: new Uint8Array(octeti) };
  const bucati: Uint8Array[] = [];
  let total = 0;
  try {
    const r = new Blob([new Uint8Array(octeti)]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      total += value.length;
      if (total > OCTETI_MAXIMI) { await r.cancel(); return { refuz: 'prea-mare' }; }
      bucati.push(value);
    }
  } catch {
    return { refuz: 'format' };
  }
  const tot = new Uint8Array(total);
  let p = 0;
  for (const b of bucati) { tot.set(b, p); p += b.length; }
  return { octeti: tot };
}

/** Cererea de citire a workerului pentru fișierul `nume`, sau refuzul (la un 3MF: arhiva desfăcută întâi). */
export async function cerereCitire(nume: string, octeti: Uint8Array): Promise<CerereModel | { readonly refuz: MotivStl }> {
  const format = formatModel(nume, octeti) ?? 'stl';
  if (format === 'vrml') {
    const d = await desfaGzip(octeti);
    return 'refuz' in d ? d : { tip: 'citeste', format, fisier: d.octeti };
  }
  if (format !== '3mf') return { tip: 'citeste', format, fisier: new Uint8Array(octeti) };
  const p = await parteModel3mf(octeti);
  return p.ok ? { tip: 'citeste', format: '3mf', fisier: p.model, cale: p.cale, ...(Object.keys(p.parti).length > 0 ? { parti: p.parti } : {}) } : { refuz: p.motiv };
}

/**
 * Cheia textului unui refuz la citire, după formatul fișierului (doar „formatul” diferă). „prea-mare” are două texte: cu
 * numărul triunghiurilor, când cititorul îl știe (un STL binar), și fără, când nu-l știe (felia 20.1↑e-2).
 */
export function cheieRefuzCitire(format: FormatModel, motiv: MotivStl, triunghiuri?: number):
  | 'import.model.refuz.format' | 'import.model.refuz.format-obj' | 'import.model.refuz.format-3mf' | 'import.model.refuz.format-3ds' | 'import.model.refuz.format-vrml' | 'import.model.refuz.format-dxf' | 'import.model.refuz.prea-mare'
  | 'import.model.refuz.prea-mare-fisier' | 'import.model.refuz.prea-repetat' | 'import.model.refuz.prea-complex' | 'import.model.refuz.fara-triunghiuri' {
  if (motiv === 'prea-mare') return triunghiuri === undefined ? 'import.model.refuz.prea-mare-fisier' : 'import.model.refuz.prea-mare';
  if (motiv === 'prea-repetat') return 'import.model.refuz.prea-repetat';
  if (motiv === 'prea-complex') return 'import.model.refuz.prea-complex';
  if (motiv === 'fara-triunghiuri') return 'import.model.refuz.fara-triunghiuri';
  return format === 'dxf' ? 'import.model.refuz.format-dxf' : format === 'vrml' ? 'import.model.refuz.format-vrml' : format === '3ds' ? 'import.model.refuz.format-3ds' : format === 'obj' ? 'import.model.refuz.format-obj' : format === '3mf' ? 'import.model.refuz.format-3mf' : 'import.model.refuz.format';
}

/** Un fișier citit pe drumul aplicației, fără worker (probele corpusului). */
export async function citesteFisierModel(format: Exclude<FormatModel, 'cvd'>, octeti: Uint8Array): Promise<ModelCitit> {
  if (format === 'stl') return citesteStl(octeti);
  if (format === 'obj') return citesteObj(octeti);
  if (format === '3ds') return citeste3ds(octeti);
  if (format === 'dxf') return citesteDxf3d(octeti);
  if (format === 'vrml') { const d = await desfaGzip(octeti); return 'refuz' in d ? { ok: false, motiv: d.refuz } : citesteVrml(d.octeti); }
  const p = await parteModel3mf(octeti);
  return p.ok ? citeste3mf(p.model, {}, p.parti, p.cale) : { ok: false, motiv: p.motiv };
}
