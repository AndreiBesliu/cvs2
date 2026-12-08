import { CAPABILITATI, type Capabilitate } from '../../../shared/capabilitati.ts';
import { catalogCurat, problemeCatalog, type Catalog, type DurataReducere, type Nivel, type ProblemaCatalog, type Reducere } from '../../../shared/abonamente.ts';
import { stabil } from '../../../shared/abonamenteCatalog.ts';

/**
 * Formularul filei Abonamente (ADR 0400 §G 25, felia 29.A↑d), pur: catalogul arătat în câmpuri (prețurile în euro, ca text,
 * cu virgula limbii; data de sfârșit a unei reduceri ca zi; numărul maxim de folosiri ca text) și catalogul cerut din ele,
 * cu greșelile pe câmp. Id-urile Stripe nu se scriu din formular: rămân ale catalogului citit (serverul oricum le ignoră pe
 * cele trimise, 29.A↑b-2). Judecata întreagă rămâne a serverului (`pregatesteCatalog`); aici, `problemeCatalog` dă aceleași
 * coduri înainte de „Salvează”.
 */

export type NivelFormular = {
  readonly cheie: string;
  readonly nivel: Nivel;
  readonly luna: string;
  readonly an: string;
  /** Ordinea, ca text: se poate goli cât scrii (recenzia 47930612569). */
  readonly ordine: string;
  /** Nivelul era în catalogul citit: id-ul nu se mai schimbă. */
  readonly existent: boolean;
};

export type ReducereFormular = {
  readonly cheie: string;
  readonly reducere: Reducere;
  /** Procentul (întreg) sau suma în euro, ca text. */
  readonly valoare: string;
  /** Ziua de sfârșit (`aaaa-ll-zz`), sau gol. */
  readonly pana: string;
  readonly maxFolosiri: string;
  /** Numărul de luni al unei durate „luni”, ca text (gol pentru celelalte durate). */
  readonly luni: string;
};

export type Formular = { readonly versiune: number; readonly niveluri: readonly NivelFormular[]; readonly reduceri: readonly ReducereFormular[] };

export type GreseliFormular = {
  /** Câmpurile de neînțeles, după cheia rândului: `luna`, `an`, `ordine`, `valoare`, `luni`, `pana`, `maxFolosiri`. */
  readonly campuri: Readonly<Record<string, readonly string[]>>;
  readonly probleme: readonly ProblemaCatalog[];
};

const ZI_MS = 86_400_000;

/** Suma în cenți din textul unui preț în euro („9,99”, „9.99”, „10”); null pentru altceva (negativ, peste 2 zecimale). */
export function centiDin(text: string): number | null {
  const t = text.trim().replace(/\s/g, '');
  const m = /^(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(t);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

/** Textul unui preț în euro, cu separatorul limbii, fără zecimale când suma e întreagă. */
export function textEuro(centi: number, limba: 'ro' | 'en'): string {
  const e = Math.floor(centi / 100);
  const c = centi % 100;
  return c === 0 ? String(e) : `${e}${limba === 'ro' ? ',' : '.'}${String(c).padStart(2, '0')}`;
}

/** Ziua (UTC) a unui moment, `aaaa-ll-zz`. */
export const ziDin = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

/** Sfârșitul zilei date (UTC), sau null dacă textul nu e o zi. */
export function sfarsitZi(text: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (!Number.isFinite(ms) || ziDin(ms) !== text.trim()) return null;
  return ms + ZI_MS - 1;
}

export function formularDin(c: Catalog, limba: 'ro' | 'en'): Formular {
  return {
    versiune: c.versiune,
    niveluri: c.niveluri.map((n) => ({ cheie: `n:${n.id}`, nivel: n, luna: textEuro(n.preturi.luna.suma, limba), an: textEuro(n.preturi.an.suma, limba), ordine: String(n.ordine), existent: true })),
    reduceri: c.reduceri.map((r) => ({
      cheie: `r:${r.id}`, reducere: r, valoare: r.fel === 'procent' ? String(r.valoare) : textEuro(r.valoare, limba),
      pana: r.pana === null ? '' : ziDin(r.pana), maxFolosiri: r.maxFolosiri === null ? '' : String(r.maxFolosiri),
      luni: r.durata.fel === 'luni' ? String(r.durata.luni) : '',
    })),
  };
}

/**
 * Cheia unui rând nou: `<prefix><n>`, cu n peste toate cheile de acest fel din formular. Nu ține de id: id-ul se schimbă din
 * câmpul „Id”, iar primul id liber poate fi iar unul deja folosit ca cheie (recenzia 47930612569: două niveluri cu aceeași cheie).
 */
function cheieNoua(prefix: string, chei: readonly string[]): string {
  const n = Math.max(0, ...chei.filter((c) => c.startsWith(prefix)).map((c) => Number(c.slice(prefix.length))).filter(Number.isInteger));
  return `${prefix}${n + 1}`;
}

/** Primul id liber de forma `<baza>-<n>`. */
function idLiber(baza: string, folosite: ReadonlySet<string>): string {
  for (let i = 1; ; i++) if (!folosite.has(`${baza}-${i}`)) return `${baza}-${i}`;
}

export function cuNivelNou(f: Formular): Formular {
  const id = idLiber('nivel', new Set(f.niveluri.map((n) => n.nivel.id)));
  // Ordinea scrisă în câmpuri, nu cea citită (din 29.A↑d-2, câmpul e text); un câmp de neînțeles ia ordinea citită a rândului.
  const ordine = Math.max(0, ...f.niveluri.map((n) => (/^\d{1,3}$/.test(n.ordine.trim()) ? Number(n.ordine.trim()) : n.nivel.ordine))) + 1;
  const nivel: Nivel = {
    id, nume: { ro: '', en: '' }, descriere: { ro: '', en: '' }, capabilitati: ['desen'], ordine, vizibil: false,
    preturi: { luna: { suma: 0, stripe: null }, an: { suma: 0, stripe: null } }, stripeProdus: null, revizie: 0,
  };
  return { ...f, niveluri: [...f.niveluri, { cheie: cheieNoua('nou-n:', f.niveluri.map((n) => n.cheie)), nivel, luna: '', an: '', ordine: String(ordine), existent: false }] };
}

export function cuReducereNoua(f: Formular): Formular {
  const id = idLiber('reducere', new Set(f.reduceri.map((r) => r.reducere.id)));
  const reducere: Reducere = {
    id, cod: '', fel: 'procent', valoare: 0, durata: { fel: 'o-data' }, niveluri: [], pana: null, maxFolosiri: null, activa: true,
    stripeCupon: null, stripeCod: null,
  };
  return { ...f, reduceri: [...f.reduceri, { cheie: cheieNoua('nou-r:', f.reduceri.map((r) => r.cheie)), reducere, valoare: '', pana: '', maxFolosiri: '', luni: '' }] };
}

export const cuCapabilitate = (n: Nivel, c: Capabilitate, are: boolean): Nivel => ({
  ...n, capabilitati: CAPABILITATI.filter((x) => (x === c ? are : n.capabilitati.includes(x))),
});

export const durataNoua = (fel: DurataReducere['fel'], luni: number): DurataReducere => (fel === 'luni' ? { fel, luni } : { fel });

/** Catalogul cerut din formular, sau greșelile lui (pe câmp și codurile judecății, ca pe server). */
export function catalogDinFormular(f: Formular): { readonly ok: true; readonly catalog: Catalog } | { readonly ok: false; readonly greseli: GreseliFormular } {
  const campuri: Record<string, string[]> = {};
  const greseala = (cheie: string, camp: string): void => { (campuri[cheie] ??= []).push(camp); };
  const niveluri = f.niveluri.map((n): Nivel => {
    const luna = centiDin(n.luna);
    const an = centiDin(n.an);
    if (luna === null) greseala(n.cheie, 'luna');
    if (an === null) greseala(n.cheie, 'an');
    const ordine = /^\d{1,3}$/.test(n.ordine.trim()) ? Number(n.ordine.trim()) : null;
    if (ordine === null) greseala(n.cheie, 'ordine');
    return { ...n.nivel, ordine: ordine ?? n.nivel.ordine, preturi: { luna: { ...n.nivel.preturi.luna, suma: luna ?? 0 }, an: { ...n.nivel.preturi.an, suma: an ?? 0 } } };
  });
  const reduceri = f.reduceri.map((r): Reducere => {
    const valoare = r.reducere.fel === 'procent' ? (/^\d{1,3}$/.test(r.valoare.trim()) ? Number(r.valoare.trim()) : null) : centiDin(r.valoare);
    if (valoare === null) greseala(r.cheie, 'valoare');
    let durata = r.reducere.durata;
    if (durata.fel === 'luni') {
      const luni = /^\d{1,2}$/.test(r.luni.trim()) ? Number(r.luni.trim()) : null;
      if (luni === null) greseala(r.cheie, 'luni');
      else durata = { fel: 'luni', luni };
    }
    const pana = r.pana.trim() === '' ? null : sfarsitZi(r.pana);
    if (r.pana.trim() !== '' && pana === null) greseala(r.cheie, 'pana');
    const m = r.maxFolosiri.trim();
    const maxFolosiri = m === '' ? null : /^\d{1,6}$/.test(m) ? Number(m) : null;
    if (m !== '' && maxFolosiri === null) greseala(r.cheie, 'maxFolosiri');
    return { ...r.reducere, cod: r.reducere.cod.trim().toUpperCase(), valoare: valoare ?? 0, durata, pana, maxFolosiri };
  });
  const catalog: Catalog = { versiune: f.versiune, niveluri, reduceri };
  const probleme = problemeCatalog(catalog);
  if (Object.keys(campuri).length > 0 || probleme.length > 0) return { ok: false, greseli: { campuri, probleme } };
  return { ok: true, catalog: catalogCurat(catalog) };
}

/** Formularul spune altceva decât catalogul citit (aceeași listă în altă ordine e același catalog). */
export function schimbat(f: Formular, citit: Catalog | null): boolean {
  const r = catalogDinFormular(f);
  if (!r.ok) return true;
  return citit === null || stabil(catalogCurat(r.catalog)) !== stabil(catalogCurat(citit));
}
