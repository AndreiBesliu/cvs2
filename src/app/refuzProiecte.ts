import type { CheieSimpla } from '../i18n/t.ts';
import type { RefuzProiecte } from '../../shared/refuzuri.ts';

/**
 * Refuzul serverului proiectelor, ca text de arătat (ADR 0156): cheia și valorile, în limba omului. Mesajul serverului (în
 * română) nu se mai arată. Un cod necunoscut ori un refuz fără cod primesc mesajul general; o eroare care nu vine de la
 * server (baza browserului, un fișier) întoarce `null` și o spune locul care a prins-o.
 */
export type TextRefuz = { readonly cheie: CheieSimpla; readonly val?: Record<string, string | number> };

const CHEI: Readonly<Record<RefuzProiecte, CheieSimpla>> = {
  'cont-neconfirmat': 'proiecte.cont.refuz.cont',
  'fara-drept': 'proiecte.cont.refuz.drept',
  'plin-spatiu': 'proiecte.cont.refuz.spatiu',
  'plin-numar': 'proiecte.cont.refuz.numar',
  'prea-des': 'proiecte.cont.refuz.des',
  'in-cos': 'proiecte.cont.refuz.cos',
  'doar-din-cos': 'proiecte.cont.refuz.doar-cos',
  intrerupta: 'proiecte.cont.refuz.intrerupta',
  'fisier-stricat': 'proiecte.cont.refuz.octeti',
  'lipsa-din-cont': 'proiecte.cont.refuz.lipsa',
  'prea-multe-parti': 'proiecte.cont.refuz.parti',
};

export function refuzProiecte(e: unknown, nume: string, marime: (octeti: number) => string): TextRefuz | null {
  if (typeof e !== 'object' || e === null || !('code' in e)) return null;
  const cod = String((e as { code: unknown }).code);
  if (cod === 'cont/altul') return { cheie: 'proiecte.cont.refuz.altul' };
  if (cod === 'cont/indisponibil') return { cheie: 'proiecte.cont.refuz.instanta' };
  if (!cod.startsWith('functions/')) return null;
  const d = (e as { details?: unknown }).details as { refuz?: unknown; folosit?: unknown; spatiu?: unknown; maxim?: unknown } | null | undefined;
  const refuz = typeof d?.refuz === 'string' && Object.hasOwn(CHEI, d.refuz) ? (d.refuz as RefuzProiecte) : null;
  if (refuz !== null) {
    const octeti = (x: unknown): string => marime(typeof x === 'number' ? x : 0);
    return { cheie: CHEI[refuz], val: { nume, folosit: octeti(d!.folosit), spatiu: octeti(d!.spatiu), maxim: typeof d!.maxim === 'number' ? d!.maxim : 0 } };
  }
  if (cod === 'functions/unavailable') return { cheie: 'proiecte.cont.refuz.retea' };
  // Serverul agățat (504) ori un răspuns prea lent: nu e lipsa internetului.
  if (cod === 'functions/deadline-exceeded') return { cheie: 'proiecte.cont.refuz.lent' };
  return { cheie: 'proiecte.cont.refuz.necunoscut' };
}
