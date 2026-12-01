import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MODEL_RECENZIE, PLAFON_RECENZIE, SISTEM_RECENZIE, UNELTE_RECENZIE, caleInauntru, citesteIntrari, codIesire, curataRaport, decizieUnealta,
  plafonSdk, promptRecenzie, raportFinal, stareDin,
} from '../../scripts/agent/recenzie-calcul.ts';

/**
 * Recenzia independentă a feliilor, din GitHub Actions (felia 3.Bg, ADR 0148; decizia owner-ului din 01.12.2026: „da”, la
 * varianta A, recenzia pornită de sesiunea principală la fiecare unire, cel mult 3 $ pe rulare). Partea pură: ce intră în
 * workflow, cât lasă agentul să cheltuie, ce fișiere poate citi, ce iese în raport.
 */

const CAP = 'f962bd5b0123456789abcdef0123456789abcdef';
const BAZA = '4e5bfac90123456789abcdef0123456789abcdef';

test('intrările bune: commit-ul recenzat, baza, felia, ADR-urile (fără dubluri), plafonul cu virgulă', () => {
  const i = citesteIntrari({ CAP, BAZA, FELIA: '3.Cu-1…3', ADR: '0342, 0191 0342', PLAFON: '2,5' });
  assert.deepEqual(i, { cap: CAP, baza: BAZA, felia: '3.Cu-1…3', adr: ['0342', '0191'], plafon: 2.5 });
  // Fără bază, fără felie, fără ADR-uri, fără plafon: baza se ia de workflow, plafonul e cel aprobat de owner.
  assert.deepEqual(citesteIntrari({ CAP, BAZA: '', FELIA: '', ADR: '' }), { cap: CAP, baza: null, felia: '', adr: [], plafon: PLAFON_RECENZIE });
  for (const felia of ['16.B↑e-5', '10.4↑m', '3.Bg', '28.8↑a–g']) assert.equal(citesteIntrari({ CAP, FELIA: felia }).felia, felia);
});

test('intrările greșite se refuză, cu motivul: commit-ul, baza, felia cu alte semne, ADR-urile, plafonul', () => {
  const refuz = (env: Record<string, string>, motiv: RegExp): void => { assert.throws(() => citesteIntrari(env), motiv, JSON.stringify(env)); };
  refuz({}, /CAP/);
  refuz({ CAP: 'f962bd5b' }, /CAP/);
  refuz({ CAP: CAP.toUpperCase() }, /CAP/);
  refuz({ CAP, BAZA: 'main' }, /BAZA/);
  refuz({ CAP, FELIA: '3.Bg; rm -rf /' }, /FELIA/);
  refuz({ CAP, FELIA: '$(cat /etc/passwd)' }, /FELIA/);
  refuz({ CAP, FELIA: 'x'.repeat(41) }, /FELIA/);
  refuz({ CAP, ADR: '342' }, /ADR/);
  refuz({ CAP, ADR: '0342 ../x' }, /ADR/);
  refuz({ CAP, ADR: '0101 0102 0103 0104 0105 0106 0107 0108 0109' }, /ADR/);
  refuz({ CAP, PLAFON: '3.01' }, /PLAFON/);
  refuz({ CAP, PLAFON: '0' }, /PLAFON/);
  refuz({ CAP, PLAFON: '-1' }, /PLAFON/);
  refuz({ CAP, PLAFON: 'trei' }, /PLAFON/);
  refuz({ CAP, PLAFON: 'Infinity' }, /PLAFON/);
});

test('plafonul aprobat de owner e 3 $ pe recenzie; SDK-ului i se dă mai puțin, fiindcă estimarea lui poate trece de plafon', () => {
  assert.equal(PLAFON_RECENZIE, 3);
  assert.equal(plafonSdk(3), 2.4);
  assert.equal(plafonSdk(2.5), 2);
  assert.ok(plafonSdk(PLAFON_RECENZIE) < PLAFON_RECENZIE);
  assert.equal(MODEL_RECENZIE, 'claude-opus-5-5');
});

test('o cale e înăuntrul depozitului doar sub rădăcina lui, fără `.git`; relativă sau absolută', () => {
  const r = '/home/runner/work/cvs2/cvs2';
  for (const c of ['src/app/App.tsx', `${r}/src/a.ts`, r, '.agent/diff.patch', './docs/adr', 'a/../b.ts']) assert.equal(caleInauntru(r, c), true, c);
  for (const c of ['../x', `${r}/../cvs2-secret`, '/proc/self/environ', '/etc/passwd', `${r}/.git/config`, '.git/config', `${r}x/a.ts`, '/home/runner/.ssh/id_rsa', '~/.bashrc'])
    assert.equal(caleInauntru(r, c), false, c);
});

test('agentul poate doar citi și căuta în depozit: orice altă unealtă și orice cale din afară se refuză, cu motiv', () => {
  const r = '/w/cvs2';
  assert.deepEqual([...UNELTE_RECENZIE], ['Read', 'Grep', 'Glob']);
  const permis = (u: string, x: unknown): boolean => decizieUnealta(r, u, x).permis;
  assert.equal(permis('Read', { file_path: '/w/cvs2/src/a.ts' }), true);
  assert.equal(permis('Read', { file_path: 'docs/adr/0342-piese-easy3draw.md' }), true);
  assert.equal(permis('Grep', { pattern: 'ANTHROPIC_API_KEY' }), true, 'Grep fără cale caută în depozit; modelul de căutare nu e o cale');
  assert.equal(permis('Grep', { pattern: 'x', path: 'src' }), true);
  assert.equal(permis('Glob', { pattern: 'src/**/*.ts' }), true);
  assert.equal(permis('Glob', { pattern: '**/*.md', path: '/w/cvs2/docs' }), true);
  for (const [u, x] of [
    ['Bash', { command: 'env' }], ['WebFetch', { url: 'https://example.com' }], ['WebSearch', { query: 'x' }], ['Write', { file_path: 'a.ts', content: '' }],
    ['Edit', { file_path: 'a.ts' }], ['Task', { prompt: 'x' }], ['mcp__x__y', {}],
    ['Read', { file_path: '/proc/self/environ' }], ['Read', { file_path: '../../etc/passwd' }], ['Read', { file_path: '.git/config' }],
    ['Read', {}], ['Read', { file_path: 42 }], ['Read', null],
    ['Grep', { pattern: 'x', path: '/etc' }], ['Grep', { pattern: 'x', path: 7 }],
    ['Glob', { pattern: '/etc/*' }], ['Glob', { pattern: '../**/*' }], ['Glob', { pattern: 'src/../../**' }], ['Glob', { pattern: '*', path: '/proc' }], ['Glob', {}],
  ] as const) {
    const d = decizieUnealta(r, u, x);
    assert.equal(d.permis, false, `${u} ${JSON.stringify(x)}`);
    if (!d.permis) assert.ok(d.motiv.length > 10, d.motiv);
  }
  // O unealtă din afara listei se refuză pentru ce e, nu din întâmplare (de pildă, fiindcă n-are un câmp de cale).
  for (const u of ['Write', 'WebFetch', 'Bash', 'Task']) {
    const d = decizieUnealta(r, u, { file_path: 'src/a.ts', pattern: 'src/**', url: 'https://example.com', command: 'ls' });
    assert.equal(d.permis, false, u);
    if (!d.permis) assert.match(d.motiv, /nu e a recenziei/, u);
  }
});

test('raportul nu poate scoate cheia: cheia dată și orice `sk-ant-…` se ascund; un „secret” prea scurt sau lipsă nu atinge textul', () => {
  const cheie = 'sk-ant-api03-ABCdef_123-xyz';
  const t = curataRaport(`Am găsit ${cheie} în env și altă sk-ant-admin01-QWERTYUIOP; nimic altceva.`, [cheie, undefined, '', 'ab']);
  assert.equal(t.includes(cheie), false);
  assert.equal(t.includes('QWERTYUIOP'), false);
  assert.match(t, /\[ascuns\] în env/);
  assert.equal(curataRaport('ab cd', ['ab']), 'ab cd', 'un secret sub 8 caractere nu e o cheie; s-ar ascunde cuvinte');
  assert.equal(curataRaport('fără nimic', [undefined]), 'fără nimic');
  // Cheia, despărțită pe rânduri sau între ghilimele, se ascunde la fel.
  assert.equal(curataRaport(`"${cheie}"`, [cheie]), '"[ascuns]"');
});

test('starea rulării, din felul rezultatului dat de SDK; codul de ieșire e 0 doar pentru o recenzie terminată', () => {
  assert.equal(stareDin('success'), 'gata');
  assert.equal(stareDin('error_max_budget_usd'), 'plafon');
  assert.equal(stareDin('error_max_turns'), 'pasi');
  assert.equal(stareDin('error_during_execution'), 'eroare');
  assert.equal(stareDin('altceva'), 'eroare');
  assert.equal(codIesire('gata'), 0);
  for (const s of ['plafon', 'pasi', 'eroare'] as const) assert.equal(codIesire(s), 1);
});

test('raportul: felia, commit-ul scurt, baza, costul în formatul românesc, starea; o recenzie oprită o spune și păstrează ce a apucat', () => {
  const i = citesteIntrari({ CAP, BAZA, FELIA: '3.Cu-1…3', ADR: '0342' });
  const gata = raportFinal(i, { stare: 'gata', cost: 1.234, pasi: 17, text: '1. src/a.ts:12 — important …' });
  assert.match(gata, /^# Recenzia feliei 3\.Cu-1…3/m);
  assert.match(gata, /f962bd5b0123/);
  assert.match(gata, /4e5bfac90123/);
  assert.match(gata, /1,23 \$/);
  assert.match(gata, /17 pași/);
  assert.match(gata, /src\/a\.ts:12/);
  assert.match(gata, /plafonul: 3,00 \$/);
  const oprita = raportFinal(i, { stare: 'plafon', cost: 2.47, pasi: 40, text: 'Am apucat să văd …' });
  assert.match(oprita, /Starea: oprită la plafon/);
  assert.match(gata, /Starea: terminată/);
  assert.match(oprita, /Am apucat să văd/);
  assert.match(raportFinal(i, { stare: 'pasi', cost: 0.5, pasi: 80, text: '' }), /pași/);
  assert.match(raportFinal(citesteIntrari({ CAP }), { stare: 'eroare', cost: 0, pasi: 0, text: '' }), /^# Recenzia commit-ului f962bd5b0123/m);
});

test('cererea dată agentului: felia, fișierul diferenței, ADR-urile de citit, fișierele schimbate (cel mult 200, cu restul numărat)', () => {
  const i = citesteIntrari({ CAP, BAZA, FELIA: '3.Cu-1…3', ADR: '0342 0191' });
  const fisiere = Array.from({ length: 230 }, (_, k) => `src/f${k}.ts`);
  const p = promptRecenzie(i, { fisiere, statistica: ' 230 files changed, 900 insertions(+)' });
  assert.match(p, /3\.Cu-1…3/);
  assert.match(p, /\.agent\/diff\.patch/);
  assert.match(p, /docs\/adr\/0342-\*\.md/);
  assert.match(p, /docs\/adr\/0191-\*\.md/);
  assert.match(p, /src\/f199\.ts/);
  assert.equal(p.includes('src/f200.ts'), false);
  assert.match(p, /încă 30/);
  assert.match(p, /230 files changed/);
  // Fără ADR-uri date, agentul le caută singur după numerele din diferență.
  assert.match(promptRecenzie(citesteIntrari({ CAP }), { fisiere: ['a.ts'], statistica: '' }), /ADR/);
  // Regulile recenziei: doar citire, constatările cu fișierul și rândul, „nimic de raportat” e un răspuns bun, în română.
  for (const r of [/doar să citești/, /fișier:rând/, /Nimic de raportat/, /română/, /important/, /pre_existing/, /nit/]) assert.match(SISTEM_RECENZIE, r);
});
