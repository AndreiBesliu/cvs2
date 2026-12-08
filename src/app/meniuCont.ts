/**
 * Meniul contului (ADR 0120), pe hârtie: rândurile lui după cine e logat, capul (numele și planul de azi, sau că nu e nimeni)
 * și ce scrie pe butonul Cont. Capul vine din contul ținut de aplicație (`dreptCont.ts`), deci meniul se deschide pe loc,
 * fără server; serverul îl întreabă doar panoul contului.
 */
import { dreptLaZi, ZILE_PROBA, zileRamase } from '../../shared/conturi.ts';
import { limba, traduce } from '../i18n/t.ts';
import type { Limba } from '../i18n/tipuri.ts';
import type { ContTinut } from './dreptCont.ts';

/**
 * Un rând al meniului: panoul contului (logat) sau logarea (nelogat), abonamentul (ADR 0400 §D, cu contul deschis), raportările omului, proiectele din browser (ADR 0370 §6,
 * oricui, și fără cont), frezele omului (ADR 0300 §3, oricui, și fără cont), manualul, aspectul interfeței (ADR 0250 §3), setările (ADR 0330 §6), o raportare nouă, sugestia, ieșirea.
 */
export type IdMeniuCont = 'cont' | 'intra' | 'abonament' | 'raportari' | 'proiecte' | 'freze' | 'manual' | 'aspect' | 'setari' | 'raporteaza' | 'sugestie' | 'iesi';

/**
 * Rândurile, de sus în jos; `null` e linia dinaintea ieșirii. Raportările (ADR 0116 §C) cer contul deschis, cu adresa
 * confirmată (un drept primit), ca serverul. Sugestia stă doar unde stătea și butonul ei (ADR 0111: în afara instanței live,
 * fără `?test`), iar ieșirea doar cu un cont ținut.
 */
export function randuriMeniuCont(cont: ContTinut | null, sugestie: boolean): readonly (IdMeniuCont | null)[] {
  const deschis = cont !== null && cont.drept !== null;
  return [
    cont ? 'cont' : 'intra',
    ...(deschis ? (['abonament', 'raportari'] as const) : []),
    'proiecte',
    'freze',
    'manual',
    'aspect',
    'setari',
    ...(deschis ? (['raporteaza'] as const) : []),
    ...(sugestie ? (['sugestie'] as const) : []),
    ...(cont ? ([null, 'iesi'] as const) : []),
  ];
}

/**
 * Capul meniului: numele și planul de azi (după zilele offline, proba poate fi trecută); adresa neconfirmată, încă fără
 * drept; sau nimeni logat, cu proba unui cont nou.
 */
export function capMeniuCont(cont: ContTinut | null, acum: number, l: Limba = limba()): { readonly titlu: string; readonly rand: string } {
  if (!cont) return { titlu: traduce(l, 'editare.cont.nelogat'), rand: traduce(l, 'editare.cont.proba-noua', { n: ZILE_PROBA }) };
  if (!cont.drept) return { titlu: cont.nume, rand: traduce(l, 'editare.cont.neconfirmat') };
  const d = dreptLaZi(cont.drept, acum);
  if (d.plan === 'proba') {
    return {
      titlu: cont.nume,
      rand: d.pana === null ? traduce(l, 'editare.cont.plan.expirat') : traduce(l, 'editare.cont.plan.proba', { n: zileRamase(d.pana, acum) }),
    };
  }
  // Un abonament purtat ca expirat (ADR 0400) își ține nivelul: nu e „Proba s-a încheiat”.
  if (d.plan === 'expirat' && d.nivel !== undefined) return { titlu: cont.nume, rand: traduce(l, 'editare.cont.plan.abonament-incheiat') };
  return { titlu: cont.nume, rand: traduce(l, `editare.cont.plan.${d.plan}`) };
}

/** Numele de pe butonul Cont: primul cuvânt; o adresă (contul neconfirmat poartă adresa ca nume), partea dinaintea lui @. */
export function numeButon(nume: string): string {
  const s = nume.trim();
  return (s.includes('@') ? s.slice(0, s.indexOf('@')) : s.split(/\s+/)[0]) || s;
}

/**
 * Inițialele din cercul butonului: primele litere ale primelor două cuvinte, cu majusculă. O adresă (fără spații) dă o singură
 * literă, a părții dinaintea lui @.
 */
export function initiale(nume: string): string {
  const s = nume.trim();
  const cuvinte = (s.includes('@') ? s.slice(0, s.indexOf('@')) : s).split(/\s+/).filter((c) => c !== '');
  return cuvinte.slice(0, 2).map((c) => [...c][0] ?? '').join('').toLocaleUpperCase() || '?';
}
