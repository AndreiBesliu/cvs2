import type { Capabilitate } from '../../shared/capabilitati.ts';
import type { CheieSimpla } from '../i18n/t.ts';

/**
 * Registrul de acțiuni (`PLAN.md` §3.2): singura ușă a interfeței spre domeniu. Barele, meniurile, tastatura,
 * asistentul pentru începători și analiza din admin sunt doar vederi ale aceluiași registru.
 *
 * Fiecare acțiune are id, etichetă (cheie `t()`), `activa` (adevărat, sau cheia motivului pentru care nu e), capabilitatea
 * cerută și `ruleaza`. Capabilitatea e obligatorie din prima zi, deși până la facturare toate sunt permise.
 */
export type Actiune<C> = {
  readonly id: string;
  readonly eticheta: CheieSimpla;
  readonly capabilitate: Capabilitate;
  readonly activa: (ctx: C) => true | CheieSimpla;
  /**
   * Rularea. Întoarce un refuz doar când acțiunea află abia rulând că nu se poate (de pildă stocarea browserului refuză
   * plicul clipboardului, felia 28.2↑-8): atunci nu schimbă nimic, iar refuzul ajunge la cine a cerut-o, ca unul din `activa`.
   */
  readonly ruleaza: (ctx: C) => void | RezultatActiune;
  /** Tasta arătată în paletă și în meniuri, pentru o acțiune a cărei tastă o ascultă alt modul (uneltele editării). */
  readonly tasta?: string;
};

export type Registru<C> = {
  readonly actiuni: ReadonlyMap<string, Actiune<C>>;
  readonly areCapabilitate: (c: Capabilitate) => boolean;
};

export type RezultatActiune = { readonly ok: true } | { readonly ok: false; readonly motiv: CheieSimpla };

export function creeazaRegistru<C>(lista: readonly Actiune<C>[], areCapabilitate: (c: Capabilitate) => boolean): Registru<C> {
  const actiuni = new Map<string, Actiune<C>>();
  for (const a of lista) {
    if (actiuni.has(a.id)) throw new Error(`acțiunea „${a.id}” e înregistrată de două ori`);
    actiuni.set(a.id, a);
  }
  return { actiuni, areCapabilitate };
}

/** Starea unei acțiuni pentru interfață: se poate apăsa, sau de ce nu. */
export function stare<C>(r: Registru<C>, id: string, ctx: C): RezultatActiune {
  const a = r.actiuni.get(id);
  if (!a) return { ok: false, motiv: 'motiv.actiune-necunoscuta' };
  if (!r.areCapabilitate(a.capabilitate)) return { ok: false, motiv: 'motiv.fara-capabilitate' };
  const activa = a.activa(ctx);
  return activa === true ? { ok: true } : { ok: false, motiv: activa };
}

/** Vederea paletei de comenzi: fiecare acțiune a registrului, în ordinea lui, cu eticheta și starea ei de acum. */
export function toate<C>(r: Registru<C>, ctx: C): Array<{ readonly id: string; readonly eticheta: CheieSimpla; readonly stare: RezultatActiune; readonly tasta: string | undefined }> {
  return [...r.actiuni.values()].map((a) => ({ id: a.id, eticheta: a.eticheta, stare: stare(r, a.id, ctx), tasta: a.tasta }));
}

/** Cine află de fiecare rulare cerută, cu rezultatul ei (înregistratorul utilizării, ADR 0262); unul pe pagină. */
let observator: ((id: string, r: RezultatActiune) => void) | null = null;
export function observaRularile(f: ((id: string, r: RezultatActiune) => void) | null): void {
  observator = f;
}

let inCurs: string | null = null;
/** Acțiunea care rulează chiar acum (cea dinăuntru, dacă una rulează alta), sau null: cine scrie documentul o ține minte (ADR 0370 §5). */
export const actiuneInCurs = (): string | null => inCurs;

/**
 * Rulările cerute cât rulează o acțiune (una care rulează alta prin registru), fiecare la locul ei, în ordinea cererii: cea
 * dinafară le spune observatorului pe toate la capăt, în ordinea asta, și când a aruncat (felia 28.2↑-10).
 */
const rulari: Array<[string, RezultatActiune]> = [];

/** Rulează acțiunea doar dacă e permisă și activă; altfel întoarce motivul, fără efect. */
export function ruleaza<C>(r: Registru<C>, id: string, ctx: C): RezultatActiune {
  let rez = stare(r, id, ctx);
  const afara = inCurs;
  // Locul ei e luat înaintea rulării: cea dinafară rămâne înaintea celor rulate de ea; rezultatul se scrie la capăt.
  const loc: [string, RezultatActiune] = [id, rez];
  rulari.push(loc);
  try {
    if (rez.ok) {
      inCurs = id;
      // Un refuz aflat abia rulând (o acțiune la cerere) e rezultatul ei; una care aruncă rămâne „ok” (a rulat).
      rez = r.actiuni.get(id)?.ruleaza(ctx) || rez;
      loc[1] = rez;
    }
  } finally {
    inCurs = afara;
    if (afara === null) for (const [i, x] of rulari.splice(0)) observator?.(i, x);
  }
  return rez;
}
