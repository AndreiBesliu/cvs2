import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PY } from './ajutor-python.ts';

/**
 * Poarta otrăvurilor fără țintă (felia 3.Br, `docs/otravuri.md`): o otravă e VOID când ancora ei (`vechi`) nu mai apare exact o
 * dată în fișier. Pe 23.12 erau 978, din 250 de liste, rămase în urma codului mutat sau rescris; nimic nu le număra.
 * Poarta cere ca fiecare otravă VOID să fie în `test/otravuri/void-cunoscute.txt`, iar fiecare rând de acolo să fie încă
 * VOID: o otravă nou stricată oprește proba, una reparată își cere scoaterea din listă, deci lista doar se micșorează.
 */

const RAD = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SCRIPT = join(RAD, 'scripts', 'otravuri-poarta.py');

/** Rândurile din `void-cunoscute.txt` al arborelui: plafonul implicit al probelor (poarta îl cere egal). */
function randuri(cwd: string): number {
  const f = join(cwd, 'test', 'otravuri', 'void-cunoscute.txt');
  if (!existsSync(f)) return 0;
  return readFileSync(f, 'utf8').split('\n').filter((l) => l.split('#')[0]!.trim()).length;
}

function ruleaza(cwd: string, ...arg: string[]) {
  const plafon = arg.includes('--plafon') ? [] : ['--plafon', String(randuri(cwd))];
  const r = spawnSync(PY, ['-B', '-X', 'utf8', SCRIPT, ...arg, ...plafon], { cwd, encoding: 'utf8' });
  return { cod: r.status, iesire: `${r.stdout}${r.stderr}` };
}

/** Un arbore mic: fișierele date și listele lor de otrăvuri. */
function arbore(fisiere: Record<string, string>): string {
  const d = mkdtempSync(join(tmpdir(), 'poarta-otravuri-'));
  mkdirSync(join(d, 'test', 'otravuri'), { recursive: true });
  for (const [cale, text] of Object.entries(fisiere)) {
    mkdirSync(dirname(join(d, cale)), { recursive: true });
    writeFileSync(join(d, cale), text);
  }
  return d;
}

/**
 * Mediul pentru un `node --test` pornit din probă: fără `NODE_TEST_CONTEXT`, pe care Node îl dă copiilor unui test. Cu el,
 * `node --test` se crede copilul unui alt test, raportează altfel și iese cu 0 și când un test cade (măsurat aici, pe 23.12).
 */
function mediu(extra: Record<string, string>): NodeJS.ProcessEnv {
  const e: NodeJS.ProcessEnv = { ...process.env, ...extra };
  delete e['NODE_TEST_CONTEXT'];
  return e;
}

const lista = (otravuri: string) => `SETURI = {'u': ['test/unit/x.test.ts']}\nO = [\n${otravuri}]\n`;
const otrava = (id: string, fis: string, vechi: string) =>
  `    dict(id=${JSON.stringify(id)}, fis=${JSON.stringify(fis)}, vechi=${JSON.stringify(vechi)}, nou='/*o*/', set='u', ce='x'),\n`;

function cu<T>(fisiere: Record<string, string>, f: (d: string) => T): T {
  const d = arbore(fisiere);
  try {
    return f(d);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}

test('o otravă cu ancora o dată trece; nimic de spus', () => {
  cu({ 'src/a.ts': 'const a = 1;\n', 'test/otravuri/l.py': lista(otrava('A1', 'src/a.ts', 'a = 1')) }, (d) => {
    const r = ruleaza(d);
    assert.equal(r.cod, 0, r.iesire);
    assert.match(r.iesire, /1 otrăvuri în 1 liste/);
    assert.match(r.iesire, /0 VOID/);
  });
});

test('o otravă cu ancora dispărută, necunoscută, oprește poarta și se numește', () => {
  cu({ 'src/a.ts': 'const b = 1;\n', 'test/otravuri/l.py': lista(otrava('A1', 'src/a.ts', 'a = 1')) }, (d) => {
    const r = ruleaza(d);
    assert.equal(r.cod, 1, r.iesire);
    assert.match(r.iesire, /VOID NOU\ttest\/otravuri\/l\.py\tA1\tsrc\/a\.ts\tvechi apare de 0 ori/);
  });
});

test('aceeași otravă, trecută în void-cunoscute.txt, lasă poarta să treacă', () => {
  const f = {
    'src/a.ts': 'const b = 1;\n',
    'test/otravuri/l.py': lista(otrava('A1', 'src/a.ts', 'a = 1')),
    'test/otravuri/void-cunoscute.txt': '# lista\tid\n\ntest/otravuri/l.py\tA1\n',
  };
  cu(f, (d) => {
    const r = ruleaza(d);
    assert.equal(r.cod, 0, r.iesire);
    assert.match(r.iesire, /1 VOID cunoscute/);
  });
});

test('un rând din void-cunoscute.txt a cărui otravă nu mai e VOID oprește poarta: lista doar scade', () => {
  const f = {
    'src/a.ts': 'const a = 1;\n',
    'test/otravuri/l.py': lista(otrava('A1', 'src/a.ts', 'a = 1')),
    'test/otravuri/void-cunoscute.txt': 'test/otravuri/l.py\tA1\n',
  };
  cu(f, (d) => {
    const r = ruleaza(d);
    assert.equal(r.cod, 1, r.iesire);
    assert.match(r.iesire, /NU MAI E VOID\ttest\/otravuri\/l\.py\tA1/);
  });
});

test('un rând pentru o otravă sau o listă care nu mai există oprește poarta', () => {
  const f = {
    'src/a.ts': 'const a = 1;\n',
    'test/otravuri/l.py': lista(otrava('A1', 'src/a.ts', 'a = 1')),
    'test/otravuri/void-cunoscute.txt': 'test/otravuri/l.py\tA9\ntest/otravuri/disparuta.py\tB1\n',
  };
  cu(f, (d) => {
    const r = ruleaza(d);
    assert.equal(r.cod, 1, r.iesire);
    assert.match(r.iesire, /NU MAI E VOID\ttest\/otravuri\/l\.py\tA9/);
    assert.match(r.iesire, /NU MAI E VOID\ttest\/otravuri\/disparuta\.py\tB1/);
  });
});

test('ancora de două ori și fișierul lipsă sunt VOID', () => {
  const f = {
    'src/a.ts': 'a = 1; a = 1;\n',
    'test/otravuri/l.py': lista(otrava('A1', 'src/a.ts', 'a = 1') + otrava('A2', 'src/lipsa.ts', 'x')),
  };
  cu(f, (d) => {
    const r = ruleaza(d);
    assert.equal(r.cod, 1, r.iesire);
    assert.match(r.iesire, /VOID NOU\ttest\/otravuri\/l\.py\tA1\tsrc\/a\.ts\tvechi apare de 2 ori/);
    assert.match(r.iesire, /VOID NOU\ttest\/otravuri\/l\.py\tA2\tsrc\/lipsa\.ts\tfișierul lipsește/);
  });
});

test('ancora cu \\n se potrivește și pe un fișier cu CRLF, ca în unealta otrăvurilor', () => {
  cu({ 'src/a.ts': 'const a = 1;\r\nconst b = 2;\r\n', 'test/otravuri/l.py': lista(otrava('A1', 'src/a.ts', '1;\nconst b')) }, (d) => {
    const r = ruleaza(d);
    assert.equal(r.cod, 0, r.iesire);
  });
});

test('o listă care nu se poate citi oprește poarta și se numește', () => {
  const f = {
    'src/a.ts': 'const a = 1;\n',
    'test/otravuri/l.py': lista(otrava('A1', 'src/a.ts', 'a = 1')),
    'test/otravuri/stricata.py': 'O = [ dict(id="X"\n',
    'test/otravuri/dubla.py': lista(otrava('D', 'src/a.ts', 'a = 1') + otrava('D', 'src/a.ts', 'const')),
  };
  cu(f, (d) => {
    const r = ruleaza(d);
    assert.equal(r.cod, 1, r.iesire);
    assert.match(r.iesire, /NU SE CITEȘTE\ttest\/otravuri\/stricata\.py/);
    assert.match(r.iesire, /NU SE CITEȘTE\ttest\/otravuri\/dubla\.py/);
  });
});

test('lista cunoscutelor are exact plafonul: peste, a crescut; sub, plafonul trebuie coborât odată cu reparația', () => {
  const f = {
    'src/a.ts': 'const b = 1;\n',
    'test/otravuri/l.py': lista(otrava('A1', 'src/a.ts', 'a = 1') + otrava('A2', 'src/a.ts', 'c = 2')),
    'test/otravuri/void-cunoscute.txt': 'test/otravuri/l.py\tA1\ntest/otravuri/l.py\tA2\n',
  };
  cu(f, (d) => {
    assert.equal(ruleaza(d, '--plafon', '2').cod, 0);
    const r = ruleaza(d, '--plafon', '1');
    assert.equal(r.cod, 1, r.iesire);
    assert.match(r.iesire, /LISTA A CRESCUT\t2 rânduri, plafonul 1/);
    const s = ruleaza(d, '--plafon', '3');
    assert.equal(s.cod, 1, s.iesire);
    assert.match(s.iesire, /PLAFONUL E PREA SUS\t2 rânduri, plafonul 3/);
  });
});

test('unealta otrăvurilor spune testelor ce otravă e aplicată (OTRAVURI_APLICATA)', () => {
  const git = (d: string, ...a: string[]) => {
    const r = spawnSync('git', ['-c', 'user.email=p@p', '-c', 'user.name=p', ...a], { cwd: d, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  };
  const f = {
    'src/a.ts': 'const a = 1;\n',
    'test/otravuri/l.py': lista(otrava('A1', 'src/a.ts', 'a = 1')),
    'test/unit/x.test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\n"
      + "test('otrava e spusă', () => assert.equal(process.env.OTRAVURI_APLICATA, 'A1'));\n",
  };
  cu(f, (d) => {
    git(d, 'init', '-q');
    git(d, 'add', '.');
    git(d, 'commit', '-q', '-m', 'x');
    const r = spawnSync(PY, ['-B', '-X', 'utf8', join(RAD, 'scripts', 'otravuri.py'), 'test/otravuri/l.py', 'tinte', 'test/unit/x.test.mjs', 'A1'],
      { cwd: d, encoding: 'utf8', env: mediu({ PYTHONIOENCODING: 'utf-8', OTRAVURI_APLICATA: '' }) });
    // Testul trece doar cu variabila pusă: verdictul „SCĂPATĂ” e dovada că a primit-o.
    assert.match(`${r.stdout}${r.stderr}`, /tinte\tA1\tsrc\/a\.ts\tSCĂPATĂ/);
  });
});

test('proba porții pe repo se sare cât o otravă e aplicată: altfel orice otravă ar ieși „prinsă” de ea', () => {
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', join(RAD, 'test', 'unit', 'otravuri.poarta.repo.test.ts')],
    { cwd: RAD, encoding: 'utf8', env: mediu({ OTRAVURI_APLICATA: 'X01' }) });
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /# skipped 1/);
  assert.match(r.stdout, /# pass 0/);
});

test('unealta rulează otrăvurile alese după id, fiecare pe setul ei, în ordinea dată (comanda „id”, felia 3.Bs)', () => {
  const git = (d: string, ...a: string[]) => {
    const r = spawnSync('git', ['-c', 'user.email=p@p', '-c', 'user.name=p', ...a], { cwd: d, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  };
  const proba = (fis: string, ancora: string) => "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\n"
    + `import { readFileSync } from 'node:fs';\ntest('ancora', () => assert.ok(readFileSync('${fis}', 'utf8').includes('${ancora}')));\n`;
  const f = {
    'src/a.ts': 'const a = 1;\n',
    'src/b.ts': 'const b = 1;\n',
    'test/otravuri/l.py': "SETURI = {'u': ['test/unit/u.test.mjs'], 'v': ['test/unit/v.test.mjs']}\nO = [\n"
      + "    dict(id='A1', fis='src/a.ts', vechi='a = 1', nou='a = 2', set='u', ce='x'),\n"
      + "    dict(id='B1', fis='src/b.ts', vechi='b = 1', nou='b = 2', set='v', ce='x'),\n"
      + "    dict(id='C1', fis='src/a.ts', vechi='const', nou='let', set='u', ce='x'),\n]\n",
    // Fiecare set prinde doar otrava fișierului lui: pe setul greșit, otrava ar ieși „SCĂPATĂ”.
    'test/unit/u.test.mjs': proba('src/a.ts', 'a = 1'),
    'test/unit/v.test.mjs': proba('src/b.ts', 'b = 1'),
  };
  cu(f, (d) => {
    git(d, 'init', '-q');
    git(d, 'add', 'src', 'test');
    git(d, 'commit', '-q', '-m', 'x');
    const rul = (...a: string[]) => {
      const r = spawnSync(PY, ['-B', '-X', 'utf8', join(RAD, 'scripts', 'otravuri.py'), 'test/otravuri/l.py', ...a],
        { cwd: d, encoding: 'utf8', env: mediu({ PYTHONIOENCODING: 'utf-8' }) });
      return { cod: r.status, iesire: `${r.stdout}${r.stderr}` };
    };
    const r = rul('id', 'B1', 'A1');
    assert.equal(r.cod, 0, r.iesire);
    const verdicte = r.iesire.split('\n').filter((l) => l.startsWith('id\t')).map((l) => l.split('\t').slice(1, 4).join(' '));
    assert.deepEqual(verdicte, ['B1 src/b.ts PRINSĂ', 'A1 src/a.ts PRINSĂ']);
    // Un id greșit oprește comanda înaintea oricărei otrăvi, și a celor bune de dinaintea lui.
    const n = rul('id', 'A1', 'Z9');
    assert.notEqual(n.cod, 0, n.iesire);
    assert.match(n.iesire, /otravă necunoscută: Z9/);
    assert.doesNotMatch(n.iesire, /^id\t/m);
  });
});

test('un set care numește un fișier de probă lipsă dă NEVALIDĂ, iar baza lui iese roșie (recenzia lui 3.Bs)', () => {
  const git = (d: string, ...a: string[]) => {
    const r = spawnSync('git', ['-c', 'user.email=p@p', '-c', 'user.name=p', ...a], { cwd: d, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  };
  const f = {
    'src/a.ts': 'const a = 1;\n',
    // `node --test` sare fișierul lipsă fără eroare și rulează doar ce există: fără gardă, otrava ar ieși „SCĂPATĂ”,
    // judecată cu o probă mai puțin; cu toate fișierele lipsă, Node iese cu cod nenul și ar fi ieșit „PRINSĂ”.
    'test/otravuri/l.py': "SETURI = {'u': ['test/unit/u.test.mjs', 'test/unit/lipsa.test.mjs']}\nO = [\n"
      + "    dict(id='A1', fis='src/a.ts', vechi='a = 1', nou='a = 2', set='u', ce='x'),\n]\n",
    'test/unit/u.test.mjs': "import { test } from 'node:test';\ntest('trece mereu', () => {});\n",
  };
  cu(f, (d) => {
    git(d, 'init', '-q');
    git(d, 'add', 'src', 'test');
    git(d, 'commit', '-q', '-m', 'x');
    const r = spawnSync(PY, ['-B', '-X', 'utf8', join(RAD, 'scripts', 'otravuri.py'), 'test/otravuri/l.py', 'id', 'A1'],
      { cwd: d, encoding: 'utf8', env: mediu({ PYTHONIOENCODING: 'utf-8' }) });
    const iesire = `${r.stdout}${r.stderr}`;
    const verdicte = iesire.split('\n').filter((l) => l.startsWith('id\t')).map((l) => l.split('\t').slice(1, 4).join(' '));
    assert.deepEqual(verdicte, ['A1 src/a.ts NEVALIDĂ'], iesire);
    assert.match(iesire, /test\/unit\/lipsa\.test\.mjs/);
    // Baza aceluiași set: roșie (rc nenul), nu verde fără nicio probă rulată.
    const b = spawnSync(PY, ['-B', '-X', 'utf8', join(RAD, 'scripts', 'otravuri.py'), 'test/otravuri/l.py', 'baza', 'u'],
      { cwd: d, encoding: 'utf8', env: mediu({ PYTHONIOENCODING: 'utf-8' }) });
    const linie = `${b.stdout}${b.stderr}`.split('\n').find((l) => l.startsWith('baza\tu\t')) ?? '';
    assert.match(linie, /fișiere lipsă din set: test\/unit\/lipsa\.test\.mjs rc=1 /, linie);
  });
});
