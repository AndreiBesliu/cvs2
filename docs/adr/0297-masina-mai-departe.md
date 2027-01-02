# ADR 0297: Mașina, mai departe: drumul cel mai scurt, cutia programului, proba în aer, schimbarea frezei, așteptarea axului

**Starea:** propus pe 26.12.2026 de linia exportului, după al doilea audit al ferestrei „Exportă”. Răspunde sugestiilor
S1–S5 din raportul auditului. Owner-ul le-a pornit pe 26.12 („S1 drumul cel mai scurt”, „S2 cutia și cursa”, „S3 proba în
aer”, „S4 + S5 freza și axul”), la întrebarea „Sugestiile care mișcă mașina (fiecare cu oracolul întâi, două recenzii și
proba ta în aer). Care le pornesc, după reparații?”.

Alegerile de mai jos sunt cu recomandarea aplicată; owner-ul le poate întoarce. E al optulea număr al intervalului
0290–0299, al liniei exportului. Feliile sunt 28.9↑s-1 … 28.9↑s-5, pe ramura `wip/28.9s-masina`. ADR-ul completează ADR
0083, 0084, 0133, 0291 și 0295. Schimbă un singur lucru, doar cu bifa lui S1 pornită: în ADR 0037 §8, ordinea dintr-o clasă
rămâne a instanțelor și a operațiilor, dar nodurile unei operații dintr-o instanță pot veni în orice ordine.

## Regulile comune

- **Fără schemă nouă.** Documentul nu se schimbă. Valorile noi sunt ale mașinii și ale omului de la ea, deci stau în „Mașina
  mea” (`cncvs2.masina`, ADR 0295), cu Setări › Mașina mea și contul. Un câmp lipsă dintr-un depozit vechi ia valoarea
  implicită.
- **Fără valori noi, programul de azi, octet cu octet.** Fiecare valoare nouă are o valoare implicită care scrie exact
  programul de dinainte: corpusul CAM, aurul plăcilor și al atelierelor rămân neatinse. Excepția e S1, pornit implicit în
  fereastră: el schimbă doar ordinea pieselor unei operații, iar proba arată că se schimbă doar rapidele și cu cât.
- **Ce mișcă mașina are oracolul sau proba pe hârtie înaintea codului,** poarta (`test/oracles/poarta.ts`) pe programele
  noi și proba owner-ului pe mașină, întâi în aer.

## S1. Piesele unei operații, pe drumul cel mai scurt (felia 28.9↑s-1)

### De ce

Azi piesele unei operații se taie în ordinea din desen (ADR 0025: instanțele în ordinea foii, nodurile în ordinea
operației). La un import, ordinea aceea e a fișierului, nu a mesei. Auditul a măsurat un SVG cu 20 de cercuri amestecate pe
o grilă de 5 × 4: rapidele pe X și Y însumează 2 043,6 mm, iar pe drumul cel mai scurt ar fi ~830–880 mm (−57 %). Pragul
o cere (rândul 45, „ordinea vectorilor dintr-o operație vine la cerere”).

### Ce face

- **Unde:** în fiecare rând al ferestrei exportului, adică în piesele unei operații dintr-o instanță. Ele au aceeași clasă
  (ADR 0037 §8) și aceeași freză (ADR 0084), deci reordonarea nu atinge clasele, schimbările de freză sau ordinea rândurilor,
  fie ea automată sau de mână (ADR 0133). Nici riscul ordinii (ADR 0291 §7, 28.9↑g) nu se schimbă: el e socotit pe rânduri.
- **Ce piese:**
  - se reordonează profilele (închise, sau deschise fără „Direcție: cel mai scurt drum”) și găurile care nu merg la bancă;
  - rămân cum sunt desenate:
    - buzunarul, V-carve-ul, teșirea și textura, care se sapă ca o regiune (ADR 0073, 0090, 0306, 0307);
    - operațiile cu încrucișări (ADR 0306 §2), unde planul ține de ordinea căilor;
    - despărțirile marcate (ADR 0037 §8): ultima eliberează piesele;
    - căile cu „Direcție: cel mai scurt drum” (ADR 0092 §4), care își aleg singure capătul după locul frezei.
- **Pe ce puncte:** pe cele adevărate ale fiecărei piese. Pornirea e prima rapidă în XY a traseului ei, unde coboară freza.
  Capătul e ultima poziție a traseului, de unde pleacă freza. Lucrarea (`src/cam/job.ts`) le știe după ce face traseul piesei.
  Traseele unui rând se fac ca azi, în ordinea desenului, și se țin deoparte; la capătul rândului se ordonează și se scriu.
- **Cum:**
  - de unde a rămas freza (capătul rândului dinainte), întâi cel mai apropiat următor; la începutul programului, prima piesă
    a rândului rămâne prima;
  - apoi o îmbunătățire: 2-opt cât toate piesele rândului încep unde se termină (bucle închise, găuri), altfel mutarea câte
    unei piese în alt loc (Or-opt), fiindcă o cale deschisă nu se poate întoarce;
  - pașii sunt număraţi, nu cronometrați, deci ordinea e aceeași pe orice mașină; distanțele sunt doar cu + − × ÷ √ (fără
    `Math.hypot`);
  - dacă ordinea găsită nu e mai scurtă decât a desenului, rămâne a desenului, cu aceiași octeți.
- **Ce nu se schimbă:**
  - mișcările fiecărei piese, octet cu octet în secțiunea ei;
  - avertismentele și ordinea lor;
  - urechile, intrările, degajările, rampa (se socotesc pe piesă, nu pe ordine).
- **Comutatorul:** „Piesele fiecărei operații, pe drumul cel mai scurt”, o bifă în grupul nou „Ordinea pieselor” din „Mașina
  și fișierul”, pornită implicit, ținută în „Mașina mea” și în Setări › Mașina mea. Oprită dă ordinea desenului, octet cu
  octet ca azi.
- **Programul fără fereastră** (lucrarea chemată direct, corpusul, aurul plăcilor și al atelierelor) are bifa oprită, deci
  rămâne cum e. Traseul de pe pânză, timpul de lângă el și vederea 3D arată ordinea desenului, ca la Z-ul sigur (ADR 0291 §3):
  aceleași tăieri, doar drumurile prin aer în altă ordine.
- **Nu mai lung, pe tot programul:** „Direcție: cel mai scurt drum” își alege capătul după locul frezei din programul în
  ordinea desenului, deci piesele ei ies ca fără S1. La capăt, lucrarea reface programul în ordinea desenului din rândurile
  reordonate și îl păstrează pe el dacă rapidele în plan ale celui nou nu sunt mai scurte. Programul cu S1 nu are deci rapide
  mai lungi decât cel fără.

### Proba (înaintea codului)

- **Pe proprietăți:** documente la întâmplare, cu operații de multe piese (bucle, căi deschise, găuri, într-o instanță sau
  în mai multe). Programul cu S1 față de cel fără trebuie să aibă:
  - aceleași secțiuni (eticheta și mișcările fiecărei piese, octet cu octet), doar în altă ordine, și doar în interiorul unui
    rând;
  - lungimea rapidelor în XY cel mult cea de dinainte, măsurată pe programul scris de post;
  - ordinea rândurilor, schimbările de freză și tot ce e în afara rândurilor reordonate, neschimbate.
- **Pe hârtie:** grila de 20 de cercuri din audit, cu drumul cel mai scurt socotit separat (lungimea rapidelor, aceeași și
  în program).
- **Poarta** pe programele cu S1, pe tot corpusul CAM.

## S2. Cutia programului și cursa mașinii (felia 28.9↑s-2)

### De ce

O foaie de 2 440 × 1 220, cu XY0 în centru, dă un program cu X de la −1 220 la +1 220. Pe o mașină cu `$130=1300`, exportul
trece azi fără niciun cuvânt. Ieșirea din foaie e judecată (felia 1.10, `BRIEF.md` §16.3), dar o foaie mai mare decât masa nu. Și când
totul e bine, operatorul își verifică prinderea și clemele după cutie.

### Ce face

- **Cutia:** minimul și maximul pe X, Y și Z, în coordonatele programului (după montaj, în unitățile fișierului), peste toate
  mișcările: rapidele, tăierile, arcele cu extremele lor. Se socotește pe programul scris, câte una pe fișier și una pe foaie.
- **Unde se vede:** în Rezultat › „Unde ajunge freza” și pe fișa de lucru.
- **Cursa:** cu `$$` lipit sau citit de la mașină, se iau `$130`, `$131` și `$132` (mm). Unde e XY0 pe masă nu se știe, deci
  se judecă doar întinderea: max − min pe fiecare axă, față de cursa ei. Una mai mare dă un avertisment lângă Exportă
  („Programul are 2 440 mm pe X; mașina are 1 300 mm ($130)”), nu un refuz.
- **Antetul rămâne cum e** (alegerea 2): o linie a cutiei ar schimba fiecare program.
- **Nu mișcă mașina:** e doar o măsură și un avertisment.

### Proba

- Cutia, pe hârtie, pe programe scrise de mână: linii, arce care trec de un cadran, o elice, inch și mm, fiecare origine.
- Pe corpusul CAM, față de un cititor independent al G-code-ului (`test/unit/ajutor-dialecte.ts`), care urmărește poziția
  linie cu linie.
- Avertismentul cursei, la limită (egal: nu; peste: da) și fără `$$` (nimic).

## S3. Proba în aer (felia 28.9↑s-3)

### De ce

La fiecare export, fereastra cere „Urmărește primul program în aer”. Ca s-o facă, omul își mută Z0 de mână și trebuie să nu
uite să-l pună la loc. Uitat într-un sens, programul adevărat taie în aer; uitat în celălalt, „proba” intră în lemn.

### Ce face

- **În „Mașina și fișierul”:** bifa „Probă în aer” și „cu cât (mm)”, implicit 20, între 5 și 200.
- **Translația:** toate cotele Z ale programului cresc cu N (rapidele, tăierile, arcele, elicele, băncile de burghie). X, Y,
  avansurile, turațiile și comentariile nu se schimbă. E o translație pe Z, aplicată de post după montaj, ca originea.
- **Fișierul o spune:**
  - numele are „-aer” înaintea extensiei, la fiecare fișier și în arhivă;
  - antetul are, după titlu, `(PROBA IN AER +20 mm: NU TAIE)`;
  - Rezultatul, fișa de lucru și fereastra Mașina o spun la vedere.
- **Nu se ține** (alegerea 3): fiecare deschidere a ferestrei pornește fără probă. Un export adevărat nu iese din greșeală în
  aer, iar o probă nu iese din greșeală în lemn.
- **Cu cursa Z știută** (`$132`, din S2), exportul e refuzat dacă Z-ul cel mai mare al probei (Z-ul sigur plus N) trece de
  cursa întreagă. Unde e fața piesei în cursa mașinii nu se știe, deci e doar o margine de sus.

### Proba (înaintea codului)

- Linie cu linie, pe tot corpusul CAM și pe toate posturile: proba e programul de dinainte cu fiecare Z mutat cu exact N,
  citit cu cititorul dialectelor. Restul liniilor sunt identice, afară de antet și de nume.
- Poarta pe programul fără probă, neschimbată. Emulatorul GRBL (ADR 0079) rulează proba.

## S4. Locul schimbării frezei (felia 28.9↑s-4)

### De ce

Azi freza se schimbă la Z-ul sigur, la 5 mm deasupra ultimului punct tăiat. Cu strategia „M0” și alt sender (UGS, Candle,
CNCjs), GRBL e în Hold și nu primește jog. Operatorul n-are loc să scoată freza și nici să facă „zero Z”, cum îi cere
comentariul. Cu senderul aplicației jog-ul merge, dar omul urcă de mână la fiecare schimbare.

### Ce face

- **În „Mașina mea” › „Unde se schimbă freza”:**
  - un Z al schimbării, în coordonatele programului (peste Z-ul sigur, cel mult 300 mm); „sus de tot” cu `G53` rămâne pe
    mai târziu (alegerea 4);
  - la alegere, un punct XY în fața mesei, în coordonatele programului.
- **Implicit:** nimic, adică programul de azi, octet cu octet.
- **Unde se scrie:** înaintea fiecărei schimbări de freză, în toate strategiile: întâi Z-ul, apoi XY. După schimbare, piesa
  următoare pornește cu rapidele ei (Z-ul sigur, apoi XY). La „fișiere separate”, la capătul fiecărui fișier care nu e
  ultimul, înaintea finalului.
- Antetul și fișa de lucru spun locul.

### Proba (înaintea codului)

- Pe hârtie: programul cu locul ales e cel de dinainte cu exact liniile acelea în plus, înaintea fiecărei schimbări, la
  fiecare strategie și la fiecare post care le acceptă.
- Poarta judecă rapidele: niciuna sub Z-ul sigur în afara pieselor.
- Emulatorul GRBL rulează programul cu locul ales.

## S5. Așteptarea axului (felia 28.9↑s-5)

### De ce

Azi așteptarea e fixă, 3 s (`ASTEPTARE_AX`). Un ax cu VFD și o rampă de 8 s intră în lemn la vreo 3/8 din turație, la
început și la fiecare schimbare de freză. Așa se rup frezele mici.

### Ce face

- **În „Mașina mea” › „Așteptarea axului (s)”:** implicit 3, între 0 și 30, la o zecime.
- **Unde ajunge:** în post (pauza de după pornirea axului, la început și după fiecare schimbare) și în estimarea timpului.
- **Pe RichAuto** așteptarea rămâne a controlerului (contractul nu scrie G4); fișa setărilor lui spune valoarea aleasă.
- La 3 s, programul de azi, octet cu octet.

### Proba (înaintea codului)

- Pe hârtie: pauza scrisă la fiecare pornire a axului, pe fiecare post care are pauza documentată, cu valoarea aleasă (la 0,
  `G4` cu 0, ca pauza de după schimbarea sculei de azi).
- Oracolul porții primește deja `asteptareAx`; estimarea, cu valoarea nouă, crește exact cu (s − 3) × pornirile axului.

## Alegerile (recomandarea aplicată)

1. **S1, unde se reordonează.**
   - **a (aplicat):** doar piesele unui rând (o operație într-o instanță), cu ordinea rândurilor neatinsă.
   - b: și rândurile aceleiași clase și aceleiași freze, în ordinea automată. Fereastra ar trebui să arate ordinea nouă, iar
     ordinea de mână și piesele comune (28.9↑g-5) s-ar socoti peste ea.
2. **S2, cutia în antet.**
   - **a (aplicat):** nu; doar în Rezultat și pe fișă.
   - b: și în antet, `(cutia mm: X -1220.000 1220.000 …)`. Ar schimba fiecare program, aurul plăcilor și pachetul atelierelor.
3. **S3, proba ținută.**
   - **a (aplicat):** nu se ține; fiecare deschidere pornește fără ea.
   - b: ținută în „Mașina mea”, ca restul.
4. **S4, „sus de tot”.**
   - **a (aplicat):** doar un Z în coordonatele programului: merge pe orice post, fără nimic nou în contracte.
   - b: și `G53 G0 Z0` („sus de tot”, în coordonatele mașinii), doar pe posturile care au G53 documentat, cu sursa în
     contract, și cu nota că cere homing: o felie a ei.
5. **S1, aurul plăcilor.**
   - **a (aplicat):** rămâne cum e: generatoarele cheamă lucrarea fără fereastră, deci fără S1. Placa se taie din fișierul de
     aur.
   - b: refăcut cu S1. Placa se taie cum o exportă aplicația, iar pachetul atelierelor primește amprente noi.

## Feliile

| # | Felia | Ce aduce |
| --- | --- | --- |
| 28.9↑s-1 | Drumul cel mai scurt | Piesele fiecărui rând, pe drumul cel mai scurt, cu bifa în „Mașina și fișierul” și în Mașina mea, pornită implicit. |
| 28.9↑s-2 | Cutia și cursa | Cutia programului în Rezultat și pe fișă; avertismentul cursei din `$130`–`$132`. |
| 28.9↑s-3 | Proba în aer | Programul ridicat cu N mm, cu „-aer” în nume și antet; refuzat peste cursa Z știută. |
| 28.9↑s-4 | Locul schimbării | Z-ul și XY-ul schimbării frezei, în Mașina mea; scrise înaintea fiecărei schimbări. |
| 28.9↑s-5 | Așteptarea axului | Așteptarea axului reglabilă, în post și în estimare; 3 s, ca azi. |

## Ce nu se schimbă

- Documentul, serverul, regulile.
- Programul, pentru valorile implicite (S1, doar cu bifa oprită sau fără fereastră).
- Pornirea: depozitul și bucățile noi stau la cerere.

## Implementarea 28.9↑s-1 (26.12)

- `src/cam/drumScurt.ts` (pur): `ordineDrumScurt` (cel mai apropiat următor; 2-opt pe bucle, apoi Or-opt; `PASI_DRUM`
  perechi cercetate, cel mult; ordinea desenului dacă nu e mai scurtă) și `lungimeDrum`.
- `src/cam/job.ts`: cu `regim.drumScurt`, piesele unui rând (`randDrum`: profilele fără despărțire, încrucișări și „cel mai scurt
  drum”, găurile care nu merg la bancă) se fac în ordinea desenului, iar mișcările lor, de la eticheta lor, se țin deoparte
  (`incheie`). La capătul rândului (altă tăietură, o finisare a reliefului, capătul foii) se scriu pe drumul cel mai scurt
  (`scrieTinute`), de la locul frezei (`pozitieStiuta`: null după o schimbare de freză, deci prima piesă rămâne). „Direcție:
  cel mai scurt drum” citește locul din programul în ordinea desenului (`pozDesen`). La capăt, programul în ordinea desenului se
  reface din rândurile reordonate (`randuriScrise`) și rămâne el dacă rapidele în plan (`rapideInPlan`) nu sunt mai scurte.
- Cererea exportului (`ParametriExport.drumScurt`, `calculCam.ts`) îl pune doar pe programul foii; dopurile, fără el.
- Fereastra: grupul „Ordinea pieselor” (`drum`), după „Z-ul sigur și parcarea”, cu bifa `drum-scurt`; „Mașina mea” are câmpul
  `drumScurt` (pornit implicit; un depozit de dinainte îl primește pornit); Setări › Mașina mea, aceeași bifă.
- Poarta (`test/oracles/poarta.ts`, `deschise.ts`): cu `drumScurt` în context, ordinea de la ADR 0037 §8 se judecă pe operații
  (locul primei tăieturi a operației în instanță și clasă); fără el, nod cu nod, ca până acum.
- Probele, întâi: `test/unit/drumScurt.test.ts` (grila auditului: 950 mm, minimul; 2 000 de cazuri față de ordinea desenului și
  de un „cel mai apropiat” scris în probă; căile deschise neîntoarse; 3 000 de piese), `test/unit/drumScurt.program.test.ts`
  (300 de documente: aceleași bucăți, doar în rândul lor, rândurile fixe neatinse, prima piesă după o schimbare de freză, rapidele
  care nu cresc; oprit = programul de azi; grila pe programul scris; poarta cu regiunea pe 40 de documente, cu martorul fără
  `drumScurt`), `test/unit/masinaMea.test.ts`, `test/e2e/export.drumScurt.spec.ts` (grila: rapidele de la peste 1,8 m la sub
  1,1 m, aceleași linii; bifa ținută, și din Setări).
- Otrăvurile: `test/otravuri/28.9s-1.py`.

## Implementarea 28.9↑s-6 (27.12): S1, a doua parte („S1-1b” în cerere)

Recenzia dublă a lui 28.9↑s-1 a găsit că programul nu-și spunea ordinea: poarta afla de drumul scurt doar din contextul probei
(`ctx.drumScurt`), deci un fișier adus din afară, sau o probă care uita contextul, ar fi judecat piesele reordonate nod cu nod.

- **Antetul îl spune.** Postul (`src/post/post.ts`, `DECLARATIE_DRUM_SCURT`) scrie, după ocolire, linia
  `(drum scurt: piesele fiecarei operatii)`, o dată, înaintea primei mișcări, în fiecare fișier (și cu fișierele separate pe
  sculă). O scrie **doar când programul chiar e reordonat** (`RezultatJob.reordonat`, din `job.ts`): pornită, pe un program pe
  care drumul scurt nu-l schimbă, antetul și programul ies octet cu octet ca oprită.
- **Poarta o citește din program** (`test/oracles/poarta.ts`, scrisă după ADR, independent de aplicație): declarația contează
  doar singură pe linie și înaintea primei etichete; una scrisă mai jos sau lipită de altceva nu schimbă ordinea judecată.
  `ctx.drumScurt` a plecat.
- **RichAuto** (fără comentarii) nu poate spune drumul scurt: cererea exportului nu-l aplică acolo (`calculCam.ts`), postul
  refuză declarația pe un post fără comentarii, iar fereastra oprește bifa, cu nota `drum-fara-comentarii`; alegerea ținută în
  „Mașina mea” rămâne pentru celelalte posturi.
- **Bifa e singura poartă a reordonării** (`randDrum`): fără ea, nicio piesă nu se ține deoparte (otrava J06, scăpată din
  recenzie, acum prinsă de proba ordinii desenului). J07 e practic echivalentă: o piesă care începe cu o schimbare de freză n-are
  un început știut, deci se scrie pe loc, înaintea celorlalte.
- **Otrăvurile:** `28.9s-6.py`; în `28.9s-1.py`, U04–U07 pe setul `pur` (sub ele, probele pe program ieșeau din termen), C01 și
  E01 mutate pe codul de azi; în `16.A-b1.py`, C14.

## Implementarea 28.9↑s-2 (26.12)

- `src/post/cutie.ts` (pur): `cutiaProgramului(octeti, comentariu)` citește octeții postului direct, linie cu linie, fără textul
  lor (un program de relief are milioane de linii; 2 M de linii, de câteva ori cât o simplă împărțire pe linii): G0–G3, G90 /
  G91, G20 / G21 (și G70 / G71), I / J incremental (G91.1), comentariile după dialectul contractului (paranteze, apostroful,
  niciunul; la paranteze și „;”); liniile cu G28, G30, G53, G92 nu intră (mută în coordonatele mașinii). Un arc adaugă centrul ±
  raza pe fiecare axă pe care o trece, cu regula cercului întreg din GRBL (`ARC_ANGULAR_TRAVEL_EPSILON`). Cutia e în mm, cu
  `inch` când fiecare mișcare e sub G20. `unesteCutii` și `cursaDepasita` (întinderea față de cursă, strict peste).
- `src/ir/masina.ts`: `cursaDin` (`$130`–`$132`, ca `turatieMaximaDin`: lipsă, zero, de necitit sau scrisă de două ori = nu se
  știe).
- `ProgramExportat.cutie` (`src/post/export.ts`, `codifica`): fiecare fișier o are, socotită în workerul CAM; arhiva „Toate
  foile”, null. Rezultatul exportului ține cutia foii (`RezultatExport.cutie`, fișierele unite, în bucata calculului, nu în
  pornire), a fiecărei foi din arhivă (`FoaieExportata.cutie`, fără dopuri) și a fiecărui dop (`DopFoaie.cutie`).
- Fereastra: în Rezultat, după „Fișierele”, grupul „Unde ajunge freza” (`src/ui/CutieProgram.tsx`): de la, până la, întinderea,
  în unitățile fișierului; foaia (judecată), fiecare fișier când sunt mai multe (doar de văzut), fiecare dop (judecat); cu „Toate
  foile”, fiecare foaie. **Abaterea de la „Ce face”:** avertismentul cursei stă acolo, nu lângă Exportă: cutia se știe abia după
  ce programul e scris. Cu `$$` care nu are cursa, o notă spune ce lipsește. Fișa de lucru: rândul „Unde ajunge freza”, după
  Z-ul sigur, pe pagina foii și pe a dopului.
- Programul nu se schimbă: cutia doar se citește din octeți.
- Pornirea: neschimbată. Starea exportului (`App.tsx`, în pachetul de pornire) ține fișierele foii fără copie și cutia ca
  valoare (`Cutie | null`), fără ramuri: cu ramurile ei, cutia adăuga 32 de octeți în pornire (măsurat). Pusă deoparte pe 27.12,
  00:10, pentru 28.9↑g-6, și reluată peste 28.9↑s-6 (S1-1b) și 28.9↑g-7.
- Probele, întâi: `test/unit/cutie.test.ts` (pe hârtie: liniile, arcele care trec de cadrane în ambele sensuri, cercul întreg,
  elicea, inch, G91, dialectele; cursa la limită și fără `$$`; corpusul CAM pe fiecare contract, fiecare origine, în mm și în
  inch, față de cititorul independent cu arcele eșantionate la 0,25°; originea care mută cutia cu jumătate de foaie),
  `test/e2e/export.cutie.spec.ts` (colțul și centrul, cursa: X peste, Y egală, avertismentul doar pe X; fișa de lucru).
- Otrăvurile: `test/otravuri/28.9s-2.py`.

## Implementarea 28.9↑s-3 (02.01)

- **Postul** (`src/post/post.ts`): `OptiuniPost.probaAer` (mm) adună N la `dz`-ul montajului, deci fiecare cotă Z trece prin
  aceeași translație ca Z0 jos: rapidele, tăierile, arcele și elicele (și bucățile lor, când arcul e înlocuit de segmente), banca,
  Z-ul sigur al schimbării frezei. X, Y, I, J, avansurile, turațiile și comentariile rămân. Antetul are, imediat după titlu,
  `(PROBA IN AER +N mm: NU TAIE)` (`declaratieProbaAer`: N în mm și într-un program în inch, fără zerourile de la capăt), scris prin
  `adauga`, ca declarațiile ieșirii și ale drumului scurt: nu se taie; pe un controler fără comentarii, postul refuză.
- **Exportul** (`src/jobs/calculCam.ts`): `ParametriExport.probaAer`, judecat cu `motivProbaAer` (`src/cam/regimExport.ts`:
  implicit 20, între 5 și 200) și refuzat pe un contract fără comentarii (RichAuto), înaintea calculului; trimis postului pentru
  programul foii și pentru fiecare dop. **Numele** le pune firul principal (`actiuniExportCalcul.ts`, `numeFinal` cu `cuAer` din
  `src/post/numeFisier.ts`): „-aer” înaintea ultimei extensii, după baza aleasă de om, la fiecare fișier, la dopuri, la arhiva
  „Toate foile” și la numele din ea; programul trimis Mașinii îl poartă și el. `RezultatExport.probaAer` o spune (în bucata
  calculului, nu în pornire).
- **Fereastra**: grupul „Proba în aer” în „Mașina și fișierul”, după Z-ul sigur (`GRUPURI_MASINA`), cu bifa, „Cu cât (mm)” și o
  notă. Starea e a ferestrei deschise, nu a „Mașinii mele” (alegerea 3a): fiecare deschidere pornește fără probă. Pe RichAuto,
  bifa e oprită, cu nota. Câmpul se judecă înainte de clic (`campuriProbaGresite`, `src/ui/exportRand.ts`): în margini și, cu
  cursa Z știută (`$132` din `$$`), Z-ul cel mai mare al probei, Z-ul sigur plus N plus grosimea foii cu Z0 jos (grosimea cea mai
  mare a rândurilor; cu „Toate foile”, a foii cea mai groasă), cel mult cât cursa; greșeala stă în grup, cu punctul pe „Mașina și
  fișierul” și „Du-mă la …”, iar Exportă e oprit. Proba trimisă o ține fereastra la clic (`exporta`): Rezultatul o spune sus,
  fișa de lucru pe fiecare pagină. **Fereastra Mașina** o citește din antet (`probaAerDeclarata`, `src/machine/program.ts`) și o
  arată lângă fișier, deci și pe un program adus de pe disc.
- **Abaterea de la „Ce face”:** după export, cutia S2 arată deja Z-ul probei; avertismentul cursei din S2 judecă întinderea (aceeași
  și la probă), iar marginea de sus a probei o judecă fereastra înainte de clic, nu Rezultatul.
- Pornirea: neschimbată (116 624 B gzip a bucății index, ca la 28.9↑s-2): starea exportului din `App.tsx` nu poartă proba, o ține
  fereastra.
- Probele, întâi: `test/unit/probaAer.test.ts` (corpusul CAM pe parametrii cazurilor și pe fiecare post cu comentarii, în mm și în
  inch unde se citește: fiecare fișier al probei, și al dopurilor, e rând cu rând cel adevărat cu Z-ul mutat cu N, în mm exact la
  zecimalele postului, cu o linie în plus după titlu; cutia ridicată cu N; „Toate foile” cu arhiva și numele din ea; numele pe
  hârtie; refuzurile; senderul și emulatorul GRBL; câmpul și cursa pe hârtie), `test/e2e/export.probaAer.spec.ts` (programul
  descărcat, Rezultatul, fișa, Mașina; câmpul și cursa, cu Z0 jos; fereastra redeschisă fără probă; RichAuto).
- Otrăvurile: `test/otravuri/28.9s-3.py`.

## Implementarea 28.9↑s-7 (02.01): S1 nu trece granița nivelurilor

Cu nivelul cuibăririi pe tăietură (felia 28.9↑g-8, ADR 0133, precizarea din 02.01), piesele aceluiași rând (o operație într-o
instanță) pot sta pe niveluri diferite. Cazul găsit la mutarea lui S1 peste g-8: o țintă cu gaura x prin foaie și, în insula ei,
gaura z, tăiate de aceeași operație de interior; ordinea automată pune z înaintea lui x, iar când între ele nu stă altă tăietură
(insula fără operație, sau tăiată înaintea lui z), S1 le ținea în același rând și, cu freza rămasă lângă x, tăia întâi x: z se
tăia apoi într-un miez căzut. Poarta (invarianta 15) o spunea.

- **Nivelul e în cheia rândului** (`randDrum`, `job.ts`): S1 reordonează doar piesele aceluiași rând de pe același nivel, deci
  nu mută nicio tăietură peste granița nivelurilor. Pe un nivel, S1 reordonează ca înainte (gaura care cuprinde piesele are
  nivelul mai mic, deci nu e pe același nivel cu ele).
- **Nivelul vine din ordinea programului** (`ordineTaieturiCuNiveluri`, `src/model/ordineTaieturi.ts`): pe tăietură, nu pe loc,
  deci și în „A mea” (rangurile mută tăieturile, nu nivelurile lor). Nimic nu se socotește a doua oară.
- **Programul:** fără drumul scurt, octet cu octet ca înainte (`randDrum` nu ține nimic); cu el, aceleași programe acolo unde
  piesele unui rând stau pe un singur nivel (cele 300 de documente ale probei pe proprietăți, grila auditului, poarta pe 40).
- **Proba, întâi:** `test/unit/drumScurt.niveluri.test.ts` (ținta pe 8 locuri ale frezei, roșie pe `f298e2d95` la 0°; aceeași în
  „A mea”, roșie; martorul: trei găuri din insulă, reordonate între ele, x după ele). **Otrăvurile:** `28.9s-7.py`; ancorele
  mutate în `28.9g-7.py` (S01), `28.9g-8.py` (P08), `5.9.py` (R01).
