/**
 * Valorile atributelor de nume scrise ca expresie, citite pe arborele sintactic al fișierului, fiecare apariție cu poziția
 * ei în text (ADR 0262, feliile 10.9↑e-3 … 10.9↑e-8).
 *
 * Regula e „necunoscut din principiu”: pentru un identificator din atribut se caută legarea lui după domeniu (ca în JS,
 * nu după locul din text), iar valorile se citesc doar dacă legarea e:
 * - parametrul întâi (un nume simplu, obligatoriu) al unei funcții date lui `.map(` chemat direct pe o listă scrisă doar
 *   din șiruri (`['a', 'b'].map((v) =>`, și cu `as const` sau între paranteze), dacă funcția e o săgeată scrisă pe loc,
 *   cu cel mult 2 parametri, fără rest (`functieAdmisa`, felia 10.9↑e-6: altfel ar putea schimba lista prin al treilea);
 * - parametrul întâi al unei funcții date lui `.map(` chemat pe un nume legat de un `const` de la nivelul modulului,
 *   neexportat, inițializat direct cu o asemenea listă (tot cu o săgeată scrisă pe loc, cel mult 2 parametri, fără rest);
 * - un parametru obligatoriu (fără `?`, fără valoare implicită, fără rest) cu tipul o uniune închisă de literali-șir.
 * și doar dacă legarea nu e atinsă altfel decât la declarare și la citire (o atribuire, `++` / `--`, `delete`, ținta unui
 * `for … of`). O funcție dată unei metode a unei liste în afara formei admise are toți parametrii necunoscuți, oricare
 * le-ar fi tipul. O listă de modul rămâne citită doar dacă fiecare altă apariție a numelui ei e o formă din lista albă
 * (felia 10.9↑e-5): `NUME.length`, `NUME.includes(…)` și câteva înrudite, sau `NUME.map(…)` / `forEach` / `filter` /
 * `some` … cu o funcție-săgeată scrisă pe loc, cu cel mult 2 parametri (`reduce`: 3), fără rest; orice altă apariție
 * (o funcție dată prin nume, o metodă din afara listei, numele dat mai departe) o face necunoscută. Orice nod cu
 * parametri e un domeniu de funcție (și blocul static de clasă, pentru `var`); un tip de nod pe care cititorul nu-l
 * cunoaște, ori unul TypeScript care ține cod (`namespace`, `enum` …), face tot fișierul necunoscut. Peste
 * valori: un șir scris, o condiție între ele și un șablon (toate combinațiile, cel mult 200). Un fișier care nu se poate
 * citi dă valori necunoscute peste tot.
 */
import { parseSync } from '@swc/core';

// Arborele swc, citit doar pe câmpurile folosite aici: un nod e un obiect cu `type`.
type Nod = { readonly type: string; readonly [k: string]: unknown };
type Obiect = { readonly [k: string]: unknown };

const eObiect = (x: unknown): x is Obiect => typeof x === 'object' && x !== null && !Array.isArray(x);
const eNod = (x: unknown): x is Nod => eObiect(x) && typeof x.type === 'string';
const nod = (x: unknown): Nod | null => (eNod(x) ? x : null);
const noduri = (x: unknown): Nod[] => (Array.isArray(x) ? x.filter(eNod) : []);
const sir = (n: Obiect | null, camp: string): string | null => {
  const v = n?.[camp];
  return typeof v === 'string' ? v : null;
};

/**
 * O legare, câte un obiect pe declarație: valorile unui parametru citit, lista unui `const` de modul, parametrul lui
 * `.map(` pe o asemenea listă (`dinLista`), sau nimic știut. `atinsa`: numele a fost atins altfel decât la citire.
 */
interface Legare {
  readonly valori?: readonly string[];
  readonly lista?: readonly string[];
  readonly dinLista?: Legare;
  atinsa: boolean;
}
const necunoscut = (): Legare => ({ atinsa: false });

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
}

/**
 * Tipurile de noduri pe care cititorul le cunoaște (cele din sursa editorului, plus câteva înrudite). Un nod de alt tip
 * (în afara tipurilor TypeScript, `Ts…`, care nu leagă valori) face tot fișierul necunoscut.
 */
export const TIPURI_CUNOSCUTE: ReadonlySet<string> = new Set([
  'ArrayExpression', 'ArrayPattern', 'ArrowFunctionExpression', 'AssignmentExpression', 'AssignmentPattern',
  'AssignmentPatternProperty', 'AwaitExpression', 'BigIntLiteral', 'BinaryExpression', 'BlockStatement', 'BooleanLiteral',
  'BreakStatement', 'CallExpression', 'CatchClause', 'ClassDeclaration', 'ClassExpression', 'ClassMethod', 'ClassProperty',
  'Computed', 'ConditionalExpression', 'Constructor', 'ContinueStatement', 'DebuggerStatement', 'DoWhileStatement',
  'EmptyStatement', 'ExportAllDeclaration', 'ExportDeclaration', 'ExportDefaultDeclaration', 'ExportDefaultExpression',
  'ExportNamedDeclaration', 'ExportSpecifier', 'ExpressionStatement', 'ForInStatement', 'ForOfStatement', 'ForStatement',
  'FunctionBody', 'FunctionDeclaration', 'FunctionExpression', 'GetterProperty', 'Identifier', 'IfStatement', 'Import',
  'ImportDeclaration', 'ImportDefaultSpecifier', 'ImportNamespaceSpecifier', 'ImportSpecifier', 'JSXAttribute',
  'JSXClosingElement', 'JSXClosingFragment', 'JSXElement', 'JSXEmptyExpression', 'JSXExpressionContainer', 'JSXFragment',
  'JSXMemberExpression', 'JSXNamespacedName', 'JSXOpeningElement', 'JSXOpeningFragment', 'JSXText', 'KeyValuePatternProperty',
  'KeyValueProperty', 'LabeledStatement', 'MemberExpression', 'MetaProperty', 'MethodProperty', 'Module', 'NewExpression',
  'NullLiteral', 'NumericLiteral', 'ObjectExpression', 'ObjectPattern', 'OptionalChainingExpression', 'Parameter',
  'ParenthesisExpression', 'PrivateMethod', 'PrivateName', 'PrivateProperty', 'RegExpLiteral', 'RestElement',
  'ReturnStatement', 'SequenceExpression', 'SetterProperty', 'SpreadElement', 'StaticBlock', 'StringLiteral', 'Super',
  'SuperPropExpression', 'SwitchCase', 'SwitchStatement', 'TaggedTemplateExpression', 'TemplateElement', 'TemplateLiteral',
  'ThisExpression', 'ThrowStatement', 'TryStatement', 'UnaryExpression', 'UpdateExpression', 'UsingDeclaration',
  'VariableDeclaration', 'VariableDeclarator', 'WhileStatement', 'YieldExpression',
  // Din TypeScript, cele care țin o expresie sau leagă un nume.
  'TsAsExpression', 'TsConstAssertion', 'TsNonNullExpression', 'TsSatisfiesExpression', 'TsTypeAssertion',
  'TsInstantiation', 'TsParameterProperty',
]);

/** Tipurile TypeScript care țin o expresie (`x as T`, `x!` …): se citește doar expresia. */
const TS_EXPRESII = new Set(['TsAsExpression', 'TsConstAssertion', 'TsNonNullExpression', 'TsSatisfiesExpression', 'TsTypeAssertion', 'TsInstantiation']);

/** Tipurile TypeScript care țin cod sau leagă nume la rulare: cititorul nu le citește, deci fac fișierul necunoscut. */
const TS_CU_COD = new Set([
  'TsModuleDeclaration', 'TsImportEqualsDeclaration', 'TsExportAssignment', 'TsNamespaceExportDeclaration',
  // Inițializatorii unui `enum` sunt cod (felia 10.9↑e-8); în sursa editorului, `erasableSyntaxOnly` îl refuză oricum.
  'TsEnumDeclaration',
]);

/**
 * Lista albă a formelor în care poate apărea numele unei liste de modul (felia 10.9↑e-5). Metodele care primesc o
 * funcție: câți parametri poate avea funcția, scrisă pe loc ca funcție-săgeată, fără rest (al treilea parametru ar fi
 * chiar lista, iar o funcție dată prin nume sau o `function` cu `arguments` ar putea s-o primească).
 */
const CU_FUNCTIE: ReadonlyMap<string, number> = new Map([
  ['map', 2], ['forEach', 2], ['filter', 2], ['some', 2], ['every', 2], ['find', 2], ['findIndex', 2], ['reduce', 3],
]);
/** Metodele chemate pe listă care nu primesc o funcție și n-o schimbă. */
const FARA_FUNCTIE = new Set(['includes', 'indexOf', 'join', 'at']);

/**
 * Pură (felia 10.9↑e-6): funcția dată metodei `metoda` a unei liste e în forma admisă: o funcție-săgeată scrisă pe loc,
 * cu cel mult atâția parametri câți dă `CU_FUNCTIE` (al treilea ar fi chiar lista), fără rest. O singură regulă, pentru
 * orice listă al cărei receptor dă valori parametrilor: de modul, scrisă pe loc, cu `as const`.
 */
function functieAdmisa(cb: Nod | null, metoda: string): boolean {
  const maxim = CU_FUNCTIE.get(metoda);
  if (maxim === undefined || cb?.type !== 'ArrowFunctionExpression') return false;
  const params = noduri(cb.params);
  return params.length <= maxim && params.every((q) => q.type !== 'RestElement');
}

/** Numele legate de un tipar (fără cheile obiectelor). */
function legate(p: unknown, acc: string[] = []): string[] {
  const x = nod(p);
  if (!x) return acc;
  switch (x.type) {
    case 'Identifier': { const v = sir(x, 'value'); if (v) acc.push(v); break; }
    case 'Parameter': legate(x.pat, acc); break;
    case 'TsParameterProperty': legate(x.param, acc); break;
    case 'AssignmentPattern': legate(x.left, acc); break;
    case 'RestElement': legate(x.argument, acc); break;
    case 'ArrayPattern': for (const e of noduri(x.elements)) legate(e, acc); break;
    case 'ObjectPattern':
      for (const q of noduri(x.properties)) {
        if (q.type === 'AssignmentPatternProperty') legate(q.key, acc);
        else if (q.type === 'KeyValuePatternProperty') legate(q.value, acc);
        else legate(q, acc);
      }
      break;
    default: break;
  }
  return acc;
}

/** Fără paranteze și fără învelișurile TypeScript ale unei expresii. */
function desfacut(e: unknown): Nod | null {
  let x = nod(e);
  while (x && (x.type === 'ParenthesisExpression' || TS_EXPRESII.has(x.type))) x = nod(x.expression);
  return x;
}

/** Elementele unei liste scrise doar din șiruri, sau null. */
function listaScrisa(e: unknown): string[] | null {
  const x = desfacut(e);
  if (!x || x.type !== 'ArrayExpression' || !Array.isArray(x.elements) || x.elements.length === 0) return null;
  const valori: string[] = [];
  for (const el of x.elements as unknown[]) {
    const o = eObiect(el) && !el.spread ? nod(el.expression) : null;
    const v = o?.type === 'StringLiteral' ? sir(o, 'value') : null;
    if (v === null) return null;
    valori.push(v);
  }
  return valori;
}

/** Valorile unui tip: o uniune închisă de literali-șir (sau unul singur), altfel null. */
function valoriTip(t: unknown): string[] | null {
  const x = nod(t);
  if (!x) return null;
  if (x.type === 'TsTypeAnnotation' || x.type === 'TsParenthesizedType') return valoriTip(x.typeAnnotation);
  if (x.type === 'TsLiteralType') {
    const l = nod(x.literal);
    const v = l?.type === 'StringLiteral' ? sir(l, 'value') : null;
    return v === null ? null : [v];
  }
  if (x.type === 'TsUnionType') {
    const toate: string[] = [];
    for (const u of noduri(x.types)) {
      const v = valoriTip(u);
      if (!v) return null;
      toate.push(...v);
    }
    return toate.length > 0 ? toate : null;
  }
  return null;
}

/** Legarea unui parametru: lista lui `.map(` pentru primul (un nume simplu), tipul din șiruri, altfel necunoscut. */
function legareParametru(p: Nod, primul: boolean, deLaMap: Legare | null): Legare {
  const pat = p.type === 'Parameter' ? nod(p.pat) : p;
  // Doar un parametru obligatoriu: unul opțional (`k?`), cu valoare implicită sau rest poate lipsi la apel.
  if (pat?.type !== 'Identifier' || pat.optional === true) return necunoscut();
  if (primul && deLaMap) return deLaMap;
  const v = valoriTip(pat.typeAnnotation);
  return v ? { valori: v, atinsa: false } : necunoscut();
}

const areParametri = (x: Obiect): boolean => Array.isArray(x.params);

/** Declarațiile `var` din `n`, fără să intre în alte funcții. */
function variabileVar(n: unknown, acc: string[] = []): string[] {
  if (Array.isArray(n)) { for (const x of n) variabileVar(x, acc); return acc; }
  // Nici în alte funcții, nici într-un bloc static de clasă (e domeniul lui `var`).
  if (!eObiect(n) || areParametri(n) || n.type === 'StaticBlock') return acc;
  if (n.type === 'VariableDeclaration' && n.kind === 'var') for (const d of noduri(n.declarations)) legate(d.id, acc);
  for (const [k, v] of Object.entries(n)) if (k !== 'span') variabileVar(v, acc);
  return acc;
}

/** Declarațiile directe dintr-o listă de instrucțiuni (fără `var`, ridicat separat). */
function declaratii(stmts: readonly Nod[], d: Domeniu, modul: boolean): void {
  for (let s of stmts) {
    // O listă exportată poate fi schimbată din alt modul: nu e citită.
    const exportata = s.type === 'ExportDeclaration';
    if (exportata) s = nod(s.declaration) ?? s;
    if (s.type === 'VariableDeclaration' && s.kind !== 'var') {
      for (const dc of noduri(s.declarations)) {
        const id = nod(dc.id);
        const lista = modul && !exportata && s.kind === 'const' && id?.type === 'Identifier' ? listaScrisa(dc.init) : null;
        if (lista && id) d.nume.set(sir(id, 'value') ?? '', { lista, atinsa: false });
        else for (const v of legate(id)) d.nume.set(v, necunoscut());
      }
    } else if (s.type === 'UsingDeclaration') {
      for (const dc of noduri(s.decls)) for (const v of legate(dc.id)) d.nume.set(v, necunoscut());
    } else if (s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration' || s.type === 'TsEnumDeclaration') {
      const v = sir(nod(s.identifier ?? s.id), 'value');
      if (v) d.nume.set(v, necunoscut());
    } else if (s.type === 'ImportDeclaration') {
      for (const sp of noduri(s.specifiers)) { const v = sir(nod(sp.local), 'value'); if (v) d.nume.set(v, necunoscut()); }
    }
  }
}

/** Valorile unei expresii în domeniul `d` (după parcurgerea întregului fișier), sau null. */
function valori(e: unknown, d: Domeniu): string[] | null {
  const x = desfacut(e);
  if (!x) return null;
  if (x.type === 'StringLiteral') { const v = sir(x, 'value'); return v === null ? null : [v]; }
  if (x.type === 'ConditionalExpression') {
    const a = valori(x.consequent, d);
    const b = a ? valori(x.alternate, d) : null;
    return a && b ? [...a, ...b] : null;
  }
  if (x.type === 'Identifier') {
    const l = d.cauta(sir(x, 'value') ?? '');
    if (!l || l.atinsa) return null;
    if (l.valori) return [...l.valori];
    if (l.dinLista && !l.dinLista.atinsa && l.dinLista.lista) return [...l.dinLista.lista];
    return null;
  }
  if (x.type === 'TemplateLiteral') {
    const quasis = noduri(x.quasis);
    const expresii = Array.isArray(x.expressions) ? (x.expressions as unknown[]) : [];
    let rezultat = [''];
    for (let i = 0; i < quasis.length; i++) {
      const fix = sir(quasis[i] ?? null, 'cooked');
      if (fix === null) return null;
      rezultat = rezultat.map((r) => r + fix);
      if (i < expresii.length) {
        const parte = valori(expresii[i], d);
        if (!parte) return null;
        rezultat = rezultat.flatMap((r) => parte.map((p) => r + p));
        if (rezultat.length > 200) return null;
      }
    }
    return rezultat;
  }
  return null;
}

/** Un atribut de nume găsit: numele, locul, expresia și domeniul ei, evaluat după parcurgere. */
interface Atribut { readonly nume: string; readonly loc: number; readonly expresie: unknown; readonly d: Domeniu }

class Cititor {
  readonly atribute: Atribut[] = [];
  /** Un tip de nod necunoscut: tot fișierul dă valori necunoscute. */
  necunoscut = false;

  /** Numele `v`, atins altfel decât la citire (o atribuire, o listă dată mai departe): legarea lui devine necunoscută. */
  atinge(v: string | null, d: Domeniu): void {
    const l = v ? d.cauta(v) : null;
    if (l) l.atinsa = true;
  }

  /** Ținta unei atribuiri, a lui `++` / `--` sau a unui `for … of` fără declarație. */
  tinta(t: unknown, d: Domeniu): void {
    const x = desfacut(t);
    if (!x) return;
    if (x.type === 'Identifier') { this.atinge(sir(x, 'value'), d); return; }
    if (x.type === 'MemberExpression') {
      const o = desfacut(x.object);
      if (o?.type === 'Identifier') this.atinge(sir(o, 'value'), d);
      this.parcurge(x, d);
      return;
    }
    for (const v of legate(x)) this.atinge(v, d);
    this.valoriImplicite(x, d);
  }

  /** Valorile implicite (și cheile calculate) dintr-un tipar, fără numele lui. */
  valoriImplicite(p: unknown, d: Domeniu): void {
    const x = nod(p);
    if (!x) return;
    switch (x.type) {
      case 'Identifier': return;
      case 'Parameter': this.valoriImplicite(x.pat, d); this.parcurge(x.decorators, d); return;
      case 'TsParameterProperty': this.valoriImplicite(x.param, d); return;
      case 'AssignmentPattern': this.valoriImplicite(x.left, d); this.parcurge(x.right, d); return;
      case 'RestElement': this.valoriImplicite(x.argument, d); return;
      case 'ArrayPattern': for (const e of noduri(x.elements)) this.valoriImplicite(e, d); return;
      case 'ObjectPattern':
        for (const q of noduri(x.properties)) {
          if (q.type === 'AssignmentPatternProperty') this.parcurge(q.value, d);
          else if (q.type === 'KeyValuePatternProperty') { this.cheie(q.key, d); this.valoriImplicite(q.value, d); }
          else this.valoriImplicite(q, d);
        }
        return;
      default: this.parcurge(x, d);
    }
  }

  /** Cheia unei proprietăți: doar una calculată (`[x]`) e o expresie. */
  cheie(k: unknown, d: Domeniu): void {
    const x = nod(k);
    if (x?.type === 'Computed') this.parcurge(x.expression, d);
  }

  /** O funcție (orice obiect cu `params`): domeniul ei, parametrii, apoi corpul. */
  /**
   * `refuzata`: funcția e dată unei metode a unei liste, dar nu în forma admisă (`functieAdmisa`): parametrii ei sunt
   * necunoscuți, oricare le-ar fi tipul (felia 10.9↑e-7).
   */
  functie(f: Obiect, d: Domeniu, deLaMap: Legare | null, numeFunctie: string | null, refuzata = false): void {
    const dom = new Domeniu(d, true);
    if (numeFunctie) dom.nume.set(numeFunctie, necunoscut());
    const params = noduri(f.params);
    params.forEach((p, i) => {
      const l = refuzata ? necunoscut() : legareParametru(p, i === 0, deLaMap);
      for (const v of legate(p)) dom.nume.set(v, l);
    });
    for (const v of variabileVar(f.body)) dom.nume.set(v, necunoscut());
    for (const p of params) this.valoriImplicite(p, dom);
    this.parcurge(f.decorators, d);
    this.parcurge(f.body, dom);
  }

  bloc(x: Nod, d: Domeniu): Domeniu {
    const dom = new Domeniu(d, false);
    declaratii(noduri(x.stmts), dom, false);
    // Un bloc static de clasă e un domeniu de funcție pentru `var` (felia 10.9↑e-8).
    if (x.type === 'StaticBlock') for (const v of variabileVar(x.body)) dom.nume.set(v, necunoscut());
    if (x.type === 'SwitchStatement') for (const c of noduri(x.cases)) declaratii(noduri(c.consequent), dom, false);
    return dom;
  }

  parcurge(n: unknown, d: Domeniu): void {
    if (Array.isArray(n)) { for (const x of n) this.parcurge(x, d); return; }
    if (!eObiect(n)) return;
    if (!eNod(n)) {
      // Obiecte fără `type`: funcția unei metode (cu `params`), argumentele unui apel (`{ spread, expression }`).
      if (areParametri(n)) { this.functie(n, d, null, null); return; }
      for (const [k, v] of Object.entries(n)) if (k !== 'span') this.parcurge(v, d);
      return;
    }
    const x = n;
    if (!TIPURI_CUNOSCUTE.has(x.type)) {
      // Tipurile TypeScript (`Ts…`) nu leagă valori, afară de cele care țin cod (`namespace`, `import x =`, `export =`);
      // orice alt tip necunoscut face fișierul necunoscut.
      if (!x.type.startsWith('Ts') || TS_CU_COD.has(x.type)) this.necunoscut = true;
      return;
    }
    switch (x.type) {
      case 'Identifier': {
        // O citire: lista de modul, dată mai departe altfel decât unei metode care n-o schimbă, devine necunoscută.
        const l = d.cauta(sir(x, 'value') ?? '');
        if (l?.lista) l.atinsa = true;
        return;
      }
      case 'FunctionDeclaration': case 'FunctionExpression':
        this.functie(x, d, null, x.type === 'FunctionExpression' ? sir(nod(x.identifier), 'value') : null);
        return;
      case 'ArrowFunctionExpression': case 'Constructor':
        this.cheie(x.key, d);
        this.functie(x, d, null, null);
        return;
      case 'MethodProperty':
        this.cheie(x.key, d);
        this.functie(x, d, null, null);
        return;
      case 'ClassMethod': case 'PrivateMethod': case 'GetterProperty': case 'SetterProperty':
        this.cheie(x.key, d);
        if (eObiect(x.function)) this.functie(x.function, d, null, null);
        return;
      case 'ClassProperty': case 'PrivateProperty': case 'KeyValueProperty':
        this.cheie(x.key, d);
        this.parcurge(x.decorators, d);
        this.parcurge(x.value, d);
        return;
      case 'ClassDeclaration': case 'ClassExpression': {
        const dom = new Domeniu(d, false);
        const v = sir(nod(x.identifier), 'value');
        if (v) dom.nume.set(v, necunoscut());
        this.parcurge(x.decorators, d);
        this.parcurge(x.superClass, d);
        this.parcurge(x.body, dom);
        return;
      }
      case 'BlockStatement': case 'FunctionBody': case 'StaticBlock': case 'SwitchStatement': {
        const dom = this.bloc(x, d);
        for (const [k, v] of Object.entries(x)) if (k !== 'span') this.parcurge(v, dom);
        return;
      }
      case 'ForStatement': case 'ForInStatement': case 'ForOfStatement': {
        const dom = new Domeniu(d, false);
        const init = nod(x.init ?? x.left);
        if (init?.type === 'VariableDeclaration') {
          if (init.kind !== 'var') for (const dc of noduri(init.declarations)) for (const v of legate(dc.id)) dom.nume.set(v, necunoscut());
          this.parcurge(init, dom);
        } else if (x.type !== 'ForStatement') {
          this.tinta(init, dom);
        } else {
          this.parcurge(init, dom);
        }
        for (const k of ['test', 'update', 'right', 'body']) this.parcurge(x[k], dom);
        return;
      }
      case 'CatchClause': {
        const dom = new Domeniu(d, false);
        for (const v of legate(x.param)) dom.nume.set(v, necunoscut());
        this.valoriImplicite(x.param, dom);
        this.parcurge(x.body, dom);
        return;
      }
      case 'VariableDeclarator':
        this.valoriImplicite(x.id, d);
        this.parcurge(x.init, d);
        return;
      case 'AssignmentExpression':
        this.tinta(x.left, d);
        this.parcurge(x.right, d);
        return;
      case 'UpdateExpression':
        this.tinta(x.argument, d);
        return;
      case 'UnaryExpression':
        if (x.operator === 'delete') this.tinta(x.argument, d);
        else this.parcurge(x.argument, d);
        return;
      case 'MemberExpression': {
        // Numele unei liste de modul e lăsat neatins doar în `NUME.length` (citit); orice altă proprietate îl atinge.
        const p = nod(x.property);
        const lungime = p?.type === 'Identifier' && sir(p, 'value') === 'length';
        if (!(lungime && this.listaDeModul(x.object, d))) this.parcurge(x.object, d);
        if (p?.type === 'Computed') this.parcurge(p.expression, d);
        return;
      }
      case 'CallExpression': {
        const callee = desfacut(x.callee);
        const prop = callee?.type === 'MemberExpression' ? nod(callee.property) : null;
        const metoda = prop?.type === 'Identifier' ? sir(prop, 'value') : null;
        const args = Array.isArray(x.arguments) ? (x.arguments as unknown[]) : [];
        const a0 = eObiect(args[0]) && !args[0].spread ? nod(args[0].expression) : null;
        const cb = a0 && (a0.type === 'ArrowFunctionExpression' || a0.type === 'FunctionExpression') ? a0 : null;
        // Lista albă: `NUME.metoda(…)` pe o listă de modul, în forma permisă, nu atinge lista.
        if (callee?.type === 'MemberExpression' && metoda && this.listaDeModul(callee.object, d)) {
          const permisa = CU_FUNCTIE.has(metoda) ? functieAdmisa(cb, metoda) : FARA_FUNCTIE.has(metoda);
          if (!permisa) {
            this.parcurge(callee.object, d);
            if (cb && CU_FUNCTIE.has(metoda)) {
              this.functie(cb, d, null, cb.type === 'FunctionExpression' ? sir(nod(cb.identifier), 'value') : null, true);
              this.parcurge(args.slice(1), d);
            } else {
              this.parcurge(args, d);
            }
            return;
          }
          if (metoda === 'map' && cb) {
            this.functie(cb, d, this.dinLista(callee.object, d), null);
            this.parcurge(args.slice(1), d);
          } else {
            this.parcurge(args, d);
          }
          return;
        }
        // Pe o listă scrisă pe loc, o funcție dată unei metode cu funcție, în afara formei admise, are parametrii necunoscuți.
        const peLista = callee?.type === 'MemberExpression' && listaScrisa(callee.object) !== null;
        if (callee?.type === 'MemberExpression' && metoda && cb && (metoda === 'map' || (peLista && CU_FUNCTIE.has(metoda)))) {
          this.parcurge(callee, d);
          const refuzata = peLista && !functieAdmisa(cb, metoda);
          this.functie(cb, d, metoda === 'map' ? this.dinLista(callee.object, d) : null,
            cb.type === 'FunctionExpression' ? sir(nod(cb.identifier), 'value') : null, refuzata);
          this.parcurge(args.slice(1), d);
          return;
        }
        break;
      }
      case 'JSXOpeningElement':
        this.parcurge(x.attributes, d);
        return;
      case 'JSXClosingElement': case 'BreakStatement': case 'ContinueStatement': case 'ImportDeclaration':
      case 'PrivateName': case 'MetaProperty':
        return;
      case 'LabeledStatement':
        this.parcurge(x.body, d);
        return;
      case 'ExportSpecifier':
        this.parcurge(x.orig, d);
        return;
      case 'TemplateLiteral':
        this.parcurge(x.expressions, d);
        return;
      case 'JSXAttribute': {
        const nume = sir(nod(x.name), 'value');
        const val = nod(x.value);
        if (nume && val?.type === 'JSXExpressionContainer') {
          const loc = eObiect(x.span) && typeof x.span.start === 'number' ? x.span.start : 0;
          this.atribute.push({ nume, loc, expresie: val.expression, d });
        }
        this.parcurge(x.value, d);
        return;
      }
      default:
        if (TS_EXPRESII.has(x.type)) { this.parcurge(x.expression, d); return; }
        if (x.type.startsWith('Ts')) return;
        break;
    }
    for (const [k, v] of Object.entries(x)) if (k !== 'span') this.parcurge(v, d);
  }

  /** Expresia e numele unei liste de modul (după domeniu). */
  listaDeModul(e: unknown, d: Domeniu): boolean {
    const x = desfacut(e);
    return x?.type === 'Identifier' && d.cauta(sir(x, 'value') ?? '')?.lista !== undefined;
  }

  /**
   * Lista parcursă de un `.map(`: scrisă chiar acolo, sau legarea unui `const` de modul cu o listă scrisă. Forma funcției
   * o judecă apelantul (`functieAdmisa`): pe lista de modul, lista albă; pe lista scrisă, `refuzata` (felia 10.9↑e-7).
   */
  dinLista(obiect: unknown, d: Domeniu): Legare | null {
    const scrisa = listaScrisa(obiect);
    if (scrisa) return { valori: scrisa, atinsa: false };
    const x = desfacut(obiect);
    if (x?.type !== 'Identifier') return null;
    const l = d.cauta(sir(x, 'value') ?? '');
    return l?.lista ? { dinLista: l, atinsa: false } : null;
  }
}

/** O apariție a unui atribut de nume în arbore: poziția numelui lui în text (indice JS, UTF-16) și valorile, sau null. */
export interface AparitieAtribut { readonly poz: number; readonly valori: readonly string[] | null }

/**
 * Pură: pentru fiecare atribut din `numeAtribute`, aparițiile lui `atribut={…}` din arbore (și cu spații în jurul lui
 * `=`), în ordinea din text, fiecare cu poziția numelui ei în text și valorile ei (null unde nu se pot citi). Null dacă
 * fișierul nu se poate citi sau are un tip de nod necunoscut.
 *
 * Pozițiile swc sunt în octeți UTF-8, față de un început propriu fiecărei citiri (felia 10.9↑e-7): textul se citește cu
 * un `;` în față, al cărui început dă baza, iar octeții se întorc în indici JS (sursa are diacritice). O poziție care nu
 * cade pe numele atributului face fișierul necunoscut.
 */
export function valoriAtribute(text: string, fisier: string, numeAtribute: readonly string[]): Map<string, AparitieAtribut[]> | null {
  let modul: Nod;
  try {
    modul = parseSync(`;${text}`, { syntax: 'typescript', tsx: fisier.endsWith('.tsx') }) as unknown as Nod;
  } catch {
    return null;
  }
  const corp = noduri(modul.body);
  const primul = corp[0];
  const baza = primul?.type === 'EmptyStatement' && eObiect(primul.span) && typeof primul.span.start === 'number' ? primul.span.start + 1 : null;
  if (baza === null) return null;
  const radacina = new Domeniu(null, true);
  const restul = corp.slice(1);
  declaratii(restul, radacina, true);
  for (const v of variabileVar(restul)) if (!radacina.nume.has(v)) radacina.nume.set(v, necunoscut());
  const c = new Cititor();
  c.parcurge(restul, radacina);
  if (c.necunoscut) return null;
  const octeti = Buffer.from(text, 'utf8');
  const gasite: { nume: string; poz: number; valori: string[] | null }[] = [];
  for (const a of c.atribute) {
    const off = a.loc - baza;
    if (off < 0 || off > octeti.length) return null;
    const poz = octeti.subarray(0, off).toString('utf8').length;
    if (!text.startsWith(a.nume, poz)) return null;
    gasite.push({ nume: a.nume, poz, valori: valori(a.expresie, a.d) });
  }
  gasite.sort((x, y) => x.poz - y.poz);
  const rezultat = new Map<string, AparitieAtribut[]>();
  for (const a of numeAtribute) rezultat.set(a, gasite.filter((g) => g.nume === a).map((g) => ({ poz: g.poz, valori: g.valori })));
  return rezultat;
}

/** Pură: valorile unei expresii singure (un șir, o condiție, un șablon din acestea), fără nume; null altfel. */
export function valoriLiterale(expresie: string): string[] | null {
  const m = valoriAtribute(`<i x={${expresie}} />`, 'e.tsx', ['x']);
  return m?.get('x')?.[0]?.valori?.slice() ?? null;
}
