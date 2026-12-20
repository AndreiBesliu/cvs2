# Cotele (10.4↑, ADR 0330–0339)

_cncvs2, cotele pe desen, felia 10.4↑ adusă din etapa 10 („Repararea, conversia, cotele, transformarea traseelor”):
ramura `wip/10.4-cote` (din `main`, 24.11), ADR-urile 0330–0339, canalul `cote`; PORNITĂ pe 24.11, la cuvântul
owner-ului; întâi ADR 0330 propus, cu schița și întrebările, apoi codul_

Pornită pe 24.11.2026, la „ce urmeaza in roadmap si nu a fost atins deloc si putem incepe” și „ok, scrie brief-ul pentru
relief si pentru cote” ale owner-ului (în sesiunea principală). E o linie mică, doar în editor și în exportul 2D, care
poate merge în paralel cu orice.

## Rândul din prag

`ACOPERIRE-ARTCAM-DESKPROTO.md`, secțiunea A: „Cote (nici ArtCAM nu le are: doar rigle și măsurare)”, peste prag, v1
(decis pe 06.10), „de făcut”. Etapa 10 o închide împreună cu verificarea vectorilor (făcută), tăierea și conversia (în
lucru) și transformarea traseelor (nepornită, altă felie). În glosarul planului (`PLAN.md` §2, termenul 3), **cota e
un element al documentului**, ca un contur sau un text; ADR 0330 propune altfel (cota stă pe foaie, nu în piesă).

## Ce există și se refolosește

- Riglele și linia de cotă a formelor care ies din foaie (`src/canvas/gradatii.ts`: `pozitiaRiglelor`, `cotePeste`; ADR
  0060), ghidajele și lipirea (`src/geom/lipire.ts`, ADR 0050, 0055), mânerele și ancora (ADR 0052, 0240).
- Textul (`src/text/`, cu Relief SingleLine inclus, ADR 0140) pentru cifrele cotei.
- Exportul 2D cu vectori reali (`src/io/dxfExport.ts`, `svgExport.ts`, `pdfExport.ts`, `epsExport.ts`; ADR 0088, 0089),
  cu oracolul lui independent în Python (`test/oracles-py/export2d.py`, ezdxf): o cotă exportată se probează acolo, cu
  valoarea pe hârtie.
- Raportul foilor și lista de tăiere (`src/model/raportFoi.ts`, ADR 0210 §6), unde stau deja mărimile pieselor.

## Prima livrare

**ADR 0330, propus**, cu schița (o pagină publicată, cu machetele) și întrebările pentru owner, cu recomandarea în
față. Fără cod de produs până la răspunsuri. De hotărât acolo, între altele:

- ce feluri de cote intră în v1 (liniară orizontală / verticală / aliniată, raza și diametrul, unghiul, lanțul);
- dacă o cotă rămâne legată de formă (se mută și își schimbă cifra cu ea) sau e doar un desen;
- ce e măsurarea rapidă (fără să lase nimic pe desen) față de cota păstrată;
- cum se vede (săgețile, cifrele, zecimalele, mm / inch), unde stă unealta și ce tastă are;
- ce face exportul: entitatea DIMENSION în DXF sau linii și text, stratul lor, SVG / PDF / EPS;
- dacă o cotă se poate și grava (implicit nu: cotele nu ajung niciodată în program);
- unde stă în document și dacă cere schemă nouă.

## De ținut minte

- **Schema documentului:** e v27. Dacă cota cere un câmp sau un fel nou de element, numărul îl dă sesiunea principală
  (rezervat: v28 pentru cote, v29 pentru relief; spune înainte să-l iei). Un câmp nou urmează drumul din `CLAUDE.md`
  (oracolul documentului, corpusul de aur, probele versiunii curente).
- **Cotele nu se taie:** CAM-ul, traseul, simularea și verificarea vectorilor nu le văd decât dacă ADR-ul hotărăște
  altfel; proba e pe G-code-ul exportat, octet cu octet, cu și fără cote.
- **Interfața:** un buton, o acțiune sau o etichetă nouă cere capitolul ei în manual, în ambele limbi; o tastă nouă,
  rândul ei în capitolul scurtăturilor; un control cu nume, `node scripts/catalog-controale.ts --scrie`; bara de sus se
  probează la 1280 px și cu fontul lat, în ambele limbi.
- **Mărimea:** din 25.11, plafoanele 125 kB (pornirea) și 1 000 kB (totalul), ADR 0146; cu c-1, pornirea 111,2 (cu ușa și
  cu Atelierul 116,5), totalul 888,1 (cu relieful 18.1↑b). Unealta vine în bucata editării, la cerere;
  în raportul fiecărei felii, cât adaugă în pornire și în total.
- **Liniile vecine:** exportul (`wip/28.8-export`) și frezele (`wip/16.A-freze`) lucrează în fereastra „Exportă G-code”;
  cotele n-ar trebui să o atingă. „Exportă vectori” e liber.

## Starea

- **09.12.2026: linia repornește în sesiunea ei**, la cererea owner-ului („la cote chiar vreau sa dezvoltam mai departe
  sistemul, vreau sa fie chiar mai util si mai user friendly”): ramura `wip/10.4-cote-o`, ADR-urile 0331–0339. Întâi
  auditul în aplicație, `docs/linii/audit-cote.md`, ADR 0331 propus și schița; reparațiile fără decizie, imediat.
- **29.11.2026: linia e lucrată de sesiunea principală** (sesiunea liniei e arhivată), la cererile owner-ului din 29.11
  (ADR 0330, „Cererile owner-ului din 29.11.2026”). Ramura feliei: `wip/10.4-cote-h`, din `main`.
  - **10.4↑h, gata:** cotele au pe pânză mărimea fixă pe ecran („Înălțimea pe ecran”, 12 px), de la pragul de zoom al
    aplicației (6 %) în sus; sub el se micșorează. În `Cote.tsx`, `stil` e stilul pânzei și `stilHartie` cel în mm.
  - **10.4↑i, gata** (`wip/10.4-cote-i`): ochiul cotelor stă pe rândul foii, pentru orice foaie cu cote.
  - **10.4↑j, gata** (`wip/10.4-cote-j`): previzualizarea vie la scalare și rotire, cu cotele; comutatorul în Setări › Pânza.
  - **10.4↑k, gata** (`wip/10.4-cote-k`): unghiurile în Măsoară (colțul de sub cursor, unghiul dintre două laturi).
  - **10.4↑l, gata** (`wip/10.4-cote-l`): pragul de zoom al cotelor, hotărât de owner din `/admin` (fila Setări,
    „Aplicația”), prin callable-ul `preferinte` (acțiunea `aplicatie`, documentul `setari/aplicatie`); editorul îl
    primește cu citirea setărilor din cont și îl ține în browser. **Serverul se publică înaintea site-ului.**
  - Rigla (mărimea foii la capăt) e felia 6.W↑, ADR 0060.

- **24.11:** linia pornită; ramura făcută din `main` (`41233474`), cu `main` adus (`e3a9e512`, A.7).
- **24.11, ADR 0330 propus**, fără cod de produs: unealta Cote (D), cu felurile în bara ei și „Măsoară” (M); lipirea pe
  puncte; cota legată de formă, dezlegată cinstit; pe foaie, fără schemă nouă (deci v28 poate rămâne liber, dacă owner-ul
  ia 1a); cifrele din trăsăturile lui Relief; nu se taie niciodată; exportul pe stratul COTE (DXF ca DIMENSION sau ca
  linii și cifre); patru felii (10.4↑a–d). Schița, cu machetele și cele șase întrebări (răspunsurile se salvează în
  pagină, `raspunsuri/owner`, scrise doar de owner): <https://claude.ai/artifact/BvsaqPKoKWsypCi1tphDvu>. **Urmează:**
  răspunsurile owner-ului, apoi 10.4↑a, cu proba G-code-ului (cu și fără cote) scrisă prima.

- **24.11, ADR 0330 acceptat** (owner-ul, în schiță, 12:52, apoi „am raspuns”): 1a–6a, cu nota „vreau cat mai multe
  optiuni si setari pe care un user le poate selecta si configura pentru sistemul de cote. dar nu le vreau in zona de
  design/proiectare. vreau o zona de settings generale si acolo sa se poata seta toate astea”. De aici: o fereastră nouă,
  „Setări” (meniul contului, paleta, Ctrl+,), secțiunea Cotele, cu toate setările (ADR 0330 §6); bara uneltei doar cu
  felurile și ⚙; panoul doar cu ce e al cotei; setările ale aplicației (browser), nu ale cotei. 10.4↑a s-a împărțit în
  a-1 (modelul și proba G-code-ului), a-2 (unealta), a-3 (Setări, panoul, lista, manualul). Schița, la zi (versiunea 2).

- **24.11, 10.4↑a-1 gata pe ramură** (`472e6107`): proba G-code-ului scrisă prima, modelul (`src/model/cote.ts`), judecata
  ușii la cerere, comanda jurnalului, regula de import; otrăvuri 30 / 30. Fără interfață: owner-ul n-are încă ce încerca.
  **Urmează:** 10.4↑a-2, unealta Cote pe pânză (lipirea pe puncte, felurile liniare, Măsoară, legarea și dezlegarea în
  același pas, alegerea și mânerele).
- **24.11, 10.4↑a-1 unită de sesiunea principală** în lotul 17 (`f25249cf`, la `47be5f42`); `main` (`fdce5f1b`) adus și în
  ramură (`2fb75c06`).
- **24.11, 10.4↑a-2 gata pe ramură** (codul la `ca5ab922`): lipirea pe puncte, desenul cotei liniare, setările citite, dezlegarea în
  același pas, cotele foilor copiate legate de instanțele noi, unealta Cote (D, M) pe pânză; butonul ei în extensia barei.
  **Urmează:** 10.4↑a-3 (fereastra Setări, panoul cotei, lista, „Arată cotele”), la cuvântul owner-ului.
- **24.11, 10.4↑a-3 gata pe ramură** (la „continua”; codul la `bb8c0a8f`): fereastra Setări, cu secțiunea Cotele (cifrele,
  liniile și capetele, comportamentul cu pânza, lipirea, măsurarea; cota de probă; deschiderile din meniul contului, paletă,
  Ctrl+, și ⚙). Panoul cotei, lista, „Arată cotele” și cotele foilor vecine trec în a-4 (numite întâi a-3a și a-3b:
  id-urile fișelor au doar cifre după cratimă).
  **Urmează:** 10.4↑a-4, la cuvântul owner-ului.
- **24.11, 10.4↑a-4 gata pe ramură** (la „continuă cu 10.4↑a-4”; codul la `cc55148f`): panoul cotei, rândul „Cote (N)” din
  listă cu ochiul, „Arată cotele”, cotele foilor vecine (estompate sau ascunse). Felia a încheiat 10.4↑a.
  **Urmează:** 10.4↑b (raza, diametrul, unghiul, inch în fracții), la cuvântul owner-ului.
- **24.11, 10.4↑a-4 cu `main` (lotul 24) adus** (`91dd065c`): ciocnirile doar în DEVLOG și în catalogul controalelor (scris din
  nou). E commit-ul de unit pentru a-4.
- **24.11, 10.4↑b gata pe ramură** (la „10.4↑b”): raza, diametrul, unghiul (și în Automată: cerc, arc, două laturi), cu
  setările lor (prefixele, unghiurile, linia razei) și inch în fracții. Proba mijlocului căii SVG a prins arcul unghiului
  oglindit față de coardă (sweep-flag, reparat). **Urmează:** 10.4↑c (exportul), la cuvântul owner-ului.

- **24.11, 10.4↑a-4 și 10.4↑b unite** de sesiunea principală în lotul 26 (`1eea83dd`, la `98575aff`).
- **25.11, 10.4↑c-1 gata pe ramură** (la „Pornește 10.4↑c”, transmis de sesiunea principală; `main` adus, cu plafoanele
  1 000 / 125 kB): cotele în „Exportă vectori” (bifa „Cu cotele”, stratul din Setări › Exportul, cifrele ca trăsături),
  în DXF, SVG, PDF și EPS, cu oracolul Python nou (`export2d_cote.py`). Felia c s-a împărțit: c-2 aduce DIMENSION și
  cifrele ca text.
- **25.11, 10.4↑c-1 unită în `main`** de sesiunea principală (`f2f6fc57`, din `d8e69780`; `main` `f8be3b4d` adus în
  ramură); pe test ajunge cu lotul următor. **Urmează:** 10.4↑c-2, la cuvântul owner-ului.
- **25.11, 10.4↑c-2 gata pe ramură** (la „ok, porneste 10.4↑c-2 si 16.A↑b-6” al owner-ului, prin sesiunea principală; `main`
  `2aaee0b4` adus): în DXF, cotele ca DIMENSION (implicit; blocul `*Dn` și stilul `CNCVS2`) sau ca linii și cifre; cifrele ca
  trăsături (implicit) sau ca text (MTEXT, `<text>`, Helvetica în PDF și EPS); setările în Setări › Cotele › Exportul. Cu felul
  de dinainte, fișierele c-1 sunt octet cu octet aceleași. Întrebarea 7 (textul cotei DIMENSION: al nostru, scris, sau lăsat
  de măsurat), la owner, cu recomandarea implementată. **Urmează:** 10.4↑d (lanțul, linia de bază, „Cotează selecția”, „Fă
  desen din cotă”, cotele în raportul foilor), la cuvântul owner-ului.
- **25.11, 10.4↑c-2 unită în `main`** de sesiunea principală (`66b6b335`, din `fd21591f`, în lot cu 16.A↑b-6; totalul +3,0 kB,
  896,5 / 1 000 în lot).
- **26.11, 10.4↑d pornită** (la „ok, porneste 10.4↑d si 18.1↑d” al owner-ului, prin sesiunea principală; `main` `a4d86d53`
  adus, documentul v29), împărțită în d-1, d-2, d-3. **d-1 gata pe ramură:** felurile Lanț și Linie de bază (seria pură în
  `src/model/serieCote.ts`, pasul bazei de două înălțimi de cifră), „Cotează selecția” din meniul de clic dreapta (pură în
  `src/model/coteSelectie.ts`; bara de sus și extensia ei n-au loc la 1280 px cu fontul lat). Întrebările 8 și 9, la owner,
  cu recomandările implementate. **Urmează:** d-2 („Fă desen din cotă”), apoi d-3 (cotele în raportul foilor).
- **26.11, d-2 gata pe ramură:** „Fă desen din cotă” în panoul cotei (desenul ca piesă nouă, fără operații, exact unde era
  cota; bifa „Șterge cota”, în același pas), acțiunea `foaie.desen-din-cota`; proba programului (cota și desenul fără rol nu
  se taie, desenul cu rol pe linie da). **Urmează:** d-3 (cotele în raportul foilor).
- **26.11, d-3 gata pe ramură:** bifa „Cu cotele (N)” în raportul foilor (doar când o foaie are cote), cu implicitul din
  Setări › Cotele › Raportul foilor (oprită); desenul foii cu cote, pe tot rândul, cu cifrele mărite cât să se citească
  (`src/io/raportCote.ts`, pur); oprită, desenul de dinainte, octet cu octet; raportul și CSV-ul neschimbate. Întrebarea 10
  (mărite sau la mărimea adevărată), la owner, cu recomandarea implementată. Rapidul pe d-2 a căzut la două probe ale
  registrului care numără acțiunile la cerere (reparat în `68979355`): **o acțiune nouă a registrului intră și în
  `actiuni.calcul.test.ts` și `actiuni.calcul.paritate.test.ts`**. **Cu d-3, felia 10.4↑d e încheiată;** din ADR 0330 rămân
  doar ce e „mai târziu” (toleranțele, lungimea unui arc sau contur, cota între foi, setările în cont).
- **26.11, d-1, d-2 și d-3 unite în `main`** de sesiunea principală (d-1 în `57888ad8`; d-2 și d-3 în `67dfb777`).
- **26.11, „mai târziu” pornit** (la „Zi-le ca pot continua cu ce urmeaza la fiecare” al owner-ului, prin sesiunea principală;
  `main` `d1ab8ba5` adus, documentul v30): e-1 (toleranțele), e-2 (lungimile), f (cota între foi), g (setările în cont, cu
  mărimea bucății contului spusă întâi sesiunii principale). **e-1 gata pe ramură:** toleranța ca câmp opțional al cotei
  (`toleranta: { sus, jos }`, fără schemă nouă), scrisă după cifră („100 ±0,1”, „100 +0,2 -0,1”) peste tot unde e cifra, cu
  rândul Toleranța în panoul cotei. Întrebările 11–14, la owner, cu recomandările (11a implementată). **Urmează:** e-2.
- **26.11, e-2 gata pe ramură:** felul `lungime` (latura sau conturul întreg), legat la mijlocul laturii, cu urma la dezlegare;
  eticheta cu săgeată, simbolul arcului desenat pe o latură curbă, „L ” pe contur; din meniul de clic dreapta („Cotează lungimea
  laturii”, „Cotează lungimea conturului”), fiindcă bara de sus nu mai are loc; în DXF, ca linii și cifre și cu DIMENSION.
  Întrebările 12 și 15, la owner, cu recomandările implementate. **Urmează:** f (cota între foi, după întrebarea 13).
- **26.11, `main` adus în ramură** (3.Av, 3.Aw; `0a885cd2`), după ce GitHub a spus PR-ul neunibil: ciocnirea doar în DEVLOG.
- **26.11, f gata pe ramură** (întrebarea 13a): nicio cotă între foi; cu „Toate foile pe pânză”, **Măsoară** se lipește și de
  punctele celorlalte foi, mutate cu locul lor pe rând, fără legătură, iar o măsură cu un capăt pe altă foaie nu se păstrează
  („Între foi: doar măsura, nu se păstrează”, și la Enter). **Urmează:** g (setările în cont), cu mărimea bucății contului
  spusă întâi sesiunii principale.
- **26.11, g gata pe ramură** (întrebarea 14a, cu acordul sesiunii principale pe mărime): callable-ul `preferinte` (citirea cu
  contul, scrierea cu `cloud` și cu versiunea văzută), documentul `conturi/{uid}/preferinte/cote`, închis clientului; îmbinarea
  pe câmpuri față de ultima versiune comună; trecerea în bucata ei, adusă la cerere (Setări, unealta Cote); banda ciocnirii în
  Setări › Cotele. Contul 30,3 / 32. **Cu g, cele „mai târziu” din ADR 0330 sunt toate făcute;** linia n-are altă felie pornită.

- **09.12, linia pornită din nou, cu o direcție** (owner-ul, prin sesiunea principală: „dar la cote chiar vreau sa dezvoltam mai
  departe sistemul, vreau sa fie chiar mai util si mai user friendly”), pe `wip/10.4-cote-o`, din `main` `41876bc4`; ADR-urile
  0331–0339. **Auditul:** `docs/linii/audit-cote.md` (în aplicația construită, cu Playwright, la 1280 px și pe telefon, în ambele
  limbi și cu fontul lat; scripturile în `.tmp/audit/`, doar local). **ADR 0331, propus**, cu cinci întrebări: cota
  conducătoare, distanțele vii, ordinea cotelor, cotele de poziție (v44; v43 l-a luat linia frezelor), aria și perimetrul,
  numele felului în bară; schița: <https://claude.ai/artifact/4QsQefctsP53xjBKTNTttc>. **10.4↑o gata pe ramură:** frecările fără decizie (bara selecției ascunsă în unealta Cote, cipul
  Măsoară deasupra sfatului, etichetele panoului cotei). **10.4↑o-2:** reparațiile recenziei (48266461435): eticheta lungă
  se rupe pe rânduri, deci câmpul numeric nu mai iese din panou; cipul unghiului deasupra sfatului, fără clicuri.
  **10.4↑o-3:** proba panoului cere felul fiecărei cote și rândul „Locul cifrei”; cipul unghiului, la clic (doar probe).
  **10.4↑p:** mărunțișurile din constatarea 10 (linia trasă la 1 mm, cu Alt liberă; Shift + clic pe cadran; sfatul laturii
  după un vârf).
  **10.4↑q:** felurile cotelor lângă butonul Cote, în extensie (cererea owner-ului din 09.12).
  **Urmează:** răspunsurile owner-ului la ADR 0331.

- **20.12, 10.4↑g-2** (lucrată în sesiunea liniei exportului, pe `wip/28.8-export`, la „Pornește repararea cotelor cu mai multe
  file” al owner-ului): setările cotelor (`cncvs2.cote`) și foile cu cotele ascunse (`cncvs2.cote-ascunse`) ascultă evenimentul
  `storage`, ca „Mașina mea” (28.9↑e), deci o filă veche nu mai scrie setările ei peste cele noi, nici în cont. **Un depozit nou
  al cotelor, ținut în browser și citit o dată pe filă, ascultă și el filele celelalte** (`dinAltaFila` din `setariCote.ts`).
- **20.12, 10.4↑g-3** (tot acolo, după recenzia lui 10.4↑g-2): probele unitare ale regulilor de margine (aceeași valoare nu
  redesenează, stocarea golită dă implicitele), cu fereastra imitată. **Proba unui depozit care ascultă filele trece prin
  ascultătorul lui, cu evenimente scrise de mână, nu doar prin două file în browser** (acolo nu se văd redesenările).

## Deciziile owner-ului

- **24.11:** 1a (pe foaie, fără schemă nouă: v28 rămâne liber), 2a (legată implicit), 3a (doar cu unealta Cote), 4a
  (Măsoară în aceeași unealtă, M), 5a (DIMENSION implicit în DXF), 6a (nu se taie; „Fă desen din cotă”); setările,
  cât mai multe, într-o zonă de setări generale, nu în Proiectare.

## Capcane găsite

- **Mărimile unei cote de pe pânză nu mai sunt în mm** (10.4↑h): o probă e2e le socotește din scara vederii (cifra, 12 px;
  săgeata, 12 · 2,5 / 3,5 px; linia pusă de aplicație, 10 / 3,5 din înălțimea cifrei în mm la zoomul de atunci). „Fă desen
  din cotă”, exportul și raportul rămân în mm (`stilHartie`).
- **`rev` pe o linie foarte lungă cu diacritice se agață în containerul sesiunii** (două comenzi de citire au stat 30 de
  minute): capătul unui rând lung se citește cu Python, nu cu `rev | cut | rev`.
- **Proba pe emulatoare a unui callable se poate rula singură,** fără toată suita: `npx firebase emulators:exec --only firestore
  --project demo-cncvs2 "node --test --test-concurrency=1 functions/test/<proba>.emulator.test.ts"`; cap-coadă, cu
  `--only auth,firestore,functions` și `npx playwright test -c playwright.emulator.config.ts <nume>`, după `npm --prefix
  functions run compileaza` și `npm run build`. Otrăvurile serverului: `scripts/otravuri.py … lot` rulat în
  `emulators:exec --only firestore`, din clonă.
- **Un document cu versiunea bună și textul stricat** e alt caz decât unul cu versiunea stricată: proba îl cere separat (C08).

- **„Toate foile pe pânză” e ținut în browser:** o probă care îl găsește deja pornit nu primește încadrarea tuturor foilor (ea
  vine doar la pornirea comutatorului), deci foaia vecină poate sta în afara ecranului. Proba îl oprește întâi, apoi îl pornește
  (`cote.foi.spec.ts`).
- **„Păstrează” al măsurii stă lângă cursor:** spre marginea din dreapta, cade sub panoul de proprietăți; o probă care nu
  judecă butonul însuși apasă Enter.

- **Sub colțul din stânga-jos al foii stă rândul comenzilor foii active:** o probă e2e care apasă pe ceva desenat jos, lângă
  marginea foii, nimerește un buton (proba etichetei de lungime a căzut așa; trage acum deasupra formei).
- **Fontul cifrelor n-are „⌒”, „Σ” sau „∩”:** un semn nou în cifra unei cote se verifică întâi în Relief SingleLine
  (`cifreDinFont(...).lipsa`); simbolul arcului e desenat ca geometrie.

- **Felul ales într-un panou nu trebuie să treacă peste starea documentului:** după o anulare, un fel ținut de panou
  („Simetrică”) rămânea peste o toleranță cu abateri diferite (găsit de otravă la e-1). Ce ține panoul în plus față de
  document ține doar cât nu contrazice documentul.

- **Glosarul planului e `PLAN.md` §2**, nu §3 (nota spunea §3; §3 e arhitectura).
- **Ezdxf calculează singur valoarea unei cote DXF** (`Dimension.get_measurement()`, din punctele de definiție), deci
  oracolul exportului compară valoarea pe hârtie fără să citească textul scris de noi. Sonda din 24.11: o orizontală,
  o aliniată, o rază, un diametru și un unghi din trei puncte, citite cu 0 erori și 0 reparații (`recover`).
- **Dezlegarea cere un singur loc:** punctul văzut al unei cote dezlegate de o comandă (ștergerea, nodurile schimbate)
  trebuie să intre în același pas de anulare; `executa` din `src/model/jurnal.ts` e locul comun (ca `inregistreazaFoile`).
  Altfel, cota dezlegată sare înapoi la punctul de la desenare.
- **Bara de sus:** un buton nou de unealtă se probează la 1280 px cu fontul lat, în ambele limbi (ADR 0181, 10.3↑j).
- **Rândul nou al meniului contului** se numără în `cont.spec.ts`, `tutorial.spec.ts` (vecinii lui) și în proba tichetelor de
  pe emulatoare; ușa lui intră în `RANDURI_MENIU_CONT` din `manual.test.ts`.
- **Setările pe hârtie:** pragul cifrelor se probează la înălțimea implicită (după 7 mm, cifra are 16 px pe ecran), iar cifra
  „mereu orizontală” cere și o aliniată trasă spre stânga sau în jos (la orizontală și verticală, normala e mereu aceeași).
- **Panoul și lista nu importă modelul cotelor:** unealta publică ce trebuie arătat în `src/ui/coteVedere.ts`; un câmp nou al
  panoului se publică acolo, iar o schimbare trece tot prin `foaie.cote` (un pas de anulare).
- **Lista felurilor ca valoare** (`FELURI_COTA`) stă în `cote.ts`, nu în `document.ts`: acela e în pornire, iar o valoare
  exportată de acolo ar intra în pachet.
- **„Duplică foaia”** (`comandaDuplicareLegata`, `src/model/pieseLegate.ts`) copiază tot ce are foaia, deci și cotele, cu
  legăturile spre instanțele foii vechi: pe foaia nouă ies dezlegate. De hotărât la a-2 (le leagă din nou de instanțele noi).
- **Orele** din DEVLOG și din fișe sunt ale României (UTC+2), nu UTC.
- **Bara de sus, cu încă o unealtă, ieșea din 1280 px** (Transformarea, fontul lat, română: 1 296 px). Butonul Cote stă în
  extensia barei (ADR 0330 §5); orice unealtă nouă are aceeași problemă.
- **Probele e2e pe pânză:** jos, la 1280 × 720, bara de jos acoperă marginea foii (un clic acolo nimerește un buton); o
  tastă a editorului cere focusul în bara uneltelor (`[data-unealta="selectie"]`), nu pe pânză (canvasul nu ia focus);
  bucata uneltei vine la cerere, deci primul clic așteaptă stratul ei.
- **`src/io` nu importă textul** (regula `io-doar-model-geom`): cifrele cotelor la export le așază apelantul (`cifreDinFont`, în
  `src/text/cifreCote.ts`, reexportat de modulul textului adus la cerere) și le dă entităților (`OptiuniCote.cifre`).
- **SVG-ul exportului e cât foaia** (ADR 0088): o cotă din afara foii iese din pagina lui; PDF-ul, EPS-ul și DXF-ul se lărgesc.
- **Culoarea DXF a stratului:** cea mai apropiată ACI în RGB dădea gri albastrului închis implicit; se alege după nuanță.
- **Probele e2e ale exportului cu cote** așteaptă stratul uneltei Cote înainte de clicuri (altfel două clicuri lasă o cotă
  începută, numărată, apoi pierdută la Selecție) și lista „Cote (1)” după punere.
- **Oracolul Python al cotelor** refolosește așezarea independentă a textului (`text_corpus.aseaza`, fontTools); el lasă
  `__pycache__` în `test/oracles-py/` (de șters, nu de comis); local, Ghostscript se pune cu `apt-get install ghostscript`.
- **Liniile de extensie pleacă de lângă vârfuri:** alese la clic, ar fura începutul unei cote noi; cota se alege doar de
  pe linie și de pe cifră, iar un punct numit al unei forme bate cota.
- **ezdxf măsoară aliniata după unghiul 50** (`get_measurement`), pe care felul 1 al DIMENSION nu-l are: oracolul o măsoară
  ca distanța 13–14. **`fitz.get_text_length` greșește un text care începe cu un semn din afara ASCII** („Ø40” cu Ø de 222 /
  1000): lățimile se iau din `fitz.Font('helv').text_length`.
- **ezdxf decodează `\U+XXXX` doar prin `recover.readfile`** (`ezdxf.read` le lasă scrise): oracolul citește așa.
- **Lățimile Helvetica** (`src/io/helvetica.ts`) sunt probate pe toate semnele, prin `cote-ascii.pdf` (centrarea unui text
  cu toate semnele ASCII și ° ± × Ø); un semn nou în tabel cere și locul lui în textul acela.
- **Ștergerea ia cotele (10.4↑m, 30.11):** „Șterge” scoate cotele cu vreun capăt pe forma ștearsă, în același pas
  (`comandaCoteSterse`, `src/ui/actiuniDocument.ts`, în pornire). Dezlegarea (§3) rămâne pentru mutarea pe altă foaie, alte
  noduri și formele înlocuite: **o probă din browser care vrea o cotă dezlegată mută forma pe o foaie nouă
  (`[data-meniu="muta-pe-noua"]`), nu o șterge.**
- **Raza din Automată (10.4↑n, 05.12):** centrul unui cerc sau al unui arc și un punct de pe el dau raza (`centrulRazei`,
  `src/model/cote.ts`), nu o orizontală. **Cadranul unui cerc urmează axele elementului:** o cotă orizontală sau verticală
  spre un cadran își schimbă valoarea la rotire (r · cos θ), iar raza, aliniata și diametrul nu.

  Din 10.4↑n-2, **Shift dă aliniata și între centru și cerc** (raza pusă de Automată cedează la Shift, în `cotaInceputa`).

- **Bara plutitoare a selecției nu știe de unealtă** (`App.tsx`, `Panza.tsx`): se arată după selecție, la orice unealtă. În
  Cote o ascunde `cote.css` (`.panza-cutie:has(.strat-cote[data-fel])`); la Dreptunghi, Linie și Text rămâne (a liniei
  desenului).
- **Un cip plutitor jos pe pânză** ține fâșia sfatului: `useInZona(ref, jos)` (`src/app/inZona.ts`).
- **Grila rândului din panou** (`.prop-rand`, `minmax(0, 1fr) auto`) strânge eticheta la zero sub o valoare lată; în panoul
  cotei, `max-content` pentru etichetă.
- **Cota conducătoare (10.4↑r, ADR 0331 §1):** calculul pur e `conducere` (`src/model/coteConducere.ts`); aplicarea, prin
  `onConduce` (Editare): `document.muta-instantele` sau `document.transforma` cu `selectie` dată de cotă (contextul acțiunii
  primește `selectie` în `Extra` și în `App.tsx`). **În unealta Cote, dublul clic pe o cotă deschide câmpul valorii**; din
  altă unealtă, doar o alege. **Săgețile cu o formă abia adăugată din paletă nu o mută în probe** (focusul nu e pe pânză):
  o probă își pune formele unde le vrea altfel.
- **Distanțele vii (10.4↑s, ADR 0331 §2):** `suprapunere` din `Panza.tsx` primește și deplasarea mutării de acum (al patrulea
  argument); `App.tsx` o dă editării (`deplasare`), iar `DistanteVii.tsx` (la cerere) desenează din `distanteVii`. **O probă
  din browser care le citește trage cu Alt (lipirea oprită) și nu eliberează mausul înaintea întrebării.** Din 10.4↑s-2,
  componenta primește cutia gata făcută (`cutieVie`, `src/app/distanteViiCalcul.ts`): desenul, mânerele (`docPreviz`),
  mutarea. **O formă desenată se cere cu minimul gestului (`MINIM_DESEN_PX / scara`):** cu 0, la apăsare, dreptunghiul de
  0 × 0 aruncă la desenarea cutiei.
