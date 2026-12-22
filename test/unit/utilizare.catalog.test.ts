import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  catalogDinSursa, expresiiDin, principal, expresiiDinSursa, FISIER_CATALOG, judecaExpresii, refuzuriExpresii, textCatalog, valoriExpresie,
  valoriLiterale,
} from '../../scripts/catalog-controale.ts';
import { EXCEPTII, MOTIVE } from '../../scripts/catalog-exceptii.ts';
import { DIN_COD, numeControl, numeDin } from '../../src/app/numeControl.ts';

/**
 * Numele controalelor în utilizarea aplicației (ADR 0262, felia A.8c): catalogul scris e cel din sursă (altfel:
 * `node scripts/catalog-controale.ts --scrie`), are numele controalelor și ale dialogurilor, nu și ce pune codul din registru;
 * un control se numește după primul atribut care dă un nume din catalog (sau din cod); un atribut cu text al omului nu trece.
 */

const el = (atribute: Record<string, string>) => ({ getAttribute: (a: string): string | null => atribute[a] ?? null });

test('catalogul scris e cel din sursă', () => {
  assert.equal(readFileSync(FISIER_CATALOG, 'utf8'), textCatalog(catalogDinSursa()), 'node scripts/catalog-controale.ts --scrie');
});

test('catalogul are controalele și dialogurile editorului, nu și adminul sau valorile calculate', () => {
  // Pe ce scoate scriptul acum (egal cu cel scris, după proba de mai sus), ca o schimbare a lui să cadă și aici.
  const catalog = new Set(catalogDinSursa());
  // „Fă chenarul” și „Fă guilloche-ul” (recenzia lui 10.9↑c): numele scris literal, nu printr-o expresie, altfel scriptul nu-l vede.
  for (const n of ['testid.dialog-cont', 'eticheta.export-titlu', 'icona.vedere.paleta', 'camp.cont-email', 'buton.cont-intra', 'retea.chenar', 'retea.guilloche']) {
    assert.ok(catalog.has(n), n);
  }
  for (const n of catalog) {
    assert.ok(numeDin(n.slice(0, n.indexOf('.')), n.slice(n.indexOf('.') + 1)) === n, `numele ${n} e deja normalizat`);
    assert.ok(!DIN_COD.has(n.slice(0, n.indexOf('.'))), `${n}: ce pune codul nu intră în catalog`);
  }
  // Butonul adminului (`id="set-rapid-exemple"`) nu intră; nici reperul ancorei de pe pânză (un `div` fără rol).
  assert.ok(!catalog.has('id.set-rapid-exemple'), 'adminul nu se înregistrează');
  assert.ok(!catalog.has('testid.ancora'), 'doar controalele și ferestrele');
});

test('numele unui control: primul atribut cu un nume din catalog; din registru și uneltele trec după formă', () => {
  const catalog = new Set(['testid.export-gcode', 'camp.cont-email']);
  assert.equal(numeControl(el({ 'data-actiune': 'export.gcode', 'data-testid': 'export-gcode' }), catalog), 'actiune.export.gcode');
  assert.equal(numeControl(el({ 'data-unealta': 'dreptunghi' }), catalog), 'unealta.dreptunghi');
  assert.equal(numeControl(el({ 'data-testid': 'export-gcode' }), catalog), 'testid.export-gcode');
  // Un atribut calculat (nu e în catalog) se sare; următorul care e, numește controlul.
  assert.equal(numeControl(el({ 'data-testid': 'foaie-bucatarie-2', 'data-camp': 'cont-email' }), catalog), 'camp.cont-email');
  // Textul omului (un nume de foaie, un font) nu numește nimic.
  assert.equal(numeControl(el({ 'data-testid': 'roboto-flex-bold' }), catalog), null);
  assert.equal(numeControl(el({ id: 'Proiectul lui Ion' }), catalog), null);
  assert.equal(numeControl(el({}), catalog), null);
  // Forma: literele mici, cratima în locul a ce nu e literă, cifră, cratimă sau punct; un nume care nu e un id bun, nimic.
  assert.equal(numeDin('testid', 'Export_GCode'), 'testid.export-gcode');
  assert.equal(numeDin('actiune', 'Document.Roteste'), 'actiune.document.roteste');
  assert.equal(numeDin('testid', 'a'.repeat(41)), null);
  assert.equal(numeDin('actiune', 'a.b.c.d'), null);
});

// Felia 10.9↑d: un atribut de nume scris ca expresie nu intră în catalog; scriptul îl refuză dacă nu e în excepții, cu motivul.
test('orice atribut de nume scris ca expresie e în excepții, cu motivul, și orice excepție e încă în sursă', () => {
  const gasite = expresiiDinSursa();
  assert.ok(gasite.length > 100, `a găsit ${gasite.length} expresii: scanarea merge`);
  assert.deepEqual(refuzuriExpresii(judecaExpresii(gasite)), []);
  for (const [f, a, e, m] of EXCEPTII) assert.ok(m in MOTIVE, `${f} ${a}={${e}}: motivul ${m}`);
  // Cheia cu spațiile strânse, ca în scriptul care le judecă (recenzia lui 10.9↑d).
  const chei = EXCEPTII.map(([f, a, e]) => `${f}\t${a}\t${e.replace(/\s+/g, ' ').trim()}`);
  assert.equal(new Set(chei).size, chei.length, 'fiecare excepție o singură dată');
});

test('expresiile: pe controale, peste șabloane și acolade, cu rândul; refuzate fără excepție, iertate cu ea', () => {
  const text = 'x\n<button type="button"\n  data-camp={`csv-${a ? `p-}${b}` : \'q}\'}`} data-testid="fix">\n'
    + '<input id={idul} />\n<div data-camp={nu} />\n<label data-actiune={act} data-unealta={u} />\n'
    + '<Camp data-text={ { a: 1 }.a } />\n';
  const g = expresiiDin(text, 'f.tsx');
  assert.deepEqual(g.map((x) => [x.linie, x.atribut, x.expresie]), [
    [3, 'data-camp', "`csv-${a ? `p-}${b}` : 'q}'}`"],
    [4, 'id', 'idul'],
    [7, 'data-text', '{ a: 1 }.a'],
  ]);
  const toate = judecaExpresii(g, []);
  assert.equal(toate.neiertate.length, 3);
  assert.match(refuzuriExpresii(toate)[0] ?? '', /^f\.tsx:3: data-camp=/);
  // Refuzul dă rândul gata de lipit în EXCEPTII (felia 10.9↑e).
  assert.ok((refuzuriExpresii(toate)[1] ?? '').includes('["f.tsx","id","idul","cod"]'), refuzuriExpresii(toate)[1] ?? '');
  const j = judecaExpresii(g, [['f.tsx', 'id', '  idul ', 'cod'], ['f.tsx', 'data-text', '{ a: 1 }.a', 'cod'], ['f.tsx', 'data-camp', 'altceva', 'cod']]);
  assert.deepEqual(j.neiertate.map((x) => x.linie), [3]);
  assert.deepEqual(j.ramase, ['f.tsx data-camp={altceva} nu mai e în sursă']);
  assert.match(refuzuriExpresii(j)[1] ?? '', /nu mai e în sursă/);
});

test('scriptul iese cu eroare la o expresie fără excepție, înaintea catalogului', () => {
  const eroare = console.error;
  const spuse: string[] = [];
  console.error = (...a: unknown[]) => { spuse.push(a.join(' ')); };
  try {
    assert.equal(principal([], [...expresiiDinSursa(), { fisier: 'src/app/X.tsx', linie: 7, atribut: 'data-camp', expresie: 'nou' }]), 1);
  } finally {
    console.error = eroare;
  }
  assert.match(spuse[0] ?? '', /^src\/app\/X\.tsx:7: data-camp=\{nou\}/);
  assert.equal(principal([]), 0, 'sursa de azi trece');
});

// Felia 10.9↑e: valorile unei condiții între șiruri, ale unei liste scrise parcurse și ale unui șablon din ele se citesc din
// sursă și intră în catalog, fără excepție; restul își cer excepția.
test('valorile citite din sursă: condiții, liste parcurse, constante, parametri cu tipul din șiruri, șabloane', () => {
  assert.deepEqual(valoriLiterale("'a'"), ['a']);
  assert.deepEqual(valoriLiterale("x ? 'a' : \"b\""), ['a', 'b']);
  assert.deepEqual(valoriLiterale("x ? y ? 'a' : 'b' : z === '?' ? 'c' : 'd'"), ['a', 'b', 'c', 'd']);
  assert.deepEqual(valoriLiterale("f(x ? 1 : 2) ? 'a' : 'b'"), ['a', 'b']);
  assert.equal(valoriLiterale("x ? id : 'b'"), null);
  assert.equal(valoriLiterale('x ?? y'), null);
  assert.equal(valoriLiterale('x?.y'), null);
  assert.deepEqual(valoriLiterale("x?.y ? 'a' : 'b'"), ['a', 'b']);
  assert.deepEqual(valoriLiterale("(x ?? y) === 2 ? 'a' : 'b'"), ['a', 'b']);
  assert.deepEqual(valoriLiterale("x ?? y ? 'a' : 'b'"), ['a', 'b']);
  const text = [
    "const FELURI = ['unu', 'doi'] as const;",
    "const camp = (k: 'x' | 'y', nume: string) => <input data-camp={`c-${k}`} />;",
    "{(['p', 'q'] as const).map((r) => <input data-camp={`a-${r}-${x ? 'm' : 'n'}`} />)}",
    '{FELURI.map((f) => <button data-testid={f} />)}',
    "{lista.map((f) => <button data-testid={f} />)}",
    '<input data-camp={`${pre}-z`} />',
    "{['s', t].map((v) => <input data-camp={v} />)}",
  ].join('\n');
  const g = expresiiDin(text, 'f.tsx');
  assert.deepEqual(g.map((x) => x.valori ?? null), [
    ['c-x', 'c-y'],
    ['a-p-m', 'a-p-n', 'a-q-m', 'a-q-n'],
    ['unu', 'doi'],
    null, // `lista` nu e scrisă în fișier
    null, // `pre` nu se vede
    null, // un element al listei nu e un șir
  ]);
  // Cea mai apropiată declarație câștigă (o variabilă cu același nume, mai sus, nu încurcă).
  const umbra = "{(['vechi'] as const).map((r) => r)}\n{(['nou'] as const).map((r) => <input data-camp={r} />)}";
  assert.deepEqual(valoriExpresie(umbra, umbra.indexOf('data-camp'), 'r'), ['nou']);
  // Orice altă legare a numelui, fără o listă de văzut, lasă valorile necunoscute (recenzia lui 10.9↑e): altfel lista de
  // mai sus, dintr-un domeniu închis, ar da nume greșite, iar clicul real ar pleca fără nume.
  const scena = (decl: string): string[] | null => {
    const t = `{(['a', 'b'] as const).map((k) => <option key={k} />)}\n${decl} <input data-camp={k} />;`;
    return valoriExpresie(t, t.indexOf('data-camp'), 'k');
  };
  assert.equal(scena('const camp = (k: string) =>'), null);
  assert.equal(scena('function camp(k) { return'), null);
  assert.equal(scena('const camp = ({ k }) =>'), null);
  assert.equal(scena('const camp = (x, [k]) =>'), null);
  assert.equal(scena('const camp = k =>'), null);
  assert.equal(scena('class C { camp(k) { return'), null);
  assert.equal(scena('const o = { camp(k: string): JSX.Element { return'), null);
  assert.equal(scena('{lista.forEach((k) =>'), null);
  assert.equal(scena('{lista.filter((k, i) =>'), null);
  assert.equal(scena('const { k } = props; return'), null);
  assert.equal(scena('const camp = (k: \'a\' | \'b\' | string) =>'), null);
  assert.deepEqual(scena('const camp = (k: \'x\' | \'y\') =>'), ['x', 'y']);
  assert.deepEqual(scena('const camp = (n: number, k: \'x\' | \'y\' = \'x\') =>'), ['x', 'y']);
  assert.deepEqual(scena("{(['c'] as const).map((k, i) =>"), ['c']);
  assert.deepEqual(scena('const camp = (x: string) =>'), ['a', 'b']); // altă legare, alt nume: lista rămâne
  // Ce se citește nu cere excepție; o excepție rămasă pentru ea oprește scriptul.
  const j = judecaExpresii(g, [['f.tsx', 'data-camp', '`c-${k}`', 'cod'], ['f.tsx', 'data-testid', 'f', 'cod']]);
  assert.deepEqual(j.neiertate.map((x) => x.expresie), ['`${pre}-z`', 'v']);
  assert.deepEqual(j.ramase, ['f.tsx data-camp={`c-${k}`} se citește din sursă']);
  // Valorile citite din sursa de azi sunt în catalog, cu prefixul atributului.
  const catalog = new Set(catalogDinSursa());
  for (const n of ['camp.import-model-ce-vectori', 'text.pe-curba', 'buton.adancime-plus', 'testid.cote-fel-lant', 'retea.coloane']) {
    assert.ok(catalog.has(n), n);
  }
});
