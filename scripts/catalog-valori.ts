/**
 * Valorile atributelor de nume scrise ca expresie, citite pe arborele sintactic al fișierului (ADR 0262, felia 10.9↑e-3).
 *
 * Regula e prudentă prin construcție: pentru un identificator din atribut se caută legarea lui după domeniu (ca în JS,
 * nu după locul din text), iar valorile se citesc doar dacă legarea e:
 * - parametrul întâi (un nume simplu) al unei funcții date lui `.map(` chemat direct pe o listă scrisă doar din șiruri
 *   (`['a', 'b'].map((v) =>`, și cu `as const` sau între paranteze);
 * - parametrul întâi al unei funcții date lui `.map(` chemat pe un nume legat de un `const` de la nivelul modulului,
 *   inițializat direct cu o asemenea listă;
 * - un parametru cu tipul o uniune închisă de literali-șir (`v: 'a' | 'b'`, și cu o valoare implicită).
 * Orice altă legare (alți parametri, destructurări, `const` local, importuri, un nume nedeclarat) dă valori necunoscute,
 * deci expresia își cere excepția. Peste ele: un șir scris, o condiție între asemenea valori și un șablon (toate
 * combinațiile, cel mult 200). Un fișier care nu se poate citi dă valori necunoscute peste tot.
 */
import { parseSync } from '@swc/core';

// Arborele swc, citit doar pe câmpurile folosite aici: un nod e un obiect cu `type`.
type Nod = { readonly type: string; readonly [k: string]: unknown };

const eNod = (x: unknown): x is Nod => typeof x === 'object' && x !== null && typeof (x as { type?: unknown }).type === 'string';
const nod = (x: unknown): Nod | null => (eNod(x) ? x : null);
const noduri = (x: unknown): Nod[] => (Array.isArray(x) ? x.filter(eNod) : []);
const sir = (n: Nod | null, camp: string): string | null => {
  const v = n?.[camp];
  return typeof v === 'string' ? v : null;
};

/** O legare: valorile pe care le poate lua numele (un parametru citit), lista unui `const` de modul, sau nimic știut. */
type Legare = { readonly valori: readonly string[] } | { readonly lista: readonly string[] } | { readonly necunoscut: true };
const NECUNOSCUT: Legare = { necunoscut: true };

class Domeniu {
  readonly nume = new Map<string, Legare>();
  readonly parinte: Domeniu | null;
  readonly functie: boolean;
  constructor(parinte: Domeniu | null, functie: boolean) {
    this.parinte = parinte;
    this.functie = functie;
  }
  /** Legarea cea mai apropiată după domeniu; null pentru un nume nedeclarat în fișier. */
  cauta(v: string): Legare | null {
    for (let d: Domeniu | null = this; d; d = d.parinte) {
      const l = d.nume.get(v);
      if (l) return l;
    }
    return null;
  }
  /** Domeniul funcției (sau al modulului) în care se ridică un `var`. */
  alFunctiei(): Domeniu {
    let d: Domeniu = this;
    while (!d.functie && d.parinte) d = d.parinte;
    return d;
  }
}

/** Numele legate de un tipar (fără cheile obiectelor). */
function legate(p: Nod | null, acc: string[] = []): string[] {
  if (!p) return acc;
  switch (p.type) {
    case 'Identifier': { const v = sir(p, 'value'); if (v) acc.push(v); break; }
    case 'Parameter': legate(nod(p.pat), acc); break;
    case 'TsParameterProperty': legate(nod(p.param), acc); break;
    case 'AssignmentPattern': legate(nod(p.left), acc); break;
    case 'RestElement': legate(nod(p.argument), acc); break;
    case 'ArrayPattern': for (const e of noduri(p.elements)) legate(e, acc); break;
    case 'ObjectPattern':
      for (const q of noduri(p.properties)) {
        if (q.type === 'AssignmentPatternProperty') legate(nod(q.key), acc);
        else if (q.type === 'KeyValuePatternProperty') legate(nod(q.value), acc);
        else legate(q, acc);
      }
      break;
    default: break;
  }
  return acc;
}

/** Fără paranteze, `as const`, `as T`, `satisfies T` și `!`. */
function desfacut(e: Nod | null): Nod | null {
  let x = e;
  while (x && ['ParenthesisExpression', 'TsConstAssertion', 'TsAsExpression', 'TsSatisfiesExpression', 'TsNonNullExpression'].includes(x.type)) {
    x = nod(x.expression);
  }
  return x;
}

/** Elementele unei liste scrise doar din șiruri, sau null. */
function listaScrisa(e: Nod | null): string[] | null {
  const x = desfacut(e);
  if (!x || x.type !== 'ArrayExpression' || !Array.isArray(x.elements) || x.elements.length === 0) return null;
  const valori: string[] = [];
  for (const el of x.elements as unknown[]) {
    const o = el as { spread?: unknown; expression?: unknown } | null;
    const s = o && !o.spread ? nod(o.expression) : null;
    const v = s?.type === 'StringLiteral' ? sir(s, 'value') : null;
    if (v === null) return null;
    valori.push(v);
  }
  return valori;
}

/** Valorile unui tip: o uniune închisă de literali-șir (sau unul singur), altfel null. */
function valoriTip(t: Nod | null): string[] | null {
  if (!t) return null;
  if (t.type === 'TsTypeAnnotation') return valoriTip(nod(t.typeAnnotation));
  if (t.type === 'TsParenthesizedType') return valoriTip(nod(t.typeAnnotation));
  if (t.type === 'TsLiteralType') {
    const l = nod(t.literal);
    const v = l?.type === 'StringLiteral' ? sir(l, 'value') : null;
    return v === null ? null : [v];
  }
  if (t.type === 'TsUnionType') {
    const toate: string[] = [];
    for (const u of noduri(t.types)) {
      const v = valoriTip(u);
      if (!v) return null;
      toate.push(...v);
    }
    return toate.length > 0 ? toate : null;
  }
  return null;
}

/** Legarea unui parametru: tipul din șiruri al unui nume simplu (și cu valoare implicită), sau `deLaMap` pentru primul. */
function legareParametru(p: Nod, primul: boolean, deLaMap: readonly string[] | null): Legare {
  const pat = p.type === 'Parameter' ? nod(p.pat) : p;
  if (pat?.type === 'Identifier') {
    if (primul && deLaMap) return { valori: deLaMap };
    const v = valoriTip(nod(pat.typeAnnotation));
    return v ? { valori: v } : NECUNOSCUT;
  }
  if (pat?.type === 'AssignmentPattern') {
    const stanga = nod(pat.left);
    const v = stanga?.type === 'Identifier' ? valoriTip(nod(stanga.typeAnnotation)) : null;
    return v ? { valori: v } : NECUNOSCUT;
  }
  return NECUNOSCUT;
}

const FUNCTII = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
const BLOCURI = new Set(['BlockStatement', 'FunctionBody', 'ForStatement', 'ForInStatement', 'ForOfStatement', 'SwitchStatement', 'CatchClause', 'StaticBlock']);

/** Declarațiile `var` din `n`, fără să intre în alte funcții. */
function variabileVar(n: unknown, acc: string[] = []): string[] {
  if (Array.isArray(n)) { for (const x of n) variabileVar(x, acc); return acc; }
  if (typeof n === 'object' && n !== null && !eNod(n)) {
    for (const [k, v] of Object.entries(n)) if (k !== 'span') variabileVar(v, acc);
    return acc;
  }
  const x = nod(n);
  if (!x || FUNCTII.has(x.type) || x.type === 'ClassMethod' || x.type === 'Constructor') return acc;
  if (x.type === 'VariableDeclaration' && x.kind === 'var') for (const d of noduri(x.declarations)) legate(nod(d.id), acc);
  for (const k of Object.keys(x)) if (k !== 'span') variabileVar(x[k], acc);
  return acc;
}

/** Declarațiile directe dintr-o listă de instrucțiuni (fără `var`, ridicat separat). */
function declaratii(stmts: readonly Nod[], d: Domeniu, modul: boolean): void {
  for (let s of stmts) {
    if (s.type === 'ExportDeclaration') s = nod(s.declaration) ?? s;
    if (s.type === 'VariableDeclaration' && s.kind !== 'var') {
      for (const dc of noduri(s.declarations)) {
        const id = nod(dc.id);
        const lista = modul && s.kind === 'const' && id?.type === 'Identifier' ? listaScrisa(nod(dc.init)) : null;
        if (lista && id) d.nume.set(sir(id, 'value') ?? '', { lista });
        else for (const v of legate(id)) d.nume.set(v, NECUNOSCUT);
      }
    } else if (s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration' || s.type === 'TsEnumDeclaration') {
      const v = sir(nod(s.identifier ?? s.id), 'value');
      if (v) d.nume.set(v, NECUNOSCUT);
    } else if (s.type === 'ImportDeclaration') {
      for (const sp of noduri(s.specifiers)) { const v = sir(nod(sp.local), 'value'); if (v) d.nume.set(v, NECUNOSCUT); }
    }
  }
}

/** Valorile unei expresii în domeniul `d`, sau null. */
function valori(e: Nod | null, d: Domeniu): string[] | null {
  const x = desfacut(e);
  if (!x) return null;
  if (x.type === 'StringLiteral') { const v = sir(x, 'value'); return v === null ? null : [v]; }
  if (x.type === 'ConditionalExpression') {
    const a = valori(nod(x.consequent), d);
    const b = a ? valori(nod(x.alternate), d) : null;
    return a && b ? [...a, ...b] : null;
  }
  if (x.type === 'Identifier') {
    const l = d.cauta(sir(x, 'value') ?? '');
    return l && 'valori' in l ? [...l.valori] : null;
  }
  if (x.type === 'TemplateLiteral') {
    const quasis = noduri(x.quasis);
    const expresii = noduri(x.expressions);
    let rezultat = [''];
    for (let i = 0; i < quasis.length; i++) {
      const fix = sir(quasis[i] ?? null, 'cooked');
      if (fix === null) return null;
      rezultat = rezultat.map((r) => r + fix);
      if (i < expresii.length) {
        const parte = valori(expresii[i] ?? null, d);
        if (!parte) return null;
        rezultat = rezultat.flatMap((r) => parte.map((p) => r + p));
        if (rezultat.length > 200) return null;
      }
    }
    return rezultat;
  }
  return null;
}

/** Lista parcursă de un `.map(`: scrisă chiar acolo, sau a unui `const` de modul. */
function listaParcursa(obiect: Nod | null, d: Domeniu): string[] | null {
  const scrisa = listaScrisa(obiect);
  if (scrisa) return scrisa;
  const x = desfacut(obiect);
  if (x?.type !== 'Identifier') return null;
  const l = d.cauta(sir(x, 'value') ?? '');
  return l && 'lista' in l ? [...l.lista] : null;
}

/** Atributele de nume găsite: numele, locul și valorile. */
interface Atribut { readonly nume: string; readonly loc: number; readonly valori: string[] | null }

function parcurge(n: unknown, d: Domeniu, iesire: Atribut[], deLaMap: readonly string[] | null = null): void {
  if (Array.isArray(n)) { for (const x of n) parcurge(x, d, iesire); return; }
  // Obiectele fără `type` (argumentele unui apel, `{ spread, expression }`) se parcurg mai departe.
  if (typeof n === 'object' && n !== null && !eNod(n)) {
    for (const [k, v] of Object.entries(n)) if (k !== 'span') parcurge(v, d, iesire);
    return;
  }
  const x = nod(n);
  if (!x) return;
  if (FUNCTII.has(x.type) || x.type === 'ClassMethod' || x.type === 'Constructor' || x.type === 'PrivateMethod') {
    const f = x.type === 'ClassMethod' || x.type === 'PrivateMethod' ? nod(x.function) : x;
    const dom = new Domeniu(d, true);
    if (x.type === 'FunctionExpression') { const v = sir(nod(x.identifier), 'value'); if (v) dom.nume.set(v, NECUNOSCUT); }
    const params = noduri(f?.params);
    params.forEach((p, i) => {
      const l = legareParametru(p, i === 0, deLaMap);
      for (const v of legate(p)) dom.nume.set(v, l);
    });
    for (const v of variabileVar(f?.body)) dom.nume.set(v, NECUNOSCUT);
    // Valorile implicite ale parametrilor și corpul, în domeniul funcției.
    parcurge(params, dom, iesire);
    parcurge(f?.body, dom, iesire);
    return;
  }
  if (BLOCURI.has(x.type)) {
    const dom = new Domeniu(d, false);
    if (x.type === 'CatchClause') for (const v of legate(nod(x.param))) dom.nume.set(v, NECUNOSCUT);
    if (x.type === 'ForStatement' || x.type === 'ForInStatement' || x.type === 'ForOfStatement') {
      const init = nod(x.init ?? x.left);
      if (init?.type === 'VariableDeclaration' && init.kind !== 'var') for (const dc of noduri(init.declarations)) for (const v of legate(nod(dc.id))) dom.nume.set(v, NECUNOSCUT);
    }
    declaratii(noduri(x.stmts), dom, false);
    if (x.type === 'SwitchStatement') for (const c of noduri(x.cases)) declaratii(noduri(c.consequent), dom, false);
    for (const k of Object.keys(x)) if (k !== 'span') parcurge(x[k], dom, iesire);
    return;
  }
  if (x.type === 'ClassDeclaration' || x.type === 'ClassExpression') {
    const dom = new Domeniu(d, false);
    const v = sir(nod(x.identifier), 'value');
    if (v) dom.nume.set(v, NECUNOSCUT);
    for (const k of Object.keys(x)) if (k !== 'span') parcurge(x[k], dom, iesire);
    return;
  }
  if (x.type === 'CallExpression') {
    const callee = nod(x.callee);
    const prop = callee?.type === 'MemberExpression' ? nod(callee.property) : null;
    const args = Array.isArray(x.arguments) ? (x.arguments as { spread?: unknown; expression?: unknown }[]) : [];
    const cb = args[0] && !args[0].spread ? nod(args[0].expression) : null;
    if (prop?.type === 'Identifier' && sir(prop, 'value') === 'map' && cb && FUNCTII.has(cb.type)) {
      const lista = listaParcursa(nod(callee?.object), d);
      parcurge(callee, d, iesire);
      parcurge(cb, d, iesire, lista);
      parcurge(args.slice(1).map((a) => a.expression), d, iesire);
      return;
    }
  }
  if (x.type === 'JSXAttribute') {
    const nume = sir(nod(x.name), 'value');
    const val = nod(x.value);
    if (nume && val?.type === 'JSXExpressionContainer') {
      const loc = (x.span as { start?: number } | undefined)?.start ?? 0;
      iesire.push({ nume, loc, valori: valori(nod(val.expression), d) });
    }
  }
  for (const k of Object.keys(x)) if (k !== 'span') parcurge(x[k], d, iesire);
}

/**
 * Pură: pentru fiecare atribut din `numeAtribute`, valorile fiecărei apariții `atribut={…}` din fișier, în ordinea din
 * text (null unde nu se pot citi). Null dacă fișierul nu se poate citi.
 */
export function valoriAtribute(text: string, fisier: string, numeAtribute: readonly string[]): Map<string, (string[] | null)[]> | null {
  let modul: Nod;
  try {
    modul = parseSync(text, { syntax: 'typescript', tsx: fisier.endsWith('.tsx') }) as unknown as Nod;
  } catch {
    return null;
  }
  const radacina = new Domeniu(null, true);
  const corp = noduri(modul.body);
  declaratii(corp, radacina, true);
  for (const v of variabileVar(corp)) if (!radacina.nume.has(v)) radacina.nume.set(v, NECUNOSCUT);
  const gasite: Atribut[] = [];
  parcurge(corp, radacina, gasite);
  gasite.sort((a, b) => a.loc - b.loc);
  const rezultat = new Map<string, (string[] | null)[]>();
  for (const a of numeAtribute) rezultat.set(a, gasite.filter((g) => g.nume === a).map((g) => g.valori));
  return rezultat;
}

/** Pură: valorile unei expresii singure (un șir, o condiție, un șablon din acestea), fără nume; null altfel. */
export function valoriLiterale(expresie: string): string[] | null {
  const m = valoriAtribute(`<i x={${expresie}} />`, 'e.tsx', ['x']);
  return m?.get('x')?.[0] ?? null;
}
