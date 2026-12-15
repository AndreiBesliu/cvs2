# Frezele (16.A↑, ADR 0300–0309; 0390–0399)

_cncvs2, biblioteca de freze („Frezele mele”), felia 16.A↑ adusă din etapa 16: ramura `wip/16.A-freze` (din `main`
`c8b235ab`), ADR-urile 0300–0309 (liber: 0305), canalul `freze`; ADR 0300 ACCEPTAT pe 23.11 („Da, 1a–6a”), ADR 0302 ACCEPTAT pe
24.11 („Da, 1a–5a”); 16.A↑a … 16.A↑h-5 și 16.A↑b-1 … 16.A↑b-7 UNITE în `main`; ADR 0303 PROPUS pe 26.11 (bila și toroidala în
proiect), ACCEPTAT pe 27.11 cu recomandările (1a–5a); 16.A↑e-1 (documentul v31, toroidala în simulare, refuzul lucrării) raportată gata de unit pe 26.11 (`7c3f166b`, cu
`main` `0df06eca` adus), UNITĂ în `main` pe 27.11 (`8b92246d`); 16.A↑e-2 (elicea cu bila și cu toroidala în nucleu) raportată
gata de unit pe 27.11 (`e5bdde83`, PR-ul #71), UNITĂ (`0d2a8c2c`); 16.A↑e-3 (canelura cu bila și cu toroidala) UNITĂ pe 27.11
(`db066160`); 16.A↑e-4 (bila și toroidala în proiect: fereastra exportului, Tăierea, biblioteca) UNITĂ pe 27.11 (`72263843`);
16.A↑e-5 (buzunarul cu bila și cu toroidala, cu creasta pe fund) raportată gata de unit pe 27.11 (`106b4a51`, PR-ul #74);
16.A↑e-6 (profilul pe o parte cu bila și cu toroidala, cu adâncimea cel puțin raza colțului) pe `wip/16.A-freze-e`, peste ea;
ADR 0304 PROPUS pe 27.11 (profilul desenat), mers cu recomandările; 16.A↑f-1 (documentul v32, nucleul) și 16.A↑f-2 (canelura) UNITE
în `main` pe 27.11 (`8906dedf`, din `36866d16`, PR-ul #74); 16.A↑f-3 (profilurile parametrice în proiect) raportată pe 27.11 (`0a1fd1a4`, PR-ul #78), unită de sesiunea principală din acel commit; 16.A↑f-4 (marginea profilată pe o parte) pe aceeași ramură, peste ea, UNITĂ; 16.A↑f-5 (silueta desenată în „Frezele mele”) pe `wip/16.A-freze-f5`, din `main` `09689d36` (PR-ul #83); 16.A↑g-1…g-3 (valorile pe material, calculatorul avansului; ADR 0305) pe `wip/16.A-freze-g`, unită în `47559857` (cu relieful, din `cb446b9d`); 16.A↑f-6 („Pune-o înapoi în bibliotecă” pentru o freză profilată, ca „Desenată”) pe `wip/16.A-freze-f6`, din `main` `2b8a572f`, la „continua cu recomandările” al owner-ului. **Predată pe 15.12, seara, liniei „3D” (frezele, relieful și „3D din modele”
într-o singură linie, lucrată de sesiunea principală), la decizia owner-ului; vezi „Predarea”, mai jos.**_

Pornită pe 23.11.2026, în sesiunea cloud a liniei, la cererea owner-ului: „Vreau sa pot crea freze l sau profiluri de freze in
aplicatie si sa le salvez in cont”. Rândurile din prag: „Bibliotecă de freze cu geometrie reală (dreaptă, bilă, toroidală, V,
gravare, profil, formă desenată)” și „Freze de profil desenate de utilizator; roundover cu offset față de interior”.

## Starea

### Predarea (15.12, seara; linia trece în linia „3D”)

Decizia owner-ului din 15.12, ~19:25, transmisă de sesiunea principală: liniile frezelor, reliefului și „3D din modele” devin
o singură linie, „3D”, lucrată de sesiunea principală într-un worktree al ei. Linia frezelor trece acolo cu totul: biblioteca,
laserul, calibrarea, feliile, urechile.

- **Ramurile.** `wip/16.B-etapa16`, vârful `bbd5d882` (21.C↑j, j-2, j-3; PR-ul #221, ciornă), e în unirea 264 (`unire-1215q`,
  `f0cda33c`; completul 49621142272 rula la predare). Pe ea nu mai împinge nimeni. `wip/16.B-predare` (din `bbd5d882`) are
  doar nota aceasta. Celelalte ramuri ale liniei (`wip/16.A-*`, `wip/16.A-g4-material-foi`, `wip/3.Ax-escape`) sunt întregi
  în `main` și se pot șterge (lista owner-ului).
- **Necomis:** nimic. În scratchpad-ul sesiunii stau doar worktree-uri vechi, deja unite (`g4`, `m0`, `wt-baza`, `wt-c`), și
  clona otrăvurilor: nu se predau.
- **În lucru:** nimic.
- **Felia următoare recomandată (fostul „punctul 5”, cerută de sesiunea principală după unire):** verificarea avertismentului
  pieselor desprinse (11.3↑c) pe o felie, doar proba, fără program schimbat. Local, pe placa 21, avertismentul o prinde:
  `calculeazaExportul(…).desprinse` are cupola (`e3/contur-3`) la inelele de 22, 26, 27 și 32. Proba: inelele acestea, cu
  cupola cerută printre piesele desprinse, și martorul fără inel, fără nimic desprins. În ADR 0394, la felia aceea, cauza mai
  largă, spusă de sesiunea principală: tot golul inelului se desprinde, la orice rază.
- **După ea, la cuvântul owner-ului:** 16.A↑d (calibrarea frezelor, după placa 4). 17.D↑e (o formă anume pe alt strat al
  laserului) nu se face (ADR 0390, întrebarea 6, a).
- **Recomandările mele:**
  1. O garanție geometrică („distanța nu trece niciodată de cea adevărată”) se scrie de la început cu intrările pe care ține
     (aici: insule din linii) și cu o probă pe forma intrărilor (`felii.piese.test.ts`: contururile feliilor doar din linii).
     Două runde de recenzie au găsit contraexemple exact la margine (insula lipită de latură, arcele cu goluri sub săgeată).
  2. Orice comparație cu o rază sau cu o latură lângă ridicarea razei din `inRegiune` (`RIDICARE_RAZA`, 1e-9) primește o
     marjă a ei, mult peste (aici `LIPIRE`, 1e-6), cu proba cazului lipit (δ = 0 și δ = 1e-12).
  3. Felia 11.3↑c înaintea oricărei alte schimbări a urechilor feliei.
  4. La un lot mare, recenzia independentă pe ADR-uri, câte un recenzent pe parte (a mers pe 14–15.12, cu limita API atinsă).
- **Întrebări deschise la owner (cu recomandarea aplicată, unde e):**
  - tăierea plăcii 21 (feliile, ocolirea, urechile tăiate la gol), întâi în aer; frezele scoase 11 mm (hotărât pe 12.12);
  - mandrina, motorul și lungimea liberă a frezelor, măsurate pe mașina lui (până atunci, implicitele din Setări);
  - tăierea plăcilor 10, 16, 17 (cu partea laserului și bucata cu felii) și 18;
  - laserul: culorile citite în programul lui (negrul ACI 7 din DXF), umplerea în LightBurn (ADR 0391 §5), întrebările 1–5
    și 7 din ADR 0391;
  - 16.A↑d, calibrarea, după placa 4.

### Stare la 15.12 (pentru o sesiune nouă)

- **Totul e în `main`:** lotul de pe `wip/16.B-etapa16` (21.B↑d…21.D↑d, documentul v43, ADR 0393–0395; PR-ul #171) e unirea
  253 (`2adebe01`); reparațiile recenziilor (21.C↑f…h-4, 21.D↑b-3…b-4) au intrat cu el; 16.A↑g-4 și g-5 (#192) sunt unirea 251;
  21.C↑i (varianta a: lemnul urechilor feliei pe alte insule, spus la export) e unirea 256 (`96e6b866`, PR-ul #219).
- **Gata pe ramură (15.12):** 21.C↑c-5, măsura reliefului pe felie (`f0906134`, PR-ul #220, porțile verzi, raportat
  separat).
- **Gata pe ramură, la porți (15.12):** 21.C↑j, varianta b a discului urechii („Fă și varianta b”, owner-ul, prin sesiunea principală): urechea
  feliei tăiată la golul dintre insule (`src/cam/urecheTaiata.ts`, `distantaUreche` în `reliefFinisare.ts`). Mișcă mașina:
  ADR 0394 la zi, oracolul întâi, otrăvurile, apoi recenzia independentă (a sesiunii principale) înaintea unirii și proba
  owner-ului pe mașină după ea, întâi în aer. Fără câmp nou în document; pornirea, neatinsă.
- **Gata pe ramură, la porți (15.12):** 21.C↑j-2, reparațiile recenziei lui 21.C↑j (golul de referință pe hârtie, marginea
  insulei tăiată exact la cilindru, bulge-ul uriaș, fără `Math.hypot`, fâșia la degroșare, inelul de la 22 pe tot discul).
  După ea: a doua rundă de recenzie, doar pe diferență, unirea, apoi felia separată a pieselor desprinse pe felie (11.3↑c):
  local, avertismentul o prinde (cupola din golul inelului, la orice rază a inelului).
- **Gata pe ramură, la porți (15.12):** 21.C↑j-3, a doua rundă a recenziei (marginea insulei lipită de latură, tăiată la
  r + 1e-6; garanția calificată la insulele curbe, feliile au doar linii; „e pe o insulă?” pe benzi de y).
- **Seara (15.12):** 21.C↑j, j-2 și j-3, citite de sesiunea principală fără o a treia rundă, sunt în unirea 264 (`bbd5d882`).
- **La owner:** tăierea plăcii 21, ambele părți (felii și ocolirea), întâi în
  aer; mandrina, motorul și lungimea liberă, măsurate pe mașina lui (până atunci, implicitele din Setări); plăcile 10, 16, 17
  și 18.
- **Hotărâte pe 12.12** („mergem cu recomandarile tale si la cele vechi”, owner-ul, transmis de sesiunea principală): ADR 0393
  acceptat cu 1a–6a (și harta pe planșă, întrebarea 6); pe placa 21, partea a doua, frezele se scot **11 mm** (programele rămân
  făcute pentru 10, deci piulița stă la 2 mm deasupra feței, nu la 1).
- **Pragul:** rândurile 100 (coliziunea și ocolirea) și 105 (modelul din felii) sunt „făcut în cod, netăiat”.
- **Rămase pe linie, nepornite:** 16.A↑d (calibrarea, după placa 4). 17.D↑e (o formă anume pe alt strat al laserului) nu se
  face (răspunsul a la întrebarea 6 din ADR 0390); țintele de 44 px din fereastra exportului sunt făcute (28.8↑x).
- **Regula de acum (sesiunea principală, 15.12):** o felie următoare care nu schimbă ce taie mașina, nu cere schemă și nu
  crește pornirea se propune întâi sesiunii principale, cu recomandarea, apoi se începe la cuvântul ei.

### Restul etapei 16 (29.11, ADR 0306 acceptat; 16.B↑a–c gata)

La cuvântul owner-ului transmis de sesiunea principală pe 29.11 („ok, ridica plafonul la 1200 kB si porneste cele patru si poti incepe 4.Proiectele”), linia ia restul etapei 16: canelurile cu capete în rampă și încrucișări împletite, teșirea cu profil, Raised Round și roundover-ul cu decalare. **ADR 0306 propus** (`docs/adr/0306-caneluri-tesire-raised-round.md`), pe `wip/16.B-etapa16`, din `main`; feliile 16.B↑a–f. Schița, cu desenele și formularul celor șase întrebări (răspunsurile se salvează în pagină, în `raspunsuri/owner`, doar de owner; un vizitator obișnuit e refuzat, verificat): <https://claude.ai/artifact/HEdnjCoMmdwCHaNr4dp9uB>. **Acceptat pe 29.11, cu recomandările (1a–6a)**: răspunsurile owner-ului din schiță (12:06), confirmate în sesiune („am răspuns la întrebări, mergem cu recomandările”). **16.B↑a gata pe 29.11** (roundover-ul cu decalare, documentul v33, dat de sesiunea principală la 14:25): câmpul `decalare` pe o margine profilată, cu minus spre piesă (umărul) și fără minus spre deșeu; limita spre deșeu e retragerea muchiei la adâncime, r(d) − r(0), nu R − r(0) (găsită de proba e2e, scrisă în precizarea din §5). Oracolul canelurilor împletite îl scrie o sesiune separată, fără `src/`, înaintea lui 16.B↑c, după ce owner-ul spune „da” la durata și costul în tokeni (cerute de sesiunea principală: schița spunea doar durata). **16.B↑b gata pe 29.11** (la „continua cu 16.B↑b”): canelura cu capetele în rampă (`src/cam/canelura.ts`, adâncimea pe hârtie în `caneluraAdancime.ts`), grupul „Capetele canelurii” în fereastra exportului, **documentul v34** (dat de sesiunea principală: întâi v35, apoi schimbat cu linia „3D din modele”, care ia v35, fiindcă 16.B↑b a fost gata prima), otrăvurile 35 / 35. **Un câmp nou ia de acum v36** (v35 e al liniei „3D din modele”), cerut întâi sesiunii principale. **16.B↑c gata pe 29.11** (la „continua cu 16.B↑c”; oracolul, la „Da, pornește agentul”): încrucișările împletite (`src/cam/incrucisari.ts`, legate în `job.ts`), grupul „Încrucișările” în fereastra exportului, **documentul v35**, oracolul independent (`test/oracles/incrucisari.ts`, K1–K13, 31 / 31 prin puntea pe programul exportat), otrăvurile 47 / 47. **Numerele schemei:** v34 și v35 sunt ale liniei; un câmp nou pe linie îl cere întâi sesiunii principale (v36 e „3D din modele”, v37 relieful, iar următorul liber, v38). **16.B↑c-2 gata pe 29.11** (la „continua cu 16.B↑c-2”): „Inversează pe desen…” în fișa operației, modul încrucișărilor pe pânză (`src/app/ModIncrucisari.tsx`), încrucișările piesei din workerul CAM (`src/cam/incrucisariPiesei.ts`), regula întoarcerii, pură, ca a lucrării (`src/app/incrucisariAleseCalcul.ts`); documentul rămâne v35; otrăvurile 18 / 18. **16.B↑d-1 și 16.B↑d-2 gata pe 29.11** (la „continua cu 16.B↑d”): teșirea cu profil, lucrarea pură (`src/cam/tesire.ts`, cota pe inel prin înjumătățire cu margini sigure) și operația `tesire` în **documentul v36** (dat de sesiunea principală pe 29.11, la 22:05: după v35, felia gata prima ia numărul mai mic; v37 rămâne al reliefului, v38 trece la „3D din modele”, următorul liber e v39), legată în `job.ts`, cu oracolul documentului, corpusul de aur și proba programului pe oracolul simulării; otrăvurile 52 / 52. **16.B↑d-3 gata pe 29.11:** rolul „teșire” în Tăierea (după V-carve, doar pe contururi închise; peretele după freză, pasul lateral 10 %) și peretele în panou (`src/app/CampuriTesire.tsx`); otrăvurile 26 / 26. **16.B↑d-4 gata pe 29.11:** rândul teșirii în fereastra exportului (grupul „Peretele”, fundul plat, secțiunea desenată ca lucrarea); otrăvurile 34 / 34. **16.B↑e-1…e-3 gata pe 30.11** (la „continua”): perna ridicată cu înălțimea din distanță, freza dreaptă pe bandă și înălțimea scalată pe lățimea locală (implicită), lucrarea pură (`src/cam/perna.ts`; precizarea din §4 a ADR 0306, cu sub-feliile e-1…e-6); otrăvurile în `test/otravuri/16.B-e1.py`, `16.B-e2.py`, `16.B-e3.py`. **16.B↑e-4 gata pe 30.11:** **documentul v39** (`perna` pe operație, dat de sesiunea principală la 11:17; următorul liber, v40), legarea în `job.ts`, banda pernei ridicate judecată față de regiunea păstrată (`verificaBanda`), corpusul de aur la v39; otrăvurile în `16.B-e4.py`. Următoarele: e-5 (Tăierea), e-6 (fereastra exportului), apoi 16.B↑f (fișa plăcii).

### Etapa 17: textura din freză (05.12, ADR 0307 propus; pentru o sesiune nouă)

La „continua, testez mai tarziu” al owner-ului, spus în sesiunea liniei pe 05.12, după etapa 16. Sesiunea principală, anunțată
(textura e primul lucru din etapa 17 pe care nu-l ține altă linie; v41 cerut pentru operația `textura`). **ADR 0307 propus**, cu
cinci întrebări (forma scobiturii, marginea, sămânța, drumul între scobituri, ce urmează în etapa 17); linia merge cu
recomandările (1c, 2a, 3a, 4a, 5a).

- **Pragul la zi** (`d8b1d53d`): rândurile 48, 49 și 121 ale `ACOPERIRE-ARTCAM-DESKPROTO.md`.
- **17.A↑a gata** (05.12): lucrarea pură, `src/cam/textura.ts`, cu `test/unit/textura.test.ts` (13) și otrăvurile `17.A-a.py`
  (24 / 24). Aplicația nu o cheamă încă.
- **17.A↑b gata** (05.12): operația `textura` în document (v41, cerut sesiunii principale, folosit cât vine răspunsul), legată
  în `src/cam/job.ts`; oracolul documentului (TX01–TX06, TX0–TX19), corpusul de aur la v41, `test/unit/textura.program.test.ts`
  (6). Otrăvurile `17.A-b.py`, 29 / 29. Fereastra exportului n-are încă rând pentru textură (`operatieCuRand`).
- **17.A↑c gata** (05.12): rolul „textură” în Tăierea (după pernă), cu valorile implicite din diametrul frezei
  (`src/model/texturaDoc.ts`), câmpurile în panou (`src/app/CampuriTextura.tsx`) și „Altă variantă” (sămânța următoare, un pas
  de anulare); sămânța unei texturi noi vine din id-ul piesei. Probele: `rol.textura.test.ts` (8), `textura.spec.ts`.
- **17.A↑d gata** (05.12): rândul texturii în fereastra exportului (cartonașul, Rândurile, Scobiturile, Marginea, desenele din
  formulele lucrării); trecută acolo pe textură, piesa dă programul rolului din Tăierea. Probele: `export.textura.test.ts` (5),
  `export.textura.spec.ts` (2). Cartonașele tăieturii sunt 10 (`export.cartonase.spec.ts`).
- **17.A↑e gata** (05.12): placa 17, partea texturii (`docs/etape/placa-17.md`, `test/placi/placa-17/`): A regulată, B a rolului,
  C în V; aurul, cotele pe oracol (`placa17.test.ts`), otrăvurile `17.A-e.py` (16 / 16). Tăierea e a owner-ului.
- **17.B↑a gata** (05.12): ADR 0308 (ghilotina, propus, cu recomandările) și așezarea pe benzi în „Așază pe foi”, cu
  oracolul ghilotinei (`test/oracles/ghilotina.ts`). 
- **17.B↑b gata** (05.12): „Taie cu ghilotina” (`src/model/ghilotina.ts`, `document.ghilotina`): liniile comune ca despărțiri,
  profilele exterioare scoase.
- **17.B↑c gata** (05.12): placa 17, partea D (ghilotina, fișierul 3 cu freza plată T1): opt linii, liniile pe hârtie și
  dreptunghiurile pe oracol (`placa17.test.ts`), otrăvurile `17.B-c.py`. Cu ea, ghilotina (ADR 0308) e întreagă.
- **17.C↑a gata** (05.12): ADR 0309 propus (burghiele multiple, cu recomandările) și găurirea cu burghiul (freza în V de la
  100° la găurire, doar în centru; burghiul din bibliotecă, cu CAM).
- **17.B↑b-2 gata** (05.12): meniul de clic dreapta nu mai iese sub zona liberă (regresia lui 17.B↑b în completul de pe
  `99349fed`, `import.spec.ts:521`).
- **17.C↑b–d gata** (05.12, raportate împreună): banca de burghie în Setări (`cncvs2.banca`, codurile judecate, fără cele
  rezervate), gruparea găurilor (`bancaPlan.ts`, cu oracolul independent) și programul ei (IR, lucrarea, postul pe grblHAL și
  FluidNC cu `G4 P0`, simularea, estimarea, nota din fereastra exportului), cu oracolul pe G-code. Cu ele, ADR 0309 e întreg,
  afară de numărul găurilor băncii spus în fereastră (§3, o felie a ei: 17.C↑e, mai jos).
- **ADR-urile de acum:** 0390–0399, date de sesiunea principală pe 05.12 pentru laser și restul etapei 17 (0300–0309 e plin;
  0380–0389 e al reliefului).
- **Lotul 17.A–C unit în `main`** (unirea 137, `b1e8c803`, 05.12); ramura repornită din `main` (`4a04cc85`).
- **17.D↑a gata** (05.12): laserul ca export vectorial, partea pură (`src/io/laser.ts`): straturile din rolul CNC (TAIERE,
  MARCARE, GRAVARE), ordinea (gravarea, marcarea, tăierea dinăuntru în afară), culorile pure (roșu, albastru, negru), SVG și DXF
  prin scriitorii exportului 2D (neschimbat, octet cu octet), oracolul Python `export2d_laser.py` în jobul `oracol-export2d`.
- **17.D↑a-2 gata** (06.12): reparațiile recenziei 47577853477 (stratul după adâncime, căile deschise în ordinea tăierii,
  imbricarea cu buget și rezerva după aria cutiei; straturile laserului nerezervate pentru cote); unite în `main` (unirea 141).
- **17.D↑a-3 gata** (06.12): fanta din margine (recenzia 47585778322): o cale deschisă se taie înaintea fiecărui contur închis
  în care intră (o coardă îi trece marginea sau e toată înăuntru), și când e desenată de afară sau îl traversează.
- **17.D↑b gata** (06.12): cartonașul „Laser” în fereastra „Exportă” (`src/app/FisaLaser.tsx`, modulul laserului la cerere):
  fișierul SVG / DXF, tabelul straturilor, felurile de pe foaie cu stratul schimbat doar pentru export, manualul.
- **17.D↑a-4 gata** (06.12): fanta pornită de pe margine (recenzia 47599617696): fără trecere, partea căii o spune mijlocul
  unei corzi, nu primul ei punct; limita rezervei peste buget pentru căile care traversează, scrisă în ADR 0390. Stă peste
  17.D↑b pe ramură (fără rescrierea istoriei).
- **17.D↑b-2 gata** (06.12): reparațiile recenziilor 47606396836 (crestătura: punctul coardei care nu e pe margine) și
  47606388826 (ținta cartonașelor pe telefonul culcat, abaterea de la §2 scrisă, cu 17.D↑e propusă, „entități”, proba
  proiectului, laserul în mesajul G-code-ului oprit).
- **17.D↑b-3 gata** (06.12): judecata căii deschise rescrisă (recenzia 47614420078): coarda împărțită în atingerile cu
  marginea, mijlocul fiecărei bucăți judecat; aceeași în ambele sensuri, cu o probă pe proprietăți.
- **De ținut minte (17.D↑b-3):** o regulă geometrică pe margine se probează pe proprietăți (inversa, un eșantionaj dens), nu
  doar pe cazuri: cele trei regresii ale ordinii laserului au venit fiecare din alt caz de margine al aceleiași cauze.
- **De ținut minte (17.D↑b-2):** proba țintelor (`tinteMici`) cere acum și lățimea. Pe telefonul culcat, banda listei (rânduri
  de 38 px) și butoanele „Automată / A mea” (40 px, parțial acoperite) rămân sub 44 px, din 28.8↑l: o felie a lor, dacă se cere.
- **De ținut minte (17.D↑b):** un cartonaș nou în rândul formatelor atinge telefonul culcat (640 × 360, fontul lat): titlul și
  cartonașele stau pe un rând (`export.privire.spec.ts`); acolo, cartonașele au lățimea textului.
- **17.D↑c gata** (06.12): partea laserului a plăcii 17 (`docs/etape/placa-17.md`, „Partea laserului”): placaj de 3 mm, o
  etichetă cu gaură și fantă (tăiere), un marcaj, o gravură; `test/placi/placa-17/laser.ts`, aurul SVG / DXF, proba
  `placa17.laser.test.ts` cu un cititor al ei. Plus mărunțișurile recenziei 47622009955 (comentariul bugetului, judecata
  probei în eșantionajul dens, limita de 1e-6 spusă în ADR).
- **De ținut minte (17.D↑c):** fișa unei plăci stă doar în `docs/etape/placa-NN.md` (build-ul refuză alt nume), deci o placă
  pe altă mașină (laserul) e o secțiune a fișei etapei, nu un fișier nou.
- **17.D↑f gata** (06.12): profilurile programelor de laser (ADR 0391, propus, recomandările 1a–6a aplicate): „Programul
  laserului” în cartonașul „Laser” (LightBurn, RDWorks, LaserGRBL, xTool, Glowforge, driverele de imprimare, SVG general,
  Personalizat); modelul pur `src/io/profilLaser.ts`, stilul pe straturile laserului în scriitorii SVG / DXF / PDF, gravarea
  umplută par-impar (`subcai`), arhiva pe strat; Personalizatul în browser (`src/app/profilLaserTinut.ts`).
- **De ținut minte (17.D↑f):** LightBurn și RDWorks sunt fișierele de dinainte, octet cu octet (aurul plăcii 17 le păzește);
  un profil nou nu schimbă aurul. Un câmp nou al profilului intră în `problemeProfil`, în `personalizatDin` (cu refuzul lui) și
  în rezumatul ferestrei. Ce citește fiecare program e „de verificat pe programul owner-ului” (ADR 0391), nu ghicit.
  O listă cu nume lungi (programele) lățește cartonașul pe telefon cu fontul lat: în CI a ieșit la 405 px din 390, local nu;
  proba de telefon a laserului pune acum fontul lat, iar listele au `min-width: 0` (se strâng în rândul lor).
  Gravarea umplută e par-impar doar înăuntrul unei operații (recenzia 47633004840): o regulă nouă a umplerii se probează cu
  două operații suprapuse, nu doar cu insula aceleiași operații.
  Un sfat din manual despre un program de laser spune doar ce poate da fișierul nostru (recenzia 47641725680: o insulă și o
  formă gravată în același buzunar sunt, pentru LightBurn, la fel, deci nicio setare a lui nu le deosebește).
- **17.D↑d-1 gata** (06.12): feliile pe Z, pure (`src/io/feliiZ.ts`; ADR 0390 §5, precizarea cu recomandarea 5a), după
  „Continuă cu felia următoare din etapa 17” al sesiunii principale (ghilotina și burghiele erau deja în `main`).
- **De ținut minte (17.D↑d-1):** o gardă care nu se atinge niciodată se scoate, nu se păzește cu o probă inventată: „L”-ul la
  prag părea un contur fără arie, dar marching squares îl face triunghi (aria ½), deci valoarea pe hârtie e triunghiul.
- **17.D↑d-2 gata** (06.12): feliile în exportul laserului (straturile `FELIA-NN`, culorile, arhiva peste 27, grila CAM-ului în
  worker, „Feliile pe Z” în cartonaș, manualul, oracolul Python pe fișier).
- **De ținut minte (17.D↑d-2):** un câmp redundant face o otravă echivalentă: stratul entității unei felii nu contează, fiindcă
  `straturiScrise` scrie felia ca stratul gravării; otrava se pune pe locul care hotărăște. Pluralul românesc are trei forme:
  „1 felie”, „10 felii”, „50 de felii” (o probă cu „10 de felii” e greșită, nu aplicația).
- **17.D↑d-4 gata** (06.12): feliile înaintea marcării și a tăierii, arhiva numerotată în ordinea tăierii (corectura lui d-2,
  găsită la fișa plăcii, înaintea unirii).
- **De ținut minte (17.D↑d-4):** un strat nou într-un export care se taie se pune după ce gravează și înaintea tăierii, în
  toate trei: ordinea straturilor scrise, a entităților (DXF-ul le scrie în ordinea lor) și a fișierelor din arhivă.
- **17.D↑d-3 gata** (06.12): partea feliilor din fișa plăcii 17 (o pâlnie conică în șase felii, apoi pătratul decupat).
- **17.D↑d-5 gata** (06.12, recenzia 47662658644): limita fișierului unic e a profilului (culorile rămase ale paletei), iar
  numele `FELIA-` cu cifre nu se poate da unui strat. **De ținut minte:** o limită care ține de culori se socotește din culorile
  care rămân după profil, nu din paleta întreagă; proba ei ia un Personalizat care folosește o culoare a paletei.
- **17.C↑e gata** (06.12, la „continua cu felia urmatoare din nota liniei” al owner-ului): ultima parte a ADR 0309 (§3). Întâi
  gruparea băncii, repede, cu același plan (17.C↑e-1: 400 de găuri cu 21 de burghie țineau ~11 s, 800 ~75 s, și la export;
  acum ~0,14 / ~0,18 s, cu proba față de algoritmul din 17.C↑c, copiat, pe 600 de cazuri). Apoi nota de lângă post spune, înainte
  de Exportă, câte găuri merg la bancă și în câte coborâri (17.C↑e-2, `src/app/bancaFereastra.ts`), ca programul (proba pe 150
  de documente, față de IR), refăcută pe loc; o bancă cu greșeli, ca avertisment. Cu ea, ADR 0309 e întreg.
- **De ținut minte (17.C↑e):** un număr spus de fereastră pentru un calcul al lucrării se probează față de programul însuși
  (IR-ul), pe documente la întâmplare; unde rezultatul ține de ordinea tăierii, pe care fereastra nu o reface, fereastra tace
  (aici, coborârile la două găuri suprapuse cu alte valori), nu ghicește. Un algoritm care va rula la fiecare tastă se măsoară
  întâi pe mărimi de atelier.
- **Urmează:** nicio felie a etapei 17 pornită (17.D↑d și 17.C↑ sunt întregi); 17.D↑e rămâne propus, nepornit (răspunsul a la întrebarea 6).
  **De la owner:** tăierea părții laserului a plăcii 17 (și a bucății cu felii); culorile citite pe programul laserului lui (LightBurn
  sau RDWorks), mai ales negrul în DXF (ACI 7), și umplerea în LightBurn (ADR 0391 §5); întrebările 1–5 și 7 din ADR 0391.
- **De ținut minte (17.C):** o listă de otrăvuri cu set „e2e” își numește spec-urile în `E2E` (nu în `SETURI`): fără ea,
  `scripts/otravuri.py` rulează toată suita e2e, pe un lucrător (17.C-a.py a ținut așa 30 de minute fără niciun rezultat).
- **De ținut minte (17.A↑b):** o schemă nouă cere toată suita unitară, nu țintit: opt probe vechi țin plaja versiunilor
  (degajările, sensul, urechile, ghidajele, tabelul ciocnirilor din probele v22 și v23); tabelul `CAMPURI_NOI_O` n-are rânduri
  pentru versiunile fără câmp nou pe operație (31, 32, 40).
- **De ținut minte:** valorile la întâmplare se trag mereu de la stânga la dreapta în rândul rotit (zigzagul doar întoarce
  rândurile impare), deci o schimbare a ordinii de tragere schimbă orice program cu textură; o probă care ține valorile pe hârtie
  folosește textura regulată (fără fază).

### Coliziunea cu mandrina și cu motorul (07.12, ADR 0392 propus; rândul 100 din prag)

La „Pornește (Recommended)” al owner-ului (07.12, în sesiunea principală, transmis de ea), pe propunerea liniei; v42 e al
liniei. **ADR 0392 propus**, cu trei întrebări (refuz sau avertisment, cilindru sau con, coada exactă și pe 2D); linia merge cu
recomandările (refuz, cu „Exportă oricum” doar pe 2D; cilindru, conul la alegere; coada exactă doar pe relief și model).

- **21.A↑a gata** (07.12): oracolul independent `test/oracles/coliziune.ts` (scris întâi, fără importuri din `src/`; ia doar
  cititorul de G-code și silueta din oracolul simulării) și judecata aplicației `src/sim/coliziune.ts` (pură; filtrul ieftin,
  apoi nucleul simulării pe o fereastră, mutare cu mutare, pe bucăți de 4 celule, cu dalele mărginite). Cazurile pe hârtie
  (`test/unit/coliziune.oracol.test.ts`, 9; `test/unit/coliziune.test.ts`, 10): plonjarea (coada 21, mandrina 6), buzunarul
  adânc (6; de 50, motorul 6), valea îngustă (mandrina 6) și cea largă (nimic, deși mai adâncă decât tăișul și L), conul în
  ambele sensuri, coada groasă, arcele, două freze la rând. Aplicația nu o cheamă încă. Otrăvurile `21.A-a.py`, 22 / 22.
- **De ținut minte (21.A↑a):** lemnul nu trece de fața plăcii, deci o parte la h deasupra vârfului poate atinge doar sub
  −(h − m): filtrul e exact și scoate costul din aproape toate programele. Un program de probă scris de mână taie exact cât
  promite: valea mea lăsa o fâșie netăiată sub buză (rândurile se opreau cu 0,5 mm înainte), iar coada o vedea; rândurile trec
  acum de buză. Pe pereți în pantă, lipsa diferă între grile cu panta × diferența jumătăților de diagonală.
- **21.A↑b-1 și 21.A↑b-2 gata** (07.12): documentul v42 (`lungimeLibera` în (0, 1 000], `coada` în (0, 100] pe orice freză a
  unei operații; migrarea doar pe număr, un v41 cu ele e o ciocnire; oracolul documentului, corpusul de aur) și câmpurile în
  „Frezele mele” (editorul, fișa, JSON, CSV `lungime_libera` / `coada`), copiate în proiect ca tăișul (Tăierea, rândurile
  exportului, nota bibliotecii, „Pune-o înapoi”). Fără ele, totul ca înainte. Otrăvurile `21.A-b.py`, 18 / 18 (F11 prinsă după proba nouă:
  freza luată pe rând, exportată și redeschisă, fără notă).
- **De ținut minte (21.A↑b):** un câmp nou al frezei din bibliotecă care trece în proiect urmează drumul lui `tais`:
  `sculaDinBiblioteca`, `origineDin` (ExportConectat), `cuOrigine` (scos de „Scrisă de mână” și de o origine fără el),
  `OrigineFreza` / `diferenteFreza` (nota), `CopieRand` / `copieDeReadus` / `copieRelief`, `frezaDinCopie`; CSV-ul are
  coloanele în ordinea lui `COLOANE_CSV`, iar probele care o țin (`frezeFisier.test.ts`, `freza.desenata.test.ts`) și
  manualul se schimbă odată cu ea.
- **21.A↑b-3 gata** (07.12): Setări › Mandrina și motorul (`cncvs2.mandrina`), cu desenul din lateral; modelul pur
  `src/model/mandrina.ts` dă mașina judecății (`masinaColiziune`). Otrăvurile `21.A-b3.py`, 14 / 14.
- **21.A↑c-1 gata** (07.12): verdictul în export, în workerul CAM (frezele cu lungimea liberă după T, din document; mașina din
  Setări, în cerere); refuzul cu lista, „Exportă oricum” doar pe 2D, cu aceeași listă; „Toate foile” spune foaia. Otrăvurile
  `21.A-c1.py`, 21 / 21. Ieșirea din foaie bifată pleacă și după refuzul atingerilor (altfel refuzurile se alternau).
- **21.A↑c-2 gata** (07.12): pe relief și pe model, cu lungimea liberă și tăișul știute, refuzul tăișului lasă locul judecății
  exacte a cozii, la export; fără mașină în cerere, tăișul ca azi. Otrăvurile `21.A-c2.py`, 9 / 9. Cu ea, ADR 0392 are toate
  feliile; rândul 100 din prag e „făcut în cod, netăiat”.
- **Lotul 21.A↑a–c-2 unit în `main`** (07.12, unirea 164, `67f00c4f`).
- **21.A↑c-3 gata** (07.12, recenzia 47886163259): tăișul operațiilor 3D scutite se judecă ca azi ori de câte ori judecata
  exactă a coliziunii nu se poate face, și cu mașina dată (o elice cu V pe aceeași foaie lăsa finisarea nejudecată); degroșarea,
  judecată exact la export. Otrăvurile `21.A-c3.py`, 5 / 5. **Regula de ținut:** o scutire a tăișului e legată de o judecată
  care chiar s-a făcut, nu de prezența mașinii în cerere.
- **După 21.A** (07.12): ocolirea (§6) și rândul 105 așteptau cuvântul owner-ului; au pornit pe 09.12 (rândul 105, ADR 0394)
  și pe 10.12 (ocolirea, ADR 0395), mai jos.
- **Zonele inaccesibile ale unui model 3D (ADR 0393, rândul 101)**, pornite pe 08.12 la „Zonele inaccesibile (Recommended)” al
  owner-ului, cu recomandările aplicate (1a–5a, apoi 6a; acceptat pe 12.12 cu ele). **21.B↑a** (ascunsul de sus, pur, cererea `ascunse` a workerului modelului),
  **21.B↑b** (prea îngustul, pur, cererea `neajuns` a workerului CAM) și **21.B↑c** (comutatorul „Unde nu ajunge freza” din
  vederea 3D, cu masca, numerele și ținerea în browser) gata pe 08.12. Otrăvurile 14 / 14, 14 / 14, 22 / 22. **Regulile de
  ținut:** o felie care schimbă câmpul (`campBanda`) schimbă și grila ascunsului (aceeași celulă, așezare, origine); freza
  finisării se ia din operație cu `frezaFinisareDin`, comună lucrării și vederii; prea îngustul nu vede o vale mai îngustă decât
  celula de lucru (banda spune pasul). În `Vedere3D.tsx` stă acum și masca: o altă linie care schimbă shaderul sau texturile
  modelului ține unitatea 1 și `v_t`. **21.B↑c-2** (08.12, recenzia 48058245978): numerele însumează fiecare instanță, cheia ține
  numărul T și instanțele, iar proba e2e exportă și cu analiza pornită; frezele benzii vin din lista de judecat, nu din mască.
  **21.B↑c-3** (09.12, recenzia 48098117286): vederea numără măștile socotite (`data-masti-socotite`); proba cere că alt T și
  „+1” nu socotesc o mască nouă. **O schimbare a cheii măștii din `Vedere3D.tsx` se probează pe numărătoare, nu pe bandă.**
  **21.B↑d** (09.12, răspunsul 5a): prea îngustul și pe reliefurile cu finisare; grila de lucru din workerul reliefului
  (cererea `maxim`), restul din workerul CAM. **Pe relief, freza rămâne în mm adevărați și celula e cea de pe foaie** (Z-ul nu se
  scalează cu piesa); la model, freza se împarte la scară. Doar roșul; un relief fără finisare nu intră la judecat.
  **21.B↑e** (09.12): harta pe planșă, cu același comutator (și în panou). **Judecata unui model stă o singură dată, în
  `judecaModel`** (vederea 3D și planșa); o schimbare a ei se probează pe amândouă. Desenul planșei ia codurile și culorile
  din `inaccesibileCulori.ts`, nu din `inaccesibileCalcul.ts` (acela aduce CAM-ul).
  **21.C↑a** (09.12, ADR 0394, rândul 105): partea pură a feliilor (`src/cam/felii.ts`), cu oracolul independent întâi. **Urma
  unei felii vine din `contururiPrag` (`src/io/feliiZ.ts`), comun cu feliile laserului:** o schimbare a izoliniilor se probează pe
  amândouă (`feliiZ.test.ts`, `placa17.felii.test.ts`, `felii.oracol.test.ts`). **v43 e al liniei** (câmpul `felie`).
  **21.C↑b** (09.12): documentul v43 (`felie` pe relief și pe model), cu oracolul documentului și corpusul de aur; grila CAM-ului
  (`reliefElement`) e fereastra z′, înaintea planului zero și, la model, înaintea scării. **Tot ce citește grila CAM-ului
  (degroșarea, finisarea, simularea, coliziunea, feliile laserului) vede felia; vederea 3D, planșa și zonele inaccesibile citesc
  încă modelul întreg** (în 21.C↑c). **Un câmp nou al documentului ia v44.**
  **21.C↑c-1** (09.12): comenzile feliilor, pure (`comenziFelii`, `src/cam/feliiPiese.ts`). **Operațiile copiate pe felie au
  marginea „freza trece”:** cu „peretele rămâne”, fața plăcii din afara dreptunghiului modelului ține freza sus pe tot fundul
  feliei. **Proba stivei se judecă față de programul modelului întreg cu aceleași freze** (`felii.piese.test.ts`): ce iese
  CAM-ul peste model pe câmpul conservativ (~0,9 mm pe pantele de 60°, celula 0,5) e al lui, nu al feliilor.
  **21.C↑c-2** (09.12): fereastra „Taie în felii…” (`src/app/DialogFelii.tsx`, la cerere) și acțiunea `document.taie-felii`
  (pe documentul de la clic, ca `document.taie`). **Planul ferestrei e chiar al comenzilor (`planFeliere`):** o regulă nouă a
  feliilor intră în `pregateste`, nu în fereastră. **Câmpul elementului îl aduce `grilaDeFeliat` (`src/app/feliiGrila.ts`):** la
  relief, grila de lucru la factorul 1 (rândul 0 jos, ca a CAM-ului). Găurile de centrare sunt cercuri ale piesei feliei, găurite
  cu freza conturului; locul lor se judecă pe foaie (`matriceInstanta`).
  **21.B↑e-2** (09.12): reparațiile recenziilor lui 21.B↑d și 21.B↑e. **Banda zonelor inaccesibile o spune `partiBanda`
  (`inaccesibileCalcul.ts`, pură):** doar ce s-a judecat; un fel nou de lipsă sau de parte intră acolo, cu proba lui. **Semnul
  locurilor de pe planșă ține cheia câmpului** (`semnLocuri`, cu `cheieRelief` din `src/app/cheieRelief.ts` și `cheieModel`):
  un câmp nou care schimbă compusul sau câmpul intră în cheie, nu în semn. **O mască a planșei cu alți pixeli la aceeași cheie
  cere altă `sursa`** (pânza decodează doar o sursă nouă).
  **21.C↑a-2** (09.12): oracolul feliilor e independent: `judecaPlan` judecă planul pe proprietăți, `judecaFelii` ia vârful din
  model. **Ultima felie se oprește chiar la vârf (sus_K = vârf), iar o felie se face doar cu fundul la cel puțin `EPS_FELIE` sub
  el** (altfel n-are lemn); cine schimbă planul (`planFelii`) sau trece feliile în alte unități (`feliiPiese.ts`) păstrează
  vârful exact, nu vârf · s / s.
  **21.C↑c-3** (09.12): vederile pe z′. **Fereastra feliei stă în `src/model/fereastraFelie.ts`** (`zFelie`, `fereastraFelie`,
  `aplicaFelie`): o vedere nouă a unui relief sau a unui model o pune pe valori înaintea reducerii, iar cheia desenului ei ține
  felia (altfel o felie refolosește desenul întregului).
  **21.C↑c-4** (09.12): „Unde nu ajunge freza” pe o felie. **Ascunsul unei felii e doar aerul din fereastra ei** (`ascunseBanda`,
  `ascunse` și cererea `ascunse` primesc felia), iar **restul frezelor se judecă pe z′**. **Tot ce se ține după cheia câmpului
  ține și felia** (`cheieCuFelie`, din `src/model/fereastraFelie.ts`): cheia locului, ascunsul și restul ținute, semnul planșei;
  altfel o felie ia masca alteia. Proba e2e a unei vederi pe felii cere numerele fiecărei felii, nu doar ale primei.
  **21.C↑d-1** (09.12): offsetul trece de segmentele foarte scurte, aproape coliniare (generatorul plăcii a găsit un refuz pe
  conturul unei felii: cavalier pune un semicerc fals pe segmentele de 1–2 µm). A treia încercare, fără vârfurile acelea, vine
  doar după cele două de până acum: **o reparație a offsetului care atinge doar intrările refuzate păstrează octeții a tot ce
  trecea**; proba ei cere și un contur care trecea, neschimbat.
  **21.C↑d-2** (09.12): fișa plăcii feliilor (placa 21): o cupolă îngustă (Ø40, înaltă de 54) din trei foi de MDF 18. **Timpul
  plăcii se socotește înainte să se aleagă modelul:** o semisferă de rază 54 ar fi ținut ~13 h pe GRBL din fabrică. **Pe o
  felie, urechile conturului au doar grosimea pielii** (degroșarea a coborât lemnul de acolo): întrebarea 7 din ADR 0394.
- **ADR 0395 propus (10.12): ocolirea mandrinei**, la „ocolirea rămâne doar ADR” (decizia owner-ului din 09.12) și la cererea
  sesiunii principale din 10.12 (lucru mai departe pe felii fără schemă). Pe finisarea și degroșarea pe relief și pe model,
  bucata care ar atinge urcă exact cât lipsește, pe lemnul de atunci (lipsa scade exact cu ridicarea), cerută în verdictul
  exportului, fără document. **Invarianta a treia e capcana:** o trecere ridicată lasă lemn mai sus decât îl așteaptă trecerea
  următoare, deci acolo z′ ≥ lemnul de sub freză − pasul; fără ea, o trecere fără atingere ar coborî cu mai mult decât pasul.
  **Acceptat pe 10.12 cu 1a–5a** („mergem cu recomandarile tale”, transmis de sesiunea principală): 21.D↑a–d pornesc, cu oracolul
  întâi și proba owner-ului pe mașină, întâi în aer. Tot atunci, întrebarea 7 din ADR 0394: a (felia 21.C↑e: degroșarea și
  finisarea unei felii nu coboară lemnul din locurile urechilor).
- **21.D↑a** (10.12): sub verdictul coliziunii, „Ce ar ajunge”: cât s-o scoți în plus din mandrină (cea mai mare lipsă a
  mandrinei și a motorului) și cât de lung ar trebui tăișul (a cozii), rotunjite în sus la 0,1 mm.
- **21.C↑e** (10.12): urechile feliilor (ADR 0394, întrebarea 7, a): degroșarea și finisarea feliei ocolesc un culoar de la
  fiecare ureche spre foaia întreagă, deci urechile au 2 mm; placa 21 fără bandă. Otrăvurile `21.C-e.py`, 14 / 14, plus martorul (E06 și E09 scăpaseră întâi: urechile în perechi opuse ascundeau culoarul întors, iar segmentele scurte ale CAM-ului, distanța judecată după capete; prinse de felia cu adâncitură și de proba pe hârtie a distanței).
- **21.D↑b** (10.12): oracolul ocolirii întâi (`test/oracles/ocolire.ts`, cele cinci invariante din §2, pe perechea azi /
  ocolit), apoi ocolirea pură (`src/sim/ocolire.ts`), fără interfață. **Mușcătura e a mutării întregi**, pe lemnul de dinaintea
  ei: socotită pe bucată, o plonjare de 6 în lemnul lăsat, tăiată în bucăți de 1, ar fi mușcat „doar” 1. **Grila oracolului e a
  aplicației (0,25):** la 0,5, discul mai mare vede pe pereții cu panta 3 o atingere de 0,42 care nu e. Programul ocolit se
  rejudecă pe fereastra ocolirii (`fereastra` în cererea judecății). Otrăvurile `21.D-b.py`, 26 / 26 (B09 și B16 scăpaseră întâi: rapida prin lemnul lăsat fără nicio atingere și coborârea întoarsă în același loc; prinse de cele două probe noi, iar C10, de proba rapidei pe lemnul de acum), plus martorul.
- **21.D↑c-1** (10.12): „Ocolește (lasă lemn)” în fereastra exportului. **Ocolirea se face doar pe exact atingerile văzute**
  (cererea le poartă; altă listă, refuzul de dinainte), iar programul ocolit se judecă din nou: o atingere 3D rămasă oprește
  exportul, cele 2D rămase se confirmă pe lista lor nouă. Antetul: `(ocolire: N locuri, cel mult X mm)`. **„Du-mă la …” pe
  rândurile reliefului:** acestea nu sunt printre operațiile 2D ale ferestrei (`dupaCheie`), deci numele se caută și în
  `finisareDupaCheie` (`numeOperatie`); sub atingerea din 21.A↑c-1, butonul lipsea pe relief. Otrăvurile `21.D-c.py`,
  13 / 13, plus martorul.
- **21.D↑c-2** (10.12): după un export ocolit, „Tăiat” din vederea 3D simulează programul scris, iar raportul foilor pune o
  „Atenție” pe foaia exportată, doar cât documentul și foaia sunt cele ale exportului (același obiect, ținut în `App`).
  **Programul vederii nu se recalculează:** e chiar cel al exportului (`ocolit`, cu supracursa lui); un program al documentului
  ar avea alte atingeri (fără supracursă), deci lista ocolirii n-ar mai fi aceeași. Otrăvurile `21.D-c2.py`, 7 / 7,
  plus martorul (F04, ridicarea cea mai mică, o prinde doar proba unitară: în browser, locurile au aceeași ridicare).
- **21.D↑d** (10.12): partea a doua a plăcii 21: un jgheab lat de 14 și adânc de 14, tăiat cu frezele scoase 10 mm (pe mașină 11, hotărât pe 12.12); fundul
  la 9 (L − marja), cu 5 mm de lemn lăsat. **Oracolul ocolirii ține acum rotunjirea XY a postului** (`rotunjireXY`): pe o
  coborâre abruptă tăiată în bucăți, 0,0005 în X fac zecimi de mm în Z. Otrăvurile `21.D-d.py`, 8 / 8, plus martorul.
  Cu ea, ADR 0395 are toate feliile; tăierea plăcii e a owner-ului, întâi în aer.

### Unde am rămas (30.11; pentru o sesiune nouă)

**16.B↑e (Raised Round), pe `wip/16.B-etapa16`**, la „continua” al owner-ului, spus în sesiunea liniei pe 30.11, după unirea
lui 16.B↑d-4. Precizarea din §4 a ADR 0306: secțiunea teșirii, citită de la față, pe muchia de sus a insulei; ținta
min(H, S(w − σ)) pe insulă și H pe bandă, până la marginea M; cota pe inel max T(δ + r) − h(r) (exactă departe de axa medială;
lângă creastă inelele trec pe deasupra, dar suprafața iese, fiindcă fiecare punct e atins exact de inelul de la σ − r*).

- **e-1 gata** (`src/cam/perna.ts`, `test/unit/perna.test.ts`): perna ridicată pe distanță; perna adâncită pe distanță e
  teșirea. `cotaInel` și verificările teșirii trecute în `maximSigur` și `motivComun` (teșirea, octet cu octet; două ancore din
  `16.B-d.py` mutate). Freza dreaptă pe bandă și înălțimea scalată, refuzate cu motiv până la e-2 și e-3.
- **e-2 gata:** freza dreaptă pe bandă (zonele dintre curbe de nivel ca bucle par-impar, `zonaIntre`), bila doar pe bucățile
  benzii neatinse de ea, dincolo de δ_H.
- **e-3 gata:** înălțimea scalată (σ' = w·σ / (σ + e), e distanța la axa curățată ca la V-carve, `distantaAxa`); cota pe puncte
  de-a lungul inelului (`cotaPernaScalata`, `profil`, `simplifica`), cu e-ul în partea sigură (pasul punctelor 0,02, grila lui e
  0,01, toleranța profilului 0,005). La un colț ascuțit, creasta merge până în colț: alegere lăsată owner-ului (ADR 0306,
  „Implementarea (16.B↑e-3)”).
- **e-4 gata:** documentul v39 (`perna` pe operație; ADR 0306, „Documentul (v39)”), legarea în `job.ts` (`traseuPerna` când
  câmpul e pus; altfel, octet cu octet ca azi), banda judecată față de regiunea păstrată (`verificaBanda` în `regiune.ts`, piesa
  pernei din `punctInauntru`), `perna` pleacă la alt fel (rolul, rândul exportului). Probele: `perna.program.test.ts`,
  `document.v39.oracol.test.ts`. Otrăvurile: e-4 19 / 19, e-3 10 / 10 (S05, S07, S11 echivalente, scoase), e-2 9 / 9, e-1
  întreagă.
- **e-5 gata:** rolul „pernă” în Tăierea (`rol.ts`: grupa cu marcaj, recunoașterea, perna implicită `pernaImplicita`; rolul
  „teșire” o scoate; `rolPersonal.ts`: baza „pernă” e o teșire), câmpurile ei în panou (`CampuriTesire.tsx`), arborele, manualul.
  Otrăvurile 17 / 17.
- **e-6 gata:** grupul „Perna” pe rândul teșirii din fereastra exportului (`campuriPerna`, `pernaDinRand`,
  `campuriPernaGresite` în `exportRand.ts`; scrierea prin îmbinare în `tesireScrisa`). Otrăvurile 12 / 12.
- **16.B↑f gata** (30.11): fișa plăcii 16 (`docs/etape/placa-16.md`), cu generatorul, aurul și cotele prezise; marginea cu
  decalare așteaptă freza de rotunjire a owner-ului.
- **Urmează:** din etapa 16 rămân calibrarea (16.A↑d, după placa 4) și ce iese din tăierea plăcii 16. Pe 05.12, la „continua, testez mai tarziu” al owner-ului, linia ia etapa 17, începând cu textura din freză (secțiunea de mai jos).
- **De ținut minte:** la perna ridicată, cota crește cu δ, deci a doua încercare a unui offset spre interior se face mai aproape
  de contur (`PRAGURI_INAUNTRU`), nu mai departe, ca la teșire; δ_H se caută cu pragul `PRAG_COTA` (cota calculată sare cu
  zecimi de micron pe palierul de la −H).

### Unde am rămas (29.11; pentru o sesiune nouă)

**16.A↑f-6, pe `wip/16.A-freze-f6`** (din `main` `2b8a572f`), la „continua cu recomandările” al owner-ului, spus în sesiunea
liniei pe 29.11: „Pune-o înapoi în bibliotecă” pentru o freză profilată (rotunjirea, ogee-ul, panoul), ca freză „Desenată”, cu
silueta ținută la 0,0001 mm. „Aceeași siluetă” e acum silueta ținută, în fereastră (`formeEgale`, `siluetaTinuta`, cheia
ciocnirii T) și în lucrare (`job.ts`, prin `src/model/siluetaTinuta.ts`); rândul își păstrează punctele, deci programul rămâne
același, octet cu octet. ADR 0304, „Implementarea (16.A↑f-6)”; otrăvurile `test/otravuri/16.A-f6.py`, 13 / 13.

- **De ținut minte:** interfața nu importă modelul, deci `siluetaTinuta` (în `exportRand.ts`) e o copie a lui `siluetaDinLinii`;
  paza lor e în `export.profilInapoi.test.ts`, pe tot catalogul. O schimbare a rotunjirii se face în amândouă.
- **Ce urmează după f-6:** d (calibrarea), după placa 4; restul, la cuvântul owner-ului. Idei rămase: fz și Vc ținute în set
  (3b din ADR 0305). Materialul pe foaia fiecărui rând cu „Toate foile” e făcut în 16.A↑g-4 (12.12, mai jos).
- **16.A↑g-4** (12.12, pe `wip/16.A-g4-material-foi`, din `main` `39f1e9235`): fiecare rând al ferestrei exportului își
  poartă eticheta foii (`material`), iar listele „Din frezele mele”, nota bibliotecii, „Pe toate (N)” și „Ia valorile noi”
  pe toate se socotesc pe ea (`bibliotecaPeMaterial`; `cuAceeasiFreza`, mutat în `exportRand.ts`, și
  `cuValorileNoiPeToate`, cu biblioteca fiecărui rând, `BibliotecaRand`). **Regula de ținut:** ce citește biblioteca în
  fereastră o cere pe materialul rândului, nu pe al foii active. Otrăvurile `16.A-g4.py`, 14 / 14.

**Înainte de f-6.** Pe 28.11, la cuvântul owner-ului („Porneste sesiunile, pune-le sa continue cu ce aveau la
rand”), au intrat în `main` f-5 și g:

- **16.A↑f-5 (silueta desenată în „Frezele mele”)**, unită în `6d593c2a`, din `f5bcb2b9` (PR-ul #83). ADR 0304,
  „Implementarea (16.A↑f-5)”; otrăvurile `test/otravuri/16.A-f5.py`, 36 / 36.
- **16.A↑g-1…g-3 (valorile pe material, calculatorul avansului)**, unită în `47559857`, cu relieful, din `cb446b9d` (PR-ul #84).
  ADR 0305, cu alegerile 1a–4a ale owner-ului (recomandarea aplicată); otrăvurile `test/otravuri/16.A-g.py`, 36 / 36.
- Documentul rămâne v32; nimic pe server.
- **Ce urma atunci:** d (calibrarea), după placa 4; ideile rămase: „Pune-o înapoi în bibliotecă” pentru o copie cu profil
  (făcută în f-6), un material per foaie cu „Toate foile”, fz și Vc ținute în set.
- **De ținut minte de pe 28.11:** sesiunea principală poate pune o felie peste o altă unire, pe ramura ei de unire, și cere
  porțile pe un commit anume. Atunci `main` nu se mai aduce în ramură până nu spune ea.
- **Unealta otrăvurilor:** spec-urile e2e ale unei liste stau în `E2E = [...]`, nu în `SETURI`. Altfel rulează toată suita.
  După o rulare oprită, un `vite preview` rămas din clonă ține portul 4173 și otrăvurile ies NEVALIDE; îl oprești cu
  `pkill -f "clona-otravuri/node_modules/.bin/vite preview"`.

- **23.11, seara:** ADR 0300 propus (`docs/adr/0300-biblioteca-de-freze.md`), cu rândul în indexul ADR și titlul tradus.
  Schița: <https://claude.ai/artifact/HntiSsxBQyPFmZoA8B39EP> (machetele pe ambele teme, la birou și la 390 / 360 / 320 px;
  editorul frezei se poate încerca; răspunsurile se salvează în pagină, în `raspunsuri/owner`, doar de owner, verificat cu
  un vizitator obișnuit, refuzat). Fără cod de produs.
- **Întrebările** (recomandarea în față, toate „a”): 1 ce e „profilul de freză” (amândouă: forma desenată și valorile de
  lucru), 2 conflictul pe două calculatoare (îmbinarea pe câmpuri), 3 diametrul măsurat (CAM-ul taie cu el), 4 proiectul
  când freza se schimbă (copia cu originea ei, v27), 5 salvarea în cont și planul (cere un plan activ; altfel doar citire),
  6 ordinea feliilor (browserul, alegerea în proiect, apoi contul).
- **23.11, seara: ADR 0300 acceptat**, cu toate recomandările („Da, 1a–6a”). Pornită felia 16.A↑a.
- **23.11, 22:20: 16.A↑a gata pe ramură** (`1e330fd2` fereastra, plus probele și documentele): biblioteca în browser
  (IndexedDB `cncvs2-freze`), fereastra „Frezele mele” din meniul contului și din paletă, frezele de pornire, fișierul JSON /
  CSV, manualul. Unitare 23 noi, e2e 9 noi; suita unitară 9 907 / 9 919; otrăvuri 46 / 46. Pornirea +0,2 kB (legătura),
  totalul +9,0 kB (779,9 / 800).
- **23.11, 23:10: `main` adus de două ori** (`f73f3f37`: 3.Xh, 12.1↑e-3, 12.1↑e-4; `ebfb1f82`: A.8a, A.8b, 25.9↑).
  Completul de pe `d4dce8df` căzuse la rândurile meniului contului din proba tichetelor de pe emulatoare (reparat în
  `218eed21`). Pe ramura cu `ebfb1f82`: pornirea 109,4 kB (cu ușa 113,9, cu Atelierul 114,2 / 115), **totalul 793,6 /
  800 kB: mai rămân 6,4 kB** (felia singură, tot +9,0).
- **23.11, 22:55: plafonul total 900 kB** (ADR 0301, „ok, ridica plafonul total la 900 kB”), pe ramură peste `2c3fd99b`;
  16.A↑a o unește sesiunea principală, în lotul ei (`unire-2311k`), iar ADR 0301 după el. Pornirea rămâne 115 kB: cu
  Atelierul, 114,2 / 115, deci 16.A↑b nu trebuie să pună nimic înaintea primei randări.
- **24.11, noaptea: 16.A↑a și ADR 0301 unite în `main`** (`b1797933`, a noua unire din cloud, de sesiunea principală, în
  lotul `unire-2311k`; PR-ul #12 închis ca unit). Completul liniei, verde pe `218eed21` și pe `2c3fd99b`. Ramura adusă la
  `main`; următoarea felie, 16.A↑b (alegerea în proiect, documentul v27), la cuvântul owner-ului.
- **24.11, dimineața: 16.A↑b-1 gata pe ramură** (la „continua” al owner-ului; `7fb16ec3` documentul v27, `f999c180`
  corpusul de aur, `c5be2f07` programul, plus documentele). Felia 16.A↑b s-a împărțit: **b-1** documentul v27 (`biblioteca`,
  `regim`, `tais` pe orice freză) și valorile frezei în program (turația, avansul, plonjarea, refuzul peste tăiș, turațiile pe
  același T), fără interfață; **b-2** lista „Freza” pe rândurile exportului și în Tăierea (după fereastra exportului refăcută,
  ADR 0290, dacă e unită); **b-3** nota schimbării din bibliotecă. Unitare noi 31; otrăvuri 34 / 34. Pornirea 109,5 kB (cu
  ușa 114,0, cu Atelierul 114,3 / 115: mai rămân 0,7 kB), totalul 800,5 / 900. **De acum, un câmp nou al documentului ia
  v28.**
- **24.11, 11:29: 16.A↑b-1 unită în `main`** (`112c32f6` în `32b33a42`, a paisprezecea unire din cloud, de sesiunea
  principală, în lot cu 3.Ts și A.11b–A.11e; vârful `main` `356db9bd`). Completul liniei, verde pe `112c32f6`; porțile
  lotului, verzi pe `32b33a42` (unit 10 111 / 0, e2e 655 / 655, funcțiile 126 / 126, paginile 53 / 53). Ramura adusă la
  `356db9bd` (`d751782a`; DEVLOG-ul luat din `main`, unde intrarea feliei era deja). PR-ul #16 rămâne deschis, pentru
  feliile următoare. **Pornirea, pe `main`: 114,7 / 115 kB cu ușa și cu Atelierul (mai sunt 0,3 kB):** lista „Freza” stă
  doar în bucățile la cerere (fereastra exportului, panoul Tăierea); dacă atinge pornirea, stop și cifra, la owner.
  Controalele cu nume cer `node scripts/catalog-controale.ts --scrie`. Întrebarea la owner: 16.A↑b-2 pe fereastra
  exportului de azi, sau întâi 16.A↑c (contul) cât PR-ul #11 (fereastra refăcută) așteaptă unirea.
- **24.11, 09:30–10:30: 16.A↑c gata pe ramură** (la „b, pornește 16.A↑c” al owner-ului; `95e1fe1a` serverul, `a4032473`
  clientul, `2c54281a` proba cap-coadă, `623d4d01` probele întărite și otrăvurile, plus documentele). Callable-ul `freze`,
  capabilitatea `cloud`, biblioteca contului în browser (`cont:<uid>`), îmbinarea pe câmpuri, conflictul, aducerea din
  browser la prima logare. Otrăvuri 47 / 47. Totalul 806,1 → 810,5 / 900, pornirea neschimbată, contul 30,3 / 32. **La
  publicare merge și serverul** (funcția `freze`, indexurile); sincronizarea se încearcă pe adresa principală de test.
  PR-ul #16 închis de sesiunea principală; 16.A↑c e PR-ul #20. Ramura adusă la `e3a9e512` (A.7; vârful `8552db16`).
- **24.11, ~12:55: forma bilei, stabilită cu linia reliefului** (18.1↑, `wip/18.1-relief`, ADR 0310 §13, `4f37762d`; owner-ul
  a răspuns „a” la întrebarea 3 din ADR 0310: bila vine cu relieful, în felia finisării, 18.1↑c): `scula.forma = { tip: 'bila' }`, fără câmpuri, ca IR-ul; lipsa
  formei rămâne plata. Toroidala (16.A↑e, la noi): `{ tip: 'toroidala', raza }`, 0 < raza < Ø / 2 strict; raza = Ø / 2 se
  scrie doar ca bilă (o singură scriere pe freză). Ce formă primește fiecare operație stă într-o singură funcție,
  `motivFormaPeOperatie(tip, latura, forma)` în `src/model/formaFrezei.ts`, scrisă de cine ajunge întâi în `main` (16.A↑b-2
  o citește pentru lista „Freza”; 16.A↑e doar lărgește tabelul). „Bilă” în bibliotecă imediat după relief, fără să aștepte
  16.A↑e. **Schema** (sesiunea principală, 13:08): cotele au rămas fără schemă nouă (ADR 0330, 1a), deci **v28 e al
  reliefului** (forma `relief` și bila, în 18.1↑c); următorul liber e v29. 16.A↑e și 16.A↑f cer fiecare numărul lor, de la
  sesiunea principală, când ajung la migrare. Pe 24.11, 13:13: linia reliefului are deja `motivFormaPeOperatie` pe ramura ei
  (doar V-ul); 16.A↑b-2 a scris-o în `src/model/formaFrezei.ts`, cu aceeași semnătură: cine unește a doua ia versiunea din
  `main` și își adaugă rândul.
- **24.11, 11:20–11:55: 16.A↑b-2 gata pe ramură** (la „continua cu 16.A↑b-2” al owner-ului): freza din bibliotecă în secțiunea
  Tăierea (`f02eb0e4` modelul, `7771b346` panoul, `f0895a1b` otrăvurile, `aa1b418d` proba R02). Fereastra exportului refăcută
  (PR-ul #11) nu e unită, deci **feliile s-au renumerotat:** b-2 = Tăierea (acum), **b-3 = rândurile exportului** (lista
  „Freza” pe freza operației, pe fundul plat, pe frezele de rest, ale dopului și ale benzii; pe fereastra refăcută, după
  unirea ei), **b-4 = nota „s-a schimbat în bibliotecă”** (fostă b-3). Generatorul roadmap-ului nu primește un id ca
  „16.A↑b-2a” (`RE_ID` din `scripts/documentatie.ts`: după `-N` nu vine literă). Identitatea frezei montate ține acum și
  turația (`aceeasiFreza`, și la roluri). Biblioteca (`frezeMele.ts`) stă acum într-o bucată comună panoului și ferestrei.
  Otrăvuri 22 / 22. Totalul 810,5 → 812,2 / 900, pornirea neschimbată (cu Atelierul 114,8 / 120). Nimic pe server.
- **24.11, 12:20–13:10: 16.A↑a-2 gata pe ramură** (la „sa ai in vedere ca biblioteca de freze trebuie sa fie populata cu freze
  default standard”): setul de pornire cu id-uri fixe (`ID_PORNIRE`), pus singur o dată în biblioteca fără cont (fereastra
  sau panoul) și în cont la prima sincronizare a unui cont care n-a avut niciodată freze; steagul `standard` în înregistrare
  (șterse, nu revin); întrebarea „Adaugi … din acest browser” nu mai numără frezele standard; în Atelier, rândul „Freza” nu
  apare (Tăierea n-are liste acolo). Otrăvuri 15 / 16 (E05, echivalentă). **Capcană:** cu setul pus de la prima pornire, orice
  probă e2e care deschide Tăierea vede acum rândul „Freza” (o probă care cere o bibliotecă goală folosește `bibliotecaGoala`
  din `test/e2e/ajutor-freze.ts`). PR-ul #22 are acum 16.A↑b-2 și 16.A↑a-2.
- **24.11, ~12:45: ADR 0302 propus, apoi acceptat** („Da, 1a–5a”), la cererea owner-ului cu fișierul ArtCAM `FREZE.tdb`
  („vreau ca frezele să fie o listă ca în ArtCAM … și doar dacă vrea userul … să comute pe configuratorul actual”). Fișierul
  e baza de scule ArtCAM, binară, nedocumentată, cu conținutul ArtCAM și al producătorilor: nu se citește și nu se copiază
  (`CLAUDE.md`); din el s-au luat doar felurile și ideea grupurilor. Feliile, despărțite la acceptare: **h-1** fereastra ca
  listă (fișa doar de citit, configuratorul la „Editează” / „Freză nouă”, comutatorul), **h-2** grupurile omului (`grup`),
  **h-3** catalogul propriu, **h-4** felurile noi „în curând”. Pornită 16.A↑h-1.
- **24.11, 12:57–13:20: 16.A↑h-1 gata pe ramură** (`d535f1cd`, `0acfc75b`, documentele): fereastra pornește ca listă, cu fișa
  frezei doar de citit (`data-freze="fisa"`, valorile cu `data-freze-valoare`), editorul la „Editează” / „Freză nouă” și
  comutatorul „Listă / Configurator” (`cncvs2.freze.vedere`). **Capcană:** o probă e2e care schimbă o freză trece acum prin
  fișă („Editează”), iar după „Salvează” editorul se închide (în „Listă”); valorile se citesc din fișă. Otrăvuri 16 / 16.
  `main` adus (`8cb76d64`). Urmează 16.A↑h-2 (grupurile).
- **24.11, 13:22–13:45: 16.A↑h-2 gata pe ramură** (`6cfa2231`, `04c02209`, `60e7f68e`, documentele): grupurile omului
  (`grup` pe freză, în fișier și în cont, fără schemă nouă), lista pe grupuri, „Grupul” din fișă, „✎” pe titlu, câmpul din
  editor. **Capcană:** un control care dispare după acțiune (câmpul redenumirii) lasă focusul în afara ferestrei, iar
  Escape (ascultat pe fereastră) nu mai ajunge; focusul se mută explicit (`deFocus`). Otrăvuri 23 / 24. PR-ul #22:
  `d0fa2dde` e în lotul 19 al sesiunii principale. Urmează 16.A↑h-3 (catalogul).
- **24.11, 14:42–15:05: 16.A↑h-3 gata pe ramură** (`ad5f11ab`, `c8ef39f1`, `32f494cd`, documentele): catalogul propriu (69 de
  freze, valorile de pornire, țolii), „Pune în frezele mele”. **Capcană:** depozitul (`frezeMele.ts`) e comun ferestrei și
  panoului Tăierea, deci ce importă el ajunge și în bucata panoului: punerea din catalog stă în `dinCatalog.ts`, fără datele
  catalogului. Otrăvuri 23 / 23. 16.A↑h-1 și h-2: în lotul 21 al sesiunii principale (`db43ed08`). Urmează 16.A↑h-4 (felurile
  noi „în curând”).
- **24.11, 15:08–15:55: 16.A↑h-4 gata pe ramură** (`64bc5769`, documentele): bila, toroidala, conica cu vârf rotund și
  burghiul în bibliotecă și în catalog (119), cu `raza`, capătul și silueta, „în curând în proiect”; Tăierea și copia pentru
  document doar pentru `FELURI_CU_CAM`. Serverul nu se schimbă: un client vechi ține felul necunoscut neatins. Profilurile
  parametrice au ieșit în 16.A↑h-5. **Capcană:** un arc desenat din puncte, cu capătul scris exact, poate trece de probe care
  verifică doar „pe cerc”; proba pașilor egali îl prinde. Otrăvuri 23 / 24.
- **24.11, 16:32–17:00: 16.A↑h-5 gata pe ramură** (`5018701c`, documentele): rotunjirea, ogee-ul, ogee-ul roman (`treapta`),
  panoul ridicat (fundul plat, teșitura față de fața plăcii, scobitura opțională); canelura e o bilă; catalogul 149. Geometria
  profilurilor e a noastră, din câțiva parametri: în 16.A↑f devine generatorul siluetei desenate. **Capcană:** la trecerea pe
  un profil, diametrul nu se suprascrie decât dacă cel scris nu cuprinde profilul (altfel omul își pierde diametrul). Otrăvuri
  29 / 29. Urmează, la cuvântul owner-ului: 16.A↑b-3 (după #11), b-4, d, e, f, g.
- **24.11, 17:05–17:55: 16.A↑b-3 gata pe `wip/16.A-freze-b3`** (`5b875a26`, `ef13a790`, documentele), la „Pe #11, acum”:
  ramura nouă are fereastra exportului refăcută (#11) adusă; lista „Din frezele mele” în grupul Freza al fișei, originea pe rând,
  scrisă de Exportă. **Capcane:** `src/ui` nu importă modelul, deci frezele potrivite le dă aplicația (`ExportConectat`), ca
  funcție a felului și laturii rândului; un câmp nou al fișei își cere grupul în `exportGrupuri.ts` (altfel cade
  `export.grupuri.test.ts`). Otrăvuri 16 / 16. Ramura se unește doar după #11 (sau odată cu ea). Urmează 16.A↑b-5 (fundul
  plat, frezele de rest, dopul, banda).
- **24.11, seara: 16.A↑h-5 și 16.A↑b-3 unite în `main`** (lotul 26, `52a0aaa1`; PR-urile #22 și #26 închise ca unite).
- **25.11, 09:35–: 16.A↑b-5 pe `wip/16.A-freze`** (adusă la `main` `f2678300`, cu relieful v28), la cuvântul owner-ului
  transmis de sesiunea principală („vreau sa pornesti si celelalte sub-sesiuni”): listele „Din frezele mele” pe frezele în
  plus ale rândului (fundul plat, frezele de rest, dopul drept, decuparea benzii), doar cu frezele plate (la o freză de rest,
  doar cele mai mici decât cea dinainte); originea pe fiecare, scrisă de Exportă cu regula frezei operației (`cuOrigine`);
  T-ul printre toate frezele ferestrei, fără cea înlocuită (`frezeRanduri`). **Capcane:** proba grupurilor citește doar
  `data-camp="…"` scris în sursă, deci o componentă care primește numele câmpului îl ia ca `data-camp="…"` (ca `Cartonase`),
  nu ca alt nume de proprietate; legarea rândurilor e doar între operațiile aceleiași piese (proba ei pornește din Scade,
  ca proba ordinii de mână). Tot aici, tabelul frezelor de rest (constatarea 9 a auditului exportului, dată liniei).
  Mărimea: pornirea neschimbată, totalul +1,0 kB (882,0 / 1 000). Urmează 16.A↑b-4 (nota „s-a schimbat în bibliotecă”).
- **25.11, 11:05–11:40: 16.A↑b-4 pe `wip/16.A-freze-b4`** (din vârful lui b-5, `b7660e94`, ca `wip/16.A-freze` să rămână neschimbată
  până la unire), la „continua cu 16.A↑b-4” al owner-ului: nota pe fiecare freză a rândului (schimbată în bibliotecă, cu „Ia
  valorile noi” pe rând și „Pe toate (N)”; ștearsă; recunoașterea celei scrise de mână ca „Scrisă de mână (ca „…”)”).
  „Pune-o înapoi în bibliotecă” a ieșit în 16.A↑b-6 (scrierea în bibliotecă din fereastra exportului, cu contul). **Capcane:**
  Edge scrie 1400 ca „1.400” în română (gruparea de la patru cifre); o probă care șterge o freză în „Frezele mele” așteaptă
  întâi să dispară din listă (ștergerea e asincronă: un Escape grăbit închidea doar întrebarea, nu fereastra; era o greșeală a ferestrei, reparată în
  16.A↑b-7).
- **25.11, 14:16–14:40: 16.A↑b-6 pe `wip/16.A-freze-b6`** (din vârful lui b-4, `48f27fcf`), la „ok, porneste 10.4↑c-2 si
  16.A↑b-6” al owner-ului, transmis de sesiunea principală: „Pune-o înapoi în bibliotecă” pe nota unei freze șterse, din copia
  de pe rând, cu id-ul ei de dinainte (în cont reînvie peste semnul ștergerii: nimic nou pe server) și un nume liber.
  **Capcane:** fișa „Frezele mele” scrie numerele fără gruparea miilor („18000 rot/min”), nu ca fereastra exportului; un
  `pkill -f 'vite preview'` dat cât rulează suita emulatoarelor îi oprește și serverul ei (probele paginilor cad cu
  `ERR_CONNECTION_REFUSED`, fără vină în cod); otrăvurile de pe emulatoare stau într-o listă a lor (`16.A-b6-emu.py`).
- **25.11, 18:44–: 16.A↑b-7 pe `wip/16.A-freze-b7`** (din `origin/unire-2511w`, cu b-6 și 10.4↑c-2), la cererea sesiunii
  principale: probele b-4 și b-6 cădeau din când în când pe Escape-ul lui `inBiblioteca` (linia exportului: 4 din 50; aici 2 din
  50). Cauza era în fereastră, nu în probă: Escape se asculta doar pe ea, iar butonul apăsat pleacă sau se oprește sub focus,
  deci tasta cădea pe `body`; o stare rămasă în urmă (întrebarea unei freze deja șterse) o oprea și cu focusul înăuntru. Acum
  Escape stă pe `document`, pe urcare, și închide stratul care se vede. `inBiblioteca` n-a fost atins. **Capcane:** o cursă de
  1–2 ms nu se prinde cu `--repeat-each`, ci cu un observator al mutațiilor care apasă tasta exact în clipa plecării
  (`escapeLaPlecare`, în `freze.spec.ts`); Chrome ia focusul de pe un buton oprit abia la desenarea următoare (o probă așteaptă
  `:focus` gol). Același tipar (Escape doar pe `.dialog`) îl au și Așază, Setări, Raportul foilor, Lucrarea primită, Aspectul și
  ferestrele extensiilor: spus sesiunii principale.
- **26.11, 20:16–: 16.A↑e-1 pe `wip/16.A-freze-e`** (din `main` `d1ab8ba5`), la cuvântul owner-ului transmis de sesiunea
  principală („Zi-le ca pot continua cu ce urmeaza la fiecare”; 16.A↑d cere placa 4 tăiată). ADR 0303 propus (bila și
  toroidala în proiect, sub-feliile e-1 … e-5, cinci întrebări). e-1: documentul v31 (`{ tip: 'toroidala', raza }`, v31 ținut
  de sesiunea principală pentru linie), IR-ul, nucleul simulării (felul 3; linia înclinată prin înjumătățirea derivatei) și
  oracolul cu h pe hârtie; lucrarea refuză toroidala pe orice operație, cu motiv; fereastra exportului nu-i face rând.
  **Capcane:** pe o mutare înclinată, minimul cu toroidala nu are formă închisă (rădăcina unei ecuații de gradul patru), deci
  înjumătățirea derivatei, cu un număr fix de pași (doar + − × ÷ √: aceeași amprentă în Node și în browser); proba nucleului
  față de oracol are martorul unei bile de același diametru, care trebuie să cadă; o freză pe care copia ferestrei exportului
  n-o poartă (bila, toroidala, o formă necunoscută) n-are rând, altfel Exportă scrie o plată în locul ei
  (`operatieCuRand`); la `ISTORIE`, v30 primește părintele commit-ului care urcă schema (aceiași octeți ca vechiul a3f8f8f).
- **27.11, 00:15–: 16.A↑e-2 pe `wip/16.A-freze-e`**, peste `7c3f166b` (e-1 raportată gata de unit, cu `main` `0df06eca`
  adus și completul verde). Elicea cu bila și cu toroidala în nucleu (`eliceaRotunda`): urcarea citită de la capăt, doar
  ultimele 2π, pe fiecare bucată a cercului minimul în distanța d (pragul G = |m| prin înjumătățire, maximul lui G prin
  secțiunea de aur). **Capcane:** cu raza elicei sub raza sculei (miezul), scula atinge celula de pe tot cercul, iar cel mai
  jos punct poate fi la capătul turei, departe de trecere: g(ψ) e convexă, apoi concavă, deci înjumătățirea singură greșește;
  pe toroidală structura e doar sondată, deci proba are 300 de elice la întâmplare față de o căutare densă, nu doar oracolul;
  câmpul ține Float32, deci o comparație cu o valoare exactă cere un ulp de toleranță; oracolul simulării eșantiona deja
  orice arc cu Z liniar în unghi, deci e-2 n-a avut nimic de schimbat acolo.
- **27.11, 02:20–: 16.A↑e-3 pe `wip/16.A-freze-e`**, peste `e5bdde83`. Felia e-3 de la propunere s-a împărțit: e-3 e CAM-ul
  canelurii (profilul pe linie primește bila și toroidala; drumul frezei plate de același Ø; `sculaIR` cu forma; raportul
  foilor o numește), e-4 e intrarea în proiect (biblioteca, Tăierea, rândurile exportului); buzunarul și profilul pe o parte
  s-au renumerotat e-5 și e-6. **Capcane:** id-urile feliilor primesc după cratimă doar cifre (`RE_ID`), deci „e-3a” oprește
  build-ul documentației; bila e între felurile cu CAM (de la relief), deci o regulă de formă lărgită o arată imediat în lista
  „Freza” din Tăierea și pe rândurile exportului: acolo intră și `formaPeRand` (copia rândului poartă doar plata și V-ul);
  `frezePeRanduri` judecă felul înaintea copiei (`sculaDinFreza` aruncă pe un fel fără CAM); lucrarea împarte adâncimea în
  treceri egale, nu în pași de mărimea pasului.
- **27.11, 03:55–: 16.A↑e-4 pe `wip/16.A-freze-e`**, peste `db066160` (e-3 unită). Bila și toroidala în proiect: copia rândului
  ferestrei exportului (`FormaRand` cu trei feluri, `razaColt` pe rând), identitatea pentru T cu felul și raza, nota și
  recunoașterea pe forma întreagă, Exportă cu numele după formă, lista formei doar pe linie, câmpul razei, desenul; toroidala
  cu CAM în bibliotecă. **Capcane:** fereastra citește freza din document în trei locuri din `ExportConectat` (`sculaRand`,
  `valori.scula`, `oferita`): o formă scăpată acolo ajunge plată pe rând, iar Exportă o scrie plată; `Rand` are un câmp nou, deci
  fiecare probă care construiește un rând întreg îl cere (`razaColt`); un câmp nou al ferestrei intră în `GRUP_CAMP`, în proba
  privirii și, dacă e o greșeală, în motivul de sus (`motiv.scula-invalida`) și în greșeala pe câmp; paza compilatorului din
  `exportFreze.bila.test.ts` a căzut exact cum spunea, deci s-a înlocuit cu proba felului readus.
- **27.11, 05:30–: 16.A↑e-5 pe `wip/16.A-freze-e`**, peste `72263843` (e-4 unită). Buzunarul cu bila și cu toroidala: drumul
  frezei plate de același Ø, creasta pe fund în fereastră (`creastaBuzunar`), refuzurile cu freze de rest și cu incrustație cu
  pereți drepți, oracolul buzunarului cu judecata a 7-a (fundul). **Capcane:**
  - formula din ADR (h(s / 2)) e doar creasta dintre două inele: pe colțurile inelelor și pe mijloc, un punct poate sta la
    aproape s de drum, deci fundul ajunge până la h(s). Măsurat pe dreptunghiul 100 × 60 cu bila Ø6, s = 2,4: 0,32 mm, față de
    0,25 între inele;
  - o judecată a oracolului care măsoară doar punctele deja „la cel mult s” nu poate cădea niciodată: distanța se caută până la
    R, iar perechea care pică e același program față de un pas lateral mai mic;
  - interfața nu importă modelul, deci regula formei rotunde stă de două ori (`motivFormaPeOperatie`, `rotundaPermisa`), cu o
    probă care le compară; creasta vine pe rândul „pe hârtie” (`hartieRand`), nu din formule în fișă.
- **27.11, 06:30–: 16.A↑e-6 pe `wip/16.A-freze-e`**, peste e-5. Profilul pe o parte cu bila și cu toroidala, cu adâncimea
  cel puțin raza colțului (2a): drumul frezei plate, peretele pe hârtie (`peretePeOParte`), refuzul `rotunda-adancime`, nota
  peretelui în fereastră. **Capcane:**
  - regula pe o parte cere adâncimea operației și diametrul frezei (la bilă, ρ = Ø / 2): `motivFormaPeOperatie` le primește
    în `o` și ca al cincilea argument; fără ele, refuză (o pază: un apelant nou care uită adâncimea nu lasă bila să treacă);
  - în Tăierea, diametrul e al frezei din bibliotecă, nu al frezei de acum a operației (`frezePotrivite`);
  - lista „Din frezele mele” a rândului din fereastră nu cere adâncimea (ca frezele de rest ale buzunarului): greșeala o spune
    rândul, iar lista nu se schimbă la fiecare tastă;
  - urechile se socotesc de la fundul plăcii: o probă cu urechi pe o parte taie cât foaia, altfel lucrarea le refuză.
- **27.11, 08:30–: 16.A↑f-1 pe `wip/16.A-freze-e`**, peste e-6. ADR 0304 propus (profilul desenat), cu cinci întrebări,
  mers cu recomandările. Forma `profil` în IR, în nucleu (felul 4, linia frântă) și în documentul v32 (numărul dat de
  sesiunea principală); lucrarea o refuză peste tot, cu motiv. **Capcane:**
  - **un v nou mută lanțurile din ajutoarele probelor** (`test/unit/ajutor-document-oracol.ts`: `PE_Vn`, uniunile,
    `taieturileOracolului`), nu doar probele `document.v*`: fără ele, sute de probe pică la „versiune necunoscută”;
  - **cazurile de refuz au prefixe unice în tot fișierul** (`document.cazuri.ts`): „RP” era deja al lui v24, deci v32 are
    „RD”;
  - **corpusul de aur cere întâi commit-ul codului:** rândul din `ISTORIE` ține hash-ul lui, apoi `--istorie` și ieșirile;
  - **oracolul simulării e scump:** proba nucleului pe celule de 0,05 mm, cu oracolul judecat de două ori pe caz, ținea 391 s;
    pe 0,1 mm, cu judecata refolosită, 35 s. O probă nouă pe oracol se socotește întâi;
  - un h negativ la ușă e refuzat oricum de „primul punct (0, 0) și h nedescrescător”: marginea de jos a lui h nu se poate
    otrăvi (F15, echivalentă).
- **27.11, 09:40–: 16.A↑f-2 pe `wip/16.A-freze-e`**, peste f-1. Canelura cu profilul desenat: regula (doar pe linie, ca freză a
  operației), silueta în IR, identitatea pe T (cheia ține toate punctele), raportul foilor. Sub-feliile de după, renumerotate:
  f-3 intrarea în proiect, f-4 marginea profilată, f-5 editorul. **Capcane:**
  - fundul canelurii simulate e la −d + h(0,005), nu la −d: celula cea mai apropiată de linie e la 0,005 mm, iar o siluetă
    care urcă de la axă (S-ul) e acolo deja cu 0,001 mm mai sus;
  - listele de otrăvuri mai vechi rămân legate de commit-ul lor (ancorele lui e-3, e-5 și f-1 s-au mutat cu feliile de după):
    `verifica` le arată VOID, fără să fie o greșeală.
- **27.11, 11:10–: 16.A↑f-3 pe `wip/16.A-freze-e`**, din `main` cu f-1 și f-2 unite (`8906dedf`, PR-ul #74 unit). Profilurile
  parametrice în proiect: punctele (`puncteProfil`), CAM-ul în bibliotecă, Tăierea, rândul ferestrei cu silueta doar de citit,
  identitatea pe T, nota bibliotecii, ce scrie Exportă. **Capcane:**
  - **`freza.ts` și `profilFreza.ts` nu se pot importa una pe alta** (regula `fara-cicluri`, și cu importuri doar de tipuri):
    `inaltimeCon` și silueta stau în `profilFreza.ts`, cu tipul `CampuriProfil`, iar `freza.ts` le reexportă;
  - **cu forma aleasă, oracolul simulării în e2e e scump** (cost ≈ celule × mutări × puncte): cu 2 001 de puncte pe o grilă de
    40 × 400, proba trecea de 30 s în procesul Playwright (pagina nu era blocată); cu 200 de pași și o fâșie de 10 × 400, 4 s;
  - un profil nu se pune înapoi în bibliotecă din copia de pe rând (copia ține punctele, nu felul parametric): `copieDeReadus`
    întoarce null, până la editorul siluetei desenate (f-5).
- **27.11, 11:45–: 16.A↑f-4 pe `wip/16.A-freze-e`**, din vârful ramurii (cu f-3 raportată, `0a1fd1a4`; sesiunea principală unește
  commit-ul acela, nu vârful, iar f-4 se raportează cu `main` adus întâi). Marginea profilată: centrul la r(0) de desen,
  adâncimea cel mult h_max, nota retragerii muchiei. **Capcane:**
  - **raza drumului nu mai e mereu Ø / 2:** pe o parte, cu profilul, e r(0) (`razaTraseu` în `src/cam/job.ts`), și pentru
    profilul tăieturii, și pentru verificarea invariantei 2; o rază mai mică în verificare doar o slăbește (otrava aceea scapă),
    iar raza frezei întregi refuză pe nedrept marginea;
  - **urechile, degajările și intrările** se calculează cu raza frezei (din `scula.diametru`), nu cu fundul siluetei: pe o
    margine profilată se refuză, până la o sub-felie a lor;
  - **regula ferestrei citește acum adâncimea și opțiunile rândului** (`motivProfilRand`): o probă care cerea „profilul doar
    pe linie” (`frezeTaiere.spec.ts`) numără acum și rotunjirile oferite pe exterior (10 din 11 la 3 mm, toate la 1 mm);
  - un `vite preview` rămas dintr-o rulare oprită a otrăvurilor ține portul 4173: otrăvurile e2e ies NEVALIDE până e oprit.
- **Feliile**, în ordine: 16.A↑a (biblioteca în browser, fereastra, fișierul), apoi b (alegerea în proiect, v27), c
  (contul), d (calibrarea), e (bila și toroidala), f (profilul desenat), g (valorile pe material).

## Ce am găsit în cod (23.11)

- **Copia frezei** stă pe fiecare operație (`scula: { numar, nume, diametru, forma? }`, `SchemaScula`), și la fundul plat,
  la frezele de rest, la dop și la bandă: o singură schemă le acoperă pe toate. Tabelul `scule[]` din `PLAN.md` §3.2 nu există.
- **Valorile de lucru erau fixe:** `REGIM_IMPLICIT` (`src/cam/job.ts`: 18 000 rot/min, 1 000 și 300 mm/min, Z sigur 5),
  pentru orice freză; fereastra exportului îl spune într-o notă (`export.regim`). Din 16.A↑b-1, `regimFrezei`
  (`src/cam/regimFreza.ts`) ia valorile frezei, iar fără ele întoarce chiar regimul lucrării (programele de azi, octet cu
  octet). Nota din fereastră rămâne de schimbat în 16.A↑b-2, odată cu alegerea frezei.
- **Formele:** CAM-ul, plata și V-ul (cu vârf); IR-ul și nucleul simulării, și bila (elicea cu bila, încă refuzată); oracolul
  simulării, și profilul ca puncte (r, h). Toroidala nu e nicăieri. (Din 16.A↑e-1, toroidala e în document, în IR și în
  simulare; din 16.A↑e-2, elicea cu bila și cu toroidala se simulează.)
- **Contul:** nicio dată a omului nu stă încă pe server; biblioteca ar fi prima. Callable-urile cer App Check, deci
  sincronizarea se încearcă doar pe adresa principală de test, după unire și publicarea serverului.
- **Mărimea:** rândul din meniul contului stă în bucata editării (`Editare.tsx` importă `meniuCont.ts`), nu în pornire;
  textele, ca date (ADR 0086). Bucata contului e la 29,6 / 32 kB: sincronizarea trebuie să rămână mică (~2 kB).

## Capcane

- **Un rol nou în `ROLURI` schimbă cinci liste ale probelor e2e** (16.B↑e-5 a căzut în complet așa): `rol.spec.ts` (două),
  `incrustatie.spec.ts`, `incrustatieDreapta.spec.ts` și `atelier.taiere.spec.ts` (butoanele, cu majusculă). Se rulează toate
  cinci înaintea raportului, nu doar proba rolului.
- **O otravă care scapă pe un caz simetric e doar a cazului** (16.B↑c, J03: cu Direcția inversă, un interval în mijlocul căii se oglindește în el însuși; prinsă pe o cale nesimetrică). La fel, un interval care trece peste primul vârf iese întreg din mers, deci unirea peste capăt se probează pe două intervale care se ating acolo (L07).
- **Un mod nou al pânzei pornit din fereastra exportului intră în `modDinExport` (`src/app/App.tsx`)**: el ascunde fereastra (cu ce era scris în ea), oprește editorul, comenzile foii și bara selecției, ca la urechi. Ce scrie modul la „Gata” se calculează în modul adus la cerere (16.B↑c-2: `operatiiCuInversate`), nu în aplicație: acolo ar intra în pornire.
- **Un pas al drumului se probează unde schimbă tăietura, nu unde e doar un nod în plus** (T06: nodul dintre două intervale apropiate contează doar când rampele lor se întâlnesc sub prima trecere).
- **Proba de server a frezelor rulează doar cu emulatorul Firestore:** `firebase emulators:exec --only firestore --project
  demo-cncvs2 "node --test functions/test/freze.emulator.test.ts"`. Un emulator rămas pornit (după un `| head` care a
  tăiat ieșirea) ține portul 8085: `pkill -f cloud-firestore-emulator`. O eroare `internal` a callable-ului pe emulator se
  citește din `errorLogs` (jurnalul serverului), cu o sondă mică.
- **Un `set` fără `merge` nu primește `FieldValue.delete()`:** documentul se scrie întreg, deci câmpul lipsă pleacă singur.

- **Edge-ul din container pornește în engleză** (`navigator.languages` e `en-US`): fiecare spec își pune româna cu
  `test.use({ locale: 'ro-RO' })`, altfel textele românești nu se găsesc.
- **Un `import` din `src/io/csv.ts` scoate o bucată comună** (`csv-*.js`, 0,65 kB, împărțită cu fereastra «Din CSV…»): numele
  ei intră în harta importurilor din pornire. Măsurat: pornirea +0,2 kB cu toată legătura ferestrei.
- **Rândurile meniului contului se numără și pe emulatoare** (`test/e2e-emulator/tichete.emulator.spec.ts`, cu contul
  deschis): un rând nou intră și acolo, nu doar în `cont.spec.ts`. Completul de pe `d4dce8df` a căzut aici.
- **Otrăvurile e2e care scot un `if` dintr-un `if … else if` lasă codul fără sintaxă** (build eșuat, NEVALIDĂ): se
  schimbă condiția, nu se scoate rândul.

- **Intervalul ADR se verifică pe toate ramurile, nu doar în `main`.** Brief-ul a dat întâi 0290–0299, luate cu o oră înainte
  de linia exportului (`wip/28.8-export`, ADR 0290 propus pe ramura ei); `main` a corectat la 0300–0309. Înaintea unui ADR
  nou: `git fetch origin`, apoi `git ls-tree --name-only origin/<ramura> docs/adr/` pe fiecare `origin/wip/*`.
- **Fereastra exportului se desenează din nou pe altă linie** (ADR 0290, `wip/28.8-export`): felia 16.A↑b pune alegerea din
  bibliotecă în secțiunea „Freza” a fișei, dacă fereastra nouă e unită întâi; altfel pe rândul de azi.
- **Clona din container e superficială** (`git rev-parse --is-shallow-repository` dă `true`): `node scripts/corpus-documente.ts
  --istorie` cade la commit-urile vechi din `ISTORIE` („Not a valid object name”). Întâi `git fetch --unshallow origin`.
- **O versiune nouă a documentului mută probele versiunii curente** (lanțurile `PE_Vn ? ridicaPanaLaO(…, n)`, `migreazaVnVn+1O`,
  `SCHEMA_CURENTA_O`, „mai nouă” în cazurile v9 / v10, `schema: n }` în ieșirile migrate): pe 16.A↑b-1, după diff-ul lui
  `63a1eca0` (v26), cu un script pentru lanțuri; rămase, le găsește suita unitară. **Și o probă e2e ține versiunea:**
  `test/e2e/placute.spec.ts` (`expect(d1.schema).toBe(…)`); completul de pe `f5f1177b` a căzut doar acolo.
- **Mașina estimării (GRBL 1.1h din fabrică) are 500 mm/min pe axe:** un avans peste el nu scurtează timpul. O probă a
  estimării cu avansul frezei folosește un avans sub 500.
- **`node scripts/traduceri.ts --help` scrie fișierul** (nu cunoaște `--help`): adaugă textele noi cu `en` gol. Verificarea e
  `--verifica`.
- **`citesteNumar` citește semnul doar cu `semn = true`** (`src/ui/numar.ts`): fără el, „-1” e „nu e număr”. Un câmp cu semn
  (decalarea, parcarea) îl cere; proba îl prinde doar cu o valoare negativă (16.B↑a).
- **`operatieDinDialog` scrie `tip` la capătul operației**, pe orice fel: o probă „fără schimbare” compară cu `deepEqual` și
  ordinea cheilor fără `tip`, nu `JSON.stringify` (16.B↑a).
- **O limită „freza nu mai atinge piesa” pe o margine profilată depinde de adâncime** (r(d) − r(0)), nu doar de silueta
  întreagă (R − r(0)): la adâncimi mici, freza ajunge mai puțin departe de axă (16.B↑a, găsit de proba e2e).
- **`scripts/otravuri.py … lot START END` are capătul exclusiv:** `lot 0 17` rulează 0–16.
- **O probă „octet cu octet” pe o linie dreaptă nu deosebește două drumuri care acolo ies la fel** (16.B↑b, otrava B14: capetele
  drepte trecute prin drumul canelurii); se cere și pe un arc, cu freza în V, unde drumurile diferă.
- **Interfața nu importă `src/cam/`:** o regulă a lucrării pe care o vrea fereastra (`motivCanelura`) se reexportă prin
  `src/ui/actiuniExportTipuri.ts`, dintr-un modul mic, fără parcurgere (`caneluraAdancime.ts`); pe hârtie, prin
  `src/app/hartieExport.ts`.
- **Numele cazurilor pe hârtie ale oracolului documentului au prefixe deja folosite** (RF, RG în versiuni vechi): o versiune nouă
  își alege un prefix liber (v34: RK), altfel numărătoarea și căutarea după nume prind cazuri vechi.
- **Eticheta de sub un desen al ferestrei exportului încape în 260 de unități doar până pe la 45 de caractere** (cea aldină,
  mai puțin): mai lungă, iese din fișă pe telefon, în engleză, cu fontul de pe Linux. Doar `export.privire.spec.ts` din
  complet o prinde (16.B↑c a scăpat așa: „No crossings: the paths are cut over each other”). Un desen nou se probează și pe
  telefon, în engleză, înaintea raportului.

- **Otrăvurile rulează într-o clonă separată** (`git clone` în scratchpad, adusă la zi cu `git fetch -q /home/user/cvs2 HEAD &&
  git reset -q --hard FETCH_HEAD`), nu în paralel cu suita unitară întreagă (își fură procesorul și cad pe timp).
- **Un push doar cu documente pornește doar rapidul PR-ului**, nu și pe cel de push: o buclă care așteaptă rapidul de push nu se
  mai termină. Completul se pornește de mână: `gh api -X POST repos/AndreiBesliu/cvs2/actions/workflows/377395853/dispatches
  -f ref=<ramura>`; jurnalul unui job: `gh api repos/AndreiBesliu/cvs2/actions/jobs/<id>/logs`.
- **Jobul `oracol-export2d` poate cădea la `apt-get update`** (403 de la `packages.microsoft.com`): e al infrastructurii, nu al
  codului; trece la rularea următoare.
- **O probă a unui caz de margine trebuie să treacă prin ramura pe care o judecă:** zigzagul lui 21.C↑j-2 trecea întâi și pe
  codul greșit, fiindcă urechea nu se tăia deloc (`taie` fals, rezultatul `null`); s-a adăugat insula adâncă și cererea că
  urechea chiar e tăiată.
- **`distSegmente` și `distPunctSegment` (`reliefFinisare.ts`) rămân pe `Math.hypot`:** o trecere pe `Math.sqrt` schimbă
  ultimul bit, deci poate muta amprentele inelelor și ale plăcii 21; se face doar cu amprentele verificate înainte și după.

Legat: [sesiunea principală](principala.md), [lecțiile comune](lectii.md), [„Toate opțiunile”](lectii.md#feedback-toate-optiunile),
[„UI convențional”](lectii.md#feedback-ui-conventional).
