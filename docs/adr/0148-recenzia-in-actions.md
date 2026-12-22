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
  - Paza judecă și **calea reală** (`caleReala`, cu legăturile simbolice urmate), iar legăturile simbolice din commit se
    scot din `depozit/` înaintea agentului (`scoateLegaturile`, afară de `.git`): o legătură spre `/proc/self/environ`
    ar fi trecut de paza pe textul căii, iar o căutare fără cale n-ar fi trecut deloc prin pază (felia 3.Bg-2, găsit de
    prima recenzie adevărată). Un `.agent` adus de commit se scoate și el, iar diferența se scrie într-un dosar nou
    (găsit de recenzia reparației: altfel agentul pornea, plătit, fără diferență).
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
organizației (coloana „Cost” a cheii `cvs2-github-actions`).

Pentru un commit **deja în `main`**, baza implicită (strămoșul comun cu `main`) e chiar commit-ul, deci diferența iese
goală și workflow-ul se oprește: se dă baza de mână, `main` dinaintea feliei (`-f baza=<sha>`, primul părinte al
unirii).

## Consecințe

- Recenzia nu mai consumă din abonament, ci din credit. La 1–2 $ pe recenzie, 200 $ pe lună ajung pentru vreo 100 de
  recenzii. Reîncărcarea automată e oprită, deci un credit terminat oprește cererile, fără plăți.
- O recenzie e o probă în plus, nu o poartă: completul și rapidul rămân porțile. O constatare se verifică în cod
  înainte de reparație, ca orice recenzie.
- Legătura scriptului cu Agent SDK (cârligul, starea, costul) nu se putea proba fără cheie. **Prima rulare adevărată,
  02.12.2026** (rularea 46970065431, pe felia 3.Bg, cu baza `89a2cb3c`): terminată, **0,48 $** estimați, 12 pași, vreo
  două minute de la pornire la capăt (recenzia însăși, 83 s). Cârligul, starea, costul și raportul au mers. A găsit trei
  lucruri, toate adevărate, verificate în cod: paza judeca doar textul căii, deci o legătură simbolică din commit o
  ocolea (important); `adr="0342, "` era refuzat; un comentariu de probă promitea mai mult decât proba. Reparate în
  3.Bg-2. Recenzia reparației (rularea 46971336807, 0,45 $, 13 pași): nicio greșeală de corectitudine sau de securitate,
  două mărunțișuri (ADR-ul încă nescris, la commit-ul recenzat; un `.agent` adus de commit), reparate în aceeași felie.
- **Cheia** e `cvs2-github-actions`, pe „Default workspace” (fără Admin API), legată de contul owner-ului, și
  **expiră pe 01.01.2027**: o cheie nouă, pusă în același secret, înainte de atunci (coada owner-ului din fișa etapei
  3). Expirată, recenzia se oprește la autentificare, fără cost.
- **Mai târziu, la cuvântul owner-ului:** „CI pipeline” din Console (Workload Identity Federation: GitHub dovedește la
  fiecare rulare că e workflow-ul de pe `main`, fără nicio cheie ținută). Agent SDK o suportă (variabilele
  `ANTHROPIC_FEDERATION_RULE_ID`, `ANTHROPIC_ORGANIZATION_ID`, `ANTHROPIC_IDENTITY_TOKEN_FILE`, găsite în binarul lui);
  cere tokenul OIDC al workflow-ului (`id-token: write`) și o regulă de încredere în Console, plus proba că accesul nu
  expiră la mijlocul unei recenzii. O felie a ei.

## Completarea din 22.12.2026: modelul, la alegere (felia 3.Bp)

La „Fă proba”, răspunsul owner-ului la propunerea sesiunii principale (o felie deja recenzată de Opus 5.5, recenzată din
nou de Opus 5.6, iar cele două rapoarte comparate înainte de a schimba modelul):

- **Intrarea `model`** în `agent.yml` (o listă, implicit `claude-opus-5-5`), dată scriptului prin `env:` (`MODEL`).
  Scriptul o judecă în `citesteIntrari`, înaintea oricărui cost, după lista albă `MODELE_RECENZIE` (azi Opus 5.5 și Opus
  5.6): un alt nume, unul scris altfel (cu majuscule, cu spațiu) sau un model mai scump (Fable) se refuză. Lista se
  lărgește doar cu decizia owner-ului.
- **Pachetul agentului, 0.3.354** (era 0.3.333): 0.3.333 nu cunoaște Opus 5.6, deci n-ar fi avut prețul lui, iar
  plafonul (`maxBudgetUsd`) nu s-ar fi ținut. Prima versiune care îl cunoaște e 0.3.354 (21.12).
- **Jetoanele fiecărui model** intră în raport (`randuriFolosire`, din `modelUsage` al SDK-ului): intrarea, cache-ul,
  ieșirea și costul. Un preț pe care SDK-ul nu-l știe (`costBasis: 'unknown'`) se spune, fiindcă atunci și plafonul e
  ghicit.
- **Modelul cerut trebuie să fi răspuns:** dacă nu apare printre modelele din `modelUsage`, raportul o spune. Legătura
  scriptului cu SDK-ul, care nu se poate proba fără cheie, se probează așa la fiecare rulare.
- Implicitul a rămas Opus 5.5 până la decizia owner-ului, după probă (luată în aceeași zi, mai jos).

## Completarea din 22.12.2026: Opus 5.6 implicit, două recenzii pe mașină (felia 3.Bq)

Proba din 22.12 a pus amândouă modelele pe aceleași patru felii. Pe cele trei care mișcă mașina (3.Bn, 3.Bo, 28.9↑f), Opus
5.6 a găsit cinci lucruri importante, iar Opus 5.5 unul singur; două puneau mașina în pericol (freza care cobora după Oprește,
un Z0 scris greșit după octeți pierduți). Pe cititorul catalogului controalelor (10.9↑e-7), Opus 5.5 a găsit trei găuri
latente, iar Opus 5.6 niciuna. La întrebarea sesiunii principale, owner-ul a răspuns „Ambele, pe mașină (Recommended)”:

- **implicitul e Opus 5.6** (`MODELE_RECENZIE`, primul; intrarea `model` a workflow-ului);
- **pe feliile care mișcă mașina** (CAM, G-code, sender), sesiunea principală pornește două recenzii, câte una pe fiecare model
  (`-f model=claude-opus-5-5` și `-f model=claude-opus-5-6`), și unește doar după amândouă. Costul: cam un dolar în plus pe
  o asemenea felie;
- pe restul, o singură recenzie, cu Opus 5.6.

## Mai târziu

Owner-ul a spus că, la final, creditele vor merge în aplicație („pe la final, le vom folosi in aplicatie”): funcțiile
Firebase, cu o cheie separată, ținută în Secret Manager, nu în GitHub. Un ADR al lui, atunci. Batch API (jumătate de
preț) pentru lucrul pe texte (manualul și mesajele în ambele limbi, traducerile roadmap-ului) se poate adăuga pe același
workflow, cu aceeași cheie, la cuvântul owner-ului.
