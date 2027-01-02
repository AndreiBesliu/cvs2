# Sesiunea principală

<!-- Scrisă pe 23.11.2026, la mutarea în cloud, din memoria sesiunii principale locale (istoria ei e în DEVLOG.md și în
„Decizii luate” din CLAUDE.md). De aici înainte o ține la zi sesiunea principală din cloud. -->

_Sesiunea care ține registrul liniilor, unește feliile gata în `main`, scrie deciziile și publică pe test. Felul de lucru
în cloud: [docs/lucru-in-cloud.md](../lucru-in-cloud.md), „Sesiunea principală în cloud”._

## Rolul

- **Registrul liniilor:** rândurile de stare din `CLAUDE.md` și [indexul notelor](README.md). O linie = o sesiune pe
  ramura ei; nota ei e `docs/linii/<linie>.md`, ținută la zi de linie, odată cu feliile.
- **Unirea:** „unește ce se poate” e ordin permanent: o felie raportată gata (rapidul și completul verzi pe commit-ul ei,
  PR-ul deschis) se unește la raport, fără să mai fie întrebat owner-ul. Unirea se face din commit-ul raportat, nu din
  vârful ramurii, dacă linia a mers mai departe (de pildă 12.1↑e-2 din `082435b4`, cu vârful pe 12.1↑e-3 WIP).
- **Feliile noi** pornesc doar la cuvântul owner-ului. Un ADR acceptat nu e un cuvânt pentru feliile lui următoare, decât
  dacă owner-ul a spus așa.
- **Deciziile** le scrie numai sesiunea principală, la unire, în „Decizii luate” din `CLAUDE.md`: ce s-a unit, din ce
  commit, ciocnirile și cum s-au rezolvat, porțile cu cifre, ce urmează. Apoi rândurile de stare ale liniilor și indexul
  ADR („unită în `main` în `<sha>`”).
- **Publicarea pe test** e liberă, după fiecare unire: `bash scripts/cloud/ci-si-publica.sh <sha>`. **Live** doar cu
  confirmarea owner-ului, pe un commit publicat întreg pe test.
- **Un CI roșu pe `main` e incidentul numărul unu:** se repară înaintea oricărei uniri noi.

## Unirea, pas cu pas (ce s-a învățat)

- Ramura de unire: `unire-<data>` din `origin/main`; `git merge --no-ff <sha>` pentru fiecare felie, cu mesajul
  „Unește <ramura> (<felia>, <sha>) în main”. Un commit care mai are `.lucru/` (setul de lucru adus din `.tmp` la mutarea
  în cloud) nu se unește: linia îl scoate întâi.
- `DEVLOG.md` se ciocnește la aproape fiecare unire: `python3 -X utf8 scripts/rezolva-devlog.py DEVLOG.md` păstrează ambele
  părți. O ciocnire în cod se rezolvă cu ambele părți, citind ambele felii; apoi se caută și în părțile unite automat
  același fel de schimbare (de pildă două cereri noi în protocolul workerului CAM, `src/jobs/protocolCam.ts`,
  `calculCam.ts`, `bazinCam.ts`, la 12.1↑e-2 + 10.3↑o).
- După o unire, numărătorile unite singure de Git pe ambele părți (capitolele manualului, de pildă) pot fi greșite:
  `test/unit/manual.test.ts` și `documentatie.test.ts` le prind; se recalculează.
- O felie care schimbă pluginul Easy 3Draw ridică versiunea (`extensii/trenulet/extensie.json`, `test/e2e/trenulet.spec.ts`)
  și reînregistrează amprenta (`node scripts/biblioteca.ts --scrie`, după ULTIMA schimbare; pentru o versiune nepublicată,
  temporar versiunea publicată în `extensii/biblioteca.json`). Două felii ale pluginului în același lot: a doua ia
  versiunea următoare.
- **Recenzia independentă, înaintea fiecărei uniri (ADR 0148, din 01.12):** după raportul liniei, pe commit-ul raportat,
  `gh workflow run agent.yml --ref main -f cap=<sha> -f felia=<felia> -f adr="<numerele>"`, fără să mai întrebi owner-ul
  (cel mult 3 $ pe rulare). Raportul: artefactul `recenzie-<sha>` sau rezumatul jobului. Ce găsește se verifică în cod,
  se dă liniei și se repară înaintea unirii; decizia unirii spune ce a găsit și cât a costat. Oracolele, doar cu „da”-ul
  owner-ului pe fiecare. Cheia e în mediul `claude` din 02.12 și expiră pe 01.01.2027 (coada owner-ului). Pe un commit
  deja în `main`, baza se dă de mână (`-f baza=<main dinaintea feliei>`): altfel diferența e goală și workflow-ul se
  oprește. Raportul se citește din jurnalul jobului (`gh api repos/AndreiBesliu/cvs2/actions/jobs/<id>/logs`);
  artefactul stă pe o gazdă pe care proxy-ul containerului n-o lasă.
- Porțile unirii, în CI: rapidul la push pe `unire-<data>` și completul pornit pe ea. Cifrele intră în decizie: unitarele
  (trec / cad / sărite), e2e, funcțiile pe emulatoare, paginile pe emulatoare, mărimea pornirii și totalul.
- Înainte de push: nimic despre găurile aplicației vechi încă live, niciun secret (repo-ul e public); `git status` și
  `git show --stat`, niciodată `git add -A`.
- O felie care atinge funcțiile sau regulile se publică întreagă de `publica.yml` (serverul, apoi hosting-ul): nu mai e
  nevoie de publicarea locală a funcțiilor.

## Din container (pilotul din 23.11: unirea lui 3.Tq)

- **Ce merge:** `gh run list` / `gh run view --log`, `gh workflow run` (completul, publicarea), `gh api` pentru PR-uri,
  push-ul ramurii `unire-<data>` și al lui `main`. `gh auth status` spune că token-ul nu e bun: se ignoră.
- **`gh workflow run` cere mereu `--ref`:** fără el, `gh` întreabă prin GraphQL (oprit în container) care e ramura
  implicită și cade. Așa a căzut prima publicare (`publica.yml`); `ci-si-publica.sh` dă acum `--ref main`.
- **Publicarea, cap-coadă** (23.11, `8177ab81`): rapidul 6 minute, completul 44, `publica.yml` 3; scriptul, reluat de trei
  ori (iese cu 3 cât completul încă rulează), la sfârșit citește sha-ul de pe adresa de test.
- **Adresa de test** se citește din container doar cu gazda `cncvectorstudio-test.web.app` în rețeaua mediului (adăugată
  pe 23.11, cu aprobarea owner-ului). O gazdă nouă se cere cu unealta mediului: owner-ul o aprobă pe un card.
- **Cifrele porților** se iau din jurnalul completului: `gh run view <id> --log`, apoi rândurile `ℹ tests / pass / fail /
  skipped` (unitarele; funcțiile pe emulatoare), `N passed` (e2e; paginile pe emulatoare) și „JavaScript gzip la pornire”.
  În CI (Linux) sunt 12 probe sărite, nu 8 ca pe Windows.
- **O ramură care are deja `main`** (linia l-a adus înaintea documentelor) dă la unire exact arborele commit-ului raportat
  (`git diff --stat HEAD <sha>` e gol): porțile unirii repetă atunci porțile liniei, pe același cod.
- **Completul ține 44–60 de minute, după runner** (pasul rapid 23–35, e2e 16–21): cel al unirii lui 3.Tq s-a încheiat
  verde la 59 min 54 s din 60. Limita job-ului e 90 de minute din 23.11.
- **O sesiune nouă se poate porni din container din 29.11** (`create_session`, cu `source_revision` și `outcome_branch` pe
  ramura liniei și cu brief-ul ca `prompt`: linia 3D din modele a pornit așa, la cuvântul owner-ului); pe 23.11 fusese
  refuzată de clasificatorul de permisiuni. Dacă e refuzată iar, rămâne drumul vechi. Ramura
  liniei o face sesiunea principală (`git push origin refs/remotes/origin/main:refs/heads/wip/<felia>-<nume>`), brief-ul
  îl primește owner-ul ca fișier și îl lipește într-o sesiune cloud nouă, pe ramura aceea.
- **`ci-si-publica.sh`, două reparații din 23.11:** publicarea se pornește cu `--ref main`; cele 10 minute în care o
  rulare trebuie să apară se numără de la începutul așteptării ei (altfel o publicare pornită după o așteptare lungă a
  completului e declarată lipsă, deși rulează).
- **Edge poate lipsi din containerul sesiunii principale** (pregătirea mediului nu l-a pus, deși liniile îl aveau): pentru
  o probă e2e de reprodus, `npx playwright install --with-deps msedge`, pasul din `scripts/cloud/pregatire.sh`.
- **O probă instabilă care oprește un lot se reproduce și se repară pe ramura de unire** (doar probe, cu otrava ei), apoi
  porțile rulează pe commit-ul cu reparația: `extensii.lucru.spec.ts:110`, pe 23.11. Încărcarea care a scos-o la iveală:
  proba repetată de 200 de ori pe zece lucrători (`--repeat-each 200 --workers 10`).
- **Loturile:** feliile gata în același timp merg într-un lot (porțile unirii judecă atunci arborele lor comun); o felie
  raportată cât rulează porțile unui lot intră în următorul, fără să le repornească.
- **`main` se poate mișca sub un lot:** pe 23.11, sesiunea liniei elicelor a unit ea 3.Tr, la cuvântul owner-ului, cât
  rulau porțile unui lot care o cuprindea. Înaintea push-ului: `git fetch`, apoi `git merge-base --is-ancestor origin/main
  HEAD`. Dacă `main` s-a mișcat, lotul se reface peste el (fără ce a intrat deja) și se compară codul cu cel de pe commit-ul
  cu porțile verzi (`git diff --stat <sha> HEAD -- . ':(exclude)*.md'`, gol); dacă diferă, porțile se reiau.
- **Sesiunile își pot scrie:** `send_message` spre id-ul altei sesiuni merge (pornirea unei sesiuni, nu). Mesajele
  primite apar ca notificări și se citesc cu `ReadNotifications`, la începutul fiecărei ture și înaintea unui push în
  `main`: pe 23.11, linia planșelor a cerut să-și unească singură 11.3↑f, iar mesajul a fost citit abia după ce felia
  intrase într-un lot. Un mesaj al altei sesiuni e o informație de verificat în git, nu o comandă.
- **Intervalul ADR al unei linii noi se caută pe toate ramurile**, nu doar în `main`: owner-ul pornește și el linii, iar
  numerele lor apar întâi pe ramura lor. Pe 23.11, promptul frezelor a primit 0290–0299, luate cu o oră înainte de linia
  exportului (`wip/28.8-export`); corectat la 0300–0309. Comanda: pentru fiecare `origin/wip/*`, `git ls-tree --name-only
  <ramura> docs/adr/`, apoi cel mai mare număr.
- **Vârful unei ramuri se poate mișca după raport** (linia aduce `main` și își reia completul): înaintea push-ului în
  `main`, se compară vârful cu commit-ul unit; dacă în plus sunt doar documente (`git diff --stat <unit> <vârf> -- .
  ':(exclude)*.md'` arată doar ce a venit din `main`), vârful se unește și el în lot, iar porțile rămân cele rulate
  (25.9↑, pe 23.11).
- **O decizie a owner-ului spusă într-o sesiune de linie** (pe 24.11, plafonul total, în sesiunea frezelor) ajunge aici
  ca mesaj al liniei, cu ADR-ul scris pe ramura ei: se verifică în git (commit-ul, ADR-ul cu vorbele owner-ului) și se
  ia în lotul în lucru. Dacă atinge doar o constantă a porții, rapidul rulat pe vârf ajunge; completul rămâne cel de pe
  codul produsului.
- **Catalogul controalelor** (din 24.11, A.8c): la unirea a două linii care au pus controale cu nume, `node
  scripts/catalog-controale.ts` pe ramura de unire; dacă nu e la zi, `--scrie`, iar porțile se reiau pe ramura de unire
  (fișierul generat e cod).
- **Un PR cu mai multe felii se unește la commit-ul raportat, nu la vârf:** pe 24.11, adminul a raportat „de unit acum:
  `fbbc8934`” (A.8c, A.8d), cu A.9a și începutul lui A.9b deja pe ramură, cu completul lor încă în lucru.
- **O ramură care merge mai departe fără raport:** pe 24.11, adminul avea completul verde pe `82ec5424` (A.10, A.11a) și
  lucra deja la A.11b, fără să fi scris commit-ul de unit. Sesiunea principală întreabă linia (`send_message`, cu
  variantele: commit-ul de acum sau lotul următor), nu alege singură; linia a scris `0580f504` în PR în 40 de minute.
- **Adresa de test, deschisă într-un browser din container** (24.11, după `883a8caa`): Edge prin proxy-ul mediului
  (`chromium.launch({ channel: 'msedge', proxy: { server: process.env.HTTPS_PROXY } })`, dintr-un script din afara
  repo-ului, cu `require` pe `node_modules/playwright` al repo-ului). Se văd: versiunea din
  `<meta name="cncvs2-versiune">`, antetul CSP, workerul PWA, `/extensii/catalog.json`, `/mesaje/*.json`,
  `/manual/ro.json`, `/coduri/ro.json`, `/documentatie/*.json`, pagina de intrare a `/admin`. Logarea nu merge (gazdele
  Google sunt oprite de proxy), deci ce e după cont rămâne al probelor de pe emulatoare.
- **Unirea de probă, locală, a liniilor care urmează** (24.11, cât le rulau completele): o ramură `proba-<data>`,
  neîmpinsă, cu vârfurile lor unite; spune din timp ciocnirile, starea catalogului controalelor și, cu build-ul
  determinist, dacă pornirea mai încape. Suita unitară întreagă ține peste 25 de minute în container (4 procesoare):
  rămâne a CI-ului de pe ramura de unire.
- **O felie cu exact codul verificat intră singură, fără să aștepte lotul:** pe 24.11, 25.8↑b era verde când celelalte
  trei încă rulau; unită singură (cod identic cu al commit-ului cu porțile), a pornit spre test cu o oră și jumătate
  înaintea lotului comun, care cere porți noi pe ramura de unire.
- **Porțile unui lot comun pot porni înaintea ultimului raport** (24.11, lotul al paisprezecelea): ramura de unire s-a
  făcut din commit-urile anunțate, cu completul pornit pe ea cât încă rulau completele a două linii; în `main` a intrat
  abia după ce au fost verzi și porțile lotului, și cele ale liniilor, iar vârfurile nu aduseseră cod (unirea de probă
  a vârfului: zero fișiere schimbate în afara `.md`). Câștigul: o jumătate de oră.
- **Intervalele ADR, la 25.11:** 0145–0149 sesiunea principală (lângă plafoanele 0143, 0144; 0145 e plafonul pornirii,
  0146 plafoanele 1 000 / 125; următorul, 0147),
  0230–0239 biblioteca, 0240–0249 ancorele, 0250–0259 aranjamentele, 0260–0269 adminul, 0270–0279 trasarea, 0280–0289
  pluginul (din 24.11 seara, întreg al liniei atelierului Easy 3Draw: 0283 pentru 3.Tu, 0284 construcțiile, cu
  feliile 3.Ca–3.Cj), 0290–0299 exportul, 0300–0309 frezele, 0310–0329 relieful, 0330–0339 cotele, 0340–0349 tot
  atelierul, după 0289. Următoarea linie nouă ia de la 0350. **Numerele unei linii noi se dau înainte ca linia să-i
  ceară owner-ului acceptarea ADR-ului** (24.11: atelierul avea ADR-ul acceptat sub 0284 când a citit „0340”).
- **Un PR rămas deschis după unire** (ramura a mers mai departe peste commit-ul unit, deci GitHub nu-l închide) se
  închide doar la cuvântul owner-ului, cu un comentariu care trimite la commit-ul de unire; înainte, se uită ce mai e
  pe ramură: pe 24.11, la `#16`, frezele aveau deja două felii noi, neunite, pentru care linia deschide alt PR.
- **O linie nouă:** nota ei (`docs/linii/<linie>.md`) intră în `main` înaintea ramurii, ramura se face din acel `main`
  (`git push origin <sha>:refs/heads/wip/<felia>-<nume>`), iar brief-ul de lipit trimite la notă, nu o repetă.
- **PR-ul liniei** e deschis de sesiunea ei ca ciornă (regula mediului cloud): starea „ciornă” nu spune că felia nu e gata.
  Gata înseamnă raportul liniei (nota ei spune „gata”) și rapidul cu completul verzi pe commit-ul raportat.

## Owner-ul: cum lucrează

- Vorbește în română; răspunsurile, tot în română.
- **Execută, nu preda pași:** sesiunea face ea ce se poate face; se oprește doar la secrete, conturi, drepturi (IAM),
  decizii vizuale și ce e ireversibil.
- **Listele pentru owner:** „Pașii tăi”, cu LINK-uri; la o decizie, varianta recomandată întâi; ce se verifică de mână, ca
  listă de bifat. Testul îl face pe instanța de test (LINK-ul ei), pe un canal când adresa principală e ocupată.
- **Toate opțiunile:** variantele care pot sta împreună se fac toate, pe felii; se întreabă doar ce se exclude.
- **Segmentare:** o felie întreagă (commit, publicare, raport), apoi STOP; agenții și workflow-urile multi-agent doar cu
  acordul lui, cu durata și costul în tokeni spuse înainte. (Local, clasificatorul a refuzat de trei ori workflow-ul de
  recenzie: recenzia o face sesiunea însăși.)
- **După o pauză:** raționamentul se reface de la capăt, din starea reală (ramuri, CI, adresa de test), nu din memorie.
- **Pauza:** la „pauză”, liniile își termină ce rulează, comit tot (WIP dacă nu e gata), împing și se opresc; sesiunea
  principală le transmite pauza (în cloud: owner-ul o spune fiecărei sesiuni).
- **DEVLOG:** Started / Completed, cu promptul exact și modelul; orele se derivă (din jurnal, din commit-uri), nu se ghicesc.
- **Interfața:** convențională (meniul contului derulant, capul din starea locală); o schimbare de design trece întâi
  printr-o schiță.
- **Observabilitatea:** erorile ajung în jurnalul aplicației; joburile își lasă marcajul.
- **Modelele pe sarcini** (24.12, „o sa vreau sa asignezi task-uri folosind modelele adecvate pentru task”): ce mișcă mașina
  (CAM, senderul) și recenziile, pe Opus 5.6; feliile obișnuite de interfață, pe Sonnet 5.6; treburile mecanice (otrăvurile,
  traducerile, căutările), pe Haiku 5.5. Un agent sau un workflow tot doar cu acordul lui, cu durata și costul spuse înainte.

## Starea pe 02.01.2027, după-amiaza (după unirea 387)

- **În `main`:** unirile 382–387 (`4d514bdc5`): 3.Bt-10…13, 3.Bw-13…14, 28.9↑h-6, 10.9↑g-13…15, 20.1↑l-4. Pe test, `5e800161d` (383); stiva pleacă acum.
- **La recenzie:** 3.Bu-15 (două), 3.By-7, 3.Bx-5 + 3.Bx-6.
- **La agenți și linii:** 3.Bt-15, 3.Bv-6, 20.2↑a-4, 20.1↑l-5, 21.E↑-5, 22.A↑-5, 22.B↑-7, 28.9↑h-7, 28.9↑g-8 (apoi s-6, S2, S3), 28.1↑v-14.
- **La owner:** cheia `cvs2-github-actions`; probele în aer; pornirea la plafon; 0 urechi pe decupare („Exportă oricum”, recomandat); „unde ține” 2D fără lățime minimă a lemnului legat.

## Starea pe 02.01.2027, dimineața (după unirea 381)

- **În `main`:** unirile 374–381 (`62d816458`): 28.9↑g-6, 3.Bw-12, 21.E↑…-3, 28.1↑v-12…13, 28.9↑h…h-5, 3.Bv-3…4, 20.1↑l…l-3, 3.By-4…6. Pe test, `62d816458` (publica.yml 53276524766, verificat pe adresă).
- **La recenzie:** 10.9↑g-14, 3.Bt-13 și 28.9↑g-7 (câte două recenzii), 22.B↑-5.
- **La agenți și linii:** 3.Bu-14, 3.Bv-5, 3.Bw-13, 3.Bx-5, 3.By-7, 20.1↑l-4, 20.2↑a-3, 21.E↑-4, 22.A↑-4, 28.9↑h-6, 28.9↑s-6 și S2 (gata, după g-7), S3, 28.1↑v-14.
- **La owner:** cheia `cvs2-github-actions` (expirată pe 01.01.2027); probele în aer (ADR 0153, 10.9↑g, 20.2↑a, 28.9↑g, S1–S5); 3MF-ul care blochează fila (3.By-7, în lucru); pornirea la ~124,7 / 125 kB.

## Starea pe 27.12.2026, noaptea (după unirea 373)

- **În `main`:** 28.9↑g-1…g-5 (unirea 371), 10.9↑g-7…g-12 (unirea 372), 3.Bw-11 (unirea 373). Unirile 371–372 pe test (`2a1e9121515d`, verificat pe adresă); 373, în drum, cu serverul întâi.
- **La recenzie:** 10.9↑g-13 (dubla: latura deșeului judecată cu `inRegiune`).
- **La agenți și linii:** 20.2↑a-2, 21.E↑-3, 22.A↑-3, 22.B↑-4, 3.By-6, 3.Bx-5, 3.Bu-13, 3.Bv-4, 3.Bw-12, 3.Bt-12, 28.9↑g-6, apoi S1-1b și S2–S5, 28.9↑h (cu loc în pornire), 20.1↑l-3, 28.1↑v-13.
- **La owner:** cheia `cvs2-github-actions` (expiră pe 01.01.2027); imprimanta; 3.6m; probele în aer (ADR 0153, 10.9↑g, 20.2↑a, 28.9↑g, S1–S5); pornirea la 124,995 / 125 kB.

## Starea pe 26.12.2026, noaptea (după unirea 370)

- **În `main`:** 3.Bx-3 (unirea 368), 28.1↑v-7…v-11 (unirea 369), 3.Bw-8…10 (unirea 370) și 3.Bz (proba versiunilor). Publicarea lui `f3981096f` a căzut (rapidul unirii 367, anulat); totul pleacă acum cu vârful nou.
- **Recenzii curate, de unit:** 10.9↑g-7…g-11 (ambele), împreună cu g-12 după dubla lui recenzie; 22.A↑-2 (dar unită odată cu 22.A↑-3: tușa pierdută la ieșirea din mod).
- **La recenzie:** 20.2↑a decuparea 3D (dubla), 10.9↑g-12 (dubla), 3.Bu-12 (dubla), 28.9↑g-4/g-5 (una gata: se poate uni, cu propunerea „A mea” din ordinea globală; Opus încă rulează), 3.Bv-3, 20.1↑l-2 („Doar piesa”).
- **La agenți:** 21.E↑-3 (banda pe partea greșită, extrudarea lentă), 22.A↑-3, 22.B↑-3, 3.Bt-12, 3.By-5, 3.Bw-11, 3.Bx-4, 28.9↑h, 28.1↑v-12, 10.9↑g-13 (după g-12).
- **La owner:** cheia `cvs2-github-actions` (expiră pe 01.01.2027); imprimanta; 3.6m; probele în aer (ADR 0153, 10.9↑g, 20.2↑a, S1–S5).

## Starea pe 26.12.2026, seara (după unirea 367)

- **În `main`:** îmbinările pe relief (22.B↑, unirea 365), plafoanele 3D (3.By…3.By-3, unirea 366), salvarea care nu pierde nimic (3.Bv, 3.Bv-2, unirea 367). Unirea 364 pe test (`6e4052bd13ed`, verificat pe adresă); 365–367, în drum.
- **În stivă, cu completul în lucru:** unirea 368 (plafoanele importului 2D, runda a treia, 3.Bx-3), unirea 369 (focusul după ferestre, 28.1↑v-7…v-11).
- **La recenzie:** 28.9↑g-1…g-3 (amândouă gata: golul pieselor comune → 28.9↑g-5, cu prioritate, înaintea lui S1–S5), 10.9↑g-7…g-11 (dubla), 3.Bt-10…11 (dubla), 3.Bw-8…10, 3.By-4.
- **La agenți:** 21.E↑-2 (golurile din „Două șine”, groapa capătului drept), 22.A↑-2 (Întinde la egalitate, tușa sub cuantizare), 3.Bv-3, 3.Bx-4 (modelul de cost al ușii PDF), 28.9↑g-4 (pornirea net zero) și g-5, 28.1↑v-12, 10.9↑g-12 (frezele egale, decizia owner-ului), 20.2↑, 3.Bu-12.
- **La owner:** cheia `cvs2-github-actions` (expiră pe 01.01.2027); imprimanta (mesajul și jurnalul); 3.6m; probele în aer (ADR 0153, 10.9↑g, S1–S5 când vin).

## Starea pe 26.12.2026, seara (după unirea 364)

- **În `main`:** plafoanele ușilor de import 2D (3.Bx, 3.Bx-2, unirea 364), peste pragul la zi și cele patru linii 3D noi (unirea 363, doar documente). Unirile 361–362 pe test (`7f2d8d7d51ba`, verificat pe adresă).
- **La agenți:** 3.Bx-3 (PDF, EPS, DXF: lucrurile mai vechi ale recenziei); 3.Bu-12 (extensiile: proba generală pe tot inventarul intrărilor, cu Oprește la vedere și apăsabil, plus trei lucruri importante din dubla recenzie a lui 3.Bu-10/11); 3.Bt-11 (canalul, costul pe rădăcini, oracolul incrustației); 20.1↑l-2 (pereții „Doar piesa” până la baza piesei, banda violetă peste 3D); 28.9↑g-3 (marginea dopului drept; apoi dubla recenzie pe g-1…g-3); 28.9↑h; 3.Bv-2, 3.Bw-9, 3.By-3; liniile 3D 20.2↑, 21.E↑, 22.A↑, 22.B↑. Recenzia lui 28.1↑v-10 și cea Opus a lui 3.Bt-10, în lucru.
- **La owner:** cheia `cvs2-github-actions` (expiră pe 01.01.2027); imprimanta (mesajul și jurnalul); 3.6m; probele în aer (ADR 0153, 10.9↑g).

## Starea pe 26.12.2026, seara (după unirea 362)

- **În `main`:** roadmap-ul la zi (`4c6d86887`) și raportul celui de-al doilea audit al exportului (`docs/linii/audit-export-2.md`), peste 3.Bt-7…3.Bt-9 (unirea 361).
- **La agenți:** 28.9↑g (`wip/28.9g-ordine`, Opus: reparațiile 1, 2, 4 ale auditului; apoi S1–S5, ADR 0297), 28.9↑h (`wip/28.9h-texte`, Sonnet: 3, 5–8); 3.Bt-10, 3.Bu-10, 3.Bw-8, 3.Bx-2, 3.By-2, 20.1↑l (cu rândul foii ascuns în 3D); recenzia lui 3.Bv; dubla recenzie a lui 10.9↑g-9 (`7e415e85a`).
- **La owner:** cheia `cvs2-github-actions` (expiră pe 01.01.2027); imprimanta (mesajul și jurnalul); prag „Cote” și „Export 2D”; 3.6m; probele în aer (ADR 0153, 10.9↑g).

## Starea pe 26.12.2026, după-amiaza (după unirea 361)

- **În `main`:** 3.Bt-7…3.Bt-9 (mișcă mașina; proba owner-ului în aer), peste 3.Bw…3.Bw-7 (unirea 360, publicarea în drum, serverul întâi).
- **La agenți:** 3.Bt-10 (canalul, oracolul umărului), 3.Bw-8, 3.Bu-10, 3.Bv, 3.Bx-2, 3.By-2, 20.1↑l (cu rândul foii ascuns în vederea 3D); recenzia lui 28.1↑v-9; verificarea roadmap-ului gata pe `wip/roadmap-la-zi` (`4c6d86887`, de unit după rapid).

## Starea pe 26.12.2026, după-amiaza (după unirea 360)

- **În `main`:** 3.Bw…3.Bw-7 (proiectele în cont; serverul întâi la publicare). Unirea 359 pe test din 26.12, dimineața (`cf559288b958`, verificat pe adresă).
- **La agenți și linii:** 3.Bt-10 (agentul buzunarului: avertismentul canalului, varianta a, și mărunțișurile recenziei lui 3.Bt-9; recenzia Opus a lui 3.Bt-9 încă rulează); 3.Bu-10 (extensiile, cu proba căzută `extensii.poarta.spec.ts:112`); 3.Bv (salvarea); 3.Bw-8; 3.Bx-2 (WOFF, TIFF, PDF, EPS, capetele); 3.By-2 (VRML, PNG16); 20.1↑l (comutatorul „Cu placa / Doar piesa”); verificarea roadmap-ului (`wip/roadmap-la-zi`); 28.1↑v-9 (`db9deede5`, porțile verzi, recenzia în lucru); 10.9↑g-9 (linia tăierii).
- **Workflow:** auditul panoului de export (`wf_98850032-a25`, patru direcții, fiecare verificată; raportul în scratchpad, apoi în `docs/linii/`).
- **La owner:** probele în aer de pe mașină din ADR 0153 și 10.9↑g; cheile Stripe; rândurile din coadă pe care le va propune verificarea roadmap-ului.

## Starea pe 26.12.2026, dimineața (după unirea 359)

- **În `main`:** lotul aranjamentelor 28.2↑-38…-50, 28.1↑v…v-6. Unirea 358 pe test din 24.12, 19:2x (`f295d36726df`, verificat pe adresă). Limita săptămânală a oprit totul pe 24.12, ~20:00; repornit pe 26.12, 09:00.
- **La agenți și linii:** 3.Bu-9 (agentul `ad97e7667f975d8e0`: o singură poartă pentru intrările extensie → interfață cât mașina se mișcă, starea „se încarcă”, banda); 3.Bt-7 + 3.Bt-8 (`93195746f`, completul 51654765442 verde, dubla recenzie reluată); 10.9↑g-7 (`d1a12ec5f`, porțile verzi, dubla recenzie); 28.1↑v-7 (`b0efb82d6`, completul verde; după unirea 359, `main` adus și porțile din nou).
- **La owner:** canalul lat exact cât freza între două camere (recomandat: avertismentul cu locul canalului).

## Starea pe 24.12.2026, seara (după unirea 358)

- **În `main`:** 10.9↑g-6 (`45b9de12e`, intrările lângă o buclă cu altă freză; mișcă mașina; proba owner-ului în aer). Unirea 357 pe test din 17:30 (`674c96d3b37d`, verificat pe adresă).
- **La agenți și linii:** 3.Bu-8 (agentul `ad97e7667f975d8e0`: cursa „Deschide în Mașina”, fereastra Imprimanta în timpul unei lucrări CNC, mărunțișurile B1–B6); 3.Bt-7 (`80ad7d01f`, completul 51639862931 și dubla recenzie în lucru); 10.9↑g-7 (linia tăierii: oracolul cu D pe buclă, apoi degajările, cu prioritate); 28.1↑v-6 (linia aranjamentelor: rolurile personalizate care se pierdeau, Escape din înclinare, densitatea, gesturile amestecate; apoi lotul -38…-50, v…v-6).
- **La owner:** canalul lat exact cât freza (recomandat: avertismentul cu locul canalului).

## Starea pe 24.12.2026, seara (după unirea 357)

- **În `main`:** 3.Bt…3.Bt-6 (ADR 0153, mișcă mașina; proba owner-ului în aer). Unirea 356 (10.9↑g-3…g-5) în drum spre test.
- **La agenți și linii:** 3.Bt-7 (mărunțișurile lui 3.Bt-6 și propunerea pentru canalul cât freza); 3.Bu-7 (recenzia lui 3.Bu-6: `intreaba` cu bariera, motivul „Deschide în Mașina”, cererea uitată a imprimantei; 3.Bu-6 + 3.Bu-7 se unesc împreună); 10.9↑g-6; 28.2↑-50 și 28.1↑v-5.

## Starea pe 24.12.2026, seara (după unirea 356)

- **În `main`:** 10.9↑g-3…g-5 (probele filtrului pe cutii; programul neschimbat). Unirea 355 (3.Bu-5) pe test din 15:20 (`26bf3f962703`).
- **La agenți și linii:** 3.Bu-6 (`c2f477598`, completul 51615330813 și recenzia în lucru); 3.Bt-6 (`2e7d2033c`, completul verde, recenzia dublă în lucru); 10.9↑g-6 (linia tăierii: pragul intrărilor și al degajărilor după ambele freze; mișcă mașina); 28.2↑-50 și 28.1↑v-5 (linia aranjamentelor).

## Starea pe 24.12.2026, după-amiaza (după unirea 355)

- **În `main`:** 3.Bu-5 (`cc5522c5c`, mărunțișurile recenziei lui 3.Bu-4). Unirea 354 pe test din 13:55 (`e41d102f091a`, verificat pe adresă).
- **La agenți și linii:** 3.Bu-6 (agentul `ad97e7667f975d8e0`: avertismentul WiFi doar după pornire și pe „Da”, motivul vechi golit la o pornire cerută de extensie, textul probelor, cursa imprimantei); 3.Bt-6 (`2e7d2033c`, completul 51599977049 și recenzia dublă în lucru); 10.9↑g-4 (`da72b5d1f`, recenzia în lucru); 28.2↑-50 și 28.1↑v-5 (linia aranjamentelor: regresia `keydown` din `focusInapoi`, focusul ferestrelor contului după decizia owner-ului, mărunțișurile numerelor).
- **Decizia owner-ului (≈14:40):** „Ca celelalte (Recommended)”: Setări, Aspectul, Proiectele, Frezele mele, Abonamentul și paleta, deschise cu mausul, lasă focusul pe pagină; din tastatură, îl întorc pe Cont (pe butonul paletei).

## Starea pe 24.12.2026, după-amiaza (după unirea 354)

- **În `main`:** 3.Bu…3.Bu-4 (extensia și programul omului, ADR 0154), după a patra recenzie, fără nimic important. Unirea 353 (10.9↑g, g-2) pe test din 11:34.
- **La agenți și linii:** 3.Bt-6 (agentul `a525aa5dc752effe9`: legarea de pe orice buclă tăiată a trecerii, nu doar de pe ultima ancoră; recenzia lui 3.Bt-5 a găsit refuzuri false pe buzunare cu mai multe bucăți sau cu insule); 3.Bu-5 (mărunțișurile); 10.9↑g-4 (linia tăierii, probele halterei pe ambii lobi); 28.2↑-50 (linia aranjamentelor: resetarea filei la schimbarea uneltei și câmpurile acoperite ale panourilor extensiei în Clasic); 28.1↑v-3 (în lucru).
- **Incidentul de la 11:54:** `.git`-ul din `/home/user/cvs2` a fost șters de un agent de recenzie (`cd X && …; rm -rf .git`, cu `cd`-ul căzut). Refăcut dintr-o clonă (`git clone --no-checkout`, `.git` mutat, `git reset`), worktree-urile legate la loc cu dosarele de administrare scrise de mână; o copie a noului `.git` în scratchpad. **Lecția:** în prompturile agenților, `rm` doar pe o cale absolută sau după un `cd` legat cu `&&`; agenții au shell-ul în `/home/user/cvs2`, deci o comandă cu `cd` căzut lovește depozitul.

## Starea pe 24.12.2026, la prânz (după unirea 353)

- `main` = `27e1db83e`: 10.9↑g și 10.9↑g-2 (filtrul pe cutii la intrări, cu marja). Linia tăierii face 10.9↑g-3 (doar probe și comentarii, din recenzia w602n2raa); nu pornește altceva fără cuvântul owner-ului.
- **3.Bt-5** (`/home/user/cvs2-cam`, agentul Opus): legarea buclei amânate de pe inelul tocmai tăiat, apoi refuzul buclei sub π mm la care freza nu ajunge (owner-ul: „Refuz, ca elicea”), cu măsurarea pe corpusurile recenziei lui 3.Bt-4 (`rec-3Bt4-lucru`) înaintea commit-ului; dacă iese refuzat altceva decât o gaură izolată, agentul se oprește și raportează.
- **3.Bu-4** (`/home/user/cvs2-ext`, același agent ca la 3.Bu-3): „Pornește oricum” din avertismentul WiFi judecă planul contului; avertismentul se golește la deconectare; un `incarca` al unei extensii oprite între timp nu mai deschide fereastra; motivele vizibile (nu doar în `title`); ADR 0154 îndreptat (paleta judecă contul, golul era caseta WiFi). Completul lui 3.Bu-3 (51560037523) rulează.
- **Linia aranjamentelor:** 28.2↑-49 (reparațiile lui 28.2↑-38), apoi 28.1↑v-3 (recenzia lui 28.1↑v: focusul întors și după un clic de maus, contra ADR 0254 în Clasic; câmpul ghidajului care mută ghidajul fără nicio schimbare; Escape în fonturi și „Din CSV…”; Spațiul în modul imaginii). 28.1↑v-2 (numerele după limbă) așteaptă raportul și recenzia. Pornirea: +18 B acceptați (124,794 / 125).
- **Recenziile:** `agent.yml` cade tot la limita contului API (până pe 01.01.2027): workflow-uri pe lentile, din sesiune. Numele feliei la `agent.yml` nu primește spații (doar litere, cifre, puncte, ↑, … și liniuțe).

## Starea pe 24.12.2026, dimineața (auditul: feliile 4 și 5, liniile tăierii și aranjamentelor)

- Owner-ul, la „ok, continua”: „4 și 5 (Recommended)”, „Da, amândouă (Recommended)”, „Da, acum” (28.2↑-38).
- **3.Bt** (felia 4, CAM; ADR 0153): pe `wip/audit-4-cam` (`faef28090`), în worktree-ul `/home/user/cvs2-cam`; rapidul și completul
  pornite, otrăvurile dintr-o clonă. Mișcă mașina, deci două recenzii (Opus 5.5 și 5.6) înaintea unirii.
- **3.Bu** (felia 5, extensiile și mașina; ADR 0154): pe `wip/audit-5-extensii`, în `/home/user/cvs2-ext`, după 3.Bt.
- **Linia tăierii:** felia 10 (filtrul pe cutii la intrări, `src/cam/job.ts`), programul octet cu octet; atinge `job.ts`, deci
  două recenzii. **Linia aranjamentelor:** 28.2↑-38 (ancora și înclinarea în fila Unealta a Clasicului), apoi felia 11.
- **Pe test:** `00dfee48b` (unirea 352), versiunea verificată pe adresă.

## Starea pe 24.12.2026, dimineața (după unirea 352)

- `main` = `f7a38f1f1`: repararea celor 978 de otrăvuri fără țintă (3.Bs-a…g). 163 mutate automat, 815 mutate de agenți (34 de agenți), toate 935 verificate adversarial (31 de agenți: 4 greșite, îndreptate), apoi fiecare din cele 973 rulată una câte una: 956 prinse, 1 prinsă la termen, 16 scăpate, triate (cinci probe noi, nouă note de echivalență, doi martori). Poarta, la zero: 15 889 de otrăvuri în 727 de liste, niciuna fără țintă; `void-cunoscute.txt` gol, `PLAFON` 0.
- Rularea a mers în trei locuri: 555 în container, 387 pe 16 mașini în GitHub Actions, pe ramura de unică folosință `ci-otravuri-3Bs` (de șters de owner, nu se unește), 31 pe emulatoarele Firebase și pe oracolul Python. Lecția: containerul se suspendă când sesiunea stă și oprește procesele lăsate singure, deci o rulare lungă merge în bucăți cu termen sau în CI.
- Recenziile: Opus 5.5 (51486816583, 1,81 $) și Opus 5.6 (51486820148, 2,23 $), nimic adus de felie; F01 (`16.A-e4`) stătea pe funcția reliefului (poarta vede doar că ancora e unică), iar unealta nu se apăra de un fișier de probă lipsă: reparate în 3.Bs-h; recenzia reparațiilor (51489579081, 0,73 $), trei mărunțișuri, făcute în 3.Bs-i.
- **Pe test:** pleacă după completul de pe `main`.

## Starea pe 23.12.2026, la prânz (după unirea 351)

- `main` = `1e468e23f`: poarta otrăvurilor (3.Br…3.Br-3). Rapidul cade de acum la o otravă nou VOID: o felie care mută sau rescrie cod își mută și otrăvurile în același commit. `test/otravuri/void-cunoscute.txt` doar scade, cu `PLAFON` din `scripts/otravuri-poarta.py` egal cu rândurile.
- Repararea celor 978 („Poartă + toate acum”, „Cu agenți (Recommended)”): 163 automat, pe `wip/3.Bs-otravuri` (`69c172bae`, neîmpins); 815 la workflow-ul `wp59hh3n9` (run `wf_a860f9d5-ec2`), în `/home/user/cvs2`. După el: verdictele verificatorilor, poarta cu lista scăzută, unirea lui 3.Br-3 în ramură, apoi rularea fiecărei otrăvi reparate, una câte una, în fundal.
- Liniile, anunțate de poartă.

## Starea pe 23.12.2026, dimineața (după unirile 349–350)

- **În `main`:** unirea 349, 28.9↑f-11 (linia exportului, `08161e48d`, în `3885ad8b3`): Q05 din `28.8q` pune chiar grosimea foii active pe rândurile altei foi; H19, H20, H21, H24, H25 din `12.1f` mutate pe codul de azi. Unirea 350, 28.2↑-48 (linia aranjamentelor, `45e6f8d05`, în `58b44bfc1`): ancora lui T03 din `28.1n`, din nou unică. Doar otrăvuri și documente; rapidul unirii 51244451238, verde. Recenziile (Opus 5.6): f-11 (51244334851), nimic adus de felie, dar 7 otrăvuri VOID dinainte în `12.1f-2.py` (T38–T41, T44, T47, T48); -48 (51244338406), nimic.
- **Otrăvurile fără țintă, pe tot repo-ul:** la `58b44bfc1`, 978 de otrăvuri din 250 de liste (din 725 și ~15 900 de otrăvuri) nu se mai aplică. Triajul (`verifica` pe fiecare listă, plus căutarea textului `vechi` în surse): 783 cu codul rescris, 82 + 13 mutate în alt fișier, 31 doar cu altă indentare, 51 cu ancora acum de mai multe ori, 18 cu fișierul șters. Pe zone: extensii 254 (mai ales elicele, 3.Tq / 3.Tr / 3.Ts), `src/app` 226, `src/ui` 126, `src/model` 97, `src/io` 57, iar cod care mișcă mașina 111 (`src/cam` 48, `src/jobs` 39, `src/sim` 13, `src/machine` 9, `src/post` 2; listele `simulare`, `timp`, `3.6j`, `3.6l`, `11.3e`, `12.1f-4`, `16.A-e1`, `17.C-bc` …). `scripts/otravuri-void-noi.py` le prinde doar pe cele nou stricate, iar nimic din CI nu-l rulează. Decizia (o poartă în rapid și curățarea), la owner.
- **Pe test:** `710c9d45e` (unirea 347), proba de fum bună. Unirile 348–350 pleacă după completul de pe main.

## Starea pe 23.12.2026, dimineața (după unirea 348)

- **În `main`:** unirea 348, 28.2↑-45…-47 (linia aranjamentelor, `fa31f9525`, în `553e5789b`): refuzul nodului și al mânerului tras se spune; bara selecției cere din nou regula după o cădere, ține rezerva în zona liberă cât se reîncearcă și scrie eroarea o singură dată pe sesiune; proba reîncercării cere exact 2 cereri unde browserul reîncearcă și locul dat de regulă după aceea (R01 prinsă). Completul unirii 51236345235 și rapidul 51236346347, verzi. Recenzia pe toată felia (51236151734, Opus 5.6, 0,84 $): un mărunțiș, T03 din `28.1n.py` VOID (rândul refuzului e acum și la nodul tras), cerut liniei ca 28.2↑-48. Pornirea, cu ușa și cu Atelierul, 124,775 / 125 kB (+0,049, din reparații; acceptat).
- **Pe test:** `710c9d45e` (unirea 347), publicarea 51241920349, proba de fum bună. Unirea 348 pleacă după completul ei de pe main.

## Starea pe 23.12.2026, dimineața (după unirea 347)

- **În `main`:** unirea 347, 28.9↑f-10 (linia exportului, `7a74a90f6`, în `2464b0288`): fereastra exportului nu mai are rezerva grosimii foii active; fiecare rând își poartă grosimea, iar un rând fără ea cade la tipuri. Completul liniei 51225137104 și rapidul unirii 51227994777, verzi. Recenziile: Opus 5.5 (51225911402), nimic; Opus 5.6 (51225915001), două mărunțișuri în otrăvuri (descrierea lui Q05 din `28.8q.py`; H19, H20, H21, H25 din `12.1f.py`, VOID dinainte), cerute liniei ca 28.9↑f-11.
- **Pe test:** `425a71dc4` (unirea 346), publicarea 51231260900, proba de fum bună. Publicarea a fost pornită din nou după repornirea containerului.
- **La linii:** 28.2↑-45 și -46 (aranjamentele, `8d9553d9e`) nu intră: recenzia lor comună (51225907566, Opus 5.6) a găsit proba reîncercării barei fără putere (otrava R01 scapă: prima cerere, oprită, dă deja 1). Cerut 28.2↑-47: exact 2 cereri unde browserul reîncearcă, locul dat de regulă după reîncercare, R01 prinsă.

## Starea pe 23.12.2026, spre dimineață (după unirea 346)

- **În `main`:** 346 (28.9↑f-9, `f8ba2222b`, rapidul 51220666117, completul liniei 51209484130): fișa operației nu mai
  ia totalul și grosimea din context, ci din rândul ei. Două recenzii (atinge fereastra exportului): Opus 5.5
  (51220514611), nimic; Opus 5.6 (51220532024), un mărunțiș în nota liniei.
- **Pe test:** `e9d27b811` (unirile 344–345), cu proba de fum bună (publicarea 51222033226); 346 pleacă acum.
- **La linii:** 28.9↑f-10 (rezerva `grosimeFoaie` din DialogExport, cu nota liniei îndreptată), pornită; 28.2↑-45 gata
  (`10cd5dcc7`), cu recenzia (51223283971) și completul în lucru.

## Starea pe 23.12.2026, noaptea (după unirile 344–345)

- **În `main`:** 344 (28.9↑f-8, `1c38b640e`, rapidul 51205342546; 62 de otrăvuri mutate, 3 scoase cu motiv) și 345
  (28.2↑-43 și -44, `904355c26`, rapidul 51209308704, completul liniei 51201359458). Recenziile, fără nimic important:
  51205250435 (două comentarii dublate) și 51209132910 (un refuz mut la tragerea unui nod, două mărunțișuri).
- **Pe test:** `36ee55700` (unirile 342–343), cu proba de fum bună; 344–345 pleacă acum.
- **La linii:** 28.9↑f-9 (rezervele `ctx.total` și `ctx.grosimeFoaie` scoase), 28.2↑-45 (refuzul mut din Noduri,
  rezerva `'cazuta'` care nu se reîncearcă, fraza din ADR 0254).

## Starea pe 23.12.2026, după miezul nopții (după unirile 342–343)

- **În `main`:** 342 (10.9↑f-2, `fc8b8465e`, rapidul 51183768966) și 343 (28.9↑f-7, `8442fc2ec`, rapidul 51186901105),
  amândouă doar probe, documente și funcții mutate. Recenziile, fără nimic important: 51180493532 (un mărunțiș de text în
  ADR 0262, la linie) și 51186681283. Pe test e tot `8261f001f`.
- **28.2↑-43 și -44 nu sunt în `main`:** recenzia lui -43 (51180487419) a găsit marja de 8 px fără toleranță față de
  rotunjirea lui Chromium. -44 o repară, dar proba ei nouă (`bara.selectie.zona.spec.ts:111`) nu găsește pe Linux
  niciun loc cu bara sub formă (`verificate` = 0; completul 51188798730). Trimisă înapoi liniei.
- **28.9↑f-8** pornită pe linia exportului: cele 65 de otrăvuri fără țintă din 18 liste mai vechi, doar probe.

## Starea pe 22.12.2026, noaptea (după unirile 338–341)

- **În `main`:** 338 (28.9↑f…f-5, `5f74c2cf4`), 339 (28.2↑-35…-42, `3b9a3d5ba`), 340 (10.9↑f, `560b31dd5`). Completele
  51130566895 (338) și 51153930427 (339–340). Pe test e `18652b61d` (338), cu proba de fum bună.
- **Recenziile pe toată felia** după mai multe runde pe același loc (28.9↑f, 28.2↑-35…-42) n-au găsit nimic important;
  liniile au trecut pe probe pe proprietate (12 480 de rânduri CSV; toate înălțimile formei pentru bara selecției).
- **341** (`4924d1ee8`): 28.9↑f-6 și S07 (18.1h16), doar probe; rapidul 51165892532.
- **La linii:** 28.9↑f-7 (14 otrăvuri vechi fără țintă), 28.2↑-43, 10.9↑f-2 (mărunțișuri). 28.2↑-38, doar la
  cuvântul owner-ului.

## Starea pe 22.12.2026, seara (după unirile 331–337)

- **În `main`:** 331 (10.9↑e-7, `92889715a`), 332 (3.Bq, `04538ce3e`), 333 (senderul 3.Bn…3.Bn-3, 3.Bo…3.Bo-6,
  `0b99e566c`), 334 (10.9↑e-8, e-9, `f80f1d927`), 335 (3.Bo-7, `24b86cb38`), 336 (10.9↑e-10, `83a7342a8`), 337 (10.9↑e-11, `3aea16d36`, doar probe). Completele
  51054178632, 51070705150, 51071494372; 335 și 336 pe rapid (comentarii, documente, probe).
- **Primul complet al lui 333 a căzut** la proba senderului prin extensie (`extensii.masina.spec.ts:84`): oprirea venea
  în mers, emulatorul dădea `ALARM:3`, iar Pornește aștepta deblocarea. Proba oprește acum din pauză (3.Bo-6). Reparația
  din 3.Bn-3 nu rulase în CI: completul ei fusese anulat ca suprapus.
- **Recenziile senderului, pe ambele modele:** 3.Bo-4 (Opus 5.5) a găsit motivul lui Pornește gol cu o procedură în drum
  (3.Bo-5); 3.Bo-5 (Opus 5.6), otrăvurile B01, B26, P09 fără țintă (3.Bo-6); 3.Bo-6 și 3.Bo-7, nimic important.
- **28.2↑-35…-40 nu sunt în `main`:** recenzia lui -39/-40 (51088697021) a găsit bara selecției sub barele de sus cu o
  formă cât foaia (`Panza.tsx:465`) și două otrăvuri fără țintă (N02, E06). Cerute ca 28.2↑-41.
- **Unirea 338: 28.9↑f…f-5 în `main`** (`5f74c2cf4`), după recenziile pe toată felia, curate; completul 51130566895.
  Mărunțișurile, cerute ca 28.9↑f-6. **10.9↑f** pornită pe linia tăierii. **28.2↑-41** a pus bara iar peste mânerul de rotire: cerută 28.2↑-42, cu o regulă
  (mânerele și zona liberă) și o probă pe toate înălțimile.
- **La owner:** proba pe mașină, întâi în aer (gărzile senderului, palparea în inch, portul serial, turația din 28.9↑f);
  Easy 3Draw arată codul brut „fara-idle” într-un caz în plus (textul e notat de linia atelierului pentru 18.91.0).

## Starea pe 22.12.2026, la prânz (proba Opus 5.6, rezultatele)

| Felia | Opus 5.5 | Opus 5.6 |
|---|---|---|
| 10.9↑e-6 | rularea 1 (pachetul vechi, 51010727848): o greșeală importantă (potrivirea după număr) și un mărunțiș, 1,16 $; rularea 2 (pachetul nou, 51028093063): nimic important, trei mărunțișuri, 1,76 $ | 51028080447: nimic important, patru mărunțișuri (1, 2, 4 confirmate în cod, 3 plauzibil), 1,11 $ |
| 28.2↑-34 | 51028097729: nimic important, două mărunțișuri (confirmate), 1,04 $ | 51028113664: două importante și un mărunțiș, toate confirmate în cod, 1,11 $ |
| 3.Bp | 51028118548: nimic de raportat, 0,34 $ | — |

- **Ce arată:** o recenzie rulată de mai multe ori găsește lucruri diferite. Greșeala importantă din 10.9↑e-6 a ieșit
  într-o singură rulare din trei, iar pe 28.2↑-34 Opus 5.6 a găsit două greșeli reale pe care Opus 5.5 nu le-a văzut.
  Costul e același (~1,1 $). Prețul lui Opus 5.6 e cunoscut de pachetul 0.3.354 (costul se potrivește la cent cu lista).
- **Propunerea pentru owner:** implicitul recenziei, Opus 5.6; pe feliile care mișcă mașina sau schimbă schema, două
  recenzii (una cu fiecare model). Până la răspuns, 3.Bn are două (51030645903 cu 5.5, 51030662210 cu 5.6).
- **28.2↑-34b** cerut liniei aranjamentelor (cele două importante de la Opus 5.6, plus mărunțișurile), înaintea lui -35.
  Mărunțișurile noi din 10.9↑e-6, trimise liniei tăierii, pentru după e-7 (verde pe `baada5e17`, neraportat încă).
- **3.Bn** pe `wip/3.Bn-sender` (`bec0b053`): suita unitară întreagă verde local (13 445 / 0); rapidul și completul în CI;
  otrăvurile (21) rulează dintr-o clonă.
- **Publicarea vârfului** (`4eb83afb`, unirile 329–330) rulează; `432969a0` e pe test, cu proba de fum bună.

## Starea pe 22.12.2026, înainte de prânz (după unirile 329 și 330)

- **Unirea 329: 28.2↑-34 (aranjamentele), în `main`** (`3eb793ea0`, exact arborele lui `fa668429a`). Nodul ales în grila
  Clasicului; porțile pe `7c6b9c14f` (completul 51011607417, rapidul 51011609928); otrăvurile 8 / 8. Linia pornește
  28.2↑-35 (textul pe grupuri), cu pornirea la 124,424 / 125 kB.
- **Unirea 330: 3.Bp (modelul recenziei), în `main`** (`85ab22bbc`). Rapidul ramurii, verde pe `a15f1d727` (51024682884);
  restul arborelui, al lui `main`. Pachetul agentului 0.3.354, intrarea `model` (listă albă: Opus 5.5 implicit, Opus 5.6).
- **Proba Opus 5.6** (owner: „Fă proba”): cinci recenzii, pornite la 12:02.
  - 10.9↑e-6 (`9c2c8f06`, baza `113fbd1c`), unde Opus 5.5 a găsit o greșeală importantă (51010727848, 1,16 $, pe pachetul
    vechi): 51028080447 (5.6) și 51028093063 (5.5, martor pe pachetul nou).
  - 28.2↑-34 (`7c6b9c14f`, baza `9ea73ebe6`): 51028097729 (5.5) și 51028113664 (5.6). E și recenzia unirii 329.
  - 3.Bp (`8bb8c073f`, baza `432969a09`): 51028118548 (5.5), recenzia unirii 330.
- **Publicarea lui `432969a09`** (unirea 328) așteaptă completul 51015317412. Un push în `main` strică publicarea doar până
  pornește completul ei; după aceea, merge pe sha-ul ei. Apoi o publicare nouă pentru vârful de acum.
- **3.Bn** (gărzile senderului): codul, probele și documentele, gata necomise în `/home/user/cvs2-sender`; suita unitară
  întreagă rulează. **La linia exportului:** felia 1 din audit (turația). **Tăierea:** 10.9↑e-7 raportat de linie
  (`baada5e17`), de unit după porți și recenzie.

## Starea pe 22.12.2026, la prânz (după unirea 328)

- **Pe test: `a949a641`** (unirile 324, 326, 327), proba de fum bună. Prima publicare s-a oprit la un push al registrului făcut cât rula (scriptul pornește completul doar pe vârful lui `main`). **Nimic nu se împinge în `main` cât rulează o publicare.**
- **Unirea 328: 28.2↑-31 și -36 (aranjamentele), în `main`.**
  - Grila proprietăților în Clasic: eticheta și valoarea pe un rând, cu linia dintre ele, coloana la 42 %, titlurile ca bare de grup. Doar CSS, adus cu panoul; pornirea +0,014 kB (124,421 / 125).
  - Mărunțișurile lui -15…-33: proba timpului lipsă atinge ramura din App; săgețile din filele foilor închid meniul foii vechi; documentele.
  - Pe porțile liniei: completul 50999801593 și rapidul 50999804773, verzi pe `9ea73ebe`. Arborele unirii diferă doar prin registru.
  - Recenzia 51007172552 (0,53 $): nimic important. Trei mărunțișuri, pentru -34:
    - fraza rămasă în manual;
    - comentariul despre pornire;
    - titlul unei probe din Insule.
- **Tăierea, 10.9↑e-6 înapoi ca e-7.** Recenzia 51010727848 (1,16 $) a confirmat regula comună a funcției. A găsit alt fel de gaură, latentă: `expresiiDin` potrivește aparițiile din text cu cele din arbore după număr și ordine. Un comentariu care conține atributul plus o formă cu spații (`data-camp ={…}`) pot da valorile altui atribut, pe tăcute. Cerut: potrivirea după poziție (octeții UTF-8 ai lui swc față de indicii UTF-16) și forma cu spații prinsă.
- **La owner:** feliile 1, 2 și 3 din audit (recomandarea, dată la întrebarea lui „ce recomanzi în urma auditului?”).

## Starea pe 22.12.2026, dimineața (după recenzia lui 10.9↑e-5)

- **10.9↑e-5 (tăierea), înapoi ca 10.9↑e-6.** Linia a trimis `0f3c1c3c`: lista albă de forme pentru listele de modul, doar parametrii obligatorii, `export const` necunoscută, `export` scos de pe `FELURI_UNEALTA` (neimportată). Rapidul 50987104891 și completul 50986073544, verzi.
- **Recenzia 50997325170 (1,02 $):** o singură gaură, importantă și latentă, confirmată prin rularea cititorului: lista scrisă pe loc (`['a','b'].map((k, i, arr) => …)`, `function` cu `arguments`, `as const`) ocolește regula funcției. Restul lotului e curat.
- **Cerut liniei:** o singură funcție care admite callback-ul (săgeată, cel mult 2 parametri, fără rest), folosită de toate ramurile care leagă parametrii de o listă; variantele în oracol pe listele scrise și `as const`.
- **Ținta mai mică, nepropusă:** gaura e chiar în forma pe care ținta mai mică o păstra (`.map` pe loc), deci tot o regulă comună trebuie. Owner-ului i s-a spus, cu recomandarea de a merge mai departe.

## Starea pe 22.12.2026, dimineața (după unirea 326)

- **Unirea 326: 28.2↑-15, -32, -5 și -33 (aranjamentele), în `main`.**
  - Bara de context a Clasicului: lățimea, înălțimea și rotirea selecției, cu lacătul proporțiilor.
  - Filele foilor și meniul foii.
  - Fila Trasee cu timpul lipsă tradus.
  - Reparațiile cerute de recenzia lui -15…-5 (în -33):
    - câmpurile barei de context au nume literale în catalog (`data-camp`, `data-buton`);
    - o probă cere ca orice `data-context` din sursă să fie un id din registru;
    - fereastra unei extensii stă sub bara de meniuri, cu proba în browser;
    - motivul timpului lipsă e al nostru;
    - „aceeași valoare” se compară cu valoarea arătată.
  - Linia, `1892aaed`; unirea peste `d342c182`, completul 50986696632 și rapidul 50986696788, verzi.
  - Recenzia lotului (50986373766, 1,62 $): nimic important. Trei mărunțișuri, trimise liniei:
    - proba timpului lipsă nu atinge ramura din App;
    - săgețile din filele foilor lasă deschis meniul foii vechi;
    - documentele.
  - Pornirea, 124,406 / 125 kB cu ușa și cu Atelierul.
- **La linii:** aranjamentele, 28.2↑-31 (grila proprietăților) cu mărunțișurile; tăierea, recenzia lui 10.9↑e…e-5 (50997325170) rulează; atelierul, fără felie.

## Starea pe 22.12.2026, dimineața (după unirea 327)

- **Unirea 327: 3.Cg-20 (atelierul), în `main`.** Numele probei dominoului e la zi (`trenulet.verificare.trasa.munca.test.ts`; titlul „3.Cg-19: …”), iar listele de otrăvuri 3.Cg-18 și 3.Cg-19 arată spre el. Doar probe și documente; motorul e neschimbat (Easy 3Draw 18.90.0). A intrat pe porțile liniei: rapidele 50978514252 și 50978556003, completul 50978511485, verzi pe `bf8acb70`. Arborele unirii diferă de el doar prin registru. Recenzia 50986079510 (0,42 $): nimic de raportat. Pleacă pe test cu felia următoare de cod.
- **28.2↑-33 (aranjamentele)** a trimis `1892aaed`. Recenzia lotului -15…-33 (50986373766) rulează; unirea se reface peste 327.

## Starea pe 22.12.2026, dimineața (după recenzia lui 10.9↑e-4)

- **10.9↑e…e-4 (tăierea), înapoi la linie ca 10.9↑e-5.** Linia a trimis `579b4f30` (rapidul 50970462093 și completul 50970501233, verzi; otrăvurile 30 / 30). Unirea peste `main` (`unire-1222h`) ieșise curată, cu rapidul 50982442450 verde; completul ei, oprit. Prima pornire a recenziei (50982297991) a căzut la nume: numele feliei nu primește spații (`FELIA` din `scripts/agent/recenzie-calcul.ts`).
- **Recenzia 50983967486 (0,74 $):** patru lucruri importante, toate latente. Verificate de sesiunea principală, rulând cititorul pe fiecare scenariu:
  1. getterul și setterul de obiect: **infirmat**. Cu `@swc/core` din repo, nodurile au `function`, iar cititorul dă necunoscut;
  2. lista atinsă prin al treilea parametru al funcției date lui `forEach` și celorlalte, scrisă pe loc sau prin nume: **confirmat**;
  3. parametrul opțional, cu valoare implicită sau rest: **confirmat** (`c-undefined` la rulare);
  4. `export const` citită: **confirmat**, împotriva ADR-ului.
- **Cerut liniei:** o listă albă de forme pentru apariția unei liste de modul, nu încă un petic; doar parametrii obligatorii; variantele în oracol, fiecare căzută pe `579b4f30`. E a patra rundă. **Dacă a cincea găsește o gaură de același fel, îi propunem owner-ului să micșorăm ținta** (doar listele scrise în atribut sau `.map` pe loc, restul în excepții).

## Starea pe 22.12.2026, dimineața (după unirea 324)

- **`main` = unirea 324** (atelierul, 3.Cg-19: proba pe numărători), peste `540c9a79` (pe test). Doar probe și documente:
  pleacă pe test cu felia următoare de cod.
- **La linii:** 10.9↑e-4 (tăierea); 28.2↑-33 (aranjamentele), apoi -31; atelierul, fără felie (mărunțișul titlului
  probei, la felia următoare).
- **La owner:** feliile auditului; 3.Bm; ADR 0415, 0188, 0296.

## Starea pe 22.12.2026, dimineața (după publicare)

- **Pe test:** `540c9a79` (unirea 321 și 3.Bl), din 04:5x; proba de fum bună.
- **Înapoi la linii, după recenzie:**
  - 10.9↑e + e-2 + e-3 (tăierea): recenzia 50966019539 (0,74 $) a găsit două lucruri importante latente (metodele
    obiectelor literale nu-și leagă parametrii; atribuirea sau mutarea legării citite nu e văzută). E a treia rundă pe
    aceeași funcție, deci cerută ca 10.9↑e-4 cu regula „necunoscut din principiu” și un oracol care execută fragmentele.
  - 28.2↑-15 + -32 + -5 (aranjamentele): recenzia 50971095449 (1,88 $) a găsit un lucru important (`data-context` pe
    câmpurile barei de context, deci clicurile lor nu ajung în utilizare) și unul vechi (fereastra extensiei acoperă bara
    de meniuri în Clasic); cerute ca 28.2↑-33, cu cele trei mărunțișuri.
- **La owner:** feliile auditului; 3.Bm; ADR 0415, 0188, 0296.

## Starea pe 22.12.2026, dimineața (după 3.Bl)

- **`main` = 3.Bl** (`5c84dc12`: pașii de o singură dată ai rapidului, în jobul `verificari`), peste unirea 321;
  publicarea pe test, după rapidul și completul lui.
- **La linii:** 28.2↑-15b (aranjamentele: filele peste ferestrele Mașina, Imprimanta și extensie, plus trei mărunțișuri),
  apoi -5; 10.9↑e-3 (tăierea); atelierul, mărunțișul probei de timp a lui 3.Cg-18.
- **La owner:** feliile auditului; 3.Bm (împărțirea celor nouă probe unitare de peste un minut; workflow-ul blocat de
  modul auto); ADR 0415, 0188, 0296.

## Starea pe 22.12.2026, dimineața (după unirea 321)

- **`main` = unirea 321** (atelierul, 3.Cg-18), peste 320, care pleacă pe test.
- **La linii:** 10.9↑e-3 (tăierea, cititorul catalogului pe arborele sintactic); -15 (aranjamentele, filele foilor), cu
  mărunțișurile lui -29; atelierul, mărunțișul probei de timp a lui 3.Cg-18, în felia lui următoare.
- **La owner:** feliile auditului; ADR 0415, 0188, 0296.

## Starea pe 22.12.2026, noaptea (după unirea 320)

- **`main` = unirea 320** (aranjamentele, 28.2↑-29), peste 319, care e pe test (`72b07c0d`, proba de fum bună).
- **La linii:** 10.9↑e-2 (tăierea); 3.Cg-18 (atelierul, costul căderilor în lanț); -15 (aranjamentele, filele foilor), cu
  mărunțișurile lui -29.
- **La owner:** feliile auditului; ADR 0415, 0188, 0296.

## Starea pe 22.12.2026, după miezul nopții (după unirea 319)

- **`main` = unirea 319** (atelierul, 3.Cg-16 și 3.Cg-17), peste 315–318, care sunt pe test (`113fbd1c`, proba de fum bună).
- **Înapoi la linii:** 10.9↑e-2 (tăierea, lucrul important latent din recenzia lui 10.9↑e); mărunțișurile lui 3.Cg-17
  (atelierul: costul căderilor în lanț, cifrele din ADR); aranjamentele, id-ul literal al filelor și mărunțișurile lui -30.
- **La owner:** feliile auditului; ADR 0415, 0188, 0296.

## Starea pe 21.12.2026, noaptea (după unirile 315–318)

- **`main` = unirea 318** (3.Bk-2), peste 317 (aranjamentele 28.2↑-14 și -30, cu excepția catalogului), 316 (tăierea
  10.9↑c-3 și 10.9↑d) și 315 (exportul 24.1↑c). Unirile 313–314 sunt pe test (`6ca1a3dd`, proba de fum bună).
- **Auditul:** în `docs/linii/audit-21-12.md`; 12 felii propuse, nicio felie pornită fără owner.
- **Înapoi la linii:** 3.Cg-17 (atelierul, lucrul important din recenzia lui 3.Cg-16); mărunțișurile lui 10.9↑d în partea a
  doua a catalogului (tăierea); mărunțișurile lui -30 și id-ul literal al filelor (aranjamentele), apoi -29.
- **La owner:** feliile auditului; ADR 0415, 0188, 0296.

## Starea pe 21.12.2026, seara (după unirile 313–314)

- **`main` = unirea 314** (3.Bk), peste 313 (tăierea: 10.8↑b-2, guilloche-ul 10.9↑a–c-2) și 312 (relieful ca STL / OBJ).
- **La porți:** 10.9↑c-3 (`baf31158`, mărunțișurile guilloche-ului; linia aduce `main` și reface completul), 24.1↑c
  (`05a0e586`, mărunțișurile exportului de relief; recenzia rulează), 28.2↑-14b (aranjamentele, reparația lucrului
  important din -14). 3.Bk-2 (mărunțișurile lui 3.Bk), al sesiunii principale.
- **Auditul** (cerut de owner pe 21.12): workflow-ul `wd08o6kq6`, 8 zone × (căutare + verificare) + sinteza; raportul vine
  în `docs/linii/audit-21-12.md`.
- **La owner:** ADR 0188 (guilloche-ul) și ADR 0296 (relieful ca STL / OBJ), cinci întrebări fiecare.

## Starea pe 21.12.2026, seara (după unirea 312)

- **`main` = unirea 312** (24.1↑a–b, relieful ca STL / OBJ, a liniei exportului). Unirea în „Decizii luate”.
- **La porți:** tăierea, 10.8↑b-2, 10.9↑a–b, 10.9↑c, 10.9↑c-2 (`be868475`, recenzate: c-2 doar mărunțișuri), unite pe
  `unire-1221f`, peste 312, cu completul lor; 10.9↑c-3 (`baf31158`, mărunțișurile lui c-2) după.
- **Apoi, pe linia tăierii:** felia catalogului controalelor (cele 222 de nume scrise ca expresie, clasate, cu refuzul în
  script), aprobată ca felie separată, după guilloche.
- **La linii:** atelierul și aranjamentele lucrează; exportul, fără felie după 24.1↑a–b.
- **La owner:** ADR 0188 (guilloche, cinci întrebări) și ADR 0296 (relieful ca STL / OBJ, cinci întrebări), cu recomandarea
  aplicată.

## Starea pe 21.12.2026, dimineața (după unirea 311)

- **`main` = unirea 311** (28.2↑-28, doar probe și documente), peste 308–310, care sunt pe test (`df8b5846`, proba de fum
  bună). Unirile în „Decizii luate”.
- **Publicarea:** unirea 311 pe test (`d4483d55`), proba de fum bună.
- **La linii, la „ok, continua cu recomandarile liniilor”:** tăierea, 10.8↑b-2, apoi guilloche (ADR propus, cod cu
  recomandarea); atelierul, felia recomandată din notă; aranjamentele, felia următoare a Clasicului (ADR 0254), cu
  comentariul din `Panza.tsx:280`; exportul, felia recomandată de el. Linia 3D și abonamentele, fără felie.
- **Pornirea** cu ușa și cu Atelierul ~124,6 / 125.
- **La owner:** nimic nou.

## Starea pe 21.12.2026, noaptea (după unirea 310)

- **`main` = unirea 310** (10.8↑b), peste 308 (3.Cg-12…-15) și 309 (28.2↑-27). 306–307 pe test (`39725fd6`).
- **La linii:** nicio felie pornită; mărunțișuri oferite: tăierea (cinci, la 10.8↑b), aranjamentele (două, la -27).
  Atelierul și tăierea așteaptă cuvântul owner-ului pentru felia următoare.
- **Pornirea** cu ușa și cu Atelierul ~124,6 / 125: o felie care adaugă în pornire își face întâi loc.
- **La owner:** nimic nou.

## Starea pe 21.12.2026, noaptea (după unirea 307)

- **`main` = unirea 307** (aranjamentele -24…-26), peste 306 (chenarul 10.8↑a-1…a-5). Unirile în „Decizii luate”.
- **La linii:** atelierul, 3.Cg-15 (regula generală a părții laterale, w·V·(1 − f), cu proba în ambele sensuri); tăierea,
  10.8↑b (felul „Chenar” în Copiere) și mărunțișul probei din sămânță; aranjamentele, 28.2↑-27 (cursorul după zoom).
- **La owner:** nimic nou.

## Starea pe 20.12.2026, noaptea (după unirea 305)

- **`main` = unirea 305** (`357c6581`: 10.4↑g-3, 28.2↑-22, -23): Clasicul se poate alege din Aspect; pe test din ~22:25
  (`bce4af42`), proba de fum bună. Unirile în „Decizii luate”.
- **A treia rundă de recenzie pe aceeași regulă** la atelier (3.Cg-12 → -13 → -14: greutatea dublată, apoi un nivel mai jos)
  și la chenar (10.8↑a-1 → a-2 → a-4 → a-5: intrări ciudate care dau `ok: true` cu o ieșire stricată). Ambelor linii li s-a
  cerut o probă pe proprietate (atelierul: nicio piesă judecată cu mai mult decât apasă pe ea; chenarul: o gardă generală pe
  ieșire, abaterea și banda, cu refuz), ca recenzia să nu mai găsească cazurile unul câte unul.
- **La linii:** atelierul, 3.Cg-13 (reparația lui 3.Cg-12); tăierea, 10.8↑a-3 (a doua rundă de reparații ale chenarului,
  cu proba din sămânță pe căile ciudate), apoi laturile pe bisectoare; aranjamentele, mărunțișurile probelor lui -22 și -23.
  Exportul și linia 3D, fără felie.
- **La owner:** nimic nou.

## Starea pe 20.12.2026, seara (după unirea 304)

- **`main` = unirea 304** (10.4↑g-2), peste 303 (Clasicul cu bara de stare, `ccd8e9a3`, pe test). Unirile în „Decizii luate”.
- **La linii:** aranjamentele, 28.2↑-22 (oferta Clasicului în Aspect, decizia owner-ului, cu șase mărunțișuri) și -23
  (coordonatele cu virgulă); atelierul, 3.Cg-13 (reparația lui 3.Cg-12); tăierea, reparațiile lui 10.8↑a-1, apoi
  laturile pe bisectoare. Exportul și linia 3D, fără felie.
- **La owner:** nimic nou.

## Starea pe 20.12.2026, seara (după unirea 302)

- **`main` = `852e5c9e`** (unirea 302, 28.9↑e-3), pe test, proba de fum bună. Unirea 302 în „Decizii luate”.
- **La linii:** aranjamentele, 28.2↑-20 (proba clipboardului, forțată pe ordinea rea) și 28.2↑-21 (Clasicul pe telefon e
  Insulele, iar Aspectul nu-l oferă până la răspunsul owner-ului; mărunțișurile recenziei lui 28.2↑-4), cu porțile în
  lucru; se unesc împreună cu 28.2↑-4, cu un complet și o recenzie. Exportul, tăierea, atelierul și linia 3D, fără felie.
- **Oferta Clasicului în Aspect:** owner-ul, „Oferă-l acum” (20.12, seara): 28.2↑-23, după unirea 303.
- **La owner:** felia setărilor cotelor cu mai multe file.

## Starea pe 20.12.2026, după-amiaza (după unirea 301)

- **`main` = `8ff78a60`** (unirea 301), pe test, proba de fum bună. Unirile 298–301 în „Decizii luate”.
- **La linii:** aranjamentele, 28.2↑-4 (Clasicul ales din Aspect: pentru prima dată la oameni); exportul, 28.9↑e-3 (bifa
  „cât foaia”, proba cotelor); atelierul, nimic fără owner (nota `d4cbd49d`, PR #228, de unit cu felia următoare).
- **Pe ramura aranjamentelor:** `7d5c8a8b` (otrăvurile K02, K04), de luat odată cu 28.2↑-4.
- **La owner:** felia setărilor cotelor cu mai multe file (văzută de linia exportului).

## Starea pe 19.12.2026, noaptea (după unirea 297)

- **`main` = `3cf99f0c`** (unirea 297, 28.2↑-11). Unirile 294–297 în „Decizii luate”.
- **28.2↑-3** (bara de meniuri a Clasicului) și reparațiile ei (-12, -13, -16, -17) așteaptă pe `wip/28.1e-zoom`:
  cinci recenzii la rând au găsit taste care trec de meniu la desen. Owner-ul a ales, pe 20.12, un ascultător pus la
  pornire (28.2↑-18). După el, -3…-18 se unesc împreună, cu un complet și o recenzie. 28.2↑-4 parcată până atunci.
- **Atelierul:** 3.Cg-10 în `main` (unirea 298, `7fae2156`, pe test); urmează 3.Cg-11 (proba ramurii fără rădăcină). **Exportul:** 28.9↑e
  („Mașina mea” în cont, serverul întâi), pornită de owner pe 20.12. **Tăierea:** fără felie. **Linia 3D:** nimic fără owner.

## Starea pe 19.12.2026, seara (după unirea 293)

- **`main` = `501b5df0`** (unirea 293), pe test din ~16:45, proba de fum bună. Unirile 290–293 în „Decizii luate”.
- **Urgent la aranjamente:** 28.2↑-10 (recenziile lui 28.2↑-8 și -9; modul urechilor lasă să treacă acțiunile pe
  document, deci urechile se pot pierde). Apoi 28.2↑-3 (bara de meniuri), cu loc făcut întâi în pornire (124,2 / 125).
- **Mărunțișuri oferite liniilor, opționale:** 28.9↑d-4 (un comentariu mutat), 10.7↑b-3 (`cazut` față de căderea la calcul).
- **Atelierul** oprit până la cuvântul owner-ului (felia de 15°). **Linia 3D:** nimic fără owner.

## Starea pe 19.12.2026, după-amiaza (după unirea 289)

- **`main` = `f03c7376`** (unirea 289, 10.7↑a-2), peste 283–288; pe test: `2da8e2ec` (285), iar `f03c7376` e la
  publicare. Unirile 277–289 în „Decizii luate” din `CLAUDE.md`.
- **Stivele** s-au pus una peste alta (`unire-1219d` → `g`), fiecare cu completul ei, în paralel; a intrat în `main` cel mai
  înalt vârf verde. Merge bine cât stiva de jos e verde; o cădere jos le reface pe toate de deasupra.
- **Scriptul publicării** (`scripts/cloud/ci-si-publica.sh`): rapidul se caută doar pe main (3.Bj, în `main`), iar din 3.Bj-2
  (`wip/3.Bj-publica`, `fb3586fc`, neunită) cu `--branch main`, cerut serverului.
- **Pe ramuri, de unit:** 3.Bj-2 și explicația probei lui m-6 (`wip/3d`, `5ed0cef1`). **La linii:** aranjamentele, 28.2↑-7b
  (două lucruri importante ale recenziei), apoi 28.2↑-1b; tăierea, 10.7↑b-2 (mărunțișurile a două recenzii); exportul,
  28.9↑d-3 (un mărunțiș), dacă vrea; atelierul, oprit până la cuvântul owner-ului (felia de 15°).
- **Linia 3D:** rândul 69 făcut în cod; nimic care să nu aștepte owner-ul.

## Starea pe 16.12.2026, seara (pauza: utilizarea la 95 %)

Owner-ul: „usage-ul este la 95%, deci, o sa facem pauza cand se poate, fara sa pierdem progres”. La pauză:

- **În `main`:** ADR 0254 propus (Clasicul, `bc5f146e`), acceptat de owner cu „Da, 1a–5a”, trimis liniei; 28.9↑d,
  „Citește setările de la mașină” (`5af67ecd`, porțile liniei pe `0eae27a3`). **Nepublicate încă pe test:** de publicat
  `main` la reluare (`ci-si-publica.sh`, apoi proba de fum).
- **Rândul 69 (19.1↑m-1…m-3, ADR 0328):** verde pe `wip/3d` (`61ec8bfe`: rapidul 49843642950, completul 49843664149).
  Unirea e pe `unire-1216f` (`0edae7c7`, peste `5af67ecd`, ciocnirea doar în DEVLOG), cu completul 49858202426 pornit.
  La reluare: dacă e verde, push în `main`, publicarea, rândul 69 „făcut” în prag, decizia în registru.
- **Atelierul 3.Cg-9** (ADR 0412, PR #225, `9f1bc145`): rapidul și completul verzi; de unit la reluare (doar pachetul
  extensiei; tree-ul unirii diferă doar prin codul exportului și al rândului 69).
- **Liniile:** export (gata, fără felie nouă), atelier (3.Cg-9 la unire), tăiere (10.7↑a pornită, ADR 0186), aranjamente
  (ADR 0254 acceptat: 28.2↑-0, apoi 28.2↑-1). Pauza le-a fost transmisă de sesiunea principală.
- **Limita contului API, ridicată de owner la 200 $ pe lună** („si am ridicat limita la api key”; 76 $ folosiți, se
  resetează pe 01.01.2027): recenziile merg din nou prin `agent.yml`. Pornite la pauză: 28.9↑d (49858487503) și rândul
  69 (49858504171); de citit la reluare, din jurnalul jobului.

## Starea pe 16.12.2026, la prânz (după unirea 276: urechile pe orice gol)

- **`main` = unirea 276** (21.C↑l…l-4, linia 3D), peste 274 (Ctrl+D cu cotele) și 275 (Mașina mea întreagă; pe test).
  Documentul e **v47**; următorul liber, **v48**. Pornirea cu ușa și cu Atelierul, 124,2 / 125 kB.
- **Linia cotelor s-a oprit:** ADR 0333 e încheiat. **Linia exportului** n-are felie pornită (ADR 0295 3b, 4b, 6a, la owner).
- **Linia 3D:** 21.C↑l e în `main`; urmează, cu recomandările, felia următoare din `docs/linii/3d.md`. **Lecția celor trei
  recenzii:** o probă a unei paze se scrie în ordinea în care paza contează (aici, profilul exterior înaintea golului), iar o
  funcție chemată pe fiecare gol se măsoară pe o piesă cu sute de goluri înaintea unirii.

## Starea pe 16.12.2026, dimineața (după unirea 273: plafonul 1 400 kB)

- **`main` = `908ece2e`** (unirea 273, plafonul total 1 400 kB, ADR 0149); pe test, `0abfa33f` (272), iar 273 e la publicare.
  Documentul e **v47**; următorul număr liber, **v48**. Pornirea cu ușa și cu Atelierul, 124,4 / 125 kB.
- **Linia 3D e a sesiunii principale** (din 15.12: relieful, modelele 3D și frezele întregi), în `/home/user/cvs2-3d`, pe
  `wip/3d`; nota ei, `docs/linii/3d.md`. Otrăvurile se rulează dintr-o clonă (`$S/otravuri-3d`, adusă cu `git pull -q
  /home/user/cvs2-3d wip/3d`), nu din worktree.
- **În lucru pe 3D:** 21.C↑l (urechi pe orice gol al feliei, ADR 0394 q8 b; `a769a352`): otrăvurile 12 / 12, rapidul și
  completul ramurii în CI, recenzia la un recenzent separat (limita contului API refuză `agent.yml` până pe 01.01.2027).
  Mișcă mașina: unirea doar după recenzie, apoi proba owner-ului în aer.
- **Recenzentul separat:** același rol ca `SISTEM_RECENZIE` (`scripts/agent/recenzie-calcul.ts`), doar citire, pe un
  worktree detașat al commit-ului (`git worktree add --detach`) și pe diferența de la merge-base, fără `test/fixtures/**`,
  `test/placi/**`, `docs/traduceri/**` și DEVLOG; primește codul, nu concluzia sesiunii principale. Costul spus owner-ului
  întâi: ~20–40 de minute, câteva sute de mii de tokeni. **Numele feliei dat lui `agent.yml` are doar litere, cifre,
  puncte, ↑ și liniuțe (cel mult 40): un spațiu îl oprește înaintea agentului.**
- **Liniile active:** cotele (Ctrl+D cu cotele, mutând duplicarea la cerere), exportul (28.9↑b, Setări › Mașina mea
  întreagă), atelierul, tăierea, abonamentele (cheile Stripe), aranjamentele (Clasicul, la owner).

## Starea pe 05.12.2026, dimineața (10.4↑n pornită)

- **15.12, noaptea: unirile 264–269 în `main`** (21.C↑j…j-3, 10.4↑z-9, z-10, z-11, 20.1↑k-2…k-4 cu v47, 21.C↑k, 28.9↑a+c;
  `e6416a41`), pe test. Linia „3D” (relieful, modelele și frezele întregi) e a sesiunii principale, pe `wip/3d`. **După o
  schemă nouă, suita unitară întreagă înaintea unirii, nu probele țintite:** prima unire 266 a căzut la 31 de probe care
  țineau schema pe 46; un complet de ~70 de minute s-a pierdut. Totalul, 1 197,0 / 1 200 kB: plafonul e al owner-ului.
- **14.12: unirile 229–231 în `main`** (3.Ye, 3.Cg-5, 28.1↑h; `0b2f74b0`), pe test. Pornirea cu ușa și cu Atelierul,
  123,9 / 125 kB. Frezele (v43, #171 și #192) și relieful (#202, #193) așteaptă recenzia, cu porțile verzi; aduc `main`
  o dată pe zi.
- **14.12, după-amiaza: unirile 232–236 în `main`** (3.Cg-6, 28.1↑i, 20.1↑h, 10.4↑z-6, 28.1↑j; `ff1a9592`), pe test.
  Pornirea cu ușa și cu Atelierul, tot 123,9 / 125 kB. O unire care intră peste alta din stivă poate aduce `main` direct
  la ea, dacă completul ei e verde: îl cuprinde și pe cel de dedesubt.
- **14.12, seara: unirile 237–238 în `main`** (10.4↑z-7, 28.1↑k–l; `1e2240b8`), pe test. Pornirea, tot 123,9 / 125 kB.
  O linie care își aduce `main` după ce felia ei e deja unită pornește un complet dublu: i se spune, înainte, că unirea e
  făcută.
- **13.12, ~05:10: unirea 228 în `main`** (28.1↑g, F6 și Shift+F10; `5036d63e`). Pornirea cu ușa și cu Atelierul e
  124,0 / 125 kB: o felie care adaugă în pornire își face întâi loc sau cere decizia owner-ului.
- **13.12, ~04:40: unirea 227 în `main`** (3.Cg-4, Easy 3Draw 18.76.0; `d9f506cc`). Linia reliefului aduce `main` o dată pe
  zi, nu după fiecare unire (propunerea ei, acceptată): ramurile ei intră doar după recenzie (19.1↑l, v47).
- **13.12, ~03:15: unirile 224–226 în `main`** (28.1↑f-3; proiectele în cont 15.C↑e-4 și e-5, ale mele). 224–225 pe
  test (`b796b8ab`), 226 la publicare. Pornirea cu ușa și cu Atelierul e 123,7 / 125 kB: o felie care adaugă în pornire
  își face întâi loc. Linia Proiectelor are doar e-6 (salvarea singură), la cuvântul owner-ului. Recenziile, tot oprite
  de limita API (ultima încercare, 12.12, 23:33).
- **13.12, ~02:30: unirile 213–223 în `main`** (29.A↑f-8, 3.Cg-3, 28.1↑f-2, 3.Bc, 20.1↑g, 3.Yd-2, 3.Bf, 3.Cx-3 și
  proiectele în cont 15.C↑e-1…e-3, ale mele). 217–220 pe test (`1d26b63f`); 221–222 (`9173fe76`) la publicare, serverul
  întâi (funcția `proiecte`, jobul `curataProiectele`). Completul lui e-2 căzuse doar la proba filei Azi (numără joburile):
  un job nou o schimbă și pe ea. Linia Proiectelor continuă cu e-4 (versiunile și coșul din cont în fereastră, `/admin`,
  nota de confidențialitate). Recenziile, tot oprite de limita API (ultima încercare, 10.12).
- **12.12, seara: unirile 200–212 în `main`** (10.6↑b-2, 29.A↑f-5…f-7, 28.8↑x, 19.1↑j și k, 3.Yc, 3.Cg-2, 3.Yd,
  10.4↑z…z-5, 20.1↑e-3, 28.1↑f; `8dcdb2a0`), pe test. Fără mașină și fără schemă, pe porțile verzi; recenziile, după
  limita API. Stive de câte patru uniri, cu completele în paralel; CI-ul aglomerat (zece complete deodată) le-a dus la
  ~100 de minute. Lanțul reliefului h-11…h-16 schimbă API-uri comune: la unire, `.text` pe rezultatul postului devine
  `textProgram(...)`, iar o porțiune a estimării se citește cu `portiune(...)`; liniile se anunță atunci.
- **10.12, 07:15: unirile 195–199 în `main`** (cotele t, u, v, w, x; `3150dc96`), pe test. Din ADR 0331 rămâne §4 (v44,
  după v43). Lotul frezelor (vârful `41bd0d17`, ADR 0395 propus) așteaptă recenziile; la unire, conflictele din
  fișierele generate le rezolvă sesiunea principală.
- **10.12, 01:30: unirile 191–194 în `main`** (cotele p, q, r, s, s-2; `3b98a141`); 191–193 pe test, 194 în drum. Lotul
  frezelor (vârful `0818d3ac`) tot așteaptă recenziile. Feliile cotelor intră pe porți, cu recenzia datorată după
  ridicarea limitei: o-3, p+q, r, s, s-2.
- **09.12, 16:37: unirile 187–190 în `main`** (`93a24d1a`); 187–189 pe test. Lotul frezelor (vârful `5388d61e`) așteaptă
  recenziile: contul API e la limită, owner-ul o ridică. O recenzie care găsește ceva important ține felia afară
  (10.4↑o, 21.B↑d azi); una care nu poate rula ține afară doar ce schimbă schema sau mișcă mașina.
- **09.12, 09:11: frezele și cotele, repornite** la cuvântul owner-ului. Frezele (sesiunea liniei): 21.B↑c-2, nit-ul;
  prea îngustul pe reliefuri; harta pe planșă; rândul 105 (ADR nou). Cotele (sesiunea
  `session_01QcxiUYVxPE5cua1GrVyRpY`, repornită): auditul, `audit-cote.md`, ADR 0331 propus și schița; reparațiile fără
  decizie, imediat. Le unesc la raport.
- **08.12, 18:02: unirile 185–186 în `main` și pe test** (`ade930a5`): 29.A↑f-3 și f-4, 21.B↑c-2. Nicio linie n-are acum
  o felie raportată; frezele și atelierul așteaptă cuvântul owner-ului, Abonamentele au f-5 de pornit. La recenzie,
  `baza` e `main`-ul adus în ramura liniei, nu felia dinainte (altfel diferența cuprinde și codul altor linii).
- **08.12, 14:22: unirile 179–184 în `main`** (`f56efa47`): 29.A↑e-3, e-4, 3.Ya și 3.Yb (Easy 3Draw 18.67.0), 29.A↑f-1
  și f-2, 3.Bi (felia mea: `stripTypeScriptTypes` pe Node 26.14; Easy 3Draw 18.68.0), 21.B↑a–c. La linia Abonamentelor:
  29.A↑f-3 și f-4 (reparațiile recenziei veniturilor), la porți. Publicarea lui `f56efa47` pe test, pornită (serverul
  întâi). Numele unei felii la recenzie: fără „+” (doar litere, cifre, puncte, ↑, …, liniuțe).
- **08.12, 07:50: unirile 174–178 în `main`** (`7cd392e2`): 29.A↑d-2, 3.Cy-2 (Easy 3Draw 18.65.0), 29.A↑d-3 și 29.A↑e-1,
  29.A↑e-2, 3.Cy-3 (stiva 177–178, un singur complet). La linia Abonamentelor: 29.A↑e-3 (portalul, din recenzia lui
  e-1), pe `wip/29.A-e3`, plus reconfirmarea contului după plată (recenzia lui e-2), acolo sau ca 29.A↑e-4. Recenzia lui
  3.Cy-3, curată. Publicarea lui `7cd392e2` pe test, pornită (serverul întâi). Pornirea cu ușa și cu Atelierul:
  122,9 / 125.
- **07.12, 23:35: unirile 169–173 în `main`** (`7e98768c`): 10.6↑b și 10.6↑a-3, 21.A↑c-3, 29.A↑d, 3.Cy și 3.Cz (Easy
  3Draw 18.64.0), 29.A↑c-5. La linia Abonamentelor: 29.A↑d-2 (două lucruri importante din recenzie; PR-ul `#160`),
  înaintea lui 29.A↑e. Recenziile lui 3.Cy și 29.A↑c-5 rulează. Publicarea lui `7e98768c` pe test, pornită (serverul
  întâi).
- **07.12, 20:59: unirile 163–168 în `main`** (`24f8e725`): 3.Bh-2, 21.A↑a…c-2 (v42; un câmp nou ia v43), 10.6↑a-2,
  3.Cu-4, 20.1↑e-2, 29.A↑c-4. La linii, la porți: 21.A↑c-3 (`#157`, prioritar), 10.6↑a-3 și 10.6↑b (`#156`); 29.A↑d în
  lucru. Recenziile lui 20.1↑e-2 și 29.A↑c-4 rulează. Publicarea lui `24f8e725` pe test, pornită (serverul întâi).
- **07.12, 15:35: unirile 158–162 în `main`** (`73ac3a8b`): 10.6↑a, 3.Cx-2, 3.Bh, 29.A↑c-3, 20.1↑e. Recenziile lui 3.Bh,
  29.A↑c-3 și 20.1↑e rulează; 10.6↑a-2 la linia tăierii. La linii: 29.A↑d, ADR 0392, 3.Cu-4. Pe test: `499c0fba`;
  publicarea lui `73ac3a8b`, pornită.
- **07.12, 12:29: 29.A↑c în `main`** (`c78c6a42`, unirea 157, PR-ul `#147`), pe completul liniei; recenzia 47820404420
  rulează. Publicarea pe test, cu serverul întâi. La linii: 29.A↑d (la porți), 20.1↑e, 3.Cx-2, ADR 0392, 10.6↑a.
- **07.12, 11:39: owner-ul a pornit coliziunea cu mandrina (frezele, ADR 0392, v42) și anvelopa (tăierea, 10.6↑a, ADR
  0184).** Completul de noapte pe `7a45f474`, verde. `7dd08839` (documentele tăierii) în `main`. La linii: 29.A↑c,
  20.1↑e, 3.Cx-2, ADR 0392, 10.6↑a. Un câmp nou pe altă linie: v43.
- **07.12, 10:46: liniile repornite** („ok, continua”): Abonamentele (29.A↑c, apoi d, pe emulatoare), „3D din modele”
  (20.1↑e), atelierul (3.Cx-2). Frezele și tăierea trimit propuneri, pentru owner. Relieful, în pauză. Pe test:
  `7a45f474` (154–156), proba de fum bună. Completul de noapte rulează pe `7a45f474`.
- **07.12, 00:01: unirile 154–156 în `main`** (stiva `unire-0612k` ⊂ `l` ⊂ `m`): 3.Cx (`8027e9f1`), 17.C↑e (`f592969e`),
  29.A↑b (`c4785c6c`), fiecare cu completul stivei verde. Pe test: `6de90f0f` (153). La porți: nimic. Abonamentele
  așteaptă cheile Stripe ale owner-ului (29.A↑b-3).
- **06.12, 20:52: 10.5↑b-2 în `main`** (`b0810a8a`, unirea 153, PR-ul `#142`), pe completul liniei; recenzia 47699941663
  curată. Pe test: `3adfaf7d` (unirea 152), proba de fum bună. Linia tăierii n-are altă felie pornită. 29.A↑b, încă la
  linie (reparația recenziei 47688529399).
- **06.12, 19:31: 10.5↑b și 10.5↑c în `main`** (`30117a9b`, unirea 152, PR-ul `#140`), cu completul unirii verde;
  pornirea cu ușa și cu Atelierul 122,5 / 125. Pe test: `9a8b8fe8` (149–151). 29.A↑b întoarsă liniei (două lucruri
  importante).
- **06.12, 17:36: unirile 149–151 în `main`** (stiva `unire-0612h` ⊂ `i` ⊂ `j`): 10.5↑a (`29a9471a`), 29.A↑a
  (`7aa2595e`), 17.D↑d (`ae1be663`), fiecare cu completul stivei verde. 147 nefolosit. La porți: tăierea, vârful
  `03163ec` (10.5↑b reparat, 10.5↑c, mărunțișurile lui a), recenzia 47673619245 curată.
- **06.12, 14:26: 3.Cw-2 unită în `main`** (`c2922541`, unirea 148, PR-ul `#138`), pe completul liniei pe `2a4155ec`;
  recenzia 47655038542, curată. Frezele: `a462b797` (feliile pe Z) retras de linie pentru ordinea straturilor; tăierea:
  10.5↑a; abonamentele: 29.A↑a.
- **06.12, 12:54: ADR 0400 §G (catalogul din admin) în `main`** (unirea 146, `cbb42bca`); Q8 a, Q9 cu cuvintele
  owner-ului (accesul se schimbă pentru toți, cu anunțul), Q10 a, Q11 b (permisiunea nouă). Linia pornește 29.A↑a.
- **06.12, 12:44: ADR 0400 în `main` ca document** (unirea 145, `2fad8259`, PR-ul `#137`); răspunsurile owner-ului: trei
  niveluri cu prețurile ediției întâi, conținutul propus, panoul în meniul contului, 1 zi de grație, „Plata vine în
  curând” pe live, factura Stripe; plus catalogul administrat din `/admin` (reducerile, prețurile, produsele noi). Linia
  îl scrie în ADR, apoi pornește 29.A↑a.
- **06.12, 12:36: ADR 0183 în `main` ca document** (unirea 144, `46d923fc`, PR-ul `#136`) și acceptat de owner cu 1a–4a;
  linia tăierii pornește 10.5↑a (oracolul pe IR întâi), apoi b și c.
- **06.12, 12:22: live după Stripe și abonamente.** Owner-ul a cerut live („merge pe live acum”, în linia cotelor), apoi
  aici: întâi legătura cu Stripe și panoul de abonamente; funcțiile vechi se șterg la comutare, fără extensii; copia
  locală a aplicației vechi nu mai trebuie. Linia nouă: Abonamentele (29.A↑, ADR 0400–0409, `wip/29.A-abonamente`).
  Linia tăierii a primit transformarea traseelor (10.5↑, ADR 0183), întâi ADR-ul și întrebările.
- **06.12, 11:24: laserul pentru orice program unit în `main`** (`2e2575af`, unirea 143, PR-ul `#134`; 17.D↑c, ADR 0391,
  17.D↑f), pe completul liniei pe `1b0a5497` (47634486729, verde) și rapidele pe `04f78c9c`; unirea diferă doar prin
  documente. Două recenzii (47633004840: umplerea pe tot stratul, reparată; 47641725680: sfatul LightBurn din manual,
  îndreptat). Pe test: `26069789` (unirea 142). La owner: întrebarea 7 din ADR 0391.
- **06.12, dimineața: owner-ul, la întrebările laserului:** „1. Vreau sa pot exporta pentru laser pentru orice soft.” și
  „2. Cum recomanzi”. Linia frezelor face profiluri de program (ADR 0391, propus întâi), apoi 17.D↑c; 17.D↑e, nepornită
  (întrebarea 6: a).
- **06.12, 07:23: laserul în „Exportă” unit în `main`** (`b2662bd0`, unirea 142, PR-ul `#133`; 17.D↑a-3, b, a-4, b-2,
  b-3), pe completul liniei pe `2000e5fa` (47615829524, verde); unirea diferă doar prin registru. Cinci recenzii; la a
  treia reparație a lui `taieIn`, rescrierea cerută. Pe test: `12bdf30d` (unirea 141). Linia frezelor: 17.D↑c (fișa
  plăcii laserului), plus cele trei mărunțișuri ale recenziei 47622009955.
- **06.12, 01:20: laserul (17.D↑a și a-2) unit în `main`** (`31e6ca46`, unirea 141, PR-ul `#132`), pe completul stivei
  `unire-0512x` (47585849798, verde); unirea diferă de stivă doar prin documente. Linia frezelor: 17.D↑a-3 (fanta din
  margine), apoi 17.D↑b (cartonașul „Laser”). Pe test: `e2e89e55` (unirile 138–139, proba de fum bună); publicarea
  unirii 140, în drum.
- **06.12, 00:15: 10.3↑r-3 unită în `main`** (`a3f29c77`, unirea 140, PR-ul `#130`), pe completul unirii (47577064642,
  verde). Laserul (17.D↑a și a-2, `153209eb`, PR-ul `#132`): reparațiile recenziei 47577853477 făcute; recenzia lor
  (47585778322) și completul stivei `unire-0512x` (47585849798), în lucru.
- **05.12, 23:00: 20.1↑d-3 și d-4 unite în `main`** (`5fbffcee`, `dd40414a`, unirile 138–139, PR-ul `#131`), pe
  completul stivei `unire-0512v` (47569222455, verde). La linii: frezele, 17.D↑a (laserul, `532179d0`, PR-ul `#132`).
- **05.12, 22:00: etapa 17 a frezelor unită în `main`** (`b1e8c803`, unirea 137, PR-ul `#127`): textura (v41),
  ghilotina, burghiele; patru recenzii, completul 47559393050 verde. Un câmp nou al documentului ia v42. La porți:
  20.1↑d-3 (`788bbefd`) și 20.1↑d-4 (`ad0d7854`), recenziile curate.
- **05.12, 20:40: 3.Cw unită în `main`** (`44f0ddcc`, unirea 136, PR-ul `#126`), pe completul stivei `unire-0512r`
  (47548141044, verde); unirea diferă de stivă doar prin documente. Linia anunțată: 3.Cw-2 la cuvântul owner-ului.
- **05.12, 19:55: 10.3↑r-2 unită în `main`** (`e10f083b`, unirea 135, PR-ul `#129`), pe completul unirii (47547386226,
  verde). În CI: `unire-0512r` (3.Cw, `d923a6f8`, PR-ul `#126`; recenzia: două mărunțișuri, pentru 3.Cw-2). Frezele
  (17.A↑a–e, `#127`): ciocnire în corpusul de aur cu unirea 134 (v40), întoarsă liniei; recenzia lui 17.A↑a–d
  (47550282349), în lucru; intervalul ADR nou al liniei: 0390–0399.
- **05.12, 19:25: 20.1↑d-2 unită în `main`** (`e773a69a`, unirea 134, PR-ul `#123`), pe completul stivei `unire-0512m`
  (47536538247, verde); unirea diferă de stivă doar prin documente. Linia anunțată: d-3 la cuvântul owner-ului. La
  porți: 10.3↑r-2 (`95231e74`, PR-ul `#129`), cu rapidul și completul verzi, recenzia în lucru (47547021020).
- **05.12, 17:50: 10.3↑q–r și 10.4↑n-2 unite în `main`** (`f54bd323`, `b9f0fc15`, unirile 131 și 132), pe completele
  stivelor `unire-0512j` și `-l`, verzi. În CI: `unire-0512m` (20.1↑d-2, după recenzia a doua, 1,45 $), de refăcut peste
  `main` la unire.
- **05.12, 16:45: 28.1↑e unită în `main`** (`42d601fe`, unirea 130, PR-ul `#122`), după trei recenzii; completul
  47525425833, verde. În CI: stiva `unire-0512j` (10.3↑q–r, după recenzia a doua) și `unire-0512l` (10.4↑n-2). Înapoi la
  linie: 20.1↑d-2 (rândurile câmpului, numele rolului „Model 3D”, memoria și anularea).
- **05.12, 15:20: linia frezelor ia etapa 17**, la „continua, testez mai tarziu” al owner-ului (în sesiunea ei): întâi
  textura din freză (ADR 0307 propus; **v41 dat ei**, un câmp nou pe altă linie ia v42), apoi, la „ok, continua” al
  owner-ului (aici, la mesajul că ghilotina, burghiele multiple și laserul rămân neîncepute până la cuvântul lui),
  restul etapei 17, fiecare cu ADR-ul ei; laserul din v1, exportul vectorial (decizia din 07.10).
- **05.12, 14:40: 3.Cv și 10.4↑n unite în `main`** (`efaf26fb`, `a92b873c`, unirile 128 și 129, PR-urile `#124` și
  `#120`), pe completul stivei `unire-0512e` (47514484015, verde). Liniile anunțate: cotele pornesc 10.4↑n-2 din `main`.
- **05.12, 14:10: 20.1↑d-1 unită în `main`** (`2a43e1cb`, unirea 127, PR-ul `#123`; documentul v40, un câmp nou ia v41).
  Recenzia a doua (2,06 $): două mărunțișuri, pentru d-2. Prima recenzie căzuse la limita de cheltuieli a contului API,
  ridicată de owner la 75 $. **În CI:** stiva `unire-0512e` (3.Cv, cu acceptarea ADR 0289, și 10.4↑n); **înapoi la
  linii, după recenzie:** 28.1↑e (butoanele de pe planșă acoperă meniul de clic dreapta) și 10.3↑q–r (căile SVG cu `id`
  nu se leagă la import; „Prelungire” dublează un nod pe un arc).
- **05.12, 11:45: 10.3↑p unită în `main`** (`5e68eefb`, unirea 126, PR-ul `#121`); recenzia (1,27 $): un mărunțiș, de
  reparat în 10.3↑q. **10.4↑n, oprită înaintea unirii:** recenzia (47505190815, 0,47 $) a găsit capătul de pe cerc liber
  când e prins pe contur; linia repară, apoi o recenzie nouă.
- **05.12, 10:10–10:30: celelalte linii, la „porneste si celelalte sesiuni” al owner-ului** (spus după lista mea cu ce
  mai au de făcut sesiunile). Pornite: **20.1↑d** (degroșarea și finisarea modelului 3D; sesiunea liniei, cu mesajul;
  **v40 rezervat pentru ea**, următorul număr v41); **10.3↑p–r** (legarea căilor: „Leagă” în Noduri, felurile legăturii,
  legarea la import; sesiune nouă, `wip/10.3p-legare`); **felia zoomului, 28.1↑e** (Lipire și Grilă cu nume pe pânză,
  zoomul de 64 px, gesturile; sesiune nouă în cloud, `wip/28.1e-zoom`, nu sesiunea veche de pe calculatorul owner-ului).
  **Relieful, pe pauză** (19.1↑j, k și pasul al doilea din ADR 0324): pornit la 10:10, oprit la „dar, punem putin pauza
  la relief, vreau sa terminam intai cu restul” (10:15). Nepornite, cu motivul: frezele (placa 4 și placa 16), exportul
  (placa 2; Clasicul), atelierul (proba pe K1C), imprimanta (camera cere imprimanta, care nu se leagă acum), trasarea și
  incrustațiile (nicio felie hotărâtă), planșele (după etapa 13).
- **05.12, 10:06 (ora României): linia cotelor, repornită pentru 10.4↑n** (sesiunea `cvs2 · Cotele (10.4↑n): raza la
  rotirea cercului`, ramura `wip/10.4-cote-n`, din `main` `501900f5`). Cererea owner-ului, cu două capturi: „am o
  problema cu cotele, am trasat o raza, dar, daca rotesc cercul ea nu se pastreaza. trebuie sa reparam asta, poti sa
  faci un wortree pentru asta”, pornită la timerul cerut de el, după resetarea limitei. Ce s-a văzut: 283,17 devine
  245,24 (= 283,17 · cos 30°); cota pare orizontală din Automată (`felAutomat`), iar cadranul urmează axele elementului
  (`punctLoc`). Linia reproduce întâi, propune cu recomandarea și merge înainte cu ea; unirea, la raport.

## Starea pe 02.12.2026, seara (după a o sută douăzeci și cincea unire: 3.Bg-2)

- **02.12, 22:50: 3.Bg-2 unită în `main`** (`6b0b732c`, unirea 125, PR-ul `#119`); arborele unirii e chiar al lui
  `05d6c03b`; completul 46972048965 și rapidul, verzi. **Pe test din 03.12, 00:00** (`b60c6d8b`; completul de pe
  `main` 46988702200 și `publica.yml` 46999497751, verzi; proba de fum, bună).
- **02.12, seara: prima recenzie adevărată** (rularea 46970065431, pe 3.Bg, cu baza `89a2cb3c`): 0,48 $, 12 pași.
  Paza căilor judeca doar textul (o legătură simbolică din commit o ocolea): reparat în 3.Bg-2, cu proba întâi.
  Recenzia reparației (46971336807): 0,45 $, nimic de corectitudine sau de securitate. **De acum, recenzia rulează la
  fiecare unire** (regula din „Unirea, pas cu pas”).
  - **La owner:** cheia nouă înainte de 01.01.2027 (coada din fișa etapei 3); „CI pipeline”, la cuvântul lui.

## Starea pe 01.12.2026, seara (după a o sută douăzeci și patra unire: 3.Bg)

- **Publicarea:** `a839b261` (unirea 124, cu registrul) e pe test din 02.12, 00:30 (completul de pe `main` 46746828081,
  verde; `publica.yml` 46759845264); proba de fum, bună. **Pe test e tot ce e în `main`.**
- **01.12, 23:10: 3.Bg unită în `main`** (`22849fd3`, unirea 124, PR-ul `#118`); arborele unirii e chiar al lui
  `fbf5fd40`; completul 46731847127 și rapidul, verzi. **Prima recenzie adevărată așteaptă cheia owner-ului:**
  workflow-ul nu se pornește înainte ca mediul `claude` să existe (GitHub l-ar crea singur, fără regula „doar `main`”).
- **01.12, seara: creditul API merge pe recenzia independentă a feliilor, din GitHub Actions** (ADR 0148, felia 3.Bg, pe
  `wip/3.Bg-agent`; decizia owner-ului, în `CLAUDE.md`). Workflow-ul `agent.yml`, scriptul cu Agent SDK în pachetul lui
  (`scripts/agent/sdk/`), partea pură cu proba întâi; otrăvurile 27 / 27. Porțile și unirea, apoi prima rulare
  adevărată, după ce owner-ul pune cheia.
  - **La owner:** cheia API (Console) și mediul `claude` în GitHub, cu secretul `ANTHROPIC_API_KEY` (coada din fișa
    etapei 3); restul, neschimbat.

## Starea pe 01.12.2026, noaptea (după a o sută douăzeci și treia unire)

- **Publicarea:** `d3e143e7` (unirea 123, cu registrul) e pe test din 01.12, 05:12 (completul de pe `main` 46557210662,
  verde: unit 11 879 / 0, e2e 1 214 / 1 214, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; `publica.yml`
  46566371175); proba de fum, bună. O repornire a containerului a oprit întâi bucla de publicare; repornită, a mers.
  **Pe test e tot ce e în `main`.**
- **01.12, 03:20: atelierul, 3.Cu-1…3 (piesele Easy 3Draw la imprimantă; Easy 3Draw 18.57.0) unite în `main`**
  (`01fcfcaa`, unirea 123, PR-ul `#117`); arborele unirii e chiar al lui `f962bd5b`; completul 46538061479 și rapidul,
  verzi. Totalul 1 071,2 / 1 200 kB, pornirea cu ușa și cu Atelierul 121,0 / 125. **Publicarea:** pe test e `637ea835`;
  lotul pleacă acum.
  - **La linii:** atelierul, fără felie pornită (ADR 0342 e întreg); celelalte, fără felie pornită.
  - **La owner:** proba pe K1C a pieselor Easy 3Draw (după ce imprimanta se leagă din nou); restul, neschimbat (3.Bf,
    imprimanta, placa 16, 20.1↑d, ADR 0371, 3.Bc).

## Starea pe 30.11.2026, noaptea (după a o sută douăzeci și doua unire)

- **Publicarea:** `637ea835` (unirea 122) e pe test din 01.12, 01:14 (completul de pe `main` 46521630146, verde;
  `publica.yml` 46534747887); proba de fum, bună. **Pe test e tot ce e în `main`.**
- **30.11, 23:50: atelierul, 3.Ct (piesa Easy 3Draw în foaie, ca vectori; Easy 3Draw 18.56.0) unită în `main`**
  (`9e236730`, unirea 122, PR-ul `#116`); arborele unirii are codul lui `933be9cf`; completul 46505738836 și rapidul,
  verzi. Totalul 1 066,9 / 1 200 kB (+19,0), pornirea neschimbată. **Publicarea:** pe test e `091cab95`; felia aceasta
  pleacă acum.
  - **La linii:** atelierul, 3.Cu (la imprimantă), local până la unire; celelalte, fără felie pornită.
  - **La owner:** de încercat „În desenul cvs2” din Easy 3Draw; capturile reparației CSS a ferestrelor de import (pagina
    liniei atelierului); restul, neschimbat (3.Bf, imprimanta, placa 16, 20.1↑d, ADR 0371, 3.Bc).

## Starea pe 30.11.2026, seara (după a o sută douăzeci și una unire)

- **Publicarea:** `091cab95` (unirea 121) e pe test din 22:36 (completul de pe `main` 46493981846, verde: unit 11 839 /
  0, e2e 1 206 / 1 206, funcțiile pe emulatoare 146 / 146; `publica.yml` 46507887511); proba de fum, bună. **Pe test e
  tot ce e în `main`.**
- **30.11, 21:15: atelierul, 3.Cs (modulul secțiunilor) unit în `main`** (`b4adc2c9`, unirea 121, PR-ul `#116`);
  arborele unirii are codul lui `e935b901`; completul 46477693067 și rapidul, verzi. Fără interfață; mărimea,
  neschimbată.
  - **De ținut minte:** 3.Ct (piesa Easy 3Draw în foaie) aduce ~19 kB în total, nu ~2 (workerul modelului); rămân ~152
    kB sub plafon. Repară și CSS-ul comun al ferestrelor de import.
  - **La owner:** neschimbat (3.Bf, imprimanta, placa 16, 20.1↑d, ADR 0371, 3.Bc).

## Starea pe 30.11.2026, seara (după unirile 117–120)

- **Publicarea, 30.11, seara:** `5d3dc381` (unirile 115–116: modelul 3D pe planșă, ADR 0342) e pe test din 20:18
  (completul de pe `main` 46465055469, verde: unit 11 776 / 0, e2e 1 199 / 1 199, funcțiile pe emulatoare 146 / 146;
  `publica.yml` 46482815324); `f208cb46` (unirile 117–120: cotele șterse cu vectorul, unealta Arc, culorile
  categoriilor, fișa plăcii 16) e pe test din 20:58 (completul 46476881617, verde: unit 11 815 / 0, e2e 1 206 / 1 206,
  funcțiile pe emulatoare 146 / 146; `publica.yml` 46489657359). Probele de fum, bune. **Pe test e tot ce e în `main`.**
- **30.11, seara: 10.4↑m, 6.X↑, 3.Be (ale sesiunii principale) și 16.B↑f (fișa plăcii 16, linia frezelor), unite în
  `main`** (`fdfa9156`, `d66dcb58`, `548f56c9`, `cc211963`; PR-urile `#112`, `#114`, `#115`, `#110`). Stiva
  `unire-3011s`, completul 46462989265, verde; 16.B↑f, doar fișierele plăcii. **Publicarea:** lotul pleacă pe test acum.
  - **Propunerea 3.Bf** (cutiile mai strânse), pe `wip/3.Bf-spatiu` (peste 3.Be), pe canalul `bara`; neunită, la
    cuvântul owner-ului.
  - **La linii:** atelierul, 3.Cs (modulul secțiunilor); „3D din modele” și frezele, fără felie pornită (20.1↑d și
    16.A↑d, la cuvântul owner-ului, respectiv după placa 4); relieful și exportul, fără felie pornită.
  - **La owner:** de încercat Arcul, culorile și ștergerea cu cote; 3.Bf; tăierea plăcii 16 și freza de rotunjire;
    cuvântul pentru 20.1↑d; detaliile imprimantei; cele șapte întrebări ale ADR 0371; propunerea 3.Bc.

## Starea pe 30.11.2026, seara (după a o sută șaisprezecea unire din cloud)

- **30.11, 18:40: „3D din modele” 20.1↑c-7 și ADR 0342 al atelierului, unite în `main`** (`a776462a`, unirea 115, PR-ul
  `#111`; `7866da31`, unirea 116, PR-ul `#113`, doar documente). c-7: modelul pe planșă („Importă”, desenul umbrit,
  secțiunea Modelul); arborele unirii are codul lui `a783685b`; completul 46443393279 și rapidul, verzi. ADR 0342:
  acceptat de owner în sesiunea liniei atelierului (1c, un contur pe treaptă, 3B, din ambele locuri); feliile 3.Cs–3.Cu,
  pe ramura liniei. **Publicarea:** pe test e `5180cd4d`; lotul acesta pleacă acum.
  - **Documentul din `main` e v39.** Următorul număr liber, v40.
  - **Ale sesiunii principale, la porți:** 10.4↑m (`#112`, completul 46454965723), 6.X↑ (unealta Arc, `#114`, completul
    46459136694, otrăvurile 33 / 33), 3.Be (culorile categoriilor din extensia barei, `#115`, peste Arc, completul
    46462344139, otrăvurile 32 / 32). Se unesc într-o stivă, cu completul ei, peste `main`-ul acesta. 3.Bf (spațiul
    mort): măsurat pe capturi; ce se strânge, întrebat la owner.
  - **La linii:** atelierul pornește 3.Cs (modulul secțiunilor); „3D din modele”, fără felie pornită (20.1↑d, la
    cuvântul owner-ului); frezele, 16.B↑f pe ramură (`#110`), neraportată; relieful și exportul, fără felie pornită.
  - **La owner:** cuvântul pentru 20.1↑d; ce cutii să strângem (3.Bf); detaliile imprimantei care nu se leagă; cele
    șapte întrebări ale ADR 0371; propunerea 3.Bc; fondul semnului lui Easy 3Draw; creasta și banda pernei.

## Starea pe 30.11.2026, seara (șapte cereri ale owner-ului)

- **30.11, 17:00–18:30: șapte cereri ale owner-ului**, cu cuvintele lui în decizia din `CLAUDE.md`. Ale sesiunii
  principale: **10.4↑m** (cotele pleacă odată cu vectorul șters; `wip/10.4-cote-m`, `#112`, completul 46454965723), apoi
  **6.X↑** (unealta Arc), **3.Be** (culorile categoriilor din extensia barei, configurabile) și **3.Bf** (cutiile mai
  strânse). Ale liniei atelierului, întâi ca propuneri: orice piesă din Easy 3Draw adusă în foaie și „Din Easy 3Draw” în
  fereastra Imprimanta. Imprimanta care nu se mai leagă: fără cauză în aplicație; detaliile, cerute owner-ului.
  - **La linii:** frezele, 16.B↑f pe ramură (`#110`); „3D din modele”, 20.1↑c-7 pe ramură (`#111`); neraportate încă.

## Starea pe 30.11.2026, după-amiaza (după a o sută paisprezecea unire din cloud)

- **30.11, 15:45: frezele 16.B↑e-5 și e-6 unite în `main`** (`f0a50376`, unirea 114; PR-ul `#109`): rolul „pernă” în
  Tăierea și grupul „Perna” în fereastra exportului. Arborele unirii are codul lui `d6878ac1`; completul 46413598697 și
  rapidul, verzi. **Publicarea:** `5180cd4d` e pe test din 30.11, 16:46 (completul de pe `main` 46430508041, verde: unit
  11 772 / 0, e2e 1 196 / 1 196, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; proba de fum, bună). **Pe test e
  tot ce e în `main`.**
  - **Documentul din `main` e v39.** Următorul număr liber, v40.
  - **La linii:** frezele, 16.B↑f (fișa plăcii etapei 16, fără mașină), pornită de linie; „3D din modele” lucrează din
    nou (ramura ei s-a mișcat la 16:34: 20.1↑c-7), neraportată încă; atelierul, relieful și exportul, fără felie
    pornită.
  - **La owner:** cele șapte întrebări ale ADR 0371; propunerea 3.Bc; cuvântul pentru 20.1↑c-7; fondul semnului lui Easy
    3Draw; creasta pernei la colțurile ascuțite și banda ei implicită (⌈2·D⌉).

## Starea pe 30.11.2026, la prânz (după a o sută treisprezecea unire din cloud)

- **30.11, 13:55: frezele 16.B↑e-1…e-4 unite în `main`** (`5490cc8e`, unirea 113): perna ridicată (Raised Round),
  **documentul v39**. Arborele unirii are codul lui `1666d04c`; completul 46400882611 și rapidul, verzi. **Publicarea:**
  `2625c06c` e pe test din 30.11, 15:25 (completul de pe `main` 46412765407, verde: unit 11 761 / 0, e2e 1 194 / 1 194,
  funcțiile pe emulatoare 146 / 146, paginile 64 / 64; proba de fum, bună). **Pe test e tot ce e în `main`.**
  - **Documentul din `main` e v39.** Următorul număr liber, v40.
  - **La linii:** frezele, 16.B↑e-5 și e-6 pe ramură (`ec91f316`), cu porțile în lucru; PR-ul nou al ramurii, `#109`
    (`#87` e închis); „3D din modele” așteaptă cuvântul owner-ului pentru 20.1↑c-7; atelierul, relieful și exportul,
    fără felie pornită.
  - **La owner:** cele șapte întrebări ale ADR 0371; propunerea 3.Bc; cuvântul pentru 20.1↑c-7; fondul semnului lui Easy
    3Draw; creasta pernei la colțurile ascuțite.

## Starea pe 30.11.2026, înainte de prânz (după a o sută douăsprezecea unire din cloud)

- **30.11, 11:40: atelierul 3.Cr unit în `main`** (`5e3ba6a0`, unirea 112; Easy 3Draw 18.55.0; PR-ul `#108`): semnul din
  bara planificatorului e cărămida. Arborele unirii e al lui `61cb5dc8`; completul 46379966799 pe `4a1dbb15` (același
  cod), verde. **Publicarea:** `260804b9` e pe test din 30.11, 12:47 (completul de pe `main` 46392901444, verde: unit 11
  716 / 0, e2e 1 194 / 1 194, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; proba de fum, bună). **Pe test e tot
  ce e în `main`.** Rularea de noapte programată (46395433705) a pornit la 11:57 pe același commit.
  - **Documentul din `main` e v38. v39 e al liniei frezelor** (16.B↑e-4, `perna` pe `tesire`). Următorul număr liber,
    v40.
  - **La linii:** frezele, 16.B↑e-1…e-3 pe ramură (`65defc59`), cu porțile în lucru, apoi e-4; „3D din modele” așteaptă
    cuvântul owner-ului pentru 20.1↑c-7; atelierul, relieful și exportul, fără felie pornită.
  - **La owner:** cele șapte întrebări ale ADR 0371; propunerea 3.Bc; cuvântul pentru 20.1↑c-7; fondul semnului lui Easy
    3Draw.

## Starea pe 30.11.2026, dimineața (după a o sută unsprezecea unire din cloud)

- **30.11, 08:15: Proiectele 15.C↑d-2 unită în `main`** (`8382a9f8`, unirea 111; PR-ul `#107`): bifa fișierului e „Fără
  imagini, reliefuri și modele 3D”, iar textele și manualul numesc și modelele 3D. Porțile, pe `bb5cad29` (completul
  46356249715, verde). **Publicarea:** `2819df8a` (unirile 109–110, documentul v38) e pe test din 30.11, 08:14
  (completul de pe `main` 46356281021, verde; proba de fum, bună); `92a58bdc` (unirea 111), din 30.11, 09:33 (completul
  46365761681, verde: unit 11 713 / 0, e2e 1 194 / 1 194, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; proba de
  fum, bună). **Pe test e tot ce e în `main`.**
  - **Documentul din `main` e v38. v39 e al liniei frezelor** (16.B↑e-4, `perna` pe `tesire`; dat pe 30.11, 11:17).
    Următorul număr liber, v40.
  - **La linii (30.11, 11:20):** frezele, 16.B↑e-1…e-3 pe ramură (`65defc59`), cu porțile în lucru, apoi e-4; „3D din
    modele” **așteaptă cuvântul owner-ului pentru 20.1↑c-7** (nu lucrează la ea, cum scria aici; știe de eticheta nouă);
    atelierul, 3.Cr pe ramură (`4a1dbb15`), neraportată; relieful și exportul, fără felie pornită.
  - **La owner:** cele șapte întrebări ale ADR 0371; propunerea 3.Bc (completul în joburi paralele).

## Starea pe 30.11.2026, dimineața (după a o sută zecea unire din cloud)

- **30.11, 06:50: „3D din modele” 20.1↑c-5 și c-6 unite în `main`** (`891051ce`, unirea 110; PR-ul `#89`). Arborele unirii
  e al lui `bb9ac4e1`: completul 46345369889 (pe `b4ecc22d`, același cod al aplicației) și rapidul, verzi.
  - **Documentul e v38.** Următorul număr liber, v39.
  - **Publicarea:** `61fb58ca` e pe test din 05:31 (Relieful 2; proba de fum, bună); bucla vârfului de acum, pornită.
  - **De făcut pe linia Proiectelor:** eticheta bifei „Fără imagini și reliefuri” (lasă afară și modelele), înaintea
    lui 20.1↑c-7.
  - **La linii:** „3D din modele”, 20.1↑c-7 în lucru; celelalte, fără felie pornită.

## Starea pe 30.11.2026, dimineața (după a o sută noua unire din cloud)

- **30.11, 05:35: 28.8↑w unită în `main`** (`9b1a95b2`, unirea 109; PR-ul `#106`; doar o probă). Arborele unirii e al lui
  `9546b1a2`: completul 46339099027, verde.
  - **Publicarea:** completul de pe `main` al lui `61fb58ca` (46340095051), verde; publicarea, pornită la 05:28. Vârful de
    acum are în plus doar o probă: pleacă pe test cu lotul următor.
  - **La linii:** „3D din modele”, 20.1↑c-5 (v38) pe ramură, de raportat cu completul și otrăvurile; exportul, relieful,
    frezele și atelierul, fără felie pornită.

## Starea pe 30.11.2026, dimineața (după a o sută opta unire din cloud)

- **30.11, 04:10: Relieful 2 (19.1↑c–i) unit în `main`** (`a30bf118`, unirea 108; PR-ul `#91`). Dovada: completul
  unirii pe `9d450cfb` (46329745544, verde: unit 11 699 / 0, e2e 1 194 / 1 194, funcțiile pe emulatoare 146 / 146,
  paginile 64 / 64).
  - **Documentul e v37.** v38, „3D din modele” (linia, anunțată); următorul liber, v39.
  - **La owner:** cele șapte întrebări din ADR 0371; propunerea completului în joburi paralele (3.Bc); proba pe mașină
    a canelurii, încrucișărilor și teșirii; tăierea plăcii 18.
  - **La linii:** frezele, exportul, atelierul și relieful, fără felie pornită; „3D din modele”, forma `model` (v38).

## Starea pe 30.11.2026, spre dimineață (după a o sută șaptea unire din cloud)

- **30.11, 03:04: completul de pe `main` (`3969b5ac`, 46325662488), roșu** la `import.spec.ts:744` (sfatul peste
  extensie); nimic publicat din el. **30.11, 03:25: reparația 3.Bd (doar proba) unită în `main`** (`188c3953`, unirea
  107). Publicarea: pe test e tot `382d1e2c`; completul lui `7175efe4` de pe `main` (46330464932) rula la unire, cu proba nereparată; vârful cu reparația pleacă pe test cu bucla lui.
  - **La linii:** relieful, 19.1↑c–i pe `f7042855` (unirea pregătită pe `unire-3011h`); nota atelierului (`34fa7dd7`)
    intră cu lotul lui.

## Starea pe 30.11.2026, noaptea (după a o sută șasea unire din cloud)

- **30.11, 02:35: atelierul 3.Cq unit în `main`** (`93f18ad4`, unirea 106; Easy 3Draw 18.54.0; PR-ul `#103`). Dovada:
  completul unirii pe `8980d4b8` (46320869175, verde). Linia n-are altă felie pornită (următoarea versiune, 18.55.0).
- **30.11, 01:45: stiva unită în `main`** (`6b92f3de`: 16.B↑d-4; `1ed6d8e4`: exportul 28.8↑t–v; `3e05d33c`: Proiectele
  15.C↑d; unirile 103–105). Dovada: completul vârfului stivei, pe `3e05d33c` (46317534688, verde: unit 11 583 / 0, e2e 1 183 /
  1 183, funcțiile pe emulatoare 146 / 146, paginile 64 / 64). **ADR 0371 propus** (proiectele în cont), în
  `main` ca document.
  - **Documentul e v36.** v37, relieful; v38, „3D din modele”; următorul liber, v39.
  - **La owner:** cele șapte întrebări din ADR 0371; propunerea completului în joburi paralele (3.Bc, ramura
    `wip/3.Bc-complet-paralel`: rularea de probă 46316740898, verde, 33 de minute de la pornire la capăt, față de
    65–80 într-un singur job); proba pe mașină a canelurii, încrucișărilor și teșirii.
  - **La linii:** frezele, fără felie pornită (16.B↑e și f, la cuvântul owner-ului); exportul, fără felie pornită;
    relieful, de raportat 19.1↑c–i după migrarea v36 → v37; atelierul, fără felie pornită (3.Cq, în
    `main`).
  - **Publicarea:** `bad9e41e` și `382d1e2c` sunt pe test din 30.11, 01:05 și 01:12 (probele de fum, bune); bucla
    vârfului de acum, pornită.

## Starea pe 30.11.2026, noaptea (după a o sută doua unire din cloud)

- **30.11, 00:00: lotul frezelor unit în `main`** (`a00845c8`: 16.B↑b, v34; `30775b9a`: 16.B↑c, c-2, d-1…d-3, v35 și
  v36; unirile 101–102). Dovada: completul unirii pe `57c8cc79` (46309022772, verde: unit 11 564 / 0, e2e 1 153 / 1 153,
  funcțiile pe emulatoare 146 / 146, paginile 64 / 64). Codul intrat: cel probat, plus 3.Bb (deja în `main`); rapidul lui, verde; completul lui (46312184149), încă în lucru la unire. PR-ul `#87` rămâne deschis (linia merge
  mai departe cu d-4).
  - **Documentul e v36.** v37, relieful; v38, „3D din modele”; următorul liber, v39.
  - **Mesajele, scrise:** frezelor (aduce `main`, raportează d-4, `4092a289`), reliefului (v36 e în `main`: migrarea
    v36 → v37, apoi raportul 19.1↑c–i), exportului (aduce `main` din nou înaintea raportului t–v). Liniei „3D din
    modele” i se scrie când v37 e în `main`.
  - **Publicarea:** bucla lui `bad9e41e` rulează (completul pe `main`); lotul acesta pleacă după ea, cu bucla lui.

## Starea pe 29.11.2026, noaptea (după a suta unire din cloud)

- **29.11, 23:31: Proiectele 15.C↑b, 3.Cp a atelierului și Proiectele 15.C↑c unite în `main`** (`4ac1eca5`, `bf9cc268`,
  `aec64ab5`; unirile 98–100). Dovada: completul stivei (`unire-2911y`, 46303541899, pe `1053490e`, verde: unit
  11 378 / 0, e2e 1 147 / 1 147, funcțiile pe emulatoare 146 / 146, paginile 64 / 64). Refăcute peste `main`-ul reparat
  (`e14517a0`), au codul lui `1053490e` plus reparațiile incidentului (doar probe și CI). PR-urile `#101`, `#88`, `#102`.
  - **Publicarea:** pe test e tot `fce097da`. Rapidul lui `e14517a0` a fost oprit de împingerea lui `aec64ab5` (rapidul
    ține o singură rulare pe ramură), deci bucla lui a ieșit cu „rapidul nu e verde”. Bucla, pornită din nou pe vârful
    lui `main` (registrul acesta, doar `.md`: nu pornește alt rapid). Pleacă tot ce e în `main` de la 10.4↑j încoace,
    cu serverul întâi (funcția `preferinte`, regulile).
  - **Frezele, la porți peste `main`-ul acesta:** `unire-2911s2` (`b3f18f24`: + 16.B↑b din `9dd9abe0`, + c, c-2,
    d-1…d-3 din `392d4455`; completul 46312184149). Registrul acesta a intrat peste `aec64ab5`, deci cele două uniri
    se refac peste el (doar `.md` diferă) și se compară codul. Alt complet în lucru: `unire-2911z` (46309022772).
    **Nu se împinge cod în `main` cât rulează rapidul lui `aec64ab5`.**
  - **Mesajele:** atelierului, scris (3.Cp în `main` → aduce `main`, împinge 3.Cq). De scris la unirea frezelor:
    frezelor (aduce `main`, raportează d-4), reliefului (v36 în `main` → migrarea v36 → v37, raportează c–i),
    exportului (aduce `main` din nou înaintea raportului t–v); apoi liniei „3D din modele”, când v37 e în `main`.

## Starea pe 29.11.2026, noaptea (după a nouăzeci și șaptea unire din cloud)

- **29.11, 23:35: incident pe `main`, reparat înainte.** Completul lui `8e2978ba` (46305760705), roșu la două probe
  sensibile la timp (`degrosare.spec.ts`, limita de 30 s; `export.viteza.spec.ts:115`, o tastă de 35 ms la pragul de
  30), pe cod care trecuse verde cu o oră înainte. Unite în `main` (`e2794530`, unirea 97): 3.Ba (limitele a patru
  probe lungi), 3.Bb (proiectul `edge-timp`, probele de viteză singure, după celelalte), limita completului la 120 de
  minute. **Publicarea n-a plecat: pe test e `fce097da`.** Bucla de publicare, pornită din nou pe `main`-ul de acum.
  - **Stiva, de refăcut peste `main`-ul acesta:** 15.C↑b (`a22f583c`), 3.Cp (`3fbb0552`), 15.C↑c (`25e2b691`), frezele
    (`9dd9abe0`, `392d4455`). Dovada lor: completul lui `unire-2911z` (46309022772, pe `57c8cc79`: tot, cu 3.Ba și
    limita de 120; fără 3.Bb). Completele `unire-2911y` (46303541899) și `unire-2911y3` (46307742392), în lucru.
  - **Mesajele de scris la unire:** atelierului (3.Cp în `main` → împinge 3.Cq), frezelor (lotul în `main` → aduce
    `main`, raportează d-4), reliefului (v36 în `main` → migrarea v36 → v37, raportează c–i), apoi liniei „3D din modele”
    (v37 în `main` → forma `model`, v38). Exportul aduce `main` din nou înaintea raportului t–v.

- **29.11, 22:10: cotele 10.4↑j, k și l, bara pe două rânduri (3.Az) și „3D din modele” (20.1↑a, b, c-1…4) unite în
  `main`** (`4addaab6`, `159d24fe`, `4b3a680d`, `2dc8a1c9`, `f5c74714`; unirile 92–96; `unire-2911v`, cu completul
  46299291653 și rapidul verzi; `main` nu se mișcase, deci au intrat chiar commit-urile probate). PR-urile `#97`, `#99`,
  `#98`, `#89`, `#100`.
  - **Publicarea:** `fce097da` e pe test din 22:00 (proba de fum, bună). Lotul acesta pleacă acum; are funcția
    `preferinte` și regulile Firestore schimbate, deci serverul pleacă întâi (`scripts/publica.ts` o face singur).
  - **La porți, una peste alta, din `f5c74714`:** `unire-2911w` (`e77491c5`: + 15.C↑b; completul 46300210162),
    `unire-2911x` (`fa9382be`: + 3.Cp a atelierului, `3fbb0552`; completul 46300584747), `unire-2911y` (`1053490e`:
    + 15.C↑c, `25e2b691`, PR-ul `#102`; completul 46303541899). La verde, fiecare se reface peste registrul din `main` și
    se compară codul cu al unirii probate (`git diff` gol în afara `.md`).
  - **Numerele schemei, hotărâte la 22:05:** v34, v35, v36 frezele (16.B↑b, c, d: teșirea rămâne v36, cum e în ramura
    ei); v37 relieful (19.1↑c); v38 „3D din modele” (forma `model`); următorul liber, v39. Scris celor trei linii.
  - **Lotul frezelor:** `9dd9abe0` (16.B↑b, verde) și `392d4455` (c, c-2, d-1…d-3; completul 46302131869, în lucru).
    Când linia scrie că e verde: două uniri peste stivă (`unire-2911z`), cu completul lor. Linia nu mai aduce `main`.
  - **De scris liniilor, acum:** exportul (3.Az și modelele sunt în `main`: aduce `main`, își pune probele barei la zi,
    raportează 28.8↑t–v); „3D din modele” (feliile ei sunt în `main`).
  - **De scris mai târziu:** reliefului, când v36 e în `main`; liniei „3D din modele”, când v37 e în `main`; atelierului,
    când 3.Cp e în `main` (împinge 3.Cq).
  - **Linia Proiectelor:** b și c, gata; urmează 15.C↑d (proiectul legat de un fișier, Ctrl+S: `showSaveFilePicker`,
    mânerul ținut în IndexedDB, proba cu mânere OPFS) și 15.C↑e (proiectele în cont: întâi ADR 0371, cu întrebările).
- **29.11, 20:14: cotele 10.4↑h și 10.4↑i și rigla 6.W↑ unite în `main`** (`2c68c21b`, `d37f5223`, `4fb5d741`; unirile
  89–91; codul e al unirii m, `bdd9b960`, cu completul 46286847530 și rapidul verzi). PR-urile `#94`, `#95`, `#96`.
  - **La porți:** `unire-2911n` (`d46fa116` = m + cotele k `7df83c21`, cu j în ea, + 3.Az `53adcdbc`; completul
    46292869471). La verde: trei uniri (j, k, 3.Az), refăcute peste `main`, cu registrul lor.
  - **Publicarea:** `14cd04b4` e la `publica.yml` (46293037509); după el pleacă `main`-ul de acum.
  - **În lucru:** 10.4↑l pe `wip/10.4-cote-l` (în `scratchpad/lucru-k`): contractul, serverul, regula, editorul și
    formularul „Aplicația” din fila Setări a adminului, scrise, cu probele unitare și pe emulatorul Firestore; probele
    cap-coadă (formularul din `/admin`, sosirea pragului în editor, efectul pe pânză), scrise; rămân rularea lor pe
    emulatoare, otrăvurile, documentele, PR-ul.
- **29.11, 20:10: Proiectele a-4 și a-5 unite în `main`** (`b51ed349`, a optzeci și opta unire; arborele e al lui
  `ca1ef9ba`, cu completul 46285568871 și rapidul verzi). **`main` `14cd04b4` e la publicare** (bucla
  `ci-si-publica.sh`; completul lui, verde la 20:03); lotul acesta pleacă după.
  - **La porți, una peste alta:** `unire-2911m` (`bdd9b960` = `ca1ef9ba` + cotele h `e1ea1c57` + i `875f662b` + rigla
    6.W↑ `95893189`; completul 46286847530) și `unire-2911n` (`d46fa116` = m + cotele k `7df83c21`, cu j în ea, + 3.Az
    `53adcdbc`; completul 46292869471). La verde: m intră ca trei uniri (h, i, 6.W), apoi n ca trei (j, k, 3.Az),
    fiecare cu registrul ei; codul din `main` trebuie să fie cel al unirii testate (`git diff` gol în afara `.md`).
  - **PR-urile sesiunii principale:** `#92` (a-4, a-5), `#94` (h), `#95` (i), `#96` (6.W↑), `#97` (j), `#98` (3.Az),
    `#99` (k).
  - **În lucru:** 10.4↑l (pragul de zoom al cotelor, reglat din `/admin`), pe `wip/10.4-cote-l`, în
    `scratchpad/lucru-k`: contractul (`shared/setariAplicatie.ts`), serverul (callable-ul `preferinte`: citirea dă
    setările aplicației, owner-ul le scrie cu audit), regula și partea din editor (`pragZoomCote.ts`), cu probele lor;
    rămân formularul din fila Setări a adminului, probele cap-coadă pe emulatoare, otrăvurile, documentele.
  - **În containerul acesta, `masina-wifi-pod.spec.ts:44` cade și pe `main` neschimbat** (podul la `esp3d.local`): ține
    de mediu; în CI trece.
- **29.11, 18:40: 19.1↑a și 19.1↑b (Relieful 2) unite în `main`** (`a9b30218`, a optzeci și șaptea unire; codul e al lui
  `09f46506`, cu completul 46274297617 și rapidul verzi). **Stiva de uniri e goală.** Linia reliefului aduce `main` și
  raportează 19.1↑c + d (v37, deocamdată) când v34–v36 sunt în `main` sau la schimbul de numere.
- **Felia cotelor 10.4↑h** (cifrele la mărimea de pe ecran), pe `wip/10.4-cote-h`: codul și probele, împinse; otrăvurile
  și porțile, în lucru. Apoi 10.4↑i–l și rigla (6.W↑), din cererile owner-ului de azi (ADR 0330).
- **29.11, 17:46: 18.1↑h-10 (relieful) unită în `main`** (`0f309dcf`, a optzeci și șasea unire; codul e al lui
  `1c913710`, cu completul 46273614792 și rapidul verzi). Urmează j (19.1↑a + b, `unire-2911j`, completul 46274297617),
  refăcut peste registrul acesta.
- **29.11, 17:40: cererile owner-ului despre cote** (în sesiunea principală): cifra cotei, fixă pe ecran, mai mică sub
  un prag de zoom reglabil de el din admin; previzualizarea vie la scalarea unui vector, cu cotele, ca un comutator în
  Setări, pornit implicit; măsurarea simplă a unghiurilor. Linia cotelor n-are sesiune: le lucrează sesiunea
  principală, pe o ramură din `main`, după stivă (întâi cercetarea și ce se vede azi, apoi proba, apoi codul).
- **29.11, 17:35: 16.B↑a (frezele) unită în `main`; documentul e v33** (`ef6c832b`, a optzeci și cincea unire; codul e
  al lui `5434b811`, cu completul 46272525920 și rapidul verzi). Scris liniei frezelor (aduce `main` pentru 16.B↑b și
  16.B↑c) și liniei „3D din modele” (v33 e în `main`; ea așteaptă v35). **Un câmp nou pe altă linie ia v38.**
- **29.11, 17:30: 3.Co (atelierul) unită în `main`** (`73df8ba5`, a optzeci și patra unire; codul e al lui `31ca2185`,
  cu completul 46271851650 și rapidul verzi). Scris liniei: aduce `main`, apoi raportează 3.Cp. Pe test, cu lotul
  următor.
  - **Numerele schemei, din 16:58:** v33 16.B↑a, v34 16.B↑b, **v35 16.B↑c** (frezele, gata în afară de schemă), **v36
    „3D din modele”** (20.1↑c), **v37 relieful** (19.1↑c), deocamdată; următorul liber, v38. De anunțat: frezele când
    v33 e în `main`; „3D din modele” când intră v33, v34 și v35.
  - **Lanțul de uniri peste `main` e pregătit** în `scratchpad/unire` (ramura `unire-main`), cu funcția `pas` (îmbină
    commit-ul liniei, rezolvă documentele, scrie din nou catalogul controalelor, compară codul cu unirea testată).
    După fiecare registru împins, lanțul se reface peste el.
  - **Proiectele:** a-4 și a-5 gata pe `wip/15.C-proiecte-a5` (`a547c494`, `AndreiBesliu/cvs2#92`), completul
    46278079530 în lucru; intră după stivă.
- **29.11, 16:50: Proiectele a-1, a-2 și a-3 unite în `main`** (`63699ec3`, a optzeci și treia unire; arborele e al
  lui `5b6b21b9`, cu completul 46266474508 și rapidul 46266472428 verzi). Lotul 74, cu 16.A↑f-6:
  publicarea pe test, pornită la unire (`ci-si-publica.sh`; completul pe `main` întâi).
  - **Numerele schemei:** v33, frezele (16.B↑a, la porți); **v34, frezele** (16.B↑b, `canelura`: gata, în afară de
    schemă); **v35, „3D din modele”** (20.1↑c, forma `model`; o scrie după ce v34 e în `main`: de anunțat atunci);
    **v36, frezele** (16.B↑c, `incrucisari`; oracolul independent, doar cu „da”-ul owner-ului); **v37, deocamdată, relieful**
    (19.1↑c, `reteta` pe strat); **următorul liber, v38**. Numerele se unesc în ordine; după v35, felia gata prima ia
    numărul mai mic (de hotărât la raport și de scris amânduror liniilor). (Întâi dădusem v34 liniei „3D din modele”, care ceruse
    prima; schimbate la 15:57, fiindcă frezele erau gata.)
  - **Stiva de uniri, în ordinea rapoartelor** (coada CI-ului a fost lungă, deci fiecare are ramura și completul ei,
    puse una peste alta; fiecare intră în `main` la verdele ei, cu codul identic cu ramura de unire):
    1. `unire-2911g` (`31ca2185`): **3.Co**, atelierul (`706c3a7d`, `#88`; lanțul șenilei, Easy 3Draw 18.52.0);
       completul 46271851650;
    2. `unire-2911h` (`5434b811`): **16.B↑a**, frezele (`629c3103`, `#87`; `decalare`, documentul v33); completul
       46272525920. După ea: scris liniei frezelor (aduce `main` pentru 16.B↑b);
    3. `unire-2911i` (`1c913710`): **18.1↑h-10**, relieful (`ec773e06`, `#85`); completul 46273614792;
    4. `unire-2911j` (`09f46506`): **19.1↑a și 19.1↑b**, relieful (`6aad4133`, `#91`; vârful PR-ului are 19.1↑c în
       lucru: se unește commit-ul, nu vârful); completul 46274297617.
    De îndreptat în registru la unirea lor: rândul lui ADR 0325 din indexul ADR („acceptat”) și „v34” din ADR 0325
    (numărul lui 19.1↑c e v37, deocamdată). De verificat în transcrieri, înaintea scrierii ca decizii: răspunsurile
    owner-ului la ADR 0325 și la ADR 0350, „continua cu 16.B↑c”, „pornește 19.1↑c”.
  - **De la „3D din modele”:** 20.1↑a, 20.1↑b și 20.1↑c-1…3 (fără document) pe `4a30be8c` (`#89`), la porți; raportul,
    la verde. Partea de document (v35) o scrie după ce v34 e în `main`: **de anunțat atunci.**
  - **Proiectele, mai departe:** a-4 gata pe `wip/15.C-proiecte-a4` (`ae0a6bc0`, otrăvurile 50 / 50); a-5 scrisă pe
    `wip/15.C-proiecte-a5`, cu otrăvurile din browser în lucru. Intră împreună, ca lotul următor al liniei, după stivă.
- **29.11, 15:10: 16.A↑f-6 unită în `main`** (`980612cc`, a optzeci și doua unire; arborele are codul lui `68826b0d`,
  cu rapidul și completul liniei verzi). Publicarea pe test, cu lotul acesta (lotul 74). De la linii: ADR 0325
  (Relieful 2) propus pe `wip/19.1-relief2` (`#91`); `decalare` (v33) doar cu freza profilată; 18.1↑h-10 la porți
  (`352bf261`). **Proiectele:** a-1 și a-2 pe `8a913b13`, la porți (completul 46265017436); a-3 pe
  `wip/15.C-proiecte-a3` (ramură separată: o împingere pe ramura PR-ului oprește rapidul commit-ului de unit).
- **29.11, 14:25: ce au adus liniile după pornire** (cuvintele owner-ului, verificate în transcrierile lor):
  - **relieful:** ADR 0324 unit în `main` (`1ee546d0`, doar documente, rapidul verde pe `9460679c`); owner-ul, în
    sesiunea liniei, la 13:51: „1a, 2a, 3a, pornește refuzul devreme” (plafonul programului în două trepte, blocul de
    tăieri în IR, mai puține puncte pe linie nu acum); 18.1↑h-10 în lucru. **18.1↑h-14 (senderul pe octeți) n-are încă
    cine s-o facă:** o hotărăște sesiunea principală când se ajunge la ea (recomandarea: linia reliefului, ca refactor
    octet cu octet, cu proba pe emulatorul GRBL);
  - **frezele:** ADR 0306 (restul etapei 16, feliile 16.B↑a–f), propus pe `wip/16.B-etapa16`
    (`AndreiBesliu/cvs2#87`); owner-ul a răspuns în schiță (1a–6a) și a confirmat în sesiunea liniei, la 14:06: „am
    răspuns la întrebări, mergem cu recomandările”. **Documentul v33 e dat frezelor** (16.B↑a, câmpul `decalare`);
    **următorul liber e v34**. Oracolul canelurilor împletite, scris de un agent: linia cere întâi acordul owner-ului,
    cu durata și costul spuse (regula agenților);
  - **3D din modele:** ADR 0350 propus pe ramură (`95791b38`), cu schița și opt întrebări, la owner;
  - **Proiectele (sesiunea principală):** ADR 0370 acceptat de owner (1c, 2a, 3a, 4a); 15.C↑a-1 scrisă pe
    `wip/15.C-proiecte` (`66ea018a`), cu otrăvurile și porțile în lucru. Curățarea resurselor ștergea imaginile și
    reliefurile altui proiect: dovedit cu proba, reparat în felie.
- **29.11, ~13:50: „ok, ridica plafonul la 1200 kB si porneste cele patru si poti incepe 4.Proiectele”** (owner-ul, în
  sesiunea principală):
  - **plafonul total 1 200 kB** (ADR 0147; `scripts/build-determinist.ts`); pornirea rămâne 125 kB (mai sunt 7,1 kB);
  - **Relieful 2** (etapa 19), spus liniei reliefului (ADR 0325–0329; rezervă 0380–0389);
  - **canelurile, teșirea și Raised Round** (etapa 16), spuse liniei frezelor, după f-6 (ADR 0306–0309; rezervă
    0390–0399);
  - **3D din modele** (etapa 20), linie nouă: nota `docs/linii/modele3d.md`, ramura `wip/20.1-modele3d`, ADR 0350–0369;
    sesiunea ei, pornită din sesiunea principală la 14:03 (`session_01QcxiUZnNNqwQ78w4nF8LUb`), cu brief-ul ca prim mesaj;
  - **Proiectele** (15.C↑), linie nouă, lucrată de sesiunea principală: nota `docs/linii/proiecte.md`, ramura
    `wip/15.C-proiecte`, ADR 0370–0379. **ADR 0370 propus** (`a7ac13d8`, pe ramură), cu patru întrebări la owner.
  - Plafonul și notele, în `main` din 14:02 (`6c620127`; rapidul 46259589786 pe `c83e3ad3`, verde).
  - **Schema:** documentul e v32; v33 îl ia prima linie care îl cere (relieful, frezele sau modelele). Următoarea linie
    nouă ia ADR-urile de la 0400.
- **29.11, 13:41: linia reliefului a scris ADR 0324 (propus, mișcările compacte)**, la „scrie ADR-ul pentru întrebarea
  6, mișcările compacte” al owner-ului din sesiunea ei (verificat în transcriere); `a5543e0a`, doar documente, de unit la
  rapidul verde. Găsit de ea: postul refuză peste 2 M de linii (`PLAFON_LINII`), sub plafonul de 20 M de puncte al
  finisării, deci un relief foarte mare se calculează, apoi exportul cade; refuzul devreme e prima felie recomandată,
  la cuvântul owner-ului.

- **29.11, 13:28: linia frezelor a pornit 16.A↑f-6** („Pune-o înapoi în bibliotecă” pentru o freză profilată, pusă înapoi
  ca freză „Desenată”), la „continua cu recomandările” al owner-ului, spus în sesiunea liniei (verificat în transcrierea
  ei); ramura `wip/16.A-freze-f6`, din `main` `2b8a572f`. Documentul rămâne v32; nimic pe server. Atinge fereastra
  exportului; nicio altă linie nu lucrează acum acolo.
- **29.11, la prânz: owner-ul a întrebat ce se mai poate porni într-un worktree separat.** Răspunsul, cu recomandarea: 3D
  din modele (etapa 20, worktree nou), Relieful 2 (etapa 19, în sesiunea reliefului), canelurile, teșirea și Raised Round
  (etapa 16, în sesiunea frezelor), proiectele cu fișierul `.cvs2` (worktree nou); înaintea lor, plafonul total (mai sunt
  32,5 kB; recomandat 1 200 kB). **Nimic din ele nu e pornit: așteaptă cuvântul lui.**
- **Pragul, adus la zi** (`ACOPERIRE-ARTCAM-DESKPROTO.md`): rândurile reliefului făcute de linie pe 24–28.11 (relieful din
  imagine, alinierea pixelilor, litofania, combinarea, 4000², straturile, imaginea pe 16 biți) arătau încă „de făcut”.

- **A optzeci și una unire (28.11, ~15:00):** 16.A↑g-1…g-3, valorile frezei pe material și calculatorul avansului
  (`47559857` = relieful + `cb446b9d`, PR-ul #84; ADR 0305); completul combinat 46141776092 și al liniei 46141657991,
  verzi. Documentele lui `main` aduse în `61fcd394`. Totalul 967,5 / 1 000 kB. Lotul 73, cu relieful, după lotul 72. Nicio linie n-are
  felie pornită.

- **A optzecea unire (28.11, ~14:45):** relieful, 18.1↑f, g, g-2, g-3, i, h-1…h-8 (`b414cfe6`, din `a8dbc75b`, PR-ul #81;
  ADR 0321–0323), refăcută peste f-5; completul liniei 46137909881 și al unirii 46141598350, verzi. Documentele lui `main`
  aduse în `674178c1`. Lotul 73, cu frezele g, după lotul 72. Frezele g (`cb446b9d`) sunt peste el pe `unire-2811h` (`47559857`), cu
  completul combinat 46141776092 în lucru.

- **A șaptezeci și noua unire (28.11, ~13:45):** 16.A↑f-5, silueta desenată în „Frezele mele” (`6d593c2a`, din `f5bcb2b9`,
  PR-ul #83; ADR 0304 §5); arborele, al lui `f5bcb2b9`, cu completul 46134777174 verde. Lotul 72, după lotul 71. Relieful
  (18.1↑f, g, i, h, g-2, g-3, din `a8dbc75b`) e pe `unire-2811f` (`b414cfe6`, refăcută peste f-5), cu completul 46141598350
  în lucru; frezele au g-1…g-3 la porți. Unită la ~14:45 (a optzecea unire).

- **A șaptezeci și opta unire (28.11, ~12:25):** 3.Cn, ventilatorul în „Modelul” (`e1b2d6e6`, din `240259ee`, PR-ul #82;
  ADR 0341, Easy 3Draw 18.51.0); arborele, al lui `240259ee`, cu completul 46129637888 verde. Lotul 71, pe test de la ~13:57.
  Linia atelierului n-are altă felie pornită.

- **A șaptezeci și șaptea unire (28.11, ~11:20):** 18.1↑j, straturile reliefului (`385f792d`, din `936ee2d3`, PR-ul #81);
  arborele, al lui `936ee2d3`, cu completul 46124373639 verde. Documentul rămâne v32 (v33, nefolosit). Lotul 70, pe test de la ~12:30.
  Pe ramura reliefului, după ea: 18.1↑f, g, i (porțile în lucru), apoi 18.1↑h.

- **Liniile, repornite pe 28.11 la 09:40** („Porneste sesiunile, pune-le sa continue cu ce aveau la rand”): frezele, 16.A↑f-5
  (editorul siluetei desenate), apoi g; relieful, straturile și combinarea (rândul „18.1↑e” din tabelul ADR 0310, cu id nou),
  apoi litofania, imaginea gri pe 16 biți, 4000²; v33 e al lui; atelierul își alege felia din nota lui, cu recomandarea (ADR
  scurt în 0341–0349 dacă e o direcție nouă), Easy 3Draw 18.51.0. Exportul n-are nimic de pornit (28.8↑m vine cu Clasicul,
  9a după placa 2).

- **Pe test:** `0f1e0766` (lotul 63: 3.Cm-1 și 3.Cm-2, elicele după audit, Easy 3Draw 18.45.0; publicat pe 27.11 la 14:42,
  cu serverul neschimbat; completul pe `main` 46000826509, verde; proba de fum, bună). Înainte: `3fdb260d` (lotul 62:
  16.A↑f-1 și f-2, profilul desenat al frezei, documentul v32), la 14:29 (completul 45987677967). Înainte: `8e23171c` (lotul 61: 28.8↑s, numele, apoi locul, în lista exportului; publicat pe 27.11 la 13:29, cu
  serverul neschimbat; completul pe `main` 45978853739, verde; proba de fum, bună). Înainte: `244dce86` (lotul 60: 16.A↑e-6, profilul pe o parte cu bila și cu toroidala; publicat pe 27.11 la 12:21, cu
  serverul neschimbat; completul pe `main` 45969456308, verde; proba de fum, bună). Înainte: `a67ec32c` (lotul 59: 16.A↑e-5, buzunarul cu bila și cu toroidala; publicat pe 27.11 la 10:35, cu
  serverul neschimbat; completul pe `main` 45956556314, verde; proba de fum, bună). Înainte: `eac92d1c` (lotul 58: 16.A↑e-4, bila și toroidala în proiect; publicat pe 27.11 la 08:38, cu
  serverul neschimbat; completul pe `main` 45946101842, verde; adresa de test o servește). Înainte: `3ecb5678` (lotul 57: 16.A↑e-3, canelura cu bila și cu toroidala; publicat pe 27.11 la 07:08, cu
  serverul neschimbat; completul pe `main` 45937766970, verde; proba de fum, bună). Înainte: `7f3938aa` (lotul 56:
  16.A↑e-2, elicea cu bila și cu toroidala, simulată exact), pe 27.11 la 06:03 (completul 45931468767); `8270aae7` (lotul 55: 16.A↑e-1, freza toroidală, documentul v31; publicat pe 27.11 la 04:58, cu
  serverul neschimbat; completul pe `main` 45925253880, verde; proba de fum, bună). Înainte: `47b75d20` (lotul 54: 3.Ck-2, balamaua, Easy 3Draw 18.44.0; publicat pe 27.11 la 03:52, cu serverul
  neschimbat; completul pe `main` 45916956101, verde; proba de fum, bună). Înainte: `e656da6a` (lotul 53, cu lotul 52 în el: 3.Av și 3.Aw; 28.8↑r, 3.Ck-1, 18.1↑d-3 și d-4, 10.4↑e-1…g,
  3.Ax; publicat pe 27.11 la 02:27, cu serverul întâi: funcția nouă `preferinte`, creată; completul pe `main`
  45908600876, verde; proba de fum, bună). Înainte: `77a036c0` (lotul 51: 28.8↑p, Z-ul sigur, parcarea și valorile frezei scrise de mână în fereastra
  exportului; publicat pe 26.11 la 18:43, cu serverul neschimbat; completul pe `main` 45851263588, verde; proba de
  fum, bună). Înainte: `86881d4c` (lotul 50: 3.Ci, construcțiile gata din „Modelul”, Easy 3Draw 18.42.0), pe 26.11 la
  17:35; `e84651e3` (lotul 49: 3.Ch, construcțiile cu nume din „Modelul”, Easy 3Draw 18.41.0), la 15:27;
  `77bf8ceb` (lotul 48: 28.8↑q, „Toate foile” cu operațiile fiecărei foi, cu titlurile grupurilor în română), pe
  26.11 la 14:20; `3e9d3d9c` (lotul 47: 3.Cg, verificarea din „Modelul”, Easy 3Draw 18.40.0), la 13:13; `a2e5bfdf`
  (lotul 46: 28.8↑l, tastatura și cititorul de ecran în fereastra exportului), pe 26.11 la 11:25; `1a577464` (lotul 45: 3.Cf-2, răsturnările și jumătățile de pas în „Modelul”, Easy 3Draw 18.39.0), pe 26.11 la
  10:42; `1d9671d3` (lotul 44: 28.8↑k, curățenia vizuală a ferestrei exportului), la 08:56; `c1d1c81d` (lotul 43: 3.Cl-3 și 3.Cl-4, ornamentul cu nume și brăduțul LEGO, Easy 3Draw 18.38.0), pe 26.11 la
  07:46; `9edf9ae0` (lotul 42: 18.1↑d, degroșarea reliefului, cu documentul v30, și fișa plăcii 18; 10.4↑d-2 și
  d-3, „Fă desen din cotă” și cotele în raportul foilor; 28.8↑j, greșelile ferestrei exportului), la 06:47;
  `9c728412` (lotul 41: 3.Cl-2, globul de Crăciun, Easy 3Draw 18.36.0, și 10.4↑d-1, cotele în lanț), la
  04:35; `7a754885` (lotul 40: 28.8↑i, viteza ferestrei exportului), la 03:15; `554b72cb` (lotul 39: 3.Cl-1, decorațiunile de Crăciun, Easy 3Draw 18.35.0), la 01:43; `c9911c14` (lotul 38: 3.Cf-1,
  alipirea la prinderi în vederea „Modelul”, Easy 3Draw 18.34.0), pe 25.11 la 23:28; `5649067c` (lotul 37: 16.A↑b-7, Escape în „Frezele mele”; 18.1↑c, finisarea reliefului, cu documentul
  v29; 28.8↑h, fereastra exportului „pe hârtie”), pe 25.11 la 22:23; `75bcf3fb` (lotul 36: „Pune-o înapoi în
  bibliotecă”, cotele ca DIMENSION), la 20:54. **În `main`, nepublicate încă:** 3.Cm-3, ventilatorul ca trusă, Easy
  3Draw 18.46.0 (`f9b2bbc8`, din `61eb3689`), unită pe 27.11 la 15:29: lotul 64, pe test de la 16:33; 16.A↑f-3, profilurile
  parametrice în proiect (`05f1bdc9`, din `0a1fd1a4`), unită pe 27.11 la 15:46: lotul 65, pe test de la 16:50. Relieful (18.1↑d-5…d-7 și 18.1↑e, `9ce32063`), unit pe 27.11 la 16:58:
  lotul 66, pe test de la ~18:03. 3.Cm-4 și 3.Cm-5 (`90e9fc20`), unite la 17:34; 16.A↑f-4 și 3.Cm-6
  (`154e8125`), unite la 18:17: lotul 67 (`99a4a6b6`), pe test de la ~19:55; 3.Cm-7, duza Kort (`d2222923`), unită la
  19:25: lotul 68 (`680801c7`), pe test de la ~20:45 (probele de fum, bune). Nota frezelor (`afce2d48`, doar
  documente) și 3.Ay, Escape oriunde ar fi focusul, în dialogurile rămase (unită pe 28.11 la ~02:15, din
  `2c74dc2d`, PR-ul #80): lotul 69 (`1e818f88`), pe test de la 28.11, ~03:25 (completul pe `main` 46087138726,
  verde; proba de fum, bună). 18.1↑j (`385f792d`): lotul 70 (`f0d031e7`), pe test de la 28.11, ~12:30 (completul pe `main` 46130228060,
  verde; proba de fum, bună). 3.Cn (`e1b2d6e6`): lotul 71 (`b3b5d811`), pe test de la 28.11, ~13:57 (completul pe `main` 46135640519,
  verde; proba de fum, bună). 16.A↑f-5 (`6d593c2a`): lotul 72 (`f08f817b`), pe test de la 28.11, ~15:06 (completul pe `main` 46142386955,
  verde; proba de fum, bună). Relieful (`b414cfe6`) și frezele g (`47559857`), cu nota frezelor: lotul 73 (`c12525b7`), pe test de la 28.11, ~16:35 (completul pe `main` 46147955277, verde; proba de fum, bună). Pe test e tot ce e în `main`.
  **Schema:** documentul e v32; un câmp nou ia v33.
- **Limita de folosire (27.11, ~16:20):** owner-ul a spus că ne apropiem de limita săptămânală (94 %, se resetează
  sâmbătă, 28.11, la 10:00; comună tuturor sesiunilor): „vezi sa nu se piarda din progresul pe care il fac celelalte
  sesiuni”. Liniile (atelierul, frezele, relieful, exportul) au primit, la 16:22, cererea să comită și să împingă tot, ca
  WIP unde nu e gata, cu starea scrisă în nota liniei. **Toate unirile raportate sunt în `main`** (ultima, 3.Ay, pe 28.11, lucrată în sesiunea frezelor la cererea
  owner-ului); loturile 67–69 sunt pe test. La reluare,
  liniile pornesc doar la cuvântul owner-ului.
- **Modelul:** din 26.11, la prânz, sesiunea principală merge pe Opus („o sa folosim Opus de aici in colo”); sesiunile
  liniilor își păstrează modelul până îl schimbă owner-ul în fiecare.
- **`main`, din cloud:** pe 23.11: 3.Tq (`0ae9c6c1`); 11.3↑e și A.4 (`ddaa7ead`); 3.Tr, unită de linia elicelor
  (`d262e57a`); 25.8↑a și A.5 (`1b46c955`), cu reparația probei extensiilor (`8287d66e`); 11.3↑f, unită de linia
  planșelor (`f4601938`); A.6 (`4497d639`); 3.Xh (`2d1e482c`) și 12.1↑e-3 cu 12.1↑e-4 (`03460cab`); A.8a cu A.8b
  (`5325b8fe`) și 25.9↑ (`4fe2d2ad`). Pe 24.11: 16.A↑a (`02a5864a`), cu ADR 0301 (`813fa675`); A.8c și A.8d (`80d3eb70`);
  A.9a și A.9b (`95dddbe0`); A.10 și A.11a (`7f6f4069`); 25.8↑b (`f7f4510f`); 3.Ts (`e14e553a`), A.11b–A.11e
  (`8ccb66e8`) și 16.A↑b-1, cu documentul v27 (`32b33a42`); A.7 (`458befb9`); 16.A↑c (`6b74074d`) și 3.Xi
  (`f12308de`); reparația utilizării mașinii (`bae574a8`), 10.4↑a-1 (`f25249cf`) și 3.Tt (`d57ca962`); 11.1↑c și 14.C↑d,
  scrise în sesiunea principală (`7584747a`); proba repornirii extensiei, reparată (`29ef7e44`); 16.A↑b-2 și 16.A↑a-2
  (`33fadb06`), 10.4↑a-2 (`f3283b33`), 16.A↑h-1 și 16.A↑h-2 (`db43ed08`); oracolul rampelor împărțit (`b2a56e23`) și
  3.Xj (`049c5dda`); cele două teste grele împărțite (`49ce2793`), 10.4↑a-3 (`08e2e50d`), 16.A↑h-3 și h-4
  (`9fd71053`); fereastra exportului, 28.8↑a–g (`c4ca5ec2`), și 3.Xk (`373699e6`); proba extensiilor, reparată
  (`13d9bcad`), 11.1↑d (`001b6325`) și 3.At (`cadac6c3`), scrise în sesiunea principală; 16.A↑h-5 (`4aee5405`) și
  16.A↑b-3 (`fdde5947`); 18.1↑a, relieful, cu documentul v28 (`c5b79526`); 10.4↑a-4 și 10.4↑b (`1eea83dd`). Pe
  25.11: 3.Ca și 3.Cb, atelierul Easy 3Draw, 18.25.0 (`11877a3e`); 3.Cc și 3.Cd, 18.27.0 (`9815527f`); 3.Ce, 18.28.0 (`38ff9391`); 3.Cj-1 și 3.Cj-2, 18.30.0 (`e90edd2e`); plafoanele 1 000 / 125 (`caddd661`, ADR 0146); 18.1↑b, relieful în vederea 3D (`ef883ac1`); 10.4↑c-1, cotele în exportul vectorilor (`f2f6fc57`); 16.A↑b-5 (`03e64d33`), 3.Cj-3 și 3.Cj-4, 18.32.0 (`36559b49`), și 28.8↑n (`1eda6f0b`); 28.8↑o, centrul foii ca origine XY0 (`3fd3bf49`); 16.A↑b-4, nota „s-a schimbat în bibliotecă” (`9f18522e`), și 3.Au, starea lucrării imprimantei, scrisă în sesiunea principală (`307d4f9a`); 3.Tu, piesele rotunde pe același ax în „Modelul”, Easy 3Draw 18.33.0 (`f5cf10c8`); 16.A↑b-6, „Pune-o înapoi în bibliotecă” (`1d3882d9`), și 10.4↑c-2, cotele ca DIMENSION în DXF (`66b6b335`); 16.A↑b-7, Escape în „Frezele mele” (`581da353`); 18.1↑c, finisarea reliefului, cu documentul v29 (`f7ca20b6`); 28.8↑h, fereastra exportului „pe hârtie” (`7d74ade2`); 3.Cf-1, alipirea la prinderi în „Modelul”, Easy 3Draw 18.34.0 (`02ac0715`). Pe 26.11: 3.Cl-1, decorațiunile de Crăciun (fulgul, steaua, brăduțul), Easy 3Draw 18.35.0 (`41b1fb6f`); 28.8↑i, viteza ferestrei exportului (`953205a8`); 3.Cl-2, globul de Crăciun, Easy 3Draw 18.36.0 (`b6c9998d`), și 10.4↑d-1, cotele în lanț și „Cotează selecția” (`57888ad8`); 18.1↑d-1 și d-2, degroșarea reliefului, cu documentul v30, și fișa plăcii 18 (`3d0d0c15`); 10.4↑d-2 și d-3, „Fă desen din cotă” și cotele în raportul foilor (`67dfb777`); 28.8↑j, greșelile ferestrei exportului pe înțeles (`93ff3b29`); 3.Cl-3 și 3.Cl-4, ornamentul cu nume și brăduțul LEGO, Easy 3Draw 18.38.0 (`474b76fc`); 28.8↑k, curățenia vizuală a ferestrei exportului (`3cdd23f5`); 3.Cf-2, răsturnările și jumătățile de pas în „Modelul”, Easy 3Draw 18.39.0 (`3e56e8cf`); 28.8↑l, tastatura și cititorul de ecran în fereastra exportului (`c3a0c184`); 3.Cg, verificarea din „Modelul”, Easy 3Draw 18.40.0 (`75d8dde2`); 28.8↑q, „Toate foile” cu operațiile fiecărei foi, și titlurile grupurilor exportului (`d3da8953`); 3.Ch, construcțiile cu nume din „Modelul”, Easy 3Draw 18.41.0 (`3bf86d15`); 3.Ci, construcțiile gata din „Modelul”, Easy 3Draw 18.42.0 (`57e58798`); 28.8↑p, Z-ul sigur, parcarea și valorile frezei scrise de mână (`a234dba5`); 3.Av și 3.Aw, numele cu virgula limbii și Escape oriunde ar fi focusul, scrise de sesiunea principală (`3e1683f8`); 28.8↑r, începutul programului în Rezultat (`4532622d`), 3.Ck-1, placa turnantă, Easy 3Draw 18.43.0 (`0a1f26c8`), 18.1↑d-3 și d-4, pasul lateral aliniat rotunjit în jos și rândul editabil al reliefului (`709d3e2a`), 10.4↑e-1, e-2 și f, toleranțele, lungimile, Măsoară între foi (`602e5649`); 3.Ax, bugetul de timp al probei în engleză a pluginului, după completul roșu al lotului 52, scrisă de sesiunea principală (`0df06eca`); 10.4↑g, setările cotelor în cont, cu callable-ul `preferinte` (`1d02dc1e`); 3.Ck-2, balamaua, Easy 3Draw 18.44.0, cu proba în engleză a pluginului împărțită pe ecrane (`439d0395`); 16.A↑e-1, freza toroidală în document (v31) și în simulare (`8b92246d`); 16.A↑e-2, elicea cu bila și cu toroidala, simulată exact (`0d2a8c2c`); 16.A↑e-3, canelura cu bila și cu toroidala (`db066160`); 16.A↑e-4, bila și toroidala în proiect (`72263843`); 16.A↑e-5, buzunarul cu bila și cu toroidala (`e412ebcc`); 16.A↑e-6, profilul pe o parte (`e9790edb`); 16.A↑f-1 și f-2, profilul desenat, documentul v32 (`8906dedf`); 3.Cm-1 și 3.Cm-2, elicele după audit, 18.45.0 (`6d8abb70`); 3.Cm-3, ventilatorul ca trusă, 18.46.0 (`f9b2bbc8`); 16.A↑f-3, profilurile parametrice în proiect (`05f1bdc9`); relieful, 18.1↑d-5…d-7 și 18.1↑e (`9ce32063`); 3.Cm-4 și 3.Cm-5 (`90e9fc20`); 16.A↑f-4 și 3.Cm-6 (`154e8125`); 3.Cm-7, duza Kort (`d2222923`); 28.8↑s, numele, apoi locul, în lista exportului (`fec801bc`).
- **Liniile** (vezi [indexul](README.md)):
  - **în lucru, pe ramuri, repornite pe 25.11 la 09:32** (owner-ul, în sesiunea principală, după resetarea limitei
    săptămânale: „vreau sa pornesti si celelalte sub-sesiuni”):
    - frezele: 16.A↑b-5, unită la 13:18; 16.A↑b-4 (nota „s-a schimbat în bibliotecă”), unită la 17:00; 16.A↑b-6
      („Pune-o înapoi în bibliotecă”, pornită pe 25.11 la 14:16, la „ok, porneste 10.4↑c-2 si 16.A↑b-6” al
      owner-ului), unită la 19:42; 16.A↑b-7 (Escape în „Frezele mele”, reparația probelor instabile), unită la
      20:11; 16.A↑e (bila și toroidala, cu CAM), pornită pe 26.11 la 20:16, la „Zi-le ca pot continua cu ce urmeaza la fiecare” al owner-ului: e-1 (forma toroidalei, documentul v31, ADR 0303), unită pe 27.11 la 03:19; e-2 (elicea cu bila și cu toroidala, simulată exact), unită pe 27.11 la 04:45; e-3 (canelura cu bila și cu toroidala), unită pe 27.11 la 05:51; e-4 (bila și toroidala în proiect: biblioteca, lista „Freza”, rândurile exportului), unită pe 27.11 la 07:28; e-5 (buzunarul cu bila și cu toroidala), unită pe 27.11 la 09:08; e-6 (profilul pe o parte), unită pe 27.11 la 10:52; f-1 și f-2 (forma `profil` a frezei, documentul v32, ADR 0304; canelura cu ea), unite pe 27.11 la 13:04; f-3 (intrarea în proiect: profilurile parametrice pe canelură și pe rândul exportului), unită pe 27.11 la 15:46; f-4 (marginea profilată pe o parte; mișcă mașina), unită pe 27.11 la 18:17; apoi f-5 (editorul) și g; d, după placa 4;
    - exportul: 28.8↑n, unită la 13:18; 28.8↑o (centrul foii ca origine XY0; mișcă mașina), unită la 14:21; 28.8↑h
      (desenele ferestrei, cu reparația 28.8↑h-2 a lui „Du-mă la …” și cu regula „cât foaia” unită cu relieful),
      unită la 21:13; 28.8↑i (viteza ferestrei), unită pe 26.11 la 02:07; 28.8↑j (greșelile pe înțeles),
      unită la 05:35; 28.8↑k (curățenia vizuală), unită la 07:37; 28.8↑l (tastatura și cititorul de
      ecran), unită la 10:14 (feliile h–l ale ferestrei, gata); 28.8↑q („Toate foile” cu operațiile fiecărei
      foi) și titlurile grupurilor, unite la 13:05; 28.8↑p (Z-ul sigur și parcarea; mișcă mașina, cu
      linia frezelor anunțată; ordinea confirmată de owner), unită la 17:29; din ADR 0291 nu mai rămâne nicio felie a
      liniei; 28.8↑r (începutul programului la vedere în Rezultat, ADR 0292; pornită pe 26.11 la 20:16, la „Zi-le ca pot continua cu ce urmeaza la fiecare” al owner-ului), unită pe 27.11 la 01:02; 28.8↑s (numele, apoi locul, în lista exportului; constatarea 14), unită pe 27.11 la 12:02; fără felie pornită: 9a, după placa 2; 28.8↑m, cu Clasicul;
    - relieful: 18.1↑b, unită la 11:02; 18.1↑c (finisarea, cu bila în document, v29; `AndreiBesliu/cvs2#39`), unită
      la 21:11, după ce linia a ținut bilele afară din lista bibliotecii a ferestrei exportului; 18.1↑d (pornită de owner pe
      25.11 la 23:37, „ok, porneste 10.4↑d si 18.1↑d”): d-1 (degroșarea, cu documentul v30, ADR 0313) și d-2 (fișa
      plăcii 18), unite pe 26.11 la 05:09 (`AndreiBesliu/cvs2#51`); rândul editabil al
      finisării și al degroșării (18.1↑d-4, ADR 0315) și rotunjirea în jos a pasului lateral (18.1↑d-3, ADR 0314;
      mișcă mașina), pornite pe 26.11 la 20:16, la cuvântul owner-ului, unite pe 27.11 la 01:02; d-5 (freza din „Frezele
      mele” pe rândurile reliefului), d-6 (desenele grupurilor), d-7 („Dă-i T{n}”) și 18.1↑e (finisarea cu toroidala),
      unite pe 27.11 la 16:58; nicio felie pornită;
    - atelierul: cama și roata cu palete, unite la 09:35; cadrul și melcul, la 13:18 (3.Cj, încheiată); 3.Tu
      (piesele rotunde pe același ax în „Modelul”, ADR 0283; Easy 3Draw 18.33.0; pornită de owner în sesiunea liniei,
      „1a, 2a, 3a la 3.Tu, pornește”), unită la 18:18; în lucru, 3.Cf (alipirea la prinderi în
      „Modelul”, cu răspunsurile owner-ului din sesiunea liniei: piesa alipită urmează baza; 18.34.0); 3.Cf-1 (alipirea; `6b093a98`, Easy 3Draw
      18.34.0), unită la 22:15; **decorațiunile de Crăciun** (cererea
      owner-ului din 25.11, 19:18): ADR 0285, acceptat de el în sesiunea liniei („Mergem cu recomandarile”), feliile
      3.Cl-1…4: 3.Cl-1 (fulgul, steaua, brăduțul; 18.35.0), unită pe 26.11 la 00:15; 3.Cl-2 (globul; 18.36.0),
      unită la 03:26; 3.Cl-3 (ornamentul cu nume; 18.37.0) și 3.Cl-4 (brăduțul LEGO; 18.38.0), unite la 06:36
      (ADR 0285, încheiat); 3.Cf-2 (răsturnările și jumătățile de pas; 18.39.0), unită la 09:18; 3.Cg (verificarea:
      prinsă, plutește, intră în alta; 18.40.0), unită la 11:58; 3.Ch (construcțiile cu nume și lista lor de piese; 18.41.0), unită la 14:12; 3.Ci
      (construcțiile gata: șasiul cu patru roți, cutia de angrenaje, brațul de macara, barca cu elice; 18.42.0), unită la 16:26;
      3.Ck (cu jocul din calibrare; tipărirea bilei și a cupei, încă de verificat), pornită pe 26.11 la 20:16, la „Zi-le ca pot continua cu ce urmeaza la fiecare” al owner-ului, despărțită în 3.Ck-1 (placa turnantă; 18.43.0), unită pe 27.11 la 01:02, și 3.Ck-2 (balamaua; 18.44.0, cu proba în engleză împărțită pe ecrane), unită pe 27.11 la 02:07: ADR 0284 are toate feliile făcute; ADR 0340 (elicele după audit, 1a–4a): 3.Cm-1 și 3.Cm-2 (18.45.0), unite pe 27.11 la 13:34; 3.Cm-3 (ventilatorul ca trusă; 18.46.0), unită pe 27.11 la 15:29; 3.Cm-4 și 3.Cm-5 (18.48.0), unite la 17:34; 3.Cm-6 (18.49.0), unită la 18:17; 3.Cm-7 (duza Kort, 18.50.0), unită la 19:25 (ADR 0340 are toate feliile);
    - cotele: 10.4↑c-1, unită la 12:20; c-2 (DIMENSION în DXF și cifrele ca text), unită la 19:42;
      10.4↑d (ultima felie a cotelor; pornită de owner pe 25.11 la 23:37), împărțită în trei: d-1 (lanțul, linia
      de bază, „Cotează selecția”), unită pe 26.11 la 03:26; d-2 („Fă desen din cotă”) și d-3 (cotele în raportul
      foilor), unite la 05:35; 10.4↑d, încheiată; cele „mai târziu” din ADR 0330 (toleranțele, lungimile, cota între foi, setările în cont),
      pornite pe 26.11 la 20:16, la cuvântul owner-ului: e-1 (toleranțele), e-2 (lungimile) și f (Măsoară între
      foi), și g (setările cotelor în cont, 14a, prin callable-ul `preferinte`), unite pe 27.11 la 01:02; cele „mai târziu”,
      toate făcute: linia, încheiată până la cuvântul owner-ului.

    Se unesc la raportul liniei, în ordinea rapoartelor. **Restul de mărime** (din 25.11, cu plafoanele noi; după
    lotul de la 13:18: 109,9 kB în total, 8,5 kB în pornire): fiecare linie își spune în raport cât adaugă, iar una
    care nu mai încape se oprește și scrie aici (plafonul e decizia owner-ului);
  - **pornită pe 24.11, cu ADR-ul propus întâi:** atelierul Easy 3Draw (piese și configuratoare noi, compatibile în
    construcții; cererea owner-ului, în sesiunea liniei bibliotecii, pe ramura ei; ADR 0284, acceptat cu 1a–4a,
    feliile 3.Ca–3.Cj; 3.Ca, conectorul perpendicular, gata pe ramură, cu porțile în lucru;
    ia și lucrul liniei elicelor, predat pe 24.11 seara la cererea owner-ului: 3.Tu, la răspunsurile lui);
  - **la cuvântul owner-ului:** următoarea felie a bibliotecii extensiilor, a incrustațiilor și a trasării, 11.5↑b
    (după etapa 13); din 26.11, 20:16, cuvântul e dat („pot continua cu ce urmeaza la fiecare”), dar liniile fără
    sesiune (tăierea 10.3↑p–r, imprimanta 3.6w, incrustațiile, planșele, trasarea, aranjamentele) cer întâi o sesiune
    nouă, cu un brief;
  - **audituri, cerute de owner pe 25.11** (înaintea arhivării sesiunilor; doar documente, fără cod de produs):
    **elicele, gata și în `main`** (`docs/linii/audit-elice.md`, `173995a1`: nimic stricat; șapte felii propuse
    pentru linia atelierului; patru întrebări la owner, cu recomandările 1a, 2a, 3a, 4a; sesiunea se poate arhiva);
    **fereastra exportului, gata și în `main`** (`docs/linii/audit-export.md`), cu **ADR 0291 acceptat de owner pe
    25.11** (toate recomandările, în sesiunea liniei; în `main`, `b826abe9`): feliile 28.8↑h–q. 28.8↑n (numele
    fișierului) e în `main` (`1eda6f0b`); 28.8↑o (centrul foii ca origine XY0: mișcă mașina, deci oracole și
    emulator) e gata pe ramură; h (desenele adevărate), i (viteza) și j–l pot porni: 16.A↑b-5 e în `main` din 25.11
    (linia exportului, anunțată la unire, cu părțile fișei schimbate de b-5); p (avansul, turația și plonjarea pe „Scrisă de mână”) e a exportului, cu frezele anunțate; 9a
    (adaosul, finisarea, punctul de start) e o felie de CAM după placa 2, cu numărul liber de atunci, pe o linie de ales. A sesiunii
    principale: numele elementelor cu punct zecimal în română (`src/app/descriereElement.ts`), la cuvântul owner-ului.
    Din auditul elicelor, feliile propuse pornesc doar la cuvântul lui;
  - **fără felie în lucru:** planșele (tăierea plăcii 11, la owner), incrustațiile, trasarea, tăierea (după
    10.3↑o: 10.3↑p–r),
    imprimanta (după 3.6v: 3.6w, camera), aranjamentele (28.1↑). Pornesc la cuvântul
    owner-ului, cu un brief scris de sesiunea principală și lipit de owner într-o sesiune cloud nouă;
  - **încheiate:** ancorele (6.V↑), raportările (15.B↑b), galeria (3.Tp, ADR 0281), probele instabile, adminul
    (ADR 0260 și 0262: A.1–A.11, cu A.7 unită pe 24.11), fereastra exportului (ADR 0290: 28.8↑a–g, unite pe 24.11;
    sesiunea se poate arhiva), biblioteca extensiilor (3.Xh–3.Xk; ce urmează, la cuvântul owner-ului), elicele
    (3.Tq–3.Tt; linia predată atelierului, sesiunea ei se poate arhiva după lotul 25).
- **La owner:**
  - de încercat virgula din numele elementelor (3.Av) și Escape cu focusul pe pagină în cele șapte ferestre (3.Aw),
    după lotul 52;
  - **alegerile cu recomandarea aplicată sunt ale owner-ului din 27.11, dimineața** („zi-le sesiunilor sa continue cu
    recomandarile, acolo unde inca asteapta”): ADR 0303, balamaua, placa turnantă, ADR 0292 1a, cotele (d-1, întrebarea
    10), ADR 0313 §8, auditul elicelor (1a–4a, feliile 1–7, la linia atelierului), construcțiile, pachetul Easy 3Draw
    peste 0,5 MB, fondul semnului; mai jos rămân doar încercările, tipăririle, probele pe mașină și întrebările de proces;
  - **sesiunea designului trece în cloud** (27.11, „Sesiunea designului o sa o aducem si pe ea in sesiune cloud”): brief-ul
    nou e la owner; sesiunea veche, de pe calculatorul lui, comite și împinge întâi ce n-a ajuns pe GitHub, apoi se
    arhivează; întrebarea ei (felia zoomului) o preia sesiunea cloud, cu recomandarea;
  - după lotul 54: de tipărit balamaua (3.Ck-2: cât de ușor intră clema pe bolț, cât de greu se rotește); cu
    recomandarea aplicată, alegerile ei (două jumătăți, lățimea 1–2 și lungimea 1–4, axa la 4 mm după capătul plăcii,
    jocul ca un câmp al clemei, confirmate);
  - după lotul 53: de încercat începutul programului în Rezultat (28.8↑r), rândul editabil al finisării și al
    degroșării (18.1↑d-4), toleranțele, lungimile, Măsoară între foi și setările cotelor în cont (10.4↑e-1, e-2, f, g); de tipărit placa turnantă
    (3.Ck-1: cât de greu se rotește, cât de bine stă pe pivot); cu recomandarea aplicată, alegerile plăcii turnante
    (pivotul ca știft Technic, mărimile 2 × 2 și 4 × 4, jocul în pași de 0,05 mm, plăcile înalte cât o placă) și a
    începutului (după export, nu înainte);
  - de încercat „Toate foile” în fereastra exportului, pe un proiect cu mai multe foi (pe test din 26.11, 14:20);
  - „cine unește în `main`” (recomandarea: doar sesiunea principală; pe 23–24.11, biblioteca și frezele au scris întâi
    aici, iar felia era deja în lot: unirea a rămas aici);
  - proba pe mașină a centrului foii ca origine XY0 (28.8↑o): zero-ul în mijlocul foii, întâi în aer;
  - proba pe mașină a lui 28.8↑p (Z-ul sigur și parcarea; pe test din 26.11, 18:43), întâi în aer: un Z sigur nou și o parcare în afara foii;
  - tăierea plăcii 18 (relieful: MDF de 18 mm, plata Ø6 și bila Ø6; `docs/etape/placa-18.md`);
  - de tipărit decorațiunile de Crăciun (fulgul, steaua, brăduțul; un glob decupat și unul în relief, în două culori;
    un ornament cu nume în relief și unul decupat; brăduțul LEGO);
  - de încercat în „Modelul” din Easy 3Draw 18.39.0, cu întrebările liniei (fișa etapei 3): se răstoarnă piesa cum
    te aștepți, sunt bune numele butoanelor („Răstoarnă ↓”, „Răstoarnă →”), ajung jumătățile de pas la piesele Technic;
  - de încercat verificarea din „Modelul” (18.40.0), cu întrebările liniei: cuvintele „plutește” și „intră în alta”,
    vălul și conturul în 3D, piesa care stă pe alta fără prindere („plutește”, azi), pragul de un sfert de milimetru;
  - de încercat construcțiile cu nume din „Modelul” (18.41.0), cu alegerile liniei aplicate (ADR 0284, „Implementat
    (3.Ch)”): timpul din filament la un debit mediu (implicit 5 mm³/s, de schimbat pe imprimantă), nu din feliere;
    numele implicite „Construcția N” și copia „Macara 2”; vederea rămâne „Modelul”; ultima construcție nu se șterge;
  - de încercat construcțiile gata din „Modelul” (18.42.0; pe test din 26.11, 17:35), cu alegerile liniei aplicate (ADR 0284, „Implementat
    (3.Ci)”): cele patru construcții și mărimile lor, roțile în trei mărimi, rapoartele cutiei, construcția deschisă ca
    una nouă; pentru 3.Ck (balamaua și placa turnantă), tipărirea bilei și a cupei;
  - tipărirea pieselor noi (cama, roata cu palete, cadrul, melcul cu roata de 24);
  - verificarea juridică (GDPR) a utilizării aplicației, înaintea live-ului (ADR 0262 §3); pe test, colectarea merge
    din 24.11;
  - ce face sesiunea principală între loturi (întrebarea lui din 24.11, „tu ce poti sa faci intre timp?”): publicarea
    mai scurtă (fără al doilea complet pe `main` când codul e identic cu cel verificat; schimbă o regulă a porților),
    lista „ce e nou pe test, de încercat”, rezumatul pentru verificarea juridică, lista ramurilor unite de șters.
    Fără răspuns, niciuna nu pornește.
- **Plafoanele, din 25.11: totalul 1 000 kB, pornirea 125 kB** (ADR 0146, „ok, ridica plafonul total la 1000 kB si pornirea la 125 kB”, spus în
  sesiunea principală). Totalul e 884,8 kB după 18.1↑b (mai sunt 115,2); pornirea 111,1, cu ușa 116,1, cu Atelierul 116,4 (mai sunt
  8,6). Înainte: totalul 900 (ADR 0301, din noaptea de 23 spre 24.11), pornirea 120 (ADR 0145, din 24.11). În două
  zile, totalul a crescut cu 87 kB (cotele 25,3, fereastra exportului 16,3, frezele 13,9, relieful 12,7). Regulile
  feliilor rămân: ce nu trebuie înaintea primei randări stă la cerere, calculul greu în worker, iar felia își spune
  în raport cât adaugă la total și la pornire.
- **Documentul e v32** (forma `profil` a frezei, 16.A↑f-1, în `main` din 27.11, ADR 0304; v31, forma toroidalei,
  16.A↑e-1, din 27.11, ADR 0303; v30, degroșarea reliefului,
  18.1↑d-1, din 26.11, ADR 0313: operația `degrosare`, cu câmpul ei; v29, finisarea reliefului și freza bilă, 18.1↑c, din 25.11, ADR 0312; v28, forma `relief`, 18.1↑a,
  din 24.11; v27, frezele, 16.A↑b-1). Cotele nu cer schemă. **Următorul liber e v33, rezervat liniei reliefului (straturile, 28.11).** După el: adaosul și finisarea pe profil (9a din ADR 0291): numărul se dă când felia ajunge la
  migrare, iar unirile cu schemă intră în `main` în ordinea numerelor. O probă care citește documentul salvat cere
  versiunea curentă (`placute.spec.ts` a căzut cu `schema: 26` în completul liniei frezelor).
- **De urmărit:** în panoul foii, la 1400 px, etichetele „Numele” și „Materialul” apar tăiate la o literă (văzut de
  linia trasării, și pe `220bd48e`: nu vine dintr-o felie de azi).
- **De urmărit:** `extensii.lucru.spec.ts`, „două cereri imediat după” repornire (rândul 235): sub încărcare mare
  (zece lucrători), clicurile ajung după cele 2 s ale răririi și proba cade (2 din 120, local); nevăzută în CI.
- **De urmărit, la owner (design):** la 320 px, la atingere (`pointer: coarse`, `--tinta` 44 px), rândul de sus al
  meniului își suprapune butoanele (marca, Extensii, căutarea): o atingere pe Extensii deschide paleta. La 360 și
  390 px e bine; cu mausul, probele trec (ținta de 36 px). Șapte controale de 44 px nu încap pe 320: ce pleacă de pe
  rând e o alegere a aranjamentelor. Găsit de linia bibliotecii pe 24.11, nereparat.
- **Pe calculatorul owner-ului:** worktree-urile vechi (`C:\Users\besli\cncvs2-lucru\*`), toate curate și împinse, rămân
  copie de siguranță până spune owner-ul; probele pe imprimanta K1C și pe mașina CNC; `docs/faza0/`.

## Lecțiile

- **După o unire de publicat, niciun alt commit cu cod pe `main` până la capătul rapidului ei** (15.12): rapidul de pe `main`
  ține o singură rulare, deci un push nou o anulează pe cea a unirii, iar `ci-si-publica.sh` refuză un commit cu rapidul
  anulat („rapidul nu e verde”), chiar dacă rapidul ramurii de unire a ieșit verde. Ieșirea: `gh run rerun <id>` pe rularea
  anulată, apoi publicarea din nou. Un push doar cu `.md` nu pornește rapidul, deci nu anulează nimic.
- **Recenzia independentă, din sesiunea principală, cât `agent.yml` stă la limita contului API** (15.12): un agent nou,
  doar în citire, pe un arbore detașat (`git worktree add --detach`) și pe diferența fără fișierele de aur, cu întrebările
  ADR-ului, fără concluziile liniei; ~700 de mii de tokeni și ~30 de minute pe rundă. A doua rundă, pe diferența
  reparațiilor, cu un agent nou. Arborele se scoate după raport.
- **Două felii verzi fiecare pot cădea împreună** (14.12): o felie care mută unde apare un rezultat (28.1↑p, conversia în
  zona mesajelor) strică proba nouă a altei linii care îl citește din locul vechi (10.6↑d). Se repară pe unire, doar
  proba, cu ajutorul probelor feliei care a mutat (`rezultat()`), și se rulează local în Edge, pe build-ul unirii
  (`npm run build`, apoi `npx playwright test <spec> --project=edge --trace off`); liniile care au ramuri peste ambele
  sunt anunțate, cu commit-ul reparației.
- **Registrul merge pe vârful stivei, nu direct în `main`** (14.12): un commit al registrului împins în `main` cât o
  stivă e deschisă o face să nu mai poată aduce `main` prin fast-forward, deci cere încă o unire și încă un complet.
  Pentru publicare: `main` adus la commit-ul cu completul verde, publicat, apoi la registru (doar `.md`, fără rapid).
- **Un complet al unirii de deasupra le acoperă pe cele de dedesubt** (14.12): cât runner-ele stau la coadă, completele
  unirilor de dedesubt care n-au pornit încă se opresc, iar `main` se aduce direct la unirea de deasupra, după completul
  ei verde. Unul care a trecut deja de jumătate se lasă să se termine.
- **Două complete roșii pe același cod care trecuse verde înseamnă probe sensibile la timp, nu regresie** (29.11): se
  compară timpul probei în mai multe complete (jurnalul job-ului, `gh api …/jobs/<id>/logs`), se măsoară local singură
  și sub încărcare (`--workers 16 --repeat-each 8`), cu urma locală (`--trace on`) pentru pașii lungi. Artefactele CI
  (urma probei căzute) nu se pot descărca din container: gazda lor e oprită de rețeaua mediului.
- **Un complet „cancelled” fără probe căzute e limita job-ului:** se citesc duratele pașilor (`gh run view --json jobs`).
- **O împingere cu cod în `main` oprește rapidul commit-ului dinainte** (29.11: `rapid.yml` ține o singură rulare pe
  ramură, `cancel-in-progress`), deci bucla de publicare a acelui commit iese cu „rapidul nu e verde”. Bucla se
  pornește pe vârful lui `main`, iar între două împingeri cu cod se lasă rapidul să se termine. Un commit doar cu
  `.md` (registrul) nu pornește rapidul și nu-l oprește pe cel în lucru.

- **Un set de otrăvuri pe emulatoare are un singur fișier de probă** (29.11, 10.4↑l): două fișiere rulate deodată pe
  același emulator Firestore își șterg datele una alteia, iar baza iese roșie fără nicio otravă (15 căderi). Câte un set
  pe fișier (`server`, `reguli`).
- **O probă care cere „s-a închis” după un clic prinde și clipa în care panoul se redeschide singur** (29.11, 15.C↑c):
  după `toHaveCount(0)` se mai face un drum până la baze și două cadre, apoi se cere din nou. Otrava care redeschidea
  panoul scăpa.
- **Clona otrăvurilor rămâne cu `dist/` al ultimei otrăvi:** înaintea unei rulări pe cod curat se face build din nou
  (29.11: patru probe „căzute” pe cod bun erau ale otrăvii de dinainte).

Lecțiile generale (probe, porți, mutații, Firestore, capcanele uneltelor) sunt în [lectii.md](lectii.md). Cele mai des
folosite la unire și publicare:
- un semnal verde nu e o măsurătoare: se suspectează întâi instrumentul;
- o constantă potrivită pe un corpus se întoarce ca bandă, nu ca număr;
- proba se face în mediul bugului (fusul, limba, platforma: CI-ul pe Linux nu e Windows-ul local);
- otrăvurile se rulează într-o clonă; un VOID nou se mută pe codul nou sau se scoate cu codul echivalent;
- un rezultat geometric se privește pe cazul REAL, mărit și întreg, înaintea raportului.
- un clic în cadrul unei extensii care îi închide sau îi reface cadrul nu se așteaptă cu `click()`: se așteaptă
  urmarea lui (`clicCareInchideCadrul`, `clicCareRefaceCadrul` din `test/e2e/ajutor-extensii.ts`);
- o cădere din CI care nu se reproduce local se provoacă: se strică anume pasul bănuit (clicul înghițit o dată) și
  se arată că ajutorul vechi cade, iar cel nou trece (24.11, `extensii.spec.ts:135`: 150 din 150 treceau local);
- o probă pe corpus care trece de un minut se împarte pe părți ale corpusului, câte un fișier pe parte, cu pragurile
  pe părți și cu proba care păzește împărțirea (`test/unit/ajutor-parti.ts`; 24.11: oracolul rampelor, căile netede
  din multe cubice, echivalența porții); listele de otrăvuri care numeau fișierul întreg primesc și părțile;
- înaintea unirii se citesc și rapidul, și completul ramurii de unire: completul poate fi verde cu rapidul oprit de
  limita unei felii (24.11, lotul 17: felia 5 din 6, peste 10 minute; limita e acum 15, `rapid.yml`);
- nu se comite în timpul unei rulări locale e2e sau pe emulatoare: trei probe compară versiunea construită cu
  ultimul commit și cad doar din cauza asta (24.11);
- evenimentele scoase din două stări văzute la rând pot sări o stare scurtă (starea se vede la redesenare): o
  probă cap-coadă care le numără cade rar, doar sub încărcare; reparația e în cod (starea sărită se deduce), nu o
  așteptare în probă (24.11, „pornita” a mașinii, `utilizare.emulator.spec.ts:233`).
- **O ciocnire într-o probă, între două linii care așteaptă la porți**, unde amândouă intențiile sunt limpezi (un număr
  și un selector, o numărătoare de uși), o rezolvă sesiunea principală în stiva de unire, o verifică (tipurile, probele
  atinse) și o spune amânduror liniilor; o ciocnire de logică rămâne a liniei care a raportat a doua (30.11: 16.B↑d-4 și
  28.8↑t–v în `export.cartonase.spec.ts`; 28.8↑v și 15.C↑d în `manual.test.ts`).
- **`rev` se agață pe un rând foarte lung cu diacritice** (rândurile indexului liniilor au mii de caractere): capătul
  unui rând lung se citește cu Python (`l[-900:]`), cu `timeout` în față. O comandă agățată ține sesiunea 30 de minute.
- **Un buton al carcasei nu e semn că bara de sus e gata:** „Importă” și „Exportă” se văd înaintea modulului editării și
  se mută la dreapta când el își pune uneltele în bară. O probă care măsoară bara sau dă hover pe un buton al ei
  așteaptă întâi `.insula.bara [data-editare="lipire"]`, iar ca să nu depindă de noroc își întârzie anume modulul
  editării (`page.route` pe `/assets/Editare-*.js`) și cere că bara măsurată are uneltele (3.Bd; completul roșu de pe
  `main` din 30.11, 46325662488). **Când o linie schimbă într-o probă veche elementul așteptat, se uită cine îl punea în
  pagină:** așteptarea pe butonul vectorilor era, fără s-o spună, așteptarea modulului editării.
