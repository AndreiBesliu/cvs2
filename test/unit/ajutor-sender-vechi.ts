/**
 * Încărcarea senderului de dinainte de felia 18.1↑h-16 (ADR 0324), copiată neschimbată din `src/machine/program.ts`, ca
 * martor: încărcarea pe octeți trebuie să dea exact refuzul, liniile, costurile și barierele de aici, pe orice program.
 * Nu se schimbă: e oracolul probei `sender.octeti.test.ts`.
 */
import { bariereLinie, LUNGIME_MAXIMA_LINIE, linieCurata, type Bariera, type CodRefuzProgram } from '../../src/machine/program.ts';

export type LinieVeche = { readonly index: number; readonly text: string; readonly cost: number; readonly bariera: readonly Bariera[] | null };
export type RezultatVechi =
  | { readonly ok: true; readonly program: { readonly octeti: Uint8Array; readonly sha256: string; readonly linii: readonly LinieVeche[]; readonly wcs: string } }
  | { readonly ok: false; readonly cod: CodRefuzProgram; readonly linie: number | null };

async function sha256(octeti: Uint8Array): Promise<string> {
  const copie = new Uint8Array(octeti);
  const r = await crypto.subtle.digest('SHA-256', copie);
  return [...new Uint8Array(r)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function incarcaProgramVechi(
  octeti: Uint8Array, opt: { readonly sursa: 'export' | 'fisier'; readonly sha256?: string },
): Promise<RezultatVechi> {
  if (octeti.length === 0) return { ok: false, cod: 'gol', linie: null };
  let text = '';
  for (const b of octeti) text += String.fromCharCode(b);
  const linii = text.split('\n');
  const finala = linii.pop();
  if (finala !== '') return { ok: false, cod: 'fara-final', linie: linii.length };
  let wcs: string | null = null;
  const rezultat: LinieVeche[] = [];
  for (const [i, l] of linii.entries()) {
    for (let k = 0; k < l.length; k++) if (l.charCodeAt(k) > 0x7f) return { ok: false, cod: 'non-ascii', linie: i };
    if (l.includes('\r')) return { ok: false, cod: 'cr', linie: i };
    if (l.length > LUNGIME_MAXIMA_LINIE) return { ok: false, cod: 'linie-lunga', linie: i };
    const c = linieCurata(l);
    const b = bariereLinie(c);
    if (b.includes('M6') && opt.sursa === 'fisier') return { ok: false, cod: 'm6-strain', linie: i };
    const w = /G5([4-9])(?![\d.])/.exec(c);
    if (w && wcs === null) wcs = `G5${w[1] ?? ''}`;
    // O mișcare (G0–G3 sau un cuvânt de axă) înaintea oricărui WCS: regula 11.
    if (wcs === null && (/G0*[0-3](?![\d.])/.test(c) || /[XYZABC][-+.\d]/.test(c))) return { ok: false, cod: 'fara-wcs', linie: i };
    rezultat.push({ index: i, text: l, cost: l.length + 1, bariera: b.length > 0 ? b : null });
  }
  if (wcs === null) return { ok: false, cod: 'fara-wcs', linie: null };
  const amprenta = await sha256(octeti);
  if (opt.sha256 !== undefined && opt.sha256 !== amprenta) return { ok: false, cod: 'hash', linie: null };
  return { ok: true, program: { octeti, sha256: amprenta, linii: rezultat, wcs } };
}
