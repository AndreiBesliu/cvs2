/**
 * Oracolul cititorului de valori al catalogului (ADR 0262, felia 10.9↑e-4): un fragment de TSX se execută de fapt, cu un
 * JSX care adună valorile fiecărei apariții `data-camp={…}`, iar cititorul (`scripts/catalog-valori.ts`) trebuie să dea,
 * pe fiecare apariție, fie „necunoscut”, fie mulțimea de la rulare. Independent de cititor: nu-i folosește regulile, ci
 * doar rularea.
 */
import { transformSync } from '@swc/core';
import { valoriAtribute } from '../../scripts/catalog-valori.ts';

/** Numele libere pe care le poate folosi un fragment, cu valorile lor; `x` alternează între încercări. */
const LIBERE = ['x', 'w', 'f', 'o', 'i', 'Lista', 'lista', 'cuPrefix', 'strica'] as const;

function mediu(incercare: number): Record<string, unknown> {
  return {
    x: incercare % 2 === 0,
    w: ['w1', 'w2'],
    // Cheamă funcțiile primite cu o valoare oarecare (felia 10.9↑e-10: o funcție scrisă pe loc ca argument primește orice).
    f: (...a: unknown[]) => { for (const v of a) if (typeof v === 'function') v('f-arg'); return 'f'; },
    o: { k: 'o' },
    i: 0,
    Lista: () => null,
    lista: ['l1', 'l2'],
    cuPrefix: (a: string[]) => a.map((s) => `p${s}`),
    // O funcție dată prin nume care schimbă lista primită ca al treilea argument (felia 10.9↑e-5).
    strica: (_v: unknown, i: number, arr: unknown[]) => { if (i === 0) arr.push('c'); },
  };
}

/** Indicele acoladei care închide pe cea de la `poz`, peste șiruri și șabloane. */
function inchide(t: string, poz: number): number {
  const stiva = ['{'];
  for (let j = poz + 1; j < t.length; j++) {
    const c = t[j]!;
    const sus = stiva[stiva.length - 1];
    if (sus === '"' || sus === "'") { if (c === '\\') j++; else if (c === sus) stiva.pop(); }
    else if (sus === '`') { if (c === '\\') j++; else if (c === '`') stiva.pop(); else if (c === '$' && t[j + 1] === '{') { stiva.push('{'); j++; } }
    else if (c === '"' || c === "'" || c === '`' || c === '{') stiva.push(c);
    else if (c === '}') { stiva.pop(); if (stiva.length === 0) return j; }
  }
  return -1;
}

/**
 * Fragmentul cu fiecare `data-camp={E}` (sau alt atribut de nume, felia 10.9↑f-2) înlocuit cu `data-camp={__rec(N, E)}`, și
 * numărul aparițiilor.
 */
function instrumentat(fragment: string, atribut = 'data-camp'): { text: string; n: number } {
  let text = fragment;
  let n = 0;
  for (let de = 0; ;) {
    const p = text.indexOf(`${atribut}={`, de);
    if (p < 0) break;
    const a = p + atribut.length + 1;
    const b = inchide(text, a);
    if (b < 0) break;
    const nou = `${atribut}={__rec(${n}, ${text.slice(a + 1, b)})}`;
    text = text.slice(0, p) + nou + text.slice(b + 1);
    de = p + nou.length;
    n++;
  }
  return { text, n };
}

/** Valorile de la rulare, pe apariție (unite pe încercări), sau null dacă fragmentul nu se poate rula. */
export function laRulare(fragment: string, incercari = 4, atribut = 'data-camp'): Set<string>[] | null {
  const { text, n } = instrumentat(fragment, atribut);
  let cod: string;
  try {
    cod = transformSync(text, {
      jsc: { parser: { syntax: 'typescript', tsx: true }, target: 'es2022', transform: { react: { pragma: 'h', pragmaFrag: 'F', runtime: 'classic' } } },
      isModule: false,
    }).code;
  } catch {
    return null;
  }
  const seturi = Array.from({ length: n }, () => new Set<string>());
  // Un element HTML își cheamă funcțiile din atribute (`onClick`) cu o valoare oarecare, ca la un eveniment (felia
  // 10.9↑e-10); o eroare a lor nu oprește fragmentul.
  const h = (t: unknown, p: Record<string, unknown> | null, ...copii: unknown[]): unknown => {
    if (typeof t === 'function') return (t as (q: unknown) => unknown)({ ...(p ?? {}), children: copii });
    for (const [cheie, v] of Object.entries(p ?? {})) if (/^on[A-Z]/.test(cheie) && typeof v === 'function') { try { v('atr'); } catch { /* ca un eveniment */ } }
    return { t, p, copii };
  };
  const rec = (k: number, v: unknown): unknown => { seturi[k]?.add(String(v)); return v; };
  for (let k = 0; k < incercari; k++) {
    const m = mediu(k);
    const env = new Proxy(m, { has: (_t, cheie) => typeof cheie === 'string' && (LIBERE as readonly string[]).includes(cheie) });
    try {
      // `with` cere modul nestrict: fragmentul e un script, iar numele libere vin din mediu.
      new Function('h', 'F', '__rec', '__env', `with (__env) {\n${cod}\n}`)(h, 'F', rec, env);
    } catch {
      return null;
    }
  }
  return seturi;
}

/** Ce spune cititorul pe fiecare apariție `data-camp={…}`, în ordinea din text (null: necunoscut). */
export function laCititor(fragment: string, atribut = 'data-camp'): (readonly string[] | null)[] {
  // Perechea fiecărei apariții din text e apariția din arbore aflată exact pe aceeași poziție (felia 10.9↑e-7).
  const pozitii = [...fragment.matchAll(new RegExp(`${atribut}=\\{`, 'g'))].map((x) => x.index);
  const v = valoriAtribute(fragment, 'f.tsx', [atribut])?.get(atribut) ?? [];
  return pozitii.map((p) => v.find((a) => a.poz === p)?.valori ?? null);
}

/**
 * Pură: judecata oracolului pe un fragment. `exact`: cititorul trebuie să dea exact mulțimea de la rulare; altfel (valori
 * venite din tipul unui parametru, mai largi decât apelurile din fragment) doar s-o cuprindă. O apariție cu valori citite
 * trebuie să fi rulat. `atribut`: atributul de nume urmărit (implicit `data-camp`). Întoarce greșelile, goale dacă
 * fragmentul trece.
 */
export function judeca(fragment: string, exact = true, atribut = 'data-camp'): string[] {
  const citite = laCititor(fragment, atribut);
  if (citite.every((c) => c === null)) return [];
  const rulate = laRulare(fragment, 4, atribut);
  if (!rulate) return ['fragmentul nu rulează, deși cititorul îi dă valori'];
  const gresite: string[] = [];
  citite.forEach((c, k) => {
    if (c === null) return;
    const s = rulate[k] ?? new Set<string>();
    const cs = new Set(c);
    const lipsa = [...s].filter((v) => !cs.has(v));
    if (lipsa.length > 0) gresite.push(`apariția ${k}: la rulare și ${JSON.stringify(lipsa)}, citite ${JSON.stringify(c)}`);
    if (s.size === 0) { gresite.push(`apariția ${k}: citite ${JSON.stringify(c)}, dar n-a rulat`); return; }
    if (exact && [...cs].some((v) => !s.has(v))) gresite.push(`apariția ${k}: citite ${JSON.stringify(c)}, la rulare ${JSON.stringify([...s])}`);
  });
  return gresite;
}
