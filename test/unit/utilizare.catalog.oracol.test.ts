// Oracolul cititorului de valori al catalogului (ADR 0262, felia 10.9↑e-4): fragmente executate de fapt, cu un JSX care
// adună valorile lui `data-camp`. Pe fiecare apariție, cititorul dă fie „necunoscut”, fie exact mulțimea de la rulare
// (pentru valorile venite din tipul unui parametru: o mulțime care o cuprinde). Prinde clasa de greșeli, nu cazul.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judeca, laCititor, laRulare } from './ajutor-catalog-oracol.ts';

/** Fragmente scrise de mână: scenele celor patru recenzii și cazurile citite. */
const SCENE: readonly string[] = [
  // 10.9↑e
  "{(['a', 'b'] as const).map((k) => <option key={k} />)}\nconst c = (k: string) => <input data-camp={k} />;\nc('x');",
  "{(['a', 'b'] as const).map((k) => <option key={k} />)}\nfunction c(k) { return <input data-camp={k} />; }\nc('x');",
  "{(['a', 'b'] as const).map((k) => <option key={k} />)}\nconst c = ({ k }) => <input data-camp={k} />;\nc({ k: 'x' });",
  "{(['a', 'b'] as const).map((k) => <option key={k} />)}\nconst c = k => <input data-camp={k} />;\nc('x');",
  "{(['a', 'b'] as const).map((k) => <option key={k} />)}\nclass C { c(k) { return <input data-camp={k} />; } }\nnew C().c('x');",
  "{(['a', 'b'] as const).map((k) => <option key={k} />)}\n{lista.forEach((k) => <input data-camp={k} />)}",
  "{(['a', 'b'] as const).map((k) => <option key={k} />)}\nconst c = (k: 'a' | 'b' | string) => <input data-camp={k} />;\nc('x');",
  // 10.9↑e-2
  "function P({ k }) { return <>{(['a', 'b'] as const).map((k) => <option key={k} />)}<input data-camp={k} /></>; }\nP({ k: 'x' });",
  "function P() { const k = f(); return <>{(['a', 'b'] as const).map((k) => <option key={k} />)}<input data-camp={k} /></>; }\nP();",
  "const BAZA = ['x'];\n{BAZA.concat(['extra']).map((v) => <input data-camp={v} />)}",
  "{cuPrefix(['a', 'b']).map((v) => <input data-camp={v} />)}",
  "const FELURI = ['a', 'b'].map((q) => `p-${q}`);\n{FELURI.map((v) => <input data-camp={v} />)}",
  // 10.9↑e-3
  "{(['a', 'b'] as const).map((k) => <Lista rand={{ face(k: string) { return <input data-camp={k} />; } }} />)}",
  "{(['a', 'b'] as const).map((k) => { const o = { face(k) { return <input data-camp={k} />; } }; return o.face('x'); })}",
  "{(['a', 'b'] as const).map((k) => { const o = { set face(k) { <input data-camp={k} />; } }; o.face = 'x'; })}",
  "{(['a', 'b'] as const).map((k) => { k = `p-${k}`; return <input data-camp={k} />; })}",
  "const FEL = ['a'];\nFEL.push('b');\n{FEL.map((v) => <input data-camp={v} />)}",
  // 10.9↑e-5: al treilea parametru al funcției date unei metode, scris pe loc sau prin nume.
  "const FEL = ['a', 'b'];\nFEL.forEach((k, i, arr) => { if (i === 0) arr.push('c'); });\n{FEL.map((v) => <input data-camp={v} />)}",
  "const FEL = ['a', 'b'];\nFEL.forEach(strica);\n{FEL.map((v) => <input data-camp={v} />)}",
  "const FEL = ['a', 'b'];\nFEL.forEach(function (k, i) { if (i === 0) arguments[2].push('c'); });\n{FEL.map((v) => <input data-camp={v} />)}",
  "const FEL = ['a', 'b'];\nFEL.reduce((s, v, i, arr) => { if (i === 0) arr.push('c'); return s; }, 0);\n{FEL.map((v) => <input data-camp={v} />)}",
  "const FEL = ['a', 'b'];\nFEL.filter((v, ...r) => { if (r[0] === 0) r[1].push('c'); return true; });\n{FEL.map((v) => <input data-camp={v} />)}",
  // 10.9↑e-6: aceleași funcții pe o listă scrisă pe loc și cu `as const` (receptorul dă valorile parametrului).
  "{['a', 'b'].map((k, i, arr) => { if (i === 0) arr[1] = 'z'; return <input data-camp={k} />; })}",
  "{(['a', 'b'] as const).map((k, i, arr) => { if (i === 0) (arr as string[])[1] = 'z'; return <input data-camp={k} />; })}",
  "{['a', 'b'].map(function (k) { if (arguments[1] === 0) arguments[2][1] = 'z'; return <input data-camp={k} />; })}",
  "{(['a', 'b'] as const).map((k, ...r) => { if (r[0] === 0) r[1][1] = 'z'; return <input data-camp={k} />; })}",
  // 10.9↑e-8: `var` dintr-un bloc static de clasă; un `enum` cu un inițializator care schimbă lista.
  "const FEL = ['a'] as const;\nclass C { static { var FEL = ['z']; FEL.map((v) => <input data-camp={v} />); } }",
  "const FEL = ['a'] as const;\nclass C { static { { var FEL = ['z']; } FEL.map((v) => <input data-camp={v} />); } }",
  "const FEL = ['a', 'b'];\nenum E { N = FEL.push('c') }\n{FEL.map((v) => <input data-camp={v} />)}",
  // 10.9↑e-9 (recenzia lui e-7): o legare dinăuntrul lui `switch`, valoarea implicită care vede `var` din corp, metodele
  // `flatMap` / `reduceRight` și funcția între paranteze, toate cu tipul din șiruri pe parametru.
  "function c(k: 'x' | 'y') { switch (k) { case 'x': { let k = 'z'; return <input data-camp={k} />; } } }\nc('x');",
  "const FEL = ['a', 'b'];\nfunction c(g = () => FEL.map((v) => <input data-camp={v} />)) { var FEL = ['z']; return g(); }\nc();",
  "{['a', 'b'].flatMap((k: 'a' | 'b', i, arr) => { if (i === 0) (arr as string[])[1] = 'z'; return <input data-camp={k} />; })}",
  "{['a', 'b'].reduceRight((s, k: 'a' | 'b', i, arr) => { if (i === 1) (arr as string[])[0] = 'z'; return <input data-camp={k} />; }, 0)}",
  "{['a', 'b'].map(((k: 'a' | 'b', i, arr) => { if (i === 0) (arr as string[])[1] = 'z'; return <input data-camp={k} />; }))}",
  "{['a', 'b'].map((k) => { const f = (k = 'z') => <input data-camp={k} />; return f(); })}",
  "{['a', 'b'].map((k) => { const [k = 'z'] = []; return <input data-camp={k} />; })}",
  "{['a', 'b'].findLast((k: 'a' | 'b', i, arr) => { if (i === 1) (arr as string[])[0] = 'z'; <input data-camp={k} />; return false; })}",
  // Citite, exact.
  "{(['a', 'b'] as const).map((k) => <input data-camp={k} />)}",
  "const FEL = ['a'] as const;\nclass C { static { FEL.map((v) => <input data-camp={v} />); } }",
  "const FEL = ['a', 'b'] as const;\n{FEL.map((v) => <input data-camp={`f-${v}`} />)}",
  "{(['p', 'q'] as const).map((r) => <input data-camp={`a-${r}-${x ? 'm' : 'n'}`} />)}",
  "{(['a', 'b'] as const).map((k) => { k2: for (;;) { break k2; } return <input data-camp={x ? k : 'z'} />; })}",
  "const FEL = ['a', 'b'] as const;\nconst esteFel = (q) => (FEL as readonly unknown[]).includes(q);\nesteFel('a');\n{FEL.map((v) => <input data-camp={v} />)}",
];

/** Fragmente cu valori din tipul unui parametru: cititorul cuprinde apelurile, nu e nevoie să fie egal cu ele. */
const TIPURI: readonly string[] = [
  "const c = (k: 'x' | 'y') => <input data-camp={k} />;\nc('x');",
  "const c = (n: number, k: 'x' | 'y' = 'x') => <input data-camp={`c-${k}`} />;\nc(1); c(2, 'y');",
  // 10.9↑e-5: parametrul care poate lipsi la apel (opțional, cu valoare implicită, rest).
  "const c = (k?: 'x' | 'y') => <input data-camp={`c-${k}`} />;\nc();",
  "function c(k?: 'x' | 'y') { return <input data-camp={k} />; }\nc();",
  "const c = (k: 'x' | 'y' = (f() as 'x')) => <input data-camp={`c-${k}`} />;\nc();",
  "const c = { m(k?: 'x' | 'y') { return <input data-camp={`m-${k}`} />; } };\nc.m();",
  // 10.9↑e-9: valoarea implicită care vede parametrul, cu un `var` cu același nume în corp.
  "function c(k: 'x' | 'y', g = () => <input data-camp={k} />) { var k = 'z'; return g(); }\nc('x');",
  // 10.9↑e-10: funcția scrisă pe loc într-un atribut JSX sau dată unui apel e chemată cu altceva decât tipul ei.
  "const e = <i onClick={(k: 'x' | 'y') => <input data-camp={k} />} />;",
  "f((k: 'x' | 'y') => <input data-camp={k} />);",
];

/** Generatorul determinist (mulberry32). */
function aleator(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bucățile variantelor din sămânță. `#` e locul atributului (`<input data-camp={E} />`), `E` expresia lui. */
const UMBRE: readonly string[] = [
  'function g(k) { return #; } g("u");', 'const g = function (k) { return #; }; g("u");', 'const g = (k) => #; g("u");',
  'const g = k => #; g("u");', 'const q = { m(k) { return #; } }; q.m("u");', 'const q = { set m(k) { #; } }; q.m = "u";',
  'const q = { get m() { const k = "u"; return #; } }; q.m;', 'class C { m(k) { return #; } } new C().m("u");',
  'class C { #m(k) { return #; } t() { return this.#m("u"); } } new C().t();', 'class C { constructor(k) { #; } } new C("u");',
  'try { throw "u"; } catch (k) { #; }', 'try { throw { k: "u" }; } catch ({ k }) { #; }', 'for (const k of w) { #; }',
  'for (const k in o) { #; }', 'for (let k = 0; k < 1; k++) { #; }', '{ const k = "u"; #; }', '{ let [k] = w; #; }',
  'switch (1) { case 1: const k = "u"; #; }', 'if (true) { var k = "u"; } #;', 'const [k] = w; #;', 'const { k } = o; #;',
];
const ATINGERI: readonly string[] = [
  'k = `p-${k}`; #;', 'k += "x"; #;', '({ k } = o); #;', '[k] = w; #;', 'for (k of w) {} #;', 'const g = () => { k = "z"; }; g(); #;',
];
// `@` primește indicele bucății, ca două bucăți la fel să nu declare același nume.
const NEUTRE: readonly string[] = ['const z@ = 1;', 'e@: for (;;) { break e@; }', 'f(k);', 'x && f();', 'const n@ = () => k;'];
const ATINGERI_LISTA: readonly string[] = [
  "FEL.push('c');", "(FEL as string[]).push('c');", "FEL[0] = 'c';", 'FEL.length = 1;', 'FEL.sort();', 'const g2 = FEL; g2.push("c");',
  'const q2 = { FEL }; q2.FEL.push("c");', 'FEL.splice(0, 1);', 'FEL.reverse();',
  // 10.9↑e-5: al treilea parametru, pe loc sau prin nume.
  'FEL.forEach((v, j, arr) => { if (j === 0) arr.push("c"); });', 'FEL.forEach(strica);', 'FEL.some((v, ...r) => { r[1].push("c"); return true; });',
];
const NEUTRE_LISTA: readonly string[] = ['FEL.includes(x);', 'FEL.length;', 'FEL.join(",");', 'FEL.forEach((v, j) => f(v, j));', 'FEL.reduce((s, v, j) => s + j, 0);'];
const EXPRESII: readonly string[] = ['k', '`p-${k}`', "x ? k : 'z'", "`${x ? 'm' : 'n'}-${k}`"];

function varianta(r: () => number): string {
  const alege = <T,>(l: readonly T[]): T => l[Math.floor(r() * l.length)]!;
  const valori = Array.from({ length: 1 + Math.floor(r() * 3) }, (_, i) => `v${i}${Math.floor(r() * 9)}`);
  const sursa = alege(['scrisa', 'const', 'modul'] as const);
  const expresie = alege(EXPRESII);
  const atribut = `<input data-camp={${expresie}} />`;
  const neutre = Array.from({ length: Math.floor(r() * 3) }, (_, i) => alege(NEUTRE).replaceAll('@', String(i))).join(' ');
  const fel = r();
  const corp = fel < 0.35 ? alege(UMBRE) : fel < 0.55 ? alege(ATINGERI) : 'return #;';
  // Felul funcției date lui `.map` (10.9↑e-6): admisă (o săgeată cu 1–2 parametri) sau una care schimbă lista prin al
  // treilea parametru, prin `arguments` sau prin rest. Una care o schimbă cere cel puțin două elemente, ca schimbarea să
  // se vadă la rulare.
  const corpCallback = `${neutre} ${corp.replaceAll('#', atribut)}`;
  // Jumătate admise, ca cititorul să aibă destule cazuri de citit.
  const felCallback = r() < 0.5 ? alege(['unu', 'doi'] as const) : alege(['arr', 'arguments', 'rest'] as const);
  if (felCallback !== 'unu' && felCallback !== 'doi' && valori.length < 2) valori.push('v9');
  const ultim = valori.length - 1;
  const callback = {
    unu: `(k) => { ${corpCallback} }`,
    doi: `(k, j) => { ${corpCallback} }`,
    arr: `(k, j, arr) => { if (j === 0) (arr as string[])[${ultim}] = 'z'; ${corpCallback} }`,
    arguments: `function (k) { if (arguments[1] === 0) arguments[2][${ultim}] = 'z'; ${corpCallback} }`,
    rest: `(k, ...r) => { if (r[0] === 0) r[1][${ultim}] = 'z'; ${corpCallback} }`,
  }[felCallback];
  const lista = `[${valori.map((v) => `'${v}'`).join(', ')}]`;
  if (sursa === 'modul') {
    const atingere = r() < 0.4 ? alege(ATINGERI_LISTA) : alege(NEUTRE_LISTA);
    return `const FEL = ${lista} as const;\n${atingere}\n{FEL.map(${callback})}`;
  }
  return `{${sursa === 'const' ? `(${lista} as const)` : lista}.map(${callback})}`;
}

/**
 * Variantele cu tipul din șiruri pe parametru (10.9↑e-9): felul funcției (numită sau scrisă pe loc ca argument) și ce
 * se întâmplă cu numele în ea (nimic, o legare cu același nume oriunde, o scriere). O funcție numită e chemată cu o
 * valoare din tip sau din afara lui (`as never`); una scrisă pe loc ca argument e chemată de cel care o primește: de
 * `forEach` / `map` cu elementele, de `f` din mediu cu `'f-arg'`, de elementul JSX (`onClick`) cu `'atr'`, deci
 * primește valori din afara tipului, iar cititorul trebuie să tacă (felia 10.9↑e-10). Fiecare șablon folosește doar
 * nume din mediu, ca fragmentul să ruleze până la comparație (felia 10.9↑e-11: `f2`, nedefinit, îl oprea cu o eroare).
 */
const FUNCTII_TIP: readonly string[] = [
  'function c(k: T) { # } c(V);', 'const c = (k: T) => { # }; c(V);', 'const c = function (k: T) { # }; c(V);',
  'class C { m(k: T) { # } } new C().m(V);', 'const q = { m(k: T) { # } }; q.m(V);',
  '[V].forEach((k: T) => { # });', 'w.map((k: T, j) => { # });', 'f((k: T) => { # });', 'const e = <i onClick={(k: T) => { # }} />;',
];
const IN_FUNCTIE_TIP: readonly string[] = [
  '', 'switch (k) { default: { let k = "z"; } }', 'try {} catch (k) {}', 'for (const k of w) {}', '{ var k = "z"; }',
  'const g = (k) => k;', 'function k() {}', 'k = "z";', '(() => { k = "z"; })();', '[k] = w;', 'const { k: k2 } = o;',
];

function variantaTip(r: () => number): string {
  const alege = <T,>(l: readonly T[]): T => l[Math.floor(r() * l.length)]!;
  const tip = Array.from({ length: 1 + Math.floor(r() * 3) }, (_, i) => `'t${i}'`);
  const expresie = alege(EXPRESII);
  const atribut = `<input data-camp={${expresie}} />`;
  // Jumătate fără nimic în funcție, ca cititorul să aibă destule cazuri de citit.
  const inainte = r() < 0.5 ? '' : alege(IN_FUNCTIE_TIP);
  const dupa = r() < 0.3 ? alege(IN_FUNCTIE_TIP) : '';
  // Uneori valoarea de la apel e din tip, alteori din afara lui (ce ar da o funcție primită de oriunde).
  const v = r() < 0.5 ? tip[0]! : "('u' as never)";
  const corp = `${inainte} const rez = ${atribut}; ${dupa} return rez;`;
  return alege(FUNCTII_TIP).replace('T', tip.join(' | ')).replaceAll('V', v).replace('#', corp);
}

test('oracolul: fragmentele scrise de mână, fiecare apariție necunoscută sau exact ca la rulare', () => {
  for (const s of SCENE) assert.deepEqual(judeca(s), [], s);
  for (const s of TIPURI) assert.deepEqual(judeca(s, false), [], s);
  // O apariție citită care n-a rulat e o greșeală și fără `exact` (felia 10.9↑e-11): oracolul nu trece gol.
  assert.equal(judeca("const c = (k: 'x' | 'y') => <input data-camp={k} />;", false).length, 1);
  // Oracolul nu trece gol: cazurile citite chiar rulează și au valori.
  const citita = "{(['a', 'b'] as const).map((k) => <input data-camp={k} />)}";
  assert.ok(SCENE.includes(citita));
  assert.deepEqual([...(laRulare(citita)?.[0] ?? [])].sort(), ['a', 'b']);
  assert.deepEqual(laCititor(citita), [['a', 'b']]);
});

test('oracolul: 400 de variante din sămânță (umbre, atingeri, liste de modul atinse sau nu)', () => {
  const r = aleator(1_009_062);
  let citite = 0;
  let necunoscute = 0;
  for (let k = 0; k < 400; k++) {
    const v = varianta(r);
    assert.deepEqual(judeca(v), [], v);
    if (laCititor(v).every((c) => c !== null)) citite++; else necunoscute++;
  }
  // Corpusul are de ambele: o regulă care dă mereu „necunoscut” ar trece gol.
  assert.ok(citite >= 80, `citite ${citite}`);
  assert.ok(necunoscute >= 150, `necunoscute ${necunoscute}`);
});

test('oracolul: 400 de variante cu tipul din șiruri pe parametru (funcții numite sau scrise pe loc, legări, scrieri)', () => {
  const r = aleator(2_212_022);
  let citite = 0;
  let necunoscute = 0;
  for (let k = 0; k < 400; k++) {
    const v = variantaTip(r);
    // O funcție numită chemată cu o valoare din afara tipului: tipul minte, deci cititorul poate să nu cuprindă rularea.
    const minte = v.includes('as never') && !/^\[|^w\.|^f\(|^const e/.test(v);
    if (!minte) assert.deepEqual(judeca(v, false), [], v);
    if (laCititor(v).every((c) => c !== null)) citite++; else necunoscute++;
  }
  assert.ok(citite >= 40, `citite ${citite}`);
  assert.ok(necunoscute >= 150, `necunoscute ${necunoscute}`);
});

// Felia 10.9↑f: formele în care s-au rescris fișierele, ca să le citească regula de azi. Fiecare fragment are forma unui
// fișier atins, cu atributul lui de nume (funcția de modul cu tipul din șiruri, chemată din `.map`; `camp` ca funcție
// săgeată numită), chemat cu fiecare valoare a tipului, iar oracolul cere exact valorile de la rulare (felia 10.9↑f-2).
const RESCRISE_10_9F: readonly (readonly [string, string])[] = [
  // FereastraModel, FereastraVectori3D, Raportari: butonul radio, funcție de modul.
  ['data-camp', "function radioFata(f: 'sus' | 'jos', ales: boolean, alege: () => void): ReactElement {\n  return <label key={f}><input type=\"radio\" checked={ales} data-camp={`model-fata-${f}`} onChange={alege} /></label>;\n}\nconst FETE = ['sus', 'jos'] as const;\n{FETE.map((f) => radioFata(f, false, () => {}))}"],
  ['data-camp', "function radioFel(f: 'problema' | 'idee' | 'intrebare', ales: boolean, alege: () => void): ReactElement {\n  return <label><input type=\"radio\" value={f} data-camp={`raport-fel-${f}`} onChange={alege} /></label>;\n}\nconst FELURI = ['problema', 'idee', 'intrebare'] as const;\n{FELURI.map((f) => radioFel(f, f === 'idee', () => {}))}"],
  // DialogAsezare, EstompareRelief: `camp` ca funcție săgeată numită, chemată cu fiecare cheie.
  ['data-camp', "const camp = (c: 'margineX' | 'margineY', eticheta: string, dezactivat = false): ReactNode => <input data-camp={`aseaza-${c}`} />;\ncamp('margineX', 'X'); camp('margineY', 'Y', true);"],
  // PanouConversie: săgeata numită, cu cheia al treilea parametru, pe `data-conversie`.
  ['data-conversie', "const camp = (valoare: string, set: (v: string) => void, cheie: 'latime' | 'inaltime', eticheta: string, laFocus?: () => void): ReactElement => (\n  <input value={valoare} data-conversie={cheie} aria-label={eticheta} onFocus={laFocus} onChange={(e) => { set(e.target.value); }} />\n);\ncamp('1', () => {}, 'latime', 'L'); camp('2', () => {}, 'inaltime', 'I', () => {});"],
  // PanouriTaiere: săgeata numită, cu cheia al doilea parametru, pe `data-taiere`.
  ['data-taiere', "const camp = (valoare: string, cheie: 'panouri-latime' | 'panouri-coloane', eticheta: string, scrie: (v: string) => void, f: 'marime' | 'numar'): ReactElement => (\n  <input value={valoare} data-taiere={cheie} aria-label={eticheta} onChange={(e) => { scrie(e.target.value); }} />\n);\ncamp('1', 'panouri-latime', 'L', () => {}, 'marime'); camp('2', 'panouri-coloane', 'C', () => {}, 'numar');"],
];

test('oracolul: formele rescrise în felia 10.9↑f se citesc și dau exact valorile de la rulare', () => {
  for (const [atribut, s] of RESCRISE_10_9F) {
    assert.ok(laCititor(s, atribut).every((c) => c !== null), `necitit: ${s}`);
    assert.deepEqual(judeca(s, true, atribut), [], s);
  }
  // Oracolul pe alt atribut nu trece gol: o funcție numită care nu rulează e o greșeală și acolo.
  assert.equal(judeca("const c = (k: 'x' | 'y') => <input data-taiere={k} />;", true, 'data-taiere').length, 1);
});
