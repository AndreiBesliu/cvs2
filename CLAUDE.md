# CNC Vector Studio, ediția a doua (nume de lucru: `cncvs2`)

Aplicație web profesională de proiectare vectorială și CAM pentru CNC pe lemn, construită de la zero:
desen sau import de vectori → operații (decupare, buzunar, V-carve, gravare, incrustații) → simulare și
verificare → G-code pentru GRBL → trimis la mașină. Pragul minim e mixul ArtCAM (până la Premium 2018) +
DeskProto; peste el construim. Owner: Andrei.

**De ce de la zero:** în proiectul vechi progresul devenise prea greu, iar procesul de dezvoltare părea
haotic. Ținta nu e o aplicație mai simplă, ci una mai bună, făcută corect de la început.

## Stare (08.10.2026)

- **Faza 0: încheiată.** Concluziile sunt în `LECTII.md`. Rapoartele cu surse sunt în `docs/faza0/`, **doar local**:
  sunt ignorate de git, fiindcă repo-ul e public și ele descriu găuri ale aplicației vechi, încă live.
- **Faza 1 (interviul): încheiată pe 06.10.2026.** Toate deciziile sunt în `BRIEF.md`.
- **Faza 2: încheiată pe 07.10.2026.** **`PLAN.md` e aprobat** de owner. Modelul de planșe e **D**, ales pe 08.10 după
  prototip (ADR 0024, `BRIEF.md` §9).
  - `PLAN.md` e autoritatea pentru arhitectură (deciziile T1–T23), pentru ordinea etapelor și pentru regulile de proces
    (§5.1).
  - Dovezile sunt în `docs/faza2/`: sonde, verificări, propuneri (doar istoric), estimare, critici.
  - Deciziile de la aprobare sunt în `PLAN.md` §8.1 și în `BRIEF.md` (§4 proba închisă, §12 laserul).
- **Pasul 0: încheiat pe 07.10.2026** (`PLAN.md` §5.2), fără cod de produs:
  - `docs/PORTARE.md`: verdictele pentru candidații etapelor 1–3. Se aplică la pornirea etapei 1, dacă owner-ul nu
    obiectează; restul candidaților se judecă înaintea etapei lor;
  - `docs/adr/`: ADR 0001–0023, câte unul pe decizie (T1–T23). O decizie se schimbă doar printr-un ADR nou.
- **Etapa 1 e în lucru din 07.10**, pornită la cererea owner-ului („Continua si testez putin mai incolo”), fără alegerea
  A / D. Fișa și jurnalul feliilor sunt în `docs/etape/etapa-01.md`.
  - Gata: 1.1–1.6, 1.7a (documentul fără arbore), 1.7 (documentul v2, varianta D: piese și instanțe, migrarea
    v1 → v2, IndexedDB cu un singur scriitor, lista de vectori), 1.8 (pânza), 1.9a (placa 1, programele A și B), 1.9b–c
    (canalul, exportul din aplicație) și 1.10 (ieșirea din foaie: avertisment în bara de jos, confirmare la export,
    `BRIEF.md` §16.3).
  - 1.9 încheiată pe 08.10: exportul Firestore de pe proiectul de test e făcut (owner-ul, în bucket-ul
    `cncvectorstudio-test-backup`, `us-central1`), iar adresa principală de test servește aplicația nouă:
    `npm run build && node scripts/publica-test.ts` (doar hosting). `public/sw.js` oprește workerul aplicației vechi.
  - Rămâne placa 1, tăiată de owner.
- **Etapa 2 e în lucru din 08.10** (fișa: `docs/etape/etapa-02.md`), pornită înaintea plăcii 1 la cuvântul owner-ului.
  Gata: 2.1 (gărzile offsetului), 2.2 (operațiile în document: schema v3, ADR 0025) și 2.3a (regiunea păstrată și
  invarianta 2, ADR 0026), 2.3b (sensul de tăiere, ADR 0027, documentul v4), 2.4 (urechile, ADR 0028, documentul v5)
  2.5a (rampa, ADR 0029, documentul v6), 2.5b (intrările și ieșirile, ADR 0030, documentul v7), 2.5c (intrările cu
  rampă, ADR 0031), 2.6 (degajările dog-bone / T-bone, ADR 0032, documentul v8), 2.7a (biarcele, ADR 0033), 2.7b
  (forma „cale”, ADR 0034, documentul v9) și 2.7c (ușa SVG și importul, ADR 0035). Felia 2.7 s-a împărțit în 2.7a–2.7d
  (fișa), încheiată cu 2.7d (regula `nonzero` la ușă, ADR 0036: aranjamentul exact, fără PathKit); apoi 2.8a (carcasa
  interfeței, prototipul B, ales de owner), 2.8b (fișierele lăsate pe planșă) și 2.8-0 (loc în pachetul de pornire).
  **2.3c (contururile deschise, ADR 0037, documentul v10) încheiată pe 16.10**, în sub-feliile 2.3c-0…6 (fișa: pe linie,
  pe stânga / dreapta, despărțirea foii marcată de om, ușa SVG cu liniile deschise, două recenzii, otrăvurile). Urmează
  2.8 (stratul WebGL2 și panoul de proprietăți): 2.8c (panoul editabil) și 2.8d (traseul pe pânză) gata pe 16.10; 2.8e
  (probele independente) gata pe 17.10: 2.8 încheiată, etapa 2 are toate feliile gata. **Fișa plăcii 2 (2.10) gata pe 16.10** (`docs/etape/placa-02.md`);
  rămâne tăierea ei, de owner, după placa 1.
- **Etapa 3 e în lucru din 16.10** (fișa: `docs/etape/etapa-03.md`), după ce etapa 2 și-a terminat feliile fără agenți.
  Cu plăcile 1 și 2 netăiate, `PLAN.md` §4.6 (punctul 7) cere felii fără mașină: întâi observabilitatea (P0), apoi
  senderul, după prima placă tăiată. **3.1 (jurnalul de erori pe server, ADR 0039)** gata pe 16.10: funcțiile `cncvs2`
  (`functions/`, Node 24, codebase separat de cel vechi), `npm run test:emulator`, `npm run publica:functii` (doar pe test).
  **3.3 (personalul, fila Erori, Diagnoza; ADR 0040)** gata pe 16.10: pagina `/admin` pe instanța de test (login Google,
  rolul din `staff/{uid}`), regulile noi publicate, TTL de 90 de zile; `npm run publica:functii` duce funcțiile, regulile și
  indecșii. **3.4a (backup-ul zilnic și marcajele de rulare, ADR 0041)** gata pe 16.10: joburile programate pe test, prima
  rulare pe 17.10 la 03:00 / 05:00. **Loc în pachetul de pornire (ADR 0042)** gata pe 17.10: pornirea 99,1 → 92,3 / 100
  kB, ușa unui proiect salvat plafonată (8 kB). **3.2 (raportorul de erori din client, ADR 0043)** gata pe 18.10: erorile
  ajung în `errorLogs` (pe test: 200 cu token, 401 fără), App Check înregistrat pe test. **3.4b (publicarea pe live, ADR 0044)**: partea fără
  conturi gata pe 18.10 (amprenta `meta/deployment`, `node scripts/publica.ts --instanta test`, workflow-ul `publica`); pe test,
  workflow-ul publică din GitHub (WIF, mediul `test`); pentru live rămân scriptul și mediul `live` (înaintea lui 3.9). **PWA offline
  (ADR 0045, adusă din etapa 4)** gata pe 18.10: aplicația pornește fără rețea de la a doua încărcare, actualizarea e oferită.
  **Estimarea timpului jobului (ADR 0046, adusă din etapa 4)** gata pe 18.10: modelul planificatorului GRBL 1.1h pe G-code-ul
  exportat, profilul mașinii ca date (`src/ir/masina.ts`; `$$` lipit în dialog), rezumatul pe operație și pe sculă în dialogul
  exportului; oracolul independent în `test/oracles/timp.ts`; comparația cu cronometrul vine cu plăcile 2 și 3. Pe 19.10,
  timpul apare și lângă traseu, după fiecare calcul (tasta T), iar `$$`-ul lipit e comun traseului și exportului.
  **Simularea, nucleul CPU, felia 1 din 2 (ADR 0047, adusă din etapa 4)** gata pe 19.10: `src/sim/` (câmpul pe dale de
  16 × 16 în atlas, calculul exact pe celulă cu freza plată, bila și V-ul, trigonometria proprie), bazinul `src/jobs/`
  (rândurile de dale r mod N), oracolul independent `test/oracles/simulare.ts`; amprenta Node = Edge e poartă în e2e;
  harta adâncimilor, volumul și adâncimea în dialogul exportului. **Felia 2 (ADR 0057)** gata pe 24.10: vederea 3D (butonul
  „3D” din extensia barei; `src/app/Vedere3D.tsx`, la cerere), relieful din benzi (`reliefPentru`, blocul 1–16), simularea prin
  bucata calculului exportului (`programSimulare`, `simuleazaRelief`), fereastra de 0,1 mm la apropiere.
  **Manualul utilizatorului (ADR 0058)** gata pe 24.10: `docs/manual/ro.md` și `en.md`, generate în `manual/*.json` (în
  precache), deschise din meniul contului (rândul „Manualul”, ADR 0120) sau cu F1 (după context). **Un buton, o acțiune sau o etichetă nouă cere capitolul ei în ambele
  limbi** (`%% acopera:`), altfel `test/unit/manual.test.ts` cade; o tastă nouă intră în capitolul scurtăturilor.
  **Selecția cu dreptunghi (ADR 0059)** gata pe 24.10: spre dreapta fereastra, spre stânga intersecția (conturul atins),
  Shift adaugă; gestul în modulul editării (`Editare.tsx`, captură înaintea pânzei), geometria în `src/geom/cadru.ts`.
  **Rigla pe marginea foii (ADR 0060)** gata pe 24.10: lungă cât foaia, mutată cu ea, și pe sub bare și panouri (cererea
  owner-ului); linia de cotă pentru formele care ies din foaie (`pozitiaRiglelor`, `cotePeste` în `src/canvas/gradatii.ts`).
  Din 29.11 (felia 6.W↑, la cererea owner-ului; unită în `main` pe 29.11, `4fb5d741`), fiecare riglă își scrie și capătul:
  lățimea, respectiv înălțimea foii, și când nu cad pe o gradație rotundă (`capatRigla`, `subCapat`: eticheta gradației
  de sub capăt se sare).
  **Copierea în rețea și pe cerc (ADR 0061)** gata pe 24.10: `document.copiaza-in-retea`, un pas, piese independente; panoul
  din extensia barei (secțiunea Copiere), cu verdictul comun acțiunii (`motivCopiereRetea`); calculul pur în `src/model/retea.ts`.
  **Editarea nodurilor (ADR 0062)** gata pe 24.10: unealta Noduri (N), prin `document.forma` (nimic nou în pornire); mutarea cu
  lipirea, nodul nou exact pe linie, arc și cubică, scoaterea doar dintre linii; calculul pur în `src/model/noduri.ts`.
  **Unealta Pen și tipurile nodurilor (ADR 0063)** gata pe 24.10: Pen-ul (B) prin `document.deseneaza`; colț / curbă pe ambele
  părți / pe o parte, deduse din mânere (fără schemă nouă), schimbate din bara de sus în unealta Noduri; arcele nu primesc mâner.
  **Offsetul în desen (ADR 0064)** gata pe 25.10: panoul din extensia barei, motorul CAM (`offsetInchis`), adus la cerere;
  formele noi prin `document.deseneaza`, care primește și o listă (un pas). Pornirea neschimbată.
  **Înclinarea (ADR 0065)** gata pe 25.10: `fel: 'inclinare'` în `document.transforma`, exactă în geometrie (W⁻¹·H·W), arcele
  refuzate; panoul din secțiunea Oglindire; panourile extensiei = o singură stare (`panou`).
  **Copierea de-a lungul unei curbe (ADR 0066)** gata pe 25.10: felul `curba` al rețelei, curba = ultima formă aleasă (Shift +
  clic); locurile la distanțe egale pe lungime (`src/model/curba.ts`). Rândul „Transformare și copiere” e complet.
  **Booleanul (ADR 0067)** gata pe 25.10: Unește / Scade / Intersectează pe două forme închise, prin cavalier (`booleanContururi`
  în fațada `geom/offset.ts`); rezultatul le înlocuiește într-un pas (`document.deseneaza` cu `sterge` și `gauri`).
  **Orice nod își schimbă tipul (ADR 0068)** gata pe 25.10: arcele vecine devin cubice la cerere (sub 0,001 mm), unealta Noduri
  editează fiecare contur al pieselor compuse (`document.forma` cu `nodEditat`). Urmează testul pas cu pas al owner-ului.
  **Buzunarul (ADR 0069, adus din etapa 5)** gata pe 25.10, cât owner-ul face testul, pe un canal de previzualizare: documentul
  v11 (`tip: 'buzunar'`, `pasLateral` ≤ D / 2); inelele paralele cu conturul, dinăuntru în afară (`src/cam/buzunar.ts`); o
  singură freză. **Insulele (ADR 0073)** gata pe 25.10: buzunarele de aceeași adâncime de pe foaie sunt unul singur, citit
  par-impar, peste piese (`offsetRegiune` în fațada offsetului); cu altă adâncime, treaptă.
  **Oracolul independent al buzunarului (felia 5.1↑b)** gata pe 31.10: `test/oracles/buzunar.ts`, scris de o sesiune nouă doar
  din ADR-uri, judecă G-code-ul exportat (pasul pe trecere, peretele și insulele, acoperirea și pasul lateral, sensul,
  coborârea, frezele de rest, liniile paralele), pe corpusul CAM și pe cazurile pe hârtie din `test/oracles/buzunar.cazuri.ts`
  (un caz nou = documentul și valorile lui pe hârtie, acolo). **Partea de ușă a documentului v11–v18 (felia 5.1↑c)** gata pe
  01.11, rescrisă de o sesiune independentă doar din ADR-uri: secțiunea „Documentul v11–v18” de la finalul lui
  `test/oracles/document.ts` (peste partea v1–v10), cazurile pe hârtie la finalul lui `test/oracles/document.cazuri.ts`, proba
  cu ușa aplicației în `test/unit/document.v22.oracol.test.ts` (din 08.11, cu incrustațiile din v20–v22) și, pentru v23 (literele
  plăcuțelor, 11.4↑, în `main` din 13.11), în `test/unit/document.v23.oracol.test.ts`. **Un câmp nou al documentului
  (v43; v42, cu `lungimeLibera` și `coada` pe frezele operațiilor, ADR 0392, e în `main` din 07.12; v41, cu operația `textura`, ADR 0307, e în `main` din 05.12; v40, cu finisarea și degroșarea pe un model 3D, ADR 0350, e în `main` din 05.12; v39, cu `perna` pe teșire, ADR 0306 §4, e în `main` din 30.11; v38, cu forma `model` a elementului, ADR 0350, și v37, cu `reteta` pe un strat de relief, ADR 0325, sunt în `main` din 30.11; v36, cu operația `tesire`, v35, cu `incrucisari`, și v34, cu `canelura`, ADR 0306, sunt în `main` din 30.11; v33, cu `decalare` pe operație, ADR 0306, e în `main` din 29.11; v32, cu forma `profil` a frezei, ADR 0304, e în `main` din 27.11; v31, cu forma toroidalei, ADR 0303, din 27.11; v30, cu degroșarea reliefului, ADR 0313, din 26.11; v29, cu finisarea reliefului și freza bilă, ADR 0312, din 25.11; v28, cu forma `relief`, ADR
  0310, din 24.11; v27, cu `biblioteca`, `regim` și `tais` pe frezele
  operațiilor, ADR 0300) intră acolo, ca rangul și incrustația:** rândul
  lui în `CAMPURI_NOI_O` (ciocnirea migrării), judecata în `problemeOperatieO`, frontierele pe hârtie, iar probele care țin
  versiunea curentă se mută pe ea (`schema: 23` în probe; oracolele CAM primesc versiunea nouă cum le primesc pe v21 și v22,
  de exemplu `test/oracles/regiune.ts`). **Și în corpusul de aur
  (ADR 0121):** adăugirea versiunii în `scripts/corpus-documente-reteta.ts` (`ADAUGIRI`), rândul ei în `ISTORIE`
  (`scripts/corpus-documente.ts`, iar versiunea dinainte primește ultimul ei commit), apoi `node scripts/corpus-documente.ts
  --istorie` și `node scripts/corpus-documente.ts` (ieșirile așteptate), cu diferența lor citită în commit. Ușa curentă refuză
  singură o versiune neîntreagă (ADR 0070 §2; divergența găsită de oracol, reparată în aceeași felie). Ușa unui proiect salvat e
  despărțită (ADR 0070): la pornire doar `usaCurenta.ts`, migrările (`migrari.ts`) doar pentru un document vechi; pornirea cu
  ușa 98,6 / 100 kB (~1,4 kB liberi).
  **Testul pas cu pas, în aplicație (ADR 0072)** gata pe 25.10: butonul Test din extensie (în afara instanței live; din 31.10,
  la cererea owner-ului, fără buton: se deschide la adresa cu `?test`), pașii în
  `docs/tutorial/unelte-desen.md` (generați în `dist/tutorial/`), poza planșei compusă local, raportul HTML descărcat; totul în
  browser (IndexedDB `cncvs2-test`); bucata `TestPasCuPas` e doar online, cu plafonul ei (12 kB), în afara totalului (330 kB din 25.10, ADR 0075).
  **Tasta fiecărei unelte pe butonul ei** gata pe 25.10 (cererea owner-ului): litera în colțul dreapta-jos (`TASTA_UNELTEI`, din
  aceeași hartă ca scurtăturile).
  **Testul owner-ului făcut pe 25.10** (29 de pași bine, 2 nemarcați). **Remedierile din notele lui (ADR 0074)** gata pe 25.10:
  clicul alege conturul cel mai apropiat, apoi forma cea mai mică; colțurile offsetului din desen ca originalul (implicit) sau
  rotunjite (`src/geom/colturi.ts`); copierea pe curbă pe ea / la stânga / la dreapta; Pen: dublu clic închide, anularea în
  desen, Ctrl+Shift+Z redeschide; Alt și C unesc mânerele; cronologia roadmap-ului cu feliile aduse (↑N). **Coborârea în buzunar
  (ADR 0076, documentul v12)** gata pe 25.10: plonjare (implicit), rampă pe inel, zigzag sau elice, cu unghiul, lungimea și
  raza în fereastra exportului (`src/cam/coborare.ts`); elicea care nu încape coboară pe inel, cu avertisment. **Progresul
  etapelor viitoare în cronologie (ADR 0077)** gata pe 25.10: bara unei etape fără fișă se umple din rândurile de prag pe care
  le închide (coloana „Închide” × `ACOPERIRE`); un rând nou în prag schimbă cronologia la build. **Înclinarea formelor cu arce
  (ADR 0078)** gata pe 25.10: bifa „Arcele devin curbe” în panou, cercul devine elipsă, sub 0,001 mm după înclinare. **Emulatorul
  GRBL 1.1h (ADR 0079, felia 3.5a)** gata pe 25.10: fixtura senderului în `test/emulator/` (numără ce primește), 100 000 de
  linii fără pierderi, programele plăcilor 1 și 2 rejucate; owner-ul: etapa 3 continuă fără placă (chenarul Transformării, mai
  târziu). **Fluxul senderului
  (ADR 0080, felia 3.6a)** gata pe 26.10: `src/machine/` (`program.ts` încărcarea și refuzurile, `raspunsuri.ts` rapoartele pe N
  axe, `flux.ts` mașina de stare pură, `pas(stare, eveniment)`), probat pe emulator. **Panoul mașinii (ADR 0081, felia 3.6b)** gata pe 26.10:
  sesiunea (`src/machine/sesiune.ts`), portul Web Serial, mașina simulată doar pe test (`MasinaSimulata`, doar online), panoul în
  docul din dreapta (`vedere.masina`). **Jog-ul, zero-ul și palparea Z (ADR 0082, felia 3.7a)** gata pe 26.10, pe mașina simulată:
  procedurile pure (`src/machine/proceduri.ts`), zero-ul și palparea în WCS-ul programului, WCS-ul activ citit (`$G`), starea
  modală pusă la loc după palpare; placa simulată la Z −25. 3.7b (aceleași pe mașină) cere placa de contact a owner-ului.
  **Postul familiei GRBL (ADR 0083, felia 3.8a)** gata pe 26.10: contractele grblHAL și FluidNC (`src/post/contracte/`), inch cu
  5 zecimale, schimbarea sculei ca eveniment în IR (`schimba-scula`), cu 4 strategii și blocul de după `M6`, probată prin sender
  pe emulator. **Joburile cu mai multe freze (ADR 0084, felia 3.8b)** gata pe 26.10: freza pe fiecare rând al exportului (T, Ø),
  jobul CAM cu diametrul fiecărei tăieturi, ordinea programului grupată pe freză în clasă (`grupeazaPeScula`; lista documentului
  rămâne contractul), simularea peste schimbări (`apoi`), estimarea cu opririle senderului, fișierele separate numerotate.
  **Dicționarul codurilor controlerului (ADR 0085, felia 3.6c)** gata pe 26.10: `error:N` / `ALARM:N` explicate în panoul mașinii
  (un card sub stare: ce, unde, ce faci, butoanele), după tabelul familiei controlerului (`src/machine/coduri/`, numerele din
  sursele firmware-ului; familia din banner și `$I`); textele, date în precache (`coduri/*.json`, generate la build), nu JavaScript;
  deblocarea după o alarmă care pierde poziția cere confirmarea. **Un cod nou al unui controler = rând în tabel + text în ambele
  limbi** (proba numerelor din `test/unit/coduri.test.ts` se schimbă doar cu sursa citată).
  **Mesajele modulelor la cerere, ca date (ADR 0086, felia 3.K)** gata pe 26.10: textele editării, exportului, mașinii,
  importului, carcasei, traseului și simulării stau în `mesaje/<modul>.json` (generate din `src/i18n/<modul>.en.ts` / `.ro.ts`,
  în precache), nu în JavaScript; totalul 328,2 → 304,3 / 330 kB. **Un modul nou la cerere care folosește aceste texte exportă
  `mesaje = mesajeGata()` și se încarcă cu `.then(cuMesaje)`** (compilatorul cere exportul); `/admin` și testul pas cu pas
  rămân în cod (dicționarele de bază sunt date din 28.10, ADR 0095).
  **Găurirea (ADR 0087, documentul v13, adusă din etapa 5)** gata pe 26.10: `tip: 'gaurire'` pe cercuri (`src/cam/gaurire.ts`):
  cercul cât freza (± 0,02 mm) ciocănit în centru, cu `retragereCompleta` (ieșirea la al N-lea pas), cel până la 2·D în elice
  pe perete, restul refuzat; doar G0–G3, fără ciclurile fixe; în fereastra exportului doar pe rândurile numai cu cercuri.
  **Exportul 2D, DXF R2007 și SVG (ADR 0088, adus din etapa 9)** gata pe 26.10: „Exportă vectori” în extensia barei; scriitorii
  proprii în `src/io/` (`vectori.ts`, `dxfExport.ts`, `svgExport.ts`), la cerere; straturile = rolurile. **Oracolul independent
  e Python** (`test/oracles-py/export2d.py`, ezdxf 1.4.4, în CI în jobul `oracol-export2d` al nivelului rapid; local: `python -m venv .tmp/venv-export2d`, apoi
  `pip install -r test/oracles-py/requirements.txt`), pe corpusul din `scripts/export2d-corpus.ts`: un caz nou = descrierea în
  corpus + valorile pe hârtie în oracol. **PDF și EPS (ADR 0089)** gata pe 27.10: arcele din cubice sub 0,001 mm (`cubice.ts`),
  PDF 1.5 cu straturi OCG, EPS fără straturi; oracolul: PyMuPDF, un cititor direct al EPS-ului și Ghostscript (CI: `apt`; local:
  `.tmp/eps2pdf.cjs` cu `@jspawn/ghostscript-wasm` despachetat în `.tmp/gs-wasm`). DXF R12 doar dacă un program îl cere.
  **V-carve-ul (ADR 0090, documentul v14, adus din etapa 8)** gata pe 27.10: freza are o formă (`scula.forma`: `v` cu unghiul;
  lipsă = plată), aleasă pe rândul exportului; `tip: 'vcarve'` pe contururi închise, citite par-impar ca o regiune; axa medială în
  `src/cam/axaMediala.ts` (Delaunay pe eșantioane, `delaunator` + `robust-predicates`, raza recalculată exact), traseul în
  `src/cam/vcarve.ts`; probele: oracolul simulării cu conul V, față de suprafața ideală −min(D, d·cot(θ/2)) pe hârtie.
  **Fundul plat cu freza dreaptă (ADR 0091, documentul v15)** gata pe 27.10: `fundPlat: { scula, pasLateral }` pe V-carve;
  întâi freza dreaptă (buzunarul pe fiecare nivel, în {d ≥ L·tan(θ/2) + 0,002}), apoi V-ul, cu axa doar unde ea n-ajunge și inele
  dese (creasta 0,05) în colțuri; prima sculă a programului e prima montată. Probele: oracolul judecă programul tăiat la
  `T… M6`, pe sculă, cu suprafețele unite prin minim.
  **Gravarea pe linie cu freza în V și gravarea inteligentă (ADR 0092, documentul v16)** gata pe 27.10: vârful plat al frezei în
  V (`scula.forma.varf`, freza de gravare), în simulare (`src/sim/nucleu.ts`, conul trunchiat) și în CAM; freza în V doar pe linie
  sau în V-carve (pe o parte, într-un buzunar, la găurire, refuzată: teșirea e a etapei 16); direcția pe linie (`directie`: invers,
  cel mai scurt drum); gravarea inteligentă = V-carve-ul cu fundul plat și freza de gravare. Oracolul simulării n-are un V cu vârf:
  freza i se dă ca sculă de profil.
  **Frezele de rest (ADR 0093, documentul v17)** gata pe 27.10: `rest` pe buzunar și pe fundul plat; fiecare freză mai mică doar
  unde cea dinainte n-a ajuns (`src/cam/rest.ts`: inelele ei la peste R_a − R de zona centrului celei dinainte), pe aceleași treceri;
  fundul plat al V-carve-ului (gravarea inteligentă) cu mai multe freze drepte. Totalul 328,0 / 330 kB: strâmt.
  **Strategia paralelă a buzunarului (ADR 0094, documentul v18)** gata pe 27.10: `strategie: { fel: 'paralel', unghi }`; liniile
  în zigzag (`src/cam/paralel.ts`), apoi trecerea de profil pe margine; aceeași acoperire ca inelele. **Totalul 329,2 / 330 kB: o
  felie nouă cu cod în plus cere întâi loc în pachet** (owner-ul decide: plafonul sau mutarea unui modul la cerere).
  **Dicționarele de bază ca date (ADR 0095)** gata pe 28.10: `mesaje/ro.json` și `mesaje/en.json`, aduse de `incarcaLimba`
  înaintea primei randări (aceeași rezervă, același ecran „fără texte”), `/mesaje/**` fără cache pe Hosting. **Totalul 325,0 /
  330 kB, pornirea 96,2 (cu ușa 99,7: strâmt).** Pârghiile mai mari (workerul PWA fără Workbox ~4 kB, Preact ~55 kB) sunt
  decizii ale owner-ului.
  **Plafonul total 400 kB (ADR 0096, decizia owner-ului) și progresul instalării (ADR 0097)** gata pe 28.10: cât workerul nou
  se instalează, bara de jos arată „Se descarcă versiunea nouă: N %” (la prima vizită, „Pregătesc lucrul offline: N %”), apoi
  oferta; procentul vine din mărimile scrise în manifest (`marime`, cerute de poarta build-ului), adunate de pluginul
  `src/pwa/progres.ts`; fila ascultă înaintea lui `register()` (care stă la coadă cât instalarea găsită de navigare).
  **Totalul 326,1 / 400 kB, pornirea 96,3 (cu ușa 99,8 / 100: strâmt).**
  **Harta importurilor (ADR 0098)** gata pe 28.10: bucățile se importă după nume stabile (`build.chunkImportMap`), traduse de
  harta din `index.html`, deci o publicare redenumește doar bucățile schimbate (înainte: ~72 % din octeți la fiecare publicare).
  **Harta e un script inline: amprenta ei intră în CSP** (meta-ul, scris în `generateBundle`, și antetul scris de publicare din
  `dist/index.html`); orice alt script inline e refuzat. Versiunea stă în `<meta name="cncvs2-versiune">` (`shared/versiune.ts`),
  nu în JavaScript. Poarta: un build cu altă versiune schimbă doar `index.html` și `sw.js`.
  **Animația traseului (ADR 0099, adusă din etapa 5)** gata pe 28.10: „Animează” lângă timpul jobului; panoul (rulează / pauză,
  pașii, viteza, glisorul, citirile) și freza cu drumul parcurs pe pânză (`src/canvas/StratAnimatie.tsx`, montat de stratul
  traseului); timpul fiecărei mișcări din estimarea planificatorului pe liniile postului (`liniiMiscari`, suma = timpul din
  cip); modelul pur în `src/sim/animatie.ts`, playerul în `src/ui/actiuniAnimatie.ts`. **Pornirea cu ușa 99,9 / 100 kB:**
  fiecare bucată nouă la cerere, comună mai multor module, adaugă un nume în lista de preîncărcare din pornire.
  **Plafonul pornirii 110 kB (ADR 0100, decizia owner-ului) și importul DXF (ADR 0101, adus din etapa 9)** gata pe 28.10:
  „Importă SVG / DXF…” citește DXF-ul ASCII (`src/io/dxf.ts`, cititor propriu): unitățile din $INSUNITS (lipsă: mm, cu
  alegerea în dialog), entitățile cu OCS-ul (0, 0, ±1), blocurile (INSERT, MINSERT, stratul 0 moștenit), spline-urile în
  Bézier exact (forma polară, și periodice), bucățile deschise legate capăt la capăt pe același strat; desenul stă unde e în
  fișier (`pozitie: 'fisier'`), cu stratul ca nume. Verificările căii (plafonul, praful, linia fără arie) sunt comune ușilor,
  în `src/io/caleImport.ts`. **Corpusul DXF e Python** (`test/oracles-py/dxf_import_corpus.py`, ezdxf): un caz nou = entitatea
  în generator + valoarea pe hârtie, verificată acolo față de ezdxf, apoi `test/fixtures/dxf/` regenerat și comis. **Pornirea
  96,5 (cu ușa 100,0 / 110 kB), totalul 338,3 / 400.**
  **Scalarea pieselor cu arce plate (ADR 0102)** gata pe 28.10: arcul care ar trece de 10 m la mărire devine cubice (sub
  0,000001 mm), refuzul ușii se spune lângă mânere. **Degruparea (ADR 0103)** gata pe 28.10: o piesă-grup se desface în
  câte o piesă pe contur (butonul de lângă boolean, meniul de clic dreapta, Ctrl+Shift+G), cu G-code-ul neschimbat; comanda
  `degrupeaza` / `regrupeaza` e liniară. **Pornirea 97,1 (cu ușa 100,6 / 110 kB), totalul 341,0 / 400.**
  **Importul PDF și AI (ADR 0104)** gata pe 29.10: „Importă SVG / DXF / PDF / AI…” citește o pagină a unui PDF (și AI-ul
  de la Illustrator 9, care e PDF), aleasă din listă, cu un cititor propriu (`src/io/pdfObiecte.ts`, `src/io/pdf.ts`):
  desenul unde era pe pagină, straturile ca nume, textul și imaginile sărite, PostScript-ul și fișierele protejate refuzate.
  **Corpusul PDF e Python** (`test/oracles-py/pdf_import_corpus.py`, PyMuPDF): un caz nou = desenul în generator + valoarea
  pe hârtie, verificată acolo față de MuPDF, apoi `test/fixtures/pdf/` regenerat și comis. **Fișierele stau împreună** în
  bara de sus (importul, „Exportă vectori”, „Exportă G-code”; controlul `vectori` al aranjamentului, umplut de editare).
  **Pornirea 97,2 (cu ușa 100,7 / 110 kB), totalul 349,7 / 400.**
  **Textul (ADR 0105, felia 7.1↑, adusă din etapa 7)** gata pe 29.10: unealta Text (X), cititorul TrueType propriu
  (`src/text/`), înălțimea majusculei verificată pe H, blocul editabil pe rădăcina piesei (legat de contururi prin amprentă,
  nu o schemă nouă), Roboto și Droid Serif incluse (`public/fonturi/`, Apache 2.0, în precache). **Corpusul textului e
  Python** (`test/oracles-py/text_corpus.py`, fontTools): un caz nou = așezarea în generator, apoi `test/fixtures/text/`
  regenerat și comis. **Pornirea 97,4 (cu ușa 100,9 / 110 kB), totalul 358,6 / 400.**
  **Fonturile omului (ADR 0106, felia 7.2↑)** gata pe 29.10: „Fonturile mele” (încărcate: TTF, OTF / CFF, TTC, WOFF;
  ținute în browser, IndexedDB `cncvs2-fonturi`), fonturile sistemului (Local Font Access, cu permisiunea din clic) și Google
  Fonts (funcția `fonturiGoogle`, fără cheie: metadatele publice și CSS API v2; fișierul TTF îl descarcă browserul din
  `fonts.gstatic.com`, permis în CSP); cititorul: CFF (și CID), TTC, `cmap` 12 / 6 / simbol, `kern` vechi, Extension;
  **majuscula = vârful lui H** (nu `sCapHeight`). Blocul ține id-ul fontului (`f:` amprenta, `g:` Google, `s:` PostScript)
  și numele lui. Pe cele 566 de fețe ale mașinii, 557 identice cu fontTools (sonda locală, `.tmp/sonda_fonturi_sistem.py`).
  **Pornirea 97,4 (cu ușa 100,9 / 110 kB), totalul 370,5 / 400.**
  **Textul pe curbă și proba fonturilor (ADR 0108, felia 7.3↑)** gata pe 29.10: cu unealta Text, un clic lângă conturul
  unei forme pune ancora pe el și textul urmează curba (literele întregi, rotite sau verticale; deasupra, pe linia de bază,
  centrat, dedesubt, la o distanță; partea cealaltă; întins pe toată curba); curba stă în blocul textului, în sistemul
  piesei (`src/text/peCurba.ts`, `parcurgere` și `pozitiePeCurba` în `src/model/curba.ts`). **Corpusul pe curbă e Python**
  (`pe_curba` în `test/oracles-py/text_corpus.py`, `test/fixtures/text/pe-curba.json`): un caz nou = rândul în
  `CAZURI_CURBA`, apoi fixtura regenerată și comisă. Fereastra fonturilor („Adaugă fonturi…”) are textul de probă: contururile
  aplicației pentru fonturile omului și ale sistemului, fețele de afișare Google înainte de descărcare (CSS API v2 din
  browser, `fonts.googleapis.com` / `fonts.gstatic.com` în CSP). Urmează în etapa 7: fonturile cu o singură linie (instanțele
  fonturilor variabile, gata în 7.4↑). **Pornirea 97,4 (cu ușa 100,9 / 110 kB), totalul 374,4 / 400.**
  **Calculul CAM în bazinul de workere (ADR 0109, felia 4.A↑, adusă din etapa 4)** gata pe 30.10.
  - **Ce s-a mutat în worker:** exportul (CAM-ul, postul, SHA-256, rezumatul, mutările simulării), „Arată traseul”, timpul
    din cip și programul vederii 3D se calculează în workerul CAM (`src/jobs/lucratorCam.ts`, bazinul `src/jobs/bazinCam.ts`,
    codul în `src/jobs/calculCam.ts` și `rezumat.ts`). Pe firul principal, pânza nu mai îngheață.
  - **Workerul:** câte unul pe calcul, oprit la capăt. Un document schimbat anulează calculul traseului.
  - **Programul IR** vine împachetat și transferat (`src/jobs/impachetare.ts`).
  - **Același G-code, octet cu octet:** corpusul `test/unit/ajutor-corpus-cam.ts`, plăcile, Edge față de Node.
  - **În Node (testele),** același calcul în proces, prin `structuredClone`. La build, ramura aceea dispare
    (`__CNCVS2_CONSTRUIT__`), iar poarta cere CAM-ul doar în worker.
  - **Un calcul greu nou** intră în `src/jobs/calculCam.ts`, ca cerere a protocolului (`protocolCam.ts`), nu pe firul
    principal.
  - **Edge și Node** diferă pe ultimul bit al funcțiilor matematice. Dublele CAM-ului diferă cu cel mult 4,65e-7 mm, sub
    rotunjirea G-code-ului.
  - **Plafonul total e 450 kB** (decizia owner-ului; 500 kB din 02.11, ADR 0122): workerul are copia lui de cavalier și
    de geometrie.
  - **Pornirea 97,3 (cu ușa 100,8 / 110 kB), totalul 411,8 / 450.**
  **Centrarea pe foaie (ADR 0110, felia 6.S↑)** gata pe 30.10, din notița 2 a owner-ului din 28.10: „Centrează pe foaie” în
  secțiunea Aliniere (`centru-foaie` în `src/geom/aliniere.ts`): centrul cutiei comune a selecției în centrul foii, pe ambele
  axe, toate formele cu aceeași deplasare (un bloc). Notițele 1 și 3 rămân la owner (istoricul cu excepții, alinierea ca bloc
  pentru celelalte feluri, gruparea).
  **Rolul de tăiere din panou și traseul la zi (ADR 0112, felia 5.8↑, adusă din etapa 5)** gata pe 31.10, din cererea owner-ului
  din 28.10: în panoul de proprietăți, secțiunea **Tăierea** (rolul, adâncimea, pasul), pentru oricâte forme alese; rolul e al
  piesei întregi (`document.rol`, calculul pur în `src/model/rol.ts`): pe o literă cu goluri, exteriorul taie conturul pe afară
  și golurile pe dinăuntru, V-carve-ul și buzunarul o singură operație; lista oferă doar ce se potrivește tuturor formelor
  alese; freza în V doar pe linie și în V-carve (V60 sau plată, cu același diametru). **Cât e arătat, traseul se calculează din
  nou singur** după fiecare schimbare (300 ms fără altă schimbare), deci probele care schimbă documentul cu traseul arătat
  așteaptă calculul nou, nu cipul „vechi”. Imbricarea are o singură judecată (`src/geom/imbricare.ts`, candidații de la
  apelant). Din 5.8↑b, V-carve-urile unei piese cu aceleași valori sunt o singură regiune, oricâte
  operații (schimbă ADR 0090). Din 5.8↑c, rolul V-carve pune adâncimea cel mult cât conul frezei (`inaltimeConV`). **Pornirea 97,6 (cu ușa 101,1 / 110 kB), totalul 414,8 / 450 (după unirea cu sugestia din editor).**
  **Importul EPS și AI ≤ 8 (ADR 0115, felia 9.5↑, adusă din etapa 9)** gata pe 31.10, după decizia din 07.10 („cititor propriu,
  limitat”): „Importă SVG / DXF / PDF / AI / EPS…” citește EPS-ul (și binarul DOS) și AI-ul de dinainte de Illustrator 9; ușa
  se alege după antet (`formatDupaAntet`: PostScript față de `%PDF-`; un `.ai` de la Illustrator 9 e PDF). Cititorul
  (`src/io/eps.ts`, lexicul în `src/io/psLexic.ts`) execută un program PostScript în linie dreaptă (procedurile definite, cu
  `bind`; matricele, `gsave`, căile, pictarea); **buclele și condițiile se refuză cu operatorul** (`control`), la fel
  operatorii lipsă (`operator`, de exemplu `arc`) și EPS-urile de la Illustrator 9 (`ai-nou`). Un AI ≤ 8 se citește după
  nume: prologul și setup-ul sărite, operatorii AI, calea compusă, straturile ca nume. Desenul stă unde e în fișier (ca la
  DXF); textul, imaginile (cu datele lor) și umbririle se sar, numărate. **Corpusul EPS e Python**
  (`test/oracles-py/eps_import_corpus.py`): un caz nou = desenul în generator + valoarea pe hârtie; fiecare fișier trece prin
  Ghostscript (local `.tmp/eps2pdf.cjs`, în CI `gs`) și PyMuPDF; apoi `test/fixtures/eps/` regenerat și comis (CI-ul îl
  regenerează și cere aceiași octeți). **Pornirea 97,6 (cu ușa 101,1 / 110 kB), totalul 425,5 / 450 (după unirea cu 5.8↑b–c).**
  **Instanțele fonturilor variabile (ADR 0113, felia 7.4↑, adusă din etapa 7)** gata pe 31.10, într-o subsesiune (worktree-ul
  `wip/7.4-fonturi-variabile`): cititorul aplică instanța cerută (`src/text/variatii.ts`: coordonatele normalizate ca fontTools,
  `gvar` cu IUP, avansul din `HVAR` sau din punctele fantomă, crenarea din dispozitivele GPOS, `cpht`), iar CFF2 se citește
  (`blend`, `vsindex`; refuzat doar `avar` 2). Instanțele numite sunt fețe separate: `f:<amprenta>[.<fața>]@<indicele din
  fvar>` în Fonturile mele (o intrare pe instanță), iar fața sistemului se citește la instanța ei. **Corpusul instanțelor e
  Python** (`variabile` în `test/oracles-py/text_corpus.py`, cu instancer-ul lui fontTools pe Roboto Flex și Noto Sans CJK,
  OFL, din fonturile Android Studio, plus variantele lor): un loc nou = rândul în `LOCURI_FLEX` (sau al fontului), apoi
  `test/fixtures/text/variabile.json` regenerat și comis. **Pornirea 97,6 (cu ușa 101,1 / 110 kB), totalul 429,3 / 450 după unirea cu 5.8↑b–c, 5.1↑b și 9.5↑; pe ramură, 418,5** (pe
  `main`, baza era 97,6 / 101,1 / 414,8, cu 14.B↑b unit).
  **Rolurile personalizate (ADR 0114, felia 15.A↑, adusă din etapa 15)** gata pe 01.11, din cererea owner-ului din 31.10,
  cu alegerile recomandate: „Salvează ca rol…” în secțiunea Tăierea păstrează rolul de bază și toate valorile operației
  (operația-model, prin `operatieInMargini`), în browser, pentru toate proiectele (`localStorage`, `cncvs2.roluri`, `v: 1`;
  stocarea în `src/app/roluriMele.ts`, calculul pur în `src/model/rolPersonal.ts`); în lista Rolului, grupul „Rolurile
  mele”, aplicat prin `document.rol` (contextul `rolNou` primește și un rol personalizat), cu numărul T păstrat cât e liber
  (`numereFreze` în `src/model/rol.ts`); recunoașterea ignoră numerele frezelor. **Un câmp nou al operației intră singur în
  rol; unul care ține de o formă anume (ca `despartire`) se scoate în `model()` și în aplicare** (`src/model/rolPersonal.ts`).
  **Pornirea 97,6 (cu ușa 101,1 / 110 kB), totalul 432,1 / 450.**
  **Biblioteca de freze (ADR 0300, felia 16.A↑a, adusă din etapa 16)** gata pe 23.11, în sesiunea cloud a liniei (ramura
  `wip/16.A-freze`), unită în `main` pe 24.11 (`02a5864a`), din cererea owner-ului din 23.11: fereastra **Frezele mele**
  (rândul „Frezele mele…” din meniul contului și `vedere.freze` în paletă, din orice fereastră; `src/app/FrezeleMele.tsx`,
  la cerere, cu modulul de mesaje `freze`): lista pe feluri, cu căutarea; editorul, cu silueta la scară și refuzurile pe
  câmp; duplicarea, ștergerea, frezele de pornire; exportul JSON și importul JSON sau CSV (`src/io/frezeFisier.ts`).
  Frezele (plată, în V, de gravare) stau în browser (IndexedDB `cncvs2-freze`, `src/app/frezeMele.ts`); modelul pur e
  `src/model/freza.ts`, cu marginile ușii documentului (`sculaDinFreza` dă copia care trece de schema operației).
  **Documentul și serverul nu s-au schimbat:** alegerea frezei în proiect (documentul v27) vine în 16.A↑b, salvarea în
  cont în 16.A↑c, apoi calibrarea, bila și toroidala, profilul desenat, valorile pe material. **Un rând nou în meniul
  contului se numără și în proba tichetelor de pe emulatoare** (`test/e2e-emulator/tichete.emulator.spec.ts`), nu doar în
  `cont.spec.ts`. **Pornirea 109,4 kB (cu ușa 113,9 / 115; cu Atelierul 114,2), totalul 793,6 / 900.**
  **Plafonul total 900 kB (ADR 0301, decizia owner-ului din 23.11, „ok, ridica plafonul total la 900 kB”):** cu 16.A↑a,
  totalul era 793,6 / 800, iar feliile următoare (frezele, fereastra exportului, utilizarea, aranjamentele) nu mai
  încăpeau în 6,4 kB. **Pornirea rămâne 115 kB:** cu ușa și cu Atelierul e la 114,2, deci o felie care atinge pornirea
  cere întâi loc (o bucată mutată la cerere) sau decizia owner-ului pe plafonul ei (ADR 0252).
  **Documentul v27 și valorile frezei în program (ADR 0300 §5, felia 16.A↑b-1)** gata pe 24.11, unită în `main` pe
  24.11 (`32b33a42`): pe orice freză a unei operații (scula, frezele de rest, fundul plat și frezele lui de rest,
  frezele dopului, freza benzii), trei câmpuri opționale: `biblioteca` (`{ id, rev }`), `regim` (`{ turatie, avans,
  plonjare }`) și `tais`; migrarea v26 → v27 schimbă doar numărul, iar un v26 care are deja câmpurile pe o freză e o
  ciocnire. În program (`src/cam/regimFreza.ts`): turația, avansul și plonjarea frezei pe fiecare loc (profilul,
  buzunarul, liniile paralele, frezele de rest, găurirea, V-ul, fundul plat, dopurile), turația primei freze montate
  și a celei noi la schimbare. **Fără valori, programul de azi, octet cu octet;** același T cu două turații și o
  adâncime peste tăiș se refuză. Fără interfață încă: urmează 16.A↑b-2 (lista „Freza” pe rândurile exportului și în
  Tăierea) și 16.A↑b-3 (nota schimbării din bibliotecă). **Un câmp nou al documentului ia v43 (v42 e lungimea liberă și coada frezei, ADR 0392; v41 e textura din freză, ADR 0307; v40 e finisarea și degroșarea pe un model 3D, ADR 0350; v39 e perna pe teșire, ADR 0306 §4; v38 e forma `model`, ADR 0350; v37 e rețeta stratului de relief, ADR 0325; v28 e relieful, ADR 0310; v29, finisarea lui, ADR 0312; v30, degroșarea lui, ADR 0313; v31, forma toroidalei, ADR 0303; v32, profilul desenat al frezei, ADR 0304; v33, decalarea marginii profilate, v34, capetele canelurii, v35, încrucișările, și v36, teșirea, ADR 0306). O probă e2e care
  citește documentul salvat cere versiunea curentă:** `placute.spec.ts` a căzut în completul liniei cu `schema: 26`.
  **Biblioteca de freze în cont (ADR 0300 §3, §7, felia 16.A↑c)** gata pe 24.11, unită în `main` pe 24.11
  (`6b74074d`), la „b, pornește 16.A↑c” al owner-ului: callable-ul `freze` (`functions/src/freze/`, contractul în
  `shared/freze.ts`); frezele omului stau pe server în `conturi/{uid}/freze/{id}`, ca text JSON neatins, fiecare cu
  versiunea ei, cu contorul în `conturi/{uid}/sincron/freze` (**fără nicio regulă: închise clientului**; totul trece
  prin callable). **Capabilitatea nouă `cloud`** (proba, planul gratuit, personalul): fără ea, `lista` merge, iar
  `scrie` și `sterge` se refuză. În browser, biblioteca contului (`cont:<uid>`) se îmbină pe câmpuri față de ultima
  versiune comună (`src/model/frezeSincron.ts`, pură; trecerea în `src/app/frezeSincronizare.ts`: la deschiderea
  ferestrei, la 2 s după o schimbare, la revenirea rețelei, cu „Sincronizează”); o ciocnire pe același câmp aduce banda
  cu „Păstrează-o pe a mea”, „pe cea din cont”, „amândouă”; la prima deschidere cu contul, „Adaugi cele N freze din
  acest browser în cont?”. **Cererile pleacă prin bucata contului (`cheamaFrezele`).** Documentul rămâne v27. Felia:
  pornirea +0, totalul +4,4 kB, contul 30,1 → 30,3 / 32. **Feliile următoare, renumerotate:** 16.A↑b-2 (freza din
  bibliotecă în secțiunea Tăierea, în lucru), 16.A↑b-3 (rândurile exportului, după fereastra exportului refăcută,
  `AndreiBesliu/cvs2#11`), 16.A↑b-4 (nota „s-a schimbat în bibliotecă”).
  **Freza din bibliotecă în secțiunea Tăierea (ADR 0300 §4, felia 16.A↑b-2) și frezele standard, puse singure (§3,
  felia 16.A↑a-2)** gata pe 24.11, unite în `main` pe 24.11 (`33fadb06`). **b-2:** rândul „Freza” din Tăierea, cât
  biblioteca are freze, doar cu cele care merg pe toate formele alese; aleasă, freza trece pe operațiile lor prin
  `document.aplica-operatii`, într-un pas, cu originea ei (`biblioteca: { id, rev }`) și valorile de lucru; numărul T
  e al bibliotecii cât e liber, altfel al unei freze identice, altfel cel mai mic liber, cu nota care o spune.
  **Identitatea frezei montate ține și turația** (`aceeasiFreza`, `src/model/rol.ts`). Judecata formei pe operație
  stă o singură dată, în `src/model/formaFrezei.ts` (`motivFormaPeOperatie`), comună cu linia reliefului. **a-2:**
  setul de pornire are id-uri fixe; biblioteca fără cont îl primește o dată, la prima citire, iar golită nu se mai
  umple singură; un cont îl primește la prima sincronizare doar dacă n-a avut niciodată freze. În Atelier, rândul
  „Freza” nu apare. **De acum, orice probă e2e care deschide panoul vede rândul „Freza” în Tăierea; o probă care
  cere biblioteca goală folosește `bibliotecaGoala` din `test/e2e/ajutor-freze.ts`.** **ADR 0302, acceptat de owner
  cu „Da, 1a–5a”:** catalogul de freze al nostru și biblioteca arătată ca listă, cu configuratorul la cerere
  (feliile 16.A↑h-1…4); fișierul ArtCAM `FREZE.tdb` nu se citește și nu se copiază. Documentul rămâne v27; nimic pe
  server. Feliile: totalul +2,2 kB, pornirea neschimbată.
  **Fereastra „Frezele mele” ca listă (ADR 0302 §3, felia 16.A↑h-1) și grupurile omului (§4, felia 16.A↑h-2)** gata
  pe 24.11, unite în `main` pe 24.11 (`db43ed08`). **h-1:** fișa frezei alese, doar de citit, cu „Editează”,
  „Duplică”, „Șterge…”; editorul se deschide la „Editează” și la „Freză nouă”; comutatorul „Listă / Configurator” e
  ținut în browser (`cncvs2.freze.vedere`). **h-2:** câmpul `grup` pe freză (cel mult 40 de caractere), în JSON, în
  CSV și în cont, fără schemă nouă (sincronizarea îmbină orice câmp); lista arată întâi grupurile omului, apoi
  felurile; „✎” redenumește un grup cu toate frezele lui, într-o scriere. Feliile: totalul +1,9 kB.
  **Catalogul de freze (ADR 0302 §1, felia 16.A↑h-3) și felurile noi (§2, felia 16.A↑h-4)** gata pe 24.11, unite în
  `main` pe 24.11 (`9fd71053`). **h-3:** catalogul nostru în „Frezele mele”, cu „Pune în frezele mele” pentru una, un
  grup sau tot; punerea stă în `src/model/dinCatalog.ts`, fără datele catalogului (depozitul e comun panoului Tăierea).
  **h-4:** bila, toroidala, conica cu vârf rotund și burghiul, în bibliotecă și în catalog, cu câmpul `raza`, capătul
  pe hârtie și silueta (`src/model/profilFreza.ts`); **în proiect ajung deocamdată doar felurile cu CAM**
  (`FELURI_CU_CAM`: plata, V-ul, gravarea), restul sunt „în curând în proiect”. Frezele stau în cont ca text JSON,
  fără judecata felului: un client vechi ține un fel necunoscut neatins. Urmează 16.A↑h-5 (profilurile parametrice,
  ADR 0302 §7). Feliile: totalul +2,8 kB.
  **Profilurile parametrice (ADR 0302 §1, §7, felia 16.A↑h-5) și freza din bibliotecă pe rândurile exportului (ADR
  0300 §4, felia 16.A↑b-3)** gata pe 24.11, unite în `main` pe 24.11 (`4aee5405`, `fdde5947`). **h-5:** rotunjirea,
  ogee-ul, ogee-ul roman (câmpul nou `treapta`) și panoul ridicat, în „Frezele mele” și în catalog (149 de freze), cu
  marginile lor, capătul pe hârtie și silueta; canelura e o bilă, nu un fel separat; toate „în curând în proiect”.
  **b-3** (peste fereastra exportului refăcută, la „Pe #11, acum” al owner-ului): lista „Din frezele mele”, prima în
  grupul Freza al fișei unei operații, cu frezele care merg pe tăietura rândului; aleasă, rândul primește T-ul (regula
  rolurilor, printre frezele ferestrei, `numarPentruRand`), Ø-ul, forma, pasul și, la buzunar, pasul lateral; Exportă
  scrie numele, originea, valorile de lucru și tăișul, iar „Scrisă de mână” (un Ø sau o formă schimbate de mână) le
  scoate. Biblioteca proiectului e comună cu Tăierea (`src/app/bibliotecaProiect.ts`). Documentul rămâne v27; nimic
  pe server. Feliile: pornirea +0, totalul +2,6 kB (860,1 / 900).
  **Frezele în plus ale rândului din „Frezele mele” (ADR 0300 §4, felia 16.A↑b-5)** gata pe 25.11, unită în `main`
  pe 25.11 (`03e64d33`): lista „Din frezele mele” și pe freza fundului plat, pe fiecare freză de rest (doar cele mai
  mici decât freza dinainte), pe prima freză a dopului drept și pe freza decupării benzii, doar cu frezele plate.
  Aleasă, freza primește T-ul (regula rolurilor, printre toate frezele ferestrei, fără cea înlocuită:
  `frezeRanduri`), Ø-ul, pasul lateral și originea (`cuFrezaAleasa`); un Ø schimbat de mână o scoate doar pe freza
  aceea. Exportă scrie originea cu regula frezei operației (`cuOrigine`, comună), iar legarea rândurilor ține și
  originea frezelor în plus. Frezele de rest stau într-un tabel cu capul coloanelor, cu „Adaugă” ca buton
  (constatarea 9 a auditului exportului). Lista e o componentă comună (`ListaBiblioteca`, în
  `src/ui/FisaOperatie.tsx`). Documentul nu se schimbă (e v28, din relief); nimic pe server. Felia: pornirea +0,
  totalul +1,0 kB.
  **Nota „s-a schimbat în bibliotecă” pe rândurile exportului (ADR 0300 §5, felia 16.A↑b-4)** gata pe 25.11, unită
  în `main` pe 25.11 (`9f18522e`): pe fiecare freză a unui rând, copia din proiect e comparată cu „Frezele mele”
  (`stareOrigine`, `diferenteFreza`, în `src/ui/exportRand.ts`). Schimbată acolo: nota spune ce diferă (numele,
  diametrul, forma, valorile de lucru, tăișul), cu „Ia valorile noi” pe rând și „Pe toate (N)” (`cuValorileNoi`);
  T-ul și pașii rămân ai rândului. Ștearsă: „nu mai e în bibliotecă”. Scrisă de mână, dar la fel cu una din
  bibliotecă: „Scrisă de mână (ca „…”)”, fără scriere. Nota e `NotaBiblioteca` (`src/ui/FisaOperatie.tsx`), iar
  biblioteca întreagă ajunge în fereastră doar după citire (`bibliotecaToata`, în `src/app/ExportConectat.tsx`).
  **Un fel nou de freză cu CAM intră și în lista aceea: dacă fereastra nu-i poate purta forma, rămâne afară** (bila
  reliefului, 18.1↑c). Documentul rămâne v28; nimic pe server. Felia: pornirea +0, totalul +1,6 kB.
  **„Pune-o înapoi în bibliotecă” (ADR 0300 §5, felia 16.A↑b-6)** gata pe 25.11, unită în `main` pe 25.11
  (`1d3882d9`), la „ok, porneste 10.4↑c-2 si 16.A↑b-6” al owner-ului: pe nota unei freze șterse din bibliotecă,
  butonul o pune la loc din copia de pe rând, cu id-ul ei de dinainte și un nume liber (`frezaDinCopie`,
  `cuFrezaReadusa`, în `src/model/freza.ts`; `puneInapoi`, în `src/app/frezeMele.ts`); în cont reînvie peste semnul
  ștergerii, prin sincronizarea de azi (`trimiteSchimbarea`, prin bucata contului), iar fără `cloud` rămâne în
  browser. Rândurile cu aceeași copie o iau (`cuFrezaPusaInapoi`, în `src/ui/exportRand.ts`). Cu id-ul deja în
  bibliotecă (pusă la loc între timp, în altă filă), nimic nu se suprascrie: biblioteca se citește din nou, iar nota
  se reface. Nimic nou pe server; documentul rămâne v28. Felia: pornirea +0, totalul +1,6 kB.
  **Escape închide „Frezele mele” oriunde ar fi focusul (felia 16.A↑b-7)** gata pe 25.11, unită în `main` pe 25.11
  (`581da353`), după două probe instabile ale frezelor: Escape se asculta doar pe fereastră și se pierdea când
  butonul apăsat pleca din pagină sau se oprea sub focus, ori după un clic pe un text. Acum se ascultă pe
  `document` cât fereastra e deschisă, pe urcare, cu `defaultPrevented` (un strat de deasupra, ca manualul, își ține
  tasta), și închide stratul de sus care se vede, citit din pagină în clipa apăsării. **O fereastră nouă își ascultă
  Escape pe `document`, nu pe ea însăși (din 3.Aw, cu `useEscapeFereastra`), iar proba ei apasă Escape după ce butonul
  apăsat a plecat sau s-a oprit** (aceeași scăpare, în celelalte șase ferestre, reparată în 3.Aw). Cu ea, linia frezelor n-are felie pornită: urmează, la
  cuvântul owner-ului, 16.A↑d (calibrarea, după placa 4), e (bila și toroidala, cu relieful), f (profilul desenat),
  g (valorile pe material). Felia: pornirea +0, totalul +0,1 kB.
  **Freza toroidală în document și în simulare (ADR 0303, felia 16.A↑e-1; documentul v31)** gata pe 26.11, unită în
  `main` pe 27.11 (`8b92246d`), la cuvântul owner-ului: forma `{ tip: 'toroidala', raza }` (0 < raza < Ø/2), în
  schemă, cu migrarea v30 → v31 (doar numărul; un v30 care o are deja e o ciocnire); nucleul simulării o taie exact
  (`src/sim/nucleu.ts`: linia înclinată, bisecție pe o funcție convexă), oracolul simulării o are pe hârtie. **Lucrarea
  o refuză pe orice operație și pe orice freză a operației** (motivul numește forma, T-ul și calea): CAM-ul ei vine în
  e-3 … e-5. **Fereastra exportului face rând doar pentru frezele pe care le poate purta** (`operatieCuRand`: plata și
  V-ul; bila rămâne ca înainte), altfel Exportă ar scrie o plată în locul toroidalei. Fără frezele noi, programul de
  azi, octet cu octet. Nimic pe server. Felia: pornirea +0 (cu ușa +0,1), totalul +1,0 kB.
  **Elicea cu bila și cu toroidala, simulată exact (ADR 0303, felia 16.A↑e-2)** gata pe 27.11, unită în `main` pe 27.11
  (`0d2a8c2c`): în nucleul simulării, `eliceaRotunda` dă pe fiecare celulă exact cel mai jos punct al sculei pe toată
  elicea (bila, ca o toroidală cu a = 0 și ρ = R; elicea care urcă, citită de la capăt; doar ultimele 2π; pragul prin
  înjumătățire, maximul prin secțiunea de aur, cu un număr fix de pași și doar + − × ÷ √); `program.ts` nu mai refuză
  elicea cu bila și cu toroidala, cea cu V-ul rămâne refuzată; oracolul simulării, neschimbat (eșantiona deja orice arc
  cu Z liniar în unghi). **O formă nouă de freză pe elice se probează pe elice la întâmplare, față de o căutare densă**
  (`test/unit/simulare.elice.test.ts`: două otrăvuri le prinde doar proba aceea). Lucrarea, neschimbată: programul de
  azi, octet cu octet. Felia: pornirea +0, totalul +2,6 kB (nucleul se numără de două ori: workerul CAM și workerul
  simulării).
  **Canelura cu bila și cu toroidala (ADR 0303, felia 16.A↑e-3)** gata pe 27.11, unită în `main` pe 27.11
  (`db066160`): profilul pe linie primește bila și toroidala, cu drumul frezei plate de același Ø; `sculaIR` trece
  toroidala în IR, cu raza colțului; pe o parte, în buzunar, la găurire, în V-carve și pe frezele în plus, formele
  rotunde rămân refuzate; același T cu altă rază a colțului se refuză; raportul foilor numește freza („toroidală r1,5
  Ø6”). **O formă de freză permisă într-o lucrare nouă trebuie oprită și în listele „Freza” (Tăierea, rândurile
  exportului) până când fereastra o poate purta** (`frezePotrivite`, `frezePeRanduri` cer `formaPeRand`): altfel
  Exportă ar scrie o plată în locul ei. Fără forme rotunde, programul de azi, octet cu octet. Sub-feliile din ADR 0303,
  renumerotate: e-4 intrarea în proiect, e-5 buzunarul, e-6 profilul pe o parte. Felia: pornirea +0, totalul +0,1 kB.
  **Bila și toroidala în proiect (ADR 0303, felia 16.A↑e-4)** gata pe 27.11, unită în `main` pe 27.11 (`72263843`):
  copia rândului din fereastra exportului poartă bila și toroidala, cu raza colțului (`FormaRand`, `razaColt`);
  identitatea frezei (regula T, nota bibliotecii, recunoașterea) ține felul și raza; Exportă scrie forma rotundă, iar
  fără nicio schimbare iese aceeași freză, octet cu octet; în fișa operației, bila și toroidala apar doar pe linie,
  toroidala cu „Raza colțului (mm)”, judecată în (0, Ø/2); frezele în plus ale rândului rămân plate sau în V; toroidala
  nu mai e „în curând”. **O formă de freză care intră pe rândurile exportului se probează scrisă în program, cu
  comentariul sculei citit** (`test/e2e/export.rotunda.spec.ts`), **iar o probă a copiei folosește o valoare diferită de
  implicit** (otrava F15 scăpa cu raza 1). Documentul rămâne v31; nimic pe server. Felia: pornirea +0, totalul +0,9 kB.
  **Buzunarul cu bila și cu toroidala (ADR 0303, felia 16.A↑e-5)** gata pe 27.11, unită în `main` pe 27.11
  (`e412ebcc`): inelele și liniile frezei plate de același Ø, mișcare cu mișcare, cu orice coborâre; creasta pe fund,
  h(s / 2) între inele și cel mult h(s) pe colțurile inelelor și pe mijloc; frezele de rest după o freză rotundă și
  incrustația cu pereți drepți, refuzate cu motiv. **Creasta unei strategii noi cu forme rotunde se măsoară pe tot
  fundul, nu doar între treceri** (pe colțurile inelelor un punct stă la aproape s de drum). Documentul rămâne v31;
  nimic pe server. Felia: pornirea +0, totalul +0,4 kB.
  **Profilul pe o parte cu bila și cu toroidala (ADR 0303, felia 16.A↑e-6)** gata pe 27.11, unită în `main` pe 27.11
  (`e9790edb`): exteriorul, interiorul, stânga și dreapta, pe drumul frezei plate de același Ø, cu adâncimea de cel
  puțin raza colțului ρ (la bilă, Ø / 2); peretele vertical până la d − ρ, cu racordarea de rază ρ la fund (prin foaie,
  pe muchia de jos a piesei, spusă în fereastră); sub ρ, refuzul, cu motiv. **O probă a listei „Freza” care ține regula
  unei laturi se schimbă odată cu regula** (`frezeTaiere.spec.ts` cerea încă doar frezele plate pe exterior).
  Documentul rămâne v31; nimic pe server. Felia: pornirea +0, totalul +0,5 kB (cu primul pas din f-1, profilul în IR
  și în simulare, +2,0).
  **Profilul desenat al frezei (ADR 0304, felia 16.A↑f-1; documentul v32) și canelura cu el (felia 16.A↑f-2)** gata pe
  27.11, unite în `main` pe 27.11 (`8906dedf`): forma `{ tip: 'profil', puncte: [[r, h], …] }` (2–200 de puncte, primul
  (0, 0), r strict crescător, h nedescrescător, capătul la Ø / 2), cu migrarea v31 → v32 doar pe număr; canelura pe
  drumul frezei plate de același Ø, cu secțiunea oglinda siluetei; în rest, refuzat cu motiv (`motivFormaPeOperatie`
  întoarce `'profil'` întâi, deci și pe relief). **O formă nouă a frezei intră în tipul `FormaSculaDoc` și ajunge la orice
  cod care primește forma unei operații: un apel care cere o formă mai îngustă (`FormaRand`) se păzește înainte** (d-5 a
  reliefului a căzut așa, peste f-1). Nimic pe server. Feliile: pornirea +0,1 kB, totalul +0,5 kB.
  **Profilurile parametrice în proiect (ADR 0304 §5, felia 16.A↑f-3)** gata pe 27.11, unită în `main` pe 27.11
  (`05f1bdc9`): rotunjirea, ogee-ul, ogee-ul roman și panoul ridicat devin linii în document (`puncteProfil`, sub 0,001
  mm, cel mult 200 de puncte), cu CAM pe canelură; rândul exportului poartă profilul (în `FormaRand`, doar de citit), cu
  silueta în desen și nota bibliotecii; din 16.A↑f-6, un profil se pune înapoi în bibliotecă ca freză „Desenată”. **O regulă comună a rândului
  (`formaPeRand`) schimbată de o linie atinge rândurile altor linii (relieful): cine o schimbă spune în raport ce
  rânduri o citesc.** Felia: pornirea +0, totalul +0,7 kB.
  **Marginea profilată pe o parte (ADR 0304 §4, felia 16.A↑f-4)** gata pe 27.11, unită în `main` pe 27.11 (`154e8125`):
  centrul frezei la r(0) de desen (drumul frezei plate de 2·r(0)), muchia retrasă după siluetă cu r(d) − r(0), spusă sub
  Adâncimea; adâncimea cel mult înălțimea profilului; motivele noi `profil-fund` și `profil-adancime`. Felia: pornirea
  +0, totalul +0,7 kB.
  **Silueta desenată în „Frezele mele” (ADR 0304 §5, felia 16.A↑f-5)** gata pe 28.11, unită în `main` pe 28.11
  (`6d593c2a`): felul nou „Desenată”, cu silueta din punctele omului ((0, 0) la vârf, r crescător, h care nu scade, 2–200
  de puncte, ținute la 0,0001 mm), editorul cu desenul la scară, punctele trase sau mutate cu săgețile, tabelul,
  „Pornește de la…” și greșeala pe punctul ei; diametrul îl dă ultimul punct; în proiect intră ca forma `profil` din f-1;
  CSV-ul are coloana `puncte`. Documentul rămâne v32; nimic pe server. Felia: pornirea +0, totalul +3,6 kB.
  **Valorile frezei pe material și calculatorul avansului (ADR 0305, feliile 16.A↑g-1…g-3)** gata pe 28.11, unite în `main`
  pe 28.11 (`47559857`): câmpul `materiale` al frezei din bibliotecă (cel mult 16 seturi, fiecare cu numele materialului și
  cele cinci valori de lucru; valorile de azi rămân setul implicit, „Orice material”), cu editorul seturilor în „Frezele
  mele”; un set se potrivește cu eticheta foii când toate cuvintele lui sunt în ea (fără majuscule și diacritice; cel mai
  lung câștigă; `setPentru`, `valoriPeMaterial`); la alegerea unei freze în proiect (Tăierea, rândurile exportului, frezele
  în plus, „Ia valorile noi”), copia primește setul foii active, iar rândul spune ce set s-a folosit; calculatorul din
  editor scrie turația (din Vc) și avansul (din fz și tăișuri), fără să le țină. **Fără schemă nouă** (copia ține deja
  valorile, `regim`, v27); documentul rămâne v32; nimic pe server; JSON-ul poartă seturile, CSV-ul doar implicitul. Feliile:
  pornirea +0, totalul +2,7 kB (967,5 / 1 000 cu relieful).
  **„Pune-o înapoi în bibliotecă” pentru o freză profilată (ADR 0304 §5, felia 16.A↑f-6)** gata pe 29.11, unită în `main`
  pe 29.11 (`980612cc`), la „continua cu recomandările” al owner-ului: pe nota unei freze profilate șterse din
  bibliotecă (rotunjire, ogee, panou ridicat), butonul o pune la loc ca freză „Desenată” (felul din f-5), cu silueta din
  copia de pe rând. Identitatea frezei pe T compară silueta ținută, rotunjită la 0,0001 mm, ca în „Frezele mele”
  (`src/model/siluetaTinuta.ts`, un modul mic: din `profilFreza`, workerul CAM trăgea 1,3 kB), în fereastră și în
  lucrare, deci o freză pusă la loc și luată din nou e aceeași freză. Programul, octet cu octet; documentul rămâne v32;
  nimic pe server. Felia: pornirea +0, totalul +0,5 kB (968,0 / 1 200).
  **Roundover cu decalare (ADR 0306 §5, felia 16.B↑a; documentul v33)** gata pe 29.11, unită în `main` pe 29.11
  (`ef6c832b`): pe o margine profilată, câmpul `decalare` (mm, cu semn) mută drumul frezei: spre piesă (minus), fundul
  plat lasă un umăr plat la adâncime; spre deșeu, rotunjirea iese mai mică. Limitele sunt aceleași în lucrare și în
  fereastră (spre piesă sub r(0), spre deșeu sub r(d) − r(0)); pe linie, cu altă freză sau pe alt fel de operație,
  refuzată. Migrarea v32 → v33 schimbă doar numărul, iar un v32 care are deja `decalare` e o ciocnire. **Mișcă mașina**
  (proba secțiunii pe hârtie, întâi); fără decalare, programul octet cu octet. **O probă care ține plaja versiunilor
  urcă odată cu schema: după o schemă nouă se rulează toată suita unitară, nu țintit** (linia a pățit-o de două ori).
  Felia: pornirea +0, totalul +0,8 kB (973,4 / 1 200).
  **Canelura cu capetele în rampă (ADR 0306 §1, felia 16.B↑b; documentul v34)** gata pe 29.11, unită în `main` pe 30.11
  (`a00845c8`): pe un profil pe linie, pe o cale deschisă, câmpul `canelura` (`capete`: `drept`, `inceput`, `sfarsit`,
  `amandoua` sau `fus`; `lungimeRampa`; `forma`: `liniar` sau `lin`) face adâncimea să crească în lungul căii, d(s);
  trecerea k merge la max(−d(s), −a_k), doar unde d(s) trece de trecerea dinainte, deci pornește în aer și nu taie mai
  mult decât pasul. Adâncimea pe hârtie e pură (`src/cam/caneluraAdancime.ts`, citită și de fereastră), drumul e în
  `src/cam/canelura.ts`. Începutul e capătul de unde pornește freza (după Direcție). Lucrarea refuză, cu motiv, o buclă
  închisă, rampele care nu încap, rampa intrării și despărțirea foii; ușa judecă doar forma câmpului. În fereastra
  exportului, grupul „Capetele canelurii”. **Mișcă mașina**; capetele drepte sau lipsa câmpului dau programul de azi,
  octet cu octet. Felia: pornirea +0, totalul +3,8 kB.
  **Încrucișările împletite (ADR 0306 §2, feliile 16.B↑c și 16.B↑c-2; documentul v35)** gata pe 29.11, unite în `main`
  pe 30.11 (`30775b9a`): câmpul `incrucisari` pe un profil pe linie; unde două căi ale operației se taie, calea de
  dedesubt se oprește înaintea celei de deasupra (jocul) și iese în rampă, alternând de-a lungul fiecărei căi, cu
  inversările puse de om în punctele piesei. Lucrarea e `src/cam/incrucisari.ts` (pură), cu refuzurile ei, cu locul: o
  atingere fără tăiere, un unghi sub 10°, un punct cu mai mult de două treceri, o trecere lângă capătul căii. În
  fereastra exportului, grupul „Încrucișările” și „Inversează pe desen…” (`src/app/ModIncrucisari.tsx`, un mod al
  pânzei, la cerere; regula întoarcerii, pură, în `src/app/incrucisariAleseCalcul.ts`). **Oracolul independent e
  `test/oracles/incrucisari.ts`** (scris doar din ADR, cazurile K1–K13): o regulă nouă a încrucișărilor se judecă acolo,
  pe programul exportat. **Mișcă mașina.** Feliile: pornirea +0,3 kB, totalul +8,7 kB.
  **Teșirea cu profil (ADR 0306 §3, feliile 16.B↑d-1…d-3; documentul v36)** gata pe 29.11, unite în `main` pe 30.11
  (`30775b9a`): operația nouă `tip: 'tesire'`, doar pe contururi închise (regiunea par-impar, ca V-carve-ul), cu
  secțiunea peretelui în V, sfert de cerc convex sau concav, ori linie frântă; ținta e −min(D, S(d)), tăiată în inele
  până la lățimea peretelui, dinăuntru în afară, în treceri cel mult cât pasul, cu cota pe inel niciodată sub cea
  adevărată (`src/cam/tesire.ts`, pură); fundul plat, cu freza dreaptă, la alegere. În Tăierea, rolul „teșire” (după
  V-carve), cu peretele în panou (`src/app/CampuriTesire.tsx`; regulile pure în `src/model/tesireDoc.ts`). În fereastra
  exportului (16.B↑d-4, unită în `main` pe 30.11, `6b92f3de`), cartonașul „teșire” în „Tăietura”, grupurile „Peretele”
  (felul, unghiul sau raza, pasul lateral; linia frântă doar cât o are documentul) și „Fundul plat”, cu secțiunea
  desenată; Exportă scrie peretele, pasul și fundul cu cheile la locul lor (fără schimbare, aceeași operație, octet cu
  octet), iar un perete greșit oprește Exportă. **Mișcă mașina.** Feliile: pornirea +0 (cu ușa +0,2 kB), totalul +3,1
  kB; d-4, pornirea +0, totalul +2,0 kB.
  **Perna ridicată, Raised Round (ADR 0306 §4, feliile 16.B↑e-1…e-4; documentul v39)** gata pe 30.11, unite în `main` pe
  30.11 (`5490cc8e`): câmpul `perna` pe o teșire (`sens`: `ridicat` sau `adancit`; `inaltime`: `latime`, scalată pe
  lățimea locală, sau `distanta`; `margine`, lățimea benzii coborâte din jurul pernei ridicate, cel puțin diametrul
  frezei). Perna ridicată lasă desenul ca o insulă bombată: secțiunea teșirii (V, sfert de cerc convex sau concav, linie
  frântă), citită de la față, cu banda din jur la adâncimea operației; cu înălțimea pe lățimea locală, creasta ajunge la
  față peste tot, pe axa medială a V-carve-ului; perna adâncită din distanță e chiar teșirea. Lucrarea e
  `src/cam/perna.ts` (`traseuPerna`, pură), legată în `src/cam/job.ts`; fundul plat cu freza dreaptă, pe bandă, la
  alegere; **banda nu intră în altă piesă** (`verificaBanda`, `src/cam/regiune.ts`). Migrarea v38 → v39 schimbă doar
  numărul, iar un v38 cu `perna` e o ciocnire; `perna` pe alt fel de operație se refuză, iar la schimbarea felului
  pleacă. **Mișcă mașina**; fără câmp, programul de azi, octet cu octet. **În Tăierea, rolul „pernă”** (16.B↑e-5; după
  „teșire”: o teșire cu perna ridicată, pe lățime, cu banda ⌈2·D⌉), cu sensul, înălțimea și banda în panou; **în
  fereastra exportului, grupul „Perna”** pe rândul teșirii (16.B↑e-6: fără, ridicată sau adâncită; o bandă greșită
  oprește Exportă; fără schimbare, aceeași operație, octet cu octet); unite în `main` pe 30.11 (`f0a50376`). **Un rol
  nou în Tăierea schimbă probele e2e care numără rolurile** (`rol.spec.ts`, `incrustatie.spec.ts`,
  `incrustatieDreapta.spec.ts`, `atelier.taiere.spec.ts`). Feliile: pornirea +0, totalul +2,7 kB; e-5 și e-6, +1,1 kB.
  **Fișa plăcii 16 (felia 16.B↑f)** gata pe 30.11, unită în `main` pe 30.11 (`cc211963`), pe linia frezelor, la
  „continua” al owner-ului: `docs/etape/placa-16.md`, pe MDF 18 de 200 × 150, cu frezele owner-ului (Ø6: plată T1, bilă
  T2, V90 T3), în patru părți: canelura cu capetele în rampă, încrucișările, teșirea, perna ridicată. Fișierele de aur
  în `test/placi/placa-16/`, cotele prezise de oracolul simulării în `test/unit/placa16.test.ts`, octeții în
  `placa16.aur.test.ts`; otrăvurile 14 / 14. Marginea cu decalare cere o freză de rotunjire, pe care owner-ul n-o are:
  în afara plăcii, cu întrebarea în fișă. Tăierea e a owner-ului.
  **Etapa 17 pe linia frezelor: textura din freză (ADR 0307, feliile 17.A↑a–e; documentul v41), ghilotina (ADR 0308,
  17.B↑a–c), burghiul și banca de burghie (ADR 0309, 17.C↑a–d)** gata pe 05.12, în sesiunea liniei (ramura
  `wip/16.B-etapa16`), unite în `main` pe 05.12 (`b1e8c803`), la „continua, testez mai tarziu” și „ok, continua” ale
  owner-ului. **Textura:** operația nouă `tip: 'textura'` (documentul v41): rânduri la un unghi, cu scobituri în arc sau
  în V, de lungimi și faze din sămânță, „Înăuntru” sau „Centrul pe desen”, adâncimea cel mult pasul; rolul „textură” în
  Tăierea (valorile implicite din diametrul frezei, „Altă variantă”) și cartonașul ei în fereastra exportului, cu
  desenele scobiturii. **Ghilotina:** „Așezarea: pe benzi” în „Așază pe foi” (fiecare foaie își sortează piesele după
  grosimea pe ea) și „Taie cu ghilotina” (tăieturile drepte comune ale dreptunghiurilor, ca despărțiri prin foaie), cu
  oracolul independent `test/oracles/ghilotina.ts`. **Burghiele:** la găurire, o freză în V de la 100° e un burghiu
  (doar în centru); banca de burghie în Setări, gruparea găurilor (`src/cam/bancaPlan.ts`, cu oracolul
  `test/oracles/banca.ts`) și programul băncii pe grblHAL și FluidNC (restul refuză), primul fișier. **Placa 17**
  (`docs/etape/placa-17.md`): textura și ghilotina, fără mașină; tăierea e a owner-ului. **Mișcă mașina:** proba pe
  mașină, întâi în aer. Fără textură, fără bancă și pe așezarea liberă, programele de azi, octet cu octet. ADR-urile
  următoare ale liniei: 0390–0399 (0390, laserul ca export vectorial, propus). Totalul 1 095,2 / 1 200 kB (+15),
  pornirea 115,1 kB (cu ușa și cu Atelierul 122,0 / 125). **Un câmp nou al documentului ia v43 (v42 e al coliziunii).**
  **Gruparea pe banca de burghie, repede, și numărul coborârilor în fereastra exportului (ADR 0309 §3, §4, felia
  17.C↑e)** gata pe 06.12, pe aceeași ramură, unită în `main` pe 06.12 (`f592969e`, PR-ul `AndreiBesliu/cvs2#144`):
  `planBanca` (`src/cam/bancaPlan.ts`) caută găurile într-un index de celule de 1 mm, cu exact planul din 17.C↑c, deci
  programul băncii iese octet cu octet ca înainte (800 de găuri, 21 de burghie: ~75 s → sub 1 s; proba față de
  algoritmul vechi, copiat, pe 600 de cazuri la întâmplare). Fereastra „Exportă G-code” spune lângă post „N găuri merg
  la bancă, în M coborâri.”, pe foaia activă sau pe toate foile, refăcut pe loc (`src/app/bancaFereastra.ts`); o bancă
  cu greșeli, ca greșeală; două găuri pe același loc cu alte valori: doar găurile. Cu ea, ADR 0309 are toate feliile.
  Documentul rămâne v41; nimic pe server; totalul +2,0 kB, pornirea +0.
  **Laserul ca export vectorial, partea pură (ADR 0390, feliile 17.D↑a și 17.D↑a-2)** gata pe 05.12, pe aceeași ramură,
  unite în `main` pe 06.12 (`31e6ca46`): `src/io/laser.ts` face din foaia activă un fișier de vectori pentru LightBurn
  sau RDWorks (SVG și DXF), cu trei straturi pe culori: TAIERE (un profil sau un buzunar prin foaie, gaura unei
  incrustații), MARCARE (un profil mai puțin adânc) și GRAVARE (buzunarul mai puțin adânc, V-carve-ul, teșirea,
  textura); găurirea și relieful nu ies. Contururile tăiate merg dinăuntru în afară, și căile deschise, cu ordinea sub
  un buget de calcul (`BUGET_LASER`; peste el, după aria cutiei). Puterea, viteza și trecerile rămân ale programului
  laserului; fără cod Ruida. Oracolul independent e Python (pas în jobul `oracol-export2d`). **Fără interfață încă:**
  cartonașul „Laser” în fereastra „Exportă” vine în 17.D↑b, după 17.D↑a-3 (o fantă care intră din margine primește azi
  adâncimea după primul vârf). Exportul 2D, octet cu octet ca înainte; documentul rămâne v41; nimic pe server. Totalul
  1 096,4 / 1 200 kB.
  **Laserul în fereastra „Exportă” (ADR 0390, feliile 17.D↑a-3, 17.D↑b, 17.D↑a-4, 17.D↑b-2 și 17.D↑b-3)** gata pe 06.12,
  pe aceeași ramură, unite în `main` pe 06.12 (`b2662bd0`): al șaselea cartonaș, „Laser”, după EPS, cu fișierul SVG
  (LightBurn, implicit) sau DXF (RDWorks), tabelul straturilor (culoarea, ce face, câte forme) și tabelul felurilor
  prezente pe foaie, unde fiecare fel se poate muta pe alt strat sau pe „Nu iese”, doar pentru acest export
  (`SchimbariLaser`, ținute în fereastră); fișa (`src/app/FisaLaser.tsx`) aduce modulul laserului la cerere. O cale
  deschisă (o fantă) se taie înaintea conturului în care intră, și din margine: fiecare coardă se împarte în punctele în
  care atinge conturul, iar fiecare bucată se judecă separat, deci la fel în ambele sensuri (proba pe 300 de cazuri din
  sămânță, față de un eșantionaj dens și de calea inversă). Schimbarea stratului unei forme anume e felia propusă
  17.D↑e, după întrebarea 6 a owner-ului. Documentul rămâne v41; nimic pe server. Totalul 1 100,6 / 1 200 kB, pornirea
  115,1 kB (cu ușa și cu Atelierul 122,0 / 125).
  **Partea laserului a plăcii 17 (felia 17.D↑c) și profilurile programelor de laser (ADR 0391, felia 17.D↑f)** gata pe
  06.12, pe aceeași ramură, unite în `main` pe 06.12 (`2e2575af`), la „Vreau sa pot exporta pentru laser pentru orice
  soft” al owner-ului: cartonașul „Laser” are lista programului (LightBurn, RDWorks, Glowforge, Driver de imprimare,
  Personalizat; ținută în browser), iar fiecare profil spune formatul, culorile și numele straturilor, grosimea liniei
  și dacă straturile ies într-un fișier sau câte unul pe strat, într-o arhivă. Personalizatul (culorile, numele,
  grosimea) se ține și el; un câmp greșit oprește Exportă, fără să-l șteargă. **Gravarea umplută se face pe operație:**
  par-impar doar în interiorul unei operații (insula unui buzunar rămâne goală), câte o cale umplută pe operație, deci
  două operații suprapuse nu se anulează (Glowforge și Driver de imprimare primesc umplerea gata făcută). LightBurn
  primește liniile, iar umplerea se alege pe strat: insula și o formă gravată în același buzunar ies la fel, deci
  rezultatul ca pe CNC, cu amândouă, îl dau azi doar profilurile cu umplerea gata făcută (ADR 0391 §5; gruparea pe
  operație pentru „Fill Groups Together”, întrebarea 7 la owner). LightBurn și RDWorks scriu fișierele de dinainte,
  octet cu octet. Fișa plăcii 17 are partea laserului (placaj de 3 mm), cu aurul SVG / DXF. Documentul rămâne v41; nimic
  pe server. Totalul 1 103,6 / 1 200 kB, pornirea 115,1 kB (cu ușa și cu Atelierul 122,0 / 125).
  **Laserul în felii pe Z (ADR 0390 §5, felia 17.D↑d, d-1…d-5)** gata pe 06.12, pe aceeași ramură, unită în `main` pe
  06.12 (`ae1be663`, PR-ul `AndreiBesliu/cvs2#135`), cu recomandarea 5a: reliefurile și modelele 3D de pe foaie cu o
  finisare sau o degroșare ies în exportul laserului ca felii (`src/io/feliiZ.ts`, pure; `src/cam/feliiLaser.ts`, în
  workerul CAM; grila CAM-ului scoasă în `src/cam/reliefElement.ts`, cu aurul plăcilor neschimbat), câte o felie pe
  strat (`FELIA-NN`), fiecare cu culoarea ei. Ordinea straturilor, în fișier și în arhivă: gravarea, feliile, marcarea,
  tăierea la urmă (d-4, reparată înaintea unirii). Câte felii încap într-un fișier depinde de profil (`feliiPeFisier`:
  culorile paletei rămase după ale profilului); peste ele, arhiva, câte un fișier pe strat, numerotat în ordinea
  tăierii. Un nume de strat Personalizat de forma `FELIA-NN` se refuză. Cu relieful lipsă din browser, „Exportă” e
  oprit, cu motivul spus (alegerea liniei, la owner). Fișa plăcii 17 are partea feliilor (o pâlnie în șase felii, apoi
  decupată). Fără felii, toate profilurile ies octet cu octet ca înainte. Documentul rămâne v41; nimic pe server.
  Totalul 1 106,7 / 1 200 kB, pornirea 115,1 kB (cu ușa și cu Atelierul 122,0 / 125).
  **Coliziunea cu mandrina și cu motorul (ADR 0392, feliile 21.A↑a…c-2, aduse din etapa 21; documentul v42)** gata pe
  07.12, pe linia frezelor (ramura `wip/16.B-etapa16`), unită în `main` pe 07.12 (`67f00c4f`, PR-ul
  `AndreiBesliu/cvs2#144`), la „Pornește (Recommended)” al owner-ului: rândul 100 din prag, „făcut în cod, netăiat”.
  **a:** judecata pură (`src/sim/coliziune.ts`, doar + − × ÷ √: filtrul ieftin, apoi nucleul simulării pe o fereastră,
  mutare cu mutare) și oracolul independent (`test/oracles/coliziune.ts`, fără importuri din `src/`). **b:**
  **documentul v42**: `lungimeLibera` și `coada` pe orice freză a unei operații, ca `tais` (migrarea doar pe număr); în
  „Frezele mele”, grupul „Prinderea în mandrină”, copiat în proiect cu tăișul; **Setări › Mandrina și motorul**
  (`cncvs2.mandrina`: cilindru sau con, motorul, marja, cu desenul din lateral). **c-1:** workerul CAM judecă programul
  foii cu frezele care au lungimea liberă și cu mașina din Setări; o atingere oprește exportul, cu lista (operația, ce
  atinge, T, cât lipsește, unde) și „Du-mă la …”; pe 2D, „Exportă oricum”, cu programul octet cu octet; pe relief și pe
  model, fără confirmare. **c-2:** pe finisare și degroșare, cu lungimea liberă și tăișul știute, refuzul pesimist al
  tăișului lasă locul judecății exacte a cozii. **Fără lungimea liberă, totul ca înainte, octet cu octet;** nimic pe
  server; otrăvurile 22 / 22, 18 / 18, 14 / 14, 21 / 21, 9 / 9. **Recenzia (47886163259) a găsit o scăpare (ADR 0392
  §5): cu mașina dată și un program pe care simularea nu-l primește, finisarea scutită de tăiș ieșea nejudecată**
  (`calculCam.ts`); reparată de linie ca 21.A↑c-3 (PR-ul `#157`), unită în `main` pe 07.12 (`44df9d8f`, mai jos).
  **Valorile mandrinei, ale motorului și lungimea liberă se măsoară pe mașina owner-ului;** până atunci, implicitele din
  Setări. **Un câmp nou al documentului ia v44 (v43 e al feliilor modelului, ADR 0394, pe linia frezelor).**
  **21.A↑c-3** gata pe 07.12, unită în `main` pe 07.12 (`44df9d8f`, PR-ul `AndreiBesliu/cvs2#157`): cu c-2, exportul
  judeca din nou tăișul finisărilor și degroșărilor scutite doar fără mașină în cerere; cu mașina dată, un program pe
  care simularea nu-l primește (o elice cu V pe aceeași foaie) lăsa judecata fără verdict, iar G-code-ul ieșea. Acum
  `coliziuniFoii` spune și dacă s-a judecat, iar orice drum fără judecată (fără mașină, fără freze cu lungimea liberă,
  program nesimulabil) judecă tăișul ca azi: nimic nu trece nejudecat (ADR 0392 §5). Probele întâi
  (`coliziune.tais3d.test.ts`, căzute pe codul de dinainte); otrăvurile `21.A-c3`, cu ancorele mutate în `21.A-c1` și
  `21.A-c2`. Recenzia (47922355708, 0,52 $): un mărunțiș, un comentariu, trimis liniei. Documentul rămâne v42.
  **Zonele inaccesibile ale unui model 3D (ADR 0393, propus de linie, cu recomandările 1a–5a aplicate; feliile 21.B↑a–c;
  rândul 101 din prag)** gata pe 08.12, pe linia frezelor (`wip/16.B-etapa16`), la „Zonele inaccesibile (Recommended)”
  al owner-ului, unite în `main` pe 08.12 (`f56efa47`, PR-ul `AndreiBesliu/cvs2#168`). **a:** ascunsul văzut de sus, pur
  (`src/model3d/ascunse.ts`, numărul de înfășurare pe coloană), cu cererea `ascunse` a workerului modelului; oracolul
  independent întâi; otrăvurile 14 / 14. **b:** prea îngustul pentru freza finisării, pur (`src/cam/neajuns.ts`, pe
  grila de lucru), cu cererea `neajuns` a workerului CAM; oracolul independent întâi; otrăvurile 14 / 14. **c:** în
  vederea 3D, pe „Modelul”, comutatorul „Unde nu ajunge freza”: violet ascunsul, roșu prea îngustul, gri nejudecatul, cu
  numerele pe bandă (ținut în browser, `cncvs2.model3d-inaccesibil`); proba e2e pe un model scris în probă (384 mm² și
  3 072 mm³, ca pe hârtie), cu G-code-ul identic, octet cu octet, cu analiza pornită și oprită; otrăvurile 22 / 22.
  Alegerea frezei finisării e acum `frezaFinisareDin` (`src/cam/reliefFinisare.ts`), folosită și de `job.ts`: programul,
  octet cu octet. **Doar se vede: G-code-ul nu se schimbă.** Grila ascunsului e a câmpului (`grilaModel`): o felie care
  schimbă câmpul schimbă și ascunsul. Documentul rămâne v42; nimic pe server. Totalul 1 125,1 → 1 131,1 / 1 200 kB;
  pornirea, neschimbată. Recenzia (48058245978), un lucru important doar în probă (exportul cu analiza pornită nu se
  făcea) și două mărunțișuri (numărul T pe bandă, instanțele numărate o dată), întoarse liniei ca 21.B↑c-2. **La
  owner:** cele cinci întrebări din ADR 0393; harta pe planșă și prea îngustul pe reliefuri (§6).
  **21.B↑c-2** gata pe 08.12, unită în `main` pe 08.12 (`ade930a5`, PR-ul `AndreiBesliu/cvs2#170`), reparațiile
  recenziei lui 21.B↑a–c: proba e2e exportă și cu analiza pornită (același G-code, octet cu octet), apoi trece finisarea
  de la T2 la T7 și exportă din nou; cheia judecății ține frezele văzute cu T-ul lor (`cheieDeJudecat`), deci banda
  spune T-ul de acum, iar masca se refolosește; numerele se adună pe instanțe, cum spunea ADR 0393 (masca rămâne una pe
  piesă și nod; frezele, o dată; funcțiile pure în `src/app/inaccesibileCalcul.ts`). Otrăvurile `21.B-c2` 13 / 13;
  `21.B-c` 22 / 22, din nou. Recenzia (48098117286, 0,56 $): un mărunțiș („fără un calcul nou” la schimbarea T-ului,
  nedovedit de probă), pentru felia următoare. Nimic pe server; documentul rămâne v42.
  **21.B↑c-3** gata pe 09.12, unită în `main` pe 09.12 (`0fcd7abf`, PR-ul `#171`): mărunțișul recenziei lui 21.B↑c-2.
  Vederea 3D numără măștile socotite (`data-masti-socotite` pe bandă), iar proba e2e cere 1 după prima judecată, după T2
  → T7, după „+1” și după reîncărcare. Otrăvurile `21.B-c3` 4 / 4. Recenzia (48262687082, 0,20 $): nimic de raportat.
  **21.B↑d** (prea îngustul pe reliefuri, ADR 0393 §6) și **21.B↑e** (harta pe planșă) sunt gata pe ramura liniei;
  recenziile lor au găsit un text greșit pe un relief lipsă (important) și patru mărunțișuri, reparate în **21.B↑e-2**.
  Cu ele, pe aceeași ramură, **21.C↑a…d-2** (rândul 105, ADR 0394 propus: modelul mai înalt decât freza sau decât placa,
  din felii; **documentul v43**, `felie: { jos, sus }` pe relief și pe model; fereastra „Taie în felii…”; fișa plăcii
  21, o cupolă Ø40 × 54 din trei foi de MDF 18). Vârful `5388d61e` are porțile verzi; lotul așteaptă recenziile, oprite
  de limita contului API (vezi deciziile).
  **Abonamentele, partea pură (ADR 0400, felia 29.A↑a)** gata pe 06.12, pe linia Abonamentelor (`wip/29.A-abonamente`),
  unită în `main` pe 06.12 (`7aa2595e`, PR-ul `AndreiBesliu/cvs2#141`): `shared/abonamente.ts` (forma catalogului,
  judecata lui cu lista albă, catalogul de pornire Hobby / Pro / Atelier cu prețurile ediției întâi, abonamentul în
  vigoare cu grația de 1 zi, planul efectiv cu abonamentul); capabilitățile noi `3d`, `planse`, `posturi-atelier`;
  planul `abonament` în drept. Fără server, fără Stripe și fără interfață încă: 29.A↑b (catalogul pe server și în
  Stripe, pe emulatoare) urmează. **Capcana pentru 29.A↑b:** `capabilitatiPlan('abonament')` dă toate capabilitățile,
  deci capabilitățile unui abonat se iau din nivel, nu din plan (spus liniei, cu proba).
  **Catalogul abonamentelor pe server și sincronizarea cu Stripe, pe emulatoare (ADR 0400, felia 29.A↑b)** gata pe
  06.12, pe aceeași linie, unită în `main` pe 07.12 (`c4785c6c`, PR-ul `AndreiBesliu/cvs2#141`), după două runde de
  recenzie (47688529399, 47700698257): callable-ul `abonamente` ține catalogul nivelurilor, prețurilor și reducerilor în
  `abonamente/catalog` (fără nicio regulă: închis clientului), scris doar cu „Abonamente: administrează” (permisiunea
  nouă, a 14-a), cu lista albă la scriere și la citire, și îl sincronizează cu Stripe (pe Stripe-ul fals, care ține
  idempotența ca Stripe). Un nivel cu abonați care încă există în Stripe nu se șterge, iar o schimbare care le ia ceva
  cere confirmarea (Q9). O salvare își pune întâi o rezervare (5 min) în `abonamente/sincronizare`, în aceeași
  tranzacție cu versiunea; una căzută la jumătate rămâne „de reluat”, cu pașii ținuți, reluați la salvarea următoare.
  Cheile de idempotență poartă conținutul pasului și generația locului: un răspuns pierdut se reia pe același obiect,
  iar o reducere sau un nivel scos și pus la loc primește obiecte noi. **Fără cheile Stripe încă:** 29.A↑b-3 (portul
  adevărat, pe test) cere cheile de test ale owner-ului în Secret Manager. La publicare, serverul pleacă înaintea
  site-ului (funcția `abonamente`, regulile). Mărimea, neschimbată (`/admin` 139,8 / 200).
  **Webhook-ul Stripe și callable-ul `abonament`, pe emulatoare (ADR 0400, felia 29.A↑c)** gata pe 07.12, pe aceeași
  linie, unită în `main` pe 07.12 (`c78c6a42`, PR-ul `AndreiBesliu/cvs2#147`), la „ok, continua” al owner-ului: funcția
  HTTP `stripeWebhook` (doar POST) verifică singură semnătura Stripe (HMAC-SHA256, v1, toleranța 300 s, comparare în
  timp constant; fără pachetul `stripe`), citește abonamentul din Stripe prin port (ordinea evenimentelor nu contează)
  și ține fiecare eveniment o singură dată (`stripeEvenimente/{evt}`, în aceeași tranzacție cu contul, TTL 30 de zile);
  pe cont scrie `abonament` (nivelul, perioada, starea, capetele perioadei, anularea la capăt), clientul Stripe și
  dreptul refăcut. Callable-ul `abonament` (App Check) dă catalogul nivelurilor vizibile (fără id-uri Stripe), plata
  (prețul îl alege serverul, cu adresa confirmată; cu un abonament existent, portalul) și portalul; adresele de
  întoarcere, doar de pe originile instanței. `abonamente/*` și `stripeEvenimente` rămân închise clientului. **Fără
  portul adevărat încă:** amândouă primesc `stripe: null` (webhook-ul răspunde 503, callable-ul `unavailable`) până la
  29.A↑b-3, cu cheile owner-ului. La publicare, serverul pleacă înaintea site-ului (`stripeWebhook`, `abonament`,
  indexul TTL). Nimic în editor; mărimile, neschimbate.
  **Reparațiile recenziei lui 29.A↑c (felia 29.A↑c-3)** gata pe 07.12, unite în `main` pe 07.12 (`73ac3a8b`, PR-ul
  `AndreiBesliu/cvs2#150`): `plateste` întreabă Stripe prin port, deci cu un abonament viu al clientului trimite în
  portal, iar cu o sesiune Checkout deschisă pe același preț o dă pe aceeași (cheia ține de seria sesiunilor contului,
  crescută într-o tranzacție, nu de minut); cu o sesiune pe alt preț, o închide întâi. Webhook-ul ține două abonamente
  vii ale aceluiași cont ca `abonament-dublu`, fără să sară între ele, cu dublura în jurnalul erorilor. Perioada e în
  secunde în contractul portului (`perioadaDeS`, `perioadaPanaS`), înmulțită cu 1 000 în webhook. Cheile de idempotență
  cuprind toți parametrii. Limitele știute, scrise în ADR 0400: abonamentul se citește fără comparație de ordine.
  **29.A↑c-4** gata pe 07.12, unită în `main` pe 07.12 (`24f8e725`, PR-ul `AndreiBesliu/cvs2#155`), după recenzia lui
  c-3 (47855801559): o a doua cerere `plateste` care a citit contul și Stripe înaintea sesiunii întoarse altei ferestre
  nu mai crește seria orbește (tranzacția nu scrie nimic, cererea se uită din nou în Stripe); când abonamentul ținut se
  încheie, webhook-ul pune în cont abonamentul încă viu al aceluiași client (`abonamenteleClientului`, rezultatul
  `inlocuit`), deci omul nu plătește fără drept. Probele pe emulatoare, scrise întâi; otrăvurile 10 / 10. Stripe-ul
  rămâne cel fals până la 29.A↑b-3 (cheile owner-ului).
  **Fila Abonamente din `/admin` (ADR 0400 §E, §G, Q9, Q11 b; felia 29.A↑d)** gata pe 07.12, unită în `main` pe 07.12
  (`1931ef16`, de pe ramura `wip/29.A-abonamente`): în grupul Clienți, după Utilizatori, pentru owner și cine are
  „Abonamente: administrează”: starea față de Stripe (sincronizat, de reluat, fără Stripe, cu ultima eroare), nivelurile
  (numele și descrierea în ambele limbi, capabilitățile ca bife, prețul pe lună și pe an în euro, ordinea, vizibil,
  abonații fiecăruia; „Scoate” oprit cât are abonați), reducerile (codul, procent sau sumă, durata, nivelurile, ziua de
  sfârșit, folosirile) și istoricul versiunilor (ultimele 20, din `citeste`). Fără catalog în bază, „Pornește de la
  catalogul de pornire”; nimic salvat fără „Salvează”. O schimbare de capabilități pe un nivel cu abonați întoarce
  confirmarea (câți sunt, ce câștigă și ce pierd) și se salvează abia după „Confirmă și salvează”. Formularul e pur
  (`src/admin/abonamente/formular.ts`: prețurile ca text în euro, greșelile pe câmp cu codurile judecății de pe server).
  Fila stă în pagina `/admin`: 139,8 → 147,7 / 200 kB. Otrăvurile 15 / 15. **Recenzia (47930612569, 0,68 $) a găsit două
  lucruri importante:** un nivel nou cu id-ul schimbat, apoi încă unul nou, primeau aceeași cheie internă (`nou:${id}`),
  iar primul se pierdea la prima tastare; fila scria „1 abonați”, iar proba e2e cerea chiar textul greșit. Întoarse
  liniei ca 29.A↑d-2, înaintea lui 29.A↑e. **29.A↑c-5** gata pe 07.12, unită în `main` pe 07.12 (`7e98768c`, PR-ul
  `#159`), mărunțișurile recenziei lui c-4 (47897299759): abonamentul care ia locul celui încheiat se alege întâi după
  drept (activ sau în probă, apoi cu plata întârziată, apoi restul), apoi după capătul perioadei și id; limita „după
  trei încercări” din plată, care nu se putea atinge, e acum o eroare internă la a doua reverificare; orele lui c-4 în
  fișă. Otrăvurile `29.A-c5`. Stripe-ul rămâne cel fals până la 29.A↑b-3.
  **29.A↑d-2 și 29.A↑d-3** gata pe 08.12, unite în `main` pe 08.12 (`250b6ce2`, `a8dcc274`; ramura
  `wip/29.A-abonamente`), reparațiile recenziilor lui 29.A↑d (47930612569) și d-2 (47959268906): cheia unui rând nou din
  fila Abonamente e un contor, nu id-ul, deci două niveluri noi nu se mai suprascriu; numărul abonaților cu plural („1
  abonat”, „20 de abonați”); „Ordinea” și „Luni” se pot goli (golul e greșeală pe câmp); un nivel nou ia ordinea după
  cea scrisă în câmpuri, nu după cea citită; cât salvarea e în curs și se recitește catalogul, tot formularul e oprit,
  iar mesajul salvării vine abia cu citirea de după, deci nimic scris nu se pierde. Otrăvurile `29.A-d2` 12 / 12 și
  `29.A-d3` 3 / 3. **Panoul „Abonamentul…” (ADR 0400 §D 10–11; feliile 29.A↑e-1 și 29.A↑e-2)** gata pe 08.12, unite în
  `main` pe 08.12 (`a8dcc274`, `8735087e`): în meniul contului, după „Contul meu…”, doar cu contul deschis: linia
  planului (proba, reînnoirea, „se încheie”, plata eșuată cu sfârșitul grației), nivelurile vizibile cu prețul lunar sau
  anual și „Alege” (spre Checkout), portalul; fără Stripe, „Plata vine în curând”; cu un abonament viu, doar portalul.
  Lângă exportul G-code oprit de plan și deasupra lui Pornește din Mașina, „Abonamentul…” deschide panoul; la
  întoarcerea din Checkout (`?abonament=platit` / `renuntat`), adresa se curăță, iar panoul se deschide singur: după
  plată recitește catalogul până vine abonamentul, apoi reconfirmă contul. Acțiunea `catalog` a callable-ului
  `abonament` spune și abonamentul și portalul contului (la publicare, serverul pleacă întâi). Bucata `PanouAbonament`,
  doar online, 2,7 / 10 kB; pornirea +0,4 kB (116,0; cu ușa și cu Atelierul 122,9 / 125: mai sunt 2,1 kB). Otrăvurile
  `29.A-e1` 12 / 12, `29.A-e2` 8 / 8 și `29.A-e2b` 4 / 4. **Recenzia lui e-1 (47983806219, 1,22 $) a găsit butonul
  portalului arătat și personalului și unui cont dezactivat, deși ADR-ul spune „nimic”:** linia o face ca 29.A↑e-3, cu
  recomandarea sesiunii principale (portalul rămâne când serverul îl dă, ca omul să-și poată anula un abonament rămas;
  ADR-ul și comentariul se îndreaptă; proba din browser cere textul întreg al plății eșuate). **Recenzia lui e-2
  (47996759631, 1,32 $) a găsit contul nereconfirmat după plată când panoul se închide (sau recitirile se termină)
  înaintea webhook-ului:** panoul redeschis arată abonamentul, dar dreptul ținut rămâne expirat, deci exportul și
  Pornește rămân oprite până la o reîncărcare; întors liniei, în 29.A↑e-3 sau ca 29.A↑e-4. Stripe-ul rămâne cel fals
  până la 29.A↑b-3 (cheile owner-ului).
  **29.A↑e-3 și 29.A↑e-4** gata pe 08.12, unite în `main` pe 08.12 (`db75a6d1`, `c1ecd7ce`; `wip/29.A-e3`, PR-ul `#164`,
  și `wip/29.A-e4`, PR-ul `#167`), reparațiile recenziilor lui e-1, e-2 și e-3: portalul rămâne la personal și la un
  cont dezactivat care are client Stripe (ADR-ul și comentariul îndreptate, codul neschimbat; alegerea, la owner, cu
  recomandarea aplicată); panoul reconfirmă contul o dată pe deschidere ori de câte ori catalogul spune un abonament
  activ sau în probă pe care dreptul ținut nu-l are (`dreptInUrma`, pură), judecat cum îl vede poarta exportului
  (`dreptLaZi` la acum, deci și un abonament pe același nivel, expirat local după zilele offline sau după grație), deci
  exportul și Pornește se deschid fără reîncărcare; proba ferestrei exportului fără „Abonamentul…” cu dreptul în regulă;
  proba panoului fără cont, după rețeaua liniștită. Otrăvurile `29.A-e3` 8 / 8 și `29.A-e4` 4 / 4. Recenziile: e-3
  (48022679817), un lucru important (dreptul expirat local), făcut în e-4; e-4 (48036678980), curată. **Veniturile (ADR
  0400 §E 13; feliile 29.A↑f-1 și 29.A↑f-2)** gata pe 08.12, unite în `main` pe 08.12 (`2975718f`, de pe `wip/29.A-f`,
  PR-ul `#165`): sumele, pure, în `shared/venituri.ts` (MRR din abonamentele active și cele anulate la capăt, la prețul
  din catalog, anualul pe 12, rotunjit o dată; ARPU; proba, plata eșuată și încheiatele, numărate fără bani; pe
  niveluri, cu cele din afara catalogului separat); jobul `agregaVenituri` (02:45, ora României, cu marcaj) scrie
  `venituriZi/{zi}`, fără conturi, cu TTL de doi ani; permisiunea nouă „Venituri: citește” (`venituri.citeste`, a 15-a);
  fila **Venituri** din `/admin`, în grupul Clienți, între Utilizatori și Abonamente: cifrele ultimei zile și diferența
  față de acum 30 de zile, nivelurile cu numele din catalog, „MOD DE TEST”, data calculului, linkul spre panoul Stripe;
  nicio cerere spre Stripe. `/admin` 147,9 → 151,3 / 200 kB. Otrăvurile `29.A-f1` 17 / 17 și `29.A-f2` 14 / 14.
  **Recenzia (48051556799, 0,54 $) a găsit două lucruri importante:** Firestore poate întoarce cheile hărții `peNivel`
  după nume, deci nivelurile ieșeau alfabetic, nu în ordinea catalogului; „1 abonamente”, cu proba care cerea textul
  greșit. Făcute de linie ca 29.A↑f-4, pe ramură, cu 29.A↑f-3 (Diagnoza Stripe), la porți. **La publicare, serverul
  pleacă întâi** (`agregaVenituri`, regulile `venituriZi`, indexul TTL).
  **29.A↑f-3 (Diagnoza Stripe, ADR 0400 §E 14) și 29.A↑f-4 (reparațiile recenziei veniturilor)** gata pe 08.12, unite în
  `main` pe 08.12 (`828f0b82`, de pe `wip/29.A-f`, PR-ul `#165`). **f-3:** webhook-ul ține în `stripeDiagnoza/webhook`
  ultimul eveniment cu semnătura bună (clipa, felul, rezultatul, modul din `livemode`) și clipa ultimului refuz pe
  fiecare motiv, fără conturi și fără id-uri Stripe; refuzurile se scriu cel mult o dată pe minut pe instanță; fila
  Diagnoză arată webhook-ul din ultimele 24 h, refuzurile recente și cheia față de instanță; regula dă doar citirea, cu
  `diagnoza.citeste`. **f-4:** jobul scrie și `ordineNiveluri` (ordinea catalogului), iar fila Venituri așază nivelurile
  după ea (un nivel din afara ei, sau o zi veche fără ea, vine după nume); pluralul („un abonament e…”, „20 de
  abonamente sunt…”); ziua stricată din proba e2e e acum ziua de azi. Otrăvurile `29.A-f3` 14 / 14 și `29.A-f4` 7 / 7.
  `/admin` 151,3 → 152,9 / 200 kB. Recenzia (48081483086, 0,71 $): nimic important; două mărunțișuri (comparația probei
  e2e pe `zi(31)`, care după trecerea la ora de iarnă cade, câteva nopți pe an, după limită; `eveniment` numit greșit
  refuz dinaintea semnăturii), pentru f-5. Rămân pe linie: f-5 (fila Utilizatori), „diferit de catalog” și listele
  plăților, 29.A↑g, 29.A↑b-3 (după cheile owner-ului).
  **29.A↑f-5 (abonamentele în fila Utilizatori) și 29.A↑f-6 (reducerea pe un cont; ADR 0400 §G 22, Q10 a)** gata pe
  12.12, unite în `main` pe 12.12 (`00682dc7`, PR-ul `#186`; `bdedaca8`, PR-ul `#197`), la cuvântul owner-ului din 12.12
  („Poti sa pornesti toate sesiunile eventual cu ce recomandari au ele”). **f-5:** fiecare cont își citește abonamentul
  ținut de webhook și dreptul calculat de server: planul „Abonament” cât dreptul nu s-a terminat, în ordinea serverului;
  pe rând, nivelul și starea, cu capătul dreptului; filtrul „Abonament”; în panoul contului ales, abonamentul întreg. Cu
  reparațiile recenziei lui f-3 și f-4 (proba veniturilor pe ceas fix, refuzurile rărite). **f-6:** cine scrie catalogul
  (`abonamente.administreaza`) pune pe abonamentul unui cont, din fila Utilizatori, cuponul unei reduceri din catalog,
  sau îl scoate: acțiunea `reducere-cont` a callable-ului `administreazaAbonamentele` (abonamentul încă viu în Stripe,
  reducerea pornită, pe nivelul lui și neexpirată; o singură regulă, `shared/reducereCont.ts`); contul nu se scrie la
  cerere: webhook-ul ține reducerea în `abonament.reducere`, din cuponul citit din Stripe. **La publicare, serverul
  pleacă întâi** (`administreazaAbonamentele`, `stripeWebhook`). **29.A↑f-7 („diferit de catalog”, ADR 0400 §G 23)**
  gata pe 12.12, unită în `main` pe 12.12 (`a26e271e`, PR-ul `#198`): webhook-ul ține o copie a produselor, prețurilor
  și cupoanelor din Stripe în `stripeObiecte` (închisă clientului); `citeste` întoarce diferențele (preț sau cupon
  străin, preț, produs sau cupon oprit), iar „Lasă” (`lasa-diferenta`) ascunde una, cu auditul; lista stă în fila
  Abonamente. Obiectele noastre se recunosc după `metadata.cncvs2`. **La 29.A↑b-3, endpoint-ul webhook-ului cere în plus
  `product.*`, `price.*` și `coupon.*`.** Stripe-ul rămâne cel fals până la 29.A↑b-3. Recenziile, după ridicarea limitei
  API.
  **Plafonul pornirii 120 kB (ADR 0145, decizia owner-ului din 24.11, „ok, ridica plafonul pornirii la 120 kB”):** după
  lotul al paisprezecelea, pornirea era 109,9 kB, cu ușa 114,4 și cu Atelierul 114,7 / 115, iar feliile următoare ale
  frezelor, exportului și aranjamentelor nu mai încăpeau în 0,3 kB. Poarta judecă tot trei măsuri sub același plafon
  (pornirea, cu ușa, cu ușa și cu aranjamentul ales); acum rămân ~5,3 kB. **Ce nu trebuie înaintea primei randări stă
  tot la cerere, iar o felie își spune în raport cât adaugă în pornire.** Totalul rămâne 900 kB.
  **Plafoanele: totalul 1 000 kB, pornirea 125 kB (ADR 0146, decizia owner-ului din 25.11, „ok, ridica plafonul total la 1000 kB si pornirea la 125 kB”):**
  după a treizecea unire, totalul era 880,9 / 900 kB și pornirea cu ușa și cu Atelierul 116,4 / 120, iar frezele,
  relieful și cotele lucrau toate în același rest (19,1 kB și 3,6 kB). Acum rămân 119,1 kB în total și 8,6 kB în
  pornire. **Regulile feliilor rămân:** ce nu trebuie înaintea primei randări stă la cerere, un calcul greu stă în
  workerul lui, iar felia își spune în raport cât adaugă la total și la pornire. O creștere următoare cere iar decizia
  scrisă; pârghiile mari (Preact, modulele în afara precache-ului) rămân ale owner-ului.
  **Plafonul total 1 200 kB (ADR 0147, decizia owner-ului din 29.11, „ok, ridica plafonul la 1200 kB si porneste cele patru si poti incepe 4.Proiectele”):**
  după a optzeci și una unire, totalul era 967,5 / 1 000 kB, iar cele patru lucruri pornite atunci (3D din modele,
  Relieful 2, canelurile și teșirea, proiectele) nu încăpeau în 32,5 kB. **Pornirea rămâne 125 kB** (cu ușa și cu
  Atelierul, 117,9: mai sunt 7,1 kB), deci o felie care atinge pornirea își face întâi loc. La plafonul următor se pun
  întâi pe masă modulele aduse la prima folosire, cu cifrele lor.
  **Proiectele: depozitul pe proiecte (ADR 0370 §1–§2, §7, felia 15.C↑a-1, adusă din etapa 15)** gata pe 29.11, pe linia
  Proiectelor (lucrată de sesiunea principală, ramura `wip/15.C-proiecte`), unită în `main` pe 29.11 (`63699ec3`). ADR
  0370, acceptat de owner cu 1c, 2a, 3a, 4a.
  Browserul ține mai multe proiecte: versiunile fiecăruia stau în `cncvs2-proiecte` sub cheia `[id, rev]`, cu blocarea de
  scriitor și canalul proiectului (`src/app/proiectLocal.ts`, `deschideProiect(id)`); proiectul de până acum rămâne sub
  `proiect`, cu numele de atunci. Fila își citește proiectul la pornire (`src/app/proiectFila.ts`: ancora
  `#proiect=<id>`, apoi fila, apoi ultimul deschis în browser; cheia `cncvs2.proiect`, în `sessionStorage` și în
  `localStorage`). Fără interfață încă: lista și fereastra „Proiectele” vin în 15.C↑a-2. **Cine citește versiunile
  păstrate ca să afle ce resurse se mai folosesc (curățarea imaginilor, a reliefurilor, a oricărei baze noi ținute după
  amprentă) le ia pe ale tuturor proiectelor, cu `citesteVersiunile`:** înainte, fila unui proiect ar fi șters resursele
  celorlalte. **O probă e2e care citește `cncvs2-proiecte` găsește cheile mai multor proiecte; a proiectului de până
  acum e `['proiect', rev]`.** Documentul rămâne v32; nimic pe server. Felia: pornirea +0,3 kB (112,4; cu ușa și cu
  Atelierul 118,2 / 125), totalul +0,3 kB (967,8 / 1 200).
  **Lista și fereastra „Proiectele” (ADR 0370 §1, §2, §6, felia 15.C↑a-2)** gata pe 29.11, pe aceeași linie, unită în `main` odată cu a-1. Fereastra
  (`src/app/Proiectele.tsx`, la cerere, cu modulul de mesaje `proiecte`) se deschide din meniul contului (rândul
  „Proiectele…”, înaintea frezelor), din paletă (`vedere.proiecte`, de oriunde) și cu Ctrl+O: proiectele din browser, cu
  cel deschis în filă marcat; „Deschide” (fila așteaptă salvarea, pune proiectul în adresă și se reîncarcă pe el), „În
  filă nouă”, „Redenumește”, „Proiect nou”. Lista e un catalog într-o bază a ei (`cncvs2-proiecte-lista`,
  `src/app/proiecteBaza.ts`; regulile pure în `src/app/proiecteLista.ts`), refăcut din cheile versiunilor când lipsește;
  un nume folosit primește „(2)”. **Proiectul filei e `idProiect`, dat aplicației de pornire (`main.tsx`): cine are
  nevoie de el îl ia de acolo, nu citește adresa.** **Un rând nou în meniul contului se numără și în `meniuCont.test.ts`,
  `manual.test.ts`, `cont.spec.ts` și `tichete.emulator.spec.ts`; un capitol nou al manualului, și în `manual.spec.ts`
  (45).** Documentul rămâne v32; nimic pe server. Felia: pornirea +0,2 kB (112,6; cu ușa și cu
  Atelierul 118,4 / 125), totalul +4,0 kB (971,8 / 1 200).
  **Numele proiectului în titlul filei, foaia activă pe proiect, proiectul filei neschimbat cu o lucrare pornită (ADR 0370
  §2, §6, felia 15.C↑a-3)** gata pe 29.11, pe aceeași linie, unită în `main` odată cu ele. Titlul filei browserului poartă numele proiectului, după
  părțile lucrărilor („45 % · Raft · CNC Vector Studio”; `titluFila.ts`, sursa `proiect`). Foaia activă se ține pe proiect
  (`cheieFoaie`, `src/app/foaiaActiva.ts`; proiectul de până acum, sub cheia veche). Cu o lucrare pornită pe mașină din
  filă, fereastra „Proiectele” oprește „Deschide” și „Creează și deschide”, cu motivul; „În filă nouă” rămâne. **O probă
  e2e care citește titlul filei îl cere cu numele proiectului („Proiect 1 · CNC Vector Studio”). O vedere ținută în
  browser care ține de un proiect își pune id-ul lui în cheie, ca foaia activă.** Urmează 15.C↑a-4 („Duplică” și coșul de
  30 de zile) și 15.C↑a-5 (miniatura). Felia: pornirea +0,1 kB (112,7; cu ușa și cu Atelierul 118,5 / 125), totalul
  +0,4 kB (972,2 / 1 200).
  **„Duplică” și „Proiecte șterse”, coșul de 30 de zile (ADR 0370 §6, §8, felia 15.C↑a-4)** gata pe 29.11, pe aceeași
  linie (ramura `wip/15.C-proiecte-a4`), unită în `main` pe 29.11 (`b51ed349`). În fereastra „Proiectele”: „Duplică” (o copie cu ultima versiune, cu numele și
  „(2)”), „Șterge” (proiectul trece în „Proiecte șterse”: înregistrarea din listă primește `sters`, clipa ștergerii),
  „Readu-l” (30 de zile, `ZILE_COS`) și „Șterge de tot…” (după o întrebare); după 30 de zile, proiectul pleacă singur la
  curățarea de la pornire (`golesteCosul`, înaintea curățării imaginilor și reliefurilor). Un proiect deschis în vreo filă
  nu se șterge (`eDeschis`: blocarea de scriitor, cu Web Locks). Un proiect șters nu rămâne „ultimul deschis”, iar deschis
  din adresa lui se întoarce în listă. **Lista are și proiecte șterse: cine o citește pentru proiectele omului ia
  `active(lista)`, iar numele sunt singure doar printre ele. Cine ține ceva pe proiect (versiuni numite, miniaturi,
  legătura cu un fișier) își șterge partea în `stergeDeTot`.** Felia: pornirea +0 (112,7; cu ușa și cu Atelierul 118,5 / 125), totalul +1,1 kB
  (973,8 / 1 200, cu 16.A↑f-6).
  **Desenul foii active și foaia pe scurt pe fiecare proiect (ADR 0370 §1, §6, felia 15.C↑a-5)** gata pe 29.11, pe
  aceeași linie (ramura `wip/15.C-proiecte-a5`, PR-ul `AndreiBesliu/cvs2#92`, împreună cu a-4), unită în `main` pe 29.11 (`b51ed349`). Miniatura e desenul foii active, ca
  SVG (`src/app/miniatura.ts`, pură: ca în raportul foilor; pe cutii peste 100 000 de caractere), ținută în
  înregistrarea proiectului împreună cu foaia pe scurt, la 3 s după ultima salvare (`dupaSalvare`) și la deschiderea
  ferestrei (`tineMiniatura`, într-o singură tranzacție); cartonașul o arată ca imagine. **Cine scrie în înregistrarea
  unui proiect din afara ferestrei o face într-o singură tranzacție (citește și scrie înregistrarea aceea), nu prin
  lista citită înainte: altfel pierde o salvare, o redenumire sau o ștergere venite între timp.** Urmează 15.C↑b (fișierul
  `.cvs2`) și 15.C↑c (versiunile). Felia: pornirea +0, totalul +1,4 kB (980,9 / 1 200, cu Relieful 2).
  **Fișierul `.cvs2` (ADR 0370 §3, §4, feliile 15.C↑b-1…b-3)** gata pe 29.11, pe aceeași linie (ramura
  `wip/15.C-proiecte-b`), unite în `main` pe 29.11 (`4ac1eca5`). În fereastra „Proiectele”: **Salvează ca fișier…**
  (panoul cu mărimea în ambele feluri și bifa „Fără imagini, reliefuri și modele 3D”) și **Deschide un fișier…**
  (fișierul intră în listă ca proiect nou, cu imaginile și reliefurile puse în bazele lor; nu acoperă nimic); un `.cvs2`
  lăsat pe planșă deschide fereastra cu o întrebare; se deschid și documentul simplu (`.json`) și cel atașat unei
  raportări (`.json.gz`). Formatul e pur, în `src/app/fisierCvs2.ts` (arhiva stocată, cu aceiași octeți din aceleași
  intrări; cititorul cu refuzurile lui), iar partea din browser în `src/app/proiectFisier.ts` (la cerere, cu fereastra).
  **Un fișier deschis trece prin ușa proiectului salvat (`documentDinText`, `src/app/proiectLocal.ts`): nu se scrie altă
  ușă.** **O resursă nouă a documentului, ținută în browser după amprentă (ca imaginile și reliefurile; de pildă
  rețelele modelelor 3D), își cere felul ei în `fisierCvs2.ts` (`FelResursa`, `caleResursa`), strângerea și punerea la
  loc în `proiectFisier.ts`, cazul ei în corpus (`scripts/cvs2-corpus.ts`) și valorile pe hârtie în oracolul Python
  (`test/oracles-py/cvs2_fisier.py`, pas în jobul `oracol-export2d`): altfel fișierul unui proiect o pierde pe tăcute.**
  **Își cere locul și în textele ferestrei „Proiectele” (eticheta bifei, mărimile, mesajele unui fișier adus,
  `src/i18n/proiecte.*.ts`) și în manual** (15.C↑d-2, în `main` din 30.11, `8382a9f8`: bifa numește și modelele 3D).
  Documentul rămâne v33; nimic pe server. Felia: pornirea +0,2 kB (113,0; cu ușa și cu Atelierul 118,8 / 125), totalul
  +4,1 kB (985,7 / 1 200).
  **Versiunile proiectului deschis (ADR 0370 §5, felia 15.C↑c)** gata pe 29.11, pe aceeași linie (ramura
  `wip/15.C-proiecte-c`, peste 15.C↑b), unită în `main` pe 29.11 (`aec64ab5`). Pe proiectul deschis în filă, butonul **Versiunile** arată versiunile păstrate
  (ultimele 20), cea mai nouă sus, cu „cea de acum”: numărul, clipa scrierii și acțiunea care a scris-o, în limba de
  acum; **Deschide ca proiect nou** aduce o versiune veche alături, ca „<nume> (versiunea N)”, prin ușa proiectului
  salvat, fără să atingă proiectul. Nota fiecărei versiuni (`{ la, actiune }`) stă în lista proiectelor (magazinul
  `versiuni` al bazei `cncvs2-proiecte-lista`, cheia `[id, rev]`), scrisă de `noteazaSalvarea` odată cu clipa salvării
  și ținută cât versiunile. **Acțiunea e cea în timpul căreia s-a scris documentul:** registrul o spune
  (`actiuneInCurs`, `src/ui/actiuni.ts`), iar aplicația o ține minte când scrie istoricul (`actiuneScrisa`, în
  `App.tsx`): **cine scrie istoricul din alt loc decât `scrie` al contextului face la fel.** **Cine așteaptă salvarea
  (`asteaptaSalvarea`) așteaptă și nota ei.** O versiune fără notă (de dinaintea feliei) se vede doar cu numărul.
  Documentul rămâne v33; nimic pe server. Felia: pornirea +0,1 kB (113,0; cu ușa și cu Atelierul 118,9 / 125), totalul
  +1,0 kB (986,7 / 1 200).
  **Proiectul legat de un fișier (ADR 0370 §4, felia 15.C↑d)** gata pe 30.11, pe aceeași linie (ramura
  `wip/15.C-proiecte-d`), unită în `main` pe 30.11 (`3e05d33c`). În Chrome și Edge, „Salvează ca fișier…” și „Deschide
  un fișier…” trec prin ferestrele de fișiere ale browserului (File System Access), iar proiectul rămâne **legat** de
  fișierul `.cvs2` ales: **Ctrl+S** (acțiunea `vedere.salveaza-fisier`, „Salvează în fișier”, din orice fereastră și din
  paletă) îl scrie din nou acolo, fără nicio fereastră, iar bara de jos spune „Salvat în „…”” până la schimbarea
  următoare. Proiectul stă tot în browser (răspunsul 2a): fișierul e copia lui la zi. Nelegat, Ctrl+S deschide
  „Proiectele” cu panoul „Salvează ca fișier…”. Regulile pure sunt în `src/app/legaturaFisier.ts`, baza legăturilor
  (`cncvs2-proiecte-fisiere`, făcută abia la prima legătură) în `src/app/legaturiBaza.ts`, ferestrele browserului și
  scrierea în `src/app/proiectLegat.ts` (la cerere). **Un fișier schimbat pe disc de la ultima noastră scriere sau
  citire (clipa modificării, mărimea) nu se acoperă pe tăcute: fereastra întreabă („Scrie peste” / „Renunță”).** Voia de
  scriere a browserului se cere la Ctrl+S, înaintea oricărei alte așteptări (are nevoie de gestul omului). Copia unui
  proiect, o versiune veche deschisă alături și un document simplu (`.json`) nu se leagă; un proiect șters de tot își ia
  legătura (`stergeDeTot`). În Firefox și Safari, fără ferestrele browserului, totul rămâne ca în 15.C↑b (descărcare,
  câmpul paginii). **O probă e2e care apasă „Salvează” din panoul fișierului sau „Deschide un fișier…” își spune drumul:
  fără ferestrele browserului (le șterge din pagină, ca `proiecte.fisier.spec.ts`) sau cu ele puse pe fișiere din OPFS
  (`cuFerestre`, în `proiecte.legat.spec.ts`); altfel, în Edge, se deschide o fereastră nativă pe care proba n-o poate
  apăsa.** Documentul rămâne v33; nimic pe server. Felia: pornirea +0,2 kB, totalul +2,8 kB.
  **Proiectele în cont (ADR 0371, acceptat cu 1a–7a; feliile 15.C↑e-1…e-5)** gata pe 13.12, scrise de sesiunea principală
  (ramurile `wip/15.C-proiecte-e`, `-e2` … `-e5`), unite în `main` ca unirile 221–223, 225 și 226: **e-1**, callable-ul `proiecte`
  (`functions/src/proiecte/`, contractul în `shared/proiecteCont.ts`): urcarea și coborârea în părți de cel mult 4 MiB,
  fișierele o singură dată pe cont după amprentă, versiunea pusă peste versiunea văzută, plafoanele (500 MB în
  `setari/conturi.spatiuProiecteMb`, 200 de proiecte, 10 versiuni, 60 de salvări pe oră); **e-2**, coșul din cont și jobul
  de noapte `curataProiectele` (04:30, în Diagnoza); **e-3**, fereastra „Proiectele”: „Salvează în cont”, secțiunea „În
  cont” cu „Adu aici”, starea pe cartonaș, întrebarea la o versiune mai nouă în cont. Colecțiile și fișierele din Storage
  sunt **închise clientului** (totul prin callable). **Un job nou de noapte schimbă proba filei Azi de pe emulatoare
  (`azi.emulator.spec.ts`), nu doar `joburi.test.ts` și `admin.test.ts`.** **Legătura cu proiectul din cont stă în
  înregistrarea proiectului din listă (`cont`): cine face o copie a unui proiect nu o ia, iar cine scrie înregistrarea o
  păstrează (spread).** **O probă e2e care citește o bază IndexedDB a aplicației nu o creează** (o deschidere fără ea face o
  bază goală, fără magazin, pe care aplicația n-o mai poate folosi: anulează `onupgradeneeded`). **e-4**, în fereastră,
  „Versiunile (N)” ale unui proiect din cont (o versiune veche vine nelegată), „Șterge din cont” și „Coșul contului” (30 de
  zile, „Readu”, „Șterge de tot…”); în `/admin`, „Spațiul proiectelor din cont (MB)” în Setări și, în Utilizatori,
  proiectele contului ales; nota de confidențialitate la zi. **Salvarea setărilor conturilor unește câmpurile** (înainte
  rescria documentul și ștergea `zileGratie`): **o setare nouă în `setari/conturi` intră în `SetariConturi`,
  `MARGINI_SETARI`, `setariDin` și `setariCerute` (`shared/conturi.ts`, `shared/conturiPlan.ts`), în formular și în
  istoric.** **e-5**, telefonul (sub 40 rem): cu contul deschis și o planșă goală, pornirea deschide „Proiectele” la cele
  din cont; un proiect legat de cont e acolo doar de citit (modul `telefon-cont`); „Trimite la mașină” pe cartonașul
  proiectului filei. **O citire de la pornire din lista proiectelor (sau din altă bază IndexedDB) rămâne legată de
  `catch`: fără IndexedDB cade, iar căderea e o condiție de operare; desprinsă (`void`), pleacă la raportor
  (`raportor.spec.ts`).** **Un buton care deschide o fereastră a aplicației dintr-o altă fereastră o deschide direct
  (`deschideExportul`), nu prin `executa`: acela nu rulează cât e deschis un dialog.** Rămâne e-6 (salvarea singură), la
  cuvântul owner-ului. Feliile: pornirea +0 (e-4), +0,3 kB (e-5: 116,8; cu ușa și cu Atelierul 123,7 / 125), totalul
  1 148,2 / 1 200 kB, `/admin` 158,3 / 200.
  **Conturile clienților: contul în aplicație (ADR 0116, felia 14.C↑, adusă din etapa 14)** gata pe 01.11, din sugestia
  owner-ului acceptată pe 31.10 și răspunsurile lui: butonul **Cont** (din 01.11 lângă butonul temei, sus în dreapta: controlul
  `cont` al aranjamentului), panoul contului (doar online,
  `src/app/PanouCont.tsx`), callable-ul `cont` (`conturi/{uid}`, proba de 14 zile la prima logare cu adresa confirmată,
  dreptul calculat pe server), contul ținut de aplicație (`src/app/dreptCont.ts`, 7 zile offline din `setari/conturi`),
  registrele cu capabilitățile din el (exportul G-code și pornirea senderului se opresc fără drept). **`firebase/auth` doar
  în `src/cloud/contEditor.ts`** (și `/admin` îl ia de acolo): altfel bundlerul face o bucată comună cu numele pachetului,
  iar un `import()` direct pe el scoate runtime-ul din pornire (reconfirmarea trece prin modulul panoului). Contul are
  categoria lui în poartă (doar online, plafon 32 kB). **Pornirea 98,4 (cu ușa 101,9 / 110 kB), totalul 433,1 / 450,
  /admin 196,9 / 200.**
  **Fila Utilizatori minimă și fila Setări (ADR 0116, felia 14.C↑b)** gata pe 01.11:
  - callable-ul `administreazaConturile` (planul unui cont: gratuit, o probă de N zile, dezactivarea, reactivarea, pe planul
    văzut; setările, doar owner-ul; auditul în tranzacție);
  - permisiunile `conturi.citeste` și `conturi.administreaza`;
  - regula care dă lista conturilor și `setari/conturi` doar owner-ului.

  **`/admin` e pe Firestore Lite** (`firebase/firestore/lite`: doar citiri o dată, fără ascultători): 102,8 / 200 kB. Un
  ascultător în timp real ar cere înapoi Firestore-ul întreg. **Ce folosesc doar serverul și `/admin` din conturi stă în
  `shared/conturiPlan.ts`**, nu în `shared/conturi.ts`: acela e în pachetul de pornire, iar ce importă adminul din el ar
  ajunge în pornire. **Pornirea 98,4 (cu ușa 101,9 / 110 kB), totalul 433,1 / 450.**
  **Importul WMF (ADR 0117, felia 26.A↑, adusă din etapa 26)** gata pe 01.11, într-o subsesiune (worktree-ul
  `wip/26.A-import-wmf`), după decizia din 07.10 („WMF propriu”): „Importă SVG / DXF / PDF / AI / EPS / WMF…” citește
  metafișierul Windows cu un cititor propriu (`src/io/wmf.ts`, codurile în `src/io/wmfCoduri.ts`), la cerere. Ușa se alege
  după nume (`.wmf`, `.apm`) și după antet; EMF-ul ajunge tot acolo și e refuzat cu motiv. Transformarea e a GDI-ului
  (fereastra, vizorul, modurile de mapare, SaveDC / RestoreDC), cu un player: antetul placeable e o pagină (25,4 / inch mm
  pe unitate, desenul unde e în cadru); fără antet, unitatea se alege în dialog (implicit 1/96 țol, ca LibreOffice) și
  desenul vine în colțul foii. **Arcul e trigonometric pe dispozitiv, afară de axa X oglindită singură (orar)**: măsurat
  în GDI, nu dedus. **Corpusul WMF e Python** (`test/oracles-py/wmf_import_corpus.py`, `struct`): fiecare fișier e redat
  de GDI pe „Microsoft Print to PDF” (doar pe Windows) și recitit cu PyMuPDF față de hârtie; un caz nou = înregistrările în
  generator + valorile pe hârtie, apoi `test/fixtures/wmf/` regenerat și comis (CI-ul îl regenerează fără GDI, `--fara-gdi`,
  și cere aceiași octeți). **Pornirea 98,4 (cu ușa 102,0 / 110 kB), totalul 437,5 / 450, /admin 102,8 / 200, după unirea cu
  14.C↑b și 5.1↑c.**
  **Senderul prin WiFi (ADR 0119, felia 3.6d)** gata pe 01.11:
  - **Conectează (WiFi)** din panoul mașinii: un WebSocket spre controlerul din rețeaua locală (FluidNC, grblHAL, podul ESP3D),
    peste același flux (`src/machine/websocket.ts`, transportul `retea`);
  - adresa, doar un IP local sau un nume `.local`, se judecă înainte de conectare: browserul (Chrome și Edge 147, cu
    permisiunea rețelei locale) ar bloca restul;
  - avertismentul căderii legăturii, înaintea primei porniri.

  **CSP-ul are schema `ws:` în `connect-src`** (acordul owner-ului), fără `wss:`. **Proba cap-coadă are emulatorul GRBL în
  spatele unui server WebSocket minimal** (`test/e2e/controlerWebSocket.ts`, fără dependențe: npm lipsește). Butonul
  **Cont** stă de pe 01.11 lângă butonul temei (controlul `cont` al aranjamentului).
  **Raportările clienților (ADR 0116 §C, felia 15.B↑a, adusă din etapa 15)** gata pe 02.11:
  - în meniul contului, cu contul deschis: **Raportează o problemă…** (felul, textul, poza planșei la bifă, datele aplicației
    și amprentele erorilor din sesiune) și **Raportările mele** (răspunsurile echipei; un răspuns nou pune un punct pe butonul
    Cont);
  - callable-ul `tichete` (cel mult 10 raportări pe cont pe zi, auditul în tranzacție) și fila **Tichete** din `/admin`
    (`tichete.citeste`, `tichete.raspunde`).

  **Editorul nu citește Firestore:** raportările trec prin callable. **Contractul pozei stă în `shared/poza.ts`, iar al
  tichetelor intră în editor prin `contEditor.ts`:** altfel bundlerul scoate o bucată nouă (contractul sugestiilor), iar
  bucata contului își pierde numele (o ia de la ultimul ei modul). **Cheia amprentei unei erori stă în `shared/amprenta.ts`**
  (contractul erorilor e în pornire). 15.B↑b (proiectul atașat și jobul de păstrare) e notată pentru mai târziu (decizia
  owner-ului din 02.11). **Pornirea 98,5 (cu ușa 102,0 / 110 kB), totalul 441,2 / 450, /admin 105,4 / 200, contul 28,8 / 32.**
  **Proiectul atașat și păstrarea tichetelor (ADR 0116 §12, §16, §18, felia 15.B↑b)** gata pe 07.11, în worktree-ul
  `raportari` (ramura `wip/15.B-raportari`), **unită în `main` pe 07.11** („Da, transmite”; rândul unirii, mai jos):
  - bifa **Atașează proiectul** în raportare (cel mult 10 MB; JSON-ul canonic, gzip, base64, prin callable-ul `tichete`);
    fișierul stă în Storage (`tichete/{id}/proiect.json.gz`), iar fila **Tichete** îl descarcă prin aceeași acțiune
    (`proiect`), verificat pe amprentă;
  - jobul **`pastrareTichete`** (04:00) șterge tichetele cu `rezolvatLa` mai vechi decât `zilePastrareTichete`, cu poza și
    proiectul, și fișierele rămase fără tichet; fraza păstrării în nota de confidențialitate.

  **Din client nu se citește și nu se scrie nimic în Storage** (`storage.rules` refuză tot); un fișier nou al serverului trece
  prin `functions/src/fisiere.ts`, iar o cale nouă sub `tichete/` intră în `idDinCaleProiect`, altfel jobul o numără
  necunoscută și n-o atinge. **Emulatorul Storage (9195) șterge `<temp>/firebase/storage/blobs` la oprire:**
  `scripts/test-emulator.ts` îi dă un dosar temporar al rulării; **el ignoră și precondiția `ifGenerationMatch`**. **Bucata
  contului nu importă `shared/poza.ts`** (bundlerul l-ar scoate într-o bucată nouă, `poza`, prinsă de build-ul determinist).
  Ținta de publicare `stocare` (regulile Storage) e în `TINTE_SERVER`. După unirea lui `main` (`1bf99c5`) în ramură:
  **pornirea 101,5 (cu ușa 105,1 / 110 kB), totalul 519,5 / 550, /admin 106,5 / 200, contul 29,6 / 32** (față de un build
  curat al lui `1bf99c5`: 101,5, 519,5, 105,4, 28,8).
  **Corpusul de aur al documentului (ADR 0121, felia 4.1↑, punctul 1 al etapei 4)** gata pe 02.11: același proiect de probă,
  salvat de aplicația fiecărei versiuni a schemei, v1 → v18 (commit-ul ei, în `ISTORIE`). Fiecare versiune deschide salvarea
  celei dinainte, cu migrarea ei, și adaugă ce a adus ea, de la grupul din v2 la strategia paralelă din v18. Intrările stau
  înghețate în `test/fixtures/documente/intrari/` (sha256 în `corpus.json`), ieșirile ușii de azi în `asteptat/`, iar
  documentele deschise atunci de fiecare versiune din salvarea celei dinainte în `istorie/`: migrările de azi le dau pe toate
  17 octet cu octet (nicio migrare scrisă nu s-a schimbat). Proba e `test/unit/documente.aur.test.ts`. Rețeta: `scripts/corpus-documente-reteta.ts`. Unealta: `scripts/corpus-documente.ts`
  (`--istorie` scoate sursele fiecărei versiuni cu `git cat-file --batch`, fără worktree și fără `tar`).
  **Plafonul total 500 kB (ADR 0122, felia 3.R, decizia owner-ului)** gata pe 02.11: la 441,2 / 450 kB, cele trei linii de
  lucru care urmau (contractele controlerelor și pachetul de atelier, restul textului, verificarea vectorilor) nu încăpeau în
  cei 8,8 kB rămași. Celelalte plafoane rămân. **Pornirea 98,5 (cu ușa 102,0 / 110 kB), totalul 441,2 / 500.**
  **Contractele atelierelor (ADR 0125, felia 4.6↑a, punctul 6 al etapei 4)** gata pe 02.11: NcStudio, RichAuto, Syntec, Mach3
  și Mach4, ca date (`src/post/contracte/`), după sonda s8, toate „documentate”. Contractul are câmpuri pentru ce lipsește sau
  diferă: comentariul, pauza, WCS-ul și inch pot fi `null`; `inceput`; șabloanele `scula.schimbare` / `pornire` / `compensare`;
  `rapidaSeparata`; `setari` (scrise în antet, arătate în fereastră); `senderAplicatie`; `numeScurt`. **Exportul atelierelor
  doar se descarcă:** în panoul mașinii ajunge doar familia GRBL. **Un contract nou intră în
  `test/unit/post.contracte.ateliere.test.ts`:** programul lui pe hârtie, codurile documentate ale controlerului (pe hârtie,
  cu sursa), iar cititorul dialectelor (`test/unit/ajutor-dialecte.ts`) îl compară pe corpusul CAM cu GRBL 1.1. Urmează 4.6↑b
  (pachetul de atelier, T0–T7). **Pornirea 98,4 (cu ușa 101,9 / 110 kB), totalul 448,9 / 500.**
  **Pachetul de atelier (ADR 0131, felia 4.6↑b)** gata pe 02.11: fișierele de probă T0–T7 ale celor opt controlere (setul
  din s8, Anexa B), scrise de postul aplicației, cu fișa fiecăruia (setările, ce se măsoară, valorile pe hârtie, amprentele
  SHA-256) și o arhivă, în `test/ateliere/` (`node test/ateliere/genereaza.ts`; `--verifica`). Pentru GRBL 1.1, e setul
  plăcii 3. **Un pachet trimis rămâne exact cel din repo:** o schimbare a postului care atinge un fișier de probă cade în
  `test/unit/ateliere.aur.test.ts` și cere un pachet nou, cu amprente noi (iar o probă din atelier făcută pe pachetul vechi
  rămâne a lui). Aplicația nu s-a schimbat.
  **Fișa plăcii 4 și placa de regresie (felia 4.9↑, punctul 9 al etapei 4)** gata pe 02.11: `docs/etape/placa-04.md`, cu
  șanțurile de calibrare din s4 (plată, bilă, V90, V60, arcul, plonjarea), câte un fișier pe freză în
  `test/placi/placa-04/`; fiecare cotă e prezisă de oracolul simulării (`test/unit/placa04.test.ts`). Placa de regresie e
  definită în aceeași fișă, din fișierele de aur ale plăcilor 1–4. Cu ea, etapa 4 n-are puncte fără mașină rămase: 8
  (laptopul de atelier) și plăcile cer owner-ul.
  **Gruparea (ADR 0130, felia 6.T↑, adusă din etapa 6)** gata pe 02.11, într-o sesiune paralelă (worktree-ul
  `wip/6.T-grupare`), la cererea owner-ului („vreau sa deschidem un worktree care sa faca si functia de group care sa stea
  langa ungroup”): **Grupează** (lângă Degrupează, meniul de clic dreapta, Ctrl+G) face din cel puțin două forme o piesă, cu un
  grup nou pe rădăcină, la bit în lume, cu operațiile înșirate (G-code-ul același cât formele stau una după alta). Gruparea e
  comanda `regrupeaza` a degrupării, cu `locuri` (indicii părților): inversa le pune exact unde erau. **Valorile care unesc
  V-carve-urile unei piese stau o singură dată, în `valoriVcarve` (`src/model/lume.ts`)**: lucrarea și gruparea le citesc de
  acolo. Două texte cu același V-carve se grupează (decizia owner-ului): grupul le sapă ca o singură regiune, deci se refuză
  doar când regiunile lor se ating sau se suprapun. **Pornirea 99,1 (cu ușa 102,6 / 110 kB), totalul 450,7 / 500, /admin 105,4 / 200, după unirea cu 4.6↑b și 4.9↑.**
  **Meniul global și fereastra Mașina (ADR 0132, felia 13.A↑, adusă din etapa 13)** gata pe 02.11, în worktree-ul
  `sender-ecran`: un rând sus, în toate ferestrele (zona `meniu`: marca, filele din `aranjament.ferestre`, locul indicatorului
  lucrării, căutarea, limba, tema, contul); bara de desen doar în Proiectare; Mașina pe tot ecranul, pe coloane, montată la
  prima deschidere și ținută montată. **Proiectarea acoperită rămâne montată și inertă:** o tastă nouă a desenului trece prin
  `ORIUNDE` (carcasa) și prin `activ` (modulul editării), altfel atinge desenul pe care omul nu-l vede. Indicatorul, pur, e
  `src/machine/indicator.ts`; lucrarea pornită e `cuPunctDeReluare` din flux (`beforeunload`, „Reîncarcă după lucrare”, prin
  semnalul `lucrarePornita` din pornire). **Pe ramură, pornirea 99,1 (cu ușa 102,6 / 110 kB), totalul 450,8 / 500.**
  Din 13.A↑b (03.11), bucata ferestrei Mașina vine în fundal după pornire, ca dialogurile (lista de preîncărcare, ADR
  0100): o bucată nouă la cerere fără locul ei în listă lasă prima deschidere goală. Și adusă, o componentă `lazy` suspendă
  la prima randare, iar React ține mesajul de încărcare ~300 ms: fereastra venită se montează direct (`FereastraMasina` din
  `App.tsx`). **Pornirea 100,0 (cu ușa 103,5 / 110 kB), totalul 453,2 / 500.**
  Din 13.A↑c (04.11), pe telefon (ADR 0132 §10): rândul al doilea al meniului e mereu al filelor și al indicatorului (un
  `::after` cât tot rândul îl începe); fila deschisă cu numele, celelalte doar cu iconița (deci **orice filă, și a unei
  extensii, are o iconiță**); indicatorul ia restul rândului, iar cuvântul unei stări lungi se taie cu „…”. **Un aranjament
  pe rânduri care trebuie să încapă se probează și cu un font lat** (`--font` pe Verdana; pe Linux, `system-ui` e lat), la 390,
  360 și 320 px. În CI, o probă e2e căzută își lasă urma și captura (`trace` / `screenshot` doar cu `CI`), iar rularea de
  noapte pune contextul paginii în jurnal și păstrează `test-results/` o săptămână: o cădere doar pe Linux se citește de acolo.
  **Bara de sus și extensia ei, pe două rânduri când nu încap (ADR 0053, completarea din 29.11; felia 3.Az)** gata pe
  29.11, în sesiunea principală, la cererea owner-ului („as vrea ca atunci cand meniul devine prea lat, sa se lase pe 2
  randuri”, cu captura ferestrei lui de ~1280 px, unde „3D” ieșea din fereastră), pe `wip/3.Az-extensie-randuri`, unită în `main` pe 29.11 (`4b3a680d`): peste
  telefon, bara, grupurile ei și extensia se rup pe rânduri; peste 75 rem, rândul barei are o singură coloană (cu trei,
  extensia lățea grila și nu se rupea); sub 95 rem, butoanele extensiei au 36 px, deci la 1280 px încape pe un rând; foaia
  se potrivește din nou când extensia iese mai înaltă decât locul ei. **O probă care cere „bara încape la 1280 px” cere și un
  singur rând (înălțimea sub 60 px): marginea din dreapta singură trece mereu, fiindcă bara se rupe. Un buton nou în
  extensie nu mai iese din fereastră, dar o poate trece pe două rânduri la 1280 px: `bara.randuri.spec.ts` o spune.**
  **Culorile categoriilor din extensia barei (ADR 0053, completarea din 30.11; felia 3.Be)** gata pe 30.11, în sesiunea
  principală, pe `wip/3.Be-culori`, unită în `main` pe 30.11 (`548f56c9`), la cererea owner-ului („Vreau si ca
  elementele din submeniu sa poata avea culori pe fundal in functie de categorie […] Asta vreau sa fie configurabil de
  catre user.”): cele șapte grupuri ale extensiei (`span.grup-extensie`, cu `data-categorie`) au fundalul categoriei
  lor, pe ambele teme; în Setări › Bara (secțiune nouă), bifa „Culori pe categorii” (pornită implicit), culoarea
  fiecărei categorii dintr-o paletă de nouă sau „Fără culoare”, tăria și „Înapoi la implicit”, ținute în browser
  (`cncvs2.bara`, `src/app/setariBara.ts`). **O secțiune nouă a extensiei intră într-un grup al unei categorii** (în
  `Editare.tsx`, `grup(...)`), iar o categorie nouă, în `CATEGORII_BARA`, cu culoarea ei implicită și textul în ambele
  limbi. Grupurile n-au margini interioare: extensia nu se lățește.
  **Fereastra Setări cu înălțimea fixă (ADR 0330, „Cererea owner-ului din 07.12.2026”; felia 3.Bh)** gata pe 07.12, în
  sesiunea principală, pe `wip/3.Bh-setari`, unită în `main` pe 07.12 (`73ac3a8b`, PR-ul `AndreiBesliu/cvs2#151`), la
  cererea owner-ului („ma deranjeaza cand fereastra asta isi tot schimba inaltimea atat de mult, face navigarea foarte
  aiurea. vreau sa aiba inaltime fixa”): cutia are 46 rem pe orice secțiune, strânsă pe un ecran scund de înălțimea
  maximă a dialogurilor; titlul, lista secțiunilor și „Închide” stau pe loc, iar doar secțiunea aleasă se derulează; pe
  telefon, lista deasupra. Doar `src/app/setari.css`. **O secțiune nouă de setări nu mai trebuie să încapă în fereastră:
  se derulează în ea.** **După `scripts/otravuri.py … e2e`, `dist/` rămâne cu ultima otravă: build din nou înaintea
  capturilor sau a altor probe** (capturile feliei arătaseră întâi un defect care era doar otrava H06).
  **3.Bh-2** gata pe 07.12, unită în `main` pe 07.12 (`9f618147`, PR-ul `AndreiBesliu/cvs2#153`): recenzia lui 3.Bh
  (47855782226) a găsit cota de probă din Setări › Cotele ieșind tăiată cu 16 px cât secțiunea se derulează (`top` era
  socotit pentru vechiul container al derulării); acum se lipește de marginea secțiunii (`top: 0`). Proba, căzută cu
  13,5 px pe codul de dinainte; otrăvurile H07, H08. Recenzia (47873288164), curată.
  **Sursele extensiilor fără tipuri, la fel pe orice Node (felia 3.Bi; Easy 3Draw 18.68.0)** gata pe 08.12, în sesiunea
  principală, pe `wip/3.Bi-node`, unită în `main` pe 08.12 (`12a0a059`, PR-ul `AndreiBesliu/cvs2#169`), după nota liniei
  Abonamentelor (`biblioteca.constructie.test.ts` cădea local, pe Node 26.14, și pe `main`): `stripTypeScriptTypes`
  (experimental) golește un comentariu din interiorul unui tip cu aceleași poziții, dar Node 26.13 scrie U+00A0 în locul
  unei litere de doi octeți (ă, î, ș), iar 26.14 un spațiu; amprenta lui `js/atelier.js` din Easy 3Draw, deci garda
  versiunilor bibliotecii, depindea de Node, iar CI-ul (`node-version: 26`, azi 26.13.1 din cache) ar fi căzut pe orice
  push la trecerea runner-ului pe 26.14. `scripts/faraTipuri.ts` scrie fiecare gol ca spațiu și refuză o ieșire de altă
  lungime sau care schimbă altceva decât golurile; construcția pachetului și împachetarea îl folosesc. Probele întâi
  (`faraTipuri.test.ts`, 6); garda bibliotecii, verde pe 26.13.1 și pe 26.14.0 (descărcat); otrăvurile `3.Bi` 5 / 5,
  plus martorul. Recenzia (48051068211, 0,41 $), curată. **Un U+00A0 dintr-un text al surselor extensiilor se scrie ca
  `\u00a0`** (proba lor o cere).
  **Butonul Admin, doar pentru personal (ADR 0132 §11, felia 14.C↑d)** gata pe 24.11, în sesiunea principală, la
  cererea owner-ului („si vreau in meniu un buton pentru admin, care apare daca esti logat ca admin”), unită în `main`
  pe 24.11 (`7584747a`): grupul `personal` al meniului (controlul `admin` al aranjamentului, locul `#loc-admin`, umplut
  de modulul editării), între file și indicatorul lucrării, la mijloc; apare doar cu planul `personal` din dreptul
  contului ținut și e un link spre `/admin`, în altă filă. **Nu dă niciun drept:** `/admin` cere tot logarea și rolul
  ei. Sub 40 rem nu se arată (meniul rămâne pe două rânduri). Cu 11.1↑c: pornirea +0,1 kB, totalul +0,8 kB.
  **Alinierea ca bloc (ADR 0150, felia 6.U↑, adusă din etapa 6)** gata pe 02.11, în aceeași sesiune paralelă (ramura
  `wip/6.U-aliniere`), după „3, ok” al owner-ului: comutatorul **Ca bloc** din secțiunea Aliniere face ca cele șase alinieri
  să mute cutia comună a formelor alese față de foaie, cu aceeași deplasare (așezarea dintre ele rămâne, nu se suprapun);
  oprit implicit, ținut în browser (`cncvs2.aliniere-bloc`). Avertismentul la contururile care se ating rămâne verificării
  vectorilor (etapa 10, ADR 0124). **Pe ramură, pornirea 99,1 (cu ușa 102,6 / 110 kB), totalul 450,9 / 500; după
  unirea cu 13.A↑ și cu refuzul spus de pe Ctrl+G, pornirea 99,9 (cu ușa 103,4 / 110 kB), totalul 453,1 / 500, /admin
  105,5 / 200.**
  **Ordinea de mână a operațiilor (ADR 0133, felia 5.9↑, adusă din etapa 5)** gata pe 03.11, după „continua” la schița cu
  patru recomandări: documentul v19 (`rang` pe operație, un întreg în [0, 100 000]; fără rang, ordinea automată de azi,
  octet cu octet). Ordinea programului e `ordineTaieturi` (`src/model/lume.ts`): cea automată, sortată stabil după rang. În
  fereastra exportului, **Ordinea tăierii** (Automată / A mea): rândurile în ordinea tăierii, mânerul și săgețile, „cu N” la
  V-carve-urile legate, iar exteriorul tăiat înaintea unei operații de pe piesă sau din interiorul ei cere bifa; Exportă
  scrie rangurile 0 … n−1 (în Automată, le scoate). **O comandă care înlocuiește operațiile unei piese le dă locul prin
  `cuRangulPiesei` (`src/model/ordine.ts`); rolul personalizat nu ține rangul.** Rândurile ferestrei nu mai stau în ordinea
  documentului: o probă le caută după cheie (`tr[data-operatie="e2/e2"]`; din fereastra refăcută, ADR 0290,
  `[data-fisa="op"][data-operatie="e2/e2"]`), nu după loc. **Pornirea 100,0 (cu ușa 103,5 /
  110 kB), totalul 455,3 / 500, /admin 105,4 / 200; după unirea cu 13.A↑b, pornirea 100,2 (cu ușa 103,7 / 110 kB), totalul
  455,4 / 500.**
  **Fereastra „Exportă G-code”, refăcută (ADR 0290, feliile 28.8↑a–g, aduse din etapa 28)** gata pe 24.11, în sesiunea
  cloud a liniei (ramura `wip/28.8-export`), unită în `main` pe 24.11 (`c4ca5ec2`), din cererea owner-ului din 23.11
  („nu imi place deloc fereastra asta […] vreau ca ficare setare sa fie insotita de o ilustratie sugestiva”): în
  stânga, lista (foaia și originea, mașina și fișierul, operațiile în ordinea tăierii, Rezultatul); în dreapta, fișa
  celei alese, cu câmpurile pe grupuri, după întrebarea la care răspund. Fiecare grup are explicația câmpului activ la
  vedere, greșeala lui lângă cauză („Du-mă la …”) și desenul întrebării, făcut din valorile omului, cu cota câmpului
  activ aprinsă; alegerile sunt cartonașe cu poze; Rezultatul vine pe grupuri (de văzut, fișierele, rezumatul,
  simularea); Esc și un clic în afară închid fereastra. **Nu schimbă ce face fereastra:** aceleași câmpuri, aceleași
  valori, același program, octet cu octet; documentul rămâne v27. Fișa unei operații e `src/ui/FisaOperatie.tsx` (cu
  `ContextFisa`: ce îi trebuie nou intră acolo, nu ca import din fereastră), tipurile și ajutoarele rândului sunt în
  `src/ui/exportRand.ts`, iar foaia, mașina, lista și Rezultatul în `src/ui/DialogExport.tsx`. **Un câmp nou al
  ferestrei își cere grupul în `GRUP_CAMP` (`src/ui/exportGrupuri.ts`; altfel cade `export.grupuri.test.ts`),
  explicația (`….titlu`, în ambele limbi) și locul în proba privirii (`export.privire.spec.ts`: fontul lat, telefonul,
  densitatea mare); ce spune un desen nou se socotește în `src/ui/exportDeseneCalcul.ts` și se compară cu lucrarea în
  `export.desene.test.ts`.** **Selectorii probelor s-au schimbat:** o operație e `[data-fisa="op"][data-operatie="…"]`
  (în listă, `[data-nav-op="…"]` și `[data-nav="…"]`), o alegere e un cartonaș (`alege(loc, camp, v)` și `aleasa(loc,
  camp)` din `test/e2e/ajutor-export.ts`), iar ce nu se aplică nu apare (`toHaveCount(0)`), nu e oprit. Celelalte
  capcane sunt în `docs/linii/export.md`. Fișa e gata de luat de Clasic (28.2↑) și de Pas cu pas (28.4↑), fără copiere.
  Felia: pornirea +0, totalul +16,3 kB (856,8 / 900).
  **Numele fișierului în fereastra exportului (ADR 0291, felia 28.8↑n)** gata pe 25.11, unită în `main` pe 25.11
  (`1eda6f0b`), prima felie de după auditul ferestrei: în „Mașina și fișierul”, după Unități, câmpul „Numele
  fișierului”, propus din numele scris al foii (fără diacritice, cu liniuțe), altfel `cncvs2-` și colțul; fișierele
  pe freză, ale dopurilor, arhiva foilor și numele din ea îl iau în față (`cuBaza`, după calcul, pe firul principal:
  programul, aceiași octeți). **Regula numelui stă în `src/post/numeFisier.ts`:** un nume gol, prea lung, cu
  caractere oprite, cu margini rele sau rezervat de Windows oprește exportul, cu „Du-mă la …”; pe RichAuto, numele
  scurt al controlerului, cu câmpul oprit. Felia: pornirea +0,1 kB, totalul +1,0 kB.
  **Centrul foii ca origine XY0 (ADR 0291 §6, felia 28.8↑o)** gata pe 25.11, unită în `main` pe 25.11 (`3fd3bf49`):
  a cincea alegere a originii, lângă colțuri (`OrigineXY`, `ORIGINI`, în `src/ir/montaj.ts`): o translație cu
  jumătatea foii pe fiecare axă, cu Z0 ca la colțuri. Antetul scrie „(origine centru, …)”, citit de sender
  (`src/machine/program.ts`); panoul Mașina spune „Originea XY a programului: centrul foii.”, raportul foilor la fel;
  numele propus e `cncvs2-centru`, iar dopul își ia numele după el. **Mișcă mașina:** colțurile ies octet cu octet
  ca înainte, iar proba centrului e `test/unit/montaj.centru.oracol.test.ts` (pe hârtie; corpusul CAM, rând cu rând
  față de colț; poarta și oracolul buzunarului, care citesc acum și centrul; senderul; emulatorul GRBL). **O origine
  nouă intră în `ORIGINI` (în montaj, `src/ir/montaj.ts`, și în lista ferestrei, `src/ui/exportRand.ts`), în antetul
  citit de sender, în oracolele porții și buzunarului (`test/oracles/poarta.ts`, `buzunar.ts`: citesc originea pe
  hârtie) și în proba aceea.** Proba pe mașină rămâne a owner-ului.
  Felia: pornirea +0, totalul +0,2 kB (890,3 / 1 000).
  **Fereastra exportului „pe hârtie” (ADR 0291 §1, feliile 28.8↑h și 28.8↑h-2)** gata pe 25.11, unită în `main` pe
  25.11 (`7d74ade2`): desenele și notele fișei unei operații vin din funcțiile lucrării, socotite de aplicație
  (`hartieRand`, `src/app/hartieExport.ts`; fișa le primește prin `ContextFisa.hartie`): adâncimea tăiată
  (`adancimeTaiata`, `src/cam/prinFoaie.ts`), trecerile (`adancimiTreceri`, `src/cam/treceri.ts`), felul găuririi și
  pașii ciocănirii (`src/cam/gaurireFel.ts`). **Regula „cât foaia” stă o singură dată, în `catFoaia`** (V-carve-ul,
  incrustațiile și finisarea reliefului rămân afară): lucrarea (`cuTaieturiPrinFoaie`) și desenele o citesc de
  acolo, deci un fel nou de operație își spune locul în ea, cu proba în lucrare și pe hârtie. Găurirea pe elice are
  desenul ei, fără câmpul ieșirii; un cerc pe care freza nu-l poate găuri e o greșeală în grupul Freza, iar Exportă
  e oprit înainte de clic (`gauriBune`). „Du-mă la …” aduce în vedere grupul primei greșeli și pune focusul pe câmpul
  greșit. **O probă care cere „greșeala se vede” o cere întreagă în panou, pe dreptunghiuri, nu `toBeInViewport()`**
  (trecea cu 4 px). Programul, octet cu octet. Rămân în fereastră, cu proba lor: urechile de pe schiță, pasul
  lateral și coborârea, V-carve-ul și incrustațiile (28.8↑m). Felia:
  pornirea +0, totalul +1,7 kB (909,1 / 1 000).
  **Viteza ferestrei exportului (ADR 0291 §1, felia 28.8↑i)** gata pe 25.11, unită în `main` pe 26.11 (`953205a8`):
  peste 12 operații (`PRAG_FISE`, `src/ui/DialogExport.tsx`), se randează doar fișele din jurul panoului, cea
  curentă cu vecinele ei și cea cu focusul; celelalte își țin locul (`[data-fisa="op"][data-gol]`, cu titlul și
  înălțimea măsurată), iar „Du-mă la …” randează întâi fișa, apoi derulează. Rândurile listei sunt `memo`
  (`RandListaOp`, cu acțiunile printr-un obiect stabil). Pe 150 de operații, măsurat de linie: deschiderea 9,7 s →
  ~0,5 s, o tastă 96 → ~10 ms. **O probă care lucrează într-o fișă departe o aduce întâi** (clic în listă, „Du-mă
  la …” sau derulând), iar una care numără fișele randate le caută după `:has([data-grup])` sau `:not([data-gol])`.
  **O probă de timp măsoară în pagină și ia cea mai bună încercare** (`export.viteza.spec.ts`): `expect` din
  Playwright întreabă pagina în trepte (0, 100, 350, 850 ms…), deci un timp citit așa sare pe treptele lui.
  **Fără `content-visibility` pe rânduri pe care se dă clic:** departe de vedere au înălțimea 0, iar clicul cade
  alături. Programul, octet cu octet. Felia: pornirea +0, totalul +0,3 kB (909,4 / 1 000).
  **Greșelile ferestrei exportului, pe înțeles (ADR 0291 §2a, §4a, felia 28.8↑j)** gata pe 26.11, unită în `main`
  pe 26.11 (`93ff3b29`): lângă „T{n} are două freze”, în grupul fiecărei freze cu numărul ciocnit, butonul **„Dă-i
  T{n}”** (`numarDupaConflict`, `src/ui/exportRand.ts`: regula rolurilor, fără numărul ciocnit; printre toate
  frezele ferestrei, și ale rândurilor reliefului); roșii sunt doar câmpurile frezelor cu numărul ciocnit. Greșeala
  pe câmp: numărul sculei, diametrul, unghiul V, adâncimea și pasul, fiecare cu marginile lui, fără gruparea miilor
  (`campuriSculaGresite`); în listă, un număr lipsă e „—”. Cu setările GRBL din fabrică, avansul peste viteza
  maximă e o notă; avertismentul, doar față de `$$`-ul lipit. Refuzurile calculului trec prin `motivPeInteles`
  (`src/ui/motivCalcul.ts`, pur): numele elementelor în locul id-urilor din lume, virgula în română, „Du-mă la …”
  la operația primului element numit (harta `operatiiLume`, în `src/app/ExportConectat.tsx`). **O probă care
  citește un refuz al calculului caută numele elementului, nu „e1/e1”, și „5,5 mm”, nu „5.5 mm”.** Programul,
  octet cu octet. Felia: pornirea +0, totalul +1,1 kB.
  **Curățenia vizuală a ferestrei exportului (ADR 0291, felia 28.8↑k)** gata pe 26.11, unită în `main` pe 26.11
  (`3cdd23f5`): rândurile listei nu se mai strâng; căsuța fiecărei bife stă lângă etichetă; la fundul plat (și la
  freza operației), lista „Din frezele mele” stă pe rândul ei, iar numărul, diametrul și pasul pe unul singur; „și
  tăieturile cât foaia” se arată doar cu o supracursă peste 0 (alegerea omului rămâne ținută); desenul Z0 arată
  golul incrustației doar cu o incrustație cu pereți drepți și gaură prin foaie, iar tăietura „cât foaia” doar cu
  bifa pusă și o supracursă peste 0; la freza în V, diametrul e desenat sub vârf; titlurile în engleză: Cut type,
  Clearing, Descent, Rest machining. Textele lungi (`src/ui/TextScurt.tsx`): peste 160 de caractere se vede prima
  propoziție și „…”, cu „Mai mult” al grupului (explicațiile) și al notelor. **O probă care cere „nu există”
  într-o fereastră adusă la cerere așteaptă întâi fereastra. Un text lung din fereastra exportului se prescurtează
  singur, deci o probă care caută a doua propoziție apasă întâi „Mai mult” (`[data-mai-mult]`).** Programul,
  documentul și serverul, neschimbate. Felia: pornirea +0, totalul +0,5 kB (919,2 / 1 000).
  **Tastatura și cititorul de ecran în fereastra exportului (ADR 0291, felia 28.8↑l)** gata pe 26.11, unită în
  `main` pe 26.11 (`c3a0c184`): un rând al listei și „Du-mă la …” al unui refuz duc focusul pe titlul fișei
  (`<h3 tabindex="-1">`); „Du-mă la …” al greșelilor rămâne pe câmpul greșit; Rezultatul adus singur după export nu
  mută focusul. Titlul grupului (`h4`) e primul copil al lui `.dx-grup`, înaintea explicației (așezarea o face
  grila, `grid-template-areas`), și în fișa finisării și a degroșării. Fiecare câmp al unui grup are
  `aria-describedby`, cu explicația întreagă (dintr-o copie ascunsă, și când pe ecran e prescurtată) și cu greșelile
  grupului (`legaDescrierile`, după randare); `aria-live` stă doar pe greșeli. Pe telefonul culcat (640 × 360),
  banda listei arată doar numele. **Cine mută programatic focusul în fereastră folosește `du(cheie, 'titlu')` sau
  `du(cheie, 'repara')`. Un câmp al ferestrei care își pune singur `aria-describedby` e suprascris de
  `legaDescrierile`: o descriere în plus intră în grup (ca greșeală cu id, sau în explicație). Un selector pe
  `.dx-campuri h4` nu mai găsește nimic.** Programul, documentul și serverul, neschimbate. Cu ea, feliile ferestrei
  din ADR 0291 (h–l) sunt gata. Felia: pornirea +0, totalul +0,2 kB.
  **„Toate foile” cu operațiile fiecărei foi (ADR 0291 §7a, felia 28.8↑q) și titlurile grupurilor în română** gata pe
  26.11, unite în `main` pe 26.11 (`d3da8953`): grupele foilor sunt pure (`grupeFoi`, `src/model/foiExport.ts`): o
  piesă pusă pe mai multe foi stă o singură dată, la prima foaie pe care e pusă, iar pe celelalte e „comună”; rândurile
  fiecărei foi le face `randuriFoii` (`src/app/ExportConectat.tsx`), socotite abia când omul alege „Toate foile”
  (`toateFoile`, un getter). În fereastră, capul fiecărei foi (`[data-foaie-lista]`, `[data-foaie-fise]`), ordinea pe
  foaie (`ordineDinRanguriPeFoi`; o tragere pe altă foaie, refuzată de `mutaRand`), grosimea foii pe rând
  (`OperatieExport.grosime`), rezumatul fiecărei foi (`FoaieExportata.rezumat`, `[data-rezumat-foaie]`). **Programul
  fiecărei foi rămâne al documentului doar cu ea (`doarFoaia`): fereastra schimbă doar ce arată și ce scrie la
  Exportă.** Titlurile grupurilor, în română, sunt „Tăietura”, „Golirea”, „Coborârea” (decizia owner-ului, 26.11).
  Felia: pornirea +0, totalul +1,7 kB (921,1 / 1 000).
  **Z-ul sigur, parcarea și valorile frezei scrise de mână (ADR 0291 §3a, felia 28.8↑p)** gata pe 26.11, unită în
  `main` pe 26.11 (`a234dba5`): în „Mașina și fișierul”, grupul „Z-ul sigur și parcarea” (`aer`): Z-ul sigur (1–100
  mm, implicit 5) și parcarea de la final (sus, la XY0 sau într-un punct), setări ale aplicației, nu ale proiectului;
  Z-ul sigur intră în regimul foii și al dopurilor (`dopurileFoii` primește regimul), iar postul scrie parcarea ca
  `G0 X Y` după `M5`, în coordonatele programului, în fiecare fișier; antetul, neschimbat. Pe „Scrisă de mână”,
  turația, avansul și plonjarea, scrise în `scula.regim` prin `cuOrigine` (fără schemă nouă), cu câmpurile goale pe
  valorile lucrării; regula T știe turația scrisă de mână, iar „Scrisă de mână (ca „…”)” cere, cu valori scrise,
  aceleași valori. **Fără valori, programul de azi, octet cu octet** (corpusul CAM, cele 8 posturi). **Mișcă mașina:**
  proba pe mașină e a owner-ului, întâi în aer. **O probă care cere o fișă mai scundă decât panoul își alege
  fereastra destul de înaltă și spune condiția înaintea aserțiunii** (`export.viteza.spec.ts`, la 1280 × 3200: un
  rând nou de 36 px trecea fișa de panou pe Linux). Cu ea, din ADR 0291 nu mai rămâne nicio felie a liniei. Felia:
  pornirea +0, totalul +1,8 kB (922,9 / 1 000; 923,0 cu 3.Ci).
  **Începutul programului, la vedere în Rezultat (ADR 0292, felia 28.8↑r)** gata pe 26.11, unită în `main` pe 27.11
  (`4532622d`), la „Zi-le ca pot continua cu ce urmeaza la fiecare” al owner-ului: după Exportă, Rezultat ›
  Fișierele arată începutul fiecărui fișier scris (pe freză, ale dopurilor; cu „Toate foile”, cele ale foii active),
  luat din textul descărcat: primele linii, până la prima mișcare de tăiere (G1, G2, G3) inclusiv, cel mult 40,
  într-un `<pre>` care se poate focaliza, în afara regiunii anunțate. Funcția pură e `inceputProgram`
  (`src/post/inceput.ts`), fără comentariile dialectului postului; proba o judecă pe corpusul CAM, pe toate
  posturile, cu cititorul dialectelor. Programul și amprentele, octet cu octet; documentul rămâne v30. Felia:
  pornirea +0, totalul +0,5 kB.
  **Numele, apoi locul, în lista exportului (ADR 0292, felia 28.8↑s)** gata pe 27.11, unită în `main` pe 27.11
  (`fec801bc`), partea din listă a constatării 14 a auditului: rândul unei operații arată întâi numele piesei dat de om
  (altfel forma și mărimea), dedesubt, mai mic, locul pe foaie, apoi rândul de până acum (`randLista`,
  `src/app/randListaExport.ts`, cu numerele din `numarDescriere`). Titlul fișei și rândurile reliefului, neschimbate.
  **O probă de mărime care compară un element cu el însuși de dinainte cere ce spune titlul ei** (banda telefonului
  culcat: capul foii nu o înalță). Programul, octet cu octet. Felia: pornirea +0, totalul +0,4 kB.
  **Probele ferestrei exportului după atribute (felia 28.8↑t), „Tipărește fișa de lucru” (ADR 0293, felia 28.8↑u) și
  două butoane, „Importă” și „Exportă” (ADR 0294, felia 28.8↑v)** gata pe 29.11, unite în `main` pe 30.11 (`1ed6d8e4`).
  **t:** o probă a ferestrei caută o fișă după cheia operației (`[data-fisa="op"][data-operatie="e1/e1"]`), nu după loc,
  iar părțile ei după atribute, nu după clasele de stil: `data-card`, `data-carduri`, `data-poza`, `data-parte`,
  `data-campuri`, `data-locul`, `data-subtitlu`, `data-locuri-urechi`; clasele `.dx-*` rămân ale stilului. **O probă
  care numără sau parcurge elemente cere întâi că a găsit cel puțin unul** (altfel trece goală). **u:** după un export
  cu timpul socotit, în Rezultat › Fișierele, „Tipărește fișa de lucru”: o pagină de lipit lângă mașină (foaia și
  desenul ei, XY0, Z0, Z-ul sigur, postul, fișierul cu primele 12 caractere ale amprentei SHA-256, frezele în ordinea
  montării, operațiile în ordinea tăierii, cu timpul fiecăreia); tipărirea e a browserului; calculul pur e `fisaLucru`
  (`src/ui/fisaLucru.ts`), scrisul `src/ui/FisaLucruTipar.tsx`. **v** (la „vreau sa unim exporturile astea cu g-code.
  adica, vreau defpat 2 butoate Import/Export. atat!” al owner-ului): în grupul fișierelor al barei de sus, doar
  **Importă** și **Exportă**; „Exportă” deschide fereastra exportului, cu cartonașele formatului pe rândul titlului
  (G-code, DXF, SVG, PDF, EPS; `[data-formate] [data-format]`); cu un format de vectori, fereastra arată doar opțiunile
  lor (`src/app/FisaVectori.tsx`), cu aceiași octeți ca panoul de până acum; formatul ales rămâne pentru deschiderea
  următoare, în filă. Butonul „Exportă vectori” și controlul `vectori` al aranjamentului au plecat. **„Exportă”
  (`export.gcode`) nu mai e „Exportă G-code”:** deschide fereastra și e activ și fără operații (cere doar forme pe foaie
  și dreptul `export-vectori`); programul îl scrie `export.program`, cu regulile de până acum, iar fără el (nicio
  operație, plan expirat), cu G-code ales, fereastra spune motivul (`export-gcode-oprit`). **O probă care cere un export
  G-code oprit îl cere în fereastră, iar una care a trecut pe vectori alege întâi `[data-format="gcode"]`; clicul pe un
  cartonaș se dă pe cartonaș (`[data-card]`), nu pe textul lui.** Programul, octet cu octet; documentul rămâne v36;
  nimic pe server. Feliile: pornirea +0,2 kB, totalul +2,8 kB.
  **Țintele benzii listei, pe telefonul culcat, la 44 px (felia 28.8↑x)** gata pe 12.12, unită în `main` pe 12.12
  (`6f665275`, PR-ul `#189`), la cuvântul owner-ului din 12.12: pe 640 × 360, rândurile benzii listei aveau 38 px și
  „Automată / A mea” 40 px (`nav button` le dădea cu 4 px mai puțin, iar rândurile aveau minimul de 32 px); acum
  butoanele listei au ținta întreagă, cu orice densitate, iar „Automată / A mea” stă pe un rând. Rămășița lui 28.8↑l,
  găsită de linia frezelor la 17.D↑b-2. Programul și documentul, neatinse.
  **Aldinul și cursivul sintetic (ADR 0123, felia 7.5↑, adusă din etapa 7)** gata pe 02.11, în worktree-ul `wip/7.5-text`:
  bifele **Aldin** și **Cursiv** din panoul textului, pentru orice font. Cursivul înclină fiecare literă față de linia ei de
  bază, exact; aldinul așază literele la înălțimea miezului (h − 2d), le îngroașă cu d prin fațada offsetului
  (`offsetFigura`: o figură par-impar, în ambele sensuri, prin `Shape` din cavalier) și le mută cu (d, d), deci H rămâne de
  h. Literele îngroșate sunt linii și arce (cubicele ca biarce sub 0,001 mm), ținute în memorie după cheia lor exactă.
  **Corpusul aldinului e Python** (`aldin` în `test/oracles-py/text_corpus.py`, `test/fixtures/text/aldin.json`): oracolul
  nu construiește litera, ci clasifică punctele unei grile în jurul ei (în miez sau la cel mult d de el); un caz nou = rândul
  în `CAZURI_ALDIN`, apoi fixtura regenerată și comisă. **Pornirea 98,6 (cu ușa 102,2 / 110 kB), totalul 444,6 / 500.**
  **Fonturile cu o singură linie (ADR 0140, felia 7.6↑, adusă din etapa 7)** gata pe 02.11, în același worktree: cititorul
  recunoaște singur un font de gravură (`Font.linie`: contururile fără arie ale literelor drepte, `src/text/linie.ts`) și îi
  citește trăsăturile după convenția fontului (dus-întors, păstrată deschisă sau buclă; TrueType și CFF); trăsăturile se
  așază ca linii deschise (capetele cu regulile ușilor importului), fără normalizare și fără aldin, iar piesa e gravată pe
  linie la adâncimea liniilor importate. **Relief SingleLine** (OFL 1.1, din `isdat-type/Relief-SingleLine`, subset) e
  inclus. **Corpusul liniilor simple e Python** (`linie` în `test/oracles-py/text_corpus.py`, `test/fixtures/text/linie.json`,
  cu variantele lui Relief: dus-întors, cu bucle, CFF): un caz nou = rândul în `CAZURI_LINIE`, apoi fixtura regenerată și
  comisă. **Fonturile SVG (ADR 0140 §7, felia 7.6↑b)** gata pe 02.11: `src/text/fontSvg.ts` le citește prin aceeași ușă
  (`felFisier` dă `'svg'`, o singură față), cu garda entităților din `src/io/entitatiXml.ts` (comună cu importul SVG; luată
  din `svg.ts`, ar trage în bucata textului toată ușa SVG) și parserul căilor importului; tipurile fontului stau în
  `src/text/tipFont.ts` (fără ciclu între cele două cititoare). Corpusul lor e tot Python (`fonturi_svg`, `svg.json`; fontul
  SVG al lui Relief și două fonturi de probă scrise în generator: `SVG_TRASATURI`, `SVG_PLIN`). **Pornirea 98,6 (cu ușa
  102,2 / 110 kB), totalul 447,2 / 500.**
  **Textul vertical (ADR 0141, felia 7.7↑)** gata pe 03.11: `vertical: true` în bloc (nu pe o curbă); `aseazaText` are două
  ramuri (rânduri, coloane) peste desenul comun al unei litere (`contururiLitera`); coloanele stivuiesc literele după cutia
  exactă (`cutieContur`; la aldin, cutia miezului cu 2d în plus), la golul max(0, em − majuscula) + spațierea. Corpusul lui e
  tot Python (`fonturi_verticale`, `vertical.json`; aldinul vertical în `aldin.json`): un caz nou = rândul în
  `CAZURI_VERTICAL`, apoi fixtura regenerată și comisă. **Pornirea 98,6 (cu ușa 102,2 / 110 kB), totalul 447,8 / 500.**
  **Încadrarea în casetă (ADR 0142, felia 7.8↑)** gata pe 03.11: `caseta` în bloc (`limita`, cu `ceruta`, și `scala`;
  `inaltime` e cea desenată), nu pe o curbă; `aseazaText` caută înălțimea pe marginile afine ale cutiilor din două așezări de
  măsurare (`aseaza(…, masurare)`, fără offsetul aldinului), apoi așază o dată; fiecare literă are `cutie`, textul are
  `inaltime`. Corpusul: `fonturi_caseta`, `caseta.json` (oracolul caută prin înjumătățire pe așezări întregi); aldinul în
  casetă, în `aldin.json`. Din definiția pragului textului (`PlanNou-CNC/Plan-CNC-Studio-2.html`) mai rămân mărimea în
  puncte sau inch, scalarea textului în lățime și în înălțime (%) și spațierea manuală între literele alese. **Pornirea 98,6 (cu ușa 102,2 / 110 kB), totalul 449,0 / 500.**
  **Verificarea vectorilor, detectarea și panoul (ADR 0124, felia 10.1↑, adusă din etapa 10)** gata pe 02.11, în worktree-ul
  `wip/10.1-vectori`: **Verifică vectorii**, în extensia barei, găsește pe foaie (sau pe instanțele alese) duplicatele,
  intersecțiile dintre forme, autointersecțiile (cu bucla mai mică și procentul ei), nodurile prea apropiate și căile
  deschise, cu un cerc pe pânză în locul fiecăreia (roșu în aceeași formă, verde între forme). Calculul pur e
  `src/model/verificare.ts`, în workerul CAM (cererea `verificare`, prin `actiuniExportCalcul.ts`); panoul vine la cerere
  (`src/app/PanouVerificare.tsx`). **O ratare sau o alarmă falsă găsită pe un desen real intră în
  `test/unit/verificare.test.ts`, cu valoarea ei pe hârtie.** **Pornirea 98,5 (cu ușa 102,0 / 110 kB), totalul
  454,7 / 500.** După unirea în main (04.11), cu linia textului: **pornirea 100,3 (cu ușa 103,9 / 110 kB), totalul
  468,9 / 500, /admin 105,3 / 200.**
  **Reparațiile verificării (ADR 0124 §10–§16, felia 10.2↑)** gata pe 04.11, în același worktree, după formularul
  owner-ului (1c, 2a, 3a, 4a, 5a, 6b, 7b, 8a; „check vectors trebuie să-l ajute să găsească erori mai mult decât să i le
  repare”): Scoate toate copiile (un singur buton), Închide (golul sub „Închide sub”, 1 mm), bucla scoasă sub pragul
  buclei mici sau despărțită peste el, nodurile prea apropiate din aceeași formă unite; intersecțiile doar se arată, iar o
  piesă pusă de mai multe ori nu se repară. Ce se poate repara și reparația însăși sunt ale workerului CAM
  (`src/model/reparare.ts`, cererile `verificare` și `reparare`), pe documentul de la clic; acțiunea `document.repara` le
  aplică într-un pas, doar dacă documentul e încă același. **Bucla se taie exact, în coordonatele elementului, cu
  parametrii celor două drumuri prin încrucișare (`adaugaNod`): restul vârfurilor rămân la bit; o reparație nouă păstrează
  regula și se probează la fel, cu documentul de după trecut prin ușă.**
  **Tăierea cu o linie dreaptă (ADR 0180, felia 10.3↑, adusă din etapa 10)** gata pe 06.11, în worktree-ul `taiere` (ramura
  `wip/10.3-taiere-conversie`), după răspunsurile owner-ului (1a–6a): **Taie** (foarfeca, în extensia barei, după boolean)
  împarte formele alese cu linia verticală X, orizontală Y sau un ghidaj al foii: fiecare formă prin care trece linia devine
  două forme, ce e de o parte și ce e de cealaltă, alese; „Închide bucățile” e la alegere (ținută în browser,
  `cncvs2.taiere-inchide`): un inel dă două „U”-uri, iar fără bifă un cerc tăiat prin centru dă două semicercuri, câte un arc.
  Calculul pur e `src/model/taiere.ts`, în workerul CAM (cererea `taiere`, prin `taieVectorii` din `actiuniExportCalcul.ts`);
  acțiunea `document.taie` aplică comanda `degrupeaza` (o instanță înlocuită de părțile ei) doar dacă documentul e încă cel de
  la clic; panoul vine la cerere (`src/app/PanouTaiere.tsx`), cu linia punctată pe pânză. **Locurile de tăiere se calculează
  direct pe segmente (linia, arcul, cubica pe bucăți monotone), bucățile se taie exact cu `adaugaNod`, restul vârfurilor
  rămân la bit, iar rolul piesei (`rolPiesei`, `grupeRol`) se păstrează pe părți.** Oracolul independent e
  `test/oracles/taiere.ts` (corpusul din sămânță, `taiere.oracol.test.ts`): o tăiere care strică acoperirea, partea sau aria
  cade acolo. **Între 40 și 75 rem, extensia barei trece pe două rânduri când nu mai încape** (la 1024 px are ~1 120 px; pe
  `main`, „3D” ieșea deja din fereastră); telefonul a rămas cum era. **Pornirea 101,4 (cu ușa 104,9 / 110 kB), totalul
  504,5 → 511,3 / 550 kB** (workerul CAM +4,5 kB, panoul 1,9 kB).
  **Cuțitul-formă și „Taie la intersecții” (ADR 0180, felia 10.3↑b)** gata pe 07.11: ultima formă aleasă (Shift + clic) e
  cuțitul și rămâne neschimbată; locurile comune vin din cavalier (`intersectiiIntre`), rafinate cu Newton pe segmentele
  adevărate (`rafineaza` și `treceri`, exportate din `reparare.ts`). **Un contur închis se taie doar unde exact una dintre
  bucățile cuțitului de lângă loc intră în regiunea piesei** (o trecere sau capătul cuțitului care intră; o atingere nu); o cale
  deschisă, unde cuțitul o trece de tot. Cu închidere, corzile sunt bucățile cuțitului din regiune, iar fețele merg pe bucăți
  (cu regiunea în stânga) și pe corzi; **o față cu aria negativă e marginea dinăuntru a unei regiuni și merge cu ea**. Cuțitul
  închis lasă două părți (înăuntru, în afară), cel deschis face din fiecare față o formă; refuzurile noi: `nu-trece`, `cutit`
  (doar cu închidere), `pe-linie` și pentru cuțit, `prea-multe`. „Taie la intersecții” (panoul și meniul de clic dreapta) taie
  fiecare contur ales în locurile lui comune cu celelalte, nu și în buclele lui. Oracolul are `judecaCutitul` și
  `judecaIntersectiile` (`taiere.forma.oracol.test.ts`); generatorii corpusurilor stau în `test/unit/ajutor-taiere.ts`.
  **Decuparea la ultima formă aleasă (felia 10.3↑c)** gata pe 07.11: granița (închisă, refuzul `granita`) rămâne; fiecare formă
  aleasă e împărțită ca de un cuțit închis (`impartireCuForma`, aceeași cu a tăierii; `laturi` dă înăuntru și în afară) și
  păstrează partea aleasă. O formă fără nimic acolo pleacă, iar una care trece granița se taie, se șterge sau rămâne întreagă.
  **Rezultatul tăierii are acum `sterse`**: acțiunea `document.taie` pune întâi ștergerile (`comenziStergere`), apoi degruparea,
  într-un singur `lot`. Oracolul are `judecaDecuparea` (`taiere.decupare.oracol.test.ts`).
  **Conversia (felia 10.3↑d)** gata pe 07.11: `src/model/conversie.ts` (`converteste`, pură, în workerul CAM, cererea
  `conversie`), panoul Convertește (`src/app/PanouConversie.tsx`, lângă Taie) și acțiunea `document.converteste` (un lot de
  `inlocuieste-piesa`). **Arce:** biarcele din ADR 0033, toleranța împărțită la scara elementului (un element întins
  neuniform se sare); șirurile de linii pe un cerc devin arce prin primul, mijlocul și ultimul vârf, fără colțuri (peste 30°)
  și fără arce peste 180°. **În cerc:** Kåsa pe vârfuri la o formă doar din linii (prin noduri), abaterea radială doar cât
  forma ocolește centrul o dată, altfel Hausdorff. **În dreptunghi:** aria minimă pe învelitoare, unghiul în (−45°, 45°], raza
  colțului din colțurile lipsă; un cerc nu e dreptunghi, o fantă da. Elementul își păstrează id-ul și operațiile (găurirea
  refuză dreptunghiul). Oracolul are `judecaConversia`, `hausdorff`, `cutieForma`, `cerculFormei`, `dreptunghiulFormei`
  (`conversie.oracol.test.ts`).
  **Netezirea (felia 10.3↑e)** gata pe 07.11: `src/model/netezire.ts` (`netezesteCale`, cererea `netezire` a conversiei,
  cu „Păstrează”), blocul Netezește din panoul Convertește. Șirurile de linii scurte devin cubice Schneider, fiecare
  verificată cu Hausdorff; **colțurile: peste 60° pe 4 × toleranța** (la Arce, 30°), nejudecate la mai puțin de atât de
  capătul unui șir; un șir drept rămâne linii; vârful 0 al căii închise rămâne; totul în lume, mânerele duse înapoi cu
  inversa. Hausdorff-ul comun: `src/model/abatereContur.ts`. Oracolul are `judecaNetezirea`
  (`conversie.netezire.oracol.test.ts`), cu margini inferioare ieftine în `distantaLaForme` (de 7–10 ori mai repede).
  **Unealta Cuțit (ADR 0181, felia 10.3↑f)** gata pe 08.11: K, după Noduri; felurile Linie, Pen, Liber și Formă (un text sau
  altă formă existentă e cuțitul). Modelul: cuțitul `cale` (tras, nu intră în document, netezit la mâna liberă) și `forme`
  (instanțele, par-impar) în `src/model/taiere.ts`; **buclele libere** (un cuțit închis tot înăuntrul unei forme intră în ambele
  părți, cu latura întoarsă după adâncime pe o piesă fără rol) valorează și pentru cuțitul-formă din panou. Unealta:
  `src/app/UnealtaCutit.tsx` (adusă în bucata tăierii, bara prin portal, gestul prin intermediarul `gestCutit` din editare),
  partea pură în `src/app/cutitCalcul.ts` (țintele 2a, urma, locurile aproximative), bifa comună în `optiuniTaiere.ts`.
  Oracolul: `judecaCutitul` cu `tolCutit` (mâna liberă), corpusurile în `taiere.cutit.oracol.test.ts`.
  **Foarfeca, Retează și Desparte (felia 10.3↑g)** gata pe 08.11: cuțitele `foarfeca` și `reteaza` (instanța, punctul,
  toleranța) în `taiere.ts`; foarfeca deschide un contur închis (`taieLaLocuri` cu `deschide`) sau desparte unul deschis în
  forme; retezatul scoate bucata dintre locurile comune ale conturului lovit (`locuriPeContur`), iar restul **stă în piesă**.
  **Selecția rămâne** după orice tăiere a cuțitului (`selectieDupa`). Desparte, în unealta Noduri, folosește foarfeca. Oracolul:
  `judecaFoarfeca`, `judecaRetezarea` (`taiere.foarfeca.oracol.test.ts`).
  **Opțiunile tăierii (felia 10.3↑h)** gata pe 08.11: linia `{ fel: 'unghi', x, y, unghi }` (linia de tăiere are normala și
  direcția ei: `Linie = { n, u, v }`; verticala și orizontala, la bit ca înainte); în cerere `pastreaza` (stânga / dreapta
  direcției; la cuțitul închis, înăuntru / în afară; la cel deschis, latura fețelor din sensul corzilor), `prelungeste` (pe
  tangentă, până ies din regiunile țintelor sau dincolo de toate) și `stergeCutitul`. Opțiunile, o singură setare în browser
  (`optiuniTaiere.ts`, cu `useSyncExternalStore`), cu grupurile comune în `GrupuriTaiere.tsx`; în bara Cuțitului, într-un panou
  sub butonul „Opțiunile tăierii” (bara de sus n-are loc de ele pe rând); `useInFereastra` stă acum în `inFereastra.ts`.
  Oracolul: `judecaLinia`, `judecaPastrareaConvex` (`taiere.optiuni.oracol.test.ts`).
  **Spațiul și suprapunerea (felia 10.3↑i)** gata pe 09.11: `intre = { fel, latime }` în cerere (doar cu închidere; limitele
  în `intreBucati.ts`, comune cu interfața): fiecare parte se taie cu cuțitul mutat cu w / 2 (linia: paralela; calea:
  `offsetDeschis`, o bucată, capetele prelungite cât au rămas într-un contur tăiat; cel închis: `offsetFigura`), doar formele
  tăiate de cuțitul nemutat; `spatiu` când o bucată de partea păstrată nu trece de cuțitul mutat (`mancata`; găurile scapă),
  `spatiu-cutit` când cuțitul nu se poate muta. `partiLinie` e scos din `taieInstanta`, `grupare` și `pastrate` din
  `taieCuForma`. Oracolul: `judecaSpatiul`, `judecaConvexMutat` și `mancatRaster` (o rețea care găsește singură bucățile
  mâncate), în `taiere.spatiu.oracol.test.ts`.
  **Îmbinarea (felia 10.3↑j)** gata pe 09.11: `imbinare = { model, pas, inaltime, raza }` în cerere (doar cu închidere, doar
  pe tăieturile drepte: linia din panou și calea trasă din două puncte); modelele în `src/model/imbinare.ts` (pur, comun
  workerului și previzualizării): dinții întregi la mijlocul fiecărei coarde, ⌊l / pas − 1⌋, cu cel puțin o jumătate de pas la
  capete, colțurile rotunjite cu raza (valul și puzzle-ul, arce tangente), fiecare drum simetric față de mijlocul coardei.
  Drumul (`drumCuImbinare`) se taie ca un cuțit-formă deschis, cu spațiul de la 10.3↑i drept joc; la linia din panou, fețele
  se grupează pe laturi (`grupat`). Refuzurile: `imbinare`, `imbinare-raza`, `imbinare-margine`, `imbinare-dreapta`,
  `imbinare-inchide`. Oracolul: `judecaImbinarea` (`taiere.imbinare.oracol.test.ts`). **Bara Cuțitului nu mai are „Închide
  bucățile”** (e în opțiunile lui), iar sub 95rem butoanele barei de sus doar cu iconiță au 8 px de fiecare parte: cu Cuțitul
  în bara uneltelor, bara Transformării trecea de 1280 px cu grila și fontul lat (proba în `ancore.spec.ts`; a Cuțitului, la
  fiecare fel, în `cutit.spec.ts`).
  **Tăierea în panouri (felia 10.3↑k)** gata pe 13.11, pe `wip/10.3k-panouri` (făcută din `main`), neunită: grila în
  `src/model/grilaPanouri.ts` (pur, comun workerului și previzualizării), tăierea în `src/model/panouri.ts` (în worker, pe foaia
  activă, ca restul tăierii: `indexFoaie`; linie cu linie, cu `desparte` în `taie`: o formă cu contururi de ambele părți ale
  unei linii care nu le trece se desparte), gruparea panourilor pe firul principal (`src/model/grupuriPanouri.ts`, din
  `document.taie`: gruparea citește blocurile de text cu valibot, deci în worker ar aduce ~4,5 kB). Rezultatul tăierii are
  `grupuri` (panourile de grupat) și `panouri` (câte sunt); alegerea de după, din comanda tăierii (`ids`). Oracolul:
  `judecaPanourile` (`taiere.panouri.oracol.test.ts`).
  **Panourile pe foi (felia 10.3↑l)** gata pe 17.11, pe `wip/10.3l-panouri-foi` (din `main` `021dcc6`, cu `4b52fc3` unit),
  neunită: mărimea implicită a panoului, locul pe foaie și cel mai mare panou în `src/model/panouriPeFoaie.ts` (pur, pe firul
  principal; blocul citește marginile ținute ale așezării, `optiuniTinute`, și freza exterioară, `distantaMinima`); „Așază pe
  foi…” din bloc deschide dialogul pe alegere (`onAseaza`, din `Editare` prin `PanouTaiere`). În `taie`, `opriri` (doar de la
  panouri, cu îmbinare): coarda se împarte în punctele liniilor celeilalte axe, cu dinții pe fiecare bucată (reparația refuzului
  `pe-linie` al dinților drepți pe grila egală).
  **Piesele puse de mai multe ori la tăiere și la conversie (felia 10.3↑m)** gata pe 17.11, pe `wip/10.3m-surori` (din vârful
  lui 10.3↑l, cu `main` `9361c83` unit; unirea ei aduce și 10.3↑l), neunită: calculul (`actiuniExportCalcul.ts`) întreabă doar
  la refuzul `impartita` (`cereAlegerea` din `src/ui/intrebareSurori.ts`: alegerea ținută, `cncvs2.taiere-surori`, sau banda
  `IntrebareSurori.tsx` din `Editare`) și reia: «Desprinde și taie» pe documentul desprins (prin `documentDesprins` din calculul
  acțiunilor, ca modulele pieselor legate să rămână în bucata lor), «Taie piesa» cu `surori: 'piesa'`; comenzile, în
  `src/model/taiereSurori.ts` (desprinderea doar a celor schimbate, bucățile pe toate foile), cine are surori și `CUTITE_PIESA`
  în `src/model/surori.ts` (ușor: importat de calcul, nu din `taiere.ts`). Reparațiile și degruparea refuză în continuare o
  piesă pusă de mai multe ori.
  **Numărul panoului gravat pe el (felia 10.3↑n)** gata pe 21.11, pe `wip/10.3n-numere` (din `main` `4b7539a7`), neunită:
  workerul dă `perPanou` (bucățile fiecărui panou, `panouri.ts`); blocul panourilor (bifa și înălțimea în `optiuniTaiere.ts`:
  `cncvs2.taiere-numere`, `cncvs2.taiere-inaltime-numar`) cheamă la cerere `src/app/numerePanouri.ts` (fontul
  `relief-singleline`, cifrele prin `text/calcul.ts`, freza foii, adâncimea liniilor deschise), care caută locul cu `locNumar`
  din `src/model/numarPanou.ts` (pur); înălțimea și verificarea ei stau în `src/model/inaltimeNumar.ts` (ușor: luate din
  `numarPanou.ts`, aduceau locul cifrelor în bucata panoului Taie). Acțiunea `document.taie` pune numerele
  (`TaiereCalculata.numere`) cu id-uri noi în grupurile panourilor, în același pas.
  **Legarea căilor (felia 10.3↑o, ADR 0182)** gata pe 22.11, pe `wip/10.3o-legare` (din vârful lui 10.3↑n, cu `main` `40487c43`
  unit), unită în `main` pe 23.11 (`ab7dc43d`): legarea în worker (`src/model/legareCai.ts`, cererea `legare`, cu harta, felul operațiilor și schimbările
  pieselor din `reparare.ts`), aplicată prin `document.repara`; acțiunea ușoară `document.leaga-caile` (Ctrl+J, paleta) cheamă
  `legaCaile` din context, dat de `Editare` prin `onLegare`; butonul și săgeata opțiunilor (`PanouLegare.tsx`) în secțiunea
  booleanului; în Verificare, „Leagă” și „Leagă toate căile”. Opțiunile, în `src/model/legareOptiuni.ts` (ușor: depozitul
  `src/app/optiuniLegare.ts`, cheia `cncvs2.legare`, îl ia de aici, nu din `legareCai.ts`); textele, în `src/app/textLegare.ts`
  (comun cu Verificarea, fără ciclu prin `Editare`). Feliile următoare: 10.3↑p (unealta Noduri), 10.3↑q (felurile legăturii),
  10.3↑r (legarea la import).
  **„Leagă” în unealta Noduri (ADR 0182, felia 10.3↑p)** gata pe 05.12, în sesiunea cloud a liniei (ramura
  `wip/10.3p-legare`, din `main` `da61a062`), unită în `main` pe 05.12 (`5e68eefb`), la „porneste si celelalte sesiuni”
  al owner-ului: cu nodul de capăt al unei căi deschise ales, **Leagă** (înaintea lui Desparte) o unește cu calea al
  cărei capăt îl atinge, într-un pas de anulare, prin `document.repara` (cererea `legare`, felul `noduri`, în workerul
  CAM; partenerul, pe firul principal, în `legareCapat.ts`); capetele aceleiași căi o închid; peste un gol sau la un T
  (mai mult de două capete), butonul e oprit, cu motivul. Documentul rămâne v39. Felia: pornirea +0, totalul +0,8 kB.
  **Felurile legăturii și legarea la import (ADR 0182 §7, feliile 10.3↑q și 10.3↑r)** gata pe 05.12, pe aceeași ramură,
  unite în `main` pe 05.12 (`f54bd323`): în opțiunile legării, felul legăturii (linie, curbă netedă cu mânerele la ⅓ din
  coardă, prelungire, racordare, teșitură; raza și teșitura implicite 2 mm, împărțite la scara căii); capetele care nu
  se întâlnesc sunt refuzate cu motiv, fără să cadă pe linie. La import (SVG și PDF), bifa „Leagă capetele la import”
  (oprită implicit, ținută în browser) lipește doar capetele, fără linii peste goluri; la PDF, doar căile de pe același
  strat (la SVG, numele e `id`-ul elementului, deci toate); un lanț închis se judecă după arie. Documentul rămâne v40.
  **10.3↑r-2 (mărunțișurile recenziei lui 10.3↑q–r)** gata pe 05.12, pe aceeași ramură, unită în `main` pe 05.12
  (`e10f083b`): calea legată la import poartă numele căii celei mai devreme din fișier; o legare reușită spune și
  punțile refuzate, la „Nelegate” (nu se întâlnesc, coliniare, nu încape, transformarea, degenerate); capetele pe
  aceeași dreaptă, spre gol, au refuzul `coliniare` („alege linia”) la prelungire, racordare și teșitură. Documentul
  rămâne v40. **10.3↑r-3 (mesajul „Nelegate”, probat)** gata pe 05.12, pe aceeași ramură, unită în `main` pe 05.12
  (`a3f29c77`): fiecare numărătoare a mesajului are textul ei pe hârtie, în ambele limbi (`legare.text.test.ts`);
  golurile prea mari pentru opțiunile legării, numărate dar nespuse până acum, se spun; numărătorile au plural („1
  pereche”, „3 perechi”, „20 de perechi”), la cererea owner-ului din sesiunea liniei. Documentul rămâne v41; nimic pe
  server.
  **Transformarea traseelor, proba pe IR (ADR 0183, felia 10.5↑a)** gata pe 06.12, pe `wip/10.5-trasee`, unită în `main`
  pe 06.12 (`29a9471a`, PR-ul `AndreiBesliu/cvs2#140`), după răspunsurile owner-ului (1a–4a): traseul se transformă prin
  piesa lui (mutarea, rotirea, oglindirea și copierea dau trasee exacte, cu sensul de tăiere păstrat la oglindă); proba
  pe hârtie, segment cu segment, la 1e−9 mm. Refolosirea calculului între copiile rigide fără oglindă
  (`src/cam/refolosire.ts`) există, dar e **oprită implicit** (întrebarea 5 a ADR-ului, a): pornită, ar muta cu 0,001 mm
  167 de linii ale plăcii 11. Programul, octet cu octet. Urmează 10.5↑b (bara traseului) și 10.5↑c (fișa plăcii 10).
  **Bara traseului și fișa plăcii 10 (ADR 0183, feliile 10.5↑b și 10.5↑c)** gata pe 06.12, pe aceeași ramură, unite în
  `main` pe 06.12 (`30117a9b`): cu „Arată traseul” pornit, un clic pe traseu alege piesa lui (ordinea: conturul,
  traseul, interiorul, și la Shift+clic); sub bara selecției, bara traseului: Mută, Rotește 90°, oglindirea, Copiază… și
  „Unește cu freza lui” (`src/model/unireFreza.ts`: rangurile prin `document.aplica-operatii`, o operație niciodată
  înaintea celor deja puse ale piesei ei, deci exteriorul nu trece înaintea găurii), cu nota „Oglindirea păstrează
  sensul de tăiere”. Fișa plăcii 10 (`docs/etape/placa-10.md`): un L cu gaură, pus de trei ori (originalul, oglinda,
  rotit cu 90°), pe MDF 18, cu aurul și proba pe oracolul simulării. **Pornirea cu ușa și cu Atelierul e acum
  122,5 / 125 kB:** o felie care adaugă în pornire își face întâi loc. Documentul rămâne v41; nimic pe server.
  **„Deja unită” după schimbările de sculă câștigate (ADR 0183 §3, felia 10.5↑b-2)** gata pe 06.12, unită în `main` pe
  06.12 (`b0810a8a`, PR-ul `AndreiBesliu/cvs2#142`): „Unește cu freza lui” refuză când ordinea nouă n-ar avea mai puține
  schimbări de sculă decât cea de acum (înainte, doar o ordine identică), deci nu mai scrie rangurile pe toată foaia
  fără folos. Placa 10, pe toată foaia: nimic tăiat în afara celor trei locuri, nicio coborâre mai repede decât
  plonjarea, timpul fișei (4 min 12 s) pe estimarea pe GRBL 1.1h din fabrică. Rândul 50 din prag: „făcut în cod,
  netăiat”, cu unirile. Programul, neschimbat; pornirea, neschimbată.
  **Deformarea vectorilor în anvelopă (ADR 0184, felia 10.6↑a)** gata pe 07.12, pe linia tăierii (ramura
  `wip/10.3p-legare`), unită în `main` pe 07.12 (`61b0ba5a`, PR-ul `AndreiBesliu/cvs2#149`), la „Pornește cu
  recomandările” al owner-ului: în panoul Convertește, blocul „Anvelopă” întinde formele alese între două ghiduri
  (ultimele două forme alese; cel de jos, după y-ul mediu), pe lungime (implicit) sau pe X, ca cubice Hermite verificate
  sub toleranță, cu rupturi la colțurile ghidurilor (cel mult 20 000 de segmente pe formă), în workerul CAM, într-un pas
  (`fel: 'anvelopa'` al conversiei). Oracolul independent e `test/oracles/anvelopa.ts` (harta pe hârtie, punct cu punct;
  corpusul din sămânță, 36 de cazuri). Programul, octet cu octet; documentul rămâne v41. **Recenzia (47834292840) a
  găsit ghidul de jos ales greșit când ghidurile sunt de feluri diferite (media lui y nu e pe lungime): întors liniei ca
  10.6↑a-2**, înaintea lui 10.6↑b (textul în anvelopă). Întrebările din ADR 0184, la owner, cu recomandarea
  implementată.
  **10.6↑a-2 (reparațiile recenziei anvelopei)** gata pe 07.12, unită în `main` pe 07.12 (`1a429ff6`, PR-ul
  `AndreiBesliu/cvs2#156`): ghidul de jos se alege după media lui y pe lungime (integrala pe parcurgere), nu din
  eșantioane; pe X, un ghid vertical în lățimea formelor se refuză (`ghid-x`), nu se sare pe tăcute; la «Desprinde și
  convertește», ghidurile nu se mai desprind. Otrăvurile 30 / 30. Recenzia (47886180309): un lucru important doar în
  oracol și un mărunțiș, făcute de linie ca 10.6↑a-3, la porți împreună cu 10.6↑b (textul în anvelopă).
  **Textul în anvelopă (ADR 0184, „Textul în anvelopă”; felia 10.6↑b) și 10.6↑a-3** gata pe 07.12, unite în `main` pe
  07.12 (`f25b7d62`, PR-ul `AndreiBesliu/cvs2#156`). **10.6↑b:** un text ales singur între două ghiduri și deformat cu
  **Deformează** rămâne text: blocul lui primește `anvelopa` (ghidurile copiate, în sistemul așezării textului,
  ghidarea, toleranța) și amprenta contururilor deformate; la editare (unealta Text, Aplică), textul se așază drept și
  trece prin aceeași hartă (`text/inAnvelopa.ts`), iar panoul Text o spune, cu **Scoate din anvelopă**. Doar drept pe
  foaie, singur, fără curbă și fără altă anvelopă; altfel vectori, ca în 10.6↑a. Blocul se scrie pe firul principal, în
  `document.converteste` (`model/anvelopaText.ts`; în workerul CAM, valibot ar fi adus +4,1 kB); harta e comună
  (`hartaGhiduri`, `conturGhid`). Documentul și programul, neschimbate (blocul de text nu e o schemă a documentului).
  **10.6↑a-3:** oracolul independent alege și el ghidul de jos pe lungime, cu 12 cazuri din sămânță cu ghidurile
  apropiate, de feluri diferite; proba «Desprinde și convertește» cere numărul din întrebarea surorilor. Recenzia
  (47915956288, 1,73 $): un mărunțiș, pentru 10.6↑b-2, la cuvântul owner-ului. **Întrebările 5–7 din ADR 0184, la owner,
  cu recomandarea implementată:** textul rămâne text doar ales singur, drept pe foaie; ghidurile copiate în text la
  Deformează (nu legate de cele de pe foaie); un text deja în anvelopă, deformat din nou, devine vectori.
  **10.6↑b-2 (un contur sărit face textul vectori; ADR 0184 §3, completat)** gata pe 12.12, unită în `main` pe 12.12
  (`e9985a45`, PR-ul `#184`), mărunțișul recenziei 47915956288: conversia sare pe tăcute un contur pe care nu-l poate
  deforma, iar textul ales singur rămânea atunci text cu o literă dreaptă, pe care reașezarea o refuza; acum
  `cuTextInAnvelopa` cere ca fiecare contur al textului să se fi schimbat, altfel îl lasă vectori. Proba întâi, roșie pe
  codul dinainte. Programul, neschimbat.
  **Foaia activă și lista cu foile (ADR 0210, felia 11.1↑, adusă din etapa 11)** gata pe 07.11, în worktree-ul `plansele`
  (ramura `wip/11.1-plansele`), după „Da, toate”: foaia activă e a ferestrei (o vedere ținută în browser, `cncvs2.foaia`, fără
  revizie și fără anulare); pânza, uneltele, panoul, verificarea, reparația, tăierea, traseul, timpul, vederea 3D și exportul
  lucrează pe ea. Lista arată foile (piesele doar sub cea activă), cu „+ Foaie nouă” și meniul foii (⋯ sau clic dreapta, la
  cerere, `MeniuFoaie.tsx`); PgUp / PgDn trec între foi (cu Ctrl, ale browserului); mutarea pe altă foaie, din meniul de clic
  dreapta al pânzei sau trăgând rândul. **Foaia activă se dă explicit (`ContextDocument.foaie`; `indexFoaie` în editare și în
  workerul CAM, la verificare, reparare și tăiere, pe documentul întreg); CAM-ul care doar citește primește documentul văzut
  din foaie (`doarFoaia`), deci programul unei foi e octet cu octet al documentului doar cu ea.** Comenzile noi ale jurnalului
  au inversa exactă și se aplică din `jurnalFoi.ts`, înregistrat odată cu calculul acțiunilor (nu stă în pornire). **`material`
  nu intră în schemă:** în documentele de până la el era un câmp necunoscut al foii, cu orice valoare (oracolul îl generează
  așa); aplicația îl citește doar când e text și scrie doar text; comanda etichetei ține valoarea veche exactă. **Pornirea
  101,5 → 103,7 (cu ușa 107,2 / 110 kB), totalul 519,5 → 524,7 / 550.**
  **Toate foile pe pânză (ADR 0210 §1, felia 11.1↑b)** gata pe 07.11: foile stau una lângă alta, în ordinea listei, la
  100 mm (`locuriFoi`), cea activă vie, celelalte estompate, needitabile, cu numele deasupra; dublu-clic pe una o face
  activă (vederea se mută cu originea: pânza nu sare); comutatorul „Toate foile pe pânză” (`vedere.toate-foile`, ținut în
  browser, `cncvs2.toate-foile`), pornit, le încadrează pe toate. **Originea rămâne a foii active** (riglele, ghidajele,
  uneltele, traseul neschimbate); foile vecine merg la workerul pânzei într-un mesaj al lor (`CerereFoi`), doar când se
  schimbă. **Pornirea 104,3 (cu ușa 107,8 / 110 kB), totalul 525,5 / 550.**
  **Comenzile foii pe pânză (ADR 0210 §1, felia 11.1↑c)** gata pe 24.11, în sesiunea principală, la cererea owner-ului
  („vreau ca plansele sa aiba controalele din meniu si sub ele, si sa apara doar la hover sau cand sunt selectate”),
  unită în `main` pe 24.11 (`7584747a`): sub fiecare foaie de pe pânză, la stânga, rândul cu cele șapte comenzi ale
  meniului „⋯”, ca iconițe, prin același registru (`ActiuniFoi`; un refuz e stins, cu motivul în sfat; ștergerea unei
  foi cu piese întreabă în rând). Rândul foii active se vede mereu; al unei vecine, doar cu mausul pe ea, pe fâșia de
  sub ea sau pe rând. Partea pură e `src/ui/controaleFoiCalcul.ts`, iar componenta `ControaleFoi` stă în bucata
  meniului foii (`src/ui/MeniuFoaie.tsx`, la cerere). **Rândul foii active acoperă o fâșie de vreo 215 × 34 px sub
  colțul din stânga-jos al foii: un gest nu poate începe pe ea** (o probă e2e care trage de sub foaie, la stânga,
  pornește din altă parte: `cutit.spec.ts:421` a căzut așa în primul complet). Nu se arată într-un proiect doar de
  citit, sub fereastra Mașina sau Imprimanta și cât ține un mod al pânzei.
  **Rândul nu trece de foaia lui (ADR 0210 §1, felia 11.1↑d)** gata pe 24.11, în sesiunea principală, la „si trebuie
  sa reparam si asta” al owner-ului (trei capturi: cu pânza micșorată, rândul era mai lat decât foaia și două rânduri
  se suprapuneau), unită în `main` pe 24.11 (`001b6325`): rândul e întreg doar cât încape sub foaia lui; mai îngust,
  se strânge într-un buton, **⋯** („Arată comenzile foii”), care îl desface peste ce e alături (mausul plecat, Escape
  sau o comandă îl strâng la loc); sub lățimea unui buton nu se mai arată. Regulile, pure, sunt `latimeRand`,
  `felRand` și `stangaInPanza` (`src/ui/controaleFoiCalcul.ts`); mărimea butonului se măsoară (la densitatea mare are
  48 px, deci rândul întreg are 354 px, nu 214). **Rândul e frate al pânzei, nu copil: îi dă el pânzei rotița, cu locul
  cursorului** (altfel zoom-ul se oprea cu cursorul pe rând); orice strat nou pus peste pânză face la fel.
  **Piesele puse de mai multe ori (ADR 0210 §2, felia 11.2↑)** gata pe 08.11: «Încă…» și «+1» adaugă instanțe ale aceleiași
  piese (`planCopii` în `src/model/pieseLegate.ts`: rândurile după ea, distanța din freză, foaia următoare goală, foile noi),
  «Desprinde» îi dă instanței o copie a piesei (ultima păstrează piesa), „Duplică foaia cu aceleași piese” face instanțe noi
  ale acelorași piese. **Editarea unei piese puse de mai multe ori o schimbă pentru toate** (refuzurile vechi au ieșit din
  transformări, noduri, forma din panou și text; două instanțe alese care ar schimba-o diferit se refuză, `piesa-impartita`);
  degruparea, reparațiile și tăierea vectorilor rămân refuzate, cu „Desprinde-o întâi”. Gruparea cu surori întreabă („Doar
  aceasta” / „În toate cele N”, ținută în `cncvs2.grupare-surori`); banda violet stă jos, la mijlocul zonei libere (sus,
  riglele urmează foaia), întrebarea sus, sub bare. `idNou` și `copieArbore` stau în `src/model/copii.ts`. **Pornirea 104,9
  (cu ușa 108,5 / 110 kB), totalul 544,4 / 600.**
  **„Așază pe foi” (ADR 0210 §3, felia 11.3↑)** gata pe 08.11: fereastra `DialogAsezare.tsx` (la cerere) și
  `planAsezare` / `comenziAsezare` în `src/model/asezare.ts` (din colț, rând cu rând, ocolind piesele rămase cu freza lor,
  vărsarea pe foaia următoare goală și pe foi noi, piesele prea mari pe loc; rotirea „90” ia varianta culcată doar când e
  strict mai bună). Distanța minimă e freza profilului exterior: scrisă mai jos, refuz; unde omul n-a scris (deschiderea
  ferestrei, „Mută și așază la capăt” din meniu), urcă singură. Alegerile se țin în `cncvs2.asezare`
  (`src/app/asezareTinuta.ts`: `src/ui` nu importă modelul, regula `interfata-prin-actiuni`). Scrierea ferestrei trece pe
  lângă garda „dialog deschis” (`ruleaza(registru, …)`), ca exportul. **Pornirea 105,3 (cu ușa 108,9 / 110 kB: rămân
  1,1 kB), totalul 548,7 / 600.**
  **Plăcuțele, nucleul (ADR 0210 §4, §7, felia 11.4↑)** gata pe 08.11: documentul **v23** (`Instanta.texte`: textul, literele
  și operațiile fiecărei plăcuțe; `lume.ts` le pune în locul literelor șablonului); judecata lor în `judecataTexte.ts`, adusă
  doar pentru un document cu plăcuțe, și rulată de ușă **pe documentul brut** (`problemaTexte`, `usaCurenta.ts`), nu în
  validator: `v.record` sare cheile `__proto__` / `constructor` / `prototype`, care sunt date (ADR 0024 §9). Acțiunile cer
  același verdict prin `motivDupa` (refuzul plăcuțelor e `motiv.placute`). Literele din font în `src/text/placute.ts`,
  operațiile lor fără font în `src/io/placuteOperatii.ts`, șablonul și coacerea în `src/model/placute.ts`. Valorile din
  panou trec prin acțiunea textului (cererea `placuta`; nicio acțiune nouă la pornire); editarea textului șablonului le
  reface pe toate; rolul, scalarea, «Desprinde», gruparea și degruparea le țin. Oracolul v23 (agentul, din ADR-uri) e în
  `test/oracles/document.ts`. **Pornirea 106,0 (cu ușa 109,9 / 110 kB: rămâne sub 0,1 kB), totalul 563,0 / 600.** Rămâne
  pentru 11.4↑b: «Din CSV…», editarea textului unui șablon grupat, lista plăcuțelor micșorate de casetă.
  **«Din CSV…» (ADR 0210 §4, felia 11.4↑b)** gata pe 09.11, după unirea lui `main` (ancorele, 12.1↑c-2: `3cdb96a`):
  fereastra `DialogCsv.tsx` (din panou, adusă la cerere), cititorul `src/io/csv.ts` (codarea, separatorul găsit,
  ghilimelele), valorile `src/model/valoriCsv.ts` (potrivirea după `numeComparabil`, numerotarea, `cuCamp`), textul
  șablonului schimbat și pe un șablon grupat (`sablonCuContinut`), fonturile piesei o dată (`fonturiPiesei`); acțiunea
  textului are cererile `sablon` și `placute` (un pas, așezat cu `planAsezare`). **Pornirea neschimbată (cu ușa 109,9 /
  110), totalul 571,7 / 600.** Rămâne 11.4↑c: textul care iese din plăcuță fără casetă (roșu, avertismentul sau
  confirmarea la export) și editarea cu unealta Text a unui șablon grupat.
  **Textul care iese din plăcuță și unealta Text pe un șablon cu ramă (ADR 0210 §4, felia 11.4↑c)** gata pe 09.11, după
  unirea lui `main` (trasarea, 6.V↑d și reparația ei: `bb13a6e`, `dbf2cbf`): plăcuța e conturul închis cel mai mare al
  piesei, din afara textelor (`src/model/placuteIesire.ts`, adus de aplicație doar când documentul are plăcuțe, cu
  avertismentele printr-un cârlig, `inregistreazaPlacute`); roșu în listă, bara de jos, panoul; în «Din CSV…», avertismentul
  sau și confirmarea la export (`cncvs2.placute.iesire`, în browser; bifa exportului legată de lista văzută). Unealta Text
  alege textul grupat la clic (`src/app/texteGrupate.ts`), «Aplică» trece prin `sablonCuAsezat` și cererea `editat` cu
  `grup`. **Motivele planșelor stau în mesajele editorului** (calculul acțiunilor le cere la evaluare): un motiv nou al
  planșelor, dat doar de calcul, intră acolo, nu în dicționarul de bază. **Pornirea cu ușa 109,9 / 110 (rămân ~0,1 kB),
  totalul felia 607,2; cu 25.4↑ adusă din `main` la capăt, 611,0 / 700 (ADR 0144).**
  **„Toate foile” la export (ADR 0210 §5, felia 11.5↑)** gata pe 13.11, după două pauze cerute de owner și unirea lui
  `main` (tăierea 10.3↑f–j, imprimanta 3.6j–3.6r: `3aaf5dc`; codul venit trimite `indexFoaie` workerului CAM, iar desenul
  ferestrei Imprimanta e al foii active). De la două foi, fereastra exportului întreabă „Foaia activă / Toate foile (N)”;
  `calculeazaToateFoile` (`actiuniExportCalcul.ts`) cere fiecare foaie ca un document doar cu ea (`doarFoaia`), deci
  programul ei e cel exportat singur; foile identice (`src/post/foi.ts`: fișierele cu programele egale fără comentarii, o
  copie legată diferind doar în id-ul instanței) ies o dată, cu `-x<N>`; arhiva stocată, cu aceiași octeți
  (`src/io/scrieZip.ts`, CRC-32 comun în `src/io/crc32.ts`); nume scurte: `CNCVS2.ZIP`, `F<k>X<N>/`. Mașina, simularea și
  rezumatul rămân ale foii active. **Încă 11 motive date doar de calcul (ale lui `main`: gruparea, degruparea, textul,
  rolul, foaia, importul) au trecut în mesajele editorului**: pornirea cu ușa 110,1 → 109,6 / 110, totalul 686,2 / 700.
  **Raportul foilor și lista de tăiere (ADR 0210 §6, felia 11.6↑)** gata pe 13.11: fereastra `src/app/DialogRaportFoi.tsx`
  (din export, cu colțul și Z0 de acolo, și din paletă, `export.raport`), calculul pur `src/model/raportFoi.ts` (mărimea =
  cutia contururilor tăiate de un profil exterior prin toată grosimea, fără despărțire, în axele piesei; altfel a desenului,
  marcată; foile identice după o semnătură fără id-uri și fără numele frezei), CSV-ul `src/app/raportCsv.ts` (BOM, `;` cu
  virgula zecimală sau `,`; trei tabele). Tipărirea: fereastra e un portal sub `body`, iar `@media print` din `stil.css`
  scoate restul (cu `!important` la lățime: la tipar, `vw` e al paginii). `scrieSvg` primește grosimea liniilor (implicit
  0,1 mm). Ferestrele care importă modelul stau în `src/app` (regula `interfata-prin-actiuni`). **Pornirea cu ușa 109,7 /
  110 (rămân ~0,3 kB), totalul 690,5 / 700.**
  **Fișa plăcii 11 (ADR 0210, felia 11.7↑)** pregătită pe 17.11, fără mașină: `docs/etape/placa-11.md`, generatorul și
  fișierele de aur în `test/placi/placa-11/` (documentul pe drumul ferestrei «Din CSV…», exportul „Toate foile”). Cotele pe
  hârtie, pe exportul proaspăt, în `test/unit/placa11.test.ts`, cu proba urechilor (rasterul fundului foii la 0,1 mm, umplut
  din margine; controlul, fără urechi); octeții, în `placa11.aur.test.ts`. **Urechile nu țin sub 2 × freza:** la distanța
  implicită de 5, cu Ø3,175, ramele vecine scot tot lemnul dintre piese, iar urechile (la un sfert și la trei sferturi din
  drum) nu stau față în față, deci piesele din mijloc cad. Placa folosește 10, pe foi de 300 × 220.
  **Avertismentul urechilor (felia 11.3↑b, varianta a)** gata pe 17.11: cu urechi pe un profil exterior, distanța propusă e
  2 × freza + 3 mm, rotunjită în sus (`src/model/distantaPiese.ts`, folosit de așezare și de copii). «Așază pe foi» pornește
  de la ea, cu nota; sub ea, avertismentul (nu refuzul); «Din CSV…», «Încă…», «+1» și „Mută și așază” urcă singure la ea.
  Doar piesele care se așază sunt judecate.
  **Proba urechilor la export (felia 11.3↑c, varianta b)** gata pe 18.11: `src/sim/desprinse.ts` (nucleul simulării, doar pe
  mutările care ajung la fund; lemnul rămas, umplut din marginea foii) și `src/cam/partiUrechi.ts` (părțile: contururile
  tăiate prin foaie de un profil exterior cu urechi), legate în `src/jobs/calculCam.ts` (câmpul `desprinse` al exportului).
  Textul îl face firul principal, cu `t` (`avertismentDesprinse`; mesajele exportului cerute la nevoie): printre avertismente,
  pe fiecare foaie, nu un refuz.
  **Urechile la locuri alese (felia 11.3↑d, ADR 0211, varianta a; documentul v26)** gata pe 21.11: `urechi.mod` și
  `urechi.locuri` (punctele formei, pe elementele operației; ușa le judecă pe documentul brut, `problemaUrechi`); orice cod
  care schimbă nodurile unei operații trece prin `cuNoduri` (`src/model/urechiLocuri.ts`), iar un rol salvat nu ia locurile;
  lucrarea le proiectează pe drumul frezei, cu flancul din golul fiecărei urechi și bucla pornită în cel mai lung gol
  (`src/cam/urechi.ts`, `job.ts`); fereastra exportului are „Locurile”, iar „Alege pe desen…” ascunde fereastra (nu o
  închide) și pune pânza în modul urechilor (`src/app/ModUrechi.tsx`, la cerere; „Gata” prin `document.aplica-operatii`).
  **Urechile „unde ține” (felia 11.3↑e, ADR 0211, varianta b; documentul tot v26)** gata pe 23.11, pe
  `wip/11.1-plansele`, unită în `main` pe 23.11 (`d3ffcbf3`): cu o operație „unde ține”,
  programul foii se face în două treceri (`programFoii`, `src/jobs/calculCam.ts`; exportul, traseul și vederea 3D trec pe
  aici): întâi cu ea tăiată fără urechi, apoi fundul foii (`fundFoii`, `src/sim/desprinse.ts`), apoi programul cu urechile
  puse unde palierul, dus cât freza spre partea de care ține, cade pe lemn legat (pe dinafară) sau pe piesă (pe dinăuntru),
  câte cere numărul, cât mai departe una de alta (`src/cam/urechiLemn.ts`). `programDinDocument` fără fund refuză „lemn” (nu
  taie pe tăcute fără urechi); cu toate locurile egale bune și fără intrări, programul modului „egale”, octet cu octet. Lângă
  avertismentul pieselor desprinse, „Pune urechile unde țin” trece rândurile lor din fereastră. **Un calcul nou care cere
  programul foii îl ia din `programFoii`** (potrivirea dopului, ADR 0179, trece și ea pe acolo). Pornirea 107,9 kB (cu ușa
  112,3 / 115), totalul 763,1 / 800.
  **Urechile după reguli, pe laturi (felia 11.3↑f, ADR 0211, varianta c; documentul tot v26)** gata pe 23.11, pe
  `wip/11.1-plansele`, unită în `main` pe 23.11 (`f4601938`): „pe laturile lungi”, „pe laturile scurte” și „la mijlocul laturilor”
  (`src/cam/urechiLaturi.ts`, pur). Laturile sunt bucățile drepte ale drumului frezei pe care încape o ureche; numărul de
  pe buclă se împarte pe laturile regulii, iar centrele intră pe drumul locurilor alese (`centrePeLaturi`, în `job.ts`).
  Fără laturi drepte, programul modului „egale”, octet cu octet. Lucrarea nu mai are niciun mod refuzat ca „felie
  următoare”. Pe plăcuțele în rânduri și coloane, urechile de la mijlocul laturilor cad față în față cu ale vecinelor și
  le țin una de alta (placa 11 la 5 mm: nu se mai desprinde niciuna). Pornirea 107,9 kB (cu ușa 112,3 / 115), totalul
  763,9 / 800.
  **Degajările aceleiași bucle (ADR 0134, felia 3.U, rămasă din etapa 2)** gata pe 04.11: §5 din ADR 0032 are două condiții
  noi, după cele de până acum: d, pereții piesei (discul de pe drum nu trece de un perete care nu vine din V, iar la sub
  1 mm de el punctul discului cel mai apropiat nu e în K) și e, degajările aceleiași bucle (doi candidați la sub D + 1,
  dintre care unul taie în K spre celălalt, se omit amândoi). Proba e pe marginea discului, nu în mijlocul golului: așa,
  o aripioară subțire din desen nu mai oprește degajarea unui colț vecin (otrava P05 a arătat alarma falsă). Până acum,
  o limbă de material dintr-o gaură sau degetele unei îmbinări tăiate pe
  exterior se puteau desprinde la bază, fără avertisment. Logica e în `src/cam/degajari.ts` (`departeDePereti`,
  `materialIntre`), legată în `job.ts`; oracolul are d și e (K al elementului, perechea căutată numeric), cu cazurile în
  `CAZURI_DEG_0134` (separat de `CAZURI_DEG`, ale cărui amprente sunt fixate). Colțurile cu arce rămân felia următoare.
  **Pornirea 100,3 (cu ușa 103,9 / 110 kB), totalul 469,4 / 500.** După unirea lui 10.2↑ (04.11), cu 3.U: **pornirea 100,4
  (cu ușa 103,9 / 110 kB), totalul 475,0 / 500, /admin 105,3 / 200.**
  **Degajările pe colțurile cu arce (ADR 0135, felia 3.V, ultima rămasă din etapa 2)** gata pe 05.11: un colț cu o latură
  curbă (un „D” tăiat ca gaură, un umăr rotund, o lentilă, un import cu arce sau cubice) se degajează ca unul dintre linii.
  Q e încrucișarea curbelor decalate ale celor doi **pereți** din V (piciorul pe orice segment al peretelui, deci și pe o
  biarcă mai depărtată a unei cubice), E vine din tangentele din V, iar peretele (la T-bone și la condiția d din ADR 0134)
  merge pe contur până la prima rupere a tangentei. O joncțiune netedă nu e colț: ruptura cere restul minim și aici. Unde
  decalarea mănâncă colțul, plasa spune „freza nu ajunge în colț”. Logica e în `src/cam/degajari.ts` (`coltCuArc`,
  `segmentePerete`); oracolul are colțurile cu arce (Q prin Newton pe distanțele la pereți, sosirea pe arc doar de pe
  buclă), cu cazurile pe hârtie în `CAZURI_DEG_0135` și corpusul din sămânță `corpusDegajariArce`; pe hârtie, cât intră
  o degajare într-un perete-arc se măsoară radial (`CercHartie`). **Pornirea 100,4 (cu ușa 103,9 / 110 kB), totalul
  476,0 / 500, /admin 105,3 / 200.**
  **Conectarea prin WiFi, mai ușoară (ADR 0136, felia 3.6f)** gata pe 06.11, cu răspunsurile owner-ului: „Conectează (WiFi)”
  arată conexiunile ținute în browser, fiecare cu rețeaua ei (prin rețeaua atelierului, după nume, cu ultimul IP ca rezervă;
  direct, prin rețeaua proprie a podului; o adresă scrisă de mână), din care omul alege, fără conectare singură; „Caută
  mașina” (numele știute, deodată) și, la clic, „Caută în toată rețeaua” (/24, întâi portul 8282, apoi 81, câte 32 de gazde); pașii unui eșec;
  asistentul podului ESP3D (rețelele văzute de pod, parolele trimise doar lui, podul găsit la `esp3d.local`). Logica pură e
  `src/machine/conexiuni.ts`, probele `src/machine/sonde.ts`, ecranele `src/app/ConectareWifi.tsx`. **Unui controler i se
  trimite la probă doar `?`** (timpul real n-are `ok`): orice altceva ar strica numărătoarea altui sender legat la el.
  **Chrome întârzie fiecare WebSocket nou al paginii cu 1–5 s după multe încercări fără răspuns** (pe proces, 2–4 minute):
  timpul unei deschideri are loc și pentru întârziere (9 s la căutare, 10 s la legare). **O
  scriere în pod cere răspunsul „ok”**, nu doar starea: o valoare goală (sau `json`) e o citire. Proba cap-coadă are podul
  fals în `test/e2e/controlerWebSocket.ts` (`pod`), cu `esp3d.local` rezolvat de browser la 127.0.0.1 și podul pe 8282 (spec-ul
  merge pe rând). **Pornirea 100,4 (cu ușa 103,9 / 110 kB), totalul 483,8 / 500, /admin 105,3 / 200.**
  **Linia pluginului unită în `main` pe 06.11** (feliile 3.S, 3.Xa–3.Xe și 3.Ta–3.Tf, ADR 0126–0129 și 0160–0167, făcute în
  worktree-ul `trenulet`): gazda extensiilor, Planificatorul Trenuleț ca extensie, numit acum **Easy 3Draw**, primirea
  lucrărilor, senderul și formele prin `HostApi`. **Plafonul total 550 kB (ADR 0137, decizia owner-ului).** **Pornirea 101,4
  (cu ușa 104,9 / 110 kB), totalul 503,1 / 550, /admin 105,4 / 200.**
  **Mărimea în pt și inch, proporțiile literelor, crenarea (ADR 0138, felia 7.9↑, adusă din etapa 7)** gata pe 06.11, cu
  recomandările („Yes, 1a–5a”): lângă mărime, unitatea (mm și in măsoară majuscula; pt e mărimea fontului, iar panoul spune
  majusculele care rezultă; conversiile în `src/text/marime.ts`); **Lățimea literelor** și **Înălțimea literelor** (%),
  factorii hărții literelor din `aseazaText`, înaintea cursivului (spațierea și aldinul rămân în mm; rândurile urmează
  majuscula tăiată, coloanele textului vertical lățimea); **Crenarea fontului** pornită sau oprită. Blocul ține `unitate`,
  `proportii` și `crenare: false` (fără schemă nouă); fără ele, textul se așază bit cu bit ca înainte. Mânerele: o scalare
  neuniformă păstrează un text drept fără aldin (`blocScalat`, prin lățimea literelor); pe o curbă, vectori; aldin, refuzat
  (arce). **Un text scris în pt sau inch se arată rotunjit, cu valoarea exactă ținută lângă textul din câmp** (un „Aplică”
  fără nicio schimbare n-o rotunjește). **Corpusul proporțiilor e Python** (`CAZURI_PROPORTII` în
  `test/oracles-py/text_corpus.py`, `test/fixtures/text/proportii.json`): un caz nou = rândul acolo, apoi fixtura regenerată
  și comisă. **Pornirea 101,4 (cu ușa 104,9 / 110 kB), totalul 504,5 / 550, /admin 105,4 / 200.**
  **„Pornit” abia după pagina extensiei (ADR 0139, felia 3.Xf)** gata pe 06.11, reparația CI-ului complet căzut pe `main`:
  încărcătorul cadrului așteaptă `Spatiu.deschide` (poate întoarce o promisiune; intrarea planificatorului o întoarce,
  pachetul 18.7.1), iar starea ferestrei e a ferestrei de acum din prima randare (o altă extensie, aceeași redeschisă, o
  repornire: „se pornește”, nu „pornit” al celei de dinainte). **O extensie cu pagina pusă asincron își întoarce promisiunea
  din `deschide`; o probă care lucrează în cadru după „pornit” nu mai are nevoie de altă așteptare.** Amprenta nouă a
  încărcătorului în CSP. **Pornirea 101,4 (cu ușa 104,9 / 110 kB), totalul 504,6 / 550, /admin 105,4 / 200.**
  **Spațierea literelor alese (ADR 0138 §5, felia 7.9↑b)** gata pe 07.11, cu răspunsurile 4a și 5a: sub câmpul textului,
  rândul **Între literele alese** (câmpul în mm, − / +, Alt + ← / → în text, cu 0,1 mm; „Fără spațieri (N)”). Blocul ține
  `spatieri` (indicele pe puncte de cod, în textul fără `\r`, și mm-ul), adunate la spațierea textului doar între două litere
  vecine așezate ale aceluiași rând sau coloane; ajutoarele pure ale panoului (alegerea, valoarea comună, schimbarea, editarea
  textului) stau în `src/text/spatieri.ts`. **Corpusul lor e Python** (`CAZURI_SPATIERI` în
  `test/oracles-py/text_corpus.py`, în `proportii.json`, cu mutarea fiecărei litere pe hârtie în `DEPLASARI_SPATIERI`): un caz
  nou = rândul acolo, apoi fixtura regenerată și comisă. Rândul de prag al textului e făcut. **Pornirea 101,4 (cu ușa 104,9 /
  110 kB), totalul 506,0 / 550, /admin 105,4 / 200.**
  **Incrustația în V (ADR 0170, felia 12.1↑, adusă din etapa 12)** gata pe 07.11, în worktree-ul `incrustatii`, cu
  răspunsurile owner-ului (1a; la 2 și 3, ambele opțiuni, alese la export; 4a+b; 5a; 6a+b): rolul „incrustație în V” (panoul
  și fereastra exportului) face din V-carve-ul formei locașul, iar dopul se calculează din desen la fiecare export
  (`src/cam/incrustatie.ts`: oglinda pe X, semifabricatul cu marginea, fața coborâtă la S + H cu freza dreaptă, pereții cu V
  de la adâncimea de start S), într-un fișier al lui (`…-dop-N`). Jocurile (cu „Același spațiu”), fierăstrăul și marginea se
  aleg la export; panoul are secțiunea „Pe hârtie” (cât intră dopul, contactul, jocurile). **Documentul v20:** `incrustatie`
  (`fel`, `joc`, `fierastrau`, `margine`, `jurDop`) pe operația V-carve; migrarea v19 → v20 schimbă doar numărul; oracolul
  documentului și corpusul de aur la v20. **Valorile pe hârtie ale incrustației stau într-un singur loc,
  `src/model/incrustatie.ts`;** oracolul potrivirii e `test/oracles/incrustatie.ts`, fără importuri din `src/`. 12.1↑b
  și 12.1↑c: mai jos, unite pe 08.11.
  **Liniile incrustațiilor (12.1↑) și a tăierii vectorilor (10.3↑, 10.3↑b) unite în `main` pe 07.11** („Yes, merge both”):
  **pornirea 101,5 (cu ușa 105,1 / 110 kB), totalul 519,5 / 550, /admin 105,4 / 200.**
  **Imprimanta 3D prin WiFi (ADR 0190, felia 3.6g)** gata pe 07.11, cu răspunsurile owner-ului („1a–4a”), în worktree-ul
  `imprimanta` (`wip/3.6g-imprimanta`): fila **Imprimanta**, a treia a meniului global, leagă o imprimantă Creality din familia
  K1 (a owner-ului: o K1C) pe protocolul ei din fabrică: WebSocket-ul de pe 9999, **fără subprotocol** (Chrome refuză o legătură
  care cere un subprotocol neîntors de server), cadre text JSON, `ok` la fiecare bătaie a inimii (altfel imprimanta închide),
  starea pe bucăți. Imprimantele ținute (`cncvs2.imprimanta.retea`, `v: 1`), adresa scrisă, căutarea pe 9999; starea,
  temperaturile (doar citite), codul de la imprimantă; Pauză / Reia / Oprește (cu confirmare); fișierele din imprimantă, pornite
  cu bifa „Patul e gol”; jurnalul cadrelor. **O imprimantă nu e un flux GRBL:** fișierul stă în ea, deci modulele ei stau lângă
  sender (`src/machine/imprimanta/`), iar adresa locală, permisiunea și planificatorul căutării, comune, în
  `src/machine/reteaLocala.ts` (reexportate de `websocket.ts` și `conexiuni.ts`: altfel fereastra trage transportul senderului
  într-o bucată comună de 4 kB). **Singură, fereastra trimite doar citiri și `ok`**; după `opGcodeFile`, K1 închide legătura
  (așteptat: se reface după 0,3 s); o legătură căzută se reface singură, iar **o reîncercare nu judecă permisiunea rețelei
  locale** (browserul aplicației o spune refuzată și spre loopback). Proba cap-coadă are imprimanta falsă în
  `test/e2e/imprimantaFalsa.ts` (9999, pe rețeaua de loopback a probei); ghidul owner-ului: `docs/masina/imprimanta-k1c.md`.
  **Mărimea feliei: pornirea +0,2 kB, totalul +8,1 kB** (bucata ferestrei 7,5 kB, `reteaLocala` 1,0 kB).
  **Trimiterea unui `.gcode` la imprimantă (ADR 0190 §C.7, §D, felia 3.6h)** gata pe 07.11, pe aceeași ramură: **Trimite un
  fișier…**, sub lista fișierelor, verifică întâi fișierul pe calculator (`src/machine/imprimanta/gcode3d.ts`: antetul lui
  OrcaSlicer / Creality Print, PrusaSlicer sau Cura, temperaturile, miniatura, întinderea mișcărilor cu G90 / G91 / G92 / G28 și
  arce, față de patul modelului), cu **Trimite oricum** după un avertisment; apoi `POST /upload/<nume>` pe 80, multipart doar cu
  `file`, `no-cors` (`urcare.ts`), căutat după nume în lista de pe 9999. **Un fișier din imprimantă nu se înlocuiește:** un
  nume pe care lista îl are primește „-2”, „-3”… (verificarea după nume spune ceva doar pentru un nume nou). **CSP-ul are `http:`
  în `connect-src`** (răspunsul 3a); `wss:` trecea deja (după CSP3, `ws:` și `https:` îl acoperă), iar martorul refuzat al
  probei CSP e o cerere `data:`. Proba e2e mută cererea de pe 80 pe portul imprimantei false (`page.route`); aplicația rămâne
  pe 80. **Mărimea feliei: totalul +3,3 kB, ~1,3 kB peste ținta liniei, acceptată de owner pe 07.11 („Da, accept”). Cu
  `main` (`8003cb2`) unit în ramură: pornirea 101,7 (cu ușa 105,3 / 110 kB), totalul 530,8 / 550, /admin 105,4 / 200.**
  **Proba pe imprimanta owner-ului (felia 3.6i), pasul 1** pe 07.11: fereastra s-a legat de pe canal, din browserul lui, la o
  **K1C 2025** (firmware V1.0.0.26, în `DWIN sw ver`), la 192.168.1.10: **9999 primește pagina de pe altă origine**. Imprimanta
  n-are bătăi ale inimii (doar bucăți de stare, la ~3 s), iar **lista fișierelor vine ca text** (`retGcodeFileInfo.fileInfo`,
  `director:nume:mărime:…;`), nu ca `retGcodeFileInfo2`: acum se citesc amândouă, cu mărimea (pe care trimiterea o verifică).
  Transcrierea, anonimizată: `test/fixtures/imprimanta/k1c-2025.json`; imprimanta falsă are `fel: 'k1c-2025'`. **Pasul 2:**
  la o pornire de pe ecran, imprimanta și-a refăcut WiFi-ul cu alt IP, iar legătura veche a murit fără să se închidă: acum
  **paza de tăcere** (`TIMP_TACERE_MS`, 20 s) o pierde și o reface, iar **căutarea după nume** (`cautaInRetea` cu `nume`) o
  găsește la noua adresă; o imprimantă cu același nume la altă adresă ia locul intrării vechi din listă. Jurnalul are și
  evenimentele legăturii (`open`, `closed`, `failed`, `silence`, `search`, `found`). Imprimanta trimite tuturor celor legați: cvs2
  vede și ce pornește aplicația Creality. **Piesele plate (ADR 0191, felia 3.6j)** gata pe 07.11, fără imprimantă (ADR-ul
  acceptat cu „vreau sa le faci pe toate cele care pot functiona ca optiuni diferite si pot fi disponibile in soft”: toate
  variantele care pot sta împreună devin opțiuni, pe feliile 3.6j–3.6m): **Din desen…** feliază în cvs2 piesele foii (toate,
  selecția sau una), ridicate la o înălțime, pentru K1C, cu valorile profilelor OrcaSlicer (5 calități, 11 materiale K1),
  „Simplu” și „Avansat”, straturile văzute de sus, **Salvează .gcode** și **Trimite la imprimantă** (prin 3.6h). Fișierul are
  **doar comenzile pe care OrcaSlicer le scrie deja pentru K1C** (`START_PRINT` / `END_PRINT`: nivelarea și linia de curățare
  rămân ale imprimantei). **Codul stă în `src/cam/feliere/`, nu în `src/machine/`:** regula importurilor
  `masina-fara-post-si-document` ține transportul fără document. Adus la primul clic, fără importuri din nucleu spre el (gata
  de mutat într-un modul, direcția owner-ului din 07.11). **Totalul: 550,8 / 600** cu `main` adus în ramură (+15,9 kB cu
  recenzia; plafonul 600, ADR 0143). Modulele (5b) rămân pentru 3.6m (ADR 0191 §G).
  **3.6k gata pe 08.11** (modelele, cusătura, ștergerea, călcarea, fusta, cu implicitele profilelor K1C; codul nou în
  `src/cam/feliere/linii.ts` și `modele.ts`); totalul 558,4 / 600.
  **3.6l gata pe 08.11** (piesa „după CNC”, treptele în motor, înălțimea fiecărei piese în proiect: câmpul opțional
  `inaltimeImprimanta` al piesei, în tip și în schemă, scris prin `comandaInaltimi`; codul nou în `fel.ts`, `trepte.ts`,
  `dupaCnc.ts`); totalul 566,2 / 600, pornirea 102,0.
  **3.6n gata pe 08.11** (grosimea verticală, `ensure_vertical_shell_thickness`: plinul sub pereții treptelor, cu toate
  valorile OrcaSlicer; uneltele în `trepte.ts`); totalul 567,3 / 600.
  **3.6o gata pe 09.11** (ADR 0192, acceptat cu 1a–3a, la „vreau sa pot conecta orice fel de imprimanta”): un contract comun
  al driverelor (`driver.ts`: starea, comenzile ca pași, capabilitățile; `drivere.ts`, azi `creality-k1`), sesiunea și
  imprimantele ținute peste driver; comenzile din timpul imprimării (lumina, ventilatoarele prin `M106` scris doar de driver,
  viteza, debitul, țintele cu Preîncălzește și Răcește, homing-ul) și răcirea singură (singura comandă fără clic). Un driver
  nou (Moonraker, Marlin pe USB…) = un `DriverText` nou, nu o fereastră nouă. Totalul 573,1 / 600 kB (+5,8: bucata ferestrei, la cerere; ținta din ADR era +4).
  **3.6p gata pe 09.11** (ADR 0193, acceptat cu 1a–4a, grupul 2: „imprimarea văzută din cvs2”): pauza la un strat, aleasă în
  „Din desen…” (`punePauze` / `cuPauze` în `src/cam/feliere/gcode.ts`; `PAUSE` din profilul K1C, înaintea primei piese a
  stratului; nota doar ASCII), ținută în browser pentru aceleași piese (`src/app/pauzeDesen.ts`), spusă la trimitere și la
  pornire (`gcode3d.ts` găsește pauzele oricărui fișier). Totalul 574,9 / 600 kB.
  **3.6q gata pe 09.11** (placa și stratul viu): driverul K1 citește piesele, poziția și filamentul; `harta.ts` (straturile
  unui fișier, pe bucăți), `stratViu.ts` (stratul din filament: K1C amestecă două numărători), fișierele trimise ținute în
  IndexedDB (`src/app/fisiereImprimanta.ts`), placa (`src/app/PlacaImprimanta.tsx`). Totalul 579,7 / 600 kB.
  **3.6r gata pe 09.11** (anularea unei piese): `anuleazaPiesa` în driver (K1: `EXCLUDE_OBJECT NAME=` în `gcodeCmd`, doar
  un nume din lista imprimantei) și în sesiune (retrimisă la 3 s, confirmată din `excluded_objects`; 6 s, iar pentru
  piesa de acum 2 minute); Anulează… pe placă. Totalul 581,1 / 600 kB. Grupul 2 e gata și unit în `main` (09.11); proba
  pe K1C (ghidul, pașii 5–8) rămâne la owner.
  **Grupul 3 propus pe 11.11** (ADR 0194, feliile 3.6s–3.6u): notificările și semnul de pe butonul Imprimanta, istoricul
  imprimărilor cu costul și estimarea care învață, filmele timelapse; doar citiri. Schița cu formularul:
  <https://claude.ai/artifact/VdM6u5SLVa83jh4czpyTfQ>. Acceptat pe 11.11 („Da, recomandările”: 1a, 2a).
  **3.6s gata pe 13.11** (notificările și semnul din bară): `evenimente.ts` (pur), `VestiriImprimanta.tsx` (banda în
  meniul global, semnul în `#loc-semn-imprimanta`), `notificariImprimanta.ts` (setările `cvs2.imprimanta.notificari`),
  `titluFila.ts` (titlul filei din părți, folosit și de `IndicatorLucrare`); carcasa: locul semnului în fila Imprimanta,
  montarea cu bifa „leagă la deschidere”. Totalul 657,5 / 700, pornirea cu ușa 106,1 / 110.
  **Reparată pe 13.11** (CI-ul complet roșu: banda pauzei acoperea Reia pe Linux): banda stă în meniul global, pe rândul
  `#loc-anunt-imprimanta` din `App.tsx` (gol, ascuns), nu mai plutește deasupra paginii; orice aranjament nou ține locul.
  **3.6t gata pe 14.11** (istoricul, costul, estimarea care învață): `istoricImprimari.ts` (pur), `IstoricImprimanta.tsx`
  (cardul, înregistrarea), magazia `imprimari` în `cvs2-imprimanta` (versiunea 2), `DIN_DESEN` (ce pune „Din desen…” lângă
  fișier), driverul cu `historyList`. Totalul 713,0 / 800 (+4,8 față de `main`, peste ținta ADR-ului, sub plafon).
  **3.6u gata pe 18.11** (filmele timelapse): `elapseVideoList` în driver (`filme`, `adresaFilm`), `filmePe` (pur), coloana Filmul
  a cardului Istoricul (filă nouă, fără trimitător); istoricul și filmele, cerute din nou la deschiderea ferestrei (`vizibila`).
  Totalul 732,7 / 800 (+0,5). Grupul 3 încheiat; proba pe K1C: ghidul, pașii 9–11.
  **Grupul 4 acceptat pe 21.11** (ADR 0195, „Da, recomandările”: 1a, 2a; schița: <https://claude.ai/artifact/BwK8f4t9vrsQ98JeENHKdC>). **3.6v gata pe 22.11, unită în `main` pe 23.11 (`75dc1f9a`)**
  (codurile explicate): dicționarul familiei K1, 126 de chei, în `coduri/creality-k1.<limba>.json` (precache, plafonul 8 kB),
  căutat după `key`, apoi după `errcode`; cardul „De la imprimantă” (`EroareImprimanta.tsx`), banda și notificarea cu
  explicația; pana de curent (`repoPlrStatus`), eveniment nou; la recenzia proprie, trei reparații (linkurile cât textul,
  dicționarul cerut din nou după o cerere căzută, cheia 0). Totalul 745,6 / 800 (+1,5). Urmează 3.6w
  (camera WebRTC), la cuvântul owner-ului.
  **Starea lucrării e necunoscută până vine codul stării (felia 3.Au)** gata pe 25.11, unită în `main` pe 25.11
  (`307d4f9a`), scrisă de sesiunea principală după un complet căzut la proba utilizării imprimantei: starea vine pe
  bucăți, iar una doar cu progresul, sosită la legare înaintea stării întregi, făcea imprimanta „liberă” și lucrarea
  ei, găsită în curs, „pornită” de aici. Acum `stareLucrare` (`src/machine/imprimanta/creality.ts`) spune
  „necunoscută” cât nu are codul stării; pornirea unui fișier, homing-ul și răcirea singură cer oricum o stare
  știută. **Imprimanta falsă are `bucataIntaiMs`** (`test/e2e/imprimantaFalsa.ts`): întâi o bucată doar cu progresul,
  apoi starea întreagă, la fiecare legare. **O probă care depinde de ordinea în care sosesc cadrele imprimantei
  forțează ordinea rea, nu o așteaptă de la ceas.**
  **Numele elementelor, cu numerele în formatul limbii (felia 3.Av, constatarea 14 a auditului exportului)** gata pe
  26.11, scrisă de sesiunea principală la „Ok, fa-le” al owner-ului: `descriere` (`src/app/descriereElement.ts`), comun
  barei de jos, listei, avertismentelor, fereastrei exportului și titlului dopului, scrie în română cu virgula zecimală,
  în engleză cu punct, după limba de acum. **O probă e2e care citește numele unui element îl scrie cu virgulă**
  („dreptunghi 100,00 × 60,00 la X 20,00, Y 20,00”; un parser al rândului ia `[\d,]+` și schimbă virgula în punct
  înaintea lui `Number`). Din 28.1↑v (24.12), și textul de citit din panoul Proprietăți scrie numerele în formatul limbii, deci o probă care citește panoul citește virgula. **Escape închide fereastra oriunde ar fi focusul, în
  celelalte șase ferestre (felia 3.Aw)** gata pe 26.11, tot la „Ok, fa-le”: „Așază pe foi”, Setări, raportul foilor,
  lucrarea primită, Aspectul, ferestrele extensiilor și întrebarea de la închiderea unei extensii trec prin
  `useEscapeFereastra` (`src/ui/escapeFereastra.ts`: pe `document`, pe urcare, cu `defaultPrevented`, apoi oprit).
  **O fereastră nouă își ia Escape-ul de la `useEscapeFereastra`, iar proba ei pune focusul pe `body` înaintea
  tastei.** Otrăvurile 6 / 6 și 8 / 8; pornirea și totalul, din porțile ramurii. **Din 3.Ay (28.11), la fel dialogurile
  rămase: ale imprimantei, captura mărită, confirmarea senderului și dialogurile de rezervă. Un dialog dintr-o fereastră
  ținută montată și ascunsă (Mașina, Imprimanta) își dă cutia, ca al treilea argument. Dintre ferestrele deschise, Escape
  îl ia doar ultima care se vede (stiva din ascultător).**
  **Biblioteca extensiilor (ADR 0230, felia 3.Xg)** gata pe 07.11, în worktree-ul `biblioteca`, cu recomandările („Da,
  1a–7a”), **unită în `main` pe 07.11** („Da, unește”): Easy 3Draw se instalează și se actualizează dintr-o listă servită
  lângă aplicație. **La fiecare build,
  `scripts/biblioteca.ts` construiește din repo pachetele din `extensii/biblioteca.json` și catalogul lor, în `dist/extensii/`**
  (`catalog.json` și `<id>-<versiune>-<amprentă>.zip`, în afara precache-ului și a plafonului). În meniul Extensii, secțiunea
  Biblioteca: Instalează (fereastra, apoi Deschide), Actualizează la … (dintr-un clic; fereastra doar când versiunea nouă cere
  ceva în plus), Instalată; catalogul se cere la deschiderea meniului, nu la pornire; linkul `#biblioteca=<id>`; un pachet din
  fișier sau de la o adresă vine „din afara bibliotecii”. Amprenta SHA-256 din catalog se verifică înaintea cititorului de
  pachete, iar un defect al publicării ajunge în jurnal. **O schimbare a unei extensii din bibliotecă cere o versiune nouă în
  `extensie.json`, apoi `node scripts/biblioteca.ts --scrie`** (proba `biblioteca.constructie.test.ts` cade până atunci).
  **Pornirea 101,5 (cu ușa 105,1 / 110 kB), totalul 523,0 / 550, /admin 105,4 / 200.**
  **Biblioteca extensiilor, refăcută (ADR 0231, felia 3.Xh)** gata pe 23.11, în sesiunea cloud a liniei, unită în `main`
  pe 23.11 (`2d1e482c`), cu răspunsurile owner-ului („Da, 1a–4a”): fereastra „Biblioteca extensiilor” (din meniul
  Extensii și din paletă: lista „Toate” / „Instalate” și pagina extensiei, cu capturile, „Ce poate face” și „Ce e nou”),
  semnul extensiei în pachet (`pictograma` în `extensie.json`, un SVG de cel mult 8 kB) și în catalog, o singură
  fereastră de confirmare, tastatura. **O schimbare a unei extensii din bibliotecă cere acum și rândul ei de „ce e nou”,
  primul din `noutati`, în `extensii/biblioteca.json`** (`{ "versiune", "ro", "en" }`, cel mult 240 de caractere), apoi
  `node scripts/biblioteca.ts --scrie` (refuză fără rând). **Două linii care schimbă aceeași extensie iau, fiecare,
  versiunea următoare:** cea unită a doua își ia alta la aducerea lui `main` (Easy 3Draw e 18.33.0, din 3.Tu, linia atelierului; următoarea,
  18.34.0). **O probă nu ține scrisă o versiune a unei extensii din bibliotecă:** catalogul poartă doar ultimele cinci
  rânduri de „ce e nou” (`MAX_NOUTATI`), deci proba își ia rândul din `extensii/biblioteca.json`.
  Capturile unei extensii se refac cu `node scripts/capturi-biblioteca.ts [dosar]` și se comit. **Un prefix nou de acțiuni
  cere grupul lui în `src/ui/Paleta.tsx`** (paleta nu arăta deloc acțiunile `extensii`). Pornirea 108,6 kB (cu ușa
  113,1 / 115), totalul 778,6 / 800.
  **Extensiile, stările de lângă drumul bun (ADR 0232, felia 3.Xi)** gata pe 24.11, în sesiunea cloud a liniei
  (aceeași ramură, PR-ul `AndreiBesliu/cvs2#17`), unită în `main` pe 24.11 (`f12308de`), după auditul cerut de owner și răspunsurile lui („am raspuns”: 1a–5a):
  o extensie care nu pornește are starea ei, cu trei ieșiri; o versiune nouă redeschide extensia deschisă; reîncărcarea
  o redeschide (`cncvs2.extensie-deschisa`); fără internet, biblioteca trece pe „Instalate”; captura mărită; un `.zip` de
  extensie lăsat pe planșă; „Deschide <nume>” în paletă; punctul de pe butonul Extensii (`cncvs2.extensii-noi`, fără
  nicio cerere la pornire). **O permisiune nouă a extensiilor își cere locul în `ORDINE_SENSIBILITATE`
  (`src/extensii/pachet.ts`).** **Paleta și gazda extensiilor vorbesc prin evenimentul `cncvs2-extensii`; nu se importă
  una pe alta** (ar lega bucățile și ar atinge pornirea). Un rând de „ce e nou” poate primi `"data": "an-lună-zi"`.
  Pachetele nu s-au schimbat de felie (Easy 3Draw era 18.22.0; din 3.Tt e 18.23.0; următoarea, 18.24.0). Cu `main` (`f536a4c`) adus: pornirea
  109,9 kB (plafonul 120; cu ușa 114,4, cu Atelierul 114,7), totalul 809,9 / 900; felia: pornirea +0, totalul +3,8 kB.
  **Căutarea și categoriile în biblioteca extensiilor (ADR 0233, felia 3.Xj)** gata pe 24.11, în sesiunea cloud a
  liniei (la „ok, porneste cautarea si categoriile” al owner-ului), unită în `main` pe 24.11 (`049c5dda`). **ADR 0233,
  acceptat de owner cu „da, 1a–5a”** (cele cinci întrebări: rafturile, unde stă Easy 3Draw, la vedere și cu o singură
  extensie, cel mult trei rafturi pe extensie, cât de îngăduitoare e căutarea): rămâne ce e implementat. Sub capul
  ferestrei bibliotecii, o bară cu câmpul „Caută o extensie” (oriunde în nume, la început de cuvânt în descrieri, autor
  și numele rafturilor; fără diacritice; toate cuvintele; regula, pură, în `src/extensii/cautare.ts`) și cu pastilele
  rafturilor prezente în listă, cu numărul lor; starea „nimic găsit”; „/” duce în câmp; pagina extensiei își spune
  rafturile. **Rafturile sunt ale aplicației (`CATEGORII_BIBLIOTECA`, `shared/biblioteca.ts`: Desen și forme, CNC și
  trasee, Imprimare 3D, Mașina, Jucării și modele): unul nou intră acolo, cu numele lui în ambele limbi
  (`extensii.categorie.<id>`). Pe ce rafturi stă o extensie o spune lista bibliotecii (`"categorii"` în
  `extensii/biblioteca.json`, 1–3, primul fiind cel principal), nu pachetul: o schimbare a lor nu cere o versiune nouă
  (Easy 3Draw rămâne 18.23.0), iar o probă cere fiecărei extensii din listă cel puțin un raft.** Catalogul le poartă ca
  dată de prezentare, citită cu îngăduință. Căutarea și raftul ales țin de fereastra deschisă: nu se țin minte și nu
  pleacă nicăieri. Felia: pornirea +0, totalul +1,3 kB (în `main`: pornirea 110,2 / 120 kB, totalul 831,8 / 900).
  **O probă care dă clic, în cadrul extensiei, pe ceva ce îi reface cadrul pe loc (`host.reporneste()`) folosește
  `clicCareRefaceCadrul` (`test/e2e/ajutor-extensii.ts`), cum cea care îl închide folosește `clicCareInchideCadrul`:**
  clicul nu se mai întoarce când cadrul dispare sub el. **O probă care judecă o regulă de timp a gazdei (rărirea
  repornirilor, un termen) ține ea ceasul paginii** (`page.clock`: `install` înaintea lui `goto`, `pauseAt`, `runFor` cu
  granița exactă; felia 3.Xk, doar probe).
  **Construcțiile din Easy 3Draw (ADR 0284, feliile 3.Ca–3.Cj)**, în sesiunea cloud a liniei bibliotecii (aceeași
  ramură), la cererea owner-ului din 24.11 („vreau sa adaugi mai multe tipuri de piese pentru fiecare categoire […]
  compatibile intre ele nu doar una cate una ci si ca constructii complexe”). ADR 0284, acceptat de owner cu 1a–4a:
  întâi piesele care leagă în 3D și mecanismele (conectorii, cremaliera, melcul), apoi punctele de prindere („Se prinde
  cu”), Modelul ca asamblare (orientarea pe trei axe, alipirea, verificarea ca avertisment), construcțiile cu nume și
  cele gata făcute; cărămizile de clădit și roata cu palete, pe parcurs. **3.Ca (conectorul perpendicular)** gata pe
  24.11, unită în `main` pe 25.11 (`11877a3e`): tipul `conector`, în fila Legături: un bloc de 1–5 pași, cu găuri de știft sau de ax pe trei axe
  (în sus, de-a latul și, la capete, în lung); Easy 3Draw 18.24.0. **3.Cb (conectorul în unghi, axul cu opritor,
  știftul cu bucșă)** gata pe 24.11, unită în `main` odată cu ea: tipul `conectorUnghi`, un butuc cu 1–4 brațe, fiecare cu manșonul lui de
  ax sau de știft, la cel puțin 90° unul de altul (formele gata au unghiurile conectorilor LEGO numerotați); axul are
  bifa „Cu opritor la un capăt”, iar știftul, capătul scurt „Bucșă”; Easy 3Draw 18.25.0. **3.Cc (cremaliera)** gata pe
  24.11, unită în `main` pe 25.11 (`9815527f`): tipul `cremaliera`, în fila Roți, cu dinții roților de aici, pe știfturi sau cu găuri de știft,
  înaltă după roata pereche (axul roții cade pe grilă), cu „Fă perechea”; Easy 3Draw 18.26.0; melcul a trecut în
  3.Cj. **3.Cd (arcul)** gata pe 25.11, unită în `main` odată cu ea: tipul `arc`, în fila Cărămizi, o cărămidă 1 × n cu boltă dedesubt și
  știfturi pe toată lungimea; Easy 3Draw 18.27.0; balamaua și placa turnantă au trecut în 3.Ck. **3.Ce (punctele de
  prindere și „Se prinde cu”)** gata pe 25.11, unită în `main` pe 25.11 (`38ff9391`): fiecare piesă își spune prinderile odată cu plasa
  (`construieste(def).prinderi`: felul, locul, direcția, lungimea; unsprezece feluri, de la știft și locaș la bilă și
  cupă), `Lego.montaj` duce o prindere peste perechea ei (baza alipirii din Model), iar configuratorul are, sub
  butoanele piesei, panoul „Se prinde cu”: ce are piesa și piesele atelierului care se potrivesc, cu axul și știftul
  deschise de lungimea bună; Easy 3Draw 18.28.0. **3.Cj-1 (cama)** gata pe 25.11, unită în `main` pe 25.11 (`e90edd2e`): tipul `cama`, în fila Roți,
  un disc pe ax care face din rotire un du-te-vino, în trei forme (excentric, pară, melc), cu diametrul de bază, cursa,
  grosimea și gaura la alegere; Easy 3Draw 18.29.0. **3.Cj-2 (roata cu palete)** gata pe 25.11, unită în `main` odată cu ea: tipul
  `roataPalete`, în fila Elice, o roată de apă sau de vânt pe butucul roților, cu diametrul, numărul paletelor, lățimea,
  palete drepte sau curbate, cu disc sau fără; butucul crește cu paletele, iar pe o roată mică încap mai puține (motorul
  o spune, editorul le ține în margine); Easy 3Draw 18.30.0. **3.Cj-3 (cadrul)** gata pe 25.11, unită în `main` pe 25.11 (`36559b49`): tipul `cadru`,
  în fila Cărămizi, o cărămidă 1 × n cu un gol prin ea (fereastră, ușă, portal), cu prag, stâlpi groși cât rama și
  știfturi sus; lungimea, înălțimea, rama și colțurile de sus ale golului (drepte sau teșite, care scurtează puntea
  tipărită în aer); Easy 3Draw 18.31.0. **3.Cj-4 (șurubul melc)** gata pe 25.11, unită în `main` odată cu ea: tipul `melc`, în fila Roți,
  un șurub pe ax care întoarce orice roată dreaptă de aici cu un dinte la fiecare tură, cu axele în cruce; diametrul de
  divizare 8 mm (ca LEGO) sau 16 mm (gros), lungimea 1–4 știfturi; spira, subțiată cât îi mănâncă înclinarea din joc
  (măsurat pe plase: jocul rămâne cel dintre două roți); „Fă perechea” pune și roata lui; Easy 3Draw 18.32.0.
  Cu ea, 3.Cj e încheiată. **O piesă nouă a motorului
  își spune prinderile
  (compilatorul o cere: `prinderi` e câmp obligatoriu al tipului `Corp`) și își pune mostra, cu numerele de pe hârtie, în
  `test/unit/trenulet.prinderi.test.ts`, unde fiecare prindere declarată e întrebată pe plasă.** **O piesă care se prinde cu alta își probează prinderea pe plasele amândurora, cu martori**
  (proba cremalierei: `patrundere`, în `test/unit/trenulet.cremaliera.test.ts`). **Motorul
  face o piesă din corpuri închise care se suprapun puțin: două dintre ele nu-și împart nicio muchie** (altfel STL-ul
  iese cu muchii fără pereche la cine îl citește); proba unitară o cere cu `muchiiFaraPereche`
  (`test/unit/ajutor-plasa-lego.ts`, ajutoarele comune ale probelor pe plase). **O piesă nouă a atelierului atinge și probele
  vechi care numără** (filele, galeriile, căutarea, starea unei liste vechi, versiunea): lista lor e în
  `docs/linii/atelier.md`. Doar pachetul extensiei se schimbă: pornirea și totalul aplicației, neatinse. **Din 24.11
  seara, linia ține și lucrul elicelor** (predat la cererea owner-ului). **3.Tu (piesele rotunde pe același ax în
  „Modelul”; ADR 0283, acceptat de owner pe 25.11 cu 1a, 2a, 3a)** gata pe 25.11, unită în `main` pe 25.11
  (`f5cf10c8`): în vederea „Modelul”, o
  piesă rotundă (roțile, elicele, rotorul și carcasa ventilatorului, cama, melcul, roata cu palete) stă cu axul în
  mijlocul unui știft și se rotește în jurul lui; o piesă nouă intră cu pivotul cât mai aproape de al celei alese (două
  rotunde, pe același ax); rotorul și carcasa în care încape stau la același Z; rândul unei piese rotunde spune știftul
  axului; Easy 3Draw 18.33.0 (următoarea, 18.34.0). **Așezarea în model e a motorului (`asezareModel`, `pivotModel`,
  `langaPivot`): o piesă rotundă nouă intră în `ROTUNDE` (`lego.ts`) și, cu amprenta și locul axului pe hârtie, în
  tabelul probei `test/unit/trenulet.model.test.ts`; una care nu e rotundă, în `DREPTE` (proba cere fiecărui tip o
  mostră).** **3.Cf-1 (alipirea la prinderi în „Modelul”; ADR 0284, partea D, cu răspunsurile owner-ului din 25.11:
  întâi alipirea, prinderea aleasă din puncte în vederea 3D, „Da, piesa alipită urmează baza”)** gata pe 25.11,
  unită în `main` pe 25.11 (`02ac0715`): piesa aleasă din model își arată prinderile (puncte în vedere, numere în editor); una aleasă e ținta, iar
  „Alipește în model” pune piesa următoare pe ea și o leagă de bază (o urmează când baza e mutată sau rotită, în
  lanț); piesa prinsă are „Altă prindere”, „Alt loc pe bază”, „Rotește ↻”, „Glisează” (pe o tijă) și „Desprinde”;
  desprinsă, e pe grilă dacă stă drept pe ea, altfel liberă; Easy 3Draw 18.34.0 (următoarea, 18.35.0). **Așezările
  pieselor din model le socotește motorul (`rezolvaModel`): felul unei piese (pe grilă, prinsă, liberă) se întreabă
  acolo, nu după câmpurile ei; locul de pe grilă rămâne în date ca loc de rezervă. Listele de otrăvuri ale pluginului
  pun `E2E_BUILD = False`.** **3.Cl-1 (decorațiunile de Crăciun: fulgul, steaua și brăduțul; ADR 0285, acceptat de
  owner pe 25.11 cu „Mergem cu recomandarile”)** gata pe 25.11, unită în `main` pe 26.11 (`41b1fb6f`): fila nouă
  „Crăciun” a atelierului, cu trei
  piese plate, tipărite culcate, fără suport: fulgul de zăpadă (șase gata făcuți și „Alt fulg”), steaua (plină,
  contur sau în relief) și brăduțul (de agățat sau în picioare, din două plăci cu fante); agățătoarea e inelul (pe
  un vârf ascuțit, pe o tijă) sau gaura de lângă vârf; Easy 3Draw 18.35.0 (următoarea, 18.36.0). **O piesă plată nouă
  se face din forme unite (`unesteForme`, în motor), nu din corpuri suprapuse, iar proba ei e modelul de pe hârtie,
  întrebat punct cu punct (`caPeHartie`, în `test/unit/trenulet.craciun.test.ts`). O filă nouă a atelierului atinge
  probele vechi care numără filele, pictogramele și căutarea (lista, în `docs/linii/atelier.md`).** **3.Cl-2
  (globul; ADR 0285)** gata pe 25.11, unită în `main` pe 26.11 (`b6c9998d`): a patra piesă a filei „Crăciun”, un
  disc cu căpăcel și inel, cu
  dungi, zigzag sau stele, decupate ori în relief (pentru două culori: editorul spune la ce înălțime se schimbă
  filamentul), sau din două discuri îmbinate în cruce; Easy 3Draw 18.36.0 (următoarea, 18.37.0). **Arcele mari ale
  unei decorațiuni se fac din laturi fine (`aplatizeaza(…, laturiFine)`): cu cele 48 de laturi obișnuite, un disc
  mare iese colțuros. Uneltele „de pe hârtie” ale probelor decorațiunilor stau în `test/unit/ajutor-craciun.ts`.**
  **3.Cl-3 (ornamentul cu nume; ADR 0285)** gata pe 26.11, unită în `main` pe 26.11 (`474b76fc`): a cincea piesă a
  filei „Crăciun”, o etichetă,
  un glob, o inimă sau o stea cu un nume scris cu majuscule, cât încape de mare: în relief (pentru două culori),
  adâncit sau decupat, cu punți la semnele cu ochi; Easy 3Draw 18.37.0 (următoarea, 18.38.0). **Fontul e al motorului,
  dintr-o singură linie (`SCRIS`, cu punțile în `PUNTI`): un semn nou își scrie trăsăturile fără ca una să se atingă
  pe ea însăși, iar o schimbare a desenului schimbă amprenta din `test/unit/trenulet.ornament.test.ts`, după ce a fost
  privită pe randare. Un arc de peste o jumătate de cerc dat lui Cavalier se împarte întâi în sferturi (`sferturi`):
  altfel decalarea și unirea lui pot ieși greșit, fără nicio eroare.**
  **3.Cl-4 (brăduțul LEGO; ADR 0285)** gata pe 26.11, unită în `main` odată cu ea: a șasea piesă a filei „Crăciun”:
  etajele (trunchiuri
  de con cu marginea zimțată, de 4, 6, 8 sau 10 știfturi, cu patru știfturi sus și locașul lor dedesubt) și steaua de
  vârf (plată, cu un cui care e o bară de 3,2 mm); „Fă brăduțul” pune în listă trunchiul, etajele, vârful și steaua;
  Easy 3Draw 18.38.0 (următoarea, 18.39.0). Cu ea, ADR 0285 are toate cele patru felii făcute. **Un locaș nou ține
  știftul din două părți (proba prinderilor o cere): la etaj, peretele golului din afară și tubul din mijloc, amândouă
  la jocul din calibrare. O prindere declarată „bară” e o bară adevărată (`sectiuneBara`), nu un cui pătrat.**
  **3.Cf-2 (răsturnările și jumătățile de pas în „Modelul”; ADR 0284, partea D)** gata pe 26.11, unită în `main` pe
  26.11 (`3e56e8cf`): piesa
  aleasă din model se răstoarnă câte un sfert de tură („Răstoarnă ↓”, spre față; „Răstoarnă →”, spre dreapta), în
  jurul mijlocului cutiei ei, cu partea de jos la aceeași înălțime; cu „Rotește”, cele 24 de așezări drepte; a patra
  răsturnare o pune la loc, pe grilă. „Jumătăți de pas” mută câte o jumătate de știft și o jumătate de placă. Tastele:
  X și Y răstoarnă, Shift + săgeată mută cu o jumătate de pas. Easy 3Draw 18.39.0 (următoarea, 18.40.0). **Nicio dată
  nouă: o piesă răsturnată sau dintre știfturi e `liber`, ca una desprinsă; o mutare nouă din „Modelul” trece prin
  transformarea piesei și prin `lasaPeLoc`. Un buton nou al pieselor din model schimbă `MUTARI` din
  `trenulet.alipire.spec.ts`.** **3.Cg (verificarea din „Modelul”; ADR 0284, partea D, răspunsul 2a al owner-ului:
  avertisment, nu refuz)** gata pe 26.11, unită în `main` pe 26.11 (`75d8dde2`): de la două piese în sus, fiecare piesă a modelului e verificată:
  **prinsă** (o prindere făcută cu altă piesă, oricum ar fi ajuns acolo), **plutește** (nu stă pe masă și nu e
  prinsă, nici prin alte piese, de una care stă; fără nimic pe masă, piesa cea mai de jos ține loc de masă) sau
  **intră în alta** (judecat pe plase: lemn comun mai gros de un sfert de milimetru). Semnul stă pe rândul piesei din
  listă, rezumatul deasupra listei, rândurile ei la piesa aleasă, iar în vederea 3D piesa are un văl și un contur
  roșu sau galben. Piesa rămâne unde a fost pusă; nimic din verificare nu se ține în model. Găsit de verificare și
  reparat în felie: „deasupra” piesei alese e acum prima placă liberă (o roată de 3,8 mm ținea o placă, iar piesa de
  deasupra intra 0,6 mm în ea). Easy 3Draw 18.40.0 (următoarea, 18.41.0). **Verificarea e a motorului
  (`verificaModel`, cu `prinseInLume` și `seCiocnesc`): o regulă nouă intră acolo, cu valorile ei pe hârtie în
  `test/unit/trenulet.verificare.test.ts`; atelierul doar o arată. Rândurile listei modelului au acum și semnul
  („Placă 2×2 plutește 1, 0, 4”), deci o probă care cere textul întreg al unui rând îl cere cu semnul lui. Un strat
  nou al vederii 3D care nu e o piesă își face grupul lui (`v3.avert`, ca punctele prinderilor): mărimea modelului
  se ia din grupul pieselor.** **3.Ch (construcțiile cu nume și lista lor de piese; ADR 0284, partea D)** gata pe
  26.11, unită în `main` pe 26.11 (`3bf86d15`): vederea „Modelul” arată una dintre construcțiile atelierului, fiecare cu piesele și numele ei
  (gol: „Construcția N”, în limba paginii); „Construcție nouă”, „Dublează construcția” (aceleași piese, cu legăturile
  lor; numele următor, „Macara 2”), „Șterge construcția” (nu și ultima). Jos, „Piesele construcției”: aceeași piesă pe
  un rând, cu bucățile, filamentul și timpul de printat, socotit din filament la debitul mediu al imprimantei (câmp
  nou, 1–50 mm³/s, implicit 5, în fiecare imprimantă); „Pune construcția în lista de printat”. Un model salvat înainte
  se deschide ca „Construcția 1”. Easy 3Draw 18.41.0 (următoarea, 18.42.0). **`model` sunt piesele construcției
  alese (`tineConstructia` le pune în ea la salvare; trecerea pe alta prin `treciPe`). Aceeași piesă e aceeași după
  `Lego.cheieDef` (câmpurile în ordine), nu după `JSON.stringify`, și în lista de printat. Un text scris de om intră în
  pagina pluginului prin `esc` și cu `translate="no"`: traducerea paginii (`limba.ts`) îl ocolește.**
  **3.Ci (construcțiile gata; ADR 0284, partea E)** gata pe 26.11, unită în `main` pe 26.11 (`57e58798`): în „Modelul”, panoul „Construcții gata”
  (șasiul cu patru roți, cutia de angrenaje de la 1 : 1 la 1 : 25, brațul de macara, barca cu elice), fiecare din
  parametri, cu ce iese pe hârtie; „Fă construcția” o deschide ca o construcție nouă, cu piesele prinse între ele, pe
  masă, iar dinții roților îmbucați. Easy 3Draw 18.42.0 (următoarea, 18.43.0). **Un șablon nou intră în motor
  (`constructieGata`), cu proba lui în `test/unit/trenulet.sabloane.test.ts` (verificarea din 3.Cg și mecanismul pe
  hârtie). Piesele șablonului au doar câmpurile care contează: atelierul le completează ca editorul (`defCurenta(tip,
  sursa)`, peste `STARE0`), deci se adună cu cele din editor. Starea unui `<details>` se citește din pagină când
  editorul se reface, nu din `toggle` (vine după).** Din ADR 0284 rămâne doar 3.Ck (balamaua și placa turnantă), după
  ce owner-ul încearcă bila și cupa pe imprimantă.
  **3.Ck-1 (placa turnantă; ADR 0284, partea B)** gata pe 26.11, unită în `main` pe 27.11 (`0a1f26c8`), la cuvântul
  owner-ului transmis de sesiunea principală, cu jocul din calibrare: în fila Cărămizi, „Placă turnantă” de 2 × 2 sau 4
  × 4, din două plăci: baza (fața de sus netedă, locașurile dedesubt și în mijloc pivotul, un capăt de știft Technic cu
  fantă) și partea de sus (placa cu știfturi și gaura de știft din mijloc), care se rotește pe pivot; „Fă placa
  turnantă” le pune pe amândouă în listă. Gaura e cea din calibrare, iar baza are „Jocul pivotului” (−0,1 … 0,2 mm): cât
  de greu se rotește și cât de bine stă pe pivot rămân de verificat la tipărire. Easy 3Draw 18.43.0 (următoarea,
  18.44.0); 3.Ck-2 (balamaua) urmează. **Un joc de mișcare vine dintr-o pereche care se potrivește deja pe imprimantă
  (calibrarea), cu un câmp pentru diferență; o piesă cu un capăt de știft Technic intră în probele care numără găurile
  de știft (`trenulet.prinderi.spec.ts`).**
  **3.Ck-2 (balamaua; ADR 0284, partea B)** gata pe 26.11, unită în `main` pe 27.11 (`439d0395`), după 3.Ck-1, tot cu
  jocul din calibrare:
  în fila Cărămizi, „Balama” de 1 sau 2 știfturi lățime și 1–4 lungime, din două jumătăți tipărite culcate: una cu
  bolțul (o bară de 3,2 între obraji), alta cu câte o clemă din calibrarea barei pe fiecare știft, care se prinde pe bolț
  și se pliază de la 110° în jos până la 130° în sus; puse cap la cap, știfturile rămân pe grila de 8 mm. Clema are
  „Jocul clemei” (−0,1 … 0,2 mm); cât de ușor intră și cât de greu se rotește rămân de verificat la tipărire. „Fă
  balamaua” pune amândouă jumătățile în listă. Easy 3Draw 18.44.0 (următoarea, 18.45.0). Cu ea, ADR 0284 are toate
  feliile făcute. **Prefixul id-urilor unui editor nou se caută întâi în `atelier.ts` (`at-bl-` era al brăduțului LEGO;
  balamaua are `at-bm-`); o piesă nouă care seamănă cu una veche mută ancorele otrăvurilor vechi: verificarea ancorelor
  se rulează după fiecare piesă. Proba în engleză din `trenulet.spec.ts` e în trei, pe ecrane (întreagă trecuse de 30 s
  în CI): o piesă nouă își pune pasul în a doua, cea a galeriilor.**
  **Elicele după audit (ADR 0340, feliile 3.Cm-1…3.Cm-7; acceptat pe 27.11 cu recomandările auditului, 1a–4a, la
  cuvântul owner-ului transmis de sesiunea principală: „zi-le sesiunilor sa continue cu recomandarile, acolo unde inca
  asteapta”)**, pe ramura liniei atelierului; 3.Cm-1 și 3.Cm-2, unite în `main` pe 27.11 (`6d8abb70`). **3.Cm-1** gata pe 27.11: listele de otrăvuri ale elicelor (`3.Tq`, `3.Tr`,
  `3.Ts`, `3.Tt` și cele în engleză, 472), rulate toate din nou pe codul de azi, cu `E2E_BUILD = False`. **3.Cm-2
  (tipărirea spusă cinstit)** gata pe 27.11: proba pe plasă a arătat că consola de la vârf din audit (0,2 / tan β) e doar
  o medie: pe paleta curbată, treapta dintre straturi crește spre muchia de sus (elicea implicită: 1,53 mm, nu 0,90), iar
  un vârf jos, de un strat, nu iese peste nimic. Motorul măsoară treapta pe secțiuni și primul strat pe plasă
  (`treaptaPalete`, `ariaFeliei`, `tiparPalete`; câmpul `tipar` al elicei, al elicei de barcă și al rotorului); atelierul o
  spune în panoul piesei, sub „Se prinde cu”, pe praguri (fără suport până la 0,5 mm; cu suport sub vârfuri când și treapta, și
  consola trec de 1 mm; altfel, aspru pe alocuri), cu marginea de aderență (brim) sub 10 % din disc. Piesele, la octet
  (amprenta a 742 de plase). Easy 3Draw 18.45.0. **3.Cm-3 (ventilatorul ca trusă)** gata pe 27.11: `ventilatorTrusa` (grinda
  de 2k + 1 găuri sub carcasă, prinsă de două urechi opuse, o jumătate de bucșă, rotorul în tub, axul cel mai scurt); la
  carcasă, rândul grinzii în „Se prinde cu”; bifa „Și trusa” la „Fă ventilatorul”; unită în `main` pe 27.11 (`f9b2bbc8`).
  Easy 3Draw 18.46.0. **3.Cm-4 (claritatea
  editorului)** gata pe 27.11: fraza sensului sub „Dreapta / Stânga” la toate trei; fiecare câmp numeric al elicelor trece
  prin `campElice` (marginea și textul ei, în piesă și în cote); în editor, o valoare din afara plajei intră ca margine, cu
  mesajul sub câmpuri (`#at-plaja`); „Repede” la elice (Ø40–Ø96). Easy 3Draw 18.47.0. **3.Cm-5 (grosimea paletelor)** gata pe
  27.11: peste Ø80, paleta elicei și a rotorului se îngroașă cu k = Ø / 80 (`GROS_PRAG`, `grosK`; elicea Ø200: 3 și 2 mm);
  până la Ø80, la octet (amprenta, în `trenulet.grosime.test.ts`). Easy 3Draw 18.48.0. **3.Cm-6 (curățenia motorului, la octet)**
  gata pe 27.11: o singură funcție a secțiunilor paletei (`sectiunePaleta`), `laturiCerc` unit cu `laturiFine`; butucul roților,
  separat (altă regulă a găurii). Easy 3Draw 18.49.0. **3.Cm-7 (duza Kort)** gata pe 27.11: a doua piesă a elicei de barcă
  (`piesa: "duza"`): interiorul drept, gura rotunjită spre barcă, tipăribilă fără suport, urechile pe grila axului, montajul
  ca la ventilator; „Fă elicea cu duza”. Cu ea, ADR 0340 are toate feliile. Easy 3Draw 18.50.0 (următoarea, 18.51.0). **O probă e2e care cere textul tipăririi îi ia
  cifrele din motor pentru starea exactă a editorului din probă. Un paragraf umplut după construire nu stă în editor deasupra
  unor butoane (apare după 90 ms și le mută: un clic se pierde sub încărcare).** La owner: verdictul a / b / c (fișa etapei 3).
  **3.Cn (ventilatorul în „Modelul”; ADR 0341, aleasă de linie pe 28.11, cu recomandările aplicate)** gata pe 28.11, unită în `main` pe 28.11 (`e1b2d6e6`): a cincea
  construcție gata, „Ventilator” (`constructieGata("ventilator")`: grinda de 2k + 1, știfturile în prima și în ultima gaură,
  carcasa pe ele, axul prin mijloc, bucșa și rotorul pe ax, la cotele trusei), și „Fă-l în model” în editorul ventilatorului, cu
  toate valorile lui. Nicio piesă schimbată. Easy 3Draw 18.51.0. **Un șablon care pune o piesă pe
  prinderea alteia o caută după geometria plasei (`corp.ax`, prinderile), nu după originea locală.**
  **3.Co (lanțul șenilei tipărit dintr-o bucată; ADR 0286, din intervalul pluginului, cu recomandările aplicate)** gata pe
  29.11, pe ramura liniei atelierului, unită în `main` pe 29.11 (`73df8ba5`), la „ok, continua cu felia urmatoare din
  nota liniei” al owner-ului: în editorul
  șenilei, „Piesa: Lanțul” (2–40 de zale, jocul încheieturilor 0,2–0,6 mm, implicit 10 și 0,4): zalele tipărite legate, la
  pasul 12 − joc, cu inelul clemei lărgit și centrat cu jocul (sub tragere, pasul rămâne 12) și aripa scurtată cu jocul;
  ultima zală e zala separată, a cărei clemă din calibrare închide șenila pe bolțul primei; „Zalele: În lanț” la „Fă
  șenila” pune bucățile cât încap pe latura mai lungă a patului, cât mai egale (`senilaLant`; implicit, tot una câte una).
  Zala separată, la octet. Easy 3Draw 18.52.0 (următoarea, 18.53.0). **O piesă din corpuri repetate se probează pe fiecare
  corp scos din plasă (după numărul de triunghiuri), cu proba că niciunul nu e gol.**
  **3.Cp (întinzătorul șenilei, placa de întindere; ADR 0287, din intervalul pluginului, cu recomandările aplicate)** gata pe
  29.11, pe ramura liniei atelierului, la același cuvânt al owner-ului, repetat după 3.Co, unită în `main` pe 29.11
  (`bf9cc268`): în editorul șenilei, „Piesa: Placa
  de întindere”, o grindă groasă scurtă cu două găuri de știft pe grilă și gaura axului mutată cât lipsește grilei ca șenila
  să stea întinsă (0–7,05 mm pe toată plaja editorului), cu „Strângerea (mm)” (−1 … +1); se face din montajul editorului
  (`senilaIntindere`), iar textul montajului spune unde se prinde și unde ține axul; „Întinderea: Cu plăcile” la „Fă
  șenila” pune încă două plăci (implicit, Fără). Zala, lanțul și pinionul, neschimbate. Easy 3Draw 18.53.0 (următoarea,
  18.54.0). **O piesă care se face din montajul editorului se reface și când se schimbă câmpurile „doar ale editorului”.**
  **3.Cq (știfturile LEGO pe forma din cvs2; ADR 0288, din intervalul pluginului, cu recomandările aplicate)** gata pe
  29.11, pe ramura liniei atelierului, la același cuvânt al owner-ului, repetat după 3.Cp, unită în `main` pe 30.11
  (`93f18ad4`): la „Din cvs2”, „Știfturi: Pe grilă” pune știfturi pe fața de sus a formei trimise din desen, din 8 în 8
  mm, doar unde încap întregi, cu 0,8 mm de material în jur (și față de găuri), cu grila centrată pe formă (cea mai bună
  dintre cele patru așezări) sau ca în foaia cvs2 (la 4 + 8k mm), câte o prindere pe știft; editorul spune câte încap,
  iar când nu încape niciunul, cât loc cere un știft. Implicit „Fără”: forma de azi, aceleași triunghiuri. Easy 3Draw
  18.54.0 (următoarea, 18.55.0). **Un câmp nou, opțional, al unei piese se scoate în `defCurenta` când are valoarea
  implicită, ca o listă salvată să se adune ca înainte.**
  **3.Cr (semnul din bara lui Easy 3Draw; ADR 0231, alegerea 2a)** gata pe 30.11, pe ramura liniei atelierului, la
  „continua” al owner-ului, unită în `main` pe 30.11 (`5e3ba6a0`): în bara de sus a planificatorului, semnul e cărămida
  din `pictograma.svg` (cea din bibliotecă, din meniu și de pe filă), în locul șinei de lemn din v18. Easy 3Draw 18.55.0
  (următoarea, 18.56.0). **Semnul din bară e o copie a desenului din `pictograma.svg`** (pagina de sine stătătoare n-are
  fișierele pachetului): **o schimbare a semnului se face în amândouă, iar `test/unit/trenulet.semn.test.ts` le cere la
  fel.**
  **Cotele pe desen: modelul și proba G-code-ului (ADR 0330, felia 10.4↑a-1, adusă din etapa 10)** gata pe 24.11, în
  sesiunea cloud a liniei (ramura `wip/10.4-cote`), unită în `main` pe 24.11 (`f25249cf`), fără interfață încă. ADR
  0330, acceptat de owner cu 1a–6a și cu nota lui: toate setările cotelor stau într-o fereastră nouă, „Setări”, nu în
  Proiectare. **O cotă stă pe foaie, lângă ghidaje (`foaie.cote`), fără schemă nouă: documentul rămâne v27.** Modelul
  pur e `src/model/cote.ts` (punctul ancorelor citit din lume: vârf, mijloc, centru, cadran, cutie; dezlegarea când
  forma lipsește sau are alte noduri; valoarea fiecărui fel); judecata ușii vine la cerere (`judecataCote.ts`, ca a
  plăcuțelor: pornirea o aduce doar pentru un document cu cote); comanda jurnalului e `inlocuieste-cote`. **Cotele nu
  ajung niciodată în program:** regula de import `cam-fara-cote` (cu capcana ei) și proba
  `test/unit/cote.neatinse.test.ts` (pe tot corpusul CAM și pe placa 11, cu nouă cote de fiecare fel pe fiecare foaie:
  exportul, traseul, verificarea vectorilor și raportul foilor ies identic ca fără cote). Felia: pornirea +0,1 kB,
  totalul +1,5 kB.
  **Unealta Cote pe pânză (ADR 0330 §3, §5, §6, felia 10.4↑a-2)** gata pe 24.11, unită în `main` pe 24.11
  (`f3283b33`): butonul Cote stă în extensia barei, după Convertește (printre unelte, bara de sus cu Transformarea
  ieșea din 1280 px cu fontul lat); cotele se pun cu lipirea pe punctele formelor, prin acțiunea `foaie.cote`;
  „Duplică foaia” copiază și cotele. Bucata cotelor vine la cerere (totalul +9,5 kB, pornirea +0,1).
  **Fereastra Setări, cu secțiunea Cotele (ADR 0330 §6, felia 10.4↑a-3)** gata pe 24.11, unită în `main` pe 24.11
  (`08e2e50d`): `src/app/Setari.tsx`, la cerere, deschisă din meniul contului (rândul „Setări…”, după „Aspectul…”), din
  paletă (`vedere.setari`), cu Ctrl+, și din ⚙ al uneltei Cote. **O secțiune nouă de setări se adaugă în
  `SECTIUNI_SETARI`.** Rândul nou din meniul contului e numărat și în `cont.spec.ts`, `tutorial.spec.ts` și
  `tichete.emulator.spec.ts`. Id-urile feliilor primesc după cratimă doar cifre (`RE_ID` din `scripts/documentatie.ts`):
  „a-3”, nu „a-3a”. Urmează 10.4↑a-4 (panoul cotei, lista, „Arată cotele”), la cuvântul owner-ului. Felia: pornirea
  +0,2 kB, totalul +6,9 kB.
  **Panoul cotei, lista și „Arată cotele” (ADR 0330 §5, felia 10.4↑a-4); raza, diametrul, unghiul și inch în fracții
  (§4, §6, felia 10.4↑b)** gata pe 24.11, unite în `main` pe 24.11 (`1eea83dd`), la „continuă cu 10.4↑a-4” și
  „10.4↑b” ale owner-ului, spuse în sesiunea liniei. **a-4:** unealta Cote publică cota aleasă și rândurile foii
  active într-un depozit mic, fără model (`src/ui/coteVedere.ts`); panoul cotei (`src/app/PanouCota.tsx`: felul,
  valoarea exactă cu Copiază, legătura cu Dezleagă, textul cu `<>`, distanța liniei, Șterge); lista „Cote (N)” sub
  piesele foii active (`src/ui/ListaCote.tsx`, la cerere), cu ochiul care le ascunde de pe pânză
  (`cncvs2.cote-ascunse`); „Arată cotele” (`vedere.cote`); cu „Toate foile pe pânză”, cotele foilor vecine se văd
  estompate (sau ascunse, din Setări). **b:** Rază, Diametru și Unghi în bara uneltei, și în Automată (cercul dă
  diametrul, arcul raza, două laturi unghiul); desenul pur e `src/model/desenCota.ts`; inch în fracții, unghiul în
  grade zecimale sau în grade-minute-secunde, prefixele razei și diametrului; în Setări › Cotele, grupul „Raza,
  diametrul, unghiul”. Raza pe o linie, elipsă sau curbă e refuzată, cu motivul. Documentul rămâne v28 (cotele stau
  pe foaie); nimic pe server. Feliile: pornirea +0,3 kB (111,2; cu ușa 116,1, cu Atelierul 116,5 / 120), totalul
  +7,4 kB (880,9 / 900).
  **Cotele în exportul vectorilor (ADR 0330 §6, §7, felia 10.4↑c-1)** gata pe 25.11, unită în `main` pe 25.11
  (`f2f6fc57`), la „vreau sa pornesti si celelalte sub-sesiuni” al owner-ului: în „Exportă vectori”, pe o foaie cu
  cote, bifa **„Cu cotele (N)”** (implicitul ei, numele stratului, culoarea și grosimea: Setări › Cotele ›
  Exportul). Cu ea, cotele intră în DXF, SVG, PDF și EPS, pe stratul lor. Entitățile cotelor sunt pure
  (`src/io/coteExport.ts`): liniile, arcul unghiului exact, săgeata plină ca triunghi umplut (SOLID în DXF), punctul
  ca disc, cifrele ca trăsăturile lui Relief SingleLine. **`src/io` nu importă textul** (regula
  `io-doar-model-geom`): cifrele le așază apelantul (`cifreDinFont`, `src/text/cifreCote.ts`) și le dă entităților.
  Fără cote sau fără bifă, fișierele ies octet cu octet ca înainte. SVG-ul rămâne cât foaia (o cotă din afara ei iese
  din pagină); PDF-ul, EPS-ul și DXF-ul se lărgesc. **Oracolul cotelor e Python**
  (`test/oracles-py/export2d_cote.py`, pas în jobul `oracol-export2d`; corpusul cotelor, tot din
  `scripts/export2d-corpus.ts`): valorile lui sunt scrise din descrierea corpusului și din regulile desenului (ADR
  0330 §4–§6), nu din codul aplicației, deci o cotă nouă în corpus își cere valorile pe hârtie acolo. Documentul
  rămâne v28; nimic pe server. Felia: pornirea +0,1 kB, totalul +3,3 kB (888,1 / 1 000).
  **Cotele ca DIMENSION în DXF și cifrele ca text (ADR 0330 §7, §10, felia 10.4↑c-2)** gata pe 25.11, unită în
  `main` pe 25.11 (`66b6b335`), la „ok, porneste 10.4↑c-2 si 16.A↑b-6” al owner-ului: în Setări › Cotele ›
  Exportul, **Cotele în DXF** (Cote (DIMENSION), implicit, sau Linii și cifre) și **Cifrele** (Trăsături, implicit,
  sau Text). În DXF, fiecare cotă e o entitate DIMENSION (felul, punctele de definiție, măsura, textul scris, stilul
  `CNCVS2`), cu desenul ei într-un bloc anonim `*Dn`; cifrele ca text sunt MTEXT în DXF, `<text>` în SVG și
  Helvetica în PDF și EPS, fără font în fișier. Textul cotei e cifra noastră, scrisă în cotă (alegerea owner-ului,
  cu recomandarea aplicată). Cu „Linii și cifre” și „Trăsături”, fișierele ies octet cu octet ca în c-1. Oracolul
  Python are corpusul al doilea (toate felurile) și unul ASCII. Felia: pornirea +0, totalul +3,0 kB.
  **Cotele în lanț și de la o linie de bază, „Cotează selecția” (ADR 0330 §4, felia 10.4↑d-1)** gata pe 26.11, unită
  în `main` pe 26.11 (`57888ad8`), la „ok, porneste 10.4↑d si 18.1↑d” al owner-ului (felia d s-a împărțit în d-1,
  d-2 și d-3): în bara uneltei Cote, după Aliniată, felurile **Lanț** și **Linie de bază**; prima cotă se pune din
  două puncte, apoi fiecare clic pune cota următoare (un pas de anulare fiecare), iar Esc încheie seria; cu o cotă
  liniară aleasă, felul pornește seria din ea. Seria e pură (`src/model/serieCote.ts`): lanțul pleacă din al doilea
  capăt al ultimei cote, linia de bază din primul capăt al primei, cu liniile la un pas de două înălțimi de cifră; o
  cotă care ar măsura zero nu se pune. **„Cotează selecția”** (`src/model/coteSelectie.ts`, pură), în meniul de clic
  dreapta, după Șterge: lățimea și înălțimea cutiei fiecărei piese alese, legate de colțurile elementelor de la
  margini, într-un singur pas de anulare. Documentul rămâne v29 (cotele stau pe foaie); nimic pe server. **Bara de
  sus și extensia ei nu mai au loc la 1280 px cu fontul lat: un buton nou al cotelor își caută locul în meniul de
  clic dreapta sau în panou.** Felia: pornirea +0, totalul +1,3 kB.
  **„Fă desen din cotă” (ADR 0330 §8, felia 10.4↑d-2)** gata pe 26.11, unită în `main` pe 26.11 (`67dfb777`): în panoul cotei
  alese, butonul **Fă desen din cotă** face din desenul ei (liniile, capetele, cifrele ca trăsăturile lui Relief
  SingleLine) o piesă nouă, **fără operații**, exact unde era cota, aleasă, cu secțiunea Tăierea în panou; cu bifa
  **Șterge cota**, cota pleacă în același pas de anulare. Desenul ca forme e pur (`geometrieCota`,
  `src/io/coteExport.ts`, lângă `entitatiCote`, neatinsă); acțiunea e `foaie.desen-din-cota` (`laCerere`). Proba
  programului: cota și desenul fără rol nu se taie (aceiași octeți), desenul cu un rol pe linie taie linia cotei.
  **O acțiune nouă a registrului intră și în listele din `actiuni.calcul.test.ts` și `actiuni.calcul.paritate.test.ts`**
  (rapidul a căzut acolo). Felia: pornirea +0,1 kB, totalul +2,1 kB.
  **Cotele în raportul foilor (ADR 0330 §7, felia 10.4↑d-3)** gata pe 26.11, unită în `main` odată cu ea: bifa **„Cu cotele
  (N)”** în raportul foilor, doar când o foaie are cote, cu implicitul din **Setări › Cotele › Raportul foilor** (al
  optulea grup, oprit). Bifată, desenul fiecărei foi cu cote (`svgFoaieRaport`, `src/io/raportCote.ts`, pur, la
  cerere) le arată cu culoarea și cifrele exportului, mărite cât să se citească (cifrele cel puțin a 60-a parte din
  latura mare a foii), pe tot rândul, cu pagina lărgită cât ies din foaie (`scrieSvg` primește pagina, opțional);
  oprită, desenul de dinainte, octet cu octet. `raportFoi` și CSV-ul, neschimbate. Întrebarea 10 (cotele mărite sau
  la mărimea adevărată), la owner, cu recomandarea aplicată. Cu ea, felia 10.4↑d e încheiată; din ADR 0330 rămân doar
  cele „mai târziu”. Felia: pornirea +0, totalul +3,0 kB.
  **Toleranțele, lungimile și Măsoară între foi (ADR 0330, cele „mai târziu”, feliile 10.4↑e-1, e-2 și f)** gata pe
  26.11, unite în `main` pe 27.11 (`602e5649`), la cuvântul owner-ului, cu răspunsurile 11a, 12a, 13a, 15a aplicate:
  **e-1**, toleranțele (±, +/−, limitele) pe orice cotă cu valoare, în panoul cotei, ieșite cu cifrele cotei în export
  și în raport; **e-2**, felul nou de cotă `lungime`, din meniul de clic dreapta pe forma de sub cursor („Cotează
  lungimea laturii”, „Cotează lungimea conturului”): o etichetă cu săgeată, cu simbolul arcului pe o latură curbă și
  „L ” pe contur; lungimea vine din conturul formei (linia și arcul exact, cubica pe curbă; `src/model/coteLungime.ts`),
  iar dezlegată rămâne la ultima lungime văzută; în DXF, și cu DIMENSION, iese ca linii și cifre; **f**, cu „Toate
  foile pe pânză”, unealta Măsoară se lipește și de foile vecine (punctele foii, ale formelor, conturul), doar măsurat:
  cipul spune distanța, Δx, Δy și „Între foi: doar măsura, nu se păstrează”. **O cotă nu leagă două foi** (13a: rămâne pe foaia ei).
  Cotele stau tot pe foaie; documentul rămâne v30; nimic pe server; „cotele nu ajung niciodată în program”, neatins
  (`cote.neatinse.test.ts`). Feliile: pornirea +0, totalul +2,7 kB.
  **Setările cotelor în cont (ADR 0330, întrebarea 14a, felia 10.4↑g)** gata pe 26.11, unită în `main` pe 27.11
  (`1d02dc1e`): callable-ul `preferinte` (`functions/src/preferinte/actiuni.ts`, contractul în `shared/preferinte.ts`):
  citirea cu contul deschis, scrierea cu capabilitatea `cloud` și cu versiunea văzută (altfel ciocnire, cu ce e în
  cont); documentul `conturi/{uid}/preferinte/cote`, **fără nicio regulă: închis clientului**; fără `cloud`, setările
  din cont vin, dar o schimbare rămâne în browser. Trecerea (`src/app/preferinteSincronizare.ts`, pură în
  `src/model/preferinteSincron.ts`) stă în bucata ei, adusă la cerere (la deschiderea Setărilor, la unealta Cote, la
  2 s după o schimbare, la revenirea rețelei; niciodată la pornire), cu cererile prin bucata contului; o ciocnire pe
  același câmp oprește scrierea, cu banda „Păstrează-le pe ale mele” / „Ia-le pe cele din cont”. Numele e generic
  (acum doar cheia `cote`): **o setare nouă a aplicației care se ține în cont intră aici, ca altă cheie, nu într-un
  callable nou.** Pe test și pe live, serverul se publică înaintea site-ului. Cu g, cele „mai târziu” din ADR 0330
  sunt toate făcute. Felia: pornirea +0, totalul +2,9 kB, contul 30,3 / 32.
  **Cotele au pe pânză mărimea fixă pe ecran (ADR 0330, „Cererile owner-ului din 29.11.2026”, felia 10.4↑h)** gata pe
  29.11, în sesiunea principală (linia cotelor n-are sesiune), pe `wip/10.4-cote-h`, unită în `main` pe 29.11
  (`2c68c21b`), la cererea owner-ului („numarul nu
  scaleaza cu desenul”, cu o foaie de 3,5 m pe care cifra abia se vedea): cifra are pe pânză înălțimea din **Setări ›
  Cotele › Înălțimea pe ecran** (8–32 px, implicit 12) la orice zoom de la pragul aplicației (`PRAG_ZOOM_COTE`, 6 %) în
  sus; sub el, cotele se micșorează odată cu desenul. Săgețile, golul, depășirea, linia pusă de aplicație („Cotează
  selecția”, „Păstrează” din Măsoară), eticheta unei lungimi și pasul liniilor de bază o urmează, în proporția din
  setări (`stilPeEcran`, `distantaPeEcran`, `src/app/setariCote.ts`, pure). Înălțimea în mm e acum „pe hârtie”:
  exportul, raportul foilor, „Fă desen din cotă”. **Zoomul în procente are o singură definiție, `src/ui/zoom.ts`.**
  **În `Cote.tsx`, `stil` e stilul pânzei, iar `stilHartie` cel în mm: ce intră în document sau într-un fișier ia
  `stilHartie`; o probă e2e care citește mărimi ale unei cote de pe pânză le socotește din scara vederii, nu în mm.**
  Documentul și serverul, neatinse. Urmează, din aceleași cereri: 10.4↑i (ochiul cotelor pe rândul foii), 10.4↑j
  (previzualizarea vie la scalare, cu cotele; comutator în Setări, pornit), 10.4↑k (unghiurile în Măsoară), 10.4↑l
  (pragul de zoom reglat din `/admin`) și, la riglă, mărimea foii scrisă la capăt (6.W↑). Felia: pornirea +0, totalul
  +0,3 kB (974,1 / 1 200).
  **Ochiul cotelor, pe rândul foii (ADR 0330, „Implementarea (10.4↑i)”, felia 10.4↑i)** gata pe 29.11, pe
  `wip/10.4-cote-i`, unită în `main` pe 29.11 (`d37f5223`): ochiul care ascunde cotele unei foi stă pe rândul ei din listă, înaintea lui ⋯, pentru orice foaie
  cu cote, și una care nu e activă; rândul „Cote (N)” rămâne fără ochi. **O probă e2e ia ochiul de pe rândul foii**
  (`.lista-vectori [data-foaie] .foaie-cap [data-testid="lista-cote-ochi"]`), nu din `lista-cote`. Felia: pornirea +0.
  **Previzualizarea vie la scalare și rotire, cu cotele (ADR 0330, „Implementarea (10.4↑j)”, felia 10.4↑j)** gata pe
  29.11, pe `wip/10.4-cote-j`, unită în `main` pe 29.11 (`4addaab6`): cât se trage de un mâner al uneltei Transformare, formele alese se desenează cum ar ieși,
  iar cotele foii se citesc din documentul provizoriu al gestului (`documentTransformat`, `src/model/transformare.ts`,
  pură, peste `transforma`); la eliberare intră în document, la Escape nu rămâne nimic. Comutatorul: **Setări › Pânza**
  (secțiune nouă; `src/app/setariPanza.ts`, `cncvs2.panza`), pornit implicit. **O setare nouă a pânzei intră în
  `setariPanza.ts` și în secțiunea Pânza. O probă e2e care alege o formă cu altă formă aleasă nu dă clic sub cea aleasă:
  acolo stă bara plutitoare a selecției, cu butonul de ștergere** (proba feliei a șters așa un cerc).
  **Unghiurile în Măsoară (ADR 0330, „Implementarea (10.4↑k)”, felia 10.4↑k)** gata pe 29.11, pe `wip/10.4-cote-k`, unită în `main` pe 29.11 (`159d24fe`): cu
  cursorul pe un colț (două laturi drepte), Măsoară arată unghiul lui fără niciun clic, iar Enter îl păstrează ca o cotă a
  unghiului; cu amândouă punctele măsurii apăsate pe laturi drepte, măsura spune și unghiul dintre ele, de partea în care
  s-a dat clic, cu „Păstrează unghiul” (la paralele, distanța dintre ele). Partea pură e `src/model/masuraUnghi.ts`. **Un
  clic pe o latură, în Măsoară, ține și latura: o probă e2e care măsoară două puncte de pe laturi diferite vede în cip și
  „Între laturi: …”.**
  **Un cip plutitor al pânzei care are butoane se ține în zona ei liberă (`useInZona`, `src/app/inZona.ts`): pânza se
  întinde pe sub panouri, iar proba lui se face și cu fontul lat** (completul unirii a căzut așa: „Păstrează unghiul”,
  acoperit de panoul din dreapta pe Linux).
  **Pragul de zoom al cotelor, hotărât de owner din `/admin` (ADR 0330, „Implementarea (10.4↑l)”, felia 10.4↑l)** gata pe
  29.11, pe `wip/10.4-cote-l`, unită în `main` pe 29.11 (`f5c74714`): în fila Setări a adminului, secțiunea **Aplicația**, cu „Pragul de zoom al cotelor (%)”
  (1–100, implicit 6) și istoricul lui. Documentul `setari/aplicatie` îl scrie doar owner-ul, prin callable-ul
  `preferinte` (acțiunea `aplicatie`, pe versiunea văzută, cu auditul `setari.aplicatie`); regula îi dă doar lui citirea.
  Editorul îl primește cu citirea setărilor din cont (`aplicatie`, în răspunsul lui `citeste`) și îl ține în browser
  (`cncvs2.cote.prag-zoom`, `src/app/pragZoomCote.ts`); nimic nou la pornire. **O setare nouă a aplicației hotărâtă de
  owner intră în `shared/setariAplicatie.ts`, ca alt câmp al aceluiași document, cu rândul ei în formularul „Aplicația”
  (`src/admin/setari/SetariAplicatiei.tsx`) și în istoric (`schimbariAplicatie`).** **Pe test și pe live, serverul se
  publică înaintea site-ului** (funcția `preferinte`, regulile). Documentul proiectului, neatins.
  **Cotele pleacă odată cu vectorul șters (ADR 0330, „Cererea owner-ului din 30.11.2026”, felia 10.4↑m)** gata pe 30.11,
  în sesiunea principală, pe `wip/10.4-cote-m`, unită în `main` pe 30.11 (`fdfa9156`), la cererea owner-ului („Cand
  sterg un vector cu cote atasate cotele raman pe foaie, ar trebui sa se stearga si ele.”): „Șterge” scoate, în același
  pas de anulare, și cotele care au un capăt pe o formă ștearsă (și cota dintre ea și altă formă). O formă înlocuită
  (boolean, tăiere, reparație) își lasă cotele dezlegate, ca înainte. Comanda cotelor e `comandaCoteSterse`
  (`src/ui/actiuniDocument.ts`), în lotul ștergerii. **O probă e2e care vrea o cotă dezlegată o face mutând forma pe o
  foaie nouă** (`cote.lungime.spec.ts`), nu ștergând-o. Documentul și serverul, neatinse.
  **Raza din Automată, care rămâne la rotirea cercului (ADR 0330, „Cererea owner-ului din 05.12.2026”, felia 10.4↑n)**
  gata pe 05.12, în sesiunea cloud a liniei cotelor, repornită pentru ea (ramura `wip/10.4-cote-n`), unită în `main` pe
  05.12 (`a92b873c`), la cererea owner-ului („am trasat o raza, dar, daca rotesc cercul ea nu se pastreaza”): cota din
  captura lui era orizontală (Automată alegea felul după locul liniei, iar cadranul urmează axele elementului, deci la
  rotire arăta r · cos 30°). Acum, în Automată, centrul unui cerc sau arc și un punct **legat** de pe el (cadran, vârf,
  mijloc), în orice ordine, dau o rază, cu centrul întâi (`centrulRazei`, `src/model/cote.ts`); un capăt liber, pus pe
  contur cu Ctrl, dă felul de până acum, cât setarea „legate” e pornită. Cadranele rămân pe axele elementului; cotele
  deja puse, neschimbate. Documentul rămâne v39. **10.4↑n-2** (unită pe 05.12, `b9f0fc15`): Shift dă „aliniată oricum”
  și între centru și cerc; manualul spune punctul numit.
  **10.4↑o (auditul cotelor, ADR 0331 propus) și 10.4↑o-2, 10.4↑o-3** gata pe 09.12, în sesiunea liniei cotelor
  (repornită, `wip/10.4-cote-o`), unite în `main` pe 09.12 (`2215d42c`, `93a24d1a`, PR-urile `#173`, `#174`), la cererea
  owner-ului („la cote chiar vreau sa dezvoltam mai departe sistemul, vreau sa fie chiar mai util si mai user
  friendly”). Auditul în aplicație (`docs/linii/audit-cote.md`, zece constatări, cu capturi) și schița
  (<https://claude.ai/artifact/4QsQefctsP53xjBKTNTttc>). Reparate fără decizie: bara selecției, ascunsă în unealta Cote
  (un clic de cotă sub ea apăsa „Duplică”); cipurile lui Măsoară, deasupra sfatului (al unghiului doar de citit,
  `pointer-events: none`); panoul cotei, cu etichetele întregi și nimic ieșit din el pe niciun fel de cotă, în ambele
  limbi, cu fontul lat și în Atelier (o-2, după recenzia 48266461435); proba panoului citește felul cotelor (o-3, după
  recenzia 48286254643). ADR 0331: cota conducătoare, distanțele vii, ordinea cotelor, cotele de poziție și „Cotează
  găurile” (**v44**), aria și perimetrul în Măsoară, numele felului în bară; cinci întrebări la owner (recomandat
  1a–5a). Otrăvurile `10.4o` 12 / 12. Documentul rămâne v42; nimic pe server.
  **10.4↑p, 10.4↑q, 10.4↑r, 10.4↑s, 10.4↑s-2** gata pe 09.12, pe aceeași linie, unite în `main` pe 09.12 și 10.12
  (`8ec5e8ab`, `5fd4706e`, `f2885d7d`, `3b98a141`; PR-urile `#175`–`#178`). **ADR 0331 acceptat cu 1a–5a** („mergem cu
  recomandarile”, spus de owner în sesiunea liniei). **p:** mărunțișurile constatării 10 (linia cotei trasă la 1 mm, cu
  Alt liberă; Shift + clic pe cadranul unui cerc dă diametrul; sfatul laturii după un vârf). **q:** la cererea
  owner-ului („submeniul cotelor ar trebui sa se deschida langa butonul cotelor”), felurile cotelor se deschid lângă
  butonul Cote, în extensia barei, nu pe rândul de sus. **r (§1):** cota conducătoare: în unealta Cote, dublul clic pe o
  cotă (sau „Schimbă valoarea…” din panou) deschide câmpul peste cifră; valoarea scrisă mută sau întinde forma, într-un
  pas de anulare (calculul pur în `src/model/coteConducere.ts`; refuzurile cu motiv: unghiul, lungimea, cota liberă sau
  dezlegată, aliniata oblică, cercul care nu e singur). **s, s-2 (§2):** distanțele vii: cât se trage selecția, cât se
  trage de un mâner al Transformării și cât se desenează o formă nouă, cel mult patru linii punctate cu cifra lor, până
  la marginea foii și până la formele vecine (pragul în Setări › Cotele › Măsurarea, implicit 50 px; pornite implicit,
  3a); calculul pur în `src/model/distanteVii.ts` și `src/app/distanteViiCalcul.ts`, desenul la cerere. Otrăvurile
  `10.4r` 13 / 13, `10.4s` 11 / 11. Documentul rămâne v42; nimic pe server; programul, neatins. **Urmează pe linie:** §3
  (ordinea cotelor), §5 (aria și perimetrul în Măsoară), §6 (numele felului în bară), apoi §4 (cotele de poziție și
  „Cotează găurile”, cu v44). Recenziile lor, după ridicarea limitei API.
  **10.4↑t, u, v, w, x** gata pe 10.12, pe aceeași linie, unite în `main` pe 10.12 (`b684c677`, `8c03ecf5`, `512ed365`,
  `fb531f3a`, `3150dc96`; PR-urile `#179`–`#183`), fiecare pe porțile liniei. **t, u, v (§3, ordinea cotelor):**
  „Cotează selecția” sare cotele care există deja (același fel, aceleași capete, în orice ordine; fără nimic nou,
  „Piesele alese au deja cotele lor.”); cu Shift + clic se aleg mai multe cote, iar în panou „Aliniază” le pune pe linia
  primei și „Depărtează” le așază la un pas una de alta, spre afară (butoanele în panou, nu în meniul de clic dreapta:
  abaterea, scrisă în ADR); cifrele care s-ar suprapune se mută de-a lungul liniei lor, pe pânză și în export (5a), cu
  corpusul exportului 2D octet cu octet ca înainte. **w (§6):** sfatul uneltei Cote începe cu numele felului
  („Orizontală: alege primul punct”). **x (§5):** în Măsoară, un clic liber într-o formă închisă arată aria (fără
  găuri), perimetrul (cu găuri) și cutia, cu „Copiază”; cea mai mică piesă care cuprinde punctul; cu Alt, clicul rămâne
  primul punct al unei măsuri. Otrăvurile `10.4t` 7 / 7, `10.4u` 11 / 11, `10.4v` 9 / 9, `10.4w` 3 / 3, `10.4x` 9 / 9.
  Documentul rămâne v42; nimic pe server. **Din ADR 0331 rămâne §4** (cotele de poziție și „Cotează găurile”): partea
  pură e pe `wip/10.4-cote-y` (zero-ul ales e al doilea punct al cotei, `puncte: [punct, zero?]`; fără el, originea
  foii); schema (v44) se scrie după ce v43 al frezelor intră în `main`.
  **Cotele de atelier (ADR 0332, acceptat cu 1a–5a: „mergem cu recomandarile tale”, 12.12; feliile 10.4↑z…z-5)** gata pe
  12.12, unite în `main` pe 12.12 (`9c982d2d`, PR-urile `#185`, `#188`, `#191`, `#194`, `#196`), toate ca vedere, fără
  schemă: **z**, notele operațiilor pe pânză (felul tăieturii și adâncimea, deasupra fiecărei piese cu operații);
  **z-2**, găurile numărate („4× Ø8 prin”, lângă cel mai de sus, cu o săgeată); **z-3**, distanța dintre două forme în
  Măsoară (Shift + clic pe una, apoi pe alta; sub freza profilului exterior, „Sub freza T1 Ø6”); **z-4**, „alege cota
  nouă după punere”; **z-5**, notele și găurile în raportul foilor, cu bifa lor. Fiecare cu bifa ei în Setări › Cotele,
  oprită implicit; fără bife, desenul și raportul de dinainte, octet cu octet. Documentul rămâne v42; nimic pe server.
  Recenziile, după ridicarea limitei API.
  **Relieful din imagine, pe planșă (ADR 0310, ADR 0311, felia 18.1↑a, adusă din etapa 18; documentul v28)** gata pe
  24.11, în sesiunea cloud a liniei (ramura `wip/18.1-relief`), unită în `main` pe 24.11 (`c5b79526`). ADR 0310,
  acceptat de owner cu „1a–6a”. Din „Importă…”, o imagine (PNG, JPEG, WebP, GIF, BMP) se face **relief** cu alegerea
  Vectori / Relief din capul ferestrei: sursa (luminanța sau un canal), sensul, înălțimea și baza, lățimea (o celulă =
  un pixel), netezirea. „Importă” pune piesa, cu un element de forma `relief`; pe planșă relieful se vede umbrit, sub
  vectori, iar panoul are secțiunea Relieful. **Nu se taie încă** (degroșarea și finisarea vin în 18.1↑c, cu freza
  bilă în document, în v29, stabilită cu linia frezelor). Nucleul e `src/relief/` (grila, dalele de 256 × 256 în
  Uint16 cu scară pe dală, harta, compunerea; doar + − × ÷ √ min max, deci amprenta Node = browser), calculat în
  workerul reliefului (`src/jobs/lucratorRelief.ts`, `calculRelief.ts`); dalele stau în browser (IndexedDB
  `cncvs2-relief`, după amprentă), iar documentul ține doar amprenta hărții fiecărui strat. Oracolul independent:
  `test/oracles/relief.ts`, cu cazurile pe hârtie în `relief.cazuri.ts`. **`src/relief` importă doar geometria și
  modelul** (regula `relief-doar-model-geom`). **Uneltele vectorilor refuză un element-relief cu motivul lor; cine
  citește conturul unui element ia `chenarElement` pentru relief** (cotele, lipirea). **În codul vederii 3D,
  „relieful” (`ReliefSimulat`, `reliefPentru`) e câmpul simulării, nu modelul de aici.** Felia: pornirea +0,5 kB (cu
  ușa +0,9), totalul +12,7 kB.
  **Modelul reliefului în vederea 3D (ADR 0310 §4, §7, felia 18.1↑b)** gata pe 25.11, unită în `main` pe 25.11
  (`ef883ac1`), la „vreau sa pornesti si celelalte sub-sesiuni” al owner-ului: pe o foaie cu reliefuri, vederea 3D are
  comutatorul **Modelul / Tăiat** și pornește pe model, fără simulare; fiecare relief stă în golul lui din placă, cu
  vârful la fața plăcii. Compusul se face dală cu dală în workerul reliefului (`src/relief/model.ts`, `dalaModel`,
  cererea `model`), redus cu k ca desenul de pe planșă (cel mult 4096 pe latură: un relief de 8192² se desenează la
  k = 4); cheile dalelor și încărcarea sunt în `src/app/modelRelief.ts`: o mutare, o rotire sau o oglindire nu
  încarcă nimic, iar un relief schimbat urcă doar dalele cu altă cheie. „Tăiat” simulează placa abia când e ales.
  **Nu se taie încă** (18.1↑c). Documentul rămâne v28; nimic pe server. Felia: pornirea +0, totalul +3,9 kB
  (884,8 / 1 000); nicio bucată nouă.
  **Finisarea reliefului (ADR 0310 §4–§6, §13, ADR 0312, felia 18.1↑c; documentul v29)** gata pe 25.11, unită în
  `main` pe 25.11 (`f7ca20b6`). **Documentul v29:** operația `tip: 'finisare'`, doar pe elemente `relief` (cu
  `pasLateral` și câmpul `finisare`: `unghi`, `nealiniat`, `margine`, `planZero`), și freza `{ tip: 'bila' }`;
  migrarea v28 → v29 schimbă doar numărul și refuză un v28 care le are deja. **Bila taie deocamdată doar finisarea
  reliefului** (`motivFormaPeOperatie`, `src/model/formaFrezei.ts`): profilul, buzunarul și celelalte o refuză, până
  la felia bilei a liniei frezelor (16.A↑e). CAM-ul e `src/cam/reliefFinisare.ts` (câmpul conservativ, liniile
  aliniate cu celulele sau la un unghi, trecerile pe Z cel mult cât pasul, ultima pe model; peretele rămâne, dacă
  marginea nu e „trece”), cu dalele din browser compuse în workerul CAM; valorile pe hârtie (creasta pe plan,
  ordinea pașilor), în `src/model/finisare.ts`. În Tăierea, rolul „finisarea reliefului”. În fereastra exportului,
  rândul finisării e doar de citit (`src/ui/FisaFinisare.tsx`), la locul lui în ordinea tăierii: automat, întâi,
  înaintea oricărei tăieturi a foii (`ordinePasi`); în „A mea” se mută, iar fără rang rămâne în față; Exportă îi
  scrie rangul. **Un fel nou de operație care nu trebuie dus prin foaie intră în `catFoaia`** (`src/cam/prinFoaie.ts`). **Oracolul 3D e
  independent** (`test/oracles/relief3d.ts`: freza coborâtă exact pe modelul exact, cu bila, plata și V-ul;
  simulatorul crestei și al materialului): o strategie nouă pe relief se judecă acolo, pe invariantele „nicio
  scobitură în model” și „niciodată mai adânc decât pasul pe trecere”. **Lista bibliotecii dată ferestrei exportului
  ține doar frezele rândurilor (fără bile)**, cu o pază a compilatorului (`exportFreze.bila.test.ts`). Nedovedit
  fără mașină: creasta reală, suprafața față de model, timpul. Rândul editabil al finisării rămâne la cuvântul owner-ului. Nimic pe server. Felia: pornirea +0,2 kB, totalul
  +10,8 kB (907,4 / 1 000).
  **Degroșarea reliefului (ADR 0313, felia 18.1↑d-1; documentul v30) și fișa plăcii reliefului (18.1↑d-2)** gata pe
  26.11, unite în `main` pe 26.11 (`3d0d0c15`), la „ok, porneste 10.4↑d si 18.1↑d” al owner-ului. **Documentul
  v30:** operația `tip: 'degrosare'`, doar pe elemente `relief`, cu câmpul `degrosare` (`adaos`, în [0, 10] mm;
  `unghi`; `margine`; `planZero`); migrarea v29 → v30 schimbă doar numărul și refuză un v29 care le are deja.
  **Degroșarea se face doar cu freza plată** (`motivFormaPeOperatie`). CAM-ul e `degrosareRelief`
  (`src/cam/reliefFinisare.ts`): drumul finisării, cu cota din câmpul conservativ dilatat cu discul de rază R + a,
  ridicată cu a (adaosul rămâne în orice direcție, nu doar pe verticală), în trepte pe Z cel mult cât pasul; cu
  peretele păstrat, liniile stau doar pe zona în care freza are voie. **O mutare de tăiere care coboară mai abrupt
  decât lasă avansul de plonjare merge cu avansul de plonjare, și la finisare** (completare în ADR 0312; drumul
  finisării e același, se schimbă doar F-ul acelor mutări). Ordinea automată (`ordinePasi`): degroșările,
  finisările, tăieturile; finisarea pusă de mână înaintea degroșării aceluiași relief dă un avertisment; lucrarea
  refuză un plan zero diferit de al finisării și o degroșare care trece de margine când finisarea păstrează
  peretele. În Tăierea, rolul „Relief 3D” pune amândouă operațiile (nu se salvează ca rol personalizat); în
  fereastra exportului, rândul degroșării e doar de citit, prin fișa finisării (`src/ui/FisaFinisare.tsx`).
  **Oracolul 3D are judecata degroșării** (`judecaDegrosarea`, `coborariRepeziO`, simulatorul de material pe
  operații la rând, în `test/oracles/relief3d.ts`): o strategie nouă de degroșare se judecă acolo. **Fișa plăcii
  18** (`docs/etape/placa-18.md`): generatorul și fișierele de aur în `test/placi/placa-18/` (T1 plata Ø6, T2 bila
  Ø6), cotele prezise în `test/unit/placa18.test.ts`, octeții în `placa18.aur.test.ts`; tăierea ei e a owner-ului.
  Nedovedit fără mașină: lemnul rămas după degroșare, suprafața finisată față de model, timpul. Rândul editabil al
  finisării și al degroșării rămâne la cuvântul owner-ului. Nimic pe server. Felia: pornirea +0,1 kB (măsurat de
  linie), totalul +1,8 kB (912,6 / 1 000).
  **Pasul lateral aliniat, rotunjit în jos (ADR 0314, felia 18.1↑d-3) și rândul editabil al reliefului în fereastra
  exportului (ADR 0315, felia 18.1↑d-4)** gata pe 26.11, unite în `main` pe 27.11 (`709d3e2a`), la cuvântul owner-ului.
  **d-3 (mișcă mașina):** cu liniile la 0° sau 90°, finisarea și degroșarea iau ⌊s / c⌋ celule, cel puțin una
  (`celuleAliniate`, `src/cam/celuleAliniate.ts`), deci creasta nu trece de cea cerută; sub o celulă, una, cu
  avertismentul; o celulă mai lată decât freza se refuză. Pașii care erau deja celule întregi, octet cu octet (placa
  18, neschimbată). **d-4:** fișa finisării și a degroșării are grupurile ferestrei (freza, liniile, adaosul, marginea
  și înălțimea, adâncimea; câmpurile `relief-*`), cu pasul folosit și creasta pe plan; marginea și înălțimea se scriu
  și pe perechea rândului, ca în panou; Exportă scrie doar ce s-a schimbat (`operatieReliefDinDialog`): fără nicio
  schimbare, aceeași operație, octet cu octet; alt diametru sau altă formă fac freza scrisă de mână. Rămân: freza din
  „Frezele mele” pe rândurile reliefului, desenele grupurilor, „Dă-i T{n}”. Documentul rămâne v30; nimic pe server.
  Feliile: pornirea +0, totalul +3,3 kB.
  **Freza din „Frezele mele” pe rândurile reliefului, desenele grupurilor, „Dă-i T{n}” (ADR 0316–0318, feliile
  18.1↑d-5…d-7) și finisarea cu toroidala (ADR 0319, felia 18.1↑e)** gata pe 27.11, unite în `main` pe 27.11
  (`9ce32063`). Rândul reliefului are garda lui, `formaPeRandRelief` (plata, V-ul, bila, toroidala: un profil n-are rândul
  reliefului, deci Exportă nu-l scrie înapoi ca plată), iar `formaPeRand` rămâne a frezelor (cu profilul). **O formă nouă
  a frezei se judecă pe fiecare fel de rând, cu garda rândului lui.** Feliile: pornirea +0,1 kB, totalul +3,8 kB.
  **Straturile reliefului, editabile (ADR 0320, felia 18.1↑j)** gata pe 28.11, unită în `main` pe 28.11 (`385f792d`): în
  panou, ochiul, numele, modul, ↑ / ↓ și × fiecărui strat, prin `document.forma` cu `nodEditat` (câte un pas de anulare);
  cu un relief ales, „Un strat nou pe „…”” în „Relief din imagine”, centrat pe grila reliefului (`asezaPeGrila`); fișa
  reliefului din export spune straturile ascunse. **Un strat ascuns, chiar lipsă din browser, dă exact programul fără
  el.** Straturile erau deja în schema din v28: documentul rămâne v32. Felia: pornirea +0,1 kB, totalul +1,9 kB.
  **Litofania, relieful ca imagine gri pe 16 biți, 4000² (ADR 0321–0323, feliile 18.1↑f, g, i, h, g-2, g-3)** gata pe 28.11,
  unite în `main` pe 28.11 (`b414cfe6`): **f**, a treia alegere din capul ferestrei unei imagini, „Litofanie”: harta
  grosimilor (albul t_min, negrul t_max, lumina liniară; `src/relief/litofanie.ts`), tăiată cu planul zero la grosimea
  plăcii, cu rama, fața din spate și previzualizarea cu lumina din spate; lumina după material vine în 18.1↑f-2, cu plăcuța
  de trepte a owner-ului; **g**, „Exportă ca imagine pe 16 biți…” (PNG gri, cu blocul `cncvs2-relief` pentru Z și celulă) și
  importul lui, dus-întors pe aceiași octeți; **g-2**, TIFF-ul pe 8 și 16 biți ca relief, citit în workerul reliefului cu
  cititorul trasării; **g-3**, „Strat din simulare”: tăietura simulată, strat ascuns pe grila reliefului; **i**, litofania pe
  placa 18 (fișa plăcii, partea a doua); **h-1…h-8**, relieful la 4000²: refuzul plafonului de puncte înaintea cotelor (2,9
  s, nu 187), distanța mai ieftină, câmpul și cota pe benzi, bazinul cotelor (peste 300 000 de puncte, liniile pe N
  workere). **Programele, octet cu octet**; documentul rămâne v32 (v33, nefolosit); nimic pe server. Feliile: pornirea +0,
  totalul +13,8 kB (961,3 / 1 000).
  **Plafonul programului, înaintea mișcărilor reliefului (ADR 0324, 1a, felia 18.1↑h-10)** gata pe 29.11, unită în `main` pe
  29.11 (`0f309dcf`), la „1a, 2a, 3a, pornește refuzul devreme” al owner-ului: finisarea și degroșarea reliefului numără,
  după cote și înaintea oricărei mișcări, liniile G1 pe care postul le-ar scrie (`PLAFON_LINII`, acum în `src/ir`); peste
  2 000 000, refuzul spune pasul lateral în jurul căruia programul ar încăpea. La 4000², cu pasul 0,3: refuzul în 84 s, cu
  1,49 GB în vârf (înainte, 10,6 M de mișcări în 3,1 GB, apoi refuzul postului). **Programele care ies, octet cu octet.**
  Urmează, din ADR 0324: mișcările reliefului ca un bloc de tăieri în IR și proba senderului pe emulator; plafonul urcă abia
  după probă, cu un ADR nou. Documentul și serverul, neatinse. Felia: pornirea +0, totalul +0,4 kB (973,8 / 1 200).
  **Relieful 2: stratul din formă (ADR 0325 §1, feliile 19.1↑a și 19.1↑b, aduse din etapa 19)** gata pe 29.11, unite în
  `main` pe 29.11 (`a9b30218`): cu un relief și vectori aleși, secțiunea **Strat din formă** din panou face un strat nou
  din contururile lor: profilul (plan, unghi, rotunjit, cupolă) pe distanța exactă de la fiecare celulă la contur, cu
  înălțimea de start, limita, scara și modul; un pas de anulare. Partea pură e `src/relief/forme.ts` (regiunea
  par-impar, distanța prin arborele de candidați, doar + − × ÷ și √), calculul în workerul reliefului (cererea
  `din-forma`); distanța e cea de pe foaie (o matrice neuniformă se refuză). Proba: oracolul pe hârtie (cercul, pătratul,
  inelul, poligoane la întâmplare față de forța brută) și oracolul 3D pe cupola tăiată. Documentul rămâne v33 (rețeta
  stratului în document vine cu 19.1↑c, v37 deocamdată); nimic pe server. Feliile: pornirea +0, totalul +4,5 kB
  (978,3 / 1 200).
  **Relieful 2: rețeta stratului în document (ADR 0325 §1, felia 19.1↑c; documentul v37), Zero și Zero Rest (§2,
  19.1↑d), relieful din text (§3, 19.1↑e), operațiile pe strat (§4, 19.1↑f și 19.1↑g), pantele și estomparea (§5,
  19.1↑h), analiza (§6, 19.1↑i)** gata pe 29.11 și 30.11, unite în `main` pe 30.11 (`a30bf118`). **c:** un strat făcut
  dintr-o formă își ține rețeta (`reteta` pe strat: contururile în sistemul grilei, profilul și valorile, chiar ce intră
  în worker; `src/relief/reteta.ts`); unde dalele lipsesc din browser, desenul reface stratul din rețetă și îl pune doar
  dacă harta lui e cea din `dale`; ✎ redeschide rețeta, „Refă stratul” pune harta și rețeta nouă într-un pas.
  **Documentul v37:** migrarea v36 → v37 schimbă doar numărul, iar un v36 cu `reteta` pe un strat e o ciocnire; **un
  câmp nou pe un strat de relief intră în oracolul documentului cu prefixul `strat-relief:`**, nu ca un câmp al
  operației. **d:** secțiunea „Zero și Zero Rest” (cererea `zero` a workerului): regiunea vectorilor aleși, sau restul,
  golită ori pusă la 0. **e:** „Relief din text” (și din unealta Text): literele unui text fac un strat rotunjit, cu
  raza din grosimea literei (dată de worker, ținută în rețetă ca număr); un text cu un font cu o singură linie se
  refuză. **f, g:** „Operațiile pe strat” (cererea `operatie`): scalarea, negativul, limita, planul înclinat; netezirea
  gaussiană (marginea oglindită: păstrează volumul și constantele) și îngroșarea sau subțierea cu o sferă
  (`src/relief/vecinatate.ts`). **h:** „Pantele pereților” și „Estomparea” (un strat-mască în modul „înmulțește”:
  liniar, radial, între două contururi; `src/relief/estompare.ts`). **i:** „Analiza” în panoul unui relief
  (`src/relief/analiza.ts`, cererea `analiza`): culorile înălțimii sau pantele, pe planșă și în vederea 3D, cu pragul
  după freza finisării; vederea se ține în browser (`cncvs2.relief-analiza`), nu în proiect. **O operație pe un strat îl
  coace** (își pierde rețeta, spus înainte), într-un pas de anulare. **În `src/relief/` nu intră nicio funcție `Math`
  dependentă de motor** (paza `relief.determinism.test.ts`; sinusul, exp-ul și arctangenta sunt ale nucleului, doar cu +
  − × ÷ √), deci aceeași hartă în browser și în Node. **O operație al cărei calcul depinde de valori se judecă în
  worker, după decodare.** Programele reliefurilor neschimbate, octet cu octet; nimic pe server. Feliile: pornirea +0,1
  kB (cu ușa și cu Atelierul +0,3), totalul +17,0 kB.
  **Suprafața, volumul și greutatea reliefului (ADR 0325 §7, răspunsul 5a; felia 19.1↑j) și fișa plăcii 19 (19.1↑k)**
  gata pe 12.12, unite în `main` pe 12.12 (`474ef53b`, `2f60eaad`; PR-ul `#193`), la cuvântul owner-ului din 12.12, după
  pauza liniei din 05.12. **j:** în panoul unui relief, sub analiză, blocul „Suprafața, volumul și greutatea”, pentru
  relieful întreg sau un strat vizibil: aria proiectată, aria suprafeței, volumul piesei (deasupra planului zero, tăiat
  la fața plăcii), lemnul scos, greutatea (din densitatea materialului). **k:** `docs/etape/placa-19.md`, pe MDF 18 de
  220 × 155: relieful de 72 × 40 din trei straturi (cupola și rotunjitul din formă, planul înclinat ca operație pe
  strat), rolul „Relief 3D”, T1 plata Ø6 și T2 bila Ø6; lângă el, martorii A (golit până la planul zero) și C (golit 1
  mm), cântăriți ca să se judece greutatea din panou; generatorul și aurul în `test/placi/placa-19/`. **La owner:**
  podeaua „Relief 3D” la planul zero (recomandat a) și materialul, MDF cu martorul C (recomandat a); tăierea plăcii.
  **3D din modele: cititorul STL, câmpul conservativ, baza modelelor și fereastra „Model 3D” (ADR 0350, ADR 0351, feliile
  20.1↑a, 20.1↑b și 20.1↑c-1…4, aduse din etapa 20)** gata pe 29.11, în sesiunea cloud a liniei (ramura
  `wip/20.1-modele3d`), unite în `main` pe 29.11 (`2dc8a1c9`). ADR 0350, acceptat de owner cu „Da, 1a–8a” (în sesiunea
  liniei). Un `.stl` ales în „Importă…” se citește, se așază și se vede de sus, umbrit, în fereastra „Model 3D”;
  **„Importă” rămâne oprit până la forma `model` a documentului (v36)**, deci nimic nu ajunge încă pe planșă și nimic nu
  se taie. Nucleul e `src/model3d/` (`retea.ts`, `stl.ts`, `asezare.ts`, `camp.ts`; regula `model3d-doar-model-geom`),
  calculat în workerul modelului (`src/jobs/lucratorModel.ts`, `calculModel.ts`, `bazinModel.ts`); rețelele stau în
  browser (IndexedDB `cncvs2-modele`, `src/app/modelStocare.ts`, după amprentă), iar cele nefolosite pleacă la curățarea
  de la pornire, după golirea coșului proiectelor. Oracolul independent: `test/oracles/model3d.ts` (drop-cutter-ul
  exact pe triunghiuri, luat din oracolul reliefului); **corpusul STL e Python** (`test/oracles-py/model3d_corpus.py`,
  cu `trimesh`, în CI; `test/fixtures/model3d/`). **O rețea de model e o resursă ținută după amprentă: când forma
  `model` intră în document, își cere locul și în fișierul `.cvs2`** (`FelResursa`, corpusul și oracolul lui; regula de
  la 15.C↑b). Documentul rămâne v33; nimic pe server. Feliile: pornirea +0, totalul +6,7 kB.
  **3D din modele: documentul v38, forma `model` (ADR 0350 §1, felia 20.1↑c-5) și rețeaua în fișierul `.cvs2` (ADR 0350
  §2, felia 20.1↑c-6)** gata pe 30.11, unite în `main` pe 30.11 (`891051ce`). **c-5:** elementul de forma `model` ține
  amprenta rețelei, numele fișierului, triunghiurile (1 … 5 M), cutia, așezarea, celula și mărimea rețelei așezate
  (grila cel mult 8192; matricea, o similitudine); migrarea v37 → v38 schimbă doar numărul, iar un v37 cu forma `model`
  e refuzat; nicio operație nu referă încă un model (finisarea și degroșarea lui vin cu 20.1↑d). **Cine sărea relieful
  ca „fără contur” ia acum `faraContur` (relieful sau modelul):** tăierea, ușile vectorilor, plăcuțele, cotele, CAM-ul
  2D, transformările; scalarea din mânere a unui model e doar uniformă (motivul `model-neuniform`). **c-6:** felul de
  resursă `model` în fișierul proiectului (`resurse/modele/<amprenta>.cvm`, octeții canonici „CVM1”,
  `src/app/fisierCvs2.ts`), strâns și pus la loc de `src/app/proiectFisier.ts`, cu corpusul și oracolul Python; bifa
  „Fără imagini, reliefuri și modele 3D” (numele ei din 15.C↑d-2) lasă afară și modelele. **Fără interfață încă:**
  „Importă” pe planșă, desenul și secțiunea Modelul vin în 20.1↑c-7, cu proba e2e a fișierului. Programele de azi, octet
  cu octet (în `contur.ts` și `job.ts`, doar un refuz în plus pentru forma `model`). Nimic pe server. Feliile: pornirea
  +0,2 kB (cu ușa și cu Atelierul 120,7 / 125: mai sunt 4,3 kB), totalul +0,6 kB (1 038,9 / 1 200).
  **3D din modele: modelul pe planșă (ADR 0350, felia 20.1↑c-7)** gata pe 30.11, unită în `main` pe 30.11 (`a776462a`):
  „Importă” din fereastra „Model 3D” pune pe planșă o piesă cu forma `model`, fără operații, într-un pas de anulare.
  Modelul se desenează umbrit prin stratul reliefurilor (`ReliefuriFoii`, adus la cerere doar pentru o foaie cu relief
  sau model: `areReliefSauModel`), iar panoul are secțiunea Modelul (fișierul, triunghiurile, mărimea, precizia, nota
  „nu se taie încă”). Fișierul `.cvs2` duce și aduce rețeaua (proba e2e: rețeaua ajunge în baza unui browser gol). **Un
  model pe planșă nu se taie încă** (20.1↑d: degroșarea și finisarea lui, la cuvântul owner-ului). Documentul rămâne
  v39; nimic pe server. Felia: pornirea +0 (cu ușa și cu Atelierul 120,8 / 125), totalul +2,0 kB (1 044,9 / 1 200).
  **3D din modele: finisarea și degroșarea pe un model (ADR 0350 §4, felia 20.1↑d-1; documentul v40)** gata pe 05.12, în
  sesiunea liniei (ramura `wip/20.1-modele3d`), unită în `main` pe 05.12 (`2a43e1cb`), la „porneste si celelalte
  sesiuni” al owner-ului: câmpul conservativ al rețelei intră în CAM-ul reliefului (`reliefDinModel`,
  `src/cam/modelCam.ts`), la celula lui, rotunjit în sus la Float32, cu scara similitudinii, planul zero și celulele
  fără rețea puse la baza modelului; lucrarea caută câmpul după `cheieCampModel` și refuză cu motiv când lipsește.
  **Documentul v40:** finisarea și degroșarea pot referi un model, orice altă operație pe un model se refuză; migrarea
  v39 → v40 schimbă doar numărul, iar un v39 cu o operație pe model e refuzat. **Fără interfață încă:** câmpul pe firul
  principal, rolul „Model 3D” și rândurile exportului vin în 20.1↑d-2. **Mișcă mașina:** proba pe mașină, întâi în aer,
  după d-2. Programele fără modele, octet cu octet. Felia: pornirea +0, totalul +0,6 kB.
  **3D din modele: modelul se taie din aplicație (ADR 0350 §4, felia 20.1↑d-2)** gata pe 05.12, în sesiunea liniei
  (ramura `wip/20.1-modele3d`), unită în `main` pe 05.12 (`e773a69a`), la „continua cu 20.1↑d-2” al owner-ului: câmpul
  fiecărui model degroșat sau finisat pe foaie se face pe firul principal, prin workerul modelului, din rețeaua din baza
  modelelor (`src/app/campuriModel.ts`), cu grila rețelei (nu `marime` din document), pe benzi de 256 de rânduri, câte
  cel mult 4 deodată, ținut în memorie după cheie (320 MiB), cu semnalul până la worker; ajunge printre resursele
  CAM-ului ale exportului, traseului și simulării. O piesă doar cu modele primește în Tăierea rolul „Model 3D”
  (finisarea și degroșarea, ca la relief); rândurile exportului iau celula și centrul modelului; nota din panou și
  manualul spun cum se taie. Refuzul „rețeaua nu e în acest browser” apare doar când rețeaua lipsește. **Mișcă mașina:**
  proba pe mașină, întâi în aer, e a owner-ului. Documentul rămâne v40; nimic pe server. Felia: pornirea +0, totalul
  1 079,9 / 1 200 kB (cu stiva). 20.1↑d-3 (două mărunțișuri ale recenziei) pornește la cuvântul owner-ului.
  **3D din modele: modelul în vederea 3D, „Modelul / Tăiat” (ADR 0350 §8, felia 20.1↑d-3) și reîncercarea fără buclă
  (felia 20.1↑d-4)** gata pe 05.12, în sesiunea liniei, unite în `main` pe 05.12 (`5fbffcee`, `dd40414a`), la „continua
  cu 20.1↑d-3” și „continua cu 20.1↑d-4” ale owner-ului (raportate de linie): pe o foaie cu un model 3D, vederea 3D
  pornește pe „Modelul”, desenat din câmpul conservativ al modelului, din aceeași memorie ca a CAM-ului
  (`campModelVedere`), cu vârful la fața plăcii și scalat cu elementul; textura e pură (`texturaCampModel`). d-4: o
  editare care nu atinge modelele nu mai reia încărcarea și nu anulează un calcul în curs; un model căzut se încearcă o
  singură dată pe schimbare a documentului, după încărcarea în curs; motivul fișierului prin `t()`. Documentul rămâne
  v41; nimic pe server. Rămâne la owner numele rolului („Model 3D” sau „Relief 3D”).
  **3D din modele: importul OBJ și 3MF (ADR 0350, felia 20.1↑e)** gata pe 07.12, în sesiunea liniei, unită în `main` pe
  07.12 (`73ac3a8b`, PR-ul `AndreiBesliu/cvs2#146`), la „ok, continua” al owner-ului: „Importă…” citește și OBJ și 3MF,
  ca STL-ul, cu corpusurile lor. Documentul rămâne v41 (niciun câmp nou); mărimea pornirii, neschimbată.
  **20.1↑e-2** gata pe 07.12, unită în `main` pe 07.12 (`a8a6f2d7`, PR-ul `AndreiBesliu/cvs2#154`), după recenzia lui
  20.1↑e (47855819496): 3MF-ul de producție (Bambu Studio, OrcaSlicer: componenta cu `p:path`) ia obiectul din partea
  arătată a arhivei; un număr stricat al unui vârf refuză fișierul; formatul se alege după antet, apoi după nume;
  plafonul instanțelor componentelor (1 000 000); comentariile XML nu mai sunt etichete. Otrăvurile 15 / 15; documentul
  rămâne v42; pornirea +0.
  **20.1↑e-3 (mărunțișurile recenziei lui 20.1↑e-2)** gata pe 12.12, unită în `main` pe 12.12 (`81b04d1b`), pe
  `wip/20.1-e3` (doar cele patru commit-uri ale lui e-3, fără zone): un `p:path` spre chiar partea principală a arhivei
  3MF ia obiectul din ea; refuzul pomenește partea, cu unitatea; numerele vârfurilor, doar zecimale (1e999, refuzat).
  Zonele (20.1↑f-1…f-5, vârful `9aeb51c4`) rămân pe `wip/20.1-modele3d`: schimbă schema (v45), deci intră după recenzie
  și după v43.
  **ADR 0342, acceptat de owner pe 30.11 (în sesiunea liniei atelierului): piesele Easy 3Draw în foaie și „Din Easy
  3Draw” la imprimantă**, unit în `main` ca document (`7866da31`): un modul al secțiunilor orizontale ale unei plase
  (`src/model3d/sectiuni.ts`, de scris în 3.Cs) servește amândouă cererile; piesa vine în foaie ca vectori (un contur pe
  fiecare treaptă) sau ca model 3D, alese în „Importă”; la imprimantă, feliatorul de azi pe piesele în trepte, restul ca
  STL; butonul stă și în fereastra Imprimanta, și în lista de printat a lui Easy 3Draw. Feliile 3.Cs–3.Cu, pe ramura
  liniei.
  **Secțiunile orizontale ale unei plase (ADR 0342, felia 3.Cs)** gata pe 30.11, pe linia atelierului, unită în `main`
  pe 30.11 (`b4adc2c9`): `src/model3d/sectiuni.ts`, pur, fără interfață încă (nimic din aplicație nu-l importă):
  secțiunea unei plase la o înălțime și treptele ei (straturile egale la rând, cu prima consolă; toleranța consolei 0,3
  mm pe un strat de 0,2, după pragul implicit al OrcaSlicer). Vârfurile aproape identice se sudează, deci o cusătură
  scrisă pe felii nu lasă conturul deschis. **Corpusul independent e Python** (`test/oracles-py/sectiuni_corpus.py`, cu
  `trimesh`, pas în rapid): un caz nou = plasa în generator, apoi `test/fixtures/sectiuni/` regenerat și comis. **Plasa
  unei piese Easy 3Draw vine în dublă precizie:** prin STL (Float32), 10 din 43 de tipuri se refuză la unirea corpurilor
  suprapuse; 14 din 43 sunt în trepte. Felia: pornirea +0, totalul +0.
  **Piesa Easy 3Draw în foaie, ca vectori (ADR 0342, felia 3.Ct; Easy 3Draw 18.56.0)** gata pe 30.11, pe linia
  atelierului, unită în `main` pe 30.11 (`9e236730`): în Easy 3Draw, „În desenul cvs2”, lângă „Descarcă STL” (doar în
  cvs2), trimite plasa în dublă precizie (`.cvd`: „CVD1”, numărul triunghiurilor, Float64; `src/model3d/cvd.ts`) prin
  `forme.propune`. Fereastra unui model are în cap alegerea **Vectori / Model 3D** (un STL se deschide pe Model 3D, un
  `.cvd` pe Vectori); vectorii sunt treptele (implicit), conturul văzut de sus sau secțiunea la o înălțime, calculate în
  workerul modelului (`src/model3d/vectori.ts`); „Importă” pune câte o piesă pe treaptă, aliniate, cu înălțimea în nume,
  într-un pas. Consola treptelor stă în `src/model3d/consola.ts` (workerul nu aduce Cavalier). **Reparat în felie, în
  toate ferestrele de import:** `.trasare-comenzi` are `grid-auto-rows: max-content` și `.segmentat` din ea se rupe pe
  rânduri, deci alegerea de sus nu se mai turtește când setările nu încap (în trasare și în relief, la ferestre scunde).
  **O probă a extensiei care cere versiunea pachetului o ia din manifest (`VERSIUNE`, `VERSIUNE_RE`), nu scrisă de
  mână.** Următoarea versiune a pachetului e 18.57.0. Felia: pornirea +0, totalul +19,0 kB (17,6 în workerul modelului,
  prin unirea nonzero), 1 066,9 / 1 200.
  **Piesele Easy 3Draw la imprimantă (ADR 0342, feliile 3.Cu-1…3; Easy 3Draw 18.57.0)** gata pe 01.12, pe linia
  atelierului, unite în `main` pe 01.12 (`01fcfcaa`), la cererea owner-ului din 30.11 („Vreau ca optiunea 'from drawing'
  de la printer sa aiba langa ea 'from easy 3draw'.”). **3.Cu-1** (pură): treptele piesei pe straturile feliatorului (cu
  prima grosime de strat a profilului), consola judecată între treptele vecine (`consolaIntre`), piesa din trepte
  (`src/cam/feliere/plase.ts`). **3.Cu-2:** permisiunea nouă `imprimanta` (după `forme` în `ORDINE_SENSIBILITATE`) și
  `host.imprimanta.trimite`; fereastra Imprimanta are dialogul „Din Easy 3Draw”: piesele cu verdictul fiecăreia; cele în
  trepte se feliază ca la „Din desen…”, iar cele cu console (de pildă acoperișul cavității unei cărămizi) au motivul și
  „Descarcă STL”, pentru OrcaSlicer. **3.Cu-3:** „Trimite la imprimantă” sub lista de printat a lui Easy 3Draw și „Din
  Easy 3Draw…” lângă „Din desen…”: cvs2 întreabă Easy 3Draw (`host.imprimanta.laCerere`), îl pornește dacă e închis și
  deschide pagina lui din bibliotecă dacă nu e instalat. **Încărcătorul cadrului are amprentă nouă în CSP** (meta-ul și
  `firebase.json`). Cu ele, ADR 0342 are toate feliile. Următoarea versiune a pachetului e 18.58.0. Proba pe K1C (o
  decorațiune și o rotiță tipărite din cvs2, alături de aceleași feliate în OrcaSlicer) e a owner-ului. Feliile:
  pornirea +0,1 kB (114,3; cu ușa și cu Atelierul 121,0 / 125), totalul +4,3 kB (1 071,2 / 1 200).
  **Locașurile dedesubt pe forma din cvs2 (ADR 0289, felia 3.Cv; Easy 3Draw 18.58.0)** gata pe 05.12, pe linia
  atelierului, unită în `main` pe 05.12 (`efaf26fb`), la „porneste si celelalte sesiuni” al owner-ului; ADR 0289
  acceptat de owner în sesiunea liniei („ok, mergem cu recomandările”): la „Din cvs2”, „Dedesubt: Plin / Cu locașuri”
  (implicit Plin, piesa de azi, la octet): locașuri rotunde pe grila știfturilor, doar unde încap întregi, cu 0,8 mm de
  material în jur, raza știftului LEGO plus jocul de locaș din calibrare, adâncimea din profil, deci forma are cel puțin
  2,9 mm; grila centrată se alege întâi după locașuri; câte o prindere `locas` pe fiecare. Doar pachetul extensiei;
  următoarea versiune, 18.59.0. Intervalul ADR al pluginului (0280–0289) e plin: linia ia de acum din 0343–0349. Proba
  pe imprimantă (o formă cu locașuri peste o placă LEGO), la owner.
  **Fundul gol, cu tuburi, pe forma din cvs2 (ADR 0343, felia 3.Cw; Easy 3Draw 18.59.0)** gata pe 05.12, pe linia
  atelierului, unită în `main` pe 05.12 (`44f0ddcc`), cu recomandările aplicate: la „Din cvs2”, „Dedesubt” are a treia
  alegere, „Gol, cu tuburi”: forma se golește pe dedesubt doar sub celulele întregi de 7,8 mm de pe grila știfturilor,
  până la 1 mm sub fața de sus (forma are cel puțin 3,1 mm), cu un tub între patru celule și un știft mic unde încap
  doar două; câte o prindere `locas` pe fiecare celulă. Implicit rămâne „Plin”, piesa de azi, la octet. Doar pachetul
  extensiei; următorul ADR al liniei, 0344. **3.Cw-2 (Easy 3Draw 18.60.0)** gata pe 06.12, la „continua cu felia
  urmatoare din nota liniei” al owner-ului, unită în `main` pe 06.12 (`c2922541`, PR-ul `AndreiBesliu/cvs2#138`): două
  celule vecine își unesc golul doar unde fâșia dintre ele e toată în material (altfel rămâne peretele), iar tubul din
  nodul a patru celule doar unde nodul e întreg (altfel un stâlp), deci o fantă sau o gaură pe linia dintre celule nu
  mai deschide plasa; fără tăieturi, golul iese octet cu octet ca în 18.59.0, iar „Plin” și „Cu locașuri”, ca în 18.58.0
  (amprentele a 12 forme, față de motorul de atunci). Proba pe imprimantă, la owner.
  **Construcția ca fișier (ADR 0344, felia 3.Cx; Easy 3Draw 18.61.0)** gata pe 06.12, la „continua cu felia urmatoare
  din nota liniei” al owner-ului, unită în `main` pe 06.12 (`8027e9f1`, PR-ul `AndreiBesliu/cvs2#143`): în „Modelul”,
  „Salvează ca fișier” descarcă construcția aleasă ca JSON (capul `easy3draw-constructie`, v1, o piesă pe rând), iar
  „Deschide un fișier…” face din el o construcție nouă, după cele de acum, cu piesele și legăturile ei; un fișier rău
  (alt JSON, stricat, o versiune mai nouă, gol, peste 1 000 de piese sau 4 MB) nu schimbă nimic și își spune motivul,
  iar o piesă necunoscută rămâne afară, numărată. Citirea și scrierea sunt ale motorului (`Lego.constructieInFisier`,
  `constructieDinFisier`; `curataModel` mutată în motor). Merge și în cadrul izolat din cvs2. Următoarea versiune,
  18.62.0; următorul ADR al liniei, 0345. Proba pe imprimantă (3.Cw), la owner.
  **3.Cx-2 (Easy 3Draw 18.62.0)** gata pe 07.12, unită în `main` pe 07.12 (`c08d084e`, PR-ul `AndreiBesliu/cvs2#145`):
  un fișier de construcție stricat (un text care nu e JSON întreg) primește mesajul lui, în ambele limbi, ca ADR 0344
  §4. Recenzia (47849413130), curată. Următoarea versiune a pachetului, 18.63.0. **O probă a imprimantei din Easy 3Draw
  (`imprimanta.easy3draw.spec.ts:83`) cădea uneori și pe `main`:** clicul dat chiar după ce fereastra extensiei reapare
  ajunge pe `iframe`, nu în cadru; o probă nouă care dă clic după ce fereastra reapare trece prin `clicDupaReaparitie`
  (`test/e2e/ajutor-extensii.ts`). Reparația, doar în probe, vine ca 3.Cu-4.
  **3.Cu-4** gata pe 07.12, unită în `main` pe 07.12 (`e70a2ac4`, PR-ul `AndreiBesliu/cvs2#152`), doar probe: proba
  forțează ordinea rea (clicul pe filă, apoi imediat clicul la mijlocul butonului din cadru), iar `clicDupaReaparitie`
  repetă clicul doar dacă butonul nu l-a primit (`reapare`, opțional). Otrăvurile 4 / 4. Recenzia (47887031011), curată.
  Pachetul, neschimbat (18.62.0; următoarea, 18.63.0).
  **Manivela cutiei de angrenaje (3.Cy) și podul cu arce (3.Cz), ADR 0284, partea E; Easy 3Draw 18.64.0** gata pe 07.12,
  pe linia atelierului, la „continua cu felia urmatoare din nota liniei” al owner-ului, unite în `main` pe 07.12
  (`f997d851`, PR-ul `AndreiBesliu/cvs2#158`). **3.Cy:** în „Construcții gata”, la cutia de angrenaje, „Manivela: Cu
  manivelă / Fără” (implicit cu): axul de intrare cu un știft în plus, bucșa de la perete, grinda groasă cu gaura de ax
  în prima gaură și știftul de 3 ca mâner în ultima, în sus; brațul, cel mai lung care, rotit, rămâne la 1 mm de masă (8
  mm la cutiile cu roți de 24, 16 mm la cele cu roata de 40); fără manivelă, cutia de dinainte, octet cu octet
  (amprentele în probă). **3.Cz:** al șaselea fel de construcție gata, „Pod cu arce”: arcele 1 × n alăturate, pe masă;
  puntea, o placă n × W, pe ele; parapetul pe margini; lungimea (4–16), lățimea (3–8), înălțimea arcelor (1–4 cărămizi),
  bolta înaltă sau joasă; ce iese pe hârtie: deschiderea, înălțimea sub boltă și puntea. Probele, scrise întâi
  (`trenulet.sabloane.manivela.test.ts`, `trenulet.sabloane.pod.test.ts`, e2e în panou și în engleză); otrăvurile
  24 / 24 și 19 / 19, din prima. **Un fel nou de construcție gata intră la capătul lui `SABLOANE`** și atinge probele
  care numără felurile. Doar pachetul extensiei (612 792 octeți); versiunea următoare, 18.65.0.
  **3.Cy-2 (Easy 3Draw 18.65.0) și 3.Cy-3** gata pe 08.12, unite în `main` pe 08.12 (`3bb78c56`, `7cd392e2`, PR-ul
  `AndreiBesliu/cvs2#158`). **Recenzia lui 3.Cy (47943573318) a găsit manivela blocată la 1 : 15:** prima treaptă e
  8 / 24, deci axul vecin stă la 16 mm și iese 8 mm în față, iar brațul de 16, ales doar după masă, trecea prin el.
  **3.Cy-2:** brațul e cel mai lung care, rotit, rămâne la 1 mm de masă și de cercul axului vecin (la 1 : 15, 8 mm; la
  celelalte rapoarte, ca înainte); proba măsoară calea măturată față de celelalte piese, pe plase, din 2° în 2°;
  otrăvurile `3.Cy-2` 8 / 8. **Recenzia lui 3.Cy-2 (47974694790) a găsit proba pe hârtie măsurând până la colțul crucii
  axului vecin, nu până la centrul lui** (la 1 : 15, 18,53 în loc de 16; motorul era corect). **3.Cy-3** (doar proba):
  axul vecin se măsoară prin capătul lui, pe linia de centru, iar distanțele se cer egale cu cele de pe hârtie, la 1e-6;
  otrăvurile `3.Cy-3` 3 / 3; recenzia lui (47996770506, 0,41 $), curată. Doar pachetul extensiei (612 934 octeți);
  versiunea următoare, 18.66.0; următorul ADR al liniei, 0345.
  **Macaraua pe șenile (ADR 0345, propus de linie, cu recomandările aplicate; feliile 3.Ya și 3.Yb; Easy 3Draw
  18.67.0)** gata pe 08.12, pe linia atelierului, la „continua cu felia urmatoare din nota liniei” al owner-ului, unite
  în `main` pe 08.12 (`b8bf1d7b`, PR-ul `AndreiBesliu/cvs2#166`). **3.Ya** (18.66.0): scobiturile pinionului de șenilă
  devin prinderi de un fel nou, „scobitură” (o gaură prin disc, pe raza bolțurilor, în care intră o bară și alunecă),
  arătate în „Se prinde cu”; plasa pinionului, neschimbată. **3.Yb** (18.67.0): „Macara pe șenile”, al șaptelea fel din
  „Construcții gata”: pinioanele de 10 dinți, cu axele la 24 · k mm (lungimea 8, 11, 14 sau 17 știfturi), deci fiecare
  șenilă se închide fără joc, cu 10 + D / 6 zale; brațul de macara din 3.Ci pe rândul W − 2; implicit 66 de piese, toate
  prinse și verificate. Brațul e acum o funcție comună (`bratMacara`), iar „macara” iese la octet ca înainte. Otrăvurile
  `3.Ya` 11 / 11 și `3.Yb` 27 / 27, plus 12 ancore vechi mutate pe codul nou. Recenzia (48051544058, 1,46 $): două
  mărunțișuri (pivotul și vârful brațului, verificați doar pe hârtie; „în față” la vârful brațului, care stă spre
  spate), pentru felia următoare. **La owner, cu recomandarea aplicată (ADR 0345):** scobitura ca fel nou de prindere;
  lungimile fixe 8, 11, 14, 17; doar pinionul de 10 dinți; stâlpul pe rândul W − 2; lățimea 6–10. Peste ele, 3.Bi
  (sesiunea principală) a dus pachetul la 18.68.0: versiunea următoare e 18.69.0; următorul ADR al liniei, 0346.
  **3.Yb-2** (Easy 3Draw 18.69.0) gata pe 09.12, unită în `main` pe 09.12 (`9ecfcb83`, PR-ul `#172`): mărunțișurile
  recenziei lui 3.Ya–3.Yb. Proba macaralei pe șenile măsoară modelul pe plasă (pivotul și vârful brațului, stâlpul,
  fulia); fraza spune „în spatele pivotului”. Otrăvurile `3.Yb-2` 5 / 5. Recenzia (48267426389, 0,42 $): un mărunțiș (un
  comentariu al probei e2e). Versiunea următoare a pachetului e 18.70.0.
  **Cabina rotitoare a macaralelor (ADR 0346, acceptat cu recomandările liniei; felia 3.Yc; Easy 3Draw 18.70.0)** gata
  pe 12.12, unită în `main` pe 12.12 (`dd801ddc`, PR-ul `#195`), la cuvântul owner-ului din 12.12: la „Braț de macara”
  și „Macara pe șenile”, „Cabina” (fixă sau pe placă turnantă) și rotirea ei; pinionul de 14 dinți, nu acum; contactul
  fără prindere devine o stare „stă pe” (3.Cg-2); șablonul omului, „Salvează ca șablon” (3.Yd). **3.Cg-2** (18.71.0,
  `f069c2b0`): în verificarea din „Modelul”, o piesă care stă pe alta fără prindere e „stă pe”, nu „plutește”. **3.Yd**
  (18.72.0, `115f584a`): „Salvează ca șablon”, grupul „Ale mele” în „Felul”, cel mult 24 de șabloane. Cu ele, ADR 0346 e
  încheiat. Doar pachetul extensiei; urmează 3.Cg-3 („ar cădea”, ADR 0347, 18.73.0), pornită cu recomandarea liniei.
  **Recenzia independentă a feliilor, din GitHub Actions, pe creditul API (ADR 0148, felia 3.Bg)** gata pe 01.12, în
  sesiunea principală, pe `wip/3.Bg-agent` (`AndreiBesliu/cvs2#118`), unită în `main` pe 01.12 (`22849fd3`), la decizia
  owner-ului (mai jos): workflow-ul `agent.yml`, pornit de pe `main` în mediul `claude` (secretul `ANTHROPIC_API_KEY`,
  pus de owner), rulează scriptul de pe `main` (Agent SDK, în pachetul lui, `scripts/agent/sdk/`, ~500 MB, doar în
  workflow) pe commit-ul dat: `claude-opus-5-5`, efortul `high`, cel mult 3 $ pe rulare (SDK-ului i se dau 2,40 $), doar
  Read, Grep și Glob, fiecare cerere judecată de `decizieUnealta` (doar în depozit, fără `.git`); raportul, fără cheie,
  în rezumatul jobului și ca artefact. **La fiecare unire, sesiunea principală pornește recenzia pe commit-ul raportat**
  (`gh workflow run agent.yml --ref main -f cap=<sha> -f felia=<felia> -f adr="<numerele>"`), fără să mai întrebe;
  oracolele, doar cu „da”-ul owner-ului pe fiecare. **Din 22.12 (felia 3.Bq), implicit Opus 5.6; pe feliile care mișcă
  mașina (CAM, G-code, sender), două recenzii, cu `-f model=claude-opus-5-5` și `-f model=claude-opus-5-6`, iar unirea le
  așteaptă pe amândouă** („Ambele, pe mașină (Recommended)”, decizia owner-ului). **Agent SDK nu intră în aplicație:** configurarea TypeScript a
  rădăcinii exclude `scripts/agent/sdk/`, iar regulile de import exclud orice `node_modules`. Aplicația, documentul și
  serverul, neatinse. Porțile: completul 46731847127, verde (unit 11 888 / 0, e2e 1 214 / 1 214, funcțiile pe emulatoare
  146 / 146, paginile 64 / 64); pornirea și totalul, neschimbate (114,3 kB; 1 071,2 / 1 200).
  **Prima recenzie adevărată și reparațiile ei (felia 3.Bg-2)** gata pe 02.12, în sesiunea principală, pe
  `wip/3.Bg-2-recenzie` (`AndreiBesliu/cvs2#119`), unită în `main` pe 02.12 (`6b0b732c`): după ce owner-ul a pus cheia
  (`cvs2-github-actions`, Default workspace, **expiră pe 01.01.2027**), prima recenzie (pe 3.Bg, 0,48 $, 12 pași) a
  găsit că paza căilor judeca doar textul, deci o legătură simbolică din commit o ocolea. Acum paza judecă și calea
  reală (`caleReala`, dată de script), legăturile din commit se scot înaintea agentului (`scoateLegaturile`), iar pasul
  „Diferența” își face `.agent` din nou; recenzia reparației (0,45 $) n-a mai găsit nimic de corectitudine sau de
  securitate. **Pe un commit deja în `main`, baza se dă de mână** (`-f baza=<main dinaintea feliei>`), altfel
  diferența e goală. **Raportul se citește din jurnalul jobului** (`gh api …/actions/jobs/<id>/logs`): artefactul stă pe
  o gazdă pe care proxy-ul containerului n-o lasă. Otrăvurile 12 / 12 (și lista 3.Bg, 27 / 27).
  **Raportările (15.B↑b) și imprimanta (3.6g, 3.6h, 3.6i pașii 1–2; ADR 0191 acceptat, codul 3.6j încă pe ramură) unite în
  `main` pe 07.11**, peste biblioteca extensiilor (`b501571`, `6e61bee`, apoi `e9cf6ee` cu DEVLOG-ul bibliotecii): **pornirea
  101,7 (cu ușa 105,3 / 110 kB), totalul 535,0 / 550, /admin 106,5 / 200, contul 29,6 / 32.** **Pe test (și pe live), serverul
  se publică înaintea site-ului** (funcțiile, regulile Firestore și Storage, indecșii; `scripts/publica.ts` o face singur):
  un site nou peste un `tichete` vechi pierde tăcut proiectul atașat. Regulile Storage (ținta `stocare`) le înlocuiesc pe
  ale aplicației vechi pe bucket-ul de test.
  **Plafonul total 600 kB (ADR 0143, decizia owner-ului din 07.11):** liniile paralele aveau gata pe ramuri încă ~60 kB
  (trasarea, piesele plate, incrustațiile, planșele, tăierea), deci cu toate unite rămân ~5 kB; o creștere următoare cere
  iar decizia scrisă (sau modulele aduse la prima folosire, ADR 0191 5b). Pornirea rămâne 110 kB. **Pornirea 101,7 (cu ușa
  105,3 / 110 kB), totalul 535,0 / 600, /admin 106,5 / 200, contul 29,6 / 32.**
  **Plafonul total 700 kB (ADR 0144, decizia owner-ului din 09.11, „Yes, 700 kB”):** după unirea trasării și a lui 6.V↑d,
  totalul era 578,7 / 600, iar tăierea (+21,4), planșele (+25,2) și imprimanta (+38,5), gata pe ramuri, treceau fiecare
  singură de plafon (măsurat pe unirile de probă peste `3797e17`); cu toate trei, ~663,8, deci rămân ~36 kB. O creștere
  următoare cere iar decizia scrisă (sau modulele aduse la prima folosire). **Pornirea rămâne 110 kB:** planșele o ating (cu
  ușa ~110,1 cu `main`-ul de acum), deci linia își micșorează întâi calea ușii (sau altă decizie, ADR 0100).
  **Tăierea (10.3↑f–10.3↑j, la `1a81540`) și imprimanta (3.6j–3.6r, la `80a1f86`) unite în `main` pe 09.11, seara**,
  înaintea pauzei („putem aduce in main ce progres s-a facut, si sa luam pauza dupa”; `0fa7e6d`, `1eb4722`; conflicte doar
  în documente). **Tăierea a intrat cu reparația provizorie a barei** („Închide bucățile” în panoul opțiunilor Cuțitului):
  aranjamentul ales de owner („Ok la toate” pe schița din 09.11: Importă, Exportă vectorii și Exportă G-code în bara de sus a
  aplicației, după file, doar în Proiectare, sub 1200 px rămân în bara de desen; bifa înapoi în bara Cuțitului) e pe ramura
  liniei (`314d5fe`), încă cu `editare.spec.ts:463` căzută (căutarea, limba, tema și contul trec pe al doilea rând la 1280
  px). **Imprimanta a intrat înaintea probei plăcii pe K1C** (condiția owner-ului, ridicată de el: „Yes, merge it now”);
  proba rămâne în coada lui, pe adresa principală de test. **Planșele nu încă:** conflicte de cod cu ambele (`Editare.tsx`;
  `App.tsx`, `schemaDocument.ts`), iar cu imprimanta pornirea cu ușa ar fi ~110,2 / 110. **Pornirea 102,2 (cu ușa 105,9 /
  110 kB), totalul 654,4 / 700, /admin 106,5 / 200, contul 29,6 / 32.**
  **Trasarea din imagine, alb-negru (ADR 0220, felia 25.1↑, adusă din etapa 25)** gata pe 07.11, în worktree-ul `trasare`
  (ramura `wip/25.1-trasare`, canalul `trasare`; **unită în `main` pe 09.11**, mai jos), cu toate recomandările („Da,
  1a–8a”): o imagine (PNG, JPEG, WebP, GIF, BMP; TIFF refuzat cu motivul lui) aleasă în „Importă…” sau lăsată pe planșă deschide fereastra trasării (sursa,
  pragul cu histograma, Inversează, Netezimea, petele și golurile în mm, lățimea cu DPI-ul sau 96 px pe țol; previzualizarea;
  abaterea măsurată), iar desenul intră ca o piesă, cu laturile din sensul contururilor. **Nucleul, `src/trasare/trasare.ts`,
  e cod propriu, fără niciun import din aplicație** (regula `trasare-izolat`; potrace e GPL, `marchingsquares` AGPL), și
  rulează **în workerul lui** (`src/jobs/lucratorTrasare.ts`: workerele se construiesc IIFE, deci o bucată la cerere a
  workerului CAM nu se poate). **O citire a importului are semnalul ei** (`ContextImport.semnal`): o citire nouă, fișierul
  următor și demontarea dialogului (Renunță, Escape) opresc trasarea, cu workerul. **Proba nucleului e corpusul Python**
  (`test/oracles-py/trasare_corpus.py`, cu acoperirea exactă, valorile pe hârtie și martorul scikit-image, verificat și în CI)
  plus o probă pe o margine zgomotoasă (acele de un pixel: 0,56–0,63 px).
  **Trasarea pe culori (ADR 0221, felia 25.2↑)** gata pe 07.11, în același worktree (canalul `trasare`), cu toate
  recomandările („Da, 1a–5a”): sursa „Culorile”, numărul automat sau 2–16, pastilele cu legarea prin tragere, granițele
  comune (netezite o dată pentru amândouă culorile), o piesă pe culoare, aliniate, într-un pas. **Nucleul,
  `src/trasare/culori.ts`, tot fără importuri din aplicație;** reducerea e în OKLab cu luminozitatea pe jumătate, pe pixelii
  plini fără amestecurile de margine, cu multe clase unite după distanță (testul vechi de „pixel plin” pierdea liniile
  subțiri ale logoului). **Piesele aduse împreună trec prin `ImportPregatit.impreuna`;** legăturile, prin
  `src/trasare/legaturi.ts` (nucleul și pastilele).
  **Linia mediană (ADR 0222, felia 25.3↑)** gata pe 08.11, tot acolo (canalul `trasare`), cu toate recomandările
  („Da, 1a–5a”): „Rezultatul: Linii mediane” la sursele alb-negru. **Nucleul, `src/trasare/mediana.ts`, tot fără importuri
  din aplicație;** partea comună cu contururile (cerneala, pragul, curățarea, marginile) e `campul`, în `trasare.ts`.
  **Zhang–Suen are nevoie de îndreptarea lui Lü și Wang** (fără ea, o trăsătură la 45° dispare). **Căile deschise au
  `CaiTrasate.deschisa`;** buclele tăiate pe linie intră în operația căilor deschise (`piesaDinImport`).
  **Corectată pe 08.11 după logoul owner-ului, privit mărit (probele, cu îmbinări rotunde, trecuseră): o dreaptă (brațul unei
  joncțiuni, latura unui colț) se trage doar pe porțiunea dreaptă (0,5 px); curățarea de lângă o joncțiune merge doar cât
  intră normala în celelalte brațe, (w/2)/tan(θ/2).**
  **Opțiunile liniei mediane (ADR 0223, felia 25.3↑b)** gata pe 08.11, tot acolo, cu toate recomandările („Da, 1a–3a”): sub
  „Rezultatul: Linii mediane”, capetele, părțile late (linii mediane sau contururi, cu pragul), „Arată părțile late” și
  buclele. **Părțile late sunt deschiderea morfologică a cernelii (`src/trasare/partiLate.ts`): miezul, apoi ce e la cel mult
  R0 + 0,5 px de el; bucățile rămase care ating partea lată și stau toate la cel mult 2·R0 + 1 de miez îi aparțin** (altfel,
  zeci de cioturi în jurul unui bloc). **`CaiTrasate.peLinie` (lipsă: toate pe linie) dă latura căilor mediane închise.**
  **Cu `main` unit pe 08.11 (`8dde2d2`, cu incrustațiile) și 25.3↑b: pornirea 101,9 / 110 kB, totalul 574,8 / 600.**
  **Linia trasării (25.1↑–25.3↑b) unită în `main` pe 09.11** („Yes, merge trasarea”; `e277836`; conflicte doar în
  documente). **Pornirea 101,9 (cu ușa 105,5 / 110 kB), totalul 577,2 / 600, /admin 106,5 / 200, contul 29,6 / 32.**
  **Scanările și pozele (ADR 0224, felia 25.4↑) gata pe 09.11, unite în `main` tot pe 09.11** („putem uni si trasarea din
  imagine.”; `0ebbd99`; pornirea 101,9, cu ușa 105,6 / 110 kB; totalul 582,5 / 700), **cu toate recomandările („Da,
  1a–2a”): Lumina
  („Uniformă” implicit, „Neuniformă”: polinomul hârtiei, „Cu umbre”: închiderea morfologică), Zona (un decupaj în calcul,
  `CerereTrasare.zona`; răspunsul are imaginea întreagă și zona), „Ignoră ce atinge marginea”. Nucleul luminii stă în
  `src/trasare/lumina.ts`; la luminile de poză, polaritatea vine din mediana din jur, nu din margine (marginea întoarce
  foaia pozată pe masă), iar prima regulă (închiderea și deschiderea) mergea doar pe desene dese.** Probele luminii
  numără doar greșelile clare (acoperirea sub 0,4 sau peste 0,6): pe trăsături subțiri, pragul automat cade la ~0,47.
  **25.5↑ (foaia pozată oblic, ADR 0225) gata pe 13.11, cu toate recomandările („Da la 1-3a”), pe ramura
  `wip/25.1-trasare`, unită în `main` pe 13.11 (`07df71f`, „Yes, merge it”):** „Îndreaptă foaia” (oprită implicit, sugerată de raport), colțurile
  găsite singure (`src/trasare/foaia.ts`; geometria lor, fără importuri, în `src/trasare/colturi.ts`, ca fereastra s-o
  folosească fără nucleu), formatul (A4 implicit) cu mărimea adevărată, `CerereTrasare.foaie` (îndreptarea înaintea zonei;
  zona e în pixelii foii îndreptate), butonul Colțurile cu mânerele. Proporțiile din poză au un interval: pe poza înclinată
  doar înainte, focala nu se poate afla, deci sunt „nesigure”. **25.4↑b (lumina pe culori, ADR 0226) gata pe 13.11, cu
  toate recomandările („Da la 1-2a”), pe aceeași ramură, neunită, pe canalul `trasare`:** Lumina și pe Culorile (imaginile
  opace), înaintea numărului culorilor; `culoriLuminate` (`src/trasare/culori.ts`: fiecare canal raportat la fundalul lui
  din `lumina.ts`; stă în culori fiindcă pragul Otsu pe canal e în `trasare.ts`, pe care `lumina.ts` nu-l poate importa);
  pe hârtie, balansul de alb (culorile adevărate), pe tablă, nivelul ei mediu. **25.3↑c (liniile mediane pe culori, ADR
  0227) gata pe 16.11, cu toate recomandările („Da la 1-2a”), pe aceeași ramură, pe canalul `trasare`:**
  `src/trasare/medianeCulori.ts` (după etichetele culorilor, fără plasă: masca fiecărei culori bifate ca alfa, decupată la
  cutia ei; întâi liniile tuturor culorilor, din lățimile lor grosimea desenului întreg și pragul automat al părților late;
  apoi „Leagă peste alte culori”, pe liniile în pixeli, prin cârligul `cu.leaga` al lui `traseazaMediana`, înaintea
  curbelor), unită în `main` pe 16.11 (`380c053`). **25.3↑d (punctele pierdute, corectura ADR 0222) gata pe 16.11:** după
  linii, un pas pe bucățile de cerneală (`bucati` în `mediana.ts`): una mai scurtă decât grosimea ei e un punct, cu căile
  scoase; una mai lungă fără cale primește dreapta axei; cu capetele în vârf, dreapta de la un vârf la celălalt;
  unită în `main` pe 17.11 (`dd21a8a`). **25.3↑e (rezultatul pe fiecare culoare, ADR 0228) gata pe 17.11, cu toate
  recomandările („Da, 1a–2a”), pe aceeași ramură, pe canalul `trasare`:** `traseazaCulori` cu `peLinii` (contururile
  doar ale culorilor rămase pe contururi; fără ele, doar etichetele), chemat o singură dată de `traseazaCuloriMediane`
  (liniile doar ale culorilor alese; legarea și peste contururi); în pastilă, sub „Se trasează”, lista „Rezultatul
  culorii” (`AlegeriCulori.rezultate`, ștearsă la un număr nou); unită în `main` pe 17.11 (`a3e81f6d`). **25.6↑
  (imaginile TIFF, ADR 0229) gata pe 18.11, la „mergi înainte și testez la final”, pe aceeași ramură, pe canalul
  `trasare`:** cititorul propriu `src/trasare/tiff.ts` (cu `ccitt.ts`), în workerul trasării (`decodeazaTiff`, pagina
  aleasă, DPI-ul paginii, reducerea pe blocuri, `poza` pentru previzualizare); ușa nu-l mai refuză la semnătură;
  refuzurile `tiff` (cu numele) și `tiff-stricat`; fixturile WIC / GDI+ în `test/fixtures/trasare/tiff`
  (`genereaza.ps1`). **25.7↑ (PDF-urile scanate, ADR 0270; 0270–0279 sunt ale trasării) gata pe 18.11, tot la „mergi
  înainte”, pe aceeași ramură, pe canalul `trasare`:** ușa PDF ține minte imaginile vizibile (`citestePdf` → `imagini`),
  iar `imagineaPaginiiPdf` o scoate pe cea mai mare ca fișier (JPEG-ul fără Exif, sau un TIFF scris de
  `src/io/tiffScrie.ts`: CCITT-ul împachetat, eșantioanele brute), cu orientarea (1–8) și DPI-ul așezării; calculul aplică
  `orientare` și dă `poza`; ușa importului trasează singură o pagină fără vectori, iar una cu vectori la cerere
  (`AlegeriImport.imaginePdf`; „Trasează imaginea paginii” / „Vectorii paginii”); refuzurile `pdf-imagine` (cu numele) și
  `pdf-imagine-stricata`; canalul, amprenta `283c53ff12af`.
  **25.4↑c (îndreptarea scanărilor, ADR 0271) gata pe 21.11, pe aceeași ramură, pe canalul `trasare`:**
  `src/trasare/rotire.ts` (pur, în workerul trasării): `gasesteUnghiul` (scorul lui Postl pe rânduri și coloane, punctele
  mutate cu o fracțiune de pixel, ±10°, încrederea din vârf) și `rotesteImaginea` (pânza mărită, fondul din margine,
  marginea prelungită, reducerea cu k); calculul, după foaie și înaintea zonei (`CerereTrasare.rotire`, `RotireTrasata`,
  scara împărțită la k); ușa (`AlegeriTrasare.rotire`, `UNGHI_SCRIS_MAXIM`); fereastra (grupul „Îndreptarea”, „Îndreaptă
  scanarea”, „Unghiul (°)”, sugestia, avertismentul); fixturile GDI+ în `test/fixtures/trasare/rotire`
  (`genereaza.ps1`); canalul, amprenta `645208c691d8`.
  **Totalul ramurii, cu `main` adus (`9d1eac56`): 741,6 / 800 kB** (`main` `a64adf63`: 739,4), pornirea 107,2 / 115
  (cu ușa 111,2). **ADR 0272 (imaginile pe foaie, straturile bitmap; feliile 25.8↑a–b) propus pe 21.11,** cu schița
  (<https://claude.ai/artifact/Ctc63ZdA6ipkLPA8uGCJyb>, formularul în `raspunsuri/owner`), acceptat în aceeași zi („Da,
  1a–3a”). **25.8↑a (imaginile pe foaie) gata pe 23.11, în sesiunea cloud a liniei, unită în `main` pe 23.11
  (`473f2e20`):** o imagine rămâne pe foaie, sub desen, estompată, nici tăiată, nici exportată („Păstrează imaginea pe
  foaie” și „Doar imaginea” în fereastra trasării; „Imaginile foii” în panoul Proprietăți, cu nimic selectat); octeții
  stau în browser (IndexedDB `cncvs2-imagini`, după amprentă), iar foaia ține doar așezarea (`Foaie.imagini`, fără schemă
  nouă: documentul rămâne v26). **25.8↑b („Calibrează” și „Trasează…” din imaginea de pe foaie) gata pe 24.11, pe aceeași
  ramură, la „pornește 25.8↑b”, unită în `main` pe 24.11 (`f7f4510f`):** butoanele din rândul imaginii pornesc un mod al pânzei (`src/app/ModImagine.tsx`, la
  cerere; partea pură în `modImagineCalcul.ts`), cu banda lui: calibrarea din două puncte și distanța adevărată (scalarea în
  jurul primului punct), ori zona de trasat (sau toată imaginea); fereastra trasării deschisă de acolo are scara imaginii
  (`latimeIntreaga`), fără Mărime și fără îndreptări, iar „Importă” pune vectorii exact peste ea (`ImportPregatit.peImagine`);
  raportul foilor spune numele imaginilor. **Cât ține un mod al pânzei, editorul e oprit (`Editare.activ`): cadrul
  selecției, textul, Pen-ul și mânerele ascultă pe `window` la captură, deci un mod nou al pânzei trece și el prin `activ`,
  altfel ele îi iau clicurile.** Pornirea 109,8 kB (cu ușa 114,3 / 115; cu Atelierul 114,6), totalul 804,7 / 900.
  **25.9↑ (fereastra trasării, refăcută, ADR 0273) gata pe 23.11, unită în `main` pe 23.11 (`4fe2d2ad`), cu răspunsurile
  1a–3a și, la nota owner-ului, celelalte variante ca opțiuni:** fereastra cât ecranul, fără derularea ei (setările se derulează singure,
  previzualizarea crește, piciorul fix); grupurile Imaginea, Trasarea, Curățarea, Mărimea, cu rezumatul pe titlu, ținute în
  browser (`cncvs2.trasare.fereastra`; „Simplu” ascunde Imaginea și Curățarea); mărimea desenului (lățimea sau înălțimea
  cutiei vectorilor, legate), dusă de fereastră în lățimea imaginii după fiecare trasare (sau doar scara; sau lățimea
  imaginii, ca înainte), deci ușa și cererea neschimbate; raportul scurt, sugestiile ca butoane, „Detalii”; „Desenul” cu
  virgula în română, la toate formatele. Partea pură în `src/ui/fereastraTrasareCalcul.ts`. **O probă e2e care lucrează cu
  un câmp din Imaginea sau Curățarea deschide întâi grupurile** (`grupuriDeschise` din `test/e2e/ajutor-trasare.ts`), iar
  rândurile raportului de sub „Detalii” se așteaptă atașate, nu vizibile. Următorul ADR al liniei e 0274.
  **Sub plafonul de 600 kB mai încap ~23 kB**, măsurat pe unirile de probă din 09.11: tăierea +19,4, planșele +18,9 (cu
  ușa +4,4 kB: 109,9 / 110), imprimanta +32,6, 6.V↑d +1,5; trasarea și imprimanta împreună au dat 609,8 / 600, iar poarta
  mărimii a căzut. A doua unire mare cere întâi decizia owner-ului pe plafon (sau modulele aduse la prima folosire, ADR 0191
  5b): luată tot pe 09.11, 700 kB (ADR 0144, mai sus).
  **Incrustația cu pereți drepți (ADR 0171, felia 12.1↑b) și banda dopului în V (ADR 0172, felia 12.1↑c), unite în `main` pe
  08.11** („Da, așa”; `9692385`, fără conflicte): **documentul v22.** v21 aduce `incrustatie` cu `fel: 'drept'` pe buzunar
  (`jocLateral`, `dop` ridicat sau decupat, `sprijin`, `frezeDop`), v22 aduce `banda` pe incrustația în V cu `jurDop: 'banda'`
  (lățimea, decuparea prin placă, grosimea plăcii, freza decupării, punțile); migrările v20 → v21 și v21 → v22 schimbă doar
  numărul și refuză un document care are deja, ca necunoscute, câmpurile noi. Valorile pe hârtie (`valoriIncrustatieDreapta`,
  `valoriBanda`) stau tot în `src/model/incrustatie.ts`; lucrarea, în `src/cam/incrustatieDreapta.ts`, `dopDrept.ts` și
  `dopV.ts`. Oracolul potrivirii, cu banda și decuparea, rămâne `test/oracles/incrustatie.ts`; al pereților drepți e
  `test/oracles/incrustatieDreapta.ts` (cazurile pe hârtie în `incrustatieDreapta.cazuri.ts`). **O freză în plus a dopului
  drept sau a decupării, bifată, pornește de la primul T liber.** **Punțile pe buclele mici:** pe fiecare buclă, câte încap din
  cele cerute (`urechiCareIncap` din `src/cam/urechi.ts`, aceeași regulă ca a lucrării; `puntiPeBucle` din
  `src/cam/incrustatie.ts`), cu avertisment; refuzul doar dacă nu încape niciuna. **Pornirea 101,8 (cu ușa 105,5 / 110 kB),
  totalul 544,0 / 600.** **Felia 12.1↑c-2, unită tot pe 08.11** („Da, unește”; `079d225`): lemnul din jurul dopului în V se
  alege și din panou (Tăierea, `inc-jur`), cu valorile benzii pe hârtie înaintea exportului; arborele spune „cu banda
  îngustă”; în fereastra exportului, două incrustații în V ale aceleiași piese, cu valori diferite, nu mai stau pe un rând
  (`incrustatieVRand`); banda merge de ~2,6 ori mai repede, ca orice V-carve cu fund plat, cu aceiași octeți
  (`indexContururi` în `src/cam/axaMediala.ts`, `traversariArc` și `distantaLaArcCerc` în `src/geom/distanta.ts`; proba
  `test/unit/axaMediala.index.test.ts`). Pe linie rămâne punctul 4, punțile dopului drept alese în fereastră: un câmp nou,
  deci v24, după v23 a planșelor. **Pornirea 101,8 (cu ușa 105,5 / 110 kB), totalul 544,3 / 600, /admin 106,5 / 200, contul
  29,6 / 32.**
  **Felia 12.1↑d (fundul doar cu freza V, ADR 0173), unită pe 13.11** („Da, unește”; `0f4c22c`): fără freză dreaptă în
  coloana Fund plat, pe o incrustație, fundul îl scoate V-ul, prin inelele regiunii decalate (`fundV` în
  `src/cam/vcarve.ts`; creasta cel mult g/2 în locaș, H/2 pe fața dopului și pe fundul benzii; peste 400 de inele, refuzul),
  cu crestele în `valoriIncrustatie`; banda merge și fără freza fundului, iar decuparea fără freza ei se refuză. Documentul
  rămâne v22. Pe linie rămân punctul 4 și 12.1↑f (gaura și treptele), după v23 a planșelor; 12.1↑e (dopul în 3D și
  potrivirea simulată) doar la cuvântul owner-ului. **Totalul cu felia 658,0 / 700 kB, pornirea cu ușa 106,1 / 110.**
  **Ancora și tastele transformării (ADR 0240, feliile 6.V↑, 6.V↑b, 6.V↑c, aduse din etapa 6)** gata pe 08.11, în
  worktree-ul `ancore` (ramura `wip/6.V-ancore`), **unite în `main` tot pe 08.11** („Da, unește”; `0c81ccf`), cu
  recomandările („Ok la toate”, 1a–4a): la mânere, **Shift =
  proporțional pe orice mâner, Ctrl = liber pe orice mâner, Alt = față de ancoră**, combinate (Shift câștigă peste Ctrl),
  citite și la apăsarea tastei cu mausul pe loc; la desen, Shift pătrat / cerc / 15°, Ctrl face cercul elipsă, Alt din centru.
  **Alt nu mai inversează lipirea la mânere și la desen** (acolo, butonul Lipire și Shift+L); o inversează încă la mutare,
  ghidaje, ancoră, Noduri și Pen. Ancora: selectorul 3 × 3 (`cncvs2.ancora`, ținut în browser, nu în proiect: documentul nu se
  schimbă) sau ținta trasă pe pânză; rotirea, Alt, oglindirea și înclinarea în jurul ei. **Scalarea pe o axă nu mai refuză
  arcele:** cercul devine elipsa generatorului, arcele căilor devin curbe sub 0,001 mm, colțurile rotunjite urmează lista din
  bara Transformării (`cncvs2.colturi`), textul aldin devine vectori.
  Pe ramură, pornirea neschimbată și totalul +2,1 kB. Pe canalul `ancore` al instanței de test:
  <https://cncvectorstudio-test--ancore-vy17zado.web.app> (până pe 08.12). **După unire, cu incrustațiile: pornirea 101,8 (cu
  ușa 105,4 / 110 kB), totalul 546,4 / 600, /admin 106,5 / 200, contul 29,6 / 32.**
  **6.V↑d, opțiunile („Da, 6.V↑d acum”)**, gata pe 08.11 pe aceeași ramură, **unită în `main` pe 09.11** („Da, unește”;
  `e481e55`): „Ce ține fix Alt” (`cncvs2.alt-fix`:
  ancora sau centrul cutiei, și la rotire), „De unde pornește cercul” (`cncvs2.cerc-mod`: din centru sau din colț, ca elipsa
  cu Shift), poligonul întins cu Ctrl, **rândul tastelor în bara de jos** (locul `loc-taste` din `App.tsx`, umplut de
  editor), **X / Y ale ancorei în panoul de proprietăți** (starea `ancoraPanou`, împărțită de editor și panou), iar **o formă
  rotită oblic, scalată pe o axă, trece prin geometrie** (ca înclinarea), fără refuz. Pe ramură, totalul +1,5 kB; testul din
  aplicație are acum 35 de pași („Opțiunile desenului” e pasul 6, „Opțiunile transformării” 14). **După unire, cu trasarea:
  pornirea 101,9 (cu ușa 105,6 / 110 kB), totalul 578,8 / 600, /admin 106,5 / 200, contul 29,6 / 32; sub plafon mai încap
  ~21 kB.** **Bara de sus trebuie să încapă la 1280 px și cu un font lat** (Verdana aici, DejaVu Sans pe Linux, unde
  `system-ui` e lat): proba ei e în `ancore.spec.ts` (Transformarea și cercul, în română și în engleză). Pe 09.11, CI-ul
  complet a căzut pe `main` exact aici (capătul barei la 1300 px pe Linux, 1245 pe Windows), reparat cu textele mai scurte
  ale listei colțurilor (`4246279`). O opțiune nouă în bara de sus se probează cu fontul lat, nu doar pe Windows.
  **Primirea lucrărilor de la alte aplicații (ADR 0126, felia 3.S, prima a liniei Trenuleț)** gata pe 02.11, în worktree-ul
  `wip/trenulet`: butonul „Trimite la cvs2” al Planificatorului Trenuleț deschide aplicația la `#primeste-lucrare` și vorbește
  protocolul „cvs2-lucrare” v1. **În pornire stă doar verificarea ancorei și a lui `window.opener`, în afara live;** ascultarea
  și dialogul (`src/app/primireLucrare.ts`, `src/app/DialogLucrare.tsx`) vin la cerere. Doar fereastra care a deschis fila,
  confirmarea omului într-un dialog modal, fiecare fișier verificat ca unul adus cu „Fișier…” (`M6` refuzat, amprenta
  trimisă); lista „Lucrarea primită” din panoul mașinii e separată de `ultimulExport` și stă doar în memorie. **Hosting-ul
  rămâne fără COOP** (ar tăia `window.opener`). Pe live, primirea pornește după o placă trimisă așa pe test.
  **Pornirea 98,7 (cu ușa 102,2 / 110 kB), totalul 451,9 / 500.**
  **Gazda extensiilor (ADR 0127, felia 3.Xa, linia Trenuleț)** gata pe 02.11, în worktree-ul `wip/trenulet`: extensiile se
  instalează (din `.zip`, de la o adresă HTTPS, prin linkul `#instaleaza=`), nu fac parte din aplicație. **Codul unei
  extensii rulează doar în cadrul ei izolat** (iframe cu `sandbox="allow-scripts"` și `srcdoc`, fără originea aplicației),
  cu `HostApi` v1 prin `MessagePort`. **CSP-ul are `blob:` și amprenta încărcătorului (`shared/cadruExtensie.ts`) în
  `script-src` și `https:` în `connect-src`** (acordul owner-ului): o schimbare a textului încărcătorului cere amprenta nouă
  (`test/unit/csp.extensii.test.ts`). Butonul Extensii stă lângă marcă; spațiul extensiei ia locul pânzei, iar acțiunile
  documentului nu rulează cât e deschis. **cvs2 nu importă din `extensii/` decât `extensii/api.ts`** (regula
  `cvs2-fara-extensii`), iar o extensie nu importă din cvs2 (`extensia-doar-api`). O extensie se împachetează cu `node
  scripts/impacheteaza-extensie.ts <dosar>` (tipurile se șterg cu `stripTypeScriptTypes` din Node: TypeScript 7 n-are API de
  transpilare). **Pornirea 98,9 (cu ușa 102,4 / 110 kB), totalul 460,6 / 500.**
  **Stocarea extensiilor și permisiunile (ADR 0128, felia 3.Xb)** gata pe 03.11: permisiunea `stocare` (catalogul din
  `src/extensii/pachet.ts`, arătat la instalare), `host.stocare` peste `host.cere`, în IndexedDB (`cncvs2-extensii` v2,
  `date` și `marimi`): doar JSON sau octeți, 4 MB o valoare, 16 MB și 1 000 de chei pe extensie; scoaterea șterge datele.
  **Senderul în `HostApi` vine după unirea lui 13.A↑ în `main`** („Întâi 13.A în main”), ca felia 3.Xc: extensia devine o
  fereastră a aranjamentului (ADR 0132), iar „Lucrarea primită” trece în fereastra Mașina.
  **Planificatorul Trenuleț ca extensie (ADR 0129, felia 3.Ta)** gata pe 03.11: sursele v18 stau în
  `extensii/trenulet/sursa/`, neschimbate, cu testele lor de referință (`node extensii/trenulet/sursa/teste/referinte.js
  --compara`, 0 diferențe). **De acum, planificatorul se schimbă în repo, nu în `Apps/Trenulet/`.** `node
  scripts/construieste-trenulet.ts` face ce făcea `build.py`, fără Python: pagina de sine stătătoare (octet cu octet ca v18)
  și pachetul `.tmp/extensii/trenulet-<versiune>.zip`. Intrarea (`extensii/trenulet/intrare.ts`) îi dă paginii, prin
  `HostApi`, `window.claude` (`db`, `downloads`), `localStorage`, atributele `style` prin CSSOM și scripturile clasice.
  Permisiunea nouă `descarcari` (`descarcari.salveaza`): cvs2 descarcă din pagina lui, doar tipurile din lista albă, cel
  mult 64 MB. Încărcătorul și CSP-ul nu s-au schimbat. „Trimite la cvs2” și previzualizarea 3D nu merg încă din extensie.
  **Pornirea 98,9 (cu ușa 102,4 / 110 kB), totalul 462,6 / 500.**
  **Fereastra extensiei și senderul prin `HostApi` (ADR 0160, felia 3.Xc)** gata pe 03.11, după `main` (cu
  13.A↑) adus în ramură: o extensie deschisă are fereastra ei, cu fila după cele ale aranjamentului (`#loc-fila-extensie`,
  pusă de gazdă, nu în `aranjament.ferestre`) și ×; Proiectarea acoperită urmează ADR 0132 §3. **Permisiunea `masina`,
  oprită pe live:** `host.masina` dă starea la fiecare schimbare, `incarca` (verificările lui „Fișier…”), `porneste` și `reia`
  după confirmarea omului (`ConfirmareMasina`, butonul activ după o secundă), `pauza` și `opreste` direct, `trimite` prin
  dialogul primirii. **Logica senderului pentru extensii stă în `src/app/masinaExtensii.ts` (`invelisMasina`), fără React;**
  fereastra Mașina doar o leagă și o pune în semnalul `masinaPentruExtensii` (`src/app/lucrare.ts`). Pornirea judecă
  `refuzStart` din flux, ca evenimentul `start`. Încărcătorul are `host.masina` și `host.descarcari`, deci amprenta nouă în
  CSP. „Trimite la cvs2” merge din planificator, printr-o fereastră imitată în `intrare.ts` (pachetul 18.1.0).
  **Pornirea 100,6 (cu ușa 104,1 / 110 kB), totalul 471,6 / 500.**
  **Planificatorul adaptat pentru cvs2 (ADR 0161, felia 3.Tb)** gata pe 03.11: intrarea pune `window.cvs2` (cu senderul doar
  când e deschis extensiei), iar sursele rămân aceleași pentru claude.ai, copia de pe calculator și extensie. **Sursele
  planificatorului n-au atribute `style`** (o probă le oprește): clasele din `head.html` țin locul lor, culorile din date
  (`data-fundal`) se pun prin CSSOM, iar adaptorul care copia atributele a plecat. În exportul CNC, „Pe mașină, prin cvs2”
  folosește `host.masina`. **`referinte.js --compara` e în poarta unitară** (`trenulet.referinte.test.ts`, ~30 s): o
  schimbare a motoarelor (G-code, LEGO, CNC) cere referințe noi, explicate. Pagina de sine stătătoare nu mai e v18 octet cu
  octet (dovada aceea rămâne pe `754319b`). Pachetul 18.2.0. Cifrele aplicației nu se schimbă (sursele sunt doar în pachet).
  **Sursele planificatorului în TypeScript (ADR 0162, felia 3.Tc)** gata pe 04.11: cele șase surse sunt `.ts`, scripturi
  clasice (nu module), cu proiectul lor de tipuri (`extensii/trenulet/sursa/tsconfig.json`, aceleași reguli stricte), pe care
  rădăcina îl exclude, iar `npm run typecheck` și `trenulet.tipuri.test.ts` îl verifică. **Construcția și `teste/incarca.js`
  șterg tipurile (`stripTypeScriptTypes`):** în pagină și în pachet ajunge JavaScript. `globale.d.ts` declară Cavalier,
  earcut, three.js (doar tipuri), `window.claude` și `window.cvs2`. Un nume global nou al unei surse se întoarce ca `var` din
  funcția ei închisă. Unde codul presupune o valoare, stă un `!`; o gardă adevărată schimbă codul și cere proba ei.
  `build.py` a plecat din repo.
  **three.js în pachetul extensiei (ADR 0163, felia 3.Td)** gata pe 04.11: `vendor/three.min.js` e r128 de pe cdnjs, octet
  cu octet (amprenta SRI fixată în `trenulet.test.ts`), cu `three.LICENSE`; în pachet stă ca `js/three.js` (și
  `licente/three.txt`), dar nu în pagina de sine stătătoare. `window.cvs2.three()` îl aduce din pachet la prima intrare în
  3D, ca script clasic din `blob:`: în cvs2, atelierul are vederea 3D. CSP-ul nu s-a schimbat. O versiune nouă de three.js
  cere acordul owner-ului pentru descărcare și amprenta nouă în probă. Pachetul 18.3.0.
  **Pluginul ca parte din cvs2 (ADR 0164, felia 3.Xd)** gata pe 04.11: cadrul primește și `color-scheme` (tema aleasă în
  cvs2) și fonturile (`JETOANE_TEMA`, 16); planificatorul pune `data-gazda="cvs2"` și `data-theme` și își leagă de ele
  suprafețele, textul, marginile, roșul, inelul de focus și fonturile (masa, lemnul, cărămizile, verdele și butoanele
  principale rămân ale lui). Permisiunea `cont`: `host.cont` (conectat, numele, planul de la zi; fără adresă, uid sau
  parolă), în context, schimbat pe loc (`src/extensii/cont.ts`). `host.nesalvat` și `host.laInchidere`: × (și altă
  extensie, o versiune nouă) cere întâi salvările extensiei, cel mult 5 s, și întreabă doar ce rămâne nesalvat;
  reîncărcarea, prin `beforeunload`. În planificator, o salvare amânată nouă trece prin `window.cvs2.amana`. Încărcătorul
  are amprentă nouă (politica CSP neschimbată). Pachetul 18.4.0.
  **Planificatorul în engleză (ADR 0165, felia 3.Te)** gata pe 04.11: `planificator/limba.ts` (primul script) dă limba lui
  cvs2 și `tr`; româna rămâne în cod, engleza vine din `planificator/texte.en.json` (doar în pachet, adus doar în engleză):
  `tr` pentru textele cu valori și cele din afara paginii (README-uri, mesajele motoarelor; context pentru cuvintele cu două
  sensuri, `tr("placă", "pat")`), iar textele fixe se traduc pe pagină (`Limba.urmareste`), doar ca noduri de text întregi:
  un cuvânt lipit de o valoare trece prin `tr`. Un text nou cere cheia lui: `node scripts/texte-trenulet.ts`, apoi
  traducerea; `trenulet.engleza.test.ts` cade până atunci (și la un text lipit de valori fără `tr`). La o limbă nouă, pagina își
  salvează lucrul și cere `host.reporneste()` (nou; cel mult o dată la 2 s, cererile dese adunate). G-code-ul, numele de
  fișiere și antetele STL rămân în română. Pachetul 18.5.0.
  **Formele între cvs2 și extensii (ADR 0166, felia 3.Xe)** gata pe 05.11: permisiunea nouă `forme`. Din desen spre
  extensie, doar ce trimite omul: acțiunea `extensii.trimite-selectia` („Trimite la <extensie>”, în bara selecției și în
  paletă, arătată doar cât e deschisă o extensie care primește forme); contururile vin din `src/extensii/formeSelectie.ts`
  (în mm ai foii, arcele la cel mult 0,02 mm, plafoanele 10 000 / 200 000), la `host.forme.laPrimire`. Din extensie spre
  desen, `host.forme.propune(nume, date)` (SVG / DXF, serviciul `src/extensii/forme.ts`): fereastra Importă, pe Proiectare,
  cu „Propus de <extensie>”; nimic fără „Importă”. În planificator: fila „Din cvs2” a atelierului (`dinCvs2` în motorul
  LEGO: găurile după cum stau contururile unele în altele) și „În desenul cvs2” la plăcile exportului. Încărcătorul, cu
  amprentă nouă. Pachetul 18.6.0.
  **Numele pluginului: Easy 3Draw (ADR 0167, felia 3.Tf)** gata pe 05.11: numele afișat (manifestul, 18.7.0, și
  planificatorul: titlul, antetele README-urilor, sfatul filei „Din cvs2”, `de_la.aplicatie`), același în ambele limbi, în
  `PASTRATE`. Id-ul rămâne `trenulet` (de el țin rândul instalat și datele: 18.7.0 peste 18.6.0 îi ia locul, cu circuitele),
  la fel numele tehnice (pachetul, dosarul, scripturile) și antetul G-code-ului (amprentele v18). Verificarea românei rămase
  nu mai scutește „Trenuleț”.
  **Înălțimile pieselor LEGO, la zecimi, în profilul imprimantei (ADR 0168, felia 3.Tg)** gata pe 08.11, în `main`, cu
  implicitele alese de owner („Defaults 1.9 / 2.1”): înălțimea știftului (1,9 mm) și adâncimea locașului de sub piesele pline
  (2,1 mm, cu bifa „Urmează știftul (+ 0,2)”), cu − / + la 0,1 mm, în fiecare imprimantă, lângă variantele de la calibrare
  (Setări și fila Calibrare); cinci plăci de calibrare 2 × 2 cu știfturi de 1,7–2,1 mm. **Regulile înălțimilor stau doar în
  `Lego.inaltimi(profil)`** (zecimile, marginile, legătura, implicitul pentru ce nu e număr): atelierul citește profilul prin
  ea și îi dă motorului rezultatul, iar `trenulet.inaltimi.test.ts` ține implicitele atelierului egale cu ale motorului.
  **Referințele v18 rulează cu înălțimile lui v18 fixate** (`V18` în `referinte.js`), deci apără restul geometriei; o
  schimbare a înălțimilor implicite nu le atinge. Pachetul 18.8.0, din bibliotecă. Cifrele aplicației nu se schimbă.
  **Documentația admin (ADR 0048)** gata pe 20.10: în `/admin`, fila Roadmap (etapele pe săptămâni, feliile, plăcile, ce
  așteaptă de la owner, cu starea dedusă la fiecare build din fișe) și fila Documentație (planul, fișele, ADR-urile),
  generate în `dist/documentatie/`, doar online; cititorul de markdown comun e `src/docs/` (îl refolosește documentația live).
  **Personalul (ADR 0049, adus din etapa 14)** gata pe 20.10: rolurile custom ca bife din catalogul de permisiuni
  (`shared/personal.ts`; `owner` fix, singurul care administrează), invitațiile pe e-mail, conturile create de owner cu link
  de parolă, fila Personal și fila Cont (un singur cont pe adresă, metodele legate). Treptele `support` / `admin` nu mai dau
  nimic; o permisiune nouă = cod + regulă + probă.
  **Sugestiile personalului (ADR 0107, felia 14.B↑, adusă din etapa 14)** gata pe 29.10: fila Sugestii din `/admin`;
  „Sugestii: scrie” (omul scrie o sugestie, își vede sugestiile și decizia, le editează cât n-au decizie) și „Sugestii: citește
  toate”; decizia e doar a owner-ului (acceptată, amânată, respinsă, în lucru, făcută, cu o notă), prin callable-ul `sugestii`
  (auditul în tranzacție, pe versiunea văzută, cel mult 20 pe om pe zi); regulile dau doar citirea, fără index compus.
  **Sugestia din editor (ADR 0111, felia 14.B↑b)** gata pe 30.10: din 02.11, rândul „Trimite o sugestie…” din meniul contului
  (ADR 0120; doar în afara live, fără `?test`),
  deschide fila Sugestii (`/admin#sugestii`) întâi, în clic, apoi lasă în browser poza planșei, micșorată ca JPEG sub 400 kB
  (`src/app/SugestieDinEditor.ts`, `src/app/pozaSugestiei.ts`: IndexedDB și un canal BroadcastChannel; editorul nu încarcă
  Firebase); fila o atașează sugestiei noi, iar serverul o ține în `sugestii/{id}/poze/plansa` (doar `get`, de cine poate
  citi sugestia). Bucățile ei sunt doar online (`DOAR_ONLINE`), cu plafonul lor de 8 kB, în afara totalului.
  **Utilizarea aplicației (ADR 0262, feliile A.8a și A.8b ale liniei adminului)** gata pe 23.11, în sesiunea cloud a
  liniei, unită în `main` pe 23.11 (`5325b8fe`): editorul înregistrează acțiunile registrului (cu sursa gestului și
  rezultatul), ferestrele și unealta și le trimite în loturi, doar cu contul deschis, prin callable-ul `utilizare`
  (`functions/src/utilizare/`); colectarea e pornită pentru toți cei cu cont și e spusă în nota de confidențialitate;
  setările (`setari/utilizare`) le schimbă doar owner-ul, din fila Setări. **Un fel nou de eveniment intră întâi în lista
  albă din `shared/utilizare.ts`:** serverul reface evenimentul doar din câmpurile felului lui și aruncă restul, numărat.
  **În pornire stau doar sursa gestului și tamponul** (`src/app/utilizare.ts`); înregistratorul (`src/app/utilizareLot.ts`)
  are bucata lui, iar trimiterea o pune editarea, prin bucata contului: **un `import('./PanouCont.tsx')` din pornire scoate
  o bucată nouă, comună.** Tipurile comune stau în `utilizareTipuri.ts` (regula `fara-cicluri` numără și importurile doar
  de tipuri). **Legate de cont, evenimentele sunt date personale (GDPR): de verificat juridic înaintea live-ului** (ADR
  0262 §3). **Pornirea 109,2 kB (cu ușa 113,7 / 115; cu Atelierul 114,0), totalul 784,6 / 800, `/admin` 130,3 / 200,
  contul 30,0 / 32.**
  **A.8c și A.8d (dialogurile, clicurile fine, derularea și zoom-ul; calculele lungi, mașina și imprimanta)** gata pe
  23.11, unite în `main` pe 24.11 (`80d3eb70`): clicul pe un control pleacă doar cu numele lui din cod (`numeControl.ts`),
  iar numele sunt strânse în `src/app/catalogControale.ts`; un nume făcut din textul omului (al unei foi, al unui font) nu
  pleacă niciodată. **Un atribut de nume nou, scris de mână pe un control al editorului, cere `node
  scripts/catalog-controale.ts --scrie`** (altfel cade `test/unit/utilizare.catalog.test.ts`, din poarta rapidă); la o
  ciocnire în fișierul generat, se scrie din nou, nu se rezolvă de mână. La unirea a două linii care au pus controale,
  catalogul se scrie din nou pe ramura de unire. Totul se prinde din pagină, în bucata înregistratorului
  (`src/app/utilizareDom.ts`), nu în pornire. Felurile `calcul` (durata și mărimea în trepte, prin
  `src/jobs/observatorCalcul.ts`), `masina` și `imprimanta` pleacă fără nume, adrese, G-code sau valori exacte. **Utilizarea
  nu schimbă niciodată un calcul:** un document stricat sau un ascultător care aruncă îl lasă cum era. **Evenimentele
  mașinii se scot din două stări văzute la rând (la redesenare, nu la fiecare pas al fluxului):** o lucrare scurtă,
  ajunsă la capăt între două redesenări, e spusă tot „pornită”, întâi (`src/app/utilizareMasina.ts`; reparația din
  24.11, după completul de noapte căzut pe emulatoare). Urmează A.9
  (sumele zilei, jobul de noapte și fila Utilizare), A.10, A.11, apoi A.7. **Pornirea 109,4 kB (cu ușa 113,9 / 115; cu
  Atelierul 114,2), totalul 799,6 / 900, `/admin` 131,3 / 200, contul 30,0 / 32.**
  **A.9a și A.9b (sumele zilei, jobul de noapte și fila Utilizare)** gata pe 24.11, unite în `main` pe 24.11 (`95dddbe0`):
  jobul `agregaUtilizarea` (02:30, ora României, cu marcajul lui, judecat de Diagnoza și de Azi) adună ieri și
  alaltăieri în `utilizareZi/{zi}`, fără conturi: oamenii distincți stau într-o schiță HyperLogLog, deci sunt
  aproximativi („≈”). Permisiunea „Utilizare: citește” dă citirea sumelor; loturile nu le citește nimeni. Fila
  **Utilizare** din `/admin` (grupul Produs, după Sugestii; bucata `FilaUtilizare`, doar online, cu plafonul ei de 25 kB)
  arată, pe 7, 30 sau 90 de zile și pe clienți, personal sau toți: oamenii activi, sesiunile, programele exportate,
  refuzurile; cele mai folosite acțiuni; ce nu se folosește (din catalogul acțiunilor generat la build,
  `documentatie/actiuni.json`); frecările; duratele calculelor. **Probele filelor Azi și Personal numără joburile și
  permisiunile (4 și 12), iar probele barei numără filele:** un job, o permisiune sau o filă nouă a adminului le
  schimbă. **`/admin` 133,2 / 200 kB; pornirea și totalul, neschimbate (109,4; 799,6 / 900).**
  **A.10 și A.11a (fluxurile; pașii dinaintea unei erori)** gata pe 24.11, unite în `main` pe 24.11 (`7f6f4069`): jobul
  de noapte scrie și fluxurile zilei (`fluxuri`, în `shared/utilizareZi.ts`): secvențele de 3 și 4 acțiuni reușite la
  rând și pâlnia drumului principal (deschiderea, desenul sau importul, rolul, exportul G-code, lucrarea pe mașină);
  fila Utilizare le arată, cu durata unei sesiuni. Raportul unei erori poartă ultimii pași ai omului dinaintea ei
  (implicit 30, din Setări; 0 îi oprește), fără nimic din desen, iar fila Erori îi arată. **Pașii se iau în clipa
  erorii** (`pasiAcum`, din `src/app/utilizare.ts`, dat raportorului în `main.tsx`), nu la trimitere. **Verificarea lor stă în
  `shared/pasiEroareVerificare.ts`** (serverul și adminul), nu în `shared/pasiEroare.ts`: altfel bucata raportorului
  aduce tot contractul utilizării. **Un fel nou de eveniment cere rândul lui și în `FELURI_PAS`** (compilatorul o
  spune). **Pornirea 109,6 kB (cu ușa 114,1 / 115; cu Atelierul 114,4: mai sunt 0,6 kB), totalul 800,1 / 900,
  `/admin` 135,0 / 200.**
  **A.11b–A.11e (pașii la raportare, cronologia unui om, sesiunea raportării, disocierea)** gata pe 24.11, unite în
  `main` pe 24.11 (`8ccb66e8`): în „Raportează o problemă…”, bifa **Atașează ultimii pași din aplicație** (nebifată
  implicit; pașii se iau la deschiderea ferestrei), arătați în fila Tichete; permisiunea nouă **„Utilizare: sesiuni”**
  dă **Activitatea** unui cont (fila Utilizatori, doar la „Arată activitatea”) și **Sesiunea raportării** (fila
  Tichete): citirea trece prin server (funcția `utilizare`), care cere permisiunea, trece evenimentele încă o dată prin
  lista albă și scrie fiecare citire în audit; **Desparte utilizarea de cont…** (cine administrează conturile, la
  cererea omului, printr-un tichet) pune un pseudonim aleator pe tot ce s-a strâns și pe ce vine, iar legătura cont →
  pseudonim stă doar pe server (`utilizareDisociate`, fără regulă, deci închisă oricui; nu se desface din aplicație).
  A.11 e încheiată. **Catalogul are 13 permisiuni** (proba matricei rolurilor le numără). **`/admin` 137,9 / 200,
  contul 30,1 / 32; pornirea, neschimbată de aceste felii.**
  **A.7 (adminul pe telefon, ADR 0260 §7)** gata pe 24.11, unită în `main` pe 24.11 (`458befb9`): sub 640 px, `/admin`
  are jos o bară cu Azi, Erori și Tichete (doar cele pe care rolul le vede, cu numerele lor) și „Mai mult”, iar restul
  filelor stau într-un sertar (☰ din antet sau „Mai mult”; îl închide o filă aleasă sau Escape); un tichet se citește
  și primește răspuns pe telefon, iar proiectul atașat se descarcă doar de pe calculator. Nimic pe server. **Cu ea,
  linia adminului e încheiată** (ADR 0260: A.1–A.7; ADR 0262: A.8–A.11); o felie nouă pornește la cuvântul owner-ului.
  **`/admin` 138,2 / 200.**
  **3.At (fila Setări din `/admin`: mesajul salvării după citirea de după)** gata pe 24.11, scrisă de sesiunea
  principală (linia adminului fiind încheiată), unită în `main` pe 24.11 (`cadac6c3`): după „Salvează”, cele trei
  formulare ale Setărilor (conturile, utilizarea aplicației, răspunsurile rapide) arată mesajul abia când sosește
  citirea de după, din care formularul se umple din nou; până atunci rămân ocupate. **Un formular al adminului care se
  umple din nou din citirea de după salvare își ține mesajul până la ea (`useMesajDupaCitire`,
  `src/admin/setari/dupaCitire.ts`), iar o probă care scrie într-un formular după o salvare așteaptă întâi mesajul.**
  **Riglele, ghidajele, lipirea și alinierea (ADR 0050, aduse din etapa 6)** gata pe 20.10: ghidajele pe foaie
  (`foaie.ghidaje`, fără schemă nouă), lipirea pură (`src/geom/lipire.ts`), alinierea (`src/geom/aliniere.ts`), totul la
  cerere după prima randare (`src/app/Editare.tsx`); pornirea 99,4 / 100 kB cu ușa (foarte strâmt). **Uneltele de desen
  prin tragere (ADR 0051)** gata pe 20.10, în același modul: dreptunghi, cerc, elipsă, linie, poligon, cu lipirea și
  tastele lor (V, R, O, E, L, P).
  **Unealta Arc (ADR 0051, completarea din 30.11; felia 6.X↑)** gata pe 30.11, în sesiunea principală, pe `wip/6.X-arc`,
  unită în `main` pe 30.11 (`d66dcb58`), la cererea owner-ului („Si vreau si o unealta care sa faca arc de cerc.”): Arc
  (A), în bară, după Linie, pus din trei clicuri; prin trei puncte (capetele, apoi un punct de pe arc; Shift:
  semicercul) sau din centru (centrul, începutul, sfârșitul; arcul urmează mausul, Shift: pași de 15°), felul ținut în
  browser (`cncvs2.arc-fel`). Arcul e o cale deschisă cu un segment-arc, cu originea în primul capăt; peste 180°, două
  arce egale (bulge cel mult 1). Partea pură în `src/app/arcCalcul.ts`, gestul în `src/app/UnealtaArc.tsx`. **O unealtă
  nouă în bară schimbă probele care numără uneltele** (`taste-unelte.spec.ts`, `atelier.spec.ts`,
  `bara.randuri.spec.ts`, `manual.test.ts`: ușile 124).
  **Transformările și bara de sus (ADR 0052)** gata pe 20.10: mânerele de scalare și rotire pe selecție (`document.transforma`,
  scalarea exactă a geometriei sau refuzul cu motiv; mânerele sunt doar desen, lovitura e geometrică), Alt inversează lipirea,
  uneltele, Lipire, Grilă și alinierea (sub-bară) în bara de sus, raza cercului. **Unealta Transformare, extensia barei și
  editarea formelor după plasare (ADR 0053)** gata pe 20.10: mânerele doar cu unealta Transformare (S); alinierea în extensia
  barei de sus (`#loc-extensie`), strânsă spre stânga la cerere; panoul editează dreptunghiul, cercul, poligonul și elipsa
  (`document.forma`, recunoscute din geometrie, `src/model/formeParametrice.ts`). Pornirea 99,8 / 100 kB cu ușa: ~0,2 kB rămași.
  **Oglindirea (ADR 0054)** gata pe 20.10: orizontal / vertical (Shift+H / Shift+V) din extensia barei, exactă, prin
  reflexia în matricea rădăcinii piesei (`document.transforma`); ce se taie e oglinda (probat pe programul de tăiere).
  **Lipirea mânerelor (ADR 0055)** gata pe 20.10: mânerul de scalare se lipește de ghidaje, foaie, forme și grilă, exact
  pe țintă, doar pe axele pe care le scalează (`transformareManerLipita`).
  **Roadmap-ul în engleză (ADR 0056)** gata pe 24.10: fișele rămân în română, traducerea stă în `docs/traduceri/roadmap.en.json`
  (cheia = amprenta textului român); build-ul scrie și `documentatie/roadmap.en.json`; antetul `/admin` are RO / EN. **Un rând nou
  în fișe (o felie, o cerere, un ADR) cere traducerea în același commit:** `npm run traduceri`, apoi `en` completat (proba din
  nivelul rapid cere zero lipsuri).
  **Aranjamentele, feliile 28.1↑a–28.1↑d (ADR 0250 §1–§7),** în worktree-ul `aranjamente` (ramura
  `wip/28.1-aranjamente`): 28.1↑a (alegerea și densitatea), 28.1↑b (fereastra Aspectul) și 28.1↑c (Atelierul pe
  Proiectare, adus la cerere) unite în `main`; 28.1↑d (tăierea din butoane mari, „Trimite la mașină”) gata pe 18.11,
  neunită.
  - Cheia e `cncvs2.aranjament`, ca JSON `{ v: 1, aranjament, densitate }`, citită în `src/ui/alegereAranjament.ts`;
    `main.tsx` pune `data-aranjament` și `data-densitate` pe `<html>`, lângă temă.
  - **Un aranjament nou intră în `src/ui/incarcaAranjament.ts`** (încărcătorul lui; datele într-un modul fără CSS, ca
    `aranjamentAtelier.ts`, bucata cu CSS-ul ca `atelier.ts`); o alegere ținută a unuia care lipsește dă Insule, fără
    s-o șteargă. App ține aranjamentul în stare (`alegeAranjament`), fereastra Aspectul îl schimbă pe loc.
  - Fereastra Aspectul (`src/app/Aspectul.tsx`, la cerere): din meniul contului (rândul `aspect`) și din paletă
    (`vedere.aspect`, în `ORIUNDE`).
  - Densitatea mare: `--tinta` 48 px, 56 la atingere. Numele uneltelor (`.nume-unealta`) sunt ascunse în Insule.
  - **Pe telefon nu mai lucrăm la desen** (ADR 0250 §7, schimbat pe 18.11): ce merge azi nu se strică; fluxul
    telefonului, „proiectele mele → Trimite la mașină”, vine cu linia Proiectelor, după proiectele în cont.
  - Felul tăierii din panou e în datele aranjamentului (`taierea`: `lista` sau `butoane`); calculul butoanelor stă în
    `src/app/taiereButoane.ts`. „Trimite la mașină” e acțiunea `export.trimite` (registrul exportului): App deschide
    fereastra exportului cu butonul ei și duce programul în Mașina (`duInMasina`, ca „Deschide în Mașina”).
  - Rolurile din butoane: trei pe rând doar unde încap și cu fontul lat; sub 16,25rem de grilă, câte două, iar
    incrustațiile și rolurile omului pe tot rândul (`atelier.css`; completul roșu pe `0905a07a`). **O grilă de butoane
    cu nume se probează și cu fontul lat** (Verdana aici; pe Linux, `system-ui` e lat).
  - După 28.1↑d, pe unirea cu `main` `e88dbc1e` (28.1↑c unită, 10.3↑m, 11.3↑b, 12.1↑f-2, 25.6↑, A.1): pornirea 107,1 kB
    (cu ușa 111,1 / 115), totalul 730,2 / 800 (creșterea vine din `main`); bucata Atelierului 0,31 kB, cu pornirea și
    ușa 111,4 / 115. Felia singură, față de baza ei: pornirea +0,1, totalul +1,1.
  - **Felia zoomului (28.1↑e)** gata pe 05.12, într-o sesiune cloud nouă a liniei (ramura `wip/28.1e-zoom`), unită în
    `main` pe 05.12 (`42d601fe`), la „porneste si celelalte sesiuni” al owner-ului: zona nouă `panza` a aranjamentului
    (grupuri în colțurile zonei libere) și controlul `ajutoare`; în Atelier, Lipire și Grilă cu nume sus-stânga, +, − și
    „Arată toată foaia” jos-dreapta; acțiunile `vedere.mareste` / `vedere.micsoreaza` (în jurul mijlocului zonei libere,
    și în paletă); două degete pe pânză în orice aranjament (`src/canvas/douaDegete.ts`, la cerere): primul deget
    primește `pointercancel`, deci **o unealtă nouă care ține o tragere cu ascultători pe fereastră ascultă și
    `pointercancel`** (Cote nu-l asculta: reparat după recenzie). Cutia `.pe-panza` stă în `.lucru`, sub meniul de clic
    dreapta și bara selecției, și se ascunde în vederea 3D. Ce a făcut o unealtă chiar la apăsare (un punct pus) rămâne
    după gest. Pornirea +0,7 kB, totalul +1,4 kB.
  - **28.1↑f (foaia potrivită ocolește pastilele, meniul de clic dreapta pe `body`)** gata pe 12.12, unită în `main` pe
    12.12 (`8dcdb2a0`, PR-ul `#190`): în Atelier, prima vedere și „Arată toată foaia” ocolesc pastilele Lipire și Grilă
    (grupul `ajutoare`, `data-ocolit-potrivirea`), deci rigla de sus nu mai începe sub ele; meniul de clic dreapta stă
    pe `body`, peste bare și panouri, și la 1280 × 720 își arată toate rândurile. Alegerile liniei, la owner: zoomul
    neocolit, foaia sub pastile pe telefon, meniul prin portal. Proba meniului pe telefon
    (`atelier.potrivire.spec.ts:120`) a căzut o dată sub încărcare: linia o caută la rădăcină.
  Restul etapei cere o placă tăiată.

**Regulile de proces din plan, pe scurt** (detaliile: `PLAN.md` §4–§5):
- **Feliile:** felia = ~½ zi activă, cu commit și cu proba scrisă înaintea funcției. Feliile se aleg doar din etapa
  curentă; fișa etapei se scrie în `docs/etape/etapa-NN.md`.
- **Depășirea:** la peste 1,5 × bugetul, felia se parchează pe o ramură WIP, întrebarea intră în lista grupată pentru
  owner, iar lucrul continuă cu o felie independentă. Oprire completă doar pentru o felie care mișcă mașina, sau la a
  doua depășire din aceeași etapă.
- **Placa de probă** închide etapa. Live doar după placă și cu confirmarea owner-ului. Recalibrarea vine după etapa 3,
  apoi la fiecare etapă.
- **Începutul fiecărei sesiuni:** starea lui `main` și a ultimei rulări de noapte din CI. Nicio rulare de noapte în
  26 h = roșu. Un CI roșu pe `main` e incidentul numărul unu.
  - Comenzile: `gh run list --workflow rapid.yml --branch main --limit 1` și
    `gh run list --workflow complet.yml --limit 1`.
  - **O felie a rapidului are 15 minute** (din 24.11; înainte 10): împărțirea fișierelor pe felii se mută la fiecare
    fișier de test nou. Oracolul rampelor, care ținea singur peste 6 minute, e împărțit din 24.11 în șase fișiere
    (`intrari-rampa.corpus.<n>.oracol.test.ts`, prin `test/unit/ajutor-intrari-rampa-corpus.ts`); la fel, în câte
    patru, proba căilor netede din multe cubice (`cale.recenzie.cubice.<n>.test.ts`) și echivalența porții de dinainte
    de ADR 0032 (`degajari.poarta.<n>.oracol.test.ts`). **O probă pe corpus care trece de un minut se împarte la fel,
    pe părți ale corpusului, cu `test/unit/ajutor-parti.ts`: câte un fișier pe parte, pragurile pe părți (suma lor cel
    puțin cât pragul întreg) și proba care păzește împărțirea. O listă de otrăvuri care numea fișierul întreg primește
    și fișierele părților.** Un rapid
    „cancelled” pe o singură felie, la limită, e împărțirea sau un runner lent, nu un test agățat: se citește jurnalul
    feliei (ultimul fișier tipărit e cel dinaintea celui lent) și se compară suma duratelor probelor cu o rulare normală.
    **Din 22.12 (3.Bl), feliile rulează doar probe:** tipurile, regulile de import, build-ul determinist și licențele au
    jobul lor, `verificari`; un pas nou de o singură dată intră acolo, nu într-o felie. Înaintea unirii se citesc și rapidul, și completul ramurii de unire.
  - Local, tot nivelul rapid: `npm run rapid`. E2e-ul în Edge: `npm run build && npm run e2e`. `npm run e2e` rulează
    întâi proiectele `edge` și `edge-pwa`, apoi, pe un singur lucrător, `edge-timp` (probele cu praguri de timp,
    `*.viteza.spec.ts`, felia 3.Bb): rulate în paralel cu probele grele, timpul lor crește de câteva ori. **O probă din
    browser care ține în CI peste 15 s își spune limita (`test.setTimeout`), cu motivul lângă ea** (3.Ba). Limita
    job-ului complet e 120 de minute (din 29.11). **O probă care măsoară bara de sus sau dă hover pe un buton al ei
    așteaptă întâi modulul editării** (`.insula.bara [data-editare="lipire"]`): butoanele carcasei („Importă”,
    „Exportă”) se văd înaintea lui și se mută la dreapta când editarea își pune uneltele în bară (3.Bd, după completul
    roșu de pe `main` din 30.11).
  - Funcțiile, regulile și pagina `/admin` pe emulatoare: `npm run test:emulator` (Java ≥ 21: pe mașina asta, JBR-ul din
    Android Studio, ales de script; în CI, în nivelul complet).
  - Sugestiile personalului acceptate de owner: `node scripts/sugestii.ts` (cele de făcut și cele în lucru, cu nota lui;
    `--toate` pentru restul; ADR 0107 §7). O sugestie acceptată intră în propunerile de felii, în lista grupată pentru owner.
  - Bancul vizual (2.9, `PLAN.md` §4.5): `npm run build && npm run banc` scrie `dist/banc/` (poza, cifra, martorul);
    publicat odată cu aplicația, la `/banc/` pe instanța de test. Otrăvurile: `scripts/otravuri.py`, `docs/otravuri.md`.
- **O felie care mută sau rescrie cod își mută și otrăvurile** (din 23.12, felia 3.Br): poarta (`scripts/otravuri-poarta.py`,
  rulată de `test/unit/otravuri.poarta.repo.test.ts`, deci în rapid) cade la o otravă nou VOID; cele vechi stau în
  `test/otravuri/void-cunoscute.txt`, care doar scade.
- **Cârligul `.claude/hooks/fara-add-all.ts`** refuză `git add -A` / `--all` / `-u` / `.` și `git commit -a` în
  sesiunile deschise în `cncvs2`. O sesiune deschisă din `Apps` nu-l încarcă, deci acolo regula rămâne disciplină.
- **O singură sesiune scrie în repo** la un moment dat; celelalte lucrează în worktree-uri sau doar citesc.
- **DEVLOG-ul e scurt:** `Started` / `Completed`, cu promptul exact și modelul.
- **Fișele și ADR-urile alimentează roadmap-ul și documentația din `/admin`** (ADR 0048), generate la fiecare build. Tabelele
  lor se țin în forma citită de poartă: „Feliile” (`| # | Felia | …`), „Jurnalul feliilor” (`| # | Started | Completed |
  Treceri | Nota |`, câte un rând pe felie, cu `Completed` la final), „Ce îi trebuie owner-ului” (`| Ce | Pentru | Termen |`),
  indexul ADR (un rând pe fiecare fișier); rândurile încep și se termină cu `|`, fără rânduri goale în tabel. O placă tăiată
  primește în fișa ei `**Tăiată:** zz.ll.aaaa`. Un tabel care nu se mai poate citi oprește build-ul, cu fișierul și motivul.

## Surse

- Prompt-ul de pornire, exact: `docs/PROMPT-START.md`.
- Deciziile de arhitectură: `docs/adr/`, citite înainte de a redeschide orice decizie. Portarea din codul vechi:
  `docs/PORTARE.md`.
- Planul: `C:\Users\besli\Desktop\MyWork\Apps\PlanNou-CNC\Plan-CNC-Studio-2.pdf`, aceleași date structurat în
  `CERCETARE-DETALIATA.json` (secțiunile `old`, `spec`, `ref`, `arch`). Se citesc de acolo, nu se
  copiază aici. LECTII.md le verifică, nu le ia de bune.
- Proiectul vechi, **referință, nu șablon**: `C:\Users\besli\Desktop\MyWork\Apps\CNCVectorStudio`, GitHub
  `AndreiBesliu/CncVectorStudio`. Algoritmii verificați acolo (G-code, offset, V-carve, inlay, import, sender,
  simulare) se pot porta după ce owner-ul a văzut ce și de ce. Arhitectura nu se copiază.
- Pragul: `ACOPERIRE-ARTCAM-DESKPROTO.md`. Se ține la zi: Stare (de făcut / în lucru / făcut) + Commit pe
  fiecare rând. **Nimic nu iese din listă fără decizia owner-ului.** ArtCAM și DeskProto sunt referință
  funcțională: fără cod, interfață, texte sau clipart copiate, fără reverse engineering. Carveco se ignoră.

## Reguli de lucru

- **Corectitudinea se demonstrează.** Tot ce mișcă mașina (CAM, G-code, sender) se verifică cu oracole fizice
  (simularea tăierii) și cu valori calculate pe hârtie. Invariante fixe: niciodată mai adânc decât pasul pe
  trecere; freza nu intră greșit în piesă. În 3D: creasta măsurată și suprafața rezultată față de model, în
  toleranță. Mutații (otrăvuri) țintite, pe modulele critice, în fundal. Restul: teste normale + bancul vizual.
- **Felii care se termină cu ceva ce owner-ul poate încerca**, fiecare cu commit. La final: ce merge, cum
  testează, ce a rămas deschis.
- **Owner-ul testează pe instanța de test, după un link, nu din fișiere locale** (cererea lui din 07.10).
  - Proiectul Firebase e `cncvectorstudio-test`, cu adresa principală <https://cncvectorstudio-test.firebaseapp.com/>.
  - Din 08.10, fiecare felie se publică acolo: `npm run build && node scripts/publica-test.ts`. Un canal de
    previzualizare (`node scripts/publica-canal.ts <canal>`) rămâne pentru ce nu trebuie să ajungă pe adresa principală.
  - Funcțiile aplicației vechi rulează încă pe proiectul de test (deploy-ul a fost doar de hosting); lista lor de șters i
    se arată owner-ului în etapa 3 (`PLAN.md` §5.3).
- **Workflow-uri multi-agent doar cu acordul owner-ului**, cu durata și costul în tokeni spuse înainte.
- **Estimări din durate măsurate.** O felie care depășește estimarea cu peste 50 % → stop și întreabă.
- **Pauze curate.** La „pauză”: stop imediat, totul comis (branch WIP dacă nu e gata).
- **Întrebările se strâng și se pun grupat**, cu recomandarea în față. Ce decide owner-ul se scrie aici sau
  în brief.
- **Repo-ul stă în `MyWork\Apps\cncvs2`, adică în Google Drive.** E decizia owner-ului din 05.10.2026, deși
  prompt-ul de pornire cerea altfel. Drive-ul a mai readus fișiere vechi peste munca nouă, așa că git e
  sursa de adevăr:
  - commit des și push pe GitHub după fiecare felie, de îndată ce există remote;
  - un fișier care pare readus la o versiune veche se verifică întâi cu `git status` / `git diff`, înaintea
    oricărei alte acțiuni.
- **Din prima zi:** en + ro prin `t()`, cu paritate verificată de compilator; ErrorBoundary; secretele NU se
  lipesc în chat (owner-ul le pune în `.env.local` sau în Secret Manager); niciodată `git add -A` (stage
  explicit, apoi `git status` + `git show --stat`); deploy pe test liber, pe live doar cu confirmarea
  owner-ului; CI verde mereu.

## Decizii luate

- 02.01.2027, seara: **poarta extensiilor, modelul nou: „Oprește peste tot”** („Oprește peste tot (Recommended)”, owner-ul, la întrebarea de după a cincisprezecea rundă de recenzie a lui 3.Bu, care găsea iar aceeași familie: un clic pe o cerere din bandă, apoi o mișcare pornită cât se citea sau se verifica programul, iar confirmarea sau fereastra Imprimanta se deschidea peste o mașină în mișcare, acoperind Oprește). În loc de încă o reparație, felia 3.Bu-16 schimbă modelul: Oprește stă în orice dialog sau fereastră deschisă prin poarta extensiilor și în indicatorul lucrării din meniul de sus, cât mașina se mișcă (**schimbă ADR 0132**: Oprește nu mai e doar în fereastra Mașina); niciun permis nu mai e purtat peste o așteptare (clicul pornește pregătirea, iar deschiderea peste o mișcare cere un clic chiar atunci); verificarea programului trece într-un worker. Pornirea e la plafon, deci felia își face loc, net zero. Mișcă mașina: dubla recenzie, apoi unirea lanțului 3.Bu-6…16.
- 02.01.2027, după-amiaza (unirile 382–387, ale sesiunii principale): **canalul cât freza și avertismentele pe malurile aceluiași canal (3.Bt-10…13, ADR 0153), proiectele în cont (3.Bw-13, 3.Bw-14, ADR 0371), refuzurile „Toate foile” în limba ferestrei (28.9↑h-6, ADR 0291), degajările cu ρ√2 doar de partea deșeului buclei vecine (10.9↑g-13…g-15, ADR 0032) și „Cu placa / Doar piesa” (20.1↑l-4, ADR 0350), unite în `main`; unirea 383 pe test.** **383** (`5e800161d`, refăcută direct pe `main`, ca să intre înaintea lui 382; pe test, publica.yml 53301459266, verificat pe adresă `5e800161d783`). **382** (`0efd3a35e`, peste 383): primul ei complet căzuse la `dopDrept.margine.octeti.test.ts` (amprentele locașului în trepte, fixate pe 92672917d, pe care 3.Bt-10 le schimbase doar prin eticheta comentariului din G-code: mișcările identice, oracolul buzunarului curat); reparat în `806f0769a` (amprentele noi, amprenta mișcărilor fixată, nota în ADR 0153). **384** (`977f1481f`), **385** (`b62300565`, doar probe și documente peste g-14), **386** (`33db1e541`), **387** (`4d514bdc5`, doar probe, documente și un comentariu). Completele: 53292989153, 53293545845, 53294078367, 53298267369, 53303036891, toate verzi. **Completul de noapte din 02.01** (53268448194) a căzut întâi la instalarea lui Edge (429) și la proba instabilă `rapide.emulator.spec.ts:115` (focusul), apoi a trecut la a treia încercare. **Recenziile de azi** (agenți separați; cheia API a expirat pe 01.01): 3.Bu-14 (două, `deOm` era un permis pe toată cererea → 3.Bu-15, acum în dubla recenzie), 28.9↑h-6 (două, se poate uni → h-7 cu mărunțișurile), 22.A↑-4 (trei pierderi tăcute de tușe → 22.A↑-5, cu pornirea netă zero), 20.1↑l-4 (se poate uni → l-5), 21.E↑-4 (regresie pe celulele exacte pe normală → 21.E↑-5), 20.2↑a-3 (două, nu încă: la W = D decuparea iese cu 0 urechi, o ureche se ține de o fâșie de 0,5 mm, partea peretelui luată greșit → 20.2↑a-4), 3.Bt-14 (două: una „se poate uni”, cealaltă o regresie de avertisment la frezele Ø ≤ 0,12 → 3.Bt-15), 22.B↑-6 (banda întoarsă pe treapta a treia, „Închide” încă fundătură → 22.B↑-7), 3.Bv-5 (o plecare veche pornește singură, pornirea +0,3 kB → 3.Bv-6). În recenzie: 3.By-7, 3.Bx-5 + 3.Bx-6 (workerul importului cu termen de 60 s), 3.Bu-15 (două). **Prag:** rândurile Sculptare, Zone și Decupare 3D trec din „de făcut” în „în lucru” (erau rămase în urmă). **La owner:** cheia `cvs2-github-actions`; probele în aer; pornirea la plafon (~124,7–125,0 / 125 kB); întrebarea din 20.2↑a-4 (o buclă a decupării cu 0 urechi oprește exportul cu „Exportă oricum”, abatere de la ADR 0211 b, recomandată); limita lui „unde ține” 2D (lemnul legat fără lățime minimă), o felie propusă.
- 02.01.2027, dimineața (unirile 374–381, ale sesiunii principale): **cuprinderea pe toate instanțele în ordinea tăierii (28.9↑g-6), proiectele în cont cu scrierile proaspete (3.Bw-12), relieful din vectori (21.E↑…21.E↑-3, ADR 0380), focusul după ferestre (28.1↑v-12, v-13), numerele și avertismentele exportului (28.9↑h…h-5), salvarea care nu pierde nimic (3.Bv-3, 3.Bv-4), „Cu placa / Doar piesa” în vederea 3D (20.1↑l…l-3) și plafoanele importului 3D (3.By-4…6), unite în `main`.** **374** (`8b5897f85`, pe test din 27.12, verificat pe adresă); **375** (`9158c9275`, serverul: `proiecte`, `curataProiectele`); **376** (`9c0fa94cc`, extrudarea, Spin, Turn și două șine ca straturi de relief); **377** (`8dcb8b6a7`, fereastra Importă care își schimbă rădăcina nu mai fură focusul); **378** (`601db7ca9`, timpul și fișa pe posturile atelierelor, avertismentele pe înțeles, numerele și literele, tastatura și ecranele mici, cu loc făcut în pornire); **379** (`cf4f5ed63`, textul salvat la cerere, acordul de plecare luat înapoi cu fereastra); **380** (`917174c44`, cererea owner-ului din 26.12: „Cu placa / Doar piesa” pe Modelul și pe Tăiat, iar comenzile de sub foi ascunse cât e deschisă vederea 3D); **381** (`62d816458`, rundele a treia–a cincea ale plafoanelor 3D; intră ca pas înainte: recenzia lui 3.By-6 a găsit un 3MF de 1,9 kB care blochează fila, cerut ca 3.By-7). Stiva 378–381 a trecut cu completele 52060357191, 52065307228, 52065660552, 52069092891, verzi; împinsă în main pe 02.01 dimineața. **Limita săptămânală** a contului a oprit toți agenții și recenzenții pe 27.12 (reluarea: 02.01.2027, 08:00 UTC); lucrul lor era comis, iar la reluare fiecare a primit mesajul să continue de unde a rămas. **Rularea de noapte din 02.01** a căzut doar la instalarea lui Edge (429 de la `packages.microsoft.com` pe jobul emulatoarelor), pe același cod verde pe 31.12 și 01.01: reluată. **Cheia `cvs2-github-actions` a expirat pe 01.01.2027:** `agent.yml` nu mai rulează până o înlocuiește owner-ul; recenziile merg cu recenzenți separați (decizia din 14.12). **La recenzie:** 10.9↑g-14 (dubla), 3.Bt-13 (dubla), 28.9↑g-7 (dubla), 22.B↑-5. **La agenți:** 3.Bu-14, 3.Bv-5, 3.Bw-13, 3.Bx-5, 3.By-7, 20.1↑l-4, 20.2↑a-3, 21.E↑-4, 22.A↑-4, 28.9↑h-6, 28.9↑s-6 și S2 (gata, după g-7), S3; 28.1↑v-14 la linia aranjamentelor.
- 27.12.2026, noaptea (unirile 371–373, ale sesiunii principale): **ordinea tăierii în „Toate foile”, starea calculului și greșelile înaintea exportului (28.9↑g-1…g-5, ADR 0291, 0133), degajările cu frezele egale (10.9↑g-7…g-12, ADR 0032) și proiectele în cont, mărunțișurile recenziei 3.Bw-8…10 (3.Bw-11, ADR 0371), unite în `main`.** **371** (`wip/28.9g-ordine`, `e50cbc876`, agentul Opus; reparațiile 1, 2, 4 ale celui de-al doilea audit al exportului): ordinea „A mea” trece și în arhiva „Toate foile”, bifa „Taie în ordinea mea” ține și riscurile apărute după ea, foaia trimisă la Mașina își spune numele; „Se calculează programul…” cu Exportă oprit cât calculul nu s-a terminat; greșelile marginii dopului decupat și ale urechilor, înaintea clicului; pornirea, net zero (g-4); piesele comune în „Toate foile” (g-5, golul găsit de recenzie). Ciocnirile: `imaginiFoaie.ts`, `modelStocare.ts`, `reliefStocare.ts` (partea lui `main`, din 3.Bv) și importurile din `curatareResurse.ts`. **372** (linia tăierii, `74f569f03`): pragul degajării față de intrările piesei vecine, ρ√2, măsurat pe program, și cu aceeași freză (decizia owner-ului „Da, felie separată”); dubla recenzie a lui g-12: sigur, de unit; costul comun (ρ√2 adunat și când degajarea e de partea păstrată a buclei vecine: 10 colțuri din corpus omise fără nevoie, dog-bone-urile de jos pe o piesă ca placa 2), cerut liniei ca 10.9↑g-13. **373** (`wip/audit-7-cont-11`, `5c2da8b24`, agentul Sonnet): termenele pe ceasul cererii, ordinea scoaterii, marcajul curățării, lista lipsă în Diagnoză; recenzia, de unit, cu trei lucruri cerute ca 3.Bw-12 (rangul unei urcări abia scrise, termenul pe scriere fără efect, 120 s în editor față de 240 s pe server). Porțile: rapidul 52035524230 pe `2a1e91215` și completul unirii 373, 52032932342, verzi. **Pe test:** `2a1e91215` (unirile 371–372, `publica.yml` 52037381928, verificat pe adresă); 373 pleacă acum, cu serverul întâi. **Mișcă mașina:** 371 și 372, proba owner-ului în aer (ordinea „A mea” pe „Toate foile”; degajările lângă piesele vecine). **Recenzii, înapoi la linii:** 28.1↑v-12 (fereastra Importă care își schimbă rădăcina ia gestul clicului, deci focusul nu se mai întoarce: regresie față de v-11) → 28.1↑v-13; 20.2↑a (freza profilată primită pe decupare, conturul siluetei care se atinge singur) → 20.2↑a-2; 22.B↑-3 (o cale închisă cu ultimul vârf dublat iese pe jumătate goală) → 22.B↑-4; 3.By-5 (VRML cu nume lungi, 143 s de calcul) → 3.By-6; 3.Bx-4 (imaginea din linie fără EI într-o formă refolosită, calcul fără margine) → 3.Bx-5; 20.1↑l-2 („Doar piesa” apăsat la încărcare reia calculul) → 20.1↑l-3. **Pornirea:** 124,995 / 125 kB cu ușa și cu Atelierul: orice felie care adaugă își face întâi loc.
- 26.12.2026, noaptea (unirile 368–370, ale sesiunii principale): **plafoanele importului 2D, runda a treia (3.Bx-3, ADR 0157), focusul după ferestre cu gestul purtat de acțiune (28.1↑v-7…v-11, ADR 0250) și proiectele în cont, partea serverului (3.Bw-8…10, ADR 0371), unite în `main`, cu proba versiunilor reparată (3.Bz).** **368** (`wip/audit-8-import`, agentul Sonnet): plafoanele PDF, EPS și DXF rămase din recenzia lui 3.Bx-2. **369** (linia aranjamentelor, `6fa672480`): focusul se întoarce pe pagină după ferestrele deschise cu mausul și pe butonul lor după cele deschise din tastatură (decizia owner-ului din 24.12), purtat de acțiune. **370** (`wip/audit-7-cont`, `feb79be6b`, agentul Sonnet): curățarea de noapte nu mai șterge prin lista scoasă a unei versiuni, iar o listă lipsă nu o mai blochează; recenzia, curată. **3.Bz** (sesiunea principală, `3f41b3f6b`): completul lui 369 căzuse la `proiecte.versiuni.spec.ts:266`, din cauza scrierilor strânse de 3.Bv (din unirea 367: cererile venite cât o scriere e în zbor ies ca o singură versiune, cu documentul cel mai nou), iar proba număra câte o versiune pe acțiune fără s-o aștepte; acum fiecare acțiune așteaptă revizia nouă din baza versiunilor, iar proba notelor rulează cu discul încetinit anume (400 ms la fiecare scriere): pe codul de dinainte cade, pe cel nou trece (30 / 30). Otrava Z01 e prinsă, martorul scapă, cum trebuie. Ciocnirile: DEVLOG, jurnalul etapei 3 și traducerile (o virgulă pierdută în `roadmap.en.json`, pusă la loc, cu cheile în ordine). Porțile: completul stivei 52016451112, verde (rapidul, browserul în două felii, emulatoarele, probele de timp). **Publicarea lui `f3981096f` (unirile 365–367) a căzut** (`publica.yml` 52022043767): rapidul de pe `main` al unirii 367 fusese anulat, deci n-a găsit niciun strămoș verde cu doar `.md` între; completul de pe `main` (52008832787) era verde. Pleacă acum totul împreună, cu rapidul vârfului nou.
- 26.12.2026, seara: **frezele egale la degajări, felie separată** („Da, felie separată”, owner-ul, la întrebarea „Repar și cazul cu aceeași freză, unde intrarea vecinei taie până la 4,65 mm în degajare (ca azi)?”). Cu aceeași freză, intrarea unei piese vecine poate tăia până la ρ√2 în degajare (cel mai rău, măsurat pe program: Ø12 / Ø12, ρ = 5, θ = −20°, −4,65 mm), la fel ca pe `main`. O repară linia tăierii ca **10.9↑g-12**, pe o ramură a ei, după dubla recenzie a lanțului g-7…g-11: pragul măsurat fără excepția frezelor egale, ADR 0032 la zi, scanarea cu perechile egale, oracolul `test/oracles/degajariMasura.ts`. Programele foilor cu o singură freză se schimbă doar unde degajarea ar intra în altă tăietură, cu lista lor. **Mișcă mașina:** dubla recenzie, apoi proba owner-ului în aer.
- 26.12.2026, seara (unirile 365–367, ale sesiunii principale): **îmbinările pe relief (22.B↑, ADR 0382), plafoanele 3D (3.By…3.By-3, ADR 0158) și salvarea care nu pierde nimic (3.Bv, 3.Bv-2, ADR 0155), unite în `main`.** **365** (linia 3D, `0aabeb384`, agentul Opus): contour blend, 3D blend, oglindirea cu îmbinare, relieful lipit pe vector, cookie cutter și anvelopa pe relief (rândul 72 și partea de relief a rândului 28); recenzia, nimic important (mărunțișurile, în 22.B↑-2). **366** (`1a1b1f884`, agentul Sonnet): plafoanele VRML (contorul de vizite), PNG pe 16 biți (mărimea verificată întâi) și bazinul cotelor reliefului oprit la prima cădere; recenzia lui 3.By-3, nimic adus de felie (lucrurile mai vechi, în 3.By-4). **367** (`c0a5ea0a2`, agentul Sonnet): confirmarea la închiderea filei cu munca nesalvată, limitele fișierului `.cvs2` dintr-un loc, ușa care refuză numerele nefinite, `rev` plafonat la 2⁵² (schimbă clauza din ADR 0024), Ctrl+S care întreabă când lipsesc resurse, curățarea care nu șterge când nu poate citi; recenzia lui 3.Bv-2, nimic important (mărunțișurile și ~0,15 kB scoși din pornire, în 3.Bv-3). Ciocnirile: DEVLOG, indexul ADR, jurnalul etapei 3, catalogul controalelor (scris din nou) și proba proiectelor de pe emulatoare (refuzul în engleză din 3.Bw-4 și probele lui 3.Bv, păstrate amândouă). Porțile: completele stivei 51987367251 (365–366) și 51994633381 (367), verzi. Unirea 364 pe test (`6e4052bd1`, verificat pe adresă); 365–367 pleacă pe test acum.
- 26.12.2026, seara (unirea 364, a sesiunii principale): **plafoanele ușilor de import 2D (3.Bx, 3.Bx-2, ADR 0157; felia 8 din auditul din 21.12), unite în `main`.** Ramura `wip/audit-8-import`, `1cfee49c9` (agentul Sonnet, plus proba legării capetelor reparată de sesiunea principală: pragul de ceas de 1 s cădea sub încărcare, acum 10 s, cu otrava C09 tot prinsă), peste `cf559288b`; ciocnirile, doar în DEVLOG, indexul ADR și fișă (ambele părți): legarea capetelor nu mai e pătratică (rozeta de 20 000 de linii: DXF 5,3 s → 0,2 s, SVG / PDF 4,4 s → 0,1 s) și are un buget de distanțe, peste care importă nelegat, spus în raport; PDF (LZW, RunLength, fiecare treaptă a filtrelor), WOFF (și lungimile de peste 2 GB), TIFF (o alocare pe bandă, plafon pe rândul de plăci), MINSERT cu bloc gol, glifele compuse și operațiile EPS au plafon; numele cu diacritice din arhive, cu bitul UTF-8. Programul, neatins. Porțile pe ramura de unire `955e6cf87`: rapidul și completul 51967942627, verzi. Recenzia lui 3.Bx-2: nimic important adus de felie; lucrurile mai vechi (stiva conținutului marcat din PDF, `Do` pe o formă goală fără cost, `q` / `Q` fără plafon, ASCII85 / Hex scrise întâi în memorie, copiile EPS la `gsave`, bugetul DXF pe strat), cerute agentului ca 3.Bx-3.
- 26.12.2026, seara: **3D-ul merge mai repede: patru linii noi, în paralel, fiecare cu agentul ei într-un worktree** („Vreau sa avansam mai repede pa partea de 3d in general”, apoi, la formular, „Decupare 3D (Recommended), Extrudare, Spin, Turn (Recommended), Sculptare (Recommended), Îmbinări pe relief (Recommended)” și „Cu recomandările (Recommended)”): **20.2↑ Decupare 3D** (rândul 102, ADR 0352, `wip/20.2-decupare-3d`; **mișcă mașina**: oracolul întâi, dubla recenzie, proba owner-ului în aer); **21.E↑ Extrudare, Two Rail Sweep, Spin, Turn** (rândurile 64 și 65, ADR 0380, `wip/21.E-extrudare`); **22.A↑ Sculptarea reliefului** (rândul 74, ADR 0381, `wip/22.A-sculptare`); **22.B↑ Îmbinările reliefului și anvelopa pe relief** (rândul 72 și partea de relief a rândului 28, ADR 0382, `wip/22.B-imbinari`; anvelopa pe relief, lăsată pe 07.12 pe mai târziu, intră acum). Toate pe Opus, din `main` `7f2d8d7d5`. Fiecare scrie ADR-ul cu întrebările și recomandarea, apoi codul cu recomandarea aplicată, fără să aștepte; întrebările ajung la owner grupat. Recomandarea pentru schemă: straturile noi coapte, fără câmp nou în prima felie; un câmp nou își cere numărul sesiunii principale (v48 e următorul). Pornirea nu crește (e la ~124,7–124,95 / 125 kB); fiecare linie sub ~+15 kB din total (~1 250 / 1 400).
- 26.12.2026, seara: **rândurile „Cote” și „Export 2D” din prag trec „făcut”** („Da, trece-le făcut”, owner-ul, la întrebarea de după verificarea roadmap-ului). Ce era notat ca rămas la Export 2D (DXF R12, doar dacă un program îl cere; deschiderea în programele owner-ului) rămâne scris în rând, ca notă.
- 26.12.2026, seara (unirea 362, a sesiunii principale): **roadmap-ul la zi și al doilea audit al ferestrei „Exportă”, în `main`; reparațiile exportului și sugestiile S1–S5, pornite.** La „Ah, si, sa verifici ce mai este de actualitate pentru testele din roadmap. Plus o verificare ca roadmap-ul este actualizat cum trebuie” al owner-ului, verificarea (un agent Sonnet, ramura `wip/roadmap-la-zi`, `4c6d86887`, doar documente; rapidul 51949130530, verde): coada owner-ului 94 → 102 rânduri, niciunul închis fără el; opt ADR-uri trecute „acceptat” (0230, 0289, 0290, 0292, 0303, 0324, 0325, 0345), unde răspunsul owner-ului era deja scris; rândurile pragului atinse de felii, „făcut în cod”. Cinci întrebări la owner: cheia `cvs2-github-actions`, care expiră pe **01.01.2027** (recenziile din Actions se opresc atunci); imprimanta care nu se leagă din 30.11 (mesajul ferestrei și jurnalul); rândurile „Cote” și „Export 2D” din prag, „făcut”? (recomandat da); decorațiunile, ținute în coadă; 3.6m, mai e dorită? **Auditul exportului** („Da, workflow (Recommended)”; workflow-ul `wf_98850032-a25`, ~9 agenți: patru direcții, fiecare constatare reprodusă de alt agent), raportul în `docs/linii/audit-export-2.md`: 0 greșeli importante, 7 mai mici (R1–R7: ordinea „A mea” pierdută la „Toate foile”, bifa „Taie în ordinea mea” care acoperă și un risc ivit după ea, exportul care nu arată că lucrează, timpul pe posturile atelierelor…), 14 mărunțișuri, 13 sugestii. Owner-ul: „Da, toate 8 (Recommended)” (felia 28.9↑g, ordinea, starea calculului și greșelile devreme, agentul Opus, cu dubla recenzie, fiindcă ordinea ajunge în program; felia 28.9↑h, textele, numerele, tastatura și ecranele mici, agentul Sonnet); sugestiile „S1 drumul cel mai scurt, S2 cutia și cursa, S3 proba în aer, S4 + S5 freza și axul” (ADR 0297, după reparații; **mișcă mașina**: oracolul întâi, două recenzii, proba owner-ului în aer); „Da, cu recomandările (Recommended)”: ciorna ferestrei se ține cât e deschis proiectul; „Toate foile” trimise la Mașina arată numele foii (alegerea foii, cu etapa 13); S1 pornită implicit, doar pe ordinea automată, cu aurul refăcut; S3 ridică programul cu 20 mm, cu „-aer” în nume; numele frezei pe fișa tipărită, cu diacritice; ținta de 44 px la atingere, la orice densitate; deocamdată o singură mașină. **Tot în 26.12**, owner-ul, despre vederea 3D: „in simularea 3d, se suprapunea meniul de la sheet. cel de sub foaie”: rândul comenzilor foii se ascunde în vederea 3D, în felia 20.1↑l (comutatorul „Cu placa / Doar piesa”).
- 26.12.2026, după-amiaza (unirea 361, a sesiunii principale): **coborârea în buzunar pe același drum la fiecare trecere și deschiderea de sub umăr pornită de la d (3.Bt-7…3.Bt-9, ADR 0153), unite în `main`; mișcă mașina.** Ramura `wip/audit-4-cam`, `07564d53c` (agentul Opus), peste unirea 360, fără ciocniri în cod: o buclă amânată se leagă doar de pe buclele rădăcinii ei (3.Bt-7); rădăcinile se aleg la R − δ, deci un canal lat exact cât freza e din nou loc de legătură (3.Bt-8); fiecare trecere are același drum în plan (rampa, zigzagul și elicea iau lungimea pentru cea mai mare coborâre), iar deschiderea de sub umărul incrustației în trepte pornește de la d, deci nu mai taie 6 mm dintr-odată (3.Bt-9). Porțile pe `07564d53c`: rapidul 51935573214, completul 51936248231, verzi; completul ramurii de unire, pornit. Recenziile pe 3.Bt-9, amândouă fără nimic important: generală (10 248 de programe, același drum, nicio pantă peste unghi; patru mărunțișuri) și Opus (simularea independentă a înălțimilor pe 1 044 de exporturi și ~7 270 de programe: cel mult pasul scos dintr-odată, nicio rapidă prin lemn, nimic în umăr; o gaură mai veche în oracol: nu judecă tăierea în umăr). Cerute agentului ca 3.Bt-10: avertismentul canalului (varianta a, a owner-ului), oracolul care judecă umărul și eticheta deschiderii, otrava `lungimePe`, ADR-ul la 1 ulp. **Proba owner-ului în aer, pe mașină:** buzunarul circular cu rampa, gaura de cheie cu zigzagul, canalul cu camera, incrustația în trepte cu rampa (ADR 0153, „Ce rămâne”).
- 26.12.2026, după-amiaza (unirea 360, a sesiunii principale): **proiectele în cont, serverul și refuzurile serverului pe înțeles (3.Bw…3.Bw-7, ADR 0156; felia 7 din auditul din 21.12), unite în `main`.** Ramura `wip/audit-7-cont`, `a6ce36937` (agentul Sonnet), peste `cf559288b`, fără ciocniri: curățarea de noapte nu mai scoate un fișier pe care o salvare îl folosește, nici nu mai poate fi oprită de un `incepe` refuzat; o parte urcată trebuie să fie a unui fișier cerut, cu mărimea declarată; o urcare expirată în timpul curățării și o parte trimisă cât merge încheierea se refuză (marcajul `incheiere` și contorul `scrieri`, în Firestore); refuzurile serverului ajung cu un cod, iar textul îl pune aplicația, în limba omului. Porțile pe `a6ce36937`: rapidul 51940303491, completul 51940302064, verzi. Recenziile: pe 3.Bw (general, nimic; Opus, `nrUrcari` crescut de un `incepe` refuzat, reparat în 3.Bw-7) și pe 3.Bw-7 (Opus, nimic important). **La publicare, serverul întâi** (`proiecte`, `abonament`, regulile Firestore). Cerute agentului ca 3.Bw-8: contorul `scrieri` care rămâne blocat după o funcție căzută sau o tranzacție reîncercată (adus de 3.Bw-7, rar), urcările în lucru nesocotite în spațiul din cont (mai vechi: ~1 440 de urcări valabile deodată), clientul care renunță la `incheie` înaintea serverului (120 s față de 300 s), proba căii strâmte și textele. **Tot pe 26.12, de la owner, în sesiunea principală:** (1) „Am conectat un laptop la cnc-ul meu, prin usb. Am facut un patrat in design, i-am dat export in g-code si am trimis la masina direct din aplicatie. Masina a executat fisierul si se pare ca a luat si starile facute de mine.”: prima lucrare trimisă din aplicație la mașina lui, prin USB (un pătrat; nicio placă tăiată prin asta); (2) la „Pun avertismentul cu locul canalului?”: „Da” (ADR 0153, varianta a; agentul buzunarului, ca 3.Bt-10, cu programul neschimbat); (3) la vederea 3D: „Placa / Doar piesa (Recommended)” (felia 20.1↑l, comutatorul „Cu placa / Doar piesa” pe Modelul și pe Tăiat, la un agent Sonnet, pe `wip/3d-piesa`); (4) auditul panoului de export, la „Da, workflow (Recommended)” (~9 agenți, ~3–4 ore, ~10–15 M tokeni, pornit); (5) „sa verifici ce mai este de actualitate pentru testele din roadmap. Plus o verificare ca roadmap-ul este actualizat cum trebuie” (un agent Sonnet, pe `wip/roadmap-la-zi`: raportul și reparațiile sigure, nimic marcat „făcut” din partea owner-ului fără cuvântul lui). **Atribuirea:** agenții Sonnet își scriu în commit trailerul modelului care a lucrat (`Claude Sonnet 5.6`); se lasă așa, fiindcă e adevărat.
- 26.12.2026, dimineața (unirea 359, a sesiunii principale): **Clasicul cu fila Unealta, tastatura, focusul și numerele după limbă (28.2↑-38…-50, 28.1↑v…v-6; ADR 0250, 0254), unite în `main`.** Linia aranjamentelor, `4fb06c224`, peste unirea 358: în Clasic, fila Unealta cu ancora și înclinarea transformării (-38, la „Da, acum” al owner-ului din 24.12); Escape, F6 și focusul întors după ferestre (deschise cu mausul, lasă focusul pe pagină; din tastatură, îl întorc pe butonul care le-a deschis: decizia owner-ului „Ca celelalte”, iar la gesturile amestecate decide gestul care a ales fereastra); textul de citit din panoul Proprietăți, cu numerele în formatul limbii; densitatea și celelalte câmpuri cu separator de mii, după regula comună `citiriMii`; rolurile personalizate salvate înainte, care diferă doar prin separator, nu se mai pierd (comparația fără separator, doar la salvare și la redenumire). Completul ramurii de unire 51650139895, verde; pornirea 117,355 kB (cu ușa și cu Atelierul 124,664 / 125). Recenziile: -50 și v-5 (o pierdere de rolurile personalizate, reparată în v-6), v-6 (nimic important). Mărunțișurile, în 28.1↑v-7 (pe ramură, `b0efb82d6`): gestul mixt din bara de meniuri a Clasicului, redenumirea rolurilor gemene, paleta. Tot la unire, rândurile din registru „Cotele din panou își păstrează punctul” (3.Av), îndreptate.
- 24.12.2026, seara (unirea 358, a sesiunii principale): **intrările lângă o buclă tăiată cu altă freză (10.9↑g-6, ADR 0030 §3 c), unite în `main`; mișcă mașina.** Linia tăierii, `45b9de12e` (cu `eca9f6e18`), peste unirea 357 (în `job.ts`, unită singură cu 3.Bt): pragul condiției c a intrărilor e (D + D_buclei) / 2 + 1, cu D_buclei freza buclei vecine; o intrare Ø3 lângă o buclă tăiată Ø12 se mută acum pe altă latură (înainte, fantele se suprapuneau), iar cu freze egale programele ies octet cu octet. Completul ramurii de unire 51632111612, verde; probele CAM, local, 159 / 159; otrăvurile 10.9g6 5 / 5, 10.9g 12 / 12. Două recenzii (agenți separați): cea pe siguranța mașinii n-a găsit niciun drum prin care G-code-ul să taie greșit; cea generală, nimic important. Ce au găsit, mai vechi decât felia, trimis liniei ca 10.9↑g-7, cu prioritate: **degajările unei freze subțiri lângă o buclă tăiată cu una groasă pot crestă peretele piesei vecine** (Ø3 lângă Ø12, peretele de 0,3 mm străpuns; de 1 mm rămân 0,56); oracolul porții (`lumea()`) mută traseul vecinelor cu raza tăieturii judecate, deci poarta și corpusurile nu judecă regula pe programe cu freze amestecate. Mărunțișurile, tot în g-7: proba pe direcția în care pragul scade (intrarea pe freza groasă lângă o vecină subțire se apropie de la 13 la 8,5 mm, cu cel puțin 1 mm între fante), comentariul de la `job.ts:843`, cifra din ADR, rezerva `?? D` care nu se atinge. **Proba owner-ului în aer:** o piesă tăiată cu o freză subțire lângă una tăiată cu o freză groasă, în ambele sensuri.
- 24.12.2026, seara (unirea 357, a sesiunii principale): **refuzurile și coborârea în buzunar (3.Bt…3.Bt-6, ADR 0153; felia 4 din auditul din 21.12), unite în `main`; mișcă mașina.** Ramura `wip/audit-4-cam`, `2e7d2033c`, peste `ff52bca49` (în `job.ts`, unită singură cu filtrul pe cutii din unirea 353): încrucișările cu urechi refuzate cu motiv, coborârea pe inelele prea mici, câmpurile ignorate ale incrustației drepte, iar bucla scurtă se leagă de pe oricare buclă tăiată a trecerii, altfel se refuză cu locul ei (decizia owner-ului: „Refuz, ca elicea”). Completul ramurii de unire 51618311220, verde; probele CAM, local, 466 / 466. Șase runde de recenzie; ultima, dublă (patru lentile, cu sceptici): niciun program care să taie greșit, să intre în piesă sau să coboare mai adânc decât pasul. Mărunțișurile (legarea printr-un gât mai îngust decât freza cu sub 0,01 mm, scoasă și refuzată; timpul pe drumul nou, aproape cubic, redus fără să schimbe programele; departajarea refuzului; textul locului; grila spusă exact; probe lipsă), cerute ca 3.Bt-7. **Pre-existent, mișcă mașina:** un canal lat exact cât freza (6,000 mm cu Ø6) nu se taie deloc, fără avertisment (în `main` la fel); agentul lui 3.Bt-7 propune o soluție, la owner. **Proba pe mașină, întâi în aer, e a owner-ului.**
- 24.12.2026, seara (unirea 356, a sesiunii principale): **probele filtrului pe cutii la intrări, fără goluri (10.9↑g-3…g-5), unite în `main`.** Linia tăierii, `d0aa48b22`: haltera cu două insule (o mutație care ia ultima buclă în loc de cea cerută e prinsă), gărzile documentului la limita de rotunjire, haltera simetrică pe ambii lobi pentru buclele tăieturii proprii (mutațiile `jb >= j`, `jb <= j`, `j === 0`, care scăpau din recenzia lui g-4, prinse; verificat și de sesiunea principală). Doar probe și documente: `src/cam` și `src/geom` identice cu `main`; completul liniei 51610192272, verde; otrăvurile 10.9g 12 / 12. Recenziile de rezervă ale lui g-3 și g-4 (lentile cu sceptici) au dat reparațiile acestea. **Pre-existent, mișcă mașina:** pragul intrărilor și al degajărilor (ADR 0030 §3 c, ADR 0032 §5 a) ține cont doar de freza proprie, deci promisiunea „măcar 1 mm de material între fante” ține doar la freze egale (A Ø3 lângă B Ø12: fantele se suprapun cu 2 mm); linia o repară ca 10.9↑g-6, pragul (D_proprie + D_vecinei)/2 + 1, cu programul octet cu octet la freze egale, probele întâi și recenzia dublă.
- 24.12.2026, după-amiaza (unirea 355, a sesiunii principale): **mărunțișurile recenziei lui 3.Bu-4 (3.Bu-5, ADR 0154), unite în `main`; focusul după ferestrele contului, la alegerea owner-ului.** Ramura `wip/audit-5-extensii`, `cc5522c5c`, peste unirea 354: refuzul planului se spune o dată, într-o notă anunțată, și pleacă odată cu planul revenit; „Pornește oricum” socotește avertismentul WiFi văzut doar când lucrarea a pornit; o trimitere a unei extensii aflată pe drum nu mai deschide dialogul primirii după închiderea extensiei. Completul 51596637691, verde; recenzia de rezervă (trei lentile, cu sceptici): nimic important; patru mărunțișuri (avertismentul la „Da” înaintea pornirii, motivul vechi după o pornire cerută de extensie, textul probelor, aceeași cursă pe ușa imprimantei), cerute ca 3.Bu-6. **Focusul** (la întrebarea „unde se duce focusul la închiderea Setărilor, Aspectului, Proiectelor, Frezelor mele, Abonamentului și paletei?”, owner-ul: „Ca celelalte (Recommended)”): deschise cu mausul, lasă focusul pe pagină, deci R și săgețile merg imediat; deschise din tastatură, întorc focusul pe Cont (respectiv pe butonul paletei). O face linia aranjamentelor în 28.1↑v-5, cu regresia găsită de recenzia lui v-3/v-4 (`keydown` cu focusul pe `body` uita butonul ferestrei deschise din tastatură).
- 24.12.2026, după-amiaza (unirea 354, a sesiunii principale): **extensia și programul omului (3.Bu…3.Bu-4, ADR 0154; felia 5 din auditul din 21.12), unite în `main`.** Ramura `wip/audit-5-extensii`, `8eb0147d3`, peste `03dc5f2c7`. Un program verificat de om nu se înlocuiește fără confirmarea lui; primul Pornește după un program venit de la o extensie arată numele ei și amprenta; orice drum spre o pornire (butonul, paleta, meniurile Clasicului, „Pornește oricum” din avertismentul WiFi, „Da” al unei porniri cerute de extensie) judecă întâi contul; nimic nu se pune peste o lucrare pornită; o extensie oprită cât încarcă nu mai pune programul; plafonul stocării într-o singură tranzacție; WebRTC oprit în cadru. Trei runde de recenzie au găsit goluri (3.Bu-2, -3, -4); a patra (două recenzii întregi, Opus 5.5 și 5.6, și două lentile, cu scepticii) n-a găsit nimic important, doar mărunțișuri, cerute ca 3.Bu-5. Completul 51576487339 verde. **Mișcă mașina:** proba owner-ului cu mașina legată (o extensie care trimite un program). **Incidentul din 24.12, 11:54:** un agent al recenziei a rulat `cd <dosar> && …; rm -rf .git`; `cd`-ul a căzut, iar `rm` a rulat în `/home/user/cvs2` și a șters `.git`-ul depozitului principal din container. Nimic pierdut (fișierele de lucru erau `43c83778d`, toate ramurile pe `origin`); `.git` refăcut dintr-o clonă, worktree-urile legate la loc. **De acum, prompturile agenților cer `rm` doar pe o cale absolută sau după un `cd` legat cu `&&`.**
- 24.12.2026, la prânz (unirea 353, a sesiunii principale): **filtrul pe cutii la verificarea intrărilor, cu marja (10.9↑g, 10.9↑g-2), unit în `main`; bucla mică din buzunar se refuză, ca elicea (3.Bt).** Linia tăierii, `2223fae62` (peste `4598ffe8d`), în `27e1db83e`: perechile de bucle ale căror cutii sunt mai departe decât pragul sar măsurarea exactă (felia 10 din auditul din 21.12), la intrări cu marja `MARJA_CUTII` (1e-5), deci programul iese octet cu octet ca la `00dfee48b`; degajările păstrează filtrul de dinainte (ADR 0030, „Precizarea din 24.12”). Porțile liniei pe `2223fae62`: rapidul 51544930869 și completul 51544930722, verzi; arborele unirii are exact codul lor. Recenzia de rezervă pe toată felia (workflow-ul w602n2raa: trei recenzenți, fiecare cu un sceptic; ~4 milioane de tokeni): nimic important, filtrul dă verdictul măsurării pe ~2 400 de documente la întâmplare și pe perechi construite la limită; mărunțișurile (probe care leagă intrările de filtrul strict la nivel de program, o grilă care deosebește cutia semicercului de a buclei, haltera cu două bucle, două comentarii, orele din jurnal), cerute liniei ca 10.9↑g-3. **3.Bt:** recenzia lui 3.Bt-4 a găsit cazuri pe ambele părți ale pragului de 0,002 mm pe tură, a patra rundă la rând; la întrebarea „ce facem cu o buclă mai mică decât cea mai mică elice (π mm) la care freza nu ajunge nici de pe inelul deja tăiat?”, owner-ul: „Refuz, ca elicea (Recommended)”. O asemenea buclă oprește programul, cu „alege plonjarea sau o freză mai mică”; un singur prag, cel al elicei (raza ≥ 0,5 mm). Înainte, bucla se leagă și de pe inelul tocmai tăiat, nu doar de unde s-a oprit freza (refuzul depindea de paritatea zigzagului). Felia 3.Bt-5 e la un agent (Opus), cu măsurarea pe corpusurile recenziei înaintea commit-ului. **Recenziile:** limita contului API e tot atinsă (accesul revine pe 01.01.2027), deci recenziile se fac din sesiune, cu workflow-uri pe lentile, fiecare cu un sceptic (decizia din 14.12).
- 24.12.2026, dimineața: **feliile 4 și 5 din auditul din 21.12, liniile tăierii și aranjamentelor, 28.2↑-38 și modelele pe sarcini.** La „ok, continua”, owner-ul a ales: „4 și 5 (Recommended)” (felia 4, CAM: încrucișările cu urechi refuzate, coborârea pe inelele prea mici, câmpurile ignorate ale incrustației drepte, ca 3.Bt, ADR 0153; felia 5, extensiile și mașina: un program verificat de om nu se înlocuiește fără confirmare, primul Pornește după un program de la o extensie arată numele ei și amprenta, plafonul stocării într-o singură tranzacție, WebRTC în cadru, ca 3.Bu, ADR 0154; amândouă le face sesiunea principală); „Da, amândouă (Recommended)” (linia tăierii ia felia 10, filtrul pe cutii la intrări, cu programul octet cu octet; linia aranjamentelor ia felia 11, tastatura, focusul și limba); „Da, acum” (28.2↑-38, în Clasic, fila Unealta: ancora și înclinarea, înaintea feliei 11). Tot atunci: „o sa vreau sa asignezi task-uri folosind modelele adecvate pentru task”: munca ce mișcă mașina (CAM, senderul) și recenziile pe Opus 5.6, feliile obișnuite de interfață pe Sonnet 5.6, treburile mecanice (otrăvurile, traducerile, căutările) pe Haiku 5.5; agenții și workflow-urile tot doar cu acordul owner-ului, cu durata și costul spuse înainte (clasificatorul modului automat a refuzat un workflow pornit fără el). Pe test e `00dfee48b` (unirea 352). **La owner:** ramurile `ci-otravuri-3Bs` și `wip/3.Bs-otravuri` de pe `origin`, de șters.
- 24.12.2026, dimineața (unirea 352, a sesiunii principale): **cele 978 de otrăvuri rămase fără țintă, reparate și rulate (3.Bs-a…i), unite în `main`.** La „Poartă + toate acum”, „Cu agenți (Recommended)”, „Verifică toate acum” și „ok, continua” ale owner-ului: 163 mutate automat, 806 de agenți (34 de agenți), 9 scoase cu motiv; toate 935 mutările verificate adversarial (31 de agenți; 4 greșite, îndreptate); apoi fiecare din cele 973 rulată una câte una, pe setul ei (555 în container, 387 pe 16 mașini în GitHub Actions, 31 pe emulatoare și pe oracolul Python): **956 prinse, 1 prinsă la termen, 16 scăpate**, triate (cinci probe noi, nouă note de echivalență, doi martori). Poarta, la zero: 15 889 de otrăvuri în 727 de liste, niciuna fără țintă. Două recenzii pe toată felia (51486816583, Opus 5.5; 51486820148, Opus 5.6): nimic adus de felie; F01 (`16.A-e4`) stătea pe funcția reliefului, iar unealta nu se apăra de un fișier de probă lipsă, reparate în 3.Bs-h (recenzia reparațiilor: 51489579081, trei mărunțișuri, făcute în 3.Bs-i). **Regula nouă a uneltei:** un set care numește un fișier lipsă dă NEVALIDĂ. **Lecția:** containerul se suspendă când sesiunea stă și oprește procesele lăsate singure; o rulare lungă merge în bucăți cu termen sau în CI. **La owner:** ramura de unică folosință `ci-otravuri-3Bs` (nu se unește), de șters.
- 23.12.2026, la prânz (unirea 351, a sesiunii principale): **poarta otrăvurilor rămase fără țintă (3.Br…3.Br-3), unită în `main`; repararea celor 978 pornită cu agenți.** La întrebarea despre cele 978 de otrăvuri care nu se mai aplică, owner-ul: „Poartă + toate acum”; la „Fac asta în paralel cu agenți sau singur?”: „Cu agenți (Recommended)” (~35 de agenți, câte 8 deodată, ~3–4 ore, ~20 de milioane de tokeni; agenții doar mută ancorele, otrăvurile le rulează sesiunea principală, una câte una, ~25 de ore de calcul, în fundal). **Poarta** (`scripts/otravuri-poarta.py`, rulată în rapid de `test/unit/otravuri.poarta.repo.test.ts`) cade la o otravă nou VOID, la un rând rămas în `test/otravuri/void-cunoscute.txt` pentru o otravă care s-a reparat și la o listă care nu se mai citește; lista celor cunoscute doar scade, cu `PLAFON` egal cu rândurile ei (978 la unire). Cât rulează o otravă, proba repo-ului se sare (`OTRAVURI_APLICATA`), deci o otravă nu mai e „prinsă” doar de poartă. Otrăvurile 3.Br 13 / 13. `1e468e23f`, rapidul pe 3.Br-3 verde; trei recenzii (51401741515: proba repo-ului prindea otrăvurile în locul probelor lor, reparată în 3.Br-2; 51412035805: trei mărunțișuri, în 3.Br-3; 51414381456: un mărunțiș în manualul otrăvurilor, îndreptat la unire). **Repararea (felia 3.Bs):** 163 de otrăvuri mutate automat (indentarea, mutările adevărate, ancorele dublate lungite), pe `wip/3.Bs-otravuri` (`69c172bae`); restul de 815, cu agenții, în lucru.
- 23.12.2026, dimineața (unirile 349–350 din cloud): **otrăvurile rămase fără țintă după 28.9↑f-10 și 28.2↑-45 (28.9↑f-11, 28.2↑-48), unite în `main`.** Linia exportului, `08161e48d`, în `3885ad8b3`; linia aranjamentelor, `45e6f8d05`, în `58b44bfc1`; doar otrăvuri și documente, rapidul 51244451238 verde, recenziile (Opus 5.6) fără nimic adus de felii. **Găsit la recenzia lui f-11 și apoi pe tot repo-ul:** 978 de otrăvuri din 250 de liste (din ~15 900) nu se mai aplică (codul rescris, mutat sau cu ancora dublată), dintre care 111 pe cod care mișcă mașina (CAM, simularea, workerul CAM, senderul); nimic din CI nu le numără. Decizia, la owner.
- 23.12.2026, dimineața (unirea 348 din cloud): **refuzul nodului tras și rezerva barei selecției (28.2↑-45…-47), unite în `main`.** Linia aranjamentelor, `fa31f9525`, în `553e5789b`: refuzul nodului și al mânerului tras se spune; bara selecției cere din nou regula după o cădere, ține rezerva în zona liberă cât se reîncearcă și scrie eroarea o singură dată pe sesiune (pe Edge din Windows, rezerva rămâne până la reîncărcare); proba reîncercării cere exact 2 cereri unde browserul reîncearcă. Completul unirii 51236345235, verde. Recenzia pe -45 și -46 găsise proba reîncercării fără putere (R01 scăpa), reparată în -47; recenzia pe toată felia (51236151734): un mărunțiș, o otravă rămasă VOID, cerută liniei ca 28.2↑-48. Pornirea cu ușa și cu Atelierul, 124,775 / 125 kB. `710c9d45e` (unirea 347) e pe test, cu proba de fum bună.
- 23.12.2026, dimineața (unirea 347 din cloud): **fereastra exportului fără rezerva grosimii foii (28.9↑f-10), unită în `main`.** Linia exportului, `7a74a90f6`, în `2464b0288`: prop-ul `grosimeFoaie` a plecat din `DialogExport`, deci un rând fără grosime cade la verificarea tipurilor, nu se desenează cu foaia activă; cererea și programul, octet cu octet. Completul liniei 51225137104, rapidul unirii 51227994777. Două recenzii: Opus 5.5 (51225911402), nimic; Opus 5.6 (51225915001), două mărunțișuri în listele de otrăvuri, cerute liniei ca 28.9↑f-11. `425a71dc4` (unirea 346) e pe test, cu proba de fum bună. 28.2↑-45 și -46 (aranjamentele) s-au întors la linie: proba reîncercării barei nu prinde otrava R01 (cerut 28.2↑-47).
- 23.12.2026, spre dimineață (unirea 346 din cloud): **fișa operației își ia totalul și grosimea din rândul ei (28.9↑f-9), unită în `main`.** Linia exportului, `54bf1cfa0`, în `f8ba2222b`: `ContextFisa` pierde `total` și `grosimeFoaie`, `FisaOperatie` primește `total`, iar grosimea rândului devine obligatorie, deci o fereastră nouă (Clasic, Pas cu pas) nu mai poate desena pe tăcute cu grosimea foii active; trei otrăvuri mutate. Rapidul unirii 51220666117, completul liniei 51209484130. Două recenzii, fiindcă atinge fereastra exportului: Opus 5.5 (51220514611), nimic; Opus 5.6 (51220532024), un mărunțiș (nota liniei spune încă rezerva veche). Linia face 28.9↑f-10: scoate și rezerva prop-ului `grosimeFoaie` din DialogExport, cu nota îndreptată. `e9d27b811` (unirile 344–345) e pe test, cu proba de fum bună.
- 23.12.2026, noaptea (unirile 344–345 din cloud): **otrăvurile vechi ale exportului, pe codul de azi (28.9↑f-8), și marja de sub eticheta gestului (28.2↑-43, -44), unite în `main`.** **344** (linia exportului, `e1461644b`, în `1c38b640e`): 62 de otrăvuri fără țintă din 18 liste, mutate și prinse; 3 scoase cu motivul, fiindcă altele le acoperă; recenzia 51205250435, nimic important. **345** (linia aranjamentelor, `bad7ac4a9`, în `904355c26`): golul de sub formă ține loc pentru eticheta gestului (16 + 34 + 10 px), în regula barei, cu proba ca Chromium (1/64 px) pe 2 000 de cutii și cu proba din browser pe locuri socotite din pagină, cu fontul lat; completul liniei 51201359458, rapidul unirii 51209308704; recenzia 51209132910, nimic important (un refuz mut la tragerea unui nod, din înainte, și două mărunțișuri, cerute ca 28.2↑-45). `36ee55700` (unirile 342–343) e pe test, cu proba de fum bună.
- 23.12.2026, după miezul nopții (unirile 342–343 din cloud): **mărunțișurile catalogului (10.9↑f-2) și otrăvurile exportului mutate pe codul de azi (28.9↑f-7), unite în `main`.** **342** (linia tăierii, `99a8abe7a`, în `fc8b8465e`): funcțiile radio mutate, comentariile și oracolul catalogului la zi; recenzia 51180493532, fără nimic important (un mărunțiș de text în ADR 0262, la linie). **343** (linia exportului, `b4ad5490d`, în `8442fc2ec`): 16 otrăvuri fără țintă din `28.8p.py` și `16.A-a.py`, mutate și prinse, niciuna scoasă; recenzia 51186681283, nimic de raportat. Amândouă pe rapid (51183768966, 51186901105): doar probe, documente și funcții mutate. Linia exportului face acum 28.9↑f-8 (încă 65 de otrăvuri fără țintă în 18 liste mai vechi). 28.2↑-43 și -44 (marja de sub eticheta gestului) nu sunt în `main`: proba nouă a lui -44 nu găsește pe Linux niciun loc cu bara sub formă (completul 51188798730), deci s-a întors la linie.
- 22.12.2026, noaptea (unirile 339–341 din cloud): **cele trei butoane puse împreună, cu bara selecției după o regulă (28.2↑-35…-42), și zece excepții ale catalogului scoase (10.9↑f), unite în `main`.** **339** (linia aranjamentelor, `b6f5ef542`, în `3b9a3d5ba`): la „astea 3 ar trebui sa stea impreuna” al owner-ului, „Verifică vectorii”, „Arată traseul” și 3D stau împreună în extensia barei, în Insule; în Clasic, textul pe grupuri și nodul ales; mânerul de pe arc și Delete pe un nod refuzat; bara selecției se așază după o regulă (`src/canvas/locBara.ts`: sub formă, apoi deasupra, apoi în formă, sub mânere, mereu în zona liberă), cu o probă pe toate înălțimile formei. Trei runde de recenzie pe locul barei, apoi recenzia pe toată felia (51150160226), fără nimic important. **340** (linia tăierii, `a8f429a9f`, în `560b31dd5`): zece excepții ale catalogului controalelor scoase doar prin rescrierea sursei, la recomandarea liniei (10.9↑f; recenzia 51150165929, fără nimic important). Completul 51153930427, verde. Pornirea cu ușa și cu Atelierul, 124,637 / 125 kB. Mărunțișurile, cerute ca 28.2↑-43 și 10.9↑f-2. Tot acum, `18652b61d` (unirea 338, turația scrisă cu punct) e pe test, cu proba de fum bună. **341** (`4924d1ee8`): 28.9↑f-6 (otrăvurile P16, E09, valorile din manual fără separator de mii) și otrava S07 din `18.1h16.py`, rămasă fără țintă după 3.Bn; doar probe și documente; rapidul 51165892532. Încă 14 otrăvuri vechi fără țintă în listele exportului, cerute ca 28.9↑f-7.
- 22.12.2026, seara (unirea 338 din cloud): **turația scrisă cu punct (28.9↑f…f-5, felia 1 din auditul din 21.12), unită în `main`.** Linia exportului, `9d66e4cdf`, în `5f74c2cf4`: o turație scrisă „18.000” nu mai ajunge `M3 S18`; vitezele se citesc și se scriu fără ambiguitate (98,425 ca „98,4250”); o turație sub pragul controlerului (`$30`) cere bifa, pe freză, înaintea lui Exportă; CSV-ul frezelor nu mai lasă un număr rupt de virgulă să intre pe coloana vecină (proba pe proprietate, 12 480 de rânduri, cu fiecare sfat din mesaje urmat), iar numerele între ghilimele se citesc cu virgula zecimală. Cinci runde de recenzie: la f-3 și f-4, câte un rând rupt care intra deplasat (plonjarea 4250); recenziile pe toată felia (Opus 5.5 51126854848, Opus 5.6 51126865164), nimic important. Completul 51130566895, verde. **Mișcă mașina:** proba owner-ului, întâi în aer (o turație scrisă cu punct, un CSV de freze cu virgulă). Mărunțișurile (otrăvurile P16 și E09 fără țintă, valorile din manual cu separator de mii), cerute ca 28.9↑f-6. Tot acum: 10.9↑f pornită pe linia tăierii (excepțiile catalogului, la recomandarea ei); 28.2↑-42 cerută aranjamentelor (bara selecției, după o regulă, cu o probă pe toate înălțimile).
- 22.12.2026, după-amiaza (unirile 331–337 din cloud): **catalogul controalelor (10.9↑e-7), recenzia implicită cu Opus 5.6 (3.Bq, ADR 0148) și gărzile senderului cu palparea în inch și portul serial (3.Bn…3.Bn-3, 3.Bo…3.Bo-7; ADR 0151, 0152; feliile 2 și 3 din auditul din 21.12), unite în `main`.** **331** (linia tăierii, `baada5e17`, în `92889715a`): la „Unește și micșorează (Recommended)” al owner-ului, după a cincea rundă de recenzie cu găuri latente de același fel; linia trece pe regula prudentă după nume (10.9↑e-8 și e-9, pe ramura ei). **332** (sesiunea principală, `74f319f5a`, în `04538ce3e`): la „Ambele, pe mașină (Recommended)”: recenzia implicită e Opus 5.6, iar o felie care mișcă mașina primește două recenzii, cu Opus 5.5 și cu Opus 5.6. **333** (sesiunea principală, pe `wip/3.Bn-sender` și `wip/3.Bo-inch-serial`, `98c24830e`, în `0b99e566c`): pornirea, continuarea și reluarea doar cu mașina oprită; nicio procedură între Oprește și banner; palparea cu raportarea în inch (`$13=1`, și FluidNC); octeții pierduți pe portul serial închid legătura și la o oprire M0 / M6 și cât se așteaptă bannerul; Pornește spune procedura pe tot drumul ei (3.Bo-5, după recenzia lui 3.Bo-4 cu Opus 5.5). Primul complet al unirii a căzut la proba senderului prin extensie: oprirea venea în mers, emulatorul dădea `ALARM:3`, iar Pornește aștepta, pe drept, deblocarea; proba oprește acum din pauză (3.Bo-6). Fiecare rundă a avut două recenzii; ultimele n-au găsit nimic important; mărunțișurile lui 3.Bo-6 (un comentariu, otrăvurile D03, D04 și M01 fără ancoră) sunt în 3.Bo-7 (`24b86cb38`). **334** (linia tăierii, `ce56c4f49`, în `f80f1d927`): regula prudentă după nume a catalogului controalelor (10.9↑e-8, e-9), cu recenzia fără nimic important; **336** (linia tăierii, `167d9caf0`, în `83a7342a8`): 10.9↑e-10, antetul cititorului și oracolul, recenzia fără nimic important (două mărunțișuri în probe, la linie, ca e-11). Completele 51054178632 (332), 51070705150 (333) și 51071494372 (334), verzi; 335 și 336, doar comentarii, documente și probe, pe rapid (336: 51091337985). **337** (`3aea16d36`): 10.9↑e-11, cele două mărunțișuri ale recenziei lui e-10, doar în probe; recenzia, nimic de raportat; rapidul 51112302506. **Mișcă mașina:** proba owner-ului, întâi în aer (gărzile, palparea în inch, portul serial). Tot acum, owner-ul a cerut „Verifică vectorii”, „Arată traseul” și 3D împreună („astea 3 ar trebui sa stea impreuna”): linia aranjamentelor a făcut 28.2↑-39 (cu -40); recenzia (51088697021) a găsit bara selecției sub barele de sus cu o formă cât foaia, deci -35…-40 intră cu 28.2↑-41.
- 22.12.2026, înainte de prânz (unirile 329 și 330 din cloud): **nodul ales în grila Clasicului (28.2↑-34, ADR 0254) și modelul recenziei, la alegere (3.Bp, ADR 0148), unite în `main`.** **329** (linia aranjamentelor, `fa668429a`, exact arborele lui `7c6b9c14f` cu `main` adus; completul 51011607417 și rapidul 51011609928, verzi): cu unealta Noduri, în Clasic, secțiunea „Nodul ales” arată X / Y ale nodului și ale mânerelor, în coordonatele foii; o valoare scrisă mută nodul, „Scoate nodul” face ce face Delete; pornirea 124,424 / 125 kB. **330** (sesiunea principală, `85ab22bbc`), la „Fă proba” al owner-ului, pentru proba recenziei cu Opus 5.6: pachetul agentului 0.3.333 nu cunoștea Opus 5.6 (fără prețul lui, plafonul de 3 $ nu s-ar fi ținut), deci trece pe 0.3.354; `agent.yml` are intrarea `model` (implicit Opus 5.5, sau Opus 5.6; orice alt nume, și Fable, refuzat înaintea costului); raportul spune jetoanele fiecărui model, un preț necunoscut de SDK și dacă modelul cerut chiar a răspuns. Otrăvurile 15 / 15. Rulează cinci recenzii de comparație (10.9↑e-6 și 28.2↑-34, câte una pe fiecare model, plus 3.Bp). **Regula publicării, precizată:** un push în `main` strică publicarea doar până pornește completul ei (scriptul îl pornește doar pe vârful lui `main`); după aceea, publicarea merge pe sha-ul ei. Implicitul recenziei rămâne Opus 5.5 până la decizia owner-ului, după probă.
- 22.12.2026, la prânz (unirea 328 din cloud): **grila proprietăților în Clasic și mărunțișurile recenziei barei de context (28.2↑-31, -36; ADR 0254), unite în `main`** (linia aranjamentelor, `9ea73ebe`, pe porțile ei: completul 50999801593 și rapidul 50999804773, verzi; arborele unirii diferă doar prin registru). Panoul Proprietăți din Clasic e o grilă: eticheta și valoarea pe un rând, coloana etichetelor la 42 %, titlurile ca bare de grup. E doar CSS, adus cu panoul; pornirea crește cu 0,014 kB, la 124,4 / 125. Pe telefon rămâne panoul Insulelor. Nodul ales (-34) și textul pe grupuri (-35) vin după. Recenzia 51007172552 (0,53 $): nimic important. Înainte, `a949a641` (unirile 324, 326, 327) a ajuns pe test, cu proba de fum bună. **Nimic nu se împinge în `main` cât rulează o publicare:** scriptul pornește completul doar pe vârful lui `main`.
- 22.12.2026, dimineața (unirea 326 din cloud): **bara de context a Clasicului, filele foilor și reparațiile recenziei ei (28.2↑-15, -32, -5, -33; ADR 0254), unite în `main`** (linia aranjamentelor, `1892aaed`; unirea peste 327, completul 50986696632 și rapidul 50986696788, verzi). Lățimea, înălțimea și rotirea selecției în bara de context, cu lacătul; filele foilor cu meniul lor; fila Trasee cu motivul tradus când timpul lipsește. Din recenzia lui -15…-5: numele literale ale câmpurilor în catalog, cu proba că orice `data-context` e un id din registru; fereastra unei extensii sub bara de meniuri; „aceeași valoare” comparată cu valoarea arătată. **Un câmp nou al unei bare scrie `data-camp` sau `data-buton` literal: `data-context` e doar al acțiunilor registrului.** Recenzia lotului (50986373766, 1,62 $): nimic important; trei mărunțișuri, trimise liniei. Pornirea, 124,4 / 125 kB.
- 22.12.2026, dimineața (unirea 327 din cloud): **numele probei dominoului la zi în Easy 3Draw (3.Cg-20, ADR 0415; Easy 3Draw rămâne 18.90.0), unit în `main`** (linia atelierului, `bf8acb70`, pe porțile ei: rapidele 50978514252 și 50978556003 și completul 50978511485, verzi; arborele unirii diferă de el doar prin registru). Mărunțișul recenziei lui 3.Cg-19: fișierul probei e `trenulet.verificare.trasa.munca.test.ts`, titlul spune 3.Cg-19, iar listele de otrăvuri 3.Cg-18 și 3.Cg-19 îl numesc. Doar probe și documente. Recenzia 50986079510 (0,42 $): nimic de raportat. Tot atunci, **lotul tăierii 10.9↑e…e-4 s-a întors la linie ca 10.9↑e-5**: recenzia 50983967486 a găsit trei găuri latente confirmate (lista atinsă prin al treilea parametru al funcției date lui `forEach`, parametrul opțional, `export const` citită); i s-a cerut o listă albă de forme, iar o a cincea rundă cu o gaură de același fel ar micșora ținta, cu owner-ul.
- 22.12.2026, dimineața (unirea 324 din cloud): **proba căderilor în lanț pe numărători, nu pe timp (3.Cg-19, ADR 0415;
  Easy 3Draw rămâne 18.90.0), unită în `main`** (linia atelierului, `8a34d4f4`, mărunțișul recenziei lui 3.Cg-18): proba
  numără trecerile prin plase (un Proxy pe `tri`), deci același număr pe orice mașină (dominoul de 9 niveluri: 39 228 de
  treceri când cade, 29 664 când stă; marginea 3×). Arborele unirii diferă de commit-ul liniei doar prin registru, deci a
  intrat pe porțile ei (completul 50958723427 pe același cod, rapidele pe `8a34d4f4`, verzi). Recenzia 50976725811 (0,50 $):
  nimic de raportat; un mărunțiș (titlul și numele fișierului probei spun încă „timp”). Tot dimineața, **două felii
  întoarse la linii după recenzie:** 10.9↑e…e-3 (tăierea, a treia rundă pe catalogul controalelor: cerută ca 10.9↑e-4, cu
  regula „necunoscut din principiu” și un oracol care execută fragmentele) și 28.2↑-15, -32, -5 (aranjamentele:
  `data-context` pe câmpurile barei de context; fereastra extensiei peste bara de meniuri; cerute ca 28.2↑-33).
- 22.12.2026, dimineața (felia 3.Bl, a sesiunii principale): **pașii de o singură dată ai rapidului, într-un job al lor, în
  `main`** (`5c84dc12`, adus direct, peste unirea 321). După unirea 321, felia 1 a rapidului a fost oprită la limita de 15
  minute de trei ori din patru (rulările 50949612344, 50956466079 și reluarea ei), cu probele trecute, deci publicarea
  lui `0715a685` nu pleca. Cauza imediată: runnere lente (suma duratelor probelor ~2 140 s față de ~1 400, uniform, pe
  aceleași probe vechi). De fond: felia 1 mai făcea și tipurile, regulile de import, build-ul determinist și licențele (~3
  minute; p90 750 s din 900 pe 40 de rulări). Acum pașii aceia au jobul `verificari`, iar feliile rulează doar probe (pe
  ramură, felia 1: 566 s). Arborele lui 3.Bl e codul lui `0715a685` (completul 50949610406, verde) plus `rapid.yml`, cu
  rapidul verde pe el; recenzia 50962418826 (0,27 $): nimic de raportat. **Rămâne o cauză de fond, la owner:** nouă probe
  unitare trec de un minut, deși regula cere împărțirea lor (cea mai lungă, 295 s, în `intrari-rampa.octeti.oracol.test.ts`;
  apoi 123, 120, 95, 91, 89, 82, 73, 65 s); împărțirea lor (felia 3.Bm) a fost pornită ca workflow cu 7 agenți și blocată
  de modul auto, fiindcă owner-ul n-o ceruse.
- 22.12.2026, dimineața (unirea 321 din cloud): **căderile în lanț fără muncă exponențială, în Easy 3Draw (3.Cg-18,
  ADR 0415; Easy 3Draw 18.90.0), unită în `main`** (linia atelierului, `cbd099f4`; peste unirea 320, completul unirii
  50949610406, verde). Recenzia lui 3.Cg-17 găsise costul exponențial al căderilor în lanț (un domino de 9 niveluri: 44
  s); acum bucla judecă o dată pe rundă și ține minte aplecările, cu aceleași verdicte (0,7 s), iar cifrele din ADR 0415
  sunt la zi. Recenzia 50949579659 (0,76 $): nimic de raportat; un mărunțiș, sigur doar pe jumătate (proba de timp
  unitară, cu rezerva de ~2×, poate cădea pe o mașină încărcată), trimis liniei. Doar pachetul extensiei; pornirea
  aplicației, neatinsă. **La owner:** feliile auditului; ADR 0415, 0188, 0296.
- 22.12.2026, noaptea (unirea 320 din cloud): **fila Trasee a Clasicului (28.2↑-29, ADR 0254), cu mărunțișurile lui
  -30, unită în `main`** (linia aranjamentelor, `42c46f359`; peste unirea 319, completul unirii 50940095724, verde). Fila
  Trasee: ordinea tăierii cu timpul fiecărei operații, totalul egal cu cipul timpului, frezele și opririle, un clic pe rând
  alege piesa; „Arată traseul” și „Animează” prin registru. Mărunțișurile lui -30: proba și otrava lipirii pe straturi
  (unul ascuns nu dă ținte, unul blocat da), otrava E13 îndreptată, mesajul în zona „mesaj” la alegerea unei forme de pe un
  strat ascuns sau blocat (decizia, scrisă în ADR 0254, se poate întoarce). Butoanele filelor n-au mai `id` calculat, deci
  excepția catalogului a plecat. Echivalența pe linie, împărțită în patru: felia 4 a rapidului trecuse de 15 minute.
  Recenzia 50940044917 (2,00 $): patru mărunțișuri (fila care rămâne pe „Se calculează…” când timpul cade, butoanele
  filelor fără nume de control, un fișier numit greșit în fișă, proba numelui lung), trimise liniei. 319 e pe test
  (`72b07c0d`, proba de fum bună).
- 22.12.2026, după miezul nopții (unirea 319 din cloud): **căderea care trage după ea piesele care se țin de cea care
  cade, în Easy 3Draw (3.Cg-16 și 3.Cg-17, ADR 0415; Easy 3Draw 18.89.0), unită în `main`** (linia atelierului,
  `9a355259`, pe porțile ei: completul 50921911243, verde; arborele unirii e chiar al lui). Recenzia lui 3.Cg-16 (50907026231)
  găsise un lucru important (vecina de care piesa s-a aplecat se pierdea din „odată cu” când sarcinile o aduceau înapoi pe
  sprijin), reparat în 3.Cg-17 cu proba întâi; recenzia lor împreună (50932294517, 1,43 $): două mărunțișuri, căderile în
  lanț care pot costa exponențial pe un turn foarte înalt și câteva cifre din ADR, trimise liniei. Tot atunci, **10.9↑e**
  (tăierea, partea a doua a catalogului controalelor: valorile citite din sursă) **nu a intrat:** recenzia 50932187506 a
  găsit un lucru important latent (o variabilă declarată altfel decât prin `.map` putea primi valorile unei liste de mai sus,
  deci un clic fără nume, nesemnalat); se întoarce ca 10.9↑e-2. **La owner:** feliile auditului; ADR 0415, 0188, 0296.
- 21.12.2026, noaptea (unirile 315–318 din cloud): **mărunțișurile exportului de relief (24.1↑c), pasul decupării
  guilloche-ului și catalogul controalelor fără expresii (10.9↑c-3, 10.9↑d), straturile Clasicului cu deselectarea
  (28.2↑-14, 28.2↑-30) și legenda semnului feliilor aduse (3.Bk-2), unite în `main`** (`unire-1221h`, completul
  50911955129, verde la a doua încercare: prima a căzut doar la `npm install -g firebase-tools@15.18.0`, cu un 404 pentru
  `ip-address` 10.7.8, publicată cu 18 secunde înainte). **315** exportul (`05a0e586`): comentariul marginilor dalelor,
  calea scriitorilor din ADR 0296, proba marginii libere; recenzia 50898766434, un mărunțiș (numele unei probe). **316**
  tăierea (`1189fe8f`): 10.9↑c-3, pasul decupării pe cubică din viteza maximă a curbei; 10.9↑d, `scripts/catalog-controale.ts`
  refuză orice atribut de nume scris ca expresie în afara `scripts/catalog-exceptii.ts` (135 de excepții, fiecare cu
  motivul); recenziile 50907040079 (nimic) și 50907055553 (două mărunțișuri, pentru partea a doua a catalogului). **317**
  aranjamentele (`62e42dc7`): 28.2↑-14, ochiul și lacătul straturilor în Clasic; 28.2↑-30, o formă aleasă care ajunge pe un
  strat ascuns sau blocat iese din selecție, oricum ar ajunge acolo; recenziile 50891359178 (un lucru important, făcut în
  -30) și 50907069637 (trei mărunțișuri). La unire, catalogul nou a refuzat `id={`fila-stanga-${f}`}` din -14: excepția,
  cu motivul `cod`, pusă de sesiunea principală (`d780a985`); linia o scoate scriind id-ul literal. **318** 3.Bk-2 (sesiunea
  principală): `PRAG_ADUSE`, comun cu `semnAduse` și dat legendei ca {prag}. **3.Cg-16** (atelierul, căderea care trage
  după ea piesele care se țin de cea care cade, ADR 0415) **nu a intrat:** recenzia 50907026231 a găsit un lucru important
  (vecina de care piesa s-a aplecat se pierde din „odată cu” când sarcinile o aduc înapoi pe sprijin); se întoarce ca
  3.Cg-17. **Tot atunci, auditul cerut de owner** („continua, vreau sa pornesti aun audit care sa descopere buguri sau
  lucruri care se pot imbunatati, si care nu sunt deja in roadmap sau in plan”): 17 agenți, 34 de minute, ~12 M tokeni; 51
  de constatări confirmate (~45 unice), 10 care pot mișca mașina greșit, 12 felii propuse, în `docs/linii/audit-21-12.md`
  (`ffeaf49d`). **La owner:** ce felii din audit pornesc (recomandat: 1, turația scrisă cu punct; 2, gărzile senderului;
  3, palparea în inch și Web Serial); ADR 0415 (atelierul), 0188 și 0296, cu recomandarea aplicată.
- 21.12.2026, seara (unirile 313–314 din cloud): **guilloche-ul în „Copiază în rețea” (10.9↑a–c și reparațiile lui, ADR 0188
  propus), mărunțișurile chenarului (10.8↑b-2) și semnul feliilor aduse în cronologia roadmap-ului (3.Bk), unite în `main`**
  (`unire-1221f`, completul 50892495619, verde). **313** tăierea (`be868475`, la „ok, continua cu recomandarile liniilor”):
  10.8↑b-2, cele cinci mărunțișuri ale recenziei chenarului; 10.9↑a–b, guilloche-ul ca model pur (spirograful, rozeta) și
  decuparea la o regiune, cu oracolul pe hârtie; 10.9↑c, al cincilea fel din „Copiază în rețea”, „Guilloche”, cu
  previzualizarea din workerul CAM și „Fă guilloche-ul” (+13 octeți gzip în pornire, aprobați de sesiunea principală: cu
  ușa și Atelierul 124,6 / 125); 10.9↑c-2, reparațiile celor două lucruri importante găsite de recenzie (decuparea judeca
  puncte după coardă, deci scăpa treceri pe cubicele cu coarda scurtă; butonul „Fă …” pierduse numele din catalogul
  controalelor). Recenziile: 50878773810, 50878788296, 50878802160, 50882203056. **314** 3.Bk (sesiunea principală): cu
  c-2, etapa 10 ajunge la 100 de felii aduse, iar „↑100” ieșea din coloana ei în cronologia din `/admin` (completul lui
  `be868475`, căzut la `documentatie.emulator.spec.ts:312`); `semnAduse` scrie doar numărul de la 100 în sus, cu proba
  unitară întâi și otrăvurile 3 / 3; recenzia (50892636584): două mărunțișuri, pentru 3.Bk-2. **La owner:** cele cinci
  întrebări din ADR 0188 (guilloche-ul), cu recomandarea aplicată. Programul trimis la mașină, neatins.
- 21.12.2026, seara (unirea 312 din cloud): **relieful ca STL sau OBJ (24.1↑a–b, ADR 0296 propus), unit în `main`**
  (linia exportului, `2c405652`, aleasă de ea la „ok, continua cu recomandarile liniilor”: rândul 70 din prag, v1, „de
  făcut”). În panoul reliefului, „Exportă ca STL / OBJ”: straturile vizibile compuse, STL binar sau OBJ, închis cu bază
  plană (implicit 2 mm sub cel mai jos punct) sau doar suprafața, cu toleranța (implicit 0,02 mm); plasa RTIN pe dale de
  256, în workerul reliefului (`src/relief/plasa.ts`, cererea `spre-plasa`), cu dalele lipite fără găuri și plafonul de 10 M
  de triunghiuri. Programul, documentul și serverul, neatinse; pornirea neschimbată, totalul +3,5 kB (~1 232 / 1 400).
  Arborele unirii e chiar al lui `2c405652`, deci a intrat pe porțile liniei (completul 50877611948, verde; otrăvurile
  27 / 27). Recenzia (50885759891, 0,85 $): nimic important, trei mărunțișuri de text (ADR-ul și comentariul despre
  marginile comune ale dalelor, calea scriitorilor din ADR, proba din browser a marginii libere), trimise liniei. **La
  owner:** cele cinci întrebări din ADR 0296, cu recomandarea aplicată (1a–5a: exportul din panou; închisă sau deschisă,
  implicit închisă; toleranța ca abatere garantată; în sistemul reliefului; STL binar și OBJ, fără STL text).
- 21.12.2026, dimineața: **liniile pornesc cu recomandările lor** („ok, continua cu recomandarile liniilor”, în sesiunea
  principală, după publicarea unirii 311): tăierea, întâi 10.8↑b-2 (cele cinci mărunțișuri ale recenziei chenarului), apoi
  guilloche, cu ADR-ul propus și codul cu recomandarea aplicată; atelierul, felia recomandată din nota liniei (un ADR scurt
  din 0410–0419, dacă e o direcție nouă), cu proba pe proprietate de la început; aranjamentele, felia următoare a Clasicului
  din ADR 0254, cu comentariul din `Panza.tsx` lăsat de recenzia lui -28; exportul, felia pe care o recomandă din notă, din
  ADR 0295 sau din prag. Limitele rămân: fără schemă fără numărul dat de sesiunea principală (următorul, v48), nimic care
  mișcă mașina fără oracol și recenzie, pornirea nu crește (~124,6 / 125). Linia 3D are la owner doar probe pe mașină și
  măsurători, deci nu pornește nimic; abonamentele așteaptă cheile Stripe.
- 21.12.2026, dimineața (unirea 311 din cloud): **proba cursorului, mai strânsă (28.2↑-28), unită în `main`** (linia
  aranjamentelor, `2aaaa400`; doar probe și documente): proba „—” cu mausul în afara pânzei citește cursorul după ce pânza
  a desenat vederea nouă și încă o dată după un cadru și 300 ms; ADR 0254 spune că rotița ține punctul de sub cursor, iar
  cazul care deosebește e Mărește. Arborele unirii e chiar al lui `2aaaa400`, deci a intrat pe porțile liniei (rapidul
  50720746220, completul 50720744710, verzi; otrăvurile 28.2-27, 4 / 4). Recenzia (50730146481, 0,35 $): un mărunțiș, un
  comentariu din `Panza.tsx` cu vechea formulare despre rotiță, trimis liniei. Unirile 308–310 sunt pe test din 21.12,
  noaptea (`df8b5846`), proba de fum bună.
- 21.12.2026, noaptea (unirile 308–310 din cloud): **greutatea dată vecinelor în Easy 3Draw (3.Cg-12…-15), cursorul care
  urmează vederea (28.2↑-27) și chenarul în secțiunea Copiere (10.8↑b), unite în `main`** (stiva `unire-1221c`, completul
  50716088598, verde). **308** atelierul (`bdc23ad6`, ADR 0414, Easy 3Draw 18.87.0): după patru runde de recenzie pe aceeași
  regulă (greutatea dublată, apoi un nivel mai jos, apoi lipsă la mai multe suporturi), regula generală propusă de sesiunea
  principală, w·V·(1 − f), cu f partea din greutatea bucății care ajunge deja în vecină pe lanțul de suporturi, și proba pe
  proprietate în ambele sensuri (400 de scene); recenzia lotului (50715895015): nimic de raportat. **309** aranjamentele
  (`47a6bb1c`): cursorul din bara de jos arată punctul de sub maus după zoomul cerut și potrivire (rotița ține deja punctul de sub cursor); recenzia
  50719680432, două mărunțișuri. **310** tăierea (`13353937`): al patrulea fel din „Copiază în rețea”, „Chenar”, cu
  previzualizarea din workerul CAM și „Fă chenarul”; recenzia 50715900265, cinci mărunțișuri; la unire, ciocnirea din
  `actiuniExportCalcul.ts` (importurile) și catalogul controalelor, rezolvate cu ambele părți. Pornirea, cu ușa și cu
  Atelierul, ~124,6 / 125.
- 21.12.2026, noaptea (unirile 306–307 din cloud): **chenarul vectorial, partea pură (10.8↑a-1…a-5), și probele
  aranjamentelor cu bara de sus pe negația telefonului (28.2↑-24…-26), unite în `main`** (stiva `unire-1221a` ⊂ `b`,
  completul 50701464983, verde la a doua rulare: prima a căzut doar la instalarea lui Edge, 403 de la
  `packages.microsoft.com`). **306** chenarul (`e0b6ab96`, linia tăierii, ADR 0187): motivul repetat de-a lungul unui
  contur, cu motivul de colț sau laturile pe bisectoare, fără interfață încă (10.8↑b); după trei runde de recenzie cu
  lucruri importante (vârfurile sub 30°, tangenta nulă, vârful dublat, cubica curbă cu mânerul retras), linia a pus o
  gardă generală pe ieșire (abaterea peste toleranță sau un motiv ieșit din bandă dau refuz, nu `ok`), care a prins încă
  două cazuri; recenzia lotului întreg (50700652965): nimic important. **307** aranjamentele (`23f62822`): -24 și -26 doar
  probe (recenziile 50695018663 și 50701423212 au găsit probe care nu dovedeau ce spuneau, trimise ca 28.2↑-27, cu
  cursorul care rămâne vechi după un zoom fără mișcarea mausului); -25, interogările barei de sus pe
  `not (max-width: 40rem)`. Atelierul (3.Cg-12…-15) așteaptă regula generală a părții laterale.
- 20.12.2026, seara (unirea 305 din cloud): **cursorul cu virgula limbii, Clasicul oferit în Aspect și probele cotelor cu
  mai multe file (28.2↑-22, -23; 10.4↑g-3), unite în `main`** (`357c6581`, completul 50674962913, verde). **28.2↑-22**:
  coordonatele cursorului din bara de stare în formatul limbii, în Clasic și în Insule; recenzia 50670362168, nimic important
  (două mărunțișuri în probe, trimise liniei). **28.2↑-23**: Aspectul oferă Clasicul (decizia owner-ului de mai jos), cu
  mărunțișurile recenziilor lui -20 și -21; recenzia 50674898834, nimic important (proba focusului doar pe funcția pură;
  numerele -22 / -23 inversate în registru, îndreptate aici). **10.4↑g-3**: doar probe (regulile de margine ale cotelor cu
  mai multe file); recenzia 50670366806, nimic de raportat. **10.8↑a-2** (chenarul) a doua oară înapoi la linie: un vârf
  dublat ascunde colțul, iar ramura de rezervă din `laLungime` nu e probată; linia face o probă din sămânță pe căile ciudate.
- 20.12.2026, seara (unirile 303–304 din cloud): **Clasicul cu bara de stare și telefonul (28.2↑-4, -19b, -20, -21) și
  setările cotelor cu mai multe file (10.4↑g-2), unite în `main`.** **303** (`ccd8e9a3`, pe test din ~18:15, proba de fum
  bună): bara de stare a Clasicului; pe telefon, Clasicul arată ca Insulele; un Ctrl+X dat înaintea modulului editării își
  păstrează refuzul (cauza probei instabile `clipboard.spec.ts:146`, forțată pe ordinea rea); completul 50650406900, verde;
  recenziile 50650443593 (-20) și 50650445816 (-21), nimic important (șase mărunțișuri, în 28.2↑-22, cu oferta din Aspect).
  **304** (`d30c5f95`): setările și ochiul cotelor urmează celelalte file ale browserului (evenimentul `storage`, ca
  „Mașina mea”), deci o filă veche nu le mai scrie peste cele noi, nici în cont; pornită de owner în sesiunea liniei
  exportului („Pornește repararea cotelor cu mai multe file”), răspunsul la întrebarea pusă de sesiunea principală;
  completul 50661930619, verde; recenzia 50658791574, nimic important. **Întoarse liniilor, după recenzie:** 3.Cg-12 (un
  lucru important: suportul unei bucăți aplecate pe propriul suport primea greutatea de două ori; 3.Cg-13) și 10.8↑a-1 (două
  lucruri importante: vârfurile sub 30° pliază motivul fără refuz; tangenta nulă la capătul unei cubice dă colțuri false).
- 20.12.2026, seara: **Clasicul se oferă în Aspect acum, cu meniurile și bara de stare, fără să aștepte panourile cu
  file** („Oferă-l acum”, owner-ul, în sesiunea principală, la întrebarea „Clasicul apare în Aspect acum (meniuri și bara
  de stare) sau abia odată cu panourile cu file?”; răspunsul la întrebarea deschisă din ADR 0254, care schimbă 5a: oferta
  nu mai așteaptă 28.2↑-14). O face linia aranjamentelor ca 28.2↑-23, după unirea 303 (28.2↑-4, -19b, -20, -21), cu
  mărunțișurile recenziilor lui -20 și -21 (focusul din Aspect pe un aranjament oprit, aceeași interogare a telefonului în
  JS și în CSS, refuzul ținut golit la altă selecție); 28.2↑-22 sunt coordonatele cursorului cu virgula limbii.
- 20.12.2026, seara (unirea 302 din cloud): **28.9↑e-3, bifa „cât foaia” care face vechi rezultatul exportului și proba
  cotelor, unită în `main` și publicată pe test** (`852e5c9e`, din ~16:25, proba de fum bună). Linia exportului,
  `60ae02a6`, pe porțile ei (completul 50634200147, verde la a doua rulare: prima a căzut doar la proba instabilă
  `clipboard.spec.ts:146`, trimisă liniei aranjamentelor); recenzia 50642988566 (0,32 $): nimic de raportat. Cu ea,
  „Mașina mea” (28.9↑a…e-3) e întreagă. La linia aranjamentelor: 28.2↑-20 (proba clipboardului) și 28.2↑-21 (Clasicul pe
  telefon e Insulele; Aspectul nu-l oferă încă), cu porțile în lucru, de unit cu 28.2↑-4.
- 20.12.2026, după-amiaza (unirile 299–301 din cloud): **proba lui 3.Cg-11, bara de meniuri a Clasicului și „Mașina mea”
  în cont, unite în `main` și publicate pe test** (`8ff78a60`, din ~14:15, proba de fum bună; funcția `preferinte`
  actualizată înaintea site-ului). **299** 3.Cg-11 (`cac3319d`: proba ramurii fără rădăcină a limitei de 15°, plafonul de
  90° scris în ADR 0413 ca măsurătoare; doar probe și documente, pe porțile liniei; recenzia 50623708680, nimic
  important). **300** bara de meniuri a Clasicului, 28.2↑-3, -12, -13, -16, -17, -18 și -19 (`715ad271`): șapte meniuri
  din registru, cu Alt / F10, iar tastele unui meniu deschis le ia un ascultător pus la pornire, înaintea oricărei unelte
  (decizia owner-ului din 20.12, după cinci recenzii la rând cu un caz nou); recenzia lui -19 (50627051440), doar un
  mărunțiș (o otravă fără ancoră, mutată de linie în `7d5c8a8b`); completul stivei 50627108141, verde. Clasicul încă nu se
  poate alege din Aspect: asta vine cu 28.2↑-4. **301** 28.9↑e și e-2 (`8ff78a60`): valorile „Mașinii mele” se țin și în
  cont, prin callable-ul `preferinte`, cheia `masina`; fereastra exportului deschisă urmează valorile de acum și scrie
  doar câmpul schimbat, iar Setările citesc contul la deschidere; recenziile 50620377542 (două lucruri importante,
  reparate în e-2) și 50628729518 (nimic important; bifa „cât foaia” și proba cotelor, cerute ca 28.9↑e-3); completul
  stivei 50628791190, verde (unit 13 292 / 0 pe ramura liniei, e2e, emulatoarele, paginile). Pornirea cu ușa și cu
  Atelierul 124,2 / 125 kB; totalul ~1 220 / 1 400.
- 20.12.2026, la prânz (a două sute nouăzeci și opta unire din cloud): **3.Cg-10, limita de 15° a celei de-a doua
  aplecări socotită exact (ADR 0413; Easy 3Draw 18.83.0), unită în `main` și publicată pe test** (`7fae2156`, din
  ~11:35, proba de fum bună). Căutarea vecinelor la a doua aplecare mergea până la 15° minus înclinarea de acum, o
  margine de jos; acum limita e prima rădăcină pozitivă a lui c + a·cos φ + b·sin φ = cos 15°. Pe 8 000 de scene pe
  bloc, 53 de verdicte „cade” trec în „pe”; pe masă, 2 „se răstoarnă” trec în „stă”; construcțiile gata, neschimbate.
  Arborele unirii diferă de commit-ul probat al liniei (`ff22dd63`) doar prin registru, deci a intrat pe porțile ei:
  completul 50607104259, verde (unit 13 283 / 0, e2e 755 + 750, funcțiile 249 / 249, paginile 88 / 88); completul de pe
  `main` 50613600663, verde. **Recenzia** (50612124294, 0,70 $): nicio greșeală în motor; ramura „înclinarea nu
  ajunge la 15°” (decizia 2 din ADR 0413) n-are probă, iar otrava M11 o prindea doar pe ocolite; plafonul de 90° taie
  și o rădăcină existentă peste 90°. Cerute liniei ca 3.Cg-11 (proba, otrava, ADR-ul la zi). PR-ul #226 închis.
- 20.12.2026, dimineața: **atelierul pornește 3.Cg-10, limita de 15° socotită exact la a doua aplecare** („Pornește
  limita exactă”, owner-ul, scris direct în sesiunea liniei atelierului la 08:41, verificat de sesiunea principală în
  transcrierea ei). Easy 3Draw 18.83.0, cu ADR 0413 dacă schimbă o decizie; doar pachetul extensiei. Tot dimineața,
  owner-ul a confirmat și în sesiunea liniei aranjamentelor ascultătorul de la pornire („mergem cu propunerea
  sesiunii principale”), deci 28.2↑-18 e în lucru. Și exportul pornește 28.9↑e, „Mașina mea” ținută și în cont („Pornește
  Mașina mea în cont”, owner-ul, în sesiunea liniei la 08:41, verificat; ADR 0295, alegerea 3b): o cheie nouă, `masina`, în
  callable-ul `preferinte`, fără regulă nouă și fără schemă; la publicare, serverul întâi.
- 20.12.2026, noaptea: **tastatura meniului Clasicului: un ascultător pus la pornire** („Ascultător de la pornire”,
  owner-ul, la întrebarea de după a cincea recenzie). Bara de meniuri (28.2↑-3) și reparațiile ei (-12, -13, -16, -17)
  n-au intrat în `main`: fiecare recenzie a găsit un caz nou în care o tastă apăsată cu meniul deschis ajungea la
  desen (Alt+T, calea Pen, dialogurile peste meniu, clicul în Safari, apoi săgețile, Arcul, Nodurile, Cuțitul). Cauza
  de fond: bara vine leneș, deci ascultătoarele uneltelor primesc tastele înaintea ei. Felia 28.2↑-18 pune un
  ascultător mic chiar la pornire, pe `window`, la captură, înaintea oricărei unelte. Cât un meniu e deschis și
  focusul e pe pagină, el întoarce focusul pe titlul meniului și îi retrimite tasta, iar tasta nu mai ajunge la desen.
  Reparațiile anterioare (Escape la captură în bară, garda Pen după meniul deschis) ies în aceeași felie, iar fiecare
  unealtă cu ascultător la captură primește proba ei. Costul: ~0,1–0,2 kB la pornire (azi 124,1 / 125 cu ușa și cu
  Atelierul); peste 125, felia își face întâi loc. Clasicul nu se poate încă alege din Aspect, deci nimic n-a ajuns la
  utilizatori.
- 19.12.2026, seara (unirile 294–297 din cloud): **mărunțișurile recenziilor și modul urechilor închis și pentru meniul
  foii, unite în `main`.** **294** 28.9↑d-4 (`dba7e7e5`: un comentariu mutat la locul lui, comportamentul neschimbat);
  **295** 10.7↑b-3 (`aa78f05d`: workerul CAM spune întâi că a primit cererea, deci o cădere de după e o eroare de
  calcul; otrăvurile 3 / 3); **296** 28.2↑-10 (`a170f3a2`: în modul urechilor și al încrucișărilor deschis din export
  trec doar Lipire, Grilă și uneltele, deci locurile urechilor nu se mai pot pierde sub mod; o acțiune care aruncă
  intră în pașii de dinaintea erorii; otrăvurile 5 / 7, M03 practic echivalentă), pe test, proba de fum bună; **297**
  28.2↑-11 (`3cf99f0c`: „Proprietăți” și „Așază pe foi…” din meniul foii nu mai ocolesc garda modului urechilor;
  completul 50529848644 verde). **Recenziile:** 28.9↑d-4, 10.7↑b-3 fără nimic; 28.2↑-10 un lucru dinainte (meniul foii),
  reparat în -11; 28.2↑-11 două mărunțișuri (o probă `toHaveCount(0)` care trece imediat, un motiv nepotrivit la
  „Așază pe foi”), la linie. **28.2↑-3 (bara de meniuri a Clasicului, `1a6b7308`) n-a intrat:** recenzia 50530510607
  (1,31 $) a găsit două lucruri importante, verificate în cod: Alt+T deschide meniul Traseu și comută și „Arată
  traseul” (ascultătorul din `App` nu se uită la Alt), iar rândurile meniurilor nu arată tastele din tabelul
  scurtăturilor. Întoarse liniei ca 28.2↑-12, înaintea lui 28.2↑-4; Clasicul nu se poate încă alege din Aspectul,
  deci nimic nu ajungea la utilizatori. Pornirea cu ușa și cu Atelierul: 124,2 / 125 kB.
- 19.12.2026, după-amiaza (unirile 290–293 din cloud): **reparațiile recenziilor de azi, unite în `main` și publicate
  pe test** (`501b5df0`, din ~16:45, proba de fum bună). **290** 28.2↑-8 și 28.2↑-9 (`3661f737`; clipboardul nu mai
  pierde plicul în tăcere când stocarea nu-l ține; butoanele barei în modul urechilor; proba lui „Oprește” din paletă
  verifică oprirea; acțiunile Mașinii nu mai trec prin Proiectare), **291** 3.Bj-2 (scriptul publicării cere serverului
  rapidul de pe main, `--branch main`) și explicația probei lui 19.1↑m-6, **292** 28.9↑d-3 (citirea `$$` refuzată în
  lucrare cu motivul fluxului), **293** 10.7↑b-2 (motivele offsetului căilor deschise, căderea workerului booleanului).
  Stivele h → j, una peste alta, fiecare cu completul ei verde; ciocnirile, doar în DEVLOG și în traduceri (reunite după
  cheie). **Recenziile:** 28.9↑d-3, 10.7↑b-2, 3.Bj și 19.1↑m-6 fără nimic important (mărunțișurile, la linii sau făcute);
  **28.2↑-8 un lucru important** (o acțiune care aruncă nu mai intră în pașii de dinaintea erorii) și **28.2↑-9 un lucru
  important care atinge mașina**: în modul urechilor deschis din export trece acum orice acțiune pe document (Unește,
  Taie, ștergerea foii), deci locurile urechilor se pot pierde sub mod, iar piesa ar ieși tăiată fără urechi. Întoarse
  liniei aranjamentelor ca 28.2↑-10, cu prioritate înaintea barei de meniuri; până atunci, pe test, desenul nu se
  editează în modul urechilor. Pornirea cu ușa și cu Atelierul: 124,2 / 125 kB.
- 19.12.2026 (unirile 277–289 din cloud, după pauza din 16.12; „Ok, s-a resetat usage-ul. Poti sa repornesti totul”):
  **Clasicul (ADR 0254 și primele felii), booleanul pe oricâte forme și offsetul căilor deschise (ADR 0186), rândul 69
  din prag (conturul reliefului și bagheta, ADR 0328), „Citește setările de la mașină” (ADR 0295) și contactele ridicate
  din Easy 3Draw (ADR 0412), unite în `main` și publicate pe test.** **277** ADR 0254 propus (`bc5f146e`, acceptat cu
  „Da, 1a–5a”); **278** 28.9↑d (`5af67ecd`); **279** 3.Cg-9 (Easy 3Draw 18.82.0, PR #225); **280** 10.7↑a; **281**
  28.2↑-0 și -1 (scheletul Clasicului, Decupează / Copiază / Lipește); **282** rândul 69, 19.1↑m-1…m-4 (`e73eaa0f`, cu
  proba treptei în `76e0076f`), pe test din ~13:30, proba de fum bună. **283** 28.9↑d-2, **284** 10.7↑b, **285** 28.2↑-2
  și -7 (acțiunile editării și restul rândurilor în registru; primul complet căzuse la `boolean.spec.ts:94`, booleanul
  din registru cerea exact două forme, peste 10.7↑a: reparat de linie în `835305b8`), în `2da8e2ec`, pe test din ~14:20.
  **286–287** 19.1↑m-5 și m-6 (bagheta cu toleranța zecimală, marginea grilei, `DEPARTE` scos; otrăvurile 5 / 5),
  **288** 3.Bj (scriptul publicării caută rapidul doar pe main: se blocase pe un rapid anulat al altei ramuri cu același
  sha), **289** 10.7↑a-2 (gaura unirii după definiție), în `f03c7376`. **Recenziile** (limita API ridicată la 200 $):
  3.Cg-9 un mărunțiș vechi; 10.7↑a un lucru important (refuzul fals „complicat”), reparat în a-2; 28.2↑-0/-1 un lucru
  important (semnul clipboardului scris înaintea stocării, întors liniei ca 28.2↑-1b); m-4 toleranța zecimală, reparată în
  m-5; m-5, m-6, 3.Bj, 28.9↑d-2, 10.7↑a-2 fără nimic important (mărunțișurile, la linii sau în 3.Bj-2); 10.7↑b două
  mărunțișuri (→ 10.7↑b-2); **28.2↑-2…-7 două lucruri importante**: în modul urechilor deschis din export butoanele barei nu
  mai fac nimic (acum în `main` și pe test, doar interfața) și proba lui „Oprește” din paletă nu verifică nimic, întoarse
  liniei ca 28.2↑-7b, înaintea oricărei felii noi. Mărimile, din porțile stivelor: pornirea sub 125 kB, totalul sub
  1 400 kB (ADR 0149). **La owner:** felia atelierului cu limita exactă de 15° (recomandat „Nu încă”), proba în aer a
  urechilor pe goluri, cheile Stripe.
- 16.12.2026, după-amiaza, a doua întrebare: **propunerea tăierii din prag, acceptată cu recomandările** („A, apoi B
  (Recomandat)”, „Celelalte din prima (Recomandat)”, „Da, făcut (Recomandat)”, „Linia 3D, după (Recomandat)”). Linia
  tăierii face 10.7↑a (Unește, Scade, Intersectează pe oricâte forme închise; la Scade, celelalte din prima) și 10.7↑b
  (offsetul unei căi deschise în desen și colțurile ascuțite), cu ADR 0186, fără schemă și fără mașină; rândul 35 din
  prag trece „făcut”. **Rândul 69** (conturul vectorial al reliefului pe un interval de înălțime și bagheta pe relief)
  e felia următoare a liniei 3D.
- 16.12.2026, după-amiaza: **liniile oprite, repornite cu recomandările** (formularul sesiunii principale, după unirea
  276, pe test din 10:4x, proba de fum bună). Owner-ul a ales „Da, pornește (Recommended)”, „Linia propune una
  (Recommended)”, „Propune din prag (Recommended)” și „Întâi propunerea (Recommended)”. **Exportul:** „Ia setările de la
  mașină” în Setări › Mașina mea (ADR 0295, alegerea 6, a): citește `$$` de la controlerul legat, doar citire, probat pe
  emulatorul GRBL, fără creștere în pornire. **Atelierul:** linia alege una din cele patru rămase după ADR 0411 (frecarea
  pe un sprijin înclinat, greutatea pe vecine, contactele care se ridică, vecina deja atinsă), cu un ADR scurt din
  0410–0419, apoi codul. **Tăierea:** propunerea din prag (2–4 felii, cu recomandarea), fără cod până la răspuns.
  **Clasicul:** propunerea liniei aranjamentelor (ordinea feliilor, mărimile, ce intră în pornire, întrebările), fără cod
  până la răspuns. Linia 3D n-are felie fără cuvântul owner-ului (proba în aer a urechilor pe goluri; întrebările
  reliefului și ale frezelor).
- 16.12.2026, la prânz (unirile 274–276 din cloud): **Ctrl+D cu cotele (10.4↑z-15), Setări › Mașina mea întreagă
  (28.9↑b-2) și urechile pe orice gol al feliei (21.C↑l…l-4), unite în `main`** (sesiunea principală). **274**
  (`4c51b5b0`, linia cotelor, ADR 0333 întrebarea 2, a): duplicarea mutată într-o bucată adusă la cerere, apoi copiază și
  cotele; cu ea, ADR 0333 e încheiat, iar linia cotelor se oprește. **275** (`4135fdab`, linia exportului, ADR 0295):
  secțiunea „Mașina mea” din Setări, întreagă (+1,2 kB; +19 B în pornire, numele bucății în lista de preîncărcare,
  acceptate); pe test, proba de fum bună. **276** (linia 3D, `wip/3d`, `39c98196`; ADR 0394, întrebarea 8, b; **mișcă
  mașina**): golurile tăiate prin foaie primesc urechi pe normala mediată, unde ating o insulă; urechile golului ocrotite
  ca cele de afară, cu inelul care ține golul ca insulă a urechii (`src/cam/insuleUrechi.ts`, pur, cu probele pe hârtie);
  contururile cu mai multe profile numărate o dată. **Trei recenzii independente** (recenzenți separați, limita contului
  API refuză `agent.yml`; ~740k, ~729k și ~653k tokeni): prima, cilindrul unei urechi a golului netăiat pe o insulă de
  dincolo de un inel subțire (+0,185 mm pe vecin) și zece otrăvuri fără ancoră (21.C↑l-2); a doua, profilele dublate
  numărate de două ori (urechea golului tăiată în gol, puntea de 2 mm la 1 mm) și o condiție scoasă greșit (21.C↑l-3); a
  treia, o probă care nu atingea paza ei și modulul nou de ~30 de ori mai lent pe piese cu multe goluri (21.C↑l-4: 144
  de goluri, 0,41 s în loc de 9,4 s). Două limite mai vechi, scrise în ADR (un element cu profil exterior și interior pe
  același contur; un alt element cu exact geometria golului), cu lemn în plus, nu tăiat în piesă. Otrăvurile: `21.C-l`
  12 / 12, `21.C-l2` 9 / 9, `21.C-l3` 3 / 3, plus martorii. **La owner:** proba în aer (golurile cu urechi, un inel cu o
  insulă în gol); plafonul pornirii (124,2 / 125 kB cu ușa și cu Atelierul).
- 16.12.2026, dimineața (unirile 270–273 din cloud; răspunsurile owner-ului la patru întrebări): **plafonul total 1 400
  kB (ADR 0149), urechi pe orice gol al feliei (ADR 0394, întrebarea 8, b), Setări › Mașina mea întreagă, Ctrl+D cu
  cotele**. La formular, owner-ul a ales „Ridic la 1 400 kB (Recomandat)”, „Secțiunea întreagă”, „Urechi pe orice gol”
  și „Da, mutând acțiunea (Recomandat)”. **Plafonul:** totalul era 1 197,4 / 1 200 kB; acum 1 400, totul rămâne în
  precache, pornirea rămâne 125 kB (`wip/3.Bj-plafon`, unirea 273, `908ece2e`; completul 49725693770 verde). Mutarea a
  patru funcții la prima folosire (imprimanta ~66 kB, trasarea ~39, modelele ~28, extensiile ~20) a rămas scrisă în ADR
  ca alternativă. **Mașina mea:** linia exportului face 28.9↑b întreagă (+1,2 kB). **Ctrl+D:** linia cotelor mută întâi
  duplicarea într-o bucată adusă la cerere, apoi copiază și cotele (ADR 0333, întrebarea 2, a). **Urechile pe gol:**
  felia 21.C↑l, pe linia 3D (`wip/3d`, `a769a352`): golul dintre insulele unei felii primește urechi în dreptul
  urechilor insulelor din el (altfel la distanțe egale pe drumul dinăuntru), ocrotite de degroșare și finisare, cu
  culoarul prin gol; o cupolă din golul unui inel nu mai cade (probat cu judecata independentă a simulatorului din
  oracole); costul, ca la urechile de afară: umărul discului pe piesă lângă gol. Otrăvurile 12 / 12. **Mișcă mașina:**
  recenzie independentă înaintea unirii, proba owner-ului în aer. **Limita contului API** refuză iar `agent.yml`
  („regain access on 2027-01-01”): recenzia o face un recenzent separat, pornit de sesiunea principală. Înainte,
  **unirile 270–272** (linia cotelor, ADR 0333): „Leagă din nou” pe o cotă dezlegată (10.4↑z-12, `143504b7`), cotele
  mutate odată cu forma pe altă foaie (z-13, `c3a7f0f7`), sfatul uneltei Cote mai scurt (z-14, `0abfa33f`; completul pe
  `main` a căzut doar la un 403 al `packages.microsoft.com` la instalarea lui Edge, reluat verde); toate pe test,
  probele de fum bune.
- 15.12.2026, noaptea (unirile 264–269 din cloud): **urechea feliei tăiată la golul dintre insule (21.C↑j…j-3), cotele
  conducătoare pe unghi și pe lungime (10.4↑z-9, z-10), „Fă relief din model” exact (20.1↑k-2…k-4, documentul v47), proba
  pieselor desprinse pe felie (21.C↑k), „Mașina mea” (28.9↑a, c) și cifra vie a cotei (10.4↑z-11), unite în `main`; linia
  „3D”, pornită** (sesiunea principală). La „vreau sa unim toate 3 liniile de lucru intr-una singura pe un worktree al tau,
  care sa se ocupe de tot ce este 3d.” al owner-ului, cu „Relief, modele, frezele întregi” și „Eu, într-un worktree
  (Recomandat)”: relieful, „3D din modele” și frezele întregi sunt o singură linie, lucrată de sesiunea principală pe
  `wip/3d` (nota `docs/linii/3d.md`); sesiunile celor trei, arhivate după predări. Înainte, la „Fă relief din model”: „Exact,
  cu câmp nou (v47)”. **264** (frezele, PR-ul #221) și **265** (cota pe unghi), în `7bb76370`, pe test, proba de fum bună.
  **266** (linia 3D): documentul v47 (`conservativ` pe stratul făcut din model: dalele în sus, citirea pe celulă, amestecul
  refuzat cu motiv); recenzia independentă, ca agent separat (limita API): un lucru important, reparat în k-3. **Prima unire
  266 căzuse la 31 de probe care țineau schema pe 46** (otrava „mai nouă” urca prin lanț la 47, iar intervalele se opreau la
  46): reparate în k-4, după suita unitară întreagă (13 148 / 0), cum cere regula schemei noi. 21.C↑k: exportul spune cupola
  din golul unui inel, la orice rază; „Pune urechile unde țin” e oferit, dar nu repară (ADR 0394, întrebarea 8, la owner).
  **267** (cotele z-10), **268** (exportul, PR-ul #224; 28.9↑b, Setări › Mașina mea, +1,2 kB, parcată până la decizia pe
  plafon), **269** (cotele z-11; ADR 0333 propus). Porțile: completul stivei 266–268 (49653360135) și al lui 269
  (49657233279), verzi: unit 13 163 (13 151 trecute, 12 sărite pe Linux, 0 căzute), e2e, emulatoarele și paginile. Pe test: `e6416a41`, proba de fum bună. Pornirea cu ușa
  și cu Atelierul 124,4 / 125, **totalul 1 197,0 / 1 200 kB: mai sunt ~3 kB**. **Un câmp nou al documentului ia v48.** La
  owner: plafonul total (cu 28.9↑b a, b sau c), ADR 0394 întrebarea 8, ADR 0333 întrebările 1–3.
- 15.12.2026, seara (unirea 263 din cloud): **cotele de poziție (10.4↑y, ADR 0331 §4) pe documentul v46, unite în `main` și
  publicate pe test** (sesiunea principală, `0257660f`, completul ramurii de unire 49605595719 verde). X sau Y ale unui punct
  față de originea foii sau de un zero ales, „Cotează găurile”, DIMENSION ordinate în DXF; migrarea v45 → v46 refuză un v45
  cu o cotă `pozitie` (constatarea 1 a recenziei independente); recenzia (cota care dispărea la zoom mic, zero-ul pe altă
  foaie, Shift + clic, cotele duplicate, semnul în DXF, regula `cam-fara-cote`) reparată în `9ada3b79`, iar trecerea pe v46
  citită de sesiunea principală. Pe test: `0257660f`, proba de fum bună. **Un câmp nou al documentului ia v47.** Pornirea
  cu ușa și cu Atelierul e la 124,5 / 125 kB, totalul ~1 189 / 1 200: amândouă plafoanele sunt aproape pline. Linia cotelor
  pornește 10.4↑α (cota conducătoare pe unghi, fără schemă), cu recomandarea ei.
- 15.12.2026, seara (unirile 259–262 din cloud): **podeaua reliefului la planul zero (19.1↑l…l-4, documentul v45),
  otrăvurile rămase în urmă ale reliefului (18.1↑k), modelele 3D din formatele vechi (20.1↑i-1…3) și otrăvurile VOID din
  `20.1f-2`, unite în `main`** (sesiunea principală). **Unirea 259** (linia reliefului, PR-ul `AndreiBesliu/cvs2#202`,
  `09c53daa`, arborele lui `ab28c22c` plus registrul): `podea: 'plan-zero'` pe finisare și degroșare, niciodată sub adâncimea
  operației; **documentul e acum v45**; recenzia lui #202 reparată în l-3, iar unirea cu zonele și cu felia, citită de
  sesiunea principală. **Unirea 260** (PR-ul `#222`, `458cec45`): 45 de ancore VOID, 38 mutate și prinse, 7 scoase cu motiv,
  nicio scăpare. **Unirea 261** (linia modelelor, `e3bfc451`, completul ramurii de unire 49592016307 verde): cititoarele 3DS,
  VRML 2.0 (și `.wrz`) și DXF 3D, în workerul modelului, cu corpusurile Python; totalul +3,6 kB (~1 189 / 1 200). **Unirea
  262** (`80145711`): Y06, Y16 și Y18 din `20.1f-2.py`, mutate. Apoi registrul otrăvurilor reliefului (`6e528edc`, PR-ul
  `#223`). Pe test: `e3bfc451`, proba de fum bună. **Un câmp nou al documentului ia v46 (cotele de poziție).** Varianta b a
  frezelor (21.C↑j, PR-ul `#221`): prima recenzie independentă (o probă care se compara cu codul verificat) și a doua (două
  contraexemple construite la garanția „niciodată peste”, fără urmări pe o placă tăiată prin `job.ts`), trimise liniei;
  unirea după reparații.
- 15.12.2026, după-amiaza (unirile 257–258 din cloud): **măsura reliefului pe felie (21.C↑c-5) și zonele modelelor 3D pe
  documentul v44 (20.1↑f, #187), unite în `main` și publicate pe test** (sesiunea principală). **Unirea 257** (linia
  frezelor, PR-ul `AndreiBesliu/cvs2#220`, `1ea91483`, arborele lui `f0906134` plus registrul): pe o felie, panoul
  „Suprafața, volumul și greutatea” măsoară fereastra feliei (aceeași `fereastraFelie` ca lucrarea); fără felie, aceleași
  numere, octet cu octet. **Unirea 258** (linia modelelor, `a4894d12`, completul ramurii de unire 49552153496 verde):
  **documentul e acum v44** (migrarea v43 → v44 doar pe număr, un v43 cu `zona` refuzat; oracolul documentului, corpusul de
  aur, cu rândul v44 pe `fc25ec1`). Peste recenzia zonelor (#187) și reparația ei (20.1↑f-7), unirile lui `main` de la linie:
  golul zonei citit din câmpul întreg, nu din fereastra feliei; lemnul urechilor (21.C↑i) măsurat pe liniile tăiate la zonă,
  cu `fara` tăiat la aceleași bucăți. Pe test: `a4894d12`, proba de fum bună. **Un câmp nou al documentului ia de acum v45
  (podeaua reliefului, #202), apoi v46 (cotele de poziție).** Linia modelelor pornește cititoarele formatelor vechi (3DS,
  VRML, DXF 3D), cu recomandarea ei și cu bugetul de mărime: totalul e 1 179,2 / 1 200 kB.
- 15.12.2026, după-amiaza (unirile 255–256 din cloud; decizia owner-ului): **urechea tăiată la golul dintre insule
  (21.C↑i, varianta b), pornită** („Fă și varianta b”, în sesiunea principală, la întrebarea „Faci și urechea tăiată la
  golul dintre insule?”). O face linia frezelor, după 21.C↑c-5 (măsura reliefului pe felie, în lucru). **Mișcă mașina:**
  ADR 0394 la zi și oracolul întâi, martorul fără urechi la gol octet cu octet, recenzie independentă înaintea unirii,
  proba pe mașină (întâi în aer) a owner-ului. Fără schemă nouă (v44 zonele, v45 relieful, v46 cotele). Înainte: **unirea
  255** (lista de otrăvuri `test/otravuri/4.A.py` a reliefului, PR-ul `AndreiBesliu/cvs2#218`, `1d4bf9f6`, doar probe) și
  **unirea 256** (21.C↑i, varianta a: lemnul urechilor feliei pe alte insule, spus la export, cu programul octet cu octet;
  PR-ul `#219`, `96e6b866`, arborele lui `4068bab57`, completul 49531188618 verde; totalul 1 178,9 / 1 200 kB, pornirea
  neschimbată). Recenzia independentă a cotelor de poziție (10.4↑y, cu un agent din sesiunea principală, limita contului
  API fiind atinsă): două constatări importante (compatibilitatea cu v46, cota care dispărea la zoom mic) și șase
  mărunțișuri, reparate de linie în `9ada3b79` (porțile verzi); felia intră pe v46, după zone (v44) și podeaua reliefului
  (v45). Zonele (#187) pe v44 își aduc `main`: ciocnire cu 21.C↑i în `src/cam/reliefFinisare.ts` (lemnul se măsoară pe
  liniile tăiate la zonă).
- 15.12.2026, la prânz (unirile 253–254 din cloud): **lotul frezelor #171 (documentul v43: modelul din felii, cu urechile,
  culoarul și laserul pe felii; ocolirea mandrinei; ADR 0393, 0394, 0395), unit în `main`** (sesiunea principală,
  `unire-1215e`, `2adebe01`, din `31ba5bb4`). Linia frezelor, `d3f0d16fe`, PR-ul #171 închis. Trei runde de recenzie cu
  recenzenți separați (API-ul la limită): lotul (trei lucruri importante: urechea fixă la 8 mm, prea multe urechi pe o buclă
  mică, culoarul peste alte insule), reparațiile (unul important: culoarul peste insula proprie, într-o concavitate
  îngustă), reparațiile acelora (nimic important); ultimele trei diferențe (toleranța culoarului, banda din frezele
  finisării, ocolirea pe blocurile reliefului, 21.D↑b-4), citite de sesiunea principală. Ciocnirile, doar în DEVLOG și într-o
  traducere. Porțile: completul liniei 49509009541 și al unirii 49516792188, verzi; pornirea 117,2 kB (cu ușa și cu Atelierul
  124,2 / 125), totalul 1 177,4 / 1 200. Pe test din 15.12, ~11:10, proba de fum bună. **254** (`f2b758ad`): otrava B08 din
  `4.A.py`, mutată pe codul lui h-18 (PR-ul #217), și nota din ADR 0395 §7 (programul ocolit iese desfăcut). **Cu v43 în
  `main`:** zonele trec pe v44, podeaua reliefului urmează pe v45, cotele pornesc §4 pe v46. **La owner:** urechea feliei
  tăiată la golul dintre insule (felia 21.C↑i, varianta b, recomandată de linie; mișcă mașina, ~1–1½ zile); între timp linia
  face varianta a (avertismentul cu lemnul rămas, programul octet cu octet).
- 15.12.2026, dimineața (unirile 250–252 din cloud): **relieful #193 (blocurile de tăieri în IR și programul compact,
  18.1↑h-11…h-16; timpul traseului, h-18), frezele #192 (valorile pe material pe fiecare foaie, 16.A↑g-4; „Dă-i T1” pe
  turații, g-5) și proba măsurii reliefului (19.1↑j-4), unite în `main`** (sesiunea principală). **250** (`dbeebd60`, în
  `79adb184`, același arbore ca cel probat, completul 49481572565): recenzia reparației h-18, făcută de un recenzent
  separat (API-ul la limită), corectă; un mărunțiș (otrava B08 din `4.A.py`, VOID), al liniei. **251** (`92333eb8e`, în
  `42f26043`, completul 49491990776), unită înaintea lotului frezelor, care are de reparat ce a găsit recenzia. **252**
  (`b35bc1cf`, în `4b7c4247`, completul 49499280013): proba `relief.masura.spec.ts:68`, căzută în completul lotului și o
  dată din 8 pe `main`, reparată în panou (valorile de dinainte, estompate, cât se calculează). Toate pe test, ultima din
  15.12 (`4b7c4247`), proba de fum bună. **Numerele schemei, după regula „felia gata prima ia numărul mai mic”:** v43
  frezele (lotul #171), v44 zonele (#187), v45 podeaua reliefului (#202), v46 și v47 cotele (§4 și adnotările). **Recenziile
  de azi (recenzenți separați, ~600–700 de mii de tokeni fiecare):** lotul frezelor, un lucru important (culoarul urechii
  peste insula proprie, într-o concavitate îngustă), reparat, iar reparația recenzată din nou, fără nimic important; zonele,
  un lucru important (rolul personalizat ștergea zona piesei), reparat, citit de sesiunea principală; podeaua reliefului,
  rotunjirea etichetei și fără câmpul nou (G-code-ul documentelor vechi), reparată în 19.1↑l-3. **La owner:** o etichetă mai
  scurtă a degroșării reliefului (se taie în comentariul G-code-ului pe orice document, deci schimbarea ar atinge toate
  programele cu degroșare); „Mașina mea”; ocolirea din Insule; Clasicul.
- 15.12.2026, după miezul nopții (a două sute patruzeci și noua unire din cloud): **cardurile verificării în Atelier
  (28.1↑s), comutatorul „Ghidaje” (28.1↑t) și zoomul din Insule (28.1↑u), unite în `main`** (sesiunea principală,
  `unire-1215a`, din `2d3d3f52`). Linia aranjamentelor, ramura `wip/28.1e-zoom`, `dd6e1d44` (ADR 0250; Ghidaje și
  Insule la „Da la amândouă” al owner-ului, 14.12 seara), unită în `b1dc8904`, fără nicio ciocnire. Primul complet al
  lotului (49398076189) căzuse la `regiuniF6.test.ts`, care ținea Insulele fără regiunea `panza` (doar proba); linia a
  adus apoi `main` și reparația anvelopei pe normală din 248. Porțile: completul liniei 49419564600 și al unirii
  49425981519, verzi; otrăvurile s 4 / 5 (S05 practic echivalentă), t 6 / 6, u 7 / 7. Pornirea 117,0 kB (cu ușa și cu
  Atelierul 124,0 / 125), totalul 1 155,3 / 1 200. Unirile 247–248 sunt pe test din 15.12, ~00:15 (`2d3d3f52`), proba de
  fum bună. **La owner:** foaia potrivită din Insule nu ocolește insula zoomului (ca în Atelier; ocolirea e o linie,
  `ocolit: true`); „Mașina mea” (linia exportului); Clasicul.
- 14.12.2026, noaptea (unirile 239–248 din cloud): **Nodurile și Transformarea în Atelier (28.1↑m, n), plățile în
  Venituri (29.A↑f-9), notele cotelor ca trăsături (10.4↑z-8), a doua înclinare și a doua aplecare din Easy 3Draw
  (3.Cg-7, 3.Cg-8; ADR 0410, 0411; Easy 3Draw 18.81.0), anvelopa „Pe normală” (10.6↑d, ADR 0185), STL-ul mare pe benzi
  (20.1↑j) și ascunsul pe benzi (20.1↑j-2), fișele de lucru ale exportului (28.8↑y, z; ADR 0293) și zona „mesaj” pentru
  tăiere, conversie, reparațiile verificării și refuzurile Cotelor (28.1↑o–r), unite în `main`**, într-o stivă (sesiunea
  principală, `unire-1214l` … `v`). **239–241** (`36d52946`, `629736b5`, `9d099b0f`), aduse cu `main` (registrul din
  14.12 seara) în `43aaf277`; completul 49380295629, verde; pe test din 14.12, ~21:35, proba de fum bună (serverul lui
  29.A↑f-9, întâi: `stripeWebhook`, regulile `stripePlati`, indexurile). **242** (3.Cg-7, `c5c9a3ef`) în `adc96637`,
  **243** (10.6↑d, `cbba1972`) în `f7d89133`, **244** (20.1↑j, `5bf895e07`) în `6fafb527`, **245** (28.8↑y, z,
  `12490983`) în `58264e95`, **246** (3.Cg-8, `644c8272`) în `51a021e4`: completele 49386388317 (242), 49390334792 (243)
  și 49401377059 (246, peste 244 și 245), verzi; pe test din 14.12, ~22:55 (`51a021e4`), proba de fum bună. **247**
  (20.1↑j-2, `79ff90bbe`) în `63b324fa` și **248** (28.1↑o–r, `ab35222e`) în `93d02995`: completul 49412329808 a căzut
  la o singură probă, a anvelopei pe normală (10.6↑d, unirea 243), care citea rezultatul în starea panoului, iar 28.1↑p
  îl mută în zona mesajelor: fiecare felie trecuse singură. Reparată pe unire, doar proba (`rezultat`, ca celelalte
  probe ale conversiei din 28.1↑p); `conversie.spec.ts`, 6 / 6 local, în Edge; completul din nou. Ciocnirile, doar în DEVLOG și în traducerile roadmap-ului (ambele părți, în ordinea cheilor). PR-urile `#205`,
  `#212`, `#213`, `#214` închise. 28.1↑s–u (cardurile verificării, Ghidaje, zoomul din Insule) au căzut întâi la
  `regiuniF6.test.ts` (proba ținea Insulele fără regiunea `panza`): reparată de linie, completul din nou. **La owner,
  din liniile de azi:** „Mașina mea” (linia exportului propune ca fereastra exportului să-și țină alegerile: originea,
  Z0, postul, unitățile, supracursa, Z-ul sigur, parcarea, `$$`-ul lipit; ADR-ul întâi); foaia potrivită din Insule nu
  ocolește insula zoomului (ca în Atelier; ocolită, foaia ar ieși cu ~15 % mai mică în prima vedere).
- 14.12.2026, seara: **„Da la amândouă”** (owner-ul, la recomandările liniei aranjamentelor, ADR 0250): un comutator
  „Ghidaje”, lângă Lipire și Grilă, care ascunde ghidajele doar pe ecran (ținut în browser, pe proiect, ca foaia activă;
  documentul și programul neatinse); în Insule, aceleași trei butoane de zoom ca în Atelier (−, +, „Arată toată foaia”),
  mai mici, în colțul din dreapta-jos al planșei (28.5↑). Câte o felie fiecare, după 28.1↑s (problemele verificării ca
  carduri, în Atelier, ideea 64, pornită de sesiunea principală pe recomandarea liniei). **Clasicul** (28.2↑, 28.3↑:
  bara de meniuri, panourile andocate, grila proprietăților, linia de comandă, cu clipboardul înainte) rămâne la owner:
  e o linie întreagă, iar propunerea cu ordinea și mărimea i se aduce la cerere.
- 14.12.2026, seara: **recenziile merg mai departe și fără creditul API** („daca se atinge limita continuam sa folosim
  altceva ca sa nu ne oprim”, owner-ul, după ce limita contului API a refuzat iar recenzia lotului frezelor). Cât timp
  `agent.yml` primește „You have reached your specified API usage limits”, recenzia independentă a unei felii care
  schimbă schema sau mișcă mașina o face un recenzent separat, pornit de sesiunea principală din abonamentul ei: același
  rol și aceleași reguli ca `SISTEM_RECENZIE` (`scripts/agent/recenzie-calcul.ts`), doar citire, pe un arbore detașat al
  commit-ului și pe diferența fără fișierele de aur; i se dă codul, nu concluzia. Un lot mare se împarte pe ADR-uri, câte
  un recenzent pe parte. Costul spus owner-ului: ~20–40 de minute și câteva sute de mii de tokeni pe recenzent. Primul:
  lotul frezelor (ADR 0394 și ADR 0395), doi recenzenți, pe `27c69a59`. Când limita se ridică, revine `agent.yml`.
- 14.12.2026, seara: **„mergem cu recomandarile tale”** (owner-ul, la cele patru întrebări rămase):
  1. **atelierul:** întâi a doua aplecare (după contactul cu o vecină, bucata se mai apleacă o dată, în jurul noului
     sprijin), apoi bucățile care stau doar pe alte piese; fiecare cu ADR-ul ei scurt din 0410–0419, codul cu recomandarea
     liniei aplicată; doar pachetul extensiei;
  2. **exportul (ADR 0293):** amândouă fișele, în ordine: o pagină a fișei de lucru pe fiecare foaie la „Toate foile”,
     apoi fișa dopurilor la incrustații; programul, octet cu octet;
  3. **tăierea:** ADR 0185 (anvelopa „Pe normală”) acceptat cu 1a–4a; codul cu recomandările aplicate, oracolul întâi;
  4. **limita contului API:** recomandarea era ca owner-ul s-o ridice în Console › Settings › Limits; verificată din nou
     după răspuns (recenzia 49372134679 a lotului frezelor): tot „regain access on 2027-01-01”. Recenziile rămân oprite
     până o ridică el.

  Condițiile tuturor rămân: fără schemă nouă (v43–v47 rezervate), nimic care să miște mașina, pornirea nu crește.
- 14.12.2026, seara (unirile 237–238 din cloud): **10.4↑z-7, 28.1↑k și 28.1↑l unite în `main`.** **237, 10.4↑z-7**
  (cotele, `4185a83e`, PR-ul `#209`, închis după unire; ADR 0332), unită în `932428c9`: în PDF și EPS, ă, Ă, ș, Ș, ț, Ț
  ies exact, cu glifele Helveticii standard (`/Differences` peste WinAnsi în PDF, un vector de codare în EPS, pe codurile
  128–133, doar când textul le folosește); ş și ţ cu sedilă se scriu ca ș și ț; â și î își păstrează codurile; nimic
  intrat ca font; fără ele, fișierele ies octet cu octet ca înainte (otrăvurile 10 / 10). **238, 28.1↑k și 28.1↑l**
  (aranjamentele, `4744ea2f`; ADR 0250), unită în `1e2240b8`: refuzurile barei traseului („Rotește 90°”, „Unește cu
  freza lui”) stau în zona „mesaj”, iar unirea reușită e mesajul acțiunii, cu „Anulează”; un rând refuzat din meniul de
  clic dreapta închide meniul, cu motivul în zonă, o singură dată (otrăvurile 3 / 3 și 1 / 2: M02, refuzul unui rând
  fără zonă proprie, nu se poate provoca azi din browser, scris în ADR). Completele: 49348985430, 49357050903, verzi;
  amândouă pe test, probele de fum bune. Mărimile: pornirea 116,9 kB, cu ușa și cu Atelierul **123,9 / 125**, totalul
  1 151,2 / 1 200. **Linia cotelor s-a oprit:** din ADR 0331 și 0332 nu mai rămâne nicio felie fără schemă; §4 (v44)
  vine după v43 al frezelor. Aranjamentele continuă cu Nodurile.
- 14.12.2026, după-amiaza (unirile 232–236 din cloud, la „ok, continua” al owner-ului): **3.Cg-6, 28.1↑i, 20.1↑h,
  10.4↑z-6 și 28.1↑j unite în `main`.** **232, 3.Cg-6** (atelierul, `906ecfe6`; ADR 0349), unită în `38614dbe`: în
  verificarea din „Modelul”, o bucată de pe masă care se apleacă spre răsturnare se poate opri și pe o piesă vecină, în
  aceleași 15°, dacă centrul ei de greutate cade în locul nou; vecina nu primește greutatea; doar avertisment (Easy 3Draw
  18.79.0; otrăvurile 14 / 14). **233, 28.1↑i** (aranjamentele, `7c035117`; ADR 0250), unită în `a1fb2dfe`: refuzurile
  oglindirii, booleanului, grupării, degrupării și ale lui „Desprinde” stau în zona „mesaj”, roșii, fără „Anulează”, până
  la altă selecție (otrăvurile 9 / 9). **234, 20.1↑h** (linia „3D din modele”, `9d0f4050d`, PR-ul `#207`; ADR 0350,
  răspunsul 8a), unită în `ddaebf10`: fișa plăcii 20 (`docs/etape/placa-20.md`), pe MDF 18 de 160 × 100, cu două modele
  STL (trei terase, o semisferă pe o bază), degroșarea T1 și finisarea T2, fișierele de aur și cotele prezise de oracolul
  3D; doar probe și documente (otrăvurile 8 / 8). Constatarea liniei, scrisă în ADR 0350: pe pante, câmpul conservativ
  lasă finisarea cu ~2 · c · tan(pantă) peste rețea, mai mult decât „1,5 celule”; la c = 0,05, sub 0,1 mm. **235,
  10.4↑z-6** (cotele, `177e9d44`, PR-ul `#206`; ADR 0332), unită în `9ded45b5`: notele operațiilor și găurile numărate
  ies și în exportul vectorilor; modelul notelor rămâne în bucata textelor, deci pornirea nu crește (prima raportare a
  liniei avea cifrele mărimii greșite, cu două bucăți noi; reparată de linie, completul vechi oprit; otrăvurile 17 / 17).
  **236, 28.1↑j** (aranjamentele, `03671111`), unită în `ff1a9592`: rezultatul legării căilor e mesajul acțiunii, cu
  „Anulează”; refuzul, refuz (otrăvurile 5 / 5). Completele stivei: 49318692114, 49319605904, 49321556713, 49329073615,
  49336479752, toate verzi; toate pe test, probele de fum bune. Mărimile: pornirea 117,0 kB, cu ușa și cu Atelierul
  **123,9 / 125**, totalul 1 151,0 / 1 200. **Pornite pe recomandările liniilor:** cotele, 10.4↑z-7 (diacriticele exacte
  în PDF și EPS, cu glifele Helveticii); aranjamentele, familia barei traseului. Frezele aduc `main` mâine dimineață
  (`fise: 11`, cu plăcile 20 și 21); lotul lor și relieful așteaptă recenzia, oprită de limita contului API.
- 14.12.2026 (unirile 229–231 din cloud, din recomandările acceptate de owner în aceeași zi): **3.Ye, 3.Cg-5 și 28.1↑h
  unite în `main`.** **229, 3.Ye** (atelierul, `3124eb69`; ADR 0346, „Pinioanele de 14 dinți”; ADR 0347 cu alegerile lui
  3.Cg-4 hotărâte), unită în `15ab0a4e`: la „Macara pe șenile”, „Pinioanele: 10 / 14 dinți”; pe 14, șenilele se închid
  fără joc, iar totul urcă odată cu solul; pe 10, construcția iese octet cu octet ca înainte (Easy 3Draw 18.77.0;
  otrăvurile 20 / 20). **230, 3.Cg-5** (atelierul, `13ad5ec0`; ADR 0348, care schimbă decizia 2 din ADR 0347), unită în
  `a8cb1139`: o bucată care stă pe altele fără prindere își dă greutatea, cu tot ce poartă, celor de dedesubt (pe mai
  multe contacte, ca o pârghie), iar bucata de dedesubt primește „Ar cădea…” sau „Se răstoarnă… sub greutatea pieselor
  de deasupra” (Easy 3Draw 18.78.0; otrăvurile 21 / 21). **231, 28.1↑h și h-2** (aranjamentele, `568c4641`; ADR 0250),
  unită în `0b2f74b0`: zona „mesaj”, numele acțiunii care a schimbat documentul timp de 6 s, cu „Anulează” (Ctrl+Z);
  doar butonul primește mausul, o apăsare în afara lui strânge mesajul înaintea gestului (h-2, după cinci probe vechi
  căzute la linie). Linia și-a făcut loc: `useEscapeFereastra` a ieșit din pornire. Otrăvurile 19 / 19. Completele:
  49250006386, 49259028206, 49259905697, toate verzi; toate trei pe test, probele de fum bune. Mărimile: pornirea
  117,0 kB, cu ușa și cu Atelierul **123,9 / 125**, totalul 1 150,4 / 1 200. **Liniile atelierului și aranjamentelor n-au
  felie pornită;** Ghidajele, Insulele și Clasicul rămân la owner.
- 14.12.2026: **„mergem cu recomandarile tale”** (owner-ul, la întrebările de după unirile 224–228):
  1. **3.Cg-4** rămâne cu alegerile liniei: pragul de 15°, locul de pe masă din vârfurile plaselor, placa „Brațului de
     macara” care crește;
  2. **atelierul**: întâi pinionul de 14 dinți la macaraua pe șenile (Easy 3Draw 18.77.0), apoi „greutatea de deasupra”,
     cu un ADR nou din intervalul liniei și codul cu recomandările aplicate;
  3. **aranjamentele**: următoarea idee din 28.1↑, zona „mesaj” cu „Anulează”, doar dacă nu crește pornirea (cu ușa și cu
     Atelierul, 124,0 / 125 kB); Ghidajele, Insulele și Clasicul rămân la owner;
  4. **salvarea singură în cont (15.C↑e-6)** nu se face acum (ADR 0371, întrebarea 1, a);
  5. **plafonul pornirii rămâne 125 kB**: o felie care adaugă în pornire își face întâi loc;
  6. **recenziile** rămân oprite până când owner-ul ridică limita contului API (Console); frezele (v43) și relieful
     19.1↑l (v47) așteaptă pe ramurile lor.
- 13.12.2026, dimineața (a două sute douăzeci și opta unire din cloud): **28.1↑g și 28.1↑g-2 (F6 prin zonele
  aranjamentului, Shift+F10 și tasta Meniu) unite în `main`** (linia aranjamentelor, `a175c862`; ADR 0250, ideile lui
  28.1↑, din recomandarea ei, la „pornește sesiunile cu recomandările lor”), în `5036d63e` (completul 49057984730,
  verde). F6 / Shift+F6 trec prin zonele scrise în aranjament (`regiuni`; ce nu se vede, e inert sau n-are butoane se
  sare); Shift+F10 și tasta Meniu deschid meniul de clic dreapta în mijlocul selecției, cu focusul pe primul rând.
  28.1↑g-2: oprirea meniului nativ după tastă pornea de la 0 față de `performance.now()`, deci înghițea un clic dreapta
  din prima secundă după încărcare (trei probe căzute în completul liniei); acum pornește de la −∞. Otrăvurile 21 / 21.
  **Mărimea, după 228:** pornirea 117,0 kB, cu ușa 123,5, **cu Atelierul 124,0 / 125 kB**: o felie care adaugă în
  pornire își face întâi loc (o bucată adusă la cerere) sau cere decizia owner-ului pe plafon (ADR 0146). Totalul
  1 149,4 / 1 200.
- 13.12.2026, noaptea (a două sute douăzeci și șaptea unire din cloud): **3.Cg-4 („se răstoarnă” pentru bucățile de pe
  masă; Easy 3Draw 18.76.0) unită în `main`** (linia atelierului, `c4280a05`, PR-ul `AndreiBesliu/cvs2#203`; ADR 0347,
  completarea, deciziile 5–10), în `d9f506cc` (completul 49053974661, verde). O bucată de pe masă se răstoarnă când
  centrul ei de greutate, văzut de sus, iese din locul pe care stă (vârfurile plaselor care ating masa, plus piesele pe
  care se sprijină) și, aplecată peste marginea cea mai apropiată, nu se oprește strâmbă cu cel mult 15°. Construcțiile
  gata rămân fără avertisment: placa „Brațului de macara” crește sub braț (pe 4 × 4 se răsturnau 46 din 144 de
  combinații). Otrăvurile 26 / 26 (trei prinse abia cu o prismă care se înclină de două ori). Doar pachetul extensiei;
  aplicația nu se schimbă. **La owner, cu recomandarea liniei aplicată:** pragul de 15° (alternativele: 5°, care ar cere
  alt corp la bărci, sau nicio așezare), locul de pe masă din vârfurile plaselor (nu din fețe) și placa macaralei care
  crește (alternativele: brațul scurtat sau ridicat, cu avertisment; o contragreutate). Greutatea de deasupra și pinionul
  de 14 dinți la macaraua pe șenile rămân propuneri, nepornite. Versiunea următoare a pachetului: 18.77.0.
- 13.12.2026, noaptea (unirile 224–226 din cloud): **28.1↑f-3 și proiectele în cont 15.C↑e-4 și e-5 unite în `main`.**
  **224, 28.1↑f-3** (linia aranjamentelor, `c0cee7a1`, doar probe: proba meniului de clic dreapta din Atelier, care căzuse
  la 390 px, cu panoul listei deschis). **225, 15.C↑e-4** (versiunile și coșul din cont în fereastră, spațiul proiectelor
  în `/admin`, nota de confidențialitate; `4a01954f`, otrăvurile 21 / 21), unită în `b796b8ab`: completul stivei
  49040898448, verde; pe test, proba de fum bună. Pe drum, **o greșeală mai veche, reparată:** salvarea setărilor
  conturilor din `/admin` rescria documentul și ștergea `zileGratie` (grația abonamentelor); acum unește câmpurile, cu
  proba pe emulatoare. **226, 15.C↑e-5** (telefonul: proiectele din cont la pornire, doar de citit, „Trimite la mașină”;
  otrăvurile 10 / 10, două după proba întărită: Ctrl+A nu alege nimic în aplicație). Primul ei complet a căzut la
  `raportor.spec.ts`: felia desprinsese de `catch` citirea titlului filei, deci fără IndexedDB căderea pleca la raportor;
  reparată pe ramura feliei (`Promise.all` cu `catch`), cu proba roșie întâi și otrăvurile `15.C-e5b.py` 2 / 2. Mărimile, după 226: pornirea
  116,8 kB (cu ușa 123,3, cu Atelierul 123,7 / 125: mai sunt 1,3 kB), totalul 1 148,2 / 1 200, `/admin` 158,3 / 200.
  **Linia aranjamentelor**, fără felie de pornit singură, a primit cuvântul pentru recomandarea ei, F6 prin zone și
  Shift+F10 (doar tastatura), din „pornește sesiunile cu recomandările lor”; restul ideilor lui 28.1↑ (zona „mesaj”,
  Ghidajele, Insulele, Clasicul) rămân la owner. **La owner:** limita contului API (recenziile datorate: frezele v43,
  relieful 19.1↑l v47, zonele, unirile 213–226); propunerile atelierului (greutatea de deasupra, cu un ADR nou;
  pinionul de 14 dinți la macaraua pe șenile); e-6 (salvarea singură în cont), dacă o vrea.
- 12–13.12.2026, noaptea (unirile 213–223 din cloud și proiectele în cont): **29.A↑f-8, 3.Cg-3, 28.1↑f-2, 3.Bc, 20.1↑g,
  3.Yd-2, 3.Bf și 3.Cx-3 unite în `main`; 15.C↑e-1, e-2 și e-3 (proiectele în cont: serverul, coșul și curățarea de
  noapte, fereastra), scrise de sesiunea principală.**
  **213, 29.A↑f-8** (abonamentele: cuponul străin rămâne cu „Lasă”, hotărât de owner), unită în `7bdd38f5` (completul
  48998689797, la a doua încercare: prima a căzut la proba instabilă `atelier.potrivire.spec.ts:120`); ADR 0400 la zi în
  `373b49f7`. **214, 3.Cg-3** („ar cădea”, Easy 3Draw 18.73.0), unită în `25a691ad`. **215, 28.1↑f-2** (linia
  aranjamentelor, `3e89318f`: proba meniului de clic dreapta din Atelier trece prin `clicDreaptaPePanza`, care spune unde a
  ajuns `contextmenu`; ADR 0250, cele trei alegeri hotărâte), unită în `3a2ed5f1`. Proba a mai căzut o dată, în completul
  lui 3.Bc: instantaneul ARIA de la cădere arăta panoul listei deschis la 390 px, deci linia caută cauza (28.1↑f-3).
  **216, 3.Bc** (completul în joburi paralele: `rapid`, `browser` în două felii, `timp`, `emulatoare`), felia mea, unită în
  `d7eebdd1` (completul 49012904624, verde la a doua încercare). Unirile 213–214 pe test (`2e7abcd9`), proba de fum bună.
  **15.C↑e (ADR 0371, acceptat cu 1a–7a):** serverul din ADR s-a împărțit în **e-1**, callable-ul `proiecte` (lista,
  urcarea și coborârea în părți de cel mult 4 MiB, câte 6 MiB pe cerere, fișierele o singură dată pe cont după amprenta
  SHA-256, versiunea pusă pe versiunea văzută, plafoanele: 500 MB setabili în `setari/conturi.spatiuProiecteMb`, 200 de
  proiecte, 10 versiuni, 60 de salvări pe oră), și **e-2**, coșul (`sterge` fără `cloud`, `readu`, `stergeDeTot`) și jobul
  de noapte `curataProiectele` (04:30, în Diagnoza). Feliile ADR-ului se mută cu un număr: fereastra e e-3, versiunile din
  cont și `/admin` e-4, telefonul e-5, salvarea singură e-6. Probele pe emulatoare (10 și 6), otrăvurile 31 / 32 și 19 / 20
  (câte una practic echivalentă). Fără interfață încă; nimic în editor sau în pornire.
  **217, 20.1↑g** (linia modelelor, `90b55091`: rolul se numește „Relief 3D” și pe o piesă doar cu modele, la „mergem cu
  recomandarile tale si la cele vechi”), unită în `de461030`. **218, 3.Yd-2** (atelierul: „Redenumește” și ↑ / ↓ în „Ale
  mele”), unită în `5d19ca7f`. **219, 3.Bf** (butoanele barei, mai strânse; felia mea, din propunerea de pe canalul `bara`,
  hotărâtă de owner odată cu „cele vechi”), unită în `7133c92a`. **220, 3.Cx-3** („Deschide un fișier… ca șablon”, Easy
  3Draw 18.75.0), unită în `1d26b63f`. Stiva 217–220: completul 49026883162, verde (unit 12 614 / 0, browser 681 + 694,
  timpul, emulatoarele 226 și 83 / 83); pornirea 116,5 kB (cu ușa 123,0, cu Atelierul 123,4 / 125), totalul 1 143,0 /
  1 200, `/admin` 157,3 / 200; pe test (`1d26b63f`), proba de fum bună. **221–222, 15.C↑e-1 și e-2**, unite peste ele
  (`9173fe76`, completul 49032138232, verde): completul lui e-2 căzuse doar la proba filei
  Azi, care număra 5 joburi (cu `curataProiectele` sunt 6), reparată în `0ee9b96f`. **Un job nou de noapte schimbă proba
  filei Azi de pe emulatoare (`azi.emulator.spec.ts`), nu doar `joburi.test.ts` și `admin.test.ts`.** La publicare,
  serverul întâi: funcția `proiecte` și jobul `curataProiectele`, cu regulile Firestore și Storage (colecțiile noi rămân
  închise clientului).
  **223, 15.C↑e-3** (fereastra „Proiectele” cu contul, ADR 0371 §1–§3): pe fiecare proiect „Salvează în cont” (scheletul
  versiunii, arhiva `.cvs2` cu `resurseAfara`, și doar resursele pe care contul nu le are, în părți), secțiunea „În cont”
  cu „Adu aici” (resursele care nu sunt în browser, puse în bazele lor; proiectul nou, legat), starea față de cont pe
  cartonaș și întrebarea la o versiune mai nouă în cont („Scrie ca versiune nouă” / „Adu-o pe cea din cont ca proiect
  nou”); legătura stă în înregistrarea proiectului din listă (`cont`). Proba cap-coadă pe emulatoare, cu două browsere ale
  aceluiași cont și o imagine pe foaie; otrăvurile 20 / 20. Totalul 1 147,3 / 1 200 kB (+4,3), pornirea și bucata contului
  neschimbate (116,5 kB; 30,4 / 32). **Rămân pe linia Proiectelor:** e-4 (versiunile și coșul din cont în fereastră,
  plafonul în `/admin`, nota de confidențialitate), e-5 (telefonul), e-6 (salvarea singură). **Recenziile datorate,
  după ridicarea limitei API:** lotul frezelor (v43), lanțul reliefului h-11…h-16 și 19.1↑l (v47 la unire), zonele,
  plus feliile intrate pe porți (213–223).
- 12.12.2026, seara, a doua oară: **„mergem cu recomandarile tale si la cele vechi”** (owner-ul). **ADR 0371 (proiectele
  în cont și fluxul telefonului): 1a–7a**: copia în cont la cerere, nimic singur; 500 MB pe cont, setat din `/admin`;
  cine are capabilitatea `cloud`; la planul expirat, proiectele rămân de văzut și de adus; telefonul calculează
  programul din proiectul adus; fișierele prin funcția serverului, în bucăți, fără drept nou; personalul nu vede
  proiectele clienților (doar atașate unei raportări). Felia 15.C↑e o pornește sesiunea principală, pe linia
  Proiectelor. **3.Bf** (cutiile barei, mai strânse) și **3.Bc** (completul în patru joburi paralele): unite, după ce
  își refac porțile peste `main`; la 3.Bc, variabila `CNCVS2_COMPLET` a probei senderului (18.1↑h-16) stă pe jobul care
  rulează toate probele unitare. **Numele rolului modelelor:** „Relief 3D” pentru relief și pentru modelul 3D (felia
  liniei „3D din modele”). **ADR 0184** (anvelopa și textul în anvelopă) și **ADR 0393** (zonele inaccesibile): rămâne
  ce e implementat, cu recomandările. **ADR 0345** (macaraua pe șenile): rămân alegerile aplicate (scobitura ca fel de
  prindere, lungimile 8, 11, 14, 17, pinionul de 10 dinți, stâlpul pe rândul W − 2, lățimea 6–10). **Placa 21:** frezele
  scoase 11 mm. Rămân la owner, fiindcă le face doar el: ridicarea limitei contului API, cheile Stripe de test, măsura
  din ADR 0326, măsurătorile mandrinei, ale motorului și ale lungimii libere, tăierea plăcilor.
- 12.12.2026, seara: **„mergem cu recomandarile tale”** (owner-ul, la întrebările zilei). **ADR 0326 (plafonul
  programului): b), 12 000 000**, cu condiția din recomandare: măsura din browser la ~2 M de linii, înmulțită cu 6, sub
  ~3 GiB pe worker; plafonul se schimbă în cod abia după ce lanțul compact al reliefului (18.1↑h-11…h-16) e în `main` și
  pe test, după recenzie, și după ce owner-ul completează tabelele de măsură din ADR. Până atunci rămâne 2 000 000.
  **Placa 19: „a, a”** (podeaua „Relief 3D” la planul zero; MDF, cu martorul C). **28.1↑f:** zoomul neocolit, foaia sub
  pastile pe telefon, meniul de clic dreapta pe `body`, prin portal. **29.A↑f-8:** cuponul străin nu intră în catalog,
  rămâne cu „Lasă”. **Easy 3Draw:** fără așteptarea tipăririlor, după 3.Cg-3 („ar cădea”, ADR 0347) vin redenumirea și
  ordinea șabloanelor din „Ale mele” (18.74.0), apoi „Deschide un fișier… ca șablon” (18.75.0); reglajele din tipăriri,
  separat, în motor. Rămân la owner, neatinse de răspuns: ridicarea limitei API, cheile Stripe de test, măsura din ADR
  0326, tăierea plăcilor, ADR 0371, 3.Bf, 3.Bc, întrebările ADR 0184 și numele rolului modelelor.
- 12.12.2026, după-amiaza și seara (unirile 200–212 din cloud): **liniile repornite la cuvântul owner-ului („Poti sa
  pornesti toate sesiunile eventual cu ce recomandari au ele”) și feliile lor, unite în `main`**: 10.6↑b-2 (tăierea),
  29.A↑f-5…f-7 (abonamentele în fila Utilizatori, reducerea pe un cont, „diferit de catalog”), 28.8↑x (țintele benzii
  exportului), 19.1↑j și k (suprafața, volumul și greutatea reliefului; fișa plăcii 19), 3.Yc, 3.Cg-2 și 3.Yd (cabina
  rotitoare, „stă pe”, „Salvează ca șablon”; Easy 3Draw 18.70.0–18.72.0, ADR 0346 încheiat), cotele de atelier
  10.4↑z…z-5 (ADR 0332, „mergem cu recomandarile tale”), 20.1↑e-3 (importul 3MF) și 28.1↑f (foaia care ocolește
  pastilele). Toate fără mașină și fără schemă, deci au intrat pe porțile verzi (regula din 09.12), cu recenziile
  datorate după ridicarea limitei API. Stive puse una peste alta, cu completele în paralel; 200–212 pe test (`bdedaca8`,
  `a26e271e`, `8dcdb2a0`), probele de fum bune. **Numerele schemei:** v43 frezele, v44 cotele §4, v45 zonele modelelor,
  v46 adnotările cotelor, dacă vreodată. **Rămân pe ramuri, după recenzie:** lotul frezelor (v43, 21.B↑d…21.D↑d),
  16.A↑g-4, lanțul compact al reliefului 18.1↑h-11…h-16 (vârful `8fcc53c3`, ADR 0326 propus: plafonul programului,
  recomandat 12 000 000, cu măsura owner-ului), zonele 20.1↑f-1…f-5. **Felii pornite cu recomandarea liniei:** 3.Cg-3
  („ar cădea”, ADR 0347). **La owner:** ridicarea limitei API; placa 19 („a, a”); măsura și plafonul din ADR 0326; cele
  trei alegeri din 28.1↑f; cuponul străin din 29.A↑f-8 (rămâne cu „Lasă”); tăierea plăcilor; restul listei, neschimbat.
- 12.12.2026, dimineața: **ADR 0332 (cotele de atelier) acceptat cu 1a–5a** („mergem cu recomandarile tale”, spus în
  sesiunea principală): găurile numărate („4× Ø8 prin”) și notele operațiilor („V-carve 3 mm”) întâi ca vedere, fără
  schemă, iar ca adnotare în document (v46) doar dacă exportul o cere; „aceeași gaură” = același diametru și aceeași
  tăiere; notele pe pânză, cu comutatorul, și în raportul foilor, cu bifa lui; pragul distanței dintre forme în Măsoară
  = diametrul frezei profilului exterior (cea mai mare a celor două piese); „alege cota nouă după punere”, oprită
  implicit. **Numerele schemei, de acum:** v43 frezele (lotul, neunit), v44 cotele de poziție (ADR 0331 §4), v45 zonele
  (20.1↑f, „3D din modele”), v46 adnotările cotelor, dacă e nevoie; la unire, felia gata prima ia numărul mai mic.
- 12.12.2026, dimineața: **toate liniile cu sesiune, repornite cu recomandările lor** („Poti sa pornesti toate sesiunile
  eventual cu ce recomandari au ele”, spus în sesiunea principală). Abonamentele: 29.A↑f-5 (proba Veniturilor la
  schimbarea orei, formularea din ADR 0400). Tăierea: 10.6↑b-2. „3D din modele”: cele trei corecturi ale importului 3MF
  și OBJ. Atelierul: cele patru decizii deschise ale liniei, cu recomandările ei, și felia următoare (Easy 3Draw
  18.70.0, ADR 0346). Aranjamentele: pastilele Lipire / Grilă peste riglă și meniul de clic dreapta la 1280 × 720.
  Relieful (pus pe pauză din 05.12): 19.1↑j, apoi k, apoi ADR 0324, în ordinea recomandată de linie. Exportul: țintele
  de atingere de pe telefonul culcat (rămășița din 28.8↑l). Cotele: ADR 0332 propus (ce a rămas din audit, cota găurilor
  „4× Ø8 prin”, nota operației pe desen), cu partea fără schemă pe recomandări; §4 așteaptă v43. Frezele: niciun lucru
  nou peste lot (recenziile, oprite de limita contului API). **Numerele schemei:** v43 al frezelor (neunit), v44 al
  cotelor; un câmp nou pe altă linie se cere întâi sesiunii principale. Liniile fără sesiune (trasarea, imprimanta,
  incrustațiile, planșele) și sesiunile de pe calculatorul owner-ului (designul) nu au fost pornite.
- 10.12.2026, dimineața: **ADR 0395 (ocolirea mandrinei) acceptat cu 1a–5a și întrebarea 7 din ADR 0394 cu a** („mergem
  cu recomandarile tale”, spus în sesiunea principală, la cele două întrebări deschise ale liniei frezelor). Ocolirea:
  pe finisarea și degroșarea pe relief și pe model, bucata care ar atinge cu coada, mandrina sau motorul urcă exact cât
  lipsește; se cere în verdictul exportului, pe exportul acela, fără document; Rezultatul, vederea 3D și antetul o spun;
  verdictul propune și lungimea liberă. Urechile pe felii: degroșarea și finisarea ocolesc locurile urechilor. Feliile
  21.D↑a–d pornesc pe linia frezelor, cu oracolul întâi; **mișcă mașina**, deci proba owner-ului pe mașină, întâi în
  aer. Lotul frezelor (v43) tot așteaptă recenziile, oprite de limita contului API.
- 10.12.2026, dimineața: **VisionPsy2 (modelul de viziune al Tether / QVAC, 490M și 850M), nu acum** („ok, atunci nu ne
  batem capul cu asta acum”, după cercetarea cerută de owner). Motivele: licența (Apache 2.0, dar README-ul adaugă „for
  research and educational purposes”), româna netestată, nicio cale oficială în browser (fără ONNX; un runtime
  WebAssembly ar cere `wasm-unsafe-eval` în CSP și o descărcare de ~0,5–0,7 GB), cifrele doar ale producătorului; AI-ul
  rămâne „mai târziu” (BRIEF §5). Se poate relua cu o sondă locală, pe imaginile noastre, cu `huggingface.co` permis.
- 10.12.2026, dimineața (unirile 195–199 din cloud): **cotele 10.4↑t, u, v, w și x, unite în `main`**, fiecare pe
  porțile liniei (diferența față de commit-ul probat, doar documente); 194–199 pe test (`c361112a`, `b684c677`,
  `3150dc96`), probele de fum bune. Cu ele, din ADR 0331 au rămas doar părțile lui §4 care ating documentul (v44), care
  așteaptă v43 în `main`. **Lotul frezelor** (vârful `41bd0d17`, porțile verzi pe `0a239e63`) tot așteaptă recenziile:
  proba de la 01:2x a dat iar de limita contului API. Linia frezelor nu mai aduce `main` doar pentru fișierele generate
  (`roadmap.en.json`, `catalogControale.ts`): le rezolvă sesiunea principală la unire. **ADR 0395 propus** pe ramura
  frezelor (ocolirea mandrinei, pe relief și pe model, fără schemă), cu cinci întrebări la owner; feliile 21.D↑a–d mișcă
  mașina, deci așteaptă cuvântul lui. **La owner:** ridicarea limitei API; cele cinci întrebări din ADR 0395 (recomandat
  1a–5a); întrebarea 7 din ADR 0394; restul listei, neschimbat.
- 10.12.2026, noaptea (unirile 191–194 din cloud): **cotele 10.4↑p, q, r, s și s-2, unite în `main`**, fiecare pe
  porțile liniei (`main` era strămoșul fiecărui commit raportat, deci arborele unirii e cel probat); 191–193 pe test, cu
  probele de fum bune; 194 (`3b98a141`) pleacă după completul lui. **ADR 0331 acceptat cu 1a–5a** („mergem cu
  recomandarile”, spus de owner în sesiunea liniei cotelor, raportat de ea; nevăzut de sesiunea principală în
  transcriere). **q e cererea owner-ului din 09.12:** „submeniul cotelor ar trebui sa se deschida langa butonul
  cotelor”. **Recenziile nu rulează încă:** la întrebare, owner-ul a ales „Ridic limita”; până la ridicare, feliile
  cotelor (fără schemă nouă, fără mașină) intră pe porți, cu recenzia după, iar lotul frezelor (21.B↑d…21.C↑d-2,
  documentul v43, vârful `0818d3ac`, porțile verzi) așteaptă pe ramură. **La owner:** ridicarea limitei API; întrebarea
  7 din ADR 0394 (urechile pe felii; recomandat a); restul listei, neschimbat.
- 09.12.2026, după-amiaza (unirile 187–190 din cloud): **21.B↑c-3 (proba măștilor), 10.4↑o, o-2 și o-3 (auditul cotelor,
  ADR 0331 propus, frecările reparate) și 3.Yb-2 (Easy 3Draw 18.69.0), unite în `main`**; 187–189 pe test din 09.12,
  12:4x (`9ecfcb83`), proba de fum bună. **187** (`246c3478`), în `0fcd7abf`, pe porțile liniei; **188** (`c50d3bc5`),
  în `2215d42c`, după ce recenzia lui 10.4↑o (48266461435) a găsit panoul cotei de rază ieșit din el (întors liniei,
  reparat în o-2); **189** (`2831128e`), în `9ecfcb83`, pe completul ei (48286308141); **190** (`fb78b38`), în
  `93a24d1a`, pe completul ei (48310931806). **Recenziile s-au oprit la limita contului API** (75 $, stabilită de owner
  pe 05.12; „You will regain access on 2027-01-01”): la întrebare, owner-ul a ales „Ridic limita”; până la ridicare,
  lotul frezelor (21.B↑d, e, e-2, 21.C↑a…d-2, documentul v43, vârful `5388d61e`, porțile verzi) așteaptă pe ramură, iar
  felii doar de probe (o-3) intră pe porți, cu recenzia după. **v43 e al frezelor** (ADR 0394); un câmp nou ia v44 (ADR
  0331 §4 îl are). **La owner:** cele cinci întrebări din ADR 0331 (recomandat 1a–5a); întrebarea 7 din ADR 0394
  (urechile pe felii; recomandat a: degroșarea și finisarea ocolesc locurile urechilor); ridicarea limitei API; restul
  listei, neschimbat.
- 09.12.2026: **frezele continuă, iar cotele se dezvoltă mai departe** („ok, continua cu frezele si ce mai este la cote.
  dar la cote chiar vreau sa dezvoltam mai departe sistemul, vreau sa fie chiar mai util si mai user friendly”, în
  sesiunea principală). **Frezele:** linia ia, cu recomandările, mărunțișul recenziei lui 21.B↑c-2, prea îngustul pe
  reliefuri și harta pe planșă (ADR 0393 §6), apoi rândul 105 din prag (modelul mai înalt decât freza sau decât placa,
  construit din felii), cu un ADR nou din 0394–0399 și oracolul întâi; ocolirea rămâne doar ADR. **Cotele:** din ADR
  0330 e făcut totul (10.4↑a–n-2), deci lucrul nou e o direcție: sesiunea cotelor (repornită, `wip/10.4-cote-o`,
  ADR-urile 0331–0339) face întâi un audit în aplicația adevărată (fluxurile, cu capturi, față de practica din CAD și
  CAM, fără interfață copiată), apoi `docs/linii/audit-cote.md`, ADR 0331 propus, cu întrebările și recomandarea în
  față, și o schiță pentru owner. Reparațiile de frecare care nu cer o decizie pornesc imediat; ce schimbă felul de
  lucru (de pildă cota conducătoare, cu valoarea scrisă care mută forma) așteaptă răspunsurile owner-ului. Cotele tot nu
  ajung în program.
- 08.12.2026, după-amiaza (unirile 185–186 din cloud): **Diagnoza Stripe și reparațiile veniturilor (29.A↑f-3, f-4) și
  reparațiile zonelor inaccesibile (21.B↑c-2), unite în `main`** (sesiunea principală, `unire-0812j` ⊂ `k`). **185**
  (`824c5c2b`, PR-ul `#165`), unită în `828f0b82`; **186** (`edafddba`, PR-ul `#170`), în `ade930a5`. Porțile:
  completele 48068046806 (185) și 48076703208 (stiva 185–186), verzi; ultimul: unit 12 458 (12 446 trecute, 12 sărite pe
  Linux, 0 căzute), e2e 1 304 / 1 304 și edge-timp 5 / 5, funcțiile pe emulatoare 212 / 212, paginile 78 / 78; pornirea
  116,0 kB (cu ușa și cu Atelierul 122,9 / 125), totalul 1 131,2 / 1 200, `/admin` 152,9 / 200. Recenziile: f-3…f-4
  (48081483086) și 21.B↑c-2 (48098117286), fără nimic important, cu mărunțișurile trimise liniilor. Pe test din 08.12,
  după-amiaza (`ade930a5`, serverul întâi: `stripeWebhook`, `agregaVenituri`, regulile), proba de fum bună. **La
  owner:** lista, neschimbată.
- 08.12.2026, la prânz (unirile 179–184 din cloud): **reparațiile panoului „Abonamentul…” (29.A↑e-3, e-4), veniturile
  (29.A↑f-1, f-2), macaraua pe șenile din Easy 3Draw (3.Ya, 3.Yb), sursele extensiilor la fel pe orice Node (3.Bi, Easy
  3Draw 18.68.0) și zonele inaccesibile ale unui model 3D (21.B↑a–c), unite în `main`** (sesiunea principală,
  `unire-0812e` … `i`). **179** (`be2e78aa`, PR-ul `#164`), unită în `db75a6d1`; **180** (`ccd6140f`, PR-ul `#167`), în
  `c1ecd7ce`; **181** (`0101befb`, PR-ul `#166`), în `b8bf1d7b`; **182** (`aaab4581`, PR-ul `#165`), în `2975718f`, cu
  ciocnirile din documente rezolvate cu ambele părți; **183** (3.Bi, `8eace2df`, PR-ul `#169`), în `12a0a059`; **184**
  (`489e63b5`, PR-ul `#168`), în `f56efa47`. Porțile: completele 48011119341 (179), 48023591852 (180), 48037957242
  (181–183) și 48041023519 (stiva 181–184), verzi; ultimul: unit 12 448 (12 436 trecute, 12 sărite pe Linux, 0 căzute),
  e2e 1 304 / 1 304 și edge-timp 5 / 5, funcțiile pe emulatoare 206 / 206, paginile 78 / 78; pornirea 116,0 kB (cu ușa
  și cu Atelierul 122,9 / 125), totalul 1 131,1 / 1 200, `/admin` 151,3 / 200. Recenziile: 29.A↑e-3 (48022679817), un
  lucru important, făcut în e-4; e-4 (48036678980) și 3.Bi (48051068211), curate; 3.Ya…3.Yb (48051544058), două
  mărunțișuri; **29.A↑f-1…f-2 (48051556799), două lucruri importante (ordinea nivelurilor, „1 abonamente”), făcute de
  linie ca 29.A↑f-4, la porți**; 21.B (48058245978), un lucru important doar în probă (exportul cu analiza pornită nu se
  făcea) și două mărunțișuri (numărul T pe bandă, instanțele numărate o dată), întoarse liniei ca 21.B↑c-2. **3.Bi a
  pornit de la nota liniei Abonamentelor, nu de la owner:** fără ea, CI-ul ar fi căzut pe `main` la trecerea runner-ului
  pe Node 26.14. Unirea 179 e pe test din 08.12, 08:58; 180–184 pleacă acum, cu serverul întâi. **La owner:** portalul
  la personal și la un cont dezactivat (recomandarea aplicată: rămâne); alegerile din ADR 0345 și cele cinci întrebări
  din ADR 0393; cheile de test Stripe; restul listei, neschimbat.
- 08.12.2026, dimineața (unirile 174–178 din cloud): **reparațiile filei Abonamente (29.A↑d-2, d-3), panoul
  „Abonamentul…” (29.A↑e-1, e-2) și manivela care ocolește axul vecin (3.Cy-2, Easy 3Draw 18.65.0; 3.Cy-3, proba), unite
  în `main`** (sesiunea principală, `unire-0712w`, `unire-0812a` … `d`). **174** (linia Abonamentelor, `64f6c132`),
  unită în `250b6ce2`; **175** (linia atelierului, `92c065ec`, PR-ul `#158`), unită în `3bb78c56`; **176** (linia
  Abonamentelor, `5b249bbf`: d-3 și e-1), unită în `a8dcc274`; **177** (`7aa8f1d6`, e-2) și **178** (`ed5e98f8`,
  3.Cy-3), într-o stivă, unite în `8735087e` și `7cd392e2`. Porțile: completele 47947878788 (174), 47960388762 (175),
  47973677329 (176) și 47986831248 (stiva 177–178), verzi; ultimul: unit 12 386 (12 374 trecute, 12 sărite pe Linux, 0
  căzute), e2e 1 300 / 1 300 și edge-timp 5 / 5, funcțiile pe emulatoare 201 / 201, paginile 72 / 72; pornirea 116,0 kB
  (cu ușa și cu Atelierul 122,9 / 125), totalul 1 125,1 / 1 200, `/admin` 147,9 / 200. Recenziile: 3.Cy (47943573318),
  un lucru important, reparat în 3.Cy-2; 29.A↑c-5 (47943577654), curată; 29.A↑d-2 (47959268906), două mărunțișuri,
  făcute în d-3; 3.Cy-2 (47974694790), un lucru important doar în probă, reparat în 3.Cy-3; **29.A↑e-1 (47983806219),
  portalul arătat personalului și unui cont dezactivat, întors liniei ca 29.A↑e-3**; **29.A↑e-2 (47996759631), contul
  nereconfirmat după plată când panoul se închide înaintea webhook-ului, întors liniei**; 3.Cy-3 (47996770506), curată.
  Unirea 176 e pe test din 08.12, 04:18 (`a8dcc274`, serverul întâi), proba de fum bună. **La owner:** dacă portalul
  rămâne la vedere pentru personal și pentru un cont dezactivat, când serverul îl dă (recomandarea, aplicată în
  29.A↑e-3: da, ca omul să-și poată anula un abonament rămas); cheile de test Stripe; restul listei, neschimbat.
- 07.12.2026, noaptea (unirile 169–173 din cloud): **textul în anvelopă (10.6↑b, cu 10.6↑a-3), tăișul operațiilor 3D
  judecat și când simularea refuză programul (21.A↑c-3), fila Abonamente din `/admin` (29.A↑d), manivela și podul cu
  arce din Easy 3Draw (3.Cy, 3.Cz; 18.64.0) și mărunțișurile Abonamentelor (29.A↑c-5), unite în `main`**, în stive
  (sesiunea principală, `unire-0712r` … `v`). **169** (linia tăierii, `9523c66b`, PR-ul `#156`), unită în `f25b7d62`;
  **170** (linia frezelor, `77ccc14b`, PR-ul `#157`), unită în `44df9d8f`; **171** (linia Abonamentelor, `5e55dca2`,
  ramura `wip/29.A-abonamente`), unită în `1931ef16`; **172** (linia atelierului, `3d56602a`, PR-ul `#158`), unită în
  `f997d851`; **173** (linia Abonamentelor, `1ea5041d`, PR-ul `#159`), unită în `7e98768c`. Porțile: completele
  47900887717 (169), 47907812499 (170), 47914599740 (171) și 47930002020 (stiva 172–173), verzi; ultimul: unit 12 374
  (12 362 trecute, 12 sărite pe Linux, 0 căzute), e2e 1 298 / 1 298 și edge-timp 5 / 5, funcțiile pe emulatoare
  200 / 200, paginile 67 / 67; pornirea 115,6 kB, totalul 1 124,7 / 1 200, `/admin` 147,7 / 200. Recenziile: 10.6↑b
  (47915956288) și 21.A↑c-3 (47922355708), câte un mărunțiș; 20.1↑e-2 (47897281923), trei mărunțișuri, trimise liniei;
  29.A↑c-4 (47897299759), trei mărunțișuri, făcute în c-5; **29.A↑d (47930612569), două lucruri importante (cheile
  ciocnite ale nivelurilor noi, pluralul „1 abonați”), întoarse liniei ca 29.A↑d-2, înaintea lui 29.A↑e**; 3.Cy
  (47943573318) și 29.A↑c-5 (47943577654), în lucru. Nimic din Abonamente nu atinge pe cineva: Stripe-ul rămâne cel fals
  până la cheile owner-ului. **La owner:** întrebările 5–7 din ADR 0184 (textul în anvelopă), cu recomandarea
  implementată; cuvântul pentru 10.6↑b-2; restul listei, neschimbat.
- 07.12.2026, seara (unirile 163–168 din cloud): **cota de probă din Setări (3.Bh-2), coliziunea cu mandrina și cu
  motorul (21.A↑a…c-2, documentul v42), reparațiile anvelopei (10.6↑a-2), proba imprimantei din Easy 3Draw (3.Cu-4),
  reparațiile importului OBJ și 3MF (20.1↑e-2) și ale Abonamentelor (29.A↑c-4), unite în `main`**, în stive (sesiunea
  principală, `unire-0712m` … `q`). **163, 3.Bh-2** (sesiunea principală, `aadb7945`, PR-ul `#153`), unită în
  `9f618147`. **164, 21.A↑a…c-2** (linia frezelor, `44ebcd91`, PR-ul `#144`), unită în `67f00c4f`: **documentul v42 e al
  coliziunii; un câmp nou ia v43.** **165, 10.6↑a-2** (linia tăierii, `b557c676`, PR-ul `#156`), unită în `1a429ff6`.
  **166, 3.Cu-4** (linia atelierului, `678786b0`, PR-ul `#152`), unită în `e70a2ac4`. **167, 20.1↑e-2** (linia „3D din
  modele”, `3addc7da`, PR-ul `#154`), unită în `a8a6f2d7`. **168, 29.A↑c-4** (linia Abonamentelor, `996166a0`, PR-ul
  `#155`), unită în `24f8e725`. Porțile: completele stivelor 47869814285 (163–165), 47871654465 (166) și 47882771939
  (167–168), verzi; ultimul: unit 12 349 (12 337 trecute, 12 sărite pe Linux, 0 căzute), e2e 1 296 / 1 296 și edge-timp
  5 / 5, funcțiile pe emulatoare 198 / 198, paginile 64 / 64; pornirea 115,6 kB, totalul 1 121,0 / 1 200, `/admin`
  139,8 / 200. Recenziile: 3.Bh-2 (47873288164) și 3.Cu-4 (47887031011), curate; 10.6↑a-2 (47886180309), un lucru
  important doar în oracol, întors liniei ca 10.6↑a-3; **21.A (47886163259), o scăpare (finisarea scutită de tăiș,
  nejudecată când simularea refuză programul), întoarsă liniei ca 21.A↑c-3, cu prioritate**; 20.1↑e-2 și 29.A↑c-4, în
  lucru (47896697988, 47896713012). **La owner:** valorile mandrinei și ale motorului și lungimea liberă a frezelor,
  măsurate pe mașina lui (până atunci, implicitele); restul listei, neschimbat.
- 07.12.2026, după-amiaza (unirile 158–162 din cloud): **anvelopa vectorilor (10.6↑a), mesajul fișierului stricat din
  Easy 3Draw (3.Cx-2), fereastra Setări cu înălțimea fixă (3.Bh), reparațiile Abonamentelor (29.A↑c-3) și importul OBJ
  și 3MF (20.1↑e), unite în `main`** (sesiunea principală). **158, 10.6↑a** (linia tăierii, `9c760b7a`, PR-ul `#149`),
  unită în `61b0ba5a`, exact arborele probat: recenzia 47834292840 (1,04 $) a găsit ghidul de jos ales greșit
  (important), un mărunțiș și o observație, întoarse liniei ca 10.6↑a-2. **159, 3.Cx-2** (linia atelierului, `54b12398`,
  PR-ul `#145`), unită în `c08d084e`, pe completul ramurii de unire 47834347381 (refăcută peste 158); recenzia
  47849413130, curată. **160, 3.Bh** (sesiunea principală, `a9944eb9`, PR-ul `#151`), la cererea owner-ului din aceeași
  după-amiază: „ma deranjeaza cand fereastra asta isi tot schimba inaltimea atat de mult, face navigarea foarte aiurea.
  vreau sa aiba inaltime fixa”. **161, 29.A↑c-3** (linia Abonamentelor, `b43162f8`, PR-ul `#150`): reparațiile recenziei
  47820404420 (a doua plată, perioada în secunde). **162, 20.1↑e** (linia „3D din modele”, `04a6c2e4`, PR-ul `#146`).
  Ultimele trei, într-o stivă (`unire-0712i` ⊂ `j` ⊂ `k`), pe completul vârfului ei, 47839526469, verde: unit 12 278
  (12 266 trecute, 12 sărite pe Linux, 0 căzute), e2e 1 284 / 1 284 și edge-timp 5 / 5, funcțiile pe emulatoare
  194 / 194, paginile 64 / 64; pornirea 115,6 kB, totalul 1 115,4 / 1 200, `/admin` 139,8 / 200. Recenziile lor rulează
  (47855782226, 47855801559, 47855819496). Tot atunci: 29.A↑c (unirea 157) e pe test (`499c0fba`), proba de fum bună;
  linia atelierului repară proba instabilă a imprimantei din Easy 3Draw (3.Cu-4, doar probe).
- 07.12.2026, după-amiaza (a o sută cincizeci și șaptea unire din cloud): **webhook-ul Stripe și callable-ul
  `abonament`, pe emulatoare (29.A↑c), unite în `main`** (sesiunea principală, ramura `unire-0712d`, din `cc5ad3fc`).
  Linia Abonamentelor, `974f6538` (felia `bf822cfb`…`5a04ab4b`, cu `main` adus), PR-ul `#147` (ADR 0400, „Implementarea
  (29.A↑c)”), unită în `c78c6a42`; arborele diferă de cel probat doar prin documente. Porțile liniei, pe `974f6538`:
  completul 47807304411, verde (unit 12 260, 12 248 trecute, 12 sărite pe Linux, 0 căzute; e2e 1 277 / 1 277 și
  edge-timp 5 / 5; funcțiile pe emulatoare 188 / 188; paginile 64 / 64). Otrăvurile `29.A-c1` 20 / 20 și `29.A-c2`
  14 / 14; cele două mărunțișuri ale recenziei 47711638101, făcute. Recenzia independentă, pornită (47820404420). **La
  owner:** cheile de test Stripe (`STRIPE_KEY`, apoi `STRIPE_WEBHOOK_SECRET`) pentru 29.A↑b-3; după publicarea lui b-3,
  endpoint-ul webhook-ului înregistrat în Stripe (test), cu cele șase evenimente, la adresa pe care o dă linia atunci.
  29.A↑d (fila Abonamente din `/admin`) e pe ramură, cu porțile în lucru.
- 07.12.2026, la prânz: **două felii noi, pornite de owner: coliziunea cu mandrina (freze) și anvelopa vectorilor
  (tăiere)** (formularul din sesiunea principală, la propunerile celor două linii). **Frezele:** „Pornește
  (Recommended)”: rândul 100 din prag, „Detectarea coliziunii cu mandrina (collet) și cu motorul” (etapa 21), ADR 0392
  propus, cu întrebările lui și recomandările liniei aplicate (refuz, cu „Exportă oricum” doar pentru 2D; mandrina
  cilindru, cu conul la alegere), apoi codul; oracolul independent întâi; G-code-ul rămâne octet cu octet, iar
  „ocolirea” nu se face acum. **Documentul v42 e al frezelor** (lungimea liberă pe copia frezei din proiect); un câmp
  nou pe altă linie ia v43. Rândul 105 (modelul mai înalt decât freza, din felii) nu pornește. **Tăierea:** „Pornește cu
  recomandările”: rândul 28, partea vectorilor, deformarea în anvelopă (felia 10.6↑a, ADR 0184): formele alese întinse
  între două curbe, liniar sau pe lungime, în workerul CAM, sub o toleranță; ADR-ul și codul, cu recomandările liniei
  aplicate, fără să aștepte răspunsurile; programul rămâne octet cu octet; oracolul independent întâi. 10.6↑b (textul în
  anvelopă) după a; c (anvelopa pe relief), nu. Tot atunci: mărunțișul recenziei lui 10.5↑b-2 (`d4aea59`, doar
  documente) unit în `main` (`7dd08839`); completul de noapte pe `7a45f474`, verde (47794914955).
- 07.12.2026, la prânz: **liniile pornesc ce nu cere decizia owner-ului** („ok, continua”, în sesiunea principală, după
  raportul unirilor 154–156, care spunea că nicio linie n-are o felie de unit). Sesiunea principală le-a scris la 10:50:
  **Abonamentele**, 29.A↑c (webhook-ul și callable-ul `abonament`, dreptul cu nivelul), apoi 29.A↑d (fila Abonamente din
  `/admin`), pe emulatoare, cu Stripe-ul fals; 29.A↑b-3 rămâne la cheile de test ale owner-ului. **„3D din modele”**,
  20.1↑e (OBJ și 3MF); numele rolului și proba pe mașină rămân la owner. **Atelierul**, 3.Cx-2 (mesajul unui fișier
  stricat, ca ADR 0344 §4; Easy 3Draw 18.62.0); nota liniei (`264d6bb4`) intră cu registrul. **Frezele și tăierea** n-au
  o felie următoare fără owner: trimit câte o propunere (rânduri din prag, intervalul ADR, recomandarea), pusă
  owner-ului; nu pornesc nimic până atunci. **Relieful rămâne în pauză** (linia a primit de la owner mesaje de pornire
  și de pauză care se bat cap în cap și așteaptă cuvântul lui limpede: j, apoi k, apoi ADR 0324), iar cotele n-au nimic
  de pornit. Pe test: `7a45f474` (unirile 154–156), proba de fum bună.
- 07.12.2026, noaptea (unirile 154–156 din cloud): **construcția ca fișier în Easy 3Draw (3.Cx), banca de burghie repede
  cu numărul coborârilor în fereastra exportului (17.C↑e) și catalogul abonamentelor pe server, cu sincronizarea pe
  Stripe-ul fals (29.A↑b), unite în `main`**, într-o stivă (sesiunea principală, ramurile `unire-0612k` ⊂ `l` ⊂ `m`, din
  `6de90f0f`). **3.Cx** (linia atelierului, `af7bc296`, PR-ul `#143`; ADR 0344, propus de linie, cu recomandările),
  unită în `8027e9f1`: recenzia 47701787200 (0,91 $), un mărunțiș (un fișier stricat primește mesajul „nu e o
  construcție”). **17.C↑e** (linia frezelor, `8d11da36`, PR-ul `#144`), unită în `f592969e`: recenzia 47708422527 (1,43
  $), un mărunțiș (fereastra tace uneori la găuri suprapuse, cum scrie ADR-ul). **29.A↑b** (linia Abonamentelor,
  `4a8a600c`, PR-ul `#141`), unită în `c4785c6c`: recenzia 47700698257 (0,91 $, pe toată felia) găsise două lucruri
  importante noi (două salvări simultane; o reducere sau un nivel pus la loc în 24 h primea obiectele oprite), reparate
  de linie (rezervarea dinaintea pașilor, generația în chei); recenzia reparațiilor 47711638101 (0,80 $), două
  mărunțișuri. Prima pornire a recenziei (47700571880) s-a oprit la nume, fără cost: numele feliei are cel mult 40 de
  caractere, fără paranteze. Unirea 154 pregătită întâi pentru Abonamente (`unire-0612j`) a fost oprită. Porțile:
  completele 47701823735 (154), 47708485436 (155) și 47712071533 (156), verzi; ultimul: unit 12 254 (12 242 trecute, 12
  sărite pe Linux, 0 căzute), e2e 1 277 / 1 277 și edge-timp 5 / 5, funcțiile pe emulatoare 167 / 167, paginile 64 / 64.
  Pornirea 115,6 kB (cu ușa și cu Atelierul 122,5 / 125), totalul 1 110,8 / 1 200, `/admin` 139,8 / 200. Unirea 153 e pe
  test (`6de90f0f`), cu proba de fum bună. **La owner:** alegerile ADR 0344 (fișierul JSON, nu arhivă; deschis, mereu o
  construcție nouă; piesele necunoscute afară; limitele 4 MB și 1 000 de piese); cheile de test Stripe pentru 29.A↑b-3;
  restul listei, neschimbat.
- 06.12.2026, seara (a o sută cincizeci și treia unire din cloud): **„deja unită” după schimbările de sculă câștigate și
  placa 10 pe toată foaia (10.5↑b-2), unite în `main`** (sesiunea principală, ramura `unire-0612i`, din `3adfaf7d`).
  Linia tăierii, `wip/10.5-trasee`, `0aa3719e`, PR-ul `AndreiBesliu/cvs2#142` (mărunțișurile recenziei sesiunii
  principale pe 10.5↑b–c), unită în `b0810a8a`, fără ciocniri: arborele unirii are codul lui `0aa3719e`. Porțile liniei,
  verzi la prima trecere: completul 47692005101 (unit 12 223, 12 211 trecute, 12 sărite pe Linux, 0 căzute; e2e
  1 272 / 1 272 și edge-timp 5 / 5; funcțiile pe emulatoare 146 / 146; paginile 64 / 64). Otrăvurile 10.5b 17 / 17
  unitare, 10.5c 9 / 9. Recenzia 47699941663 (0,65 $), fără nimic important; un mărunțiș (fișa spune „17 / 17” pentru
  lista întreagă, deși e2e-urile n-au fost rulate din nou), pentru felia următoare a liniei. Pornirea 115,6 kB (cu ușa
  și cu Atelierul 122,5 / 125), totalul 1 108,8 / 1 200. Unirea 152 e pe test din 20:43 (`3adfaf7d`), cu proba de fum
  bună. Cu ea, ADR 0183 are toate feliile; la owner rămân întrebarea 5 (refolosirea calculului; recomandat oprită) și
  tăierea plăcii 10.
- 06.12.2026, seara (a o sută cincizeci și doua unire din cloud): **bara traseului (10.5↑b) și fișa plăcii 10 (10.5↑c),
  unite în `main`** (sesiunea principală, ramura `unire-0612k`, din `9a8b8fe8`). Linia tăierii, `03163ec1`, PR-ul
  `AndreiBesliu/cvs2#140`, unită în `30117a9b`, cu mărunțișurile recenziei lui 10.5↑a. Recenziile: 47672564311 (10.5↑b:
  „Unește cu freza lui” punea exteriorul unei piese înaintea găurii ei, reparat de linie, cu proba întâi) și 47673619245
  (partea nouă, 1,07 $), fără nimic important; trei mărunțișuri (refuzul „deja unită” după schimbările de sculă
  câștigate, rândul pragului „netăiat”, proba plăcii pe toată foaia) sunt gata local la linie, ca 10.5↑b-2. Porțile:
  completul liniei 47673394266 pe `03163ec1` și completul unirii 47683548211, verzi: unit 12 219 (12 207 trecute, 12
  sărite pe Linux, 0 căzute), e2e 1 272 / 1 272, funcțiile pe emulatoare 146 / 146, paginile 64 / 64. Pornirea 115,6 kB
  (cu ușa și cu Atelierul 122,5 / 125: mai sunt 2,5 kB), totalul 1 108,8 / 1 200. **Abonamentele, 29.A↑b-1…2
  (`538bf1c`), întoarse liniei:** recenzia 47688529399 a găsit un nivel cu abonați plătitori care se putea șterge și
  lipsa stării „de reluat” după o cădere în Stripe. **La owner:** tăierea plăcii 10 (întâi în aer); cheia de test Stripe
  pentru 29.A↑b-3.
- 06.12.2026, seara (unirile 149–151 din cloud): **transformarea traseelor (10.5↑a), abonamentele, partea pură (29.A↑a),
  și laserul în felii pe Z (17.D↑d), unite în `main`**, într-o stivă (sesiunea principală, ramurile `unire-0612h` ⊂ `i`
  ⊂ `j`, din `7bd47139`). **10.5↑a** (linia tăierii, `b8a62669`, PR-ul `#140`), unită în `29a9471a`: recenzia
  47661778360 (0,78 $), fără nimic important. **29.A↑a** (linia Abonamentelor, `762f441a`, PR-ul `#141`), unită în
  `7aa2595e`: recenzia 47663770316 (0,98 $), fără nimic important; capcana capabilităților, spusă liniei pentru 29.A↑b.
  **17.D↑d** (linia frezelor, `62859bf9`, PR-ul `#135`), unită în `ae1be663`: linia și-a retras singură `a462b797`
  (feliile ieșeau după tăiere), iar recenzia 47662658644 (0,70 $) a găsit culoarea feliilor repetată în fișierul unic,
  reparată în d-5; recenzia 47671460514 (0,50 $), curată. Numerele unirilor: 147 n-a fost folosit (unirea pregătită pe
  `a462b797`, oprită). Porțile: completele stivei 47661862126 (149), 47664294470 (150) și 47671780210 (151), verzi;
  ultimul: unit 12 202 (12 190 trecute, 12 sărite pe Linux, 0 căzute), e2e 1 266 / 1 266, funcțiile pe emulatoare
  146 / 146, paginile 64 / 64. Pornirea 115,1 kB (cu ușa și cu Atelierul 122,0 / 125), totalul 1 106,7 / 1 200, `/admin`
  139,7 / 200. **La owner:** întrebarea 5 a ADR 0183 (refolosirea calculului; recomandat oprită); alegerea liniei
  frezelor (cu relieful lipsă, „Exportă” oprit); tăierea plăcilor 17 (cu feliile) și 10.
- 06.12.2026, după-amiaza (a o sută patruzeci și opta unire din cloud): **3.Cw-2, golul care nu iese din formă (Easy
  3Draw 18.60.0), unită în `main`** (sesiunea principală, ramura `unire-0612g`, din `09f4a0b9`). Linia atelierului,
  `2a4155ec`, PR-ul `AndreiBesliu/cvs2#138` (ADR 0343, precizarea; cele două mărunțișuri ale recenziei 47548121041),
  unită în `c2922541`. Recenzia 47655038542 (1,17 $): nimic de raportat. Otrăvurile 16 / 16. Porțile, pe `2a4155ec`:
  rapidele 47651098627, 47651121690 și completul 47651091240, verzi; unirea diferă de el doar prin documente. Doar
  pachetul extensiei: aplicația, documentul și serverul, neatinse. **Cele trei uniri de dinainte (144–146) sunt doar
  documente:** ADR 0183 propus (`46d923fc`), ADR 0400 propus (`2fad8259`) și la zi (`cbb42bca`), fiecare cu răspunsurile
  owner-ului scrise în registru. **Laserul în felii pe Z (17.D↑d-1…d-2, `a462b797`) nu e unit:** linia l-a retras
  singură (feliile ieșeau după stratul tăierii, deci un program care urmează ordinea din fișier decupa piesa înaintea
  gravurii) și îl repară; recenzia pornită pe el a fost oprită. **La owner, o alegere a liniei:** când relieful lipsește
  din browser, „Exportă” e oprit, cu motivul spus (cealaltă variantă: fișierul fără felii, cu avertisment).
- 06.12.2026, după-amiaza: **catalogul abonamentelor din `/admin`, răspunsurile owner-ului (ADR 0400 §G, Q8–Q11)**.
  ADR-ul la zi (`94ab9149`, PR-ul `AndreiBesliu/cvs2#139`) e în `main` (unirea 146, `cbb42bca`): catalogul stă în
  Firestore, scris prin callable-ul `administreazaAbonamentele`, cu versiune, istoric și audit, iar serverul îl duce în
  Stripe (un preț schimbat = un preț nou, cel vechi arhivat; reducerile ca Coupon și Promotion Code). Răspunsurile: la o
  schimbare de preț, **abonații existenți își păstrează prețul vechi** (mutarea lor, o acțiune separată, cu confirmare);
  la o schimbare a conținutului unui nivel, răspunsul lui: „Li se modifica accesul si sunt atentionati ca planul lor
  ofera altceva acum” (schimbarea se aplică tuturor abonaților, care sunt anunțați; un nivel cu abonați se ascunde, nu
  se șterge); **coduri promoționale și reduceri puse pe un cont anume**; catalogul îl scrie **o permisiune nouă,
  „Abonamente: administrează”**, nu doar owner-ul. Linia pornește 29.A↑a (partea pură, în `shared/`).
- 06.12.2026, la prânz: **abonamentele, răspunsurile owner-ului la ADR 0400** (cele două formulare, în sesiunea
  principală). ADR-ul, propus de linia Abonamentelor (`dc8b9f81`, PR-ul `AndreiBesliu/cvs2#137`), e în `main` ca
  document (unirea 145, `2fad8259`): o legătură proprie cu Stripe (callable-ul `abonament`, webhook-ul `stripeWebhook`,
  dreptul doar pe server), nu extensia. Răspunsurile: **trei niveluri, cu prețurile ediției întâi** (Hobby 9,99 / 99,99,
  Pro 19,99 / 199, Atelier 49,99 / 499, în EUR); **ce conține fiecare, ca propunerea liniei** (Hobby: desenul, CAM-ul
  2D, G-code GRBL, vectorii, senderul, o foaie pe export; Pro: plus relieful și 3D din modele, incrustațiile, mai multe
  foi, biblioteca în cont, toate posturile; Atelier: plus mai mulți oameni sau mașini și răspuns prioritar; proba de 14
  zile, ca Atelier); **„Abonamentul…” în meniul contului**; **1 zi de grație** la o plată eșuată, setabilă din admin
  (răspunsul lui, în locul celor 7 recomandate), apoi „expirat”; pe live, până la CAEN, **panoul cu „Plata vine în
  curând”**, cardurile de test doar pe test; **acum doar factura Stripe**, e-Factura cu firma. La extensia de pe live,
  owner-ul a scris: „Vreau o varianta prin care eu pot aplica ori reduceri ori alte modificari de preturi, sau de
  adaugarea unor 'produse' noi. As vrea sa fac asta din adminul nostru, fara sa intru in Stripe de fiecare data.” Deci
  extensia rămâne neatinsă până la comutare, iar catalogul (prețurile, reducerile, produsele noi) se administrează din
  `/admin`, sincronizat cu Stripe din server: linia îl adaugă în ADR 0400, cu întrebările care ies de aici, înaintea
  codului (29.A↑a).
- 06.12.2026, la prânz: **transformarea traseelor, ADR 0183 acceptat cu recomandările** (formularul celor patru
  întrebări, în sesiunea principală: „Prin piesa lui”, „Sensul păstrat”, „Ordinea de azi + „Unește cu freza lui””, „Ca
  azi”, adică 1a–4a). Traseul se transformă prin piesa lui, din locul traseului (clic pe traseu alege piesa; mutarea,
  rotirea, oglindirea și copierea cu comenzile de azi), cu calculul refolosit între copiile rigide fără oglindire, doar
  pentru viteză; documentul nu se schimbă. Oglindirea păstrează sensul de tăiere; unirea e ordinea de azi plus „Unește
  cu freza lui”; copiile care se ating se refuză la export, cele care ies din foaie se spun. ADR-ul, propus de linia
  tăierii (`9ef67848`, PR-ul `AndreiBesliu/cvs2#136`), e în `main` ca document (unirea 144, `46d923fc`). Feliile: 10.5↑a
  (oracolul pe IR întâi; mișcă mașina), 10.5↑b (bara traseului), 10.5↑c (fișa plăcii 10, partea traseelor); traseul
  separat de desen și „Repetă pe masă” nu se fac acum.
- 06.12.2026, la prânz: **live abia după legătura cu Stripe și panoul de abonamente; o linie nouă, Abonamentele
  (29.A↑)**. Owner-ul a scris în sesiunea liniei cotelor „merge pe live acum”. Linia n-a publicat nimic: ar fi prima
  publicare pe live, care înlocuiește aplicația veche de pe cncvectorstudio.com, iar plăcile 1 și 2 nu sunt tăiate,
  exportul Firestore al proiectului live nu e făcut și mediul GitHub `live` nu e pus la punct. La răspunsul liniei,
  owner-ul: „atunc lasam publicarea pe live pentru sesiunea main”. Aici, la cele trei întrebări ale comutării: „pentru
  live, vreau sa facem intai si legatura cu Stripe si panoul de abonamente”; funcțiile vechi de pe live (38, cu joburile
  lor) **se șterg la comutare, fără extensii** (Stripe și Send Email rămân, iar `trialLedger` cu secretul lui, până în
  2028; lista și comanda i se dau owner-ului atunci); **copia locală a aplicației vechi nu mai trebuie** („Nu mai am
  nevoie de ea”: rândul ei din fișa etapei 3 a plecat). Deci: linia nouă **Abonamentele și Stripe** (felia 29.A↑, adusă
  din etapa 29; ADR 0400–0409, ramura `wip/29.A-abonamente`, canalul `abonamente`, nota `docs/linii/abonamente.md`),
  într-o sesiune cloud nouă: întâi ADR 0400 propus, cu ce conține fiecare nivel (decizia owner-ului, fără implicit,
  `PLAN.md` §8.2, decizia 23) și cu întrebările, apoi codul, în modul de test al Stripe (contul live e blocat pe CAEN).
  Comutarea pe live (3.9) vine după ea, cu pașii owner-ului din ADR 0044 (bucket-ul de backup, `pregateste-proiect.sh
  cncvectorstudio live --pitr`, mediul GitHub `live` cu aprobarea lui, exportul manual de dinainte) și cu fișierul
  `functions/.env.cncvectorstudio`, care încă lipsește.
- 06.12.2026, la prânz (a o sută patruzeci și treia unire din cloud): **partea laserului a plăcii 17 (17.D↑c) și
  profilurile programelor de laser (17.D↑f, ADR 0391), unite în `main`** (sesiunea principală, ramura `unire-0612b`, din
  `9dd5447b`). Linia frezelor, `04f78c9c`, PR-ul `AndreiBesliu/cvs2#134`, unită în `2e2575af`. Drumul: completul liniei
  pe `e9904157` a căzut la o probă (lista programului, 405 px pe un telefon de 390, cu fontul lat), reparată; recenzia
  47633004840 (1,13 $) a găsit gravura umplută ca o singură cale par-impar pe tot stratul, deci două operații suprapuse
  se anulau (un text gravat într-un buzunar ieșea crud), reparată pe operație, cu proba văzută căzând și cu corpusul
  Python nou; recenzia părții noi, 47641725680 (0,67 $), a găsit în manual un sfat LightBurn care nu putea da ce
  promitea, îndreptat în `04f78c9c` (doar documente). Otrăvurile 17.D-f 40 / 40. Porțile: completul 47634486729, verde
  pe `1b0a5497`: unit 12 158 (12 146 trecute, 12 sărite pe Linux, 0 căzute), e2e 1 262 / 1 262, funcțiile pe emulatoare
  146 / 146, paginile 64 / 64; rapidele pe `04f78c9c` (47642459310, 47642466000), verzi; unirea diferă de `04f78c9c`
  doar prin documente. Pornirea 115,1 kB (cu ușa și cu Atelierul 122,0 / 125), totalul 1 103,6 / 1 200. **La owner:**
  întrebarea 7 din ADR 0391 (gruparea pe operație în SVG-ul LightBurn, după o încercare în LightBurn); verificarea
  profilului programului lui (culorile, umplerea gravării); tăierea părții de laser a plăcii 17.
- 06.12.2026, dimineața: **laserul exportă pentru orice program de laser; o formă anume pe alt strat, nu acum**
  (owner-ul, în sesiunea principală, la cele două întrebări ale laserului de după unirea 142: „1. Vreau sa pot exporta
  pentru laser pentru orice soft.” și „2. Cum recomanzi”). (1) Exportul laserului nu mai e legat de LightBurn și
  RDWorks: linia frezelor îl face cu **profiluri de program** (culorile straturilor, grosimea liniei, formatul
  fișierului, numele straturilor, un fișier pe strat pentru programele care nu despart straturile după culoare), cu
  profiluri gata pentru programele cunoscute și un profil „Personalizat”, reglat de om. Întâi propunerea (un ADR nou din
  intervalul liniei, 0391), cu întrebările și recomandarea, apoi codul, cu recomandările aplicate; fișa plăcii laserului
  (17.D↑c) vine după profiluri. Verificarea culorilor într-un program de laser rămâne a owner-ului, pe programul pe care
  îl folosește. (2) Întrebarea 6 din ADR 0390: a, ajunge schimbarea stratului unui fel întreg; felia 17.D↑e rămâne
  propusă, nepornită.
- 06.12.2026, dimineața (a o sută patruzeci și doua unire din cloud): **laserul în fereastra „Exportă” (17.D↑b) și căile
  deschise tăiate înaintea conturului în care intră (17.D↑a-3, a-4, b-2, b-3), unite în `main`** (sesiunea principală,
  ramura `unire-0612a`, din `12bdf30d`). Linia frezelor, `2000e5fa`, PR-ul `AndreiBesliu/cvs2#133`, unită în `b2662bd0`.
  Drumul a trecut prin cinci recenzii: 47599617696 (17.D↑a-3, 0,51 $: fanta pornită de pe latura de sus sau din
  dreapta), 47606388826 (17.D↑b, 1,06 $: cartonașele sub ținta de atingere pe telefonul culcat; abaterea de la §2),
  47606396836 (17.D↑a-4, 0,49 $: mijlocul corzii în vârful unei crestături), 47614420078 (17.D↑b-2, 0,59 $: o cale pe o
  latură, judecată după sens) și 47622009955 (17.D↑b-3, 1,03 $), fără nimic important. La a treia reparație a aceleiași
  funcții, sesiunea principală a cerut rescrierea judecății pe o regulă care nu depinde de sens (împărțirea corzii la
  atingeri, cu proba pe proprietăți), nu încă o cârpeală. Otrăvurile: 17.D-b3 14 / 14, 17.D-b2 (în browser) 4 / 4,
  17.D-a3 5 / 5, 17.D-a2 10 / 10, plus oracolul Python. Porțile, pe `2000e5fa` (unirea diferă doar prin registrul unirii
  141): completul 47615829524, verde: unit 12 141 (12 129 trecute, 12 sărite pe Linux, 0 căzute), e2e 1 261 / 1 261,
  funcțiile pe emulatoare 146 / 146, paginile 64 / 64; pornirea 115,1 kB (cu ușa și cu Atelierul 122,0 / 125), totalul
  1 100,6 / 1 200. **La owner:** întrebarea 6 din ADR 0390 (o formă anume pe alt strat, felia 17.D↑e; recomandat: ajunge
  felul întreg); programul laserului (LightBurn sau RDWorks) și culorile straturilor în el; pe telefonul culcat,
  rândurile listei exportului (38 px) și „Automată / A mea” (40 px, parțial acoperite), mai vechi, o felie a lor dacă o
  vrea.
- 06.12.2026, noaptea (a o sută patruzeci și una unire din cloud): **laserul ca export vectorial, partea pură (17.D↑a și
  17.D↑a-2), unit în `main`** (sesiunea principală, ramura `unire-0512y`, din `eeda22ad`). Linia frezelor, `153209eb`,
  PR-ul `AndreiBesliu/cvs2#132` (ADR 0390, propus de linie, cu recomandările aplicate), unită în `31e6ca46`: straturile
  TAIERE, MARCARE, GRAVARE după rol și adâncime, ordinea dinăuntru în afară, SVG și DXF cu culorile lor. Prima recenzie
  (47577853477, 0,91 $) a găsit trei lucruri importante (un profil puțin adânc pus pe tăiere, o fantă deschisă tăiată
  după rama ei, ordinea pătratică fără buget), reparate de linie cu proba întâi (17.D↑a-2, `56c4673f`); recenzia
  reparațiilor (47585778322, 0,72 $): nimic important, un caz rămas din înainte (o fantă care intră din margine ia
  adâncimea după primul vârf), pentru 17.D↑a-3. Otrăvurile 10 / 10 (a-2) și 16 / 16 (a, mutate pe codul nou), plus 8
  date oracolului Python. Porțile: completul stivei `unire-0512x` (47585849798), verde: unit 12 133 (12 121 trecute, 12
  sărite pe Linux, 0 căzute), e2e 1 259 / 1 259, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; pornirea 115,1 kB
  (cu ușa și cu Atelierul 122,0 / 125), totalul 1 096,4 / 1 200. Unirea diferă de stivă doar prin documente. **La
  owner:** ADR 0390; ce program folosește (LightBurn sau RDWorks) și verificarea culorilor straturilor în el, mai ales
  negrul din DXF (ACI 7 e „alb sau negru” în AutoCAD).
- 06.12.2026, noaptea (a o sută patruzecea unire din cloud): **10.3↑r-3 (mesajul „Nelegate” probat, golurile prea mari
  spuse, pluralele), unită în `main`** (sesiunea principală, ramura `unire-0512w`, din `e2e89e55`). Linia tăierii,
  `e5358e0c`, PR-ul `AndreiBesliu/cvs2#130`, unită în `a3f29c77`: mărunțișul rămas din recenzia lui 10.3↑r-2 (textul din
  `textLegare.ts` fără probă), cu numărătoarea `departe` spusă și pluralul cerut de owner („repara si „1 perechi””,
  raportat de linie); otrăvurile 25 / 25 (10.3r). Recenzia (47577011273, 0,36 $), curată. Porțile: completul unirii
  (47577064642), verde: unit 12 123 (12 111 trecute, 12 sărite pe Linux, 0 căzute), e2e 1 259 / 1 259, funcțiile pe
  emulatoare 146 / 146, paginile 64 / 64; pornirea 115,1 kB (cu ușa și cu Atelierul 122,0 / 125), totalul
  1 096,2 / 1 200. Documentul, serverul și programul, neschimbate.
- 05.12.2026, noaptea (a o sută treizeci și opta și a o sută treizeci și noua unire din cloud): **„3D din modele”:
  modelul în vederea 3D (20.1↑d-3) și reîncercarea fără buclă (20.1↑d-4), unite în `main`** (sesiunea principală, ramura
  `unire-0512v`, din `4a04cc85`). Linia „3D din modele”, `788bbefd` și `ad0d7854`, PR-ul `AndreiBesliu/cvs2#131`, unite
  în `5fbffcee` și `dd40414a`. Recenziile: 47561256756 (d-3, 0,73 $: patru mărunțișuri, făcute în d-4), 47563837504
  (d-4, 0,33 $: **bucla de reîncercări**, 1 038 de citiri ale bazei în 3 s fără nicio editare, și probele care treceau
  fără s-o vadă), 47564848157 (0,24 $: o editare anula calculul unui model mare cât pe foaie era un model căzut),
  47566373533 (0,34 $, curată). Porțile: completul stivei `unire-0512v` (47569222455), verde: unit 12 119 (12 107
  trecute, 12 sărite pe Linux, 0 căzute), e2e 1 259 / 1 259, funcțiile pe emulatoare 146 / 146, paginile 64 / 64;
  pornirea 115,1 kB (cu ușa și cu Atelierul 122,0 / 125), totalul 1 096,2 / 1 200. **La owner:** numele rolului (linia
  recomandă „Relief 3D” pentru amândouă).
- 05.12.2026, noaptea (a o sută treizeci și șaptea unire din cloud): **etapa 17 pe linia frezelor: textura (17.A↑a–e,
  documentul v41), ghilotina (17.B↑a–c) și burghiele (17.C↑a–d), unite în `main`** (sesiunea principală, ramura
  `unire-0512u`, din `b3c00c2c`). Linia frezelor, `90a7e5e4`, PR-ul `AndreiBesliu/cvs2#127` (ADR 0307, 0308, 0309,
  propuse de linie, cu recomandările aplicate), unită în `b1e8c803`. Lotul a trecut prin patru recenzii: 47550282349
  (17.A↑a–d, 1,81 $: un rând prin capătul unui arc numărat de două ori, deci pe un cerc rândul cel mai lat lipsea, iar
  cu o gaură textura se tăia în gaură; distanța dintre rânduri a ferestrei peste marginea ușii), 47557740877
  (17.A↑e–17.C↑d, 2,06 $: pe benzi, piesele se suprapuneau pe o foaie următoare cu altă orientare), 47557748918 (0,94 $)
  și 47559455999 (0,46 $), curate după reparații; plus ciocnirea corpusului de aur cu unirea 134 (v41 refăcut peste
  v40-ul nou). Porțile, pe `90a7e5e4` (`main` era în ramură, deci arborele unirii e al lui): completul 47559393050,
  verde: unit 12 112 (12 100 trecute, 12 sărite pe Linux, 0 căzute), e2e 1 252 / 1 252, funcțiile pe emulatoare
  146 / 146, paginile 64 / 64; pornirea 115,1 kB (cu ușa și cu Atelierul 122,0 / 125), totalul 1 095,2 / 1 200. **Mișcă
  mașina.** **La owner:** tăierea plăcii 17 (textura și ghilotina); proba pe mașină a texturii, a ghilotinei și a băncii
  (întâi în aer); valorile implicite ale rolului „textură”; ADR 0390 (laserul ca export vectorial), propus.
- 05.12.2026, seara (a o sută treizeci și șasea unire din cloud): **fundul gol, cu tuburi, pe forma din cvs2 (3.Cw; Easy
  3Draw 18.59.0), unit în `main`** (sesiunea principală, ramura `unire-0512t`, din `c34b82da`). Linia atelierului,
  `d923a6f8`, PR-ul `AndreiBesliu/cvs2#126` (ADR 0343, cu recomandările aplicate), unită în `44f0ddcc`: „Gol, cu tuburi”
  la „Dedesubt”, sub celulele întregi de pe grila știfturilor; implicit „Plin”, la octet; otrăvurile 34 / 34. Recenzia
  (47548121041, 1,26 $): nicio greșeală pe intrări obișnuite, două mărunțișuri (o fantă mai îngustă de 0,2 mm între două
  celule lasă golul să iasă din contur; proba „octet cu octet” a locașurilor nu are cazul `'da'`), pentru 3.Cw-2.
  Porțile: completul stivei `unire-0512r` (47548141044), verde: unit 12 000 (11 988 trecute, 12 sărite pe Linux, 0
  căzute), e2e 1 244 / 1 244, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; pornirea 115,0 kB (cu ușa și cu
  Atelierul 121,8 / 125), totalul 1 080,0 / 1 200; Easy 3Draw 592,8 kB. Unirea diferă de stivă doar prin documente. **La
  owner:** alegerile din ADR 0343 (golul doar sub celulele întregi; adâncimea până la 1 mm sub față; grila aleasă întâi
  după celule; a treia valoare a câmpului `locasuri`; implicit „Plin”); proba pe imprimantă; cuvântul pentru 3.Cw-2.
- 05.12.2026, seara (a o sută treizeci și cincea unire din cloud): **10.3↑r-2 (mărunțișurile recenziei lui 10.3↑q–r),
  unită în `main`** (sesiunea principală, ramura `unire-0512q`, din `6321a669`). Linia tăierii, `95231e74`, PR-ul
  `AndreiBesliu/cvs2#129`, unită în `e10f083b`: numele căii legate la import, punțile refuzate spuse lângă o legare
  reușită, refuzul nou `coliniare`; otrăvurile 28 / 28 (10.3q) și 17 / 17 (10.3r). Recenzia (47547021020, 0,65 $): un
  mărunțiș, mesajul „Nelegate” din `textLegare.ts` fără probă, pentru felia următoare a liniei. Porțile: completul
  unirii (47547386226), verde: unit 11 989 (11 977 trecute, 12 sărite pe Linux, 0 căzute), e2e 1 241 / 1 241, funcțiile
  pe emulatoare 146 / 146, paginile 64 / 64; pornirea 115,0 kB (cu ușa și cu Atelierul 121,8 / 125), totalul
  1 080,0 / 1 200. Documentul, serverul și programul, neschimbate. **Tot atunci:** linia frezelor primește ADR-urile
  0390–0399 (laserul și restul etapei 17; 0380–0389 e rezervat reliefului); lotul ei 17.A↑a–e (textura, v41) s-a ciocnit
  în corpusul de aur cu unirea 134 (v40-ul vazei schimbat), deci se întoarce la linie, care aduce `main` și reface v41.
- 05.12.2026, seara (a o sută treizeci și patra unire din cloud): **„3D din modele”: modelul 3D se taie din aplicație
  (20.1↑d-2), unit în `main`** (sesiunea principală, ramura `unire-0512p`, din `dafed3f3`). Linia „3D din modele”,
  ramura `wip/20.1-modele3d`, `8780caf0`, PR-ul `AndreiBesliu/cvs2#123` (ADR 0350 §4; la „continua cu 20.1↑d-2” al
  owner-ului, spus în sesiunea liniei), unită în `e773a69a`: câmpul fiecărui model degroșat sau finisat se face din
  aplicație și ajunge în export, traseu și simulare; rolul „Model 3D” pe piesele doar cu modele; rândurile exportului,
  cu celula și centrul modelului. Prima recenzie (47527826310) a găsit grila câmpului luată din `marime` din document,
  rolul fără numele cerut de ADR și câmpul fără benzi, memorie și anulare, reparate de linie cu proba întâi; recenzia
  nouă (47536030299, 1,45 $), două mărunțișuri, pentru 20.1↑d-3; otrăvurile 17 / 17. Porțile: completul stivei
  `unire-0512m` (47536538247), verde: unit 11 987 (11 975 trecute, 12 sărite pe Linux, 0 căzute), e2e 1 241 / 1 241,
  funcțiile pe emulatoare 146 / 146, paginile 64 / 64; pornirea 115,0 kB (cu ușa și cu Atelierul 121,8 / 125), totalul
  1 079,9 / 1 200. Unirea diferă de stivă doar prin documente. **Mișcă mașina:** proba pe mașină, întâi în aer, e a
  owner-ului. **La owner:** numele rolului („Model 3D” separat de „Relief 3D”, cum cere ADR-ul, sau un singur nume, cum
  recomandă linia); cuvântul pentru 20.1↑d-3.
- 05.12.2026, după-amiaza (a o sută treizeci și una și a o sută treizeci și doua unire din cloud): **felurile legăturii
  și legarea la import (10.3↑q, 10.3↑r) și Shift „aliniată oricum” între centru și cerc (10.4↑n-2), unite în `main`**
  (sesiunea principală, ramura `unire-0512n`, din `74e95c83`). **10.3↑q–r** (linia tăierii, `63d07728`, PR-ul
  `AndreiBesliu/cvs2#121`), unite în `f54bd323`: prima recenzie (47516782413, 1,05 $) a găsit căile SVG cu `id` nelegate
  la import și „Prelungire” care dubla un nod pe un arc (și un lanț din două arce luat drept dus-întors), reparate cu
  proba întâi; recenzia nouă (47526583474, 1,39 $), patru mărunțișuri, pentru 10.3↑r-2; otrăvurile 23 / 23 și 16 / 16.
  **10.4↑n-2** (linia cotelor, `6c11327`, PR-ul `#125`), unită în `b9f0fc15`: recenzia (47530658637, 0,25 $), o frază
  din manual (condiționată de „Cotele noi sunt legate”), într-un commit de documente al liniei. Porțile: completele
  stivelor `unire-0512j` (47526610199) și `unire-0512l` (47530688907), verzi: unit 11 962 / 0 (12 sărite, pe Linux), e2e
  1 240 / 1 240, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; pornirea 115,0 kB (cu ușa și cu Atelierul 121,8 /
  125), totalul 1 077,2 / 1 200. Unirea diferă de stivă doar prin documente. **Alegerile liniei tăierii, cu recomandarea
  aplicată, la owner:** mânerele curbei la ⅓ din coardă; prelungirea, racordarea și teșitura refuzate cu motiv când
  capetele nu se întâlnesc; raza și teșitura implicite 2 mm; la import doar lipirea capetelor; în PDF doar pe același
  strat; bifa oprită implicit.
- 05.12.2026, după-amiaza (a o sută treizecea unire din cloud): **felia zoomului (28.1↑e), unită în `main`** (sesiunea
  principală, ramura `unire-0512i`, din `b70f16f2`). Linia aranjamentelor, într-o sesiune cloud nouă (cea veche, pe
  calculatorul owner-ului, n-a mai fost pornită), ramura `wip/28.1e-zoom`, `df90217`, PR-ul `AndreiBesliu/cvs2#122`,
  unită în `42d601fe`: Lipire și Grilă cu nume pe planșă, Mărește / Micșorează, „Arată toată foaia” pe planșă în
  Atelier, ciupirea cu două degete în orice aranjament. **Trei recenzii:** 47508029922 (0,94 $: unealta Cote rămânea cu
  o tragere agățată după gest; promisiunea „fără urme” prea largă), 47515899312 (1,68 $: butoanele de pe planșă
  acopereau meniul de clic dreapta și bara selecției), 47525387112 (1,34 $: un număr din fișă, îndreptat la unire).
  Porțile liniei, verzi pe `df90217`; completul unirii 47525425833, verde: unit 11 945 / 0 (12 sărite, pe Linux), e2e 1
  234 / 1 234, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; pornirea 115,0 kB (cu ușa și cu Atelierul 121,8 /
  125), totalul 1 074,6 / 1 200. Otrăvurile 28 / 28. **Alegerile liniei, cu recomandarea aplicată, la owner:** zona
  `panza` ca date; gestul în toate aranjamentele; Mărește / Micșorează fără taste; comutatorul Ghidajele din schiță
  lăsat afară (ghidajele nu se pot ascunde azi); pastilele Lipire / Grilă peste începutul riglei de sus. **Văzut de
  linie, mai vechi decât felia, la owner:** la 1280 × 720 în Atelier, meniul de clic dreapta e mai înalt decât zona
  liberă și, deschis jos, urcă sub extensia barei de sus.
- 05.12.2026, după-amiaza: **etapa 17, pornită pe linia frezelor** (etapa 16 e gata în cod; rămâne doar calibrarea, după
  placa 4). Owner-ul, în sesiunea liniei: „continua, testez mai tarziu”; linia a luat întâi **textura din freză**
  (rândul de prag „Traseu de textură direct din forma frezei, fără relief”; ADR 0307 propus, cu recomandările aplicate;
  operația nouă `tip: 'textura'`, **documentul v41**, dat de sesiunea principală). Apoi, aici, la mesajul că ghilotina,
  burghiele multiple și laserul din etapa 17 rămân neîncepute până la cuvântul lui: „ok, continua”. Deci linia continuă
  cu restul etapei 17, fiecare felie cu ADR-ul ei; laserul din v1 rămâne exportul vectorial pentru LightBurn / RDWorks
  (decizia din 07.10). **Un câmp nou pe altă linie ia v42.** Toate mișcă mașina: oracolul întâi.
- 05.12.2026, după-amiaza (a o sută douăzeci și opta și a o sută douăzeci și noua unire din cloud): **locașurile
  dedesubt pe forma din cvs2 (3.Cv, Easy 3Draw 18.58.0) și raza din Automată care rămâne la rotirea cercului (10.4↑n),
  unite în `main`** (sesiunea principală, ramura `unire-0512h`, din `38a327fe`). **3.Cv** (linia atelierului,
  `c819b718`, cu acceptarea ADR 0289 deasupra, `1d33a570`, doar documente; PR-ul `AndreiBesliu/cvs2#124`), unită în
  `efaf26fb`: recenzia 47513934197 (0,85 $), nimic; otrăvurile 28 / 28. **10.4↑n** (linia cotelor, `d0b71c5`, PR-ul
  `#120`), unită în `a92b873c`: prima recenzie (47505190815, 0,47 $) a găsit capătul de pe cerc liber când e pus pe
  contur cu Ctrl (raza greșită la mutarea cercului), reparat de linie (raza doar cu ambele capete legate); recenzia nouă
  (47514468890, 0,65 $), două mărunțișuri, pentru 10.4↑n-2 (Shift „aliniată oricum”; manualul, punctul numit);
  otrăvurile 11 / 11. Porțile: completul stivei `unire-0512e` (peste 20.1↑d-1) 47514484015, verde: unit 11 936 / 0 (12
  sărite, pe Linux), e2e 1 220 / 1 220, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; pornirea 114,3 kB (cu ușa
  și cu Atelierul 121,0 / 125), totalul 1 073,0 / 1 200. Unirea diferă de stivă doar prin documente. Documentul rămâne
  v40; nimic pe server.
- 05.12.2026, la prânz (a o sută douăzeci și șaptea unire din cloud): **3D din modele: finisarea și degroșarea pe un
  model în CAM (20.1↑d-1), unită în `main`; documentul trece pe v40** (sesiunea principală, ramura `unire-0512c`, din
  `f14625be`). Linia „3D din modele”, ramura `wip/20.1-modele3d`, `c69b541f`, PR-ul `AndreiBesliu/cvs2#123` (ADR 0350
  §4; pornită la „porneste si celelalte sesiuni” al owner-ului), unită în `2a43e1cb`, fără nicio ciocnire. Porțile
  liniei, verzi pe `c69b541f` (rapidul 47504232689, completul 47504227032); completul unirii, peste 10.3↑p
  (47510835949), verde: unit 11 918 / 0 (12 sărite, pe Linux), e2e 1 215 / 1 215, funcțiile pe emulatoare 146 / 146,
  paginile 64 / 64; pornirea 114,3 kB (cu ușa și cu Atelierul 121,0 / 125), totalul 1 072,6 / 1 200. Otrăvurile 18 / 18.
  **Recenzia independentă:** prima încercare (47510806632) s-a oprit la limita de cheltuieli a contului API („specified
  API usage limits”), ridicată de owner la 75 $ („am ridicat limita la 75 $”); a doua (47513926700, 2,06 $, 48 de pași):
  două mărunțișuri, de reparat în d-2 (vaza din corpusul de aur, cu adâncimea 26 pe o placă de 18; refuzul „rețeaua nu e
  în browser” înșelător cât d-1 rulează fără d-2). **Un câmp nou al documentului ia de acum v41.** Fără interfață încă;
  nimic pe server.
- 05.12.2026, dimineața (a o sută douăzeci și șasea unire din cloud): **„Leagă” în unealta Noduri (10.3↑p), unită în
  `main`** (sesiunea principală, ramura `unire-0512a`, din `a7e3f0fe`). Linia tăierii, într-o sesiune cloud nouă,
  pornită la „porneste si celelalte sesiuni” al owner-ului (05.12), ramura `wip/10.3p-legare`, `b4eda07e`, PR-ul
  `AndreiBesliu/cvs2#121` (ADR 0182, acceptat pe 21.11), unită în `5e68eefb`: un capăt de cale ales în unealta Noduri se
  leagă de capătul altei căi pe care îl atinge, într-un pas de anulare. Porțile liniei, verzi pe `b4eda07e` (rapidul
  47500473030; completul 47500478397: unit 11 899 / 0, e2e 1 215 / 1 215, funcțiile pe emulatoare 146 / 146, paginile 64
  / 64); unirea diferă de el doar prin DEVLOG și nota sesiunii principale. Otrăvurile 13 / 13. **Recenzia independentă**
  (47506510935, 1,27 $, 31 de pași): un mărunțiș (toleranța legării lipsă din dependențele căutării partenerului:
  butonul nu se reface la o toleranță schimbată până la următoarea schimbare a documentului), de reparat de linie în
  10.3↑q. **Alegerile liniei, cu recomandarea aplicată, la owner:** capetele trebuie să se atingă (peste un gol rămâne
  „Leagă căile” din panou); capetele aceleiași căi o închid; la un T, butonul e oprit, cu motivul. Tot azi: 10.4↑n (raza
  la rotirea cercului) a raportat gata, dar recenzia ei a găsit capătul de pe cerc lăsat liber când e prins pe contur
  (raza greșită la mutarea cercului): linia îl repară înaintea unirii.
- 02.12.2026, seara (a o sută douăzeci și cincea unire din cloud): **prima recenzie adevărată, din GitHub Actions, și
  reparațiile ei (3.Bg-2), unite în `main`** (sesiunea principală, ramura `unire-0212a`, din `3ee45c05`). Owner-ul a pus
  cheia (în Console: „Somewhere else”, numele `cvs2-github-actions`, Default workspace, 30 de zile; în GitHub: mediul
  `claude`, cu ramura doar `main`, și secretul `ANTHROPIC_API_KEY`), cu pașii și linkurile cerute („da-mi si links la
  fiecare pas”). Prima recenzie (rularea 46970065431, pe 3.Bg): terminată, 0,48 $, 12 pași, vreo două minute; a găsit
  trei lucruri adevărate, cel important fiind paza căilor ocolită de o legătură simbolică din commit (spre
  `/proc/self/environ`, unde stă cheia). Reparate în 3.Bg-2, cu proba întâi; recenzia reparației (46971336807, 0,45 $):
  nimic de corectitudine sau de securitate, un mărunțiș reparat în felie. Unite în `6b0b732c`; arborele unirii e chiar
  al lui `05d6c03b`: completul 46972048965, verde (unit 11 893 / 0, 12 sărite pe Linux; e2e 1 214 / 1 214; funcțiile pe
  emulatoare 146 / 146; paginile 64 / 64); rapidul, verde; mărimile, neschimbate. Aplicația, documentul și serverul,
  neatinse. **La owner:** cheia nouă înainte de 01.01.2027; „CI pipeline” din Console (fără nicio cheie ținută: Agent
  SDK o suportă, cere o felie a workflow-ului), la cuvântul lui.
- 01.12.2026, seara: **creditul API al abonamentului merge, deocamdată, pe recenzia independentă a feliilor, din GitHub
  Actions** (în sesiunea principală). La „cum putem folosi aceste credite?” (200 $ pe lună, pe „Andy's Individual Org”,
  care expiră la 14 zile; Agent SDK, API, Batch API, Playground, Managed Agents, nu și sesiunile Claude Code), owner-ul:
  „fiind in faza de dezvoltare mergem cu recomandarea ta. iar pe la final, le vom folosi in aplicatie. deci, ar trebui
  sa mergem acum pe github actions”; la varianta A (recenzia pornită de sesiunea principală la fiecare unire, cel mult 3
  $ pe rulare, fără să mai întrebe; oracolele doar cu „da”-ul lui pe fiecare), „da”. ADR 0148, felia 3.Bg. **Cheia o
  face și o pune owner-ul** (Console; în GitHub, mediul `claude`, doar `main`, secretul `ANTHROPIC_API_KEY`): e în coada
  lui, cu termenul creditului din decembrie (15.12). La final, creditele vor merge în aplicație (funcțiile Firebase, cu
  o cheie separată în Secret Manager), cu un ADR al lor.
- 01.12.2026, noaptea (a o sută douăzeci și treia unire din cloud): **atelierul: piesele Easy 3Draw la imprimantă
  (3.Cu-1…3; Easy 3Draw 18.57.0), unite în `main`** (sesiunea principală, ramura `unire-0112b`, din `4e5bfac9`). Linia
  atelierului, ramura `wip/3.Xh-biblioteca-ui`, `f962bd5b`, PR-ul `AndreiBesliu/cvs2#117` (ADR 0342, răspunsurile
  owner-ului 3B și „Din ambele locuri”), unite în `01fcfcaa`: „Din Easy 3Draw…” lângă „Din desen…” în fereastra
  Imprimanta și „Trimite la imprimantă” în lista de printat a lui Easy 3Draw; piesele în trepte se feliază cu feliatorul
  de azi, cele cu console se descarcă ca STL, cu motivul spus; permisiunea nouă `imprimanta`; încărcătorul cadrului, cu
  amprentă nouă în CSP (`firebase.json` schimbă doar amprenta). La capturi, linia a găsit lista pieselor fără stil și a
  reparat-o înaintea raportului (`f962bd5b`, doar CSS); otrăvurile 21 / 21, 20 / 20, 17 / 17 (trei scăpate la prima
  rulare, prinse după probe mai tari, iar una a scos la iveală derularea care nu mergea cât cadrul extensiei e ascuns).
  **Arborele unirii e chiar al lui `f962bd5b`** (are tot `main`): completul 46538061479, verde (unit 11 879 / 0, 12
  sărite pe Linux; e2e 1 214 / 1 214; funcțiile pe emulatoare 146 / 146; paginile 64 / 64); rapidul, verde. Pornirea
  114,3 kB (cu ușa și cu Atelierul 121,0 / 125: mai sunt 4 kB), **totalul 1 071,2 / 1 200 kB**. Documentul și serverul,
  neatinse. Capturile pentru owner: <https://claude.ai/artifact/2rCrePXhiKoYp3LYWsso6D>. Cu lotul, ADR 0342 are toate
  feliile. **La owner:** proba pe K1C (o decorațiune și o rotiță tipărite din cvs2, alături de aceleași feliate în
  OrcaSlicer); imprimanta, care nu se leagă, rămâne de lămurit întâi.
- 30.11.2026, noaptea (a o sută douăzeci și doua unire din cloud): **atelierul: piesa Easy 3Draw în foaie, ca vectori
  (3.Ct; Easy 3Draw 18.56.0), unită în `main`** (sesiunea principală, ramura `unire-3011x`, din `a8ef3dd0`). Linia
  atelierului, ramura `wip/3.Xh-biblioteca-ui`, `933be9cf`, PR-ul `AndreiBesliu/cvs2#116` (ADR 0342, răspunsurile
  owner-ului 1c și „un contur pe fiecare treaptă”; cererea lui din 30.11: „O sa vreau sa pot importa in foaie orice
  piesa din easy 3draw ca sa o pot modifica”), unită în `9e236730`: „În desenul cvs2” din Easy 3Draw trimite plasa
  piesei; fereastra unui model are alegerea „Vectori / Model 3D”; vectorii sunt treptele (implicit), conturul de sus sau
  o secțiune, puși câte o piesă pe treaptă, într-un pas; otrăvurile 32 / 32. Tot în felie, reparația CSS-ului comun al
  ferestrelor de import (alegerea de sus și rândurile segmentate se turteau la câțiva pixeli când setările nu încăpeau;
  capturile înainte / după, în pagina liniei: <https://claude.ai/artifact/BGkx1XrNWv1F8Dqv5HaVW4>). Primul complet al
  liniei căzuse la o probă care ținea versiunea pachetului scrisă de mână; acum o ia din manifest. `main` primise după
  commit-ul probat doar documente, deci **arborele unirii are exact codul lui `933be9cf`** și a intrat pe porțile lui:
  completul 46505738836, verde (unit 11 865 / 0, 12 sărite pe Linux; e2e 1 205 / 1 205; funcțiile pe emulatoare 146 /
  146; paginile 64 / 64); rapidul, verde. Pornirea 114,2 kB (cu ușa și cu Atelierul 120,9 / 125), **totalul 1 066,9 / 1
  200 kB** (+19,0, spus dinainte de linie). Documentul și serverul, neatinse. **Urmează pe linie 3.Cu** („Din Easy
  3Draw…” lângă „Din desen…” la imprimantă, cu permisiunea nouă `imprimanta`). **La owner:** de încercat „În desenul
  cvs2” dintr-o piesă Easy 3Draw (după ce pachetul 18.56.0 ajunge din bibliotecă).
- 30.11.2026, seara (a o sută douăzeci și una unire din cloud): **atelierul: secțiunile orizontale ale unei plase
  (3.Cs), unite în `main`** (sesiunea principală, ramura `unire-3011v`, din `f8972aec`). Linia atelierului, ramura
  `wip/3.Xh-biblioteca-ui`, `e935b901`, PR-ul `AndreiBesliu/cvs2#116` (ADR 0342, acceptat de owner pe 30.11), unită în
  `b4adc2c9`: modulul pur `src/model3d/sectiuni.ts` (secțiunea unei plase la o înălțime și treptele ei), fără interfață
  încă; corpusul independent cu `trimesh`, pas nou în rapid; otrăvurile 16 / 16. `main` primise după commit-ul probat
  doar documente, deci **arborele unirii are exact codul lui `e935b901`** și a intrat pe porțile lui: completul
  46477693067, verde (unit 11 839 / 0, 12 sărite pe Linux; e2e 1 206 / 1 206; funcțiile pe emulatoare 146 / 146;
  paginile 64 / 64); rapidul, verde. Mărimea aplicației, neschimbată (pornirea 114,2 kB, totalul 1 047,8 / 1 200).
  **Vestea liniei, de ținut minte pentru 3.Ct** (piesa Easy 3Draw în foaie, în lucru pe ramură): totalul crește cu ~19
  kB, nu cu ~2 kB cât estima ADR-ul (17,6 kB în workerul modelului, prin unirea nonzero, comună pe firul principal);
  pornirea nu se schimbă; în aceeași felie, reparația CSS-ului comun al ferestrelor de import (`.trasare-comenzi`:
  alegerea de sus se strângea la 6 px când setările nu încăpeau, și în fereastra reliefului), cu acordul liniei „3D din
  modele” pentru cererea nouă din workerul ei. Rămân 152 kB sub plafon. **Publicarea:** pe test e `f208cb46`; felia
  aceasta, fără efect vizibil, pleacă acum.
- 30.11.2026, seara (unirile 117–120 din cloud): **cotele pleacă odată cu vectorul șters (10.4↑m), unealta Arc (6.X↑),
  culorile categoriilor din extensia barei (3.Be) și fișa plăcii 16 (16.B↑f), unite în `main`** (sesiunea principală, o
  stivă pe ramura `unire-3011s`, din `5d3dc381`, apoi `unire-3011t`). Primele trei sunt ale sesiunii principale, la
  cererile owner-ului din 30.11 (decizia „șapte cereri”, mai jos). **10.4↑m** (`wip/10.4-cote-m`, `366abf55`, PR-ul
  `AndreiBesliu/cvs2#112`), unită în `fdfa9156`: „Șterge” scoate și cotele legate de formele șterse, în același pas de
  anulare; otrăvurile 10 / 10. **6.X↑** (`wip/6.X-arc`, `92013329`, PR-ul `#114`), unită în `d66dcb58`: unealta Arc (A),
  din trei clicuri, prin trei puncte sau din centru; otrăvurile 33 / 33 (30 la prima rulare: o pază de prisos, scoasă;
  două, prinse după probe mai tari). **3.Be** (`wip/3.Be-culori`, `c2207b63`, PR-ul `#115`), unită în `548f56c9`:
  fundalul pe categorii al grupurilor extensiei, cu Setări › Bara; otrăvurile 32 / 32 (proba lizibilității, înlocuită cu
  măsurarea contrastului iconițelor pe ambele teme). **16.B↑f** (linia frezelor, `wip/16.B-etapa16`, `58e601e3`, PR-ul
  `#110`), unită în `cc211963`: fișa plăcii 16, fără mașină; otrăvurile 14 / 14. Documentul rămâne v39; nimic pe server.
  Porțile stivei: completul 46462989265, verde (unit 11 801 / 0, 12 sărite pe Linux, e2e 1 206 / 1 206, funcțiile pe
  emulatoare 146 / 146, paginile 64 / 64); 16.B↑f adaugă doar fișierele plăcii și proba documentației, cu rapidul verde
  pe commit-ul ei și completul liniei verde pe `d96761f5`. Pornirea 114,2 kB (cu ușa și cu Atelierul 120,9 / 125),
  **totalul 1 047,8 / 1 200 kB**. **Alegerile făcute de sesiunea principală, la owner:** la cote, pleacă și cota dintre
  forma ștearsă și alta; la Arc, trei clicuri (nu o tragere), „prin trei puncte” implicit, „din centru” al doilea, tasta
  A, arcul o cale deschisă (nu o formă cu rază în panou, care ar cere o schemă nouă); la culori, pornite implicit,
  paleta fixă de nouă, grupurile de azi ca categorii, bara de sus fără culori. **Propunerea 3.Bf** (cutiile mai
  strânse), pe `wip/3.Bf-spatiu`, neunită: pe canalul `bara` (<https://cncvectorstudio-test--bara-rjhydouy.web.app>), în
  `main` doar la cuvântul owner-ului. **Publicarea:** lotul pleacă pe test acum. **La owner:** de încercat Arcul,
  culorile și ștergerea cu cote; propunerea 3.Bf; tăierea plăcii 16 și freza de rotunjire; detaliile imprimantei; restul
  listei, neschimbat.
- 30.11.2026, seara (a o sută cincisprezecea și a o sută șaisprezecea unire din cloud): **„3D din modele”: modelul pe
  planșă (20.1↑c-7) și atelierul: ADR 0342, acceptat (piesele Easy 3Draw în foaie și „Din Easy 3Draw” la imprimantă),
  unite în `main`** (sesiunea principală, ramura `unire-3011r`, din `adc574a4`). **20.1↑c-7** (linia „3D din modele”,
  ramura `wip/20.1-modele3d`, `a783685b`, PR-ul `AndreiBesliu/cvs2#111`; ADR 0350; pornită de owner în sesiunea liniei,
  raportat de ea), unită în `a776462a`: „Importă” din fereastra „Model 3D” pune pe planșă o piesă cu forma `model`, fără
  operații, într-un pas de anulare; pe planșă, modelul se desenează umbrit, iar panoul are secțiunea Modelul (fișierul,
  triunghiurile, mărimea, precizia, nota „nu se taie încă”); fișierul `.cvs2` duce și aduce rețeaua modelului, probat în
  browser; manualul, în ambele limbi. Documentul rămâne v39; nimic pe server; otrăvurile 9 / 9 și 8 / 8. `main` primise
  după commit-ul probat doar documente, deci **arborele unirii are exact codul lui `a783685b`** și a intrat pe porțile
  lui: completul 46443393279, verde (unit 11 776 / 0, e2e 1 199 / 1 199, funcțiile pe emulatoare 146 / 146, paginile 64
  / 64); rapidul, verde. Pornirea 114,1 kB (cu ușa și cu Atelierul 120,8 / 125), **totalul 1 044,9 / 1 200 kB** (+2,0).
  **Un model pe planșă nu se taie încă:** degroșarea și finisarea lui (20.1↑d) pornesc doar la cuvântul owner-ului.
  **ADR 0342** (linia atelierului, ramura `wip/3.Xh-biblioteca-ui`, `31d67730`, PR-ul `AndreiBesliu/cvs2#113`; doar
  documente), unit în `7866da31`: răspunsul liniei la cererile 5 și 7 ale owner-ului din 30.11 („O sa vreau sa pot
  importa in foaie orice piesa din easy 3draw ca sa o pot modifica”; „Vreau ca optiunea 'from drawing' de la printer sa
  aiba langa ea 'from easy 3draw'.”). **Acceptat de owner în sesiunea liniei, raportat de ea:** piesa vine în foaie și
  ca vectori, și ca model 3D, alese în „Importă” (1c); vectorii, implicit câte un contur pe fiecare treaptă a piesei
  (celelalte, umbra și secțiunea la o înălțime, rămân de ales); la imprimantă, „Din Easy 3Draw…” folosește feliatorul de
  azi pentru piesele în trepte, iar restul ies ca STL pentru OrcaSlicer (3B); piesele pleacă din ambele locuri: butonul
  din fereastra Imprimanta și „Trimite la imprimantă” din lista de printat a lui Easy 3Draw. Un singur modul în cvs2
  (`src/model3d/sectiuni.ts`, pur) dă secțiunile orizontale ale plasei pentru amândouă; un feliator întreg, cu punți și
  suport, rămâne o decizie separată (ar redeschide ADR 0191). Feliile, pe ramura liniei: 3.Cs (modulul secțiunilor, cu
  oracolul lui), 3.Ct (piesa în foaie; Easy 3Draw 18.56.0), 3.Cu (la imprimantă, cu permisiunea nouă `imprimanta`).
  **Tot atunci, pe ramurile sesiunii principale, la porți:** 10.4↑m (cotele pleacă odată cu vectorul șters,
  `AndreiBesliu/cvs2#112`), 6.X↑ (unealta Arc, `#114`) și 3.Be (culorile categoriilor din extensia barei, `#115`); 3.Bf
  (spațiul mort), întâi cu capturi și o întrebare la owner. **Publicarea:** pe test e `5180cd4d`; lotul acesta pleacă
  acum. **La owner:** cuvântul pentru 20.1↑d; de încercat un STL pus pe planșă; detaliile imprimantei care nu se leagă;
  restul listei, neschimbat.
- 30.11.2026, seara: **șapte cereri ale owner-ului, scrise în sesiunea principală** (cuvintele lui, în ordinea sosirii),
  cu cine le ia:
  1. „Cand sterg un vector cu cote atasate cotele raman pe foaie, ar trebui sa se stearga si ele.” **Felia 10.4↑m**, a
     sesiunii principale (linia cotelor n-are sesiune): gata pe `wip/10.4-cote-m` (`AndreiBesliu/cvs2#112`), la porți;
     se unește când sunt verzi. Schimbă ADR 0330 §3 pentru ștergerea cerută de om.
  2. „Si vreau si o unealta care sa faca arc de cerc.” **Felia 6.X↑**, a sesiunii principale: o unealtă de desen nouă,
     cu proba întâi. Gestul recomandat: trei clicuri (un capăt, celălalt capăt, un punct de pe arc), cu „centru,
     început, sfârșit” ca al doilea fel.
  3. „Vreau si ca elementele din submeniu sa poata avea culori pe fundal in functie de categorie, de exemplu optiunile
     de aliniere ar pot avea o culoae de fundal comuna. Ca sa fie usor de recunoscut. Asta vreau sa fie configurabil de
     catre user.” **Felia 3.Be**, a sesiunii principale (linia designului n-are sesiune): fundalul pe categorii în
     extensia barei, ales de om în Setări.
  4. „Pe unele aspecte meniul si uneltele lasa foarte mult spatiu mort. Adica se poate restrange fiecare box.” **Felia
     3.Bf**, a sesiunii principale: cutiile meniului și ale uneltelor, mai strânse; întâi măsurat pe capturi, cu înainte
     și după arătate owner-ului.
  5. „O sa vreau sa pot importa in foaie orice piesa din easy 3draw ca sa o pot modifica” **Linia atelierului**: întâi
     propunerea (un ADR din intervalul ei) și întrebarea de fond, dacă piesa vine ca vectori (conturul ei, de editat pe
     foaie) sau ca model 3D (forma `model`, din linia „3D din modele”); niciun cod înaintea răspunsului.
  6. „Si vad ca nu se mai conecteaza imprimanta” **Cercetat de sesiunea principală, fără cauză găsită în aplicație:**
     antetul CSP de pe test are `ws:` și `http:` în `connect-src`; codul legăturii nu s-a schimbat din 25.11 (3.Au:
     starea lucrării, nu legătura; primul cadru al K1C-ului are codul stării); permisiunea rețelei locale se întreabă
     sub ambele nume; probele cu imprimanta falsă sunt verzi pe `main`. Rămân cauze din afara aplicației (imprimanta la
     alt IP sau oprită, permisiunea rețelei locale a browserului, altă adresă a aplicației decât cea pe care erau ținute
     imprimantele): owner-ului i s-au cerut mesajul ferestrei și jurnalul ei.
  7. „Vreau ca optiunea 'from drawing' de la printer sa aiba langa ea 'from easy 3draw'.” **Linia atelierului**, cu
     fereastra Imprimanta (linia imprimantei n-are sesiune): întâi propunerea (ce trimite Easy 3Draw imprimantei și pe
     ce drum: G-code-ul făcut de el, verificat și trimis de cvs2, ori plasa feliată de cvs2).
  Ordinea sesiunii principale: 10.4↑m (la porți), apoi 6.X↑, 3.Be și 3.Bf, fiecare pe ramura ei, cu proba întâi; unirile
  liniilor rămân la raport. Alegerile făcute pe drum se spun owner-ului la fiecare felie, cu alternativa.
- 30.11.2026, după-amiaza (a o sută paisprezecea unire din cloud): **frezele: rolul „pernă” în Tăierea (16.B↑e-5) și
  grupul „Perna” în fereastra exportului (16.B↑e-6), unite în `main`** (sesiunea principală, ramura `unire-3011p`, din
  `da58f895`). Linia frezelor, ramura `wip/16.B-etapa16`, `d6878ac1`, PR-ul `AndreiBesliu/cvs2#109` (ADR 0306 §4,
  răspunsurile 4a și 5a ale owner-ului; la același „continua” al lui, raportat de linie), unite în `f0a50376`.
  **16.B↑e-5:** în Tăierea, rolul „pernă”, după „teșire”: pune o teșire cu perna ridicată, cu înălțimea pe lățimea
  locală și cu banda ⌈2·D⌉; panoul are sensul, înălțimea și banda (banda, doar la perna ridicată); un rol personalizat
  ține perna, iar rolul „teșire” o scoate; manualul, în ambele limbi; otrăvurile 17 / 17. **16.B↑e-6:** în fereastra
  exportului, pe rândul teșirii, grupul „Perna”, înaintea peretelui: fără, ridicată sau adâncită, cu înălțimea și banda;
  o bandă de necitit, ≤ 0 sau sub diametrul frezei e greșeala grupului și oprește Exportă; fără nicio schimbare,
  operația rămâne octet cu octet; otrăvurile 12 / 12. **Cu ele, perna se poate alege din aplicație.** Documentul rămâne
  v39; nimic pe server. De pe drumul liniei: primul ei complet căzuse la cinci probe e2e care numără rolurile din
  Tăierea („pernă” lipsea din liste), reparate în probe. Ramura avea `main` `2625c06c`; de atunci `main` a primit doar
  documente, deci **arborele unirii are exact codul lui `d6878ac1`**: completul 46413598697, verde (unit 11 772 / 0, 12
  sărite pe Linux; e2e 1 196 / 1 196; funcțiile pe emulatoare 146 / 146; paginile 64 / 64); rapidul 46413593679, verde.
  Pornirea 114,1 kB (cu ușa și cu Atelierul 120,7 / 125), **totalul 1 042,9 / 1 200 kB** (+1,1). **Publicarea:** pe test
  e `2625c06c` din 30.11, 15:25 (proba de fum, bună); lotul acesta pleacă acum. **La owner, cu recomandarea liniei
  aplicată:** banda implicită a pernei ridicate e ⌈2·D⌉ (12 mm la Ø6; alternativele: D sau o valoare fixă); proba pe
  mașină a pernei, întâi în aer. **Urmează pe linie:** 16.B↑f, fișa plăcii etapei 16 (canelura, încrucișările, teșirea,
  perna, marginea cu decalare), fără mașină: linia o pornește acum, la același „continua” al owner-ului, cum îl citește
  ea; în registru era „la cuvântul owner-ului”, deci owner-ul o poate opri în sesiunea ei.
- 30.11.2026, la prânz (a o sută treisprezecea unire din cloud): **frezele: perna ridicată, Raised Round (16.B↑e-1…e-4),
  unite în `main`; documentul trece pe v39** (sesiunea principală, ramura `unire-3011o`, din `c586427b`). Linia
  frezelor, ramura `wip/16.B-etapa16`, `1666d04c` (ADR 0306 §4, acceptat de owner pe 29.11 cu 1a–6a; felia, la
  „continua” al lui, spus în sesiunea liniei și raportat de ea), unite în `5490cc8e`. **Ce aduce:** pe o teșire, câmpul
  nou `perna`: desenul rămâne ca o insulă bombată (perna ridicată), cu secțiunea teșirii citită de la față și cu o bandă
  coborâtă de jur împrejur, lată cât marginea aleasă; sau e scobit (perna adâncită). Înălțimea se ia din distanța la
  contur ori, implicit, scalată pe lățimea locală, deci creasta ajunge la față și pe părțile înguste. **16.B↑e-1:**
  lucrarea pură a pernei ridicate pe distanță (`src/cam/perna.ts`); **e-2:** freza dreaptă pe bandă, la alegere;
  **e-3:** înălțimea scalată pe lățimea locală, pe axa medială a V-carve-ului; **e-4:** câmpul în document (**v39**;
  migrarea v38 → v39 doar pe număr, un v38 cu `perna` e o ciocnire; oracolul documentului și corpusul de aur, la zi) și
  perna legată în lucrare, cu banda judecată față de regiunea păstrată (nu intră în altă piesă). **Mișcă mașina:**
  probele pe hârtie și pe oracolul simulării, întâi (nimic sub țintă, creasta, banda, foaia de dincolo neatinsă); fără
  câmp, programul de azi, octet cu octet. Otrăvurile: e-4 19 / 19, e-3 10 / 10 (trei echivalente, scoase cu codul mort),
  e-2 9 / 9, e-1 toate prinse. **Fără interfață încă:** rolul „pernă” din Tăierea (e-5) și grupul „Perna” din fereastra
  exportului (e-6) sunt pe ramură, cu porțile în lucru, raportate separat. Nimic pe server. Ramura avea `main`
  `260804b9`; de atunci `main` a primit doar documente, deci **arborele unirii are exact codul lui `1666d04c`** (`git
  diff` gol în afara fișierelor `.md`): completul 46400882611, verde (unit 11 761 / 0, 12 sărite pe Linux; e2e 1 194 / 1
  194; funcțiile pe emulatoare 146 / 146; paginile 64 / 64); rapidul 46400874420, verde. Pornirea 114,1 kB (cu ușa și cu
  Atelierul 120,7 / 125), **totalul 1 041,8 / 1 200 kB** (+2,7). **Numerele schemei, de acum:** documentul din `main` e
  v39; **un câmp nou ia v40**, cerut sesiunii principale. **Publicarea:** pe test e `260804b9` din 30.11, 12:47 (rularea
  de noapte de pe `main`, 46395433705, verde); lotul acesta pleacă acum. PR-ul vechi al ramurii (`#87`) era închis de la
  unirea din 29.11: linia deschide unul nou. **La owner, cu recomandarea liniei aplicată:** la un colț ascuțit, creasta
  pernei scalate merge până în colț, ca o muchie de acoperiș (alternativa: capetele rotunjite); proba pe mașină a
  pernei, întâi în aer, după e-5 și e-6 (când se poate alege din interfață).
- 30.11.2026, înainte de prânz (a o sută douăsprezecea unire din cloud): **semnul din bara lui Easy 3Draw e cărămida
  (3.Cr), unit în `main`** (sesiunea principală, ramura `unire-3011n`, din `f7014031`). Linia atelierului, ramura
  `wip/3.Xh-biblioteca-ui`, `61cb5dc8`, PR-ul `AndreiBesliu/cvs2#108` (ADR 0231, alegerea 2a a owner-ului, aplicată acum
  și barei de sus a planificatorului; la „continua” al owner-ului din 30.11, spus în sesiunea liniei și raportat de ea),
  unită în `5e3ba6a0`: în bara de sus a lui Easy 3Draw, semnul e cărămida din pictograma extensiei (cea din bibliotecă,
  din meniu și de pe filă), în locul șinei de lemn din v18; rămâne ascuns cititorului de ecran și, pe telefon, ascuns de
  bară, ca înainte. **Easy 3Draw 18.55.0** (următoarea, 18.56.0), cu rândul de „ce e nou”. Proba, scrisă întâi și văzută
  căzând pe șină (`test/unit/trenulet.semn.test.ts`: aceleași forme, culori și viewBox ca pictograma; semnul pătrat,
  între 20 și 32 px); otrăvurile 10 / 10. Doar pachetul extensiei, probele și documentele; aplicația, documentul și
  serverul, neatinse. `main` era strămoșul ramurii, deci **arborele unirii e chiar al lui `61cb5dc8`**, care diferă de
  `4a1dbb15` doar prin fișiere `.md`: completul 46379966799 pe `4a1dbb15`, verde (unit 11 716 / 0, 12 sărite pe Linux;
  e2e 1 194 / 1 194; funcțiile pe emulatoare 146 / 146; paginile 64 / 64); rapidul, verde pe `4a1dbb15` și pe
  `61cb5dc8`. Mărimea aplicației, neschimbată: pornirea 114,1 kB (cu ușa și cu Atelierul 120,7 / 125), totalul 1 039,1 /
  1 200 kB. **Publicarea:** pe test e `92a58bdc` din 30.11, 09:33 (tot ce era în `main`; proba de fum, bună); felia
  aceasta pleacă acum. **La owner:** dacă semnul rămâne cu fondul gri-albăstrui al pictogramei (întrebarea din 3.Xh,
  care cuprinde acum și bara). Lista rămasă a liniei atelierului e goală; o felie nouă pornește la cuvântul owner-ului.
- 30.11.2026, înainte de prânz: **documentul v39, dat liniei frezelor** (sesiunea principală, la cererea liniei;
  cuvântul owner-ului pentru felie, „continua”, spus în sesiunea liniei, raportat de ea). Pentru 16.B↑e-4 (Raised Round,
  ADR 0306 §4): câmpul nou `perna` pe operația `tesire` (`sens`: ridicat sau adâncit; `inaltime`: pe lățimea locală sau
  pe distanță; `margine`), cu migrarea v38 → v39 doar pe număr și cu un v38 care are deja `perna` refuzat ca ciocnire.
  Nicio altă linie nu ceruse numărul: 20.1↑c-7 nu cere schemă, iar 19.1↑j și k nu sunt pornite. **Următorul număr liber
  e v40**, cerut sesiunii principale. Lucrarea pură a feliei (16.B↑e-1 perna ridicată, e-2 freza dreaptă pe bandă, e-3
  înălțimea scalată pe lățimea locală) e pe ramura liniei (`wip/16.B-etapa16`, `65defc59`), cu porțile în lucru; intră
  în `main` la raport, cu rapidul și completul verzi. **O corectură:** linia „3D din modele” nu lucrează la 20.1↑c-7
  („Importă” pentru un model, desenul pe planșă, secțiunea Modelul), cum scria registrul unirilor 110 și 111: își
  așteaptă cuvântul owner-ului, în sesiunea ei. **Tot atunci:** linia atelierului are 3.Cr pe ramură (`4a1dbb15`),
  neraportată încă.
- 30.11.2026, dimineața (a o sută unsprezecea unire din cloud): **Proiectele: textele fișierului `.cvs2` numesc și
  modelele 3D (15.C↑d-2), unite în `main`** (sesiunea principală, ramura `unire-3011m`, din `2819df8a`). Linia
  Proiectelor, lucrată de sesiunea principală, ramura `wip/15.C-proiecte-d2`, `bb5cad29`, PR-ul `AndreiBesliu/cvs2#107`
  (urmarea unirii a o sută zecea: din 20.1↑c-6, bifa „Fără imagini și reliefuri” lăsa afară și rețelele modelelor 3D,
  fără s-o spună), unită în `8382a9f8`: în fereastra „Proiectele”, bifa e acum **„Fără imagini, reliefuri și modele
  3D”**, iar mărimea întreagă, nota bifei, mesajele unui fișier adus fără ele sau cu resurse lipsă și refuzul unui
  fișier stricat numesc și modelele 3D, în română și în engleză; manualul, la fel („Salvează ca fișier…”, „Deschide un
  fișier…”, „Duplică”). Doar texte: fișierul, documentul (v38) și serverul, neschimbate. Proba, scrisă întâi:
  `proiecte.fisier.spec.ts` cere eticheta bifei și mărimea cu numele nou (roșie pe textele vechi); 61 / 61 pe fișierele
  Proiectelor și ale manualului; otrăvurile 3 / 3. Porțile, în CI, pe `bb5cad29` (completul 46356249715, verde): unit 11
  713 / 0 (12 sărite, pe Linux), e2e 1 194 / 1 194, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; rapidul, verde.
  `main` nu se mișcase, deci **arborele unirii e chiar al lui `bb5cad29`**. Pornirea 114,1 kB (cu ușa și cu Atelierul
  120,7 / 125), totalul 1 039,1 / 1 200 kB (textele stau în mesajele modulului, date la cerere). **Publicarea:**
  completul lui `2819df8a` de pe `main` (46356281021) a ieșit verde și publicarea lui pe test a pornit; vârful de acum
  pleacă după el, cu bucla lui. **Regula, de acum:** o resursă nouă în fișierul `.cvs2` își cere locul și în textele
  ferestrei „Proiectele” și în manual, nu doar în format. Linia „3D din modele”, anunțată: eticheta e în `main` înaintea
  lui 20.1↑c-7. **La owner:** lista, neschimbată.
- 30.11.2026, dimineața (a o sută zecea unire din cloud): **„3D din modele”: documentul v38, cu forma `model`
  (20.1↑c-5), și rețeaua modelului în fișierul `.cvs2` (20.1↑c-6), unite în `main`** (sesiunea principală, ramura
  `unire-3011l`, din `56f1c8e0`). Linia „3D din modele”, ramura `wip/20.1-modele3d`, `bb9ac4e1`, PR-ul
  `AndreiBesliu/cvs2#89` (ADR 0350, acceptat de owner pe 29.11 cu „Da, 1a–8a”; felia, pornită de el în sesiunea liniei,
  „continua cu 20.1↑c”, raportat de linie), unite în `891051ce`. **c-5:** elementul de forma `model` (amprenta rețelei,
  fișierul, triunghiurile, cutia, așezarea, celula, mărimea rețelei așezate); **documentul trece pe v38** (migrarea v37
  → v38 doar pe număr; un v37 cu forma `model` e refuzat), cu oracolul documentului (6 cazuri valide și 27 de refuzuri
  pe hârtie) și corpusul de aur la zi; nicio operație nu referă încă un model; unde codul sărea relieful ca „fără
  contur” (tăierea, ușile vectorilor, plăcuțele, cotele, CAM-ul 2D, transformările), sare acum și modelul; otrăvurile 13
  / 13. **c-6:** rețeaua modelului intră în fișierul proiectului (`resurse/modele/<amprenta>.cvm`), strânsă la „Salvează
  ca fișier…” și pusă la loc la „Deschide un fișier…”, cu corpusul și oracolul Python; otrăvurile 3 / 3. **Fără
  interfață încă:** „Importă” pentru un model, desenul lui pe planșă și secțiunea Modelul vin în 20.1↑c-7, deci niciun
  document de azi nu poate purta un model. **Programele de azi, octet cu octet** (corpusul CAM, aurul plăcilor 1, 2, 4,
  11, 18, al litofaniei și al atelierelor; în `contur.ts` și `job.ts`, doar un refuz în plus pentru forma `model`).
  Nimic pe server. `main` nu se mișcase, deci **arborele unirii e chiar al lui `bb9ac4e1`**. Porțile: completul
  46345369889, verde pe `b4ecc22d` (unit 11 713 / 0, 12 sărite pe Linux; e2e 1 194 / 1 194; funcțiile pe emulatoare 146
  / 146; paginile 64 / 64); rapidul, verde pe `bb9ac4e1`; între ele, doar ce adusese `main` (proba 28.8↑w, lista ei și
  traducerile, cu completul lor, 46339099027). Pornirea 114,1 kB (cu ușa și cu Atelierul 120,7 / 125: **mai sunt 4,3
  kB**), totalul 1 038,9 / 1 200 kB. **Numerele schemei, de acum:** documentul e v38; **un câmp nou ia v39**, cerut
  sesiunii principale. **Urmarea pe linia Proiectelor** (a sesiunii principale): bifa „Fără imagini și reliefuri” lasă
  afară și modelele, deci își schimbă eticheta înaintea lui 20.1↑c-7. **Pe test** e `61fb58ca` din 30.11, 05:31
  (Relieful 2; proba de fum, bună); lotul acesta pleacă acum. **La owner:** lista, neschimbată.
- 30.11.2026, dimineața (a o sută noua unire din cloud): **proba barei din `export.formate.spec.ts` așteaptă bara
  întreagă (28.8↑w), unită în `main`** (sesiunea principală, ramura `unire-3011k`, din `61fb58ca`). Linia exportului,
  ramura `wip/28.8-export`, `9546b1a2`, PR-ul `AndreiBesliu/cvs2#106` (doar proba; sora reparației 3.Bd, găsită de linie
  la cererea sesiunii principale, după incidentul din noaptea aceasta), unită în `9b1a95b2`: primul test al formatelor
  măsura bara de sus după ce aștepta doar butonul „Exportă”, al carcasei; măsurată înaintea uneltelor editării, bara e
  mai îngustă, deci proba putea trece fără să fi măsurat bara întreagă (nu cădea: trecea în gol). Acum forțează ordinea
  rea (modulul editării, întârziat cu 600 ms), așteaptă uneltele și cere că bara măsurată le are. Probele: 12 / 12;
  controlul, fără așteptare, cade de 3 ori din 3; otrăvurile 2 / 2 (prima variantă a uneia nu schimba nimic: mutată pe
  regula mai specifică). Aplicația, documentul (v37) și serverul, neatinse. `main` nu se mișcase, deci **arborele unirii
  e chiar al lui `9546b1a2`** și a intrat pe porțile lui: completul 46339099027, verde (unit 11 699 / 0, 12 sărite pe
  Linux; e2e 1 194 / 1 194; funcțiile pe emulatoare 146 / 146; paginile 64 / 64); rapidele, verzi. **Tot atunci:**
  completul de pe `main` al lui `61fb58ca` (46340095051) a ieșit verde, iar publicarea lui pe test a pornit; completul
  reparației 3.Bd (46333226836) a ieșit și el verde. **De la linii:** „3D din modele” are 20.1↑c-5 (documentul v38,
  forma `model`) pe ramură, cu rapidul verde, fără complet și fără otrăvuri rulate încă: intră la raportul de unire.
  **La owner:** lista, neschimbată.
- 30.11.2026, dimineața (a o sută opta unire din cloud): **Relieful 2: rețeta stratului în document (19.1↑c, documentul
  v37), Zero și Zero Rest (19.1↑d), relieful din text (19.1↑e), operațiile pe strat (19.1↑f), netezirea și offsetul
  (19.1↑g), pantele pereților și estomparea (19.1↑h) și analiza reliefului (19.1↑i), unite în `main`** (sesiunea
  principală, ramura `unire-3011h`, refăcută peste reparația 3.Bd). Linia reliefului, ramura `wip/19.1-relief2`,
  `f7042855`, PR-ul `AndreiBesliu/cvs2#91` (ADR 0325, acceptat de owner pe 29.11 cu 1a–6a; feliile, pornite de el în
  sesiunea liniei: „pornește 19.1↑c” … „pornește 19.1↑h” și, pentru analiză, „ok”, raportate de linie), unite în
  `a30bf118`. **19.1↑c:** un strat făcut dintr-o formă își ține rețeta în document (contururile în sistemul grilei,
  profilul și valorile, chiar ce intră în workerul reliefului); unde dalele lipsesc din browser, stratul se reface din
  rețetă; ✎ din lista straturilor o redeschide, iar „Refă stratul” pune harta și rețeta nouă într-un pas de anulare;
  **documentul trece pe v37** (migrarea v36 → v37 doar pe număr; un v36 cu `reteta` pe un strat e o ciocnire), cu
  oracolul documentului și corpusul de aur la zi; otrăvurile 18 / 18 și 9 / 9. **19.1↑d:** pe un strat, regiunea
  vectorilor aleși (Zero) sau restul (Zero Rest) se golește ori se pune la 0; otrăvurile 13 / 13. **19.1↑e:** cu un text
  printre vectorii aleși, „Relief din text”: literele fac un strat rotunjit, cu raza din grosimea literei; butonul și în
  unealta Text; otrăvurile 21 / 21. **19.1↑f:** „Operațiile pe strat”: scalarea înălțimii, negativul, limita și planul
  înclinat (prin unghi și direcție sau prin trei puncte); otrăvurile 21 / 21. **19.1↑g:** netezirea gaussiană (păstrează
  volumul) și îngroșarea sau subțierea cu o sferă; otrăvurile 25 / 25. **19.1↑h:** pantele pereților (pereții se întind
  în afară, la un unghi cel mult cât cel cerut) și estomparea (un strat-mască liniar, radial sau între două contururi);
  otrăvurile 31 / 31. **19.1↑i:** în panoul unui relief, „Analiza”: pe planșă și în vederea 3D, culorile înălțimii sau
  pantele, cu pragul după freza finisării, și numerele (panta cea mai mare, aria plină, aria peste prag); otrăvurile 41
  / 42 (una, practic echivalentă). Fiecare operație are proba ei pe hârtie și, unde taie, pe oracolul 3D (suprafața
  tăiată față de model). **Nu mișcă mașina altfel decât până acum:** programele reliefurilor neschimbate ies octet cu
  octet. Nimic pe server. **Numerele schemei, de acum:** documentul e v37; **v38 e al liniei „3D din modele”** (forma
  `model`); **un câmp nou pe altă linie ia v39**, cerut sesiunii principale. Porțile: Porțile liniei, verzi pe
  `f7042855`: rapidul și completul 46324936132 (e2e 1 193 / 1 193, funcțiile pe emulatoare 146 / 146, paginile 64 / 64);
  suita unitară, local, 11 686 / 0. Completul unirii, pe `9d450cfb` (46329745544, verde): unit 11 699 / 0 (12 sărite, pe
  Linux), e2e 1 194 / 1 194, funcțiile pe emulatoare 146 / 146, paginile 64 / 64. Refăcută peste reparația 3.Bd, unirea
  are codul arborelui probat plus proba reparată, lista ei de otrăvuri și traducerile roadmap-ului (`git diff`, în afara
  fișierelor `.md`: `test/e2e/import.spec.ts`, `test/otravuri/3.Bd.py`, `docs/traduceri/roadmap.en.json`); odată cu ea
  intră și nota liniei atelierului (`34fa7dd7`, un fișier de documentație). Pe test e `7175efe4` din 30.11, 03:52
  (unirile 103–106; proba de fum, bună); completul lui de pe `main` (46330464932) a ieșit verde. Pornirea 113,9 kB (cu
  ușa și cu Atelierul 120,2 / 125), **totalul 1 038,3 / 1 200 kB**, `/admin` 139,6 / 200. **Nedovedit fără mașină:**
  suprafețele tăiate din straturile noi, pe lemn (placa 18 rămâne proba reliefului). **La owner:** de încercat, pe un
  relief, „Strat din formă” cu ✎, „Relief din text”, operațiile pe strat și „Analiza”; restul listei, neschimbat.
- 30.11.2026, spre dimineață (incident pe `main`; a o sută șaptea unire din cloud): **completul de pe `main` a ieșit
  roșu la o probă a barei de sus; reparația (3.Bd, doar proba), unită în `main`** (sesiunea principală, ramura
  `wip/3.Bd-proba-sfat`, `fdf0dc1b`, unită în `188c3953`). **Ce a căzut:** completul lui `3969b5ac` (46325662488), la o
  probă din 1 178, `import.spec.ts`, „fișierele stau împreună în bara de sus… sfatul peste extensie”: după hover pe
  „Importă”, bara a rămas la `z-index` 1, nu 3; unitarele, 11 583 / 0. **Același cod trecuse verde** în completul
  treptei c a stivei (46317534688) și în cele ale liniilor, deci nu e o regresie a aplicației; din `3969b5ac` nu s-a
  publicat nimic. **Cauza, la rădăcină, dovedită local:** din 28.8↑v, proba așteaptă butonul „Exportă”, care e al
  carcasei și se vede înaintea modulului editării (înainte aștepta butonul vectorilor, pus de editare). Când editarea
  își pune uneltele în bară după hover, „Importă” se mută la dreapta (de la x = 592 la 828 px), cursorul rămâne pe
  unealta Text, care n-are sfat, iar bara coboară la loc; pe un runner lent, fereastra aceasta de câteva milisecunde s-a
  nimerit. **Reparația:** proba forțează ordinea rea (modulul editării, întârziat anume cu 600 ms), așteaptă bara
  întreagă (butonul Lipire) înainte s-o măsoare și cere că bara măsurată chiar are uneltele (înainte, „bara încape la
  1280 px” putea măsura bara fără unelte). Probele: 12 / 12 cu modulul întârziat; controlul, fără așteptare, cade la
  paza nouă; otrăvurile 3 / 3. Aplicația, documentul și serverul, neatinse. Porțile: rapidul ramurii, verde pe
  `fdf0dc1b` (46333517149); fișierul `import.spec.ts` întreg, 23 / 23 local; completul ramurii (46333226836) încă rula
  la unire: reparația atinge o singură probă, deci n-a mai așteptat după el. Publicarea: pe test e tot `382d1e2c`;
  completul lui `7175efe4` de pe `main` (46330464932) rula la unire, cu proba nereparată; vârful cu reparația pleacă pe
  test cu bucla lui. **Regula, de acum:** o probă care măsoară bara de sus sau dă hover pe un buton al ei așteaptă întâi
  modulul editării (`.insula.bara [data-editare="lipire"]`); un buton al carcasei („Importă”, „Exportă”) nu e semn că
  bara e gata. Linia exportului, anunțată. **La owner:** nimic de hotărât; propunerea completului în joburi paralele
  (3.Bc) rămâne la cuvântul lui.
- 30.11.2026, noaptea (a o sută șasea unire din cloud): **știfturile LEGO pe forma trimisă din cvs2 (3.Cq), unite în
  `main`** (sesiunea principală, ramura `unire-3011d`, peste stiva unirilor 103–105). Linia atelierului, ramura
  `wip/3.Xh-biblioteca-ui`, `c8427549`, PR-ul `AndreiBesliu/cvs2#103` (ADR 0288, propus de linie, mers cu recomandările;
  la același „ok, continua cu felia urmatoare din nota liniei” al owner-ului, repetat după 3.Cp, raportat de linie),
  unită în `93f18ad4`: în atelierul Easy 3Draw, la „Din cvs2”, „Știfturi: Pe grilă” pune știfturi LEGO pe fața de sus a
  formei trimise din desen, din 8 în 8 mm, doar unde încap întregi, cu 0,8 mm de material în jur (și față de găuri);
  grila e centrată pe formă sau, la alegere, ca în foaia cvs2; editorul spune câte încap, iar când nu încape niciunul,
  cât loc cere un știft. Implicit „Fără”: forma de azi, cu aceleași triunghiuri. **Easy 3Draw 18.54.0** (următoarea,
  18.55.0); otrăvurile 30 / 30 (patru scăpate la prima rulare, prinse după probele noi). Doar pachetul extensiei,
  probele și documentele; aplicația, documentul (v36) și serverul, neatinse. Porțile liniei, verzi (completul
  46312698210 pe `18b0eeb0`, același cod; rapidul pe `c8427549`); completul unirii, pe `8980d4b8` (46320869175, verde):
  unit 11 596 / 0 (12 sărite, pe Linux), e2e 1 184 / 1 184, funcțiile pe emulatoare 146 / 146, paginile 64 / 64. Singura
  ciocnire, rândul atelierului din indexul liniilor. Mărimea aplicației, neschimbată de felie: pornirea 113,8 kB (cu ușa
  și cu Atelierul 119,9 / 125), totalul 1 021,3 / 1 200 kB. **Alegerile din ADR 0288, cu recomandarea aplicată, la
  owner:** grila centrată implicit, cea a foii la alegere; 0,8 mm de material în jurul unui știft; implicit „Fără”.
  **Nedovedit fără tipărire:** cât de bine țin știfturile pe o formă subțire (3,2 mm) și dacă o cărămidă LEGO intră pe
  ele cu jocul din calibrare. **De urmărit:** `extensii.stari.spec.ts:349` a mai căzut o dată la linie, local, sub
  încărcare; în CI a trecut.
- 30.11.2026, noaptea (a o sută treia, a o sută patra și a o sută cincea unire din cloud): **rândul teșirii în fereastra
  exportului (16.B↑d-4), exportul: probele după atribute, fișa de lucru tipărită și două butoane, „Importă” și „Exportă”
  (28.8↑t, u, v), și Proiectele: proiectul legat de un fișier (15.C↑d), unite în `main`**, într-o stivă (sesiunea
  principală, ramurile `unire-3011a` ⊂ `unire-3011b` ⊂ `unire-3011c`, din `382d1e2c`). **16.B↑d-4** (linia frezelor,
  `99aad221`, PR-ul `AndreiBesliu/cvs2#87`; ADR 0306 §3), unită în `6b92f3de`: teșirea are rând în fereastra exportului:
  cartonașul „teșire” în „Tăietura”, grupurile „Peretele” (felul, unghiul sau raza, pasul lateral) și „Fundul plat”, cu
  secțiunea desenată; Exportă scrie peretele, pasul lateral și fundul plat (fără nicio schimbare, aceeași operație,
  octet cu octet), iar un perete greșit îl oprește, cu motivul în grupul lui; otrăvurile 34 / 34; lucrarea, documentul
  (v36) și serverul, neschimbate. **28.8↑t, u, v** (linia exportului, `900cee46`, PR-ul `AndreiBesliu/cvs2#93`; ADR 0293
  și ADR 0294, cu recomandările aplicate, la „ok, porneste 1 si 2” și la „vreau sa unim exporturile astea cu g-code.
  adica, vreau defpat 2 butoate Import/Export. atat!” ale owner-ului, spuse în sesiunea liniei și raportate de ea),
  unite în `1ed6d8e4`: **t**, probele ferestrei caută o fișă după cheia operației și părțile ei după atribute, nu după
  loc și clase (otrăvurile 11 / 11); **u**, „Tipărește fișa de lucru”, în Rezultat › Fișierele: o pagină de lipit lângă
  mașină, cu foaia și desenul ei, originea, fișierul cu începutul amprentei, frezele în ordinea montării și operațiile
  în ordinea tăierii, cu timpul fiecăreia (otrăvurile 14 / 14); **v**, în bara de sus rămân două butoane, „Importă” și
  „Exportă”; „Exportă” deschide fereastra exportului, cu formatul pe rândul titlului (G-code, DXF, SVG, PDF, EPS), iar
  vectorii se exportă de acolo, cu aceiași octeți ca panoul de până acum; butonul „Exportă vectori” a plecat (otrăvurile
  15 / 15). Programul, octet cu octet. **15.C↑d** (linia Proiectelor, a sesiunii principale, ramura
  `wip/15.C-proiecte-d`, PR-ul `AndreiBesliu/cvs2#104`; ADR 0370 §4, răspunsul 2a al owner-ului), unită în `3e05d33c`:
  în Chrome și Edge, „Salvează ca fișier…” și „Deschide un fișier…” trec prin ferestrele de fișiere ale browserului, iar
  proiectul rămâne legat de fișierul `.cvs2` ales; **Ctrl+S** („Salvează în fișier”, din orice fereastră, dintr-un câmp
  și din paletă) îl scrie din nou acolo, iar bara de jos spune „Salvat în „…””; pe un proiect nelegat, Ctrl+S deschide
  „Proiectele” cu panoul salvării; un fișier schimbat pe disc de la ultima noastră scriere nu se acoperă pe tăcute
  (fereastra întreabă), iar unul șters se scrie din nou; cartonașul spune fișierul și dacă e la zi, cu „Dezleagă”; în
  Firefox și Safari, totul rămâne ca în 15.C↑b. Probele: unitare 5, în browser 23, cu fișiere adevărate (OPFS) în locul
  ferestrelor native; otrăvurile 15 / 15 și 53 / 53. Toate, din prima; controlul pe codul curat, 23 / 23. Documentul
  rămâne v36; nimic pe server. **Ciocnirile dintre linii, rezolvate mecanic de sesiunea principală și spuse liniilor:**
  `export.cartonase.spec.ts` (selectorii după atribute ai exportului, cu numărul frezelor: 9 cartonașe, cu teșirea) și
  `manual.test.ts` (122 de uși: `export.program` în locul butonului vectorilor, plus `vedere.salveaza-fisier`);
  catalogul controalelor, scris din nou. Porțile, în CI: completul vârfului stivei, pe `3e05d33c` (46317534688, verde):
  unit 11 583 / 0 (12 sărite, pe Linux), e2e 1 183 / 1 183, funcțiile pe emulatoare 146 / 146, paginile 64 / 64.
  Completele liniilor, verzi: al frezelor pe `99aad221` (46315901513: unit 11 584 / 0, e2e 1 154 / 1 154), al exportului
  pe `900cee46` (46315865683: unit 11 570 / 0, e2e 1 159 / 1 159), al lui 15.C↑d pe `46ea76c2` (46316025812: unit 11 569
  / 0, e2e 1 176 / 1 176); completul treptei b (46317532336) încă rula la unire, iar treapta c o cuprinde. Peste treapta
  probată au intrat doar documente și traducerile roadmap-ului (`git diff` arată, în afara fișierelor `.md`, doar
  `docs/traduceri/roadmap.en.json`, verificat local). Completul de confirmare al arborelui frezelor intrat la unirile
  101–102 (46312184149) a ieșit și el verde (unit 11 564 / 0, e2e 1 153 / 1 153), iar `bad9e41e` și `382d1e2c` sunt pe
  test din 30.11, 01:05 și 01:12, cu probele de fum bune. Pornirea 113,8 kB (cu ușa și cu Atelierul 119,9 / 125),
  **totalul 1 021,3 / 1 200 kB**, `/admin` 139,6 / 200. **Alegerile făcute de sesiunea principală la 15.C↑d, la owner:**
  legătura se face singură la „Salvează ca fișier…” și la „Deschide un fișier…” (nu printr-un buton separat); Ctrl+S
  scrie cu bifa „Fără imagini și reliefuri” de la ultima salvare; fișierul schimbat pe disc se judecă după clipa
  modificării și mărime; copia unui proiect și o versiune veche deschisă alături nu sunt legate. **Ce n-a intrat**, la
  cuvântul lui: același fișier deschis a doua oară (azi vine ca proiect nou), un `.cvs2` lăsat pe planșă legat și el,
  semnul „nesalvat în fișier” în titlul filei, salvarea singură în fișier. **Tot atunci, ADR 0371 propus** (proiectele
  în cont și fluxul telefonului, felia 15.C↑e), în `main` ca document: copia în cont la cerere, cu versiuni, fără
  sincronizare; pe telefon, „Proiectele mele” și „Trimite la mașină”; **șapte întrebări la owner** (fișa etapei 3, „Ce
  îi trebuie owner-ului”); nicio felie nu pornește fără răspunsuri. **La owner:** de încercat, în Chrome sau Edge,
  „Salvează ca fișier…”, apoi Ctrl+S după o schimbare; de încercat „Exportă” cu un format de vectori și „Tipărește fișa
  de lucru”; răspunsurile la ADR 0371; propunerea completului în joburi paralele (3.Bc, ramura
  `wip/3.Bc-complet-paralel`): rularea de probă 46316740898, verde, a ținut 33 de minute de la pornire la capăt, față de
  65–80 într-un singur job, cu aceleași probe (unit 11 564, e2e 1 153, emulatoarele 146 și 64); intră în `main` doar la
  cuvântul lui; proba pe mașină a canelurii, a încrucișărilor și a teșirii, întâi în aer.
- 30.11.2026, noaptea (a o sută una și a o sută doua unire din cloud): **frezele: canelura cu capetele în rampă (16.B↑b,
  documentul v34), încrucișările împletite (16.B↑c și c-2, v35) și teșirea cu profil (16.B↑d-1…d-3, v36), unite în
  `main`** (sesiunea principală, ramura `unire-2911s3`, peste registrul unirilor 98–100). Linia frezelor, ramura
  `wip/16.B-etapa16`, PR-ul `AndreiBesliu/cvs2#87` (ADR 0306, acceptat de owner pe 29.11 cu 1a–6a; feliile, pornite de
  el în sesiunea liniei: „continua cu 16.B↑b”, „continua cu 16.B↑c”, „continua cu 16.B↑c-2”, „continua cu 16.B↑d”,
  raportate de linie). **16.B↑b** (`9dd9abe0`), unită în `a00845c8`: pe un profil pe linie, pe o cale deschisă, câmpul
  `canelura` (capetele: drepte, la început, la sfârșit, amândouă sau „fus”; lungimea rampei; forma liniară sau lină)
  face adâncimea să crească în lungul căii; fiecare trecere pornește în aer, pe fundul celei dinainte, și nu taie mai
  mult decât pasul; în fereastra exportului, grupul „Capetele canelurii”; otrăvurile 35 / 35. **16.B↑c, c-2 și
  16.B↑d-1…d-3** (`392d4455`), unite în `30775b9a`: **încrucișările împletite**: unde două căi ale aceluiași profil pe
  linie se taie, calea de dedesubt se oprește înaintea celei de deasupra și iese în rampă, alternând singură de-a lungul
  fiecărei căi; în fereastra exportului, grupul „Încrucișările” (jocul, rampa, forma) și „Inversează pe desen…”, un mod
  al pânzei în care un clic întoarce o încrucișare; oracolul independent al încrucișărilor
  (`test/oracles/incrucisari.ts`, scris de o sesiune nouă doar din ADR, cu acordul owner-ului dat în sesiunea liniei:
  „Da, pornește agentul (Recommended)”; ~35 de minute, ~645 de mii de tokeni; 31 / 31 cazuri pe hârtie, după două
  reparații găsite de el); otrăvurile 47 / 47 și 18 / 18. **Teșirea cu profil**: operația nouă `tip: 'tesire'`, doar pe
  contururi închise, cu peretele în V, rotunjit, scobit sau din linii, tăiat în inele dinăuntru în afară, în treceri cel
  mult cât pasul, cu fundul plat la alegere; rolul „teșire” în Tăierea, cu peretele în panou; rândul ei din fereastra
  exportului vine în 16.B↑d-4; otrăvurile 52 / 52 și 26 / 26. **Documentul trece pe v36** (v33 → v34 → v35 → v36,
  fiecare migrare doar pe număr; un document care are deja câmpul versiunii următoare e o ciocnire), cu oracolul
  documentului și corpusul de aur la zi. **Toate trei mișcă mașina**: probele pe hârtie și pe oracolul simulării, întâi;
  fără câmpurile noi, programul de azi, octet cu octet. Nimic pe server. Porțile: completele liniei, verzi pe `9dd9abe0`
  (46285775292) și pe `392d4455` (46302131869); completul unirii, pe `57c8cc79` (46309022772, verde): unit 11 564 / 0
  (12 sărite, pe Linux), e2e 1 153 / 1 153, funcțiile pe emulatoare 146 / 146, paginile 64 / 64. Refăcute peste
  `main`-ul de acum, au codul lui `57c8cc79` plus 3.Bb, deja în `main` (doar configurarea probelor:
  `playwright.config.ts`, scriptul `e2e` din `package.json`); rapidul arborelui care a intrat (`unire-2911s3`), verde;
  completul aceluiași cod (`unire-2911s2`, 46312184149) încă rula la unire. Pornirea 113,4 kB (cu ușa și cu Atelierul
  119,5 / 125), **totalul 1 013,7 / 1 200 kB**, `/admin` 139,6 / 200. **Numerele schemei, de acum:** v37 e al reliefului
  (19.1↑c, `reteta`), v38 al liniei „3D din modele” (forma `model`); **un câmp nou pe altă linie ia v39**, cerut
  sesiunii principale. **Nedovedit fără mașină:** cele trei, pe lemn (rampele canelurii, golul lăsat la o încrucișare,
  peretele teșirii față de secțiunea cerută); fișa plăcii etapei 16 e felia 16.B↑f. **La owner:** proba pe mașină a
  celor trei, întâi în aer; restul listei, neschimbat.
- 29.11.2026, noaptea (a suta unire din cloud): **Proiectele: versiunile proiectului deschis (15.C↑c), unite în `main`**
  (sesiunea principală, ramura `unire-2911y`, refăcută pe `unire-2911s2`, peste 3.Cp). Linia Proiectelor, lucrată de
  sesiunea principală, ramura `wip/15.C-proiecte-c`, `25e2b691`, PR-ul `AndreiBesliu/cvs2#102` (ADR 0370 §5), unită în
  `aec64ab5`: pe proiectul deschis în filă, butonul **Versiunile** arată versiunile păstrate (ultimele 20), cea mai nouă
  sus, cu „cea de acum”: numărul, clipa scrierii și acțiunea care a scris-o, în limba de acum; **Deschide ca proiect
  nou** aduce o versiune veche alături, ca „<nume> (versiunea N)”, prin ușa proiectului salvat, fără să atingă
  proiectul. Nota fiecărei versiuni stă în lista proiectelor și se ține cât versiunile; acțiunea e cea în timpul căreia
  s-a scris documentul (`actiuneInCurs`, din registru), nu ultima rulată. O versiune scrisă înaintea feliei se vede doar
  cu numărul ei. Otrăvurile 41 / 41 (una, prinsă după proba întărită). Documentul rămâne v33; nimic pe server. Porțile,
  în CI, pe `1053490e` (completul 46303541899, verde, cu 15.C↑b și 3.Cp în el): unit 11 378 / 0 (12 sărite, pe Linux),
  e2e 1 147 / 1 147, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; rapidul, verde. Refăcută peste `main`-ul
  reparat (`e14517a0`), are exact codul lui `1053490e` plus reparațiile incidentului, deja în `main` (3.Ba, 3.Bb, limita
  completului: doar probe și CI). Pornirea 113,1 kB (cu ușa și cu Atelierul 119,0 / 125: mai sunt 6,0 kB), totalul 997,7
  / 1 200 kB, `/admin` 139,6 / 200. **Publicarea:** pe test e tot `fce097da`; rapidul lui `e14517a0` a fost oprit de
  împingerea aceasta (rapidul ține o singură rulare pe ramură), deci tot ce e în `main` de la cotele 10.4↑j încoace
  pleacă într-o singură publicare, cu serverul întâi, după completul de pe `main`. **Alegerile făcute de sesiunea
  principală, la owner:** versiunile sunt ale proiectului deschis în filă (pentru altul, îl deschizi întâi); se arată ca
  un panou sub listă, nu ca o filă a ferestrei; proiectul făcut dintr-o versiune se numește „<nume> (versiunea N)”;
  copia unui proiect și proiectul adus dintr-un fișier pornesc fără note. **Urmează pe linie:** 15.C↑d (proiectul legat
  de un fișier: Ctrl+S scrie înapoi, în Chrome și Edge) și 15.C↑e (proiectele în cont: întâi ADR 0371, cu întrebările
  lui). **La owner:** de încercat „Versiunile” pe un proiect în care a lucrat după publicare (versiunile de dinainte
  n-au dată și acțiune).
- 29.11.2026, noaptea (a nouăzeci și noua unire din cloud): **placa de întindere a șenilei (3.Cp), unită în `main`**
  (sesiunea principală, ramura `unire-2911x`, refăcută pe `unire-2911s2`, peste fișierul `.cvs2`). Linia atelierului,
  ramura `wip/3.Xh-biblioteca-ui`, `3fbb0552`, PR-ul `AndreiBesliu/cvs2#88` (ADR 0287, propus de linie, mers cu
  recomandările; la același „ok, continua cu felia urmatoare din nota liniei” al owner-ului, repetat după 3.Co, raportat
  de linie), unită în `bf9cc268`: în editorul șenilei, „Piesa: Placa de întindere”, o grindă groasă scurtă cu două găuri
  de știft pe grilă și gaura axului mutată exact cât lipsește grilei ca șenila să stea întinsă (0–7,05 mm), cu
  „Strângerea (mm)” (−1 … +1); lângă „Fă șenila”, „Întinderea: Cu plăcile” pune încă două plăci (implicit, Fără). Zala,
  lanțul și pinionul ies neschimbate. **Easy 3Draw 18.53.0** (următoarea, 18.54.0); otrăvurile 30 / 30. Doar pachetul
  extensiei, probele și documentele; aplicația, documentul și serverul, neatinse. Porțile liniei, verzi pe `3fbb0552`
  (completul 46293617403: unit 11 285 / 0, e2e 1 098 / 1 098, funcțiile pe emulatoare 142 / 142, paginile 62 / 62);
  unirea, fără nicio ciocnire. Completul ei propriu (46300584747, pe `fa9382be`) a căzut la o probă fără legătură cu
  felia, `degrosare.spec.ts` (41,2 s la limita de 30 s a testului: incidentul probelor sensibile la timp, reparat în
  3.Ba); a intrat pe completul stivei, care o cuprinde (46303541899, pe `1053490e`, verde): unit 11 378 / 0 (12 sărite,
  pe Linux), e2e 1 147 / 1 147, funcțiile pe emulatoare 146 / 146, paginile 64 / 64. Refăcută peste `main`-ul reparat,
  are codul stivei probate plus reparațiile incidentului. Mărimea aplicației, neschimbată de felie. **Alegerile din ADR
  0287, cu recomandarea aplicată, la owner:** placa de întindere (nu placa excentrică sau rola); strângerea ca un câmp;
  „Cu plăcile” la „Fă șenila”, implicit Fără. **Nedovedit fără tipărire:** dacă două plăci țin axul drept sub tragere și
  dacă strângerea 0 e cea bună pentru zalele tipărite. **De urmărit:** `extensii.stari.spec.ts:349` a căzut o dată la
  linie, local, sub încărcare (8 / 8 singură, 24 / 24 sub încărcare, în CI a trecut). Linia are 3.Cq gata local
  (știfturile LEGO pe forma din cvs2, ADR 0288, Easy 3Draw 18.54.0): o împinge și o raportează după ce aduce `main`.
- 29.11.2026, noaptea (a nouăzeci și opta unire din cloud): **Proiectele: fișierul `.cvs2` (15.C↑b-1…b-3), unit în
  `main`** (sesiunea principală, ramura `unire-2911w`, refăcută pe `unire-2911s2`, din `e14517a0`). Linia Proiectelor,
  lucrată de sesiunea principală, ramura `wip/15.C-proiecte-b`, `a22f583c`, PR-ul `AndreiBesliu/cvs2#101` (ADR 0370 §3,
  §4: 1c, „Tot, cu bifă”), unite în `4ac1eca5`: în fereastra „Proiectele”, **Salvează ca fișier…** descarcă
  `<nume>.cvs2` (documentul, chiar octeții ținuți de browser, desenul de pe cartonaș și, sub amprenta lor, imaginile de
  pe foi și reliefurile), cu mărimea în ambele feluri și bifa „Fără imagini și reliefuri”; **Deschide un fișier…** îl
  aduce ca proiect nou, prin ușa proiectului salvat, cu resursele puse în bazele lor, fără să acopere nimic; un `.cvs2`
  lăsat pe planșă deschide fereastra cu o întrebare; se deschid și documentul simplu (`.json`) și cel atașat unei
  raportări (`.json.gz`). Formatul are oracolul lui independent, în Python (`test/oracles-py/cvs2_fisier.py`, pas în
  jobul `oracol-export2d`): recitește fișierele aplicației și scrie el trei, pe care le deschide cititorul aplicației.
  Otrăvurile 30 / 30, 25 / 26 (una, practic echivalentă) și 11 / 11. Documentul rămâne v33; nimic pe server. Completul
  ei propriu (46300210162, pe `e77491c5`) a fost oprit de limita de 90 de minute a job-ului, pe un runner lent, fără
  nicio probă căzută (unit 11 365 / 0, e2e 1 135 / 1 135, funcțiile pe emulatoare 146 / 146; paginile, tăiate): limita e
  acum 120. A intrat pe completul stivei, care o cuprinde (46303541899, pe `1053490e`, verde): unit 11 378 / 0 (12
  sărite, pe Linux), e2e 1 147 / 1 147, funcțiile pe emulatoare 146 / 146, paginile 64 / 64; rapidul, verde. Refăcută
  peste `main`-ul reparat (`e14517a0`), are codul stivei probate plus reparațiile incidentului, deja în `main` (doar
  probe și CI: `git diff 1053490e aec64ab5` arată, în afara fișierelor `.md`, doar ele). Pornirea 113,1 kB (cu ușa și cu
  Atelierul 119,0 / 125), totalul 997,7 / 1 200 kB (cu 3.Cp și 15.C↑c). **De ținut minte, pentru linia „3D din
  modele”:** când forma `model` intră în document (v38), rețeaua modelului își cere locul în fișier (`FelResursa`,
  corpusul, oracolul Python), altfel fișierul unui proiect o pierde pe tăcute. **Alegerile făcute de sesiunea
  principală, la owner:** fișierul poartă doar ultima versiune; fonturile și „Frezele mele” nu intră în el; un fișier
  adus e mereu un proiect nou. **La owner:** de încercat salvarea și deschiderea unui `.cvs2` (și pe alt calculator, cu
  un proiect cu imagine sau relief).
- 29.11.2026, noaptea (incident pe `main`; a nouăzeci și șaptea unire din cloud): **completul de pe `main` a ieșit roșu
  la două probe sensibile la timp; reparațiile (3.Ba, 3.Bb, limita completului), unite în `main`** (sesiunea
  principală, ramura `wip/3.Ba-limita-probe`, `1ed52f23`, unită în `e2794530`; doar probe și CI). **Ce a căzut:**
  completul lui `8e2978ba` (46305760705): `degrosare.spec.ts` (36,7 s la limita de 30 s a testului) și
  `export.viteza.spec.ts:115` (o tastă: 35,3 ms la pragul de 30), din 1 128; unitarele, 11 351 / 0. **Același cod
  trecuse verde cu o oră înainte** (completul stivei, 46299291653), deci nu e o regresie: publicarea n-a plecat, pe test
  rămâne `fce097da`. Înainte, pe ramurile de unire: completul lui 3.Cp (46300584747) căzuse la aceeași
  `degrosare.spec.ts` (41,2 s), iar completul lui 15.C↑b (46300210162) fusese oprit de limita de 90 de minute a
  job-ului, fără nicio probă căzută (runner lent: pasul rapid 45,5 min în loc de 30, e2e 39,5 în loc de 29). **Cauza, la
  rădăcină:** probe sensibile la timp care rulează în paralel cu probe grele (bazinele de workere ale CAM-ului,
  simulării, reliefului, modelelor) pe cele 4 nuclee ale runner-ului. Măsurat: `degrosare.spec.ts` ține ~5 s singură,
  16–20 s cu șase lucrători, 4,8–41 s în șase complete, fără niciun pas agățat (urma locală); o tastă în fereastra
  exportului ține 8 ms singură și până la 20 ms cu 16 lucrători. Urma probelor căzute din CI nu s-a putut descărca
  (gazda artefactelor e oprită de rețeaua mediului). **Reparațiile:** **3.Ba**, limita proprie, cu motivul lângă ea, la
  `degrosare.spec.ts` și `finisare.spec.ts` (90 s; așteptările lor pentru vederea 3D și simulare aveau deja 30 și
  60 s), la `vedere3d.spec.ts:100` și la proba în engleză a galeriilor atelierului (60 s; măsurate la 14–24 s în CI);
  reprodus local: pe limita veche cad la 30 s, pe cea nouă trec. **3.Bb**, probele cu praguri de timp
  (`*.viteza.spec.ts`) au proiectul lor Playwright, `edge-timp`, iar `npm run e2e` le rulează după celelalte, pe un
  singur lucrător; pragurile lor rămân ale liniei exportului. **Limita job-ului complet e 120 de minute** (obișnuit,
  65–72); dacă job-ul obișnuit trece de 90, se împarte în joburi paralele (unitare, browser, emulatoare), nu i se mai
  ridică limita. Aplicația, documentul și serverul, neatinse. **Regulile, de acum:** o probă din browser care trece
  prin vederea 3D și prin simulare, sau care ține în CI peste 15 s, își spune limita (`test.setTimeout`), cu motivul;
  una care trece de 60 s se împarte. O probă cu prag de timp se numește `<ce>.viteza.spec.ts` și se rulează singură
  (`npx playwright test --project=edge-timp --workers=1`). **Stiva de la porți** (Proiectele 15.C↑b și c, 3.Cp, lotul
  frezelor) se reface peste acest `main`; completul ei (`unire-2911z`, 46309022772) are deja 3.Ba și limita de 120.
  **La owner:** împărțirea completului în joburi paralele (ar scurta o poartă de la ~70 la ~35 de minute și ar scoate
  probele grele dintre cele sensibile la timp): o propunere, la cuvântul lui.
- 29.11.2026, noaptea (unirile 92–96 din cloud): **cotele: previzualizarea vie la scalare (10.4↑j), unghiurile în Măsoară
  (10.4↑k) și pragul de zoom hotărât din `/admin` (10.4↑l); bara de sus pe două rânduri (3.Az); „3D din modele”:
  cititorul STL, câmpul conservativ și fereastra „Model 3D” (20.1↑a, b, c-1…4), unite în `main`** (sesiunea principală,
  ramura `unire-2911v`, din `fce097da`). Cotele și bara, lucrate de sesiunea principală la cererile owner-ului din 29.11.
  **10.4↑j** (`wip/10.4-cote-j`, `66875907`, PR-ul `AndreiBesliu/cvs2#97`), unită în `4addaab6`: cât se trage de un
  mâner al uneltei Transformare, formele alese se desenează cum ar ieși, cu cotele foii la măsura de atunci;
  comutatorul stă în Setări › Pânza, pornit implicit (cererea: „cand scalez un vector, vreau sa faca preview activ,
  inclusiv cu cotele setate. asta ca un toggle in settings, care este default 'on'”); otrăvurile 17 / 17. **10.4↑k**
  (`wip/10.4-cote-k`, `704c46f6`, PR-ul `#99`), unită în `159d24fe`: cu cursorul pe un colț, Măsoară arată unghiul lui;
  două laturi apăsate dau unghiul dintre ele, cu „Păstrează unghiul”; la laturi paralele, distanța (cererea: „si vreau
  sa pot masura si unghiuri si sa fie simplu de facut asta”); otrăvurile 39 / 39. **3.Az** (`wip/3.Az-extensie-randuri`,
  `53adcdbc`, PR-ul `#98`; ADR 0053, completarea din 29.11), unită în `4b3a680d`: peste telefon, bara de sus și extensia
  ei se rup pe rânduri când nu încap, iar la 1280 px extensia încape pe un rând (cererea: „as vrea ca atunci cand meniul
  devine prea lat, sa se lase pe 2 randuri”); otrăvurile 10 / 10. **„3D din modele”** (linia ei, `wip/20.1-modele3d`,
  `6a16d79c`, PR-ul `#89`; ADR 0350, acceptat de owner cu „Da, 1a–8a”, în sesiunea liniei; ADR 0351), unite în
  `2dc8a1c9`: oracolul modelelor, scris întâi (20.1↑a); nucleul (`src/model3d/`: cititorul STL, rețeaua, așezarea,
  câmpul conservativ) și workerul modelului (20.1↑b; otrăvurile 54 / 54); baza `cncvs2-modele`, celula aleasă singură,
  fereastra „Model 3D” și curățarea rețelelor la pornire (20.1↑c-1…4; otrăvurile 24 / 24, apoi una). Un `.stl` din
  „Importă…” se citește, se așază și se vede de sus, umbrit; **„Importă” rămâne oprit până la forma `model` (v36)**.
  **10.4↑l** (`wip/10.4-cote-l`, `67ed0776`, PR-ul `#100`), unită în `f5c74714`: în fila Setări a adminului, secțiunea
  „Aplicația”, cu „Pragul de zoom al cotelor (%)” (1–100, implicit 6) și istoricul lui; îl scrie doar owner-ul, prin
  callable-ul `preferinte` (`setari/aplicatie`), iar editorul îl primește cu setările din cont și îl ține în browser
  (cererea: „imi lasi in admin, posibilitatea sa setez eu valoarea zoom-ului”); otrăvurile 48 / 48. **La publicare,
  serverul pleacă înaintea site-ului** (funcția `preferinte`, regulile Firestore). Documentul rămâne v33.
  **Incidentul de pe drum:** completul primei stive (unirea n, 46292869471) a căzut la un test din 1 119, proba lui
  10.4↑k: clicul pe „Păstrează unghiul”, acoperit de panoul din dreapta. Cauza, la rădăcină: cipul măsurii ajungea sub
  panou (pânza trece pe sub docuri), iar cu fontul lat de pe Linux butonul era acoperit de tot (local trecea la 4 px).
  Reparat pe ramura feliei (`useInZona`, `src/app/inZona.ts`: cipurile plutitoare ale pânzei se țin în zona ei liberă;
  mutat pe amândouă axele, cipul sare deasupra punctului), cu probele cu fontul lat scrise întâi; stiva, refăcută.
  Ciocnirile stivei: documentele, catalogul controalelor (scris din nou), traducerile roadmap-ului și `App.tsx`
  (curățarea rețelelor modelelor, pusă după golirea coșului proiectelor). Porțile, în CI, pe `f5c74714` (completul
  46299291653, verde): unit 11 351 / 0 (12 sărite, pe Linux), e2e 1 128 / 1 128, funcțiile pe emulatoare 146 / 146,
  paginile 64 / 64; rapidul, verde. Pornirea 112,9 kB (cu ușa și cu Atelierul 118,7 / 125), totalul
  992,6 / 1 200 kB, `/admin` 139,6 / 200, contul 30,3 / 32. **`fce097da` (cotele h și i, rigla) e pe test din 29.11, 22:00**
  (`publica.yml` 46303988498; proba de fum, bună); lotul acesta pleacă acum, cu serverul întâi. **Numerele schemei,
  hotărâte la raportul liniei frezelor (22:05):** teșirea (16.B↑d, operația `tip: 'tesire'`; la „continua cu 16.B↑d” al
  owner-ului, raportat de linie) e scrisă și la porți, deci, după regula „felia gata prima ia numărul mai mic”, **v36 e
  al ei**, cum e în ramura liniei (v34, v35 și v36, toate ale frezelor); **v37 rămâne al reliefului** (19.1↑c, cum e scris
  la el); **v38 trece la „3D din modele”** (forma `model`, nescrisă încă); **următorul liber, v39**. La 20:30 îi dădusem
  teșirii v38: nu mai e valabil. **Lotul frezelor:** 16.B↑b (v34), gata pe `9dd9abe0` (completul 46285775292, verde);
  16.B↑c, c-2 și 16.B↑d-1…d-3, pe `392d4455`, cu completul în lucru (completele lui c căzuseră la
  `export.privire.spec.ts`: în engleză, la 390 px, o etichetă a desenului încrucișărilor ieșea din fișă; reparat de
  linie, cu etichete mai scurte); intră peste stivă, cu completul unirii. **De la linii, raportat de ele:** relieful: owner-ul a pornit în sesiunea liniei feliile
  19.1↑c–f („pornește 19.1↑c”, 16:15; „pornește 19.1↑d”, 17:24; „pornește 19.1↑e”, 17:43; „pornește 19.1↑f”, 18:22);
  exportul: owner-ul, în sesiunea liniei, la 18:04: „vreau sa unim exporturile astea cu g-code. adica, vreau defpat 2
  butoate Import/Export. atat!” (feliile 28.8↑t–v, PR-ul `#93`: aduc `main` după 3.Az și își pun probele barei la zi).
  **Alegerile făcute de sesiunea principală, la owner:** previzualizarea vie se oprește din Setări › Pânza; unghiul unui
  colț se arată fără clic, iar Enter îl păstrează; cipul măsurii stă în zona liberă a pânzei; în `/admin`, pragul are
  secțiunea lui („Aplicația”), cu istoric; sub 95 rem, butoanele extensiei barei au 36 px. **La porți, peste lotul
  acesta:** `unire-2911w` (15.C↑b, fișierul `.cvs2`; completul 46300210162) și `unire-2911x` (3.Cp, placa de întindere
  a șenilei, Easy 3Draw 18.53.0; completul 46300584747) și `unire-2911y` (15.C↑c, versiunile proiectului deschis,
  PR-ul `#102`; completul 46303541899).
- 29.11.2026, seara (a optzeci și noua, a nouăzecea și a nouăzeci și una unire din cloud): **cotele la mărimea de pe ecran
  (10.4↑h), ochiul cotelor pe rândul foii (10.4↑i) și mărimea foii la capătul riglei (6.W↑), unite în `main`** (sesiunea
  principală, ramura `unire-2911q`, din `f9f63838`). Toate trei, lucrate de sesiunea principală la cererile owner-ului
  din 29.11 (linia cotelor n-are sesiune). **10.4↑h** (`wip/10.4-cote-h`, `e1ea1c57`, PR-ul `AndreiBesliu/cvs2#94`; ADR
  0330, „Cererile owner-ului din 29.11.2026”), unită în `2c68c21b`: cifra unei cote are pe pânză înălțimea din Setări ›
  Cotele › „Înălțimea pe ecran” (8–32 px, implicit 12) la orice zoom de la prag (6 %) în sus, iar sub el se micșorează
  odată cu desenul; săgețile, golul și liniile puse de aplicație o urmează; înălțimea în mm rămâne a hârtiei (exportul,
  raportul, „Fă desen din cotă”); otrăvurile 41 / 41. **10.4↑i** (`wip/10.4-cote-i`, `875f662b`, PR-ul `#95`), unită în
  `d37f5223`: ochiul care ascunde cotele unei foi stă pe rândul foii din listă, pentru orice foaie cu cote; otrăvurile
  7 / 7. **6.W↑** (`wip/6.W-rigla`, `95893189`, PR-ul `#96`; ADR 0060, completarea din 29.11), unită în `4fb5d741`:
  fiecare riglă își scrie capătul, lățimea și înălțimea foii, și când nu cad pe o gradație rotundă; otrăvurile 21 / 21.
  Documentul rămâne v33; nimic pe server. Cele trei au trecut porțile împreună, în unirea m (`bdd9b960`, peste
  Proiectele a-4 și a-5); refăcute peste registrul din `main`, cu ciocniri doar în documente, **au exact codul lui
  `bdd9b960`** (`git diff` gol în afara fișierelor `.md`): completul 46286847530, verde (unit 11 286 / 0, 12 sărite pe
  Linux; e2e 1 103 / 1 103; funcțiile pe emulatoare 142 / 142; paginile 62 / 62); rapidul 46286847668, verde. Pornirea
  112,8 kB (cu ușa și cu Atelierul 118,6 / 125), totalul 981,6 / 1 200 kB, `/admin` 138,3 / 200, contul 30,3 / 32.
  **Alegerile făcute de sesiunea principală, la owner:** 12 px ca mărime implicită a cifrei pe ecran; pragul de zoom
  rămâne 6 % până la 10.4↑l (reglat de el din `/admin`); ochiul e al foii, iar un ochi pe fiecare cotă e doar o ofertă.
  **La porți, peste lotul acesta:** unirea n (`d46fa116`: cotele 10.4↑j și 10.4↑k, bara pe două rânduri 3.Az;
  completul 46292869471). În lucru: 10.4↑l, apoi 15.C↑b (fișierul `.cvs2`).
- 29.11.2026, seara (a optzeci și opta unire din cloud): **Proiectele: „Duplică” și coșul de 30 de zile (15.C↑a-4),
  desenul foii pe cartonașul proiectului (15.C↑a-5), unite în `main`** (sesiunea principală, ramura `unire-2911p`, din
  `14cd04b4`). Linia Proiectelor, lucrată de sesiunea principală, ramura `wip/15.C-proiecte-a5` (cu a-4 în ea),
  `ca1ef9ba`, PR-ul `AndreiBesliu/cvs2#92` (ADR 0370 §1, §6, §8: 3a, coșul de 30 de zile), unite în `b51ed349`: în fereastra
  „Proiectele”, „Duplică” (o copie cu ultima versiune), „Șterge” (proiectul trece în „Proiecte șterse”), „Readu-l” (30
  de zile) și „Șterge de tot…”; după 30 de zile, proiectul pleacă singur; un proiect deschis în vreo filă nu se șterge.
  Fiecare cartonaș are desenul foii active și foaia pe scurt, ținute la 3 s după ultima salvare. Otrăvurile: a-4
  50 / 50, a-5 49 / 50 (una, practic echivalentă). Documentul rămâne v33; nimic pe server. `main` era
  strămoșul ramurii, deci **arborele unirii e chiar al lui `ca1ef9ba`** și a intrat pe porțile lui: completul
  46285568871, verde (unit 11 279 / 0, 12 sărite pe Linux; e2e 1 096 / 1 096; funcțiile pe emulatoare 142 / 142;
  paginile 62 / 62); rapidul, verde. Pornirea 112,7 kB (plafonul 125), totalul 980,9 / 1 200 kB, `/admin` 138,3 / 200.
  **`main` (`14cd04b4`: Relieful 2, 18.1↑h-10, 16.B↑a, 3.Co) e la publicare pe test** (completul lui 46285479893,
  verde); lotul acesta pleacă după. **La porți, peste lotul acesta:** unirea m (`bdd9b960`: cotele 10.4↑h și 10.4↑i,
  rigla 6.W↑; completul 46286847530) și unirea n (`d46fa116`: cotele 10.4↑j și 10.4↑k, bara pe două rânduri 3.Az;
  completul 46292869471). **Cererile owner-ului din 29.11, seara, în sesiunea principală:** „si, cum am acest buton care poate ascunde cotele unui vector, vreau un buton care ascunde toate cotele dintr-o foaie”
  (10.4↑i: ochiul cotelor, pe rândul foii); „si vreau sa se vada si marimea maxima a foii pe ruler” (6.W↑); „as vrea ca atunci cand meniul devine prea lat, sa se lase pe 2 randuri”
  (3.Az, cu o captură a ferestrei lui de ~1280 px). În lucru: 10.4↑l (pragul de zoom al cotelor, reglat din `/admin`),
  apoi 15.C↑b (fișierul `.cvs2`).
- 29.11.2026, seara (a optzeci și șaptea unire din cloud): **Relieful 2, stratul din formă (19.1↑a și 19.1↑b), unit în
  `main`** (sesiunea principală, ramura `unire-2911j`, peste 18.1↑h-10). Linia reliefului, ramura `wip/19.1-relief2`,
  `6aad4133`, PR-ul `AndreiBesliu/cvs2#91` (ADR 0325 §1; după raportul liniei, owner-ul a acceptat ADR-ul în sesiunea ei
  cu „1a, 2a, 3a, 4a, 5a, 6a, pornește 19.1↑a”, apoi „pornește 19.1↑b”: cuvintele, de verificat în transcriere), unite
  în `a9b30218`: **19.1↑a**, partea pură (`src/relief/forme.ts`: regiunea par-impar din contururi închise, distanța
  exactă de la centrul fiecărei celule la contur, profilurile plan, unghi, rotunjit și cupolă); **19.1↑b**, „Strat din
  formă” în panou: relieful ales și vectorii aleși alături dau un strat nou, în workerul reliefului, într-un pas de
  anulare. Otrăvurile 15 / 15 și 18 / 18. Documentul rămâne v33; nimic pe server. Vârful ramurii mersese mai departe
  (19.1↑c în lucru, 19.1↑d gata peste ea), deci s-a unit commit-ul raportat. Unirea și-a făcut completul ei, pusă peste
  stivă (`09f46506`): completul 46274297617, verde (unit 11 268 / 0, 12 sărite pe Linux; e2e 1 081 / 1 081; funcțiile pe
  emulatoare 142 / 142; paginile 62 / 62); rapidul, verde; în `main`, același cod. La refacerea peste registru, indexul
  ADR avea rândul 0324 de două ori (cel vechi, „propus”, scos). Pornirea 112,7 kB (cu ușa și cu Atelierul 118,5 / 125),
  totalul 978,3 / 1 200 kB. **ADR 0325 scrie acum v37** pentru rețeta stratului (19.1↑c), nu v34: numerele sunt cele
  din decizia de după-amiază (v34 și v35, frezele; v36, „3D din modele”; v37, relieful, deocamdată). **Stiva e goală;**
  urmează lotul Proiectelor (15.C↑a-4 și a-5) și felia cotelor (10.4↑h), fiecare cu porțile ei.
- 29.11.2026, seara (a optzeci și șasea unire din cloud): **plafonul programului, înaintea mișcărilor reliefului
  (18.1↑h-10), unit în `main`** (sesiunea principală, ramura `unire-2911i`, peste 16.B↑a). Linia reliefului, ramura
  `wip/18.1-relief`, `ec773e06`, PR-ul `AndreiBesliu/cvs2#85` (ADR 0324, răspunsul 1a; la „1a, 2a, 3a, pornește refuzul
  devreme” al owner-ului, spus în sesiunea liniei), unită în `0f309dcf`: finisarea și degroșarea reliefului numără, după
  cote și înaintea mișcărilor, liniile pe care postul le-ar scrie; peste 2 000 000, refuzul vine devreme și spune pasul
  lateral cu care programul ar încăpea (la 4000², pasul 0,3: 84 s și 1,49 GB, în loc de 3,1 GB și refuzul postului la
  capăt). Corectura ADR-ului, scrisă în el: refuzul nu se poate da înaintea cotelor, fiindcă liniile țin de ele.
  **Programele care ies, octet cu octet** (49 de amprente, aurul plăcii 18); otrăvurile 13 / 13. Documentul rămâne v33;
  nimic pe server. Ramura avea `main` de dinaintea Proiectelor, deci unirea și-a făcut completul ei, pusă peste 3.Co și
  16.B↑a (`1c913710`): completul 46273614792, verde (unit 11 241 / 0, 12 sărite pe Linux; e2e 1 080 / 1 080; funcțiile pe
  emulatoare 142 / 142; paginile 62 / 62); rapidul, verde; în `main`, același cod (`git diff` gol în afara fișierelor
  `.md`). Pornirea 112,7 kB, totalul 973,8 / 1 200 kB, `/admin` 138,3 / 200, contul 30,3 / 32. Urmează în stivă 19.1↑a și
  19.1↑b (`unire-2911j`, completul în lucru), apoi lotul Proiectelor (a-4, a-5). **Tot atunci, de la owner, în sesiunea
  principală, despre cote** (cu două capturi: o foaie de 3500 × 2000 mm, cu cifra cotei abia vizibilă): „numarul nu
  scaleaza cu desenul, sau, cel putin asa pare”; „cand scalez un vector, vreau sa faca preview activ, inclusiv cu cotele
  setate. asta ca un toggle in settings, care este default 'on'”; la întrebarea cum să se vadă cifrele: mărime fixă pe
  ecran, dar mai mici sub un prag de zoom („ar trebui sa devina mai mici cand se face zoom de 6%. dar nu este clar. cel
  mai bine, facem sistemul sa functioneze asa, si imi lasi in admin, posibilitatea sa setez eu valoarea zoom-ului”); și
  „vreau sa pot masura si unghiuri si sa fie simplu de facut asta”. Linia cotelor n-are sesiune (arhivată): le ia
  sesiunea principală, ca felii ale liniei (10.4↑h și următoarele), cu proba întâi; ce se hotărăște intră în ADR 0330.
- 29.11.2026, după-amiaza (a optzeci și cincea unire din cloud): **roundover cu decalare (16.B↑a), unit în `main`;
  documentul trece pe v33** (sesiunea principală, ramura `unire-2911h`, peste 3.Co). Linia frezelor, ramura
  `wip/16.B-etapa16`, `629c3103`, PR-ul `AndreiBesliu/cvs2#87` (ADR 0306 §5, acceptat de owner pe 29.11 cu 1a–6a: „am
  răspuns la întrebări, mergem cu recomandările”), unită în `ef6c832b`: pe o margine profilată, câmpul `decalare` (mm, cu
  semn) mută drumul frezei: spre piesă, fundul plat lasă un umăr plat la adâncime; spre deșeu, rotunjirea iese mai
  mică; limitele sunt aceleași în lucrare și în fereastră; pe linie, cu altă freză, pe alt fel de operație, refuzată.
  **Documentul v33** (ușa, migrarea v32 → v33 doar pe număr, oracolul documentului, corpusul de aur). **Mișcă mașina**:
  proba secțiunii pe hârtie, întâi; fără decalare, programul octet cu octet. Otrăvurile 24 / 24. Nimic pe server. Ramura
  avea `main` de dinaintea Proiectelor și a lui 3.Co, deci unirea și-a făcut completul ei; ciocnirile: DEVLOG și fișa
  etapei 3 (ambele părți) și catalogul controalelor (scris din nou, 708 nume). Porțile unirii, în CI, pe `5434b811`
  (completul 46272525920, verde la prima trecere): unit 11 233 / 0 (12 sărite, pe Linux), e2e 1 080 / 1 080, funcțiile
  pe emulatoare 142 / 142, paginile 62 / 62; rapidul, verde; porțile liniei, verzi (rapidul pe `629c3103`, completul pe
  `0a77acd8`, între ele doar `CLAUDE.md`). Pornirea 112,7 kB (cu ușa și cu Atelierul 118,5 / 125), totalul 973,4 / 1 200
  kB (+0,8). **Numerele următoare sunt date** (decizia unirii a optzeci și patra): v34 16.B↑b, v35 16.B↑c, v36 „3D din
  modele”, v37 relieful (deocamdată); **un câmp nou pe altă linie ia v38**, cerut sesiunii principale. Pe test pleacă cu
  lotul următor. **La owner:** proba pe mașină a marginii profilate cu decalare (întâi în aer); restul listei,
  neschimbat.
- 29.11.2026, după-amiaza (a optzeci și patra unire din cloud): **lanțul șenilei tipărit dintr-o bucată (3.Co), unit în
  `main`** (sesiunea principală, ramura `unire-2911g`, peste lotul Proiectelor). Linia atelierului, ramura
  `wip/3.Xh-biblioteca-ui`, `706c3a7d`, PR-ul `AndreiBesliu/cvs2#88` (ADR 0286, propus de linie, mers cu recomandările;
  pornită la „ok, continua cu felia urmatoare din nota liniei” al owner-ului, raportat de linie), unită în `73df8ba5`:
  în editorul șenilei, „Piesa: Lanțul” (2–40 de zale tipărite legate, cu jocul încheieturilor ca un câmp, 0,2–0,6 mm) și,
  lângă „Fă șenila”, „Zalele: Una câte una / În lanț” (implicit, tot una câte una; în lanț, bucăți cât încap pe latura mai
  lungă a patului). **Easy 3Draw 18.52.0** (următoarea, 18.53.0); otrăvurile 35 / 35. Doar pachetul extensiei și probele;
  aplicația, documentul și serverul, neatinse. Ramura liniei avea `main` de dinaintea lotului Proiectelor, deci unirea
  și-a făcut completul ei (ciocnirea, doar în DEVLOG): completul 46271851650 pe `31ca2185`, verde la prima trecere: unit
  11 213 / 0 (12 sărite, pe Linux), e2e 1 079 / 1 079, funcțiile pe emulatoare 142 / 142, paginile 62 / 62; rapidul,
  verde; porțile liniei, verzi pe `706c3a7d`. Pornirea 112,7 kB, totalul 972,6 / 1 200 kB (neschimbate). Pe test pleacă
  cu lotul următor (lotul 74, cu Proiectele, e încă în drum: completul pe `main` rulează). **Alegerile din ADR 0286, cu
  recomandarea aplicată, la owner:** piesa „Lanțul” și „În lanț” la „Fă șenila”, cu una câte una implicit; jocul ca un
  câmp; bucățile cât latura lungă a patului. **Nedovedit fără tipărire:** puntea bolțului peste golul de 0,4 mm, cât de
  ușor se îndoaie lanțul, dacă bolțul ține în clemă. Linia are 3.Cp (întinzătorul șenilei, ADR 0287, 18.53.0) pe
  ramură, la același cuvânt al owner-ului; o raportează după ce aduce `main`. **Numerele schemei, schimbate la 16:58:**
  **v35, linia frezelor** (16.B↑c, `incrucisari`: gata, în afară de schemă; oracolul ei independent, făcut de un agent cu
  acordul owner-ului din sesiunea liniei, raportat de ea: ~35 de minute, ~645 de mii de tokeni, 31 / 31 cazuri pe
  hârtie); **v36, „3D din modele”** (20.1↑c); **v37, relieful** (19.1↑c), deocamdată; următorul liber, v38. Lanțul
  frezelor stă așa pe o singură ramură (v33, v34, v35). În stivă, la porți: 16.B↑a, 18.1↑h-10, 19.1↑a + b.
- 29.11.2026, după-amiaza (a optzeci și treia unire din cloud): **Proiectele: depozitul pe proiecte, lista și fereastra
  „Proiectele”, titlul filei (15.C↑a-1, a-2, a-3), unite în `main`** (sesiunea principală, ramura `unire-2911f`, din
  `a2efdd16`). Linia Proiectelor, lucrată de sesiunea principală, ramura `wip/15.C-proiecte`, `5b6b21b9`, PR-ul
  `AndreiBesliu/cvs2#90` (ADR 0370, acceptat de owner cu 1c, 2a, 3a, 4a; pornită la „ok, ridica plafonul la 1200 kB si
  porneste cele patru si poti incepe 4.Proiectele”), unite în `63699ec3`: browserul ține mai multe proiecte, fiecare cu
  versiunile lui; fereastra „Proiectele” (meniul contului, paleta, Ctrl+O) le arată, cu „Deschide”, „În filă nouă”,
  „Redenumește” și „Proiect nou”; numele proiectului stă în titlul filei, foaia activă se ține pe proiect, iar cu o
  lucrare pornită pe mașină proiectul filei nu se schimbă. Găsit la cercetare și reparat în a-1, cu proba: curățarea de
  la pornire ar fi șters imaginile și reliefurile celorlalte proiecte. Otrăvurile 32 / 32, 50 / 50 și 18 / 18. Documentul
  rămâne v32; nimic pe server. `main` nu se mișcase, deci **arborele unirii e chiar al lui `5b6b21b9`** și a intrat pe
  porțile lui: completul 46266474508, verde (unit 11 204 / 0, 12 sărite pe Linux; e2e 1 077 / 1 077; funcțiile pe emulatoare 142 / 142; paginile 62 / 62); rapidul 46266472428, verde. Pornirea 112,7 kB (cu ușa și cu Atelierul 118,5 / 125), totalul
  972,6 / 1 200 kB. Pe test pleacă împreună cu 16.A↑f-6 (lotul 74). Gata pe ramuri, de unit în lotul
  următor al liniei: 15.C↑a-4 („Duplică” și „Proiecte șterse”, coșul de 30 de zile; `wip/15.C-proiecte-a4`, otrăvurile
  50 / 50); scrisă, cu otrăvurile din browser în lucru: 15.C↑a-5 (desenul foii active pe fiecare proiect;
  `wip/15.C-proiecte-a5`). **În stiva de uniri, fiecare cu completul ei pornit, în ordinea rapoartelor:** 3.Co a
  atelierului (`706c3a7d`, lanțul șenilei, Easy 3Draw 18.52.0; `unire-2911g`), 16.B↑a a frezelor (`629c3103`,
  documentul v33; `unire-2911h`), 18.1↑h-10 a reliefului (`ec773e06`; `unire-2911i`), 19.1↑a și 19.1↑b ale
  reliefului (`6aad4133`; `unire-2911j`).
  **Numerele schemei, date liniilor care le-au cerut:** **v34, linia frezelor** (16.B↑b, câmpul `canelura` pe un profil
  pe linie; la „continua cu 16.B↑b” al owner-ului, spus în sesiunea liniei la 15:20, verificat în transcrierea ei);
  **v35, linia „3D din modele”** (20.1↑c, forma `model` a elementului; la „continua cu 20.1↑c”, spus în sesiunea liniei
  la 15:18, verificat). „3D din modele” ceruse prima și primise v34; la 15:57 le-am schimbat între ele, fiindcă
  16.B↑b era gata, în afară de schemă, iar 20.1↑c nu-și scrisese încă partea de document: așa, lanțul frezelor stă pe o
  singură ramură (v33, 16.B↑a, `decalare`, încă la porți; apoi v34). **v36, tot linia frezelor** (16.B↑c, câmpul
  `incrucisari`; la „continua cu 16.B↑c”, raportat de linie la 16:11; oracolul ei independent pornește doar cu „da”-ul
  owner-ului). **v37, deocamdată, linia reliefului** (19.1↑c, `reteta` pe un strat de relief, ADR 0325, răspunsul 1a; la
  „pornește 19.1↑c”, raportat de linie la 16:16). Numerele se unesc în ordine, iar **după v35 ordinea finală se
  hotărăște la raport**: felia gata prima ia numărul mai mic (schimbul e mecanic: migrarea, numărul, rândul din
  corpusul de aur, `schema: N` în probe). **Următorul număr liber e v38.** **La owner:** de încercat
  fereastra „Proiectele” pe test (Ctrl+O); întrebările ADR 0325 (în sesiunea liniei reliefului); restul listei,
  neschimbat.
- 29.11.2026, după-amiaza (a optzeci și doua unire din cloud): **„Pune-o înapoi în bibliotecă” pentru o freză profilată
  (16.A↑f-6), unită în `main`** (sesiunea principală, ramura `unire-2911e`, din `309bb1aa`). Linia frezelor, ramura
  `wip/16.A-freze-f6`, `68826b0d`, PR-ul `AndreiBesliu/cvs2#86` (ADR 0304 §5; pornită la „continua cu recomandările” al
  owner-ului, spus în sesiunea liniei), unită în `980612cc`: o freză profilată (rotunjire, ogee, panou ridicat) ștearsă
  din „Frezele mele” se pune la loc din fereastra exportului, ca freză „Desenată”, cu silueta din copia de pe rând;
  identitatea frezei pe T compară silueta ținută, deci o freză pusă la loc și luată din nou e aceeași freză. Otrăvurile
  13 / 13 (una scăpase întâi, prinsă cu o siluetă cu h care scade); ancorele mutate din f-2, f-3 și f-5, rulate din
  nou. Documentul rămâne v32; nimic pe server; programul, octet cu octet. Unirea, fără nicio ciocnire; **arborele ei are
  exact codul lui `68826b0d`**, deci a intrat pe porțile liniei: rapidul 46260329224, verde pe `68826b0d`; completul
  46259234176, verde pe `fb4f497e`, același cod (unit 11 182 / 0, 12 sărite pe Linux; e2e 1 060 / 1 060; funcțiile pe
  emulatoare 142 / 142; paginile 62 / 62). Totalul 968,0 / 1 200 kB (+0,5), pornirea 112,1 kB. **Tot atunci, de la
  linii:** linia reliefului a propus ADR 0325 (Relieful 2: straturi din forme, relieful din text, operațiile,
  estomparea și pantele, analiza; feliile 19.1↑a–k, șase întrebări la owner, în schița liniei), pe `wip/19.1-relief2`
  (`AndreiBesliu/cvs2#91`); dacă owner-ul alege rețeta stratului în document, linia ia v34. Linia frezelor a precizat că
  `decalare` (v33, 16.B↑a) merge doar cu freza profilată; ADR 0306 intră în `main` odată cu felia. **La owner:**
  întrebările ADR 0325 și ADR 0350 (în sesiunile liniilor); de încercat „Pune-o înapoi în bibliotecă” cu o rotunjire.
- 29.11.2026, după-amiaza: **răspunsurile owner-ului la liniile pornite azi; documentul v33, dat liniei frezelor**
  (cuvintele lui din sesiunile liniilor, verificate de sesiunea principală în transcrierile lor):
  - **relieful, ADR 0324** (mișcările programului ținute compact; unit în `main` ca document, `1ee546d0`): „1a, 2a, 3a,
    pornește refuzul devreme” (13:51). Adică: plafonul programului în două trepte (întâi refuzul devreme față de
    plafonul de azi, 18.1↑h-10; apoi lanțul compact și proba senderului pe emulator; plafonul urcă abia după probă, cu
    cifrele, într-un ADR nou); mișcările reliefului ca un bloc de tăieri în IR (ADR 0008 rămâne: un singur IR); mai
    puține puncte pe linie, nu acum (după placa 18). Programele care ies rămân octet cu octet;
  - **frezele, ADR 0306** (restul etapei 16: 16.B↑a roundover cu decalare, b canelura cu capetele în rampă, c
    încrucișările împletite, d teșirea cu profil, e Raised Round, f fișa plăcii): răspunsurile în schița liniei
    (1a–6a) și „am răspuns la întrebări, mergem cu recomandările” (14:06). Încrucișările alternează automat; teșirea și
    Raised Round sunt trasee din vectori, nu relief. ADR-ul e încă pe ramura liniei (`wip/16.B-etapa16`);
  - **schema documentului: v33 e al liniei frezelor**, pentru 16.B↑a (câmpul `decalare`, pe un profil pe o parte cu o
    freză profilată, bilă sau toroidală; migrarea doar pe număr). **Un câmp nou pe altă linie ia v34**, cerut sesiunii
    principale;
  - **3D din modele:** ADR 0350 e propus pe ramura liniei, cu schița și opt întrebări; răspunsurile, în sesiunea ei.

- 29.11.2026, după-amiaza: **Proiectele: ADR 0370 acceptat** (formularul celor patru întrebări, în sesiunea principală:
  „Tot, cu bifă”; „În browser, fișier legat mai târziu (Recomandat)”; „Coș de 30 de zile (Recomandat)”; „Imediat după
  (Recomandat)”, adică 1c, 2a, 3a, 4a):
  - **fișierul `.cvs2`** e arhiva întreagă (documentul, imaginile de pe foaie, dalele reliefului, miniatura), iar la
    salvare bifa „Fără imagini și reliefuri” îl face mic; fonturile și „Frezele mele” nu intră în el;
  - **proiectul stă în browser**, cu versiunile lui; Ctrl+S care scrie înapoi în fișierul deschis vine mai târziu
    (felia 15.C↑d, în Chrome și Edge);
  - **„Șterge” duce proiectul în „Proiecte șterse”**, de unde se poate readuce 30 de zile; după aceea pleacă singur;
  - **proiectele în cont și fluxul telefonului** vin imediat după feliile a–c, pe aceeași linie, cu ADR 0371 și
    întrebările lor.

  Feliile: 15.C↑a-1 (depozitul pe proiecte, fără interfață; în lucru), a-2 (lista și fereastra „Proiectele”), b
  (fișierul `.cvs2`), c (versiunile), apoi d și e. Documentul rămâne v32; nimic pe server până la e.
- 29.11.2026, după-amiaza: **plafonul total 1 200 kB și patru lucruri pornite** („ok, ridica plafonul la 1200 kB si
  porneste cele patru si poti incepe 4.Proiectele”, în sesiunea principală, la lista de la prânz):
  - **plafonul total 1 200 kB** (ADR 0147, scris de sesiunea principală; constanta porții din
    `scripts/build-determinist.ts`): totalul era 967,5 / 1 000 kB, deci rămân 232,5 kB. **Pornirea rămâne 125 kB** (cu ușa
    și cu Atelierul, 117,9: mai sunt 7,1 kB). Regulile feliilor nu se schimbă; la plafonul următor se pun întâi pe masă
    modulele aduse la prima folosire (relieful, vederea 3D, modelele 3D), cu cifrele lor;
  - **Relieful 2** (etapa 19: editorul de forme, relieful din text, operațiile, estomparea și pantele, analiza,
    suprafața / volumul / greutatea): linia reliefului, întâi cu ADR-ul propus (0325–0329) și întrebările;
  - **canelurile, teșirea și Raised Round** (restul etapei 16): linia frezelor, după 16.A↑f-6, întâi cu ADR-ul propus
    (0306–0309) și întrebările; mișcă mașina, deci oracolul întâi;
  - **3D din modele** (felia 20.1↑, adusă din etapa 20: import STL / OBJ / 3MF, câmpul conservativ, zone, decupare 3D):
    linie nouă, ramura `wip/20.1-modele3d`, ADR-urile 0350–0369, canalul `modele3d`, nota `docs/linii/modele3d.md`;
    întâi ADR 0350 propus, cu schița și întrebările;
  - **Proiectele** (felia 15.C↑, adusă din etapa 15: mai multe proiecte în browser, fișierul `.cvs2`, lista versiunilor;
    hotărâtă pe 13.11, ADR 0250): linie nouă, lucrată de sesiunea principală, între uniri, pe ramura
    `wip/15.C-proiecte`, ADR-urile 0370–0379, canalul `proiecte`, nota `docs/linii/proiecte.md`; întâi ADR 0370 propus,
    cu întrebările.

  **Schema documentului:** e v32; v33 îl ia prima linie care îl cere sesiunii principale. **Tot atunci**, linia reliefului
  a scris ADR 0324 (propus: mișcările programului ținute compact), la „scrie ADR-ul pentru întrebarea 6, mișcările
  compacte” al owner-ului, spus în sesiunea ei; nicio felie a lui nu pornește fără răspunsul owner-ului.
- 29.11.2026, la prânz: **linia frezelor pornește 16.A↑f-6** („continua cu recomandările”, spus de owner în sesiunea
  liniei, la 13:28; verificat de sesiunea principală în transcrierea ei): „Pune-o înapoi în bibliotecă” pentru o freză
  profilată (rotunjire, ogee, panou), pusă înapoi ca freză „Desenată” (felul din f-5), cu programul neschimbat, octet cu
  octet; ramura `wip/16.A-freze-f6`, din `main` `2b8a572f`. Documentul rămâne v32; nimic pe server. Felia atinge fereastra
  exportului; nicio altă linie nu lucrează acum acolo. **Tot atunci**, la „ce mai putem porni intr-un worktree separat, ca sa
  putem face progres?” (în sesiunea principală), răspunsul cu recomandarea: 3D din modele (etapa 20), Relieful 2 (etapa 19),
  canelurile, teșirea și Raised Round (etapa 16) și proiectele cu fișierul `.cvs2`, cu plafonul total hotărât întâi (mai
  sunt 32,5 kB din 1 000; recomandat 1 200 kB, pornirea tot 125). **Nicio linie nouă nu e pornită: așteaptă cuvântul
  owner-ului.** Lista pragului (`ACOPERIRE-ARTCAM-DESKPROTO.md`) are la zi rândurile reliefului făcute pe 24–28.11.
- 28.11.2026, după-amiaza (a optzeci și una unire din cloud): **valorile frezei pe material și calculatorul avansului
  (16.A↑g-1…g-3), unite în `main`** (sesiunea principală, ramura `unire-2811h`, peste relief). Linia frezelor, ramura
  `wip/16.A-freze-g`, `cb446b9d` (vârful ramurii, `980eed80`, are în plus doar documentele lui `main`), PR-ul
  `AndreiBesliu/cvs2#84` (ADR 0305, propus de linie, mers cu recomandările 1a–4a; pornită la „Porneste sesiunile, pune-le
  sa continue cu ce aveau la rand” al owner-ului), unite în `47559857` (cu documentele lui `main` aduse în `61fcd394`): seturile
  de valori pe material în freza din bibliotecă, potrivite cu eticheta foii; copia din proiect primește setul foii active,
  iar rândul spune ce set s-a folosit; calculatorul avansului din editor (Vc → turația, fz și tăișurile → avansul). Fără
  schemă nouă: documentul rămâne v32; nimic pe server. Otrăvurile 36 / 36. Ca să nu reia porțile după relief, frezele au
  fost puse peste unirea reliefului înainte să intre ea în `main` (`unire-2811h` = `b414cfe6` + `cb446b9d`), cu un complet
  combinat: 46141776092, verde, și rapidul ei, verde; completul liniei pe `cb446b9d` (46141657991, a doua încercare),
  verde (unit 11 098 / 0, 12 sărite pe Linux; e2e 1 052 / 1 052; funcțiile pe emulatoare 142 / 142; paginile 62 / 62).
  Totalul 967,5 / 1 000 kB (rămân 32,5), pornirea 112,1 kB (plafonul 125), `/admin` 138,3 / 200, contul 30,3 / 32.
  Pe test pleacă împreună cu relieful (lotul 73). **Alegerile din ADR 0305, cu recomandarea aplicată, la owner:** valorile pe
  material stau în fiecare freză (nu o bibliotecă de materiale a aplicației); potrivirea după cuvintele etichetei foii;
  calculatorul doar scrie turația și avansul; CSV-ul poartă doar setul implicit. Linia frezelor n-are altă felie pornită
  (d, calibrarea, vine după placa 4). **La owner:** de încercat seturile pe material (o foaie cu eticheta „MDF”) și
  calculatorul; restul listei, neschimbat.
- 28.11.2026, după-amiaza (a optzecea unire din cloud): **relieful: litofania (18.1↑f), imaginea gri pe 16 biți (18.1↑g),
  TIFF-ul (g-2), simularea ca strat (g-3), litofania pe placa 18 (18.1↑i) și relieful la 4000² (18.1↑h-1…h-8), unite în
  `main`** (sesiunea principală, ramura `unire-2811f`, peste 16.A↑f-5). Linia reliefului, ramura `wip/18.1-relief`,
  `a8dbc75b` (cu `1943be15` în ea), PR-ul `AndreiBesliu/cvs2#81` (ADR 0321 și 0322, acceptate cu recomandările aplicate;
  ADR 0323 propus, mers cu recomandările 5a, 1a, 2a; pornite la „Porneste sesiunile, pune-le sa continue cu ce aveau la
  rand” al owner-ului), unite în `b414cfe6` (cu documentele lui `main` aduse în `674178c1`). Linia a raportat întâi
  `1943be15` (f, g, i, h), apoi a oferit `a8dbc75b` (g-2, g-3) cu completul în lucru: le-am luat împreună. Unirea s-a
  pregătit întâi peste `57ea24f5` (`cf84bcc7`); cât îi rula completul a intrat 16.A↑f-5, deci a fost refăcută peste el
  (`b414cfe6`), cu ciocnirile doar în DEVLOG și într-un bloc din traducerile roadmap-ului (ambele părți, în ordinea
  cheilor), iar completul vechi, oprit. Porțile: completul liniei pe `a8dbc75b` (46137909881), verde (unit 11 147 / 0, 12
  sărite pe Linux; e2e 1 041 / 1 041; funcțiile pe emulatoare 142 / 142; paginile 62 / 62); completul unirii pe `b414cfe6`
  (46141598350) și rapidul ei, verzi. **Programele, octet cu octet**; documentul rămâne v32 (v33, nefolosit); nimic pe
  server. Totalul 961,3 / 1 000 kB (+13,8), pornirea 112,1 kB. Valorile frezei pe material (16.A↑g-1…g-3, `cb446b9d`) sunt
  puse peste relief pe `unire-2811h` (`47559857`), cu completul combinat în lucru. **La owner:** întrebarea 6 din ADR 0323
  (mișcările programului ținute compact: memoria finisării la 4000² e acum a lor; cere un ADR al IR-ului); măsurătoarea la
  4000² pe calculatorul lui (`node --expose-gc scripts/masura-relief.ts`); plăcuța cu trepte pentru 18.1↑f-2; de încercat
  litofania, exportul PNG pe 16 biți și „Strat din simulare”. **Plafonul total:** cu frezele g, 967,5 / 1 000 kB (măsurat pe
  unirea combinată), deci rămân 32,5 kB; o creștere cere decizia scrisă a owner-ului.
- 28.11.2026, la prânz (a șaptezeci și noua unire din cloud): **silueta desenată în „Frezele mele” (16.A↑f-5), unită în
  `main`** (sesiunea principală, ramura `unire-2811g`, din `57ea24f5`). Linia frezelor, ramura `wip/16.A-freze-f5`,
  `f5bcb2b9` (cu `main` `e1b2d6e6` adus), PR-ul `AndreiBesliu/cvs2#83` (ADR 0304 §5, răspunsul 5a; pornită la „Porneste
  sesiunile, pune-le sa continue cu ce aveau la rand” al owner-ului), unită în `6d593c2a`: felul nou de freză „Desenată”,
  cu silueta din punctele omului, editorul cu desenul la scară (punctele trase, lipite la 0,1 mm, sau mutate cu săgețile),
  tabelul cu „+” și „✕”, „Pornește de la…” (o freză din bibliotecă sau un profil din catalog), greșeala pe punctul ei; în
  proiect intră ca forma `profil` (pe linie și pe o parte); CSV-ul are coloana `puncte`. Otrăvurile 36 / 36. Documentul
  rămâne v32; nimic pe server; programul fără freze desenate, octet cu octet. `main` primise după el doar documente, deci
  **arborele unirii are exact codul lui `f5bcb2b9`** și a intrat pe porțile lui: completul 46134777174, verde (unit
  11 085 / 0, 12 sărite pe Linux; e2e 1 043 / 1 043; funcțiile pe emulatoare 142 / 142; paginile 62 / 62); rapidul
  46134760638, verde. Totalul 951,1 / 1 000 kB (felia +3,6), pornirea 112,1 kB (cu ușa și cu Atelierul 117,9 / 125).
  Pe test pleacă după lotul 71. Linia frezelor are pe ramura următoare 16.A↑g-1…g-3 (valorile frezei pe material și
  calculatorul avansului; ADR 0305 propus, cu recomandările 1a–4a aplicate, `AndreiBesliu/cvs2#84`), la porți. Relieful
  (18.1↑f, g, i, h, g-2, g-3) e pe `unire-2811f`, refăcută peste aceasta, cu completul în lucru. **La owner:** de încercat
  editorul siluetei; restul listei, neschimbat.
- 28.11.2026, la prânz (a șaptezeci și opta unire din cloud): **ventilatorul pus în „Modelul” (3.Cn), unit în `main`**
  (sesiunea principală, ramura `unire-2811e`, din `f0d031e7`). Linia atelierului, ramura `wip/3.Xh-biblioteca-ui`,
  `240259ee` (felia `8fa270f2`, cu `main` `f0d031e7` adus), PR-ul `AndreiBesliu/cvs2#82` (ADR 0341, scris de linie, cu
  recomandările aplicate; aleasă de ea la „Porneste sesiunile, pune-le sa continue cu ce aveau la rand” al owner-ului,
  fiindcă n-avea o felie scrisă ca următoare), unită în `e1b2d6e6`: a cincea construcție gata, „Ventilator”: grinda de
  2k + 1 găuri, câte un știft în prima și în ultima gaură, carcasa pe ele, axul prin gaura din mijloc, jumătatea de bucșă și
  rotorul pe ax, la cotele trusei din 3.Cm-3; în editorul ventilatorului, „Fă-l în model”, cu toate valorile lui. Nicio
  piesă schimbată (amprentele, aceleași); lista de printat a lui „Fă ventilatorul”, neschimbată. **Easy 3Draw 18.51.0**
  (următoarea, 18.52.0); otrăvurile 24 / 24. Doar pachetul extensiei; nimic pe server; documentul rămâne v32. `main` nu se
  mișcase, deci **arborele unirii e chiar al lui `240259ee`**: completul 46129637888, verde (unit 11 074 / 0, 12 sărite pe
  Linux; e2e 1 036 / 1 036; funcțiile pe emulatoare 142 / 142; paginile 62 / 62); rapidul 46129638017, verde; aplicația,
  neschimbată (pornirea 112,1 kB, totalul 947,5 / 1 000). Lotul 70 (18.1↑j) e în drum spre test; felia aceasta pleacă după el
  (lotul 71). **Alegerile din ADR 0341, cu recomandarea aplicată, la owner:** ventilatorul e a cincea construcție gata și are
  și butonul din editor; trusa întreagă, prinsă, nu doar carcasa și rotorul; o construcție nouă, nu adăugată în cea
  deschisă. Linia atelierului n-are altă felie pornită. **La owner:** de încercat ventilatorul în „Modelul”; restul listei,
  neschimbat.
- 28.11.2026, la prânz (a șaptezeci și șaptea unire din cloud): **straturile reliefului (18.1↑j), unite în `main`**
  (sesiunea principală, ramura `unire-2811d`, din `09689d36`). Linia reliefului, ramura `wip/18.1-relief`, `936ee2d3`, PR-ul
  `AndreiBesliu/cvs2#81` (ADR 0320; pornită la „Porneste sesiunile, pune-le sa continue cu ce aveau la rand” al owner-ului),
  unită în `385f792d`: în panou, straturile unui relief se editează (ochiul, numele, modul, ↑ / ↓, ×), câte un pas de
  anulare; cu un relief ales, „Relief din imagine” pune imaginea ca strat nou, centrată pe grila reliefului; fișa reliefului
  din export spune câte straturi sunt ascunse. Programul nu se schimbă: un strat ascuns dă exact programul fără el.
  Otrăvurile 23 / 23. Id-ul e 18.1↑j (18.1↑e e toroidala; nota din ADR 0310 §8). **v33 nu e folosit:** straturile erau deja
  în schema reliefului, deci documentul rămâne v32. Alegerile owner-ului, cu recomandarea aplicată, sunt în ADR 0320
  (ordinea cu săgeți; imaginea centrată la o lățime aleasă; implicit „O piesă nouă”; previzualizarea arată doar stratul;
  modul „adună”; fără mutarea sau rotirea unui strat, care ar cere v33). `main` nu se mișcase, deci **arborele unirii e
  chiar al lui `936ee2d3`** și a intrat pe porțile lui: completul 46124373639, verde (unit 11 069 / 0, 12 sărite pe Linux;
  e2e 1 035 / 1 035; funcțiile pe emulatoare 142 / 142; paginile 62 / 62); rapidul, verde. Pornirea 112,1 kB (cu ușa
  117,6, cu Atelierul 117,9 / 125), totalul 947,5 / 1 000. Nimic pe server. Pe ramură, după ea, cu porțile în lucru:
  18.1↑f (litofania, ADR 0321), 18.1↑g (relieful ca PNG gri pe 16 biți, ADR 0322), 18.1↑i (litofania pe placa 18), apoi
  18.1↑h (4000², ADR 0323 propus; linia merge cu recomandările: liniile finisării pe workerele bazinului CAM, câmpul pe
  benzi, refuzul plafonului de puncte înaintea cotelor). **La owner:** măsurătoarea la 4000² pe calculatorul lui (`node
  --expose-gc scripts/masura-relief.ts`), care decide pragul de 10 s; restul listei, neschimbat.
- 28.11.2026, dimineața: **liniile pornesc ce aveau la rând** („Porneste sesiunile, pune-le sa continue cu ce aveau la rand”,
  în sesiunea principală, la 09:37). Sesiunea principală le-a scris la 09:40: **frezele**, 16.A↑f-5 (editorul siluetei
  desenate în „Frezele mele”, ADR 0304 §5, 5a), apoi g; **relieful**, straturile și combinarea (rândul numit „18.1↑e” în
  tabelul ADR 0310; id-ul l-a luat finisarea cu toroidala, deci primește altul), apoi litofania, imaginea gri pe 16 biți și
  4000²; **v33 e rezervat reliefului**, dacă straturile cer un câmp nou; **atelierul** n-avea o felie scrisă ca următoare, deci
  și-o alege din nota liniei, cu recomandarea (ADR scurt în 0341–0349, dacă e o direcție nouă), pe Easy 3Draw 18.51.0;
  verdictul tipăririi elicelor rămâne a. **Exportul n-are nimic de pornit** (28.8↑m vine cu Clasicul, 9a după placa 2).
  Liniile fără sesiune (designul, tăierea, imprimanta, incrustațiile, planșele, trasarea) cer câte o sesiune nouă, cu brief.
- 28.11.2026, noaptea (a șaptezeci și șasea unire din cloud): **Escape oriunde ar fi focusul, în dialogurile rămase
  (3.Ay), unită în `main`** (sesiunea principală, ramura `unire-2811a`, din `afce2d48`). Lucrată în sesiunea liniei
  frezelor, la cererea owner-ului („continua cu felia comună pentru Escape”), pe `wip/3.Ax-escape`, `2c74dc2d`, PR-ul
  `AndreiBesliu/cvs2#80`: „Din desen…”, „Trimite un fișier…”, confirmările imprimantei, „Golește istoricul”,
  confirmarea senderului pentru extensii și captura mărită trec pe `useEscapeFereastra`; cele două dialoguri de rezervă
  primesc Escape; ascultătorul comun are cutia dialogului (o fereastră montată și ascunsă nu ia tasta) și stiva
  (Escape îl ia doar ultima fereastră deschisă care se vede). Probele întâi, roșii pe codul dinainte; otrăvurile 11 / 11.
  **Arborele unirii e chiar al lui `2c74dc2d`**; completul 46078179526 pe `3e97b921`, verde (unit 11 050 / 0, e2e
  1 033 / 1 033, funcțiile pe emulatoare 142 / 142, paginile 62 / 62); rapidul, verde pe `2c74dc2d` (între ele, doar
  lista de otrăvuri și documente). Pornirea 112,0 kB (cu ușa și cu Atelierul 117,8 / 125), totalul 945,6 / 1 000.
  Nimic pe server; documentul rămâne v32. Înainte, tot în noapte, nota liniei frezelor (`afce2d48`, doar documente),
  care a închis PR-ul #79. Felia f-5 a frezelor nu e pornită.
- 27.11.2026, seara (a șaptezeci și cincea unire din cloud): **duza Kort a elicei de barcă (3.Cm-7), unită în `main`**
  (sesiunea principală, ramura `unire-2711aa`, din `99a4a6b6`). Linia atelierului, ramura `wip/3.Xh-biblioteca-ui`,
  `4b10af19` (cu `main` `99a4a6b6` adus), PR-ul `AndreiBesliu/cvs2#77` (ADR 0340, ultima felie), unită în `d2222923`:
  elicea de barcă are a doua piesă, duza Kort (interiorul drept, la jocul vârfurilor, implicit 0,8 mm; lungimea 0,5 ×
  diametrul, crescută singură cât să cuprindă elicea; gura dinspre barcă rotunjită, pe masă, deci fără suport; 2 sau 4
  urechi pe grila axului, montată pe grindă, ca ventilatorul); „Fă elicea cu duza”. **Easy 3Draw 18.50.0**; otrăvurile
  29 / 29 și 3 / 3. Cu ea, ADR 0340 are toate feliile. Doar pachetul extensiei și probele; nimic pe server. **Codul unirii
  e identic cu al lui `4b10af19`**: completul 46032688842, verde (unit 11 050 / 0, e2e 1 028 / 1 028, funcțiile pe
  emulatoare 142 / 142, paginile 62 / 62); rapidul, verde. Lotul 67 e în drum; felia aceasta pleacă după el (lotul 68).
  **La owner, cu recomandarea liniei aplicată:** alegerile duzei (a doua piesă a elicei de barcă, profilul simplificat,
  fără suport, montajul pe grindă, lungimea 0,5 × diametrul); verdictul tipăririi paletelor (a / b / c; până atunci a);
  tipăririle din fișa etapei 3 (elicea implicită, ventilatorul ca trusă, o elice mare, duza).
- 27.11.2026, seara (a șaptezeci și doua, a treia și a patra unire din cloud): **3.Cm-4 și 3.Cm-5 (claritatea
  editorului elicelor, grosimea paletelor peste Ø80), 16.A↑f-4 (marginea profilată pe o parte) și 3.Cm-6 (curățenia
  motorului elicelor, la octet), unite în `main`**, în loturi puse unul peste altul, fiecare pe completul lui (sesiunea
  principală). **3.Cm-4 și 3.Cm-5** (linia atelierului, `692bd0ab` și `609d1e5a`, PR-ul `AndreiBesliu/cvs2#77`; ADR 0340,
  constatările 5 și 6): fraza sensului sub „Dreapta / Stânga” la cele trei elice, valorile din afara plajei spuse în motor
  (`campElice`) și în editor, „Repede” la elice; peste Ø80, paleta elicei și a rotorului se îngroașă cu k = Ø / 80, iar
  până la Ø80 piesele ies la octet; Easy 3Draw 18.48.0; otrăvurile 35 / 35, 5 / 5, 13 / 13, 2 / 2. Commit-urile n-aveau
  frezele f-1…f-3, deci au intrat prin lotul `unire-2711w` (`3de94487`, cu relieful în el): completul 46016058170, verde
  (unit 11 034 / 0, e2e 1 025 / 1 025, funcțiile pe emulatoare 142 / 142); unite la 17:34 (`90e9fc20`). **16.A↑f-4**
  (linia frezelor, `4930de51`, codul lui `d03f1561`, PR-ul `AndreiBesliu/cvs2#79`; ADR 0304 §4, întrebările 2a și 3a;
  **mișcă mașina**, proba secțiunii pe hârtie întâi): freza profilată taie și pe o parte, pe drumul frezei plate de 2·r(0),
  cu muchia retrasă după siluetă mai sus și cu adâncimea cel mult înălțimea profilului; silueta fără fund plat, urechile,
  degajările, intrările și despărțirea foii, refuzate deocamdată, cu motiv; otrăvurile 18 / 18. Lotul `unire-2711x`
  (`aad08f65`, ciocnirea cu relieful doar în comentariul din `formaFrezei.ts`): completul 46019938355, verde (unit
  11 040 / 0, e2e 1 025 / 1 025). **3.Cm-6** (`76911274`): cele trei generatoare de secțiuni pe `sectiunePaleta`, piesele
  la octet (840), Easy 3Draw 18.49.0; otrăvurile 9 / 9; lotul `unire-2711y` (`9a9a4477`): completul 46020109714, verde.
  f-4 și 3.Cm-6 unite la 18:17 (`154e8125`); documentul rămâne v32; nimic pe server. **Lotul 66 (relieful) e pe test din
  27.11, ~18:03** (`b93fcd5a`); loturile acestea pleacă împreună (lotul 67). Liniile au tot lucrul împins și nu pornesc
  nimic până la resetarea limitei (sâmbătă, 10:00); atelierul are 3.Cm-7 (duza Kort, 18.50.0) la porți. **La owner:**
  proba pe mașină a marginii profilate (întâi în aer); de încercat editorul elicelor și o elice peste Ø80; restul listei,
  neschimbat.
- 27.11.2026, după-amiaza (a șaptezeci și una unire din cloud): **relieful: freza din „Frezele mele” pe rândurile lui
  (18.1↑d-5), desenele grupurilor (d-6), „Dă-i T{n}” (d-7) și finisarea cu toroidala (18.1↑e), unite în `main`**
  (sesiunea principală, ramura `unire-2711z`, din `11fe83e3`). Linia reliefului, ramura `wip/18.1-relief`, `45a05d93`
  (codul lui `cc2be106`, cu `main` `75ae7f50` adus), PR-ul `AndreiBesliu/cvs2#75` (ADR 0316–0319; 18.1↑e e răspunsul 4a
  din ADR 0303), unită în `9ce32063`. **d-5:** pe rândurile reliefului din fereastra exportului, lista „Din frezele mele”
  (bila pe finisare, plata pe degroșare), cu T-ul, Ø-ul, forma, pasul lateral și originea; **d-6:** desenele grupurilor din
  fișa reliefului, cu cota câmpului activ; **d-7:** „Dă-i T{n}” pe freza reliefului; **18.1↑e (mișcă mașina, oracolul
  întâi):** finisarea reliefului cu toroidala (silueta în câmpul conservativ, creasta pe hârtie, „Raza colțului” în Tăierea
  și pe rând). Peste frezele f-1…f-3, linia a reparat două ciocniri: tipurile cu profilul (v32) și regula rândului (rândul
  reliefului are garda lui, `formaPeRandRelief`, fără profil; `formaPeRand` rămâne a frezelor), cu probele scrise întâi.
  Otrăvurile: d-5 19 / 19, d-6 13 / 13, d-7 4 / 4, 18.1↑e 28 / 28, reparațiile 7 / 7. Documentul rămâne v32; nimic pe server.
  **Arborele unirii are exact codul lui `cc2be106`** și a intrat pe porțile liniei: completul 46011101795, verde (63 min);
  rapidul, verde. Totalul ~945,3 / 1 000 kB (+3,8), pornirea 111,9 kB (cu ușa 117,4, cu Atelierul 117,7 / 125).
  **Nedovedit fără mașină:** creasta reală cu toroidala, suprafața tăiată față de model, timpul (placa 18 rămâne cu
  bila; o variantă cu toroidala, la cuvântul owner-ului). **Loturile 64 (3.Cm-3) și 65 (16.A↑f-3) sunt pe test din
  27.11, 16:33 și 16:50**; felia aceasta pleacă acum (lotul 66). În CI, peste ea: `unire-2711w` (3.Cm-4, 3.Cm-5, cu relieful
  deja în el), `unire-2711x` (16.A↑f-4), `unire-2711y` (3.Cm-6), unite în ordine, fiecare pe completul lui. Linia
  reliefului n-are felie pornită. **La owner:** lista, neschimbată.
- 27.11.2026, după-amiaza (a șaptezecea unire din cloud): **profilurile parametrice în proiect (16.A↑f-3), unite în
  `main`** (sesiunea principală, ramura `unire-2711p`, peste 3.Cm-3). Linia frezelor, ramura `wip/16.A-freze-e`,
  `0a1fd1a4` (cu `main` `0f1e0766` adus), PR-ul `AndreiBesliu/cvs2#78` (ADR 0304 §5, întrebarea 5a), unită în `05f1bdc9`:
  rotunjirea, ogee-ul, ogee-ul roman și panoul ridicat intră în document ca linii (`puncteProfil`, abaterea de la arce sub
  0,001 mm, cel mult 200 de puncte), cu CAM pe canelură (Tăierea și „Din frezele mele” le oferă pe canelură, nu pe o
  parte; conica și burghiul rămân „în curând”); rândul exportului poartă profilul (forma „profilată”, diametrul doar de
  citit, silueta în desen), altă siluetă e altă freză pe același T, nota bibliotecii spune când silueta s-a schimbat acolo,
  iar Exportă scrie profilul (fără nicio schimbare, aceeași freză, octet cu octet); un profil nu se pune înapoi în
  bibliotecă (copia ține punctele, nu felul parametric). Proba e2e pe programul scris: o rotunjire R3 Ø12 pe canelură,
  judecată de oracolul simulării cu arcul pe hârtie. Otrăvurile 17 / 17. Documentul rămâne v32; nimic pe server; programul
  fără profil, octet cu octet. Pusă peste ventilator (raportat înaintea ei), unirea și-a făcut completul lotului, fără
  ciocniri: completul 46001095921 pe `05f1bdc9`, verde: unit 10 997 / 0 (12 sărite, pe Linux), e2e 1 017 / 1 017,
  funcțiile pe emulatoare 142 / 142, paginile 62 / 62; rapidul, verde; porțile liniei, verzi pe `0a1fd1a4`; totalul
  941,5 / 1 000 kB (+0,7), pornirea 111,8 kB (cu ușa 117,3, cu Atelierul 117,6 / 125). **Relieful** (d-5…d-7, 18.1↑e,
  cu reparația pentru v32: `dd855461`) se ciocnește cu ea la `formaPeRand` (f-3 o lărgește cu profilul, relieful o
  strânsese ca gardă de tip, ca un profil să n-aibă rândul reliefului): o decizie de cod, lăsată liniei reliefului, care
  își aduce `main` și o rezolvă cu proba ei. Lotul 64 (3.Cm-3) e în drum; felia aceasta pleacă după el (lotul 65). Linia
  frezelor lucrează la f-4 (marginea profilată pe o parte; mișcă mașina); atelierul, la 3.Cm-4. **La owner:** lista,
  neschimbată.
- 27.11.2026, după-amiaza (a șaizeci și noua unire din cloud): **ventilatorul ca trusă (3.Cm-3), unit în `main`**
  (sesiunea principală, ramura `unire-2711o`, din `0f1e0766`). Linia atelierului, ramura `wip/3.Xh-biblioteca-ui`,
  `61eb3689`, PR-ul `AndreiBesliu/cvs2#77` (ADR 0340, răspunsul 3a din auditul elicelor), unită în `f9b2bbc8`: sub
  carcasă, o grindă groasă cu 2k + 1 găuri, prinsă cu știfturi de două urechi opuse (Ø40: 7 găuri, Ø48: 9), o jumătate de
  bucșă, rotorul cu paletele toate în tub și axul cel mai scurt care trece prin grindă, bucșă și butuc; la carcasă,
  rândul grinzii în „Se prinde cu”; sub „Fă ventilatorul”, bifa „Și trusa”. **Easy 3Draw 18.46.0** (585,9 kB);
  otrăvurile 23 / 23 și 2 / 2, plus două ancore mutate. Doar pachetul extensiei și probele; nimic pe server. Felia avea
  `main` de dinaintea frezelor f-1 și f-2, deci unirea și-a făcut completul ei (ciocnirea, doar în indexul liniilor):
  completul 45998645923 pe `f9b2bbc8`, verde: unit 10 986 / 0 (12 sărite, pe Linux), e2e 1 016 / 1 016, funcțiile pe
  emulatoare 142 / 142, paginile 62 / 62; rapidul, verde. **Loturile 62 (16.A↑f-1 și f-2, documentul v32) și 63 (3.Cm-1
  și 3.Cm-2) sunt pe test din 27.11, 14:29 și 14:42**; felia aceasta pleacă acum (lotul 64). Frezele au raportat 16.A↑f-3
  (profilurile parametrice în proiect, `0a1fd1a4`), puse peste ventilator pe `unire-2711p`, cu completul lotului.
  Atelierul are 3.Cm-4 (claritatea editorului elicelor) la porți. **La owner:** de tipărit ventilatorul și de montat ca
  trusă; verdictul tipăririi elicelor (până la cuvântul lui, a); restul listei, neschimbat.
- 27.11.2026, după-amiaza (a șaizeci și opta unire din cloud): **elicele după audit: otrăvurile rulate din nou (3.Cm-1) și
  tipărirea spusă cinstit (3.Cm-2), unite în `main`** (sesiunea principală, ramura `unire-2711l`, peste 16.A↑f-1 și f-2).
  Linia atelierului, ramura `wip/3.Xh-biblioteca-ui`, `ca9577b2`, PR-ul `AndreiBesliu/cvs2#77` (ADR 0340, acceptat cu
  recomandările auditului, 1a–4a), unită în `6d8abb70`. **3.Cm-1:** listele de otrăvuri ale elicelor (`3.Tq`, `3.Tr`,
  `3.Ts`, `3.Tt` și cele în engleză), rulate din nou pe codul de azi: toate prinse. **3.Cm-2:** consola de la vârf din
  audit (0,2 / tan β) era doar o medie; motorul măsoară treapta dintre straturi pe secțiuni și primul strat pe plasă,
  iar editorul spune verdictul în panoul piesei (fără suport până la 0,5 mm; cu suport sub vârfuri când și treapta, și
  consola trec de 1 mm; altfel, aspru pe alocuri; brim sub 10 % din disc); piesele, la octet (742 de plase). **Easy
  3Draw 18.45.0** (584,8 kB); otrăvurile 42 / 42 și 6 / 6, plus 12 ancore mutate. Doar pachetul extensiei și probele;
  nimic pe server; documentul rămâne v32. Pus peste frezele (unite înaintea lui), lotul s-a unit fără ciocniri, cu
  completul lui: completul 45983011704 pe `6d8abb70`, verde: unit 10 983 / 0 (12 sărite, pe Linux), e2e 1 015 / 1 015,
  funcțiile pe emulatoare 142 / 142, paginile 62 / 62; rapidul, verde; porțile liniei, verzi pe `ca9577b2`; aplicația,
  neschimbată de felie (pornirea 111,8 kB, totalul 940,8 / 1 000). **Lotul 61 (28.8↑s) e pe test din 27.11, 13:29**
  (`8e23171c`); lotul 62 (frezele) e în drum, iar felia aceasta pleacă după el (lotul 63). Linia atelierului continuă
  cu 3.Cm-3 (ventilatorul ca trusă). **La owner:** verdictul tipăririi elicelor: a) ca acum (recomandarea liniei), b) doar
  după treapta cea mai mare (atunci elicea implicită, 92842, 15790 și rotorul implicit ar cere suport), c) pragul de sus
  mutat după o elice tipărită; până la cuvântul lui rămâne a.
- 27.11.2026, la prânz (a șaizeci și șaptea unire din cloud): **profilul desenat al frezei (16.A↑f-1, documentul v32) și
  canelura cu el (16.A↑f-2), unite în `main`** (sesiunea principală, din `048ecc39`). Linia frezelor, ramura
  `wip/16.A-freze-e`, `36866d16` (cu `main` adus, cu 28.8↑s), PR-ul `AndreiBesliu/cvs2#74` (ADR 0304, propus, mers cu
  recomandările), unită în `8906dedf`. **f-1:** forma `{ tip: 'profil', puncte: [[r, h], …] }` a frezei (2–200 de puncte,
  primul (0, 0), r strict crescător, h nedescrescător, capătul la Ø / 2); **documentul trece pe v32**, cu migrarea v31 → v32
  doar pe număr (un v31 cu profil e o ciocnire); oracolul documentului, cazurile pe hârtie și corpusul de aur (o canelură
  cu „Rotunjire 8”) la v32; probele care țin versiunea curentă, pe v32, iar „mai nouă” e 33; panoul spune „profilată”;
  otrăvurile 20 / 20 (plus F15, practic echivalentă). **f-2** (mișcă mașina, deci proba secțiunii pe hârtie întâi):
  profilul pe linie, ca freză a operației, pe drumul frezei plate de același Ø, mișcare cu mișcare (cu urechile și rampa);
  secțiunea simulată e oglinda siluetei, celulă cu celulă, la 0,01 mm, pe trei profiluri; pe o parte, în buzunar, la
  găurire, în V-carve, pe relief și pe frezele în plus, refuzat cu motiv; același T cu altă siluetă e altă freză;
  otrăvurile 9 / 9. Sub-feliile ADR 0304, renumerotate: f-3 intrarea în proiect, f-4 marginea profilată, f-5 editorul.
  Nimic pe server; programul fără profil, octet cu octet. **Arborele unirii are exact codul lui `36866d16`** și a intrat
  pe porțile liniei: completul 45978896631, verde: unit 10 977 / 0 (12 sărite, pe Linux), e2e 1 014 / 1 014, funcțiile
  pe emulatoare 142 / 142, paginile 62 / 62; rapidul, verde; totalul 940,8 / 1 000 kB, pornirea 111,8 kB (cu ușa 117,3,
  cu Atelierul 117,6 / 125). **Un câmp nou al documentului ia de acum v33.** Relieful (18.1↑d-5…d-7 și 18.1↑e,
  `3057d113`) a raportat după frezele, dar peste ele nu trece de tipuri (`numeDupaForma(s.forma)` din d-5 primește acum și
  un profil): linia își aduce `main` și repară. Atelierul (3.Cm-1 și 3.Cm-2, `ca9577b2`) e pe `unire-2711l`, peste
  frezele, cu completul lotului în lucru. **Lotul 60 (16.A↑e-6) e pe test din 27.11, 12:21** (`244dce86`); lotul 61
  (28.8↑s) e în drum, iar felia aceasta pleacă după el (lotul 62). **La owner:** verdictul tipăririi elicelor din
  3.Cm-2 (recomandarea liniei: a, ca acum); restul listei, neschimbat.
- 27.11.2026, la prânz (a șaizeci și șasea unire din cloud): **rândul unei operații în lista ferestrei „Exportă
  G-code” (28.8↑s), unit în `main`** (sesiunea principală, ramura `unire-2711i`, peste unirea lui 16.A↑e-6). Linia
  exportului, ramura `wip/28.8-export`, `cd2ed898`, PR-ul `AndreiBesliu/cvs2#76` (ADR 0292, acceptat cu recomandările:
  1a, iar 1b nu se face; partea din listă a constatării 14 a auditului), unită în `fec801bc`: rândul unei operații
  arată pe primul rând numele piesei dat de om (un import, „logo-80mm”), altfel forma și mărimea, fără loc; dedesubt,
  mai mic, locul pe foaie; apoi rândul de până acum. Calculul e `randLista` (`src/app/randListaExport.ts`, adus doar de
  fereastră), cu numerele din `numarDescriere`, comun cu 3.Av; titlul fișei, banda telefonului culcat și rândurile
  reliefului, neschimbate. O probă veche, „pe telefon, banda rămâne cât era” (`export.toateFoile.spec.ts`), compara
  banda cu ea însăși de dinainte: acum cere ce spune titlul ei, capul foii nu înalță banda. Otrăvurile 14 / 14.
  Programul, octet cu octet; documentul rămâne v31; nimic pe server. Înaintea ei intrase 16.A↑e-6, care atinge și ea
  fereastra exportului, deci unirea și-a făcut completul ei, fără ciocniri: completul 45969212819 pe `fec801bc`, verde:
  unit 10 959 / 0 (12 sărite, pe Linux), e2e 1 014 / 1 014, funcțiile pe emulatoare 142 / 142, paginile 62 / 62;
  rapidul, verde; porțile liniei, verzi pe `cd2ed898`. Totalul 940,3 / 1 000 kB (felia +0,4), pornirea 111,7 kB (cu ușa
  117,0, cu Atelierul 117,3 / 125). Lotul 60 (16.A↑e-6) e în drum; felia aceasta pleacă după el (lotul 61). **Linia
  exportului n-are felie pornită:** 28.8↑m vine cu Clasicul, 9a după placa 2. **La owner:** de încercat lista
  exportului cu un import cu nume; restul listei, neschimbat.
- 27.11.2026, dimineața (a șaizeci și cincea unire din cloud): **profilul pe o parte cu bila și cu toroidala
  (16.A↑e-6), unit în `main`** (sesiunea principală, ramura `unire-2711h`, din `f4bac612`). Linia frezelor, ramura
  `wip/16.A-freze-e`, `f1866d2d`, PR-ul `AndreiBesliu/cvs2#74` (ADR 0303, răspunsul 2a), unită în `e9790edb`; capul
  ramurii mersese mai departe, cu 16.A↑f-1 (documentul v32) la porți, deci s-a unit commit-ul raportat. Profilul pe o
  parte (exterior, interior, stânga, dreapta) cu bila și cu toroidala, cu adâncimea de cel puțin raza colțului ρ (la
  bilă, Ø / 2): drumul frezei plate de același Ø, mișcare cu mișcare, cu urechile, rampa, intrările și degajările;
  peretele, pe hârtie, vertical de la față până la d − ρ, cu racordarea de rază ρ la fund; prin foaie, când d − ρ e
  sub grosime, racordarea rămâne pe muchia de jos a piesei, iar fereastra exportului o spune sub adâncime; sub ρ,
  lucrarea refuză cu motiv (freza, raza, adâncimea), iar Tăierea oferă bila și toroidala pe o parte doar de la
  adâncimea lor. **Mișcă mașina**; otrăvurile 16 / 16. Primul complet al liniei (pe `be3a08d7`) căzuse doar la
  `frezeTaiere.spec.ts:66`, care cerea pe exterior doar frezele plate (regula de dinainte de e-6): proba, refăcută în
  `f1866d2d`. În același commit: primul pas din 16.A↑f-1 (profilul desenat în IR și în nucleul simulării, nefolosit
  cât documentul e v31) și documentele lui ADR 0304 (propus, mers cu recomandările). Documentul rămâne v31; nimic pe
  server; fără forme rotunde, programul octet cu octet. Ciocnirea, doar în DEVLOG; **arborele unirii are exact codul
  lui `f1866d2d`** și a intrat pe porțile liniei: completul 45960847118, verde: unit 10 953 / 0 (12 sărite, pe Linux),
  e2e 1 011 / 1 011, funcțiile pe emulatoare 142 / 142, paginile 62 / 62; rapidul 45960847466, verde; totalul
  939,8 / 1 000 kB (+2,0: e-6 +0,5, pasul simulării din f-1 +1,5), pornirea 111,7 kB (cu ușa 117,0, cu Atelierul
  117,4 / 125). **Lotul 59 (16.A↑e-5) e pe test din 27.11, 10:35** (`a67ec32c`); felia aceasta pleacă acum (lotul
  60). Linia exportului a raportat 28.8↑s (rândul unei operații în lista exportului, `cd2ed898`), pusă peste unirea
  aceasta pe `unire-2711i`, cu completul ei. Linia frezelor are 16.A↑f-1 (forma `profil`, documentul v32) la porți.
  **La owner:** proba pe mașină a profilului pe o parte cu bila sau cu toroidala (întâi în aer); restul listei,
  neschimbat.
- 27.11.2026, dimineața (a șaizeci și patra unire din cloud): **buzunarul cu bila și cu toroidala (16.A↑e-5), unit în
  `main`** (sesiunea principală, ramura `unire-2711g`, din `ecfd9f03`). Linia frezelor, ramura `wip/16.A-freze-e`,
  `106b4a51` (codul în `cf67e858`, cu `main` `72263843` adus în `c4435321`), PR-ul `AndreiBesliu/cvs2#74` (ADR 0303,
  răspunsurile 1a și 5a, confirmate de owner în aceeași dimineață), unită în `e412ebcc`; capul ramurii mersese mai
  departe, cu e-6 la porți, deci s-a unit commit-ul raportat. Buzunarul cu formele rotunde ia inelele și liniile frezei
  plate de același Ø, mișcare cu mișcare (centrul la R de perete, pereții nu trec de desen), cu orice coborâre, elicea
  inclusă; creasta pe fund stă sub pasul lateral: h(s / 2) între inele și cel mult h(s) pe colțurile inelelor și pe
  mijloc (măsurat pe dreptunghiul 100 × 60, bila Ø6, s = 2,4: 0,321 mm, față de 0,25 între inele; precizarea, scrisă în
  ADR); frezele de rest după o freză rotundă (5a) și incrustația cu pereți drepți, refuzate cu motiv, iar Tăierea nu le
  oferă acolo; oracolul buzunarului are silueta rotundă, refuzurile, judecata fundului, cazurile pe hârtie. **Mișcă
  mașina**; otrăvurile 17 / 17. Documentul rămâne v31; nimic pe server; fără forme rotunde, programul octet cu octet.
  `main` adusese peste ramură doar documente, deci **arborele unirii are exact codul lui `106b4a51`** și a intrat pe
  porțile liniei: completul 45949673319 pe `c4435321` (între el și `106b4a51`, doar documente), verde: unit 10 919 / 0
  (12 sărite, pe Linux), e2e 1 010 / 1 010, funcțiile pe emulatoare 142 / 142, paginile 62 / 62; rapidul, verde pe
  `106b4a51`; totalul 937,8 / 1 000 kB (+0,4), pornirea 111,7 kB (cu ușa 117,0, cu Atelierul 117,4 / 125). **Lotul 58
  (16.A↑e-4) e pe test din 27.11, 08:38** (`eac92d1c`; completul pe `main` 45946101842, verde); felia aceasta pleacă
  acum (lotul 59). Linia frezelor are e-6 (profilul pe o parte, 2a) la porți, apoi pornește f (profilul desenat), întâi
  cu ADR 0304 și cu numărul v32 cerut sesiunii principale. **La owner:** proba pe mașină a buzunarului cu bila sau cu
  toroidala (întâi în aer); restul listei, neschimbat.
- 27.11.2026, dimineața: **sesiunea designului trece în cloud** („Sesiunea designului o sa o aducem si pe ea in sesiune
  cloud”). Linia aranjamentelor (ADR 0250, 0251) continuă într-o sesiune cloud nouă, pe `wip/28.1-aranjamente` (toată în
  `main`: 28.1↑a–d, ultima unită pe 18.11 în `a88502ab`), cu brief-ul dat owner-ului ca fișier, ca la celelalte linii:
  canvas-ul de pe claude.ai e referința (citit cu unealta Artifact), ADR-urile libere sunt 0254–0259, canalul
  `aranjamente`, rapoartele merg la sesiunea principală. Prima ei treabă: nota liniei la zi, apoi felia următoare
  spusă cu recomandarea (felia zoomului, restul ideilor lui 28.1↑ sau Clasicul), pornită după ordinul din aceeași
  dimineață. **Pe calculatorul owner-ului**, sesiunea veche („Variante design CVS2”) comite și împinge întâi tot ce n-a
  ajuns pe GitHub, apoi se arhivează; worktree-ul ei local se poate scoate după aceea.

- 27.11.2026, dimineața: **liniile continuă cu recomandările, acolo unde încă așteaptă** („zi-le sesiunilor sa continue
  cu recomandarile, acolo unde inca asteapta”, în sesiunea principală). Sesiunea principală le-a scris celor patru linii
  cu sesiune la 07:45. Alegerile lăsate owner-ului cu recomandarea aplicată sunt acum ale lui, cum sunt implementate:
  - **frezele**: ADR 0303 1a, 2a, 4a, 5a (3a era făcută). Linia continuă cu e-5 (buzunarul cu formele rotunde; mișcă
    mașina, oracolul întâi), e-6, apoi f și g, cu recomandările ADR 0300 și 0302 unde mai sunt întrebări; d, după placa 4;
  - **atelierul**: alegerile balamalei și ale plăcii turnante; cele patru întrebări din auditul elicelor (1a, 2a, 3a, 4a),
    deci feliile 1–7 din `docs/linii/audit-elice.md`, în ordinea recomandată (otrăvurile elicelor; tipărirea spusă
    cinstit; ventilatorul ca trusă; claritatea editorului; grosimea după diametru, peste Ø80; curățenia motorului, singură,
    la octet; duza Kort); alegerile construcțiilor (3.Ch, 3.Ci); pachetul Easy 3Draw peste 0,5 MB (ne uităm din nou la
    1 MB); fondul semnului;
  - **relieful**: ADR 0313 §8 (1–6) și liniile finisării plăcii 18 la 1,5 mm. Pornesc cele trei felii lăsate la cuvântul
    owner-ului: freza din „Frezele mele” pe rândurile reliefului (cu bila), desenele grupurilor, „Dă-i T{n}”; după ele,
    finisarea reliefului cu toroidala (ADR 0303 4a; mișcă mașina, oracolul întâi);
  - **exportul**: ADR 0292 rămâne la 1a (începutul după export); pornește partea din listă a constatării 14 a auditului
    (numele dat de om, locul pe al doilea rând, mai mic); 28.8↑m (cu Clasicul) și 9a (după placa 2), neschimbate;
  - **cotele**: alegerile din 10.4↑d-1 și întrebarea 10 (cotele mărite în raport), cum sunt; linia n-are nimic de pornit
    (ADR 0330 e întreg).

  În fereastra exportului lucrează acum trei linii (frezele, relieful, exportul): cine raportează al doilea aduce `main`
  întâi. **Rămân la owner:** încercările pe test, tipăririle, probele pe mașină, tăierea plăcii 18, verificarea juridică
  (GDPR), „cine unește în `main`” și ce face sesiunea principală între loturi. **Sesiunea designului** („Variante design
  CVS2”, pe calculatorul owner-ului) întreabă dacă pornește felia zoomului; din cloud nu se poate atinge (primește doar de
  pe un dispozitiv de încredere al owner-ului), deci răspunsul i-l dă owner-ul acolo. Liniile fără sesiune (tăierea,
  imprimanta, incrustațiile, planșele, trasarea, aranjamentele) cer câte o sesiune nouă, cu brief, la cuvântul owner-ului.
- 27.11.2026, dimineața (a șaizeci și treia unire din cloud): **bila și toroidala în proiect (16.A↑e-4), unite în
  `main`** (sesiunea principală, ramura `unire-2711f`, din `621e0069`). Linia frezelor, ramura `wip/16.A-freze-e`,
  `ea528e7d` (cu `main` `3ecb5678` adus), PR-ul `AndreiBesliu/cvs2#73` (ADR 0303), unită în `72263843`: copia rândului
  din fereastra exportului poartă bila și toroidala, cu raza colțului (`FormaRand`, `razaColt`); identitatea frezei
  (regula T, nota bibliotecii, recunoașterea) ține felul și raza, deci o bilă, o toroidală cu altă rază și o plată de
  același Ø sunt trei freze; Exportă scrie forma rotundă, iar fără nicio schimbare iese aceeași freză, octet cu octet
  (câmpurile necunoscute ale formei se păstrează); în fișa operației, bila și toroidala apar doar pe linie, toroidala
  cu „Raza colțului (mm)”, judecată în (0, Ø/2), și cu capătul rotund în desen; pe altă latură, exportul se oprește,
  cu motivul; frezele în plus ale rândului rămân plate sau în V; **toroidala iese din „în curând”**: Tăierea și
  rândurile exportului oferă bila și toroidala doar pe linie. Probele, scrise întâi (`test/unit/export.rotunda.test.ts`,
  `test/e2e/export.rotunda.spec.ts`: programul scris cu toroidala și cu bila, cu comentariul sculei citit); otrăvurile
  19 / 19 (F15, copia toroidalei cu raza 1, scăpase cât proba folosea chiar raza 1, prinsă cu raza 1,5). Documentul
  rămâne v31; nimic pe server; programul fără forme rotunde, octet cu octet. `main` adusese peste ramură doar
  documente, deci **arborele unirii are exact codul lui `ea528e7d`** și a intrat pe porțile liniei: completul
  45939708022 pe `8449ef46` (între el și `ea528e7d`, doar o probă unitară și documente), verde: unit 10 912 / 0 (12
  sărite, pe Linux), e2e 1 009 / 1 009, funcțiile pe emulatoare 142 / 142, paginile 62 / 62; rapidul, verde pe
  `ea528e7d`; totalul 937,4 / 1 000 kB (+0,9), pornirea 111,7 kB (cu ușa 117,0, cu Atelierul 117,4 / 125). **Lotul 57
  (16.A↑e-3) e pe test din 27.11, 07:08** (`3ecb5678`); felia aceasta pleacă acum (lotul 58). Linia frezelor pornește
  e-5 (buzunarul cu bila și cu toroidala; mișcă mașina, deci întâi oracolul), apoi e-6 (profilul pe o parte). **La
  owner:** proba pe mașină a canelurii cu bila sau cu toroidala (acum se pot alege în proiect, pe linie); întrebările
  ADR 0303 (1a, 2a, 4a, 5a), cu recomandarea aplicată; restul listei, neschimbat.
- 27.11.2026, dimineața (a șaizeci și doua unire din cloud): **canelura cu bila și cu toroidala (16.A↑e-3), unită în
  `main`** (sesiunea principală, ramura `unire-2711d`, din `7f3938aa`). Linia frezelor, ramura `wip/16.A-freze-e`,
  `3a55a0c2` (cu `main` `7f3938aa` adus), PR-ul `AndreiBesliu/cvs2#72` (ADR 0303), unită în `db066160`: profilul pe
  linie primește bila și toroidala, cu drumul frezei plate de același Ø, mișcare cu mișcare; `sculaIR` trece toroidala
  în IR, cu raza colțului; pe o parte, în buzunar, la găurire, în V-carve și pe frezele în plus, formele rotunde rămân
  refuzate, cu motiv; același T cu altă rază a colțului se refuză (sunt două freze); raportul foilor numește freza
  („toroidală r1,5 Ø6”, ca „bilă”), ca operatorul să nu monteze o plată. **O scăpare oprită înainte să ajungă undeva:**
  bila, permisă pe linie, ar fi apărut pe canelură în lista „Freza” din Tăierea și pe rândurile exportului, iar Exportă
  ar fi scris o plată în locul ei; `frezePotrivite` și `frezePeRanduri` cer acum și `formaPeRand` (le deschide e-4,
  odată cu copia ferestrei). Probele, scrise întâi (`test/unit/canelura.rotunda.test.ts`), cu secțiunea canelurii
  simulate pe hârtie: lățimea la față 2·(a + √(ρ² − (ρ − d)²)) sub raza colțului, Ø peste ea, fundul plat 2·a, pe bila
  Ø6 și pe toroidala Ø6 r1 și r2,5, la șase adâncimi; otrăvurile 10 / 10. **Mișcă mașina** pentru formele rotunde pe
  linie (o felie nouă, refuzată până acum); **fără forme rotunde, programul de azi, octet cu octet**. Sub-feliile din
  ADR 0303 s-au renumerotat (id-urile primesc după cratimă doar cifre): e-3 canelura, e-4 intrarea în proiect, e-5
  buzunarul, e-6 profilul pe o parte. Documentul rămâne v31; nimic pe server. `main` nu se mișcase, deci **arborele
  unirii e chiar al lui `3a55a0c2`** și a intrat pe porțile lui: completul 45931240985, verde: unit 10 904 / 0 (12
  sărite, pe Linux), e2e 1 008 / 1 008, funcțiile pe emulatoare 142 / 142, paginile 62 / 62; rapidul, verde; totalul
  936,5 / 1 000 kB (+0,1), pornirea 111,7 kB (cu ușa 117,0, cu Atelierul 117,3 / 125). **Lotul 55 (16.A↑e-1, freza
  toroidală, documentul v31) e pe test din 27.11, 04:58** (`8270aae7`; completul pe `main` 45925253880, verde; proba de
  fum, bună); lotul 56 (16.A↑e-2, `7f3938aa`) e în drum, iar e-3 pleacă după el (lotul 57). Linia frezelor pornește
  e-4 (bila și toroidala în proiect: biblioteca, lista „Freza” din Tăierea, rândurile exportului, cu copia ferestrei
  care poartă formele rotunde), în fereastra exportului: linia exportului n-are felie pornită. **La owner:** proba pe
  mașină a canelurii cu bila sau cu toroidala, după e-4 (când se pot alege în proiect); restul listei, neschimbat.
- 27.11.2026, dimineața devreme (a șaizeci și una unire din cloud): **elicea cu bila și cu toroidala, simulată exact
  (16.A↑e-2), unită în `main`** (sesiunea principală, ramura `unire-2711c`, din `8270aae7`). Linia frezelor, ramura
  `wip/16.A-freze-e`, `e5bdde83` (cu `main` `8270aae7` adus), PR-ul `AndreiBesliu/cvs2#71` (ADR 0303, răspunsul 3a
  aplicat), unită în `0d2a8c2c`: nucleul simulării dă, pe fiecare celulă, exact cel mai jos punct al sculei pe toată
  elicea, cu bila (o toroidală cu a = 0 și ρ = R) și cu toroidala (`eliceaRotunda`: elicea care urcă se citește de la
  capăt; doar ultimele 2π; pragul prin înjumătățire și maximul prin secțiunea de aur, cu un număr fix de pași și doar
  + − × ÷ √, deci aceeași amprentă în Node și în browser); `program.ts` nu mai refuză elicea cu bila și cu toroidala,
  iar cea cu V-ul rămâne refuzată. Pe bilă, structura căutării e demonstrată pe hârtie; pe toroidală, sondată pe
  200 000 de cazuri, iar proba are 300 de elice la întâmplare, comparate cu o căutare densă (la un ulp de Float32);
  oracolul simulării, neschimbat. **Lucrarea refuză mai departe toroidala pe orice operație și bila în afara
  finisării reliefului: programul de azi, octet cu octet.** Otrăvurile 19 / 19. Documentul rămâne v31; nimic pe
  server. `main` nu se mișcase, deci **arborele unirii e chiar al lui `e5bdde83`** și a intrat pe porțile lui: completul
  45922114265, verde: unit 10 898 / 0 (12 sărite, pe Linux), e2e 1 008 / 1 008, funcțiile pe emulatoare 142 / 142,
  paginile 62 / 62; rapidul, verde. **Mărimea:** totalul 936,4 / 1 000 kB (+2,6, peste ținta de +1 kB pe felie din
  ADR 0303: nucleul e copiat și în workerul CAM, și în workerul simulării, deci codul nou se numără de două ori);
  pornirea 111,7 kB (cu ușa 117,0, cu Atelierul 117,3 / 125), `/admin` 138,3 / 200. **Lotul 54 (balamaua, Easy 3Draw
  18.44.0) e pe test din 27.11, 03:52** (`47b75d20`; completul pe `main` 45916956101, verde; proba de fum, bună);
  lotul 55 (16.A↑e-1, `8270aae7`) e în drum, iar 16.A↑e-2 pleacă după el (lotul 56). Linia frezelor continuă cu
  16.A↑e-3 (canelura cu bila și cu toroidala; toroidala iese din „în curând”, în lista „Freza” din Tăierea și pe
  rândurile exportului), pe aceeași ramură; un câmp nou cere întâi numărul (v32). **La owner:** de încercat balamaua
  pe test și de tipărit; restul listei, neschimbat.
- 27.11.2026, noaptea (a șaizecea unire din cloud): **freza toroidală în document (v31) și în simulare (16.A↑e-1),
  unită în `main`** (sesiunea principală, ramura `unire-2711b`, din `47b75d20`). Linia frezelor, ramura
  `wip/16.A-freze-e`, `7c3f166b` (cu `main` `0df06eca` adus), PR-ul `AndreiBesliu/cvs2#69` (ADR 0303, propus de linie,
  cu recomandările 1a–5a aplicate; pornită la „Zi-le ca pot continua cu ce urmeaza la fiecare” al owner-ului), unită în
  `8b92246d`: forma `{ tip: 'toroidala', raza }` a frezei (0 < raza < Ø/2); **documentul trece pe v31** (schema,
  migrarea v30 → v31, care schimbă doar numărul, oracolul documentului, cazurile pe hârtie, corpusul de aur); nucleul
  simulării o taie exact (linia înclinată, prin bisecție pe o funcție convexă), iar oracolul simulării o are pe hârtie;
  lucrarea o refuză pe orice operație și pe orice freză a operației, cu un motiv care numește forma, T-ul și calea
  (CAM-ul ei vine în e-3 … e-5); fereastra exportului face rând doar pentru frezele pe care le poate purta (plată, în
  V), ca o toroidală să nu fie scrisă ca plată. **Fără frezele noi, programul de azi, octet cu octet** (corpusul CAM,
  aurul plăcilor și al atelierelor); otrăvurile 23 / 24 (una, practic echivalentă). Nimic pe server. **Un câmp nou al
  documentului ia de acum v32**, iar numărul îl dă sesiunea principală, la cerere. `main` primise între timp 10.4↑g și
  3.Ck-2, deci unirea și-a făcut completul ei, fără nicio ciocnire în cod (DEVLOG-ul, fișa, registrul otrăvurilor și
  traducerile, unite singure). Porțile unirii, în CI: completul 45915480549 pe `8b92246d`, verde la prima trecere (65 min): unit 10 887 / 0 (12 sărite, pe Linux), e2e 1 008 / 1 008, funcțiile pe emulatoare 142 / 142, paginile 62 / 62; rapidul, verde; completul liniei, verde pe `7c3f166b` (45908979628);
  pornirea 111,7 kB (cu ușa 117,0, cu Atelierul 117,3 / 125), **totalul 933,8 / 1 000 kB** (+1,0), `/admin` 138,3 / 200, contul 30,3 / 32. **Alegerile din ADR 0303, cu recomandarea aplicată, la owner:** la buzunarul cu toroidala, pasul lateral
  rămâne un câmp, cu creasta pe fund arătată alături (1a); profilul pe o parte, permis cu adâncimea cel puțin raza
  colțului (2a); elicea cu toroidala, simulată exact (3a, felia e-2); finisarea reliefului cu toroidala, a liniei
  reliefului (4a); toroidala, refuzată ca freză de rest, a fundului plat și a dopului (5a). Linia frezelor continuă cu
  16.A↑e-2 (elicea cu toroidala), pe aceeași ramură; o schimbare a bilei se anunță întâi liniei reliefului. **La
  owner:** cele cinci alegeri ale toroidalei; restul listei, neschimbat.
- 27.11.2026, noaptea (a cincizeci și noua unire din cloud): **balamaua din atelierul Easy 3Draw (3.Ck-2), unită în
  `main`** (sesiunea principală, ramura `unire-2711a`, din `e656da6a`). Linia atelierului, ramura
  `wip/3.Xh-biblioteca-ui`, `bd7a0751` (felia `fba8ecbe`, cu `main` `e656da6a` adus), PR-ul `AndreiBesliu/cvs2#70`
  (ADR 0284, partea B, ultima felie), unită în `439d0395`: în fila Cărămizi, „Balama” de 1 sau 2 știfturi lățime și 1–4
  lungime, din două jumătăți tipărite culcate, fără suport: una cu bolțul (o bară de Ø3,2 între obraji, cu axa la 4 mm
  după capătul plăcii), alta cu câte o clemă din calibrarea barei pe fiecare știft, care se prinde pe bolț de sus și se
  pliază de la 110° în jos până la 130° în sus fără nicio pătrundere (măsurat pe plase); puse cap la cap, știfturile
  rămân pe grila de 8 mm; „Jocul clemei” (−0,1 … 0,2 mm); „Fă balamaua” pune amândouă jumătățile în listă. **Easy 3Draw
  18.44.0** (582,8 kB); otrăvurile 55 / 55 și 8 / 8; ancorele tuturor listelor pluginului (2 704), fiecare găsită exact o
  dată. **Cu ea, ADR 0284 are toate feliile făcute.** **Proba în engleză a pluginului, împărțită pe ecrane în trei**
  (cum ceruse sesiunea principală după incident), fiecare pornită din `inEngleza`: paleta, circuitele și exportul CNC
  (5,0 s), galeriile atelierului (16,0 s), căutarea, „Se prinde cu”, „Modelul” și construcțiile (11,6 s); bugetul de
  90 s din 3.Ax a ieșit. Doar pachetul extensiei și probele se schimbă; nimic pe server; documentul rămâne v30. `main`
  nu se mișcase, deci **arborele unirii e chiar al lui `bd7a0751`** și a intrat pe porțile lui: completul 45908777625,
  verde: unit 10 862 / 0 (12 sărite, pe Linux), e2e 1 008 / 1 008, funcțiile pe emulatoare 142 / 142, paginile
  62 / 62; rapidele, verzi; aplicația, neschimbată (pornirea 111,7 kB, totalul 932,8 / 1 000, `/admin` 138,3 / 200,
  contul 30,3 / 32). Lotul 53 (`e656da6a`) e în drum spre test; 3.Ck-2 pleacă după el (lotul 54). **Alegerile liniei,
  cu recomandarea aplicată, la owner:** două jumătăți, nu o balama dintr-o bucată; lățimea 1–2 și lungimea 1–4; axa la
  4 mm după capătul plăcii, ca să rămână grila; jocul ca un câmp al clemei. **Nedovedit fără tipărire:** cât de ușor
  intră clema pe bolț fără să crape și cât de greu se rotește. **Linia atelierului n-are altă felie pornită**
  (următoarea versiune a pachetului e 18.45.0); din auditul elicelor, feliile propuse, la cuvântul owner-ului. La linii,
  în lucru: frezele (16.A↑e-1, cu `main` adus, completul din nou). **La owner:** de tipărit balamaua și placa turnantă;
  restul listei, neschimbat.
- 27.11.2026, după miezul nopții (a cincizeci și opta unire din cloud): **începutul programului în Rezultat (28.8↑r), placa
  turnantă din atelierul Easy 3Draw (3.Ck-1), relieful: pasul lateral aliniat, rotunjit în jos, și rândul editabil
  din fereastra exportului (18.1↑d-3, d-4) și cotele: toleranțele, lungimile, Măsoară între foi, setările în cont
  (10.4↑e-1, e-2, f, g), unite în `main`**, în lot, cu reparația probei în engleză a pluginului (3.Ax), pe șase ramuri
  de unire puse una peste alta și probate în paralel (sesiunea principală, `unire-2611q` ⊂ `r` ⊂ `s` ⊂ `t` ⊂ `u` ⊂ `unire-2611v`, din
  `f7964490`); feliile liniilor, pornite la „Zi-le ca pot continua cu ce urmeaza la fiecare” al owner-ului.
  **Incidentul:** completul lotului 52 pe `main` (45888136031, pe `f7964490`) a ieșit roșu la un singur test din 986,
  `trenulet.spec.ts:510` (proba în engleză a lui Easy 3Draw), oprit de limita de 30 s la ultimul pas, după 32,7 s;
  aplicația, în regulă. Cauza, citită în douăzeci și cinci de complete: proba trece prin fiecare ecran al pluginului și
  a crescut azi, cu fiecare piesă nouă a atelierului, de la 18 la 25 s (linia cotelor văzuse și ea 32 s). **3.Ax**
  (scrisă de sesiunea principală, `0df06eca`): `test.setTimeout(90_000)` pe ea, cu motivul lângă el; o felie care o
  duce peste 60 s o împarte pe ecrane (anunțată liniei atelierului, care pune pasul balamalei în aceeași probă);
  controlul, local: cu 20 s cade, cu 90 s trece (25,4 s). Lotul 52 nu s-a publicat singur: pleacă împreună cu acesta. **28.8↑r** (linia exportului, `9f442284`, PR-ul
  `AndreiBesliu/cvs2#67`; ADR 0292, propus de linie și implementat cu recomandările aplicate), unită în `4532622d`:
  după Exportă, Rezultat › Fișierele arată începutul fiecărui fișier scris (primele linii, până la prima mișcare de
  tăiere, cel mult 40), luat din textul descărcat, câte un rând strâns pe fișier, primul desfăcut; programul și
  amprentele, octet cu octet; otrăvurile 17 / 17. **3.Ck-1** (linia atelierului, `8292d7de`, PR-ul
  `AndreiBesliu/cvs2#68`; ADR 0284, partea B, despărțită în 3.Ck-1 și 3.Ck-2), unită în `0a1f26c8`: în fila Cărămizi,
  „Placă turnantă” de 2 × 2 sau 4 × 4, din baza cu pivotul (un capăt de știft Technic cu fantă) și partea de sus cu
  gaura de știft, care se rotește pe el; gaura e cea din calibrare, iar baza are „Jocul pivotului” (−0,1 … 0,2 mm);
  „Fă placa turnantă” le pune pe amândouă în listă; **Easy 3Draw 18.43.0** (579,3 kB); otrăvurile 45 / 45 și 6 / 6.
  **18.1↑d-3 și d-4** (linia reliefului, `7bddd762`, PR-ul `AndreiBesliu/cvs2#65`), unite în `709d3e2a`: **d-3**
  (ADR 0314; **mișcă mașina**): cu liniile la 0° sau la 90°, finisarea și degroșarea iau ⌊s / c⌋ celule ale
  reliefului, cel puțin una, deci creasta nu mai iese peste cea cerută (până acum se rotunjea la cel mai apropiat
  număr, deci și în sus); o celulă mai lată decât freza se refuză; pașii care erau deja celule întregi ies octet cu
  octet, și placa 18; probat pe oracolul 3D (creasta măsurată, distanța dintre liniile degroșării); otrăvurile
  10 / 10; **d-4** (ADR 0315): rândurile finisării și degroșării din fereastra exportului devin editabile, pe
  grupurile ferestrei (freza, liniile, adaosul, marginea și înălțimea, adâncimea), cu greșeala în grupul ei și pasul
  folosit spus în fișă; fără nicio schimbare, aceeași operație, octet cu octet; otrăvurile 23 / 23. **10.4↑e-1, e-2 și
  f** (linia cotelor, `4c1f1c0d`, PR-ul `AndreiBesliu/cvs2#64`; ADR 0330, cele „mai târziu”, cu răspunsurile 11a, 12a,
  13a, 15a aplicate), unite în `602e5649`: **e-1**, toleranțele (±, +/−, limitele) pe orice cotă cu valoare, din panoul
  cotei, ieșite și în export și în raport; **e-2**, felul nou de cotă `lungime`, pus din meniul de clic dreapta pe
  forma de sub cursor („Cotează lungimea laturii”, „Cotează lungimea conturului”): o etichetă cu săgeată, cu simbolul
  arcului pe o latură curbă și „L ” pe contur, cu lungimea din conturul formei (linia și arcul exact, cubica pe curbă;
  dezlegată, rămâne la ultima lungime văzută); în DXF, și cu DIMENSION, iese ca linii și cifre; **f**, cu „Toate foile
  pe pânză”, unealta Măsoară se lipește și de foile vecine, doar măsurat (distanța, Δx, Δy, „Între foi: doar măsura,
  nu se păstrează”): o cotă nu leagă două foi (13a); „cotele nu ajung niciodată în program”, neatins; otrăvurile, toate
  prinse (f: 16 / 16). **10.4↑g** (`f943406e`, raportată separat; ADR 0330, întrebarea 14a, cu condițiile sesiunii
  principale), unită în `1d02dc1e`: setările cotelor se țin și în cont, prin callable-ul nou `preferinte` (citirea cu
  contul deschis, scrierea cu capabilitatea `cloud` și cu versiunea văzută, altfel ciocnire), în
  `conturi/{uid}/preferinte/cote`, închis clientului (nicio regulă nouă; proba regulilor o cere); fără `cloud`, setările
  din cont vin, iar o schimbare rămâne în browser; trecerea stă în bucata ei, adusă la cerere (la Setări, la unealta
  Cote, la 2 s după o schimbare, la revenirea rețelei; niciodată la pornire), cu cererile prin bucata contului; o
  ciocnire pe același câmp oprește scrierea, cu banda „Păstrează-le pe ale mele” / „Ia-le pe cele din cont”; Z-ul sigur
  și parcarea n-au fost mutate; probele pe emulatoare (+6) și cap-coadă, cu două browsere ale aceluiași cont
  (+2); otrăvurile 32 / 32; contul 30,3 / 32 kB. **La publicare, serverul pleacă înaintea site-ului** (funcția nouă
  `preferinte`). Cu g, cele „mai târziu” din ADR 0330 sunt toate făcute. Documentul proiectului rămâne v30. Ciocnirile: DEVLOG (cu `rezolva-devlog.py`), traducerile roadmap-ului (ambele rânduri,
  în ordinea cheilor) și catalogul controalelor (scris din nou, 684 de nume). Porțile, în CI, pe fiecare ramură de
  unire: `unire-2611q` (completul 45889231745, verde), `unire-2611r` (45891634795, verde), `unire-2611s` (completul 45894771513, verde la prima trecere (60 min): unit 10 815 / 0, e2e 997 / 997, funcțiile pe emulatoare 136 / 136, paginile 60 / 60),
  `unire-2611t` (completul 45897328832, verde la prima trecere (60 min): unit 10 837 / 0, e2e 1 002 / 1 002, funcțiile pe emulatoare 136 / 136, paginile 60 / 60), `unire-2611u`, cu 3.Ax (completul 45899016939, verde la prima trecere (63 min; proba în engleză, 28,8 s): unit 10 837 / 0, e2e 1 002 / 1 002, funcțiile pe emulatoare 136 / 136, paginile 60 / 60); al șaselea, care le cuprinde, cu g: completul 45899780194, verde la prima trecere (81 min; proba în engleză, 33,1 s): unit 10 853 / 0 (12 sărite, pe Linux), e2e 1 002 / 1 002, funcțiile pe emulatoare 142 / 142, paginile 62 / 62;
  rapidele, verzi pe toate; completele
  liniilor, verzi; **totalul 932,8 / 1 000 kB**, pornirea 111,7 kB (cu ușa 116,9, cu Atelierul 117,3 / 125), `/admin` 138,3 / 200, contul 30,3 / 32.
  **Alegerile liniilor, cu recomandarea aplicată, la owner:** la 28.8↑r, începutul se vede după export, nu înainte
  (înainte ar cere un calcul întreg la fiecare schimbare); la placa turnantă, pivotul ca știft Technic (nu disc pe
  disc), mărimile 2 × 2 și 4 × 4, jocul în pași de 0,05 mm, fiecare placă înaltă cât o placă. **Nedovedit fără
  tipărire:** cât de greu se rotește placa turnantă și cât de bine stă pe pivot. **Linia reliefului n-are altă felie
  pornită;** la cuvântul owner-ului: freza din „Frezele mele” pe rândurile reliefului (cu bila), desenele grupurilor,
  „Dă-i T{n}” pe rândurile reliefului. Linia atelierului trece la 3.Ck-2 (balamaua). La linii, în lucru: frezele
  (16.A↑e-1, forma toroidalei, cu v31), atelierul (3.Ck-2, cu proba în engleză împărțită pe ecrane); linia cotelor e
  încheiată până la cuvântul owner-ului. **La owner:** de încercat începutul programului în Rezultat, rândul editabil
  al reliefului, toleranțele, lungimile, Măsoară între foi și setările cotelor în cont (cu două browsere); de tipărit placa turnantă; proba pe mașină a pasului rotunjit în jos (placa 18 îl cuprinde); restul listei,
  neschimbat.
- 26.11.2026, seara (a cincizeci și șaptea unire din cloud): **numele elementelor cu virgula limbii (3.Av) și Escape
  oriunde ar fi focusul, în celelalte șase ferestre (3.Aw), unite în `main`** (sesiunea principală, ramura
  `unire-2611p`, din `78075223`). Felii ale sesiunii principale, la „Ok, fa-le” al owner-ului (spus după oferta de la
  20:16), pe ramura `wip/3.Av-virgula-escape`, `2d5b9303`, PR-ul `AndreiBesliu/cvs2#66`, unite în `3e1683f8`.
  **3.Av** (constatarea 14 a auditului exportului): numele unui element (bara de jos, lista, avertismentele, fereastra
  exportului, titlul dopului) scrie numerele în română cu virgula zecimală, în engleză cu punct; proba unitară întâi,
  probele e2e care citeau numele aduse la virgulă (127 de rânduri, în 19 fișiere); otrăvurile 6 / 6 (din 28.1↑v,
  și textul panoului Proprietăți ia formatul limbii); partea din listă a constatării (numele dat de om, locul pe al doilea rând) rămâne a liniei
  exportului. **3.Aw** (tiparul găsit la 16.A↑b-7): „Așază pe foi”, Setări, raportul foilor, lucrarea primită,
  Aspectul, ferestrele extensiilor și întrebarea de la închiderea unei extensii închid acum la Escape și cu focusul
  căzut pe pagină, prin ascultătorul comun `useEscapeFereastra`; șapte probe noi, roșii pe aplicația dinainte;
  otrăvurile 8 / 8. Programul, documentul și serverul, neatinse. `main` nu se mișcase, deci **arborele unirii e chiar al
  lui `2d5b9303`** și a intrat pe porțile lui: completul 45879439214 pe `7dd7b9a8` (codul), verde la prima trecere
  (60 min): unit 10 789 / 0 (12 sărite, pe Linux), e2e 986 / 986, funcțiile pe emulatoare 136 / 136, paginile 60 / 60;
  rapidul, verde pe `2d5b9303`; pornirea 111,7 kB (plafonul 125; cu ușa 116,9, cu Atelierul 117,2), **totalul
  923,3 / 1 000 kB** (+0,3), `/admin` 138,3 / 200, contul 30,2 / 32. Lotul 52, spre test. **Schema:** linia frezelor
  a luat v31 (16.A↑e-1, forma toroidalei, ADR 0303 propus, pe `wip/16.A-freze-e`), deci **un câmp nou pe altă linie
  ia v32**. La linii, în lucru: atelierul (3.Ck), exportul (începutul G-code-ului la vedere), frezele (16.A↑e-1, la
  porți), relieful (rândul editabil, rotunjirea pasului lateral), cotele (cele „mai târziu”). **La owner:** de încercat
  virgula din numele elementelor și Escape în cele șapte ferestre; brief-urile liniilor fără sesiune; restul listei,
  neschimbat.
- 26.11.2026, seara: **liniile pornesc ce urmează la fiecare** („Zi-le ca pot continua cu ce urmeaza la fiecare”, în sesiunea principală, la 20:16, după
  publicarea lotului 51). Sesiunea principală le-a scris celor cinci sesiuni de linie din cloud tot la 20:16, cu ce
  urmează din nota fiecăreia: **atelierul**, 3.Ck (balamaua și placa turnantă, ultima din ADR 0284), cu jocul din
  calibrare și cu tipărirea bilei și a cupei încă de verificat, sau întâi feliile auditului elicelor fără decizie
  (1, 4, 6; pentru 2, 3, 5 și 7, cu recomandările 1a–4a aplicate); Easy 3Draw 18.43.0; **exportul**, începutul
  G-code-ului la vedere în fereastră (singura felie a liniei care poate porni; 9a cere placa 2, 28.8↑m vine cu
  Clasicul); **frezele**, 16.A↑e (bila și toroidala, cu CAM, în proiect; mișcă mașina, deci oracolul întâi), apoi f și
  g, iar d după placa 4; **v31 e ținut pentru freze**, dacă e cere un câmp nou; **relieful**, rândul editabil al
  finisării și al degroșării în fereastra exportului și rotunjirea în jos a pasului lateral; **cotele**, cele „mai
  târziu” din ADR 0330 (toleranțele, lungimea unui arc sau a unui contur, cota între foi, setările în cont, în ordinea
  aceasta). Exportul și relieful lucrează în aceeași fereastră: cine raportează al doilea aduce întâi `main`. Regulile
  rămân: proba întâi, oracolul întâi la ce mișcă mașina, creșterea de mărime spusă în raport, un singur commit
  raportat, cu porțile verzi; unirea, la raport. **Fără sesiune, deci nepornite:** tăierea (10.3↑p–r), imprimanta
  (3.6w, camera), incrustațiile, planșele (11.5↑b, după etapa 13), trasarea (ADR 0274) și aranjamentele; fiecare cere
  o sesiune nouă, cu un brief. Sesiunea designului („Variante design CVS2”) stă pe calculatorul owner-ului și n-a fost
  trezită. **La owner:** brief-urile liniilor fără sesiune; constatarea 14 și Escape în cele șase ferestre (felii ale
  sesiunii principale, la cuvântul lui); restul listei, neschimbat.
- 26.11.2026, seara: **loturile 50 și 51 sunt pe test:** `86881d4c` (3.Ci, construcțiile gata din „Modelul”, Easy
  3Draw 18.42.0), din 26.11, 17:35 (completul pe `main` 45840352477, verde: unit 10 772 / 0, e2e 978 / 978, funcțiile
  pe emulatoare 136 / 136, paginile 60 / 60), și `77a036c0` (28.8↑p, Z-ul sigur, parcarea și valorile frezei scrise
  de mână în fereastra exportului), din 18:43 (completul 45851263588, verde: unit 10 786 / 0, e2e 980 / 980,
  funcțiile pe emulatoare 136 / 136, paginile 60 / 60); probele de fum, bune; pornirea 111,6 kB (cu ușa 116,8, cu
  Atelierul 117,1 / 125), totalul 923,0 / 1 000, `/admin` 138,3 / 200, contul 30,2 / 32. Pe test e tot ce e în
  `main`. **La owner, de încercat:** construcțiile gata din „Modelul” (cu alegerile liniei, din decizia unirii a
  cincizeci și cincea) și, pe mașină, întâi în aer, Z-ul sigur și parcarea lui 28.8↑p.
- 26.11.2026, seara (a cincizeci și șasea unire din cloud): **Z-ul sigur, parcarea și valorile frezei scrise de
  mână în fereastra „Exportă G-code” (28.8↑p), unite în `main`** (sesiunea principală, ramura `unire-2611o`, din
  `86881d4c`). Linia exportului, ramura `wip/28.8-export`, `c99dabed` (codul lui `601a5eeb`), PR-ul
  `AndreiBesliu/cvs2#62` (ADR 0291, răspunsul 3a al owner-ului; ordinea q, apoi p, confirmată de el), unită în
  `a234dba5`: în „Mașina și fișierul”, grupul „Z-ul sigur și parcarea”: Z-ul sigur (1–100 mm, implicit 5) și parcarea
  de la final (rămâne sus, la XY0 sau într-un punct, cu X și Y față de XY0), setări ale aplicației, ca supracursa, nu
  ale proiectului; postul scrie parcarea ca `G0 X Y` după `M5`, în fiecare fișier (pe freză, dopuri, foi), iar
  antetul nu se schimbă. Pe o freză „Scrisă de mână”, turația, avansul și plonjarea, într-un rând strâns sub lista
  „Din frezele mele”, scrise în `scula.regim` (câmpul din v27, fără schemă nouă; documentul rămâne v30); câmpurile
  goale iau valorile lucrării, iar regula T știe turația scrisă de mână. **Fără valori, programul de azi, octet cu
  octet**, pe tot corpusul CAM și pe toate cele 8 posturi; otrăvurile 29 / 29. **Mișcă mașina:** proba pe mașină e a
  owner-ului, întâi în aer (un Z sigur nou și o parcare în afara foii). Primul complet al liniei căzuse la o probă de
  mărime a ferestrei (`export.viteza.spec.ts:208`: rândul nou trecea fișa de panou pe Linux), refăcută de linie
  (`601a5eeb`). `main` primise între timp 3.Ci (codul extensiei), deci unirea și-a făcut completul ei, fără nicio
  ciocnire. Porțile unirii, în CI, pe `a234dba5` (completul 45839405152, verde la prima trecere, 59 min): unit
  10 786 / 0 (12 sărite, pe Linux), e2e 980 / 980, funcțiile pe emulatoare 136 / 136, paginile 60 / 60; rapidul,
  verde pe `a234dba5`; completul liniei, verde pe `601a5eeb` (45829440842); pornirea 111,6 kB (plafonul 125; cu ușa
  116,8, cu Atelierul 117,1), **totalul 923,0 / 1 000 kB** (+1,9), `/admin` 138,3 / 200, contul 30,2 / 32. Lotul 50
  (3.Ci, `86881d4c`) e în drum, cu completul pe `main` în lucru, iar felia aceasta pleacă după el (lotul 51). **Din
  ADR 0291 nu mai rămâne nicio felie a liniei exportului;** 28.8↑m vine la pornirea Clasicului, a lui Pas cu pas sau
  a pasului scurt din Atelier, iar adaosul și trecerea de finisare (9a), după placa 2, pe linia aleasă de sesiunea
  principală. **Acum nicio linie n-are felie pornită**: una nouă pornește la cuvântul owner-ului. **La owner:** proba
  pe mașină a lui 28.8↑p (întâi în aer) și a centrului foii; de încercat „Toate foile” pe un proiect cu mai multe
  foi; de încercat „Modelul” (verificarea, răsturnările, jumătățile de pas, construcțiile cu nume și cele gata); de
  încercat și de tipărit decorațiunile, bila și cupa (pentru 3.Ck); pachetul Easy 3Draw (563,1 kB); constatarea 14;
  întrebarea 10 a cotelor și cele două alegeri din d-1; alegerile reliefului și tăierea plăcii 18; rândul editabil al
  finisării și al degroșării; Escape în cele șase ferestre; feliile frezelor (16.A↑d–g); cele două alegeri mai vechi
  cu recomandarea aplicată; cele patru întrebări din auditul elicelor; arhivarea sesiunii elicelor; verificarea
  juridică (GDPR) a utilizării aplicației înaintea live-ului; „cine unește în `main`”; meniul de sus la 320 px la
  atingere.
- 26.11.2026, după-amiaza (a cincizeci și cincea unire din cloud): **construcțiile gata din vederea „Modelul” a
  atelierului Easy 3Draw (3.Ci), unite în `main`** (sesiunea principală, ramura `unire-2611n`, din `fa91f78e`). Linia
  atelierului, ramura `wip/3.Xh-biblioteca-ui`, `70088dec` (codul lui `1c0bdc4b`, cu `main` `fa91f78e` adus), PR-ul
  `AndreiBesliu/cvs2#63` (ADR 0284, partea E), unită în `57e58798`: în „Modelul”, panoul „Construcții gata” face din
  parametri patru construcții, șasiul cu patru roți, cutia de angrenaje (de la 1 : 1 la 1 : 25), brațul de macara și
  barca cu elice, fiecare cu ce iese pe hârtie; „Fă construcția” o deschide ca o construcție nouă, cu piesele prinse
  între ele, pe masă, iar dinții roților îmbucați. **Easy 3Draw 18.42.0** (563,1 kB); otrăvurile 55 / 57 (două,
  practic echivalente pentru cele patru șabloane, scris în ADR) și 6 / 6; ancorele tuturor listelor pluginului
  (2 590), fiecare găsită exact o dată. Doar pachetul extensiei se schimbă; nimic pe server; documentul rămâne v30.
  `main` nu se mișcase de la `fa91f78e`, iar între `1c0bdc4b` și `70088dec` diferă doar documente, deci **arborele
  unirii are exact codul lui `1c0bdc4b`** și a intrat pe porțile lui, fără alt complet: completul 45828364875, verde
  la prima trecere (62 min): unit 10 772 / 0 (12 sărite, pe Linux), e2e 978 / 978, funcțiile pe emulatoare 136 / 136,
  paginile 60 / 60; rapidul, verde pe `1c0bdc4b` și pe `70088dec`; aplicația, neschimbată: pornirea 111,6 kB
  (plafonul 125; cu ușa 116,8, cu Atelierul 117,1), totalul 921,1 / 1 000 kB, `/admin` 138,3 / 200, contul
  30,2 / 32. Loturile 48 și 49 sunt pe test din 14:20 și 15:27; felia aceasta pleacă acum (lotul 50). **Alegerile
  liniei, cu recomandarea aplicată, la owner** (ADR 0284, „Implementat (3.Ci)”): cele patru construcții și mărimile
  lor; roțile în trei mărimi; rapoartele cutiei; construcția se deschide ca una nouă. **Din ADR 0284 rămâne doar
  3.Ck** (balamaua și placa turnantă), după ce owner-ul tipărește bila și cupa; linia nu pornește altă felie fără
  cuvântul lui. La linii, în lucru: exportul (28.8↑p). **Tot la owner:** de încercat „Toate foile” pe un proiect cu
  mai multe foi; de încercat „Modelul” (verificarea, răsturnările, jumătățile de pas, construcțiile cu nume și cele
  gata); de încercat și de tipărit decorațiunile; pachetul Easy 3Draw (563,1 kB); constatarea 14; întrebarea 10 a
  cotelor și cele două alegeri din d-1; alegerile reliefului și tăierea plăcii 18; rândul editabil al finisării și al
  degroșării; Escape în cele șase ferestre; feliile frezelor (16.A↑d–g); cele două alegeri mai vechi cu
  recomandarea aplicată; proba pe mașină a centrului foii; cele patru întrebări din auditul elicelor; arhivarea
  sesiunii elicelor; verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului; „cine unește în `main`”;
  meniul de sus la 320 px la atingere.
- 26.11.2026, după-amiaza: **loturile 48 și 49 sunt pe test:** `77bf8ceb` (28.8↑q, „Toate foile” cu operațiile
  fiecărei foi în fereastra exportului, cu titlurile grupurilor „Tăietura”, „Golirea”, „Coborârea”), din 26.11, 14:20
  (completul pe `main` 45808757348, verde: unit 10 752 / 0, e2e 967 / 967, funcțiile pe emulatoare 136 / 136,
  paginile 60 / 60), și `e84651e3` (3.Ch, construcțiile cu nume din „Modelul”, Easy 3Draw 18.41.0), din 15:27
  (completul 45818672800, verde: unit 10 762 / 0, e2e 975 / 975, funcțiile pe emulatoare 136 / 136, paginile
  60 / 60); probele de fum, bune; mărimile, neschimbate (pornirea 111,6 kB, cu ușa 116,8, cu Atelierul 117,1 / 125;
  totalul 921,1 / 1 000). Pe test e tot ce e în `main`. **La owner, de încercat:** „Toate foile” pe un proiect cu
  mai multe foi și construcțiile din „Modelul” (cu alegerile liniei, din decizia unirii a cincizeci și patra).
- 26.11.2026, după-amiaza (a cincizeci și patra unire din cloud): **construcțiile cu nume din vederea „Modelul” a
  atelierului Easy 3Draw și lista lor de piese (3.Ch), unite în `main`** (sesiunea principală, ramura `unire-2611m`,
  din `77bf8ceb`). Linia atelierului, ramura `wip/3.Xh-biblioteca-ui`, `19fa5bdc` (codul în `5395e6af`, cu `main`
  `77bf8ceb` adus), PR-ul `AndreiBesliu/cvs2#61` (ADR 0284, partea D), unită în `3bf86d15`: „Modelul” arată una dintre
  construcțiile atelierului, fiecare cu piesele și numele ei; „Construcție nouă”, „Dublează construcția” (aceleași
  piese, cu legăturile lor; numele următor, „Macara 2”), „Șterge construcția” (nu și ultima); jos, „Piesele
  construcției”: aceeași piesă pe un rând, cu bucățile, filamentul și timpul de printat, socotit din filament la
  debitul mediu al imprimantei (câmp nou, 1–50 mm³/s, implicit 5); „Pune construcția în lista de printat”. Un model
  salvat înainte se deschide ca „Construcția 1”. **Easy 3Draw 18.41.0** (567,9 kB); otrăvurile 68 / 70 (două,
  practic echivalente: pază dublă) și 10 / 10; ancorele tuturor listelor pluginului (2 527), fiecare găsită exact o
  dată. Doar pachetul extensiei se schimbă; nimic pe server; documentul rămâne v30. `main` nu se mișcase de la
  `77bf8ceb`, deci **arborele unirii e chiar al lui `19fa5bdc`** (`git diff` gol) și a intrat pe porțile lui, fără
  alt complet: completul 45807882937, verde la prima trecere (59 min): unit 10 762 / 0 (12 sărite, pe Linux), e2e 975 / 975,
  funcțiile pe emulatoare 136 / 136, paginile 60 / 60; rapidul, verde pe `19fa5bdc`; aplicația, neschimbată: pornirea
  111,6 kB (plafonul 125; cu ușa 116,8, cu Atelierul 117,1), totalul 921,1 / 1 000 kB, `/admin` 138,3 / 200, contul
  30,2 / 32. **Lotul 47 (3.Cg, verificarea din „Modelul”, Easy 3Draw 18.40.0) e pe test din 26.11, 13:13**
  (`3e9d3d9c`; completul pe `main` 45798312781, verde: unit 10 747 / 0, e2e 961 / 961, funcțiile pe emulatoare
  136 / 136, paginile 60 / 60; proba de fum, bună); lotul 48 (28.8↑q, `77bf8ceb`) e în drum, cu completul pe `main`
  pornit la 13:14, iar felia aceasta pleacă după el (lotul 49). **Alegerile liniei, cu recomandarea aplicată, la
  owner** (ADR 0284, „Implementat (3.Ch)”): timpul socotit din filament la un debit mediu, nu din felierea
  programului; numele implicite „Construcția N” și copia „Macara 2”; vederea rămâne „Modelul”; ultima construcție nu
  se șterge. La linii, în lucru: atelierul (3.Ci, construcțiile gata: șasiul cu patru roți, cutia de angrenaje, brațul
  de macara, barca cu elice; Easy 3Draw 18.42.0), exportul (28.8↑p). **Tot la owner:** de încercat „Toate foile” pe un
  proiect cu mai multe foi (după lotul 48); de încercat „Modelul” (verificarea, răsturnările, jumătățile de pas,
  construcțiile); de încercat și de tipărit decorațiunile; pachetul Easy 3Draw (567,9 kB); constatarea 14;
  întrebarea 10 a cotelor și cele două alegeri din d-1; alegerile reliefului și tăierea plăcii 18; rândul editabil al
  finisării și al degroșării; Escape în cele șase ferestre; feliile frezelor (16.A↑d–g); cele două alegeri mai vechi
  cu recomandarea aplicată; proba pe mașină a centrului foii; cele patru întrebări din auditul elicelor; arhivarea
  sesiunii elicelor; verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului; „cine unește în `main`”;
  meniul de sus la 320 px la atingere.
- 26.11.2026, după-amiaza (a cincizeci și treia unire din cloud): **„Toate foile” cu operațiile fiecărei foi în
  fereastra „Exportă G-code” (28.8↑q) și titlurile grupurilor alese de owner, unite în `main`** (sesiunea principală,
  ramura `unire-2611l`, din `3e9d3d9c`). Linia exportului, ramura `wip/28.8-export`, `a4055804` (vârful `787509d4`,
  cu `main` adus), PR-ul `AndreiBesliu/cvs2#60` (ADR 0291, răspunsul 7a; constatarea 18 a auditului), unită în
  `d3da8953`: cu „Toate foile”, lista și fișele arată operațiile fiecărei foi, cu capul foii; o piesă pusă pe mai multe
  foi stă o singură dată, la prima ei foaie, cu nota „comună”; ordinea, numerele și săgețile sunt pe foaie, iar o
  tragere pe altă foaie e refuzată; fiecare rând se socotește „pe hârtie” cu grosimea foii lui; o greșeală pe altă
  foaie oprește doar „Toate foile”; Rezultatul are rezumatul fiecărei foi. **Programul fiecărei foi rămâne octet cu
  octet al foii exportate singure**; documentul (v30) și serverul, neschimbate; otrăvurile 17 / 17. **Titlurile
  grupurilor, în română** (decizia owner-ului de la prânz): „Tăietura”, „Golirea”, „Coborârea”, cu manualul; engleza,
  neschimbată. **Ordinea feliilor rămase, confirmată de owner** („ok, q întâi apoi p”, în sesiunea principală): după q,
  28.8↑p (avansul, turația și plonjarea pe „Scrisă de mână”, Z-ul sigur și parcarea). p mișcă mașina: vine cu probele
  pe oracole și pe emulatorul GRBL, cu programul de azi octet cu octet cât valorile sunt cele implicite, cu linia
  frezelor anunțată (valorile stau în `regim`, câmpul ei, fără schemă nouă) și cu proba owner-ului pe mașină, întâi în
  aer. Între commit-ul liniei și unire, `main` primise 3.Cg (doar pluginul), deci unirea și-a făcut completul ei,
  pornit în paralel cu al liniei; ciocnirea, doar în DEVLOG. Porțile unirii, în CI, pe `d3da8953` (completul
  45797155066, verde la prima trecere, 63 min): unit 10 752 / 0 (12 sărite, pe Linux), e2e 967 / 967, funcțiile pe
  emulatoare 136 / 136, paginile 60 / 60; rapidul, verde pe `d3da8953`; completul liniei, verde pe `a4055804`
  (45796313016); pornirea 111,6 kB (plafonul 125; cu ușa 116,8, cu Atelierul 117,1), **totalul 921,1 / 1 000 kB**
  (+1,7), `/admin` 138,3 / 200, contul 30,2 / 32. Pe test e `a2e5bfdf` (lotul 46); lotul 47 (3.Cg, `3e9d3d9c`) e în
  drum, iar felia aceasta pleacă după el (lotul 48). La linii, în lucru: exportul (28.8↑p, pornită după unire),
  atelierul (3.Ch, construcțiile cu nume). **La owner:** de încercat „Toate foile” pe un proiect cu mai multe foi; de
  încercat „Modelul” (verificarea, răsturnările, jumătățile de pas); de încercat și de tipărit decorațiunile; pachetul
  Easy 3Draw (562,6 kB); constatarea 14; întrebarea 10 a cotelor și cele două alegeri din d-1; alegerile reliefului și
  tăierea plăcii 18; rândul editabil al finisării și al degroșării; Escape în cele șase ferestre; feliile frezelor
  (16.A↑d–g); cele două alegeri mai vechi cu recomandarea aplicată; proba pe mașină a centrului foii; cele patru
  întrebări din auditul elicelor; arhivarea sesiunii elicelor; verificarea juridică (GDPR) a utilizării aplicației
  înaintea live-ului; „cine unește în `main`”; meniul de sus la 320 px la atingere.
- 26.11.2026, la prânz (a cincizeci și doua unire din cloud): **verificarea din vederea „Modelul” a atelierului Easy
  3Draw (3.Cg), unită în `main`** (sesiunea principală, ramura `unire-2611k`, din `5acec698`). Linia atelierului,
  ramura `wip/3.Xh-biblioteca-ui`, `9e7b9ced` (codul lui `5f46d9d5`), PR-ul `AndreiBesliu/cvs2#59` (ADR 0284, partea
  D, răspunsul 2a al owner-ului: avertisment, nu refuz), unită în `75d8dde2`: de la două piese în sus, fiecare piesă a
  modelului e **prinsă** (o prindere făcută cu altă piesă), **plutește** (nu stă pe masă și nu e prinsă, nici prin
  alte piese, de una care stă) sau **intră în alta** (lemn comun mai gros de un sfert de milimetru, judecat pe plase);
  semnul stă pe rândul piesei, rezumatul deasupra listei, iar în vederea 3D piesa are un văl și un contur roșu sau
  galben; piesa rămâne unde a fost pusă și nimic din verificare nu se ține în model. Găsit de verificare și reparat
  în felie: „deasupra” piesei alese e acum prima placă liberă (o roată de 3,8 mm ținea o placă, iar piesa de
  deasupra intra 0,6 mm în ea). **Easy 3Draw 18.40.0** (562,6 kB); otrăvurile 98 / 98 și 11 / 11; ancorele tuturor
  listelor pluginului (2 434), fiecare găsită exact o dată. Doar pachetul extensiei se schimbă; nimic pe server;
  documentul rămâne v30. Ramura avea codul lui `main` (`a2e5bfdf`), iar de atunci `main` a primit doar documente:
  **arborele unirii are exact codul lui `5f46d9d5`** (`git diff` gol în afara fișierelor `.md`), deci a intrat pe
  porțile lui, fără alt complet: completul 45786956243, verde la prima trecere (63 min): unit 10 747 / 0 (12 sărite,
  pe Linux), e2e 961 / 961, funcțiile pe emulatoare 136 / 136, paginile 60 / 60; rapidul, verde pe `5f46d9d5` și pe
  `9e7b9ced`; aplicația, neschimbată: pornirea 111,6 kB (plafonul 125; cu ușa 116,8, cu Atelierul 117,1), totalul
  919,4 / 1 000 kB, `/admin` 138,3 / 200, contul 30,2 / 32. Pe test e `a2e5bfdf` (lotul 46); felia aceasta pleacă
  acum (lotul 47). **La owner, de încercat în „Modelul”** (întrebările liniei, din fișa etapei 3): sunt bune cuvintele
  „plutește” și „intră în alta”? se vede bine vălul și conturul în 3D? o piesă care stă pe alta fără prindere să fie
  „plutește” (azi da)? e bun pragul de un sfert de milimetru? La linii, în lucru: atelierul (3.Ch, construcțiile cu
  nume și lista lor de piese), exportul (28.8↑q, „Toate foile” cu operațiile fiecărei foi, cu titlurile grupurilor
  alese de owner; de raportat). **Tot la owner:** de încercat „Modelul” (răsturnările, jumătățile de pas), de încercat
  și de tipărit decorațiunile, pachetul Easy 3Draw (562,6 kB), constatarea 14, întrebarea 10 a cotelor și cele două
  alegeri din d-1, alegerile reliefului și tăierea plăcii 18, rândul editabil al finisării și al degroșării, Escape
  în cele șase ferestre, feliile frezelor (16.A↑d–g), cele două alegeri mai vechi cu recomandarea aplicată, proba pe
  mașină a centrului foii, cele patru întrebări din auditul elicelor, arhivarea sesiunii elicelor, verificarea
  juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la
  atingere.
- 26.11.2026, la prânz: **titlurile în română ale grupurilor din fereastra exportului: „Tăietura”, „Golirea”,
  „Coborârea”** („da, Tăietura, Golirea, Coborârea”, în sesiunea principală, la recomandarea liniei exportului, lăsată
  owner-ului de auditul ferestrei: constatarea 21, ADR 0291, „Implementarea 28.8↑k”). În locul lui „Ce tăiere”, „Cum
  golește” și „Cum coboară” (`export.grup.taietura`, `export.grup.golire`, `export.grup.coborare`); engleza rămâne
  Cut type, Clearing, Descent. O face linia exportului, care lucrează în fereastră: un commit mic, cu manualul și cu
  probele care caută titlurile după text, înaintea lui 28.8↑q sau odată cu ea. Programul nu se schimbă.
- 26.11.2026, la prânz: **sesiunea principală merge pe Opus de acum** („o sa folosim Opus de aici in colo”, spus în
  sesiunea principală, după ce owner-ul a schimbat modelul ei cu `/model`). Intrările noi din DEVLOG scriu modelul
  care a lucrat. Sesiunile liniilor își păstrează modelul până îl schimbă owner-ul în fiecare; o linie nouă pornită
  din sesiunea principală poate primi Opus de la început. **Loturile 45 și 46 sunt pe test:** `1a577464` (3.Cf-2,
  răsturnările și jumătățile de pas în „Modelul”, Easy 3Draw 18.39.0), din 26.11, 10:42 (completul pe `main`
  45775484767, verde: unit 10 729 / 0, e2e 951 / 951, funcțiile pe emulatoare 136 / 136, paginile 60 / 60), și
  `a2e5bfdf` (28.8↑l, tastatura și cititorul de ecran în fereastra exportului), din 11:25 (completul 45782747599,
  verde: unit 10 729 / 0, e2e 954 / 954, funcțiile pe emulatoare 136 / 136, paginile 60 / 60); probele de fum, bune.
  Pe test e tot ce e în `main`.
- 26.11.2026, dimineața (a cincizeci și una unire din cloud): **tastatura și cititorul de ecran în fereastra „Exportă
  G-code” (28.8↑l), unite în `main`** (sesiunea principală, ramura `unire-2611j`, peste unirea atelierului). Linia
  exportului, ramura `wip/28.8-export`, `454c6fa3`, PR-ul `AndreiBesliu/cvs2#58` (ADR 0291; constatarea 13 a
  auditului), unită în `c3a0c184`: un rând al listei (Enter sau clic) și „Du-mă la …” al unui refuz duc focusul pe
  titlul fișei, deci Tab ajunge în primul ei câmp dintr-un pas, nu din 19; „Du-mă la …” al unei greșeli rămâne pe
  câmpul greșit; titlul fiecărui grup stă înaintea explicației lui, și pentru cititorul de ecran; fiecare câmp își
  are descrierea (explicația întreagă a grupului și greșelile lui); anunțate cu voce sunt doar greșelile; pe
  telefonul culcat (640 × 360), banda listei arată doar numele, pe un rând, iar fișelor le rămân 150 px, nu 80.
  **Programul, documentul (v30) și serverul nu se schimbă**; otrăvurile 13 / 13. **Cu ea, feliile ferestrei din
  ADR 0291 (h–l) sunt toate gata.** Linia pornise din `main` `1d9671d3`; înaintea ei raportase atelierul (3.Cf-2),
  deja în CI pe ramura lui de unire, deci s-a unit peste el, cu completul ei; ciocnirea, doar în DEVLOG. Porțile
  unirii, în CI, pe `c3a0c184` (completul 45773517865, verde la prima trecere, 62 min): unit 10 729 / 0 (12 sărite, pe Linux), e2e 954 / 954, funcțiile pe
  emulatoare 136 / 136, paginile 60 / 60; rapidul, verde pe `c3a0c184`; completul liniei, verde pe `454c6fa3`
  (45766087135); pornirea 111,6 kB (plafonul 125; cu ușa 116,8, cu Atelierul 117,1), **totalul 919,4 /
  1 000 kB**, `/admin` 138,3 / 200, contul 30,2 / 32.
  Pe test e `1d9671d3` (lotul 44); lotul 45 (3.Cf-2, `1a577464`) e în drum, cu completul pe `main` în lucru,
  iar felia aceasta pleacă după el (lotul 46).
  **Ce urmează la linia exportului, din ADR 0291, acceptat de owner (răspunsurile 7a și 3a):** întâi 28.8↑q
  („Toate foile” cu operațiile fiecărei foi: nu mișcă mașina și nu atinge altă linie), apoi 28.8↑p (avansul,
  turația și plonjarea pe „Scrisă de mână”, Z-ul sigur și parcarea: schimbă ce scrie postul, deci vine cu oracolele
  ei, cu linia frezelor anunțată și cu proba owner-ului pe mașină, întâi în aer). Ordinea e recomandarea liniei și
  a sesiunii principale; owner-ul o poate întoarce. La linii, în lucru: exportul (28.8↑q), atelierul (3.Cg,
  verificarea: prinsă, plutește, se ciocnește). **La owner:** ordinea q / p, dacă o vrea altfel; titlurile
  grupurilor exportului, constatarea 14, de încercat „Modelul” (răsturnările, jumătățile de pas), de încercat și de
  tipărit decorațiunile, pachetul Easy 3Draw (555,4 kB), întrebarea 10 a cotelor și cele două alegeri din d-1,
  alegerile reliefului și tăierea plăcii 18, rândul editabil al finisării și al degroșării, Escape în cele șase
  ferestre, feliile frezelor (16.A↑d–g), cele două alegeri mai vechi cu recomandarea aplicată, proba pe mașină a
  centrului foii, cele patru întrebări din auditul elicelor, arhivarea sesiunii elicelor, verificarea juridică
  (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la atingere.
- 26.11.2026, dimineața (a cincizecea unire din cloud): **răsturnările și jumătățile de pas în vederea „Modelul” a
  atelierului Easy 3Draw (3.Cf-2), unite în `main`** (sesiunea principală, ramura `unire-2611i`, din `1d9671d3`).
  Linia atelierului, ramura `wip/3.Xh-biblioteca-ui`, `fc9ee1db`, PR-ul `AndreiBesliu/cvs2#57` (ADR 0284, partea
  D), unită în `3e56e8cf`: în „Modelul”, „Răstoarnă ↓” și „Răstoarnă →” culcă piesa aleasă câte un sfert de tură
  (spre față, spre dreapta), în jurul mijlocului cutiei ei, cu partea de jos la aceeași înălțime; cu „Rotește”, dau
  cele 24 de așezări drepte, iar a patra răsturnare pune piesa la loc, pe grilă; „Jumătăți de pas” mută câte o
  jumătate de știft și o jumătate de placă; tastele: X și Y răstoarnă, Shift + săgeată mută cu o jumătate de pas.
  Datele ținute nu se schimbă: piesa răsturnată sau dintre știfturi e „liberă”, ca una desprinsă. **Easy 3Draw
  18.39.0** (555,4 kB); otrăvurile 71 / 71 și 10 / 10. Tot de la linie, în commit-uri separate, doar în
  `test/otravuri/`: 36 de ancore rămase în urmă în listele mai vechi ale pluginului, aduse la zi și rulate din nou
  (6 / 6 și 30 / 30). De știut: pasul pe Z rămâne placa sau jumătatea ei, deci gaura unei grinzi Technic culcate
  nu cade pe el; un ax se pune prin ea cu alipirea (3.Cf-1), nu cu săgețile. Doar pachetul extensiei se schimbă;
  nimic pe server; documentul rămâne v30. Ramura avea `main` `c1d1c81d`; de atunci `main` primise 28.8↑k (cod al
  aplicației), deci unirea și-a făcut completul ei; ciocnirea, doar în DEVLOG. Porțile unirii, în CI, pe
  `3e56e8cf` (completul 45765623732, verde la prima trecere, 73 min): unit 10 729 / 0 (12 sărite, pe Linux), e2e 951 / 951, funcțiile pe emulatoare 136 / 136,
  paginile 60 / 60; rapidul, verde pe `3e56e8cf`; completul liniei, verde pe `fc9ee1db` (45758429079); aplicația,
  neschimbată de felie: pornirea 111,6 kB (plafonul 125; cu ușa 116,8, cu Atelierul 117,1), totalul
  919,2 / 1 000 kB, `/admin` 138,3 / 200, contul 30,2 / 32.
  **Lotul 43 (ornamentul cu nume și brăduțul LEGO, Easy 3Draw 18.38.0) e pe test din 26.11, 07:46** (`c1d1c81d`;
  completul pe `main` 45757325901, verde: unit 10 714 / 0, e2e 937 / 937, funcțiile pe emulatoare 136 / 136,
  paginile 60 / 60; proba de fum, bună), iar **lotul 44 (28.8↑k, curățenia vizuală a ferestrei exportului), din 08:56**
  (`1d9671d3`; completul pe `main` 45763781195, verde: unit 10 719 / 0, e2e 945 / 945, funcțiile pe emulatoare 136 / 136, paginile 60 / 60; proba de fum, bună); felia aceasta
  pleacă acum (lotul 45).
  La linii: exportul a raportat 28.8↑l (tastatura și cititorul de ecran) și e în CI, pe o ramură de unire pusă
  peste aceasta; în lucru, atelierul (3.Cg, verificarea: prinsă, plutește, se ciocnește). **La owner, de încercat
  în „Modelul”** (întrebările liniei, din fișa etapei 3): se răstoarnă
  piesa cum te aștepți? sunt bune numele butoanelor? ajung jumătățile de pas la piesele Technic, sau trebuie un pas
  și mai fin? **Tot la owner:** titlurile grupurilor exportului, constatarea 14, de încercat și de tipărit
  decorațiunile (și ornamentul cu nume și brăduțul LEGO), pachetul Easy 3Draw (555,4 kB), întrebarea 10 a cotelor
  și cele două alegeri din d-1, alegerile reliefului și tăierea plăcii 18, rândul editabil al finisării și al
  degroșării, Escape în cele șase ferestre, feliile frezelor (16.A↑d–g), cele două alegeri mai vechi cu
  recomandarea aplicată, proba pe mașină a centrului foii, cele patru întrebări din auditul elicelor, arhivarea
  sesiunii elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în
  `main`”, meniul de sus la 320 px la atingere.
- 26.11.2026, dimineața (a patruzeci și noua unire din cloud): **curățenia vizuală a ferestrei „Exportă G-code”
  (28.8↑k), unită în `main`** (sesiunea principală, ramura `unire-2611h`, din `c1d1c81d`). Linia exportului, ramura
  `wip/28.8-export`, `d14f83cb`, PR-ul `AndreiBesliu/cvs2#56` (ADR 0291; constatările 8, 10, 11, 12, 16, 17 și 21
  ale auditului), unită în `3cdd23f5`: rândurile listei nu se mai strâng una peste alta (cu „A mea”, sau la
  1280 × 720); căsuța fiecărei bife stă lângă eticheta ei; la fundul plat, lista „Din frezele mele” stă pe rândul
  ei, iar numărul, diametrul și pasul pe un singur rând; „și tăieturile cât foaia” se arată doar cu o supracursă
  peste 0; desenul Z0 arată golul incrustației și tăietura „cât foaia” doar când există; la freza în V, diametrul e
  desenat sub vârf; în engleză, titlurile grupurilor sunt Cut type, Clearing, Descent, Rest machining; un text de
  peste 160 de caractere își arată prima propoziție și „…”, cu „Mai mult” alături. **Programul, documentul (v30)
  și serverul nu se schimbă**; otrăvurile 17 / 17. O probă mai veche a liniei incrustațiilor verifica „nicio bifă”
  înainte să se încarce fereastra, deci trecea oricum (otrava B02 din `12.1f-4.py` scăpa): proba așteaptă acum
  câmpul supracursei. Ramura avea `main` `c1d1c81d`, iar `main` nu se mișcase: **arborele unirii e chiar al lui
  `d14f83cb`** (`git diff` gol), deci felia a intrat pe porțile lui, fără alt complet: completul 45756457933, verde
  la prima trecere (57 min): unit 10 719 / 0 (12 sărite, pe Linux), e2e 945 / 945, funcțiile pe emulatoare
  136 / 136, paginile 60 / 60; rapidul 45756450864, verde; pornirea 111,6 kB (plafonul 125; cu ușa 116,8, cu
  Atelierul 117,1), **totalul 919,2 / 1 000 kB** (+0,5), `/admin` 138,3 / 200, contul 30,2 / 32. **Lotul 42
  (degroșarea reliefului, cotele d-2 și d-3, greșelile ferestrei exportului) e pe test din 26.11, 06:47**
  (`9edf9ae0`; completul pe `main` 45751184091, verde: unit 10 701 / 0, e2e 928 / 928, funcțiile pe emulatoare
  136 / 136, paginile 60 / 60; proba de fum, bună); lotul 43 (ornamentul cu nume și brăduțul LEGO, `c1d1c81d`) e în
  drum, iar felia aceasta pleacă după el (lotul 44). **O alegere a owner-ului, lăsată lui de audit:** titlurile în
  română ale grupurilor „Ce tăiere”, „Cum golește” și „Cum coboară”; linia recomandă „Tăietura”, „Golirea” și
  „Coborârea”; până la cuvântul lui rămân cum sunt. La linii, în lucru: exportul (28.8↑l, tastatura și cititorul de
  ecran), atelierul (3.Cf-2, orientarea de mână pe trei axe, 18.39.0, de raportat). **La owner:** titlurile
  grupurilor exportului, constatarea 14, de încercat și de tipărit decorațiunile (și ornamentul cu nume și brăduțul
  LEGO), pachetul Easy 3Draw (553,0 kB), întrebarea 10 a cotelor și cele două alegeri din d-1, alegerile reliefului
  și tăierea plăcii 18, rândul editabil al finisării și al degroșării, Escape în cele șase ferestre, feliile
  frezelor (16.A↑d–g), cele două alegeri mai vechi cu recomandarea aplicată, de încercat „Modelul” din Easy 3Draw,
  proba pe mașină a centrului foii, cele patru întrebări din auditul elicelor, arhivarea sesiunii elicelor,
  verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la
  320 px la atingere.
- 26.11.2026, dimineața (a patruzeci și opta unire din cloud): **ornamentul cu nume (3.Cl-3) și brăduțul LEGO
  (3.Cl-4) din atelierul Easy 3Draw, unite în `main`** (sesiunea principală, ramura `unire-2611g`, din `9edf9ae0`).
  Linia atelierului, ramura `wip/3.Xh-biblioteca-ui`, `b71c3c98`, PR-ul `AndreiBesliu/cvs2#55` (ADR 0285), unite
  în `474b76fc`. **3.Cl-3**, a cincea piesă a filei „Crăciun”: o etichetă, un glob, o inimă sau o stea cu un nume
  scris cu majuscule, pe un rând, cât încape de mare (cel mult 16 semne), în relief (pentru două culori), adâncit
  sau decupat, cu punți la semnele cu ochi; fontul e al motorului, dintr-o singură linie, fără niciun fișier de font
  în pachet (Easy 3Draw 18.37.0; otrăvurile 116 / 116 și 8 / 8). **3.Cl-4**, a șasea piesă: brăduțul LEGO, din
  etaje (trunchiuri de con cu marginea zimțată sau netedă, de 4, 6, 8 sau 10 știfturi, cu patru știfturi sus și
  locașul lor dedesubt) și steaua de vârf, cu „Fă brăduțul”, care pune în listă trunchiul, etajele, vârful și
  steaua (**Easy 3Draw 18.38.0**, 553,0 kB; otrăvurile 75 / 75 și 8 / 8). **Cu ele, ADR 0285 (decorațiunile de
  Crăciun) are toate cele patru felii făcute.** Abaterile de la ADR, scrise în el: doar majuscule, pe un singur
  rând; brăduțul plat cu nume nu e în felie; brăduțul asamblat se vede piesă cu piesă (ca asamblare întreagă în
  „Modelul”, după 3.Cg). Găsite de probe și reparate în felii: Cavalier dă rezultate greșite, fără nicio eroare,
  pe arce de peste o jumătate de cerc (decalarea cifrei 2 ieșea goală, unirea inimii cu tija ei ieșea greșit, un
  „S” ieșea din etichetă), deci arcele se împart acum în sferturi; locașul etajului ținea știftul dintr-o singură
  parte, iar cuiul stelei era pătrat, deși era declarat „bară”. Doar pachetul extensiei se schimbă; nimic pe
  server; documentul rămâne v30. Ramura avea `main` `9c728412`; de atunci `main` primise relieful, cotele și
  exportul (cod al aplicației), deci unirea și-a făcut completul ei. Ciocnirile: DEVLOG și dicționarul
  traducerilor roadmap-ului (ambele rânduri, în ordinea cheilor). Porțile unirii, în CI, pe `474b76fc` (completul
  45750142136, verde la prima trecere, 58 min): unit 10 714 / 0 (12 sărite, pe Linux), e2e 937 / 937, funcțiile pe emulatoare 136 / 136, paginile 60 / 60; rapidul,
  verde pe `474b76fc`; completul liniei, verde pe `b71c3c98` (45742415047); aplicația, neschimbată de felii:
  pornirea 111,6 kB (plafonul 125; cu ușa 116,8, cu Atelierul 117,1), totalul 918,7 / 1 000 kB, `/admin`
  138,3 / 200, contul 30,2 / 32.
  Pe test e `9c728412` (lotul 41); lotul 42 (`9edf9ae0`: relieful, cotele, exportul) e în drum, cu completul pe
  `main` în lucru, iar lotul acesta pleacă după el (lotul 43).
  Completul unirii cotelor singure (45742512400, pe `67dfb777`), care rula la unirea a patruzeci și șasea,
  a ieșit și el verde, la 05:46, după 79 de minute (unit 10 693 / 0, e2e 923 / 923, funcțiile pe emulatoare 136 / 136, paginile 60 / 60). De urmărit: `extensii.stari.spec.ts:349` a căzut o dată la linie, local, sub încărcare, și a
  trecut la reluare; în CI a trecut. La linii, în lucru: atelierul (3.Cf-2, orientarea de mână pe trei axe),
  exportul (28.8↑k, curățenia vizuală). **La owner:** de încercat și de tipărit un ornament cu nume (unul în
  relief, în două culori, și unul decupat) și brăduțul LEGO, pe lângă celelalte decorațiuni; pachetul Easy 3Draw,
  acum 553,0 kB (pragul din ADR 0284 era 0,5 MB); constatarea 14 a exportului, întrebarea 10 a cotelor și cele două
  alegeri din d-1, alegerile reliefului și tăierea plăcii 18, rândul editabil al finisării și al degroșării, Escape
  în cele șase ferestre, feliile frezelor (16.A↑d–g), cele două alegeri mai vechi cu recomandarea aplicată, de
  încercat „Modelul” din Easy 3Draw, proba pe mașină a centrului foii, cele patru întrebări din auditul elicelor,
  arhivarea sesiunii elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește
  în `main`”, meniul de sus la 320 px la atingere.
- 26.11.2026, dimineața (a patruzeci și șaptea unire din cloud): **greșelile ferestrei „Exportă G-code”, pe înțeles
  (28.8↑j), unite în `main`** (sesiunea principală, ramura `unire-2611f`, peste unirile reliefului și cotelor). Linia
  exportului, ramura `wip/28.8-export`, `c0a59b6c`, PR-ul `AndreiBesliu/cvs2#54` (ADR 0291, răspunsurile 2a și 4a ale
  owner-ului; constatările 5, 6, 7 și 15 ale auditului), unită în `93ff3b29`: lângă „T{n} are două freze”, butonul
  **„Dă-i T{n}”** îi dă frezei alt număr (al aceleiași freze, cât numărul ei e curat, altfel cel mai mic liber,
  printre toate frezele ferestrei, și ale reliefului), iar roșii sunt doar frezele cu numărul ciocnit; numărul
  sculei, diametrul, unghiul V, adâncimea și pasul își spun fiecare greșeala, cu marginile lor; cu setările GRBL din
  fabrică, avansul peste viteza maximă e o notă, iar avertismentul rămâne doar față de `$$`-ul lipit; refuzurile
  calculului spun numele elementelor în locul id-urilor, cu virgula în română și cu „Du-mă la …” la operația
  primului element numit. **Programul, octet cu octet**; documentul rămâne v30; nimic pe server; otrăvurile
  16 / 16. Linia își adusese `main` `9c728412` și avea porțile verzi pe `c0a59b6c`; înaintea ei raportaseră relieful
  și cotele, deja în CI pe ramurile lor de unire, deci s-a unit peste ele, cu completul ei, fără nicio ciocnire.
  Porțile unirii, în CI, pe `93ff3b29` (completul 45742818700, verde la prima trecere, 62 min): unit 10 701 / 0 (12 sărite, pe Linux), e2e 928 / 928,
  funcțiile pe emulatoare 136 / 136, paginile 60 / 60; rapidul, verde pe `93ff3b29`; completul liniei, verde pe
  `c0a59b6c` (45736014907); pornirea 111,6 kB (plafonul 125; cu ușa 116,8, cu Atelierul 117,1), **totalul
  918,7 / 1 000 kB**, `/admin` 138,3 / 200, contul 30,2 / 32. Pe test e `9c728412` (lotul 41); degroșarea
  reliefului, cotele d-2 și d-3 și felia aceasta pleacă acum, într-o singură publicare (lotul 42). **Rămâne, la
  sesiunea principală:** numele elementelor își scriu încă numerele cu punct („dreptunghi 100.00 × 60.00”), deci un
  refuz le are lângă numerele cu virgulă ale lucrării (constatarea 14 a auditului, `src/app/descriereElement.ts`): o
  felie mică, la cuvântul owner-ului. La linii, în lucru: exportul (28.8↑k, curățenia vizuală; apoi l), atelierul
  (3.Cl-3, ornamentul cu nume, 18.37.0). **La owner:** constatarea 14, întrebarea 10 a cotelor și cele două alegeri
  din d-1, alegerile reliefului și tăierea plăcii 18, de tipărit decorațiunile, rândul editabil al finisării și al
  degroșării, Escape în cele șase ferestre, feliile frezelor (16.A↑d–g), cele două alegeri mai vechi cu
  recomandarea aplicată, de încercat „Modelul” din Easy 3Draw, proba pe mașină a centrului foii, cele patru
  întrebări din auditul elicelor, pachetul Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor, verificarea
  juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la
  atingere.
- 26.11.2026, dimineața (a patruzeci și șasea unire din cloud): **„Fă desen din cotă” (10.4↑d-2) și cotele în raportul
  foilor (10.4↑d-3), unite în `main`** (sesiunea principală, ramura `unire-2611e`, peste unirea reliefului). Linia
  cotelor, ramura `wip/10.4-cote`, `fc1d28a4`, PR-ul `AndreiBesliu/cvs2#52` (ADR 0330 §7, §8; pornite la „ok,
  porneste 10.4↑d si 18.1↑d” al owner-ului), unite în `67dfb777`. **10.4↑d-2:** în panoul cotei alese, butonul „Fă
  desen din cotă” face din desenul ei (liniile, capetele, cifrele) o piesă nouă, fără operații, exact unde era cota;
  cu bifa „Șterge cota”, cota pleacă în același pas de anulare. „Cotele nu ajung niciodată în program” rămâne:
  desenul fără rol nu se taie (aceiași octeți), iar cu un rol pe linie, pus de om, taie linia cotei; otrăvurile
  16 / 16. **10.4↑d-3:** în raportul foilor, bifa „Cu cotele (N)”, doar când o foaie are cote, cu implicitul din
  Setări › Cotele › Raportul foilor (oprit); bifată, desenul fiecărei foi le arată cu culoarea și cifrele
  exportului; oprită, desenul de dinainte, octet cu octet; tabelele și CSV-ul, neschimbate; otrăvurile 20 / 20.
  **Cu ele, felia 10.4↑d e încheiată**, iar din ADR 0330 rămân doar cele lăsate „mai târziu”, la cuvântul
  owner-ului: toleranțele (±0,1), lungimea unui arc sau a unui contur, cota între două foi, setările sincronizate
  în cont. Documentul rămâne v30 (cotele stau pe foaie); nimic pe server. **O alegere a owner-ului, cu recomandarea
  liniei aplicată (întrebarea 10):** în desenul din raport, cotele sunt mărite cât să se citească (cifrele, cel
  puțin a 60-a parte din latura mare a foii), cu desenul pe tot rândul; alternativa: la mărimea adevărată, ca în
  fișier. Linia își adusese `main` `9c728412` și avea porțile verzi pe `fc1d28a4`; între raportul ei și unire a
  raportat și relieful, care era deja în CI pe ramura lui de unire, deci cotele s-au unit peste el (relieful a
  intrat în `main` la 05:09). Ciocnirea, doar în DEVLOG. **Porțile:** completul unirii cotelor singure
  (45742512400, pe `67dfb777`) a nimerit un runner lent (pasul rapid a ținut peste 40 de minute) și rula încă la
  unire; cotele au intrat pe completul unirii de deasupra, `93ff3b29`, care le cuprinde, cu exportul (completul
  45742818700, verde la prima trecere, 62 min): unit 10 701 / 0 (12 sărite, pe Linux), e2e 928 / 928, funcțiile pe emulatoare 136 / 136, paginile 60 / 60;
  rapidul, verde pe `67dfb777` și pe `93ff3b29`; completul liniei, verde pe `fc1d28a4` (45735958188); cu exportul,
  pornirea 111,6 kB (plafonul 125; cu ușa 116,8, cu Atelierul 117,1), **totalul 918,7 / 1 000 kB**,
  `/admin` 138,3 / 200, contul 30,2 / 32.
  Pe test e `9c728412` (lotul 41); degroșarea reliefului, feliile acestea și 28.8↑j pleacă acum, într-o
  singură publicare (lotul 42).
  **Linia cotelor și linia reliefului n-au altă felie pornită.** La linii: exportul (28.8↑j) a intrat odată cu
  ele (decizia de deasupra); în lucru, atelierul (3.Cl-3, ornamentul cu nume, 18.37.0). **La owner:** întrebarea 10 a cotelor și cele două
  alegeri din d-1, alegerile reliefului și tăierea plăcii 18, de tipărit decorațiunile, rândul editabil al
  finisării și al degroșării, Escape în cele șase ferestre, feliile frezelor (16.A↑d–g), cele două alegeri mai
  vechi cu recomandarea aplicată, de încercat „Modelul” din Easy 3Draw, proba pe mașină a centrului foii, cele
  patru întrebări din auditul elicelor, pachetul Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor,
  verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la
  320 px la atingere.
- 26.11.2026, spre dimineață (a patruzeci și cincea unire din cloud): **degroșarea reliefului (18.1↑d-1, cu documentul
  v30) și fișa plăcii reliefului (18.1↑d-2), unite în `main`** (sesiunea principală, ramura `unire-2611d`, din
  `9c728412`). Linia reliefului, ramura `wip/18.1-relief`, `2b38215a` (d-1 e `4381cc92`), PR-ul
  `AndreiBesliu/cvs2#51` (ADR 0313, propus de linie, în cadrul ADR 0310 §4, §6; pornită la „ok, porneste 10.4↑d si
  18.1↑d” al owner-ului), unite în `3d0d0c15`. **18.1↑d-1:** o piesă-relief primește în Tăierea rolul „Relief 3D”:
  întâi degroșarea cu freza plată, în trepte pe Z cel mult cât pasul, pe liniile finisării, cu un adaos lăsat
  finisării (implicit 0,5 mm, ținut în orice direcție, nu doar pe verticală), apoi finisarea; în ordinea automată vin
  degroșările, apoi finisările, apoi tăieturile; în fereastra exportului, degroșarea are rândul ei, doar de citit.
  **Mișcă mașina**, deci oracolul a fost scris întâi (`test/oracles/relief3d.ts`: adaosul în 3D, podeaua, pasul pe
  material, simulatorul de material pe operații la rând); otrăvurile 43 / 43. **Documentul trece pe v30** (operația
  `degrosare`, cu câmpul ei: `adaos`, `unghi`, `margine`, `planZero`; migrarea schimbă doar numărul): **un câmp nou
  ia de acum v31**, iar numărul îl dă sesiunea principală, la cerere. **Două defecte găsite de linie pe G-code-ul
  plăcii și reparate în felie, cu probele scrise întâi:** (1) o mutare de tăiere care cobora abrupt mergea cu
  avansul de tăiere, și la finisarea din 18.1↑c (la începutul fiecărei linii, 3,5 mm aproape vertical cu F1000);
  acum merge cu avansul de plonjare, iar drumul finisării rămâne același (se schimbă doar F-ul acelor mutări;
  completare în ADR 0312); (2) cu peretele păstrat, lângă pereții paraleli cu liniile rămânea o fâșie de până la un
  pas lateral peste adaos; acum liniile stau pe zona în care freza are voie. **18.1↑d-2:** fișa plăcii 18
  (`docs/etape/placa-18.md`), pregătită fără mașină: MDF de 18 mm, T1 plata Ø6 (degroșarea), T2 bila Ø6
  (finisarea), cu generatorul și fișierele de aur în `test/placi/placa-18/` și cotele prezise de oracolul
  simulării; otrăvurile 10 / 10. Nimic pe server. Între raport și unire, `main` primise lotul cu globul și cotele
  (cod al aplicației), deci unirea și-a făcut completul ei; ciocnirea, doar în DEVLOG. Porțile unirii, în CI, pe
  `3d0d0c15` (completul 45740693114, verde la prima trecere, 57 min): unit 10 684 / 0 (12 sărite, pe Linux), e2e 919 / 919, funcțiile pe emulatoare 136 / 136,
  paginile 60 / 60; rapidul, verde pe `3d0d0c15`; completele liniei, verzi (`4381cc92`: 45731673147; `2b38215a`:
  45733724086); pornirea 111,4 kB (plafonul 125; cu ușa 116,7, cu Atelierul 117,0), **totalul 912,6 /
  1 000 kB**, `/admin` 138,3 / 200, contul 30,2 / 32.
  **Lotul 41 (globul de Crăciun, Easy 3Draw 18.36.0, și cotele în lanț) e pe test din 26.11, 04:35**
  (`9c728412`; completul pe `main` 45736916608, verde; proba de fum, bună); lotul acesta pleacă împreună cu cotele
  (10.4↑d-2, d-3) și cu exportul (28.8↑j), într-o singură publicare (lotul 42).
  **Nedovedit fără mașină:** lemnul rămas după degroșare, suprafața finisată față de model, timpul: le măsoară
  placa 18, tăiată de owner. **Alegerile owner-ului, cu recomandarea liniei aplicată (ADR 0313 §8):** (1) strategia
  degroșării: trepte Z pe liniile finisării, cu panta urmată pe adaos (altfel: trepte curate, sau inele ca la
  buzunar); (2) adaosul implicit 0,5 mm (altfel 0,3 sau 1); (3) freza degroșării, doar plată (altfel și bila);
  (4) finisarea pusă de mână înaintea degroșării aceluiași relief: avertisment (altfel bifă sau refuz);
  (5) finisarea după degroșare pornește tot de la fața plăcii (altfel o felie care sare trecerile din aer); (6) pe
  placa 18, liniile finisării la 1,5 mm, ca să se vadă și să se măsoare creasta, 0,095 (altfel 0,6, o finisare de
  lucru, cu creasta de 0,015, greu de măsurat). **A șaptea, nepornită:** cu liniile aliniate (0° / 90°), pasul
  lateral al finisării se rotunjește la cel mai apropiat număr de celule, deci și în sus (2,4 devine 2,5, cu
  avertisment), iar creasta iese mai mare decât cea cerută; linia recomandă rotunjirea în jos, o felie mică, la
  cuvântul owner-ului. La linii: cotele (10.4↑d-2 și d-3) și exportul (28.8↑j) au raportat și sunt în CI, pe ramuri
  de unire puse peste aceasta; în lucru, atelierul (3.Cl-3, ornamentul cu nume, 18.37.0). **La owner:** alegerile
  reliefului și tăierea plăcii
  18, cele două alegeri ale cotelor, de tipărit decorațiunile, rândul editabil al finisării și al degroșării,
  Escape în cele șase ferestre, feliile frezelor (16.A↑d–g), cele două alegeri mai vechi cu recomandarea aplicată,
  de încercat „Modelul” din Easy 3Draw, proba pe mașină a centrului foii, cele patru întrebări din auditul
  elicelor, pachetul Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor, verificarea juridică (GDPR) a
  utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la atingere.
- 26.11.2026, noaptea (a patruzeci și patra unire din cloud): **globul de Crăciun din atelierul Easy 3Draw (3.Cl-2) și
  cotele în lanț și de la o linie de bază, cu „Cotează selecția” (10.4↑d-1), unite în `main`**, în lot (sesiunea
  principală, ramura `unire-2611c`, din `7a754885`). **3.Cl-2** (linia atelierului, ramura `wip/3.Xh-biblioteca-ui`,
  `af1f046f`, PR-ul `AndreiBesliu/cvs2#53`; ADR 0285), unită în `b6c9998d`: a patra piesă a filei „Crăciun”, globul:
  un disc cu căpăcel și inel, cu dungi, zigzag sau stele, decupate ori în relief (pentru două culori: editorul spune
  la ce înălțime se schimbă filamentul), sau din două discuri îmbinate în cruce; **Easy 3Draw 18.36.0** (540,9 kB);
  otrăvurile 66 / 66 și 10 / 10. Găsit de probă și reparat în felie: discul ieșea din 48 de laturi, deci colțuros
  la diametre mari; arcele mari ale decorațiunilor se fac acum din laturi fine, iar piesele de dinainte ies la fel.
  Doar pachetul extensiei se schimbă. **10.4↑d-1** (linia cotelor, ramura `wip/10.4-cote`, `93017b3b`, PR-ul
  `AndreiBesliu/cvs2#52`; ADR 0330 §4; pornită la „ok, porneste 10.4↑d si 18.1↑d” al owner-ului), unită în
  `57888ad8`: în unealta Cote, felurile **Lanț** (fiecare cotă pleacă din capătul celei dinainte) și **Linie de
  bază** (toate pleacă din primul punct, cu liniile la un pas una de alta): fiecare clic pune o cotă, iar Esc
  încheie seria; în meniul de clic dreapta, **„Cotează selecția”**: lățimea și înălțimea fiecărei piese alese,
  într-un singur pas de anulare. Cotele stau tot pe foaie: documentul rămâne v29; nimic pe server; otrăvurile
  27 / 27. Felia d s-a împărțit în trei: d-2 („Fă desen din cotă”) și d-3 (cotele în raportul foilor) sunt pe
  ramură, de raportat. **Două alegeri ale owner-ului, cu recomandarea liniei aplicată:** pasul liniilor de bază e
  de două înălțimi de cifră (7 mm la cifrele de 3,5 mm), fără setare (alternativa: o setare de 2–30 mm); „Cotează
  selecția” stă în meniul de clic dreapta, fiindcă în bara de sus nu mai încăpea la 1280 px cu fontul lat
  (alternativa: și în „Caută o comandă”, cu ~0,1 kB în pornire). Ramurile aveau `main` `554b72cb` (atelierul) și
  `a4d86d53` (cotele); de atunci `main` primise 28.8↑i, deci lotul și-a făcut completul lui. Ciocnirile, doar în
  DEVLOG. Porțile lotului, în CI, pe `57888ad8` (completul 45726695789, verde la prima trecere, 75 min): unit 10 638 / 0 (12 sărite, pe Linux), e2e
  911 / 911, funcțiile pe emulatoare 136 / 136, paginile 60 / 60; rapidul, verde pe `57888ad8`; completele liniilor,
  verzi (`af1f046f`: 45718312313; `93017b3b`: 45715926768); pornirea 111,4 kB (plafonul 125; cu ușa 116,5,
  cu Atelierul 116,9), **totalul 910,7 / 1 000 kB**, `/admin` 138,3 / 200, contul 30,2 / 32.
  **Lotul 40 (28.8↑i, viteza ferestrei exportului) e pe test din 26.11, 03:15** (`7a754885`;
  completul pe `main` 45727537251, verde; proba de fum, bună); lotul acesta pleacă acum (lotul 41).
  La linii, în lucru: exportul (28.8↑j, greșelile pe înțeles), cotele (10.4↑d-2 și d-3, de raportat), atelierul
  (3.Cl-3, ornamentul cu nume, 18.37.0), relieful (18.1↑d, cu v30). **La owner:** cele două alegeri ale cotelor, de
  tipărit decorațiunile (un glob decupat și unul în relief, în două culori), rândul editabil al finisării, Escape
  în cele șase ferestre, feliile frezelor (16.A↑d–g), cele două alegeri mai vechi cu recomandarea aplicată, de
  încercat „Modelul” din Easy 3Draw, proba pe mașină a centrului foii, cele patru întrebări din auditul elicelor,
  pachetul Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor, verificarea juridică (GDPR) a utilizării
  aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la atingere.
- 26.11.2026, noaptea (a patruzeci și treia unire din cloud): **viteza ferestrei „Exportă G-code” (28.8↑i), unită în
  `main`** (sesiunea principală, ramura `unire-2611b`, din `554b72cb`). Linia exportului, ramura `wip/28.8-export`,
  `8c309846`, PR-ul `AndreiBesliu/cvs2#49` (ADR 0291 §1, răspunsul 1a al owner-ului; constatarea 4 a auditului),
  unită în `953205a8`: peste 12 operații, fereastra randează doar fișele din jurul panoului, pe cea curentă cu
  vecinele ei și pe cea cu focusul; restul își țin locul, cu titlul și înălțimea măsurată, deci lista, derularea și
  „Du-mă la …” le găsesc; rândurile listei nu se mai randează la fiecare tastă. Până la 12 operații, fereastra
  rămâne cum era. Măsurat de linie, pe 150 de operații: deschiderea 9,7 s → ~0,5 s (următoarele ~0,15 s), o tastă
  96 ms → ~10 ms, fișele randate 150 → 3, nodurile 37 800 → 2 667. **Programul, documentul și serverul nu se
  schimbă** (documentul rămâne v29). Otrăvurile 10 / 10. **Drumul până în `main`:** primul complet al liniei a
  căzut la proba de viteză (1 159 ms la pragul de 1 s): timpul era citit pe treptele de așteptare ale lui `expect`
  din Playwright; linia a mutat judecata pe numărători (fișele randate, nodurile) și pe timpul măsurat în pagină,
  cu cea mai bună încercare, și a găsit apoi, sub suprasarcină, un defect adevărat: `content-visibility` pe
  rândurile listei le dădea înălțimea 0 departe de vedere, deci un clic pe un rând de departe cădea pe listă (4 din
  64 de rulări); scos, cu proba lui. Completul liniei, verde de două ori pe `8c309846` (45704990640, 45705182587).
  După commit-ul verificat de linie, `main` primise 3.Cl-1 (extensia și probele ei), deci arborele unirii nu era al
  niciunui commit verificat și și-a făcut completul lui. Unirea, fără nicio ciocnire. Porțile unirii, în CI, pe
  `953205a8` (completul 45714218828, verde la prima trecere, 60 min): unit 10 617 / 0 (12 sărite, pe Linux), e2e
  903 / 903, funcțiile pe emulatoare 136 / 136, paginile 60 / 60; rapidul, verde pe `953205a8`; pornirea 111,4 kB
  (plafonul 125; cu ușa 116,5, cu Atelierul 116,9), **totalul 909,4 / 1 000 kB** (+0,3), `/admin` 138,3 / 200,
  contul 30,2 / 32. **Lotul 39 (decorațiunile de Crăciun) e pe test din 26.11, 01:43** (`554b72cb`; completul pe
  `main` 45712796123, verde; proba de fum, bună); 28.8↑i pleacă acum (lotul 40). **Schema:** linia reliefului a
  luat v30 pentru degroșare (operația `degrosare`, ADR 0313, propus de ea), deci **un câmp nou pe altă linie ia
  v31**. La linii, raportate gata, pentru lotul următor: atelierul (3.Cl-2, globul de Crăciun, Easy 3Draw 18.36.0,
  `AndreiBesliu/cvs2#53`) și cotele (10.4↑d-1: lanțul, linia de bază, „Cotează selecția”, `AndreiBesliu/cvs2#52`);
  în lucru: exportul (28.8↑j, greșelile pe înțeles; apoi k, l), relieful (18.1↑d), cotele (10.4↑d-2, d-3),
  atelierul (3.Cl-3, ornamentul cu nume). **La owner:** de tipărit decorațiunile, rândul
  editabil al finisării, Escape în cele șase ferestre, feliile frezelor (16.A↑d–g), cele două alegeri cu
  recomandarea aplicată, de încercat „Modelul” din Easy 3Draw, proba pe mașină a centrului foii, cele patru
  întrebări din auditul elicelor, pachetul Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor, verificarea
  juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la
  atingere.
- 26.11.2026, noaptea (a patruzeci și doua unire din cloud): **decorațiunile de Crăciun din atelierul Easy 3Draw:
  fulgul, steaua și brăduțul (3.Cl-1), unite în `main`** (sesiunea principală, ramura `unire-2611a`, din
  `ca38f215`). Linia atelierului, ramura `wip/3.Xh-biblioteca-ui`, `42775bb0`, PR-ul `AndreiBesliu/cvs2#50` (ADR
  0285, acceptat de owner pe 25.11, în sesiunea liniei: „Mergem cu recomandarile”, 1a–4a; la cererea lui din sesiunea
  principală, „Vreau ca sesiunea care lucreaza la plugin, sa faca si decoratiuni de craciun pentru imprimanta”),
  unită în `41b1fb6f`: fila nouă „Crăciun” a atelierului, cu trei piese plate, tipărite culcate, fără suport: fulgul
  de zăpadă (șase brațe, cu perechi de ramuri; șase gata făcuți și „Alt fulg”), steaua (5–8 colțuri; plină, contur
  sau în relief) și brăduțul (de agățat sau în picioare, din două plăci cu fante, tipărite alături); agățătoarea e
  inelul sau gaura de 2,5 mm de lângă vârf, iar unde gaura nu încape, piesa primește inelul, cu un mesaj. **Easy
  3Draw 18.35.0** (536,8 kB); otrăvurile 119 / 119 și 13 / 13. Găsite de probe și reparate în felie: gâtul dintre
  inel și brațul fulgului ieșea sub linia de 1,2 mm; gaura de agățat a unui brad mic își găsea loc deasupra
  trunchiului, deci bradul ar fi atârnat cu vârful în jos. Doar pachetul extensiei se schimbă; nimic pe server;
  documentul rămâne v29. Ramura avea `main` `a4d86d53`, iar de atunci `main` a primit doar documente, deci
  **arborele unirii are exact codul lui `05e2dffb`** (`git diff` gol în afara fișierelor `.md`), pe care a rulat
  completul liniei, și a intrat pe porțile lui, fără alt complet: completul 45700790804, verde la prima trecere
  (57 min): unit 10 617 / 0 (12 sărite, pe Linux), e2e 898 / 898, funcțiile pe emulatoare 136 / 136, paginile
  60 / 60; rapidul, verde pe `05e2dffb` și pe `42775bb0`; aplicația, neschimbată de felie: pornirea 111,4 kB
  (plafonul 125; cu ușa 116,5, cu Atelierul 116,9), totalul 909,1 / 1 000 kB, `/admin` 138,3 / 200, contul
  30,2 / 32. Ciocnirea, doar în DEVLOG. Pe test e `c9911c14` (lotul 38, din 25.11, 23:28: tot ce era în `main`
  până acum); 3.Cl-1 pleacă acum (lotul 39). La linii, în lucru: atelierul (3.Cl-2, globul și relieful pe două
  înălțimi; apoi 3.Cl-3, 3.Cl-4), exportul (28.8↑i, viteza ferestrei: proba de viteză refăcută pe numărători, cu
  două complete în lucru), relieful (18.1↑d, oracolul degroșării), cotele (10.4↑d). **La owner:** de tipărit
  decorațiunile, rândul editabil al finisării, Escape în cele șase ferestre, feliile frezelor (16.A↑d–g), cele
  două alegeri cu recomandarea aplicată, de încercat „Modelul” din Easy 3Draw, proba pe mașină a centrului foii,
  cele patru întrebări din auditul elicelor, pachetul Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor,
  verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la
  320 px la atingere.
- 25.11.2026, noaptea: **10.4↑d și 18.1↑d, pornite** („ok, porneste 10.4↑d si 18.1↑d”, în sesiunea principală, la
  23:37, după publicarea lotului 38, la lista cu ce aștepta de la owner). Sesiunea principală le-a scris celor două
  linii pe 26.11, la 00:08. **10.4↑d** (linia cotelor; ADR 0330): lanțul și linia de bază, „Cotează selecția”, „Fă
  desen din cotă”, cotele în raportul foilor: ultima felie a cotelor. Cotele stau tot pe foaie, fără schemă nouă;
  „cotele nu ajung niciodată în program” rămâne, iar „Fă desen din cotă” e un pas vizibil al omului, într-un pas de
  anulare. **18.1↑d** (linia reliefului; ADR 0310): degroșarea reliefului, apoi fișa plăcii reliefului. Mișcă
  mașina, deci oracolul întâi (`test/oracles/relief3d.ts`): nicio scobitură în model, cu adaosul lăsat finisării;
  niciodată mai adânc decât pasul pe trecere; materialul rămas finisării. Felul nou își spune locul în `catFoaia` și
  în ordinea tăierii (degroșarea înaintea finisării aceluiași relief). **Documentul: v30 e ținut pentru
  degroșare**, dacă cere un câmp sau un fel nou de operație; linia spune de îndată dacă îl folosește. **Rândul
  editabil al finisării din fereastra exportului nu e pornit** de acest cuvânt: rămâne la owner. Amândouă: proba
  întâi, creșterea de mărime spusă în raport, un singur commit raportat, cu porțile verzi; unirea, la raport. Linia
  exportului lucrează în aceeași fereastră (28.8↑i), deci cine raportează al doilea aduce `main` întâi. O alegere
  care e a owner-ului (de pildă strategia degroșării și adaosul implicit) se pune grupat, cu recomandarea în față,
  iar linia merge înainte cu recomandarea. **Rămân la owner:** rândul editabil al finisării, Escape în cele șase
  ferestre, feliile frezelor (16.A↑d–g), cele două alegeri cu recomandarea aplicată, de încercat „Modelul” din Easy
  3Draw (acum și alipirea), proba pe mașină a centrului foii, cele patru întrebări din auditul elicelor, pachetul
  Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor, verificarea juridică (GDPR) a utilizării aplicației
  înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la atingere.
- 25.11.2026, seara (a patruzeci și una unire din cloud): **alipirea la prinderi în vederea „Modelul” a atelierului
  Easy 3Draw (3.Cf-1), unită în `main`** (sesiunea principală, ramura `unire-2511ac`, din `5649067c`). Linia
  atelierului, ramura `wip/3.Xh-biblioteca-ui`, `6b093a98`, PR-ul `AndreiBesliu/cvs2#46` (ADR 0284, partea D, cu
  răspunsurile owner-ului din sesiunea liniei: întâi alipirea la prinderi; prinderea aleasă din puncte, în vederea
  3D, cu lista alături; piesa alipită urmează baza), unită în `02ac0715`: piesa aleasă din model își arată
  prinderile; una aleasă e ținta, iar „Alipește în model” pune piesa următoare pe ea și o leagă de bază, pe care o
  urmează la mutare și la rotire, în lanț; piesa prinsă are „Altă prindere”, „Alt loc pe bază”, „Rotește ↻”,
  „Glisează” (pe o tijă) și „Desprinde”. **Easy 3Draw 18.34.0** (524,4 kB); otrăvurile 132 / 132 și 13 / 13. 3.Cf
  s-a împărțit: 3.Cf-2 (orientarea de mână pe trei axe, pozițiile la jumătate de pas) rămâne, după decorațiunile de
  Crăciun. Doar pachetul extensiei se schimbă (și o opțiune a uneltei de otrăvuri, `E2E_BUILD = False`, pentru
  listele pluginului); nimic pe server; documentul rămâne v29. Ramura avea `main` `88771f12`; de atunci `main`
  primise finisarea reliefului și 28.8↑h (cod al aplicației), deci unirea și-a făcut completul ei. Ciocnirile, doar
  în DEVLOG și în indexul liniilor (rândul atelierului, al liniei). Porțile unirii, în CI, pe `02ac0715` (completul
  45683411511, verde la prima trecere, 57 min): unit 10 596 / 0 (12 sărite, pe Linux), e2e 890 / 890, funcțiile pe
  emulatoare 136 / 136, paginile 60 / 60; rapidul, verde pe `02ac0715`; completul liniei, verde pe `6b093a98`
  (45673012503); aplicația, neschimbată de felie: pornirea 111,4 kB (plafonul 125; cu ușa 116,5, cu Atelierul
  116,9), totalul 909,1 / 1 000 kB, `/admin` 138,3 / 200, contul 30,2 / 32. Pe test e `75bcf3fb` (lotul 36); lotul 37
  (`5649067c`: Escape în „Frezele mele”, finisarea reliefului, fereastra exportului „pe hârtie”) e în drum, cu
  completul pe `main` pornit la 21:24; 3.Cf-1 pleacă după el. La linii, în lucru: atelierul (3.Cl-1, fulgul, steaua
  și brăduțul, în fila „Crăciun”; 18.35.0), exportul (28.8↑i, viteza ferestrei). **La owner:** 18.1↑d și rândul
  editabil al finisării, 10.4↑d, Escape în cele șase ferestre, feliile frezelor (16.A↑d–g), cele două alegeri cu
  recomandarea aplicată, de încercat „Modelul” din Easy 3Draw (acum și alipirea), proba pe mașină a centrului foii,
  cele patru întrebări din auditul elicelor, pachetul Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor,
  verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la
  320 px la atingere.
- 25.11.2026, seara (a patruzecea unire din cloud): **fereastra exportului „pe hârtie” (28.8↑h, cu reparația
  28.8↑h-2), unită în `main`** (sesiunea principală, ramura `unire-2511ab`, din `e5c217b2`). Linia exportului, ramura
  `wip/28.8-export`, `985261ca`, PR-ul `AndreiBesliu/cvs2#44` (ADR 0291 §1, răspunsul 1a al owner-ului;
  constatările 1–3 ale auditului), unită în `7d74ade2`: desenele și notele fișei unei operații vin acum din
  funcțiile lucrării, socotite de aplicație (`src/app/hartieExport.ts`), nu din valorile scrise: cu supracursa prin
  foaie, 18 mm cu pasul 6 se desenează ca 4 treceri de 4,575 până la 18,3, ca în program; găurirea pe elice are
  desenul ei, fără câmpul ieșirii; un cerc pe care freza nu-l poate găuri e o greșeală lângă freză, cu freza minimă
  care merge, iar Exportă e oprit înainte de clic. **Programul rămâne octet cu octet** (aurul plăcilor și al
  atelierelor, corpusul CAM): regulile s-au mutat, cu aceleași calcule (`adancimiTreceri` în `src/cam/treceri.ts`,
  găurirea în `src/cam/gaurireFel.ts`, „cât foaia” în `catFoaia`). Otrăvurile 21 / 21, apoi 6 / 6 și una nouă pentru
  regula unită. **Drumul până în `main`:** raportată la 16:00 (`2ecd0054`); unirea de probă peste 16.A↑b-4 a căzut la
  proba ei nouă, de fiecare dată: „Du-mă la …” aducea doar capul fișei sus, iar cu „Scrisă de mână (ca „…”)” în
  listă greșeala ieșea din panou (măsurat în browser). Linia a reparat la cauză (28.8↑h-2: butonul aduce în vedere
  grupul primei greșeli și pune focusul pe câmpul greșit; proba, pe dreptunghiuri, la șase mărimi de fereastră).
  Raportată din nou la 19:44; peste finisarea reliefului, o ciocnire în CAM: regula „cât foaia” din
  `src/cam/prinFoaie.ts`, schimbată de amândouă liniile. Rezolvată de linia exportului într-un singur loc
  (`catFoaia`, cu finisarea înăuntru), cu proba scrisă întâi, în lucrare și pe hârtie, citită și de linia
  reliefului. Ramura avea unirea reliefului (`b35e2f75`), deci **arborele unirii are exact codul lui `985261ca`**
  (`git diff` gol în afara fișierelor `.md`) și a intrat pe porțile lui, fără alt complet: completul 45672890113,
  verde (unit 10 581 / 0, 12 sărite pe Linux; e2e 883 / 883; funcțiile pe emulatoare 136 / 136; paginile 60 / 60);
  rapidul, verde pe `985261ca`; pornirea 111,4 kB (plafonul 125; cu ușa 116,5, cu Atelierul 116,9), **totalul
  909,1 / 1 000 kB** (+1,7), `/admin` 138,3 / 200, contul 30,2 / 32. Documentul rămâne v29; nimic pe server. Pe test
  e `75bcf3fb` (lotul 36); 16.A↑b-7, finisarea reliefului și felia aceasta pleacă acum, într-o singură publicare
  (lotul 37). **Tot azi, în sesiunea liniei atelierului, owner-ul a acceptat ADR 0285 (decorațiunile de Crăciun din
  Easy 3Draw): „Mergem cu recomandarile”** (1a–4a): întâi fulgul, steaua și brăduțul (3.Cl-1), apoi globul și
  relieful pe două înălțimi (3.Cl-2), ornamentul cu nume, cu font dintr-o singură linie (3.Cl-3), brăduțul LEGO
  (3.Cl-4); o filă nouă, „Crăciun”; ornamentele sunt de sine stătătoare, de agățat. La linii: exportul (28.8↑i,
  viteza ferestrei), atelierul (3.Cf-1, alipirea la prinderi, raportată: își face completul unirii; apoi 3.Cl-1).
  **La owner:** 18.1↑d și rândul editabil al finisării, Escape în cele șase ferestre, 10.4↑d, feliile frezelor
  (16.A↑d–g), cele două alegeri cu recomandarea aplicată, de încercat „Modelul” din Easy 3Draw, proba pe mașină a
  centrului foii, cele patru întrebări din auditul elicelor, pachetul Easy 3Draw trecut de 0,5 MB, arhivarea
  sesiunii elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în
  `main`”, meniul de sus la 320 px la atingere.
- 25.11.2026, seara (a treizeci și noua unire din cloud): **finisarea reliefului (18.1↑c), unită în `main`, cu
  documentul v29** (sesiunea principală, ramura `unire-2511x`, peste `88771f12`). Linia reliefului, ramura
  `wip/18.1-relief`, `40c745f5`, PR-ul `AndreiBesliu/cvs2#39` (ADR 0310 §4–§6, §13; ADR 0312, forma în document),
  unită în `f7ca20b6`: o piesă-relief primește în Tăierea rolul „finisarea reliefului”; programul o taie cu freza
  bilă (sau cu plata, ori cu V-ul), pe linii paralele, în treceri pe Z cel mult cât pasul, ultima pe model, fără nicio
  scobitură în model (calculul pe câmpul conservativ, în workerul CAM). În fereastra exportului, finisarea are
  rândul ei, doar de citit, la locul ei în ordinea tăierii (în ordinea automată, întâi, înaintea oricărei tăieturi a foii), cu
  creasta pe plan calculată; vederea 3D arată „Tăiat” după finisare. **Mișcă mașina**, deci oracolul a fost scris
  întâi (`test/oracles/relief3d.ts`: freza coborâtă exact pe modelul exact, creasta, materialul rămas); otrăvurile
  45 / 45. **Documentul trece pe v29** (operația `finisare`, cu câmpul ei, și freza `{ tip: 'bila' }`; migrarea
  schimbă doar numărul): **un câmp nou ia de acum v30**, iar numărul îl dă sesiunea principală, la cerere. Nimic pe
  server. **Drumul până în `main`:** raportată întâi la 15:11, peste `2aaee0b4`; neunită atunci, fiindcă peste
  16.A↑b-4 o bilă din bibliotecă ar fi arătat în fereastra exportului ca o freză plată (lista dată notei bibliotecii
  îi pierdea forma). Linia a adus `main`, a ținut bilele afară din lista aceea (rândurile ferestrei n-au bile; o pază
  a compilatorului o ține și la „Pune-o înapoi în bibliotecă”) și a probat finisarea cu originea în centrul foii.
  Unirea, peste lotul cu 16.A↑b-6 și 10.4↑c-2, fără nicio ciocnire; apoi `main` adus cu 16.A↑b-7 (`b35e2f75`) și
  completul repornit, ca rularea să acopere exact ce intră. Porțile unirii, în CI, pe `b35e2f75` (completul
  45672724822, verde, 56 min): unit 10 577 / 0 (12 sărite, pe Linux), e2e 873 / 873, funcțiile pe emulatoare
  136 / 136, paginile 60 / 60; rapidul, verde pe `b35e2f75`; completul liniei, verde pe `dec06156` (45654203469);
  pornirea 111,4 kB (plafonul 125; cu ușa 116,5, cu Atelierul 116,8), **totalul 907,4 / 1 000 kB** (+10,8), `/admin`
  138,3 / 200, contul 30,2 / 32. Pe test e `75bcf3fb` (lotul 36, din 20:54); 16.A↑b-7 și finisarea pleacă împreună
  cu 28.8↑h, într-o singură publicare. **Nedovedit fără mașină:** creasta reală (raza adevărată a bilei, bătaia,
  încovoierea), suprafața tăiată față de model, timpul; placa de probă a reliefului are fișa ei după degroșare.
  La linii, în lucru: exportul (28.8↑h, la porți peste unirea aceasta: regula „cât foaia” din `src/cam/prinFoaie.ts`
  devine una singură, `catFoaia`, cu finisarea înăuntru, citită și de linia reliefului), atelierul (3.Cf, apoi
  decorațiunile de Crăciun). **La owner, pentru relief:** 18.1↑d (degroșarea) și rândul editabil al finisării în
  fereastra exportului, la cuvântul lui. **Tot la owner:** Escape în cele șase ferestre, 10.4↑d, feliile frezelor
  (16.A↑d–g), cele două alegeri cu recomandarea aplicată, de încercat „Modelul” din Easy 3Draw, proba pe mașină a
  centrului foii, cele patru întrebări din auditul elicelor, pachetul Easy 3Draw trecut de 0,5 MB, arhivarea
  sesiunii elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în
  `main`”, meniul de sus la 320 px la atingere.
- 25.11.2026, seara (a treizeci și opta unire din cloud): **Escape închide „Frezele mele” oriunde ar fi focusul
  (16.A↑b-7), unită în `main`** (sesiunea principală, ramura `unire-2511z`, din `75bcf3fb`). Linia frezelor, ramura
  `wip/16.A-freze-b7`, `0b015682` (codul lui `c95b1576`), PR-ul `AndreiBesliu/cvs2#47`, la cererea sesiunii
  principale, după semnalarea liniei exportului: două probe ale frezelor (`exportFrezeNota.spec.ts`, în `main` din
  17:00, și `exportFrezeInapoi.spec.ts`) cădeau din când în când (4 din 50 la linia exportului, 2 din 50 la linia
  frezelor), deci un complet pe `main` putea cădea la întâmplare. Unită în `581da353`. **Cauza era în fereastră, nu
  în probă:** Escape se asculta doar pe fereastră, iar butonul apăsat pleacă din pagină („Salvează” în „Listă”, „Da,
  șterge”) sau se oprește sub focus („Salvează” în „Configurator”); la fel, un clic pe un text al ferestrei; tasta
  cădea pe `body`. În plus, o stare rămasă în urmă (întrebarea unei freze deja șterse) o oprea și cu focusul
  înăuntru. Acum Escape se ascultă pe `document` cât fereastra e deschisă, ca la fereastra exportului, și închide
  stratul de sus care se vede; manualul și paleta de deasupra își păstrează tasta. Probele, scrise întâi, apasă
  Escape exact în clipa plecării butonului; cele două spec-uri: 50 / 50 după. Otrăvurile 6 / 7 (una, practic
  echivalentă azi). Nimic pe server; documentul rămâne v28. Ramura avea deja `main`: **arborele unirii are exact
  codul lui `c95b1576`** (`git diff` gol în afara fișierelor `.md`) și a intrat pe porțile lui, fără alt complet:
  completul 45662118218, verde (unit 10 529 / 0, 12 sărite pe Linux; e2e 865 / 865; funcțiile pe emulatoare
  136 / 136; paginile 60 / 60); rapidul, verde pe `c95b1576`; pornirea 111,2 kB (plafonul 125; cu ușa 116,2, cu
  Atelierul 116,5), **totalul 896,6 / 1 000 kB** (+0,1), `/admin` 138,3 / 200, contul 30,3 / 32. Pe test e `6741c0be`
  (lotul 35); lotul 36 (`75bcf3fb`) e în drum, iar 16.A↑b-7 pleacă după el. **Același tipar (Escape ascultat doar pe
  fereastră) e în alte șase ferestre** („Așază pe foi”, Setări, raportul foilor, lucrarea primită, Aspectul,
  fereastra extensiilor): o reparație comună e o felie separată, la cuvântul owner-ului. Unirea reliefului
  (`unire-2511x`, 18.1↑c) primește `main` cu 16.A↑b-7 și își reface completul; linia exportului își pune reparația
  lui 28.8↑h peste ea. **La owner:** Escape în cele șase ferestre, 10.4↑d, feliile frezelor (16.A↑d–g), cele două
  alegeri pe care liniile au mers cu recomandarea (freza pusă la loc între timp; textul cotei DIMENSION), de
  încercat „Modelul” din Easy 3Draw, proba pe mașină a centrului foii, cele patru întrebări din auditul elicelor,
  pachetul Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor, verificarea juridică (GDPR) a utilizării
  aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la atingere.
- 25.11.2026, seara (a treizeci și șaptea unire din cloud): **„Pune-o înapoi în bibliotecă”, din fereastra
  exportului (16.A↑b-6), și cotele ca DIMENSION în DXF, cu cifrele ca text (10.4↑c-2), unite în `main`**, în lot
  (sesiunea principală, ramura `unire-2511w`, din `6741c0be`); amândouă pornite la „ok, porneste 10.4↑c-2 si
  16.A↑b-6” al owner-ului. **16.A↑b-6** (linia frezelor, ramura `wip/16.A-freze-b6`, `f53ad4ff`, PR-ul
  `AndreiBesliu/cvs2#42`; ADR 0300 §5), unită în `1d3882d9`: pe nota unei freze șterse din „Frezele mele”, butonul o
  pune la loc din copia de pe rând (numele, T-ul, diametrul, forma, valorile de lucru, tăișul, pașii rândului), cu
  id-ul ei de dinainte; în cont reînvie prin sincronizarea de azi, iar fără capabilitatea `cloud` rămâne în browser.
  Nimic nou pe server: callable-ul `freze` primea deja scrierea peste semnul ștergerii. Otrăvurile 17 / 17 și, pe
  emulatoare, 3 / 3. **O alegere a owner-ului, cu recomandarea liniei aplicată:** dacă freza a fost pusă la loc
  între timp, în altă filă, butonul nu suprascrie nimic; biblioteca se citește din nou, iar nota se reface;
  alternativele: suprascrie freza din bibliotecă cu copia proiectului, sau pune una nouă, „(2)”. **10.4↑c-2** (linia
  cotelor, ramura `wip/10.4-cote`, `fd21591f`, PR-ul `AndreiBesliu/cvs2#43`; ADR 0330 §7, §10), unită în `66b6b335`:
  în Setări › Cotele › Exportul, „Cotele în DXF” (entități DIMENSION, implicit, sau linii și cifre, ca în c-1) și
  „Cifrele” (trăsături, implicit, sau text: MTEXT în DXF, `<text>` în SVG, Helvetica în PDF și EPS, fără font în
  fișier); cu felul de dinainte, fișierele ies octet cu octet ca în c-1; oracolul Python recitește fiecare DIMENSION
  și blocul ei; otrăvurile 53 / 53. **A doua alegere a owner-ului, tot cu recomandarea aplicată:** textul unei cote
  DIMENSION e cifra noastră, scrisă în cotă, deci arată la fel în orice program; alternativa: programul CAD măsoară
  singur. Documentul rămâne v28; nimic pe server. Ramurile aveau `main` `65eecdc6`; de atunci `main` primise doar
  3.Tu (pachetul extensiei), deci lotul și-a făcut completul lui. Ciocnirea, doar în DEVLOG. Porțile lotului, în CI,
  pe `66b6b335` (completul 45653662494, verde la prima trecere, 75 min): unit 10 529 / 0 (12 sărite, pe Linux), e2e
  863 / 863, funcțiile pe emulatoare 136 / 136, paginile 60 / 60; rapidul, verde pe `66b6b335`; completele
  liniilor, verzi (`f53ad4ff`: 45640803121; `fd21591f`: 45640765994); pornirea 111,2 kB (plafonul 125; cu ușa
  116,2, cu Atelierul 116,5), **totalul 896,5 / 1 000 kB**, `/admin` 138,3 / 200, contul 30,3 / 32. Pe test e
  `6741c0be` (lotul 35, din 19:39): tot ce era în `main` până acum; lotul acesta pleacă după unire (lotul 36).
  **Două probe ale frezelor sunt instabile**
  (`exportFrezeNota.spec.ts`, în `main` din 17:00, și `exportFrezeInapoi.spec.ts`: 4 căderi din 50, măsurate de
  linia exportului): în „Frezele mele”, Escape era ascultat doar pe fereastră și se pierdea când butonul apăsat se
  oprea sau dispărea sub focus; linia frezelor a reparat-o la cauză (16.A↑b-7, la porți). **Linia frezelor și linia
  cotelor n-au altă felie pornită.** La cuvântul owner-ului: 16.A↑d (calibrarea, după placa 4), e (bila și
  toroidala, cu relieful), f (profilul desenat), g (valorile pe material); 10.4↑d (lanțul și linia de bază,
  „Cotează selecția”, „Fă desen din cotă”, cotele în raportul foilor: ultima felie a cotelor). La linii, în lucru:
  relieful (18.1↑c, pe `unire-2511x`, cu completul unirii pornit), exportul (28.8↑h, reparația lui „Du-mă la …”, la
  porți), frezele (16.A↑b-7, la porți), atelierul (3.Cf, apoi decorațiunile de Crăciun). **La owner:** cele două
  alegeri de mai sus, 10.4↑d, feliile frezelor, Escape în celelalte șase ferestre cu același tipar (o felie mică,
  comună), de încercat „Modelul” din Easy 3Draw, proba pe mașină a centrului foii, cele patru întrebări din auditul
  elicelor, pachetul Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor, verificarea juridică (GDPR) a
  utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la atingere.
- 25.11.2026, seara: **decorațiuni de Crăciun pentru imprimantă, pe lista liniei atelierului Easy 3Draw** („Vreau ca
  sesiunea care lucreaza la plugin, sa faca si decoratiuni de craciun pentru imprimanta. Pune-i asra pe lista”, în
  sesiunea principală). Sesiunea principală i-a scris liniei la 19:18: o felie nouă, după 3.Cf (în lucru), dacă
  owner-ul nu-i spune altă ordine în sesiunea ei; Crăciunul e aproape, deci nu rămâne după 3.Cg–3.Ci fără să fie
  întrebat. Linia pornește cu propunerea: un ADR scurt (0285, următorul liber din intervalul ei) și întrebările
  grupate, cu recomandarea în față: ce piese vin întâi (glob, fulg, stea, brăduț, ornament cu nume), unde stau în
  atelier, dacă se leagă de restul pieselor sau sunt de sine stătătoare, dacă textul intră din prima. Cerute din
  prima: tipărirea fără suport, agățătoarea, mărimile spuse în editor, probele pe plase ca la celelalte piese. Doar
  pachetul extensiei; nimic în aplicație, nimic pe server.
- 25.11.2026, seara (a treizeci și șasea unire din cloud): **piesele rotunde pe același ax în vederea „Modelul” a
  atelierului Easy 3Draw (3.Tu), unite în `main`** (sesiunea principală, ramura `unire-2511v`, din `65eecdc6`). Linia
  atelierului, ramura `wip/3.Xh-biblioteca-ui`, `70942c03`, PR-ul `AndreiBesliu/cvs2#45` (ADR 0283, acceptat de owner
  pe 25.11, în sesiunea liniei: „1a, 2a, 3a la 3.Tu, pornește”; propus pe 24.11 de linia elicelor, după observația
  lui că o carcasă și un rotor de același diametru nu se pot așeza centrat), unită în `f5cf10c8`: în „Modelul”, o
  piesă rotundă (roțile, elicele, rotorul și carcasa ventilatorului, cama, șurubul melc, roata cu palete, pinionul
  șenilei) stă cu axul în mijlocul unui știft și se rotește în jurul lui (1a); o piesă nouă, pusă cu alta aleasă,
  intră cu pivotul cât mai aproape de al ei, deci două rotunde stau pe același ax (2a); rotorul și carcasa în care
  încape stau la aceeași înălțime (3a). Așezarea e acum a motorului, ca funcții pure. **Easy 3Draw 18.33.0**
  (516,3 kB); otrăvurile 111 / 111 și 6 / 6. Doar pachetul extensiei se schimbă; nimic pe server; documentul rămâne
  v28. Ramura avea `main` `1fbb8ad9`; de atunci `main` primise 16.A↑b-4 și 3.Au (cod al aplicației, pe care ramura
  nu-l avea), deci unirea și-a făcut completul ei. Ciocnirile, doar în DEVLOG și în indexul liniilor (rândul
  atelierului, al liniei; al frezelor, din `main`). Porțile unirii, în CI, pe `f5cf10c8` (completul 45641768117,
  verde la prima trecere, 68 min): unit 10 513 / 0 (12 sărite, pe Linux), e2e 859 / 859, funcțiile pe emulatoare
  136 / 136, paginile 59 / 59; rapidul, verde pe `f5cf10c8`; completul liniei, verde pe `70942c03` (45627875691);
  pornirea 111,2 kB (plafonul 125; cu ușa 116,2, cu Atelierul 116,5), **totalul 891,8 / 1 000 kB**, `/admin`
  138,3 / 200. Pe test e `2aaee0b4` (lotul 33); lotul 34 (`65eecdc6`) e în drum: completul lui pe `main` e verde
  (45641891693), iar publicarea a pornit abia la a patra cerere (GitHub a răspuns la primele trei cu erori de server,
  500 și 502). 3.Tu pleacă cu lotul 35. La linii, în lucru: atelierul (3.Cf, pornită de owner în
  sesiunea liniei, cu răspunsurile lui la întrebările de proiectare: întâi alipirea la prinderi; prinderea se alege
  din puncte, în vederea 3D, cu lista alături; piesa alipită urmează baza, deci rămân legate; Easy 3Draw 18.34.0),
  frezele
  (16.A↑b-6), exportul (28.8↑h, reparația lui „Du-mă la …”), cotele (10.4↑c-2), relieful (18.1↑c, aducerea lui
  `main`). **La owner:** de încercat „Modelul” (carcasa și rotorul, o roată peste alta), proba pe mașină a centrului
  foii, cele patru întrebări din auditul elicelor, pachetul Easy 3Draw trecut de 0,5 MB, arhivarea sesiunii elicelor,
  verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la
  320 px la atingere.
- 25.11.2026, după-amiaza (a treizeci și cincea unire din cloud): **nota „s-a schimbat în bibliotecă” pe rândurile
  exportului (16.A↑b-4) și starea lucrării imprimantei, necunoscută până vine codul stării (3.Au), unite în `main`**,
  în lot (sesiunea principală, ramura `unire-2511t`, din `1fbb8ad9`). **16.A↑b-4** (linia frezelor, ramura
  `wip/16.A-freze-b4`, `48f27fcf`, PR-ul `AndreiBesliu/cvs2#37`; ADR 0300 §5; la „continua cu 16.A↑b-4” al
  owner-ului, spus în sesiunea liniei), unită în `9f18522e`: pe fiecare freză a unui rând din fereastra exportului,
  copia din proiect e comparată cu „Frezele mele”: schimbată acolo (cu ce diferă), cu „Ia valorile noi” pe rând și
  „Pe toate (N)”, T-ul și pașii rămânând ai rândului; ștearsă, „nu mai e în bibliotecă”; scrisă de mână, dar la fel
  cu una din bibliotecă, „Scrisă de mână (ca „…”)”. Otrăvurile 18 / 19 (una, practic echivalentă). Ramura avea `main`
  `2aaee0b4`; între raport și unire intrase 28.8↑o (centrul foii ca origine), care atinsese aceleași fișiere ale
  ferestrei: s-au unit singure, fără ciocnire, dar arborele nu mai era cel verificat de linie, deci unirea și-a făcut
  completul ei. **Primul complet al unirii (45613398666, pe `9f18522e`) a căzut la o singură probă, fără legătură
  cu felia:** utilizarea imprimantei de pe emulatoare (A.8d) a primit un „pornită” în plus, deși imprimanta era
  găsită imprimând (restul, verde: unit 10 503 / 0, e2e 854 / 854, funcțiile 136 / 136, paginile 58 din 59). Cauza, la
  rădăcină: starea imprimantei vine pe bucăți, iar la legare o bucată doar cu progresul putea ajunge înaintea stării
  întregi; `stareLucrare` spunea atunci „liberă”, deși nu știa nimic despre lucrare, iar lucrarea găsită în curs
  părea pornită de aici. Nu e doar proba: se poate întâmpla și pe K1C. **3.Au** (`307d4f9a`, scrisă de sesiunea
  principală, linia imprimantei neavând felie în lucru): fără codul stării, starea lucrării e „necunoscută”, orice
  altceva ar fi sosit; probele au fost scrise întâi (tabelul stării, cadrele driverului, lanțul până la evenimentele
  utilizării, cu martor), iar proba de pe emulatoare forțează acum ordinea rea la fiecare rulare (`bucataIntaiMs` în
  imprimanta falsă): fără reparație cade de 3 ori din 3, cu ea trece de 5 ori din 5; otrăvurile 7 / 7. Documentul
  rămâne v28; nimic pe server. Porțile lotului, în CI, pe `307d4f9a` (completul 45626620796, verde, 73 min): unit
  10 505 / 0 (12 sărite, pe Linux), e2e 854 / 854, funcțiile pe emulatoare 136 / 136, paginile 59 / 59; rapidul,
  verde pe vârful ramurii; completul liniei frezelor, verde pe `6d270a5e` (45603736389: același cod ca `48f27fcf`);
  pornirea 111,2 kB (plafonul 125; cu ușa 116,2, cu Atelierul 116,5), **totalul 891,8 / 1 000 kB**, `/admin`
  138,3 / 200, contul 30,3 / 32. Pe test e `2aaee0b4` (lotul 33, din 14:24); centrul foii (28.8↑o) și lotul acesta
  pleacă acum, într-o singură publicare (lotul 34). **Relieful (18.1↑c, finisarea, cu v29) a raportat, dar nu e
  unit:** peste `main`-ul cu 16.A↑b-4, o bilă
  din bibliotecă ar arăta în fereastra exportului ca o freză plată de același diametru (lista dată notei bibliotecii
  îi pierde forma); linia aduce `main`, rezolvă cu proba întâi și raportează din nou, cu un caz al finisării din
  centrul foii. **Și 28.8↑h (desenele ferestrei exportului, socotite cu funcțiile lucrării; `2ecd0054`) a raportat,
  dar nu e unită:** peste 16.A↑b-4 (unirea de probă `unire-2511u`, completul 45629718056), proba ei nouă cade de
  fiecare dată: „Du-mă la …” aduce doar capul fișei sus, iar cu „Scrisă de mână (ca „…”)” în listă rândul frezei se
  rupe pe două și greșeala iese din panou (măsurat: panoul 71–596 px, greșeala 651–696); pe ramura liniei trecea la
  limită, cu vreo 4 px. Linia repară la cauză, cu proba întâi, și raportează din nou. La linii, în lucru: frezele
  (16.A↑b-6, „Pune-o înapoi în bibliotecă”, scrisă, cu porțile verzi pe ramura ei), exportul (28.8↑h, reparația),
  cotele (10.4↑c-2), relieful (18.1↑c, aducerea lui `main`), atelierul (3.Tu). **La owner:** proba
  pe mașină a centrului foii, cele patru întrebări din auditul elicelor, pachetul Easy 3Draw trecut de 0,5 MB,
  arhivarea sesiunii elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește
  în `main`”, meniul de sus la 320 px la atingere.
- 25.11.2026, după-amiaza (a treizeci și patra unire din cloud): **centrul foii ca origine XY0 (28.8↑o), unit în
  `main`** (sesiunea principală, ramura `unire-2511s`, din `2a46e973`). Linia exportului, ramura `wip/28.8-export`,
  `cd1859f0`, PR-ul `AndreiBesliu/cvs2#38` (ADR 0291 §6, răspunsul 6a al owner-ului), unită în `3fd3bf49`: în
  fereastra exportului, „centrul foii” e a cincea origine XY0, aleasă din listă sau din punctul din mijlocul
  desenului; montajul e o translație cu jumătatea foii pe fiecare axă (`src/ir/montaj.ts`), antetul scrie „origine
  centru”, senderul îl citește, panoul Mașina și raportul foilor o spun, iar numele propus e `cncvs2-centru`.
  **Mișcă mașina**, deci e probată pe oracole și pe emulator: colțurile ies octet cu octet ca înainte; pe corpusul
  CAM, X / Y din centru = X / Y din colț + deplasarea, rând cu rând; poarta și oracolul buzunarului dau aceleași
  verdicte, cu martori; programul trece prin emulatorul GRBL; otrăvurile 13 / 13. **Proba pe mașină rămâne a
  owner-ului** (zero-ul în mijlocul foii, întâi în aer); pe live ajunge doar cu confirmarea lui, ca tot restul.
  Documentul rămâne v28; nimic pe server. Unirea, fără nicio ciocnire; ramura avea `main` `2aaee0b4`, iar de atunci
  `main` a primit doar documente, deci **arborele unirii are exact codul lui `cd1859f0`** (`git diff` gol în afara
  fișierelor `.md`) și a intrat pe porțile lui, fără alt complet: completul 45603551874, verde (unit 10 499 / 0,
  12 sărite pe Linux; e2e 851 / 851; funcțiile pe emulatoare 136 / 136; paginile 59 / 59); rapidul, verde pe
  `cd1859f0`; pornirea 111,2 kB (plafonul 125; cu ușa 116,2, cu Atelierul 116,5), **totalul 890,3 / 1 000 kB**
  (+0,2), `/admin` 138,3 / 200. Pe test e `dad1a711` (lotul 32); lotul 33 (`2aaee0b4`) e în drum, iar 28.8↑o pleacă
  cu lotul 34. **Tot azi, în sesiunea liniei atelierului, owner-ul a răspuns la cele trei întrebări ale lui 3.Tu
  și a pornit-o: „1a, 2a, 3a la 3.Tu, pornește”** (piesele rotunde pe același ax în vederea „Modelul”, ADR 0283;
  Easy 3Draw 18.33.0). La linii, în lucru: exportul (28.8↑h, desenele ferestrei), frezele (16.A↑b-4 de raportat,
  apoi 16.A↑b-6), cotele (10.4↑c-2), relieful (18.1↑c, cu v29), atelierul (3.Tu). **La owner:** proba pe mașină a
  centrului foii, cele patru întrebări din auditul elicelor, pachetul Easy 3Draw trecut de 0,5 MB (pragul din ADR
  0284), arhivarea sesiunii elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine
  unește în `main`”, meniul de sus la 320 px la atingere.
- 25.11.2026, după-amiaza: **10.4↑c-2 și 16.A↑b-6, pornite** („ok, porneste 10.4↑c-2 si 16.A↑b-6”, în sesiunea
  principală, la raportul unirii a treizeci și treia, care le punea la cuvântul owner-ului). Sesiunea principală
  le-a scris celor două linii la 14:16. **10.4↑c-2** (linia cotelor; ADR 0330 §10): cotele ca entități DIMENSION în
  DXF și cifrele ca text, peste c-1; cu felul de azi ales (linii și trăsături), fișierele rămân octet cu octet;
  oracolul Python al cotelor primește DIMENSION-ul pe hârtie. **16.A↑b-6** (linia frezelor; ADR 0300 §5): „Pune-o
  înapoi în bibliotecă”, adică scrierea unei freze în bibliotecă din fereastra exportului, cu contul; vine după
  16.A↑b-4 (nota „s-a schimbat în bibliotecă”, gata pe ramura ei, de raportat întâi) și, dacă se poate, fără nimic
  nou pe server. Amândouă: documentul rămâne v28 (un câmp nou ar cere întâi numărul, de la sesiunea principală; v29
  e al reliefului), proba întâi, creșterea de mărime spusă în raport, un singur commit raportat, cu porțile verzi;
  unirea, la raport. O alegere care e a owner-ului se pune grupat, cu recomandarea în față, iar linia merge înainte
  cu recomandarea.
- 25.11.2026, după-amiaza (a treizeci și treia unire din cloud): **frezele în plus ale rândului din „Frezele mele”
  (16.A↑b-5), cadrul și șurubul melc din atelierul Easy 3Draw (3.Cj-3, 3.Cj-4) și numele fișierului în fereastra
  exportului (28.8↑n), unite în `main`**, în lot (sesiunea principală, ramura `unire-2511q`, din `f8be3b4d`).
  **16.A↑b-5** (linia frezelor, ramura `wip/16.A-freze`, `b7660e94`, PR-ul `AndreiBesliu/cvs2#31`; ADR 0300 §4;
  pornită la „vreau sa pornesti si celelalte sub-sesiuni” al owner-ului), unită în `03e64d33`: lista „Din frezele
  mele” și pe frezele în plus ale unui rând din fereastra exportului: fundul plat, fiecare freză de rest (doar cele
  mai mici decât freza dinainte), prima freză a dopului drept și freza decupării benzii, doar cu frezele plate;
  aleasă, freza își ia T-ul (regula rolurilor, printre toate frezele ferestrei), Ø-ul, pasul lateral și originea, pe
  care Exportă o scrie; frezele de rest stau într-un tabel cu capul coloanelor (constatarea 9 a auditului
  exportului); otrăvurile 33 / 33, iar ale lui 16.A↑b-3, mutate pe codul nou, 10 / 10. **3.Cj-3 și 3.Cj-4** (linia
  atelierului, ramura `wip/3.Xh-biblioteca-ui`, `b099c457`, PR-ul `AndreiBesliu/cvs2#33`; ADR 0284), unite în
  `36559b49`: tipul `cadru`, în fila Cărămizi (o cărămidă 1 × n cu un gol prin ea: fereastră, ușă, portal; Easy
  3Draw 18.31.0; otrăvurile 84 / 84), și tipul `melc`, în fila Roți (un șurub pe ax care întoarce orice roată
  dreaptă de aici, cu axele în cruce; **Easy 3Draw 18.32.0**; otrăvurile 102 / 102); cu ele, 3.Cj e încheiată.
  **28.8↑n** (linia exportului, ramura `wip/28.8-export`, `7996e77c`, PR-ul `AndreiBesliu/cvs2#38`; ADR 0291,
  răspunsul 5a al owner-ului), unită în `1eda6f0b`: în „Mașina și fișierul”, câmpul „Numele fișierului”, propus din
  numele foii și de schimbat înaintea exportului; fișierele pe freză, ale dopurilor și arhiva foilor îl iau în față;
  un nume gol, prea lung, cu caractere oprite sau rezervat de Windows oprește exportul, cu „Du-mă la …”; programul,
  aceiași octeți; otrăvurile 16 / 16. Documentul rămâne v28; nimic pe server. Lotul fusese pregătit întâi pe
  `unire-2511o` (atelierul și exportul); cotele au intrat între timp în `main`, iar frezele au raportat, deci a fost
  refăcut peste `f8be3b4d`, cu toate trei. Ciocnirea, doar `src/app/catalogControale.ts`, scris din nou (652 de
  nume); `DialogExport.tsx`, `exportRand.ts`, `exportGrupuri.ts` și `ExportConectat.tsx`, atinse și de freze, și de
  export, s-au unit singure. Cu lotul au intrat și documentele îndreptate ale liniei cotelor (`5273cb0b`, doar text).
  Porțile lotului, în CI, pe `1eda6f0b` (completul 45594256202, verde la prima trecere, 54 min): unit 10 494 / 0
  (12 sărite, pe Linux), e2e 849 / 849, funcțiile pe emulatoare 136 / 136, paginile 59 / 59; rapidul, verde pe
  `9ccded2b` (lotul, cu documentele cotelor); completele liniilor, verzi (`b7660e94`: 45581826591; `b099c457`:
  45588129048; `7996e77c`: 45588329433); pornirea 111,2 kB (plafonul 125; cu ușa 116,2, cu Atelierul 116,5),
  **totalul 890,1 / 1 000 kB**, `/admin` 138,3 / 200; pachetul Easy 3Draw, 514,4 kB. Pe test e `dad1a711` (lotul 32,
  din 12:31); cotele (10.4↑c-1) și lotul acesta pleacă acum, într-o singură publicare (lotul 33). La linii: frezele
  (16.A↑b-4, nota „s-a schimbat în bibliotecă”, gata pe ramura ei: aduce `main` și raportează), exportul (28.8↑o,
  centrul foii ca origine XY0, gata pe ramură, cu completul în lucru: mișcă mașina, deci proba pe mașină rămâne a
  owner-ului; **28.8↑h poate porni**, cu 16.A↑b-5 în `main`), relieful (18.1↑c, cu v29), atelierul (fără felie: 3.Tu
  și 3.Cf–3.Ci așteaptă răspunsurile owner-ului). **La owner:** 10.4↑c-2 (cotele ca DIMENSION, cifrele ca text),
  16.A↑b-6 („Pune-o înapoi în bibliotecă”, din fereastra exportului), cele patru întrebări din auditul elicelor și
  cele trei ale lui 3.Tu, pachetul Easy 3Draw trecut de 0,5 MB (pragul din ADR 0284), arhivarea sesiunii elicelor,
  verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la
  320 px la atingere.
- 25.11.2026, la prânz (a treizeci și doua unire din cloud): **cotele în exportul vectorilor (10.4↑c-1), unite în
  `main`** (sesiunea principală, ramura `unire-2511p`, din `19f0b386`). Linia cotelor, ramura `wip/10.4-cote`,
  `d8e69780`, PR-ul `AndreiBesliu/cvs2#32` (ADR 0330 §6, §7; pornită la „vreau sa pornesti si celelalte sub-sesiuni”
  al owner-ului), unită în `f2f6fc57`: în „Exportă vectori”, pe o foaie cu cote, bifa „Cu cotele (N)” (oprită
  implicit, după Setări › Cotele › Exportul); cu ea, cotele intră în DXF, SVG, PDF și EPS, pe stratul lor (numele,
  culoarea și grosimea, din Setări): liniile, arcul unghiului exact, săgețile pline ca triunghiuri umplute (SOLID în
  DXF), punctele ca discuri, cifrele ca trăsăturile lui Relief SingleLine. Fără cote sau fără bifă, fișierele ies
  octet cu octet ca înainte. Felia c s-a împărțit: c-2 (DIMENSION în DXF și cifrele ca text) vine la cuvântul
  owner-ului. Oracolul independent e Python (`test/oracles-py/export2d_cote.py`, pas nou în jobul `oracol-export2d`
  al rapidului: în DXF, cele 181 de segmente de pe hârtie, exact; PDF, SVG și EPS, în toleranță); otrăvurile 41 / 44
  (trei unitare, practic echivalente). Documentul rămâne v28; nimic pe server. Ciocnirea, doar în DEVLOG (ambele
  părți păstrate). `main` adusese peste ramură doar documente și rândul lui ADR 0291 din traducerile roadmap-ului,
  deci **arborele unirii are codul lui `d8e69780`** (`git diff` arată, în afara fișierelor `.md`, doar
  `docs/traduceri/roadmap.en.json`, verificat local: 1 118 texte, niciunul fără traducere; tipurile, regulile de
  import, catalogul controalelor și probele documentelor, verzi) și a intrat pe porțile lui, fără alt complet:
  completul 45584185001, verde (unit 10 469 / 0, 12 sărite pe Linux; e2e 836 / 836; funcțiile pe emulatoare
  136 / 136; paginile 59 / 59); rapidul, verde pe `d8e69780`; pornirea 111,2 kB (plafonul 125; cu ușa 116,1, cu
  Atelierul 116,5), **totalul 888,1 / 1 000 kB** (+3,3), `/admin` 138,3 / 200. Pe test e `d1a96fc4` (lotul 31);
  lotul 32 (`dad1a711`, relieful în vederea 3D) e în drum: completul lui pe `main` rula la unire. Cotele pleacă spre
  test cu lotul următor, pregătit pe `unire-2511o`: atelierul Easy 3Draw (3.Cj-3, cadrul, și 3.Cj-4, șurubul melc,
  18.32.0) și 28.8↑n (numele fișierului în fereastra exportului), care își refac porțile peste `main`-ul acesta. La
  linii, în lucru: frezele (16.A↑b-5), relieful (18.1↑c, cu v29), exportul (28.8↑o), atelierul. **La owner:**
  10.4↑c-2 (DIMENSION și cifrele ca text), cele patru întrebări din auditul elicelor și cele trei ale lui 3.Tu,
  arhivarea sesiunii elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește
  în `main`”, meniul de sus la 320 px la atingere.
- 25.11.2026, înainte de prânz: **fereastra exportului după audit, ADR 0291 acceptat** (owner-ul, în sesiunea liniei
  exportului, la cele nouă întrebări ale auditului: „1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a”). ADR-ul (scris de linie, `5966da75`,
  PR-ul `AndreiBesliu/cvs2#36`, doar documente), unit în `b826abe9`. **Ce a hotărât:**
  1. ordinea: 28.8↑h (desenele și notele ferestrei, socotite de stratul de acțiuni cu funcțiile lucrării: repară cele
     două desene care nu spun ce taie programul), apoi 28.8↑i (viteza: doar fișa văzută randată), apoi j–l, **toate
     după ce 16.A↑b-5 e în `main`** (linia frezelor lucrează în aceeași fișă);
  2. conflictul T la o freză schimbată: butonul „Dă-i T{n}”, cu regula de azi (`numarPentruRand`);
  3. avansul, turația și plonjarea pe „Scrisă de mână” (trei câmpuri în grupul Freza, scrise în `regim`, fără schemă
     nouă); Z-ul sigur și parcarea, în „Mașina și fișierul” (28.8↑p, a liniei exportului, cu linia frezelor anunțată);
  4. avertismentul vitezei maxime, doar față de `$$`-ul lipit; până atunci, o notă;
  5. numele fișierului, în „Mașina și fișierul”, de schimbat înaintea exportului (28.8↑n);
  6. centrul foii ca a cincea origine XY0 (28.8↑o: atinge montajul, antetul citit de sender și ghidul zeroului, deci
     mișcă mașina și se probează pe oracole și pe emulator; colțurile de azi rămân octet cu octet);
  7. „Toate foile” cu operațiile fiecărei foi (28.8↑q, după i);
  8. „Trimite la mașină” în Atelier ca un pas scurt, cu „Arată tot” (a liniei aranjamentelor; fereastra îi dă
     bucățile în 28.8↑m);
  9. adaosul lateral, trecerea de finisare pe profil și punctul de start: o felie de CAM după placa 2, cu document
     nou (v30 sau numărul liber de atunci; v29 e al reliefului), pe linia pe care o alege sesiunea principală.

  28.8↑n și 28.8↑o nu ating fișa operației, deci linia le poate lucra cât frezele sunt în b-5 (întâi n). Programul de
  azi rămâne octet cu octet la toate feliile. Constatarea 9 (frezele de rest fără etichete) e a liniei frezelor;
  constatarea 14 (numele elementelor cu punct zecimal în română, `src/app/descriereElement.ts`) e a sesiunii
  principale. **Sesiunea exportului nu se mai arhivează acum:** linia are din nou felii.
- 25.11.2026, înainte de prânz (a treizeci și una unire din cloud): **relieful: modelul în vederea 3D (18.1↑b), unit
  în `main`** (sesiunea principală, ramura `unire-2511l`, din `43cf59af`). Linia reliefului, ramura `wip/18.1-relief`,
  `04e7cd2f` (codul lui `3214f4da`, plus documente), PR-ul `AndreiBesliu/cvs2#30` (ADR 0310 §4, §7; pornită la „vreau
  sa pornesti si celelalte sub-sesiuni” al owner-ului), unită în `ef883ac1`: pe o foaie cu reliefuri, vederea 3D are
  comutatorul „Modelul / Tăiat” și pornește pe model, fără simulare; fiecare relief stă în golul lui din placă, cu
  vârful la fața plăcii; compusul se calculează dală cu dală în workerul reliefului, redus ca desenul de pe planșă;
  vederea urmează documentul (o mutare nu încarcă nimic, un relief schimbat urcă doar dalele schimbate); stările:
  se încarcă, gata, straturile lipsă din browser. În felie e și cazul reliefului în proba lipirii cotelor, cerut de
  linia cotelor. Documentul rămâne v28; nimic pe server; otrăvurile 22 / 22. Unirea, fără nicio ciocnire; `main`
  adusese peste ramură doar documente, deci **arborele unirii are exact codul lui `3214f4da`** (`git diff` gol în
  afara fișierelor `.md`) și a intrat pe porțile lui, fără alt complet: completul 45572436393, verde (unit
  10 452 / 0, 12 sărite pe Linux; e2e 833 / 833; funcțiile pe emulatoare 136 / 136; paginile 59 / 59); rapidul,
  verde pe `3214f4da` și pe `04e7cd2f`; pornirea 111,1 kB (plafonul 125; cu ușa 116,1, cu Atelierul 116,4), **totalul
  884,8 / 1 000 kB** (+3,9), `/admin` 138,3 / 200. Pe test e `d1a96fc4` (lotul 31, din 10:44); lotul acesta pleacă
  acum, cu plafoanele noi. Auditurile cerute de owner sunt amândouă în `main` (`docs/linii/audit-elice.md`,
  `docs/linii/audit-export.md`). La linii, în lucru: frezele (16.A↑b-5), cotele (10.4↑c), atelierul (restul lui 3.Cj),
  relieful (18.1↑c, după ce stabilește cu frezele bila în document, v29). **La owner:** feliile din cele două audituri
  (întrebările lor; reparația desenelor exportului, 28.8↑h, recomandată după 16.A↑b-5), cele trei întrebări ale lui
  3.Tu, arhivarea sesiunii elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine
  unește în `main`”, meniul de sus la 320 px la atingere.
- 25.11.2026, dimineața: **auditul complet al ferestrei exportului și al elicelor, înaintea arhivării sesiunilor lor**
  (owner-ul, în sesiunea principală, la „pot arhiva sesiunile exportului si elicelor?” și la răspunsul că da:
  „vreau sa le intrebi ce pot imbunatati in zona in care au lucrat? dar, defapt, pune-le sa faca un audit complet in acest sens”). Sesiunea principală le-a scris celor două sesiuni (10:19): fiecare
  își auditează zona pe `main` de acum (`caddd661`), cu aplicația construită parcursă cu Playwright, nu doar cu codul
  citit: **exportul**, fereastra „Exportă G-code” (ADR 0290: claritatea, stările de lângă drumul bun, tastatura,
  viteza, ce lipsește față de prag, sănătatea codului, cât e de gata fișa pentru Clasic și Pas cu pas); **elicele**,
  fila „Elice” a atelierului Easy 3Draw (ADR 0282: dacă piesele ies bune de tipărit și se prind cum spun, claritatea
  editorului, ce lipsește ca funcție, plasele, probele, cum stau în „Se prinde cu”). **Doar audit:** fără cod de
  produs (linia frezelor lucrează în fișa operației, iar a atelierului în sursele extensiei), fără agenți sau
  workflow-uri; o greșeală care atinge programul scris sau o piesă stricată se spune imediat, nu la raport. Predau
  `docs/linii/audit-export.md` și `docs/linii/audit-elice.md` (constatările, cele mai importante întâi, cu dovada și
  costul; feliile propuse; întrebările grupate, cu recomandarea în față), plus raportul scurt pentru owner, în
  sesiunea lor; documentele le unește sesiunea principală. **Nicio felie nu pornește din audit fără cuvântul
  owner-ului;** sesiunile se arhivează după ce rapoartele sunt în `main`.
- 25.11.2026, dimineața: **plafoanele: totalul 1 000 kB, pornirea 125 kB** („ok, ridica plafonul total la 1000 kB si pornirea la 125 kB”, în sesiunea
  principală, după raportul unirii a treizecea, care recomanda aceste valori: frezele, relieful și cotele, repornite
  în aceeași dimineață, lucrau toate în același rest, 19,1 kB din total și 3,6 kB din pornire, iar felia trecută a
  reliefului ceruse singură 12,7 kB). ADR 0146 (scris de sesiunea principală, pe `unire-2511g`, peste `d1a96fc4`);
  constantele porții din `scripts/build-determinist.ts`. Sub plafonul pornirii stau, ca până acum, toate trei
  măsurile (pornirea, cu ușa, cu ușa și cu aranjamentul ales): acum rămân 8,6 kB; în total, 119,1 kB. Costul, la
  750 kbit/s: cel mult ~1,3 s în plus la prima instalare, în fundal, și ~92 ms înaintea primei randări, la prima
  vizită. **Regulile feliilor nu se schimbă** (la cerere ce nu trebuie la prima randare, workerul pentru calculul greu,
  creșterea spusă în raport). Ușa (8 kB), `/admin` (200 kB) și contul (32 kB) rămân. O creștere următoare cere iar
  decizia scrisă. Liniile în lucru (frezele, relieful, cotele, atelierul) au fost anunțate.
- 25.11.2026, dimineața (a treizecea unire din cloud): **atelierul Easy 3Draw: cama (3.Cj-1) și roata cu palete
  (3.Cj-2), unite în `main`** (sesiunea principală, ramura `unire-2511f`, din `341b3472`). Linia atelierului, ramura
  `wip/3.Xh-biblioteca-ui`, `ae490539`, PR-ul `AndreiBesliu/cvs2#29` (ADR 0284), unite în `e90edd2e`: **3.Cj-1**,
  tipul `cama`, în fila Roți: un disc pe ax care face din rotire un du-te-vino, în trei forme (excentric, pară, melc)
  (Easy 3Draw 18.29.0; otrăvurile 59 / 59); **3.Cj-2**, tipul `roataPalete`, în fila Elice: butucul roților, paletele
  drepte sau curbate până la diametrul cerut, discul la alegere (**Easy 3Draw 18.30.0**; otrăvurile 101 / 101, 97 la
  prima rulare). Proba roții, scrisă întâi, numără paletele pe plasă și a găsit paleta curbată ocolind butucul roților
  mici (8 în loc de 4): reparat de linie. Doar pachetul extensiei se schimbă; nimic pe server; documentul rămâne v28.
  Ciocnirea, doar rândul liniei din indexul liniilor (al ei, pentru atelier; ale lui `main`, pentru freze, relief și
  cote). **Arborele unirii are exact codul lui `ae490539`** (`git diff` gol în afara fișierelor `.md`), deci lotul a
  intrat pe porțile lui, fără alt complet: completul 45539424272, verde (unit 10 445 / 0, 12 sărite pe Linux; e2e
  830 / 830; funcțiile pe emulatoare 136 / 136; paginile 59 / 59), rapidul 45539418314, verde; aplicația,
  neschimbată: pornirea 111,1 kB (plafonul 120; cu ușa 116,1, cu Atelierul 116,4), totalul 880,9 / 900 kB, `/admin`
  138,3 / 200; pachetul Easy 3Draw, 508,4 kB. Pe test e `f2678300` (lotul 30); lotul acesta pleacă acum. La linii, în
  lucru: atelierul (restul lui 3.Cj: cadrul, apoi melcul; 3.Tu, la răspunsurile owner-ului), frezele (16.A↑b-5),
  relieful (18.1↑b), cotele (10.4↑c). **La owner:** plafoanele (totalul, 19,1 kB; pornirea, 3,6 kB; trei linii
  lucrează în același rest), cele trei întrebări ale lui 3.Tu, arhivarea sesiunilor exportului și elicelor,
  verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la
  320 px la atingere.
- 25.11.2026, dimineața: **liniile, repornite după resetarea limitei săptămânale** (owner-ul, în sesiunea
  principală: „am resetat limita saptamanale. azi este miercuri.” și „vreau sa pornesti si celelalte sub-sesiuni”). Sesiunea principală le-a scris celor patru sesiuni de linie
  care aveau de lucru (09:32): **atelierul** (ultima tură se oprise cu eroare: reia 3.Cj-1, cama, și 3.Cj-2, roata cu
  palete), **frezele** (16.A↑b-5, apoi b-4), **relieful** (18.1↑b, modelul reliefului în vederea 3D) și **cotele**
  (10.4↑c, exportul cotelor). Relieful și cotele își așteptau felia „la cuvântul owner-ului”: mesajul lui de azi e
  acel cuvânt. 3.Tu rămâne la răspunsurile lui la cele trei întrebări. Nepornite, fiindcă n-au sesiune în cloud sau
  n-au nimic de făcut: exportul și elicele (încheiate, de arhivat), sesiunea designului („Variante design CVS2”, pe
  calculatorul owner-ului, cu întrebarea ei despre felia zoomului). **Mărimea:** trei linii lucrează acum în același
  rest (totalul, 19,1 kB din 900; pornirea cu ușa și cu Atelierul, 3,6 kB din 120): fiecare își spune în raport cât
  adaugă, unirea merge în ordinea rapoartelor, iar o felie care nu mai încape se oprește și scrie sesiunii principale;
  plafoanele rămân decizia owner-ului (recomandarea: totalul 1 000 kB, pornirea 125 kB). **Lotul 30 (3.Ce) e pe test
  din 25.11, 06:03** (`f2678300`; completul pe `main` 45536382490, verde: unit 10 431 / 0, 12 sărite pe Linux; e2e
  824 / 824; funcțiile pe emulatoare 136 / 136; paginile 59 / 59; proba de fum, bună): pe test e tot ce e în `main`.
- 25.11.2026, spre dimineață (a douăzeci și noua unire din cloud): **atelierul Easy 3Draw: punctele de prindere și
  „Se prinde cu” (3.Ce), unite în `main`** (sesiunea principală, ramura `unire-2511d`, din `188c2bb6`). Linia
  atelierului, ramura `wip/3.Xh-biblioteca-ui`, `980f239c`, PR-ul `AndreiBesliu/cvs2#28` (ADR 0284), unită în
  `38ff9391`: fiecare piesă a motorului își spune prinderile odată cu plasa (unsprezece feluri, de la știft și locaș
  la bilă și cupă; `prinderi` e câmp obligatoriu al tipului `Corp`), `Lego.montaj` duce o prindere peste perechea ei
  (baza alipirii din Model, felia 3.Cg), iar configuratorul are, sub butoanele piesei, panoul „Se prinde cu”: ce are
  piesa și piesele atelierului care se potrivesc, cu axul și știftul deschise de lungimea bună. **Easy 3Draw
  18.28.0**; otrăvurile 144 / 144. Doar pachetul extensiei se schimbă; nimic pe server; documentul rămâne v28. Unirea
  s-a făcut fără nicio ciocnire, iar **arborele ei are exact codul lui `980f239c`** (`git diff` gol în afara
  fișierelor `.md`), deci lotul a intrat pe porțile lui, fără alt complet: completul 45528368086, verde (unit
  10 431 / 0, 12 sărite pe Linux; e2e 824 / 824; funcțiile pe emulatoare 136 / 136; paginile 59 / 59), rapidul
  45528368429, verde; aplicația, neschimbată: pornirea 111,1 kB (plafonul 120; cu ușa 116,1, cu Atelierul 116,4),
  totalul 880,9 / 900 kB, `/admin` 138,3 / 200, contul 30,3 / 32; pachetul Easy 3Draw, 501,6 kB. **Lotul 29
  (cremaliera și arcul) e pe test din 25.11, 03:47** (`a95af70e`; completul pe `main` 45518951805, verde; proba de
  fum, bună); lotul acesta pleacă acum. La linii: atelierul (3.Cj-1, cama, și 3.Cj-2, roata cu palete, gata sau în
  lucru la linie, neîmpinse; 3.Tu, la răspunsurile owner-ului), frezele (16.A↑b-5, apoi b-4); la cuvântul owner-ului:
  cotele (10.4↑c, exportul), relieful (18.1↑b). **La owner:** plafoanele (totalul, 19,1 kB; pornirea, 3,6 kB), cele
  trei întrebări ale lui 3.Tu, arhivarea sesiunilor exportului și elicelor, verificarea juridică (GDPR) a utilizării
  aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la atingere.
- 25.11.2026, noaptea (a douăzeci și opta unire din cloud): **atelierul Easy 3Draw: cremaliera (3.Cc) și arcul (3.Cd),
  unite în `main`** (sesiunea principală, ramura `unire-2511b`, din `ac0d130e`). Linia atelierului, ramura
  `wip/3.Xh-biblioteca-ui`, `d0490719`, PR-ul `AndreiBesliu/cvs2#24` (ADR 0284), unite în `9815527f`: **3.Cc**, tipul
  `cremaliera`, în fila Roți, cu dinții roților de aici, pe știfturi sau cu găuri de știft, înaltă după roata
  pereche, cu „Fă perechea” (Easy 3Draw 18.26.0; otrăvurile 72 / 72); **3.Cd**, tipul `arc`, în fila Cărămizi, o
  cărămidă 1 × n cu boltă dedesubt și știfturi pe toată lungimea (**Easy 3Draw 18.27.0**; otrăvurile 58 / 58). Față
  de ADR 0284, scris în el: melcul a trecut în 3.Cj, iar balamaua și placa turnantă într-o felie nouă, 3.Ck. Cu ele,
  o probă a bibliotecii reparată (doar proba): `extensii.descoperire.spec.ts` căuta pe nume rândul de „ce e nou” al
  lui 18.21.0, ieșit din catalog la a cincea versiune de după el; de aceea primul complet al liniei (pe `e8c9fd15`)
  căzuse la o probă din 817. Doar pachetul extensiei se schimbă; nimic pe server; documentul rămâne v28. Ciocnirea,
  doar rândul liniei din indexul liniilor. **Arborele unirii are exact codul lui `d0490719`** (`git diff` gol în
  afara fișierelor `.md`), deci lotul a intrat pe porțile lui, fără alt complet: completul 45509529789, verde (unit
  10 428 / 0, 12 sărite pe Linux; e2e 817 / 817; funcțiile pe emulatoare 136 / 136; paginile 59 / 59), rapidul,
  verde; aplicația, neschimbată: pornirea 111,1 kB (plafonul 120; cu ușa 116,1, cu Atelierul 116,4), totalul
  880,9 / 900 kB, `/admin` 138,3 / 200, contul 30,3 / 32; pachetul Easy 3Draw, 491,3 kB. **Tot ce era în `main`
  înaintea lotului e pe test din 25.11, 01:37** (`694f0ff1`; proba de fum, bună); lotul acesta pleacă acum. La
  linii: atelierul (3.Ce, punctele de prindere și „Se prinde cu”, în lucru; 3.Tu, la răspunsurile owner-ului),
  frezele (16.A↑b-5, apoi b-4); la cuvântul owner-ului: cotele (10.4↑c, exportul), relieful (18.1↑b). **La owner:**
  plafoanele (totalul, 19,1 kB; pornirea, 3,6 kB), cele trei întrebări ale lui 3.Tu, arhivarea sesiunilor exportului
  și elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”,
  meniul de sus la 320 px la atingere.
- 25.11.2026, după miezul nopții (a douăzeci și șaptea unire din cloud): **atelierul Easy 3Draw: conectorul perpendicular (3.Ca) și
  conectorul în unghi, axul cu opritor, știftul cu bucșă (3.Cb), unite în `main`**, în lot (sesiunea principală,
  ramura `unire-2411ad`). Linia atelierului (sesiunea extensiilor), ramura `wip/3.Xh-biblioteca-ui`, `7157ecc5`,
  PR-ul `AndreiBesliu/cvs2#24` (ADR 0284, acceptat de owner cu 1a–4a, în sesiunea liniei), unite în `11877a3e`:
  în fila Legături, tipul `conector` (un bloc de 1–5 pași, cu găuri de știft sau de ax pe trei axe) și tipul
  `conectorUnghi` (un butuc cu 1–4 brațe, la cel puțin 90° unul de altul); axul cu opritor la un capăt; știftul cu
  capătul „Bucșă”; toate se tipăresc culcate, fără suport. **Easy 3Draw 18.25.0** (3.Ca fusese 18.24.0), cu
  rândurile de „ce e nou”; otrăvurile 47 / 47 și 76 / 76. Doar pachetul extensiei se schimbă: pornirea și totalul
  aplicației, neatinse; nimic pe server; documentul rămâne v28. Ciocnirea, doar rândul liniei din indexul liniilor
  (păstrat al ei). Lotul fusese pregătit peste `893e45bb`; după ce cotele au intrat în `main` (`393a59f5`), `main` a
  fost adus în ramura lotului (fără ciocniri), iar completul, repornit. Porțile lotului, în CI, pe `f08a47af`
  (completul 45492795451, verde la prima trecere, 53 min): unit 10 412 / 0 (12 sărite, pe Linux), e2e 810 / 810,
  funcțiile pe emulatoare 136 / 136, paginile 59 / 59; rapidul, verde pe `f08a47af`; completul liniei, verde pe
  `7157ecc5` (45490190749); și completul dinaintea cotelor, pe `11877a3e`, verde. Mărimea aplicației, cu cotele, din
  porțile lotului: pornirea 111,1 kB (plafonul 120; cu ușa 116,1, cu Atelierul 116,4: mai sunt 3,6 kB), totalul
  880,9 / 900 kB (mai sunt 19,1 kB), `/admin` 138,3 / 200, contul 30,3 / 32; pachetul Easy 3Draw, 485,4 kB.
  **Loturile 23–27 sunt pe test din 24.11, 23:42** (`893e45bb`; completul pe `main` 45484077948, verde; proba de fum,
  bună); cotele a-4 și b și lotul acesta pleacă acum, într-o singură publicare. La linii: atelierul (3.Cc,
  cremaliera, 18.26.0, gata pe ramură; 3.Cd, arcul, în lucru; 3.Tu, la răspunsurile owner-ului), frezele (16.A↑b-5,
  apoi b-4); la cuvântul owner-ului: cotele (10.4↑c, exportul), relieful (18.1↑b). **La owner:** plafoanele
  (totalul, 19,1 kB; pornirea, 3,6 kB), cele trei întrebări ale lui 3.Tu, arhivarea sesiunilor exportului și
  elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul
  de sus la 320 px la atingere.
- 24.11.2026, noaptea (a douăzeci și șasea unire din cloud): **cotele: panoul cotei cu lista (10.4↑a-4) și raza,
  diametrul, unghiul, inch în fracții (10.4↑b), unite în `main`** (sesiunea principală, ramura `unire-2411ae`, din
  `893e45bb`). Linia cotelor, ramura `wip/10.4-cote`, `98575aff`, PR-ul `AndreiBesliu/cvs2#21` (ADR 0330 §4–§6; la
  „continuă cu 10.4↑a-4” și „10.4↑b” ale owner-ului, în sesiunea liniei), unite în `1eea83dd`: panoul cotei, lista
  „Cote (N)” cu ochiul, „Arată cotele”, cotele foilor vecine estompate; Rază, Diametru și Unghi, și în Automată;
  inch în fracții și unghiul în grade-minute-secunde; otrăvurile 25 / 25 și 49 / 49 (cinci, prinse după probele
  noi). Documentul rămâne v28; nimic pe server. Linia își adusese `main` de după relief (`893e45bb`) și rezolvase
  ciocnirile (DEVLOG, fișa etapei 3, catalogul controalelor, scris din nou: 646 de nume); **arborele unirii e chiar
  al lui `98575aff`** (`git diff` gol), deci a intrat singură, pe porțile lui, fără alt complet: completul
  45482827371, verde (unit 10 379 / 0, 12 sărite pe Linux; e2e 800 / 800; funcțiile pe emulatoare 136 / 136;
  paginile 59 / 59), rapidul, verde; pornirea 111,2 kB (plafonul 120; cu ușa 116,1, **cu Atelierul 116,5: mai sunt
  3,5 kB**), **totalul 880,9 / 900 kB (mai sunt 19,1 kB)**, `/admin` 138,3 / 200. Publicarea loturilor 23–27
  (`893e45bb`) era în drum la unire (completul pe `main` rula); cotele pleacă spre test cu lotul următor, al
  atelierului Easy 3Draw (3.Ca și 3.Cb, unite pe `unire-2411ad`, care își reface porțile peste `main`-ul acesta).
  **La owner:** plafoanele (totalul, 19,1 kB; pornirea, 3,5 kB: frezele b-5, relieful 18.1↑b și exportul cotelor
  nu mai încap toate), cele trei întrebări ale lui 3.Tu, arhivarea sesiunilor exportului și elicelor, verificarea
  juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la
  atingere.
- 24.11.2026, noaptea (a douăzeci și cincea unire din cloud): **relieful din imagine, pe planșă (18.1↑a), unit în
  `main`, cu documentul v28**, singur în lotul lui (sesiunea principală, ramura `unire-2411ac`, peste lotul 26).
  Linia reliefului, ramura `wip/18.1-relief`, `feb7bee1`, PR-ul `AndreiBesliu/cvs2#25` (ADR 0310, acceptat de owner
  cu „1a–6a”, în schița liniei; ADR 0311, contractul nucleului), unită în `c5b79526`: din „Importă…”, o imagine se
  face relief (sursa, sensul, înălțimea și baza, lățimea, netezirea); piesa are un element de forma `relief`, văzut
  umbrit pe planșă, sub vectori, cu secțiunea Relieful în panou; dalele stau în browser, iar documentul ține doar
  amprenta hărții lor. Nu se taie încă: degroșarea și finisarea vin în 18.1↑c. Oracolul a fost scris înaintea
  nucleului; otrăvurile 43 / 43. **Documentul trece pe v28: un câmp nou ia de acum v29**, iar numărul îl dă sesiunea
  principală, la cerere. Linia își adusese `main` de trei ori și rezolvase ea ciocnirile de cod (`App.tsx`,
  `src/model/cote.ts`, `src/model/formaFrezei.ts`); la unire au rămas doar jurnalul feliilor, registrul otrăvurilor
  și catalogul controalelor (scris din nou, 641 de nume). Nimic pe server. Porțile lotului, în CI, pe `c5b79526`
  (completul 45472363389, verde la prima trecere, 56 min): unit 10 369 / 0 (12 sărite, pe Linux), e2e 791 / 791,
  funcțiile pe emulatoare 136 / 136, paginile 59 / 59; rapidul, verde pe `c5b79526`; completul liniei, verde pe
  `feb7bee1` (45463407432); pornirea 110,9 kB (plafonul 120; cu ușa 115,9, cu Atelierul 116,2: mai sunt 3,8 kB),
  **totalul 873,5 / 900 kB (mai sunt 26,5 kB)**, `/admin` 138,3 / 200, contul 30,3 / 32. Loturile 25 și 26 intraseră
  în `main` cu o jumătate de oră înainte (`52a0aaa1`); pe test e lotul 22 (`62569bb2`), iar loturile 23–27 pleacă
  acum într-o singură publicare. La linii: cotele (10.4↑a-4 și 10.4↑b: raza, diametrul, unghiul, inch în fracții;
  +4,2 kB; aduc `main` de după relief), frezele (16.A↑b-5, apoi b-4), atelierul Easy 3Draw (3.Ca, conectorul
  perpendicular, cu porțile în lucru; 3.Tu la răspunsurile owner-ului), relieful (18.1↑b). **La owner:** plafonul
  total (cu cotele rămân ~22 kB) și al pornirii (3,8 kB), cele trei întrebări ale lui 3.Tu, arhivarea sesiunilor
  exportului și elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în
  `main`”, meniul de sus la 320 px la atingere.
- 24.11.2026, seara (a douăzeci și patra unire din cloud): **frezele: profilurile parametrice (16.A↑h-5) și freza din
  bibliotecă pe rândurile exportului (16.A↑b-3), unite în `main`**, în lot (sesiunea principală, ramura `unire-2411ab`,
  peste lotul 25, cu care a intrat în aceeași împingere). **16.A↑h-5** (linia frezelor, ramura `wip/16.A-freze`,
  `2fe701d3`, PR-ul `AndreiBesliu/cvs2#22`; ADR 0302 §1, §7; la „continua cu 16.A↑h-5” al owner-ului), unită în
  `4aee5405`: rotunjirea, ogee-ul, ogee-ul roman și panoul ridicat, în „Frezele mele” și în catalog (149 de freze),
  „în curând în proiect”; otrăvurile 29 / 29. **16.A↑b-3** (ramura `wip/16.A-freze-b3`, `6041109d`, PR-ul
  `AndreiBesliu/cvs2#26`; ADR 0300 §4; la „continua cu 16.A↑b-3” și „Pe #11, acum” ale owner-ului, în sesiunea
  liniei), unită în `fdde5947`: lista „Din frezele mele” în grupul Freza al fișei unei operații din fereastra
  exportului, cu T-ul, Ø-ul, forma și pașii frezei alese și cu originea ei scrisă de Exportă; otrăvurile 16 / 16.
  Documentul rămâne v27; nimic pe server. Ciocnirile: registrul otrăvurilor și catalogul controalelor (scris din nou,
  640 de nume). Porțile, în CI, pe `fdde5947` (completul 45466400696, verde la prima trecere, 50 min; cuprinde și
  codul lotului 25): unit 10 307 / 0 (12 sărite, pe Linux), e2e 788 / 788, funcțiile pe emulatoare 136 / 136, paginile
  59 / 59; rapidul, verde pe `fdde5947`, cu feliile sub 10 minute; completele liniei, verzi (`2fe701d3`: 45455123768;
  `6041109d`: 45455611401); pornirea 110,4 kB (plafonul 120; cu ușa 115,1, cu Atelierul 115,4), **totalul
  860,1 / 900 kB (mai sunt 39,9 kB)**, `/admin` 138,3 / 200, contul 30,3 / 32. Urmează lotul 27, relieful singur
  (18.1↑a, `feb7bee1`, cu documentul v28; unit pe `unire-2411ac`, completul în lucru): cu el, totalul ajunge la
  ~873 / 900. Apoi, o singură publicare pentru loturile 23–27. La linii: frezele (16.A↑b-5: fundul plat, frezele de
  rest, dopul și banda; 16.A↑b-4), cotele (10.4↑a-4), atelierul Easy 3Draw (ADR 0340 propus, cu 3.Tu). **La owner:**
  plafonul total (după relief rămân ~27 kB), cele trei întrebări ale lui 3.Tu, arhivarea sesiunilor exportului și
  elicelor, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul
  de sus la 320 px la atingere.
- 24.11.2026, seara: **o linie nouă, atelierul Easy 3Draw: piese și configuratoare, care ia și lucrul elicelor**. Două
  cereri ale owner-ului, scrise în sesiunile liniilor. În sesiunea liniei bibliotecii („sesiunea extensiilor”): „ok,
  vreau sa adaugi mai multe tipuri de piese pentru fiecare categoire, sau sa imbunatatesti piesele si configuratoarele
  care exista deja. vreau ca userii sa poata crea cat mai multe piese, care sa fie si compatibile intre ele nu doar una
  cate una ci si ca constructii complexe”. În sesiunea liniei elicelor: „vreau sa predai ce mai ai in lucru si tot ce
  este nevoie pentru asta sesiunii principale, ca aceasta sa mute si lucrul eliciilor in sesiunea extensiilor”. Deci:
  - linia atelierului o lucrează sesiunea extensiilor, pe ramura ei (`wip/3.Xh-biblioteca-ui`, canalul `biblioteca`);
    nota liniei, `docs/linii/atelier.md`. **Numerele, îndreptate în aceeași seară:** ADR-ul liniei e **0284**
    („Construcțiile din Easy 3Draw: piese noi pe familii, punctele de prindere și Modelul ca asamblare”), propus și
    acceptat de owner în sesiunea liniei, cu 1a–4a, înainte ca linia să fi citit numerele date de sesiunea principală
    (0340–0349, feliile de la 3.Tv); feliile lui sunt **3.Ca–3.Cj**. Rămân așa: 0284 e în intervalul pluginului
    (0280–0289, acum întreg al liniei), literele erau libere, iar o redenumire după acceptare n-ar aduce nimic.
    0340–0349 rămâne al liniei, pentru ADR-urile de după 0289. Prima felie, 3.Ca (conectorul perpendicular, Easy
    3Draw 18.24.0), e gata pe ramură, cu porțile în lucru;
  - **linia elicelor e predată** (`05bdc8ec`, doar documente: `docs/linii/elice.md`, „Predarea”): n-are nimic în
    lucru; cele patru elice sunt în `main` (3.Tq–3.Tt, Easy 3Draw 18.23.0). **3.Tu (piesele rotunde pe același ax în
    vederea „Modelul”; ADR 0283, rezervat) trece la linia atelierului**, cu analiza, cifrele și schița din notă. Cele
    trei întrebări ale ei rămân la owner (axul pieselor rotunde în mijlocul unui știft; „Pune în model” pe același ax;
    rotorul în carcasa lui; recomandările: 1a, 2a, 3a);
  - sesiunea liniei elicelor se poate arhiva după ce nota ei e în `main` (cu lotul 25); în coada owner-ului rămâne
    tipărirea celor patru elice.
- 24.11.2026, seara (a douăzeci și treia unire din cloud): **11.1↑d (rândul comenzilor foii nu trece de foaia lui),
  reparația unei probe instabile a extensiilor și o cursă reparată în fila Setări din `/admin` (3.At), unite în
  `main`**, în lot (sesiunea principală, ramura `unire-2411aa`,
  peste lotul 24). **11.1↑d** (scrisă de sesiunea principală, pe `wip/11.1d-rand-foaie`, `bff5fbcc`, la cererea
  owner-ului din 24.11, cu trei capturi: „si trebuie sa reparam si asta”; ADR 0210, „Felia 11.1↑d”), unită în
  `001b6325`: cu pânza micșorată, rândul de șapte butoane era mai lat decât foaia lui, ieșea peste foaia vecină, iar
  două rânduri se suprapuneau; acum rândul e întreg doar cât încape, se strânge în „⋯” când foaia e mai îngustă pe
  ecran și nu se mai arată sub lățimea unui buton; găsit de probă și reparat: cu cursorul pe rând, rotița nu micșora
  pânza. Otrăvurile 22 / 22 (18 la prima rulare; patru prinse după întărirea probei). **Proba instabilă**
  (`b08898b1`, în `13d9bcad`; doar probe): completul de pe `main` al loturilor 19–21 a căzut la
  `extensii.spec.ts:135`, unde clicul pe „Închide” din cadrul extensiei, dat imediat după ce cadrul apare, nu a ajuns
  la buton. Local nu s-a reprodus (150 din 150), deci a fost provocată: o probă nouă înghite primul clic, o dată;
  ajutorul vechi cade, cel nou (`clicCareInchideCadrul`, care repetă clicul cât cadrul e încă acolo) trece; 168 / 168
  pe fișierele extensiilor, iar otrava (gazda ignoră `host.inchide()`) e prinsă de toate cele trei probe care îl
  folosesc. **3.At** (`cadac6c3`, scrisă de sesiunea principală, linia adminului fiind încheiată): primul complet al
  lotului (pe `001b6325`) a căzut la o singură probă de pe emulatoare, fără legătură cu lotul, „setările utilizării”
  („lot = 61”: butonul Salvează, activ în loc de oprit). Cauza, o cursă adevărată: după „Salvează”, mesajul apărea la
  răspunsul salvării, iar formularul se umplea din nou la citirea de după, peste ce se scrisese între ele. Acum cele
  trei formulare ale filei Setări țin mesajul până la citire (`useMesajDupaCitire`, `src/admin/setari/dupaCitire.ts`);
  două probe noi (citirea întârziată anume, care cădea înaintea reparației; citirea căzută); otrăvurile 5 / 5 din prima, pe emulatoare.
  Documentul rămâne v27; nimic pe server. Ciocnirile, doar în DEVLOG și în lecțiile din `docs/linii/principala.md`.
  Porțile lotului, în CI: primul complet (pe `001b6325`), roșu doar la proba de mai sus (unit 10 300 / 0, e2e
  785 / 785, funcțiile 136 / 136, paginile 56 din 57); cu 3.At, codul lotului a trecut în completul lotului 26, care
  îl cuprinde (45466400696, pe `fdde5947`: cifrele, în decizia unirii a douăzeci și patra); rapidul, verde pe
  `e533068a`. Completul propriu al lotului, pe `cadac6c3` (45465767883), a stat 40 de minute la coadă și a ieșit și
  el verde, cu câteva minute înaintea unirii (unit 10 300 / 0, e2e 785 / 785, funcțiile 136 / 136, paginile 59 / 59). Felia
  rândului foii: totalul +0,7 kB (857,5 / 900), pornirea neschimbată. Loturile 19–22 sunt pe test din 20:32
  (`62569bb2`; proba de fum, bună).
- 24.11.2026, seara (a douăzeci și doua unire din cloud): **fereastra „Exportă G-code”, refăcută (28.8↑a–g), și proba
  repornirii extensiei (3.Xk) unite în `main`**, în lot (sesiunea principală, ramura `unire-2411y`, peste lotul 23), la
  „da, uneste fereastra exportului cand e verde si sa imi spui cand pot sa o arhivez” al owner-ului (în sesiunea
  principală) și la „ok, cand e verde fa unirea”, spus de el în sesiunile celor două linii. **28.8↑a–g** (linia
  exportului, ramura `wip/28.8-export`, `4ee623d3`, cu nota liniei din `ef8a6dd6`; PR-ul `AndreiBesliu/cvs2#11`; ADR
  0290, acceptat de owner cu „1a, 2a, 3a, 4a”), unite în `c4ca5ec2`: lista operațiilor și fișa celei alese, cu
  câmpurile pe grupuri, după întrebarea la care răspund; explicația câmpului activ la vedere și greșeala în grupul
  ei; desenul fiecărei întrebări, din valorile omului, cu cota câmpului activ aprinsă; alegerile ca cartonașe cu poze;
  Rezultatul pe grupuri; Esc și un clic în afară închid fereastra (28.8↑g, cerută de owner după ce a încercat-o pe
  canal: „e ok”). **Nu schimbă ce face fereastra:** aceleași câmpuri, aceleași valori, același program, octet cu octet.
  Otrăvurile, pe felii, toate prinse, afară de una echivalentă (28.8↑g, E03). **3.Xk** (linia bibliotecii, ramura
  `wip/3.Xh-biblioteca-ui`, `23d9a1b1`, PR-ul `AndreiBesliu/cvs2#24`), unită în `373699e6`: doar probe (proba
  repornirii cerute de extensie ține ea ceasul paginii; otrăvurile 8 / 8). **ADR 0233 (rafturile bibliotecii),
  acceptat de owner cu „da, 1a–5a”:** rămâne ce e implementat. Documentul rămâne v27; nimic pe server. Ciocnirile:
  DEVLOG, traducerile roadmap-ului (ambele părți, după cheie) și catalogul controalelor (scris din nou). Porțile
  lotului, în CI, pe `8b218d47` (completul, verde la prima trecere, 60 min): unit 10 297 / 0 (12 sărite, pe Linux), e2e
  781 / 781, funcțiile pe emulatoare 136 / 136, paginile 57 / 57; rapidul, verde pe `8b218d47`; completele liniilor,
  verzi (`4ee623d3`; `23d9a1b1`); pornirea 110,4 kB (plafonul 120; cu ușa 115,1, cu Atelierul 115,4), **totalul
  856,8 / 900 kB (mai sunt 43,2 kB)**, `/admin` 138,2 / 200, contul 30,3 / 32. Lotul 23 a intrat în `main` cu câteva
  minute înainte (`9bbb1d58`); pe test e tot `29ef7e44`, iar completul lotului 22 pe `main` rula la unire. Urmează
  lotul 25: reparația probei extensiilor de la `extensii.spec.ts:135` și 11.1↑d (rândul comenzilor foii nu trece de
  foaia lui, cerută de owner cu trei capturi: „si trebuie sa reparam si asta”); completul lui rula la unire. Apoi, o
  singură publicare pentru loturile 23–25. La linii: frezele (16.A↑h-5; 16.A↑b-3, lista „Din frezele mele” pe
  rândurile exportului, făcută peste fereastra nouă, la „Pe #11, acum” al owner-ului, `AndreiBesliu/cvs2#26`), cotele
  (10.4↑a-4), relieful (18.1↑a, v28, singur în lotul lui), elicele (3.Tu, la răspunsurile owner-ului).
  **La owner:** sesiunea liniei exportului se poate arhiva (din ADR 0290 nu rămâne nimic; ramura ei de pe `origin` intră
  în lista de șters); cele trei întrebări ale liniei elicelor despre vederea „Modelul” din Easy 3Draw (unde stă axul
  pieselor rotunde: owner-ul a văzut că o carcasă și un rotor de același diametru nu se pot așeza centrat); plafonul
  total (mai sunt 43 kB; relieful cere ~13); verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului;
  „cine unește în `main`”; meniul de sus la 320 px la atingere.
- 24.11.2026, seara (a douăzeci și una unire din cloud): **fereastra Setări a cotelor (10.4↑a-3), catalogul de freze
  și felurile noi (16.A↑h-3, 16.A↑h-4) și împărțirea celor două teste grele din rapid, unite în `main`**, în lot
  (sesiunea principală, ramura `unire-2411x`, din `62569bb2`). **Împărțirea testelor** (`49ce2793`, scrisă de sesiunea
  principală la „ok, imparte si cele doua teste grele ramase”; decizia de mai jos): doar probe. **10.4↑a-3** (linia
  cotelor, ramura `wip/10.4-cote`, `9209756f`, PR-ul `AndreiBesliu/cvs2#21`; ADR 0330 §6, după nota owner-ului la
  acceptarea ADR-ului: setările cotelor, într-o fereastră „Setări”), unită în `08e2e50d`: fereastra Setări, cu secțiunea
  Cotele, din meniul contului, din paletă, cu Ctrl+, și din unealta Cote; otrăvurile 37 / 37. **16.A↑h-3 și 16.A↑h-4**
  (linia frezelor, ramura `wip/16.A-freze`, `88b048aa`, PR-ul `AndreiBesliu/cvs2#22`; ADR 0302 §1, §2), unite în
  `9fd71053`: catalogul de freze al nostru (119 freze, cu felurile noi), cu „Pune în frezele mele”; bila, toroidala,
  conica cu vârf rotund și burghiul în bibliotecă, deocamdată fără CAM („în curând în proiect”); otrăvurile 23 / 23 și
  23 / 24 (una, practic echivalentă). Linia frezelor merge mai departe cu 16.A↑h-5 (profilurile), la „continua cu
  16.A↑h-5” al owner-ului: s-a unit commit-ul raportat. Documentul rămâne v27; nimic pe server. Ciocnirile: DEVLOG,
  registrul otrăvurilor și catalogul controalelor (scris din nou, 634 de nume). Porțile lotului, în CI, pe `9fd71053`
  (completul, verde la prima trecere, 70 min cu așteptarea la coadă): unit 10 285 / 0 (12 sărite, pe Linux), e2e 750 / 750, funcțiile pe emulatoare 136 / 136, paginile 57 / 57; rapidul, verde pe `9fd71053`, cu feliile între 4 și 7 minute; completele liniilor, verzi (`aa47863d`; `5bdea116`);
  pornirea 110,4 kB (plafonul 120), totalul 840,5 / 900 kB, `/admin` 138,2 / 200, contul 30,3 / 32. Loturile 19–22 (`62569bb2`) erau în drum spre test: publicarea loturilor 19–21 căzuse la o probă instabilă a extensiilor (`extensii.spec.ts:135`, clicul pe „Închide” din cadru, pierdut; reparată pe ramură, intră cu lotul următor), iar completul lotului 22 pe `main` rula la unire. **ADR 0233 (rafturile bibliotecii), acceptat de owner cu „da, 1a–5a”**, în sesiunea liniei
  bibliotecii: rămâne ce e implementat. În lucru, pe ramuri: biblioteca (3.Xk, doar probe: repornirea extensiei, cu
  ceasul paginii ținut de probă; porțile în lucru), relieful (18.1↑a, v28: își reface porțile peste `main`; intră
  singur în lotul lui), frezele (16.A↑h-5). **Gata pe ramură, la cuvântul owner-ului:** fereastra exportului
  (`AndreiBesliu/cvs2#11`: toate feliile ADR 0290 și 28.8↑g, închiderea cu Esc și cu un clic în afară, cerută de owner
  după ce a încercat-o pe canal; cu `main` `7312d685` adus, totalul e 846,8 / 900 kB). **La owner:** unirea ferestrei
  exportului, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul
  de sus la 320 px la atingere.
- 24.11.2026, seara: **și cele două teste grele rămase în rapid, împărțite** („ok, imparte si cele doua teste grele
  ramase”, în sesiunea principală, după cifrele rapidului cu oracolul rampelor împărțit: felia cea mai lungă ținea tot
  9 min 20 s). **„Căile netede din multe cubice se taie…”** (`cale.recenzie.test.ts`, 24 de cazuri într-un test: 184 s
  în container, 258 s în CI) stă acum în `cale.recenzie.cubice.<1…4>.test.ts`, câte șase cazuri: 43–47 s pe parte.
  **„Poarta de acum și cea de dinainte de ADR 0032 dau aceleași încălcări…”** (`degajari.octeti.oracol.test.ts`, 461
  de programe într-un test: 125 s în container, 195 s în CI) stă în `degajari.poarta.<1…4>.oracol.test.ts`: 30–36 s
  pe parte, cu pragurile întregului (300 de programe, 100 cu încălcări) cerute pe părți (sumele: 301, 102). Judecata
  fiecărui caz e neschimbată, mutată în `ajutor-cale-recenzie.ts` și `ajutor-degajari-poarta.ts`; împărțirea și paza ei
  sunt comune, în `test/unit/ajutor-parti.ts`, folosit acum și de oracolul rampelor. Mutații de control, de mână, 7
  (9 rulări), toate prinse: o parte fără fișier și numărul părților greșit (la cubice), o parte fără fișier și un minim
  slăbit (la poartă), împărțirea comună greșită (prinsă de toate cele trei paze), încălcările nenumărate, raza greșită
  în judecata cubicelor. Listele de otrăvuri care numeau `cale.recenzie` (2.3c-b, 2.8, 3.V) au primit și fișierele
  părților. Limita unei felii a rapidului rămâne 15 minute.
- 24.11.2026, seara (a douăzecea unire din cloud): **3.Xj (căutarea și categoriile în biblioteca extensiilor) și
  oracolul rampelor împărțit, unite în `main`**, în lot (sesiunea principală, ramura `unire-2411v`, din `7312d685`).
  **Oracolul rampelor** (`b491853b`, scris de sesiunea principală la „ok, imparte oracolul rampelor in mai multe
  fisiere”; decizia de mai jos), unit în `b2a56e23`: doar probe. **3.Xj** (linia bibliotecii, ramura
  `wip/3.Xh-biblioteca-ui`, `c11a1c7f`, PR-ul `AndreiBesliu/cvs2#24`; ADR 0233; la „ok, porneste cautarea si
  categoriile” al owner-ului, în sesiunea liniei; unirea, la ordinul în vigoare „unește ce se poate”), unită în
  `049c5dda`: rafturile bibliotecii (lista lor e a aplicației; pe ce rafturi stă o extensie o spune lista bibliotecii,
  nu pachetul), „Caută o extensie”, pastilele rafturilor, starea „nimic găsit”, tastatura; pachetele, neschimbate
  (Easy 3Draw 18.23.0); otrăvurile 78 / 78. Documentul rămâne v27; nimic pe server. Ciocnirile: DEVLOG, indexul
  liniilor și catalogul controalelor (scris din nou, 629 de nume). Porțile lotului, în CI, pe `049c5dda` (completul, verde la
  prima trecere, 53 min): unit 10 258 / 0 (12 sărite, pe Linux), e2e 741 / 741, funcțiile pe emulatoare 136 / 136, paginile 57 / 57; rapidul, verde pe `049c5dda`, cu feliile între 3 și 9 minute; completul liniei,
  verde pe `51ca1a5`; pornirea 110,2 kB (plafonul 120), totalul 831,8 / 900 kB, `/admin` 138,2 / 200, contul 30,3 / 32. Înainte, loturile al șaptesprezecelea și al optsprezecelea au ajuns pe test
  (`29ef7e44`, 24.11, 17:50), cu proba de fum bună; loturile 19–21 (`7312d685`) erau în drum: completul lor pe `main`
  rula la unire. **Rapidul după împărțirea oracolului:** felia cea mai lungă ține tot 9 min 20 s, din cauza altor
  teste grele dintr-un singur test („căile netede din multe cubice…”, 4 min 18 s în CI; „poarta de acum și cea de
  dinainte de ADR 0032…”, 3 min 15 s), deci limita de 15 minute rămâne; împărțirea lor, la cuvântul owner-ului. Urmează, de
  la linia bibliotecii, o felie doar de probe: „două cereri imediat după” repornirea unei extensii, fără timp (acordul
  sesiunii principale: ține de CI-ul verde). În lucru, pe ramuri: relieful (18.1↑a, v28: își aduce `main` și își
  reface porțile, apoi intră singur în lotul lui), frezele (16.A↑h-3), exportul (`AndreiBesliu/cvs2#11`, la cuvântul
  owner-ului). **La owner:** cele cinci întrebări din ADR 0233, fereastra exportului, verificarea juridică (GDPR) a
  utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la atingere.
- 24.11.2026, seara (a nouăsprezecea unire din cloud): **frezele (16.A↑b-2, 16.A↑a-2, 16.A↑h-1, 16.A↑h-2) și
  unealta Cote (10.4↑a-2) unite în `main`**, în lot, cu o probă instabilă reparată înainte (sesiunea principală,
  ramura `unire-2411s`, peste `29ef7e44`). **16.A↑b-2 și 16.A↑a-2** (linia frezelor, ramura `wip/16.A-freze`,
  `d0fa2dde`, PR-ul `AndreiBesliu/cvs2#22`; la „continua cu 16.A↑b-2” și la precizarea owner-ului din sesiunea liniei,
  „sa ai in vedere ca biblioteca de freze trebuie sa fie populata cu freze default standard”), unite în `33fadb06`:
  rândul „Freza” din secțiunea Tăierea, cu frezele bibliotecii care merg pe formele alese (freza aleasă trece pe
  operații într-un pas, cu originea, valorile de lucru și numărul T); setul de pornire, cu id-uri fixe, pus o dată în
  biblioteca fără cont și, la prima sincronizare, într-un cont care n-a avut niciodată freze; otrăvurile 22 / 22 și
  15 / 16 (una, practic echivalentă). **ADR 0302, acceptat de owner cu „Da, 1a–5a”** (în sesiunea liniei): catalogul
  de freze („lista completă, ca în ArtCAM”, cerută de owner) e unul al nostru, iar biblioteca se arată ca listă;
  fișierul ArtCAM `FREZE.tdb`, atașat de owner, nu se citește și nu se copiază (format binar nedocumentat, cu
  conținutul ArtCAM și al unor producători; regula din „Surse”). **16.A↑h-1 și 16.A↑h-2** (aceeași linie,
  `ea2b8111`), unite în `db43ed08`: fereastra „Frezele mele” ca listă, cu fișa frezei și editorul la cerere;
  grupurile omului (câmpul `grup`, fără schemă nouă), cu redenumirea unui grup într-o scriere; otrăvurile 16 / 16 și
  23 / 24 (una echivalentă; alta a găsit focusul pierdut după redenumire, reparat). **10.4↑a-2** (linia cotelor,
  ramura `wip/10.4-cote`, `1500e4b3`, PR-ul `AndreiBesliu/cvs2#21`), unită în `f3283b33`: unealta Cote pe pânză, în
  extensia barei, după Convertește; cotele puse cu lipirea pe punctele formelor; „Duplică foaia” copiază și cotele;
  otrăvurile 35 / 35. Documentul rămâne v27; nimic pe server. **Proba instabilă:** completul lotului 19 singur
  (`33fadb06`) și cel al lotului 17 de pe `main` (`647cebb1`) au căzut, amândouă, la `extensii.lucru.spec.ts:222`:
  clicul pe „Repornește” din cadrul unei extensii nu se mai întorcea, fiindcă reface cadrul pe loc (aceeași cursă ca
  la „Închide”, 23.11). Reprodusă în container (8 din 120, pe zece lucrători) și reparată în `29ef7e44`, doar în probe
  (`clicCareRefaceCadrul`, `test/e2e/ajutor-extensii.ts`): 118 / 120, fără niciun clic neîntors; otrava (gazda ignoră
  `host.reporneste()`) e prinsă. De aceea loturile 19, 20 și 21 au intrat împreună, cu un singur complet, peste
  reparație. Ciocnirile: DEVLOG, indexul ADR, registrul otrăvurilor, fișa etapei 3, catalogul controalelor (scris din
  nou, 624 de nume) și numărul ușilor manualului (117). Porțile lotului, în CI, pe `db43ed08` (completul, verde la
  prima trecere, 53 min): unit 10 240 / 0 (12 sărite, pe Linux), e2e 725 / 725, funcțiile pe emulatoare 136 / 136, paginile 57 / 57; rapidul, verde pe `db43ed08`; completele liniilor, verzi (`e46cc944`, `46da7102`,
  `1500e4b3`); pornirea 110,2 kB (plafonul 120), totalul 830,5 / 900 kB (mai sunt 69,5), `/admin` 138,2 / 200, contul 30,3 / 32. Pe test era lotul al șaisprezecelea (`fdce5f1b`); al șaptesprezecelea și al optsprezecelea, cu proba reparată
  (`29ef7e44`), erau în drum: completul lor pe `main` rula la unire. Pe ramuri, în lucru: frezele (16.A↑h-3, catalogul), biblioteca (3.Xj), relieful (18.1↑a),
  cotele (10.4↑a-3, la cuvântul owner-ului). **Gata pe ramură, la cuvântul owner-ului:** fereastra exportului
  (`AndreiBesliu/cvs2#11`: toate feliile ADR 0290, canalul `export`; linia recomandă unirea înaintea lui 16.A↑b-3).
  **La owner:** fereastra exportului, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine
  unește în `main`”, meniul de sus la 320 px la atingere, oracolul rampelor de 6 minute (împărțit în mai multe fișiere
  sau mutat în complet).
- 24.11.2026, seara: **oracolul rampelor, împărțit în șase fișiere** („ok, imparte oracolul rampelor in mai multe
  fisiere”, în sesiunea principală, la întrebarea de după incidentul rapidului: împărțit sau mutat în nivelul complet).
  `intrari-rampa.corpus.oracol.test.ts` (un singur test, 6 min 19 s) a devenit `intrari-rampa.corpus.<1…6>.oracol.test.ts`,
  câte unul pe parte a corpusului (cazul k merge în partea (k mod 6) + 1), cu judecata fiecărui caz neschimbată, mutată
  în `test/unit/ajutor-intrari-rampa-corpus.ts`. Măsurat: 338 de cazuri, 30–63 s pe parte, 2 min 11 s toate, în
  paralel, în container; nicio încălcare, aceleași numărători (199 de programe, 1 554 de treceri cu rampa pe intrare,
  1 513 punți judecate). Pragurile testului întreg se cer acum pe părți, fiecare cu partea ei din prag (rotunjită în
  sus), deci suma nu coboară sub cele de dinainte; partea 1 cere și exact șase fișiere și acoperirea corpusului întreg,
  fiecare caz o dată (patru otrăvuri, toate prinse: o parte fără fișier, împărțirea greșită, minimele slăbite, numărul
  părților greșit). Rămâne în nivelul rapid. Limita unei felii a rapidului rămâne 15 minute, ca pază.
- 24.11.2026, după-amiaza (a optsprezecea unire din cloud): **11.1↑c (comenzile foii pe pânză) și 14.C↑d (butonul
  Admin, doar pentru personal) unite în `main`** (sesiunea principală, ramura `unire-2411n`, din `64a63b48`). Amândouă,
  cerute de owner în sesiunea principală, pe 24.11 („ok, cand sunt verzi frezele fa unirea, pana atunci vreau sa faci
  ceva simplu. vreau ca plansele sa aiba controalele din meniu si sub ele, si sa apara doar la hover sau cand sunt
  selectate”; „si vreau in meniu un buton pentru admin, care apare daca esti logat ca admin”), și scrise aici, pe
  ramura `wip/11.1c-controale-foi` (`9a8aa992`), unită în `7584747a`. **11.1↑c** (ADR 0210 §1): sub fiecare foaie de pe
  pânză, rândul cu cele șapte comenzi ale meniului ei, ca iconițe; al foii active mereu, al unei vecine doar cu mausul
  pe ea; același registru ca meniul; ștergerea unei foi cu piese întreabă în rând. **14.C↑d** (ADR 0132 §11): butonul
  Admin la mijlocul meniului global, doar cu planul `personal`, un link spre `/admin` în altă filă; nu se arată pe
  telefon și nu dă niciun drept. Documentul și serverul, neschimbate. Otrăvurile 41 / 41 (39 la prima rulare; două
  prinse după întărirea probei). **Găsit de primul complet al ramurii:** proba Cuțitului la Liber (`cutit.spec.ts:421`)
  își pornea urma exact pe rândul foii active; un gest nu poate începe pe rând, deci proba pornește acum de deasupra
  plăcii. Varianta de rezervă, la cuvântul owner-ului: și rândul foii active doar cu mausul pe ea. Ciocnirile unirii:
  DEVLOG, fișa etapei 3 și catalogul controalelor (scris din nou, 622 de nume). Porțile, în CI, pe `7584747a`
  (completul, verde la prima trecere, 66 min pe un runner lent): unit 10 190 / 0 (12 sărite, pe Linux), e2e 707 / 707, funcțiile pe emulatoare 136 / 136, paginile 57 / 57; rapidul, verde și pe `a1723e7d`, cu `main`
  (`647cebb1`) adus; pornirea 110,1 kB (plafonul 120), totalul 816,8 / 900 kB, `/admin` 138,2 / 200, contul 30,3 / 32. Înainte, lotul al șaisprezecelea a ajuns pe test (`fdce5f1b`, 24.11, 15:35), cu
  serverul: funcția `freze` creată, indexurile și regulile publicate; lotul al șaptesprezecelea, cu limita rapidului
  (`647cebb1`), era în drum: completul lui pe `main` rula la unire. Pe ramuri, în lucru: frezele (16.A↑b-2 și 16.A↑a-2,
  `AndreiBesliu/cvs2#22`; ADR 0302 propus, la owner), biblioteca (3.Xj), relieful (18.1↑a), cotele (10.4↑a-2, la
  „continuă” al owner-ului), exportul (`#11`, la cuvântul owner-ului). **La owner:** fereastra exportului, verificarea
  juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, meniul de sus la 320 px la
  atingere (butoanele se suprapun: ce pleacă de pe rând).
- 24.11.2026, după-amiaza (a șaptesprezecea unire din cloud): **reparația căderii de noapte, 10.4↑a-1 (cotele:
  modelul și proba G-code-ului) și 3.Tt (elicea de barcă înclinată spre pupa) unite în `main`**, în lot (sesiunea
  principală, ramura `unire-2411m`, din `fdce5f1b`). **Incidentul:** completul de noapte programat a ieșit roșu pe
  `main` (`4ef990f5`, rularea 45380945393), la o singură probă de pe emulatoare,
  `utilizare.emulator.spec.ts:233` (A.8d): din evenimentele mașinii lipsea „pornita”. Cauza, la rădăcină:
  `evenimenteMasina` compară două stări ale sesiunii văzute la rând, iar starea se vede la redesenare, nu la fiecare pas
  al fluxului; programul de probă, de câteva linii pe mașina simulată, a ajuns de la „pregătit” la „terminat” între două
  redesenări. Nu e doar proba: o lucrare scurtă era numărată terminată fără să fi pornit, deci lipsea din pasul al
  patrulea al drumului principal. Reparația (`bae574a8`, scrisă de sesiunea principală, linia adminului fiind
  încheiată): de la „legată” sau „gata”, o pauză, o oprire cerută de program, capătul sau întreruperea spun întâi
  pornirea; proba unitară reproduce căderea, iar patru otrăvuri noi (A.8d, M08–M11) sunt prinse. Completele pornite de
  mână pe același cod (`e3a9e512`, loturile 10–15) trecuseră proba. **10.4↑a-1** (linia cotelor, ramura
  `wip/10.4-cote`, `47be5f42`, PR-ul `AndreiBesliu/cvs2#21`; ADR 0330, acceptat de owner cu 1a–6a și cu nota lui:
  setările cotelor, într-o fereastră „Setări”), unită în `f25249cf`: cota ca element al foii (`foaie.cote`, fără schemă
  nouă), modelul pur, judecata ușii adusă la cerere, comanda `inlocuieste-cote`, regula de import `cam-fara-cote` și
  proba G-code-ului neatins, scrisă prima; fără interfață încă; otrăvurile 30 / 30. A intrat devreme, la cererea
  sesiunii principale, ca linia reliefului să aducă `main` înaintea migrării ei la v28. **3.Tt** (linia elicelor,
  ramura `wip/3.Tq-elice`, `ba09a10b`, PR-ul `AndreiBesliu/cvs2#19`; ADR 0282, „Implementarea (3.Tt)”; la „pornește
  înclinarea spre pupa ca opțiune” și „cand e verde fa unirea” ale owner-ului, în sesiunea liniei), unită în
  `d57ca962`: câmpul „Înclinarea spre pupa (°)”, 0–15°, implicit 0, în editorul elicei de barcă; vârful urcă cu
  (R − rh) · tan θ, butucul crește până la el; elicea se tipărește cu suportul programului de feliere; fără
  înclinare, elicea iese identică la octet cu 18.22.0; pachetul 18.23.0; otrăvurile 35 / 35 și 5 / 5. Cu lotul a
  intrat și nota liniei bibliotecii (`e0922fc3`, doar documente, PR-ul `#23`). Ciocnirile, doar în DEVLOG și într-un
  rând din registrul otrăvurilor. Nimic pe server. Porțile lotului, în CI, pe `d57ca962` (completul, verde la prima trecere, 52 min cu așteptarea la coadă):
  unit 10 186 / 0 (12 sărite, pe Linux), e2e 697 / 697, funcțiile pe emulatoare 136 / 136, paginile 57 / 57; completele liniilor, verzi (`47be5f42`; `ba09a10b`); pornirea 110,0 kB (plafonul 120; cu ușa 114,6, cu Atelierul 114,9, măsurate de linia cotelor), totalul 815,9 / 900 kB, `/admin` 138,2 / 200, contul 30,3 / 32. Lotul al șaisprezecelea
  (`fdce5f1b`) era încă în drum spre test: completul lui pe `main` rula la unire. Pe ramuri, în lucru: frezele (16.A↑b-2, `AndreiBesliu/cvs2#22`), cotele (10.4↑a-2), relieful (18.1↑a),
  exportul (`#11`, la cuvântul owner-ului). În sesiunea principală, gata pe ramură, cu canalul `foi`: 11.1↑c
  (comenzile foii pe pânză) și 14.C↑d (butonul Admin). **La owner:** fereastra exportului, verificarea juridică (GDPR)
  a utilizării aplicației înaintea live-ului, „cine unește în `main`”.
- 24.11.2026, după-amiaza (a șaisprezecea unire din cloud): **16.A↑c (biblioteca de freze în cont) și 3.Xi
  (extensiile, stările de lângă drumul bun) unite în `main`**, în lot (sesiunea principală, ramura `unire-2411k`, din
  `4ef990f5`), la „ok, cand sunt verzi frezele fa unirea” al owner-ului (în sesiunea principală) și la „ok, cand e
  verde fa unirea”, spus în sesiunea liniei bibliotecii, care a scris întâi aici. **16.A↑c** (linia frezelor, ramura
  `wip/16.A-freze`, `9943b23f`, PR-ul `AndreiBesliu/cvs2#20`; ADR 0300 §3, §7; la „b, pornește 16.A↑c”), unită în
  `6b74074d`: frezele omului se țin în cont, prin callable-ul nou `freze` (`conturi/{uid}/freze`, închise clientului);
  capabilitatea nouă `cloud`; îmbinarea pe câmpuri față de ultima versiune comună, banda conflictului, „Adaugi cele N
  freze din acest browser în cont?” la prima deschidere cu contul; documentul rămâne v27; otrăvurile 47 / 47. Linia a
  mers mai departe pe ramură (16.A↑b-2, vârful `0ffb2599`): s-a unit commit-ul raportat. **3.Xi** (linia bibliotecii,
  ramura `wip/3.Xh-biblioteca-ui`, `0f043f31`, PR-ul `AndreiBesliu/cvs2#17`; ADR 0232, acceptat de owner cu 1a–5a, în
  sesiunea liniei), unită în `f12308de`: starea unei extensii care nu pornește, redeschiderea după o versiune nouă și
  după reîncărcare, filele „Din bibliotecă” și „Instalate”, captura mărită, un `.zip` de extensie lăsat pe planșă,
  „Deschide <nume>” în paletă, punctul de pe butonul Extensii; pachetele, neschimbate (Easy 3Draw 18.22.0); otrăvurile
  55 / 56, 41 / 43 și 60 / 60. Ciocnirile lotului, doar în DEVLOG, în fișa etapei 3 și în catalogul controalelor (scris
  din nou). **La publicare merge și serverul:** funcția nouă `freze` (callable, `europe-central2`, App Check),
  `firestore.indexes.json` (scutirea câmpului `json`), `cont` și `administreazaConturile` cu capabilitatea `cloud`;
  regulile nu se schimbă. Porțile lotului, în CI, verzi la prima trecere pe `f12308de` (completul, 50 min 24 s): unit
  10 162 / 0 (12 sărite, pe Linux), e2e 694 / 694, funcțiile pe emulatoare 136 / 136, paginile 57 / 57; completele
  liniilor, verzi (`a70f1ea2`; `da00b854`); pornirea 109,9 kB (plafonul 120; cu ușa 114,4, cu Atelierul 114,7), totalul
  814,3 / 900 kB, `/admin` 138,2 / 200, contul 30,3 / 32. Înainte, lotul al cincisprezecelea a ajuns pe test
  (`e3a9e512`, 24.11, 13:54). **Liniile noi, acceptate de owner în sesiunile lor:** relieful, ADR 0310 (1a–6a);
  cotele, ADR 0330 (1a–6a). **Schema, schimbată față de decizia de la prânz:** v28 e a reliefului (forma `relief`,
  felia 18.1↑a); cotele nu cer schemă (stau pe foaie, `foaie.cote`, ca ghidajele și imaginile); următorul număr liber
  e v29, dat de sesiunea principală la cerere. Urmează, pe ramura de unire `unire-2411l`: 3.Tt (elicele, înclinarea
  spre pupa, Easy 3Draw 18.23.0, `AndreiBesliu/cvs2#19`). În lucru în sesiunea principală, la cererea owner-ului din
  24.11 („vreau ca plansele sa aiba controalele din meniu si sub ele, si sa apara doar la hover sau cand sunt
  selectate”; „si vreau in meniu un buton pentru admin, care apare daca esti logat ca admin”): feliile 11.1↑c și
  14.C↑d, pe `wip/11.1c-controale-foi`, cu canalul `foi`. **La owner:** fereastra exportului (`#11`), verificarea
  juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”.
- 24.11.2026, după-amiaza (a cincisprezecea unire din cloud): **A.7 (adminul pe telefon) unită în `main`** (sesiunea
  principală, ramura `unire-2411h`, din `41233474`), la „ok, cand e verde fa unirea” al owner-ului. Linia adminului,
  ramura `wip/A.1-admin`, `c08a24bc`, PR-ul `AndreiBesliu/cvs2#13` (ADR 0260 §7; `3.As` în fișa etapei 3), unită în
  `458befb9`: sub 640 px, `/admin` are jos o bară cu Azi, Erori și Tichete (doar cele pe care rolul le vede, cu numerele
  lor) și „Mai mult”, iar restul filelor stau într-un sertar, deschis de ☰ sau de „Mai mult”; un tichet se citește și
  primește răspuns pe telefon, iar proiectul atașat se descarcă doar de pe calculator; nimic nu iese din ecran în
  dreapta, iar bara de jos nu acoperă capătul paginii; otrăvurile 9 / 9, toate pe emulatoare. **Cu ea, linia adminului
  e încheiată** (ADR 0260: A.1–A.7; ADR 0262: A.8–A.11). Nimic pe server; nimic în pornire. Ramura avea `main`
  (`f536a4cc`, cu plafonul pornirii); nicio ciocnire, iar codul unirii e chiar al lui `c08a24bc` (`git diff` gol în
  afara fișierelor `.md`). Față de `b064e954`, cu completul verde, `c08a24bc` adaugă doar constanta plafonului din
  `scripts/build-determinist.ts` și documente, cu rapidul verde pe el. Porțile, în CI, verzi pe `b064e954` (completul,
  48 min 2 s): unit 10 111 / 0 (12 sărite, pe Linux), e2e 655 / 655, funcțiile pe emulatoare 126 / 126, paginile
  55 / 55; pornirea 109,9 kB (plafonul 120; cu ușa 114,4, cu Atelierul 114,7), totalul 806,1 / 900 kB, `/admin`
  138,2 / 200. Înainte, lotul al paisprezecelea a ajuns pe test (`356db9bd`, 24.11, 12:26), cu serverul. Pe ramuri, în
  lucru: frezele (16.A↑c-1 și 16.A↑c-2, biblioteca de freze în cont), exportul (`AndreiBesliu/cvs2#11`, la cuvântul
  owner-ului); pornite pe 24.11, cu brief-urile date: relieful (18.1↑) și cotele (10.4↑). Propus, la owner: ADR 0232
  (`#17`). **La owner:** fereastra exportului, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului,
  „cine unește în `main`”.
- 24.11.2026, la prânz: **două linii noi, relieful și cotele** (la „ce urmeaza in roadmap si nu a fost atins deloc si
  putem incepe” și, după lista cu recomandarea, „ok, scrie brief-ul pentru relief si pentru cote”, în sesiunea
  principală). **Relieful** (felia 18.1↑, adusă din etapa 18: nucleul reliefului, relieful din imagine, prelucrarea 3D
  din relief): ramura `wip/18.1-relief`, ADR-urile 0310–0329, canalul `relief`, nota `docs/linii/relief.md`. E primul
  lucru din blocul relief + 3D (etapele 18–24), care ține 31 din cele 40 de rânduri v1 ale pragului încă nepornite; se
  sprijină pe ce e deja hotărât (straturi Float32 pe dale de 256 × 256, calculul în workere, fără GPU în v1, CAM 3D doar
  pe câmpul conservativ: `PLAN.md` §3, ADR 0010–0012, 0015) și pe sonda `docs/faza2/sonde/s5-relief`. **Cotele** (felia
  10.4↑, rândul „Cote” din prag, etapa 10): ramura `wip/10.4-cote`, ADR-urile 0330–0339, canalul `cote`, nota
  `docs/linii/cote.md`. Amândouă pornesc cu ADR-ul propus, schița și întrebările, apoi codul, la răspunsuri. **Schema
  documentului:** e v27; rezervate, v28 pentru cote și v29 pentru relief (numărul îl dă sesiunea principală, la cerere).
  Brief-urile, date owner-ului ca fișiere, de lipit în câte o sesiune cloud nouă, pe ramura ei. Celelalte neatinse, în
  ordinea în care pot porni: 3D din modele (etapa 20, după nucleul reliefului), textura din freză, ghilotina și
  burghiele multiple (etapa 17), transformarea traseelor (etapa 10, după fereastra exportului), canelurile, teșirea și
  Raised Round (etapa 16, după 16.A↑b), facturarea (etapa 27, după deciziile owner-ului pe niveluri); și patru linii
  hotărâte pe 13.11, nepornite: proiectele multiple cu fișierul `.cvs2`, clipboardul, simularea ca vedere unică,
  editarea textului pe loc.
- 24.11.2026, la prânz: **plafonul pornirii 120 kB** („ok, ridica plafonul pornirii la 120 kB”, în sesiunea principală,
  după raportul unirii a paisprezecea: pornirea cu ușa și cu Atelierul era la 114,7 / 115 kB, cu 0,3 kB rămași). ADR
  0145 (scris de sesiunea principală, pe `unire-2411f`); constanta porții din `scripts/build-determinist.ts`. Sub
  plafon stau, ca până acum, toate trei măsurile: pornirea, pornirea cu ușa și pornirea cu ușa și bucata aranjamentului
  ales; acum rămân ~5,3 kB. **Regula feliilor nu se schimbă:** ce nu trebuie înaintea primei randări stă într-o bucată
  la cerere, iar felia își spune în raport cât adaugă în pornire. Totalul (900 kB, ADR 0301), ușa (8 kB), `/admin` și
  contul rămân. O creștere următoare cere iar decizia scrisă.
- 24.11.2026, la prânz (a paisprezecea unire din cloud): **3.Ts (ventilatorul cu carcasă), A.11b–A.11e (utilizarea
  aplicației: pașii la raportare, cronologia unui om, sesiunea raportării, disocierea) și 16.A↑b-1 (documentul v27 și
  valorile frezei în program) unite în `main`**, în lot (sesiunea principală, ramura `unire-2411e`, din `fafb95e7`).
  **3.Ts** (linia elicelor, ramura `wip/3.Tq-elice`, `3218781c`, PR-ul `AndreiBesliu/cvs2#15`; ADR 0282, „Implementarea
  (3.Ts)”; la „continua” al owner-ului, în sesiunea liniei), unită în `e14e553a`: a treia piesă a filei „Elice” din
  atelierul Easy 3Draw, cu două piese: rotorul (3–12 palete răsucite, cu pas constant, cu un inel la alegere) și carcasa
  (tubul tipărit în picioare, cu 2 sau 4 urechi groase cât o grindă, cu găurile pe grila axului); „Repede” pe grila de
  știfturi și „Fă ventilatorul”; privirea pe randare a găsit peretele carcasei peste marginea găurii de deasupra
  urechii, reparat cu un canal prin perete; pachetul 18.22.0; otrăvurile 134 / 134 și 9 / 9. **A.11b–A.11e** (linia
  adminului, ramura `wip/A.1-admin`, `c3f80a74`, PR-ul `AndreiBesliu/cvs2#13`; ADR 0262; `3.Ao`–`3.Ar` în fișa etapei
  3), unite în `8ccb66e8`: bifa „Atașează ultimii pași din aplicație” la raportare, arătați în fila Tichete;
  permisiunea nouă „Utilizare: sesiuni”, cu Activitatea unui cont (fila Utilizatori) și Sesiunea raportării (fila
  Tichete), citite prin server, cu auditul fiecărei citiri; „Desparte utilizarea de cont…”, cu pseudonimul ținut doar
  pe server; otrăvurile 10 / 10, 19 / 19, 11 / 11 și 12 / 12. A.11 e încheiată. **16.A↑b-1** (linia frezelor, ramura
  `wip/16.A-freze`, `112c32f6`, PR-ul `AndreiBesliu/cvs2#16`; ADR 0300 §5; la „continua” al owner-ului), unită în
  `32b33a42`: **documentul v27** (`biblioteca`, `regim` și `tais` pe orice freză a unei operații; migrarea doar cu
  numărul), oracolul documentului și corpusul de aur la v27, iar în program turația, avansul și plonjarea fiecărei freze
  (fără valori, programul de azi, octet cu octet); fără interfață încă (vine în 16.A↑b-2); otrăvurile 34 / 34. **Un
  câmp nou al documentului ia de acum v28.** Completul liniei căzuse întâi la `placute.spec.ts` (cerea documentul salvat
  la v26), reparat în `112c32f6`. Ciocnirile lotului: DEVLOG, un rând de tabel în fișa etapei 3 și catalogul
  controalelor, scris din nou pe ramura de unire (trasarea și adminul îl atinseseră). Adminul împinsese A.7 peste
  commit-ul raportat: s-a unit commit-ul, nu vârful; vârfurile elicelor și frezelor aduceau doar `main`. **La publicare
  merge și serverul:** funcțiile `utilizare` și `tichete`, regulile Firestore (colecția pseudonimelor rămâne închisă) și
  două indexuri compuse pe `utilizare`. Porțile lotului, în CI, verzi la prima trecere pe `32b33a42` (completul,
  48 min 55 s): unit 10 111 / 0 (12 sărite, pe Linux), e2e 655 / 655, funcțiile pe emulatoare 126 / 126, paginile
  53 / 53; completele liniilor, verzi (`3218781c`; `eaa0a356`, cu codul lui `c3f80a74`; `112c32f6`); **pornirea
  109,9 kB (plafonul 115; cu ușa 114,4, cu Atelierul 114,7: mai sunt 0,3 kB)**, totalul 806,1 / 900 kB, `/admin`
  137,9 / 200, contul 30,1 / 32. Lotul al treisprezecelea (`fafb95e7`, 25.8↑b) era încă în drum spre test: completul
  lui pe `main` rula la unire. Urmează, la raport: A.7 (adminul pe telefon, pe ramură), 16.A↑b-2. Neunită, la cuvântul
  owner-ului: fereastra exportului (`AndreiBesliu/cvs2#11`). Propus, la owner: ADR 0232 (auditul UI/UX al extensiilor,
  `#17`). **La owner:** plafonul pornirii (mai sunt 0,3 kB: următoarea felie care adaugă în pornire nu mai încape),
  fereastra exportului, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”.
- 24.11.2026, înainte de prânz (a treisprezecea unire din cloud): **25.8↑b („Calibrează” și „Trasează…” din imaginea
  de pe foaie) unită în `main`** (sesiunea principală, ramura `unire-2411d`, din `df9ae539`). Linia trasării, ramura
  `wip/25.1-trasare`, `ed6014c5`, PR-ul `AndreiBesliu/cvs2#14` (ADR 0272 §6, §7, §10; pornită de owner în sesiunea
  liniei, la „pornește 25.8↑b”), unită în `f7f4510f`. În rândul imaginii din „Imaginile foii”: **Calibrează** (clic pe
  cele două capete ale unei lungimi cunoscute, apoi distanța adevărată: imaginea se scalează uniform, în jurul primului
  capăt, într-un pas de anulare) și **Trasează…** (zona trasă peste imagine sau toată imaginea; fereastra trasării se
  deschide la scara imaginii, iar „Importă” pune vectorii exact peste ea, la locul și rotirea ei); raportul foilor spune
  numele imaginilor fiecărei foi. Cât ține un mod al pânzei, editorul e oprit (`Editare.activ`), și în modul urechilor
  alese. Documentul rămâne v26; nimic pe server; otrăvurile 46 / 46. Ramura avea `main` (`df9ae539`); nicio ciocnire,
  iar codul unirii e chiar al lui `01474f96` (`git diff` gol în afara fișierelor `.md`), pe care au trecut porțile
  liniei. Porțile, în CI, verzi pe `01474f96` (completul, 51 min 40 s): unit 10 066 / 0 (12 sărite, pe Linux), e2e
  649 / 649, funcțiile pe emulatoare 122 / 122, paginile 51 / 51; **pornirea 109,8 kB (plafonul 115; cu ușa 114,3, cu
  Atelierul 114,6: mai sunt 0,4 kB)**, totalul 804,7 / 900 kB, `/admin` 135,0 / 200. Înainte, lotul al doisprezecelea a
  ajuns pe test (`df9ae539`, 24.11, 09:41), cu serverul. **Lotul următor, pregătit:** 3.Ts (elicele: ventilatorul cu
  carcasă, Easy 3Draw 18.22.0; `AndreiBesliu/cvs2#15`, completul verde pe `3218781c`), A.11b–A.11e (adminul, `#13`,
  completul în lucru) și 16.A↑b-1 (frezele: documentul v27, `#16`; completul pe `f5f1177b` a căzut pe o probă a
  plăcuțelor care cerea documentul salvat la v26, reparată de linie în `112c32f6`, cu completul reluat). Unirea lor de
  probă, locală, cu trasarea: ciocniri doar în DEVLOG, în fișa etapei 3 și în catalogul controalelor (scris din nou);
  tipurile, importurile și traducerile trec; pornirea 109,9 kB (cu ușa 114,4, **cu Atelierul 114,7 / 115**), totalul
  806,1 / 900, `/admin` 137,9 / 200. Neunită, la cuvântul owner-ului: fereastra exportului (`#11`). Propus, la owner:
  ADR 0232 (auditul UI/UX al extensiilor, linia bibliotecii, `#17`). **La owner:** plafonul pornirii (după lotul
  următor rămân 0,3 kB), fereastra exportului, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului,
  „cine unește în `main`”.
- 24.11.2026, dimineața (a douăsprezecea unire din cloud): **A.10 și A.11a (utilizarea aplicației: fluxurile și pașii
  dinaintea unei erori) unite în `main`** (sesiunea principală, ramura `unire-2411c`, din `883a8caa`). Linia adminului,
  ramura `wip/A.1-admin`, `0580f504`, PR-ul `AndreiBesliu/cvs2#13` (ADR 0262; `3.Am` și `3.An` în fișa etapei 3), unite
  în `7f6f4069`. **A.10:** jobul de noapte scrie și fluxurile zilei: secvențele (3 și 4 acțiuni reușite la rând, pe
  sesiune; cele mai dese 150 pe zi) și drumul principal ca pâlnie (deschiderea, desenul sau importul, rolul, exportul
  G-code reușit, lucrarea pe mașină; fiecare sesiune, până la pasul cel mai departe); în fila Utilizare, secțiunea
  Fluxurile și durata unei sesiuni (mediana); otrăvurile 23 / 23. **A.11a:** raportul unei erori poartă ultimii pași ai
  omului dinaintea ei (implicit 30, din Setări; 0 îi oprește): felul, id-ul, rezultatul și cât înainte, fără nimic din
  desen; pașii se iau în clipa erorii; serverul îi verifică pas cu pas și aruncă ce nu e un pas, nu raportul; fila Erori
  îi arată sub eroarea aleasă; nota de confidențialitate o spune, în ambele limbi; A.11 s-a despărțit în A.11a–A.11d;
  otrăvurile 29 / 29. Ramura mersese mai departe (A.11b, A.11c), deci sesiunea principală a întrebat linia ce commit
  unește, iar linia l-a scris în PR. Față de `82ec5424`, cu completul verde, `0580f504` adaugă doar traducerile
  roadmap-ului, otrăvurile și documente (rapidul verde pe el); codul unirii e chiar al lui `0580f504` (`git diff` gol în
  afara fișierelor `.md`). Ramura avea `main` `89962b4d` (până la `883a8caa`, doar documente); nicio ciocnire. **La
  publicare merge și serverul:** funcțiile `logClientError` (primește pașii) și `agregaUtilizarea` (scrie fluxurile);
  fără reguli, permisiuni sau indexuri noi. Porțile, în CI, verzi pe `82ec5424` (completul, 42 min 8 s): unit
  10 054 / 0 (12 sărite, pe Linux), e2e 646 / 646, funcțiile pe emulatoare 122 / 122, paginile 51 / 51; **pornirea
  109,6 kB (plafonul 115; cu ușa 114,1, cu Atelierul 114,4: mai sunt 0,6 kB)**, totalul 800,1 / 900 kB, `/admin`
  135,0 / 200. Înainte, lotul al unsprezecelea a ajuns pe test (`883a8caa`, 24.11, 07:14), cu serverul. Pe ramura liniei,
  în lucru: A.11b (bifa „Atașează ultimii pași” la raportare; completul pe `cd00283b`), A.11c (cronologia unui om), apoi
  A.11d și A.7. Neunită, la cuvântul owner-ului: fereastra exportului (`AndreiBesliu/cvs2#11`). **La owner:** fereastra
  exportului, verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”, plafonul
  pornirii (mai sunt 0,6 kB).
- 24.11.2026, dimineața (a unsprezecea unire din cloud): **A.9a și A.9b (utilizarea aplicației: sumele zilei, jobul de
  noapte și fila Utilizare) unite în `main`** (sesiunea principală, ramura `unire-2411b`, din `89962b4d`). Linia
  adminului, ramura `wip/A.1-admin`, `dbb0306a`, PR-ul `AndreiBesliu/cvs2#13` (ADR 0262; `3.Ak` și `3.Al` în fișa etapei
  3), unite în `95dddbe0`. **A.9a:** jobul `agregaUtilizarea` (02:30, ora României, cu marcajul lui) adună ieri și
  alaltăieri în `utilizareZi/{zi}`: acțiunile, uneltele, ferestrele, dialogurile, clicurile, calculele, mașina și
  imprimanta, sesiunile, cu clienții deosebit de personal; fără conturi în sume (oamenii distincți, într-o schiță
  HyperLogLog, deci aproximativi), așa că sumele se pot ține 2 ani; permisiunea nouă „Utilizare: citește”; otrăvurile
  27 / 27. **A.9b:** fila Utilizare din `/admin` (grupul Produs, după Sugestii): perioada (7, 30 sau 90 de zile) și cine
  (clienții, personalul, toți); oamenii activi, sesiunile, programele exportate, refuzurile; cele mai folosite acțiuni;
  ce nu se folosește; frecările; duratele calculelor; citește doar sumele zilelor, niciodată loturile; otrăvurile
  26 / 26. Ramura avea `main` (`89962b4d`); nicio ciocnire, iar codul unirii e chiar al lui `6b79c317` (`git diff` gol în
  afara fișierelor `.md`), pe care au trecut porțile liniei. **La publicare merge și serverul:** funcția nouă
  `agregaUtilizarea`, regulile Firestore (`utilizareZi`, citite cu „Utilizare: citește”) și indexurile (TTL pe
  `utilizareZi`); funcția `utilizare`, neschimbată. Porțile, în CI, verzi pe `6b79c317` (completul, 52 min 37 s): unit
  10 045 / 0 (12 sărite, pe Linux), e2e 646 / 646, funcțiile pe emulatoare 120 / 120, paginile 50 / 50; pornirea
  109,4 kB (plafonul 115; cu ușa 113,9, cu Atelierul 114,2), totalul 799,6 / 900 kB (neschimbat), `/admin` 133,2 / 200,
  fila Utilizare 3,8 / 25 (doar online). Înainte, lotul al zecelea a ajuns pe test (`89962b4d`, 24.11, 04:59), cu
  serverul. Pe ramura liniei, în lucru: A.10 (fluxurile în fila Utilizare), apoi A.11 și A.7. Neunită, la cuvântul
  owner-ului: fereastra exportului (28.8↑a–b-3, `AndreiBesliu/cvs2#11`). **La owner:** fereastra exportului,
  verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”.
- 24.11.2026, spre dimineață (a zecea unire din cloud): **A.8c și A.8d (utilizarea aplicației: dialogurile, clicurile
  fine, calculele, mașina și imprimanta) unite în `main`** (sesiunea principală, ramura `unire-2411a`, din `b1797933`).
  Linia adminului, ramura `wip/A.1-admin`, `fbbc8934`, PR-ul `AndreiBesliu/cvs2#13` (ADR 0262; `3.Ai` și `3.Aj` în fișa
  etapei 3), unite în `80d3eb70`. **A.8c:** clicul pe un control pleacă după numele lui din cod (catalogul
  `src/app/catalogControale.ts`, strâns de `scripts/catalog-controale.ts`); un clic pe un buton al registrului sau pe o
  unealtă nu pleacă a doua oară; rotița e zoom pe pânză și derulare în rest, cu treptele unui gest într-un eveniment;
  dialogurile: deschis, apoi „gata” sau „renunțat”; clicurile, derularea și zoom-ul se opresc din Setări. **A.8d:**
  felurile `calcul` (calculele bazinului CAM și citirea importului, cu durata și mărimea în trepte), `masina` (legarea,
  lucrarea, codurile controlerului) și `imprimanta` (legarea, lucrarea, evenimentele), fără nume, adrese, G-code sau
  valori exacte; nota de confidențialitate le spune, în ambele limbi. Otrăvurile 32 / 33 (E11, rotița prinsă la bubbling,
  echivalentă azi) și 36 / 36. **Regula ei, pentru toate liniile:** un atribut de nume nou, scris de mână pe un control,
  cere `node scripts/catalog-controale.ts --scrie`; la unirea a două linii cu controale noi, catalogul se scrie din nou
  pe ramura de unire. Ramura avea `main` (`b1797933`); nicio ciocnire, iar codul unirii e chiar al lui `ba1b4b0c` (`git
  diff` gol în afara fișierelor `.md`), pe care au trecut porțile liniei. **La publicare merge și serverul:** funcția
  `utilizare`, cu felurile noi ale contractului; fără reguli sau indexuri noi. Porțile, în CI, verzi pe `ba1b4b0c`
  (completul, 61 min 29 s): unit 10 031 / 0 (12 sărite, pe Linux), e2e 646 / 646, funcțiile pe emulatoare 117 / 117,
  paginile 48 / 48; pornirea 109,4 kB (plafonul 115; cu ușa 113,9, cu Atelierul 114,2), totalul 799,6 / 900 kB, `/admin`
  131,3 / 200. Înainte, lotul al nouălea a ajuns pe test (`b1797933`, 24.11, 02:07). Pe aceeași ramură a liniei, cu
  completul verde pe `c549a600`, dar neraportate încă: A.9a (sumele zilei, jobul de noapte `agregaUtilizarea`, permisiunea
  „Utilizare: citește”) și începutul lui A.9b; vin în lotul următor, cu funcția, regulile și indexurile lor. Neunită, la
  cuvântul owner-ului: fereastra exportului (28.8↑a–b-2, `AndreiBesliu/cvs2#11`). **La owner:** fereastra exportului,
  verificarea juridică (GDPR) a utilizării aplicației înaintea live-ului, „cine unește în `main`”.
- 24.11.2026, noaptea (a noua unire din cloud): **16.A↑a (biblioteca de freze) unită în `main`, cu plafonul total
  de 900 kB** (sesiunea principală, ramura `unire-2311k`, din `ebfb1f82`). **16.A↑a** (linia frezelor, ramura
  `wip/16.A-freze`, `218eed21`, PR-ul `AndreiBesliu/cvs2#12`; ADR 0300, acceptat de owner cu „Da, 1a–6a”, în sesiunea
  liniei), unită în `02a5864a`: fereastra „Frezele mele” (din meniul contului și din paletă), cu lista pe feluri,
  editorul cu silueta la scară, frezele de pornire și fișierul JSON / CSV; frezele (plată, în V, de gravare) stau în
  browser; documentul și serverul, neschimbate (alegerea în proiect, cu documentul v27, vine în 16.A↑b; contul, în
  16.A↑c); otrăvurile 46 / 46; felia: pornirea +0,2 kB, totalul +9,0 kB. Owner-ul îi ceruse liniei unirea („ok, cand e
  verde fa unirea”); linia a scris întâi aici, felia era deja în lot, deci unirea a rămas a sesiunii principale.
  **Plafonul total 900 kB** (ADR 0301, scris de linia frezelor pe ramura ei, `30d5ba17`, unit în lot în `813fa675`):
  decizia owner-ului, „ok, ridica plafonul total la 900 kB”, spusă în sesiunea liniei după raportul mărimii
  (793,6 / 800 cu 16.A↑a). **Pornirea rămâne 115 kB** (cu ușa și cu Atelierul, 114,2: mai sunt 0,8 kB). Ciocnirile, două
  rânduri de tabel (fișa etapei 3, registrul otrăvurilor), ambele părți păstrate. Porțile lotului, în CI, verzi la prima
  trecere: completul pe `02a5864a` (49 min 44 s): unit 10 018 / 0 (12 sărite, pe Linux), e2e 646 / 646, funcțiile pe
  emulatoare 115 / 115, paginile 45 / 45; rapidul pe vârful `cfd584a1`, care schimbă față de `02a5864a` doar constanta
  plafonului din `scripts/build-determinist.ts` și documente; pornirea 109,4 kB (cu ușa 113,9), **totalul 793,6 / 900
  kB**, `/admin` 130,3 / 200. Nimic pe server. Înainte, lotul al optulea a ajuns pe test (`ebfb1f82`, 24.11, 01:04), cu
  serverul: funcția `utilizare` creată, regulile și indexurile publicate. Gata pe ramuri, neunite: 28.8↑a (fereastra
  exportului, `AndreiBesliu/cvs2#11`: unirea la cuvântul owner-ului, după ce o încearcă pe canalul `export`) și A.8c
  (adminul; porțile verzi, fără raport încă). **La owner:** fereastra exportului, verificarea juridică (GDPR) a utilizării
  aplicației înaintea live-ului, „cine unește în `main`”.
- 23.11.2026, spre miezul nopții (a opta unire din cloud): **A.8a cu A.8b (utilizarea aplicației) și 25.9↑ (fereastra
  trasării, refăcută) unite în `main`**, în lot (sesiunea principală, ramura `unire-2311j`, din `f73f3f37`). **A.8a și
  A.8b** (linia adminului, ramura `wip/A.1-admin`, `55d26b81`, PR-ul `AndreiBesliu/cvs2#8`; ADR 0262, acceptat de owner
  pe 23.11, în sesiunea liniei, din formularul schiței; `3.Ag` și `3.Ah` în fișa etapei 3), unite în `5325b8fe`:
  editorul înregistrează ce folosesc oamenii (acțiunile registrului, cu sursa gestului și rezultatul, ferestrele,
  unealta) și trimite loturi, doar cu contul deschis, prin callable-ul nou `utilizare`; serverul reface fiecare eveniment
  din lista albă (`shared/utilizare.ts`), primește cel mult 120 de loturi pe cont și pe oră și le șterge singur după
  zilele din setări; setările le schimbă doar owner-ul, din fila Setări („Utilizarea aplicației”); colectarea, pornită
  pentru toți cei cu cont, e spusă în nota de confidențialitate (răspunsul owner-ului la ADR). Otrăvurile 48 / 48 și
  40 / 40. **La publicare merge și serverul:** funcția `utilizare`, regulile Firestore, indexurile (TTL pe `utilizare` și
  `limiteUtilizare`). **Înaintea live-ului:** legate de cont, evenimentele sunt date personale (GDPR), de verificat
  juridic (ADR 0262 §3). **25.9↑** (linia trasării, ramura `wip/25.1-trasare`, `2acad1d0`, apoi vârful `8c0eded9`, cu
  `main` adus și doar documente în plus; PR-ul `AndreiBesliu/cvs2#10`; ADR 0273, acceptat cu 1a–3a și cu celelalte
  variante ca opțiuni), unită în `4fe2d2ad`: fereastra trasării cât ecranul, fără derularea ei, cu previzualizarea care
  crește și butoanele mereu la vedere; grupurile Imaginea, Trasarea, Curățarea, Mărimea, cu rezumatul pe titlu; mărimea
  desenului scrisă direct (lățimea sau înălțimea vectorilor); raportul scurt, cu sugestiile ca butoane; otrăvurile
  24 / 24; felia +2,6 kB. Ciocnirea, doar în dicționarul traducerilor roadmap-ului (ambele părți păstrate, în ordinea
  cheilor). Porțile lotului, în CI, verzi la prima trecere pe `4fe2d2ad` (completul, 62 min 49 s): unit 9 995 / 0
  (12 sărite, pe Linux), e2e 637 / 637, funcțiile pe emulatoare 115 / 115, paginile 45 / 45; pornirea 109,2 kB (plafonul
  115; **cu ușa 113,7, cu Atelierul 114,0: mai e 1 kB**), **totalul 784,6 / 800 kB (mai sunt 15,4 kB)**, `/admin`
  130,3 / 200, contul 30,0 / 32. Înainte, lotul al șaptelea a ajuns pe test (`f73f3f37`, 23:54). Urmează, la raport:
  16.A↑a (frezele, `AndreiBesliu/cvs2#12`), 28.8↑a (fereastra exportului, `AndreiBesliu/cvs2#11`), A.8c. **De hotărât de
  owner: plafoanele** (pornirea și totalul) și „cine unește în `main`”.
- 23.11.2026, noaptea (a șaptea unire din cloud): **3.Xh (biblioteca extensiilor, refăcută) și 12.1↑e-3 cu 12.1↑e-4
  (pereții drepți și treptele în „Împreună (secțiunea)”) unite în `main`**, în lot (sesiunea principală, ramura
  `unire-2311i`, din `870e8759`). **3.Xh** (linia bibliotecii, ramura `wip/3.Xh-biblioteca-ui`, `611a3c5f`, PR-ul
  `AndreiBesliu/cvs2#4`; ADR 0231, acceptat cu „Da, 1a–4a”; la „ok, uneste-l” al owner-ului, spus în sesiunea liniei,
  care a scris întâi aici și a lăsat unirea lotului), unită în `2d1e482c`: fereastra „Biblioteca extensiilor” (lista și
  pagina extensiei, cu capturile, „Ce poate face” și „Ce e nou”), semnul extensiei (cărămida lui Easy 3Draw), o singură
  fereastră de confirmare, „Scoate” cu întrebare, tastatura, biblioteca în paleta de comenzi; Easy 3Draw 18.21.0;
  marginile din ADR 0230 și CSP-ul, neschimbate; otrăvurile 152 / 152; felia: pornirea +0,1 kB, totalul +3,7 kB.
  **Regulile ei, de acum:** o versiune nouă a unei extensii din bibliotecă își scrie rândul de „ce e nou” (primul din
  `noutati`, în `extensii/biblioteca.json`), altfel `biblioteca.ts --scrie` refuză; două linii pe aceeași extensie iau
  versiuni diferite (următoarea e 18.22.0); un prefix nou de acțiuni cere grupul lui în paletă. **La owner:** fondul
  semnului lui Easy 3Draw e gri-albăstrui, nu cremul din schiță (cremul se pierdea pe fila aleasă); rândul de „ce e nou”
  al lui 18.20.0 (elicea de barcă) e scris de linia bibliotecii, din fișa lui 3.Tr, și se poate schimba. **12.1↑e-3 și
  12.1↑e-4** (linia incrustațiilor, ramura `wip/12.1-incrustatii`, `0b676694`, PR-ul `AndreiBesliu/cvs2#7`; ADR 0179; la
  „12.1↑e-3, pereții drepți” și „12.1↑e-4, treptele” ale owner-ului), unite în `03460cab`: „Împreună (secțiunea)” din
  vederea 3D merge pe orice dop ales: în V, cu pereți drepți (ridicat, întors, sau decupat, neîntors) și în trepte, cu
  tabelul fiecăruia (5 rânduri la pereții drepți, 10 la trepte); jocul lateral, măsurat exact pe mutările nucleului
  (`src/sim/taiereExacta.ts`: grila de 0,1 mm nu vede un joc de o celulă); lemnul dopului e doar ce atinge desenul lui
  (miezul golului unui „O” decupat nu mai e socotit dop); la 1024 px, insula vederii 3D are lățimea zonei libere.
  Documentul rămâne v26; otrăvurile 67 / 67 și 35 / 35. Lotul s-a unit fără nicio ciocnire. Nimic pe server. Porțile
  lotului, în CI, verzi la prima trecere pe `03460cab`: unit 9 960 / 0 (12 sărite, pe Linux), e2e 628 / 628, funcțiile pe
  emulatoare 104 / 104, paginile 41 / 41 (completul, 61 min 45 s); pornirea 108,6 kB (plafonul 115; cu ușa 113,1, cu
  Atelierul 113,4), **totalul 778,6 / 800 kB (mai sunt 21,4 kB)**, `/admin` 127,5 / 200. Urmează, la raport: A.8a și
  A.8b (adminul, utilizarea aplicației, ADR 0262: atinge serverul) și 25.9↑ (fereastra trasării, refăcută, ADR 0273),
  raportate gata; în lucru: frezele (16.A↑a), fereastra exportului (28.8↑, propunerea). **De hotărât de owner înaintea
  lor: plafonul total** (feliile gata și cele în lucru nu mai încap toate în 21,4 kB).
- 23.11.2026, seara (a șasea unire din cloud): **A.6 (Roadmap, Documentație și Setări) unită în `main`; linia frezelor,
  pornită** (sesiunea principală, ramura `unire-2311h`, din `c8b235ab`). **A.6** (linia adminului, ramura
  `wip/A.1-admin`, `df098dad`, PR-ul `AndreiBesliu/cvs2#8`; ADR 0260 §8–§9; `3.Af` în fișa etapei 3; pornită la
  „porneste” al owner-ului), unită în `4497d639`: în Roadmap, „Ce așteaptă de la tine” rămâne la vedere lângă etape, iar
  pista cronologiei stă pe un rând doar cât are loc; în Documentație, cuprinsul documentului și, sub titlul unui ADR,
  starea lui; în Setări, istoricul fiecărei setări, din audit; fără reguli, permisiuni, indexuri sau funcții noi;
  `/admin` 125,6 → 127,5 / 200 kB; otrăvurile 54 / 54 (31 pe emulatoare). Ciocnirea, doar în DEVLOG. **Lotul fusese
  pregătit cu 11.3↑f** (`unire-2311f`, `66e88c92`, din `d6fd5d68`); 11.3↑f a unit-o sesiunea planșelor (decizia de mai
  jos), după ce ne-am scris: **sesiunile cloud își pot trimite mesaje** (`send_message`), deci o linie căreia owner-ul îi
  cere unirea îi scrie întâi sesiunii principale. A.6, pusă peste `c8b235ab`, are exact codul lui `66e88c92` (`git diff`
  gol în afara fișierelor `.md`), pe care au trecut porțile: unit 9 885 / 0 (12 sărite, pe Linux), e2e 609 / 609,
  funcțiile pe emulatoare 104 / 104, paginile 41 / 41; pornirea 108,5 kB (plafonul 115; cu ușa 113,0, cu Atelierul
  113,3), totalul 770,9 / 800 kB, `/admin` 127,5 / 200. Nimic pe server. **Linia frezelor** (la „Vreau sa pot crea freze
  l sau profiluri de freze in aplicatie si sa le salvez in cont” și „Da-mi un prompt pentru o sesiune dedicata
  frezelor.” ale owner-ului): felia 16.A↑ (biblioteca de freze, adusă din etapa 16), ramura `wip/16.A-freze` (din
  `c8b235ab`), ADR-urile 0300–0309 (0290–0299 sunt ale liniei exportului, `wip/28.8-export`, pornită de owner în aceeași
  zi), canalul `freze`; întâi ADR 0300 propus și schița cu întrebările (ce e un „profil de
  freză”, ce ține o freză, contul și lucrul offline, proiectele când freza se schimbă), apoi codul, la răspunsuri;
  promptul, dat owner-ului ca fișier. Urmează, la raport: 12.1↑e-3 și 12.1↑e-4 (incrustațiile), biblioteca extensiilor
  (3.Xh). La cuvântul owner-ului: A.7 și ADR 0262 (utilizarea aplicației, propus), 25.8↑b, 3.Ts. La owner: răspunsul la
  „cine unește în `main`” (recomandarea: doar sesiunea principală).
- 23.11.2026, seara (a cincea unire din cloud): **11.3↑f (urechile după reguli, pe laturi) unită în `main`**, la „ok,
  cand se poate fa unirea” al owner-ului, în sesiunea liniei planșelor (ramura `unire-2311g`, din `d6fd5d68`). Ramura
  `wip/11.1-plansele`, `527a95f3`, PR-ul `AndreiBesliu/cvs2#9` (ADR 0211, varianta c), unită în `f4601938`: în fereastra
  exportului, „Locurile” urechilor au și „pe laturile lungi”, „pe laturile scurte” și „la mijlocul laturilor”; laturile
  sunt bucățile drepte ale drumului frezei pe care încape o ureche, numărul de pe buclă se împarte pe laturile regulii,
  iar „la mijlocul laturilor” pune câte una pe fiecare; fără laturi drepte, programul modului „egale”, octet cu octet.
  Pe plăcuțele în rânduri, urechile de la mijlocul laturilor cad față în față cu ale vecinelor (placa 11 la 5 mm: nu se
  mai desprinde niciuna). Documentul rămâne v26; cu ea, ADR 0211 are toate cele trei variante; otrăvurile 54 / 54.
  **Ordinea cu lotul sesiunii principale:** unirea a fost pregătită întâi peste `unire-2311d` (`2ee60a88`, pe
  `unire-2311e`), cât îi rulau porțile; lotul a intrat în `main` refăcut, fără 3.Tr (unită între timp de linia elicelor),
  deci unirea a fost refăcută peste `d6fd5d68`, cu același cod (`git diff` gol în afara fișierelor `.md`), pe care au
  trecut porțile. Ciocnirea, doar în DEVLOG. Nimic pe server. Porțile, în CI, pe `2ee60a88` (același cod), verzi la
  prima trecere: unit 9 878 / 0 (12 sărite, pe Linux), e2e 609 / 609, funcțiile pe emulatoare 104 / 104, paginile
  38 / 38 (completul, 47 de minute); pornirea 108,5 kB (plafonul 115; cu ușa 113,0, cu Atelierul 113,3), totalul
  770,8 / 800 kB (+0,8), `/admin` 125,6 / 200. Linia planșelor n-are felie în lucru: tăierea plăcii 11 e a owner-ului,
  11.5↑b vine după etapa 13.
- 23.11.2026, seara (a patra unire din cloud): **25.8↑a (imaginile pe foaie) și A.5 (Utilizatori și Personal) unite în
  `main`**, în lot, cu reparația unei probe instabile a extensiilor (ramura `unire-2311e`, din `6f85243f`). **25.8↑a**
  (linia trasării, ramura `wip/25.1-trasare`, `2e8caa3e`, PR-ul `AndreiBesliu/cvs2#6`; ADR 0272), unită în `473f2e20`: o
  imagine rămâne pe foaie, sub desen, estompată, ca ajutor de desen, nici tăiată, nici exportată; „Păstrează imaginea pe
  foaie” și „Doar imaginea” în fereastra trasării, „Imaginile foii” în panou (miniatura, ochiul, lacătul, opacitatea,
  coșul); o imagine desfăcută se mută, se scalează și se rotește; octeții stau în browser, documentul rămâne v26;
  otrăvurile 43 / 43; totalul +7,0 kB, pornirea +0,5. **A.5** (linia adminului, ramura `wip/A.1-admin`, `fe026f9f`,
  PR-ul `AndreiBesliu/cvs2#8`; ADR 0260 §5–§6; `3.Ae` în fișa etapei 3), unită în `1b46c955`: Utilizatori cu tabelul
  conturilor, filtrele pe plan, căutarea, contul ales alături și istoricul planului; Personal cu felul intrării,
  invitațiile în aceeași listă și matricea rol × permisiune; fără reguli, permisiuni, indexuri sau funcții noi;
  otrăvurile 61 / 61. Ciocnirea, doar în DEVLOG. **Două sesiuni au scris în `main`:** lotul fusese pregătit pe
  `unire-2311d` (din `c010e3d1`) cu trei felii, între ele 3.Tr; cât îi rulau porțile, sesiunea liniei elicelor a unit ea
  3.Tr (`d262e57a`, decizia de mai jos), la cuvântul owner-ului. Push-ul lotului a fost refuzat (nu mai era
  fast-forward), deci nimic nu s-a pierdut: lotul a fost refăcut peste `6f85243f`, fără 3.Tr, iar codul lui e identic cu
  al lui `675d40ce`, pe care au trecut porțile (`git diff` gol în afara fișierelor `.md`). **Proba instabilă:** completul
  unirii a căzut întâi la `extensii.lucru.spec.ts:110` (clicul pe „Închide” din cadrul extensiei nu s-a mai întors, deși
  fereastra se închisese), ca pe ramura trasării mai devreme și ca pe 18.11 la `extensii.spec.ts:43`; reluat, a trecut.
  Reprodusă în container (3 din 200, pe zece lucrători) și reparată în `8287d66e` (doar probe): `clicCareInchideCadrul`
  (`test/e2e/ajutor-extensii.ts`) așteaptă cadrul scos, nu întoarcerea clicului; cu el, 400 / 400, din care în 5 clicul
  chiar nu s-a întors; otrava (gazda ignoră `host.inchide()`) e prinsă de ambele probe. Nimic pe server. Porțile, în CI,
  pe `675d40ce` (același cod): unit 9 855 / 0 (12 sărite, pe Linux), e2e 608 / 608, funcțiile pe emulatoare 104 / 104,
  paginile 38 / 38; pornirea 108,5 kB (plafonul 115; **cu ușa 113,0, cu Atelierul 113,3: mai sunt sub 2 kB**), totalul
  770,0 / 800 kB, `/admin` 125,6 / 200. Completul a ținut 60 min 46 s: peste vechea limită de 60, sub cea nouă de 90.
  Urmează, la raport: 11.3↑f (planșele, `AndreiBesliu/cvs2#9`, gata de unit), A.6 (adminul), 12.1↑e-3 și 12.1↑e-4
  (incrustațiile), biblioteca (3.Xh-1…3 gata pe ramură, PR-ul încă ciornă). La cuvântul owner-ului: 25.8↑b, 3.Ts.
- 23.11.2026, după-amiaza (a treia unire din cloud): **linia elicelor (reparația probelor atelierului și 3.Tr, elicea de
  barcă) unită în `main`**, la „deocamdata putem face unirea” al owner-ului, în sesiunea liniei (ramura `unire-2311d`, din
  `c010e3d1`). Ramura `wip/3.Tq-elice`, `8b1255b8`, PR-ul `AndreiBesliu/cvs2#5`, unită în `d262e57a`:
  - **reparația probelor atelierului** (`baa00ad4`, la „ia reparația probelor atelierului”; doar probe): spec-urile
    atelierului Easy 3Draw intră în 3D prin `test/e2e/ajutor-atelier.ts` (`threeDinPachet`, three.js din `vendor/`, nu de pe
    cdnjs; `intraIn3D`, care așteaptă pânza previzualizării): o scriere căzută peste redesenarea de după sosirea lui three.js
    se pierdea (5 din 101 la sosirea întârziată anume, 0 din 101 cu așteptarea). **O probă nouă a atelierului intră în 3D cu
    `intraIn3D`, nu cu un clic pe `[data-mod="3d"]`;**
  - **3.Tr** (la „pornește 3.Tr”; ADR 0282, „Implementarea (3.Tr)”): elicea de barcă, a doua piesă a filei „Elice”: 3–5
    palete late (conturul „ureche”), pasul constant, înclinate înapoi pe cerc, secțiunea ogivală, butucul cât paletele,
    capacul rotunjit, „Repede” pe grila de știfturi și „Fă perechea”; tipărită fără suport, cu partea dinspre barcă pe masă.
    Hotărâte la implementare, cu motivul în ADR: înclinarea pe cerc, nu spre pupa (aceea ar cere suport); fără „Ca LEGO”
    (singura elice LEGO de apă, a motorului de barcă, nu stă pe un ax LEGO); butucul crește cu elicea. Paletele și butucul
    celor două elice, din aceleași funcții (`paleteElice`, `butucElice`); elicea din 3.Tq, aceeași la octet (3 456 de
    combinații). Pachetul 18.20.0; otrăvurile 141 / 141 și 6 / 6.

  Ramura avea `main` adus (`c010e3d1`, ciocnirea doar în DEVLOG, rezolvată cu `rezolva-devlog.py`) și n-are `.lucru/`:
  arborele unirii e chiar al lui `8b1255b8` (`git diff` gol), deci porțile lui sunt ale unirii. Nimic pe server. Porțile, în
  CI, verzi pe `8b1255b8`: unit 9 825 / 0 (12 sărite, pe Linux), e2e 604 / 604, funcțiile pe emulatoare 104 / 104, paginile
  36 / 36; pornirea 107,9 kB (plafonul 115; cu ușa 112,3), totalul 763,1 / 800 kB, `/admin` 124,1 / 200; Easy 3Draw 18.20.0,
  460,6 kB. Publicarea pe test, la sesiunea principală (sau la cuvântul owner-ului). Urmează, la cuvântul owner-ului: 3.Ts
  (ventilatorul cu carcasă) și, dacă o vrea, înclinarea spre pupa ca opțiune (cu suport); deschise, gata de unit de
  sesiunea principală: 25.8↑a (`AndreiBesliu/cvs2#6`), A.5 (`#8`), 11.3↑f (`#9`).
- 23.11.2026, după-amiaza (a doua unire din cloud): **11.3↑e (urechile „unde ține”) și A.4 (Sugestii ca tablă) unite
  în `main`**, în lot (ramura `unire-2311c`, din `feecf82a`). **11.3↑e** (linia planșelor, ramura `wip/11.1-plansele`,
  `83b690a5`, PR-ul `AndreiBesliu/cvs2#2`; ADR 0211, varianta b), unită în `d3ffcbf3`: în fereastra exportului,
  „Locurile” urechilor au și „unde ține”: la fiecare export, aplicația taie întâi programul cu acele operații fără urechi,
  se uită la fundul foii (lemnul legat de marginea ei) și pune urechile unde palierul cade pe lemn legat, câte cere
  numărul, cât mai departe una de alta; cu lemn de jur împrejur ies cele de la distanțe egale, octet cu octet; lângă
  avertismentul pieselor desprinse, „Pune urechile unde țin”; documentul rămâne v26; otrăvurile 42 / 42. Linia a găsit
  că potrivirea dopului (12.1↑e-2) refuza o foaie cu urechi „unde ține” și a reparat-o: **un calcul nou care cere
  programul foii îl ia din `programFoii`** (`src/jobs/calculCam.ts`). **A.4** (linia adminului, ramura `wip/A.1-admin`,
  `20fb65de`, PR-ul `AndreiBesliu/cvs2#3`; ADR 0260 §4; `3.Ad` în fișa etapei 3), unită în `ddaa7ead`: fila Sugestii din
  `/admin` e o tablă, cu o coloană pe decizie și Respinsele strânse dedesubt; owner-ul trage un card în altă coloană sau
  îl mută din meniul „⋯”, iar la Respinsă și Amânată o fereastră cere nota; fără reguli, permisiuni, indexuri sau funcții
  noi; `/admin` 121,2 → 124,1 / 200 kB; otrăvurile 41 / 41 (27 pe emulatoare, cu `scripts/otravuri-emulatoare.py`, intrat
  în repo). Ambele ramuri aveau `main` adus și `.lucru/` scos. Ciocnirea, doar în DEVLOG (ambele părți păstrate). Nimic
  pe server. Porțile lotului, în CI, verzi la prima trecere pe `ddaa7ead` (și pe commit-urile liniilor): unit 9 813 / 0
  (12 sărite, pe Linux), e2e 599 / 599, funcțiile pe emulatoare 104 / 104, paginile 36 / 36; pornirea 107,9 kB (plafonul
  115; cu ușa 112,3), totalul 763,1 / 800 kB, `/admin` 124,1 / 200. Urmează, la raportul liniilor: 25.8↑a (trasarea:
  imaginile pe foaie, `AndreiBesliu/cvs2#6`) și reparația probelor atelierului Easy 3Draw (linia elicelor, la „ia
  reparația probelor atelierului” al owner-ului, `AndreiBesliu/cvs2#5`); 12.1↑e-3, în lucru; biblioteca (3.Xh), cu ADR
  0231 propus și întrebările la owner. La cuvântul owner-ului: 11.3↑f (regulile urechilor), A.5–A.7.
- 23.11.2026, după-amiaza: **3.Tq (elicele) unită în `main`, prima unire din cloud; linia bibliotecii, pornită**
  (sesiunea principală din cloud, ramura `unire-2311b`, din `8f122eb6`). **3.Tq** (linia elicelor, pilotul lucrului în
  cloud; ramura `wip/3.Tq-elice`, `40c13d6a`, PR-ul `AndreiBesliu/cvs2#1`; ADR 0282, acceptat cu 1a, 2a, 3a), unită în
  `0ae9c6c1`: fila „Elice” a atelierului Easy 3Draw, cu elicea din parametri, tipărită fără suport, cu prinderea LEGO,
  „Ca LEGO” (6041, 92842, 15790, cu cotele măsurate față de axa piesei și cu sensul ei) și „Fă perechea”; pachetul
  18.19.0; otrăvurile 138 / 138 și 4 / 4. Verificate înaintea unirii: versiunea și amprenta din
  `extensii/biblioteca.json`, nota liniei, lipsa `.lucru/`. Ramura avea deja `main`: nicio ciocnire, iar arborele unirii
  e cel al commit-ului raportat. Nimic pe server. Porțile, în CI, verzi la prima trecere pe `0ae9c6c1` (și pe
  `40c13d6a`, la linie): unit 9 795 / 0 (12 sărite, pe Linux), e2e 598 / 598, funcțiile pe emulatoare 104 / 104,
  paginile 34 / 34; pornirea 107,8 kB (plafonul 115; cu ușa 112,2), totalul 760,9 / 800 kB, `/admin` 121,2 / 200.
  **Pilotul sesiunii principale în cloud:** din container merg `gh run`, `gh workflow run`, `gh api` (PR-urile) și
  push-urile. Adresa de test era oprită de rețeaua mediului (403 de la proxy): gazda `cncvectorstudio-test.web.app` a
  intrat în mediul „CNC VS 2”, cu aprobarea owner-ului. Completul unirii a ținut 59 min 54 s din cele 60 permise (pasul
  rapid, 35 de minute pe un runner lent): limita lui e acum 90 de minute. **Linia bibliotecii** (la „poti sa pornesti
  un branch in care sa modificam libraria de plugin-uri? vreau ceva mai frumos si cu un UI/UX mai bun si atragator” al
  owner-ului): felia 3.Xh, ramura `wip/3.Xh-biblioteca-ui` (din `8f122eb6`), ADR-urile 0231–0239, canalul `biblioteca`;
  întâi capturile interfeței de azi, ADR 0231 propus și schița cu întrebările, apoi codul, la răspunsuri. Brief-ul îl
  lipește owner-ul într-o sesiune cloud nouă: pornirea unei sesiuni din container a fost refuzată de clasificatorul de
  permisiuni. Urmează: liniile în lucru în cloud (A.4, 12.1↑e-3, 11.3↑e, 25.8↑a), unite la raport; 3.Tr (elicea de
  barcă) și 3.Ts (ventilatorul cu carcasă), la cuvântul owner-ului.
- 23.11.2026, la prânz: **mutarea întregii producții în cloud** (la „ca sa fie clar, eu vreau sa mutam toata productia
  proiectului cvs2 in cloud, vreau sa dezvoltam toata aplicatia de acolo, cu toate worktrees si asa mai departe” și „În
  repo, docs/linii” ale owner-ului): ramura `wip/lucru-cloud-2` (`ec745716`), unită în `7c5adbf8`. Uneltele sesiunii
  principale în cloud: `.github/workflows/canal.yml` (canalele de previzualizare din GitHub Actions, cu WIF, în mediul
  `test`, doar pentru o ramură cu rapidul verde), `scripts/cloud/ci-si-publica.sh` (CI-ul și publicarea unui commit din
  `main`, de reluat în container), `run-name` în `publica.yml`; `docs/lucru-in-cloud.md` v3 (sesiunea principală în
  cloud, PR-ul liniei gata, canalele, ce rămâne pe calculatorul owner-ului). Notele liniilor în `docs/linii/` (18 note
  aduse din memoria sesiunii principale, `lectii.md`, indexul și `principala.md`), după ecranul repo-ului public.
  Publicarea pe test și pe live mergea deja din GitHub (`publica.yml`: serverul și hosting-ul). Urmează: liniile în
  lucru și sesiunea principală, mutate în cloud.
- 23.11.2026, dimineața (a treia unire, 10:30): **lotul de după pauză unit în `main`** (worktree-ul `unire`, ramura
  `unire-2311`, din `308b4cb7`). **12.1↑e-2** (incrustațiile: dopul întors în locașul simulat, ADR 0179), din
  `082435b4`, nu din vârful `wip/12.1-incrustatii` (WIP 12.1↑e-3), unită în `3fc56052`. **10.3↑o** (legarea căilor, ADR
  0182; `wip/10.3o-legare`, `27439b08`), unită în `ab7dc43d`: ciocnirile din `src/jobs/calculCam.ts` (tipul răspunsului)
  și `src/ui/actiuniExportCalcul.ts` (importul), rezolvate cu ambele părți (potrivirea din 12.1↑e-2, legarea din
  10.3↑o). **3.6v** (codurile imprimantei explicate, ADR 0195; `wip/3.6g-imprimanta`, `19e22f32`), unită în `75dc1f9a`.
  Nimic pe server: nicio funcție, nicio regulă. Porțile unirii, pe `75dc1f9a`: unit 9 786 / 0 (8 sărite), e2e 592 / 592,
  funcțiile pe emulatoare 104 / 104, paginile 34 / 34; pornirea 107,9 kB (plafonul 115), totalul 760,9 / 800 kB.
  Urmează: pilotul în cloud (elicele, 3.Tq), apoi liniile în lucru mutate în cloud (12.1↑e-3, 25.8↑a, 11.3↑e, A.4).
- 23.11.2026, dimineața, a doua unire: **corectura pregătirii cloud unită în `main`** (ramura `wip/lucru-cloud`,
  `383120f5`, unită în `301413f8`). După documentația mediilor cloud (citită pe 23.11), `scripts/cloud/pregatire.sh` nu
  mai iese cu eroare (o eroare ar opri pornirea sesiunii; ce lipsește se spune la „LIPSESC”), pune Node 26 în locul lui
  22, primul în PATH-ul imaginii, și ia Java 21 din imagine. `docs/lucru-in-cloud.md`: porțile întregi în CI (rapidul la
  push, completul pornit pe ramură), comenzile lungi în prim-plan (containerul se suspendă când stă), `npm ci` la
  pornire dacă lipsesc `node_modules`. Probele care citesc documentele, 57 / 57; `bash -n` pe script. Urmează
  linia-pilot în cloud, elicele (3.Tq), pe `wip/3.Tq-elice`.
- 23.11.2026, dimineața: **3.Tp↑b (pictogramele) unită în `main`, cu uneltele lucrului în cloud** (worktree-ul `unire`,
  ramura `unire-2211c`). **3.Tp↑b** (linia `galeria`, ramura `wip/3.Tp-galeria-pe-file`, `e641c18d` din `57457061`; ADR
  0281): un desen mic, doar linii, de culoarea textului, pe fiecare buton al galeriilor atelierului Easy 3Draw
  (`PICTOGRAME`, lângă `FAMILII`: o piesă nouă își pune desenul pe un rând, iar o probă unitară i-l cere); pachetul
  18.18.0; otrăvurile 18 / 18. Porțile unirii, pe `e641c18d`: unit 9 752 / 0, e2e 585 / 585, funcțiile pe emulatoare 104
  / 104, paginile 33 / 34 la prima trecere: `utilizatori.emulator.spec.ts:101` a așteptat 30 s rezultatul funcției, cu
  procesorul la 85 %; reluată singură, 3 / 3 (funcțiile, 104 / 104). **Lucrul în cloud** (`b8cdc05e`, la „neata! Putem
  sa mutam tot acest proiect in sesiune cloud? Vreau sa se faca in continuare sync pe folderul local, dar sesiunea sa
  lucreze in cloud pe repo din Github” și „Da, începe” ale owner-ului): `scripts/cloud/pregatire.sh` (mediul cloud, ca
  CI-ul), `docs/lucru-in-cloud.md` (o linie = o sesiune pe ramura ei: porțile ca în CI, otrăvurile într-o clonă, unirea
  și publicarea), `scripts/rezolva-devlog.py`, `scripts/ldraw/`; unitarele ramurii, 9 748 / 0 (8 sărite), cu tipurile,
  regulile de import și licențele. Urmează: mediul cloud (owner-ul) și linia-pilot, elicele (3.Tq).
- 22.11.2026, seara: **11.3↑d (urechile la locurile alese) și A.3 (Tichete) unite în `main`**, în lot (worktree-ul
  `unire`, ramura `unire-2211b`). **11.3↑d** (linia planșelor, ramura `wip/11.1-plansele`, `44046e5d` din `76d5b0b3`;
  ADR 0211, varianta a, la „Da, toate recomandările” ale owner-ului): urechile se aleg pe desen, într-un mod al pânzei
  deschis din rândul exportului („Alege pe desen…”), iar lucrarea le taie la locurile alese; documentul trece pe v26
  (`urechi.mod`, `urechi.locuri`), deci o felie care mai urcă schema ia v27; otrăvurile 46 / 48 (două echivalente, la
  tăiere). **A.3** (linia adminului, ramura `wip/A.1-admin`, `528ee187` din `3ab5b1b3`; ADR 0260 §3 și ADR 0261,
  acceptat cu „Da, toate recomandările”): Tichete ca o conversație (lista și firul, cu legătura spre erori) și
  răspunsurile rapide (scrise în Setări, alese în câmpul răspunsului); `/admin` 113,7 → 121,2 / 200 kB; otrăvurile 59 /
  59. La publicare, pe lângă Hosting: regulile Firestore (citirea `setari/raspunsuriRapide` pentru cine răspunde la
  tichete) și funcția `tichete` (acțiunea `raspunsuriRapide`); celelalte funcții, indexurile și regulile Storage,
  neschimbate. Porțile lotului: verzi pe `528ee187` la prima trecere: unit 9 748 / 0 (8 sărite), e2e 581 / 581,
  emulatoarele 104 / 104 și 34 / 34; pornirea 107,7 / 115 (cu ușa 112,1), totalul 751,6 / 800, `/admin` 121,2 / 200.
- 22.11.2026, după-amiaza: **25.4↑c (îndreptarea scanărilor) unită în `main`, în lot cu ADR 0282 propus (elicele)**
  (worktree-ul `unire`, ramura `unire-2211`). **25.4↑c** (linia trasării, ramura `wip/25.1-trasare`, `9071e62f` din
  `78a44def`; ADR 0271): bifa „Îndreaptă scanarea”, în grupul „Îndreptarea”: unghiul unei scanări strâmbe găsit din
  cerneală (scorul lui Postl pe rânduri și pe coloane, până la 10° în fiecare parte, cu încrederea vârfului), imaginea
  rotită înapoi pe o pânză mărită, cu fondul din mediana marginii; unghiul se poate scrie de mână (cel mult 45°);
  otrăvurile 44 / 44. Pe aceeași ramură, ADR 0272 propus (imaginile pe foaie). La porțile lotului a căzut proba căutării
  din manual: presupunea că „ROTESTE” nu găsește importul, iar textul nou al trasării pomenește, corect, rotirea;
  exemplul negativ e acum contul (`bdc23ef6`). **ADR 0282 propus** (`52df1977`, din `df573f80` pe ramura
  `wip/3.Tq-elice`, în worktree-ul `rotite`; la „Vreau ca pluginul sa faca si elice, pentru imprimanta, si sa fie si
  configurabile elicele si compatibile cu lego” al owner-ului): o piesă „Elice” din parametri (2–8 palete, diametrul în
  știfturi, pasul, lățimea, forma, profilul, sensul și perechea, prinderea ca la rotițe, conul), tipărită fără suport,
  cu muchia de jos a paletelor pe masă; apoi elicea de barcă și ventilatorul cu carcasă; trei întrebări (unde stau, ce
  vine întâi, cotele din LDraw) în schița <https://claude.ai/artifact/CNQtNLBfAXxrMqQ3L4RebT>; codul (3.Tq), la
  răspunsuri. Ciocnirile, doar în DEVLOG și în indexul ADR (rândurile 0271 și 0272 din ramură, 0280 și 0281 din `main`).
  Porțile lotului: complete pe `9071e62f`: unit 9 674 / 0 (8 sărite), e2e 579 / 580 (căzută, determinist, proba căutării
  din manual: reparată în `bdc23ef6`, apoi `manual.spec.ts` 5 / 5), emulatoarele 101 / 101 și 29 / 29; rapide pe
  `52df1977`, cu propunerea (doar documente): unit 9 674 / 0, build-ul determinist; pornirea 107,2 / 115 (cu ușa 111,2),
  totalul 744,1 / 800.
- 21.11.2026, noaptea: **3.Tp↑a unită în `main`** (`ffae623a`, din `900a501a`; linia `galeria`, ramura
  `wip/3.Tp-galeria-pe-file`, la „da si vreau sa pornesti si restul worktrees” al owner-ului; ADR 0281 §4): câmpul
  „Caută o piesă” la capătul rândului de file ale atelierului Easy 3Draw (pe telefon, pe un rând al lui): la fiecare
  literă, piesele găsite din toate familiile, în ordinea filelor; fiecare cuvânt căutat începe un cuvânt din numele de
  pe ecran (în limba paginii), fără diacritice și fără majuscule; alegerea deschide piesa cu fila ei; Enter alege prima,
  Escape, × sau o filă întorc galeria familiei; nimic în date. Pachetul 18.17.0 (3.To luase 18.16.0; ramura a adus
  `main` `4667898a`). Otrăvurile 21 / 21 (F03 echivalentă, scoasă cu codul ei; G03 prinsă după întărirea probei).
  Porțile liniei verzi pe `bb52ac5e` (e2e 577 / 577, emulatoarele 101 / 101 și 29 / 29); ciocnirea cu lotul de seară,
  doar în DEVLOG. Porțile unirii, pe `ffae623a`: unit 9 658 / 0 (8 sărite), e2e 578 / 578, emulatoarele 101 / 101 și 29
  / 29, toate la prima trecere; pornirea 107,2 / 115 (cu ușa 111,2), totalul 741,9 / 800. Urmează, la cuvântul
  owner-ului: 3.Tp↑b (pictogramele).
- 21.11.2026, seara: **12.1↑e (titlul dopului) și 10.3↑n unite în `main`**, în lot peste 3.To (worktree-ul `unire`,
  ramura `unire-2111b`). **Titlul dopului** (linia incrustațiilor, ramura `wip/12.1-incrustatii`, `3d7e6214` din
  `f9c45042`; la „porneste-o si pe asta” și „Titlul dopului” ale owner-ului): butonul „Dopul N” numește incrustația ca
  bara de jos, nu prin id-ul intern („e1/e1”; ADR 0178, precizarea din 21.11); otrăvurile 7 / 7, canalul verificat.
  **10.3↑n** (linia tăierii, ramura `wip/10.3n-numere`, `fa8e7abe` din `2fce5b91`; ADR 0181): numărul fiecărui panou
  gravat pe el, opțional, oprit implicit (bifa „Gravează numărul fiecărui panou” și înălțimea cifrelor, ținute; fontul
  `relief-singleline`, locul cel mai apropiat de colțul din stânga-jos, în același pas de anulare cu tăierea);
  otrăvurile 15 / 15, totalul +2,3 kB (pornirea neschimbată). Pe aceeași ramură, **ADR 0182 acceptat** (legarea căilor:
  „Leagă căile”, în Verificare și în unealta Noduri; feliile 10.3↑o–10.3↑r, codul la cuvântul owner-ului). Ciocnirile,
  doar în DEVLOG (ambele părți păstrate). Porțile lotului, pe `fa8e7abe`: unit 9 658 / 0 (8 sărite), e2e 574 / 574,
  emulatoarele 101 / 101 și 29 / 29, toate la prima trecere; pornirea 107,2 / 115 (cu ușa 111,2), totalul 741,9 / 800.
  Urmează, la cuvântul owner-ului: codul lui ADR 0182 (10.3↑o), 3.Tp↑a (căutarea, 18.17.0), 12.1↑e-2.
- 21.11.2026: **3.To unită în `main`** (la „da si vreau sa pornesti si restul worktrees” al owner-ului): șenila în
  atelierul Easy 3Draw, direct în fila Roți (`86116b20`, exact `7040401d`; ADR 0280, pachetul 18.16.0). Zala ca LEGO
  57518 (38,4 × 17,2, pasul de 12): bolțul, clema cu strângerea din calibrare, limba și crestătura cu 0,15 mm pe parte,
  pereții canalului (găsiți la privirea peste LDraw: discul pinionului trece printre ei, deci șenila nu alunecă
  lateral), obrajii până la 8,4, găurile de știft la alegere. Pinionul ca 57519 (10) și 42529 (14), de la 6 la 40 de
  dinți (vârful, la pinioanele mici, sub placa zalei). Montajul pe două pinioane, cu axele în știfturi: zalele, jocul,
  distanța la care stă întinsă, pinioanele care s-ar atinge; „Fă șenila” pune zalele și pinioanele în listă. Recenzia
  proprie (Workflow-ul cu agenți, cerut de ultracode, refuzat a treia oară de clasificator): șenila întinsă pe
  pinioanele de 6, 10 și 14 nu atinge nimic (cu control negativ), două zale se îndoaie liber spre pinion până la 60°,
  secțiunile peste 57518 și 57519 din LDraw coincid, intrările ciudate trec; a găsit montajul socotit pe arcele cercului
  bolțurilor (curea pe R), cu 1,6…2,6 mm prea lung (10 cu 10 la 8 știfturi: 2 mm de joc și întinsă la 65, nu 4 și 66; la
  9 știfturi, 23 de zale în loc de 22), scăpat fiindcă proba lui era autoconsistentă: reparat pe coarde (cureaua pe r =
  z · 12 / 2π, la câțiva µm de media pe faze a înfășurătoarei convexe a bolțurilor), cu proba ancorată pe hârtie și pe
  înfășurătoare. Probele: unit 7, e2e 3, e2e-ul pluginului 35 / 35; otrăvurile 36 / 36 (3.Tp U03 mutată pe rândul Roți,
  prinsă). Porțile: rapide și lente verzi pe `a14a9a00`, la prima trecere (unit 9 651 / 0, e2e 573 / 573, emulatoarele
  101 / 101 și 29 / 29; pornirea 107,2 / 115, totalul 739,4 / 800). Rămase, la cuvântul owner-ului: lanțul dintr-o
  bucată, întinzătorul.
- 20.11.2026: **3.Tp și 12.1↑e unite în `main`**, în lot (worktree-ul `unire`, ramura `unire-2011b`). **3.Tp** (la „Da,
  pornește 3.Tp” și „prefer sa o pui intr-un worktree separat” ale owner-ului; linia `galeria`, ramura
  `wip/3.Tp-galeria-pe-file`): piesele atelierului Easy 3Draw pe file (`ae548a42`, exact `7feac1c2`; ADR 0281, acceptat
  cu 1b, 2a, 3a; pachetul 18.15.0). Trei familii ca file (Cărămizi, cu cele Technic; Legături; Roți), piesele familiei
  dedesubt, ultima piesă ținută minte pe fiecare filă, „Calibrare” și „Din cvs2” deoparte; o singură tabelă tip →
  familie; nimic mutat în date (o listă salvată cu 18.14.0 se deschide la fel). Porțile liniei pe `f63bc14e` (unit 9 640
  / 0, e2e 568 / 568, emulatoarele 101 / 101 și 29 / 29), otrăvurile 29 / 29. **12.1↑e** (linia incrustațiilor, ramura
  `wip/12.1-incrustatii`): dopul în vederea 3D (`b3c3970f`, din `c576138a`; ADR 0178): „Foaia / Dopul N”, dopul ales
  simulat pe semifabricatul lui; porțile liniei pe `2491fdc` (unit 9 631 / 0, e2e 562 / 562), otrăvurile 21 / 21;
  ciocnirea, doar în DEVLOG (ambele părți păstrate). Porțile lotului, pe `b3c3970f`: rapide și lente verzi (unit 9 644 /
  0, e2e 570 / 570, emulatoarele 101 / 101 și 29 / 29; totalul 739,4 / 800, pornirea cu ușa 111,2 / 115). Urmează, la
  cuvântul owner-ului: 3.To (șenila, direct în fila Roți), 3.Tp↑a (căutarea), 3.Tp↑b (pictogramele), 12.1↑e-2.
- 20.11.2026: **3.Tn unită în `main`** (la „neata! continua” al owner-ului, după „Nu acum” de seara trecută): conicele
  duble în atelierul Easy 3Draw (`55d3949e`, exact `b7ed3591`; ADR 0280, pachetul 18.14.0). Roata dreaptă de la rotițe,
  lată de 8·m, cu dinții teșiți la 45° spre ambele fețe, ca LEGO 32270 / 32269 (din LDraw): banda de mijloc (±2·m) e
  rotița; spre fețe, dintele se micșorează spre vârful conului (la r_p + 2·m de mijloc) și se subțiază liniar până la
  0,3·m pe flanc; piciorul la r_p − 2·m, discul cu 0,2 mm mai mic. Montajul: pe axe paralele ca rotițele; la 90°, planul
  de mijloc al fiecăreia la r_p(perechii) + 2·m de axul ei (8 mm față de o pereche de 12). Recenzia proprie (jocul
  perechilor la 90°, prin bisecție, la marginile calibrării) a găsit 12 cu 28 și 12 cu 36 pătrunse la jocul 0,05 cu
  subțierea de 0,1·m: cu 0,3·m, perechile LEGO au tot jocul (la 0,05 și 0,15), toate cele de la 12 dinți au joc, iar o
  roată de sub 12 dinți cu una de peste 2,5 ori mai mare e spusă în montaj (`strans`; 8 cu 24 se pătrunde). Gaura
  roților, într-o funcție comună (`gauraRoata`, rotițele identice la octet); otrăvurile 3.Th ale găurii, mutate pe ea.
  Otrăvurile 31 / 31 (E09 după întărirea probei e2e). Porțile: rapide și lente pe `b50ec0de` (unit 9 635 / 0, e2e 563 /
  563, emulatoarele 101 / 101 și 29 / 29; totalul 738,8 / 800), apoi e2e-ul pachetului 51 / 51 după îndreptarea unui
  comentariu (`10a0a34d`). Pe drum, la cererea owner-ului, **ADR 0281 propus**: piesele atelierului pe file (Cărămizi,
  Technic, Legături, Roți), cu schița <https://claude.ai/artifact/G32UWgWyP73uk26yMF3U26>; urmează 3.Tp (filele) sau
  3.To (șenila), la răspunsurile owner-ului.
- 19.11.2026: **3.Tm unită în `main`** (la „Da, pornește 3.Tm” al owner-ului): roata coroană în atelierul Easy 3Draw
  (`733bf5c2`, exact `c11cec4d`; ADR 0280, pachetul 18.13.0). Dinții pe fața de sus, tăiați chiar de pinionul ales
  (rotița îngroșată cu jocul, baleiată prin gol): un punct al secțiunii pinionului cade pe cilindrul fiecărei raze la
  s = r·asin(y / r) − r·φ·z1 / z2 (cu aproximarea din plan, jocul scădea la 0,17 mm la 24 / 24), iar prelungirea
  capului (jocul de la fund) taie doar sub capul real. Montajul ca la LEGO 3650 (din LDraw): planul de divizare la 4·m
  de fața de jos, deci axul pinionului la m·(4 + z1 / 2), adică 8 / 12 / 16 mm la pinioanele de 8 / 16 / 24. Perechea
  montată nu se pătrunde (pe roțile întregi, la jocurile 0,05 … 0,25 și la module ≠ 1) și e prinsă, cu jocul de 2·joc.
  Otrăvurile 40 / 41: U02 prinsă de proba nouă „plasa e înfășurătoarea”, U08 (baleiajul scurt) practic echivalentă;
  3.Tl E01, ambiguă după numele coroanei, redirecționată. Porțile: rapide pe `a27927b3` (unit 9 627 / 0, după
  reînregistrarea amprentei lui 18.13.0), lente pe `925762a7` (e2e 560 / 560, emulatoarele 101 / 101 și 29 / 29);
  totalul 738,8 / 800. Workflow-ul de recenzie, refuzat iar de clasificator: recenzia proprie. Urmează 3.Tn (conicele
  duble), la cuvântul owner-ului.
- 19.11.2026: **3.Tl unită în `main`** (la „Da, pornește 3.Tl” al owner-ului): roata conică în atelierul Easy 3Draw
  (`bd7351a4`, exact `21213162`; ADR 0280, pachetul 18.12.0). Perechea la 90°, cu axele în vârful comun; profilul Tredgold,
  proiectat din vârf, cu straturile spre vârf (`prismaStraturi`, harta punctelor pe strat). Planul de divizare e la 2·m de
  fața din spate, deci vârful la m·(2 + z2 / 2): la LEGO 87407, 12 mm de gulerul din spate (dedus din LDraw, unde dinții sunt
  stilizați), pe grila de jumătate de pas la perechile de 12, 20, 28, 36 … de dinți. Perechea montată nu se pătrunde pe roțile
  întregi și e prinsă (0,2 mm în plus n-o atinge, 0,9 mm da). Otrăvurile 25 / 25 din prima. Porțile, din prima, pe
  `e171418a` (codul unirii; apoi doar documentele): unit 9 626 / 0, e2e 557 / 557, emulatoarele 101 / 101 și 29 / 29.
  Totalul 738,8 / 800. Proiectul de tipuri al planificatorului (`trenulet.tipuri.test.ts`, `exactOptionalPropertyTypes`) e
  mai strict decât `tsc` al aplicației. Urmează 3.Tm (roata coroană), la cuvântul owner-ului.
- 19.11.2026: **3.Tk unită în `main`** (la „Da, pornește 3.Tk” al owner-ului): fulia în atelierul Easy 3Draw (`9f1202c7`,
  exact `2b92fa19`; ADR 0280, pachetul 18.11.0), cu cotele fuliei LEGO 4185 din LDraw (4185a, canalul în V; 4185b,
  canalul rotund), fața cu găurile de știft pe cercurile grilei și cureaua spre a doua fulie. Butucul și fața roților sunt
  acum funcții comune (`butucRoata`, `fataRoata`), cu ieșirile roții neschimbate pe 1 351 de combinații. Otrăvurile 37 / 37
  din prima; 3.Th E06, rămasă VOID de la 3.Tj, mutată. Porțile, din prima, pe arborele unirii (`f971aec8` plus documentele):
  unit 9 620 / 0, e2e 555 / 555, emulatoarele 101 / 101 și 29 / 29. Totalul 738,8 / 800, pornirea cu ușa 111,2 / 115.
  Urmează 3.Tl (roata conică), la cuvântul owner-ului.
- 19.11.2026: **12.1↑f-3, 12.1↑f-4 și 3.Tj unite în `main`** (la „unește ce se poate”): supracursa în fereastra
  exportului și, la alegere, pe tăieturile cât foaia (`70bc8169`, exact `2861e718`; ADR 0176 și 0177, acceptate de owner
  în sesiunea liniei). Linia se oprise în mijlocul aducerii lui `main`; ciocnirile, doar în listele de proprietăți din
  `DialogExport.tsx` și `ExportConectat.tsx` (`trimite`, din 28.1↑d, lângă `supracursa` și `prinFoaie`) și în DEVLOG,
  rezolvate la unire. Roata cu anvelopă în atelierul Easy 3Draw (`70cacc32`, exact `0ad10b6c`; ADR 0280, acceptat „Da,
  fără TPU” (1a, 2b, 3a) și implementat la 3.Tj, pachetul 18.10.0; cotele LEGO măsurate în fișierele LDraw, ținute în
  afara repo-ului). Secțiunea mărită a jantei peste profilul fin al nervurii LEGO a găsit, înaintea unirii, teșitura
  canalului intrată 0,46 mm în nervură: reparată, cu proba pe punctele măsurate. Proba e2e a rotițelor, rămasă la
  „șapte numere” în pasul de calibrare, adusă la zi. Porțile pe unire: unit 9 612 / 0, e2e 551 / 552 (S06 din
  `otravuri-28.spec.ts`, stratul traseului neapărut în 5 s sub încărcare: trece singură și 9 / 9 repetată cu trei
  lucrători), emulatoarele 101 / 101 și 29 / 29. Totalul 738,9 / 800, pornirea cu ușa 111,2 / 115, `/admin` 113,7 / 200.
  Urmează 3.Tk (fulia), la cuvântul owner-ului. Necomis în worktree-uri: adminul (cu ADR 0261 propus) și trasarea.
- 18.11.2026: **28.1↑d, 3.Th, 11.3↑c și 3.6u unite în `main`** (la „unește ce se poate”, după rapoartele liniilor):
  tăierea din butoane mari în Atelier și „Trimite la mașină” (`a88502ab`, exact `c957303b`; ADR 0250, cu §7 schimbat de
  owner în aceeași zi: pe telefon nu mai lucrăm la desen); rotițele dințate în atelierul Easy 3Draw (`7d9f6888`, exact
  `6e7dda2e`; ADR 0169, acceptat cu recomandările și implementat, pachetul 18.9.1; privirea pe roata reală a găsit,
  înaintea unirii, peretele găurii la roțile mici: 0,036 mm la roata de 8 cu gaură de ax și STL-ul deschis la modulul
  0,5, ambele reparate, cu probe și otrăvuri); proba urechilor la export (`5b5f7401`, exact `35be1a64`; ADR 0210,
  varianta b); filmele timelapse ale imprimantei (`d71817ab`, exact `427e187e`; ADR 0194 §C, care încheie grupul 3).
  Ciocnirile, doar în DEVLOG, fișa etapei 3 și registrul otrăvurilor (după cheie). Porțile pe unire, toate la prima
  rulare: unit 9 589 / 0, e2e 545 / 545, emulatoarele 101 / 101 și 29 / 29. Totalul 738,4 / 800, pornirea cu ușa 111,2 /
  115 (cu Atelierul 111,5), `/admin` 113,7 / 200. În lucru la linii: 12.1↑f-3 (incrustațiile), de unit la raport.
- 18.11.2026: **25.7↑ și A.2 unite în `main`** (la „unește ce se poate”, după rapoartele liniilor): PDF-urile scanate
  (`9bf53378`, exact `87192e03`; ADR 0270, primul din intervalul 0270–0279 al trasării) și Erorile cu Diagnoza adminului
  (`ce5bd472`, exact `86e3b36e`; ADR 0260, felia 3.Ab). La unirea lui A.2, jurnalul a păstrat un titlu gol al lui A.1,
  scos în `1bb885ff`. Porțile pe unire, toate la prima rulare: unit 9 564 / 0, e2e 528 / 528, emulatoarele 101 / 101 și
  29 / 29. Totalul 732,2 / 800, pornirea cu ușa 111,0 / 115, `/admin` 113,7 / 200. Propus, neunit: 3.Th (rotițele
  dințate în atelierul Easy 3Draw, ADR 0169) pe `wip/3.Th-rotite`, cu întrebările la owner. În lucru la linii: 3.6u și
  felia incrustațiilor.
- 18.11.2026: **12.1↑f-2, 25.6↑ și A.1 unite în `main`** (la „unește ce se poate”, după rapoartele liniilor): treptele
  incrustației cu pereți drepți (`89083cba`, exact `aa9f3257`; ADR 0175 §3–§6), imaginile TIFF (`fd63de8e`, exact
  `ba2ecaff`; ADR 0229, care încheie intervalul 0220–0229 al trasării) și carcasa adminului, cu fila Azi (`5147f448`,
  exact `531ecfb4`; ADR 0260, prima felie a liniei, `3.Aa` în fișă). Ciocnirile de tabel din registrul otrăvurilor și
  din fișa etapei 3 (rânduri vecine adăugate pe ambele părți) s-au rezolvat după cheia din prima coloană, iar un rând
  schimbat doar de o parte s-a luat de acolo (28.1b, din main). Porțile pe unire, toate la prima rulare: unit 9 548 / 0,
  e2e 527 / 527, emulatoarele 101 / 101 și 26 / 26. Totalul 729,1 / 800, pornirea cu ușa 111,0 / 115, `/admin` 112,2 /
  200. Înainte, `c302d73a` a ajuns pe test după o reluare a completului: `extensii.spec.ts:43` (clicul pe „Închide” din
  cadrul extensiei nu s-a mai întors, deși fereastra se închisese), de urmărit. În lucru la linii: 3.6u.
- 18.11.2026: **10.3↑m, 11.3↑b și 28.1↑c unite în `main`, cu două probe instabile reparate** (la „unește ce se poate”,
  după rapoartele liniilor; liniile oprite peste noapte, repornite la „neata! poti sa repornesti toate worktrees”):
  piesele puse de mai multe ori, la tăiere și conversie (`3ef10357`, exact `7ae0d5a`; ADR 0180), avertismentul
  urechilor, 2 × freza + 3 (`2bfbb4a6`, exact `65f404b`), și Atelierul, al doilea aranjament (`4cfe13d2`, exact
  `1f7cbd41`; ADR 0250). Probele: `trenulet.spec.ts:77` (clicul pe lista de piese dat cât foaia exportului încă se
  așază; a căzut în completul de pe `9361c831`) așteaptă acum „Timp de lucru” (`104adc41`), iar `pwa.spec.ts:432`
  citește bara și textul deodată (`1a4e59f0`); fiecare prinde o otravă. Porțile pe unire: unit 9 507 / 0, e2e 524 / 524,
  emulatoarele 101 / 101, iar partea lor Playwright 20 / 21 la fiecare din trei rulări, de fiecare dată altă probă
  (/admin fără cont, fereastra contului, fila Diagnoza): bucăți încărcate la cerere care n-au venit în 5 s, cu
  procesorul ocupat de porțile a patru linii; niciuna pe o cale atinsă de unire, iar cele două dintâi trec 4 / 4
  singure; poarta rămâne completul de pe GitHub. Totalul 721,2 / 800, pornirea cu ușa 111,0 / 115. ADR-urile 0270–0279
  sunt ale trasării (PDF-urile scanate, îndreptarea scanărilor). În lucru la linii: 3.6u, 25.6↑, A.1 și felia
  incrustațiilor.
- 17.11.2026: **10.3↑l și 25.3↑e unite în `main`, după reparația probei de viteză a luminii** (la „unește ce se poate”,
  după rapoartele liniilor): panourile pe foi (`eb237a77`, exact `e17a3521`: mărimea implicită care încape pe foaie,
  avertismentul, „Cât încape pe foaie”, „Așază pe foi…”, plus dinții drepți ai lui 10.3↑k pe grila egală) și rezultatul
  pe fiecare culoare (`a3e81f6d`, exact `19b0faf3`: ADR 0228 cu 1a–2a, lista „Rezultatul culorii” în pastilă). Înainte,
  completul de pe `71d488a7` (3.6t) căzuse la `trasare.culori.lumina.test.ts:132`: 1 504 ms la pragul de 1,5 s, cu
  corecția de 0,6–0,7 s local și 0,9–1,5 s în CI (fișierele de probe în paralel, pe 4 procesoare); reluat, a trecut, iar
  `b6aaa548` e pe test. Pragul e acum cel de redeschidere din ADR 0226 (2 s), cu cea mai bună din cel mult 3 rulări
  (`9361c831`, probat cu două otrăvuri). Porțile pe unire: unit 9 490 / 0, e2e 507 / 507, emulatoarele 101 / 101 și 21 /
  21 la reluare (la prima, callable-ul `sugestii` a stat 300 s: lucrătorul funcțiilor n-a pornit în 30 s, cu procesorul
  la 97 %, iar emulatorul lasă atunci cererea fără răspuns; nu e a unirii). Totalul 716,7 / 800, pornirea cu ușa 110,6 /
  115. 10.3↑m (`wip/10.3m-surori`) și 3.6u sunt în lucru la linii.
- 17.11.2026: **felia 3.6t a imprimantei unită în `main`** (din grupul 3 aprobat, „Da, grupul 3”; unită la „unește ce se
  poate”): istoricul imprimărilor (`18d9be07`, exact `02c29f2`), +4,8 kB, peste ținta de ~3,5 din ADR 0194, în plafonul de
  800. Porțile pe unire: unit 9 463 / 0, e2e 504 / 504 (o reluare: `extensii.masina.spec.ts:84`, senderul prin extensie,
  „pierdut” în loc de „pregatit”, la procesorul 27 %; fișierul singur, 4 / 4; nu e a feliei), emulatoarele verzi. Totalul
  715,6 / 800, pornirea cu ușa 110,6 / 115. Urmează 3.6u (filmele timelapse).
- 17.11.2026: **28.1↑b și probele instabile, unite în `main`** (la „unește ce se poate” și „ok, ia-le la rand”): fereastra
  Aspectul (`cf0550b`; rândul „Aspectul…” în meniul contului, după Manual; manualul cu 37 de capitole, ușile 108, testul din
  aplicație cu 36 de pași); probele care cădeau sub încărcare, fiecare reprodusă întâi și reparată la cauză (`912fece`:
  sonda GRBL, salvarea amânată a trenulețului, scriptul de început al probei trenulețului doar în pagina de sus, fontul SVG
  cu `test.slow()`, `FUNCTIONS_DISCOVERY_TIMEOUT=30` în unealta emulatoarelor); după porțile de unire (`34da53e`), proba
  tichetelor de pe emulatoare știe rândul nou din meniul contului, iar pornirea extensiei se așteaptă până la 20 s. Totalul
  710,8 / 800, pornirea cu ușa 110,6 / 115.
- 17.11.2026: **12.1↑f și 11.7↑ unite în `main`** (la „unește ce se poate”): gaura prin foaie a incrustațiilor, documentul
  v25, cu câmpurile treptei refuzate cu motiv până la 12.1↑f-2 (`d2ef229`; supracursa nu e încă în fereastră, deci gaura
  merge exact la grosimea foii); fișa plăcii 11, pregătită fără mașină (`b4d5641`, doar probe și documente; distanța 10,
  fiindcă la 5 urechile nu țin), cu tăierea plăcii la owner. Un câmp nou al documentului ia de acum v26. Totalul 709,5 /
  800, pornirea cu ușa 110,3 / 115.
- 17.11.2026: **felia 25.3↑d a trasării unită în `main`** (pornită la „Yes, all three”, unită la „unește ce se poate”):
  punctele pierdute de linia mediană (un disc mic centrat pe un colț de pixel dispărea fără să fie numărat) sunt numărate și
  păstrate (`dd21a8a`, arborele lui `366baf9`). Porțile pe unire: unit 9 421 / 0, e2e 494 / 494, emulatoarele verzi la a
  doua rulare (prima: limita de 10 s a emulatorului de funcții, sub încărcare); totalul 708,7 / 800, pornirea cu ușa 110,3 /
  115.
- 16.11.2026: **felia 10.3↑k a tăierii unită în `main`** (la „unește ce se poate”, după raportul liniei): tăierea în
  panouri, pe foaia activă (`c577549`, arborele lui `fc3a785`, cu `main` `5ab3941` adus în ramură). Porțile pe unire: unit 9
  414 / 0, e2e 494 / 494, emulatoarele verzi; totalul 708,2 / 800, pornirea cu ușa 110,3 / 115.
- 16.11.2026: **a doua rundă din 16.11, unită la „unește ce se poate”:** trasarea 25.3↑c (liniile mediane pe culori, ADR
  0227; `380c053`), prima felie a aranjamentelor, 28.1↑a (alegerea aranjamentului și densitatea, citite înaintea primei
  randări, ADR 0250 §4–§5; `8ea3057`), și planșele 11.6↑ (raportul foilor și lista de tăiere; `7d19a73`). Pornirea cu ușa
  110,3 / 115, totalul 703,4 / 800. Apoi, la „Start the three recommended slices: plate sheet 11, 25.3↑d and 28.1↑b?”,
  owner-ul: „Yes, all three”: fișa plăcii 11 (pregătită fără mașină; tăierea, a owner-ului), 25.3↑d (punctele pierdute de
  linia mediană) și 28.1↑b (fereastra Aspectul).
- 16.11.2026: **unirile de după pauză** („poti sa continui si sa pornesti si worktrees care s-au oprit, sau poti sa unesti
  ce se poate”, în sesiunea principală; apoi „Poti sa adopti si sesiunea de design si sa o pornesti”): liniile reluate, iar
  sesiunea designului coordonată ca o linie (commit-urile doar pe `wip/28.1-aranjamente`, unirea a sesiunii principale).
  Unite, fiecare felie gata pe linia ei: 12.1↑b-2 (punțile dopului drept, documentul v24, ADR 0174; exact `9a73aa6`),
  trasarea 25.4↑b (lumina pe culori, ADR 0226; exact `94bf287`) și reparația probei instabile `imprimanta.spec.ts:966`
  (`ead04c2`, doar probe), care făcuse roșu completul de noapte din 16.11. Feliile următoare, cu „unește ce se poate”, se
  unesc când linia raportează gata, fără altă întrebare.
- 13.11.2026: **felia 25.5↑ a trasării unită în `main`, cu plafoanele 115 / 800 înaintea ei** („Yes, merge it”, la „Merge
  trasarea 25.5↑ (straightening an angled sheet) into main?”, în sesiunea principală): unită exact la `1ca446b` (`07df71f`);
  ADR 0226 (propus) rămâne pe ramură. Plafoanele din ADR 0252–0253 („Da, 115 ／ 800”, în sesiunea designului; „Yes, 800 kB”,
  în sesiunea principală) au intrat în `main` înaintea liniei aranjamentelor, prin commit-ul lor (`6c37075`, unit în
  `70844ce`): trasarea și tăierea 10.3↑k treceau împreună de 700. Totalul 695,8 / 800, pornirea cu ușa 109,7 / 115.
- 13.11.2026: **banda vestirilor imprimantei (3.6s) reparată înainte, nu scoasă din `main`** („Fix forward”, la „Fix 3.6s
  forward, or revert it from main?”, în sesiunea principală): CI-ul complet pe `50f2595` a picat pe Linux
  (`imprimanta.spec.ts:108`: banda „pauză”, fixă, sus, la mijloc, acoperea butonul Reia; pe Windows trecea). Reparația
  liniei (`231e347`, ramura `fix/3.6s-anunt`, din `main`, fără 3.6t): banda stă într-un rând al meniului global și nu mai
  acoperă nimic, cu proba de lovire pe controale cât banda pauzei e la vedere (pica la 1024 px pe Windows înaintea
  reparației). Unită prin `2daddcc`, după porți.
- 13.11.2026: **plafoanele: pornirea 115 kB, totalul 800 kB** („Da, 115 ／ 800”, la „Ridic plafoanele la 115 kB pornirea și
  800 kB totalul?”, în linia aranjamentelor, înaintea feliei 28.1↑). După unirea planșelor, pornirea cu ușa era
  109,7 / 110 și totalul 690,1 / 700. 28.1↑ cere ~1–1,5 kB în pornire, iar linia ~40 kB. ADR 0252 și 0253, scrise pe ramura
  `wip/28.1-aranjamente` (worktree-ul `aranjamente`, din `d62e6b8`); ajung în `main` odată cu unirea liniei.
- 13.11.2026: **planșele (11.1↑–11.5↑) unite în `main`** („Da, cere-i”, în sesiunea designului, la „Îi cer sesiunii
  principale să unească planșele în main?”; verificat în transcrierea ei), exact la `8e8c755` (11.5↑ gata), prin unirea
  `fecce54`: mai multe foi, piesele legate, așezarea pe foi, plăcuțele și «Din CSV…», „Toate foile” la export. Documentul e
  v23 (literele plăcuțelor), deci un câmp nou de acum ia v24. Pornirea cu ușa 109,7 / 110, totalul 690,0 / 700. Codul
  aranjamentelor (ADR 0250) pornește din acest `main`, în worktree-ul `aranjamente`. Lucrul necomis al liniei (raportul
  foilor) rămâne în worktree-ul ei.
- 13.11.2026: **felia 12.1↑d a incrustațiilor unită în `main`** („Da, unește”, în sesiunea incrustațiilor, la „Unim felia
  12.1↑d în main?”; verificat în transcrierea ei): fundul doar cu freza V (ADR 0173), fără câmp nou (documentul rămâne v22,
  v23 rămâne a planșelor). Unită cât CI-ul complet de pe `main` era roșu din cauza lui 3.6s (banda „pauză” acoperea butonul
  Reia pe Linux): felia nu atinge imprimanta, deci nu ascunde nimic acolo.
- 13.11.2026: **schițele aranjamentelor sunt gata** („Da, sunt gata”, la „Declari schițele gata, ca să pornim codul
  aranjamentelor după planșe?”, după 11 ture și cele 76 de idei hotărâte):
  - canvas-ul e referința feliilor 28.1↑–28.7↑ (ADR 0250, „Schițele, încheiate pe 13.11”), iar o schimbare de design trece
    întâi pe canvas, apoi în ADR;
  - codul mai așteaptă doar unirea planșelor în `main` (`wip/11.1-plansele`, 11.5↑ gata, 46 de commit-uri neunite la
    13.11 seara), apoi pornește în worktree-ul `aranjamente`, cu 28.1↑ întâi.
- 13.11.2026: **ideile 63–76 din tura a unsprezecea a schițelor, acceptate cu recomandarea** („Da la toate”, la „Accepți
  recomandările la ideile noi 63–76?”, după tablele Exportă vectori…, Verifică vectorii, Tăierea și rolurile mele, „Din
  desen…” al imprimantei și Admin · Intrarea): 13 intră în feliile 28.x (ADR 0250, „Ideile turei a unsprezecea”), iar
  intrarea și stările goale ale adminului intră în ADR 0260, felia A.1.
- 13.11.2026: **felia 3.6s a imprimantei unită în `main`, înaintea planșelor** („Merge 3.6s now”, la „Merge planșele and
  3.6s together once planșele reports done?”, în sesiunea principală): unită exact la `e489f34` (notificările și semnul din
  bară, ADR 0194 §A); ramura merge mai departe cu 3.6t. Neîncercată încă pe K1C (canalul `imprimanta` o servește). Planșele
  aduc `main` cu ea: un conflict de importuri în `App.tsx`, iar pornirea cu ușa urcă cu ~0,2 kB (planșele 109,6 / 110
  înainte).
- 13.11.2026: **pagina `/admin` reproiectată, ADR 0260 acceptat** („vreau sa faci design si pentru admin”, apoi „Da la
  toate”, la „Accepți recomandările la ideile adminului 51–62?”, după cele 11 table ale rândului G de pe canvas):
  - o linie a ei, cu feliile A.1–A.7, pornită la cuvântul owner-ului, nu în feliile aranjamentelor;
  - bara laterală grupată, fila Azi prima, insigna TEST / LIVE, căutarea din antet, filele după schițe, adminul pe telefon;
  - permisiunile, regulile și Firestore Lite rămân; ADR-urile liniei sunt 0260–0269.
- 13.11.2026: **ideile 39–50 din tura a zecea a schițelor, acceptate cu recomandarea** („Da la toate”, la „Accepți
  recomandările la ideile noi 39–50?”, după tablele Transformarea și ancora, Nodurile și Pen-ul, Navigarea și ajutoarele de
  desen, Fonturile): 11 intră în feliile 28.x (ADR 0250, „Ideile turei a zecea”). Între ele, rotirea scrisă și butoanele
  − / + de zoom, care azi nu există. Textul de probă al fontului, luat din textul omului, devine linie separată.
- 13.11.2026: **ideile 28–38 din tura a noua a schițelor, acceptate cu recomandarea** („Da la toate”, la „Accepți
  recomandările la ideile noi 28–38?”, după tablele Acțiunile pe forme, Traseul și animația, Mesajele și confirmările, În
  engleză): toate intră în feliile 28.x (ADR 0250, „Ideile turei a noua”). Între ele, o zonă „mesaj” în tipul `Aranjament`,
  în care scriu toate uneltele, cu „Anulează” lângă mesaj, și proba fiecărei bare în ambele limbi, cu fontul lat.
- 13.11.2026: **ideile 17–27 din tura a opta a schițelor, acceptate cu recomandarea** („Da la toate”, la „Accepți
  recomandările la ideile noi 17–27?”, după tablele Conectarea mașinii, Proiectul gol, Textul și Tastatura): 10 intră în
  feliile 28.x (ADR 0250, „Ideile turei a opta”), între ele F6 prin zonele aranjamentului, cu ordinea în tipul
  `Aranjament`; editarea textului pe loc, cu dublu clic, devine linie separată.
- 13.11.2026: **cele 16 idei din schițele aranjamentelor, acceptate cu recomandarea** („Da la toate”, la „Accepți
  recomandările la cele 16 idei de pe Harta schițelor?”, după tura care a acoperit toate ecranele în cele patru aranjamente):
  - 13 intră în feliile 28.x. Lista și felia fiecăreia stau în ADR 0250, „Completarea din 13.11: ideile din schițe”.
  - Trei devin linii ale lor, fiecare cu ADR-ul ei: simularea ca vedere unică, proiectele multiple cu fișierul `.cvs2`,
    clipboardul.
  - Două butoane din stări au nevoie de altceva întâi: „Salvează ca fișier…” vine cu fișierul `.cvs2`, iar „Scrie aici”
    cere o felie a depozitului cu un singur scriitor.
- 13.11.2026: **fereastra Imprimanta urmează aranjamentul, ca Mașina** („Da, ca Mașina”, la „Fereastra Imprimanta urmează și
  ea aranjamentul, ca Mașina?”, după schița ei în Insule): se schimbă doar așezarea, cu aceleași module
  (`src/machine/imprimanta/`). ADR 0250 §6 completat; felia 28.6↑ cuprinde ambele ferestre.
- 11.11.2026: **codul aranjamentelor într-un worktree, după planșe** („Worktree după planșe”, la „Unde scriem codul
  aranjamentelor?”, după recomandarea sesiunii principale: în checkout-ul comun, două sesiuni care scriu se pot ciocni).
  Înlocuiește 2b din ADR 0250 („pe `main`”). Worktree-ul `aranjamente` (`wip/28.1-aranjamente`,
  `C:\Users\besli\cncvs2-lucru\aranjamente`, e2e pe 4182 și `127.0.9`, ADR-urile 0250–0259, canalul `aranjamente`) se face
  din `main` după unirea planșelor; până atunci, schițele continuă pe canvas.
- 11.11.2026: **designul sesiunii „Variante design CVS2” e direcția** („o sa mergem pe design-ul creat acolo”, la întrebarea
  despre suprapunerea aranjamentelor, ADR 0250–0251, cu mutarea fișierelor din linia tăierii): mutarea lui Importă, Exportă
  vectorii și Exportă G-code lângă fila Imprimanta (decizia din 09.11, „Ok la toate”) nu se mai unește; rămâne pe ramura
  tăierii (`4988fd6`, `314d5fe`), ca referință, iar locul butoanelor îl stabilesc aranjamentele. În `main` rămâne, până
  atunci, reparația provizorie a barei (bifa în panoul opțiunilor Cuțitului).
- 10.11.2026: **linia de comandă a Clasicului, ADR 0251 acceptat** („Da, 1a–3a”, după schițele ei de pe canvas): numele
  comenzilor în română și în engleză, oricare ar fi limba aplicației; „/” aduce cursorul în linie; Enter pe linia goală doar
  aduce ultima comandă, al doilea Enter o aplică. Tot de atunci, pe canvas: meniurile Clasicului (din 58 de rânduri, 23
  sunt azi doar butoane și intră întâi în registru, în 28.2↑) și pașii 1 și 3 ai lui Pas cu pas.
- 10.11.2026: **ADR 0250 acceptat** („1a, 2 b e mai bine, pentru ca pot aparea si alte diferente, si deci propun sa facem
  asta dupa ce mai dezvoltam design-urile inca putin, 3 a, 4 a, dar poate il schimbam mai tarziu, 5, a”): fontul
  sistemului în toate aranjamentele; **linia se lucrează pe `main`, fără worktree, după unirile care așteaptă și după încă o
  tură de schițe pe canvas**; Pas cu pas e asistentul pentru începători din prag; alegerea la prima pornire, provizoriu;
  ordinea feliilor din tabel (Atelier întâi). Locul lui Importă, Exportă vectorii și Exportă G-code îl stabilesc
  aranjamentele (decizia din 11.11).
- 09.11.2026: **tăierea și imprimanta unite în `main` înaintea pauzei** („putem aduce in main ce progres s-a facut, si sa
  luam pauza dupa”): tăierea la `1a81540` („Yes, merge 1a81540”, la „Merge tăierea now at its earlier commit, with the stopgap
  bar fix you didn't pick?”: versiunea finală, cu fișierele lângă Imprimanta, încă pică în e2e), imprimanta cu tot ce e gata
  („Yes, merge it now”, deși proba plăcii pe K1C nu e făcută). Planșele, aprobate și ele („Yes, merge it now”), rămân pe
  ramură: conflicte de cod cu amândouă și pornirea peste 110 kB alături de imprimantă.
- 09.11.2026: **fișierele lângă Imprimanta** („Exports g-code, import si export trebuie sa fie in topbarul de langa
  imprimanta”, apoi „Ok la toate” pe schița liniei tăierii): Importă, Exportă vectorii și Exportă G-code în bara de sus a
  aplicației, după file, cu o linie subțire; ca azi (iconițe, G-code plin cu numele); doar în Proiectare; sub 1200 px rămân în
  bara de desen; „Închide bucățile” înapoi în bara Cuțitului.
- 09.11.2026: **toate cele patru direcții de interfață, la alegerea omului** („imi plac toate, si vreau sa fie la
  dispozitia userilor”, după schițele de pe canvas, <https://claude.ai/artifact/VuzcaEYQsLoTvRBxpnSak2>): Insule (azi),
  Clasic, Atelier și Pas cu pas devin aranjamente ale aceluiași registru, alese de om. ADR 0250 propus (feliile
  28.1↑–28.7↑, din etapa 28 „Cele două interfețe”), cu cinci întrebări; codul vine după răspunsuri.
- 09.11.2026: **25.4↑ (scanările și pozele) unită în `main`** („putem uni si trasarea din imagine.”): fără conflicte, cu
  totalul 582,5 / 700 kB; worktree-ul `trasare` rămâne (linia continuă, la cuvântul owner-ului).
- 09.11.2026: **worktree-ul `ancore` scos** („Yes, remove it”, la „Remove the finished ancore worktree and archive its
  session?”): linia ancorelor (ADR 0240) e încheiată și unită (`0c81ccf`, `e481e55`, `df19f8c`). Joncțiunile `node_modules`
  și `functions\node_modules` scoase întâi (poarta cu legăturile), apoi `git worktree remove`; `.git/worktrees/ancore`
  rămăsese ReadOnly (cu `logs/` și `refs/`), curățat; ramura locală ștearsă cu `-d`; sesiunea arhivată. Pe `origin`,
  `wip/6.V-ancore` intră în lista de șters a owner-ului (acum 18). Rămân cinci worktree-uri: `imprimanta`, `incrustatii`,
  `plansele`, `taiere`, `trasare`.
- 09.11.2026: **plafonul total 700 kB** („Yes, 700 kB”, la „Raise the total bundle limit to 700 kB?”, după „ce se mai poate
  uni?”): pe `main`, totalul era 578,7 / 600, iar fiecare linie rămasă trecea singură de plafon (tăierea 600,1, planșele
  ~603,9, imprimanta 617,2). ADR 0144; pornirea rămâne 110 kB. Tăierea se poate uni (la cuvântul owner-ului); imprimanta
  așteaptă proba plăcii pe K1C; planșele aduc `main` și își micșorează calea ușii.
- 09.11.2026: **6.V↑d unită în `main`** („Da, unește”, în sesiunea ancorelor, după raportul ei: „Dacă e bine, spune
  „unește”. Ramura o unește în `main` sesiunea principală.”): linia ancorelor (ADR 0240) e întreagă în `main`; conflicte doar
  în documente, păstrate ambele părți.
- 09.11.2026: **linia trasării din imagine (25.1↑–25.3↑b) unită în `main`** („Yes, merge trasarea”, la „Merge trasarea
  into main now?”, după „vezi ce mai este gata de unit cu main”): singura linie gata care încape sub plafon. Tăierea și
  planșele aduc întâi `main` în ramură (conflicte de cod cu ancorele), imprimanta așteaptă proba plăcii pe K1C (condiția
  owner-ului), 6.V↑d e încă în lucru; toate la un loc ar trece de 600 kB (~650).
- 08.11.2026: **linia ancorelor (6.V↑, 6.V↑b, 6.V↑c) unită în `main`** („Da, unește”, în sesiunea liniei, după raportul ei:
  „Dacă e bine, spune „unește”; ramura o unește în `main` sesiunea principală”): conflicte doar în documente, păstrate ambele
  părți. 6.V↑d (opțiunile) rămâne pe linie, după decizia owner-ului pe plafon.
- 08.11.2026: **felia 12.1↑c-2 unită în `main`** („Da, unește”, în sesiunea incrustațiilor, la „Unim felia 12.1↑c-2 în
  main?”): punctele 3, 5 și 6 din lista de după prima unire (lemnul din jurul dopului din panou, arborele și rândurile
  legate, viteza benzii). Documentul rămâne v22; punctul 4 (punțile dopului drept alese în fereastră) rămâne pe linie, cu
  v24, după v23 a planșelor.
- 08.11.2026: **opțiunile liniei mediane, cu toate recomandările** („Da, 1a–3a”, la cele trei întrebări din ADR 0223, în
  sesiunea liniei trasării): sub „Rezultatul: Linii mediane”, vizibile doar atunci, un grup de patru (capetele în centru sau
  în vârf, părțile late linii mediane sau contururi, „Arată părțile late”, buclele pe linie sau vectori închiși); pragul
  automat al părților late e de două ori grosimea obișnuită a trăsăturilor (în mm în fereastră); „Arată părțile late” e
  pornită implicit.
- 08.11.2026: **incrustațiile (12.1↑b, 12.1↑c) unite în `main`, înaintea planșelor** („Da, așa”, în sesiunea planșelor, la
  „întâi unești incrustațiile în `main` (prin sesiunea principală), apoi aduc `main` în ramura mea și iau v23 peste ele”):
  documentul v22 în `main`; **v23 e a planșelor** (11.4↑, literele plăcuțelor), deci un câmp nou pe altă linie (de exemplu
  punțile dopului drept alese în fereastră, pe linia incrustațiilor) ia versiunea de după. Worktree-ul `incrustatii` rămâne,
  cu 3–6 din lista dinaintea unirii („1 si 2 acum 3-6 dupa”).
- 08.11.2026: **ancora și tastele transformării: răspunsurile la ADR 0240** („Ok la toate”, la „Accepți recomandările la cele
  4 întrebări din ADR 0240?”, în sesiunea liniei): ancora e a selecției de acum (unul din cele 9 puncte ale cutiei, ales în
  bara Transformării și ținut în browser, sau trasă de mână), nu se ține în proiect, deci documentul rămâne v20; la mânere și
  la desen, Alt e „față de ancoră” / „din centru”, iar lipirea urmează acolo butonul Lipire, comutat și cu Shift+L (Alt rămâne
  „lipirea invers” la mutare, ghidaje, ancoră, Noduri și Pen); cu Shift și Ctrl ținute împreună câștigă Shift; feliile 6.V↑,
  6.V↑b și 6.V↑c acum, 6.V↑d (opțiunile) după decizia owner-ului pe plafon, când se unesc liniile.
- 08.11.2026: **o linie nouă, în worktree: ancorele vectorilor și modificatorii transformării** („vreau un worktree care sa se
  ocupe de origin/anchor points pentru vectori. si o sa vreau ca unealta transform sa tina cont de ele ba mai mult vreau
  hotkeys care sa influenteze unealta. […] SHIFT si sa pastrez proportia orice ar fi si pe CTRL sa ignor proportia orice ar
  fi, si pe ALT, chiar si in combinatie cu celelalte, vreau sa imi pastreze centrul formei. Aceste hotkeys trebuie sa
  functioneze asa si cand creez formele”): felia 6.V↑, `wip/6.V-ancore`, `C:\Users\besli\cncvs2-lucru\ancore`, e2e pe 4181 și
  `127.0.8`, ADR-urile 0240–0249, canalul `ancore`; întâi ADR-ul și schița, cu întrebările (între ele, unde se mută
  inversarea lipirii, ținută azi de Alt).
- 08.11.2026: **înălțimile pieselor LEGO, editabile la zecimi, în profilul imprimantei** („plugin-ul 3d care face piesele de
  lego are o problema, stifturile pe care le face si gaurile de sub piesa sunt prea mici, raza este ok, dar inaltimea este
  putin prea mica. pare ca are nevoie de o zecime de milimetru pentru stifturi”, apoi „vreau sa pot edita eu inaltimile la
  zecimi de milimetri sa pot salva ca profil pentru tot plugin-ul”, iar la întrebarea implicitelor „Defaults 1.9 / 2.1”):
  ADR 0168, felia 3.Tg, în `main` (linia pluginului nu mai are worktree). Știftul 1,9 mm și locașul 2,1 mm sunt implicitele
  oricărei imprimante noi; fiecare imprimantă își ține înălțimile ei.
- 08.11.2026: **worktree-urile terminate și unite în `main`, scoase** („dupa ce verifici care worktree a terminat si a fost
  integrat in maine, vreau sa inchizi tu acel worktree si sa il arhivezi”): `biblioteca` (3.Xg), `raportari` (15.B↑b) și
  `trenulet` (linia pluginului, unită pe 06.11), fiecare cu ramura întreagă în `main`, curat și împins. Joncțiunile
  `node_modules` și `functions\node_modules` scoase întâi (`cmd /c rmdir`, cu poarta care caută legături), apoi `git worktree
  remove`; ramurile locale șterse cu `-d`; sesiunile arhivate (a lui `trenulet` era deja). Pe `origin`, `wip/3.Xg-biblioteca`
  și `wip/15.B-raportari` intră în lista de șters a owner-ului (acum 17). Rămân cinci worktree-uri, cu felii încă neunite:
  `imprimanta`, `incrustatii`, `plansele`, `taiere`, `trasare`.
- 08.11.2026: **linia mediană, cu toate recomandările** („Da, 1a–5a”, la cele cinci întrebări din ADR 0222, în sesiunea liniei
  trasării): rezultatul „Linii mediane” în fereastra trasării (sursele alb-negru), scheletul pe pixeli cu centrul la
  marginile de 50 % (nu axa medială a V-carve-ului, ~12 kB); o linie se termină în centrul capătului rotund; o pată plină dă
  scheletul ei; buclele se taie pe linie. Bugetul era deja hotărât (ADR 0143, 600 kB). Alternativele care pot sta împreună
  (capetele în vârf, părțile late rămase contururi și semnalarea lor, buclele ca vectori închiși) vin ca opțiuni în 25.3↑b.
- 07.11.2026: **trasarea pe culori, cu toate recomandările** („Da, 1a–5a”, la cele cinci întrebări din ADR 0221, în sesiunea
  liniei trasării): numărul culorilor e automat (cele distincte, 2–16), cu glisorul pentru alt număr; o culoare se leagă de
  alta trăgându-i pastila peste a ei (ca în ArtCAM), cu „Dezleagă” pe pastilă; pe o imagine opacă, culoarea care domină
  marginea e fundalul, nebifată; „Importă” face o piesă pe culoare, toate aliniate, cu rolul ales din panou pe fiecare;
  culoarea stă doar în numele piesei (documentul nu se schimbă).
- 07.11.2026: **plafonul total 600 kB** („Yes, 600 kB”, la „Raise the total bundle cap to 600 kB (new ADR), startup staying
  at 110 kB?”): după unirea raportărilor și a imprimantei, totalul era 535,0 / 550 kB, iar liniile paralele aveau gata pe
  ramuri încă ~60 kB. ADR 0143; pornirea rămâne 110 kB.
- 07.11.2026: **raportările (15.B↑b) și imprimanta (3.6g–3.6i), unite în `main`**, după biblioteca extensiilor (unită de
  sesiunea ei): 15.B↑b la „Da, transmite” (în sesiunea liniei, la „Să-i transmit sesiunii principale să unească 15.B↑b în
  `main` și să publice serverul pe test?”); imprimanta la „as vrea totusi, sa trimitem pe main, ce s-a facut deja si am vazut
  ca functioneaza bine. daca se va modifica ceva de aici incolo se va face update si pe main ulterior” (în sesiunea liniei;
  3.6j și următoarele vin mai târziu, tot prin unire). Apoi, aici, „verifica din nou”. **Când mai multe sesiuni unesc în
  `main` în aceeași zi, publicările pe test merg în ordinea commit-urilor, una câte una:** o publicare a unui commit mai vechi,
  venită după una mai nouă, întoarce serverul. Pe 07.11, push-ul celor două uniri a așteptat publicarea bibliotecii și
  DEVLOG-ul ei.
- 07.11.2026: **biblioteca extensiilor (3.Xg) unită în `main`** („Da, unește”, la „Unim `wip/3.Xg-biblioteca` în `main`?”):
  fără conflicte (`main` era deja în ramură), commit-ul de unire `58e73c0`. Easy 3Draw și biblioteca ajung pe live odată cu
  următoarea publicare a aplicației pe live (6a din ADR 0230); până atunci, doar pe test.
- 07.11.2026: **biblioteca extensiilor: răspunsurile la ADR 0230** („Da, 1a–7a”, după „Vreau ca plugin-ul nostru sa fie
  disponibil printr-o librarie. Fa asta intr-un worktree”): biblioteca stă lângă aplicație, construită din repo la fiecare build
  (`/extensii/catalog.json` și pachetele, cu amprenta SHA-256 verificată înaintea citirii); „Instalează” prin fereastra de azi,
  „Actualizează” dintr-un clic (fereastra doar când versiunea nouă cere ceva în plus); o versiune nouă se vede la deschiderea
  meniului Extensii, fără nicio cerere la pornire; fișierul și adresa rămân, cu „din afara bibliotecii”, plus linkul
  `#biblioteca=<id>`; Easy 3Draw ajunge pe live odată cu aplicația; secțiunea Biblioteca stă în meniul Extensii. Linia lucrează
  în worktree-ul `biblioteca` (`wip/3.Xg-biblioteca`, `C:\Users\besli\cncvs2-lucru\biblioteca`, e2e pe 4180 și `127.0.7`,
  ADR-urile 0230–0239, canalul `biblioteca`).
- 07.11.2026: **trasarea din imagine, cu toate recomandările** („Da, 1a–8a”, la cele opt întrebări din ADR 0220, în sesiunea
  liniei trasării): trasarea stă în „Importă…” (o imagine aleasă sau lăsată pe planșă deschide fereastra trasării); o imagine
  fără DPI primește 96 px / țol, cu lățimea scrisă în fereastră; curbele ies linii și cubice; ordinea: 25.1↑ alb-negru, 25.2↑
  culorile, 25.3↑ linia mediană (25.4↑ scanările, doar la cerere); TIFF refuzat acum, iar imaginile din PDF rămân sărite; codul
  în precache, în totalul de 550 kB; scikit-image (BSD-3) e al doilea martor al probei, în venv-ul oracolelor și în CI
  (descărcarea permisă); logoul din ediția întâi intră în corpusul public, plus imaginile pe care owner-ul le trimite.
- 07.11.2026: **mărimea lui 3.6h acceptată** („Da, accept”, la „Accepți cei 3,3 kB în plus pentru 3.6h?”): trimiterea unui `.gcode`
  la imprimantă adaugă 3,3 kB, peste cei ~2 kB rămași din ținta liniei imprimantei (ADR 0190 §G); cu `main` din 07.11 unit
  în ramură, totalul e 530,8 / 550. Unirea ramurii `wip/3.6g-imprimanta` în `main` rămâne a sesiunii principale, la cuvântul
  owner-ului.
- 07.11.2026: **planșele: toate variantele rămân opțiuni pentru utilizator, cu recomandarea ca implicit** (ADR 0210, în
  linia `plansele`). La ADR-ul propus, owner-ul a întrebat „ma intreb cate dintre raspunsuri/optiuni pot coexista ca optiuni
  pentru utilizator”; la răspuns (șapte din opt, plafonul nefiind o opțiune a utilizatorului) și la „Le fac pe toate opțiuni,
  cu recomandarea ca implicit?”: „Da, toate”. Deci: comutatorul „Toate foile” / „Doar foaia activă” (implicit toate);
  exportul foii active și „Toate foile” (arhiva, foile identice ×N), iar programul unic cu oprire între foi după etapa 13;
  ambele moduri ale lui „Așază pe foi”; câmpurile `{nume}` și „Fă din textul ales câmpul”; modurile casetei și, pentru un
  text care tot iese, avertismentul sau confirmarea; gruparea cu surori întreabă, cu „Ține minte” și cu rândurile din meniu;
  CSV-ul listei cu `;` sau `,`; „Mută și așază la capăt”, „Duplică foaia” separat sau legat, mărimea tăiată sau a desenului.
  **Plafonul total 550 → 600 kB** (8a), luat din același „Da, toate” (răspunsul spunea că opțiunile îl cer); l-a scris
  ADR 0143, în `main`, cu pornirea tot la 110 kB. Rămân reguli: distanța dintre piese cel puțin cât freza
  și un singur marcaj al câmpurilor. Codul pornește cu felia 11.1↑ (foaia activă și lista cu foile).
- 07.11.2026: **liniile incrustațiilor și a tăierii vectorilor, unite în `main`** („Yes, merge both”, la „Merge the finished
  inlays and vectors branches into main?”): 12.1↑ (documentul v20; 12.1↑b doar ca ADR propus) și 10.3↑–10.3↑b. Linia
  imprimantei (3.6g, gata pe ramura ei, fără proba pe imprimanta reală, care nu răspunde) rămâne pe ramură. Tot atunci, la
  „ce altceva putem face in paralel?”, owner-ul a pornit două linii noi, în worktree-uri, amândouă întâi cu un ADR propus și
  întrebările: planșele (etapa 11: mai multe foi, Multi-Plate, lista de tăiere; `wip/11.1-plansele`,
  `C:\Users\besli\cncvs2-lucru\plansele`, e2e pe 4178 și `127.0.5`, ADR-urile 0210–0219, canalul `plansele`) și trasarea din
  imagine (etapa 25; `wip/25.1-trasare`, `C:\Users\besli\cncvs2-lucru\trasare`, 4179, `127.0.6`, ADR-urile 0220–0229, canalul
  `trasare`). Restul raportărilor (15.B↑b: `raportari`, 4177, `127.0.4`, ADR-urile 0200–0209) e propus, nepornit. **Suita
  emulatoarelor ține porturi fixe (9095, 8085, 5005) și 4173, oricare ar fi worktree-ul:** înainte de ea, `netstat -ano`, iar
  la o ciocnire se așteaptă cealaltă sesiune (pe 07.11, porțile unirii au căzut întâi doar din cauza asta).
- 07.11.2026: **imprimanta 3D prin WiFi, răspunsurile la ADR 0190** (formularul schiței: „1a”, „2a”, „3a”, „4a”): fereastra
  Imprimanta, a treia filă a meniului global; întâi 3.6g (conectarea, starea, pauza și oprirea, fișierele din imprimantă), apoi
  3.6h (trimiterea unui `.gcode`); **`http:` în `connect-src`, pentru 3.6h** (acordul owner-ului, ca la `ws:`: un `http://`
  spre o gazdă publică rămâne blocat ca conținut mixt); camera, într-o felie a ei, după 3.6h. Nota lui la 1: „Vreau sa pot pune
  panourile mai multor masini unul langa altul, eventual si pe monitoare diferite. Dar asta poate veni mai tarziu.” (o felie a
  ei, mai târziu). Imprimanta lui: o K1C (2024), la 192.168.1.12; verificarea de pe calculatorul lui, doar cu citiri, permisă
  (pe 07.11, imprimanta n-a răspuns: oprită sau într-o rețea despărțită de cablu).
- 06.11.2026: **tăierea și conversia vectorilor: răspunsurile la ADR 0180** (formularul schiței: 1a, 2a, 3a, 4a, 5a, 6a,
  cu notele „vreau optiunea ca taierea sa nu inchida forma/vectorul. vreau si o unealta care daca tai de exemplu un cerc pe
  jumate, operatia creeaza doua arce de cerc egale cu jumate din cerc, independente una de alta.” și „aici va trebui sa testam
  si sa ajustam pe viitor, pentru cand avem situatiile concrete”): întâi tăierea, apoi decuparea, conversia și netezirea;
  linia dreaptă împarte fiecare formă aleasă în două forme, decuparea lasă forma cu ce rămâne, „Taie la intersecții” face din
  fiecare bucată o formă; bucățile își păstrează rolul (o bucată deschisă, tăiată pe aceeași parte a frezei; buzunarul,
  V-carve-ul și găurirea pleacă de pe ea); la cerc și dreptunghi, „doar dacă e” și „cu mărimea dată”; cercul din poligon trece
  prin noduri; „Arce” face arce și din liniile scurte. „Închide bucățile” e la alegere (bifa ținută în browser): fără ea, un
  cerc tăiat prin centru dă două forme separate, câte un arc de 180°. Linia lucrează în worktree-ul `taiere` (ADR 0180–0189),
  în feliile 10.3↑–10.3↑e.
- 06.11.2026: **textul, restul pragului, pe linia principală** („Ok, o sa le raspund, aici poti sa continui”, cât liniile
  paralele își așteaptă răspunsurile): feliile 7.9↑ și 7.9↑b, cu ADR 0138 (cercetarea, schița, cinci întrebări), acceptat cu
  recomandările („Yes, 1a–5a”): pt e mărimea fontului, mm și inch rămân majuscula; lățimea și înălțimea literelor în procente;
  mânerele păstrează un text drept fără aldin; spațierea literelor alese, din panou, în mm. Documentul rămâne v19 (schema nouă
  e a incrustațiilor).
- 06.11.2026: **două linii paralele, în worktree-uri** („vreau sa deschidem worktrees pentru alte etape sau felii”, apoi
  „Inlays, stage 12 (Recommended),Vector trim/convert, stage 10”): incrustațiile (felia 12.1↑, `wip/12.1-incrustatii`,
  `C:\Users\besli\cncvs2-lucru\incrustatii`, e2e pe 4174 și pe rețeaua de loopback `127.0.1`, ADR-urile 0170–0179,
  canalul `incrustatii`), singura linie care schimbă acum schema documentului (v20), și tăierea și conversia vectorilor
  (felia 10.3↑, `wip/10.3-taiere-conversie`, `C:\Users\besli\cncvs2-lucru\taiere`, 4175, `127.0.2`, ADR-urile
  0180–0189, canalul `taiere`), fără schemă nouă. Linia principală continuă de la ADR 0138. **Un worktree își scrie portul
  e2e în trei locuri din `.tmp/pw.config.ts`** (comanda, `webServer.url`, `use.baseURL`; `playwright.config.ts` rămâne pe
  4173) **și rulează e2e-ul cu `CNCVS2_E2E_RETEA`** (podul fals de pe 8282, pe rețeaua lui de loopback).
- 06.11.2026: **plafonul total 550 kB** („Yes, 550 kB”, la „Raise the total bundle cap to 550 kB (new ADR), keeping startup
  at 110 kB?”): după unirea liniei pluginului, totalul era 503,1 / 500 kB; gazda extensiilor (~15 kB) trebuie să meargă și
  offline, deci rămâne în precache. ADR 0137; pornirea rămâne 110 kB.
- 06.11.2026: **linia pluginului (Trenuleț, acum „Easy 3Draw”) unită în `main`** („Yes, merge it”, la „Merge wip/trenulet
  (43 commits, with the plugin's sources) into main and push it to the public repo?”, după încheierea liniei pe 05.11: „Aici nu
  mai facem nimic, am terminat si vom face unirea cu main”): feliile 3.S, 3.Xa–3.Xe și 3.Ta–3.Tf (ADR 0126–0129, 0160–0167)
  intră în `main`, iar sursele pluginului (`extensii/trenulet/sursa/`, ~1,1 MB) și three.js r128 (`vendor/three.min.js`, MIT,
  cu licența) devin publice în repo. Ce a rămas din linie (salvarea în cont, senderul K1C, știfturile LEGO pe o formă liberă,
  semnul din bară) devine felii noi, pornite din `main`.
- 05.11.2026: **conectarea prin WiFi: răspunsurile la ADR 0136** („1. c”, „2. a”, „3. b”, „4. trebuie sa pot alege la care
  retea sa ma conectez”): în felia 3.6f intră și căutarea în toată rețeaua, doar la clic; parola rețelei atelierului se scrie
  în aplicație, merge doar spre pod și nu se ține nicăieri (regula din ghidul podului s-a schimbat odată cu ea); numele
  mașinii în rețea rămâne `esp3d`; în locul butonului „Conectează la COSTEL”, lista conexiunilor ținute, fiecare cu rețeaua
  ei (prin rețeaua atelierului sau direct, prin rețeaua podului), din care omul alege, fără conectare singură.
- 05.11.2026: **conectarea prin WiFi, mult mai ușoară, și roadmap-ul la zi** („da, continua, da, vreau sa te asiguri ca avem
  roadmap actualizat”, apoi „si defapt, vreau sa imbunatatim la senderul wifi, vreau sa fie mult mai usor sa conectezi o masina
  prin wifi”): felia următoare e 3.6f, cu ADR 0136 propus (cercetarea, schița, patru întrebări); codul vine după răspunsuri.
  Roadmap-ul: feliile și stările lor se potrivesc cu istoria; coada owner-ului are acum și decizia liniei plugin-ului (gata pe
  `wip/trenulet`, neunită, deci nevăzută în roadmap) și ștergerea celor 14 ramuri vechi de pe `origin`.
- 05.11.2026: **worktree-ul `vectori` scos** după unirea lui 10.2↑ („Yes, clean up”): ramura locală ștearsă, sesiunea etapei
  10 arhivată; rămâne doar worktree-ul `trenulet`. Pe origin rămân ramurile vechi (ștergerea lor e la owner).
- 04.11.2026: **meniul pe telefon, varianta B** (13.A↑c, ADR 0132 §10). La verificarea cerută („vreau sa verifici progresul
  actual al aplicatiei si sa te asiguri ca totul a fost facut bine”), rularea de noapte era roșie de două nopți; la reparația
  propusă, „vreau sa vad un exemplu mai concret inainte sa aprob”, apoi, după comparația cu capturi din aplicație (acum,
  varianta A cu numele filelor tăiate, varianta B cu iconițele), „Yes, B”: fila deschisă cu numele, celelalte doar cu
  iconița, iar indicatorul pe rândul lor.
- 04.11.2026: **curățenia worktree-urilor** („vreau sa verifici ce worktrees pot fi unite si sterse/arhivate”, apoi „Da”):
  linia textului (7.5↑–7.8↑) și 10.1↑ unite în main; worktree-urile `text` și `sugestii` scoase, cu ramurile lor; ramurile
  depășite (feliile lor s-au terminat în main prin alte commit-uri) șterse după o copie în `Apps\cncvs2-arhiva\` (bundle-uri
  în Drive, în afara repo-ului, cu `CITESTE.md`), unde stă și copia privată a lui `wip/trenulet`. Rămân worktree-urile
  `trenulet` (linia activă) și `vectori` (10.2↑ așteaptă formularul owner-ului).
- 03.11.2026: **imprimanta 3D a owner-ului e o Creality K1C, folosită din cvs2 prin WiFi** („Am o imprimanta 3d pe care vreau
  sa o folosim din cvs2 prin wifi. Las imaginea asta pentru mai tarziu.”), cu o captură din aplicația Creality: imprimanta
  „K1C-8578”, în timpul unei imprimări. E răspunsul la întrebarea 4 din ADR 0119: firmware-ul Creality, pe Klipper. Ce expune
  în rețea (Moonraker sau doar protocolul aplicației Creality) se cercetează la pornirea feliei; „mai târziu”, deci nicio felie
  acum. Captura stă doar local, în `docs/faza0/imprimanta-3d/` (ignorat de git).
- 02.11.2026: **Trenuleț în cvs2: extensiile se instalează, rulează izolate și folosesc senderul prin `HostApi`** (sesiunea
  dedicată, worktree-ul `wip/trenulet`; întrebările din handoff-urile din `Apps/Trenulet/cvs2/`):
  - „nu vreau sa fie prezent in softul vanilla, vreau sa fie instalat din link. sau dintr-un zip. pentru asta avem nevoie de
    un sistem de plugin-uri. interfata lui cvs2 va ramane tot timpul cea vanilla si pentru utilizarea plugin-ului, trebuie
    accesat plugin-ul printr-un buton discret sau dintr-un meniu de plugin-uri pus aici” (lângă marcă): planificatorul nu
    intră în aplicație. Codul lui stă în repo (`extensii/trenulet/`), dar se construiește separat, ca un `.zip`, în afara
    pachetului și a plafonului de 500 kB. Meniul Extensii stă mereu lângă marcă, discret, iar spațiul unei extensii ia locul
    pânzei (schița, „la fel”);
  - „cum recomanzi tu”: instalarea de la orice adresă HTTPS a unui `.zip`, descărcată direct (`connect-src https:`), plus
    linkul `<adresa cvs2>#instaleaza=<adresa pachetului>`;
  - „eu vreau ca softul plug-inului sa poata folosi senderul din cvs2”, apoi „Da, ca recomandat”: extensia rulează într-un
    cadru izolat (iframe cu sandbox, fără originea aplicației: nu vede proiectele, contul sau portul) și vorbește cu cvs2
    doar prin `HostApi`. CSP-ul primește `blob:` și amprenta scriptului cadrului în `script-src`; cadrul are un CSP propriu,
    fără rețea. Senderul prin `HostApi`: citește starea, încarcă programe (verificările lui „Fișier…”), pornește și reia doar
    după confirmarea omului într-o fereastră a lui cvs2, pune pauză și oprește direct; conectarea, jog-ul, zero-ul,
    palparea, deblocarea, comenzile manuale și setările controlerului rămân în panoul mașinii;
  - la restul, recomandările (fără obiecție): întâi primirea (3.S, ADR 0126), apoi gazda extensiilor (3.Xa) și senderul în
    `HostApi` (3.Xb); dialogul primirii modal, la sosire; pe live după o placă trimisă așa pe test; panoul mașinii se
    deschide singur după „Primește”; lucrarea primită stă doar în memorie; ieșirea CNC a planificatorului prin planșe cvs2;
    contractele atelierelor luate din cvs2; Manifold (cu `'wasm-unsafe-eval'`, cerut atunci); pagina de pe claude.ai
    rămâne, construită din repo. Repo-ul e public: sursele planificatorului se reconfirmă înaintea primului push care le aduce.
- 02.11.2026: **gruparea, răspunsurile owner-ului** la cele patru întrebări din raportul feliei 6.T↑ (ADR 0130):
  1. „1 e ok.”: grupurile în grupuri rămân permise (un nivel pe grupare, Degrupează desface doar acel nivel);
  2. „2, in principiu vreau flexibilitate si optiuni, dar cu quality of life ridicat. inteleg ca nu totul trebuie implementat
     acum, pentru ca nu indeplinim toate toate situatiile.”: piesa cu mai multe instanțe rămâne refuzată acum; când nivelul
     doi devine vizibil (etapa 11), gruparea ei vine cu opțiuni, fără pași în plus în cazul obișnuit. Principiul se aplică și
     altor alegeri de felul ăsta;
  3. „3, ok”: alinierea unei selecții ca bloc, fără grupare, și avertismentul la contururile care se ating, într-o felie
     următoare, după unirea grupării;
  4. „4, v-carve oricum nu s-a aplica intre litere si doar in interiorul unei singure litere”: V-carve-urile cu aceleași
     valori din forme diferite se grupează (o singură regiune par-impar, suprafața săpată în marginile V-carve-ului, probată
     pe oracolul simulării); refuzul rămâne doar când regiunile lor se ating sau se suprapun.
- 02.11.2026: **meniul global și fereastra Mașina pe tot ecranul** (ADR 0132, felia 13.A↑, în worktree-ul `sender-ecran`).
  Cererea: „vreau inca un worktree care sa faca panoul sender-ului mai mare, el trebuie sa fie fullscreen, sub meniu. Atentie,
  meniul global, el va fi diferit de cel cu uneltele de desen. ca la cvs1 acest meniu va aparea doar in fereastra de
  desing/desen/project”; la schița cu nouă întrebări, „Da, cu recomandările”:
  - un rând sus, în toate ferestrele: marca, filele ferestrelor (o listă în aranjament, ca o extensie, de exemplu gazda din
    Trenuleț, să-și adauge fila), indicatorul lucrării, căutarea, limba, tema și contul; fără meniuri Fișier / Editare acum
    (vin cu șablonul clasic, decizia din 13.10);
  - ferestrele se numesc „Proiectare” și „Mașina” (en: Design, Machine), ca în CVS1; aplicația se redeschide în fereastra în
    care a rămas;
  - bara de desen, cu extensia ei, rămâne neschimbată, doar în Proiectare; importul și exportul rămân în ea; panoul Mașina iese
    din docul din dreapta; în plus, „Deschide în Mașina” în fereastra exportului (încarcă, nu pornește);
  - jobul continuă cât desenezi; indicatorul (verde rulează, portocaliu pauză sau oprit la M6, roșu alarmă) se vede de oriunde,
    cu Pauză / Reia alături; un clic pe el deschide Mașina; Oprește rămâne doar în fereastră; procentul, în titlul filei;
  - cu o lucrare pornită: confirmarea browserului la închiderea paginii și „Reîncarcă după lucrare”;
  - Escape închide doar ce e deschis; nu schimbă fereastra și nu atinge mașina;
  - Mașina pe trei coloane de la 80 rem, două până la 48 rem, una pe telefon, în ordinea urgenței;
  - mai târziu, în etapa 13: previzualizarea traseului cu freza în timp real și override-urile, în coloana lucrării.
- 02.11.2026: **fonturile cu o singură linie: cititorul pentru fonturile „stick” ale omului și Relief SingleLine inclus**
  („Da, 1 + 2 cu Relief”, la recomandarea din sesiunea etapei 7: „1. cititorul pentru fonturile tale stick (TTF / OTF
  dus-întors și fonturile SVG), fără descărcări; 2. un font liber inclus, descărcat o singură dată, cu licența lângă el”).
  Relief SingleLine CAD (OFL 1.1) e descărcat din `isdat-type/Relief-SingleLine` și inclus; fonturile SVG vin în 7.6↑b.
  Tot atunci, **ADR-urile 0140–0142 sunt ale liniei textului** („0140–0142”, la „ce numere folosesc?”; 0124–0132 erau deja
  împărțite între linii): 0140 fonturile cu o singură linie (ADR 0140, felia 7.6↑), 0141 textul vertical, 0142 caseta.
- 02.11.2026: **plafonul total 500 kB** („Da, 500 kB”, la „Ridic plafonul total al pachetului la 500 kB?”), după propunerea
  a două worktree-uri paralele lângă etapa 4: restul textului (etapa 7) și verificarea și repararea vectorilor (etapa 10). La
  441,2 / 450 kB, cele trei linii nu încăpeau în 8,8 kB. ADR 0122, felia 3.R; pornirea rămâne 110 kB. Worktree-urile pornesc
  doar dintr-un mesaj scris în aplicația desktop (sub Remote Control, pornirea e refuzată); dacă pornesc, primesc ADR-urile
  0123 și 0124, iar linia principală continuă de la 0125. Apoi „vreau sa deschidem worktrees pentru urmatoarele etape” și
  „porneste worktrees”: etapa 7 (textul) a pornit în `C:\Users\besli\cncvs2-lucru\text` (`wip/7.5-text`, portul e2e 4174);
  etapa 10 (verificarea vectorilor, 4175, ADR 0124) și Trenuleț (4176, ADR 0126–0129) așteaptă un mesaj din desktop.
- 02.11.2026: **restul raportărilor, notat pentru mai târziu; roadmap-ul, reluat de unde a rămas** („noteaza-le pentru mai
  tarziu, acum vreau sa luam roadmap-ul de unde a ramas”, la întrebarea despre 15.B↑b, după felia 15.B↑a):
  - **așteaptă:** 15.B↑b (proiectul atașat la raportare, în Storage, cel mult 10 MB, cu bifa; jobul zilnic care șterge
    tichetele rezolvate după `zilePastrareTichete`, cu atașamentele și marcajul de rulare; fraza păstrării în nota de
    confidențialitate), apoi 14.D↑ (fila Utilizatori completă, exportul și ștergerea datelor, registrul probei), în ordinea
    din ADR 0116 §F. Testul raportărilor pe instanța de test rămâne și el pentru atunci;
  - **roadmap-ul:** etapa 3 mai are doar felii cu mașina sau cu o placă tăiată (3.5b, 3.6e, 3.7b, 3.9), deci lucrul continuă
    cu etapa 4, „următoarea” din roadmap, pe punctele ei rămase, în ordinea din `PLAN.md` §5.3: 1 (migrările pure, cu corpus
    de aur), 6 (contractele NcStudio, RichAuto, Syntec, Mach3 / Mach4 și pachetul de atelier), 9 (fișa plăcii 4 și placa de
    regresie). Punctul 8 (măsurarea pe un laptop de atelier) cere laptopul owner-ului.
- 02.11.2026: **meniul contului** (ADR 0120, felia 14.C↑c). La captura ferestrei contului rămase pe „Opening the account…”,
  owner-ul a cerut „ar trebui sa fie un meniu mai conventional pentru account area.” și „si trebuie sa pui acolo si manualul si
  sugestiile”; la schiță, „Da, fă-l”. Butonul Cont deschide un meniu (contul, manualul, sugestia, ieșirea), cu capul din contul
  ținut, fără server; „?” și Sugestie au ieșit din extensia barei, iar F1 a rămas.
- 01.11.2026: **senderul prin WiFi, imediat după felia 14.C↑b, și imprimantele 3D mai târziu** („O sa vreau imediat dupa
  felia asta sa facem senderul sa se poata conecta pri wifi la masina. Si am de gand sa folosim asta si pentru imprimante
  3D”).
  - Felia vine înaintea raportărilor (15.B↑), cu un ADR nou.
  - Constrângerile cunoscute: din browser se ajunge la mașină doar prin WebSocket (FluidNC, grblHAL pe ESP32, ESP3D), nu
    prin Telnet. Aplicația e pe HTTPS, iar un `ws://` din rețeaua locală e conținut mixt, blocat de browser: calea (accesul
    la rețeaua locală din Chrome, un ajutor local sau altceva) o cercetează felia.
  - Transportul se desparte de fluxul senderului, ca imprimantele 3D (Marlin pe serial, Klipper sau OctoPrint prin API web)
    să intre pe același drum.
  - Controlerul mașinii owner-ului e o întrebare pentru pornirea feliei.
  - **Felia 3.6d gata pe 01.11**, cu implicitele („Da”: programele pe flux, tableta într-o felie separată) și cu schema `ws:`
    în CSP („si da, la ultima intrebare”). **Controlerul: „Pod ESP3D”** (01.11): ESP3D 3.0.2 pe un ESP32, legat la GRBL
    1.1h-ul de azi (nu 3.1: alt socket de date). Imaginea o compilează workflow-ul `pod-esp3d` (pornit de mână, 3.Q), iar
    pașii owner-ului sunt în `docs/masina/pod-esp3d.md`, cu decizia în ADR 0119 („Podul ESP3D”). Rămân imprimantele.
  - **ADR 0119, propus pe 01.11** („Da, WiFi”), cu cercetarea (Chrome și Edge 147 scutesc de blocare un `ws://` spre un IP privat sau un nume `.local`, după permisiunea rețelei locale), feliile 3.6d (fără mașină) și 3.6e (pe mașină) și patru întrebări: controlerul cu WiFi, programele lungi, tableta, imprimantele.
- 01.11.2026: **conturile clienților** (răspunsurile la ADR 0116: „1,b. 2, conturile din editia intai sunt ale noastre, nu
  aveam clienti, deci doar al meu este relevant. 3, b sa fie default, dar, vreau sa pot seta asta din admin. 4, a. 5, a. 6,
  configurabil din admin. 7, a.”): înregistrarea liberă (proba de 14 zile, fără card; atelierele probei închise primesc
  planul gratuit din admin); conturile ediției întâi sunt ale echipei (contează doar al owner-ului); 7 zile offline,
  setabile din admin; proiectul la o raportare doar cu bifa; răspunsul în aplicație; păstrarea tichetelor rezolvate,
  setabilă din admin; ordinea: conturile, raportările, fila Utilizatori completă. Rămân la owner operatorul datelor și
  adresa de contact pentru nota de confidențialitate: fără ele, aplicația nu se arată nimănui din afara echipei.
- 29.10.2026: **plafonul total 450 kB** („1”, la alegerea dintre plafonul nou, cavalier mutat doar în worker și amânare):
  workerul CAM (felia 4.A↑, ADR 0109) are copia lui de cavalier și de geometrie, pe care firul principal le ține pentru desen
  și import; totalul ar fi trecut de 400 kB (410,8 măsurat). Plafonul trece de la 400 la 450 kB, cu ADR nou, iar felia merge
  cum e scrisă; pornirea rămâne 110 kB.
- 28.10.2026: **conturile, întâi ale personalului, și sugestiile** („Vreau sa cream si sistemul de account pentru useri, inclusiv
  admini, scopul acum imediat este pentru admini, si, sa avem un sistem de feedback unde ei pot nota sugestii, iar eu sa pot decide
  ce sa implementam”): acum, pentru personal (conturile din `/admin` există, ADR 0040, 0049): sugestiile scrise de personal și
  decizia owner-ului pe fiecare; conturile clienților vin cu partea comercială (nivelurile, proba de 14 zile, Stripe). Planul și
  întrebările grupate, în raportul feliei 6.R↑.
- 28.10.2026: **notițele owner-ului, notate pentru după degrupare** („Notite:”, cu poza panoului ornamental din DXF):
  1. „Sistem de history pentru modificari, unde, daca vrem sa revenim la o stare, dar, vrem sa pastram unele modificari care sa
     se pastreze, ce dificultati ar implica?”: întrebare; răspunsul (dependențele, reaplicarea pe altă bază, conflictele,
     validarea, istoricul ca arbore, interfața, memoria) e în raportul feliei 6.R↑. Peste jurnal (ADR 0016), cu un ADR nou.
  2. „Buton de centrare un plansa, nu doar centrare orizontala si apoi verticala.”: „Centrează pe foaie” într-un clic, pe
     ambele axe; cu mai multe forme alese, ca un bloc (azi, alinierea mută fiecare formă).
  3. „Avem situatia unde degrupam niste vectori importati si duplicam si dupa aliniem. Ei se suprapun […] Ar trebui ca
     alinierea sa detecteze situatii de genul asta si sa creeze grupari automat si sa functioneze in paralel si cu sistemul de
     history unde poti pune exceptii la unele modificari cand dai restore.”: alinierea mai multor forme le suprapune;
     recomandarea asistentului: gruparea (Ctrl+G), alinierea selecției ca bloc la alegere, un avertisment imediat când
     contururile ajung să se atingă (exportul le refuză oricum, ADR 0026 §2); gruparea ghicită din suprapuneri, doar ca
     propunere vizibilă. Ordinea și forma le alege owner-ul.
- 28.10.2026: **degruparea vectorilor, cât mai devreme** („Si vreau cat mai devreme sa avem functie de ungroup vectors. Pe click
  dreapta, dar, si in meniu, langa booleans”): o piesă cu mai multe forme (un import SVG / DXF, o formă cu găuri) se desface în
  piese separate, din clic dreapta pe pânză și din butonul de lângă boolean. Vine imediat după reparația scalării (9.3↑b),
  înaintea reluării importului PDF (9.4↑). „Unirea și separarea vectorilor” fusese amânată pe 20.10 („As face ceva mai mic”).
- 28.10.2026: **importul PDF și AI acum** („4.”, din lista: calculul CAM în workere, animația 3D, găurile pe puncte, textul,
  importul PDF / AI, reordonarea de mână) și **butoanele de import și export, într-un spațiu al lor** („vreau ca toate
  butoanele care tin de import si export sa fie comasate intr-un spatiu dedicat si unificat. Ele isi au locul impreuna.”):
  importul (SVG, DXF, PDF, AI), „Exportă G-code” și „Exportă vectori” (până acum în extensia barei) stau împreună, separat
  de uneltele de desen; vin cu felia 9.4↑.
- 28.10.2026: **rolurile de tăiere, alese înaintea exportului, cu traseul la zi** („o sa vreau sa setam rolurile de taiere
  inainte sa intru la export g code si sa sefaca update si la toolpath”): operațiile (exterior, interior, pe linie, buzunar…)
  se aleg și din panoul de proprietăți, nu doar din fereastra exportului, iar traseul de pe pânză se recalculează singur.
  Schimbă ADR 0038 (panoul editează poziția, rotirea și foaia; operațiile rămân în dialogul exportului; recalculul automat
  abia cu bazinul din etapa 4): întâi calculul CAM în workere (etapa 4, „Calcul pe mai multe fire”), apoi rolurile în panou
  și traseul la zi, cu un ADR nou. De făcut după 9.4↑.
- 28.10.2026: **coborârea directă între treceri, la alegere, notată pentru mai târziu** („In fisierele de test am vazut ca z
  se duce la -4 apoi iar la 5. Vreau ca asta sa fie optional. Userul poate ar vrea sa nu se mai ridice freza si sa coboare
  direct la -8mm. Noteaza pentru viitor.”, la programul A al plăcii 1: gaura D30, Z −4 → 5 → −8). Acum, fără rampă, freza
  urcă la Z sigur între treceri; cu rampa (ADR 0029, oprită implicit până la placa 1), bucla se taie continuu, coborând pe
  rampă. Cererea e a treia alegere pe operație: coborârea verticală direct la trecerea următoare, fără ridicare (cere o freză
  cu tăiș în capăt, ca Ø6 a plăcii 1). Momentul îl alege asistentul; cel mai devreme odată cu rampa pornită implicit, după
  placa 1 (aceeași legătură între treceri), cu ADR-ul ei.
- 27.10.2026: **exportul EPS rămâne așa deocamdată** („nu stiu daca sunt fericit cu acest export eps. deocamdata este ok,
  vectorii au fost exportati ca vectori. dar, o sa mai lucram la gruparea lor, dar asta mai tarziu, cand vom face sistemul de
  nesting probabil”): deschis în Illustrator, formele ies vectori, dar căile de aceeași culoare (același rol) ajung unite într-un
  singur Compound Path, câte unul pe rol, într-un grup. Gruparea (pe piesă / formă, eventual straturile) se reia odată cu
  nesting-ul (rândul din prag, v2), nu acum (ADR 0089, „Se redeschide dacă”).
- 25.10.2026: **testul pas cu pas devine, mai târziu, tutorialul utilizatorilor în aplicația live** („Ma gandesc sa folosim acest
  test/tutorial si pe viitor, in aplicatia live, exact ca un turorial. Ceva care sa ajute userii sa lucreze cu aplicatia. Asa ca,
  nu trebuie sa pierdem codul asta. Va fi repurposed”): codul ADR 0072 (panoul, pașii ca document, poza, raportul) rămâne și nu
  se șterge la nicio curățenie; refolosirea lui pe live are felia ei (pașii și în engleză, alt conținut, bugetul și precache-ul
  decise atunci). Tot atunci: testul se face pe adresa principală de test (publicată cu buzunarul, blocarea owner-ului și testul).
- 25.10.2026: **owner-ul e fix în /admin** („in admin, contul meu nu ar trebui sa poata fi removed. nu din admin. si nici rolul nu
  ar trebui sa poata fi schimbat”, ADR 0071): nu se scoate și nu-și schimbă rolul de acolo, oricine ar cere-o; rolul `owner` se dă
  doar din consolă (alegerea asistentului, ca un owner dat din `/admin` să nu rămână fără cale de întoarcere).
- 25.10.2026: **testul owner-ului devine un tutorial în aplicație, cu snapshot-ul planșei** („vreau ca testarea asta sa fie ca
  un tutorial direct in app. vreau si un buton cu care sa pot face snapshot la plansa. aceasta imagine se ataseaza automat la
  raportul pe care ti-l voi da la final. deci nu ar trebui sa fie incarcata in server. dar, termina ce task ai inceput acum”):
  după buzunar; pozele rămân în browser și intră în raportul final, descărcat, nimic pe server. Tot atunci, notat: **fiecare
  unealtă își arată tasta de scurtătură** în colțul dreapta-jos al butonului, lângă iconiță, fără s-o încurce. Și, **după test,
  cronologia roadmap-ului** („dupa test, sa actualizezi si zona asta din roadmap”, captura „Timeline, by week” din `/admin`):
  etapele 4, 5, 6 și 14 își arată feliile aduse înainte (acum stau doar în fișa etapei 3).
- 25.10.2026: **booleanul intră în uneltele de desen, înaintea testului owner-ului** („Da”, la întrebare): întâi copierea de-a
  lungul unei curbe (ADR 0066), apoi booleanul (unire, scădere, intersecție), apoi un **test pas cu pas pe care owner-ul îl urmează**
  pe instanța de test și spune ce merge și ce nu (cererea lui din aceeași zi: „dupa ce terminam cu uneltele de desen”).
- 16.10.2026: **traseul pe pânză și panoul de proprietăți (ADR 0038, felia 2.8)**: „ok” la implicitul recomandat. Traseul
  ultimului program, pe WebGL2, **la cerere** („Arată traseul”, tasta T; stins cu cip când documentul se schimbă; recalculul
  automat abia cu bazinul din etapa 4); stratul **deasupra** vectorilor, foaia rămâne în worker până la etapa 4; panoul
  editează **poziția, rotirea și foaia**, operațiile rămân în dialogul exportului.
- 05.10.2026: repo-ul stă în `C:\Users\besli\Desktop\MyWork\Apps\cncvs2`. A fost mutat din `C:\dev\cncvs2` la
  cererea owner-ului, ca să lucrăm din `Apps`. Git local, ramura `main`.
- 06.10.2026: remote-ul e **`AndreiBesliu/cvs2`, public**, ales de owner. Se aplică două reguli:
  - `docs/faza0/` nu intră niciodată în repo; a fost scos și din istorie înainte de primul push;
  - înainte de orice push se verifică să nu plece nimic care descrie găuri ale aplicației vechi încă live, și
    niciun secret.
- 06.10.2026: **portarea din codul vechi se evaluează abia după interviu și după planul aprobat**, față de
  arhitectura nouă, nu înainte. Evaluarea se scrie în `docs/PORTARE.md`, iar owner-ul decide pe ea. Fiecare
  candidat (lista de pornire e `LECTII.md` §3.2) primește un verdict:
  - **portat aproape neschimbat;**
  - **adaptat la interfețele noi;**
  - **rescris, cu vechiul ca referință și ca martor;**
  - **lăsat.**

  Verdictul se sprijină pe patru lucruri:
  1. ce dovadă de calitate are în vechi (oracol, valori pe hârtie sau doar structură);
  2. cât se potrivește cu modelul de date, IR-ul și straturile noi;
  3. cât costă adaptarea față de rescriere;
  4. riscurile, inclusiv licențele (de exemplu `marchingsquares` e AGPL-3.0, cu excepție condiționată).

  Regula: nimic portat nu intră fără probele noi ale proiectului (oracol, martor). Ce trece în codul nou e
  re-probat acolo, nu crezut pe cuvânt.

- 13.10.2026: **săgețile de sens doar unde contează** („Sagetile de directie ar trebui sa apara totusi doar cand sunt
  relevante. In principiu cand se selecteaza partea pe care se face frezarea. Cand se face pe.linie este irelevant”):
  săgeata apare doar pe o cale deschisă tăiată pe o parte (stânga / dreapta), nu pe linie (ADR 0037 §12).
- 13.10.2026: **interfața: B e șablonul modern** („ai dreptate, B arata cel mai bine”); se integrează în 2.8a (cu arborele
  proiectului din A și coordonatele în bara de jos, la recomandare). **Mai târziu: un al doilea șablon, clasic** (aproape
  de ArtCAM ca organizare, fără interfață copiată, sau de CNCVS 1), **și interfața personalizabilă** (utilizatorul așază
  uneltele și salvează aranjamentul). „Nu lasa asta sa incurce planul […] decizi tu cand este cel mai bine”: momentul îl
  alege asistentul; 2.8a pregătește doar terenul (bara și panourile din date, după id-urile din registrul de acțiuni).
- 13.10.2026: **contururile deschise (ADR 0037, felia 2.3c)**: „ok” la cele cinci recomandări, cu o schimbare („dar,
  taietura care desparte foaia ar trebui pusa intentionat de utilizator, nu automat”). Stânga / dreapta = partea frezei,
  în sensul desenului; liniile importate primesc o gravură de min(1 mm, grosimea / 2); formele umplute fără Z se închid
  la import, ca în browser; o tăietură pe linie prin foaie într-o piesă dă avertisment; **despărțirea foii o marchează
  utilizatorul** (`despartire: true`, tăiată la urmă), aplicația n-o ghicește; una nemarcată, prin foaie, care atinge
  marginea foii e refuzată la export („ok” la recomandare, 13.10). Tot atunci: 2.3c-3 acum, fără recenzie; recenzia și
  2.3c-4–6 după resetarea săptămânală (17.10), din cauza bugetului comun cu celelalte proiecte.
- 13.10.2026: **carcasa interfeței vine mai devreme** („da, pornește prototipurile”, la recomandarea dată la întrebarea
  owner-ului dacă UI-ul se poate face înainte de etapa 3 fără să mute planul): trei prototipuri independente ale carcasei
  (aranjamentul, tema, componentele), fiecare aplicația reală pe un canal de test, din care owner-ul alege; varianta aleasă
  intră ca felia 2.8a, înaintea panoului de proprietăți (2.8). Uneltele de desen rămân în etapa 6, interfața pentru
  începători în 27–33.
- 10.10.2026: **rampa rămâne oprită implicit** pe formele noi până la placa 1 („Ok” la recomandarea din raportul feliei
  2.5b); pornirea ei din fabrică (ca în ediția întâi) se reia după placă.
- 10.10.2026: **desenul rămâne în etapa 6** („Planul neschimbat”, din trei variante: reordonarea etapei 2 cu panoul de
  proprietăți și importul SVG întâi; un desen minim adus acum; planul neschimbat). Feliile etapei 2 merg în ordinea din
  fișă: 2.5 intrările, 2.6 dog-bone, 2.7 importul SVG, 2.8 panoul de proprietăți.
- 09.10.2026: **sensul de tăiere: urcare implicit, pe fiecare operație** („ok” la recomandare), iar **placa 1 se
  regenerează** cu el (cu M3, urcare = materialul păstrat în dreapta: gaura rămâne în G3, insula trece în G2; cotele
  rămân). Contractul: ADR 0027 (documentul v4).
- 08.10.2026: **planșele: D** („D, ok la toate”), cu cele trei alegeri din prototip. Contractul documentului v2 e în ADR
  0024; un câmp nou cu sens intră doar cu schemă nouă și migrare.
- 07.10.2026: **`PLAN.md` aprobat** (fără A / D, de ales înainte de etapa 1).
  - **Proba închisă** după etapa 14: 1–2 ateliere prietene, doar 2D, conturi invitate, fără plată. Lansarea publică
    rămâne la v1 complet.
  - **Importul:** DGK / PIC scoase din prag; DWG doar mesaj în v1; EPS și AI ≤ 8 prin cititor propriu, limitat; WMF
    propriu. **Exportul AI: nu.**
  - **Fără placă:** găurirea multiplă se acceptă pe simulare și pe octeții postului.
  - **Laserul** owner-ului e Ruida (CO2), deci rândul de laser din v1 e un export vectorial pentru LightBurn / RDWorks,
    fără cod Ruida propriu. G-code-ul de laser GRBL trece în v1.x.

## Deciziile interviului (06.10.2026), pe scurt

Detaliile sunt în `BRIEF.md`; dacă ceva de aici o contrazice, `BRIEF.md` câștigă.

- **Produsul**
  - Pentru **ateliere de producție**.
  - **v1 = tot pragul marcat v1**: 64 de rânduri după triaj (65 din 07.10), plus 8 funcții.
  - Se lansează abia la **v1 complet**, fără beta.
- **Ritmul**
  - Asistentul alege feliile din planul aprobat, iar owner-ul aprobă la sfârșitul fiecărei **etape de ~1
    săptămână**.
  - Fiecare etapă se încheie cu o **placă de probă** tăiată de owner.
  - Pe live se publică la sfârșitul etapei, cu confirmarea owner-ului.
- **Platforma și limbile:** **PWA web**, care pornește offline; en + ro.
- **Comercial**
  - Mai multe niveluri, toate cu abonament. Ce conține fiecare se decide înainte de codul de facturare.
  - Probă de 14 zile fără card.
  - Exportul se blochează prin convenție în client; cloud-ul și AI-ul se blochează pe server.
  - Stripe: aceleași produse ca în ediția întâi. Contul live e blocat pe CAEN.
- **Infrastructura**
  - Aceleași proiecte Firebase (`cncvectorstudio` / `cncvectorstudio-test`), cu codul vechi șters la primul
    deploy nou. Înainte de deploy se face un export Firestore.
  - Domeniul și numele rămân: `cncvectorstudio.com`, CNC Vector Studio.
- **Mașinile**
  - Familia GRBL, cu sender, plus posturi probate pentru NcStudio, Richauto/Syntec și Mach3.
  - Axa A separată; axa a 4-a e în v1.x.
- **Simularea:** un nucleu folosit de ecran și de teste, plus un oracol separat.
- **Planșele:** prototip cu variantele A și D în Faza 2; owner-ul a ales **D** pe 08.10 (ADR 0024).
- **Adăugate pe 07.10** (`BRIEF.md` §16):
  - **adminul intră în v1**, „ca și acum”; momentul îl alege asistentul în planul pe etape;
  - **desenul lucrează și exportă vectori reali**: cercul rămâne cerc prin orice operație, iar exportul scrie
    entități reale la scară exactă, probate cu un cititor independent. Pragul are acum v1 = 65 de rânduri.
