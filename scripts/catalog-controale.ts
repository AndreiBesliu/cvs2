/**
 * Catalogul controalelor editorului (ADR 0262, felia A.8c): numele `prefix.valoare` ale controalelor (`numeControl.ts`),
 * scoase din sursă, din valorile scrise de mână ale atributelor de nume (`data-testid="export-gcode"`) și din cele ale
 * expresiilor care se pot citi (mai jos), nu din cele calculate altfel. Un clic pleacă doar cu un nume de aici (sau din registru, `DIN_COD`), deci un atribut făcut
 * din textul omului nu pleacă niciodată. Doar editorul (fără `src/admin/`, unde nu se înregistrează nimic).
 *
 *   node scripts/catalog-controale.ts            # verifică: catalogul din `src/app/catalogControale.ts` e cel din sursă
 *   node scripts/catalog-controale.ts --scrie    # îl scrie din nou
 *
 * Proba `test/unit/utilizare.catalog.test.ts` cade până când catalogul e scris din nou după o schimbare a sursei.
 *
 * Un atribut de nume scris ca expresie (`data-camp={…}`) intră în catalog doar dacă valorile lui se pot citi din sursă
 * (`catalog-valori.ts`, pe arborele sintactic: o condiție între șiruri, o listă scrisă parcursă cu `.map` și o săgeată scrisă
 * pe loc, un parametru obligatoriu cu tipul din șiruri al unei funcții numite, un șablon din ele, după regula prudentă pe
 * nume din felia 10.9↑e-9; feliile 10.9↑e … e-9). Altfel controlul lui n-ar
 * pleca cu nume, iar scriptul îl refuză, cu fișierul și rândul, dacă nu e în excepții (`scripts/catalog-exceptii.ts`, cu
 * motivul); refuză și o excepție care nu mai e în sursă (felia 10.9↑d) și două valori scrise care dau același nume
 * (felia 10.9↑e-8).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { DIN_COD, NUMIRE, numeDin } from '../src/app/numeControl.ts';
import { EXCEPTII, MOTIVE } from './catalog-exceptii.ts';
import { valoriAtribute } from './catalog-valori.ts';

export { valoriLiterale } from './catalog-valori.ts';

const RADACINA = join(import.meta.dirname, '..');
export const FISIER_CATALOG = join(RADACINA, 'src', 'app', 'catalogControale.ts');

function fisiere(dosar: string): string[] {
  return readdirSync(dosar, { withFileTypes: true }).flatMap((f) => {
    const cale = join(dosar, f.name);
    if (f.isDirectory()) return relative(RADACINA, cale).split(sep).join('/') === 'src/admin' ? [] : fisiere(cale);
    return f.name.endsWith('.tsx') ? [cale] : [];
  });
}

const escapa = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Etichetele HTML pe care un clic e al unui control. */
const ETICHETE_CONTROL = new Set(['button', 'a', 'input', 'select', 'textarea', 'summary']);
const RE_ROL = /\brole="(button|menuitem|menuitemcheckbox|menuitemradio|tab|option|checkbox|radio|switch|slider|dialog)"/;

/**
 * Atributul de la `poz` stă pe un control sau pe o fereastră? Eticheta care îl deschide e un control HTML, are un rol
 * interactiv sau de dialog (căutat în eticheta deschisă până la atribut și puțin după), ori e o componentă (literă mare:
 * își poate da mai departe atributele). Aproximativ: o etichetă scăpată doar nu se înregistrează.
 */
function peControl(text: string, poz: number): boolean {
  const inceput = text.lastIndexOf('<', poz);
  if (inceput < 0) return false;
  const eticheta = /^<([A-Za-z][\w.]*)/.exec(text.slice(inceput))?.[1] ?? '';
  if (/^[A-Z]/.test(eticheta) || ETICHETE_CONTROL.has(eticheta)) return true;
  return RE_ROL.test(text.slice(inceput, poz + 300));
}

/**
 * Numele controalelor din sursă, fiecare cu valorile scrise care îl dau (`atribut="valoare"`): valorile scrise de mână ale
 * atributelor de nume (fără cele din cod), de pe controale și ferestre (`peControl`), și valorile expresiilor citite.
 */
function numeleDinSursa(gasite: readonly Expresie[]): Map<string, Set<string>> {
  const nume = new Map<string, Set<string>>();
  const pune = (n: string | null, atribut: string, valoare: string): void => {
    if (n === null) return;
    const v = nume.get(n) ?? new Set<string>();
    v.add(`${atribut}="${valoare}"`);
    nume.set(n, v);
  };
  const reguli = NUMIRE.filter(([, p]) => !DIN_COD.has(p)).map(([a, p]) => ({ a, re: new RegExp(`(?<![\\w-])${escapa(a)}="([^"{}]*)"`, 'g'), p }));
  for (const f of fisiere(join(RADACINA, 'src')).sort()) {
    const text = readFileSync(f, 'utf8');
    for (const { a, re, p } of reguli) {
      for (const m of text.matchAll(re)) {
        if (peControl(text, m.index)) pune(numeDin(p, m[1] ?? ''), a, m[1] ?? '');
      }
    }
  }
  // Și valorile expresiilor care se pot citi din sursă (felia 10.9↑e): o condiție între șiruri, o listă scrisă parcursă.
  const prefix = new Map(NUMIRE);
  for (const g of gasite) for (const v of g.valori ?? []) pune(numeDin(prefix.get(g.atribut) ?? '', v), g.atribut, v);
  return nume;
}

/** Numele controalelor din sursă, sortate. */
export function catalogDinSursa(gasite: readonly Expresie[] = expresiiDinSursa()): string[] {
  return [...numeleDinSursa(gasite).keys()].sort();
}

/**
 * Pură (felia 10.9↑e-8): două valori scrise diferite care dau același nume (`numeDin` scrie numele cu litere mici, deci
 * `RGuilloche` și `rGuilloche` ar fi un singur control): clicurile lor nu s-ar mai deosebi. Un rând pe nume.
 */
export function ciocniriNume(nume: ReadonlyMap<string, ReadonlySet<string>>): string[] {
  return [...nume].filter(([, v]) => v.size > 1).map(([n, v]) => `${n} vine din ${[...v].sort().join(', ')}: două controale ar avea același nume; schimbă una dintre valori`);
}

/**
 * Un atribut de nume scris ca expresie, cu rândul (de la 1), expresia cu spațiile strânse și, când se pot citi din sursă
 * (`valoriAtribute`, pe arborele sintactic), valorile pe care le poate lua.
 */
export interface Expresie {
  readonly fisier: string; readonly linie: number; readonly atribut: string; readonly expresie: string;
  readonly valori?: readonly string[];
}

/** Pură: textul dintre acolada de la `poz` și perechea ei, peste șiruri și șabloane (cu `${…}` în ele); null dacă nu se închide. */
function intreAcolade(text: string, poz: number): string | null {
  const stiva: string[] = ['{'];
  for (let j = poz + 1; j < text.length; j++) {
    const c = text[j];
    const sus = stiva[stiva.length - 1];
    if (sus === '"' || sus === "'") {
      if (c === '\\') j++; else if (c === sus) stiva.pop();
    } else if (sus === '`') {
      if (c === '\\') j++;
      else if (c === '`') stiva.pop();
      else if (c === '$' && text[j + 1] === '{') { stiva.push('{'); j++; }
    } else if (c === '"' || c === "'" || c === '`' || c === '{') {
      stiva.push(c);
    } else if (c === '}') {
      stiva.pop();
      if (stiva.length === 0) return text.slice(poz + 1, j);
    }
  }
  return null;
}

/**
 * Pură: atributele de nume scrise ca expresie din `text`, pe controale și ferestre (`peControl`), fără cele din cod.
 *
 * Aparițiile se iau din arborele sintactic (`catalog-valori.ts`, felia 10.9↑e-7), fiecare cu poziția și valorile ei:
 * așa nu se numără nici comentariile, nici textul din JSX, iar forma cu spații (`data-camp ={…}`) e văzută. Doar un
 * fișier care nu se poate citi cade pe căutarea în text (și cu spații), cu toate valorile necunoscute.
 */
export function expresiiDin(text: string, fisier: string): Expresie[] {
  const gasite: { poz: number; e: Expresie }[] = [];
  const atribute = NUMIRE.filter(([, p]) => !DIN_COD.has(p)).map(([a]) => a);
  const dinArbore = atribute.some((a) => text.includes(a)) ? valoriAtribute(text, fisier, atribute) : null;
  for (const a of atribute) {
    const aparitii: readonly { poz: number; valori: readonly string[] | null }[] = dinArbore
      ? (dinArbore.get(a) ?? [])
      : [...text.matchAll(new RegExp(`(?<![\\w-])${escapa(a)}\\s*=\\s*\\{`, 'g'))].map((m) => ({ poz: m.index, valori: null }));
    for (const { poz, valori } of aparitii) {
      if (!peControl(text, poz)) continue;
      const acolada = text.indexOf('{', poz + a.length);
      if (acolada < 0) continue;
      const expresie = (intreAcolade(text, acolada) ?? text.slice(acolada + 1, acolada + 61)).replace(/\s+/g, ' ').trim();
      const linie = text.slice(0, poz).split('\n').length;
      gasite.push({ poz, e: { fisier, linie, atribut: a, expresie, ...(valori ? { valori } : {}) } });
    }
  }
  return gasite.sort((x, y) => x.poz - y.poz).map((g) => g.e);
}

/** Atributele de nume scrise ca expresie din sursa editorului. */
export function expresiiDinSursa(): Expresie[] {
  return fisiere(join(RADACINA, 'src')).sort().flatMap((f) => expresiiDin(readFileSync(f, 'utf8'), relative(RADACINA, f).split(sep).join('/')));
}

const cheie = (fisier: string, atribut: string, expresie: string): string => `${fisier}\t${atribut}\t${expresie.replace(/\s+/g, ' ').trim()}`;

/** Pură: expresiile care nu sunt în excepții și excepțiile care nu mai sunt în sursă. */
export function judecaExpresii(
  gasite: readonly Expresie[],
  exceptii: readonly (readonly [string, string, string, string])[] = EXCEPTII,
): { readonly neiertate: readonly Expresie[]; readonly ramase: readonly string[] } {
  const iertate = new Set(exceptii.map(([f, a, e]) => cheie(f, a, e)));
  const deIertat = gasite.filter((g) => g.valori === undefined);
  const vazute = new Set(deIertat.map((g) => cheie(g.fisier, g.atribut, g.expresie)));
  const citite = new Set(gasite.filter((g) => g.valori !== undefined).map((g) => cheie(g.fisier, g.atribut, g.expresie)));
  return {
    neiertate: deIertat.filter((g) => !iertate.has(cheie(g.fisier, g.atribut, g.expresie))),
    ramase: exceptii.filter(([f, a, e]) => !vazute.has(cheie(f, a, e)))
      .map(([f, a, e]) => `${f} ${a}={${e}}${citite.has(cheie(f, a, e)) ? ' se citește din sursă' : ' nu mai e în sursă'}`),
  };
}

/** Rândurile de refuz ale judecății (gol: totul e în ordine). */
export function refuzuriExpresii(j: ReturnType<typeof judecaExpresii>): string[] {
  return [
    ...j.neiertate.map((g) => `${g.fisier}:${g.linie}: ${g.atribut}={${g.expresie}} e o expresie care nu se poate citi: scrie-l literal`
      + ` (sau o condiție între șiruri, o listă scrisă parcursă cu .map și o săgeată scrisă pe loc, cu cel mult 2 parametri, fără rest,`
      + ` ori un parametru obligatoriu cu tipul din șiruri al unei funcții numite, nelegat altfel și nescris în ea) sau adaugă în EXCEPTII din scripts/catalog-exceptii.ts rândul`
      + ` ${JSON.stringify([g.fisier, g.atribut, g.expresie, 'cod'])}, cu motivul potrivit în locul lui 'cod'`),
    ...j.ramase.map((r) => `scripts/catalog-exceptii.ts: ${r}: scoate excepția`),
  ];
}

/** Textul fișierului generat. */
export function textCatalog(nume: readonly string[]): string {
  return `// Generat de \`node scripts/catalog-controale.ts --scrie\` (ADR 0262, felia A.8c): numele controalelor editorului, din
// valorile scrise de mână în sursă ale atributelor de nume (\`src/app/numeControl.ts\`). Nu se scrie de mână.
export const CATALOG_CONTROALE: ReadonlySet<string> = new Set(
  '${nume.join(' ')}'.split(' '),
);
`;
}

/**
 * Ce face scriptul, cu codul de ieșire: întâi expresiile (refuzate, ca la build, înaintea catalogului), apoi catalogul,
 * verificat sau scris (`--scrie`). `gasite` se dă doar în probă.
 */
export function principal(argv: readonly string[], gasite: readonly Expresie[] = expresiiDinSursa()): number {
  const nume = numeleDinSursa(gasite);
  const refuzuri = [...refuzuriExpresii(judecaExpresii(gasite)), ...ciocniriNume(nume)];
  if (refuzuri.length > 0) {
    for (const r of refuzuri) console.error(r);
    console.error(`motivele: ${Object.keys(MOTIVE).join(', ')}`);
    return 1;
  }
  const catalog = [...nume.keys()].sort();
  const asteptat = textCatalog(catalog);
  if (argv.includes('--scrie')) {
    writeFileSync(FISIER_CATALOG, asteptat);
    console.log(`catalogul controalelor: ${catalog.length} de nume, scris în ${relative(RADACINA, FISIER_CATALOG)}`);
  } else if (readFileSync(FISIER_CATALOG, 'utf8') !== asteptat) {
    console.error('catalogul controalelor nu mai e cel din sursă: node scripts/catalog-controale.ts --scrie');
    return 1;
  } else {
    console.log('catalogul controalelor e la zi');
  }
  return 0;
}

if (import.meta.main) process.exitCode = principal(process.argv);
