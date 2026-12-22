import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  MODELE_RECENZIE, MODEL_RECENZIE, PLAFON_RECENZIE, SISTEM_RECENZIE, UNELTE_RECENZIE, caleInauntru, caleReala, citesteIntrari, codIesire, curataRaport,
  decizieUnealta, plafonSdk, promptRecenzie, randuriFolosire, raportFinal, scoateLegaturile, stareDin,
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
  assert.deepEqual(i, { cap: CAP, baza: BAZA, felia: '3.Cu-1…3', adr: ['0342', '0191'], plafon: 2.5, model: 'claude-opus-5-6' });
  // Fără bază, fără felie, fără ADR-uri, fără plafon: baza se ia de workflow, plafonul e cel aprobat de owner.
  assert.deepEqual(citesteIntrari({ CAP, BAZA: '', FELIA: '', ADR: '' }), {
    cap: CAP, baza: null, felia: '', adr: [], plafon: PLAFON_RECENZIE, model: MODEL_RECENZIE,
  });
  // Modelul (felia 3.Bp): implicit Opus 5.6 (felia 3.Bq, decizia owner-ului din 22.12); altul, doar din lista albă.
  assert.equal(citesteIntrari({ CAP, MODEL: '' }).model, 'claude-opus-5-6');
  assert.equal(citesteIntrari({ CAP, MODEL: 'claude-opus-5-6' }).model, 'claude-opus-5-6');
  assert.equal(citesteIntrari({ CAP, MODEL: 'claude-opus-5-5' }).model, 'claude-opus-5-5');
  for (const felia of ['16.B↑e-5', '10.4↑m', '3.Bg', '28.8↑a–g']) assert.equal(citesteIntrari({ CAP, FELIA: felia }).felia, felia);
  // Bucățile goale dintre separatori nu sunt ADR-uri greșite (prima recenzie adevărată, 02.12: „0342, ” era refuzat).
  assert.deepEqual(citesteIntrari({ CAP, ADR: '0342, ' }).adr, ['0342']);
  assert.deepEqual(citesteIntrari({ CAP, ADR: ', 0342,,0191 ' }).adr, ['0342', '0191']);
  assert.deepEqual(citesteIntrari({ CAP, ADR: ' , ' }).adr, []);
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
  // Un model din afara listei albe (unul mai scump, unul mai slab, un nume scurt, o literă mare, un spațiu) se refuză
  // înaintea oricărui cost.
  for (const m of ['claude-fable-5-2', 'claude-sonnet-5-6', 'claude-haiku-5-5', 'opus', 'CLAUDE-OPUS-5-6', 'claude-opus-5-6 ', 'claude-opus-5-6;x']) {
    refuz({ CAP, MODEL: m }, /MODEL/);
  }
});

test('plafonul aprobat de owner e 3 $ pe recenzie; SDK-ului i se dă mai puțin, fiindcă estimarea lui poate trece de plafon', () => {
  assert.equal(PLAFON_RECENZIE, 3);
  assert.equal(plafonSdk(3), 2.4);
  assert.equal(plafonSdk(2.5), 2);
  assert.ok(plafonSdk(PLAFON_RECENZIE) < PLAFON_RECENZIE);
  assert.equal(MODEL_RECENZIE, 'claude-opus-5-6');
  // Lista albă: doar Opus (recenzia caută greșeli; nu se economisește pe model), cel implicit primul.
  assert.deepEqual([...MODELE_RECENZIE], ['claude-opus-5-6', 'claude-opus-5-5']);
});

test('o cale e înăuntrul depozitului doar sub rădăcina lui, fără `.git`; relativă sau absolută', () => {
  const r = '/home/runner/work/cvs2/cvs2';
  for (const c of ['src/app/App.tsx', `${r}/src/a.ts`, r, '.agent/diff.patch', './docs/adr', 'a/../b.ts']) assert.equal(caleInauntru(r, c), true, c);
  for (const c of ['../x', `${r}/../cvs2-secret`, '/proc/self/environ', '/etc/passwd', `${r}/.git/config`, '.git/config', `${r}x/a.ts`, '/home/runner/.ssh/id_rsa', '~/.bashrc'])
    assert.equal(caleInauntru(r, c), false, c);
});

/** Un disc fără legături simbolice: fiecare cale e chiar calea ei reală. */
const faraLegaturi = (c: string): string => c;

test('agentul poate doar citi și căuta în depozit: orice altă unealtă și orice cale din afară se refuză, cu motiv', () => {
  const r = '/w/cvs2';
  assert.deepEqual([...UNELTE_RECENZIE], ['Read', 'Grep', 'Glob']);
  const permis = (u: string, x: unknown): boolean => decizieUnealta(r, u, x, faraLegaturi).permis;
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
    const d = decizieUnealta(r, u, x, faraLegaturi);
    assert.equal(d.permis, false, `${u} ${JSON.stringify(x)}`);
    if (!d.permis) assert.ok(d.motiv.length > 10, d.motiv);
  }
  // O unealtă din afara listei se refuză pentru ce e, nu din întâmplare (de pildă, fiindcă n-are un câmp de cale).
  for (const u of ['Write', 'WebFetch', 'Bash', 'Task']) {
    const d = decizieUnealta(r, u, { file_path: 'src/a.ts', pattern: 'src/**', url: 'https://example.com', command: 'ls' }, faraLegaturi);
    assert.equal(d.permis, false, u);
    if (!d.permis) assert.match(d.motiv, /nu e a recenziei/, u);
  }
});

test('o legătură simbolică din commit nu scoate agentul din depozit: paza judecă și calea reală (prima recenzie adevărată, 02.12)', () => {
  const r = '/w/cvs2';
  const legaturi: Record<string, string> = {
    '/w/cvs2/docs/x.md': '/proc/self/environ',
    '/w/cvs2/docs/g': '/w/cvs2/.git',
    '/w/cvs2/docs/g/config': '/w/cvs2/.git/config',
    '/w/cvs2/src/casa': '/home/runner',
  };
  const reala = (c: string): string | null => (c.includes('lipsa') ? null : legaturi[c] ?? c);
  const d = (u: string, x: unknown) => decizieUnealta(r, u, x, reala);
  for (const [u, x] of [
    ['Read', { file_path: 'docs/x.md' }], ['Read', { file_path: '/w/cvs2/docs/x.md' }], ['Read', { file_path: 'docs/g/config' }],
    ['Grep', { pattern: 'KEY', path: 'src/casa' }], ['Glob', { pattern: '**', path: 'docs/g' }],
  ] as const) {
    const v = d(u, x);
    assert.equal(v.permis, false, `${u} ${JSON.stringify(x)}`);
    if (!v.permis) assert.match(v.motiv, /legătură simbolică/, `${u} ${JSON.stringify(x)}`);
  }
  // O cale care nu există nu se poate judeca pe disc: se refuză, cu motivul ei.
  const lipsa = d('Read', { file_path: 'src/lipsa.ts' });
  assert.equal(lipsa.permis, false);
  if (!lipsa.permis) assert.match(lipsa.motiv, /nu există/);
  // Fără legături, aceleași cereri trec; o rădăcină care e ea însăși o legătură (alt disc) nu oprește nimic.
  assert.equal(d('Read', { file_path: 'src/a.ts' }).permis, true);
  const mutat = (c: string): string => c.replace(/^\/w\/cvs2/, '/date/cvs2');
  assert.equal(decizieUnealta(r, 'Read', { file_path: 'src/a.ts' }, mutat).permis, true);
  assert.equal(decizieUnealta(r, 'Grep', { pattern: 'x', path: '/w/cvs2/docs' }, mutat).permis, true);
});

/** Un dosar temporar cu depozitul și un „secret” alături; null dacă sistemul nu lasă legături simbolice (Windows fără drepturi). */
function depozitCuLegaturi(): { radacina: string; secret: string; curata: () => void } | null {
  const tmp = mkdtempSync(join(tmpdir(), 'cvs2-agent-'));
  const radacina = join(tmp, 'depozit');
  mkdirSync(join(radacina, 'docs', 'adanc'), { recursive: true });
  mkdirSync(join(radacina, '.git'));
  const secret = join(tmp, 'secret.txt');
  writeFileSync(secret, 'ANTHROPIC_API_KEY=sk-ant-nu-e-a-ta');
  writeFileSync(join(radacina, 'docs', 'bun.md'), 'bun');
  try {
    symlinkSync(secret, join(radacina, 'docs', 'x.md'));
    symlinkSync(join(tmp), join(radacina, 'docs', 'adanc', 'sus'));
    symlinkSync('bun.md', join(radacina, 'docs', 'tot-aici.md'));
    symlinkSync(secret, join(radacina, '.git', 'legatura-git'));
  } catch {
    rmSync(tmp, { recursive: true, force: true });
    return null;
  }
  return { radacina, secret, curata: () => rmSync(tmp, { recursive: true, force: true }) };
}

test('pe disc: calea reală urmează legătura, iar paza o refuză pe cea care iese din depozit', (t) => {
  const d = depozitCuLegaturi();
  if (!d) return t.skip('sistemul nu lasă legături simbolice');
  try {
    assert.equal(caleReala(join(d.radacina, 'docs', 'x.md')), caleReala(d.secret));
    assert.equal(caleReala(join(d.radacina, 'docs', 'nu-exista.md')), null);
    const v = decizieUnealta(d.radacina, 'Read', { file_path: 'docs/x.md' }, caleReala);
    assert.equal(v.permis, false);
    assert.equal(decizieUnealta(d.radacina, 'Read', { file_path: 'docs/bun.md' }, caleReala).permis, true);
    assert.equal(decizieUnealta(d.radacina, 'Read', { file_path: 'docs/tot-aici.md' }, caleReala).permis, true);
    assert.equal(decizieUnealta(d.radacina, 'Glob', { pattern: '*', path: 'docs/adanc/sus' }, caleReala).permis, false);
  } finally {
    d.curata();
  }
});

test('pe disc: legăturile simbolice din commitul recenzat se scot înaintea agentului (afară de .git), iar lista lor se spune', (t) => {
  const d = depozitCuLegaturi();
  if (!d) return t.skip('sistemul nu lasă legături simbolice');
  try {
    const scoase = scoateLegaturile(d.radacina);
    assert.deepEqual(scoase, ['docs/adanc/sus', 'docs/tot-aici.md', 'docs/x.md']);
    for (const f of scoase) assert.equal(existsSync(join(d.radacina, f)), false, f);
    assert.equal(readFileSync(join(d.radacina, 'docs', 'bun.md'), 'utf8'), 'bun', 'fișierele obișnuite rămân');
    assert.equal(readFileSync(d.secret, 'utf8').startsWith('ANTHROPIC'), true, 'ținta legăturii nu se atinge');
    assert.deepEqual(scoateLegaturile(d.radacina), [], 'a doua oară nu mai e nimic');
  } finally {
    d.curata();
  }
});

test('scriptul agentului scoate legăturile și judecă pe calea reală, înainte să pornească agentul', () => {
  const s = readFileSync('scripts/agent/sdk/recenzie.ts', 'utf8');
  const scoate = s.indexOf('scoateLegaturile(radacina)');
  assert.ok(scoate > 0, 'scriptul cheamă scoateLegaturile(radacina)');
  assert.ok(scoate < s.indexOf('query({'), 'înaintea agentului');
  assert.match(s, /decizieUnealta\(radacina, input\.tool_name, input\.tool_input, caleReala\)/);
});

test('workflow-ul oferă modelul doar din lista albă, cu cel implicit, și îl dă scriptului prin `env:`', () => {
  const y = readFileSync('.github/workflows/agent.yml', 'utf8');
  const intrare = y.slice(y.indexOf('      model:'), y.indexOf('permissions:'));
  assert.match(intrare, /type: choice/);
  assert.match(intrare, new RegExp(`default: ${MODEL_RECENZIE}`));
  const optiuni = [...intrare.matchAll(/^ {10}- (\S+)$/gm)].map((m) => m[1]);
  assert.deepEqual(optiuni, [...MODELE_RECENZIE]);
  const pas = y.slice(y.indexOf('- name: Recenzia'), y.indexOf('- name: Raportul'));
  assert.match(pas, /MODEL: \$\{\{ inputs\.model \}\}/);
  // Intrarea nu ajunge direct în comandă.
  assert.doesNotMatch(pas.slice(pas.indexOf('run:')), /inputs\./);
});

test('workflow-ul își face `.agent` din nou, curat: un `.agent` adus de commit (de pildă o legătură) nu primește diferența', () => {
  const y = readFileSync('.github/workflows/agent.yml', 'utf8');
  const pas = y.slice(y.indexOf('- name: Diferența'), y.indexOf('- uses: actions/setup-node'));
  const sterge = pas.indexOf('rm -rf .agent');
  assert.ok(sterge > 0, 'pasul „Diferența” scoate `.agent` adus de commit');
  assert.ok(sterge < pas.indexOf('mkdir .agent'), 'înainte să-l facă');
  assert.ok(pas.indexOf('mkdir .agent') < pas.indexOf('> .agent/diff.patch'), 'înainte să scrie diferența');
});

test('raportul nu poate scoate cheia: cheia dată și orice `sk-ant-…` se ascund; un „secret” prea scurt sau lipsă nu atinge textul', () => {
  const cheie = 'sk-ant-api03-ABCdef_123-xyz';
  const t = curataRaport(`Am găsit ${cheie} în env și altă sk-ant-admin01-QWERTYUIOP; nimic altceva.`, [cheie, undefined, '', 'ab']);
  assert.equal(t.includes(cheie), false);
  assert.equal(t.includes('QWERTYUIOP'), false);
  assert.match(t, /\[ascuns\] în env/);
  assert.equal(curataRaport('ab cd', ['ab']), 'ab cd', 'un secret sub 8 caractere nu e o cheie; s-ar ascunde cuvinte');
  assert.equal(curataRaport('fără nimic', [undefined]), 'fără nimic');
  // Cheia între ghilimele se ascunde la fel. Despărțită pe rânduri sau scrisă altfel, nu: plasa e doar ultima apărare,
  // cea adevărată e că agentul nu ajunge la cheie (paza căilor, pe calea reală, și legăturile scoase).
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
  // Raportul spune modelul ales, nu pe cel implicit (felia 3.Bp).
  assert.match(gata, /modelul claude-opus-5-6/);
  const cu55 = raportFinal(citesteIntrari({ CAP, MODEL: 'claude-opus-5-5' }), { stare: 'gata', cost: 1, pasi: 3, text: 'Nimic de raportat' });
  assert.match(cu55, /modelul claude-opus-5-5/);
  assert.doesNotMatch(cu55, /claude-opus-5-6/);
});

test('jetoanele fiecărui model ajung în raport, cu costul; un preț pe care SDK-ul nu-l știe se spune (atunci plafonul nu se ține)', () => {
  const f = { inputTokens: 1200, outputTokens: 34567, cacheReadInputTokens: 890123, cacheCreationInputTokens: 45678, webSearchRequests: 0 };
  const lista = randuriFolosire({ 'claude-opus-5-6': { ...f, costUSD: 1.2345, costBasis: 'list' } });
  assert.equal(lista.length, 1);
  assert.match(lista[0]!, /claude-opus-5-6/);
  assert.match(lista[0]!, /intrare 1 200/);
  assert.match(lista[0]!, /din cache 890 123/);
  assert.match(lista[0]!, /scrise în cache 45 678/);
  assert.match(lista[0]!, /ieșire 34 567/);
  assert.match(lista[0]!, /1,23 \$/);
  assert.doesNotMatch(lista[0]!, /nu-l știe/);
  // Fără câmpul prețului (SDK-uri mai vechi), ca prețurile listei.
  assert.doesNotMatch(randuriFolosire({ 'claude-opus-5-5': { ...f, costUSD: 1 } })[0]!, /nu-l știe/);
  const necunoscut = randuriFolosire({ 'claude-opus-5-6': { ...f, costUSD: 0.4, costBasis: 'unknown' } });
  assert.match(necunoscut[0]!, /prețul modelului nu-l știe SDK-ul/);
  assert.match(necunoscut[0]!, /plafonul nu se ține/);
  // Mai multe modele (de pildă un clasificator), în ordinea numelui; nimic, niciun rând.
  assert.deepEqual(randuriFolosire({}), []);
  const doua = randuriFolosire({ 'claude-opus-5-6': { ...f, costUSD: 1 }, 'claude-haiku-5-5': { ...f, costUSD: 0.01 } });
  assert.match(doua[0]!, /claude-haiku-5-5/);
  assert.match(doua[1]!, /claude-opus-5-6/);
  // Raportul pune rândurile după cost.
  const r = raportFinal(citesteIntrari({ CAP, MODEL: 'claude-opus-5-6' }), {
    stare: 'gata', cost: 1.23, pasi: 3, text: 'Nimic de raportat', folosire: { 'claude-opus-5-6': { ...f, costUSD: 1.23, costBasis: 'unknown' } },
  });
  assert.ok(r.indexOf('Costul estimat') < r.indexOf('prețul modelului nu-l știe SDK-ul'));
  assert.ok(r.indexOf('prețul modelului nu-l știe SDK-ul') < r.indexOf('Nimic de raportat'));
  // Modelul cerut trebuie să fie printre cele care au răspuns: altfel scriptul nu l-a dat mai departe (legătura cu SDK-ul,
  // care nu se poate proba fără cheie, se probează așa la fiecare rulare).
  const cerut = citesteIntrari({ CAP, MODEL: 'claude-opus-5-6' });
  const alt = raportFinal(cerut, { stare: 'gata', cost: 1, pasi: 3, text: 'x', folosire: { 'claude-opus-5-5': { ...f, costUSD: 1 } } });
  assert.match(alt, /modelul cerut, claude-opus-5-6, nu apare printre modelele care au răspuns/);
  const bun = raportFinal(cerut, { stare: 'gata', cost: 1, pasi: 3, text: 'x', folosire: { 'claude-opus-5-6': { ...f, costUSD: 1 } } });
  assert.doesNotMatch(bun, /nu apare printre/);
  // Fără nicio folosire (o cădere înaintea primei cereri), nimic de spus despre model.
  assert.doesNotMatch(raportFinal(cerut, { stare: 'eroare', cost: 0, pasi: 0, text: '' }), /nu apare printre/);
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
