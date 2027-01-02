# ADR 0350: Modelele 3D importate: rețeaua, așezarea, câmpul conservativ, zonele, decuparea 3D

**Starea:** acceptat pe 29.11.2026, cu toate recomandările („Da, 1a–8a”, owner-ul, în sesiunea liniei); propus în
aceeași zi, la pornirea liniei „3D din modele” („ok, ridica plafonul la 1200 kB si porneste cele patru si poti incepe
4.Proiectele”, în sesiunea principală). Felia 20.1↑, adusă din etapa 20 („3D din modele: import, câmp conservativ, zone,
decupare”), linia `modele3d`: ramura `wip/20.1-modele3d`, ADR-urile 0350–0369, canalul `modele3d`. Codul pornește cu
felia 20.1↑a (oracolul și contractul, ADR 0351). **Schița**, cu machetele și întrebările:
<https://claude.ai/artifact/UH49rYcGS9ik1iZNuqCnbQ> (răspunsurile se salvează în pagină, în `raspunsuri/owner`).

**Rândurile pragului** (`ACOPERIRE-ARTCAM-DESKPROTO.md`, D și E): „Import 3D din rețele de triunghiuri: STL, OBJ, 3MF,
3DS, VRML, DXF 3D; poziționare, scalare, oglindire, rotire, alegerea feței”; „Zone: limitate (dreptunghi sau vector),
libere, imbricate (cu găuri), contur automat al modelului, sărirea zonei din jur”; „Decupare 3D: profil cu Z absolut în
jurul piesei sculptate, cu punți și intrări / ieșiri”; „Degroșare 3D” și „Finisare paralelă”, făcute pe reliefuri (ADR
0312, 0313) și închise aici pe STL. **Placa etapei:** STL-ul de referință în trepte și semisfera.

**Continuă:** ADR 0012 (CAM 3D doar pe câmpul conservativ; drop-cutter-ul exact pe triunghiuri e oracolul), 0010 și 0011
(CPU, fără calcul pe GPU), 0014 și 0015 (benzi transferate, workere fără stare), 0109 (calculul CAM în workere), 0310 și
0311 (relieful: elementul, dalele, modelul exact), 0312–0314 și 0319 (finisarea și degroșarea), 0323 (4000², bazinul
cotelor), 0272 (octeții în afara documentului, după amprentă), 0028–0031 (punțile, rampa, intrările). Nimic de aici nu
le redeschide. Sonda: `docs/faza2/sonde/s5-relief` (§4.3, §4.4).

## Ce e azi

- **Niciun model 3D:** documentul (v32) are forma `relief` (o grilă cu straturi), nu o rețea de triunghiuri; ușa
  importului (`src/io/`) citește vectori și imagini.
- **Tot ce urmează după câmp există:** finisarea paralelă și degroșarea în trepte Z (`src/cam/reliefFinisare.ts`), pe
  câmpul conservativ, cu bila, plata, V-ul și toroidala; trecerile pe Z; marginea; planul zero; ordinea automată
  (degroșările, finisările, tăieturile); rândurile din fereastra exportului; bazinul cotelor; vederea 3D cu „Modelul /
  Tăiat”; oracolul 3D al reliefului (`test/oracles/relief3d.ts`), cu simulatorul de material.
- **Punțile, intrările și rampa** există pe profil (ADR 0028–0031, 0211).
- **Măsurat în sondă** (s5 §4.3–§4.4, un fir): un STL de 1,38 M de triunghiuri (69 MB) se citește în 95 ms, indexul
  spațial în 106 ms, rasterizarea conservativă la 4000² în 6,3 s; eșantionarea în nod sapă până la 5 mm, câmpul
  conservativ 0; grila trebuie să acopere modelul plus raza frezei (altfel 17 µm sub plasă); oracolul fără testul pe
  muchii sau pe fețe cade.
- **Mărimea:** totalul 967,5 / 1 200 kB, pornirea cu ușa și cu Atelierul 117,9 / 125 kB (mai sunt 7,1 kB).

## Decizia (acceptată cu 1a–8a)

### 1. Modelul e un element al piesei, cu rețeaua lui (întrebarea 1)

- **Forma nouă `model`**, pe un nod `element`, lângă vectori și reliefuri, în documentul v38 (numărul l-a dat sesiunea
  principală: v33–v37 au intrat între timp, pe alte linii). Piesa cu model se pune pe foi și de mai multe ori, ca orice piesă.
- **Ce ține documentul** (puțin, ca la relief): amprenta rețelei, numele fișierului, numărul triunghiurilor, cutia
  rețelei (ca planșa să arate chenarul și fără octeți), unitatea, așezarea (§3) și celula câmpului (§4).
- **Ce nu ține:** triunghiurile. Ele stau în browser, după amprentă (§2).
- **Matricea nodului:** mutare, rotire în plan, oglindire, scalare uniformă. Scalarea pe o axă și rotirile în spațiu
  sunt ale așezării modelului (§3), nu ale matricei.
- **„Fă relief din model”** rămâne o acțiune, nu o altă arhitectură: face din câmpul modelului un strat de relief
  (editabil cu tot ce are relieful: straturi, combinare, netezire), cu rețeaua lăsată pe loc. E drumul spre bas-relieful
  din etapa 23.
- **Mai multe modele și reliefuri pe aceeași piesă:** unde se suprapun, la tăiere se ia înălțimea mai mare (lasă
  material), ca la reliefuri (ADR 0310 §1).

### 2. Rețeaua: forma canonică, amprenta, unde stă

- **Rețeaua canonică** e lista triunghiurilor, în ordinea din fișier, fiecare cu 9 numere Float32 (trei vârfuri), în
  unitățile fișierului, fără normale, fără contopirea vârfurilor și fără reparații. Triunghiurile degenerate (aria 0)
  și cele cu un număr nefinit se scot, numărate. Octeții: „CVM1”, numărul triunghiurilor (Uint32), apoi numerele,
  little-endian. Amprenta e SHA-256 a lor. Contractul exact, cu rotunjirile, vine în ADR 0351, scris înaintea codului,
  ca oracolul să-l citească de acolo.
- **Baza:** IndexedDB `cncvs2-modele`, cu rețelele după amprentă, curățate ca imaginile și dalele (ADR 0272).
  Versiunile documentului și pașii de anulare împart aceeași rețea.
- **Fără octeți** (alt browser, date șterse): modelul se vede ca un chenar cu numele lui, exportul îl refuză cu motivul,
  iar „Adu fișierul din nou” îl leagă la loc dacă amprenta e aceeași. Fișierul proiectului (`.cvs2`, linia Proiectelor)
  va duce și rețelele.
- **Plafonul** (întrebarea 3): 5 M de triunghiuri și 300 MB pe fișier; peste, refuzul spune de ce.
- **Unitatea:** STL și OBJ nu au unitate: se alege în fereastră (mm implicit; inch, cm, m), ca la DXF. 3MF o are în
  fișier.

### 3. Așezarea: fața, rotirea, scara, locul pe Z

Toate sunt ale formei (se schimbă din panou, câte un pas de anulare) și se aplică rețelei înaintea câmpului.

- **Fața de sus:** una din cele 6 fețe ale cutiei, cu sferturile de tură (24 de așezări drepte), din butoane cu desenul
  cubului.
- **Rotirea liberă** (în „Avansat”): trei unghiuri, în grade, în jurul lui X, Y și Z, aplicate după față. Matricea se
  face cu trigonometria proprie (`src/sim/unghi.ts`), ca programul să iasă la fel în Node și în browser.
- **Scara:** un procent (uniformă, implicit), sau pe X, Y, Z separat; ori mărimea dorită pe o axă („lățimea 120 mm”),
  cu celelalte urmând.
- **Oglindirea:** pe X sau pe Y (un negativ, o piesă pereche).
- **Locul pe Z** (ca planul zero al reliefului):
  - „vârful modelului la fața plăcii” (implicit);
  - „baza modelului pe fundul plăcii”;
  - o adâncime scrisă.
  Ce iese deasupra feței se taie la față, cu avertisment. (Precizat în ADR 0351 §2.6: rețeaua așezată are baza la 0,
  iar locul pe Z e al operației, prin `planZero`, ca la relief.) **Nivelul de jos:** ce e sub fundul plăcii (sau sub o cotă
  scrisă) nu se taie; un model mai înalt decât placa se taie doar până acolo, spus în fereastră. (Modelul înalt din
  felii e etapa 21.)
- **Prelucrarea e de sus, pe o parte.** Ce nu se vede de sus (subtăierile) nu se taie; arătarea lor e etapa 21.
  Prelucrarea pe două fețe nu e în pragul etapei 20.

### 4. Câmpul conservativ din rețea (ADR 0012)

- **Câmpul** e maximul rețelei așezate pe fiecare celulă a unei grile pătrate, în sistemul elementului: pentru fiecare
  triunghi, bucata lui de deasupra celulei (triunghiul tăiat cu pătratul celulei) are maximul într-un vârf al ei; se
  ia cel mai mare, **rotunjit în sus** la Float32. O celulă fără niciun triunghi e goală.
- **Celula („Precizia”):** aleasă singură la import, din mărimea modelului (latura mare / 4000, cel puțin 0,05 mm,
  rotunjită la o valoare din șirul 0,05 / 0,1 / 0,2 / 0,25 / 0,5), la vedere în fereastră și în panou, de schimbat
  oricând. Lângă ea, surplusul pe care îl lasă: cam (1,5–2) × celula × panta (0,1 mm pe 30° la celula de 0,1). Grila are
  cel mult 8192 × 8192 de celule, ca relieful.
- **Câmpul e derivat, nu salvat în document.** Se face în workerul modelului, pe benzi de rânduri, pe bazin (ADR 0014,
  0015), din rețea + așezare + celulă, și se ține într-o memorie după cheia lor (în browser, ca Float32, lângă rețele).
  Programul depinde doar de document și de rețea. **Dala reliefului (ADR 0311) nu se schimbă:** cuantizarea ei
  rotunjește la cel mai apropiat cod, deci nu poate ține un câmp conservativ.
- **CAM-ul primește câmpul, nu rețeaua.** Finisarea și degroșarea reliefului pornesc azi de la compus și își fac câmpul
  din el; pentru model primesc câmpul gata, la celula lui. E o cusătură mică în `src/cam/reliefFinisare.ts` („de unde
  vine câmpul”), spusă întâi sesiunii principale și liniei reliefului. Restul (liniile, lema coardei pe segment,
  treptele, adaosul, marginea, avansul de plonjare, bazinul cotelor) e codul de azi.
- **Grila acoperă modelul plus raza frezei** (s5 §4.3). Dincolo de model, nivelul e cel al zonei (§6).
- **Operațiile:** `finisare` și `degrosare` (v29, v30) primesc și elemente `model`. Rolul „Relief 3D” din Tăierea se
  numește pe un model „Model 3D”, cu aceleași două operații și aceleași valori implicite. Rândurile din fereastra
  exportului sunt cele ale reliefului.

### 5. Formatele (întrebarea 2: ordinea)

- **Cititoare proprii**, în workerul modelului, la cerere; nicio bibliotecă.
  - **STL** binar și ASCII (deosebite după mărimea calculată din antet, nu după cuvântul „solid”).
  - **OBJ:** `v` și `f` (poligoanele împărțite în evantai, indicii negativi), restul sărit, numărat.
  - **3MF:** arhiva zip (cititorul din `src/extensii/zip.ts`, `DecompressionStream`), `3D/3dmodel.model` (XML, cu garda
    entităților), obiectele cu `components` și `transform`, unitatea.
  - **3DS** (bucățile `0x4110` / `0x4120`; vârfurile sunt deja în coordonatele scenei, deci matricea obiectului nu se aplică), **VRML 2.0** (`IndexedFaceSet`, cu `Transform`),
    **DXF 3D** (`3DFACE`, `POLYLINE` polyface și mesh), mai târziu, în aceeași linie.
- **Ușa** se alege după antet, apoi după nume, ca la celelalte formate. Culorile, materialele și texturile se sar.
- **Ce se spune la import:** triunghiurile, mărimea, câte au fost scoase, dacă rețeaua e închisă (muchii fără pereche:
  doar o notă, fiindcă de sus se taie oricum).
- **Corpusul fiecărui format e Python** (`test/oracles-py/model3d_corpus.py`): fișierele scrise octet cu octet de
  generator, cu valorile pe hârtie, verificate cu un cititor independent (întrebarea 5).

### 6. Zonele

O zonă spune **unde taie** o operație 3D. E a operației (`zona`), iar panoul o scrie pe degroșare și pe finisare
deodată, ca marginea reliefului. Merge la fel pe modele și pe reliefuri (întrebarea 6).

| Zona | Ce taie |
|---|---|
| Tot (implicit) | dreptunghiul elementului, ca azi |
| Dreptunghi | un dreptunghi tras pe planșă, peste model |
| Vectori | contururile închise alese ale piesei, citite par-impar: o zonă liberă, cu găuri (insule sărite), mai multe bucăți |
| Conturul modelului | silueta modelului (celulele cu rețea), lărgită cu o distanță scrisă; **sare zona din jur** |

- **Marginea zonei:** „freza rămâne în zonă” (implicit: marginea frezei nu trece), „centrul pe margine” sau „freza
  trece cu raza”. Sunt cele două alegeri de azi ale marginii reliefului („peretele rămâne”, „freza trece”), plus una.
- **În afara zonei** nu se taie nimic: liniile se opresc și sar peste, la Z sigur. Lema coardei ține și la capetele
  liniilor (capsula segmentului tăiat).
- **Nivelul din jurul modelului** (unde câmpul e gol, în zonă): fundul plăcii, nivelul de jos scris, sau fața plăcii
  („nu coborî lângă model”).
- **Zona se vede** pe planșă (hașurată, cu marginea frezei) și în fișa operației din export.
- Zonele imbricate ies din regula par-impar a vectorilor; zonele cu altă strategie pe fiecare (o finisare fină doar pe
  față) sunt două operații cu zone diferite.

### 7. Decuparea 3D

- **Ce e:** un profil pe dinafară în jurul piesei sculptate, care începe de la un **Z absolut** (nu de la fața plăcii,
  unde lemnul din jur e deja scos de degroșare) și merge până prin placă, cu punți și cu intrări / ieșiri.
- **Rolul „Decupare 3D”** pe un model sau pe un relief (întrebarea 7): conturul e silueta, făcută vector cu o toleranță
  spusă (cel mult o celulă în afară, niciodată înăuntru), la fiecare export, deci urmează modelul mutat sau scalat.
  Lucrarea e profilul de azi (`src/cam/job.ts`): trecerile, rampa, intrările, punțile („egale”, „unde ține”, pe laturi),
  cu un câmp nou, `deLa` (Z-ul de la care încep trecerile).
  - „De la”: automat (cel mai jos nivel lăsat de degroșare pe conturul frezei) sau scris.
- **„Fă conturul vector”** pune silueta în piesă ca un contur obișnuit, de editat de mână; un profil pe el primește
  același „Începe de la Z” (deci „Începe de la Z” e al oricărui profil).
- **Punțile** au grosimea măsurată de la fundul plăcii, ca azi.
- **Ordinea automată:** degroșările, finisările, tăieturile 2D, decupările 3D la urmă.
- **Proba:** freza decupării nu atinge modelul (cilindrul frezei față de triunghiuri, în oracol), nu coboară mai mult
  decât pasul pe trecere în lemn (simulatorul de material, după degroșare și finisare), punțile țin (proba urechilor,
  11.3↑c).

### 8. Interfața (machetele sunt în schiță)

- **De unde pornește:** „Importă…” (și un fișier lăsat pe planșă). Un `.stl`, `.obj` sau `.3mf` deschide fereastra
  **„Model 3D”**:
  - în dreapta, modelul adevărat, din triunghiuri, de rotit cu mausul (WebGL2, desenul propriu, fără bibliotecă);
  - în stânga: unitatea; fața de sus (cubul cu 6 fețe, „Rotește 90°”); „Avansat” (unghiurile); mărimea (procent sau
    mm, cu lacătul proporțiilor); oglindirea; locul pe Z și grosimea plăcii foii active; precizia, cu surplusul;
  - jos: triunghiurile, mărimea așezată, cât iese din placă; Renunță, Importă.
- **Pe planșă:** modelul văzut de sus, umbrit ca relieful (din câmp, redus pentru ecran), cu chenarul lui; se alege, se
  mută, se rotește în plan ca orice formă. Uneltele vectorilor îl refuză cu motivul lor, ca pe relief.
- **Panoul Proprietăți**, secțiunea **Modelul:** fișierul, triunghiurile, mărimea, Z-ul; „Așezarea…” (redeschide
  fereastra); precizia; „Fă relief din model”; „Fă conturul vector”. Secțiunea **Tăierea:** rolurile „Model 3D”,
  „Finisarea modelului”, „Decupare 3D”, cu zona.
- **Vederea 3D:** „Modelul / Tăiat”, ca la relief (modelul desenat din câmp: se vede ce se poate tăia de sus).
- **Manualul:** capitolele lor, în ambele limbi, odată cu fiecare buton.

**Completare din 26.12.2026 (felia 20.1↑l): „Cu placa / Doar piesa”.** Cererea owner-ului, cuvânt cu cuvânt: „Am importat un
stl, am marit grosimea foii si am facut simularea 3d. Se pare ca a fost importat corect fisierul. Dar, la simulare se vedea
piesa 3d ca si cum ar fi intr-un bloc de lemn. Este bine ca pot vedea ce material ramane in jurul piesei. Ce vreau este sa
pot comuta intre piesa goala si cum apare acum.” La întrebarea cum, a ales „Placa / Doar piesa (Recommended)”: un comutator,
„Cu placa / Doar piesa”, pe „Modelul” și pe „Tăiat”; pe „Doar piesa”, tot ce e în afara conturului piesei, văzut de sus,
dispare. Ținut în browser (`cncvs2.vedere3d-doar-piesa`, implicit „Cu placa”). Comutatorul se vede doar pe o foaie cu un
model 3D sau un relief; pe „Tăiat”, doar pe foaie (un dop e deja singur). E doar vedere: documentul și programul nu se
schimbă.

- **Conturul văzut de sus** (masca, `src/app/doarPiesaCalcul.ts`, pur):
  - la un **model 3D**, celulele câmpului în care rețeaua există (nu cele puse la baza modelului fiindcă rețeaua lipsește),
    deci chiar silueta piesei; la o felie (ADR 0394), doar unde rețeaua trece de fundul feliei, ca la conturul ei;
  - la un **relief**, tot chenarul lui, cu toate straturile: relieful n-are „în afară” (o celulă fără strat stă la planul
    zero și face parte din piesă). Un relief făcut dintr-un model cu „Fă relief din model” are deci chenarul întreg; dacă
    owner-ul vrea și acolo silueta, se ia din stratul conservativ (golurile lui), ca o felie mică.
- **Piesele 2D de pe aceeași foaie** se ascund odată cu placa: conturul lor e o linie de tăiere, nu o suprafață a piesei 3D,
  iar arătate „cu placa” ar fi lăsat blocul în jurul piesei 3D unde o înconjoară. Ce cade înăuntrul conturului unei piese 3D
  se vede oricum. Se revine cu „Cu placa”.
- **Cum se vede:** pe „Modelul” dispar fața plăcii, pereții ei și ai golurilor; rămân relieful și modelul, tăiate la mască,
  cu pereți de la margine până la baza lor. Pe „Tăiat”, lemnul simulat din interiorul conturului, cu pereți de la suprafața
  tăiată până la fundul plăcii (blocul din jur dispare; fereastra fină de 0,1 mm, la fel). La margine, o celulă din afară
  de lângă piesă ia vârful celui mai înalt vecin din piesă, ca suprafața să nu coboare pe jumătatea de celulă dintre centre.
  Cât masca unui model încă se încarcă, „Tăiat” (și „Modelul”) arată placa întreagă.
- **Completare din 26.12.2026 (felia 20.1↑l-2), după recenzie:**
  - **Baza pereților pe „Modelul”** e zero-ul piesei (baza modelului 3D; planul zero al reliefului), sau cea mai joasă
    valoare dacă e sub el. Cea mai joasă valoare singură e peste bază când amprenta e plină (o plăcuță fără goluri) sau
    relieful are `baza` > 0, și atunci fundul piesei lipsea.
  - **Un model fără rețea** (ștearsă din browser) sau cu câmpul căzut e, pe „Tăiat”, tot chenarul lui (mărimea din
    `marime`), cu o notă în stare; înainte, vederea rămânea goală sau cu placa întreagă fără explicație.
  - **Masca se face doar cât „Doar piesa” e ales**, pe un octet (textură R8), nu la fiecare încărcare.
  - **Vederea 3D nu se deschide cât ține un mod al pânzei** (locurile urechilor, încrucișările, imaginea de pe foaie,
    bagheta), cu motivul spus, iar un mod pornit din panou cu vederea deschisă o închide.
  - **Pânza nu mai păstrează ultimul cadru** al unei vederi când placa nu se poate simula (o foaie fără tăieturi).
- **Completare din 27.12.2026 (felia 20.1↑l-3), după a doua recenzie:** alegerea „Doar piesa” doar adaugă lucru: nu
  anulează și nu reia un câmp în calcul (regula din 20.1↑d-4). Măștile alese după încărcare se fac separat, din câmpul
  ținut; o încărcare în curs și le face la capăt. Cât un relief sau un model încă se încarcă, „Modelul” arată placa
  întreagă. Eroarea unui element nu mai strică celelalte modele, iar refuzul dat cât ține un mod nu rămâne după el.
- **Completare din 27.12.2026 (felia 20.1↑l-4), după a treia recenzie:**
  - controlerul măștilor se face în efect, nu la prima randare: sub `StrictMode` (dezvoltare) curățarea de montare îl
    anula, iar „Doar piesa” ales după încărcare nu mai făcea nimic (proba `test/e2e/vedere3d.dezvoltare.spec.ts`, în
    serverul de dezvoltare);
  - un relief a cărui încărcare a căzut primește și el un slot cu motiv, deci comutatorul se aplică; se încearcă din nou;
  - o încărcare pornită merge până la capăt și dacă se trece pe „Tăiat”: câmpul nu se mai face de două ori;
  - o cerere de mască se ține după slot, nu după loc. Un job de mască pornit nu se anulează la o schimbare a foii, doar
    la închiderea vederii: rezultatul se aruncă, iar câmpul rămâne în memorie.
- **Probele:** `test/unit/vedere3d.doarPiesa.test.ts` (masca, grila foii, pereții, pe hârtie),
  `test/e2e/model3d.doarPiesa.spec.ts` (o prismă cu baza triunghi: în afara ei fundal, pe ambele vederi; pereții; ținut
  după reîncărcare; chenarul unui relief; o plăcuță cu amprenta plină; un relief cu bază; rețeaua ștearsă din browser;
  o foaie goală), `test/e2e/vedere3d.suprapuneri.spec.ts`, `relief.contur.spec.ts` și `imagini-foaie.spec.ts` (banda și
  modurile). Otrăvurile: `test/otravuri/20.1l.py`.

### 9. Oracolul și probele (întrebarea 4)

- **`test/oracles/model3d.ts`**, fără niciun import din `src/`, scris înaintea nucleului, într-un commit al lui:
  - cititorul lui de STL (binar și ASCII) și așezarea lui (matricea din față, unghiuri, scară);
  - **drop-cutter-ul exact pe triunghiuri** (vârfuri, muchii, fețe), pentru plată, bilă, V și toroidală;
  - judecata unui program: pe fiecare mișcare de tăiere, cu 16 sub-eșantioane, vârful frezei nu stă sub CL-ul exact
    (**nicio scobitură**), iar în material (simulatorul din oracolul reliefului) freza nu ia niciodată mai mult decât
    pasul pe trecere; adaosul degroșării rămâne, în 3D;
  - surplusul măsurat față de marginea de pe hârtie, (1,5–2) × celula × panta;
  - zona: nicio mișcare de tăiere în afara ei, după regula marginii.
- **Pe hârtie:** treptele (terase la cote știute: CL-ul plat pe terasă, pe muchie și lângă perete; bila la piciorul
  treptei), semisfera (CL-ul între sfera înscrisă în plasă și sfera adevărată, s5 §4.3), planul de 45° cu V90 (cazul
  limită), un tetraedru.
- **Controalele negative**, care trebuie să cadă: eșantionarea în nod (peretele de 0,01 mm: 5 mm); drop-cutter-ul fără
  muchii sau fără fețe; grila fără raza frezei; rotunjirea în jos a câmpului; fața greșită (modelul întors).
- **Invarianta 4** judecă în poartă orice program cu model.
- **Determinismul:** câmpul și programul, aceleași în Node și în Edge, pe 1 și pe N fire.
- **Fără modele, programul de azi, octet cu octet** (corpusul CAM, aurul plăcilor, cele 8 posturi).
- **Otrăvurile**, pe fiecare felie, în clonă.

### 10. Feliile (întrebarea 2)

| Felia | Ce aduce | Ce încerci |
|---|---|---|
| 20.1↑a | Oracolul (`test/oracles/model3d.ts`) și contractul (ADR 0351): rețeaua canonică, așezarea, câmpul; cazurile pe hârtie, controalele negative | raportul (nimic în aplicație) |
| 20.1↑b | Nucleul (`src/model3d/`): cititorul STL, rețeaua și amprenta, așezarea, câmpul conservativ pe benzi, workerul modelului; corpusul Python al STL-ului | cifrele pe un STL mare (sonda) |
| 20.1↑c | Documentul v38 (forma `model`), baza `cncvs2-modele`, „Importă…” cu fereastra „Model 3D”, modelul umbrit pe planșă, secțiunea Modelul | un STL pe planșă |
| 20.1↑d | Finisarea și degroșarea pe model (cusătura câmpului, rolul „Model 3D”, rândurile exportului), invarianta în poartă, „Modelul / Tăiat” | treptele și semisfera, simulate |
| 20.1↑e | OBJ și 3MF, cu corpusurile lor | un OBJ, un 3MF |
| 20.1↑f | Zonele (dreptunghi, vectori, conturul modelului, sărirea zonei din jur, nivelul din jur), pe modele și pe reliefuri | o finisare doar pe o parte a modelului |
| 20.1↑g | Decuparea 3D („De la Z”, conturul siluetei, punțile, intrările), „Fă conturul vector” | piesa sculptată, decupată, simulată |
| 20.1↑h | Fișa plăcii 20 (`docs/etape/placa-20.md`): STL-ul în trepte și semisfera, cu cotele prezise | placa, tăiată de owner |
| 20.1↑i | 3DS, VRML, DXF 3D; „Fă relief din model” | un fișier vechi; modelul ca strat de relief |
| 20.1↑j | STL-ul mare (1–5 M de triunghiuri): timpul și memoria măsurate, plafonul | un model mare |

O felie cu schemă nouă (c; f și g, dacă zona și `deLa` nu încap în v38) își cere numărul sesiunii principale.

### 11. Mărimea

- **Pornirea:** cel mult +0,5 kB pe toată linia (forma `model` în validatorul ușii, acțiunile); judecata fină vine la
  cerere. Rămân 7,1 kB.
- **Totalul:** ~40–55 kB pe toată linia: workerul modelului cu cititoarele (~14 kB), fereastra cu desenul 3D al
  rețelei (~12), panoul și planșa (~6), zonele și decuparea în workerul CAM (~8), cititoarele vechi (~8). Workerul CAM
  nu primește cititoarele. Fiecare felie spune în raport cât adaugă.

## Întrebările (recomandarea întâi; răspunsurile owner-ului: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a)

Variantele care pot sta împreună sunt deja opțiuni în decizie (fețele și unghiurile libere, scara uniformă sau pe axe,
locul pe Z, precizia, cele patru zone, marginea zonei, „De la” automat sau scris). Întrebări rămân doar alegerile care
se exclud.

1. **Ce e modelul în proiect.**
   - **a) Un element nou al piesei, `model`, care ține rețeaua** (recomandat): se poate reașeza oricând (altă față, altă
     scară, altă precizie), se taie din triunghiurile adevărate, iar „Fă relief din model” rămâne la îndemână.
   - b) La import devine direct un strat de relief: fără schemă nouă și cu tot ce are relieful, dar așezarea e bătută
     în cuie la import, iar pereții verticali devin pante de o celulă.
2. **Ordinea feliilor.**
   - **a) Întâi ce se poate tăia:** STL, apoi finisarea și degroșarea, apoi OBJ și 3MF, zonele, decuparea, placa,
     formatele vechi (recomandat).
   - b) Întâi toate cele șase formate, CAM-ul după.
   - c) Zonele și decuparea înaintea lui OBJ și 3MF (placa mai devreme).
3. **Cât de mare poate fi un model.**
   - **a) 5 M de triunghiuri, 300 MB** (recomandat): de 3,6 ori cât cel măsurat în sondă; se măsoară în 20.1↑j.
   - b) 2 M, 100 MB: sigur pe orice laptop, dar o scanare 3D obișnuită nu mai încape.
   - c) 10 M, 500 MB: indexul și rețeaua trec de 1 GB în memorie.
4. **Oracolul modelelor.**
   - **a) Îl scriu eu, înaintea nucleului,** din s5 și din hârtie, într-un commit separat, fără importuri din `src/`
     (recomandat; fără cost în plus).
   - b) Îl scrie un agent, într-o clonă fără `src/model3d/` și `src/cam/`: independența e mai tare; ~0,4–0,6 M de
     tokeni, ~1 oră.
5. **Martorul cititoarelor de fișiere.**
   - **a) `trimesh` (MIT) în venv-ul oracolelor Python și în CI** (recomandat): fiecare fișier al corpusului e recitit
     de el și comparat cu hârtia; cere acordul pentru descărcare (`pip`), ca la ezdxf și PyMuPDF.
   - b) Fără bibliotecă nouă: doar valorile pe hârtie și cititorul propriu al oracolului (STL); OBJ, 3MF și cele vechi
     rămân fără martor străin.
6. **Unde stau zonele.**
   - **a) Pe operație, pentru modele și pentru reliefuri** (recomandat): aceeași fișă, aceleași probe; atinge și linia
     reliefului, deci se anunță întâi.
   - b) Doar pe modele, deocamdată; reliefurile le primesc când o cere linia lor.
7. **Decuparea 3D.**
   - **a) Un rol al modelului, cu silueta refăcută la fiecare export,** plus „Fă conturul vector” pentru cine vrea s-o
     editeze (recomandat).
   - b) Doar „Fă conturul vector” și un profil obișnuit cu „Începe de la Z”: mai puțin cod, dar conturul rămâne în
     urmă când modelul se mută sau se scalează.
8. **Placa 20: materialul și frezele.**
   - **a) Ca placa 18:** MDF de 18 mm, T1 plată Ø6 (degroșarea și decuparea), T2 bilă Ø6 (finisarea); treptele de
     3 mm, semisfera R15 (recomandat).
   - b) Altceva (scrie materialul, grosimea și frezele).

## Implementarea (20.1↑b): nucleul

Gata pe 29.11.2026, fără interfață și fără document nou (vin în 20.1↑c). Aplicația construită nu se schimbă: nimic din
ea nu importă încă nucleul, deci pornirea și totalul rămân cum erau.

- **`src/model3d/`** (regula de import `model3d-doar-model-geom`: doar geometria, modelul documentului și trigonometria
  proprie, `src/sim/unghi.ts`):
  - `retea.ts`: rețeaua canonică, octeții „CVM1”, amprenta, cutia; plafoanele (5 000 000 de triunghiuri, 300 MB);
  - `stl.ts`: cititorul STL. ASCII-ul se parcurge pe octeți, rând cu rând, fără un text cât fișierul. Refuzurile sunt
    `format`, `prea-mare` (judecat din antetul binarului, înaintea citirii) și `fara-triunghiuri`;
  - `asezare.ts`: pașii 1–5 pe fiecare vârf, în ordinea din ADR 0351 §2, fără o matrice compusă: cele 24 de așezări
    drepte, unitatea, oglindirea și scara ies la bit ca în oracol; unghiurile libere, la 10⁻⁹ mm de el;
  - `camp.ts`: grila și câmpul conservativ. Triunghiul se taie cu fâșia rândului, apoi cu fiecare coloană; maximul se
    rotunjește în sus la Float32. Se calculează pe benzi de rânduri, fără rețeaua așezată ținută în memorie (72 de
    octeți pe triunghi ar fi 360 MB la plafon): fiecare vârf se așază din nou la fiecare bandă.
- **Workerul modelului** (`src/jobs/lucratorModel.ts`, `calculModel.ts`, `bazinModel.ts`), fără stare (ADR 0015): cererea
  `citeste` (fișierul → rețeaua, amprenta, triunghiurile scoase, cutia) și cererea `camp` (rețeaua, așezarea, celula,
  rândurile [j0, j1) → banda). Refuzurile așezării, ale grilei și ale benzii sunt date, nu erori.
- **Probele** (scrise înaintea nucleului), judecate de oracolul din 20.1↑a: `test/unit/model3d.nucleu.test.ts` (13) și
  `test/unit/model3d.corpus.test.ts` (5).
- **Corpusul Python** (`test/oracles-py/model3d_corpus.py`, `test/fixtures/model3d/`, verificat și în CI, cu
  `trimesh` 5.2.2 în `requirements.txt`): 8 fișiere citite și 4 refuzate; a treia implementare a rețelei canonice și a
  amprentei; cutia, aria și volumul de pe hârtie, cerute lui `trimesh`; 22 de așezări, cu matricele lui `trimesh`; 4 256
  de puncte de pe suprafața așezată, sub care câmpul nu are voie să fie. **Un caz nou = fișierul în generator, cu
  valorile lui pe hârtie, apoi `test/fixtures/model3d/` regenerat și comis.**
- **Măsurat** (Node, un fir, containerul de lucru): o rețea de 980 000 de triunghiuri (49 MB) se citește în 0,08 s,
  amprenta 0,10 s, câmpul la 0,1 mm (2000²) 1,8 s; una de 4 500 000 (225 MB): 0,36 s, 0,41 s și 4,6 s.
- **Nedovedit încă:** amprenta câmpului în browser față de Node (vine cu proba e2e din 20.1↑c; nucleul are doar
  + − × ÷, comparații și trigonometria proprie).

## Implementarea (20.1↑c-5): documentul v38

Gata pe 30.11.2026, fără interfață (importul pe planșă vine în 20.1↑c-7). Numărul v38 l-a dat sesiunea principală, după
v37 (relieful, `reteta`). Contractul formei, precizat aici, ca oracolul (`test/oracles/document.ts`, partea v38) să-l citească
de aici, nu din cod:

- **Forma:** `{ tip: 'model', retea, fisier, triunghiuri, cutie, asezare, celula, marime }`, pe un nod `element`.
  - `retea`: amprenta rețelei canonice (ADR 0351 §1), 64 de cifre hexazecimale mici.
  - `fisier`: numele fișierului importat, un text de 1 … 200 de caractere (numele elementului rămâne `nume`).
  - `triunghiuri`: un întreg în [1, 5 000 000] (§2, plafonul).
  - `cutie`: `{ min, max }`, câte trei numere finite, cu min ≤ max pe fiecare axă: cutia rețelei în unitățile fișierului.
  - `asezare` (ADR 0351 §2), fiecare câmp opțional, lipsa = valoarea neutră: `unitate` (mm / inch / cm / m), `fata` (cele 6),
    `tura` (0 … 3), `unghiuri` (trei numere finite în ±36 000), `oglX` și `oglY` (boolean), `scara` (trei numere finite în
    (0, 10 000], ca plafonul scării unui nod).
  - `celula`: ca a unui relief, în [0,001, 100] mm.
  - `marime`: mărimea rețelei așezate (mm, cu colțul de jos în originea elementului, ADR 0351 §2.6), trei numere finite în
    [0, 10 000]; ⌈marime[0] / celula⌉ și ⌈marime[1] / celula⌉ cel mult 8192. E o dată derivată din rețea și din așezare,
    ținută ca planșa să arate chenarul și fără octeți; o așezare nouă o scrie din nou, odată cu calculul.
  - Câmpurile necunoscute ale formei, ale cutiei și ale așezării se păstrează.
- **Matricea compusă** a elementului e o similitudine, ca la relief.
- **Nicio operație nu referă un model** la v38: finisarea și degroșarea lui vin cu felia 20.1↑d (lărgesc doar judecata
  operației, fără câmp nou). Un model nu e un contur: tăierea, ușile vectorilor, plăcuțele, cotele și CAM-ul 2D îl sar
  (`faraContur`, `src/model/document.ts`), ca pe relief.
- **Scalarea din mânere** e doar uniformă: înmulțește scara așezării și mărimea, cu celula neschimbată și grila în plafon;
  pe o axă sau înclinată, refuzul `model-neuniform` (scara pe axe e a panoului).
- **Migrarea v37 → v38** schimbă doar numărul; un v37 cu forma `model` e refuzat, cu motiv.
- **Probele:** cazurile pe hârtie `VALIDE_V38` / `REFUZATE_V38` (`test/oracles/document.cazuri.ts`, 6 valide și 27 de
  refuzuri), `test/unit/document.v38.oracol.test.ts`, corpusul de aur la v38 (piesa „Vaza”).

## Implementarea (20.1↑c-6): rețeaua în fișierul `.cvs2`

Gata pe 30.11.2026. Felul nou de resursă `model` al fișierului proiectului (ADR 0370 §3): octeții canonici „CVM1” ai rețelei
(ADR 0351 §1), sub `resurse/modele/<amprenta>.cvm`, cu amprenta lor SHA-256 verificată la deschidere, ca la celelalte
resurse. „Salvează ca fișier…” strânge rețelele pe care le numește documentul (o rețea lipsă din browser se numără la
„lipsă”), „Deschide un fișier…” le pune în baza modelelor, iar „Fără imagini și reliefuri” le lasă și pe ele afară (eticheta
bifei rămâne a liniei Proiectelor). Corpusul (`scripts/cvs2-corpus.ts`) și oracolul Python (`test/oracles-py/cvs2_fisier.py`)
au rețeaua unui triunghi, cu octeții pe hârtie.

## Implementarea (20.1↑c-7): modelul pe planșă

Gata pe 30.11.2026. „Importă” din fereastra „Model 3D” pune piesa (`pregatitModel`, `src/app/modelImport.ts`): un singur
element de forma `model`, fără operații, cu așezarea scrisă doar din câmpurile scrise (o valoare implicită nu intră în
document), colțul de jos al rețelei așezate în originea elementului; rețeaua se păstrează în baza modelelor înaintea
importului. Pe planșă, modelul se desenează ca relieful: imaginea umbrită văzută de sus, din câmpul conservativ, la celula
previzualizării (cel mult 1024 pe latură), sub vectori, cu chenarul elementului (`src/app/modelDesen.ts`; calculul, la
cerere, în `modelDesenCalcul.ts`: rețeaua citită din bază, `reteaDinOcteti`, apoi workerul modelului). Fără rețea în
browser, planșa arată doar locul, punctat. Desenul vine cu bucata reliefurilor foii (`ReliefuriFoii`), adusă la cerere
doar când foaia are un relief sau un model (`areReliefSauModel`): pornirea nu crește. Panoul Proprietăți are secțiunea
Modelul 3D, doar de citit (fișierul, triunghiurile, mărimea așezată, precizia). Amprenta: rețeaua din baza browserului are
SHA-256 egală cu cea făcută în Node din același fișier (proba e2e); câmpul, cu aceeași rețea și aceleași operații (+ − × ÷ √),
se compară Node = browser odată cu tăierea lui (20.1↑d), unde intră în program.

## Documentul (v40), felia 20.1↑d

Numărul l-a dat sesiunea principală (05.12, rezervat liniei); următorul liber e v41. Contractul, ca oracolul documentului
(`test/oracles/document.ts`, partea v40) să-l citească de aici:

- **Finisarea și degroșarea** (v29, v30) pot referi, pe lângă reliefuri, elemente de forma `model`, și amândouă în aceeași
  operație. Valorile lor rămân cele de la v29 și v30 (unghiul, marginea, planul zero, adaosul): **niciun câmp nou**.
- **Orice altă operație** care referă un model e refuzată („doar finisarea și degroșarea taie un model”); o finisare care
  referă un contur rămâne refuzată („nu e un relief sau un model 3D”).
- **Migrarea v39 → v40** schimbă doar numărul. Un v39 cu o operație pe un model nu e un v39 valid (la v39 nicio operație nu
  taie un model): migrarea îl refuză, cu motiv, ca să nu-l facă v40 pe tăcute.
- **De ce o versiune nouă fără câmp nou:** o aplicație v39 refuză orice operație pe un model („modelele nu se taie încă”); cu
  v40, un document tăiat pe model îi spune „scris de o versiune mai nouă”, nu un refuz greșit.

## Implementarea (20.1↑d-1): cusătura câmpului în CAM

Gata pe 05.12.2026, fără interfață (rolul „Model 3D”, rândurile exportului și câmpul adus workerului CAM vin în 20.1↑d-2).

- **`ReliefCam.conservativ`** (`src/cam/reliefFinisare.ts`): `z` e deja câmpul conservativ pe celulă, deci `pregateste` îl ia ca
  atare (rotunjit în sus la Float32), la celula lui, fără diviziunea reliefului; restul (liniile, cotele segmentelor, treptele,
  adaosul, marginea, bazinul cotelor, cu flagul dus în loturi) e codul de azi.
- **`reliefDinModel`** (`src/cam/modelCam.ts`, pur): câmpul modelului (NaN fără rețea) → `ReliefCam`. Matricea compusă a
  elementului e o similitudine cu scara s: celula și **înălțimile** se scalează cu s (modelul e scalat ca un întreg). Z-ul se
  mută ca la relief: cu `planZero`, baza modelului la −planZero; fără el, vârful la fața plăcii. O celulă fără rețea stă la
  baza modelului.
- **Resursele CAM-ului** (`ResurseRelief`, `src/relief/resurse.ts`) țin și câmpurile modelelor, după `cheieCampModel` (rețeaua,
  așezarea, celula; începe cu „model:”). `programDinDocument` refuză, cu motiv, un model al cărui câmp lipsește. Lista
  operațiilor reliefului de pe foaie (`finisariFoaie`, `degrosariFoaie`) primește și modelele; `modeleFinisare` le spune pe
  cele care trebuie aduse.
- **Probele:** `test/unit/model3d.finisare.test.ts`: finisarea pe treptele și pe semisferă, cu bila, plata, toroidala și V-ul,
  rotite, oglindite, mutate și scalate, judecată de oracol pe triunghiurile adevărate ale rețelei (nicio scobitură, podeaua,
  pasul pe material, rapidele); degroșarea pe semisferă, cu adaosul în 3D (`judecaDegrosarea`); planul zero. Documentul v40:
  `test/unit/document.v40.oracol.test.ts` (scrisă întâi, roșie pe aplicația v39), cazurile `VALIDE_V40` / `REFUZATE_V40`,
  corpusul de aur la v40 (vaza degroșată și finisată).

## Implementarea (20.1↑d-2): modelul se taie din aplicație

Gata pe 05.12.2026.

- **Câmpul pe firul principal** (`src/app/campuriModel.ts`, adus la cerere): pentru fiecare model degroșat sau finisat pe foaie
  (`modeleFinisare`), rețeaua se citește din baza modelelor, câmpul conservativ se face în workerul modelului (cererea `camp`,
  toată grila, la celula și așezarea din document) și se pune printre resursele CAM-ului, sub `cheieCampModel`. Resursele
  exportului, ale traseului și ale simulării trec printr-un singur loc (`resurse`, `src/ui/actiuniExportCalcul.ts`). O rețea
  lipsă sau octeții stricați nu dau nimic: lucrarea refuză atunci, cu motivul rețelei lipsă.
- **Rolurile:** o piesă doar cu modele (sau cu modele și reliefuri) primește rolurile reliefului, finisarea și „Relief 3D”
  (`analiza`, `src/model/rol.ts`); cu un contur alături, rolurile contururilor, ca la relief.
- **Rândurile exportului** iau celula și centrul modelului, ca la relief (`src/app/ExportConectat.tsx`).
- **Probele:** `test/unit/model3d.campuri.test.ts` (câmpul celulă cu celulă față de `campConservativ`, două așezări, rețeaua
  lipsă, octeții stricați, programul), rolurile în `model3d.program.test.ts`, vaza din corpusul de aur trecută prin lucrare,
  e2e-ul din `test/e2e/model3d.spec.ts` (STL → „Relief 3D” → fereastra exportului → G-code, nimic sub baza modelului).
- **Corpusul de aur:** vaza v40 se taie până la fundul plăcii (18 mm), ca în §3; înainte avea 26 mm, iar lucrarea o refuza.

**După recenzia independentă a feliei** (rularea 47527826310, 05.12), trei reparații, în aceeași felie:

- **Grila e a rețelei.** Rândurile cerute workerului se luau din `marime` din document, iar workerul își face grila din
  rețeaua așezată; după o scalare din mânere cele două pot da alt număr de rânduri (20 → 22 mm cu celula 0,5), deci un
  rând în plus dădea „rețeaua nu e în acest browser”, iar unul în minus un câmp fără rând. Acum firul principal face grila
  din cutia rețelei așezate (`cutieAsezata`, ca workerul), iar fiecare răspuns se verifică (nx, ny, rândurile, numărul
  valorilor); altfel, motivul. `marime` din document doar se arată.
- **Numele rolului: „Model 3D”** pe o piesă doar cu modele (`doarModele`, `src/model/rol.ts`; cheia
  `export.latura.model3d`), în ambele limbi, cu nota din panou și manualul, cum cere §4. Pe un relief rămâne „Relief 3D”.
  Recomandarea liniei (un singur nume, „Relief 3D”, pe amândouă) rămâne la owner. **Schimbat în 20.1↑g (12.12):** owner-ul
  a ales „Relief 3D” pentru amândouă.
- **Câmpul pe benzi, ținut în memorie, cu anularea.** Câmpul se cere pe benzi de 256 de rânduri, câte cel mult 4 deodată
  (`hardwareConcurrency − 1`), fiecare cu termenul ei; se ține pe firul principal, după `cheieCampModel`, cât încape în
  320 MiB (un câmp de 8192² încape singur), iar cererile deodată pentru același câmp îl așteaptă pe cel început. Semnalul
  exportului, al traseului, al simulării și al potrivirii ajunge la fiecare cerere a workerului; un calcul anulat de toți
  cei care îl așteptau pleacă din memorie, iar anularea ajunge la cine a cerut ca `CalculAnulat`. Un worker căzut sau peste
  termen, ori o grilă refuzată, intră în resurse cu motivul lui (`motivCamp`), iar lucrarea îl spune („câmpul modelului „…”
  nu s-a putut face: …”), nu „rețeaua lipsește”.
- **Rămâne pentru mai târziu:** memoria ținută în browser, lângă rețele (IndexedDB), ca un câmp să nu se refacă după o
  reîncărcare. Azi trăiește cât pagina.

## Implementarea (20.1↑d-3): modelul în vederea 3D

Gata pe 05.12.2026 (la „continua cu 20.1↑d-3” al owner-ului).

- **„Modelul / Tăiat”** apare și pe o foaie cu un model 3D (§8): modelul stă în vederea modelului ca un relief, în golul lui
  din placă, cu vârful la fața plăcii, desenat din **câmpul lui conservativ** (`campModelVedere`, din aceeași memorie ca a
  CAM-ului): se vede ce poate tăia freza de sus, nu dedesubturile. Celulele fără rețea stau la baza modelului, iar
  înălțimile se scalează cu elementul, ca în `reliefDinModel`. Textura e pură (`texturaCampModel`,
  `src/app/modelVedere3d.ts`): o grilă prea mare pentru placa video se reduce cu factorul relieful, dar cu **maximul**
  blocului (desenul nu coboară sub câmp), cu valorile rotunjite în sus la Float32.
- **Stările:** rețeaua lipsă din browser are textul ei; un câmp care n-a ieșit dă motivul, cu numele fișierului. O mutare
  nu face din nou textura; o scalare (care schimbă așezarea modelului), da.
- **Din recenzia lui d-2:** după o bandă căzută a câmpului, celelalte nu se mai cer, iar cele pornite deodată primesc
  anularea (un semnal al calculului, legat de al apelantului); proba „grila e a rețelei” golește memoria la fiecare pas.
- **Probele:** `test/unit/model3d.vedere.test.ts` (textura pe hârtie și pe un câmp la întâmplare), `model3d.campuri.test.ts`
  (banda căzută), `test/e2e/model3d.vedere.spec.ts` (treptele: vârful la față, terasa de margine la −9, mărirea din mânere
  și anularea ei cu vederea deschisă, mutarea, rețeaua lipsă). Otrăvurile `test/otravuri/20.1d-3.py`: 15 / 18 prinse;
  martorul scapă; M07, M08 și M18 sunt practic echivalente azi (mânerele scalează așezarea, nu matricea elementului; anularea
  internă vine doar fără niciun așteptător).

## Implementarea (20.1↑d-4): mărunțișurile recenziei lui d-3

Gata pe 05.12.2026 (la „continua cu 20.1↑d-4” al owner-ului; recenzia 47561256756 a sesiunii principale).

- **Încărcarea nu se mai ia de la capăt la o editare care nu atinge modelele:** vederea reia încărcarea doar când locurile,
  formele (după obiect) sau scările reliefurilor și modelelor se schimbă (`aceleasiModele`, `src/app/modelVedere3d.ts`); o
  mutare sau o rotire doar redesenează. Înainte, orice schimbare a documentului anula calculul în curs, iar când vederea era
  singura care îl aștepta, câmpul ieșea din memorie: pe un model mare, cât editezi, n-ar fi ieșit deloc.
- **Un câmp căzut se încearcă din nou**, ca în CAM: un model 3D cu rețeaua lipsă sau cu un motiv intră iar la încărcare
  (`deIncarcat`) la schimbarea următoare a documentului (o rețea adusă între timp), **o singură dată pe schimbare**: vederea
  ține minte documentul la care a încercat ultima dată. Prima variantă, cu o dependență a efectului care urma starea, se
  relua singură fără sfârșit (1 038 de citiri ale bazei în trei secunde; recenzia 47563837504). **Cât o încărcare e în
  curs, reîncercarea n-o anulează** (a doua recenzie, 47564848157: cu un model căzut pe foaie, o editare lua de la capăt
  calculul altuia): vine la capătul ei, o dată, doar pentru modelul căzut, dacă documentul s-a schimbat între timp. Un relief cu straturile lipsă rămâne cum
  e până i se schimbă forma.
- **Numele fișierului din motiv** trece prin `t()` (`editare.3d.model.motiv-fisier`), cu ghilimelele fiecărei limbi. Motivul
  câmpului însuși (`motivCamp`) rămâne în română, ca în CAM.
- **Probele:** `model3d.vedere.test.ts` (aceleași modele, ce se încarcă), `model3d.vedere.spec.ts` (rețeaua adusă înapoi
  cu un import, apoi cu o mutare, după trei secunde fără reîncercare; fără nicio schimbare, starea rămâne „lipsă” și baza nu se
  mai citește; o editare cât un model se calculează, încetinit anume, și altul e căzut: o singură pornire a calculului, apoi
  cel căzut se încearcă; 7 / 7). Otrăvurile `test/otravuri/20.1d-4.py`: 13 / 13 prinse (N11 bucla, N12 anularea în curs,
  N13 reîncercarea de la capăt), martorul scapă. M08 din `20.1d-3.py`, mutată pe `deIncarcat`: prinsă.

## Implementarea (20.1↑e): OBJ și 3MF

Gata pe 07.12.2026 (din tabelul de mai sus, fără decizie nouă; pornită la „ok, continua” al owner-ului, transmis de
sesiunea principală).

- **Cititoarele proprii** (§5), cu contractul exact în ADR 0351 §1: `src/model3d/obj.ts` (vârfurile și fețele, indicii
  negativi, evantaiul; liniile și punctele sărite, numărate) și `src/model3d/trimf.ts` (partea de model a unui 3MF: articolele
  construcției, componentele în adâncime, transformările din interior spre afară, unitatea fișierului în mm, suporturile
  sărite; un DTD refuză fișierul, deci garda entităților nu mai trebuie).
- **Arhiva 3MF o desface fereastra** (`src/app/citireModel.ts`, cu cititorul `.zip` al aplicației): regula de import a lui
  `src/model3d/` nu lasă cititorul de arhive acolo, iar workerul primește doar partea de model. Fereastra „Model 3D” și cea
  a vectorilor citesc ambele formate; unitatea unui 3MF e cea din fișier (alegerea ei, oprită); ce s-a sărit se spune.
- **Martorii** (răspunsul 5): OBJ-ul îl recitește `trimesh`; încărcătorul 3MF al lui `trimesh` cere `lxml` și `networkx`,
  care nu sunt în venv-ul oracolelor, deci 3MF-ul îl recitește un al doilea cititor din biblioteca standard (ElementTree),
  iar `trimesh` dă doar aria și volumul. Cubul și tetraedrul au aceeași amprentă în STL, OBJ și 3MF.
- **Probele:** corpusul (`model3d_corpus.py`: trei OBJ, trei 3MF, șase refuzate), `model3d.corpus.test.ts`,
  `model3d.formate.test.ts` (cazurile de margine), `model3d.formate.spec.ts` (3 / 3). Otrăvurile `test/otravuri/20.1e.py`:
  21 / 21 prinse (F14 și F19 după probele întărite), martorul scapă.
- **Nedovedit:** un fișier real al owner-ului în fiecare format (se redeschide aici, cu cazul lui în corpus). Până la
  20.1↑e-2, un 3MF cu extensia de producție (părți de model în alte fișiere ale arhivei) se refuza; de atunci se citește.

## Implementarea (20.1↑e-2): reparațiile recenziei

Gata pe 07.12.2026, la cererea sesiunii principale, după recenzia lui 20.1↑e (47855819496: nimic important, mărunțișuri):

- **Extensia de producție** (Bambu Studio, OrcaSlicer): fereastra dă workerului și celelalte părți de model ale arhivei
  (`.model`, după cale); o componentă sau un articol cu `p:path` ia obiectul din partea arătată, nu pe cel cu același id
  din partea principală (înainte, prefixul se arunca: refuz, ori, cu id-ul potrivit, altă geometrie, pe tăcute). O parte
  lipsă, cu altă unitate sau fără obiectul cerut refuză fișierul.
- **Un număr stricat** al unui vârf (OBJ sau 3MF: `abc`, `NaN`, `Infinity`, un atribut gol) refuză fișierul, cum cere ADR
  0351 §1, nu doar triunghiul lui.
- **Formatul după antet, apoi după nume** (§5): o arhivă ZIP e un 3MF, un STL binar se recunoaște după mărime, „solid” la
  început e un STL text; un `.cvd` rămâne după nume.
- **Plafonul instanțelor:** cel mult 1 000 000 de obiecte puse, cu toate instanțele componentelor (32 de niveluri, câte două
  spre următorul, ar fi cerut 2³² de vizite cu o plasă goală); peste, „prea-mare”.
- **Comentariile XML** nu mai sunt etichete; un DTD scris doar într-un comentariu nu refuză fișierul.
- **„prea-mare” fără număr:** când cititorul nu știe câte triunghiuri are fișierul (mărimea, un STL text, OBJ, 3MF), textul
  nu mai spune „0 triunghiuri” (`import.model.refuz.prea-mare-fisier`).
- **Probele:** `model3d.formate.test.ts` (+9), corpusul (`productie.3mf`, `refuzat-numar.obj`, `refuzat-parte-lipsa.3mf`;
  martorul ElementTree citește și `p:path`), e2e: fereastra „Model 3D” (3MF-ul de producție, 3MF-ul salvat ca `.stl`) și
  fereastra „Vectori” cu OBJ și 3MF (unitatea, refuzurile, arhiva). Otrăvurile `test/otravuri/20.1e-2.py`: 15 / 15 prinse
  (G08 după proba aceluiași id în două părți), martorul scapă.

## Implementarea (20.1↑e-3): mărunțișurile recenziei lui 20.1↑e-2

Gata pe 12.12.2026, la „Poti sa pornesti toate sesiunile eventual cu ce recomandari au ele” al owner-ului, transmis de
sesiunea principală, după recenzia 47897281923 (nimic important, trei mărunțișuri):

- **Un `p:path` spre chiar partea principală** (`/3D/3dmodel.model`) ia obiectul din ea, nu se mai refuză ca „parte care
  lipsește”: arhiva spune calea părții principale, iar drumul aplicației și workerul o dau cititorului (`citeste3mf`, al
  patrulea parametru); un ciclu prin calea ei e tot un ciclu.
- **Textul refuzului 3MF** pomenește și o parte în altă unitate decât modelul (cititorul o refuză așa din 20.1↑e-2).
- **Numerele sunt doar zecimale și finite** (`numarZecimal`, `src/model3d/retea.ts`): în vârfurile OBJ și 3MF și în
  transformările 3MF, `0x10`, `0b11`, `0o7`, `1e999` refuză fișierul, pe care `Number` le primea.
- **Probele:** `model3d.formate.test.ts` (+4, și drumul workerului în Node). Otrăvurile `test/otravuri/20.1e-3.py`: 12 / 12
  prinse (H02 și H06 după probele întărite), martorul scapă; ancorele mutate în `20.1e.py` și `20.1e-2.py`, rulate din nou.

## Implementarea (20.1↑f-1): oracolul zonelor

Gata pe 12.12.2026, cu cuvântul sesiunii principale pentru 20.1↑f (numărul de schemă v45 rezervat; răspunsul 6a al
owner-ului): oracolul întâi, `test/oracles/zone3d.ts`, fără importuri din `src/`, scris din §6 și de pe hârtie:

- **Zona în lume:** `tot`, `dreptunghi` (colțul, laturile, unghiul), `vectori` (poligoane par-impar) și `contur` (pătratele
  celulelor cu rețea, lărgite cu d); distanța cu semn la marginea fiecăreia, direct pe segmente și pe pătrate.
- **Locul permis al centrului frezei** de rază R: `inauntru` (discul în zonă), `centru`, `trece` (discul atinge zona); la
  `contur` cu `inauntru`, pe eșantioanele discului.
- **Judecata:** o tăiere (nu G0) cu vârful sub fața plăcii, eșantionată la 0,05 mm, nu iese din locul permis; nivelul din jur
  (unde câmpul e gol, vârful nu coboară sub nivelul ales); acoperirea (unde orice centru care atinge o coloană e permis,
  lemnul lăsat cu zonă nu stă mai sus decât fără zonă).
- **Probele:** `zone3d.oracol.test.ts` (7, pe hârtie, cu controalele negative). Otrăvurile `test/otravuri/20.1f-1.py`: 15 / 15
  prinse, martorul scapă. Nimic în aplicație.

## Implementarea (20.1↑f-2): zonele, în lucrare

Gata pe 12.12.2026, după oracol: zona în lume, ca lucrarea o primește (`src/cam/zonaRelief.ts`, pur), legată în finisare și
în degroșare (`zona`, parametrul lui `finisareRelief` și `degrosareRelief`). **Documentul nu se schimbă încă** (v45, cu
interfața, în felia următoare).

- **Zona în lume:** inele închise, citite par-impar (găurile sar, insulele din găuri taie din nou), lărgite cu d (conturul
  modelului; 0 la dreptunghi și vectori). Silueta celulelor pline o dau `inelePeCelule` (marginile dintre o celulă plină și una
  goală, legate în inele).
- **Locul permis, exact pe fiecare linie:** liniile finisării sunt drepte, deci pe fiecare locul permis e o reuniune de
  intervale: interiorul, din trecerile dreptei prin muchii, plus (e ≥ 0) sau minus (e < 0) intervalul fiecărei capsule, cu
  e = d − R la „înăuntru”, d la „centru” și d + R la „trece”. La d = 0, exact; la conturul lărgit cu „înăuntru”, o margine de jos
  (poate tăia ceva mai puțin într-un colț concav strâmt, niciodată afară).
- **Liniile tăiate la zonă, după cote:** un punct rămâne doar într-un interval permis, iar două puncte vecine rămân legate doar
  în același interval (segmentul dintre ele e permis tot); legătura la adâncime dintre două bucăți, doar pe un drum permis
  (altfel freza urcă). O zonă fără nimic de tăiat dă programul gol, cu avertismentul. Fără zonă, programul de azi.
- **Nivelul din jurul modelului** (§6) vine cu documentul: ține de celulele goale ale modelului, pe care le știe lucrarea
  modelului (`src/cam/modelCam.ts`).
- **Probele:** `zonaRelief.test.ts` (10): capsula, dreptunghiul la cele trei reguli (și o linie exact pe latură), gaura și
  insula, conturul lărgit, bucățile, inelele celulelor (aria și apartenența); finisarea și degroșarea cu zone, judecate de
  oracol (nicio tăiere afară, nicio legătură peste gaură; înăuntru, cât fără zonă, în săgeata eșantionului simulatorului).
  Otrăvurile `test/otravuri/20.1f-2.py`: 18 / 18 prinse (Y07 după proba liniei pe latură), martorul scapă.

## Forma în document (20.1↑f-3): câmpul `zona`

Pe o finisare sau pe o degroșare (pe alt fel de operație, lucrarea refuză), câmpul opțional `zona`; lipsă înseamnă „tot”
(programul de azi). Numărul schemei e **v44** (dat de sesiunea principală pe 15.12, după v43 al frezelor; rezervat întâi ca
v45):

| Câmp | Valori | Ce face |
|---|---|---|
| `fel` | `dreptunghi`, `vectori`, `contur` | felul zonei (§6) |
| `x`, `y`, `w`, `h`, `unghi` | la `dreptunghi`: colțul, laturile (> 0) și unghiul (°, [0, 360)), în sistemul piesei (înaintea matricei rădăcinii ei, ca nodurile: în lume prin rădăcină și instanță, deci zona se mută, se rotește și se oglindește cu piesa) | dreptunghiul |
| `noduri` | la `vectori`: 1–1 000 de noduri ale piesei, contururi închise (o cale deschisă, un relief sau un model: refuz) | zona par-impar |
| `distanta` | la `contur`: lărgirea, mm, în [0, 1 000] | silueta lărgită |
| `margine` | lipsă (freza rămâne în zonă), `centru`, `trece` | regula marginii |
| `inJur` | lipsă (fundul, ca azi), `nivel`, `fata` | nivelul din jur |
| `nivel` | cu `inJur: 'nivel'`: mm sub fața plăcii, în (0, 1 000] | nivelul scris |

- **Silueta** (`contur`): la un model, celulele cu rețea; la un relief, celulele mai sus decât cea mai joasă (baza lui). Doar
  pe o operație cu un singur model sau relief (două siluete suprapuse, citite par-impar, s-ar anula); altfel, refuz.
- **Nivelul din jur:** celulele goale (la model, fără rețea; la relief, cele la baza lui) primesc în câmpul lucrării nivelul
  ales (−nivel sau 0); freza coborâtă pe câmp nu trece atunci sub el nici deasupra golului, nici lângă el (cât raza frezei).
  `fata` înseamnă „nu coborî lângă model”.
- **Ușa** judecă forma câmpului (felul, valorile cerute de fel, marginile); lucrarea judecă restul (nodurile, felul operației,
  silueta pe mai multe elemente).

## Implementarea (20.1↑f-3)

- **Documentul:** pe ramură, **v43** (`VERSIUNE_SCHEMA`, constanta `DE_LA_ZONA = 42` în `src/model/migrari.ts`): la unire
  devine v45, după v43 al frezelor și v44 al cotelor, prin schimbul mecanic (migrarea, `CAMPURI_NOI_O`, `schema: N` din probe,
  rândul din corpusul de aur). `SchemaZona` (`src/model/schemaDocument.ts`) judecă forma; migrarea v42 → v43 refuză un v42 care
  are deja `zona`. Oracolul documentului are partea v43 (`problemeZonaV43O`), cazurile pe hârtie ZN / ZC și proba ușii
  (`document.v43.oracol.test.ts`); corpusul de aur, finisarea vazei din v40 cu zona `contur` la 2 mm și nivelul 3.
- **Lucrarea:** `zonaOperatiei` (`src/cam/zonaOperatie.ts`, pură) face forma din 20.1↑f-2: dreptunghiul, cu laturile rotite
  în jurul colțului (x, y), prin matricea piesei (`FinisareFoaie.matricePiesa`: a instanței după a rădăcinii); vectorii, prin
  `conturDeTaiat` și `poligon` (arcele sub 0,001 mm), doar contururi închise ale piesei (`FinisareFoaie.vectoriZona`); conturul,
  silueta grilei (`inelePeCelule` pe celulele pline, `reliefElement` dă acum și `gol`), în lume, cu lărgirea `distanta`.
  `cuNivelulDinJur` pune −nivel (sau 0, la `fata`) pe celulele goale, înaintea cotelor, deci și în planurile bazinului.
- **Refuzurile:** zona pe alt fel de operație (`refuzFinisareSiBila`), un nod al zonei lipsă din piesă, o cale deschisă sau un
  model printre vectori, silueta pe mai multe elemente; fiecare cu motivul lui.
- **Probele:** `zonaOperatie.test.ts`: pe hârtie (dreptunghiul rotit și mutat, cercul aplatizat, silueta mutată, nivelul) și
  programul unei semisfere, judecat de oracolul zonelor din 20.1↑f-1 (`judecaZona`, `judecaNivelul`) pe mutările exportate,
  cu martorii (fără zonă și fără nivel, oracolul găsește). Fără zonă, programul de azi, octet cu octet.
- **Fără interfață încă:** panoul, fișa exportului și zona pe planșă vin în 20.1↑f-4.
## Implementarea (20.1↑f-4, 20.1↑f-5): ce s-a făcut altfel decât §6

Consemnate la recenzia zonelor (14.12, făcută de un recenzent separat, cu regulile din `agent.yml`, cât limita contului API
era pusă):

- **Pe planșă** (f-5), zona se desenează doar ca un contur punctat, fără hașură și fără marginea frezei pe care o cere §6;
  zona „contur” (în jurul modelului) nu se desenează deloc. Hașura și marginea frezei rămân de făcut.
- **Feliile laserului** (`feliiLaser`, prin `reliefElement`, ADR 0390 §5) nu țin seama de zonă: laserul feliază modelul
  întreg. Deocamdată voit (zona e a frezei: unde are voie centrul ei); dacă owner-ul vrea feliile doar în zonă, e o felie a lor.

## Implementarea (20.1↑f-6): reparațiile recenziei

Gata pe 14.12.2026, după recenzia zonelor (patru greșeli importante, reproduse cu scripturi), peste `main` adus. Probele
întâi, roșii pe codul dinainte; fără zonă, programul rămâne cum era.

- **Linia care pornește pe o latură** (`interior`, `src/cam/zonaRelief.ts`): punctul de pornire se judeca cu raza spre +x,
  iar trecerile prin laturi săreau t = 0, deci pe latura dreaptă sau de sus, ori spre −x, înăuntru și afară se inversau pe
  toată linia. Acum trecerile se numără pe toată dreapta, de la −∞ (afară), cu aceeași convenție a vârfurilor de pe dreaptă;
  laturile de-a lungul liniei sunt margine (înăuntru), cu vârfurile la un ulp de dreaptă prinse. Zona pe marginea reliefului
  nu mai taie afară, la niciun unghi, iar zona cât relieful, la „centru”, dă programul de fără zonă.
- **Gruparea și degruparea** duc zona: dreptunghiul trece prin matricea care leagă sistemul vechi de cel nou (`zonaPrin`,
  `src/model/zonaMutata.ts`: la grupare, matricea copilului; la degrupare, inversa ei), iar `cuNoduri` redenumește și nodurile
  zonei „vectori”. Când dreptunghiul n-ar mai fi dreptunghi (o întindere inegală sub un unghi), gruparea se refuză
  (`motiv.grupare-zona`); o zonă „vectori” pe alt copil decât operația oprește degruparea (`motiv.degrupare-zona`).
- **„Relief 3D”** dă degroșării zona finisării, ca marginea și planul zero.
- **Rolul personalizat** nu ia zona: se scoate în `model()` și la aplicare (zona e a piesei, ca despărțirea).
- **Probele:** `zonaRelief.margini.test.ts` (6: pe hârtie, 400 de linii la întâmplare din vârfuri și de pe laturi față de
  hârtie, programul cu zona pe marginea reliefului judecat de oracol, zona cât relieful), `zona.grupare.test.ts` (5),
  `zona.roluri.test.ts` (2). Otrăvurile `test/otravuri/20.1f-6.py`: 15 / 16 prinse (Z06 după proba laturii rotite), Z01
  practic echivalentă (schimbă doar partea în care se împinge dreapta, care contează numai pe laturile de-a lungul ei, adăugate
  oricum ca margine), martorul scapă.
- **La renumerotarea pe v45** (după v43 și v44 în `main`): corpusul de aur cu un commit de după unire, ciocnirea migrării pe un
  v44, „versiunea mai nouă” scrisă ca 44 în probe și numele care se ciocnesc cu v43 al frezelor, cum le-a listat recenzia.

## Implementarea (20.1↑f-7): a doua recenzie a zonelor

Gata pe 15.12.2026, după recenzia lui 20.1↑f-6 (un lucru important și un mărunțiș). **Rolul personalizat aplicat pe o piesă
cu zonă îi ștergea zona**: operațiile se construiau doar din șablon, deci finisarea mergea pe tot relieful, fără avertisment;
iar cheia rolului ținea zona, așa că rolul nu se mai recunoștea pe piesă. Acum operația nouă ia zona operației de același fel
a piesei (întâi cu același id), ca rolul de bază, iar cheia scoate zona. Degruparea are motivul ei pentru un dreptunghi care
n-ar mai fi dreptunghi după copil (`motiv.degrupare-zona-forma`). Probele întâi, roșii pe codul dinainte; otrăvurile Z17–Z19
în `20.1f-6.py`, toate prinse (Z18 după proba cheii).

**Ce nu face:** o piesă cu două finisări (sau două degroșări) cu zone diferite, al cărei rol personalizat generează operații cu
alte id-uri decât ale ei, primește zona primei pe toate operațiile de acel fel. Caz-limită, știut la acceptarea lui f-7, lăsat
fără reparație acum.

## Implementarea (20.1↑g): „Relief 3D” și pe modele

Gata pe 12.12.2026, la „mergem cu recomandarile tale si la cele vechi” al owner-ului (12.12, seara), transmis de sesiunea
principală: numele rolului e **„Relief 3D”** și pe o piesă doar cu modele 3D, ca pe un relief (recomandarea liniei din
20.1↑d-2). Schimbă §4 („Model 3D” pe modele):

- În Tăierea, rolul are același nume pe relief și pe model; `doarModele` și cheia `export.latura.model3d` au plecat.
- Nota din panou (secțiunea Modelul), sfatul ferestrei de import și manualul, în ambele limbi, spun „Relief 3D”. Fereastra
  „Model 3D” a importului și alegerea „Vectori / Model 3D” își păstrează numele: sunt felul importului, nu rolul.
- Fără schemă nouă și fără mașină: operațiile și programul, octet cu octet.
- **Probele:** `model3d.program.test.ts` (fără nume aparte, în ambele limbi), `model3d.spec.ts` (rolul și nota, pe un STL
  pus pe planșă). Otrăvurile `test/otravuri/20.1g.py`; E15 și E16 din `20.1d-2.py` au plecat cu codul lor.

## Implementarea (20.1↑h): fișa plăcii 20

Gata pe 14.12.2026, fără schemă și fără cod de aplicație: `docs/etape/placa-20.md`, generatorul și fișierele de aur în
`test/placi/placa-20/` (cele două STL-uri și programele T1, T2), cotele prezise de oracolul simulării în
`test/unit/placa20.test.ts`, octeții în `placa20.aur.test.ts`. Materialul și frezele, ca la placa 18 (8a).

- **Modelele:** treptele, trei terase de 3 mm, late de 10, pe 60 × 60 (cu terase de 5, cât cerea corpusul, freza Ø6 nu
  ajungea pe cea de jos cu peretele păstrat); semisfera R15 pe o bază plată de 50 × 50 (în cutia ei de 30 × 30, bila nu
  încăpea lângă flancul abrupt: rămâneau 1–5 mm de lemn lângă margine).
- **„Precizia” e cea aleasă singură la import (0,05 mm):** pe pante, suprafața finisată stă peste rețea cam două celule în lat
  (2 · c · panta, măsurat la c = 0,05, 0,1, 0,25 și 0,5), puțin peste cifra de lângă pereți de mai jos (o celulă și
  jumătate). La 0,05, pe flancul semisferei, sub ~0,2 mm până la panta 0,9; nicăieri sub rețea. Fișa o spune cu cifrele
  prezise.
- Decuparea 3D nu există încă: modelele rămân în buzunarele lor.

## Implementarea (20.1↑j): STL-ul mare

Gata pe 14.12.2026, fără schemă, fără mașină și fără cod în pornire (la „Pornește STL-ul mare” al owner-ului). Plafonul din
§2 (3a: 5 M de triunghiuri, 300 MB) rămâne: măsurat, încape.

- **Ce era scump:** câmpul se face pe benzi de 256 de rânduri, câte o bandă într-un worker, cel mult 4 deodată. Fiecare
  bandă primea o copie a rețelei întregi și trecea prin toate triunghiurile ei: pe 5 M de triunghiuri, 172 MB în fiecare
  worker (~690 MB doar copiile, cu patru benzi deodată) și ~40 s de calcul pe un fir, la grila de 4000².
- **Acum:** întâi un worker împarte rețeaua o singură dată (cererea `imparte`, `imparteBenzi` în `src/model3d/camp.ts`):
  fiecare bandă primește doar triunghiurile care îi pot atinge rândurile, cu exact judecata lui `campBanda`, plus cutia
  rețelei întregi (`cutie` pe cererea `camp`), deci grila și originea rămân ale modelului. Un triunghi peste mai multe benzi
  intră în fiecare. Bucățile trec între workere fără copie. Câmpul rămâne același, bit cu bit (maximul e rotunjit în sus,
  deci nu ține de ordinea triunghiurilor).
- **Măsurat** (`node --expose-gc scripts/masura-model.ts N`, rețea de probă pe 200 × 200 mm, celula 0,05, un singur fir,
  în containerul de 4 procesoare):

  | | 1 M triunghiuri (48 MB) | 5 M triunghiuri (238 MB) |
  |---|---|---|
  | Citirea | 0,25 s | 1,1 s |
  | Câmpul, înainte (toată rețeaua pe bandă) | 10,9 s | 39,7 s |
  | Împărțirea | 0,45 s | 3,1 s |
  | Câmpul pe bucăți | 4,4 s | 7,8 s (banda cea mai lungă 0,63 s) |
  | Bucățile, împreună / cea mai mare | 35 MB / 2,3 MB | 173 MB / 11 MB |
  | Finisarea (bila Ø6, pasul 1,5) | 13,5 s | 13,6 s |
  | Vârful procesului | 736 MB | 1 342 MB |

  În browser, benzile merg câte patru: câmpul de 5 M iese în ~3 s de împărțire plus ~2 s de benzi.
- **Rămâne:** vederea „Unde nu ajunge freza” (ADR 0393) cere ascunsul tot cu rețeaua întreagă pe bandă
  (`inaccesibileModel.ts`); se poate muta pe aceeași împărțire, într-o felie separată.

## Implementarea (20.1↑j-2): ascunsul pe aceleași benzi

Gata pe 14.12.2026, la propunerea sesiunii principale, după 20.1↑j. Vederea „Unde nu ajunge freza” (ADR 0393) trimitea fiecărei
benzi de 64 de rânduri toată rețeaua. Acum `ascunseModel` (`src/app/inaccesibileModel.ts`) cere o dată împărțirea (`imparte`,
la 64 de rânduri), iar fiecare bandă primește doar triunghiurile ei, cu cutia întregii rețele (`cutie`, primită acum și de
cererea `ascunse`). Împărțirea câmpului cuprinde tot ce cere ascunsul (un centru în triunghi e într-o celulă pe care o atinge
triunghiul), iar ordinea trecerilor pe coloană nu schimbă aerul, deci ascunsul iese identic, celulă cu celulă. Probele: prin
worker, cu bucățile numărate și cu un model fără bază comună (benzi goale, cutii diferite); împărțirea greșită și refuzul,
cu motiv. Otrăvurile `test/otravuri/20.1j-2.py`: 6 / 6 (K05 după proba fără bază comună), martorul scapă.

## Implementarea (20.1↑i-1): 3DS

Gata pe 15.12.2026, la cuvântul sesiunii principale (cererile owner-ului din 12.12 și 14.12, să meargă liniile cu
recomandările lor): primul dintre formatele vechi, în ordinea 3DS, VRML, DXF 3D. Cititorul e `src/model3d/model3ds.ts`
(`citeste3ds`, pur, în workerul modelului): arborele de bucăți (id pe 2 octeți, lungimea pe 4, cu antetul), pe drumul
0x4D4D → 0x3D3D → 0x4000 (numele, terminat în 0) → 0x4100 → 0x4110 (vârfurile) și 0x4120 (fețele, cu steagul).
- **Matricea obiectului (0x4160) nu se aplică:** vârfurile unui 3DS sunt deja în coordonatele scenei; matricea e sistemul
  local al obiectului, folosit de animație. Cadrul de animație (0xB000) și materialele se ignoră.
- **Luminile (0x4600) și camerele (0x4700) se sar, numărate** („ce s-a sărit”).
- **Unitatea:** 3DS n-o scrie; se alege în fereastră, ca la STL și OBJ.
- **Refuzurile, cu motiv:** o bucată mai lungă decât locul ei, un fișier trunchiat, o față care trimite la un vârf care nu
  există → `format` (textul lui, `format-3ds`); niciun triunghi cu arie → `fara-triunghiuri`; peste plafoane → `prea-mare`.
- **Ușa:** după antet (0x4D4D, cu lungimea bucății principale cel mult cât fișierul), apoi după nume (`.3ds`).
- **Martorul** (corpusul Python): `trimesh` nu citește 3DS, deci un al doilea cititor din biblioteca standard
  (`triunghiuri_3ds`), scris din specificația bucăților; cubul are aceeași amprentă ca în STL, OBJ și 3MF.
- **Mărimea:** totalul +0,6 kB (1 184,9 → 1 185,5 / 1 200), pornirea neschimbată. Cititorul stă în workerul modelului:
  workerele se construiesc IIFE, deci o bucată a lui nu poate veni la cerere; mic, nu trebuie.
- **Probele:** `model3d.3ds.test.ts` (cititorul, refuzurile, plafoanele, ușa aplicației), corpusul (două 3DS, trei
  refuzate). Otrăvurile `test/otravuri/20.1i-1.py`: 12 / 12 (T03 și T05 după probele noi), martorul scapă.

## Implementarea (20.1↑i-2): VRML 2.0

Gata pe 15.12.2026, după 3DS, pe același cuvânt. Cititorul e `src/model3d/vrml.ts` (`citesteVrml`, pur, în workerul
modelului): fișierul e citit pe octeți într-un arbore de noduri (`DEF` / `USE`, câmpurile cu numere, noduri sau liste), apoi
parcurs cu matricea curentă.
- **Ce se citește:** `Transform` (ordinea din specificație: T · C · R · SR · S · SR⁻¹ · C⁻¹), grupurile (`Group`, `Anchor`,
  `Billboard`, `Collision`; din `LOD` primul nivel; din `Switch` alegerea lui), `Shape` cu `IndexedFaceSet` (`coord` /
  `point`, `coordIndex`, poligoanele despărțite de −1, ultimul și fără −1, împărțite în evantai).
- **Ce se sare, numărat:** celelalte geometrii (`Box`, `Sphere`, `Cylinder`, `Cone`, `ElevationGrid`, `Extrusion`, liniile,
  punctele, textul) și `Inline`. Se ignoră materialele, luminile, vederile, senzorii, `Script` (cu interfața lui), `ROUTE`.
- **Comprimat:** un fișier gzip (`.wrz`, sau un `.wrl` scris așa) se desface în fereastră (`desfaGzip`, `DecompressionStream`,
  cu plafonul octeților), înaintea workerului.
- **Unitatea:** VRML spune metri, dar programele de CAD scriu des milimetri: se alege în fereastră, implicit mm.
- **Refuzurile, cu motiv (`format-vrml`):** un VRML 1.0 sau un fișier fără antetul „#VRML V2.0”, o acoladă sau o paranteză
  neînchisă, un text neînchis, un `USE` nedefinit, o față spre un punct care nu există, punctele nu câte trei, `PROTO` /
  `EXTERNPROTO`, peste 200 de niveluri; fără triunghiuri cu arie → `fara-triunghiuri`; peste plafoane → `prea-mare`.
- **Ușa:** după antet („#VRML”), apoi după nume (`.wrl`, `.wrz`, `.vrml`).
- **Martorul** (corpusul Python): `trimesh` nu citește VRML, deci un al doilea cititor din biblioteca standard și numpy
  (`triunghiuri_vrml`), scris din specificație; cubul are aceeași amprentă ca în STL, OBJ, 3MF și 3DS.
- **Probele:** `model3d.vrml.test.ts` (transformările pe hârtie, `DEF` / `USE`, `Switch`, `LOD`, evantaiul, ce se sare,
  refuzurile, plafoanele, gzip-ul, ușa aplicației), corpusul (`cub.wrl`, `tetra.wrz`, patru refuzate). Otrăvurile
  `test/otravuri/20.1i-2.py`: 19 / 19 (două verificări dublate, scoase), martorul scapă.

## Implementarea (20.1↑i-3): DXF 3D

Gata pe 15.12.2026, după VRML, pe același cuvânt; cu el, formatele vechi din prag sunt toate citite. Cititorul e
`src/model3d/dxf3d.ts` (`citesteDxf3d`, pur, în workerul modelului; nu folosește cititorul DXF al vectorilor, regula
`model3d-doar-model-geom`): perechile cod / valoare, din secțiunea ENTITIES.
- **Ce se citește:** `3DFACE` (al patrulea colț egal cu al treilea face un triunghi, altfel două); `POLYLINE` polyface
  (steagul 64: vârfurile 128 + 64, fețele 128, indicii 71–74 de la 1, negativi pentru o muchie ascunsă); `POLYLINE` mesh
  (steagul 16: M × N vârfuri, închise cu steagurile 1 și 32; punctele de control ale unei suprafețe netezite se sar).
- **Ce se sare, numărat:** `MESH`, solidele, suprafețele și blocurile inserate (`INSERT`, nedesfăcute în această felie);
  liniile, arcele și textul se ignoră.
- **Unitatea:** din `$INSUNITS` (țol, picior, mm, cm, m), aplicată înaintea rotunjirii la Float32, ca la 3MF; fără ea, aleasă
  în fereastră.
- **Drumul în aplicație:** un `.dxf` se deschide tot ca vectori (ADR 0101); când cititorul vectorilor a sărit entități 3D,
  fereastra lui are **Deschide ca model 3D**, care trece fișierul în fereastra „Model 3D” (alegerea „Vectori” îl întoarce).
  Alegerea liniei, cu recomandarea aplicată: nu ghicim după conținut, omul alege.
- **Refuzurile, cu motiv (`format-dxf`):** un DXF binar, un rând care nu e o pereche cod / valoare, o polilinie fără `SEQEND`,
  o față spre un vârf care nu există, un mesh fără M × N vârfuri, un număr stricat; fără fețe → `fara-triunghiuri`.
- **Martorul** (corpusul Python): `ezdxf` recitește fișierele (fețele, polyface, mesh, unitatea); cubul polyface are aceeași
  amprentă ca în STL, OBJ, 3MF, 3DS și VRML.
- **Probele:** `model3d.dxf3d.test.ts`, corpusul (trei DXF, trei refuzate), proba din browser (`model3d.formate.spec.ts`:
  butonul, unitatea din fișier, importul). Otrăvurile `test/otravuri/20.1i-3.py`: 15 / 15 (două verificări dublate, scoase),
  martorul scapă.

## Implementarea (20.1↑k): „Fă relief din model”

Gata pe 15.12.2026, la cuvântul sesiunii principale din 15.12 (după formatele vechi, din recomandările liniei acceptate de
owner pe 12.12). Fără schemă nouă, fără mașină: rândul din prag „Relief din model 3D (bas-relief din STL)”, partea reliefului.

- **Ce face:** în secțiunea Modelul a panoului, **Fă relief din model** înlocuiește, pe același nod, forma `model` cu o formă
  `relief` pe aceeași grilă (`nx`, `ny` ale câmpului, `celula` modelului) și cu un singur strat, „Din model” (`aduna`,
  vizibil), făcut din câmpul conservativ al modelului, același cu al lucrării (`campModelVedere`). Felia modelului (ADR 0394)
  trece pe relief. Un singur pas de anulare (`document.forma`, ca straturile reliefului); rețeaua rămâne în browser, deci
  anularea aduce modelul întreg. Operațiile piesei rămân valabile: finisarea și degroșarea primesc și relief, și model.
- **De ce pe loc, nu o piesă nouă alături** (alegerea liniei, cu recomandarea): relieful și modelul taie identic pe aceeași
  grilă și matrice (`reliefElement`, `reliefDinModel` din `src/cam/modelCam.ts`), deci piesa își păstrează locul, rotirea și
  operațiile; o copie alături ar dubla tăierea. Cine vrea și modelul îl duplică întâi.
- **Scara nodului** (găsită de linia reliefului, înaintea unirii): modelul își scalează înălțimile cu scara s = √|det| a
  matricei elementului, relieful nu (doar celula). Deci valorile stratului sunt v · s, iar felia [jos · s, sus · s]
  (`src/model3d/inRelief.ts`: `scaraNod`, produsul scărilor de pe drum; `valoriInRelief`; `felieInRelief`, care refuză o felie
  ieșită peste 10 000 mm). Proba: `model3d.inRelief.test.ts`, prin `reliefElement`, cu s = 0,5, 1, 2 și cu felie, aceeași
  celulă, matrice, cotă a planului zero și același Z, celulă cu celulă. Din mânere, scara intră în așezare, deci de obicei
  s = 1.
- **Workerul reliefului:** cererea nouă `din-grila` (`nx`, `ny`, `celula`, `valori`), care face stratul din valori date
  (`dinValori`); refuză o grilă greșită (`celula`), iar o listă de altă lungime e greșeala celui care cere și aruncă (ca la
  `model`). Valorile se transferă (o copie anume).
- **Golul nu e același:** la model, golul e doar celula fără rețea (NaN); la relief, orice celulă la cea mai joasă valoare a
  compusului. După conversie, fundalul unui model care stă la z = 0 (un STL de basorelief) devine gol: silueta e partea
  ridicată. Asta schimbă doar ce citesc golul: zona `contur`, nivelul din jur și urechile feliei; tăierea (Z-ul) e aceeași.
  Celulele fără rețea sunt gol și la relief (proba o cere).
- **Precizia:** dalele cuantizează pe Uint16, la cel mai apropiat cod, deci o înălțime se rotunjește cu cel mult
  (M − m) / 131 068 pe dală, în ambele sensuri: relieful poate ieși sub câmpul conservativ cu atât (~0,4 µm la 50 mm), sub
  rezoluția postului. Câmpul rămâne conservativ până la acest prag, nu strict.
- **Stările:** se lucrează; rețeaua lipsă din browser („adu fișierul proiectului”); refuzul câmpului sau al grilei, cu motivul;
  modelul schimbat cât se lucra (nu scrie peste el).
- **Probele:** `relief.dinGrila.test.ts` (valorile prin dale, cu pragul; golurile; refuzurile), `model3d.inRelief.test.ts`,
  `model3d.relief.spec.ts`
  (treptele: relieful 800 × 800 la 0,05, stratul în document și în baza reliefurilor, înălțimile 3…12 mm în panou, Ctrl+Z;
  rețeaua lipsă). Otrăvurile `test/otravuri/20.1k.py`: 13 / 13, martorul scapă.
- **Mărimea:** totalul 1 191,3 → 1 192,1 / 1 200 kB (peste `main` `c55ba093`); pornirea neschimbată (117,2).

## Implementarea (20.1↑k-2): exact, cu câmpul `conservativ` (documentul v47; linia 3D)

**Decizia owner-ului, 15.12.2026, în sesiunea principală.** Proba pe programul tăiat, cerută de sesiunea principală înaintea
unirii lui 20.1↑k, a arătat că relieful făcut direct din model taie sub model: CAM-ul citește relieful interpolat biliniar
(`campPeCelula`), iar modelul pe celulă, ca maximul rețelei (`campDat`). Pe semisferă, la celula 0,25: 53 884 din 230 400 de
subcelule sub câmpul conservativ, cu cel mult 1,05 mm, pe pereți și la marginea modelului. Dilatarea 3 × 3 a stratului ar fi
dat 0 sub model, dar până la 3,9 mm în plus pe pereți. La alegerea dintre relieful „umflat” (fără schemă), exact cu un câmp
nou și amânarea conversiei, owner-ul: **„Exact, cu câmp nou (v47)”**. Felia a început-o linia modelelor (`wip/20.1-v47`) și a
terminat-o linia 3D (frezele, relieful și modelele, unite pe 15.12 și lucrate de sesiunea principală), cu recomandările
liniilor reliefului și modelelor, de acord între ele.

- **Documentul v47:** `StratRelief.conservativ?: true`: valorile stratului sunt maximul suprafeței pe celulă (un strat făcut
  dintr-un model), nu eșantioane în centrul celulei. Migrarea v46 → v47 schimbă doar numărul și refuză un v46 care are deja
  câmpul pe un strat (oracolul documentului: `strat-relief:conservativ`, cazurile CS01–CS04). „Fă relief din model” îl pune.
- **Citirea, o singură decizie** (`citireRelief`, `src/model/straturiRelief.ts`), luată de lucrare (`reliefElement`, deci și
  de feliile laserului și de zone) și spusă în panoul straturilor, cu același motiv:
  - `conservativ`: un singur strat vizibil, conservativ, pe „Adună”: compusul e chiar stratul, citit pe celulă
    (`ReliefCam.conservativ`), cu golul ca la model (celulele fără valoare ale stratului). Programul e al modelului, mișcare
    cu mișcare, până la cuantizarea dalelor (proba pe programul tăiat: s = 0,5, 1, 2, oglindit, cu felie, cu zona `contur`,
    cu nivelul din jur);
  - `interpolat`: niciun strat conservativ vizibil (și cu unul ascuns): citirea de până acum, octet cu octet;
  - `refuz`, cu motiv: un strat fără câmp alături (`amestec`, cu straturile fără câmp numite), două straturi conservative
    (`multe`) sau stratul pe alt mod decât „Adună” (`mod`). Un amestec citit pe celulă nu mai e marginea de sus a
    suprafeței: un strat fără câmp nu e un maxim, iar pe celulele acoperite doar în parte „Scade”, „Mai jos”, „Înlocuiește”,
    „Înmulțește” și suma a două maxime nu țin marginea. Dilatarea stratului nu ține la marginea lui (lângă gol coboară iar
    sub model; cu „Înlocuiește”, un inel dilatat coboară un strat mai înalt de dedesubt). Amestecurile vin doar la cererea
    owner-ului, într-o felie a lor, cu oracolul lor.
- **Cuantizarea în sus:** dalele unui strat conservativ se cuantizează la codul de deasupra (`cuantizeaza(…, sus)`,
  `stratDinGrila(…, sus)`, doar cererea `din-grila` a conversiei), deci relieful citit nu coboară niciodată sub câmpul modelului
  (cel mult un pas de cod peste, (M − m) / 65 534 pe dală). Paragraful „Precizia” din 20.1↑k nu mai ține pentru straturile
  conservative; amprentele dalelor de până acum nu se schimbă. Proba pe programul tăiat cere acum ca relieful să nu coboare
  sub model nicăieri (căzuse cu 3–10 µm la cel mai apropiat cod).
- **Golul:** cu stratul conservativ, golul e ca la model (paragraful „Golul nu e același” din 20.1↑k ține doar pentru citirea
  interpolată).
- **Ce păstrează câmpul:** ochiul, numele, modul și ordinea stratului, ștergerea altui strat, mutarea, rotirea și oglindirea
  nodului (citirea rămâne exactă). Orice operație pe strat îl coace (`cuStratCopt`) și scoate câmpul, ca rețeta: valorile nu
  mai sunt un maxim pe celulă. După scalarea nodului, relieful nu mai e „modelul scalat” (Z nu se scalează la relief), dar
  citirea lui rămâne exactă.
- **Ce citește tot suprafața interpolată:** desenul, analiza, măsura reliefului. „Prea îngustul” (cererea `maxim`, 21.B↑d)
  reduce același compus cu maximul pe bloc, deci la un strat conservativ dă maximul celulelor pe care le taie CAM-ul; nu cere
  o citire separată. Exportul PNG pe 16 biți (ADR 0322) pierde câmpul: o imagine recitită e un strat obișnuit.
- **Fără câmp, totul octet cu octet:** corpusul CAM, aurul plăcilor 18 și 19, litofania.
- **Corpusul de aur:** v47 (medalionul primește stratul conservativ „Din model”), cu v46 pe ultimul commit cu schema 46.
- **Probele:** `relief.conservativ.test.ts` (cuantizarea „≥” pe dale cu goluri, la cinci amplitudini; cuantizarea
  obișnuită neschimbată; stratul din grilă; citirea: conservativ, interpolat, ascuns, amestecul, modurile, două straturi),
  `model3d.inRelief.program.test.ts` (8 cazuri, cu „niciodată sub model”), `document.v47.oracol.test.ts`,
  `documente.aur.test.ts`.

### Recenzia independentă (15.12.2026, din sesiunea principală, cu limita API atinsă)

Un recenzent separat, pe arborele lui `42dec0bb` și pe diferența fără fișierele de aur, a găsit:

- **Important:** cinci probe ale lui 20.1↑k (`relief.dinGrila`, `model3d.inRelief`) aveau toleranța rotunjirii la cel mai
  apropiat cod, jumătate de pas; cu dalele în sus, abaterea e un pas întreg, deci cădeau. Probele cer acum „niciodată sub”
  și cel mult un pas peste; `model3d.inRelief` pune stratul cu `conservativ` (nu citea deloc ramura v47) și cere golul
  modelului, celulă cu celulă.
- **Rotunjirea Float32 a conversiei:** `valoriInRelief` rotunjea v · s la cel mai apropiat Float32, deci la o scară care nu e
  putere a lui 2 jumătate din celule ieșeau sub v · s (cel mult un ulp, ~2 · 10⁻⁶ mm la 40 mm). Acum `susFloat32`, cu proba
  la s = 1,37, 0,73, 3,1 și ⅓.
- **Scara veche în panou:** o scalare a nodului cât se lucra schimbă matricea, nu forma, deci verificarea „modelul s-a
  schimbat” o lăsa să treacă, iar valorile înmulțite cu scara veche se puneau la scara nouă. Acum și scara se citește din nou
  înainte de aplicare („Modelul sau scara lui s-au schimbat cât se lucra”). Fără probă: e o cursă între calcul și editare.
- **Mărunțișuri, făcute:** proba amprentelor compara codul nou cu el însuși (acum amprenta e cea scrisă de codul din `main`);
  motivele conversiei erau coduri brute (`felie`, `celula`), acum texte; textele refuzului spun și feliile laserului;
  stratul conservativ se decodează o singură dată (înainte, a doua oară pentru gol: încă o grilă, ~268 MB la 8192²).
- **Rămân, sub rezoluția postului, spuse aici:** (1) fără plan zero, vârful se pune la fața plăcii după maximul reliefului;
  maximul convertit poate urca cu un ulp Float32 față de al modelului, deci tot relieful coboară cu atât (~4 · 10⁻⁶ mm la
  40 mm); cu un plan zero dat, nimic. (2) În „Taie în felii”, un platou al modelului exact pe granița unei felii (la `EPS_FELIE`
  = 10⁻⁶) poate trece, convertit, cu până la un pas de cod peste ea, deci conturul acelei felii crește cu acel platou;
  finisarea, degroșarea și feliile laserului (tăiate la jumătatea pasului) nu sunt atinse.

## Renumerotarea pe v44 (15.12.2026)

La cuvântul sesiunii principale, după unirea frezelor (v43, `2adebe01`): `main` adus în ramură, iar zonele trec pe **v44**.
Migrarea v43 → v44 (`DE_LA_ZONA = 43`, `src/model/migrari.ts`) schimbă doar numărul și refuză un v43 care are deja `zona`;
oracolul documentului are partea v44 (`problemeZonaV44O`, `CAMPURI_NOI_O[44]`), cazurile ZN / ZC trec pe v44 (ZC0, ZC1 sunt
v43 cu `zona`), proba ușii e `document.v44.oracol.test.ts`, iar `document.v43.oracol.test.ts` rămâne a feliilor (ADR 0394).
„Versiunea mai nouă” e acum 45 în probe; probele care țin versiunea curentă scriu `schema: 44`. Corpusul de aur are rândul
v44 (finisarea vazei, cu zona `contur` la 2 mm și nivelul 3), iar v43 primește ultimul lui commit (`2adebe0`). Cu felia unui
relief sau a unui model (ADR 0394), golul zonei se citește din câmpul întreg, nu din fereastra feliei (`reliefElement`).

## Respinse

- **Rețeaua în document** (base64): documentul se scrie întreg la fiecare schimbare, cu 20 de versiuni.
- **Eșantionarea în nod pentru CAM** (ADR 0012) și **calculul pe GPU** (ADR 0011).
- **Câmpul modelului salvat în dalele reliefului:** cuantizarea lor poate coborî sub maxim.
- **CAM direct pe triunghiuri** (drop-cutter-ul exact ca generator): pe CPU e comparabil ca viteză (s5 §4.4), dar ar fi
  al doilea generator, cu probele lui; rămâne oracolul. Se redeschide dacă surplusul de lângă pereți nu e acceptat.
- **O bibliotecă de cititoare** (three.js, assimp): mărimea și licențele; formatele sunt mici.
- **Repararea rețelei** (găuri, normale întoarse): de sus, câmpul nu are nevoie de ea.

## Se redeschide dacă

- surplusul de lângă pereții abrupți (până la o celulă și jumătate în lat) nu e acceptat pe placa 20: atunci o trecere
  exactă pe rețea lângă pereți, cu oracolul ei;
- câmpul unui model obișnuit (1 M de triunghiuri, 4000²) trece de 10 s pe calculatorul owner-ului, măsurat;
- un fișier real al owner-ului nu se citește: cititorul primește cazul lui în corpus.

## Completare din 02.01.2027 (felia 20.1↑l-5)

A patra recenzie a comutatorului. Regulile, de acum:

- **O cădere e ținută pe documentul încercării.** Un element căzut (un model fără rețea sau cu câmpul refuzat, un relief
  care n-a putut fi citit, și cel vechi păstrat după o formă nouă căzută) nu se reia cât documentul e același, oricâte
  comutări ale vederii rulează efectul de încărcare. La o schimbare a documentului se încearcă o singură dată. Înainte
  (20.1↑l-4), „Cu placa” ↔ „Doar piesa” pe „Tăiat” și „Modelul” ↔ „Tăiat” reluau singure citirea și raportarea.
- **Un element fără înălțimi rămâne chenar și pe „Modelul”, cu „Doar piesa”:** dreptunghiul lui, la fața plăcii, ca pe
  „Tăiat”.
- **Limită știută: memoria câmpurilor modelelor** (`src/app/campuriModel.ts`) nu se golește la închiderea vederii, la
  schimbarea foii sau la ștergerea modelului, ci doar când trece de 320 MiB (cele mai vechi pleacă întâi). E comună cu
  CAM-ul (export, traseu, simulare), iar o anulare („Anulează” după ștergere) o refolosește fără calcul. Costul: cel mult
  320 MiB ținuți până la reîncărcarea paginii.

## Completare din 02.01.2027 (felia 20.1↑l-6)

A cincea recenzie:

- **Eroarea unui relief vechi păstrat** (după o formă nouă care n-a putut fi citită) se ține în căderea lui, iar starea o
  arată și după comutări. O anulare până la forma încărcată șterge căderea.
- **O cădere se raportează în jurnal o dată pe element și motiv.** Reîncercarea la fiecare editare rămâne (e singurul
  mod în care un element reparat între timp apare fără redeschidere), dar nu mai adaugă o intrare la fiecare editare. O
  încărcare reușită face o cădere următoare iar nouă.
- **Limită știută:** un element reparat între timp (rețeaua pusă înapoi în bază) nu apare la comutări; apare la prima
  schimbare a documentului sau la redeschiderea vederii.

