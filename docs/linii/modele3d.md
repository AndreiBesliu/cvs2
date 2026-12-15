# 3D din modele (20.1↑, ADR 0350–0369)

_cncvs2, modelele 3D importate, felia 20.1↑ adusă din etapa 20 („3D din modele: import, câmp conservativ, zone,
decupare”): ramura `wip/20.1-modele3d` (din `main`, 29.11), ADR-urile 0350–0369, canalul `modele3d`; PORNITĂ pe 29.11,
la cuvântul owner-ului; întâi ADR 0350 propus, cu schița și întrebările, apoi codul_

Pornită pe 29.11.2026, la „ce mai putem porni intr-un worktree separat, ca sa putem face progres?” și „ok, ridica
plafonul la 1200 kB si porneste cele patru si poti incepe 4.Proiectele” ale owner-ului (în sesiunea principală). E cel
mai mare bloc v1 neatins din prag; se sprijină pe nucleul reliefului, gata din etapa 18.

## Rândurile din prag

`ACOPERIRE-ARTCAM-DESKPROTO.md`, secțiunile D și E:

- „Import 3D din rețele de triunghiuri: STL, OBJ, 3MF, 3DS, VRML, DXF 3D; poziționare, scalare, oglindire, rotire,
  alegerea feței” (v1, de făcut);
- „Zone: limitate (dreptunghi sau vector), libere, imbricate (cu găuri), contur automat al modelului, sărirea zonei din
  jur” (v1, de făcut);
- „Decupare 3D: profil cu Z absolut în jurul piesei sculptate, cu punți și intrări / ieșiri” (v1, de făcut);
- „Degroșare 3D (în trepte Z)” și „Finisare paralelă (la orice unghi)”: făcute pe reliefuri (ADR 0312, 0313), „pe
  modelele 3D importate, după importul lor”. Etapa 20 le închide (`PLAN.md` §5.3: „închise pe STL”).

Placa etapei: „STL-ul de referință în trepte + semisfera”. Etapa 21 (coliziunea cu mandrina, zonele inaccesibile,
modelul înalt din felii) și bas-relieful din STL (etapa 23) vin după, pe aceeași linie sau pe alta, la cuvântul
owner-ului.

## Ce există și se refolosește

- **Deciziile planului:** ADR 0012 (CAM 3D doar pe câmpul conservativ: maximul modelului pe celulă; **drop-cutter-ul
  exact pe triunghiuri e oracolul**, fără importuri din `src/`), ADR 0010 și 0011 (simularea pe CPU, fără calcul pe
  GPU în v1), ADR 0015 (workere fără stare). Sonda `docs/faza2/sonde/s5-relief` (eșantionarea în nod sapă până la 5 mm;
  câmpul conservativ, 0 scobituri) și `s12-formate`.
- **Nucleul reliefului** (linia reliefului, `docs/linii/relief.md`): `src/relief/` (grila, dalele de 256 × 256,
  compunerea, modelul pentru vederea 3D; ADR 0310, 0311), workerul lui (`src/jobs/lucratorRelief.ts`), dalele ținute în
  browser după amprentă (`src/app/reliefStocare.ts`), finisarea și degroșarea (`src/cam/reliefFinisare.ts`, ADR 0312,
  0313, 0314, 0319), relieful la 4000² (ADR 0323), vederea 3D cu „Modelul / Tăiat” (`src/app/modelRelief.ts`).
- **Oracolul 3D** al reliefului (`test/oracles/relief3d.ts`: freza coborâtă exact pe modelul exact, creasta,
  materialul rămas). Pentru modele, oracolul e drop-cutter-ul pe triunghiuri: scris întâi, de mână, independent.
- **Ușile importului** (`src/io/`, regula `io-doar-model-geom`), cu verificările lor comune și cu corpusurile Python
  (`test/oracles-py/`): un format nou vine cu corpusul lui, cu valorile pe hârtie.
- **Regula mărimii:** cititoarele de fișiere și calculul stau la cerere și în worker; nimic în pornire.

## Prima livrare

**ADR 0350, propus**, cu schița (o pagină publicată, cu machetele) și întrebările pentru owner, cu recomandarea în
față. Fără cod de produs până la răspunsuri. De hotărât acolo, între altele:

- ce formate intră întâi (STL binar și ASCII, OBJ, 3MF) și ce rămâne pe mai târziu (3DS, VRML, DXF 3D);
- ce e modelul în document: un fel nou de element, sau un strat al reliefului făcut din rețea; unde stau octeții
  rețelei (în browser, după amprentă, ca imaginile și dalele) și ce ține documentul;
- cum devine modelul de tăiat: câmpul conservativ la o celulă aleasă, cu ce toleranță și cu ce plafon de triunghiuri;
- așezarea: poziția, scara, oglindirea, rotirea, alegerea feței; ce se vede pe planșă și în vederea 3D;
- zonele: dreptunghi, vector, conturul automat al modelului, sărirea zonei din jur;
- decuparea 3D, cu punțile și intrările ei;
- oracolul: ce se judecă pe hârtie (treptele și semisfera plăcii) și ce cu drop-cutter-ul pe triunghiuri;
- dacă cere schemă nouă (numărul îl dă sesiunea principală: v33 e liber, îl ia cine cere primul).

## Regulile liniei

- Ca orice linie: `docs/lucru-in-cloud.md`. Felii mici (20.1↑a…), fiecare cu proba întâi; ce mișcă mașina, cu oracolul
  întâi; fără modele, programul de azi, octet cu octet.
- **O schimbare de contract în nucleul reliefului sau în oracolul lui se spune întâi sesiunii principale**, care o
  anunță liniei reliefului (care lucrează în paralel la Relieful 2, etapa 19); la fel invers.
- Plafonul total e 1 200 kB (ADR 0147), pornirea 125 kB (mai sunt 7,1 kB): felia își spune în raport cât adaugă.
- Raportul către sesiunea principală: un commit, rapidul și completul verzi, PR-ul deschis, fără `.lucru/`.

## Starea

- 29.11: nota și ramura, făcute de sesiunea principală; sesiunea liniei, pornită de ea la 14:03, cu brief-ul ca prim
  mesaj. Urmează ADR 0350 propus.
- 29.11: **ADR 0350 propus** (`docs/adr/0350-modelele-3d-importul-campul-zonele-decuparea.md`), cu schița
  (<https://claude.ai/artifact/UH49rYcGS9ik1iZNuqCnbQ>; răspunsurile se salvează în pagină, în `raspunsuri/owner`, citite
  cu unealta bazei artifactului) și opt întrebări. Doar documente. **Codul (20.1↑a, oracolul) așteaptă răspunsurile
  owner-ului.**
  - Pe scurt, propunerea: modelul e un element nou (`model`, v33 de cerut la migrare), cu rețeaua în browser
    (`cncvs2-modele`); câmpul conservativ se face din triunghiuri și e derivat (nu intră în dalele reliefului, a căror
    cuantizare rotunjește la cel mai apropiat cod); CAM-ul e cel al reliefului, cu o cusătură „de unde vine câmpul” în
    `src/cam/reliefFinisare.ts` (**de spus sesiunii principale înaintea feliei 20.1↑d**); zonele pe operație, și pentru
    reliefuri (**tot de spus întâi**); decuparea 3D = profilul de azi cu „De la Z”.
  - `trimesh` (martorul cititoarelor) e o descărcare nouă: doar cu acordul owner-ului (întrebarea 5).

- 29.11: **ADR 0350 acceptat** („Da, 1a–8a”). **20.1↑a gata pe ramură** (oracolul și contractul, ADR 0351; doar probe
  și documente): `test/oracles/model3d.ts`, `test/unit/model3d.oracol.test.ts` (13 / 13). Urmează **20.1↑b**: nucleul
  (`src/model3d/`: cititorul STL, rețeaua, așezarea, câmpul pe benzi, workerul modelului) și corpusul Python al STL-ului,
  cu `trimesh` (descărcarea, aprobată prin 5a).
  - **De ținut minte:** drop-cutter-ul exact pe triunghiuri exista deja în oracolul reliefului (`relief3d.ts`: `IndexO`,
    `clExact`, `judecaTraseul`, simulatorul de material) și lucrează pe orice listă de triunghiuri: oracolul modelelor îl
    folosește, nu-l rescrie.
  - **Locul pe Z e al operației** (`planZero`), nu al rețelei: rețeaua așezată are baza la 0 (ADR 0351 §2.6).
  - **Un contact exact pe latura unei celule nu se poate hotărî în virgulă mobilă:** judecata câmpului are marginile cu
    ε (pătratul strâns, pătratul lărgit); nucleul nu trebuie să dea aceleași goluri la bit pe laturi.
  - **Un câmp nu se compară cu `fround` al maximului:** `fround` poate coborî sub el (0,7); se ia cel mai mic Float32 de
    deasupra (`susFloat32O`).

- 29.11: **20.1↑b gata pe ramură** (nucleul, fără interfață și fără document nou; ADR 0350, „Implementarea (20.1↑b)”):
  `src/model3d/` (`retea.ts`, `stl.ts`, `asezare.ts`, `camp.ts`), workerul modelului (`src/jobs/lucratorModel.ts`,
  `calculModel.ts`, `bazinModel.ts`), regula `model3d-doar-model-geom`, corpusul Python cu `trimesh`
  (`test/oracles-py/model3d_corpus.py`, `test/fixtures/model3d/`, verificat în CI). Aplicația construită nu se schimbă
  (nimic nu importă încă nucleul): pornirea +0, totalul +0. Urmează **20.1↑c** (documentul cu forma `model`, baza
  `cncvs2-modele`, „Importă…” cu „Model 3D”, desenul pe planșă, panoul): **întâi numărul schemei, cerut sesiunii
  principale (v33 e al frezelor din 29.11; următorul e v34)**.
  - **De ținut minte:** așezarea se face pe fiecare vârf, pas cu pas, nu cu o matrice compusă: așa iese la bit ca
    oracolul pe așezările drepte. Rețeaua așezată nu se ține în memorie (360 MB la plafon): câmpul o așază din nou la
    fiecare bandă.
  - **Corpusul Python nu compară octeții JSON-ului între mașini** (numpy poate diferi pe ultimul bit): fișierele STL se
    cer octet cu octet, valorile la 10⁻⁷. Vârfurile semisferei sunt rotunjite la miimi, ca octeții STL să nu țină de
    biblioteca de matematică.
  - `trimesh.load(…, process=False)` nu contopește vârfurile, deci `is_watertight` e fals pe orice STL: martorul cere
    cutia, aria și volumul.

- 29.11: **20.1↑c-1…3 gata pe ramură** (fără document nou; „Importă” încă oprit): baza `cncvs2-modele`
  (`src/app/modelStocare.ts`), celula aleasă singură (`celulaAutomata`) și previzualizarea din workerul modelului,
  fereastra „Model 3D” (`src/app/FereastraModel.tsx`, `src/app/modelImport.ts` cu `ModelDeImportat`), capitolul din
  manual. Pornirea +0, totalul +6,7 kB (974,7 / 1 200). **Urmează felia cu schema nouă** (forma `model` în document,
  „Importă”, desenul pe planșă, secțiunea Modelul): v34–v36 sunt ale frezelor, v37 a reliefului (`reteta`), deci **forma `model` ia v38** (migrarea v37 → v38, „mai
  nouă” = 39, următorul liber v39; dată de sesiunea principală pe 29.11, la 22:06), scrisă după ce v37 intră în `main`. Odată
  cu ea, rețeaua modelului își cere locul în fișierul `.cvs2` (15.C↑b): felul ei în `src/app/fisierCvs2.ts` (`FelResursa`,
  `caleResursa`), strângerea și punerea la loc în `src/app/proiectFisier.ts`, cazul în `scripts/cvs2-corpus.ts`, valorile pe
  hârtie în `test/oracles-py/cvs2_fisier.py`.
  - 20.1↑c-4: curățarea rețelelor nefolosite, legată la pornire în `App.tsx` (ca la imagini și reliefuri), cu proba e2e.
  - **De ținut minte:** baza modelelor citește folosirea din textul documentelor, fără ușă, ca să nu țină de schemă;
    previzualizarea se calculează la cel mult 1024 pe latură, nu la celula care se taie (doar pentru ochi).

- 30.11: **20.1↑c-5 gata pe ramură** (documentul v38, fără interfață; ADR 0350, „Implementarea (20.1↑c-5)”): forma
  `model` în schema ușii, migrarea v37 → v38, `faraContur` (relieful și modelul), oracolul documentului la v38, cazurile pe
  hârtie, corpusul de aur la v38. **Un câmp nou al documentului ia de acum v39.** Urmează 20.1↑c-6 (rețeaua în fișierul
  `.cvs2`) și 20.1↑c-7 („Importă” pe planșă, desenul umbrit, secțiunea Modelul, amprenta câmpului Node = browser).
  - **De ținut minte:** pentru `--istorie`, clona trebuie să aibă istoria întreagă (`git fetch --unshallow`); o versiune nouă
    a schemei cere două commit-uri (întâi schema, apoi corpusul, cu rândul ei în `ISTORIE` pe primul). Un câmp derivat
    ținut în document (`marime`) se scrie din nou de orice cod care schimbă așezarea: scalarea din mânere o înmulțește.
- 30.11: **20.1↑c-6 gata pe ramură**: rețeaua modelului în fișierul `.cvs2` (felul `model`, `resurse/modele/<amprenta>.cvm`),
  strânsă și pusă la loc de `proiectFisier.ts`, cu corpusul și oracolul Python. Proba e2e a strângerii din browser vine cu
  20.1↑c-7. **De spus liniei Proiectelor:** bifa „Fără imagini și reliefuri” lasă afară și modelele; eticheta ar putea spune
  „Fără imagini, reliefuri și modele”.
- 30.11: **20.1↑c-7 gata pe ramură**: „Importă” pune modelul pe planșă (piesa fără operații), desenul umbrit de sus vine cu
  bucata reliefurilor foii (`areReliefSauModel`), secțiunea Modelul 3D în panou, probele e2e ale importului și ale
  fișierului `.cvs2` cu un model. Pornirea +0, totalul +2,1 kB. Urmează 20.1↑d (degroșarea și finisarea modelului).
  - **De ținut minte:** documentul e v39 în `main` (din linia frezelor); o probă care cere versiunea curentă citește
    `VERSIUNE_SCHEMA`, nu un număr scris.

## Deciziile owner-ului

- 29.11, în sesiunea liniei, la cele opt întrebări din ADR 0350: **„Da, 1a–8a”**. Deci: modelul e un element nou, cu
  rețeaua lui; întâi STL și tăierea, apoi OBJ și 3MF, zonele, decuparea, placa, formatele vechi; plafonul 5 M de
  triunghiuri și 300 MB; oracolul îl scrie sesiunea liniei, înaintea nucleului; `trimesh` (MIT) ca martor al
  cititoarelor, în venv-ul oracolelor și în CI (descărcarea, aprobată); zonele pe operație, și pentru reliefuri;
  decuparea 3D ca rol al modelului, cu „Fă conturul vector”; placa 20 ca placa 18 (MDF de 18 mm, T1 plată Ø6, T2 bilă
  Ø6), cu trepte de 3 mm și semisfera R15.
- 05.12: **20.1↑d pornită** (cuvântul owner-ului, transmis de sesiunea principală: „porneste si celelalte sesiuni”), pe
  felii: d-1 (cusătura câmpului în CAM și documentul v40, fără interfață), d-2 (câmpul adus workerului CAM, rolul „Model 3D”,
  rândurile exportului), d-3 („Modelul / Tăiat” în vederea 3D).
- 05.12: **20.1↑d-1 gata pe ramură**: `ReliefCam.conservativ`, `reliefDinModel`, câmpurile modelelor printre resursele CAM-ului,
  documentul v40 (finisarea și degroșarea pe model), oracolul documentului și corpusul de aur la v40. **Un câmp nou al
  documentului ia de acum v41.**
  - **De ținut minte:** un model e scalat de matrice ca un întreg (și înălțimile, nu doar celula, ca la relief). Câmpul
    modelului e deja conservativ, deci CAM-ul îl ia la celula lui, rotunjit în sus, fără modelul prin centre al reliefului.
    O versiune nouă fără câmp nou cere tot migrarea: o aplicație veche trebuie să spună „versiune mai nouă”, nu un refuz greșit.
- 05.12: **20.1↑d-2 gata pe ramură**: câmpul modelelor adus pe firul principal (`src/app/campuriModel.ts`), rolurile
  reliefului pe piesele cu modele, rândurile exportului; vaza din corpusul de aur la 18 mm; refuzul rețelei doar când lipsește.
  - **De ținut minte:** resursele CAM-ului (reliefurile și modelele) se fac într-un singur loc, `resurse` din
    `src/ui/actiuniExportCalcul.ts`; o cerere nouă a workerului CAM care taie relieful le ia de acolo.
- 05.12: **20.1↑d-2 reparată după recenzie** (rularea 47527826310): grila câmpului din rețea, răspunsul workerului verificat,
  rolul „Model 3D” pe modele, câmpul pe benzi, în memorie după cheie, cu anularea și motivul căderii; otrăvurile 17 / 17.
  - **De ținut minte:** grila unui model se ia mereu din rețeaua așezată (`cutieAsezata`), ca în worker; `marime` din
    document doar se arată. Un câmp care n-a putut fi făcut intră în resurse ca `motivCamp`, nu lipsește.
- 05.12: **20.1↑d-3 gata pe ramură**: modelul în vederea 3D („Modelul / Tăiat”), din câmpul lui, cu memoria CAM-ului;
  cele două mărunțișuri ale recenziei lui d-2; otrăvurile 15 / 18 (trei echivalente). Cu ea, 20.1↑d e întreagă.
  - **De ținut minte:** mânerele scalează un model în așezarea lui (`asezare.scara`), nu în matricea elementului; scara
    matricei (`s`) e doar pentru paritatea cu `reliefDinModel`. Desenul redus al unui câmp ia maximul blocului, nu media.
- 05.12: **20.1↑d-4 gata pe ramură**: mărunțișurile recenziei lui d-3 (încărcarea nereluată la o editare, câmpul căzut
  încercat din nou, motivul prin `t()`); după două recenzii, reîncercarea fără buclă și fără să anuleze o încărcare în curs; otrăvurile 13 / 13.
  - **De ținut minte:** în `Vedere3D.tsx`, încărcarea ascultă `pentruIncarcare` (stabil cât modelele rămân la fel), iar
    redesenarea ascultă `reliefuri`; un efect nou care încarcă ceva al modelelor ia lista stabilă, altfel o editare îl anulează.
    O dependență a unui efect nu urmează niciodată starea pe care o schimbă efectul însuși: se ține minte documentul încercat.
- 07.12: **20.1↑e gata pe ramură**: OBJ și 3MF, cu corpusurile lor; otrăvurile 21 / 21.
- 07.12: 20.1↑e unită în `main` (`73ac3a8b`, unirea 162). **20.1↑e-2 gata pe ramură**: reparațiile recenziei (3MF de
  producție, numerele stricate, formatul după antet, plafonul instanțelor); otrăvurile 15 / 15.
  - **De ținut minte:** `src/model3d/` nu poate importa cititorul `.zip` (`src/extensii/zip.ts`): arhiva 3MF o desface
    fereastra, workerul primește partea de model. Un format nou își adaugă fixturile în `model3d_corpus.py` și extensia în
    `.gitattributes` (ca binar: altfel git îi schimbă finalurile de rând). Următoarele în tabel: zonele (20.1↑f), decuparea,
    placa 20; 3DS, VRML și DXF 3D, mai târziu.
- 07.12: 20.1↑e-2 unită în `main` (`a8a6f2d7`, unirea 167). 12.12: **20.1↑e-3 gata pe ramură**: mărunțișurile recenziei
  47897281923 (`p:path` spre partea principală, textul cu unitatea, numerele doar zecimale); otrăvurile 12 / 12.
  - **De ținut minte:** un număr citit dintr-un fișier trece prin `numarZecimal` (`src/model3d/retea.ts`), nu prin
    `Number`, care primește `0x10`, `0b11`, `0o7`. Documentul e v42 (frezele); v43 și v44 sunt date altor linii.
- 12.12: **20.1↑f pornită** (cuvântul sesiunii principale, schema **v45**; v43 al frezelor, v44 al cotelor, unite în
  ordine: dacă 20.1↑f e gata înaintea lui v44, schimbul numerelor e mecanic, la raport). **20.1↑f-1 gata**: oracolul
  zonelor (`test/oracles/zone3d.ts`); otrăvurile 15 / 15. **20.1↑f-2 gata**: zonele în lucrare (`src/cam/zonaRelief.ts`),
  fără document; otrăvurile 18 / 18. **20.1↑f-3 gata**: `zona` în document (v43 pe ramură, v45 la unire: `DE_LA_ZONA`
  în migrări, `CAMPURI_NOI_O[43]`, `schema: 43` în probe, rândul v43 din corpusul de aur), în lucrare
  (`src/cam/zonaOperatie.ts`) și nivelul din jur; otrăvurile 20 / 20. **20.1↑f-4 gata**: zona din panou (`src/model/zonaPanou.ts`, `CampuriFinisare.tsx`), cu manualul; otrăvurile
  11 / 11. **20.1↑f-5 gata**: zona punctată pe planșă (`conturZonePeFoaie`) și nota din fișa exportului; otrăvurile
  9 / 9. Zonele au toate feliile: intră după recenzie, cu v43 → v45 după frezele. Capcană: dreptunghiul zonei e în sistemul piesei,
  înaintea matricei rădăcinii (lucrarea o aplică).
  Linia reliefului e anunțată de sesiunea principală: dacă ajungem în aceleași funcții ale finisării, cine raportează al
  doilea își aduce `main` întâi.
- 12.12: **20.1↑g gata pe ramura `wip/20.1-rol`** (din `main`, separată de zone): owner-ul a ales „Relief 3D” și pe modele;
  `doarModele` și `export.latura.model3d` au plecat, cu nota din panou, sfatul importului și manualul.
  - **De ținut minte:** „Model 3D” rămâne numele ferestrei de import și al alegerii „Vectori / Model 3D”; doar rolul are
    numele reliefului.
- 14.12: **20.1↑h gata pe ramura `wip/20.1-placa20`** (din `main` `7efce6bf`, la „ok, continua” al owner-ului): fișa plăcii 20,
  cu treptele și semisfera, cotele prezise de oracol și aurul; otrăvurile 8 / 8.
  - **De ținut minte:** o geometrie de probă se alege cu loc pentru freză: o terasă mai îngustă decât freza sau o cutie
    strâmtă în jurul unei pante lasă lemn cu peretele păstrat. Pe pante, câmpul conservativ ține suprafața ~2 · c · panta peste
    rețea: o probă pe flanc are limita din celulă, nu doar creasta.
- 14.12: **20.1↑f-6 gata pe `wip/20.1-modele3d`** (după recenzia zonelor, făcută din abonamentul sesiunii principale): linia pe
  latură, gruparea și degruparea, rolurile; otrăvurile 15 / 16. **De ținut minte:** un câmp nou al operației care ține de
  o formă sau de sistemul piesei trece prin `cuNoduri`, prin `zonaPrin` (grupare, degrupare) și se scoate din rolul
  personalizat; o probă pe zonă pune o latură pe marginea grilei și linii spre −x.

- 14.12: **20.1↑j gata pe ramura `wip/20.1-stl-mare`** (din `main` `1e2240b8`, la „Pornește STL-ul mare” al owner-ului):
  rețeaua împărțită o dată pe benzile câmpului; la 5 M de triunghiuri, câmpul ~4 ori mai repede pe un fir, iar fiecare
  worker al benzilor ține doar bucata lui (cel mult 11 MB, nu 172). Otrăvurile 13 / 13.
  - **De ținut minte:** o cerere a workerului modelului care primește doar o parte din rețea cere și cutia rețelei întregi
    (`cutie`), altfel grila și originea se mută. Ascunsul (ADR 0393) încă trimite toată rețeaua pe bandă.
- 14.12: **20.1↑j-2 gata pe `wip/20.1-ascunse-benzi`** (din `wip/20.1-stl-mare`): ascunsul pe aceleași benzi; otrăvurile 6 / 6.
- 15.12: **zonele trec pe v44** (cuvântul sesiunii principale, după v43 al frezelor în `main`): migrarea v43 → v44, oracolul și
  cazurile pe v44, corpusul de aur, probele curente pe `schema: 44`. Capcană: finisarea scrie acum blocuri de tăieri (`taieri`):
  o probă care citește mutările le desface întâi (`desfaMiscari`).
- 15.12: **20.1↑i-1 gata pe `wip/20.1-formate`** (din `main` `a4894d12`, la cuvântul sesiunii principale): importul 3DS, cu
  corpusul și martorul Python propriu; totalul +0,6 kB. Urmează VRML, apoi DXF 3D, apoi „Fă relief din model”.
  - **De ținut minte:** un format nou atinge `formatModel` (antetul, extensia), `esteModel` și `accept`, `cheieRefuzCitire`,
    textele `fel` și `refuz.format-*` în ambele limbi, `sfat` și unitatea, manualul și corpusul (`ALTE`, `REFUZATE`).
- 15.12: **20.1↑i-2 gata pe `wip/20.1-formate`**: importul VRML 2.0 (și `.wrz`, gzip), cu corpusul și martorul Python propriu;
  totalul +1,9 kB. **De ținut minte:** VRML spune metri, dar CAD-ul scrie mm: unitatea rămâne aleasă în fereastră.
- 15.12: **20.1↑i-3 gata pe `wip/20.1-formate`**: importul DXF 3D, cu „Deschide ca model 3D” în fereastra vectorilor; martorul
  corpusului e `ezdxf` (în venv-ul oracolelor: `pip install -r test/oracles-py/requirements.txt`). Totalul +1,1 kB. Urmează
  „Fă relief din model”.
  - **De ținut minte:** un text schimbat al ferestrei „Model 3D” (sfatul unității) e cerut întreg de `model3d.formate.spec.ts`.
- 15.12: **20.1↑k gata pe `wip/20.1-relief-din-model`** (din `main` `80145711`): „Fă relief din model”, pe loc, pe aceeași
  grilă, cu un singur strat „Din model”; Ctrl+Z aduce modelul. Totalul +0,8 kB.
  - **De ținut minte:** relieful și modelul taie la fel pe aceeași grilă și matrice, deci o formă se poate schimba în cealaltă
    pe nod fără să atingă operațiile; dalele rotunjesc cu cel mult (M − m) / 131 068 pe dală.

- 15.12: **20.1↑k, proba pe programul tăiat**: scara nodului s ≠ 1 dădea alte înălțimi (reparată: valorile și felia înmulțite cu
  s la conversie, `src/model3d/inRelief.ts`; `cb9eccce`, otrăvurile 13 / 13). Apoi proba de program a găsit că relieful e citit
  interpolat biliniar (`campPeCelula`, cu diviziunea q), iar modelul pe celulă, ca maximul rețelei peste celulă (`campDat`).
  Pe semisferă, la celula 0,25: 53 884 din 230 400 de subcelule sub câmpul conservativ al modelului, cel mult 1,05 mm, pe
  pereți și la marginea modelului. Dilatarea 3 × 3 ar fi dat 0 sub, dar până la 3,9 mm în plus pe pereți. Owner-ul a ales
  „Exact, cu câmp nou (v47)”. **Felia nu e unită:** fără câmp, relieful convertit poate tăia sub model.

## Predarea (15.12, seara)

Owner-ul a unit liniile „3D din modele”, reliefului și frezelor într-o singură linie, „3D”, lucrată de sesiunea principală.

- **Ramuri:** `wip/20.1-relief-din-model` (20.1↑k, `cb9eccce`, porțile nerulate pe codul ăsta: CI-ul anulat, fiindcă taie sub
  model) și `wip/20.1-v47` (`b1f83cc4`, WIP, peste `cb9eccce`): schema v47 (`conservativ?: true` pe `StratRelief`), migrarea
  care refuză un v46 cu câmpul, oracolul și cazurile, probele curente pe 47, citirea pe celulă în `reliefElement.ts` când toate
  straturile vizibile au câmpul (golul = celulele NaN pe toate), `cuStratCopt` care scoate câmpul, proba pe programul tăiat
  (`test/unit/model3d.inRelief.program.test.ts`, 8 / 8 local: aceleași mutări, la s = 0,5 / 1 / 2, cu oglindă, felie, zonă
  `contur` și nivel). Corpusul de aur v47: patch-ul în `docs/linii/v47-wip/corpus-v47.patch` (rândul `ISTORIE` cere hash-ul
  commit-ului schemei).
- **Rămase pentru v47, cu acordul liniei reliefului (15.12):**
  - amestecul de straturi cu și fără câmp: **refuz cu motiv** (straturile fără câmp numite), în lucrare și în panou, spus și
    când se adaugă un strat; dilatarea doar pe `aduna` / `inalt`, mai târziu, dacă owner-ul cere amestecuri;
  - **cuantizarea în sus** pentru straturile cu câmp (`ceil`, plafonat la `CODURI`), doar la conversie, cu proba „dalele citite ≥
    valorile date”; altfel „exact” e exact până la (M − m) / 131 068;
  - **o singură funcție care decide citirea**, chemată și de „prea îngustul” pe reliefuri (cererea `maxim` din `calculRelief.ts`)
    și de zone; feliile laserului trec deja prin `reliefElement`;
  - ADR-ul: ce citește CAM-ul; orice operație coace stratul și scoate câmpul (ochiul, numele, modul, ordinea îl păstrează);
    mutarea, rotirea, oglindirea îl păstrează; după scalarea nodului relieful nu mai e „modelul scalat” (Z nu se scalează), dar
    citirea rămâne exactă; măsura, analiza și desenul citesc suprafața interpolată; exportul PNG pe 16 biți pierde câmpul (ori
    îl pune în blocul `cncvs2-relief`); un relief fără câmp taie octet cu octet ca azi (corpusul, aurul plăcii 18).
  - otrăvurile, mărimea (felia era +0,8 kB peste `main`), suita unitară întreagă (oprită înainte de capăt).
- **Întrebări deschise la owner:** precizia pe pante (câmpul ține finisarea ~2 · c · tan(pantă) peste rețea), după placa 20;
  dacă vrea amestecuri de straturi cu un relief convertit.
- **Capcane:** o probă care compară relieful cu modelul cere programul tăiat, nu doar Z pe grilă (interpolarea apare doar acolo);
  cheile `Pozitie` sunt majuscule (`X`, `Y`, `Z`); mutările se citesc după `desfaMiscari`; scara nodului se ia de pe tot drumul
  (`scaraNod`).
