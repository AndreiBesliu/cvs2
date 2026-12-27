import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  CERERE_OCTETI, marimeParte, PARTE_OCTETI, partiFisier,
  type FisierProiect, type ParteTrimisa, type RaspunsCos, type RaspunsDescarca, type RaspunsIncepe, type RaspunsIncheie,
  type RaspunsListaProiecte, type RaspunsTrimite,
} from '../../shared/proiecteCont.ts';
import type { LimiteProiecte } from '../src/proiecte/actiuni.ts';

/** Ajutoarele probelor proiectelor din cont (ADR 0371, feliile 15.C↑e-1 și e-2): fișierele de probă și cererile. */

/** Un fișier de probă: octeții (deterministici, din sămânță) și rândul lui în versiune. */
export type Fis = { readonly octeti: Buffer; readonly f: FisierProiect };

export function fis(samanta: number, marime: number, cap?: Buffer): Fis {
  const octeti = Buffer.alloc(marime);
  let x = samanta * 2654435761 >>> 0;
  for (let i = 0; i < marime; i++) {
    x = (x * 1103515245 + 12345) >>> 0;
    octeti[i] = x >>> 24;
  }
  cap?.copy(octeti, 0);
  return { octeti, f: { sha256: createHash('sha256').update(octeti).digest('hex'), marime } };
}

const ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
/** Un schelet de probă: începe ca o arhivă ZIP. */
export const schelet = (samanta: number, marime = 2000): Fis => fis(samanta, marime, ZIP);

export type CerereTrimite = { actiune: 'trimite'; urcare: string; parti: ParteTrimisa[] };

/** Toate părțile fișierelor, în cereri `trimite` de cel mult `CERERE_OCTETI`. */
export function cereriTrimite(urcare: string, lista: readonly Fis[]): CerereTrimite[] {
  const cereri: CerereTrimite[] = [];
  let parti: ParteTrimisa[] = [];
  let octeti = 0;
  for (const x of lista) {
    for (let n = 0; n < partiFisier(x.f.marime); n++) {
      const m = marimeParte(x.f.marime, n);
      if (octeti + m > CERERE_OCTETI && parti.length > 0) {
        cereri.push({ actiune: 'trimite', urcare, parti });
        parti = [];
        octeti = 0;
      }
      parti.push({ ...x.f, n, date: x.octeti.subarray(n * PARTE_OCTETI, n * PARTE_OCTETI + m).toString('base64') });
      octeti += m;
    }
  }
  if (parti.length > 0) cereri.push({ actiune: 'trimite', urcare, parti });
  return cereri;
}

/** Octeții listei unei urcări (ca serverul): scheletul, resursele și cele lipsă. */
export const octetiLista = (sch: Fis, resurse: readonly Fis[], lipsa: readonly Fis[]): number =>
  Buffer.byteLength(JSON.stringify({ schelet: sch.f, resurse: resurse.map((r) => r.f), lipsa: lipsa.map((r) => r.f) }));

/** Cererile callable-ului, peste funcția de apel a probei (care pune ceasul și plafoanele). */
export type Fa = (uid: string | null, data: unknown, limite?: LimiteProiecte) => Promise<unknown>;

export function clientProiecte(fa: Fa) {
  const lista = (uid: string, limite?: LimiteProiecte) => fa(uid, { actiune: 'lista' }, limite) as Promise<RaspunsListaProiecte>;
  const incepe = (uid: string, proiect: string | null, vazuta: number, sch: Fis, resurse: readonly Fis[], nume = 'Raft', limite?: LimiteProiecte) =>
    fa(uid, { actiune: 'incepe', proiect, nume, vazuta, schelet: sch.f, resurse: resurse.map((r) => r.f) }, limite) as Promise<RaspunsIncepe>;
  const incheie = (uid: string, urcare: string, limite?: LimiteProiecte) => fa(uid, { actiune: 'incheie', urcare }, limite) as Promise<RaspunsIncheie>;
  const cos = (uid: string, actiune: 'sterge' | 'readu' | 'stergeDeTot', proiect: string, limite?: LimiteProiecte) =>
    fa(uid, { actiune, proiect }, limite) as Promise<RaspunsCos>;

  /** O versiune întreagă: începe, trimite ce lipsește, încheie. */
  async function urca(uid: string, proiect: string | null, vazuta: number, sch: Fis, resurse: readonly Fis[], limite?: LimiteProiecte) {
    const r = await incepe(uid, proiect, vazuta, sch, resurse, 'Raft', limite);
    assert.equal(r.stare, 'urca');
    if (r.stare !== 'urca') throw new Error('conflict');
    const lipsa = [sch, ...resurse].filter((x) => r.lipsa.some((l) => l.sha256 === x.f.sha256));
    for (const c of cereriTrimite(r.urcare, lipsa)) assert.equal(((await fa(uid, c, limite)) as RaspunsTrimite).ok, true);
    return { inceput: r, incheiat: await incheie(uid, r.urcare, limite) };
  }

  /** Octeții unui fișier, aduși prin `descarca`, în cereri repetate cât răspunsul nu le aduce pe toate. */
  async function descarca(uid: string, f: FisierProiect): Promise<Buffer> {
    const ramase = Array.from({ length: partiFisier(f.marime) }, (_, n) => ({ sha256: f.sha256, n }));
    const bucati: Buffer[] = [];
    while (ramase.length > 0) {
      const r = (await fa(uid, { actiune: 'descarca', parti: ramase })) as RaspunsDescarca;
      assert.ok(r.parti.length > 0, 'cel puțin o parte pe răspuns');
      for (const p of r.parti) {
        assert.deepEqual({ sha256: p.sha256, n: p.n }, ramase.shift());
        bucati.push(Buffer.from(p.date, 'base64'));
      }
    }
    return Buffer.concat(bucati);
  }

  return { lista, incepe, incheie, cos, urca, descarca };
}
