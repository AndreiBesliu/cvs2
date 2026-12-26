/**
 * WOFF 1.0 (ADR 0106 §2): un font web despachetat într-un font obișnuit (sfnt), ca un `.woff` încărcat de om să se citească
 * la fel ca TTF-ul sau OTF-ul din care s-a făcut. Tabelele sunt comprimate fiecare cu zlib (`DecompressionStream`, din
 * browser); antetul și directorul se scriu din nou, cu tabelele aliniate la 4 octeți. WOFF2 (Brotli și tabelele
 * transformate) nu se despachetează: se cere fontul TTF / OTF.
 */
import { FontStricat, Octeti } from './sfnt.ts';

/** Cel mai mare font despachetat (același plafon ca un fișier încărcat). */
export const PLAFON_WOFF = 40 * 1024 * 1024;

/**
 * Tabelul dezarhivat, de exact `lungime` octeți (declarată în director). Se oprește la primul octet peste ea (felia 3.Bx: un
 * tabel de câțiva KB se dezarhiva în gigaocteți înainte ca lungimea să fie comparată).
 */
async function inflate(date: Uint8Array, lungime: number, k: number): Promise<Uint8Array> {
  const cititor = new Blob([date as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const out = new Uint8Array(lungime);
  let total = 0;
  for (;;) {
    const { done, value } = await cititor.read();
    if (done) break;
    if (total + value.length > lungime) {
      void cititor.cancel().catch(() => undefined);
      throw new FontStricat(`tabelul ${k} are peste ${lungime} octeți`);
    }
    out.set(value, total);
    total += value.length;
  }
  return out.subarray(0, total);
}

/** Fontul sfnt din WOFF; aruncă `FontStricat` la un fișier greșit (antetul, un tabel tăiat, mărimile care nu se potrivesc). */
export async function desfaWoff(octeti: Uint8Array): Promise<Uint8Array> {
  const o = new Octeti(octeti);
  if (o.lungime < 44 || o.u32(0) !== 0x774f4646) throw new FontStricat('nu e WOFF');
  const flavor = o.u32(4), n = o.u16(12), total = o.u32(16);
  if (n === 0 || n > 512 || total > PLAFON_WOFF) throw new FontStricat(`WOFF cu ${n} tabele, ${total} octeți`);
  const tabele: { tag: number; suma: number; date: Uint8Array }[] = [];
  // Mărimea fontului despachetat (antetul, directorul, tabelele aliniate) se judecă din director, înaintea dezarhivării.
  let declarat = 12 + 16 * n;
  for (let k = 0; k < n; k++) {
    const r = 44 + 20 * k;
    const tag = o.u32(r), pos = o.u32(r + 4), comprimat = o.u32(r + 8), lungime = o.u32(r + 12), suma = o.u32(r + 16);
    // Fiecare lungime se judecă întâi singură, iar rotunjirea nu trece prin operatori pe biți (lucrează pe 32 de biți cu
    // semn: de la 2^31 − 3 termenul ieșea negativ sau 0, iar plafonul se ocolea; recenzia lui 3.Bx).
    if (lungime > PLAFON_WOFF) throw new FontStricat(`tabelul ${k} declară ${lungime} octeți: fontul despachetat e prea mare`);
    declarat += Math.ceil(lungime / 4) * 4;
    if (declarat > PLAFON_WOFF) throw new FontStricat('fontul despachetat e prea mare');
    const sursa = o.felie(pos, comprimat);
    const date = comprimat < lungime ? await inflate(sursa, lungime, k) : sursa;
    if (date.byteLength !== lungime || comprimat > lungime) throw new FontStricat(`tabelul ${k} are ${date.byteLength} octeți, nu ${lungime}`);
    tabele.push({ tag, suma, date });
  }
  // Tabelele, ordonate după etichetă (ca în orice sfnt), după antet și director, fiecare la un multiplu de 4.
  tabele.sort((a, b) => a.tag - b.tag);
  let pos = 12 + 16 * n;
  const locuri = tabele.map((t) => {
    const p = pos;
    pos += Math.ceil(t.date.byteLength / 4) * 4;
    return p;
  });
  const iesire = new Uint8Array(pos);
  const v = new DataView(iesire.buffer);
  let putere = 1, exp = 0;
  while (putere * 2 <= n) { putere *= 2; exp++; }
  v.setUint32(0, flavor);
  v.setUint16(4, n);
  v.setUint16(6, putere * 16);
  v.setUint16(8, exp);
  v.setUint16(10, n * 16 - putere * 16);
  tabele.forEach((t, k) => {
    const r = 12 + 16 * k;
    v.setUint32(r, t.tag);
    v.setUint32(r + 4, t.suma);
    v.setUint32(r + 8, locuri[k]!);
    v.setUint32(r + 12, t.date.byteLength);
    iesire.set(t.date, locuri[k]!);
  });
  return iesire;
}
