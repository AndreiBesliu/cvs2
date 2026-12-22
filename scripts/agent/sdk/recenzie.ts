/**
 * Recenzia independentă a unei felii (felia 3.Bg, ADR 0148), rulată de workflow-ul `agent.yml`: Agent SDK, cu creditul
 * API al owner-ului (`ANTHROPIC_API_KEY`, din mediul `claude` al depozitului). Partea pură (intrările, plafonul,
 * judecata uneltelor, cererea, raportul) e `../recenzie-calcul.ts`, probată în `test/unit/agent.recenzie.test.ts`.
 *
 * Workflow-ul scrie înainte, în rădăcina depozitului: `.agent/diff.patch` (diferența), `.agent/fisiere.txt` (fișierele
 * schimbate) și `.agent/statistica.txt`. Scriptul scrie `.agent/recenzie.md` și, în Actions, rezumatul jobului.
 *
 *   node scripts/agent/sdk/recenzie.ts            (cu CAP, BAZA, FELIA, ADR, PLAFON, MODEL în mediu)
 *   node scripts/agent/sdk/recenzie.ts --uscat    (arată cererea și opțiunile, fără niciun cost)
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { query, type HookCallback, type Options } from '@anthropic-ai/claude-agent-sdk';
import {
  SISTEM_RECENZIE, UNELTE_RECENZIE, caleReala, citesteIntrari, codIesire, curataRaport, decizieUnealta, plafonSdk,
  promptRecenzie, raportFinal, scoateLegaturile, stareDin, type RezultatRecenzie,
} from '../recenzie-calcul.ts';

const radacina = process.cwd();
const intrari = citesteIntrari(process.env);
const citeste = (f: string): string => readFileSync(f, 'utf8');
const fisiere = citeste('.agent/fisiere.txt').split('\n').filter((f) => f !== '');
const prompt = promptRecenzie(intrari, { fisiere, statistica: citeste('.agent/statistica.txt') });

/** Fiecare unealtă cerută de agent trece întâi prin judecata pură: doar citire, doar în depozit. */
const pazaUneltelor: HookCallback = async (input) => {
  if (input.hook_event_name !== 'PreToolUse') return {};
  const d = decizieUnealta(radacina, input.tool_name, input.tool_input, caleReala);
  if (d.permis) return {};
  return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: d.motiv } };
};

const optiuni: Options = {
  model: intrari.model,
  effort: 'high',
  systemPrompt: SISTEM_RECENZIE,
  tools: [...UNELTE_RECENZIE],
  // Fără reguli de permisiune aprobate dinainte: ce ar cere o întrebare (o cale din afara depozitului) se refuză.
  permissionMode: 'dontAsk',
  // CLAUDE.md și setările depozitului nu se încarcă singure (CLAUDE.md e mare); agentul citește ce-i trebuie.
  settingSources: [],
  persistSession: false,
  cwd: radacina,
  maxTurns: 80,
  maxBudgetUsd: plafonSdk(intrari.plafon),
  hooks: { PreToolUse: [{ hooks: [pazaUneltelor], onFailure: 'block' }] },
};

if (process.argv.includes('--uscat')) {
  console.log(JSON.stringify({ prompt, optiuni: { ...optiuni, hooks: '(paza uneltelor)' } }, null, 2));
  process.exit(0);
}

// Legăturile simbolice din commit ies înaintea agentului (după `--uscat`, care nu atinge nimic): prin ele, o căutare
// fără cale ar ajunge în afara depozitului (3.Bg-2). Diferența le arată mai departe (git), deci recenzia le poate semnala.
const legaturi = scoateLegaturile(radacina);
if (legaturi.length) console.log(`Legături simbolice scoase înaintea agentului: ${legaturi.join(', ')}`);

let text = '';
let rezultat: RezultatRecenzie = { stare: 'eroare', cost: 0, pasi: 0, text: '' };
for await (const m of query({ prompt, options: optiuni })) {
  if (m.type === 'assistant' && m.parent_tool_use_id === null) {
    const bucati = m.message.content.flatMap((b) => (b.type === 'text' ? [b.text] : []));
    if (bucati.length) text = bucati.join('\n');
  } else if (m.type === 'result') {
    rezultat = {
      stare: stareDin(m.subtype), cost: m.total_cost_usd, pasi: m.num_turns, text: m.subtype === 'success' ? m.result : text,
      folosire: m.modelUsage,
    };
    if (m.subtype !== 'success') console.error(`Recenzia s-a oprit: ${m.subtype}; ${m.errors.join('; ')}`);
  }
}

const raport = curataRaport(raportFinal(intrari, rezultat), [process.env['ANTHROPIC_API_KEY']]);
writeFileSync('.agent/recenzie.md', raport);
const rezumat = process.env['GITHUB_STEP_SUMMARY'];
if (rezumat) appendFileSync(rezumat, raport);
console.log(raport);
process.exit(codIesire(rezultat.stare));
