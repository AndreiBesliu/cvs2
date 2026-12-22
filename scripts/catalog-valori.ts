/**
 * Valorile atributelor de nume scrise ca expresie, citite pe arborele sintactic al fișierului, fiecare apariție cu poziția
 * ei în text (ADR 0262, feliile 10.9↑e-3 … 10.9↑e-9).
 *
 * Regula e prudentă, după nume, nu după domeniu (feliile 10.9↑e-9 și e-10, decizia owner-ului din 22.12): fiecare
 * identificator din fișier e o citire, o legare (orice declarare: `const` / `let` / `var`, parametru, funcție, clasă,
 * `import`, `catch`, tipar destructurat, și cu valori implicite) sau o scriere (atribuire, `++` / `--`, `delete`, ținta unui
 * `for … of` fără declarație, o proprietate a lui scrisă: `L[0] = …`). Un nume din atribut se citește doar dacă:
 * - legarea lui e cea mai strâmtă funcție care îl leagă și cuprinde atributul (fără ea, numele ar fi unul global);
 * - în acea funcție nu e nicio altă legare a numelui și nicio scriere a lui (oricât de adânc, chiar dacă JS le-ar ține
 *   separate); legările și scrierile din afara ei nu contează, parametrul le ascunde (doar o listă de modul se judecă
 *   pe tot fișierul, mai jos);
 * - legarea e una din formele admise:
 *   - parametrul întâi (un nume simplu, obligatoriu) al unei săgeți scrise pe loc, date lui `.map(` chemat pe o listă
 *     scrisă doar din șiruri (`['a', 'b'].map((v) =>`, și cu `as const` sau între paranteze), cu cel mult 2 parametri,
 *     fără rest (`functieAdmisa`);
 *   - la fel, pe un `const` de la nivelul modulului, neexportat, inițializat direct cu o asemenea listă, cu o singură
 *     legare, nescris, și cu fiecare altă apariție a numelui în lista albă (`NUME.length`, `NUME.includes(…)` și câteva
 *     înrudite, `NUME.map(…)` / `forEach` / `filter` … cu o săgeată scrisă pe loc, cu cel mult 2 parametri, `reduce`: 3,
 *     fără rest);
 *   - un parametru obligatoriu (fără `?`, fără valoare implicită, fără rest) cu tipul o uniune închisă de literali-șir, al
 *     unei funcții numite: o declarație `function`, o metodă, sau o săgeată / `function` care inițializează direct o
 *     variabilă. O funcție scrisă pe loc ca argument (unui apel, unui atribut JSX) are parametrii necunoscuți.
 * Un tip de nod pe care cititorul nu-l cunoaște, un tipar (destructurare, valoare implicită) găsit în afara locurilor în
 * care cititorul știe că leagă sau scrie, un tip TypeScript care ține cod (`namespace`, `enum` …), ori `eval` /
 * `arguments` oriunde în fișier, fac valorile necunoscute (deci cer excepția). Peste valori: un șir scris, o condiție
 * între ele și un șablon (toate combinațiile, cel mult 200). Un fișier care nu se poate citi dă valori necunoscute peste
 * tot.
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

/**
 * O legare a unui nume: felul ei, valorile (pentru un parametru citit, o listă de modul sau parametrul lui `.map(` pe o
 * listă scrisă), numele listei de modul pe care merge `.map(`, și locul în care leagă (octeții funcției; tot fișierul
 * pentru modul).
 */
interface Legare {
  readonly fel: 'alta' | 'tip' | 'map' | 'lista';
  readonly valori?: readonly string[];
  readonly lista?: string;
  readonly start: number;
  readonly end: number;
}

/** O legare găsită, cu locul numelui (octeți). */
interface LegareGasita extends Legare { readonly poz: number }

/**
 * Tot ce se știe despre un nume în fișier: legările (cu locul fiecăreia), locurile scrierilor și câte citiri sunt în
 * afara listei albe a listelor.
 */
interface Nume { readonly legari: LegareGasita[]; readonly scrieri: number[]; citiriAlte: number }

/** Locul unui nod în octeți (început, sfârșit), sau tot fișierul. */
function loc(n: unknown): { start: number; end: number } {
  const sp = eObiect(n) && eObiect(n.span) ? n.span : null;
  return sp && typeof sp.start === 'number' && typeof sp.end === 'number' ? { start: sp.start, end: sp.end } : { start: 0, end: Infinity };
}

const TOT_FISIERUL = { start: 0, end: Infinity };

/** Tiparele: legate sau scrise doar în locurile pe care cititorul le știe; găsite altundeva, fac fișierul necunoscut. */
const TIPARE = new Set([
  'ArrayPattern', 'ObjectPattern', 'AssignmentPattern', 'RestElement', 'Parameter', 'TsParameterProperty',
  'AssignmentPatternProperty', 'KeyValuePatternProperty',
]);

/** Ce vine de la `.map(` pe o listă: valorile listei scrise, sau numele listei de modul. */
interface DeLaMap { readonly valori?: readonly string[]; readonly lista?: string }

/** Un atribut de nume găsit: numele, locul (octeți) și expresia, evaluată după parcurgere. */
interface Atribut { readonly nume: string; readonly loc: number; readonly expresie: unknown }

class Cititor {
  readonly atribute: Atribut[] = [];
  readonly nume = new Map<string, Nume>();
  /** Un tip de nod necunoscut, sau un tipar într-un loc neștiut: tot fișierul dă valori necunoscute. */
  necunoscut = false;
  /** `eval` sau `arguments` undeva în fișier: niciun nume nu se citește. */
  periculos = false;

  intrare(v: string): Nume {
    let n = this.nume.get(v);
    if (!n) { n = { legari: [], scrieri: [], citiriAlte: 0 }; this.nume.set(v, n); }
    if (v === 'eval' || v === 'arguments') this.periculos = true;
    return n;
  }

  citire(id: Nod, albe: boolean): void {
    const v = sir(id, 'value');
    if (!v) return;
    const n = this.intrare(v);
    if (!albe) n.citiriAlte++;
  }

  /**
   * Un tipar în poziție de legare (`legare` dă legarea fiecărui nume) sau de scriere (`legare` null). Valorile implicite
   * și cheile calculate din el sunt citiri.
   */
  tipar(p: unknown, legare: ((id: Nod) => Legare) | null): void {
    const x = nod(p);
    if (!x) return;
    switch (x.type) {
      case 'Identifier': {
        const v = sir(x, 'value');
        if (!v) return;
        const n = this.intrare(v);
        const poz = loc(x).start;
        if (legare) n.legari.push({ ...legare(x), poz });
        else n.scrieri.push(poz);
        return;
      }
      case 'Parameter': this.parcurge(x.decorators); this.tipar(x.pat, legare); return;
      case 'TsParameterProperty': this.parcurge(x.decorators); this.tipar(x.param, legare); return;
      case 'AssignmentPattern': this.tipar(x.left, legare); this.parcurge(x.right); return;
      case 'RestElement': this.tipar(x.argument, legare); return;
      case 'ArrayPattern': for (const e of Array.isArray(x.elements) ? (x.elements as unknown[]) : []) this.tipar(e, legare); return;
      case 'ObjectPattern':
        for (const q of noduri(x.properties)) {
          if (q.type === 'AssignmentPatternProperty') { this.tipar(q.key, legare); this.parcurge(q.value); }
          else if (q.type === 'KeyValuePatternProperty') { this.cheie(q.key); this.tipar(q.value, legare); }
          else if (q.type === 'RestElement') this.tipar(q, legare);
          else this.necunoscut = true;
        }
        return;
      default:
        if (!legare && x.type === 'MemberExpression') {
          // `L[0] = …`, `L.length = 0`: o proprietate scrisă e o scriere a numelui.
          const o = desfacut(x.object);
          if (o?.type === 'Identifier') this.tipar(o, null);
          else this.parcurge(x.object);
          const pr = nod(x.property);
          if (pr?.type === 'Computed') this.parcurge(pr.expression);
          return;
        }
        if (!legare && (x.type === 'ParenthesisExpression' || TS_EXPRESII.has(x.type))) { this.tipar(x.expression, null); return; }
        this.necunoscut = true;
    }
  }

  /** O legare care nu dă valori, în locul `l`. */
  alta(l: { start: number; end: number }): (id: Nod) => Legare {
    return () => ({ fel: 'alta', start: l.start, end: l.end });
  }

  /** Cheia unei proprietăți: doar una calculată (`[x]`) e o expresie. */
  cheie(k: unknown): void {
    const x = nod(k);
    if (x?.type === 'Computed') this.parcurge(x.expression);
  }

  /**
   * O funcție (orice obiect cu `params`): parametrii ei, apoi corpul. `numita`: o funcție numită (declarație, metodă,
   * inițializatorul unei variabile), deci un parametru cu tip din șiruri se citește. `deLaMap`: săgeata admisă a lui
   * `.map(` pe o listă, deci primul parametru ia valorile listei.
   */
  functie(f: Obiect, numita: boolean, deLaMap: DeLaMap | null, intreaga: unknown = f): void {
    const l = loc(intreaga);
    const params = noduri(f.params);
    params.forEach((p, i) => {
      const pat = p.type === 'Parameter' ? nod(p.pat) : p.type === 'TsParameterProperty' ? nod(p.param) : p;
      const simplu = pat?.type === 'Identifier' && pat.optional !== true;
      this.tipar(p, () => {
        if (simplu && i === 0 && deLaMap) return { fel: 'map', ...deLaMap, start: l.start, end: l.end };
        const v = simplu && numita ? valoriTip(pat.typeAnnotation) : null;
        return v ? { fel: 'tip', valori: v, start: l.start, end: l.end } : { fel: 'alta', start: l.start, end: l.end };
      });
    });
    if (eNod(f) && f.type === 'FunctionExpression') this.tipar(f.identifier, this.alta(l));
    this.parcurge(f.decorators);
    this.parcurge(f.body);
  }

  /** Funcția din inițializatorul unei variabile, dacă e o săgeată sau o `function` scrisă direct acolo. */
  initializator(init: unknown): void {
    const x = nod(init);
    if (x && (x.type === 'ArrowFunctionExpression' || x.type === 'FunctionExpression')) this.functie(x, true, null);
    else this.parcurge(init);
  }

  /** O declarație de variabile; `modul`: la nivelul modulului, `exportata`: sub `export`. */
  declaratie(x: Nod, modul: boolean, exportata: boolean): void {
    for (const dc of noduri(x.declarations ?? x.decls)) {
      const id = nod(dc.id);
      const lista = modul && !exportata && x.kind === 'const' && id?.type === 'Identifier' ? listaScrisa(dc.init) : null;
      if (lista) this.tipar(id, () => ({ fel: 'lista', valori: lista, ...TOT_FISIERUL }));
      else this.tipar(dc.id, this.alta(TOT_FISIERUL));
      this.initializator(dc.init);
    }
  }

  /** Lista albă: `NUME.metoda(…)` pe o listă, cu funcția în forma admisă. Întoarce dacă a tratat apelul. */
  apelPeLista(x: Nod): boolean {
    const callee = desfacut(x.callee);
    if (callee?.type !== 'MemberExpression') return false;
    const prop = nod(callee.property);
    const metoda = prop?.type === 'Identifier' ? sir(prop, 'value') : null;
    if (!metoda || !(CU_FUNCTIE.has(metoda) || FARA_FUNCTIE.has(metoda))) return false;
    const obiect = desfacut(callee.object);
    const scrisa = listaScrisa(callee.object);
    if (!scrisa && obiect?.type !== 'Identifier') return false;
    const args = Array.isArray(x.arguments) ? (x.arguments as unknown[]) : [];
    const a0 = eObiect(args[0]) && !args[0].spread ? nod(args[0].expression) : null;
    const cb = a0 && (a0.type === 'ArrowFunctionExpression' || a0.type === 'FunctionExpression') ? a0 : null;
    const permisa = CU_FUNCTIE.has(metoda) ? functieAdmisa(cb, metoda) : true;
    if (scrisa) this.parcurge(callee.object);
    else if (obiect) this.citire(obiect, permisa);
    if (cb && CU_FUNCTIE.has(metoda)) {
      const deLaMap = metoda === 'map' && permisa ? (scrisa ? { valori: scrisa } : { lista: sir(obiect, 'value') ?? '' }) : null;
      this.functie(cb, false, deLaMap);
      this.parcurge(args.slice(1));
    } else {
      this.parcurge(args);
    }
    return true;
  }

  parcurge(n: unknown): void {
    if (Array.isArray(n)) { for (const x of n) this.parcurge(x); return; }
    if (!eObiect(n)) return;
    if (!eNod(n)) {
      // Obiecte fără `type`: funcția unei metode (cu `params`), argumentele unui apel (`{ spread, expression }`).
      if (Array.isArray(n.params)) { this.functie(n, true, null); return; }
      for (const [k, v] of Object.entries(n)) if (k !== 'span') this.parcurge(v);
      return;
    }
    const x = n;
    if (TIPARE.has(x.type)) { this.necunoscut = true; return; }
    if (!TIPURI_CUNOSCUTE.has(x.type)) {
      // Tipurile TypeScript (`Ts…`) nu leagă valori, afară de cele care țin cod (`namespace`, `enum`, `import x =` …);
      // orice alt tip necunoscut face fișierul necunoscut.
      if (!x.type.startsWith('Ts') || TS_CU_COD.has(x.type)) this.necunoscut = true;
      return;
    }
    switch (x.type) {
      case 'Identifier': this.citire(x, false); return;
      case 'FunctionDeclaration':
        this.tipar(x.identifier, this.alta(TOT_FISIERUL));
        this.functie(x, true, null);
        return;
      case 'FunctionExpression': case 'ArrowFunctionExpression':
        this.functie(x, false, null);
        return;
      case 'Constructor': case 'MethodProperty':
        this.cheie(x.key);
        this.functie(x, true, null);
        return;
      case 'ClassMethod': case 'PrivateMethod': case 'GetterProperty': case 'SetterProperty':
        this.cheie(x.key);
        if (eObiect(x.function)) this.functie(x.function, true, null, x);
        return;
      case 'ClassProperty': case 'PrivateProperty': case 'KeyValueProperty':
        this.cheie(x.key);
        this.parcurge(x.decorators);
        this.parcurge(x.value);
        return;
      case 'ClassDeclaration': case 'ClassExpression':
        this.tipar(x.identifier, this.alta(TOT_FISIERUL));
        this.parcurge(x.decorators);
        this.parcurge(x.superClass);
        this.parcurge(x.body);
        return;
      case 'VariableDeclaration': case 'UsingDeclaration':
        this.declaratie(x, false, false);
        return;
      case 'ForInStatement': case 'ForOfStatement': {
        const st = nod(x.left);
        if (st?.type === 'VariableDeclaration') this.parcurge(st);
        else this.tipar(st, null);
        this.parcurge(x.right);
        this.parcurge(x.body);
        return;
      }
      case 'CatchClause':
        this.tipar(x.param, this.alta(TOT_FISIERUL));
        this.parcurge(x.body);
        return;
      case 'ImportDeclaration':
        for (const sp of noduri(x.specifiers)) this.tipar(sp.local, this.alta(TOT_FISIERUL));
        return;
      case 'AssignmentExpression':
        this.tipar(x.left, null);
        this.parcurge(x.right);
        return;
      case 'UpdateExpression':
        this.tipar(x.argument, null);
        return;
      case 'UnaryExpression':
        if (x.operator === 'delete') this.tipar(x.argument, null);
        else this.parcurge(x.argument);
        return;
      case 'MemberExpression': {
        // `NUME.length`: o citire din lista albă; orice altă proprietate a numelui e o citire oarecare.
        const p = nod(x.property);
        const o = desfacut(x.object);
        if (p?.type === 'Identifier' && sir(p, 'value') === 'length' && o?.type === 'Identifier') this.citire(o, true);
        else this.parcurge(x.object);
        if (p?.type === 'Computed') this.parcurge(p.expression);
        return;
      }
      case 'CallExpression':
        if (this.apelPeLista(x)) return;
        break;
      case 'JSXOpeningElement':
        this.parcurge(x.attributes);
        return;
      case 'JSXClosingElement': case 'BreakStatement': case 'ContinueStatement': case 'PrivateName': case 'MetaProperty':
        return;
      case 'LabeledStatement':
        this.parcurge(x.body);
        return;
      case 'ExportSpecifier':
        this.parcurge(x.orig);
        return;
      case 'TemplateLiteral':
        this.parcurge(x.expressions);
        return;
      case 'JSXAttribute': {
        const nume = sir(nod(x.name), 'value');
        const val = nod(x.value);
        if (nume && val?.type === 'JSXExpressionContainer') this.atribute.push({ nume, loc: loc(x).start, expresie: val.expression });
        this.parcurge(x.value);
        return;
      }
      default:
        if (TS_EXPRESII.has(x.type)) { this.parcurge(x.expression); return; }
        break;
    }
    for (const [k, v] of Object.entries(x)) if (k !== 'span') this.parcurge(v);
  }

  /** Instrucțiunile modulului: o listă `const` scrisă la acest nivel, neexportată, poate fi o listă de modul. */
  modul(corp: readonly Nod[]): void {
    for (const s of corp) {
      if (s.type === 'VariableDeclaration') this.declaratie(s, true, false);
      else if (s.type === 'ExportDeclaration' && nod(s.declaration)?.type === 'VariableDeclaration') {
        const d = nod(s.declaration);
        if (d) this.declaratie(d, true, true);
      } else this.parcurge(s);
    }
  }

  /**
   * Valorile numelui `v` la locul `poz` (octeți), după regula prudentă; null altfel. Legarea e cea mai strâmtă funcție
   * care leagă numele și cuprinde atributul; în ea nu poate fi nicio altă legare a numelui și nicio scriere a lui. O listă
   * de modul se judecă pe tot fișierul.
   */
  rezolva(v: string, poz: number): readonly string[] | null {
    if (this.periculos) return null;
    const n = this.nume.get(v);
    if (!n) return null;
    let l: LegareGasita | undefined;
    for (const c of n.legari) if (c.end !== Infinity && c.start <= poz && poz <= c.end && (!l || c.end - c.start < l.end - l.start)) l = c;
    if (!l) return null;
    const ales = l;
    const inauntru = (q: number): boolean => ales.start <= q && q <= ales.end;
    if (n.legari.some((c) => c !== ales && inauntru(c.poz)) || n.scrieri.some(inauntru)) return null;
    if (l.fel === 'tip' || (l.fel === 'map' && l.valori)) return l.valori ?? null;
    if (l.fel !== 'map' || !l.lista) return null;
    const m = this.nume.get(l.lista);
    const ll = m && m.legari.length === 1 && m.scrieri.length === 0 && m.citiriAlte === 0 ? m.legari[0] : undefined;
    return ll?.fel === 'lista' ? ll.valori ?? null : null;
  }

  /** Valorile unei expresii din atributul de la `poz`, sau null. */
  valori(e: unknown, poz: number): string[] | null {
    const x = desfacut(e);
    if (!x) return null;
    if (x.type === 'StringLiteral') { const v = sir(x, 'value'); return v === null ? null : [v]; }
    if (x.type === 'ConditionalExpression') {
      const a = this.valori(x.consequent, poz);
      const b = a ? this.valori(x.alternate, poz) : null;
      return a && b ? [...a, ...b] : null;
    }
    if (x.type === 'Identifier') {
      const r = this.rezolva(sir(x, 'value') ?? '', poz);
      return r ? [...r] : null;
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
          const parte = this.valori(expresii[i], poz);
          if (!parte) return null;
          rezultat = rezultat.flatMap((r) => parte.map((p) => r + p));
          if (rezultat.length > 200) return null;
        }
      }
      return rezultat;
    }
    return null;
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
  const c = new Cititor();
  c.modul(corp.slice(1));
  if (c.necunoscut) return null;
  const octeti = Buffer.from(text, 'utf8');
  const gasite: { nume: string; poz: number; valori: string[] | null }[] = [];
  for (const a of c.atribute) {
    const off = a.loc - baza;
    if (off < 0 || off > octeti.length) return null;
    const poz = octeti.subarray(0, off).toString('utf8').length;
    if (!text.startsWith(a.nume, poz)) return null;
    gasite.push({ nume: a.nume, poz, valori: c.valori(a.expresie, a.loc) });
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
