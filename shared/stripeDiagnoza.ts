/**
 * Diagnoza Stripe (ADR 0400 §E 14, felia 29.A↑f-3): ce știe serverul despre webhook, pentru fila Diagnoza din `/admin`. Un
 * singur document, `stripeDiagnoza/webhook`, scris de webhook: ultimul eveniment primit cu semnătura bună (clipa, felul,
 * rezultatul și modul lui, test sau live, din câmpul `livemode` al evenimentului: așa se vede cheia pusă, fără niciun secret)
 * și, pentru fiecare motiv de refuz, clipa ultimului. Fără conturi și fără id-uri Stripe în document. Închis clientului afară de
 * citirea cu „Diagnoză: citește”.
 *
 * Refuzurile care nu vin dintr-un eveniment adevărat al Stripe (adresa e publică: oricine poate trimite) se scriu cel mult o dată
 * pe minut pe motiv și pe instanță, ca un val de cereri să nu devină un val de scrieri: `neconfigurat` și `semnatura`, înaintea
 * semnăturii, și `eveniment`, după ea. Celelalte (evenimente ale Stripe), de fiecare dată.
 */

export const CALE_DIAGNOZA_STRIPE = { colectie: 'stripeDiagnoza', id: 'webhook' } as const;

/** De ce n-a putut fi folosit un eveniment: înaintea semnăturii, apoi după ea. */
export const MOTIVE_REFUZ = [
  'neconfigurat', 'semnatura', 'eveniment', 'fara-stripe', 'produs-necunoscut', 'fara-cont', 'client-diferit', 'abonament-dublu',
] as const;
export type MotivRefuz = (typeof MOTIVE_REFUZ)[number];

/**
 * Motivele care nu cer un eveniment adevărat al Stripe, deci le poate stârni oricine cu adresa (publică): rărite la o scriere pe
 * minut. `neconfigurat` și `semnatura` vin înaintea semnăturii; `eveniment` vine după ea (semnătura bună, dar corpul nu e un
 * eveniment Stripe), dar tot nu e o livrare obișnuită a Stripe, deci se rărește la fel (recenzia 48081483086).
 */
export const REFUZ_RARIT: ReadonlySet<MotivRefuz> = new Set(['neconfigurat', 'semnatura', 'eveniment']);
export const RARIRE_REFUZ_MS = 60_000;

export type DiagnozaStripe = {
  /** Ultimul eveniment cu semnătura bună, sau null dacă n-a venit niciunul. */
  readonly ultimul: { readonly la: number; readonly fel: string; readonly rezultat: string; readonly live: boolean } | null;
  /** Clipa ultimului refuz, pe motiv (doar motivele care au avut unul). */
  readonly refuzuri: Readonly<Partial<Record<MotivRefuz, number>>>;
};

const obiect = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function moment(x: unknown): number | null {
  if (obiect(x) && typeof x['toMillis'] === 'function') {
    const ms: unknown = (x['toMillis'] as () => unknown)();
    return typeof ms === 'number' && Number.isFinite(ms) ? ms : null;
  }
  return null;
}

/** Pură: documentul, citit cu îngăduință pe câmp (un refuz stricat se sare; un ultim eveniment stricat e „niciunul”). */
export function diagnozaStripeDin(x: unknown): DiagnozaStripe {
  const d = obiect(x) ? x : {};
  const u = d['ultimul'];
  let ultimul: DiagnozaStripe['ultimul'] = null;
  if (obiect(u)) {
    const la = moment(u['la']);
    if (la !== null && typeof u['fel'] === 'string' && typeof u['rezultat'] === 'string' && typeof u['live'] === 'boolean') {
      ultimul = { la, fel: u['fel'], rezultat: u['rezultat'], live: u['live'] };
    }
  }
  const refuzuri: Partial<Record<MotivRefuz, number>> = {};
  const r = d['refuzuri'];
  if (obiect(r)) {
    for (const m of MOTIVE_REFUZ) {
      const v = r[m];
      const la = obiect(v) ? moment(v['la']) : null;
      if (la !== null) refuzuri[m] = la;
    }
  }
  return { ultimul, refuzuri };
}
