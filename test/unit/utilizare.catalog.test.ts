import { test } from 'node:test';
import { TIPURI_CUNOSCUTE } from '../../scripts/catalog-valori.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSync } from '@swc/core';
import {
  catalogDinSursa, ciocniriNume, expresiiDin, principal, expresiiDinSursa, FISIER_CATALOG, judecaExpresii, refuzuriExpresii, textCatalog,
  valoriLiterale,
} from '../../scripts/catalog-controale.ts';
import { EXCEPTII, MOTIVE } from '../../scripts/catalog-exceptii.ts';
import { CATALOG_CONTROALE } from '../../src/app/catalogControale.ts';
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

// Felia 10.9↑e: valorile unei condiții între șiruri, ale unei liste scrise parcurse și ale unui șablon din ele se citesc din
// sursă și intră în catalog, fără excepție; restul își cer excepția.
test('forma arborelui swc pe care se sprijină cititorul: getterul, setterul și metoda unui obiect își au funcția', () => {
  // Cititorul intră în corpul unui getter / setter prin câmpul `function`; o versiune de swc care l-ar muta ar lăsa corpul
  // necitit pe tăcute (recenzia lui 10.9↑e-4). Proba fixează forma, iar a doua parte cere efectul.
  const m = parseSync('const o = { get a() { return 1; }, set b(v) {}, c(k) {} };', { syntax: 'typescript' }) as unknown as {
    body: { declarations: { init: { properties: Record<string, unknown>[] } }[] }[];
  };
  const [g, st, me] = m.body[0]!.declarations[0]!.init.properties;
  assert.equal(g!.type, 'GetterProperty');
  assert.ok(typeof g!.function === 'object' && g!.function !== null && 'body' in g!.function);
  assert.equal(st!.type, 'SetterProperty');
  assert.ok(typeof st!.function === 'object' && st!.function !== null && 'params' in st!.function);
  assert.equal(me!.type, 'MethodProperty');
  assert.ok(Array.isArray(me!.params));
  for (const corp of ['get m() { (FEL as string[]).push("c"); return 1; }', 'set m(v) { (FEL as string[]).push("c"); }', 'm() { (FEL as string[]).push("c"); }']) {
    const t = `const FEL = ['a', 'b'] as const;\nconst o = { ${corp} };\n{FEL.map((v) => <input data-camp={v} />)}`;
    assert.equal(expresiiDin(t, 'f.tsx').find((x) => x.atribut === 'data-camp')?.valori ?? null, null, corp);
  }
});

test('aparițiile se potrivesc după poziție, din arbore: forma cu spații, comentariile, diacriticele (10.9↑e-7)', () => {
  const ex = (t: string) => expresiiDin(t, 'f.tsx').filter((x) => x.atribut === 'data-camp').map((x) => [x.expresie, x.valori ?? null]);
  // Scena recenziei: un atribut cu spații și un comentariu cu atributul dau același număr ca arborele; `camp` nu ia valorile.
  assert.deepEqual(ex("<>\n<button data-camp ={x ? 'a' : 'b'} />\n<input data-camp={camp} />\n{/* data-camp={x} */}\n</>"), [
    ["x ? 'a' : 'b'", ['a', 'b']], ['camp', null],
  ]);
  // Forma cu spații, singură, e văzută (și cere excepție).
  assert.deepEqual(ex('<input data-camp = {camp} />'), [['camp', null]]);
  assert.deepEqual(ex("<input\n  data-camp\n  =\n  {x ? 'a' : 'b'} />"), [["x ? 'a' : 'b'", ['a', 'b']]]);
  // Un comentariu cu atributul, înaintea unui atribut adevărat, nu e o apariție.
  assert.deepEqual(ex("<>{/* <input data-camp={x ? 'a' : 'b'} /> */}\n<input data-camp={camp} /></>"), [['camp', null]]);
  assert.deepEqual(ex("// <input data-camp={y} />\nconst B = () => <input data-camp={x ? 'a' : 'b'} />;"), [["x ? 'a' : 'b'", ['a', 'b']]]);
  // Diacritice înainte (pozițiile swc sunt în octeți UTF-8): fiecare apariție își ia valorile ei.
  assert.deepEqual(ex("// ăștia, țânțari, „ghilimele”, 🔧\nconst ș = 'ă';\n<><input data-camp ={x ? 'a' : 'b'} /><input data-camp={camp} /><input data-camp={'c'} /></>"), [
    ["x ? 'a' : 'b'", ['a', 'b']], ['camp', null], ["'c'", ['c']],
  ]);
  // Un fișier care nu se poate citi cade pe căutarea în text, cu forma cu spații, cu valorile necunoscute.
  assert.deepEqual(ex("<input data-camp ={x ? 'a' : 'b'} /> <input data-camp={'c'}"), [["x ? 'a' : 'b'", null], ["'c'", null]]);
});

test('două valori scrise care dau același nume opresc scriptul; sursa de azi n-are niciuna (10.9↑e-8)', () => {
  const nume = new Map([
    ['retea.rguilloche', new Set(['data-retea="RGuilloche"', 'data-retea="rGuilloche"'])],
    ['retea.coloane', new Set(['data-retea="coloane"'])],
  ]);
  assert.deepEqual(ciocniriNume(nume).length, 1);
  assert.match(ciocniriNume(nume)[0]!, /^retea\.rguilloche vine din data-retea="RGuilloche", data-retea="rGuilloche"/);
  assert.equal(principal(['x'], expresiiDinSursa()), 0);
  // O expresie citită cu două valori care diferă doar prin litere mari: scriptul iese cu eroare, cu numele.
  const erori: string[] = [];
  const eroare = console.error;
  console.error = (...x: unknown[]) => { erori.push(x.join(' ')); };
  try {
    const cu = [...expresiiDinSursa(), { fisier: 'f.tsx', linie: 1, atribut: 'data-camp', expresie: "x ? 'Zeta' : 'zeta'", valori: ['Zeta', 'zeta'] }];
    assert.equal(principal(['x'], cu), 1);
  } finally {
    console.error = eroare;
  }
  assert.ok(erori.some((e) => e.startsWith('camp.zeta vine din data-camp="Zeta", data-camp="zeta"')), erori.join('\n'));
  assert.ok(catalogDinSursa().includes('retea.razamareguilloche'));
  assert.ok(catalogDinSursa().includes('retea.rguilloche'));
});

test('`var` dintr-un bloc static e al blocului; un `enum` face fișierul necunoscut (10.9↑e-8)', () => {
  const camp = (t: string) => expresiiDin(t, 'f.tsx').find((x) => x.atribut === 'data-camp')?.valori ?? null;
  assert.equal(camp("const FEL = ['a'] as const;\nclass C { static { var FEL = ['z']; FEL.map((v) => <input data-camp={v} />); } }"), null);
  assert.equal(camp("const FEL = ['a'] as const;\nclass C { static { { var FEL = ['z']; } FEL.map((v) => <input data-camp={v} />); } }"), null);
  assert.equal(camp("const FEL = ['a', 'b'];\nenum E { N = FEL.push('c') }\n{FEL.map((v) => <input data-camp={v} />)}"), null);
  assert.equal(camp("enum E { A }\n{(['a'] as const).map((v) => <input data-camp={v} />)}"), null);
  // Un bloc static fără `var` lasă lista de modul citită; după nume (10.9↑e-9), orice `k` legat în funcție o face necunoscută.
  assert.deepEqual(camp("const FEL = ['a'] as const;\nclass C { static { FEL.map((v) => <input data-camp={v} />); } }"), ['a']);
  assert.equal(camp("function P(k: 'x' | 'y') { class C { static { var k = 1; } } return <input data-camp={k} />; }"), null);
});

test('o funcție refuzată de regula listei are parametrii necunoscuți, oricare le-ar fi tipul (10.9↑e-7)', () => {
  const camp = (t: string) => expresiiDin(t, 'f.tsx').find((x) => x.atribut === 'data-camp')?.valori ?? null;
  for (const t of [
    "{['a', 'b'].map((k: 'a' | 'b', i, arr) => <input data-camp={k} />)}",
    "{(['a', 'b'] as const).map((k: 'a' | 'b', ...r) => <input data-camp={k} />)}",
    "{['a', 'b'].map(function (k: 'a' | 'b') { return <input data-camp={k} />; })}",
    "{['a', 'b'].forEach((k: 'a' | 'b', i, arr) => <input data-camp={k} />)}",
    "const FEL = ['a', 'b'];\n{FEL.forEach((k: 'a' | 'b', i, arr) => <input data-camp={k} />)}",
    "const FEL = ['a', 'b'];\n{FEL.map((k: 'a' | 'b', i, arr) => <input data-camp={k} />)}",
  ]) assert.equal(camp(t), null, t);
  // O funcție scrisă pe loc ca argument nu e numită: tipul parametrilor ei nu se citește (10.9↑e-9), oricare ar fi metoda.
  assert.equal(camp("{['a', 'b'].forEach((k: 'a' | 'b') => <input data-camp={k} />)}"), null);
  assert.equal(camp("{w.map((k: 'a' | 'b', i, arr) => <input data-camp={k} />)}"), null);
  // Și dintr-un atribut JSX sau dintr-un apel oarecare (10.9↑e-10).
  assert.equal(camp("const e = <i onClick={(k: 'x' | 'y') => <input data-camp={k} />} />;"), null);
  assert.equal(camp("f((k: 'x' | 'y') => <input data-camp={k} />);"), null);
  // `.map(` admis pe listă dă lista, nu tipul.
  assert.deepEqual(camp("{['a', 'b'].map((k: 'a' | 'b') => <input data-camp={k} />)}"), ['a', 'b']);
});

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
  // Legarea se caută după domeniu, pe arborele sintactic (felia 10.9↑e-3); se citesc doar parametrul lui `.map(` pe o
  // listă scrisă sau pe un `const` de modul cu o listă scrisă, și un parametru cu tipul o uniune de șiruri. Orice altceva
  // lasă valorile necunoscute (deci excepția e cerută): scenele celor trei recenzii, fiecare roșie pe cititorul pe text.
  const camp = (t: string): readonly string[] | null => expresiiDin(t, 'f.tsx').find((x) => x.atribut === 'data-camp')?.valori ?? null;
  const LISTA = "{(['a', 'b'] as const).map((k) => <option key={k} />)}\n";
  // Recenzia lui 10.9↑e: o legare mai apropiată, nevăzută de cititorul pe text, lăsa să câștige lista de mai sus.
  assert.equal(camp(`${LISTA}const c = (k: string) => <input data-camp={k} />;`), null);
  assert.equal(camp(`${LISTA}function c(k) { return <input data-camp={k} />; }`), null);
  assert.equal(camp(`${LISTA}const c = ({ k }) => <input data-camp={k} />;`), null);
  assert.equal(camp(`${LISTA}const c = (x, [k]) => <input data-camp={k} />;`), null);
  assert.equal(camp(`${LISTA}const c = k => <input data-camp={k} />;`), null);
  assert.equal(camp(`${LISTA}class C { c(k) { return <input data-camp={k} />; } }`), null);
  assert.equal(camp(`${LISTA}{lista.forEach((k) => <input data-camp={k} />)}`), null);
  assert.equal(camp(`${LISTA}{lista.filter((k, i) => <input data-camp={k} />)}`), null);
  assert.equal(camp(`${LISTA}function F(p) { const { k } = p; return <input data-camp={k} />; }`), null);
  assert.equal(camp(`${LISTA}const c = (k: 'a' | 'b' | string) => <input data-camp={k} />;`), null);
  // O legare din alt domeniu nu ajunge la atribut: `k` nu e legat aici, deci necunoscut (nu lista de mai sus).
  assert.equal(camp(`${LISTA}const c = (x: string) => <input data-camp={k} />;`), null);
  // Recenzia lui 10.9↑e-2, 1: legarea din afară, cu lista mai jos, într-un domeniu închis.
  assert.equal(camp("function P({ k }: Q) { return <>{(['a', 'b'] as const).map((k) => <option key={k} />)}<input data-camp={k} /></>; }"), null);
  assert.equal(camp("function P() { const k = f(); return <>{(['a', 'b'] as const).map((k) => <option key={k} />)}<input data-camp={k} /></>; }"), null);
  // 2: ce înconjoară lista: alt apel, o listă prelucrată, un `const` local sau umbrit.
  assert.equal(camp("const BAZA = ['x'];\n{BAZA.concat(['extra']).map((v) => <input data-camp={v} />)}"), null);
  assert.equal(camp("{cuPrefix(['a', 'b']).map((v) => <input data-camp={v} />)}"), null);
  assert.equal(camp("const FELURI = ['a', 'b'].map((x) => `p-${x}`);\n{FELURI.map((v) => <input data-camp={v} />)}"), null);
  assert.equal(camp("function A() { const FEL = ['a', 'b']; }\nfunction B() { return FEL.map((v) => <input data-camp={v} />); }"), null);
  assert.equal(camp("function B() { const FEL = ['a', 'b']; return FEL.map((v) => <input data-camp={v} />); }"), null);
  assert.equal(camp("const FEL = ['a'];\nfunction B(FEL: string[]) { return FEL.map((v) => <input data-camp={v} />); }"), null);
  assert.equal(camp("{(['a'] as const).map((k) => { if (x) { var k = 2; } return <input data-camp={k} />; })}"), null);
  // Alte legări din interiorul funcției lui `.map(`: al doilea parametru, `catch`, `for … of`, un bloc, altă parcurgere.
  assert.equal(camp("{(['a'] as const).map((k, i) => <input data-camp={i} />)}"), null);
  assert.equal(camp("{(['a'] as const).map((k) => { try { f(); } catch (k) { return <input data-camp={k} />; } })}"), null);
  assert.equal(camp("{(['a'] as const).map((k) => { for (const k of w) { return <input data-camp={k} />; } })}"), null);
  assert.equal(camp("{(['a'] as const).map((k) => { { const k = 1; return <input data-camp={k} />; } })}"), null);
  assert.equal(camp("{(['a', 'b'] as const).forEach((k) => <input data-camp={k} />)}"), null);
  // O apariție din text pe care arborele n-o are (un comentariu) nu mută valorile pe alt atribut.
  assert.equal(expresiiDin("// <input data-camp={y} />\n{(['a'] as const).map((k) => <input data-camp={k} />)}", 'f.tsx').find((x) => x.expresie === 'y')?.valori ?? null, null);
  // Lista însăși, pusă în atribut, nu e un șir: necunoscută.
  assert.equal(camp("const FEL = ['a', 'b'] as const;\nconst c = <input data-camp={FEL} />;"), null);
  // Recenzia lui 10.9↑e-3, 1: metoda și setterul unui obiect literal își leagă parametrii (orice nod cu parametri e domeniu).
  assert.equal(camp("{(['a', 'b'] as const).map((k) => <Lista rand={{ face(k: string) { return <input data-camp={k} />; } }} />)}"), null);
  assert.equal(camp("{(['a', 'b'] as const).map((k) => <Lista rand={{ set face(k) { <input data-camp={k} />; } }} />)}"), null);
  // Fiecare fel de legare din swc, peste parametrul unui `.map` pe o listă scrisă: valorile, necunoscute.
  const peste = (corp: string): readonly string[] | null => camp(`{(['a', 'b'] as const).map((k) => { ${corp} })}`);
  for (const corp of [
    'function f(k) { return <input data-camp={k} />; }',
    'const f = function (k) { return <input data-camp={k} />; };',
    'const f = function k() { return <input data-camp={k} />; };',
    'function k() { return 1; } return <input data-camp={k} />;',
    'const f = (k) => <input data-camp={k} />;',
    'const f = k => <input data-camp={k} />;',
    'const o = { m(k) { return <input data-camp={k} />; } };',
    'const o = { get m() { const k = f(); return <input data-camp={k} />; } };',
    'const o = { set m(k) { <input data-camp={k} />; } };',
    'class C { m(k) { return <input data-camp={k} />; } }',
    'class C { #m(k) { return <input data-camp={k} />; } }',
    'class C { constructor(k) { <input data-camp={k} />; } }',
    'class C { constructor(private k: string) { <input data-camp={k} />; } }',
    'class C { static { const k = f(); <input data-camp={k} />; } }',
    'class k {} return <input data-camp={k} />;',
    'const C = class k { m() { return <input data-camp={k} />; } };',
    'try { f(); } catch (k) { return <input data-camp={k} />; }',
    'try { f(); } catch ({ k }) { return <input data-camp={k} />; }',
    'for (const k of w) { return <input data-camp={k} />; }',
    'for (const k in w) { return <input data-camp={k} />; }',
    'for (let k = 0; k < 2; k++) { return <input data-camp={k} />; }',
    '{ const k = 1; return <input data-camp={k} />; }',
    '{ let [k] = w; return <input data-camp={k} />; }',
    'switch (x) { case 1: const k = f(); return <input data-camp={k} />; }',
    'if (x) { var k = f(); } return <input data-camp={k} />;',
    'enum k { A } return <input data-camp={k} />;',
  ]) assert.equal(peste(corp), null, corp);
  // O etichetă nu leagă un nume: valorile rămân.
  assert.deepEqual(peste('k: for (;;) { break k; } return <input data-camp={k} />;'), ['a', 'b']);
  // Un tip de nod pe care cititorul nu-l cunoaște face tot fișierul necunoscut (aici, eticheta scoasă din listă, pe probă).
  const cunoscute = TIPURI_CUNOSCUTE as Set<string>;
  cunoscute.delete('LabeledStatement');
  try {
    assert.equal(peste('k: for (;;) { break k; } return <input data-camp={k} />;'), null);
  } finally {
    cunoscute.add('LabeledStatement');
  }
  // Un import nu e o listă scrisă; un tip TypeScript cu cod (`namespace`) face tot fișierul necunoscut.
  assert.equal(camp("import { FEL } from './x';\n{FEL.map((v) => <input data-camp={v} />)}"), null);
  assert.equal(camp("namespace N { export const z = 1; }\n{(['a'] as const).map((k) => <input data-camp={k} />)}"), null);
  // Recenzia lui 10.9↑e-3, 2: o legare atinsă altfel decât la declarare și la citire dă valori necunoscute.
  for (const corp of [
    'k = `p-${k}`; return <input data-camp={k} />;',
    'k += "x"; return <input data-camp={k} />;',
    'k++; return <input data-camp={k} />;',
    '({ k } = o); return <input data-camp={k} />;',
    '[k] = w; return <input data-camp={k} />;',
    'for (k of w) {} return <input data-camp={k} />;',
    'const f = () => { k = "z"; }; return <input data-camp={k} />;',
    'return <input data-camp={k} onClick={() => { k = "z"; }} />;',
  ]) assert.equal(peste(corp), null, corp);
  const fel = (atingere: string): readonly string[] | null => camp(`const FEL = ['a', 'b'] as const;\n${atingere}\n{FEL.map((v) => <input data-camp={v} />)}`);
  for (const atingere of [
    "FEL.push('c');", "(FEL as string[]).push('c');", 'FEL?.push("c");', "FEL[0] = 'c';", 'FEL.length = 0;', 'delete FEL[0];', 'delete FEL.length;',
    'FEL.sort();', 'f(FEL);', 'const g = FEL;', 'const o = { FEL };', 'const o = { f: FEL };', 'export { FEL };', 'FEL[i];',
    // 10.9↑e-5, lista albă: o funcție dată prin nume, cu al treilea parametru, cu rest, `function` (are `arguments`),
    // o metodă din afara listei, o metodă luată fără apel.
    'FEL.forEach(f);', 'FEL.forEach((v, j, arr) => f(arr));', 'FEL.map((v, j, arr) => f(arr));', 'FEL.filter((...r) => f(r));',
    'FEL.forEach(function (v) { f(arguments); });', 'FEL.reduce((s, v, j, arr) => f(arr), 0);', 'FEL.slice(0);', 'FEL.concat([]);',
    'const m = FEL.map;', 'FEL.map.call(w, f);', "FEL['map']((v) => v);",
  ]) assert.equal(fel(atingere), null, atingere);
  // Formele din lista albă o lasă citită.
  for (const atingere of [
    'FEL.includes(x);', '(FEL as readonly unknown[]).includes(x);', 'FEL.length;', 'FEL.join(",");', 'FEL.indexOf(x);', 'FEL.at(0);',
    'FEL.forEach((v, j) => f(v, j));', 'FEL.filter((v) => v);', 'FEL.some((v) => v);', 'FEL.every(() => true);', 'FEL.find((v) => v);',
    'FEL.findIndex((v) => v);', 'FEL.reduce((s, v, j) => s + j, 0);', 'FEL.map((v) => f(v));',
  ]) assert.deepEqual(fel(atingere), ['a', 'b'], atingere);
  // 10.9↑e-6: aceeași regulă a funcției pe o listă scrisă pe loc și cu `as const`.
  for (const fn of ['(k, i, arr) => <input data-camp={k} />', 'function (k) { return <input data-camp={k} />; }', '(k, ...r) => <input data-camp={k} />']) {
    assert.equal(camp(`{['a', 'b'].map(${fn})}`), null, fn);
    assert.equal(camp(`{(['a', 'b'] as const).map(${fn})}`), null, fn);
  }
  assert.deepEqual(camp("{(['a', 'b'] as const).map((k, i) => <input data-camp={k} />)}"), ['a', 'b']);
  // O listă exportată (și `as const`) poate fi schimbată din alt modul: necunoscută.
  assert.equal(camp("export const FEL = ['a', 'b'];\n{FEL.map((v) => <input data-camp={v} />)}"), null);
  assert.equal(camp("export function B() { return FEL.map((v) => <input data-camp={`f-${v}`} />); }\nexport const FEL = ['a', 'b'] as const;"), null);
  // Doar parametrii obligatorii: unul opțional, cu valoare implicită sau rest poate lipsi la apel.
  for (const par of ["k?: 'x' | 'y'", "k: 'x' | 'y' = 'x'", "...k: 'x'[]"]) {
    assert.equal(camp(`const c = (${par}) => <input data-camp={\`c-\${k}\`} />;`), null, par);
    assert.equal(camp(`function c(${par}) { return <input data-camp={k} />; }`), null, par);
  }
  assert.equal(camp("{(['a', 'b'] as const).map((k?: string) => <input data-camp={k} />)}"), null);
  // Ce rămâne citit: tipul închis al unui parametru obligatoriu, lista scrisă, `const`-ul de modul neexportat, din orice loc.
  assert.deepEqual(camp(`${LISTA}const c = (k: 'x' | 'y') => <input data-camp={k} />;`), ['x', 'y']);
  assert.deepEqual(camp("{(['c'] as const).map((k, i) => <input data-camp={k} />)}"), ['c']);
  assert.deepEqual(camp("export function B() { return FEL.map((v) => <input data-camp={`f-${v}`} />); }\nconst FEL = ['a', 'b'] as const;"), ['f-a', 'f-b']);
  assert.deepEqual(camp("function P({ k }: Q) { return <>{(['a', 'b'] as const).map((k) => <input data-camp={k} />)}</>; }"), ['a', 'b']);
  // Un fișier care nu se poate citi: valori necunoscute.
  assert.equal(camp("{(['a'] as const).map((k) => <input data-camp={k} />"), null);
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

test('regula prudentă, după nume: o singură legare și nicio scriere în funcția care leagă (10.9↑e-9)', () => {
  const camp = (t: string) => expresiiDin(t, 'f.tsx').find((x) => x.atribut === 'data-camp')?.valori ?? null;
  // Funcțiile numite: declarația, inițializatorul unei variabile, metoda; tipul parametrului se citește.
  assert.deepEqual(camp("function P(k: 'x' | 'y') { return <input data-camp={k} />; }"), ['x', 'y']);
  assert.deepEqual(camp("const P = (k: 'x' | 'y') => <input data-camp={k} />;"), ['x', 'y']);
  assert.deepEqual(camp("class C { r(k: 'x' | 'y') { return <input data-camp={k} />; } }"), ['x', 'y']);
  // O legare a aceluiași nume oriunde în funcție, oricum ar fi: `switch`, valoare implicită, destructurare, `catch`, `for`.
  for (const t of [
    "function P(k: 'x' | 'y') { switch (k) { case 'x': { let k = 'z'; } } return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y', f = () => { var k; }) { return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { const { k: [k2], ...r } = o; const { k } = o; return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { try {} catch (k) {} return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { for (const k of o) {} return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { function k() {} return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { class k {} return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { const f = (k) => k; return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { const f = (k = 'z') => k; return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { const [k = 'z'] = []; return <input data-camp={k} />; }",
  ]) assert.equal(camp(t), null, t);
  // O scriere a numelui oriunde în funcție, și dintr-o funcție dinăuntru.
  for (const t of [
    "function P(k: 'x' | 'y') { return <input data-camp={k} onClick={() => { k = 'z'; }} />; }",
    "function P(k: 'x' | 'y') { [k] = ['z']; return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { ({ k } = o); return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { for (k of o); return <input data-camp={k} />; }",
    "function P(k: 'x' | 'y') { k++; return <input data-camp={k} />; }",
  ]) assert.equal(camp(t), null, t);
  // Legările de afara funcției nu contează: parametrul o ascunde.
  assert.deepEqual(camp("let k = 'z'; k = 'w';\nfunction P(k: 'x' | 'y') { return <input data-camp={k} />; }"), ['x', 'y']);
  // Atributul în afara funcției care leagă: numele e altul (global), necunoscut.
  assert.equal(camp("function P(k: 'x' | 'y') { return 1; }\nconst e = <input data-camp={k} />;"), null);
  // O listă de modul: o proprietate scrisă, `eval` sau `arguments` undeva o fac necunoscută.
  assert.deepEqual(camp("const FEL = ['a', 'b'];\n{FEL.map((v) => <input data-camp={v} />)}"), ['a', 'b']);
  assert.equal(camp("const FEL = ['a', 'b'];\nFEL[0] = 'z';\n{FEL.map((v) => <input data-camp={v} />)}"), null);
  assert.equal(camp("const FEL = ['a', 'b'];\nFEL.length = 0;\n{FEL.map((v) => <input data-camp={v} />)}"), null);
  assert.equal(camp("const FEL = ['a', 'b'];\nfunction g() { const FEL = ['z']; }\n{FEL.map((v) => <input data-camp={v} />)}"), null);
  assert.equal(camp("const FEL = ['a', 'b'];\neval('');\n{FEL.map((v) => <input data-camp={v} />)}"), null);
  assert.equal(camp("function f() { return arguments; }\nfunction P(k: 'x' | 'y') { return <input data-camp={k} />; }"), null);
  // Un `enum` face tot fișierul necunoscut.
  assert.equal(camp("enum E { A }\nfunction P(k: 'x' | 'y') { return <input data-camp={k} />; }"), null);
});

test('felia 10.9↑f: fișierele rescrise își au numele în catalog, fără excepție rămasă (catalogul doar crește)', () => {
  const asteptate: Record<string, readonly string[]> = {
    'src/app/DialogAsezare.tsx': ['camp.aseaza-marginex', 'camp.aseaza-marginey', 'camp.aseaza-distantax', 'camp.aseaza-distantay'],
    'src/app/EstompareRelief.tsx': ['ax', 'ay', 'bx', 'by', 'cx', 'cy', 'plina', 'raza'].map((k) => `camp.relief-est-${k}`),
    'src/app/FereastraModel.tsx': ['camp.model-unitate-mm', 'camp.model-unitate-inch', 'camp.model-fata-sus', 'camp.model-fata-dreapta'],
    'src/app/FereastraVectori3D.tsx': ['camp.vectori3d-fel-trepte', 'camp.vectori3d-fel-umbra', 'camp.vectori3d-fel-sectiune', 'camp.vectori3d-unitate-cm', 'camp.vectori3d-fata-spate'],
    'src/app/PanouConversie.tsx': ['conversie.toleranta-arce', 'conversie.toleranta-netezire', 'conversie.pastreaza', 'conversie.toleranta-anvelopa', 'conversie.diametru'],
    'src/app/PanouriTaiere.tsx': ['taiere.panouri-latime', 'taiere.panouri-inaltime', 'taiere.panouri-coloane', 'taiere.panouri-randuri'],
    'src/app/Raportari.tsx': ['camp.raport-fel-problema', 'camp.raport-fel-idee', 'camp.raport-fel-intrebare'],
  };
  // Atributul de nume al fiecărui fișier (felia 10.9↑f-2): Conversia și panourile tăierii nu-și numesc câmpurile cu `data-camp`.
  const atribut: Record<string, string> = { 'src/app/PanouConversie.tsx': 'data-conversie', 'src/app/PanouriTaiere.tsx': 'data-taiere' };
  for (const [fisier, nume] of Object.entries(asteptate)) {
    for (const n of nume) assert.ok(CATALOG_CONTROALE.has(n), `${fisier}: lipsește ${n}`);
    const a = atribut[fisier] ?? 'data-camp';
    // Raportari își păstrează doar excepțiile lui `data-testid` și `aria-labelledby`, nu și ale atributului de nume.
    assert.ok(!EXCEPTII.some((e) => e[0] === fisier && e[1] === a), `${fisier}: a rămas o excepție pe ${a}`);
  }
});
