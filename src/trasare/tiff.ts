/**
 * Cititorul TIFF (ADR 0229): browserele nu decodează TIFF, deci workerul trasării îl citește singur. Antetul clasic (II și
 * MM), un IFD pe pagină (miniaturile, cu NewSubfileType bitul 0, nu sunt pagini); benzile sau plăcile, în ordinea planară 1
 * sau 2; compresiile fără (1), CCITT (2, 3, 4, prin `ccitt.ts`), LZW (5), Deflate (8, 32946; prin `DecompressionStream`,
 * al platformei) și PackBits (32773); predictorul orizontal (2); interpretările alb-e-zero, negru-e-zero, RGB, paleta și
 * CMYK; 1, 2, 4, 8 și 16 biți pe eșantion; alfa asociat sau nu; FillOrder 2; orientarea (eticheta 274). Ce nu știe refuză cu
 * numele lui (JPEG în TIFF, BigTIFF, virgula mobilă, YCbCr, CIELab …). O imagine peste plafon se reduce din mers, rând cu
 * rând (media blocurilor de k × k pixeli), deci o scanare mare nu se desface întreagă în memorie.
 *
 * Relieful (ADR 0322 §5.1, felia 18.1↑g-2) cere eșantioanele întregi: `decodeazaTiffExact` dă RGBA-ul la 0 … 255 fără
 * rotunjire (pe 16 biți, v · 255 / 65 535) și fără reducere, iar `marimeTiff` mărimea din antet, fără decodare.
 *
 * Pur, fără importuri din aplicație (regula `trasare-izolat`).
 */
import { decodeazaCcitt, EroareCcitt } from './ccitt.ts';
import type { ImagineRGBA } from './trasare.ts';

export type RezultatTiff =
  | {
    readonly ok: true; readonly img: ImagineRGBA;
    /** Mărimea imaginii din fișier, după orientare (cea decodată poate fi redusă). */
    readonly latime: number; readonly inaltime: number;
    /** Câte pagini are fișierul și care s-a citit (de la 1). */
    readonly pagini: number; readonly pagina: number;
    /** DPI-ul pe orizontală (după orientare), din XResolution / YResolution și ResolutionUnit; null: nespus. */
    readonly dpi: number | null;
  }
  | { readonly ok: false; readonly cod: 'stricat' | 'nesprijinit'; readonly detaliu: string; readonly pagini?: number };

/** Plafonul implicit al pixelilor decodați (cât al trasării, ADR 0220 §9). */
const MAX_IMPLICIT = 16_000_000;
/** Peste atâția pixeli, fișierul se refuză (o scanare A0 la 600 dpi are ~0,7 Gpx). */
const MAX_FISIER = 1_000_000_000;
/**
 * Mărimile unei pagini care fixează câtă memorie se cere (felia 3.Bx), oricât de mic ar fi fișierul: latura imaginii și a
 * plăcii, eșantioanele pe pixel și octeții unei benzi sau plăci. O scanare A0 la 600 dpi are ~20 000 × 28 000 pixeli (o
 * singură bandă în gri: 0,56 GB).
 */
const LATURA_MAXIMA = 200_000;
const ESANTIOANE_MAXIME = 16;
const BUCATA_MAXIMA = 1 << 30;

class Stricat extends Error {}
class Nesprijinit extends Error {}

/** Numele compresiilor pe care le refuză, pentru mesaj. */
const COMPRESII: Readonly<Record<number, string>> = {
  6: 'JPEG (vechi)', 7: 'JPEG', 34712: 'JPEG 2000', 34925: 'LZMA', 50000: 'ZSTD', 50001: 'WebP', 32809: 'ThunderScan',
  32895: 'IT8', 34661: 'JBIG', 34676: 'SGILog', 34677: 'SGILog24', 34892: 'JPEG fără pierderi',
};
const CITITE = new Set([1, 2, 3, 4, 5, 8, 32946, 32773]);
/** Etichetele citite (celelalte se sar: un profil ICC stricat nu strică imaginea). */
const ETICHETE = new Set([254, 255, 256, 257, 258, 259, 262, 266, 273, 274, 277, 278, 279, 282, 283, 284, 292, 293, 296, 317, 320,
  322, 323, 324, 325, 332, 338, 339]);
const MARIME: Readonly<Record<number, number>> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 13: 4 };

type Ifd = ReadonlyMap<number, readonly number[]>;

function citesteIfd(v: DataView, le: boolean, o: number): { readonly e: Ifd; readonly urm: number } {
  if (o < 8 || o + 2 > v.byteLength) throw new Stricat(`IFD-ul (${o}) e în afara fișierului`);
  const n = v.getUint16(o, le);
  if (o + 2 + 12 * n + 4 > v.byteLength) throw new Stricat(`IFD-ul (${o}) e tăiat`);
  const e = new Map<number, number[]>();
  for (let k = 0; k < n; k++) {
    const p = o + 2 + 12 * k, tag = v.getUint16(p, le), tip = v.getUint16(p + 2, le), cnt = v.getUint32(p + 4, le), m = MARIME[tip];
    if (!ETICHETE.has(tag) || m === undefined) continue;
    const off = m * cnt <= 4 ? p + 8 : v.getUint32(p + 8, le);
    if (off + m * cnt > v.byteLength) throw new Stricat(`eticheta ${tag} iese din fișier`);
    const val: number[] = new Array<number>(cnt);
    for (let i = 0; i < cnt; i++) {
      const q = off + i * m;
      switch (tip) {
        case 3: val[i] = v.getUint16(q, le); break;
        case 8: val[i] = v.getInt16(q, le); break;
        case 4: case 13: val[i] = v.getUint32(q, le); break;
        case 9: val[i] = v.getInt32(q, le); break;
        case 5: { const d = v.getUint32(q + 4, le); val[i] = d ? v.getUint32(q, le) / d : 0; break; }
        case 10: { const d = v.getInt32(q + 4, le); val[i] = d ? v.getInt32(q, le) / d : 0; break; }
        case 11: val[i] = v.getFloat32(q, le); break;
        case 12: val[i] = v.getFloat64(q, le); break;
        case 6: val[i] = v.getInt8(q); break;
        default: val[i] = v.getUint8(q);
      }
    }
    e.set(tag, val);
  }
  return { e, urm: v.getUint32(o + 2 + 12 * n, le) };
}

/** IFD-urile paginilor (fără miniaturi), în ordine; un lanț stricat după prima pagină se oprește acolo. */
function paginile(v: DataView, le: boolean, prima: number): number[] {
  const p: number[] = [], vazute = new Set<number>();
  let o = prima;
  while (o !== 0 && !vazute.has(o) && vazute.size < 10_000) {
    vazute.add(o);
    let ifd: ReturnType<typeof citesteIfd>;
    try { ifd = citesteIfd(v, le, o); } catch (err) { if (p.length === 0) throw err; break; }
    const nst = ifd.e.get(254)?.[0] ?? 0, st = ifd.e.get(255)?.[0] ?? 1;
    if ((nst & 1) === 0 && st !== 2) p.push(o);
    o = ifd.urm;
  }
  if (p.length === 0) p.push(prima);
  return p;
}

const INVERS = Uint8Array.from({ length: 256 }, (_, b) => { let r = 0; for (let j = 0; j < 8; j++) if (b & (1 << j)) r |= 0x80 >> j; return r; });

function packBits(d: Uint8Array, n: number): Uint8Array {
  const o = new Uint8Array(n);
  let i = 0, k = 0;
  while (i < d.length && k < n) {
    const c = ((d[i++] ?? 0) << 24) >> 24;
    if (c >= 0) for (let j = 0; j <= c && i < d.length; j++, i++) { if (k < n) o[k] = d[i] ?? 0; k++; }
    else if (c !== -128) { const b = d[i++] ?? 0; for (let j = 0; j < 1 - c; j++) { if (k < n) o[k] = b; k++; } }
  }
  return o;
}

/** LZW-ul din TIFF 6.0: coduri de 9–12 biți, de la bitul cel mai semnificativ, cu „schimbarea timpurie” a lățimii. */
function lzw(d: Uint8Array, n: number): Uint8Array {
  if (d.length >= 2 && d[0] === 0 && ((d[1] ?? 0) & 1) === 1) throw new Nesprijinit('LZW vechi (dinainte de TIFF 6.0)');
  const o = new Uint8Array(n), prefix = new Int32Array(4096), sufix = new Uint8Array(4096), lung = new Int32Array(4096), prim = new Uint8Array(4096);
  for (let i = 0; i < 256; i++) { prefix[i] = -1; sufix[i] = i; lung[i] = 1; prim[i] = i; }
  const nb = 8 * d.length;
  let k = 0, pos = 0, latime = 9, urm = 258, prec = -1;
  const scrie = (cod: number): void => {
    const m = lung[cod] ?? 0;
    for (let c = cod, p = k + m - 1; c >= 0 && p >= k; c = prefix[c] ?? -1, p--) if (p < n) o[p] = sufix[c] ?? 0;
    k += m;
  };
  while (k < n) {
    if (pos + latime > nb) break;
    const i = pos >> 3, w = (((d[i] ?? 0) << 16) | ((d[i + 1] ?? 0) << 8) | (d[i + 2] ?? 0)) >>> 0;
    const cod = (w >>> (24 - (pos & 7) - latime)) & ((1 << latime) - 1);
    pos += latime;
    if (cod === 257) break;
    if (cod === 256) { latime = 9; urm = 258; prec = -1; continue; }
    if (prec < 0) {
      if (cod > 255) throw new Stricat(`cod LZW ${cod} după Clear`);
      scrie(cod);
    } else if (cod <= urm && cod < 4096) {
      if (urm < 4096) {
        prefix[urm] = prec; lung[urm] = (lung[prec] ?? 0) + 1; prim[urm] = prim[prec] ?? 0;
        // Ultimul octet: primul al codului citit; la KwKwK (codul e chiar cel adăugat acum), al lui `prec`, pus mai sus.
        sufix[urm] = prim[cod] ?? 0;
        urm++;
      }
      scrie(cod);
    } else throw new Stricat(`cod LZW ${cod} peste tabelă (${urm})`);
    prec = cod;
    if (urm >= (1 << latime) - 1 && latime < 12) latime++;
  }
  return o;
}

/**
 * Exact `n` octeți dintr-un flux Deflate (cu zerouri după capătul lui): bucata are o mărime știută, iar ce e peste ea se tăia oricum (`laMarime`), deci
 * dezarhivarea se oprește acolo (felia 3.Bx: o bucată de câțiva KB se dezarhiva în gigaocteți).
 */
async function inflate(d: Uint8Array, n: number): Promise<Uint8Array> {
  const cititor = new Blob([new Uint8Array(d)]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const out = new Uint8Array(n);
  let total = 0;
  while (total < n) {
    const { done, value } = await cititor.read();
    if (done) return out;
    const loc = Math.min(value.length, n - total);
    out.set(value.subarray(0, loc), total);
    total += loc;
  }
  void cititor.cancel().catch(() => undefined);
  return out;
}

/** Exact `n` octeți: tăiați, sau completați cu zero. */
function laMarime(d: Uint8Array, n: number): Uint8Array {
  if (d.length === n) return d;
  const o = new Uint8Array(n);
  o.set(d.subarray(0, n));
  return o;
}

/** Reducerea din mers: rândurile, adunate pe blocuri de k × k (media, rotunjită); cu k = 1, scrise direct. */
class Reducere {
  readonly w: number; readonly h: number; readonly date: Uint8ClampedArray;
  private readonly sume: Float64Array;
  private readonly W: number;
  private readonly k: number;
  constructor(W: number, H: number, k: number) {
    this.W = W; this.k = k;
    this.w = Math.max(1, Math.floor(W / k)); this.h = Math.max(1, Math.floor(H / k));
    this.date = new Uint8ClampedArray(4 * this.w * this.h);
    this.sume = new Float64Array(4 * this.w);
  }
  rand(y: number, rgba: Uint8ClampedArray): void {
    const k = this.k;
    if (k === 1) { this.date.set(rgba, 4 * this.W * y); return; }
    const oy = Math.floor(y / k);
    if (oy >= this.h) return;
    const s = this.sume, w = this.w;
    for (let x = 0; x < w * k; x++) {
      const j = 4 * Math.floor(x / k), i = 4 * x;
      s[j] = (s[j] ?? 0) + (rgba[i] ?? 0); s[j + 1] = (s[j + 1] ?? 0) + (rgba[i + 1] ?? 0);
      s[j + 2] = (s[j + 2] ?? 0) + (rgba[i + 2] ?? 0); s[j + 3] = (s[j + 3] ?? 0) + (rgba[i + 3] ?? 0);
    }
    if ((y + 1) % k !== 0) return;
    const kk = k * k, o = 4 * w * oy;
    for (let j = 0; j < 4 * w; j++) { this.date[o + j] = Math.round((s[j] ?? 0) / kk); s[j] = 0; }
  }
}

/**
 * Imaginea întoarsă după eticheta Orientation (2–8; și așezarea imaginii unei pagini PDF, ADR 0270); 1 (sau altceva):
 * aceeași.
 */
export function orienteaza(img: ImagineRGBA, o: number): ImagineRGBA {
  if (!(o >= 2 && o <= 8)) return img;
  const t = o >= 5;
  return { latime: t ? img.inaltime : img.latime, inaltime: t ? img.latime : img.inaltime, date: intoarce(img.date, img.latime, img.inaltime, o, new Uint8ClampedArray(img.date.length)) };
}

/**
 * Locul (rând cu rând, în imaginea întoarsă) al pixelului (x, y) după orientarea `o`; 1 sau altceva: neschimbat. Pentru grila gri
 * a reliefului; `intoarce` are aceeași regulă, desfășurată în buclă (un apel pe pixel o încetinea cu ~40 %).
 */
export function indexOrientat(x: number, y: number, W: number, H: number, o: number): number {
  let X = x, Y = y;
  switch (o) {
    case 2: X = W - 1 - x; break;
    case 3: X = W - 1 - x; Y = H - 1 - y; break;
    case 4: Y = H - 1 - y; break;
    case 5: X = y; Y = x; break;
    case 6: X = H - 1 - y; Y = x; break;
    case 7: X = H - 1 - y; Y = W - 1 - x; break;
    case 8: X = y; Y = W - 1 - x; break;
  }
  return Y * (o >= 5 && o <= 8 ? H : W) + X;
}

/** Pixelii RGBA (W × H) întorși după orientarea `o` (2–8), în `r` (de aceeași lungime). */
function intoarce<T extends Uint8ClampedArray | Float64Array>(d: ArrayLike<number>, W: number, H: number, o: number, r: T): T {
  const t = o >= 5, w2 = t ? H : W;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let X = x, Y = y;
      switch (o) {
        case 2: X = W - 1 - x; break;
        case 3: X = W - 1 - x; Y = H - 1 - y; break;
        case 4: Y = H - 1 - y; break;
        case 5: X = y; Y = x; break;
        case 6: X = H - 1 - y; Y = x; break;
        case 7: X = H - 1 - y; Y = W - 1 - x; break;
        default: X = y; Y = W - 1 - x;
      }
      const s = 4 * (y * W + x), q = 4 * (Y * w2 + X);
      r[q] = d[s] ?? 0; r[q + 1] = d[s + 1] ?? 0; r[q + 2] = d[s + 2] ?? 0; r[q + 3] = d[s + 3] ?? 0;
    }
  }
  return r;
}

type Pagina = {
  /** Imaginea pe 8 biți (redusă sub plafon), sau, cu eșantioanele întregi (`randuri`), null. */
  readonly img: ImagineRGBA | null;
  readonly latime: number; readonly inaltime: number; readonly dpi: number | null; readonly biti: number;
};

/**
 * Cine primește rândurile cu eșantioanele întregi: mărimea și orientarea din fișier, apoi fiecare rând (în ordinea din fișier,
 * neorientat) ca RGBA la 0 … 255, fără rotunjire. Tabloul rândului se refolosește.
 */
export type PrimesteRanduri = (W: number, H: number, orientare: number) => (y: number, rgba: Float64Array) => void;

async function pagina(f: Uint8Array, e: Ifd, le: boolean, maxPixeli: number, randuri?: PrimesteRanduri): Promise<Pagina> {
  const exact = randuri !== undefined;
  const g = (t: number, implicit: number, i = 0): number => e.get(t)?.[i] ?? implicit;
  const W = g(256, 0), H = g(257, 0);
  if (!(W > 0 && H > 0 && Number.isInteger(W) && Number.isInteger(H))) throw new Stricat(`mărimea ${W} × ${H}`);
  if (W * H > MAX_FISIER) throw new Nesprijinit(`${W} × ${H} pixeli (peste 1 Gpx)`);
  if (W > LATURA_MAXIMA || H > LATURA_MAXIMA) throw new Nesprijinit(`${W} × ${H} pixeli (o latură peste ${LATURA_MAXIMA})`);
  const compresie = g(259, 1), spp = Math.max(1, g(277, 1)), planar = spp > 1 ? g(284, 1) : 1;
  if (!CITITE.has(compresie)) throw new Nesprijinit(`Compression=${compresie}${COMPRESII[compresie] ? ` (${COMPRESII[compresie]})` : ''}`);
  const ccitt = compresie >= 2 && compresie <= 4;
  const foto = g(262, ccitt ? 0 : spp >= 3 ? 2 : 1);
  const bitiE = e.get(258) ?? [1];
  const biti = bitiE[0] ?? 1;
  if (!bitiE.every((b) => b === biti) || ![1, 2, 4, 8, 16].includes(biti)) throw new Nesprijinit(`BitsPerSample=${bitiE.join(',')}`);
  const format = e.get(339) ?? [1];
  if (format.some((x) => x === 3)) throw new Nesprijinit('SampleFormat=3 (virgulă mobilă)');
  if (format.some((x) => x === 2)) throw new Nesprijinit('SampleFormat=2 (eșantioane cu semn)');
  if (foto === 6) throw new Nesprijinit('Photometric=6 (YCbCr)');
  if (foto === 8 || foto === 9 || foto === 10) throw new Nesprijinit(`Photometric=${foto} (CIELab)`);
  if (![0, 1, 2, 3, 5].includes(foto)) throw new Nesprijinit(`Photometric=${foto}`);
  const nCul = foto === 2 ? 3 : foto === 5 ? 4 : 1;
  if (spp < nCul) throw new Stricat(`SamplesPerPixel=${spp} pentru Photometric=${foto}`);
  if (spp > ESANTIOANE_MAXIME) throw new Nesprijinit(`SamplesPerPixel=${spp} (peste ${ESANTIOANE_MAXIME})`);
  if (foto === 5 && g(332, 1) !== 1) throw new Nesprijinit(`InkSet=${g(332, 1)}`);
  if (ccitt && (biti !== 1 || spp !== 1)) throw new Stricat(`CCITT cu ${spp} eșantioane de ${biti} biți`);
  const predictor = g(317, 1);
  if (predictor === 3) throw new Nesprijinit('Predictor=3 (virgulă mobilă)');
  if (predictor === 2 && biti !== 8 && biti !== 16) throw new Nesprijinit(`Predictor=2 cu ${biti} biți`);
  const fill = g(266, 1), t4 = g(292, 0), orient = g(274, 1);
  // Alfa: primul eșantion în plus, asociat (1) sau nu (2); altfel, imaginea e opacă.
  const extra = e.get(338)?.[0] ?? 0, alfa = spp > nCul && (extra === 1 || extra === 2) ? nCul : -1;
  const max = (1 << biti) - 1;
  const la8 = biti === 16 ? null : Uint8Array.from({ length: max + 1 }, (_, v) => Math.round((v * 255) / max));
  const opt = (v: number): number => (la8 ? la8[v] ?? 0 : Math.round(v / 257));
  // Exact (relieful): eșantionul la 0 … 255, fără rotunjire.
  const ex = (v: number): number => (v * 255) / max;
  let harta: Uint8Array | null = null, hartaEx: Float64Array | null = null;
  if (foto === 3) {
    const cm = e.get(320), n = max + 1;
    if (!cm || cm.length < 3 * n) throw new Stricat('paleta (ColorMap) lipsește sau e scurtă');
    harta = Uint8Array.from({ length: 3 * n }, (_, k) => Math.round((cm[k] ?? 0) / 257));
    if (exact) hartaEx = Float64Array.from({ length: 3 * n }, (_, k) => ((cm[k] ?? 0) * 255) / 65535);
  }

  // Bucățile: benzile, sau plăcile.
  const placi = e.has(322);
  const tw = placi ? g(322, 0) : W, th = placi ? g(323, 0) : Math.min(H, Math.max(1, g(278, H)));
  if (!(tw > 0 && th > 0)) throw new Stricat(`placa ${tw} × ${th}`);
  const offs = e.get(placi ? 324 : 273), cnts = e.get(placi ? 325 : 279);
  if (!offs) throw new Stricat(placi ? 'fără TileOffsets' : 'fără StripOffsets');
  if (tw > LATURA_MAXIMA || th > LATURA_MAXIMA) throw new Nesprijinit(`placa ${tw} × ${th} (o latură peste ${LATURA_MAXIMA})`);
  const spc = planar === 2 ? 1 : spp, pr = Math.ceil((tw * spc * biti) / 8);
  const peRand = placi ? Math.ceil(W / tw) : 1, peImagine = peRand * Math.ceil(H / th), planuri = planar === 2 ? spp : 1;
  if (offs.length < peImagine * planuri) throw new Stricat(`${offs.length} bucăți în loc de ${peImagine * planuri}`);
  // Bucățile unui rând de plăci (pe toate planurile) stau în memorie deodată, deci plafonul e pe toate la un loc; o placă
  // mai înaltă decât imaginea se desface doar până la capătul ei.
  const rand = planuri * peRand * Math.min(th, H) * pr;
  if (rand > BUCATA_MAXIMA) throw new Nesprijinit(`benzi sau plăci de ${Math.ceil(rand / 1048576)} MB într-un rând (peste 1 GB)`);
  const desface = async (k: number, randuri: number): Promise<Uint8Array> => {
    const n = randuri * pr, o = offs[k] ?? 0;
    const c = cnts?.[k] ?? (compresie === 1 ? n : -1);
    if (c < 0) throw new Stricat(`fără StripByteCounts la compresia ${compresie}`);
    if (o + c > f.length) throw new Stricat(`bucata ${k} iese din fișier`);
    let d = f.subarray(o, o + c);
    if (fill === 2) d = d.map((b) => INVERS[b] ?? 0);
    switch (compresie) {
      case 1: return laMarime(d, n);
      case 32773: return packBits(d, n);
      case 5: return lzw(d, n);
      case 8: case 32946: return laMarime(await inflate(d, n), n);
      case 2: return decodeazaCcitt(d, { latime: tw, randuri, fel: 'mh' });
      case 3: return decodeazaCcitt(d, { latime: tw, randuri, fel: 't4', doiD: (t4 & 1) === 1 });
      default: return decodeazaCcitt(d, { latime: tw, randuri, fel: 't6' });
    }
  };

  // Un rând al unei bucăți → eșantioanele lui (ordinea pixel, eșantion), cu predictorul desfăcut.
  const tr = new Int32Array(tw * spc);
  const randBucata = (b: Uint8Array, o: number): Int32Array => {
    const n = tw * spc;
    if (biti === 8) for (let i = 0; i < n; i++) tr[i] = b[o + i] ?? 0;
    else if (biti === 16) for (let i = 0; i < n; i++) { const a = b[o + 2 * i] ?? 0, z = b[o + 2 * i + 1] ?? 0; tr[i] = le ? a | (z << 8) : (a << 8) | z; }
    else for (let i = 0; i < n; i++) { const q = i * biti; tr[i] = ((b[o + (q >> 3)] ?? 0) >> (8 - biti - (q & 7))) & max; }
    if (predictor === 2) for (let i = spc; i < n; i++) tr[i] = ((tr[i] ?? 0) + (tr[i - spc] ?? 0)) & max;
    return tr;
  };

  const k = !exact && W * H > maxPixeli ? Math.ceil(Math.sqrt((W * H) / maxPixeli)) : 1;
  if (exact && W * H > maxPixeli) throw new Nesprijinit(`${W} × ${H} pixeli (peste ${maxPixeli})`);
  const red = exact ? null : new Reducere(W, H, k);
  const es = new Int32Array(W * spp), rgba = new Uint8ClampedArray(4 * W);
  const linie = exact ? new Float64Array(4 * W) : null, primeste = randuri?.(W, H, orient);
  /** Cu eșantioanele întregi: rândul y al imaginii, la 0 … 255 fără rotunjire, dat primitorului. */
  const coloreazaExact = (y: number): void => {
    if (!linie || !primeste) return;
    for (let x = 0; x < W; x++) {
      const s = x * spp, q = 4 * x;
      let r: number, gg: number, b: number;
      if (foto === 2) { r = ex(es[s] ?? 0); gg = ex(es[s + 1] ?? 0); b = ex(es[s + 2] ?? 0); }
      else if (foto === 3 && hartaEx) { const i = es[s] ?? 0, n = max + 1; r = hartaEx[i] ?? 0; gg = hartaEx[n + i] ?? 0; b = hartaEx[2 * n + i] ?? 0; }
      else if (foto === 5) {
        const kk = 255 - ex(es[s + 3] ?? 0);
        r = ((255 - ex(es[s] ?? 0)) * kk) / 255; gg = ((255 - ex(es[s + 1] ?? 0)) * kk) / 255; b = ((255 - ex(es[s + 2] ?? 0)) * kk) / 255;
      } else { const v = ex(es[s] ?? 0); r = gg = b = foto === 0 ? 255 - v : v; }
      let a = 255;
      if (alfa >= 0) {
        a = ex(es[s + alfa] ?? 0);
        if (extra === 1) {
          const f = (c: number): number => (a > 0 ? Math.min(255, (c * 255) / a) : 0);
          r = f(r); gg = f(gg); b = f(b);
        }
      }
      linie[q] = r; linie[q + 1] = gg; linie[q + 2] = b; linie[q + 3] = a;
    }
    primeste(y, linie);
  };
  const coloreaza = (): void => {
    for (let x = 0; x < W; x++) {
      const s = x * spp, q = 4 * x;
      let r: number, gg: number, b: number;
      if (foto === 2) { r = opt(es[s] ?? 0); gg = opt(es[s + 1] ?? 0); b = opt(es[s + 2] ?? 0); }
      else if (foto === 3 && harta) { const i = es[s] ?? 0, n = max + 1; r = harta[i] ?? 0; gg = harta[n + i] ?? 0; b = harta[2 * n + i] ?? 0; }
      else if (foto === 5) {
        const c = opt(es[s] ?? 0), m = opt(es[s + 1] ?? 0), yy = opt(es[s + 2] ?? 0), kk = 255 - opt(es[s + 3] ?? 0);
        r = Math.round(((255 - c) * kk) / 255); gg = Math.round(((255 - m) * kk) / 255); b = Math.round(((255 - yy) * kk) / 255);
      } else { const v = opt(es[s] ?? 0); r = gg = b = foto === 0 ? 255 - v : v; }
      let a = 255;
      if (alfa >= 0) {
        a = opt(es[s + alfa] ?? 0);
        if (extra === 1) {
          const f8 = (c: number): number => (a > 0 ? Math.min(255, Math.round((c * 255) / a)) : 0);
          r = f8(r); gg = f8(gg); b = f8(b);
        }
      }
      rgba[q] = r; rgba[q + 1] = gg; rgba[q + 2] = b; rgba[q + 3] = a;
    }
  };

  for (let ty = 0; ty * th < H; ty++) {
    const randuri = Math.min(th, H - ty * th);
    // Bucățile rândului (toate plăcile lui, pe fiecare plan), desfăcute.
    const buc: Uint8Array[][] = [];
    for (let p = 0; p < planuri; p++) {
      const linie: Uint8Array[] = [];
      for (let tx = 0; tx < peRand; tx++) linie.push(await desface(p * peImagine + ty * peRand + tx, randuri));
      buc.push(linie);
    }
    for (let r = 0; r < randuri; r++) {
      for (let p = 0; p < planuri; p++) {
        for (let tx = 0; tx < peRand; tx++) {
          const t = randBucata(buc[p]?.[tx] ?? new Uint8Array(0), r * pr), x0 = tx * tw, n = Math.min(tw, W - x0);
          if (planuri === 1) es.set(t.subarray(0, n * spp), x0 * spp);
          else for (let x = 0; x < n; x++) es[(x0 + x) * spp + p] = t[x] ?? 0;
        }
      }
      if (red) { coloreaza(); red.rand(ty * th + r, rgba); }
      else coloreazaExact(ty * th + r);
    }
  }
  const img = red ? orienteaza({ latime: red.w, inaltime: red.h, date: red.date }, orient) : null;
  const t = orient >= 5 && orient <= 8;
  const unitate = g(296, 2), rez = t ? g(283, g(282, 0)) : g(282, 0);
  const dpi = unitate === 1 || !(rez > 0) ? null : unitate === 3 ? rez * 2.54 : rez;
  return { img, latime: t ? H : W, inaltime: t ? W : H, dpi, biti };
}

/** Antetul și lista paginilor; aruncă `Stricat` / `Nesprijinit` ca decodarea. */
function deschide(octeti: Uint8Array): { readonly v: DataView; readonly le: boolean; readonly lista: number[] } {
  if (octeti.length < 8) throw new Stricat('mai scurt decât antetul');
  const le = octeti[0] === 0x49 && octeti[1] === 0x49;
  if (!le && !(octeti[0] === 0x4d && octeti[1] === 0x4d)) throw new Stricat('fără antetul II / MM');
  const v = new DataView(octeti.buffer, octeti.byteOffset, octeti.byteLength), semn = v.getUint16(2, le);
  if (semn === 43) throw new Nesprijinit('BigTIFF');
  if (semn !== 42) throw new Stricat(`semnătura ${semn}`);
  return { v, le, lista: paginile(v, le, v.getUint32(4, le)) };
}

/** Mărimea paginii `pagina` (de la 1) din antet, după orientare, fără decodare; null dacă antetul nu se poate citi. */
export function marimeTiff(octeti: Uint8Array, pagina = 1): { readonly latime: number; readonly inaltime: number } | null {
  try {
    const { v, le, lista } = deschide(octeti);
    const e = citesteIfd(v, le, lista[Math.min(lista.length, Math.max(1, Math.round(pagina))) - 1] ?? 0).e;
    const W = e.get(256)?.[0] ?? 0, H = e.get(257)?.[0] ?? 0, o = e.get(274)?.[0] ?? 1;
    if (!(W > 0 && H > 0)) return null;
    return o >= 5 && o <= 8 ? { latime: H, inaltime: W } : { latime: W, inaltime: H };
  } catch {
    return null;
  }
}

export type RezultatTiffRanduri =
  | {
    readonly ok: true;
    readonly latime: number; readonly inaltime: number;
    /** Biții pe eșantion din fișier (1, 2, 4, 8, 16). */
    readonly biti: number;
    readonly pagini: number; readonly pagina: number; readonly dpi: number | null;
  }
  | { readonly ok: false; readonly cod: 'stricat' | 'nesprijinit'; readonly detaliu: string; readonly pagini?: number };

export type RezultatTiffExact =
  | (Extract<RezultatTiffRanduri, { ok: true }> & {
    /** RGBA-ul întreg (după orientare), rândurile de sus în jos, fiecare eșantion la 0 … 255, fără rotunjire. */
    readonly rgba: Float64Array;
  })
  | Extract<RezultatTiffRanduri, { ok: false }>;

/**
 * Decodează pagina `pagina` cu eșantioanele întregi (relieful, ADR 0322 §5.1): fără reducere (peste `maxPixeli`, refuzul),
 * fiecare eșantion la v · 255 / (2^biți − 1), alb-e-zero, paleta, CMYK și alfa asociat socotite fără rotunjire.
 */
export async function decodeazaTiffExact(octeti: Uint8Array, o: { readonly pagina?: number; readonly maxPixeli?: number } = {}): Promise<RezultatTiffExact> {
  let tot = new Float64Array(0), W = 0, H = 0, orient = 1;
  const r = await decodeazaTiffRanduri(octeti, o, (w, h, ori) => {
    W = w; H = h; orient = ori; tot = new Float64Array(4 * w * h);
    return (y, linie) => { tot.set(linie, 4 * w * y); };
  });
  if (!r.ok) return r;
  const rgba = orient >= 2 && orient <= 8 ? intoarce(tot, W, H, orient, new Float64Array(tot.length)) : tot;
  return { ...r, rgba };
}

/**
 * Ca `decodeazaTiffExact`, dar fără RGBA întreg (ADR 0158, felia 3.By-3): rândurile ajung la primitor, care păstrează din ele
 * ce-i trebuie (relieful: doar sursa gri). `latime` și `inaltime` sunt cele de după orientare.
 */
export async function decodeazaTiffRanduri(
  octeti: Uint8Array, o: { readonly pagina?: number; readonly maxPixeli?: number }, primeste: PrimesteRanduri,
): Promise<RezultatTiffRanduri> {
  let pagini = 0;
  try {
    const { v, le, lista } = deschide(octeti);
    pagini = lista.length;
    const p = Math.min(pagini, Math.max(1, Math.round(o.pagina ?? 1)));
    const r = await pagina(octeti, citesteIfd(v, le, lista[p - 1] ?? 0).e, le, o.maxPixeli ?? Number.MAX_SAFE_INTEGER, primeste);
    return { ok: true, latime: r.latime, inaltime: r.inaltime, biti: r.biti, pagini, pagina: p, dpi: r.dpi };
  } catch (err) {
    return refuzTiff(err, pagini);
  }
}

/** O eroare a cititorului ca refuz (nesprijinit, stricat); altceva e un defect și se aruncă mai departe. */
function refuzTiff(err: unknown, pagini: number): { readonly ok: false; readonly cod: 'stricat' | 'nesprijinit'; readonly detaliu: string; readonly pagini?: number } {
  const detaliu = err instanceof Error ? err.message : String(err);
  if (err instanceof Nesprijinit) return { ok: false, cod: 'nesprijinit', detaliu, ...(pagini ? { pagini } : {}) };
  if (err instanceof Stricat || err instanceof EroareCcitt || err instanceof RangeError || err instanceof TypeError) {
    return { ok: false, cod: 'stricat', detaliu, ...(pagini ? { pagini } : {}) };
  }
  throw err;
}

/** Decodează pagina `pagina` (de la 1; peste ultima, ultima) a unui TIFF, redusă sub `maxPixeli`. */
export async function decodeazaTiff(octeti: Uint8Array, o: { readonly pagina?: number; readonly maxPixeli?: number } = {}): Promise<RezultatTiff> {
  let pagini = 0;
  try {
    const { v, le, lista } = deschide(octeti);
    pagini = lista.length;
    const p = Math.min(pagini, Math.max(1, Math.round(o.pagina ?? 1)));
    const r = await pagina(octeti, citesteIfd(v, le, lista[p - 1] ?? 0).e, le, o.maxPixeli ?? MAX_IMPLICIT);
    if (!r.img) throw new Error('decodarea n-a dat imaginea');
    return { ok: true, img: r.img, latime: r.latime, inaltime: r.inaltime, dpi: r.dpi, pagini, pagina: p };
  } catch (err) {
    return refuzTiff(err, pagini);
  }
}
