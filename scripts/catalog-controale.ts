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
  // Și valorile expresiilor care se pot citi din sursă (felia 10.9↑e): o condiție între șiruri, o listă scrisă parcursă.
  const prefix = new Map(NUMIRE);
  for (const g of expresiiDinSursa()) {
    for (const v of g.valori ?? []) {
      const n = numeDin(prefix.get(g.atribut) ?? '', v);
      if (n !== null) nume.add(n);
    }
  }
  return [...nume].sort();
}

/**
 * Un atribut de nume scris ca expresie, cu rândul (de la 1), expresia cu spațiile strânse și, când se pot citi din sursă
 * (`valoriExpresie`), valorile pe care le poate lua.
 */
export interface Expresie {
  readonly fisier: string; readonly linie: number; readonly atribut: string; readonly expresie: string;
  readonly valori?: readonly string[];
}

const RE_SIR = /^(?:'([^'\\]*)'|"([^"\\]*)")$/;

/** Pură: indicele primului `semn` de la nivelul de sus (în afara șirurilor, șabloanelor și parantezelor), de la `de`; -1. */
function laNivelulDeSus(s: string, semn: string, de = 0): number {
  let adanc = 0;
  for (let j = de; j < s.length; j++) {
    const c = s[j]!;
    if (c === "'" || c === '"' || c === '`') {
      for (j++; j < s.length && s[j] !== c; j++) if (s[j] === '\\') j++;
    } else if (adanc === 0 && c === semn) return j;
    else if ('([{'.includes(c)) adanc++;
    else if (')]}'.includes(c)) adanc--;
  }
  return -1;
}

/** Pură: valorile unui șir scris sau ale unei condiții între șiruri scrise (`c ? 'a' : b ? 'b' : 'c'`); null altfel. */
export function valoriLiterale(expresie: string): string[] | null {
  const e = expresie.trim();
  const m = RE_SIR.exec(e);
  if (m) return [m[1] ?? m[2] ?? ''];
  // „?” al condiției: nu „?.” și nici „??”.
  let q = laNivelulDeSus(e, '?');
  while (q >= 0 && (e[q + 1] === '?' || e[q + 1] === '.' || e[q - 1] === '?')) q = laNivelulDeSus(e, '?', q + (e[q + 1] === '?' ? 2 : 1));
  if (q < 0) return null;
  // „:” pereche: sare peste „?” … „:” din ramura întâi.
  let adanc = 0;
  for (let j = q + 1; j < e.length; j++) {
    const k = laNivelulDeSus(e, e.indexOf('?', j) >= 0 && e.indexOf('?', j) < e.indexOf(':', j) ? '?' : ':', j);
    if (k < 0) return null;
    if (e[k] === '?') { adanc++; j = k; continue; }
    if (adanc > 0) { adanc--; j = k; continue; }
    const a = valoriLiterale(e.slice(q + 1, k));
    const b = valoriLiterale(e.slice(k + 1));
    return a && b ? [...a, ...b] : null;
  }
  return null;
}

/** Pură: elementele unei liste scrise doar din șiruri (`['a', 'b']`), sau null. */
function lista(text: string): string[] | null {
  const elemente = text.trim().replace(/^\[|\]$/g, '').split(',').map((x) => x.trim()).filter((x) => x !== '');
  const valori = elemente.map((x) => RE_SIR.exec(x)).map((m) => (m ? m[1] ?? m[2] ?? '' : null));
  return valori.length > 0 && valori.every((v) => v !== null) ? (valori as string[]) : null;
}

/**
 * Pură: valorile unei variabile `v` folosite la `poz`, după cea mai apropiată declarație de dinainte, în același fișier:
 * o listă scrisă parcursă cu `.map((v`, o constantă din fișier cu o listă scrisă parcursă la fel, sau un parametru
 * `v: 'a' | 'b'` (tipul doar din șiruri, încheiat cu `,`, `)` sau `=`). Orice altă legare a numelui (un parametru,
 * o destructurare, altă parcurgere, `const`), dacă e cea mai apropiată, lasă valorile necunoscute: atunci expresia
 * își cere excepția, în loc să ia o listă de mai sus, dintr-un alt domeniu.
 */
function valoriVariabila(text: string, poz: number, v: string): string[] | null {
  const inainte = text.slice(Math.max(0, poz - 4000), poz);
  const n = escapa(v);
  const candidati: { poz: number; valori: string[] | null }[] = [];
  for (const m of inainte.matchAll(new RegExp(`(\\[[^\\[\\]]*\\])(?:\\s+as\\s+const)?\\)?\\.map\\(\\(${n}\\s*[,):]`, 'g'))) {
    candidati.push({ poz: m.index + m[0].indexOf('.map('), valori: lista(m[1]!) });
  }
  for (const m of inainte.matchAll(new RegExp(`\\b([A-Z][A-Z0-9_]*)\\)?\\.map\\(\\(${n}\\s*[,):]`, 'g'))) {
    const d = new RegExp(`\\bconst\\s+${escapa(m[1]!)}\\b[^=]*=\\s*(\\[[^\\[\\]]*\\])`).exec(text);
    candidati.push({ poz: m.index + m[0].indexOf('.map('), valori: d ? lista(d[1]!) : null });
  }
  for (const m of inainte.matchAll(new RegExp(`[(,]\\s*${n}\\s*:\\s*((?:'[^']*'|"[^"]*")(?:\\s*\\|\\s*(?:'[^']*'|"[^"]*"))+)\\s*[,)=]`, 'g'))) {
    candidati.push({ poz: m.index, valori: lista(m[1]!.replace(/\|/g, ',')) });
  }
  // Orice altă legare a numelui, fără listă de văzut: dacă e cea mai apropiată, valorile nu se știu. Lista parcursă
  // chiar acolo (`[…].map((v`) are poziția la `.map(`, deci câștigă peste legarea ei din parametri.
  const legari: number[] = [];
  const cuNumele = (t: string): boolean => new RegExp(`(?<![\\w$.])${n}(?![\\w$])`).test(t);
  // Parametrii unei funcții săgeată, ai unei metode (`m(v) {`) sau `function` (și destructurările din ei), parametrul
  // unic fără paranteze. Prinde și `if (v) {`: o citire mai puțin, niciodată una greșită.
  for (const m of inainte.matchAll(/\(([^()]*)\)\s*(?::[^=;{}()]*)?(?:=>|\{)|\bfunction\b[^(]*\(([^()]*)\)/g)) {
    // Parametrii lui `.map(` după o listă văzută sunt chiar legarea ei: nu o ascund.
    const dupaLista = candidati.some((c) => c.valori && c.poz + '.map('.length === m.index);
    if (!dupaLista && cuNumele(m[1] ?? m[2] ?? '')) legari.push(m.index);
  }
  for (const m of inainte.matchAll(new RegExp(`(?<![\\w$.])${n}\\s*=>|\\b(?:const|let|var)\\s+(?:${n}\\b|[{[][^=;]*[}\\]]\\s*=)`, 'g'))) {
    if (!m[0].startsWith('const') && !m[0].startsWith('let') && !m[0].startsWith('var')) legari.push(m.index);
    else if (cuNumele(m[0].replace(/^(const|let|var)/, ''))) legari.push(m.index);
  }
  for (const p of legari) candidati.push({ poz: p, valori: null });
  const cel = (c: { poz: number; valori: string[] | null }): number => c.poz + (c.valori ? 0.5 : 0);
  return candidati.sort((a, b) => cel(b) - cel(a))[0]?.valori ?? null;
}

/**
 * Pură: valorile pe care le poate lua expresia unui atribut de nume, citite din sursă: un șir scris, o condiție între
 * șiruri scrise, o variabilă cu valorile din `valoriVariabila`, sau un șablon din acestea (toate combinațiile, cel mult
 * 200). Null dacă vreo parte nu se poate citi: atunci expresia își cere excepția.
 */
export function valoriExpresie(text: string, poz: number, expresie: string): string[] | null {
  const e = expresie.trim();
  const lit = valoriLiterale(e);
  if (lit) return lit;
  if (/^[A-Za-z_$][\w$]*$/.test(e)) return valoriVariabila(text, poz, e);
  if (!e.startsWith('`') || !e.endsWith('`')) return null;
  let rezultat = [''];
  let j = 1;
  while (j < e.length - 1) {
    const d = e.indexOf('${', j);
    const capat = d < 0 || d >= e.length - 1 ? e.length - 1 : d;
    const fix = e.slice(j, capat);
    if (fix.includes('\\')) return null;
    rezultat = rezultat.map((r) => r + fix);
    if (capat === e.length - 1) break;
    const inchis = laNivelulDeSus(e, '}', d + 2);
    if (inchis < 0) return null;
    const parte = valoriExpresie(text, poz, e.slice(d + 2, inchis));
    if (!parte) return null;
    rezultat = rezultat.flatMap((r) => parte.map((x) => r + x));
    if (rezultat.length > 200) return null;
    j = inchis + 1;
  }
  return rezultat;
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

/** Pură: atributele de nume scrise ca expresie din `text`, pe controale și ferestre (`peControl`), fără cele din cod. */
export function expresiiDin(text: string, fisier: string): Expresie[] {
  const gasite: { poz: number; e: Expresie }[] = [];
  for (const [a, p] of NUMIRE) {
    if (DIN_COD.has(p)) continue;
    for (const m of text.matchAll(new RegExp(`(?<![\\w-])${escapa(a)}=\\{`, 'g'))) {
      if (!peControl(text, m.index)) continue;
      const acolada = m.index + a.length + 1;
      const expresie = (intreAcolade(text, acolada) ?? text.slice(acolada + 1, acolada + 61)).replace(/\s+/g, ' ').trim();
      const valori = valoriExpresie(text, m.index, expresie);
      const linie = text.slice(0, m.index).split('\n').length;
      gasite.push({ poz: m.index, e: { fisier, linie, atribut: a, expresie, ...(valori ? { valori } : {}) } });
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
      + ` (sau o condiție între șiruri, ori o listă scrisă parcursă cu .map) sau adaugă în EXCEPTII din scripts/catalog-exceptii.ts rândul`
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
