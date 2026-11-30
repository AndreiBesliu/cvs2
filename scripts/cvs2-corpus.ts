/**
 * Corpusul fișierului `.cvs2` (ADR 0370 §3, felia 15.C↑b-1): trei fișiere scrise de aplicație (`scrieCvs2`) în dosarul dat.
 * Oracolul independent (`test/oracles-py/cvs2_fisier.py`: `zipfile`, `hashlib`, `json`, nimic din `src/`) le recitește și le
 * compară cu descrierea de mai jos, scrisă acolo încă o dată, pe hârtie. Apoi oracolul scrie el două fișiere, cu `zipfile`
 * (comprimate, cu altă ordine a intrărilor), iar `--verifica` le deschide cu cititorul aplicației (`citesteCvs2`).
 *
 * Descrierea:
 * - proiectul „Raft de cărți”, salvat pe 2026-11-29T18:30:00.000Z de aplicația `corpus`, cu schema 33;
 * - documentul: `{ "schema": 33, "nume": "Raft de cărți", "foi": [{ "latime": 300, "inaltime": 200, "grosime": 18 }],
 *   "piese": [] }`, ca JSON canonic (cheile sortate, fără spații);
 * - miniatura: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><path d="M0 0h300v200h-300z"/></svg>`;
 * - imaginea: octeții 0, 1, …, 255, de tipul `image/png`, 640 × 480 px;
 * - dala: „CVR1”, apoi octeții 0, 1, …, 15;
 * - harta: textul `{"dale":["<amprenta dalei>",null],"latime":2}`;
 * - rețeaua unui model 3D (felia 20.1↑c-6, ADR 0351 §1): „CVM1”, numărul triunghiurilor 1 (Uint32, little-endian), apoi
 *   triunghiul (0, 0, 0), (10, 0, 0), (0, 10, 5), ca nouă numere Float32 little-endian (44 de octeți).
 *
 * Fișierele: `proiect.cvs2` (cu toate), `fara-resurse.cvs2` (bifa „Fără imagini, reliefuri și modele 3D”), `gol.cvs2` (fără miniatură și
 * fără resurse).
 *
 * `--verifica`: `din-python.cvs2` (același proiect, scris de Python) se deschide și dă exact descrierea; `din-python-stricat.cvs2`
 * (dala cu un octet schimbat) e refuzat cu „amprenta” și calea dalei; `din-python-fara-dala.cvs2` (dala lipsește din arhivă) se
 * deschide, cu dala numită în `lipsa` (și cu celelalte trei resurse).
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caleResursa, citesteCvs2, scrieCvs2, type CerereCvs2, type ResursaCvs2 } from '../src/app/fisierCvs2.ts';
import { jsonCanonic } from '../src/model/jsonCanonic.ts';

const enc = new TextEncoder(), dec = new TextDecoder();
const sha = (o: Uint8Array): string => createHash('sha256').update(o).digest('hex');

const DOCUMENT = jsonCanonic({ schema: 33, nume: 'Raft de cărți', foi: [{ latime: 300, inaltime: 200, grosime: 18 }], piese: [] });
const MINIATURA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><path d="M0 0h300v200h-300z"/></svg>';
const IMAGINE = Uint8Array.from({ length: 256 }, (_, i) => i);
const DALA = new Uint8Array([0x43, 0x56, 0x52, 0x31, ...Array.from({ length: 16 }, (_, i) => i)]);
const HARTA = enc.encode(`{"dale":["${sha(DALA)}",null],"latime":2}`);
const RETEA = ((): Uint8Array => {
  const b = new DataView(new ArrayBuffer(44));
  [0x43, 0x56, 0x4d, 0x31].forEach((c, i) => b.setUint8(i, c));
  b.setUint32(4, 1, true);
  [0, 0, 0, 10, 0, 0, 0, 10, 5].forEach((x, i) => b.setFloat32(8 + 4 * i, x, true));
  return new Uint8Array(b.buffer);
})();
const RESURSE: readonly ResursaCvs2[] = [
  { fel: 'harta', amprenta: sha(HARTA), octeti: HARTA },
  { fel: 'imagine', amprenta: sha(IMAGINE), octeti: IMAGINE, tip: 'image/png', latimePx: 640, inaltimePx: 480 },
  { fel: 'dala', amprenta: sha(DALA), octeti: DALA },
  { fel: 'model', amprenta: sha(RETEA), octeti: RETEA },
];
const CERERE: CerereCvs2 = {
  nume: 'Raft de cărți', data: '2026-11-29T18:30:00.000Z', aplicatie: 'corpus', schema: 33, document: DOCUMENT, resurse: RESURSE,
  miniatura: MINIATURA, faraResurse: false,
};

function scrie(dosar: string): void {
  mkdirSync(dosar, { recursive: true });
  const fisiere: readonly (readonly [string, CerereCvs2])[] = [
    ['proiect.cvs2', CERERE],
    ['fara-resurse.cvs2', { ...CERERE, faraResurse: true }],
    ['gol.cvs2', { ...CERERE, resurse: [], miniatura: null }],
  ];
  for (const [nume, c] of fisiere) {
    const r = scrieCvs2(c);
    if (!r.ok) throw new Error(`${nume}: ${r.motiv}`);
    writeFileSync(join(dosar, nume), r.octeti);
    console.log(`${nume}: ${r.octeti.length} octeți`);
  }
}

function cere(conditie: boolean, mesaj: string): void {
  if (!conditie) throw new Error(mesaj);
}

async function verifica(dosar: string): Promise<void> {
  const sha256 = async (o: Uint8Array): Promise<string> => sha(o);
  const citeste = (nume: string) => citesteCvs2(new Uint8Array(readFileSync(join(dosar, nume))), sha256);

  const bun = await citeste('din-python.cvs2');
  cere(bun.ok, `din-python.cvs2 nu se deschide: ${bun.ok ? '' : bun.motiv}`);
  if (!bun.ok) return;
  cere(bun.document === DOCUMENT, 'documentul nu e cel descris');
  cere(bun.miniatura === MINIATURA, 'miniatura nu e cea descrisă');
  cere(bun.manifest.nume === 'Raft de cărți' && bun.manifest.schema === 33 && bun.manifest.aplicatie === 'python' && !bun.manifest.faraResurse, 'manifestul nu e cel descris');
  cere(bun.lipsa.length === 0 && bun.resurse.length === 4, `resursele: ${bun.resurse.length}, lipsă ${bun.lipsa.length}`);
  for (const r of RESURSE) {
    const g = bun.resurse.find((x) => x.fel === r.fel);
    cere(g !== undefined && g.amprenta === r.amprenta && g.octeti.length === r.octeti.length && g.octeti.every((x, i) => x === r.octeti[i]), `resursa ${r.fel} nu e cea descrisă`);
    if (r.fel === 'imagine') cere(g?.fel === 'imagine' && g.tip === r.tip && g.latimePx === r.latimePx && g.inaltimePx === r.inaltimePx, 'datele imaginii nu sunt cele descrise');
  }

  const stricat = await citeste('din-python-stricat.cvs2');
  cere(!stricat.ok && stricat.motiv === 'amprenta' && stricat.detaliu === caleResursa('dala', sha(DALA)), `fișierul stricat: ${JSON.stringify(stricat.ok ? 'deschis' : stricat)}`);

  const fara = await citeste('din-python-fara-dala.cvs2');
  cere(fara.ok && fara.resurse.length === 3 && fara.lipsa.length === 1 && fara.lipsa[0] === caleResursa('dala', sha(DALA)), 'dala lipsă nu e numită');
  console.log('fișierele scrise de Python: deschis, refuzat cu „amprenta”, deschis cu dala lipsă');
}

const arg = process.argv.slice(2);
if (arg[0] === '--verifica' && arg[1]) await verifica(arg[1]);
else if (arg[0] && !arg[0].startsWith('--')) scrie(arg[0]);
else {
  console.error('folosire: node scripts/cvs2-corpus.ts <dosar> | --verifica <dosar>');
  process.exit(2);
}
