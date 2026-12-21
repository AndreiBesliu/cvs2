/**
 * Catalogul controalelor editorului (ADR 0262, felia A.8c): numele `prefix.valoare` ale controalelor (`numeControl.ts`),
 * scoase din sursă, doar din valorile scrise de mână ale atributelor de nume (`data-testid="export-gcode"`), nu din cele
 * calculate (`data-testid={…}`). Un clic pleacă doar cu un nume de aici (sau din registru, `DIN_COD`), deci un atribut făcut
 * din textul omului nu pleacă niciodată. Doar editorul (fără `src/admin/`, unde nu se înregistrează nimic).
 *
 *   node scripts/catalog-controale.ts            # verifică: catalogul din `src/app/catalogControale.ts` e cel din sursă
 *   node scripts/catalog-controale.ts --scrie    # îl scrie din nou
 *
 * Proba `test/unit/utilizare.catalog.test.ts` cade până când catalogul e scris din nou după o schimbare a sursei.
 *
 * Un atribut de nume scris ca expresie (`data-camp={…}`) nu se poate citi, deci controlul lui n-ar pleca cu nume. Scriptul îl
 * refuză, cu fișierul și rândul, dacă nu e în excepții (`scripts/catalog-exceptii.ts`, cu motivul); și o excepție care nu mai
 * e în sursă (felia 10.9↑d).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { DIN_COD, NUMIRE, numeDin } from '../src/app/numeControl.ts';
import { EXCEPTII, MOTIVE } from './catalog-exceptii.ts';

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
 * Numele controalelor din sursă, sortate: valorile scrise de mână ale atributelor de nume (fără cele din cod), de pe controale
 * și ferestre (`peControl`).
 */
export function catalogDinSursa(): string[] {
  const nume = new Set<string>();
  const reguli = NUMIRE.filter(([, p]) => !DIN_COD.has(p)).map(([a, p]) => ({ re: new RegExp(`(?<![\\w-])${escapa(a)}="([^"{}]*)"`, 'g'), p }));
  for (const f of fisiere(join(RADACINA, 'src')).sort()) {
    const text = readFileSync(f, 'utf8');
    for (const { re, p } of reguli) {
      for (const m of text.matchAll(re)) {
        const n = numeDin(p, m[1] ?? '');
        if (n !== null && peControl(text, m.index)) nume.add(n);
      }
    }
  }
  return [...nume].sort();
}

/** Un atribut de nume scris ca expresie, cu rândul (de la 1) și expresia cu spațiile strânse. */
export interface Expresie { readonly fisier: string; readonly linie: number; readonly atribut: string; readonly expresie: string }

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

/** Pură: atributele de nume scrise ca expresie din `text`, pe controale și ferestre (`peControl`), fără cele din cod. */
export function expresiiDin(text: string, fisier: string): Expresie[] {
  const gasite: { poz: number; e: Expresie }[] = [];
  for (const [a, p] of NUMIRE) {
    if (DIN_COD.has(p)) continue;
    for (const m of text.matchAll(new RegExp(`(?<![\\w-])${escapa(a)}=\\{`, 'g'))) {
      if (!peControl(text, m.index)) continue;
      const acolada = m.index + a.length + 1;
      const expresie = (intreAcolade(text, acolada) ?? text.slice(acolada + 1, acolada + 61)).replace(/\s+/g, ' ').trim();
      gasite.push({ poz: m.index, e: { fisier, linie: text.slice(0, m.index).split('\n').length, atribut: a, expresie } });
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
  const vazute = new Set(gasite.map((g) => cheie(g.fisier, g.atribut, g.expresie)));
  return {
    neiertate: gasite.filter((g) => !iertate.has(cheie(g.fisier, g.atribut, g.expresie))),
    ramase: exceptii.filter(([f, a, e]) => !vazute.has(cheie(f, a, e))).map(([f, a, e]) => `${f} ${a}={${e}}`),
  };
}

/** Rândurile de refuz ale judecății (gol: totul e în ordine). */
export function refuzuriExpresii(j: ReturnType<typeof judecaExpresii>): string[] {
  return [
    ...j.neiertate.map((g) => `${g.fisier}:${g.linie}: ${g.atribut}={${g.expresie}} e o expresie: scrie-l literal sau pune-l în scripts/catalog-exceptii.ts, cu motivul`),
    ...j.ramase.map((r) => `scripts/catalog-exceptii.ts: ${r} nu mai e în sursă: scoate excepția`),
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
  const refuzuri = refuzuriExpresii(judecaExpresii(gasite));
  if (refuzuri.length > 0) {
    for (const r of refuzuri) console.error(r);
    console.error(`motivele: ${Object.keys(MOTIVE).join(', ')}`);
    return 1;
  }
  const asteptat = textCatalog(catalogDinSursa());
  if (argv.includes('--scrie')) {
    writeFileSync(FISIER_CATALOG, asteptat);
    console.log(`catalogul controalelor: ${catalogDinSursa().length} de nume, scris în ${relative(RADACINA, FISIER_CATALOG)}`);
  } else if (readFileSync(FISIER_CATALOG, 'utf8') !== asteptat) {
    console.error('catalogul controalelor nu mai e cel din sursă: node scripts/catalog-controale.ts --scrie');
    return 1;
  } else {
    console.log('catalogul controalelor e la zi');
  }
  return 0;
}

if (import.meta.main) process.exitCode = principal(process.argv);
