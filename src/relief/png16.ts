/**
 * PNG-ul pe 16 biți al reliefului (ADR 0322, felia 18.1↑g), în `src/relief` (îl folosește workerul reliefului, care nu importă
 * ușile): scriitorul unei imagini gri pe 16 biți (cu textul și scara) și un
 * cititor pentru ce browserul nu dă (el decodează orice PNG pe 8 biți): tipurile de culoare 0, 2, 4, 6, pe 8 și 16 biți, filtrele
 * 0–4, fără întrețesere (refuzată). Compresia prin `CompressionStream` / `DecompressionStream`, deci aceeași în Node și în
 * browser. Cititorul dă sursa reliefului (`gri`: luminanța sau un canal), rând cu rând, din octeții desfăcuți și defiltrați pe
 * loc (ADR 0158, felia 3.By-2), sau, la cerere (`rgba`), pixelii toți, scalați la 0 … 255 (cu zecimale la 16 biți), ca pixelii
 * unei imagini decodate de browser.
 */
import { gri, type Sursa } from './imagine.ts';

/** CRC-32 al PNG-ului (polinomul 0xEDB88320), aici: relieful nu importă ușile (`src/io/crc32.ts` face același calcul). */
const TABEL_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (const x of b) c = (TABEL_CRC[(c ^ x) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const SEMNATURA = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export type PngCitit = {
  readonly latime: number; readonly inaltime: number; readonly adancime: 8 | 16;
  /** RGBA, rândurile de sus în jos, fiecare eșantion scalat la 0 … 255; făcut întreg abia când e cerut (probele). */
  readonly rgba: Float64Array;
  /** Valorile gri ale sursei (ADR 0311 §2), în grila cu j în sus, ca `gri(rgba, …)`, fără RGBA-ul întreg. */
  readonly gri: (sursa: Sursa) => Float64Array;
  /** Metadatele aplicației (blocul `tEXt` cu cheia `cncvs2-relief`, cel mult 4 096 de octeți); restul nu se citesc. */
  readonly text: Readonly<Record<string, string>>;
  /** Pixelii pe metru din `pHYs` (în metri), dacă are. */
  readonly pixeliPeMetru: number | null;
};

export type EroarePng =
  | { readonly eroare: 'semnatura' | 'nesprijinit' | 'intretesut' | 'stricat' | 'prea-multe-blocuri' }
  | { readonly eroare: 'prea-mare' | 'prea-multi-octeti'; readonly latime: number; readonly inaltime: number };

/**
 * Plafonul octeților desfăcuți (ADR 0158): cât un RGB pe 16 biți la latura maximă a reliefului, ~384 MiB; un RGBA pe 16 biți
 * intră până la ~50 de milioane de pixeli.
 */
export const OCTETI_DESFACUTI_MAXIMI = 8192 * (8192 * 6 + 1);
/** Singurul bloc `tEXt` citit (metadatele aplicației) și cât poate avea; restul se sar fără să fie decodate. */
const CHEIE_TEXT = 'cncvs2-relief';
const TEXT_MAXIM = 4096;
/** Cele mai multe blocuri ale unui PNG: un scriitor obișnuit pune IDAT-uri de 8 kB, deci sute de MB stau sub el. */
export const BLOCURI_MAXIME = 200_000;

/** Cât poate trece un IDAT desfăcut peste cât cere antetul (se ignoră, ca până acum); peste el, o bombă zlib. */
const SURPLUS_MAXIM = 1 << 20;

/**
 * Desface zlib în cel mult `n` octeți, puși direct într-un singur tablou (fără bucăți ținute); ce trece cu cel mult
 * `SURPLUS_MAXIM` se ignoră, mai mult oprește fluxul și aruncă. Mai puțin de `n` dă un tablou mai scurt.
 */
async function desfa(parti: Uint8Array[], n: number): Promise<Uint8Array> {
  const r = new Blob(parti as Uint8Array<ArrayBuffer>[]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const out = new Uint8Array(n);
  let total = 0;
  for (;;) {
    const x = await r.read();
    if (x.done) break;
    if (total + x.value.length > n + SURPLUS_MAXIM) { await r.cancel(); throw new Error('surplus'); }
    if (total < n) out.set(x.value.subarray(0, n - total), total);
    total += x.value.length;
  }
  return total < n ? out.subarray(0, total) : out;
}

async function prinFlux(b: Uint8Array, flux: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([b.slice()]).stream().pipeThrough(flux)).arrayBuffer());
}

const latin1 = (b: Uint8Array): string => { let s = ''; for (const x of b) s += String.fromCharCode(x); return s; };

/** Adâncimea unui PNG din antetul lui (8, 16 …), ori null dacă nu e un PNG. */
export function adancimePng(o: Uint8Array): number | null {
  if (o.length < 33 || !SEMNATURA.every((b, k) => o[k] === b) || latin1(o.subarray(12, 16)) !== 'IHDR') return null;
  return o[24] ?? null;
}

const paeth = (a: number, b: number, c: number): number => {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/**
 * Citește un PNG (vezi capul fișierului) sau spune de ce nu. Cu `laturaMaxima`, o imagine mai mare (după antetul ei) se
 * refuză înaintea desfacerii; la fel una ale cărei rânduri ar trece de plafonul octeților desfăcuți.
 */
export async function citestePng(
  o: Uint8Array, plafoane: { readonly laturaMaxima?: number; readonly octetiDesfacuti?: number; readonly blocuriMaxime?: number } = {},
): Promise<PngCitit | EroarePng> {
  if (o.length < 8 || !SEMNATURA.every((b, k) => o[k] === b)) return { eroare: 'semnatura' };
  const v = new DataView(o.buffer, o.byteOffset, o.byteLength);
  let latime = 0, inaltime = 0, adancime = 0, tip = -1, intretesut = 0, ppm: number | null = null;
  const idat: Uint8Array[] = [];
  let valoare: Uint8Array | undefined;
  let blocuri = 0, capete = 0;
  for (let i = 8; i + 12 <= o.length;) {
    if (++blocuri > (plafoane.blocuriMaxime ?? BLOCURI_MAXIME)) return { eroare: 'prea-multe-blocuri' };
    const n = v.getUint32(i), t = latin1(o.subarray(i + 4, i + 8));
    if (i + 12 + n > o.length) return { eroare: 'stricat' };
    const d = o.subarray(i + 8, i + 8 + n);
    if (t === 'IHDR') {
      // Un PNG are un singur IHDR; al doilea ar ocoli verificarea din antet a reliefului (felia 3.By-5).
      if (++capete > 1) return { eroare: 'stricat' };
      latime = v.getUint32(i + 8); inaltime = v.getUint32(i + 12);
      adancime = d[8] ?? 0; tip = d[9] ?? -1; intretesut = d[12] ?? 0;
    } else if (t === 'IDAT') { if (n > 0) idat.push(d); }
    else if (t === 'tEXt') {
      const z = CHEIE_TEXT.length;
      if (d[z] === 0 && latin1(d.subarray(0, z)) === CHEIE_TEXT && d.length - z - 1 <= TEXT_MAXIM) valoare = d.subarray(z + 1);
    } else if (t === 'pHYs' && n === 9 && d[8] === 1) ppm = v.getUint32(i + 8);
    else if (t === 'IEND') break;
    i += 12 + n;
  }
  if (!(latime > 0 && inaltime > 0)) return { eroare: 'stricat' };
  const text: Record<string, string> = valoare ? { [CHEIE_TEXT]: latin1(valoare) } : {};
  const latura = plafoane.laturaMaxima ?? Infinity;
  if (latime > latura || inaltime > latura) return { eroare: 'prea-mare', latime, inaltime };
  if (intretesut !== 0) return { eroare: 'intretesut' };
  const canale = ({ 0: 1, 2: 3, 4: 2, 6: 4 } as Readonly<Record<number, number>>)[tip];
  if (!canale || (adancime !== 8 && adancime !== 16)) return { eroare: 'nesprijinit' };
  const oct = adancime / 8, bpp = canale * oct, pas = latime * bpp, rand = pas + 1;
  if (inaltime * rand > (plafoane.octetiDesfacuti ?? OCTETI_DESFACUTI_MAXIMI)) return { eroare: 'prea-multi-octeti', latime, inaltime };
  let brut: Uint8Array;
  try { brut = await desfa(idat, inaltime * rand); } catch { return { eroare: 'stricat' }; }
  if (brut.length < inaltime * rand) return { eroare: 'stricat' };
  // Defiltrarea pe loc: rândul de deasupra e deja defiltrat, octetul de filtru rămâne la începutul fiecărui rând.
  for (let y = 0; y < inaltime; y++) {
    const f = brut[y * rand] ?? 0, q = y * rand + 1;
    if (f > 4) return { eroare: 'stricat' };
    for (let x = 0; x < pas; x++) {
      const r = brut[q + x] ?? 0;
      const a = x >= bpp ? brut[q + x - bpp] ?? 0 : 0, b = y > 0 ? brut[q + x - rand] ?? 0 : 0;
      const c = x >= bpp && y > 0 ? brut[q + x - rand - bpp] ?? 0 : 0;
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : paeth(a, b, c);
      brut[q + x] = (r + pred) & 255;
    }
  }
  const maxim = adancime === 16 ? 65535 : 255, gris = canale <= 2, alfa = canale === 2 || canale === 4;
  /** Rândul `y` ca RGBA, în `out` de la `de`. */
  const randRgba = (y: number, out: Float64Array, de: number): void => {
    const q = y * rand + 1;
    const es = (k: number, c: number): number => {
      const p = q + k * bpp + c * oct;
      return (oct === 2 ? ((brut[p] ?? 0) << 8) | (brut[p + 1] ?? 0) : brut[p] ?? 0) * 255 / maxim;
    };
    for (let k = 0; k < latime; k++) {
      const r = es(k, 0), g = gris ? r : es(k, 1), bl = gris ? r : es(k, 2), t = de + 4 * k;
      out[t] = r; out[t + 1] = g; out[t + 2] = bl;
      out[t + 3] = alfa ? es(k, canale - 1) : 255;
    }
  };
  let intreg: Float64Array | undefined;
  return {
    latime, inaltime, adancime: adancime === 16 ? 16 : 8, text, pixeliPeMetru: ppm,
    get rgba(): Float64Array {
      if (!intreg) {
        intreg = new Float64Array(latime * inaltime * 4);
        for (let y = 0; y < inaltime; y++) randRgba(y, intreg, 4 * latime * y);
      }
      return intreg;
    },
    gri: (sursa) => {
      const out = new Float64Array(latime * inaltime), unRand = new Float64Array(4 * latime);
      for (let y = 0; y < inaltime; y++) {
        randRgba(y, unRand, 0);
        out.set(gri(unRand, latime, 1, sursa), (inaltime - 1 - y) * latime);
      }
      return out;
    },
  };
}

function bloc(tip: string, d: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + d.length), v = new DataView(out.buffer);
  v.setUint32(0, d.length);
  for (let k = 0; k < 4; k++) out[4 + k] = tip.charCodeAt(k);
  out.set(d, 8);
  v.setUint32(8 + d.length, crc32(out.subarray(4, 8 + d.length)));
  return out;
}

/**
 * PNG gri pe 16 biți din eșantioanele `v` (rândurile de sus în jos), cu blocurile `tEXt` (doar latin-1) și, opțional, `pHYs`
 * (pixelii pe metru, pe ambele axe). Rândurile cu filtrul 0.
 */
export async function scriePngGri16(
  v: Uint16Array, latime: number, inaltime: number, o: { readonly text?: Readonly<Record<string, string>>; readonly pixeliPeMetru?: number } = {},
): Promise<Uint8Array> {
  const cap = new Uint8Array(13), vc = new DataView(cap.buffer);
  vc.setUint32(0, latime); vc.setUint32(4, inaltime); cap[8] = 16; cap[9] = 0;
  const pas = 1 + 2 * latime, brut = new Uint8Array(inaltime * pas);
  for (let y = 0; y < inaltime; y++) {
    for (let x = 0; x < latime; x++) {
      const s = v[y * latime + x] ?? 0, q = y * pas + 1 + 2 * x;
      brut[q] = s >> 8; brut[q + 1] = s & 255;
    }
  }
  const parti: Uint8Array[] = [Uint8Array.from(SEMNATURA), bloc('IHDR', cap)];
  if (o.pixeliPeMetru !== undefined) {
    const d = new Uint8Array(9), vd = new DataView(d.buffer);
    vd.setUint32(0, Math.round(o.pixeliPeMetru)); vd.setUint32(4, Math.round(o.pixeliPeMetru)); d[8] = 1;
    parti.push(bloc('pHYs', d));
  }
  for (const [k, t] of Object.entries(o.text ?? {})) {
    const s = `${k}\0${t}`, d = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) d[i] = s.charCodeAt(i) & 255;
    parti.push(bloc('tEXt', d));
  }
  parti.push(bloc('IDAT', await prinFlux(brut, new CompressionStream('deflate'))), bloc('IEND', new Uint8Array(0)));
  let n = 0;
  for (const x of parti) n += x.length;
  const out = new Uint8Array(n);
  let p = 0;
  for (const x of parti) { out.set(x, p); p += x.length; }
  return out;
}
