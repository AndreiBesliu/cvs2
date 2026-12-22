import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogDinSursa, expresiiDin, principal, expresiiDinSursa, FISIER_CATALOG, judecaExpresii, refuzuriExpresii, textCatalog } from '../../scripts/catalog-controale.ts';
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
  const chei = EXCEPTII.map(([f, a, e]) => `${f}\t${a}\t${e}`);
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
  const j = judecaExpresii(g, [['f.tsx', 'id', '  idul ', 'cod'], ['f.tsx', 'data-text', '{ a: 1 }.a', 'cod'], ['f.tsx', 'data-camp', 'altceva', 'cod']]);
  assert.deepEqual(j.neiertate.map((x) => x.linie), [3]);
  assert.deepEqual(j.ramase, ['f.tsx data-camp={altceva}']);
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

test('bara de context a Clasicului: câmpurile și lacătul au nume din catalog, deci clicul pe ele pleacă (recenzia lui -5)', () => {
  const catalog = new Set(catalogDinSursa());
  for (const n of ['camp.context-latime', 'camp.context-inaltime', 'camp.context-rotire', 'buton.context-lacat']) assert.ok(catalog.has(n), n);
});

test('`data-context` numește doar acțiuni din registru: în sursă, nicio valoare scrisă de mână care nu e un id al lui și nicio expresie (recenzia lui -5)', async () => {
  const { readdirSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { catalogActiuni } = await import('../../scripts/catalogActiuni.ts');
  const ids = new Set(catalogActiuni().actiuni.map((a) => a.id));
  const fisiere: string[] = [];
  const umbla = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const c = join(d, e.name);
      if (e.isDirectory()) umbla(c);
      else if (/\.tsx?$/.test(e.name)) fisiere.push(c);
    }
  };
  umbla('src');
  for (const f of fisiere) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/(?<![\w-])data-context=(?:"([^"]*)"|\{)/g)) {
      assert.ok(m[1] !== undefined, `${f}: data-context scris ca expresie; e al registrului, deci doar App îl pune, prin \`buton\` și \`unealta\``);
      assert.ok(ids.has(m[1]), `${f}: data-context="${m[1]}" nu e o acțiune din registru (numeControl îi dă prefixul „actiune”)`);
    }
  }
  assert.ok(fisiere.length > 100, 'a citit sursa');
});
