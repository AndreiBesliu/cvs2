# Relieful (18.1↑, ADR 0310–0329)

_cncvs2, relieful 2.5D / 3D, felia 18.1↑ adusă din etapa 18 („Relieful 1: nucleul, relieful din imagine, prelucrarea 3D
din relief”): ramura `wip/18.1-relief` (din `main`, 24.11), ADR-urile 0310–0329, canalul `relief`; PORNITĂ pe 24.11, la
cuvântul owner-ului; ADR 0310 ACCEPTAT pe 24.11 (1a–6a); felia 18.1↑a GATA și UNITĂ pe 24.11 (documentul v28); felia 18.1↑b
GATA pe 25.11, de unit; **PREDATĂ pe 15.12** liniei „3D”, lucrată de sesiunea principală (secțiunea „Predarea”)_

Pornită pe 24.11.2026, la „ce urmeaza in roadmap si nu a fost atins deloc si putem incepe” și „ok, scrie brief-ul pentru
relief si pentru cote” ale owner-ului (în sesiunea principală). E primul lucru din blocul relief + 3D (etapele 18–24),
care ține 31 din cele 40 de rânduri v1 ale pragului încă nepornite.

## Predarea (15.12.2026)

Decizia owner-ului (15.12, ~19:25, transmisă de sesiunea principală): liniile reliefului, „3D din modele” și frezelor se
unesc într-o singură linie, „3D”, lucrată de sesiunea principală, într-un worktree al ei. Linia reliefului se oprește aici.

**În lucru: nimic.** Tot ce a făcut linia e în `main`: 18.1↑a … 18.1↑k și 19.1↑a … 19.1↑l-4, cu lanțul compact
18.1↑h-11 … h-16 și h-18. Ultimele: 18.1↑k (otrăvurile rămase în urmă, unirea 260) și registrul listelor `18.1h11` …
`18.1h18` (`6e528edc`). Nimic necomis. Ramurile liniei de pe `origin` sunt toate în `main` și se pot șterge:
`wip/18.1-otravuri`, `wip/18.1-registru`, `wip/18.1h-18-otrava`, `wip/19.1-relief2`, `wip/19.1j-4-masura`,
`wip/19.1l-podea`, `wip/4.A-otravuri`. `wip/18.1-relief` doar după unirea acestei note.

**Întrebările deschise la owner** (recomandarea liniei întâi):
1. **Plafonul programului.** ADR 0326 e acceptat cu b), 12 000 000, cu condiția măsurii din browser. `PLAFON_LINII` rămâne
   2 000 000 până când owner-ul completează tabelele de măsură din ADR. Pe calculatorul lui:
   `node --expose-gc scripts/masura-blocuri.ts 3`. Apoi, pe test, exportul unui relief de 4000² cu bila Ø3 și pasul lateral
   1,7 mm, cu vârful memoriei filei și al workerului. Condiția: ~2 M de linii × 6 sub ~3 GiB pe worker.
   Felia 18.1↑h-17 schimbă doar constanta, cu probele ei la noua margine; lanțul h-11 … h-16 e deja în `main` și pe test.
2. **Lumina litofaniei** (18.1↑f-2, ADR 0321). Lumina după material, cu coeficientul măsurat pe o plăcuță de trepte tăiată
   de owner; până atunci, lumina liniară. Recomandat: întâi plăcuța (o fișă mică, fără cod), apoi felia.
3. **Eticheta degroșării** (ADR 0327, recenzia lui 19.1↑l-2). Comentariul degroșării trece de 68 de caractere cu orice id
   real, pe orice document, deci „pasul lateral 2.5” rămâne fără „mm”. O etichetă mai scurtă schimbă octeții și amprentele
   oricărui program cu degroșare. Recomandat: o etichetă mai scurtă pentru toate, într-o felie a ei, cu aurul plăcilor 18 și
   19 și cu amprentele refăcute și citite în commit; altfel, rămâne cum e (nu taie nimic greșit, doar textul).
4. **Podeaua pe planșă** (ADR 0327, „Ce nu se face acum”). Podeaua nu se arată pe planșă și nu e în fișa operației ca număr,
   fiindcă lucrarea o socotește la export. Desenul și rândul „Podeaua” spun deja „până la planul zero, cel mult la A mm”.
   Recomandat: o felie doar dacă owner-ul o cere.
5. **Plăcile 18 și 19**, tăiate de owner după fișele lor (`docs/etape/placa-18.md`, `placa-19.md`): T1 plata Ø6, T2 bila Ø6.
   Materialul plăcii 19 e hotărât: MDF, cu martorul C. Ele dovedesc lemnul rămas după degroșare, suprafața față de model,
   creasta, timpul și greutatea.

**Felia următoare recomandată:** câmpul `conservativ` pe stratul de relief (v47, „Fă relief din model” exact), dacă e încă
deschis, pe datele de mai jos. Fără owner, linia n-are altă felie care să nu aștepte una din cele cinci de mai sus.

**Câmpul `conservativ` pe strat (v47): ce ar ține minte linia.**
- **Problema:** CAM-ul citește modelul conservativ: maximul rețelei pe celulă, luat ca atare (`ReliefCam.conservativ`,
  `campDat`). Relieful îl citește interpolat (`campPeCelula`: biliniar prin centre, maximul pe nodurile celulei de calcul).
  Relieful convertit dintr-un model taie până la ~1 mm sub model pe pereții abrupți.
- **Citirea:**
  - toate straturile vizibile au câmpul: compusul se citește ca modelul, cu golul doar unde toate sunt NaN;
  - amestec cu straturi fără câmp: refuz cu motiv, care numește straturile fără câmp (spus și în panou, când se adaugă un
    strat). Dilatarea 3 × 3 a stratului conservativ nu ține la marginea lui: lângă gol, suprafața interpolată coboară iar sub
    model; cu `inlocuieste`, inelul dilatat coboară un strat mai înalt de dedesubt. Dacă owner-ul cere amestecuri: o felie a
    ei, doar `aduna` și `inalt`, cu NaN luat 0, judecată de oracolul 3D.
- **O singură funcție decide citirea grilei CAM** și o cheamă toți: lucrarea (`reliefElement`), feliile laserului, zonele și
  „prea îngustul” (cererea `maxim` din `calculRelief.ts`, care azi copiază bucla `model`). Altfel „prea îngustul” judecă alt
  câmp decât cel tăiat.
- **Operațiile pe strat coc stratul și scot câmpul.** Capcană: `cuStratCopt` (`src/model/straturiRelief.ts`) scoate doar
  `reteta` și păstrează restul, câmpurile necunoscute incluse, deci câmpul se scoate acolo anume, cu proba lui.
  - `cuStrat` (ochiul, numele, modul), `mutaStrat` și `stergeStrat` îl păstrează.
  - Mutarea, rotirea și oglindirea nodului îl păstrează.
  - Scalarea nodului scalează doar celula, nu Z-ul (ADR 0310 §1). După ea, relieful nu mai e „modelul scalat”, dar citirea
    rămâne exactă pentru relief: de spus în ADR.
- **Dalele:** `Math.round((v − m) / p)` greșește în sus sau în jos cu cel mult (M − m) / 131 068. Pentru straturile cu câmp,
  rotunjirea în sus (`ceil`, plafonată la `CODURI`), doar la conversie: amprentele dalelor de azi nu se schimbă. Proba: dalele
  citite ≥ valorile date, pe toate celulele.
- **Felia** (ADR 0394): `fereastraFelie` pe compus, ca azi. Desenul, umbrirea, analiza și măsura citesc ca azi; măsura e a
  suprafeței interpolate (de spus în ADR). Exportul PNG pe 16 biți pierde câmpul, dacă nu intră în blocul `cncvs2-relief`.
- **Fără câmp, totul octet cu octet:** corpusul CAM, aurul plăcilor 18 și 19, litofania. Migrarea v46 → v47 doar pe număr; un
  v46 cu câmpul pe un strat e o ciocnire (`strat-relief:conservativ` în oracolul documentului).

**Convențiile straturilor:**
- **Stratul** (`StratRelief`, `src/model/document.ts`): `id`, `nume?`, `mod` (`aduna`, `scade`, `inalt`, `jos`, `inlocuieste`,
  `inmulteste`), `vizibil`, `dale` (amprenta hărții), `reteta?`, plus câmpurile necunoscute, păstrate.
- **Harta** (`src/relief/harta.ts`): `{ v: 1, nx, ny, dale }`, cu o intrare pe dală: amprenta octeților dalei (în IndexedDB
  `cncvs2-relief`), o constantă sau `null`. Documentul ține doar amprenta hărții.
- **Dala** (`src/relief/dala.ts`): 256 × 256, Uint16 cu minim și pas pe dală; `COD_GOL` (65 535) e NaN.
- **Compunerea** (`src/relief/compunere.ts`): modurile, în ordinea straturilor, de jos în sus. Un strat ascuns nu intră deloc:
  programul fără el, octet cu octet, chiar dacă îi lipsesc dalele.
- **Rețeta** (`src/relief/reteta.ts`): un strat făcut dintr-o formă își ține contururile (în sistemul grilei), profilul și
  valorile, exact ce intră în worker. Desenul reface stratul din rețetă unde dalele lipsesc și îl pune doar dacă harta lui e
  cea din `dale`. „Refă stratul” (`cuRetetaNoua`) pune harta și rețeta într-un pas.
- **Editările** trec prin `document.forma` cu `nodEditat`, câte un pas de anulare. O operație coace stratul (`cuStratCopt`),
  spus înainte.
- **Un câmp nou pe strat** intră în oracolul documentului cu prefixul `strat-relief:` (`PE_STRAT_RELIEF_O`), nu ca un câmp al
  operației.
- **Determinismul:** în `src/relief/` nu intră funcții `Math` dependente de motor (paza `relief.determinism.test.ts`), deci
  aceeași hartă iese în browser și în Node.
- **Workerul:** o operație al cărei calcul depinde de valori se judecă în worker, după decodare. Un refuz e `{ ok: false, cod }`;
  o greșeală a apelantului aruncă.

**Capcanele care s-au repetat** (restul, la fiecare felie, mai jos):
- În codul vederii 3D, „relieful” (`ReliefSimulat`, `reliefPentru`) e câmpul simulării, nu modelul.
- După o schemă nouă, suita unitară întreagă, nu țintit. Probele care țin versiunea curentă se scot din diferența lui `main`.
- O otravă mutată strică același lucru ca la început, iar motivul se citește în proba căzută. După fiecare unire mare,
  `verifica` pe toate listele liniei.
- O probă nu-și ia valorile așteptate din constantele generatorului pe care îl judecă.
- O mișcare dată de `miscariPeRand` nu se ține minte. Un program încărcat nu mai are `linii`, iar rezultatul postului n-are `text`.
- Probele de 10 M și 20 M de linii rulează doar cu `CNCVS2_COMPLET=1`, pe jobul completului care rulează toate probele unitare.
- Memoria unui tablou tipizat e în `arrayBuffers`, nu în `heapUsed`.

## Ce închide etapa 18 (din `PLAN.md` §5.3)

Relief din imagine (gri → înălțime); alinierea pixelilor imaginii cu grila de calcul; litofania; combinarea reliefurilor
(adună, scade, păstrează înalt / jos, înlocuiește; Multiply între straturi); rezoluția de cel puțin 4000 × 4000;
straturile de relief (combinare, vizibilitate, ordine); relief ↔ imagine gri pe 16 biți. Degroșarea și finisarea 3D
pornesc aici, pe relief. Placa etapei: pana de gri, calota, litofania (o taie owner-ul, la capăt).

Rândurile sunt în `ACOPERIRE-ARTCAM-DESKPROTO.md`, secțiunea C (și D pentru degroșare și finisare). ArtCAM și DeskProto
sunt referință funcțională: fără cod, interfață, texte sau clipart copiate.

## Ce e deja hotărât (nu se redeschide fără ADR nou)

- **Reprezentarea** (`PLAN.md` §3, „Relieful”): straturi Float32 pe dale de 256 × 256, rare (o dală lipsă e o
  constantă); operațiile în bazinul de workere, pe benzi transferate; salvarea și undo-ul, Uint16 cu scară pe dală;
  relieful făcut din vectori rămâne o rețetă derivată. Modulul e `src/relief/`.
- **ADR 0010** (simularea pe CPU, câmpul pe dale), **ADR 0011** (fără calcul pe GPU în v1: placa video doar desenează),
  **ADR 0012** (CAM 3D doar pe câmpul conservativ, maximul modelului pe celulă, cu distanța la segment; drop-cutter-ul
  exact e oracolul), **ADR 0015** (workerele nu țin date între joburi).
- **Corectitudinea se demonstrează:** oracol independent (CL analitic pe plan, sferă, cilindru; creasta; volumul;
  `PLAN.md` §4, rândul „relieful și 3D-ul”), valori pe hârtie, otrăvuri. Invarianta 4 din `PLAN.md` intră odată cu
  primul relief tăiat.
- **Direcțiile de import:** `cam` importă `relief`; `relief` importă `geom` și tipurile din `model` (`PLAN.md` §3).

## De citit întâi

- `docs/faza2/sonde/s5-relief/RAPORT.md`: măsurătorile (reprezentarea, eroarea Uint16, câmpul conservativ față de
  eșantionarea în nod, timpii pe workere, bas-relieful) și codul sondei, în `cod/`.
- `docs/PORTARE.md`: candidații pentru etapele 18–20 (dilatarea gri, lema coardei, maximul glisant, transformata
  Danielsson) se judecă acum, înaintea etapei lor; verdictul se scrie acolo.
- Ce există și se refolosește: nucleul simulării (`src/sim/`: `camp.ts`, `nucleu.ts`, `banda.ts`; ADR 0047, 0057),
  vederea 3D (`src/app/Vedere3D.tsx`, relieful din benzi), bazinul CAM (`src/jobs/`, ADR 0109: un calcul greu nou e o
  cerere a protocolului, nu rulează pe firul principal), imaginile (`src/io/imagine.ts`, decodarea TIFF din
  `src/trasare/tiff.ts`, imaginile pe foaie din ADR 0272, cu octeții în IndexedDB), biblioteca de freze (bila și
  toroidala vin pe linia frezelor, `docs/linii/freze.md`).

## Prima livrare

**ADR 0310, propus**, cu schița (o pagină publicată, ca la celelalte linii) și întrebările pentru owner, cu recomandarea
în față. Fără cod de produs până la răspunsuri. De hotărât acolo, între altele: împărțirea în felii (nucleul și
persistența; relieful din imagine cu alinierea pixelilor; vederea; combinarea și straturile; litofania; 16 biți;
degroșarea și finisarea pe relief), unde stă relieful în document și unde stau octeții lui, cum arată în interfață
(unde se face, cum se vede lângă vectori), mărimea în pachet, ce se portează din sondă.

## De ținut minte

- **Schema documentului:** relieful a luat **v28** (forma `relief`, felia 18.1↑a); cotele erau tot pe v27, deci un câmp nou
  al lor ia v29. Un câmp nou al reliefului (bila, în 18.1↑c) cere iar numărul de la sesiunea principală.
- **Mărimea:** pornirea 114,7 / 120 kB (ADR 0145), totalul 806,1 / 900 kB (ADR 0301). Relieful vine la cerere, cu
  calculul în workere; în raportul fiecărei felii, cât adaugă în pornire și în total.
- **Liniile vecine:** frezele (`wip/16.A-freze`: fereastra exportului, Tăierea), exportul (`wip/28.8-export`:
  fereastra „Exportă G-code”), adminul. O operație 3D nouă atinge fereastra exportului: de vorbit cu sesiunea
  principală înaintea ei.
- **Definițiile pragului** („Pragul, definit”) stau într-o prezentare de pe calculatorul owner-ului, nu în repo: dacă
  un rând nu e destul de limpede din fișierul de acoperire, se cere owner-ului secțiunea.

## Starea

- **24.11:** linia pornită; ramura făcută din `main`; nicio felie începută.
- **24.11, după-amiaza: ADR 0310 propus** (`docs/adr/0310-relieful-nucleul-imaginea-3d.md`), cu rândul în indexul ADR și
  titlul tradus, plus verdictele portării pentru etapa 18 (`docs/PORTARE.md` §4.1). Schița:
  <https://claude.ai/artifact/Kbh5T2HAi3aMuYTQ59qz6h> (fereastra „Relief din imagine” și litofania, care se pot încerca
  pe imagini generate în pagină; planșa cu panoul și straturile; vederea 3D „Modelul / Tăiat”, cu crestele bilei;
  alinierea pixelilor; rândurile exportului; feliile; formularul). Răspunsurile se salvează în pagină, în
  `raspunsuri/owner`, doar de owner (un vizitator obișnuit e refuzat, verificat). Fără cod de produs.
- **Ce propune ADR 0310, pe scurt:** relieful e un element al piesei (forma `relief`, v29), cu straturi în șase moduri;
  dalele de 256² în Uint16 cu scară pe dală, după amprentă, în IndexedDB `cncvs2-relief`, iar documentul ține doar
  amprenta hărții dalelor fiecărui strat; o operație se încheie cu cuantizarea (ce vezi = ce se salvează = ce se taie);
  workerul reliefului și CAM-ul 3D în workerul CAM, fără stare, doar + − × ÷ √ min max; modelul exact = triunghiurile
  prin centrele celulelor; câmpul conservativ pe 9 puncte pe celulă, aliniat la pixeli; finisarea pe capsula segmentului;
  degroșarea în trepte; invarianta 4 cu primul relief tăiat; feliile 18.1↑a–i.
- **Întrebările** (recomandarea întâi, toate „a”): 1 unde stă relieful (element al piesei), 2 ordinea feliilor (întâi ce
  se taie), 3 freza bilă în document (o aduce relieful, în v29), 4 plafonul (8192²), 5 oracolul (scris de linie
  înaintea nucleului, fără agent), 6 materialul litofaniei de pe placă (o placă albă translucidă de 6 mm).
- **Răspunsul sesiunii principale (24.11, 12:52):** (1) v29 rămâne rezervat, dar numărul se fixează la commit-ul
  migrării: îi scriu chiar înainte; dacă cotele n-au luat v28 până atunci, relieful îl ia pe acela (fără versiuni lipsă;
  unirile cu schemă intră în ordinea numerelor). (2) Bila o aduce relieful, dacă owner-ul răspunde „a” la întrebarea 3,
  cu forma câmpului stabilită cu linia frezelor (sesiunea `session_01QcxiUZGaEoi6ADRcuJvDGp`): propunerea,
  `scula.forma = { tip: 'bila' }`, e în ADR 0310 §13 și i-a fost trimisă. **Linia frezelor, de acord (24.11, 12:53)**,
  cu precizările trecute în §13: toroidala `{ tip: 'toroidala', raza }` cu raza < Ø / 2 strict; locurile care presupun
  azi că orice formă e V; funcția comună `motivFormaPeOperatie` în `src/model/formaFrezei.ts`, scrisă de cine ajunge
  întâi în `main`; „Bilă” în bibliotecă după relief; bila în oracolul documentului și în corpusul de aur.
  (3) Rândurile degroșării și finisării în fereastra exportului: după ce fereastra refăcută (28.8, PR-ul #11) e în
  `main`; îi scriu întâi sesiunii principale. ADR-ul propus îl ia în `main` la cererea mea (doar documente) sau cu
  prima felie.
- **De ținut minte:** în codul vederii 3D, „relieful” (`ReliefSimulat`, `reliefPentru`) e câmpul simulării, nu modelul
  de aici; numele noi din `src/relief/` trebuie să nu se încurce cu ele. Codul vechi (ediția întâi) nu e în container:
  verdictele portării se sprijină pe `LECTII.md` §3.2 și pe s5.
- **24.11, 12:55: ADR 0310 acceptat**, cu toate recomandările (formularul schiței: 1a, 2a, 3a, 4a, 5a, 6a; fără note):
  relieful e element al piesei, pe planșa Proiectare; întâi ce se taie (a, b, c, d, apoi e–i); bila o aduce relieful, în
  aceeași versiune cu forma `relief`; plafonul 8192 × 8192 celule; oracolul îl scrie linia, înaintea nucleului, fără
  agent; litofania de pe placă pe o placă albă translucidă de 6 mm (grosimea 0,8–3,0 mm, bila Ø1,5–Ø3). Anunțate
  sesiunea principală și linia frezelor. Pornită felia 18.1↑a.
- **24.11, după-amiaza: felia 18.1↑a gata** (ADR 0310, „Implementarea (18.1↑a)”): oracolul întâi, nucleul `src/relief/`,
  documentul **v28** (nu v29: cotele erau pe v27; anunțată sesiunea principală), workerul reliefului (pixelii exacți printr-o
  textură WebGL2), baza `cncvs2-relief`, alegerea Vectori / Relief în fereastra unei imagini, fereastra reliefului, desenul
  umbrit pe planșă (prin stratul imaginilor al pânzei, adus la cerere), secțiunea Relieful din panou, manualul. Pornirea
  +0,5 kB (cu ușa +0,9), totalul +12,7 kB. Otrăvurile 43 / 43. Bila rămâne pentru 18.1↑c (§13, precizarea din 24.11).
- **24.11, seara: 18.1↑a unită în `main`** (lotul 27, `893e45bb`, unirea în `c5b79526`, din `feb7bee1`).
- **25.11, dimineața: felia 18.1↑b gata** (ADR 0310, „Implementarea (18.1↑b)”), pornită la cuvântul owner-ului transmis de
  sesiunea principală (după resetarea limitei săptămânale): modelul reliefului în vederea 3D, comutatorul „Modelul / Tăiat”;
  cererea `model` a workerului (dalele cerute, compuse și reduse), cheile dalelor și încărcarea doar a celor schimbate, texturile
  pe dale, relieful în golul lui din placă (stencil), cu vârful la fața plăcii. Plus cazul reliefului în lipirea cotelor.
  Pornirea +0, totalul +3,9 kB (884,8 / 900).
- **De ținut minte:** o felie care schimbă ce arată vederea 3D trece și prin `vedere3d.spec.ts` și `incrustatie3d.spec.ts`
  (shaderul e comun); `vedere` din `Vedere3D.tsx` e ținută și în `acum` (ascultătorii montați o dată o citesc de acolo).
- **25.11: 18.1↑c pornită** (finisarea paralelă pe relief; ADR 0310 §4–§6, §13), la mesajul sesiunii principale („Poți aduce
  `main` și porni 18.1↑c”; v29 e al reliefului, fără să-l împartă). Forma bilei, trimisă liniei frezelor: `{ tip: 'bila' }`.
  Planul, pe bucăți (fiecare cu commit, proba înaintea funcției):
  - **c-0, oracolul 3D** (`test/oracles/relief3d.ts`, zero importuri din `src/`): triunghiurile modelului exact (§4), drop-cutter-ul
    exact pe ele (vârfuri, muchii, fețe, muchia discului; bila, plata, V-ul), CL-ul pe hârtie pe plan, sferă și cilindru,
    simulatorul crestei; controalele negative (eșantionul în nod, fără muchii, fără fețe) trebuie să pice.
  - **c-1, documentul v29**: `scula.forma = { tip: 'bila' }` și operația de relief (finisarea: freza, pasul lateral în celule,
    unghiul, aliniată, pasul pe trecere, marginea); migrarea, ușa, oracolul documentului, corpusul de aur; `motivFormaPeOperatie`.
  - **c-2, CAM-ul finisării** în workerul CAM (`src/cam/relief*.ts`): câmpul conservativ (maximul pe 9 puncte pe celulă), CL-ul
    pe capsula segmentului, liniile la unghi, trecerile pe Z (niciodată mai adânc decât pasul), marginea; IR-ul; invarianta 4
    judecată de oracol pe tot ce iese.
  - **c-3, interfața**: rândurile finisării în fereastra exportului (vorbit întâi cu sesiunea principală), alegerea din Tăierea;
    simularea arată rezultatul („Tăiat”), manualul.
- **25.11, la prânz: felia 18.1↑c gata** (ADR 0310, „Implementarea (18.1↑c)”, și ADR 0312): oracolul 3D întâi, documentul
  **v29** (operația `finisare`, bila), CAM-ul finisării pe câmpul conservativ, lucrarea cu dalele din browser, rolul
  „finisarea reliefului” în Tăierea. La cererea sesiunii principale („nu fără rând”, după auditul ferestrei exportului),
  finisarea are în fereastră un rând doar de citit, la locul ei în ordinea tăierii (ADR 0312 §7): automat întâi, înaintea
  exteriorului piesei; în „A mea”, unde o pune omul, iar fără rang rămâne în față. Rândul editabil vine într-o felie a lui,
  după 16.A↑b-5 și 28.8↑h, la cuvântul sesiunii principale. La cererea liniei frezelor, bila are CAM în bibliotecă
  (`FELURI_CU_CAM`, `sculaDinFreza`). Pornirea +0,2 kB, totalul +10,9 kB (902,7 / 1 000, cu `main` adus). La cererea sesiunii principale, după 16.A↑b-4:
  bila stă afară din lista bibliotecii a ferestrei (`frezePeRanduri`), iar finisarea e probată și cu XY0 în centrul foii (28.8↑o). Porțile pe
  `ff146fe1` (cu `main` `65eecdc6`), verzi. La mesajul din 18:22, adus și 16.A↑b-6 (`origin/unire-2511w`, `1d3882d9`): copia
  de readus în bibliotecă știe doar forma în V, iar rândurile n-au bile, deci bila nu se poate readuce ca plată (paza, a
  compilatorului, în `exportFreze.bila.test.ts`).
- **25.11, seara: 18.1↑c unită în `main`** (`f7ca20b6`, din `40c745f5`; PR-ul `AndreiBesliu/cvs2#39`; `main` `e5c217b2`), peste
  16.A↑b-6, 10.4↑c-2 și 16.A↑b-7; completul unirii 45672724822, verde. Documentul e v29 în `main`; un câmp nou ia v30, numărul
  îl dă sesiunea principală. Linia n-are felie în lucru: **18.1↑d (degroșarea, apoi fișa plăcii reliefului) și rândul
  editabil al finisării pornesc doar la cuvântul owner-ului.**
- **De ținut minte, din 18.1↑c:**
  - regula „cât foaia” (supracursa cu bifa „prin foaie”) stă într-un singur loc, `catFoaia` (`src/cam/prinFoaie.ts`, din
    28.8↑h), citită și de lucrare, și de desenele ferestrei; finisarea e înăuntru (`o.tip !== 'finisare'`). Un fel nou de
    operație pe relief care nu trebuie dus prin foaie se adaugă acolo, nu într-o condiție a lucrării. Proba:
    `finisare.program.test.ts` („bifa „prin foaie” nu atinge finisarea…”), care prinde otrava J05;
  - verdictul „Exportă G-code” și „Toate foile” numără și o foaie doar cu finisare (`areFinisare`, `ordinePasi`): un cod nou
    care întreabă „are foaia ce tăia?” nu se uită doar la `taieturiFoaie`;
  - relieful importat stă în colțul foii, deci o freză mai lată decât o jumătate de celulă iese din foaie: exportul cere
    confirmarea, iar o probă e2e o bifează;
  - pe telefon panoul de proprietăți nu se arată (ADR 0250 §7): o probă care pune rolul o face la lățimea de calculator și
    abia apoi trece la 390 px;
  - otrăvurile au găsit patru feluri de probe slabe, întărite: oracolul n-avea V-ul cu vârf plat (un V cu vârf era judecat ca
    unul ascuțit, deci prea îngăduitor); câmpul pe 9 puncte și diagonala se văd doar cu liniile nealiniate, la un unghi (pe
    cele aliniate, fiecare segment trece prin celulele vecine); un traseu ridicat peste lemn nu mai taie, deci surplusul
    măsurat doar pe mutările de tăiere nu-l vede (ce rămâne se măsoară cu fața plăcii unde bila n-a trecut); podeaua se
    probează doar pe un relief mai adânc decât ea.
- **26.11: felia 18.1↑d-1 (degroșarea reliefului, documentul v30, ADR 0313)**, pornită la cuvântul owner-ului („ok, porneste
  10.4↑d si 18.1↑d”, prin sesiunea principală), cu `main` `ca38f215` adus. Oracolul întâi: CL-ul cu adaosul (freza plată de
  rază R + a, plus a), judecata degroșării, simulatorul de material pe operații la rând. Apoi CAM-ul (drumul finisării, cu
  cota din câmpul dilatat), documentul **v30** (`degrosare`, câmpul `degrosare`), lucrarea (ordinea, potrivirea cu finisarea,
  avertismentul finisării puse înaintea degroșării), rolul „Relief 3D” și rândul doar de citit din fereastra exportului.
  Felia s-a împărțit: d-1 (degroșarea) și d-2 (fișa plăcii reliefului).
- **De ținut minte, din 18.1↑d-1:**
  - **Schema:** documentul e v30 (degroșarea); un câmp nou ia v31, numărul îl dă sesiunea principală.
  - **Simulatorul de material** e exact pentru freza plată (intervalul segmentului la cel mult R de coloană, coloana la 1 µm
    înăuntrul marginii). Cu eșantioane, o coloană de pe marginea discului scăpa la o trecere și era prinsă la alta, cu toată
    adâncimea: o alarmă falsă de „mai adânc decât pasul”, doar la freza plată (la bilă, marginea e sus).
  - **Pașii programului:** `PasProgram` are trei feluri (`degrosare`, `finisare`, `taietura`); un cod care alege între ele
    întreabă `p.fel === 'taietura'`, nu `p.fel === 'finisare'`.
  - **`catFoaia`** lasă și degroșarea cum e scrisă; proba în `export.hartie.test.ts`. Opt otrăvuri vechi (12.1f-4, 28.8h,
    18.1c) au fost mutate pe codul nou: `scripts/otravuri-void-noi.py` le arată.
  - **Același plan zero și aceeași margine:** lucrarea refuză o degroșare cu alt plan zero decât finisarea aceluiași relief,
    și una care trece de margine când finisarea păstrează peretele; panoul le scrie pe amândouă deodată.
  - **Probele de lângă:** o probă care cere un refuz al migrării cere și motivul lui (altfel ușa versiunii noi, după migrare,
    îl refuză oricum, cu alt motiv, și otrava trece); `hartiFinisare` are proba ei (ce dale ajung în worker).
- **26.11, 03:30: 18.1↑d-1 gata pe ramură**: otrăvurile 39 / 39 (și opt vechi, mutate), pornirea +0,1 kB, totalul +1,8 kB;
  porțile în CI, pe commit-ul raportat. Urmează 18.1↑d-2 (fișa plăcii reliefului, `docs/etape/placa-18.md`).
  - **Coborârea:** o mutare de tăiere care coboară are viteza pe Z cel mult avansul de plonjare (`avansSpre` în
    `treceriRelief`, `coborariRepeziO` în oracol). Găsită pe G-code-ul plăcii: oracolul judeca adâncimea pe material, nu și
    viteza cu care freza intră în el. Pe G-code, oracolul scade rotunjirea coordonatelor (0,001 mm) din coborâre: pe segmente
    de 0,125 mm, la prag, rotunjirea singură trecea cu ~2 % peste.
  - **Lemnul rămas, cu `ramasO`:** numără doar coloanele tăiate (sub `fata`). O probă care cere „nimic uitat” (o fâșie
    netăiată) îi dă `fata = Infinity`. Așa a scăpat fâșia de lângă pereții paraleli cu liniile degroșării.
- **26.11, 04:10: 18.1↑d-2 gata pe ramură**: fișa plăcii reliefului (`docs/etape/placa-18.md`), generatorul și fișierele de
  aur în `test/placi/placa-18/`, cotele prezise de oracolul simulării (`placa18.test.ts`, pe exportul proaspăt), otrăvurile
  10 / 10. Tăierea e a owner-ului.
- **De ținut minte, din 18.1↑d-2:**
  - **Vârful compusului e la fața plăcii:** pe o grilă, vârful e al celulei celei mai înalte (aici 7,999, nu 8), deci fundul e
    la −zmax; cotele se socotesc din zmax, nu din înălțimea pe hârtie.
  - **Bila cu peretele păstrat nu atinge fața din jur:** la capetele liniilor, pe perete rămâne cel mult o celulă de calcul
    (0,0625); pe pereții paraleli cu liniile, linia de lângă perete rotunjește muchia de sus.
  - **Modelul unei probe pe placă** e cel triangulat prin centrele celulelor (`triunghiuriModel` + `clExact`), nu funcția pe
    hârtie: lângă trepte, funcția sare, triangularea nu.
- **26.11, 21:00: 18.1↑d-3 gata pe ramură** (la cuvântul owner-ului, transmis de sesiunea principală la 20:16): pasul lateral
  aliniat se rotunjește în jos la celule întregi (ADR 0314), cu refuzul celulei mai late decât freza; otrăvurile 10 / 10, placa
  18 neschimbată. Urmează 18.1↑d-4 (rândul editabil al finisării și al degroșării în fereastra exportului).
- **26.11, 21:25: 18.1↑d-4 gata pe ramură**: rândul editabil al finisării și al degroșării în fereastra exportului (ADR 0315),
  otrăvurile 23 / 23 prinse (14 unitare, 9 e2e), totalul +3,2 kB, pornirea neschimbată. Rămân, la cuvântul owner-ului: freza din „Frezele mele” pe rândurile
  reliefului (cu bila), desenele grupurilor, „Dă-i T{n}” pe freza reliefului.
- **De ținut minte, din 18.1↑d-4:**
  - **Fișa reliefului are starea ei în fereastră** (`paramRelief`, `src/ui/exportRelief.ts`), separată de rândurile celorlalte
    operații (`Rand`): un câmp nou al ei intră în `RandRelief`, `campuriReliefGresite`, `valoriRelief`, `GRUP_CAMP` (cu prefixul
    `relief-`) și în `operatieReliefDinDialog`, cu proba „fără schimbare, la octet”.
  - **`npm ci` într-o clonă cu `node_modules` legat de repo** golește `node_modules` din repo (`tsc: not found`).
  - **`src/ui` ia din domeniu doar prin `src/ui/actiuni*`** (regula `interfata-prin-actiuni`): o funcție a CAM-ului de care are
    nevoie fișa (`celuleAliniate`) se reexportă din `actiuniExportTipuri.ts`.
- **27.11, 06:37: cuvântul owner-ului** („zi-le sesiunilor sa continue cu recomandarile, acolo unde inca asteapta”, transmis de
  sesiunea principală): alegerile din ADR 0313 §8 (1–6) și liniile plăcii 18 la 1,5 mm, confirmate cum sunt; pornesc, în
  ordine, freza din bibliotecă pe rândurile reliefului (18.1↑d-5), desenele grupurilor (18.1↑d-6), „Dă-i T{n}” (18.1↑d-7), apoi
  finisarea cu toroidala (18.1↑e, ADR 0303 răspunsul 4a, oracolul întâi). Documentul e v31; un câmp nou ia v32, cu numărul cerut.
- **27.11, 07:10: 18.1↑d-5 gata pe ramură**: freza din „Frezele mele” pe rândurile reliefului (ADR 0316), otrăvurile 19 / 19
  prinse (14 unitare, 5 e2e). Freza aleasă își aduce și pasul lateral (bila de finisare din catalog are 10 %), la fel în Tăierea.
- **De ținut minte, din 18.1↑d-5:**
  - **Originea frezei stă pe rândul reliefului** (`RandRelief.origineScula`, citită din document în `ExportConectat`): un câmp
    al frezei schimbat de mână o scoate (`origineScula: null`), ca la celelalte rânduri; Exportă o scrie cu `cuOrigine`.
  - **T-ul unei freze alese numără frezele tuturor rândurilor** (`frezeRanduri` + `frezeRanduriRelief`), și pe rândurile
    obișnuite: o finisare cu T2 nu mai poate fi ciocnită de o freză aleasă pe un profil.
  - **„Pe toate (N)” vine din fereastră** (`ContextFisa.peToate`), cu rândurile reliefului; fișa o socotea singură doar pe ale ei.
- **27.11: 18.1↑d-6 și 18.1↑d-7 gata pe ramură**: desenele grupurilor din fișa reliefului (ADR 0317) și „Dă-i T{n}” pe freza
  reliefului (ADR 0318). Urmează 18.1↑e (finisarea cu toroidala, oracolul întâi).
- **De ținut minte, din 18.1↑d-6 și d-7:**
  - **Ce spune un desen al reliefului se socotește în `exportDeseneCalcul.ts`** (`treceriPodeaRelief`, `liniiReliefDesen`) și se
    compară cu mișcările programului; la degroșare, adaosul ridică și podeaua, deci și ultima trecere.
  - **Un desen cu linii oblice le taie exact la cadru:** proba privirii măsoară geometria, iar un `clipPath` lasă liniile lungi
    (le vede ca „ies”).
  - **Freza reliefului are loc între frezele ferestrei** (`FrezaT.loc`, pe `scula`): „Dă-i T{n}” o tratează ca pe celelalte.
- **27.11: 18.1↑e gata pe ramură**: finisarea reliefului cu freza toroidală (ADR 0319), cu oracolul 3D întâi. Cu ea, feliile
  lăsate la cuvântul owner-ului pe 27.11 sunt toate făcute; linia n-are altă felie pornită.
- **27.11, după unirea frezelor (16.A↑f-1, f-2; documentul v32):** `main` adus în ramură. Cu v32, freza unei operații poate fi
  și un profil desenat (`{ tip: 'profil', puncte }`), pe care rândul reliefului l-ar fi citit ca plată; acum rândul reliefului
  îl au doar operațiile cu freza purtată de rând (`operatieCuRandRelief`, `src/model/formaFrezei.ts`), iar un profil rămâne
  neatins la Exportă (lucrarea îl refuză pe relief). Un câmp nou al documentului ia v33.
- **27.11, după unirea lui 16.A↑f-3 (profilul pe rândul exportului):** `main` adus din nou. `formaPeRand` e acum a frezelor și
  poartă profilul; rândul reliefului are garda lui, `formaPeRandRelief`. Pe rândul reliefului, alegerea și „Ia valorile noi” nu
  scriu un profil, iar nota și „Pe toate (N)” văd biblioteca fără profiluri (`bibliotecaRelief`, `stareOrigineRelief`).
- **Unde am rămas (27.11, ~15:30; pauza pentru limita săptămânală, la cererea owner-ului prin sesiunea principală):**
  - totul e comis și împins pe `wip/18.1-relief` (PR-ul `AndreiBesliu/cvs2#75`), fără nimic necomis: codul e cel din
    `cc2be106`, cu `main` `75ae7f50` adus (16.A↑f-3, 3.Cm-3), d-5…d-7, 18.1↑e și reparațiile pentru v32 și pentru f-3;
  - porțile pe `cc2be106`: rapidul verde (46011088772, push; 46011098184, PR); completul 46011101795 pornit la 13:54,
    încă în lucru la pauză. După el, commit-ul acesta are doar nota;
  - mărimea, din build-ul local: totalul 945,3 / 1 000 kB, pornirea 111,9 kB (cu ușa 117,4, cu Atelierul 117,7 / 125);
  - neprobat cap-coadă: linia din `FisaFinisare` care cheamă `stareOrigineRelief` (fără o probă e2e cu o freză a
    bibliotecii schimbată în profil sub un rând al reliefului);
  - **ce urmează la reluare:** citește completul 46011101795; verde, raportează `cc2be106` sesiunii principale (codul
    unirii, fără alt complet); roșu, cauza întâi, reparația pe ramură, porțile din nou. Dacă `main` s-a mișcat, adu-l
    întâi (cine raportează al doilea aduce `main`). Linia n-are altă felie pornită.
- **De ținut minte, din 18.1↑e:**
  - **O formă nouă de freză pe relief intră întâi în oracolul 3D** (`FrezaO`, `urcareO`, `clExact`, `clPlan`, `clRadial`), cu
    controalele negative, apoi în `urcare` (`src/cam/reliefFinisare.ts`); o siluetă mai jos decât freza adevărată sapă, una mai
    sus lasă doar lemn (o toroidală socotită plată nu sapă și cade doar la creastă).
  - **Probele finisării își iau ajutoarele din `test/unit/ajutor-relief-finisare.ts`** (`judeca`, `relief`, `grila`): un caz
    nou intră într-un fișier care rămâne sub un minut.
  - **Rândul reliefului poartă raza colțului** (`RandRelief.razaColt`, `relief-raza-colt`): formele noi intră și în
    `formaRandRelief`, `campuriFormaRelief`, `frezaCitita`, `metaRand` și în regula T din `DialogExport`.
  - **O formă de freză pe care rândul reliefului n-o poartă n-are rând** (`operatieCuRandRelief`, cu `formaPeRandRelief`,
    predicat de tip; `formaPeRand` e a rândurilor pe contur): o formă nouă care trebuie să ajungă pe relief intră întâi în
    `formaPeRandRelief`, în `FormaPeRelief` și în rândul reliefului, cu proba ei. Una nouă pe rândul exportului, dar nu pe
    relief, se oprește și în `bibliotecaRelief`.
- **28.11: 18.1↑j gata pe ramură** (la „Porneste sesiunile, pune-le sa continue cu ce aveau la rand” al owner-ului, prin
  sesiunea principală): straturile reliefului, editabile în panou, și imaginea ca strat nou pe relieful ales (ADR 0320). Id-ul
  din tabelul ADR 0310 (rândul „18.1↑e”) era luat de toroidală, deci felia e 18.1↑j, iar tabelul are o notă. Documentul
  rămâne v32: **v33 nu e folosit**. Urmează, în ordinea din ADR 0310 §8: **18.1↑f** (litofania), **18.1↑g** (relieful ↔ gri pe
  16 biți), **18.1↑h** (4000²), **18.1↑i** (litofania pe placa 18).
- **De ținut minte, din 18.1↑j:**
  - **Straturile se editează doar prin `src/model/straturiRelief.ts`** (pur) și `document.forma` cu `nodEditat`: nicio acțiune
    nouă. Relieful din imagine e un element (`r1`) într-un grup, deci fără `nodEditat` panoul nu schimbă nimic (otrava J19).
  - **Un strat nou pe un relief are grila reliefului**: cererea `din-imagine` primește `pe`, iar `asezaPeGrila`
    (`src/relief/asezare.ts`) pune imaginea centrat, cel mai apropiat pixel, golul NaN în jur. Fără `pe`, relieful din imagine e
    cel de până acum, octet cu octet.
  - **Relieful ales se află în bucata importului** (`reliefAles`, în `ImportConectat`), nu în `App.tsx`: altfel modelul
    straturilor ar intra în pornire.
  - **Un strat ascuns e sărit peste tot** (compusul, desenul, modelul 3D, resursele exportului, CAM-ul); o funcție nouă care
    citește straturile le sare la fel, iar proba ei pune un strat ascuns lipsă din resurse.
- **28.11: 18.1↑f gata pe ramură** (litofania, ADR 0321), după 18.1↑j: „Litofanie” în capul ferestrei unei imagini; harta
  grosimilor (lumina liniară), rama, fața, lumina din spate; se taie cu planul zero la grosimea plăcii. Documentul rămâne v32.
  Rămâne **18.1↑f-2** (lumina după material, cu coeficientul măsurat pe o plăcuță de trepte tăiată de owner), apoi 18.1↑g și
  18.1↑h.
- **De ținut minte, din 18.1↑f:**
  - **O litofanie e un relief obișnuit**: harta grosimilor, nu un fel nou de formă. Ce o face litofanie e doar cum se face
    (`src/relief/litofanie.ts`) și cum se taie (planul zero = grosimea plăcii); fără câmp nou în document.
  - **Rama se dă în mm și se rotunjește la celulele imaginii** (`ramaMm / pixel`): o probă pe un pixel de 1 mm n-o vede.
  - **Fereastra reliefului e și a litofaniei** (`litofanie`, din `AlegereRezultat`; `esteRelief`): câmpurile reliefului (sensul,
    înălțimea, baza) și „Un strat nou pe …” nu se arată la litofanie.
- **28.11: 18.1↑g gata pe ramură** (relieful ca imagine gri pe 16 biți, ADR 0322), după 18.1↑f: exportul din panou, importul cu
  cititorul propriu și „Z-ul și celula din fișier”, dus-întors până la aceiași octeți. Rămân, din ADR 0322 §5: TIFF-ul pe 16
  biți și simularea salvată ca strat; apoi **18.1↑h** (4000²).
- **De ținut minte, din 18.1↑g:**
  - **Codecul PNG stă în `src/relief/png16.ts`, cu CRC-ul lui:** workerul (`src/jobs`) nu importă ușile (`src/io`), iar
    relieful nu importă din `io`. Același calcul ca `src/io/crc32.ts`, păstrat aici cu motivul.
  - **Un PNG pe 16 biți ocolește `createImageBitmap`** (ar da 8 biți): `adancimePng` pe primii 33 de octeți, apoi `citestePng`.
    Ieșirea e RGBA scalată la 0 … 255, cu zecimale, deci `gri`, netezirea și litofania merg neschimbate.
  - **O probă a Z-ului din fișier schimbă întâi înălțimea ferestrei:** scara din `pHYs` și înălțimea implicită pot da din
    coincidență același relief (otrava G17).
- **28.11: 18.1↑i gata pe ramură** (litofania pe placa 18, partea a doua a fișei): trei pătrate de gri într-o placă albă
  translucidă de 6 mm, cu grosimile prezise de oracol și fișierele de aur. Tăierea e a owner-ului (o placă albă translucidă de
  6 mm, frezele Ø3). Din rândurile ADR 0310 §8 rămâne **18.1↑h** (4000²), plus 18.1↑f-2 (lumina după material, după plăcuța
  owner-ului) și, din ADR 0322 §5, TIFF-ul pe 16 biți și simularea ca strat.
- **De ținut minte, din 18.1↑i:**
  - **Oracolul materialului (`materialSecventaO`), cu bila, pe o grilă aliniată cu liniile:** o coloană fix la raza bilei de o
    linie e atinsă doar pe ecuator, iar oracolul o ia sau nu după rotunjirea fiecărei mutări; deplasează grila judecății cu o
    fracțiune de celulă (ramura plată are paza la 1 µm, cea a bilei nu).
- **28.11: 18.1↑h-1 gata pe ramură** (relieful la 4000², măsurătorile; ADR 0323, **propus**): sonda `scripts/masura-relief.ts`.
  Tot ce ține de relief până la CAM e fluid la 4000² (sub 2,3 s, într-un fir); finisarea nu e: 118 s la pasul 0,5 și 2,2 GB, iar la pasul 0,3 (condiția din ADR 0310), 187 s de calcul și apoi refuzul
  plafonului de 20 M de puncte.
  **Codul feliei următoare (liniile pe workere, memoria pe benzi) așteaptă răspunsul owner-ului** la cele patru întrebări din
  ADR 0323, plus măsurătoarea lui. Până atunci, linia poate face proba bătăilor (18.1↑h-2), care nu depinde de răspuns.
- **De ținut minte, din 18.1↑h-1:**
  - **Finisarea reliefului e 92 % cota segmentelor** (`distSegmentCutie` 70 %, `cotaSegment` 21 %): o optimizare care atinge
    altceva nu mută timpul.
  - **La celula de 0,1 mm, câmpul de calcul are 0,05** (`diviziune`): memoria crește cu (2 · N)², nu cu N².
- **28.11: 18.1↑h-2 gata pe ramură** (proba bătăilor, doar probe): aliniat, fiecare linie prin centre, CL-ul pe hârtie, fără
  bătăi; nealiniat, bătăile de 0,06 mm cu perioada de pe hârtie. Cu „mergi înainte cu recomandarea”, linia merge pe 5a
  (refuzul înaintea cotelor), apoi 1a (liniile pe workere, distanța mai ieftină) și 2a (câmpul pe benzi), fără GPU.
  - **Surplusul câmpului conservativ pe o creastă e exact urcarea(φ) − urcarea(φ − h)** (grila de calcul e aliniată cu a
    reliefului): o probă pe CL care îl ia mai larg nu prinde o urcare greșită a bilei.
- **28.11: 18.1↑h-3 gata pe ramură** (5a): refuzul punctelor vine înaintea cotelor (la 4000² cu pasul 0,3, în 2,9 s, nu în 187 s);
  programele care ies, octet cu octet. Urmează 1a: liniile finisării pe workerele bazinului CAM.
  - **O margine de jos a trecerilor dintr-un punct al traseului e sigură doar dacă vârful lui e socotit ca în bucla mare** (aceleași
    segmente, aceeași ordine), cu indiciul piramidei pus la loc și cu toleranța mai largă decât a numărului adevărat.
- **28.11: 18.1↑h-4 gata pe ramură** (1a, întâi distanța mai ieftină): finisarea la 4000² și 0,5, 117,6 → 43,5 s; la 0,3 într-o
  trecere, 69,4 s, cu 3,1 GB. Programele, octet cu octet. Urmează liniile pe workere și memoria pe benzi (2a): mișcările ținute
  toate sunt acum partea cea mai grea a memoriei.
  - **Într-o căutare care ramifică și taie, distanța exactă trebuie doar pe frunze;** pe blocuri ajunge o margine de jos dovedită
    (cu o rezervă pentru rotunjiri), iar proba e forța brută peste toate celulele, la `===`.
- **28.11: 18.1↑h-5 gata pe ramură** (2a, întâi banda): câmpul și cota pe o bandă de rânduri, bit cu bit ca pe tot relieful;
  vârful memoriei la degroșare, 1 728 → 1 245 MB. La finisare, memoria e acum a mișcărilor (întrebarea 6 din ADR 0323).
  - **Pe o bandă, coordonatele frunzelor se fac din rândul global, întreg, apoi înmulțit** (`(j0 + j) · h`), ca să iasă la bit
    cele de pe tot relieful; marginea de jos a cutiilor e a reliefului, nu a benzii.
- **28.11: 18.1↑h-6 gata pe ramură** (planul, cotele pe loturi, mișcările): loturile lipite = o bucată, bit cu bit; programele,
  octet cu octet. Urmează 18.1↑h-7 și 18.1↑h-8: loturile ca cereri, apoi bazinul cotelor (workerele, fiecare cu lotul și banda lui).
  - **La degroșare, raza cotei e R + adaos, nu a frezei:** tot ce se socotește după rază (benzile, marginile) o ia din
    `so.cota.raza`.
  - **O margine de jos verificată doar pe un fund plat nu prinde o bandă prea îngustă:** proba ei cere și un loc unde bila nu
    ajunge la fund (un șanț în V).
- **28.11: 18.1↑h-7 gata pe ramură** (loturile ca cereri): programul din cotele loturilor, trecute prin `structuredClone`, e cel
  de azi, octet cu octet. Urmează 18.1↑h-8 (protocolul cererilor `cote`, bazinul, orchestrarea în `bazinCam`).
  - **O citire în afara unui tablou dă `NaN`, iar piramida maximelor îl ignoră:** o bandă greșită nu se vede la ieșire, doar la
    memorie. Proba ei urmărește citirile (un `Proxy` pe tablou).
- **28.11: 18.1↑h-8 gata pe ramură** (bazinul cotelor): peste 300 000 de puncte, cotele reliefului se fac pe N workere; același
  program, octet cu octet; în browser, la 2000² cu 3 workere, 23–25 s → 17 s. Ce rămâne pe un fir (câmpul întreg pentru
  legături, mișcările, postul) e acum partea mai mare; mișcările ținute compact sunt întrebarea 6 din ADR 0323.
  - **O funcție a bazinului care devine asincronă înaintea calculului schimbă ordinea anulării:** cererea fără bazin pleacă pe loc
    (proba telemetriei din `utilizare.dispozitive.test.ts` a prins-o).

- **28.11: 18.1↑g-2 gata pe ramură** (TIFF-ul ca relief, ADR 0322 §5.1): un TIFF pe 8 sau 16 biți se face relief, citit în
  workerul reliefului cu cititorul trasării, în modul exact (pe 16 biți, griul e v / 65 535); prima pagină, plafonul din antet,
  refuzurile cu motiv. Exportul rămâne PNG (alegerile 5–7 din ADR 0322, cu recomandarea aplicată). Totalul +6,0 kB (959,4 /
  1 000). Din ADR 0322 §5 rămâne simularea salvată ca strat.
  - **Workerele se construiesc IIFE, fără bucăți la cerere:** un cititor adus într-un worker se numără întreg în total (aici,
    `tiff.ts` cu `ccitt.ts`, 6 kB gzip), chiar dacă alt worker îl are deja.
  - **Decodarea exactă a TIFF-ului e o ramură a aceleiași funcții (`pagina`, cu `exact`), nu o copie:** decodarea benzilor,
    predictorul și compresiile rămân comune; doar culoarea și ținerea pixelilor diferă, iar probele trasării apără ramura veche.
- **28.11: 18.1↑g-3 gata pe ramură** (simularea salvată ca strat, ADR 0322 §5.4): „Strat din simulare” pune tăietura simulată ca
  strat nou, ascuns, „înlocuiește”, pe grila reliefului, în Z-ul lui (alegerile 8–11, cu recomandarea aplicată). Totalul +1,9 kB
  (961,3 / 1 000). Cu ea, ADR 0322 e întreg; din rândurile ADR 0310 §8 rămân doar 18.1↑f-2 (după plăcuța owner-ului) și
  întrebarea 6 din ADR 0323 (mișcările ținute compact), a owner-ului.
  - **Un punct al grilei ia pixelul simulării după centrul celulei:** o probă cu relieful aliniat pe pixeli nu deosebește centrul
    de colț (otrava S02); proba lui are relieful decalat cu un sfert de pixel.
- **29.11: 18.1↑h-9, ADR 0324 propus** (mișcările ținute compact, întrebarea 6 din ADR 0323, la cererea owner-ului). Găsit
  înaintea memoriei: postul refuză peste 2 M de linii (`PLAFON_LINII`, T23), iar plafonul punctelor finisării e 20 M; condiția din
  ADR 0310 (4000², pasul 0,3) n-ar ieși oricum. Costul pe mișcare al fiecărei forme și al fiecărui consumator e în ADR. Codul
  așteaptă răspunsul owner-ului la cele trei întrebări (plafonul și ordinea; forma; mai puține puncte).
  - **Înaintea unei optimizări de memorie, întâi plafoanele de pe tot drumul programului:** postul, estimarea și senderul au
    fiecare plafonul lui, iar cel mai mic decide ce iese.
- **29.11: ADR 0324 acceptat** („1a, 2a, 3a, pornește refuzul devreme”). **18.1↑h-10 gata pe ramură:** după cote, înaintea
  mișcărilor, liniile scrise sigur se numără prin aceleași parcurgeri ca scrierea (`pentruBucati`, `pentruPunctele`); peste
  `PLAFON_LINII` (acum în `src/ir`), refuzul, cu pasul în jurul căruia ar încăpea. La 4000², pasul 0,3: refuzul în 84 s, cu
  1,49 GB în vârf, nu 3,1 GB. Urmează 18.1↑h-11 (blocul de tăieri în IR), la cuvântul owner-ului sau la „continuă”.
  - **Liniile programului nu se pot ști înaintea cotelor:** palierele se sar și trecerile de sus scriu doar bucățile de sub
    nivelul lor (un relief plat de 204 800 de puncte, ~7 700 de linii). Un refuz pe numărul punctelor ar fi refuzat programe
    bune; corectura e în ADR 0324.
  - **O numărătoare a mișcărilor trece prin aceleași parcurgeri ca scrierea, nu printr-o copie a regulilor:** refactorul a
    lăsat programele neschimbate (49 de amprente), iar otrăvurile din parcurgeri cad la aurul plăcii 18.
  - **Modelul reliefului e interpolat între centrele celulelor:** un perete „vertical” dintr-o imagine e o pantă de o celulă, deci
    ce lasă o bilă lângă el iese ceva mai mult decât pe hârtie, cu peretele drept; proba e2e cere doar marginea de jos.
- **29.11: Relieful 2 pornit** (etapa 19, la cuvântul owner-ului transmis de sesiunea principală): ADR 0325 propus, cu schița
  (<https://claude.ai/artifact/VbJiTrGBivFSbGLtsDusfh>) și șase întrebări; pe ramura `wip/19.1-relief2`, din `main`. Codul
  (19.1↑a…) pornește după răspunsuri. ADR-urile libere ale liniei: 0326–0329 (apoi 0380–0389, de la sesiunea principală).
- **29.11: ADR 0325 acceptat** („1a, 2a, 3a, 4a, 5a, 6a, pornește 19.1↑a”). **19.1↑a gata pe ramura `wip/19.1-relief2`:** distanța exactă la
  contur și cele patru profiluri, pure (`src/relief/forme.ts`), față de oracolul pe hârtie. La 4000²: 1,8–2,5 s într-un fir.
  Urmează 19.1↑b („Strat din formă…”, în workerul reliefului, cu panoul), apoi 19.1↑c (rețeta, v34, cerut întâi sesiunii principale).
  - **O probă de regiune nu pune centrul unei celule chiar pe contur:** acolo înăuntru și afară sunt ambigue, iar oracolul și
    codul pot alege diferit fără ca vreunul să greșească.
  - **Distanța la un arc, în afara baleiajului, e la capătul cel mai apropiat:** o probă doar cu cercuri întregi nu o vede
    (fiecare direcție e pe un arc); proba poligoanelor din arce la întâmplare o vede.
- **29.11: 19.1↑b gata pe ramura `wip/19.1-relief2`** (la „pornește 19.1↑b”): „Strat din formă” în panou (relieful ales și
  vectorii aleși alături), cererea `din-forma` a workerului reliefului, stratul vizibil prin `document.forma` cu instanța dată
  (`instantaEditata`). Distanța e cea de pe foaie (G = s · M⁻¹ · W). Cupola din cerc, tăiată, judecată de oracolul 3D; e2e cu
  harta din browser = harta din Node. Otrăvurile 18 / 18. Pornirea +0, totalul +4,4 kB. Urmează 19.1↑c (rețeta în document,
  v34, cerută întâi sesiunii principale), apoi 19.1↑d (Zero și Zero Rest).
  - **Panoul arată relieful doar cu o singură instanță aleasă:** secțiunea „Strat din formă” stă în afara secțiunii Relieful,
    ca să apară cu mai multe; ținta e citită din arborii pieselor, fără lume (ieftină la fiecare randare).
  - **O probă a „țintei din afara selecției” folosește o instanță care există:** cu una inexistentă, refuzul vine din altă
    parte, iar otrava care scoate verificarea scapă (B13).
- **30.11: 19.1↑c gata** (la „pornește 19.1↑c”): rețeta stratului din formă în document, **documentul v37** (numărul dat de
  sesiunea principală pe 30.11, după ce v33–v36 au intrat în `main` cu frezele; v38 e al liniei „3D din modele”, v39 următorul
  liber). Schema rețetei, refacerea în desen, editarea din ✎ (pe `da87f436`), apoi, cu `main` adus (`31d5e704`): migrarea
  v36 → v37 (doar numărul; un v36 cu `reteta` pe un strat e ciocnirea), rândul `strat-relief:reteta` în `CAMPURI_NOI_O[37]` (un
  prefix nou, pe strat: `PE_STRAT_RELIEF_O`), cazurile pe hârtie v37, probele pe v37, corpusul de aur.
  - **Un câmp nou pe un strat de relief** intră în oracol cu prefixul `strat-relief:`, nu ca un câmp al operației: ciocnirea
    se caută pe straturile fiecărui relief din arbore, oricât de adânc.
  - **Cinci probe de lipire țin plafonul schemei** (`degajari.oracol`, `degajari.octeti.oracol`, `degajari.corpus.oracol`,
    `sens.oracol`, `urechi.oracol`): o schemă nouă care nu schimbă tăierea le urcă plafonul.
  - **Rețeta e chiar ce intră în worker:** o rețetă scrisă separat de calculul facerii ar putea da altă hartă la refacere.
  - **Refacerea nu pune nimic în locul unei hărți dacă rețeta dă alta** (nici n-o păstrează în browser).
- **29.11: 19.1↑d gata pe ramura `wip/19.1-relief2`** (la „pornește 19.1↑d”), pe `b5409656`, peste 19.1↑c (se unește cu ea):
  Zero și Zero Rest în panou (stratul, înăuntru sau în afară, golește sau pune la 0), regiunea stratului din formă
  (`mascaForma`) în cererea `zero` a workerului, stratul copt (își pierde rețeta, spus înainte). Otrăvurile 13 / 13. Pornirea +0,
  totalul +1,5 kB (976,1 / 1 200). Urmează, la cuvântul owner-ului: 19.1↑e (relieful din text) sau restul lui 19.1↑c, cu numărul.
  - **Valorile neatinse ale unui strat se recuantizează pe dală:** după Zero, restul stratului și 0-ul stau în ~interval / 65535
    de valorile de dinainte (un 0 a ieșit −7,5e-6 pe o dală de −0,3…2,9 mm); proba cere toleranța cuantizării, nu egalitatea.
  - **O alegere implicită „cea de sus” se ține ca „neales”, nu ca id-ul de la montare:** altfel, după un strat nou pus deasupra,
    panoul rămâne pe cel vechi (găsit de e2e).
- **29.11: 19.1↑e gata pe ramura `wip/19.1-relief2`** (la „pornește 19.1↑e”), pe `65a2948a`, peste 19.1↑c–d (se unește cu ele):
  relieful din text, cu Rotunjit și raza din grosime (D, dată de worker, ținută în rețetă ca număr), textul cu o singură linie
  refuzat, butonul „Relief din text” din unealta Text. Otrăvurile 21 / 21. Pornirea +0, totalul +1,2 kB (977,3 / 1 200).
  Urmează, la cuvântul owner-ului: 19.1↑f (operațiile simple) sau restul lui 19.1↑c, cu numărul.
  - **Cu ρ = D, rotunjitul e chiar cupola** (pe toată regiunea): raza din grosime se deosebește de cupolă abia când omul scrie
    altă rază.
  - **Relief SingleLine inclus n-are nicio buclă închisă** (nici „O”): o probă a regulii liniei folosește fixtura cu bucle
    (`test/fixtures/text/relief-bucle.ttf`), altfel trece din lipsa regiunii (otrava E16 a scăpat așa).
  - **Panoul textului acoperă stânga pânzei:** o probă e2e care pune un text cu unealta Text dă clic în dreapta panoului.
- **29.11: 19.1↑f gata pe ramura `wip/19.1-relief2`** (la „pornește 19.1↑f”), pe `0a16b5ec`, peste 19.1↑c–e (se unește cu ele):
  operațiile simple pe strat (scalarea, negativul, limita, planul înclinat prin unghi și direcție sau prin trei puncte), în
  cererea `operatie` a workerului, stratul copt. Otrăvurile 21 / 21. Pornirea +0, totalul +3,0 kB (980,3 / 1 200). Urmează, la
  cuvântul owner-ului: 19.1↑g (netezirea și offsetul) sau restul lui 19.1↑c, cu numărul.
  - **Oglinda unei rotații e o matrice simetrică:** o probă a unei transformări pe relieful oglindit nu deosebește matricea de
    transpusa ei (otrava F12 a scăpat așa); se probează și pe un relief rotit fără oglindă.
  - **Un relief importat stă pe matricea identitate:** o probă e2e a unei coordonate de pe foaie mută întâi relieful (F20).
  - **Trigonometria pe care o compară harta din browser cu cea din Node trece prin seriile nucleului** (`sinCosGrade`,
    `tanGrade`), nu prin `Math`: Edge și Node diferă pe ultimul bit.
- **29.11: 19.1↑g gata pe ramura `wip/19.1-relief2`** (la „pornește 19.1↑g”), peste 19.1↑c–f (se unește cu ele): netezirea
  (gaussiană, raza = 3σ, de N ori, golul umplut sau gol) și îngroșarea sau subțierea cu o sferă, în `src/relief/vecinatate.ts`, în
  cererea `operatie`, stratul copt. Otrăvurile 25 / 25. Pornirea +0, totalul +1,8 kB (988,1 / 1 200). Urmează, la cuvântul
  owner-ului: 19.1↑h (estomparea și pantele pereților) sau restul lui 19.1↑c, cu numărul.
  - **O netezire care trebuie să păstreze volumul și constantele oglindește marginea** (operatorul simetric): renormalizarea la
    margine (netezirea importului) nu păstrează volumul, iar împărțirea masei pe vecini nu păstrează o constantă.
  - **Probele umplerii golului pun o celulă plină și pe prima celulă a liniei:** o fereastră glisantă greșită la capăt scapă
    altfel (otrava G08).
  - **Offsetul naiv are ~3 ns pe vecin;** peste plafonul de calcul se refuză cu raza care încape. Un algoritm O(celule · R)
    (anvelopa semicercurilor pe rânduri) e de făcut doar dacă cineva cere raze mari pe reliefuri mari.
- **29.11: 19.1↑h gata pe ramura `wip/19.1-relief2`** (la „pornește 19.1↑h”), peste 19.1↑c–g: pantele pereților (operație pe
  strat, h-1) și estomparea (strat-mască „înmulțește”, liniară, radială sau între contururi, h-2). Otrăvurile 31 / 31. Pornirea
  +0, totalul +3,6 kB (991,7 / 1 200). Urmează, la cuvântul owner-ului: 19.1↑i (analiza) sau restul lui 19.1↑c, cu numărul.
  - **O operație al cărei calcul depinde de valori se judecă în worker, după decodare** (`motivOperatieValori`): judecata de
    dinainte (`motivOperatie`) nu vede cât urcă stratul.
  - **O probă pe forță brută cu valori la întâmplare poate să nu atingă un caz rar** (o celulă negativă cu vecinii toți goi, la
    pantele cu golul ca 0): un caz țintit îl prinde (otrava H03).
  - **În `src/relief/` nu intră nicio funcție `Math` dependentă de motor, nici într-un motiv** (paza
    `relief.determinism.test.ts`): unghiul cel mai mare al pantelor se caută prin înjumătățire cu `tanGrade`, nu cu `Math.atan`
    (rapidul a căzut pe `f36232ae`, reparat în același lot).
  - **Pantele la un unghi mic n-au ce schimba pe celule mari:** cupola pe celule de 2,5 mm are panta cea mai mare ~0,96, deci
    la 30° (cot ≈ 1,73) rămâne la fel; o probă care cere o schimbare alege unghiul după panta stratului (60°).
- **29.11: 19.1↑i gata pe ramura `wip/19.1-relief2`** (la „ok” al owner-ului, după ce i s-a oferit), peste 19.1↑c–h: analiza
  reliefului. Pe planșă și în 3D, „Pe planșă”: umbrit, culorile înălțimii sau pantele (cu pragul după freza finisării, scris sau
  fără, roșu peste el); în panou, scara și numerele (panta cea mai mare, aria plină, aria peste prag). Nucleul nou, pur,
  `src/relief/analiza.ts`, `atanGrade` în `forme.ts`, cererea `analiza` a workerului. Vederea e a browserului
  (`cncvs2.relief-analiza`), nu a proiectului. Pornirea +0,1 kB (o bucată comună redenumită), totalul +5,4 kB (997,1 / 1 200).
  Urmează, la cuvântul owner-ului: 19.1↑j (suprafața, volumul și greutatea) sau restul lui 19.1↑c, cu numărul.
  - **Compusul pornește de la planul zero, deci n-are goluri** (`compune` umple cu 0): ce numără „celulele pline” se socotește
    din straturile vizibile (acoperirea), nu din compus; altfel aria e mereu toată grila.
  - **Un desen de pe planșă care depinde de o vedere se ține după cheia imaginii** (grila, straturile și vederea), cu desenul
    aceleiași grile ca rezervă cât cel nou se calculează; panoul își ia Z-ul pe cheia desenului (`desenePeCheie`).
  - **O probă în worker care compară o imagine întreagă o compară octet cu octet, cu primul loc diferit în mesaj:** un
    `deepEqual` pe 25 000 de octeți diferiți tipărește un diff care a umplut memoria (otrava I21).
  - **Culorile din 3D nu sunt cele ale scării:** lumina vederii 3D le înmulțește, iar pantele vin din triunghiurile plasei; scara
    exactă e a planșei.
- **30.11: 19.1↑c–i unite în `main`** (unirea 108, `a30bf118`; documentul v37). **05.12: pauză pe relief** (owner-ul: „dar,
  punem putin pauza la relief, vreau sa terminam intai cu restul”). **12.12: repornită** la „Poti sa pornesti toate sesiunile
  eventual cu ce recomandari au ele”: 19.1↑j, apoi 19.1↑k, apoi pasul al doilea din ADR 0324.
- **12.12: 19.1↑j gata pe ramura `wip/19.1-relief2`**, cu `main` `39f1e923` adus: suprafața, volumul și greutatea, în panou
  (ADR 0325 §7). Nucleul pur `src/relief/masura.ts`, densitățile `src/model/densitati.ts`, cererea `masura` a workerului,
  blocul `MasuraReliefPanou.tsx`, densitatea scrisă în `cncvs2.relief-densitati`. Pornirea +0, totalul +2,0 kB (1 139,1 / 1 200).
  Urmează 19.1↑k (fișa plăcii 19: piesa cântărită față de greutatea spusă), apoi ADR 0324.
  - **Aria suprafeței din triunghiurile dintre centre se ia pe ambele diagonale:** pe una singură, suprafața are o direcție
    preferată (alta pe grila oglindită); proba o cere pe grila oglindită și transpusă.
  - **Pe grilă, vârful calotei e maximul celulelor, nu h:** cu centrul între celule, fața plăcii cade puțin sub h; o probă a
    lemnului scos ia vârful din grilă.
  - **`Math.max(...grila)` depășește stiva pe o grilă mare:** maximul se ia cu o buclă.
- **12.12: 19.1↑k gata pe aceeași ramură**: fișa plăcii 19 (`docs/etape/placa-19.md`), generatorul și fișierele de aur în
  `test/placi/placa-19/`, cotele și volumele prezise în `placa19.test.ts`, octeții în `placa19.aur.test.ts`. Relieful de 72 × 40
  din trei straturi (cupola, rotunjitul, planul înclinat), plus doi martori: A golit până la planul zero, C golit 1 mm (C − A =
  densitatea stratului reliefului). Fără cod de produs. Urmează pasul al doilea din ADR 0324.
  - **Cu marginea „trece”, podeaua e cea care oprește freza dincolo de relief:** la colțurile dreptunghiului, unde freza nu mai
    stă deasupra lui, coboară până la `adancime`. Rolul o pune cât foaia, deci o placă (sau un om) cu „trece” pune podeaua cât
    planul zero. O probă a unei plăci cu „trece” cere ca, în jurul reliefului, nimic să nu fie sub planul zero.
  - **Judecata materialului, pe grila aliniată, are coloane pe ecuatorul bilei** când prima linie a finisării și grila cad la
    exact R una de alta: o coloană de lățime zero apare „tăiată” cât toată trecerea. Grila se deplasează cu 0,01 mm (ca la
    litofanie), cu motivul scris lângă ea.
  - **Pe o pantă, finisarea stă cu cel mult c/2 × panta deasupra modelului** (câmpul conservativ): o cotă a fișei pe o pantă
    abruptă se spune cu valoarea oracolului, iar proba ei cere marginea aceea, nu 0,05.
  - **O probă nu-și ia valorile așteptate din constantele generatorului pe care le judecă:** o otravă care le schimbă trece
    prin ea (C − A cerut cu `MARTOR_C.adancime` ar fi scăpat la K07); valorile de pe hârtie se scriu.
- **12.12: 18.1↑h-11 gata pe aceeași ramură** (ADR 0324, pasul al doilea, prima felie): blocul de tăieri în IR (`taieri`),
  citit de toți consumatorii ca programul desfăcut (`src/ir/blocuri.ts`); împachetarea îl poartă prin tablourile lui. Niciun CAM
  nu-l scrie încă. Urmează 18.1↑h-12 (relieful scrie blocuri, programul desfăcut la `Object.is`).
  - **Un consumator care sare mișcările de alt fel (`if (m.tip !== 'rapida' && …) continue`) ar sări un bloc pe tăcute:**
    compilatorul prinde doar `switch`-urile exhaustive. De aceea proba compară fiecare consumator pe blocuri cu el pe programul
    desfăcut, nu se bizuie pe tipuri.
  - **O parte de program doar din blocuri** (după o schimbare de sculă) se probează separat: corpusul n-are una.
  - **Nucleul simulării importă din IR doar tipuri** (paza din `simulare.unghi.test.ts`): o valoare nouă din IR într-un fișier din
    `src/sim/` (afară de animație) cade acolo. Desfacerea blocurilor e singura permisă, cât `blocuri.ts` rămâne fără `Math`. Proba a
    scăpat local fiindcă am rulat doar probele reliefului: un import nou într-un fișier al nucleului cere și `simulare.*.test.ts`.
- **12.12: 18.1↑h-12 gata pe aceeași ramură:** relieful scrie blocuri (o bucată, un bloc), cu programul desfăcut neschimbat
  (amprentele luate pe codul de dinainte). `ultimaPozitie` citește ultimul punct al blocului. Urmează 18.1↑h-13 (consumatorii
  citesc blocurile fără copii mari), apoi 18.1↑h-14 (senderul pe octeți, proba pe emulator).
  - **O probă a ultimei poziții se face pe un relief în pantă:** pe o linie plată, punctele din mijlocul palierului se sar, deci
    blocul are un singur punct, iar primul punct e chiar ultimul (C10 a scăpat pe placa 19).
  - **Pașii vârfului dați oracolului 3D refuză un bloc nedesfăcut:** o probă care ar uita să desfacă ar judeca doar legăturile,
    pe tăcute, și ar trece.
- **12.12: 18.1↑h-13 gata pe aceeași ramură:** simularea, coliziunea, animația, traseul, ieșirea din foaie și tăișul parcurg
  mișcările cu `miscariPeRand` (tăierile unui bloc, într-un obiect refolosit), iar simularea alocă mutările o dată, după ce le
  numără. Pe 3 M de mișcări: simularea 1,5 GB → 244 MB, traseul 586 → 61 MB. Urmează 18.1↑h-14 (postul pe octeți), 18.1↑h-15 (estimarea pe
  octeți) și 18.1↑h-16 (senderul pe octeți, cu proba pe emulator; până la 12.12 numit h-14).
  - **O mișcare dată de `miscariPeRand` nu se ține minte:** tăierile unui bloc vin în același obiect, rescris la pasul următor.
    Un consumator nou citește `m.la` în numere locale; dacă păstrează `m` sau `m.la`, ia doar ultima tăiere.
  - **Memoria unui tablou tipizat nu e în `heapUsed`:** stă în `arrayBuffers`. O măsură care numără doar heap-ul arată simularea
    nouă la „+10 MiB”, deși ține 240 MB de mutări.
  - **O otravă pe cele două treceri ale simulării nu se vede comparând blocurile cu programul desfăcut** (amândouă trec prin
    același cod): se judecă pe probele simulării, cu valori știute.
- **12.12: 18.1↑h-14 gata pe aceeași ramură:** postul scrie pe octeți (`ScriitorProgram`), fără tablou de linii și fără text;
  exportul fără a doua codare, cu octeții transferați. Urmează 18.1↑h-15 (estimarea pe octeți), apoi 18.1↑h-16 (senderul).
  - **Rezultatul postului și programul exportat n-au `text`:** o probă ia `textProgram(r)`; pe firul principal, o citire nouă a
    programului lucrează pe octeți (cum fac începutul fișierului și foile identice), nu decodează programul întreg.
  - **Amprentele postului se iau pe codul de dinainte de felie** (`post.amprente.test.ts`, cu `AMPRENTE_POST=scrie`): o
    schimbare care trebuie să lase programul neatins se judecă pe ele, pe toate contractele și opțiunile.
- **12.12: 18.1↑h-15 gata pe aceeași ramură:** estimarea citește octeții (sau textul) linie cu linie, fără tablou de linii, iar
  porțiunile stau pe câmpuri, în `Float64Array`. Pe 1,5 M de linii: 9,2 s și 294 MB → 4,9 s și 108 MB. Urmează 18.1↑h-16
  (senderul pe octeți, cu proba pe emulator).
  - **O probă a decodării cere un caracter pe care textul îl vede:** în `G1 Yă10`, refuzul vine la `Y` fără număr, înaintea
    lui `ă`, deci o linie citită octet cu octet trecea (T03). Litera trebuie să ajungă în refuz sau în lungimea utilă.
  - **O porțiune e `portiune(e.portiuni, k)`, nu `e.portiuni[k]`:** porțiunile sunt patru tablouri și `length`.
- **12.12: 18.1↑h-16 gata pe aceeași ramură:** senderul încarcă programul pe octeți (începuturile liniilor și barierele, fără
  textul întreg și fără un obiect pe linie); proba pe emulator trece la 1 M (rapid), 10 M și 20 M de linii (complet). Cu ea,
  lanțul compact din ADR 0324 e întreg; plafonul programului urcă doar cu un ADR nou, la cuvântul owner-ului.
  - **Un program încărcat nu mai are `linii`:** se citește cu `textLinie`, `costLinie`, `barieraLinie` și `numar`; o probă care
    vrea toate liniile ia `liniiIncarcate` (`ajutor-sender.ts`), iar una care vrea doar numărul lor, `programDeLinii`.
  - **Probele de 10 M și 20 M rulează doar cu `CNCVS2_COMPLET=1`, pus de `complet.yml` pe pasul „Nivelul rapid”.** O schimbare a
    completului (alt job, alt pas) păstrează variabila acolo unde rulează toate probele: în CI, fără `FELIA` și fără ea, proba
    cade (`probeleMari`, `sender.milioane.test.ts`).
  - **O probă de milioane de linii cere emulatorul fără jurnal** (`new EmulatorGrbl(undefined, { jurnal: false })`) și o
    limită de timp emulat pe măsura programului (`timpMaxim`; implicit, 10 000 s ajung pentru ~1,6 M de linii mici).
  - **Un octet anume se probează chiar el:** cu 0xFF și 0xC4 în probe, `> 0x80` în locul lui `> 0x7f` scăpa (S02).
- **12.12: ADR 0326 propus** (plafonul programului, după lanțul compact), la cererea sesiunii principale: cifrele din CI și din
  container, locul gol pentru măsura owner-ului și întrebarea plafonului (recomandat 12 M, cu condiția măsurii din browser).
  Plafonul rămâne 2 000 000 până la cuvântul owner-ului; linia nu pornește alte felii.
- **12.12: ADR 0326 acceptat, cu b) 12 000 000 și condiția măsurii din browser** (owner-ul, prin sesiunea principală: „mergem cu
  recomandarile tale”). `PLAFON_LINII` se schimbă (18.1↑h-17) abia după trei lucruri: lanțul h-11 … h-16 e în `main` și pe test,
  owner-ul a completat tabelele de măsură, iar măsura îndeplinește condiția. Până atunci, 2 000 000. Rândul măsurii e în fișa
  etapei 3, la owner.
- **12.12: placa 19, „a, a”:** MDF, cu martorul C; podeaua rolului „Relief 3D” la planul zero. Placa o pune deja așa. Schimbarea
  implicitului rolului în aplicație e o felie separată, nepornită: schimbă programele unui rol pus din nou (nu pe ale plăcii, care
  își scrie podeaua), deci vine cu oracolul și cu proba „octet cu octet” pe documentele care își au podeaua scrisă.
- **12.12: 19.1↑l gata pe ramura `wip/19.1l-podea`** (din `main` `4e364a3e`, PR-ul `#202`; ADR 0327, la „a, a” al
  owner-ului pentru placa 19 și „mergi pe (a)” al sesiunii principale): podeaua rolului „Relief 3D” la planul zero. Câmpul
  `podea: 'plan-zero'` în `finisare` și `degrosare`, podeaua socotită în lucrare (`podeaOperatiei`, `src/cam/reliefElement.ts`),
  rolul care o pune, „Podeaua” în panou și în fereastra exportului, perechea refuzată cu podele diferite. **Documentul v43 pe
  ramură, numărul rezervat la unire v47** (renumerotat după celelalte, fără migrări goale). Mișcă mașina: intră după recenzie.
  - **Rolul nu poate ști cât de adânc e relieful:** adâncimea vine din dale, pe care le citește lucrarea. De aceea câmpul spune
    „unde”, iar lucrarea socotește „cât”, cu `adancime` ca margine de jos.
  - **Feliile laserului nu au nevoie de podea:** se opresc oricum la cel mai jos punct al reliefului (otrava L11, echivalentă,
    scoasă cu legarea ei).
  - **O probă „octet cu octet” se face pe documentele care își scriu podeaua:** placa 19 cu 18 + podea dă aurul făcut cu 6.

- **15.12: 19.1↑l-4, podeaua pe v45** (după zonele, v44, din `main` `a4894d12`; ADR 0327, „Unirea pe v45”). Migrarea v44 → v45,
  oracolul și cazurile pe hârtie pe v45, proba `document.v45.oracol.test.ts`, corpusul de aur cu v45 (`ISTORIE`: v45 la
  `3c59ce3`, commit-ul unirii, fiindcă `--istorie` ia sursele versiunii din git).
  - **Probele care țin versiunea curentă se scot din diferența lui `main`:** liniile pe care unirea anterioară le-a mutat
    doar 43 → 44 (`git diff -U0 <main dinainte> <main> -- test`) sunt chiar cele de mutat 44 → 45. Listele scrise de mână
    (`vNPentruApp`, ternarele `PE_V44 ? ridicaPanaLaO(…)`, lanțurile `migreazaV43V44O(…)`) nu cad la tipuri: le arată doar
    suita întreagă (`(a5)`, `(a6)` din `document.oracol.test.ts` au căzut așa, cu fișierele țintite verzi).
  - **Podeaua se socotește după nivelul din jur al zonei**, deci o zonă cu nivel mai jos decât planul zero coboară podeaua
    (cel mult `adancime`).

- **15.12: 18.1↑k, otrăvurile rămase în urmă** (la „da, pornește curățenia otrăvurilor rămase în urmă (cele 45 VOID), cum ai
  propus” al sesiunii principale; ramura `wip/18.1-otravuri`, din `main` `09c53daa`). 45 de ancore VOID în 15 liste: 38
  mutate pe codul de acum, toate prinse (martorul H00 a scăpat), 7 scoase cu motivul în listă. Nicio scăpare în cod.
  - **O otravă mutată strică același lucru:** se alege locul nou al aceluiași calcul (C03 pe nodurile pe două rânduri ale
    benzii, J01 în `reliefElement.ts`), iar motivul se citește în proba căzută, nu doar în „PRINSĂ”.
  - **Când felia care a mutat codul are deja otrava aceleiași stricăciuni, cea veche se scoate cu trimiterea la ea** (B10 din
    `18.1h11.py` e P20 din `18.1h13.py`): două otrăvuri pe același loc nu prind nimic în plus.
  - **Un cod copiat face ancora ambiguă** (bucla `model`, copiată de `maxim`: „apare de 2 ori”); ancora ține atunci ce
    deosebește originalul de copie.
  - **`verifica` pe toate listele liniei, după fiecare unire mare,** prinde ancorele rămase în urmă cât încă se știe de ce s-a
    mutat codul.
