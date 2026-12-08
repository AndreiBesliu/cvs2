/**
 * Fila Venituri din `/admin` (ADR 0400 §E 13, felia 29.A↑f-2), partea pură: documentul unei zile din `venituriZi` (scris de
 * jobul de noapte `agregaVenituri`, felia f-1), citit cu îngăduință pe forma lui (o cifră lipsă sau stricată face documentul
 * necitit, nu 0), ultima zi, comparația cu ziua de acum ~30 de zile, rândurile nivelurilor și banii în euro.
 */
import type { Limba } from '../../i18n/tipuri.ts';

export type NivelZi = {
  readonly activi: number;
  readonly inProba: number;
  readonly esuate: number;
  readonly anulateLaCapat: number;
  readonly lunar: number;
  readonly anual: number;
  readonly mrr: number;
};

export type SumeZi = {
  readonly zi: string;
  readonly mrr: number;
  readonly arpu: number;
  readonly platitori: number;
  readonly inProba: number;
  readonly esuate: number;
  readonly anulateLaCapat: number;
  readonly incheiate: number;
  readonly necunoscute: number;
  readonly mod: 'test' | 'live';
  /** Clipa calculului (ms), sau null dacă lipsește. */
  readonly calculatLa: number | null;
  readonly peNivel: readonly (NivelZi & { readonly id: string })[];
  readonly numeNiveluri: Readonly<Record<string, { readonly ro: string; readonly en: string }>>;
};

const RE_ZI = /^\d{4}-\d{2}-\d{2}$/;
const obiect = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const natural = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;
const CAMPURI_NIVEL = ['activi', 'inProba', 'esuate', 'anulateLaCapat', 'lunar', 'anual', 'mrr'] as const;
const CAMPURI = ['mrr', 'arpu', 'platitori', 'inProba', 'esuate', 'anulateLaCapat', 'incheiate', 'necunoscute'] as const;

function moment(x: unknown): number | null {
  if (obiect(x) && typeof x['toMillis'] === 'function') {
    const ms: unknown = (x['toMillis'] as () => unknown)();
    return typeof ms === 'number' && Number.isFinite(ms) ? ms : null;
  }
  return null;
}

/** Pură: documentul unei zile, sau null dacă nu are forma lui. */
export function sumeZiDin(x: unknown): SumeZi | null {
  if (!obiect(x) || typeof x['zi'] !== 'string' || !RE_ZI.test(x['zi']) || (x['mod'] !== 'test' && x['mod'] !== 'live')) return null;
  for (const c of CAMPURI) if (!natural(x[c])) return null;
  const pe = x['peNivel'];
  if (!obiect(pe)) return null;
  const peNivel: (NivelZi & { readonly id: string })[] = [];
  for (const [id, n] of Object.entries(pe)) {
    if (!obiect(n) || !CAMPURI_NIVEL.every((c) => natural(n[c]))) return null;
    peNivel.push({ id, ...(Object.fromEntries(CAMPURI_NIVEL.map((c) => [c, n[c]])) as NivelZi) });
  }
  // Ordinea catalogului, scrisă de job (`ordineNiveluri`): ordinea cheilor unei hărți citite din Firestore nu e garantată. Un nivel
  // lipsă din ordine (sau o ordine stricată), după cele din ordine, după nume (29.A↑f-4).
  const ord = Array.isArray(x['ordineNiveluri']) ? x['ordineNiveluri'].filter((v): v is string => typeof v === 'string') : [];
  const loc = (id: string): number => { const i = ord.indexOf(id); return i < 0 ? ord.length : i; };
  peNivel.sort((a, b) => loc(a.id) - loc(b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const nume: Record<string, { ro: string; en: string }> = {};
  const nn = x['numeNiveluri'];
  if (obiect(nn)) {
    for (const [id, v] of Object.entries(nn)) {
      if (obiect(v) && typeof v['ro'] === 'string' && typeof v['en'] === 'string') nume[id] = { ro: v['ro'], en: v['en'] };
    }
  }
  const n = (c: (typeof CAMPURI)[number]): number => x[c] as number;
  return {
    zi: x['zi'], mod: x['mod'], calculatLa: moment(x['calculatLa']),
    mrr: n('mrr'), arpu: n('arpu'), platitori: n('platitori'), inProba: n('inProba'), esuate: n('esuate'),
    anulateLaCapat: n('anulateLaCapat'), incheiate: n('incheiate'), necunoscute: n('necunoscute'), peNivel, numeNiveluri: nume,
  };
}

/** Pură: cea mai nouă zi dintre cele citite, sau null. */
export function ultimaZi(zile: readonly SumeZi[]): SumeZi | null {
  return zile.reduce<SumeZi | null>((a, z) => (a === null || z.zi > a.zi ? z : a), null);
}

/** Ziua cu `n` zile înaintea lui `zi` (calendarul, fără fus). */
function inainte(zi: string, n: number): string {
  const [a, l, d] = zi.split('-').map(Number);
  return new Date(Date.UTC(a ?? 0, (l ?? 1) - 1, (d ?? 1) - n)).toISOString().slice(0, 10);
}

/**
 * Pură: diferența față de ziua de acum ~30 de zile: cea mai nouă zi care nu e mai nouă de 30 de zile înaintea ultimei (o
 * noapte lipsă ia ziua dinainte ei); fără o asemenea zi, null.
 */
export function comparatie(ult: SumeZi, zile: readonly SumeZi[]): { readonly zi: string; readonly mrr: number; readonly platitori: number } | null {
  const limita = inainte(ult.zi, 30);
  const z = ultimaZi(zile.filter((x) => x.zi <= limita));
  return z === null ? null : { zi: z.zi, mrr: ult.mrr - z.mrr, platitori: ult.platitori - z.platitori };
}

/** Pură: rândurile nivelurilor, în ordinea catalogului (citită de `sumeZiDin`), cu numele în limba omului (sau id-ul). */
export function randuriNiveluri(s: SumeZi, l: Limba): readonly (NivelZi & { readonly id: string; readonly nume: string })[] {
  return s.peNivel.map((n) => ({ ...n, nume: s.numeNiveluri[n.id]?.[l] || n.id }));
}

/** Pură: cenți în euro, cu două zecimale: „2.657,33 €” în română, „€2,657.33” în engleză; cu semn, „+” sau „−”. */
export function euro(centi: number, l: Limba, semn = false): string {
  const abs = Math.abs(Math.round(centi));
  const intreg = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, l === 'ro' ? '.' : ',');
  const zec = String(abs % 100).padStart(2, '0');
  const s = semn && centi !== 0 ? (centi > 0 ? '+' : '−') : '';
  return l === 'ro' ? `${s}${intreg},${zec} €` : `${s}€${intreg}.${zec}`;
}

/** Pură: panoul Stripe al abonamentelor, pentru modul instanței. */
export function linkStripe(mod: 'test' | 'live'): string {
  return mod === 'test' ? 'https://dashboard.stripe.com/test/subscriptions' : 'https://dashboard.stripe.com/subscriptions';
}
