/**
 * Bombele de decompresie ale probelor plafoanelor de import (felia 3.Bx), făcute în probă: un flux mic care se dezarhivează
 * în sute de MB, și vârful de memorie al procesului, ca proba să vadă că nu s-a dezarhivat întreg.
 */
import { createDeflate } from 'node:zlib';

/** `mb` MB de zerouri, comprimate zlib, fără să țină nedezarhivatul în memorie. */
export async function zerouri(mb: number): Promise<Uint8Array> {
  const d = createDeflate({ level: 9 });
  const bucati: Buffer[] = [];
  d.on('data', (b: Buffer) => bucati.push(b));
  const unu = Buffer.alloc(1 << 20);
  for (let k = 0; k < mb; k++) if (!d.write(unu)) await new Promise<void>((r) => d.once('drain', () => r()));
  await new Promise<void>((r) => { d.once('end', () => r()); d.end(); });
  return new Uint8Array(Buffer.concat(bucati));
}

/** Cu cât a crescut vârful de memorie al procesului cât a rulat `f`, în MB. */
export async function varfMemorie(f: () => Promise<unknown>): Promise<number> {
  const inainte = process.resourceUsage().maxRSS;
  await f();
  return (process.resourceUsage().maxRSS - inainte) / 1024;
}
