import type { CheieSimpla } from '../i18n/t.ts';
import type { RefuzAbonament } from '../../shared/refuzuri.ts';

/**
 * Refuzul serverului abonamentului, ca text de arătat (ADR 0156): ca la proiecte (`refuzProiecte.ts`). Textul lui e separat
 * ca fiecare fereastră să-și aducă doar al ei (o bucată comună ar intra în lista de preîncărcare a pornirii).
 */
const CHEI: Readonly<Record<RefuzAbonament, CheieSimpla>> = {
  'fara-abonament': 'abonament.refuz.fara-abonament',
  'email-neconfirmat': 'abonament.refuz.email',
  'cont-neconfirmat': 'abonament.refuz.cont',
  'nivel-indisponibil': 'abonament.refuz.nivel',
  'plata-indisponibila': 'abonament.refuz.plata',
  'alta-fereastra': 'abonament.refuz.alta',
};

export function refuzAbonament(e: unknown): { readonly cheie: CheieSimpla } | null {
  if (typeof e !== 'object' || e === null || !('code' in e)) return null;
  const cod = String((e as { code: unknown }).code);
  if (cod === 'cont/altul') return { cheie: 'abonament.refuz.altul' };
  if (cod === 'cont/indisponibil') return { cheie: 'abonament.refuz.instanta' };
  if (!cod.startsWith('functions/')) return null;
  const refuz = ((e as { details?: unknown }).details as { refuz?: unknown } | null | undefined)?.refuz;
  if (typeof refuz === 'string' && Object.hasOwn(CHEI, refuz)) return { cheie: CHEI[refuz as RefuzAbonament] };
  if (cod === 'functions/unavailable' || cod === 'functions/deadline-exceeded') return { cheie: 'abonament.offline' };
  return { cheie: 'abonament.refuz.necunoscut' };
}
