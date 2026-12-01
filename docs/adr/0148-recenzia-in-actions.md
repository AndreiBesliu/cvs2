# ADR 0148: Recenzia independentă a feliilor, din GitHub Actions, pe creditul API

**Starea:** acceptat pe 01.12.2026, de owner, în sesiunea principală. La întrebarea „cum putem folosi aceste credite?”
(creditul API al abonamentului Ultra: 200 $ pe lună, care expiră la 14 zile), owner-ul a răspuns: „fiind in faza de
dezvoltare mergem cu recomandarea ta. iar pe la final, le vom folosi in aplicatie. deci, ar trebui sa mergem acum pe
github actions”. La varianta A (de mai jos) a răspuns „da”. Felia 3.Bg, pe ramura `wip/3.Bg-agent`.

## Problema

Recenzia independentă a unei felii și oracolele scrise doar din ADR-uri au nevoie de o a doua pereche de ochi, care n-a
scris codul. Până acum le făcea o sesiune sau un agent din abonament, iar pe 30.11 cota săptămânală a oprit agenții.
Creditul API al organizației owner-ului e separat de abonament. Îl folosesc Agent SDK, API-ul, Batch API, Playground și
Managed Agents, nu și sesiunile Claude Code. Ce nu se folosește până la expirare se pierde.

## Decizia

- **Workflow-ul `agent.yml`** (`workflow_dispatch`) rulează un agent Claude prin **Agent SDK**
  (`@anthropic-ai/claude-agent-sdk`, versiunea fixată). Agentul face recenzia unui commit față de baza lui (implicit,
  strămoșul comun cu `main`). Raportul ajunge în rezumatul jobului și ca artefact (`recenzie-<sha>`, 30 de zile).
- **Varianta A, aleasă de owner:** recenzia o pornește sesiunea principală la fiecare unire, pe commit-ul raportat de
  linie, **fără să mai întrebe, cu cel mult 3 $ pe rulare**. Ce găsește ajunge la linie și se repară înaintea unirii.
  Celelalte variante: automat, la fiecare împingere pe PR (plătește și pe felii neterminate) și la o etichetă pusă pe
  PR (mai greu de ținut în frâu la cost).
- **Oracolele** (mai scumpe, până la 15 $, mai rare) se pornesc doar cu „da”-ul owner-ului pe fiecare, într-o felie a
  lor.
- **Cheia** stă în **mediul `claude`** al depozitului, ca secretul `ANTHROPIC_API_KEY`, iar mediul are ca ramură de
  publicare doar `main`. Cheia o face owner-ul în Console, pe organizația lui, și o pune tot el: secretele sunt ale lui.
  Workflow-ul refuză și el o pornire din altă ramură.
- **Scriptul rulat e cel de pe `main`** (`unelte/`), nu cel al commit-ului recenzat (`depozit/`). O ramură nu poate
  schimba ce face cu cheia.
- **Agentul doar citește:** uneltele lui sunt `Read`, `Grep` și `Glob`, fără comenzi, fără scriere, fără rețea.
  - Fiecare cerere de unealtă trece printr-un cârlig `PreToolUse` cu judecata pură `decizieUnealta`: doar în
    `depozit/`, fără `.git`, deci nici mediul procesului (`/proc`), nici casa runner-ului. Dacă cârligul cade, cererea
    se refuză (`onFailure: 'block'`).
  - Permisiunile sunt `dontAsk` (ce ar cere o întrebare se refuză). Checkout-urile n-au acreditări
    (`persist-credentials: false`). Raportul trece prin `curataRaport` (cheia și orice `sk-ant-…` se ascund) înainte să
    fie scris undeva.
- **Plafonul:** `maxBudgetUsd` primește 80 % din plafonul aprobat (2,40 $ din 3 $): costul SDK-ului e o estimare locală
  care poate trece de valoarea dată. `maxTurns`: 80. Modelul: `claude-opus-5-5`, cu efortul `high` (recenzia caută
  greșeli: nu se economisește pe model). Plafonul se poate coborî la pornire, dar nu urca peste 3 $ (`citesteIntrari`).
- **În afara aplicației:** Agent SDK are pachetul lui (`scripts/agent/sdk/`, cu lockfile-ul lui), instalat doar în
  workflow (~500 MB, cu binarul nativ). Nu intră în `package.json`-ul aplicației, în build sau în plafoane.
  - Configurarea TypeScript a rădăcinii îl exclude. Tipurile lui se verifică în workflow, înaintea recenziei, deci
    înaintea oricărui cost.
  - Regulile de import exclud orice `node_modules`, nu doar pe cel din rădăcină.
- **CLAUDE.md nu se încarcă singur** (`settingSources: []`): e mare, iar agentul îl citește pe bucăți, cu `Grep`, după
  regulile din promptul lui de sistem. Jurnalul (`DEVLOG.md`) și traducerile roadmap-ului nu intră în diferență.

## Cum se folosește

```bash
gh workflow run agent.yml --ref main -f cap=<sha-ul raportat> -f felia=<felia> -f adr="<numerele>"
```

Sesiunea principală citește raportul din artefact (sau din rezumatul jobului), îl dă liniei și scrie în raportul de
unire ce a găsit. Costul estimat al fiecărei rulări e în raport. Costul real se vede în Console, la creditul
organizației.

## Consecințe

- Recenzia nu mai consumă din abonament, ci din credit. La 1–2 $ pe recenzie, 200 $ pe lună ajung pentru vreo 100 de
  recenzii. Reîncărcarea automată e oprită, deci un credit terminat oprește cererile, fără plăți.
- O recenzie e o probă în plus, nu o poartă: completul și rapidul rămân porțile. O constatare se verifică în cod
  înainte de reparație, ca orice recenzie.
- Legătura scriptului cu Agent SDK (cârligul, starea, costul) nu se poate proba fără cheie. Se probează la prima rulare
  adevărată, pe commit-ul acestei felii, iar ce iese se scrie aici.

## Mai târziu

Owner-ul a spus că, la final, creditele vor merge în aplicație („pe la final, le vom folosi in aplicatie”): funcțiile
Firebase, cu o cheie separată, ținută în Secret Manager, nu în GitHub. Un ADR al lui, atunci. Batch API (jumătate de
preț) pentru lucrul pe texte (manualul și mesajele în ambele limbi, traducerile roadmap-ului) se poate adăuga pe același
workflow, cu aceeași cheie, la cuvântul owner-ului.
