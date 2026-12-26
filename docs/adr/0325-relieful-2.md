# ADR 0325: Relieful 2: straturile din forme și din text, operațiile, estomparea, analiza și volumul

**Starea:** acceptat pe 29.11.2026 de owner (mai jos); propus pe 29.11.2026, la cuvântul owner-ului transmis de sesiunea principală („ok, ridica plafonul la 1200 kB si
porneste cele patru si poti incepe 4.Proiectele”: una dintre cele patru e Relieful 2); **acceptat în aceeași zi, cu „1a, 2a, 3a,
4a, 5a, 6a, pornește 19.1↑a”**: rețeta stratului în document (v37, dat de sesiunea principală pe 30.11), operațiile coc stratul, Zero golește
celulele, rotunjitul pentru text, densitatea din materialul foii, ordinea din tabel. Linia reliefului, feliile **19.1↑a…**
(etapa 19 din `PLAN.md` §5.3, rândul „Relieful 2”). Codul pornește după răspunsurile owner-ului la întrebările de la capăt;
recomandarea e întâi. Schița, cu profilurile la scară și formularul răspunsurilor:
<https://claude.ai/artifact/VbJiTrGBivFSbGLtsDusfh> (răspunsurile cad în baza ei, `raspunsuri/owner`).

**Continuă:**
- ADR 0310: §1 (straturile, celulele goale „în afara vectorului din care a ieșit”, înmulțirea ca mască de estompare), §2 (dalele
  după amprentă, în afara documentului), §3 (calculul în workere, determinist), §4 (CAM-ul pe câmpul conservativ, neschimbat
  aici);
- ADR 0311 (contractul nucleului); ADR 0320 (editarea straturilor prin `document.forma`, câte un pas de anulare); ADR 0322 (16 biți);
- pragul, secțiunea C, șase rânduri: editorul de forme, relieful din text, operațiile, estomparea și pantele, analiza,
  suprafața / volumul / greutatea.

## Ce e azi

Relieful e un element al piesei, cu 1–32 de straturi de dale. Straturile ies din imagine, din PNG / TIFF pe 16 biți sau din
simulare. Fiecare strat are ochiul, numele, modul și amprenta dalelor. Modurile sunt cele șase: adună, scade, păstrează înalt,
păstrează jos, înlocuiește, înmulțește. Compusul se face de jos în sus, doar din straturile vizibile. Finisarea și degroșarea
taie compusul, pe câmpul conservativ.

Lipsesc: un strat ridicat dintr-un desen (vectori, text), operațiile pe un strat, estomparea, analiza (hărțile) și volumul.

## Ce propun

### 1. Stratul din formă (editorul de forme)

Din contururi închise alese (vectori de pe foaie, citiți par-impar ca o regiune), pe relieful ales, un strat nou: în regiune,
înălțimea după un **profil**; în afara ei, **gol** (nu atinge compusul, ADR 0310 §1). Combinarea cu restul e modul stratului
(adună, scade, păstrează înalt…), deci nu e un mecanism nou.

**Distanța** e d(p), distanța exactă de la centrul celulei p la conturul regiunii, în mm de relief: liniile exact, arcele exact,
cubicele aplatizate la 0,001 mm (toleranța proiectului, T2). Pe ea stau profilurile, fiecare cu valorile lui pe hârtie:

| Profilul | Înălțimea în p (z₀ = înălțimea de start) | Pe hârtie |
|---|---|---|
| plan | z₀ + H | un platou |
| unghi | z₀ + d · tan α | pe un pătrat, o piramidă; pe un cerc, un con |
| rotunjit (raza ρ) | z₀ + (H / ρ) · √(ρ² − (ρ − min(d, ρ))²) | marginea racordată cu un sfert de elipsă, apoi platou |
| cupolă | z₀ + H · √(1 − (1 − d / D)²), D = cea mai mare distanță în regiune | pe un cerc de rază R, cu H = R: semisfera √(R² − r²) |

Plus, la toate: **limita** (înălțimea nu trece de L) și **scara** (× k). La „scade”, același profil coboară.

### 2. Zero și Zero Rest

Pe un strat ales, cu o regiune aleasă: înăuntru sau în afara regiunii, celulele devin **goale** (implicit) sau **0** (opțiune).
Golul nu atinge compusul. 0 îl atinge după mod: la „înlocuiește”, coboară compusul la planul zero.

### 3. Relieful din text

Din unealta Text: „Relief din text”, adică un strat din formă cu contururile literelor (cele care se taie, cu aldinul, cursivul,
textul pe curbă). Profilurile sunt aceleași. Un text cu o singură linie (font de gravură) n-are regiune, deci se refuză, cu
motivul spus.

### 4. Operațiile pe un strat

Toate rulează în workerul reliefului, pe stratul ales, iar rezultatul e o hartă nouă, după amprentă, cu un pas de anulare:

- **scalarea înălțimii** (× k față de planul zero);
- **negativul** (z → −z: forma „mamă” din cea „tată”);
- **limita** (z la cel mult L, la cel puțin L′);
- **planul înclinat** (adaugă sau înlocuiește cu un plan dat prin unghi și direcție, ori prin trei puncte);
- **netezirea** (gaussiană, cu raza în mm, de N ori);
- **offsetul** (relieful îngroșat sau subțiat cu o sferă de rază r).

Pe hârtie, fiecare are valoarea lui pe un relief cunoscut: calota netezită își păstrează volumul, la marginea grilei cu golul
spus; offsetul unei calote de rază R e o calotă de rază R + r; planul prin trei puncte trece exact prin ele.

### 5. Estomparea și pantele pereților

- **Estomparea:** un strat-mască (modul „înmulțește”, care există), cu valori în [0, 1]: liniară între două puncte, radială din
  centru, sau între două contururi (d₁ / (d₁ + d₂)). Se pune deasupra stratului de estompat.
- **Pantele pereților** (draft): stratul primește peretele cel mult atât de abrupt, la unghiul α față de verticală, ca piesa să
  iasă din matriță: z′(p) = max_q (z(q) − |p − q| · cot α), cea mai joasă suprafață cu panta de cel mult cot α aflată deasupra
  stratului. Pereții se întind în afară; vârfurile rămân.

### 6. Analiza

- **Harta înălțimilor:** culorile pe Z, cu scara lor la vedere, în desenul 2D (opțiunea „Culorile înălțimii” din ADR 0310 §12,
  încă nefăcută) și în vederea 3D.
- **Harta pantelor:** unghiul pantei pe fiecare celulă (gradientul centrat), colorat, cu pragul frezei: unde panta trece de cea pe
  care o urmează freza aleasă (V-ul: 90° − α / 2), zona se marchează.
- **Numerele:** Z-ul cel mai jos și cel mai înalt, panta cea mai mare, aria plină.

### 7. Suprafața, volumul și greutatea (date pentru ofertă)

Pentru relieful ales (compusul) și pentru fiecare strat:
- **aria proiectată** (celulele pline);
- **aria suprafeței** (triunghiurile dintre centre);
- **volumul piesei** peste planul zero (Σ max(z, 0) · c²) și **volumul de lemn scos** față de fața plăcii, după unde stă relieful pe
  Z (ADR 0310 §6);
- **greutatea**: volumul piesei × densitatea.

Densitatea vine din materialul foii, după numele lui (o listă cu valori: MDF, PAL, pin, molid, tei, fag, stejar, nuc, plexi), sau
se scrie. Toate se calculează exact pe grilă, iar pe hârtie, pe o calotă și pe un con.

### 8. Ce nu se schimbă

- **CAM-ul:** finisarea, degroșarea, câmpul conservativ și ordinea tăierii. Straturile noi schimbă compusul, deci ce se taie,
  dar pe drumul de azi. Oracolul 3D judecă programul pe compus, ca acum.
- **Pornirea:** totul vine la cerere (bucata reliefului, workerul reliefului). Ținta: pornirea +0, totalul +15–25 kB pe toate
  feliile, spuse fiecare în raport.
- **Contractul nucleului** (ADR 0311): se extinde cu funcții noi (distanța la contur, profilurile, operațiile), cele de azi rămân.
  Linia 3D din modele se sprijină pe el; o schimbare a lui se spune întâi sesiunii principale.

## Feliile (ordinea recomandată)

| Felia | Ce face | Mișcă mașina? |
|---|---|---|
| 19.1↑a | distanța exactă la contur și cele patru profiluri, pure, cu oracolul pe hârtie (cercul, pătratul, inelul, litera cu gol) | nu (fără interfață) |
| 19.1↑b | „Strat din formă…”: vectorii aleși + relieful ales → strat nou, în worker; panoul cu profilul, H, α, ρ, z₀, limita, scara | da: compusul nou se taie (cupola tăiată, judecată de oracolul 3D) |
| 19.1↑c | rețeta în document, dacă răspunsul la întrebarea 1 e „a” (documentul v37, dat de sesiunea principală pe 30.11: v33–v36 sunt ale frezelor, v38 al liniei „3D din modele”; cu migrarea și corpusul de aur) | nu |
| 19.1↑d | Zero și Zero Rest | da, prin compus |
| 19.1↑e | relieful din text | da, prin compus |
| 19.1↑f | operațiile simple: scalarea, negativul, limita, planul înclinat | da, prin compus |
| 19.1↑g | netezirea și offsetul | da, prin compus |
| 19.1↑h | estomparea (liniară, radială, între contururi) și pantele pereților | da, prin compus |
| 19.1↑i | analiza: hărțile pe pânză și în 3D, numerele | nu |
| 19.1↑j | suprafața, volumul și greutatea | nu |
| 19.1↑k | fișa plăcii 19 (cupola, rotunjitul, planul înclinat; piesa cântărită față de greutatea spusă) | tăierea, a owner-ului |

## Probele

- **Oracolul profilurilor** e independent (în `test/oracles/relief.ts`): distanța la contur și înălțimea pe hârtie, pe forme cu
  răspuns cunoscut (cercul: d = R − r; pătratul: piramida; inelul; litera cu gol, citită par-impar).
- **Operațiile:** fiecare are valoarea pe hârtie (secțiunile 4–5). **Volumul și greutatea:** pe calotă și pe con.
- **Pe mașină:** cupola și rotunjitul tăiate din compus, judecate de oracolul 3D (nicio scobitură în model, creasta, pasul pe
  trecere). Otrăvurile pe fiecare felie, e2e pe drumul omului.

## Întrebările (recomandarea întâi)

1. **Ce ține un strat din formă sau din text:**
   - **a) Rețeta, în document, lângă dale (recomandat):** contururile, copiate în sistemul reliefului, profilul și valorile. Stratul
     se redeschide și se schimbă (altă înălțime, alt unghi), iar pe un alt calculator, unde dalele lipsesc, se reface din rețetă,
     cu aceeași amprentă. Cere documentul v37 (dat de sesiunea principală pe 30.11). E mai mult decât pragul: acolo o formă se aplică o dată.
   - b) Doar dalele (stratul copt), ca un strat din imagine: documentul nu se schimbă, dar o schimbare înseamnă alt strat.
   - c) Legat de vectorii de pe foaie (se schimbă singur când se mută vectorul): cel mai mult de lucru, cu întrebări noi (vectorul
     șters, piesa pusă de mai multe ori).
2. **Operațiile pe un strat:**
   - **a) Coc stratul (recomandat):** scriu o hartă nouă, cu un pas de anulare. Pe un strat cu rețetă, îl fac copt, iar panoul o
     spune înainte.
   - b) Intră în rețetă, ca un șir de pași refăcut oriunde: cel mai flexibil, dar fiecare operație devine parte din document.
   - c) Fac un strat nou deasupra, iar originalul rămâne ascuns.
3. **Zero și Zero Rest:**
   - **a) Golesc celulele (implicit), cu „pune la zero” ca opțiune (recomandat).**
   - b) Doar „pune la zero”.
4. **Profilul implicit al reliefului din text:**
   - **a) Rotunjit, cu raza cât jumătate din grosimea cea mai mare a literei (recomandat).**
   - b) Unghiul de 45°.
   - c) Plan.
5. **Densitatea pentru greutate:**
   - **a) Din materialul foii, după nume, dintr-o listă cu valori, cu densitatea scrisă de mână când numele nu e în listă
     (recomandat).**
   - b) Doar scrisă.
6. **Ordinea feliilor:**
   - **a) Cea din tabel (recomandat):** întâi editorul de forme, fiindcă restul se sprijină pe el.
   - b) Întâi analiza și volumul (mici, utile ofertei), apoi editorul.

## Se redeschide dacă

- o operație nu se poate face exact pe grilă în timpul cerut (sub 2 s la 4000², într-un worker): atunci se măsoară și se propune
  alt algoritm, în acest ADR;
- linia 3D din modele are nevoie de alt contract al nucleului.

## Implementarea 19.1↑a (distanța exactă și profilurile, pure)

`src/relief/forme.ts`, fără interfață:
- **Laturile:** din contururile închise (`src/geom/conturBaza.ts`). Liniile și arcele exact: centrul și raza arcului din
  coardă și bulge, iar arcul orar e întors în trigonometric. Cubicele sunt aplatizate la 0,001 mm, în n bucăți egale ale
  parametrului, cu abaterea cel mult 3/4 · M / n².
- **Regiunea:** par-impar, rând cu rând. Arcele sunt despărțite la vârful și la fundul cercului în bucăți monotone pe y, cu
  regula jumătății deschise; ordinea punctelor pe arc vine dintr-un pseudo-unghi fără trigonometrie.
- **Distanța:** exactă, printr-un arbore de candidați pe blocuri de celule. Dintr-un bloc cu centrul o și jumătatea diagonalei
  h rămân doar laturile cu d(o) ≤ min d(o) + 2h, ca margine sigură, iar sferturile blocului aleg dintre ele.
- **Profilurile:** cele patru, cu `start`, `scara` și `limita`. Tangenta e proprie (`tanGrade`, serii până la x²³), deci
  modulul folosește doar + − × ÷ și √: aceeași hartă în Node și în browser.

**Proba:** `test/unit/relief.forme.test.ts`, față de oracolul pe hârtie din `test/oracles/relief.ts` (fără importuri din `src/`):
- pătratul;
- cercul din 2, 3, 4 și 8 arce, în ambele sensuri, cu d = R − r la 1e-12;
- inelul;
- rama;
- poligoane la întâmplare și suprapuse, față de forța brută;
- poligoane din arce la întâmplare (mari, mici, orare), față de arcele eșantionate pe altă cale;
- o cale din cubice;
- profilurile, cu cupola cu H = R, adică semisfera √(R² − r²);
- tangenta, față de `Math.tan`;
- refuzurile.

**Otrăvurile:** `test/otravuri/19.1a.py`, 15 / 15, martorul a scăpat.

**Măsurat** (într-un fir, în containerul liniei):
- 1000² cu un poligon de 2 000 de laturi: ~0,2 s;
- 4000² cu un poligon de 2 000 de laturi: 1,8 s;
- 4000² cu 200 de contururi a câte 200 de laturi (ca un text): 2,5 s.

E aproape de ținta de 2 s, în workerul reliefului (19.1↑b). Mărimea nu se schimbă: modulul nu e încă adus de aplicație.


## Implementarea 19.1↑b („Strat din formă”)

**Ce face omul:** alege relieful și, cu Shift + clic, vectorii care îi dau regiunea. Panoul are atunci secțiunea **Strat din
formă**:
- profilul, înălțimea (sau unghiul), raza racordării, înălțimea de start, limita (gol: fără), scara și modul;
- **Fă stratul**: un strat nou, vizibil, deasupra celorlalte, numit după profil („Cupolă”), care se taie de îndată.

Cu doar relieful ales, secțiunea Relieful spune să aleagă și vectorii; cu două reliefuri alese, că trebuie unul singur.

**Cum:**
- **Ținta** (`tintaStratForma`, `src/model/stratForma.ts`, pură, fără lume): un singur element-relief printre instanțele alese.
  Vectorii sunt celelalte elemente cu contur ale acelorași instanțe, și din grupul reliefului. Se numără închiși și deschiși:
  cei deschiși sunt săriți și spuși.
- **Distanța e cea de pe foaie**, ca ce se taie. Un relief mărit uniform de s ori are celula pe foaie c · s, deci contururile
  intră în grilă prin G = s · M⁻¹ · W (`contururiPeGrila`, `src/relief/formaPeGrila.ts`, pe firul principal). Arcele trec
  exact, iar o oglindă le întoarce sensul. O matrice care nu e similitudine se refuză (un relief nu se înclină și nu se
  scalează neuniform, ADR 0310 §1).
- **Cererea `din-forma`** a workerului reliefului primește contururile gata duse, grila reliefului (`celula`) și celula pe
  foaie (`celulaFoaie`). Valorile vin din `stratDinForma` (19.1↑a), iar stratul din `dinValori`, ca relieful din imagine
  (dalele cuantizate, harta, Z-ul, desenul). Un profil greșit sau o regiune fără nicio celulă dau refuzul `forma`.
- **Stratul pe relief** (`src/app/reliefForma.ts`, adus la primul clic): dalele în baza reliefurilor, apoi `cuStratNou`. Forma
  nouă trece prin `document.forma`, într-un pas de anulare. Acțiunea primește acum instanța dată (`instantaEditata`), care
  trebuie să fie printre cele alese; fără ea, rămâne „singura instanță aleasă”.
- **Câmpurile se citesc la „Fă stratul”**, cu virgula sau punctul zecimal (`citesteNumar`). Greșeala se spune înaintea
  calculului: un număr greșit, o scară sau o rază de 0, un unghi în afara (0°, 90°). Ce s-a scris se ține cât stă modulul
  încărcat.

**Proba:**
- `relief.forma.strat.test.ts` (16):
  - `contururiPeGrila` (vârfurile duse înapoi pe foaie, semnul bulge-ului sub oglindă, refuzul neuniformului);
  - cercul pe relief drept, rotit cu 30° și oglindit (cercul orar), rotit cu −117° și mărit de două ori, cu toate cele patru
    profiluri: fiecare celulă are înălțimea oracolului la distanța de pe foaie, R − |W − C|, în toleranța cuantizării; în
    afară, gol;
  - refuzurile;
  - ținta;
  - **cupola din cerc, tăiată:** stratul în document (relieful oglindit, instanța rotită cu 25°), programul finisării cu bila
    Ø4, judecat de oracolul 3D (nicio scobitură în model, podeaua, pasul pe material, rapidele).
- `relief.straturi.actiune.test.ts`: `document.forma` cu `instantaEditata`: ținta dată, nu prima aleasă; o instanță
  nealeasă se refuză.
- `relief.forma.spec.ts` (e2e): relieful din imagine și cercul R15, aleși. Întâi un câmp greșit, spus. Apoi cupola de 6 mm:
  - stratul salvat e vizibil, „adună”, „Cupolă”;
  - vârful compusului e 5 + 6 = 11 mm;
  - **harta din browser = harta din Node**, din documentul salvat;
  - anularea scoate stratul.

**Otrăvurile:** `test/otravuri/19.1b.py`, 18 / 18, martorul a scăpat. B13 („o instanță din afara selecției se poate edita”)
scăpase întâi: proba folosea o instanță inexistentă. Acum folosește una reală, nealeasă.

**Mărimea:** pornirea +0 (112,1 kB; cu ușa 117,6, cu Atelierul 117,9 / 125), totalul +4,4 kB (972,4 / 1 200). Partea mare e
nucleul formelor, adus acum de workerul reliefului.

**Contractul nucleului (ADR 0311)** se extinde, fără să se schimbe: cererea nouă `din-forma`, codul de refuz `forma`, tipul
`ConturForma`. Baza reliefurilor și oracolul 3D, neatinse.

## Implementarea 19.1↑c (rețeta în document)

**Contractul** (câmpul nou, opțional, al unui strat de relief, în **documentul v37**: numărul l-a dat sesiunea principală pe
30.11, după ce v33–v36 au intrat în `main` cu linia frezelor; v38 e al liniei „3D din modele”):

`reteta`: `{ tip: 'forma', celula, contururi, profil, start, scara, limita? }`. Câmpurile:
- `celula`: finită, în [0,001, 100] mm, ca a unui relief. E celula pe foaie de la facere: distanțele s-au măsurat la ea.
- `contururi`: o listă de 1 … 10 000 de contururi închise. Fiecare e `{ varfuri }`, cu cel puțin 2 vârfuri, ca vârfurile unei
  căi (`{ p: { x, y }, s }`):
  - x, y finite, în ±10 000 000 mm;
  - `s` e `L`, `A` (bulge finit, diferit de 0) sau `C` (c1, c2 puncte);
  - un arc are capetele diferite și raza (L / 4) · (|β| + 1 / |β|) cel mult 10 000 mm (L e coarda);
  - cu totul, cel mult 50 000 de vârfuri.
  Sunt în sistemul grilei reliefului, la celula `celula`.
- `profil`, unul din patru:
  - `{ fel: 'plan', inaltime }`, cu înălțimea finită;
  - `{ fel: 'unghi', unghi }`, cu unghiul finit, în (0°, 90°);
  - `{ fel: 'rotunjit', raza, inaltime }`, cu raza finită > 0 și înălțimea finită;
  - `{ fel: 'cupola', inaltime }`, cu înălțimea finită.
- `start` e finit, `scara` e finită și > 0, iar `limita`, dacă e, e finită.
- Câmpurile necunoscute se păstrează, ca peste tot.

**Migrarea v36 → v37** schimbă doar numărul. Un v36 care are deja `reteta` pe un strat de relief nu e un document v36 valid
(ciocnirea migrării): ușa îl refuză, cu motivul, nu-l migrează pe tăcute. Oracolul documentului are rândul `strat-relief:reteta`
în `CAMPURI_NOI_O[37]`, judecata în `problemeRetetaO` (de la v37) și cazurile pe hârtie (`VALIDE_V37`, `REFUZATE_V37`, proba
`test/unit/document.v37.oracol.test.ts`); corpusul de aur are adăugirea v37 (stratul „Monograma” al medalionului, cu rețeta
lui). Fișierul `.cvs2` nu cere o resursă nouă: harta stratului refăcut stă tot în baza reliefurilor, sub amprenta din `dale`.

Ușa nu judecă dacă rețeta dă harta din `dale`, fiindcă asta cere calculul. Aplicația o judecă la refacere: o rețetă care dă
altă hartă nu pune nimic în locul celei lipsă.

**Facerea:** rețeta e chiar ce intră în workerul reliefului (`retetaForma`, `formaDinReteta`, `src/relief/reteta.ts`). Deci
stratul refăcut din ea, pe orice calculator, are aceeași hartă.

**Refacerea:** desenul reliefului (`reliefDesenCalcul.ts`) citește fiecare strat vizibil. Un strat cu rețetă, ale cărui dale
lipsesc din browser, se reface din ea (`citesteSauReface`, `src/app/reliefReteta.ts`) și se păstrează în baza reliefurilor.
Stratul refăcut se pune doar dacă harta lui e cea din document. Fără dale și fără rețetă, relieful rămâne „lipsă”, ca până acum.

**Editarea:** în lista straturilor, ✎ pe un strat din formă redeschide rețeta: profilul și valorile, cu aceleași contururi.
„Refă stratul” pune harta nouă și rețeta nouă în același strat (`cuRetetaNoua`); numele, modul și ochiul rămân. E un pas de
anulare, prin `document.forma`.

**Ce nu e încă:**
- rețeta nu urmează vectorii de pe foaie (răspunsul 1c);
- o operație pe un strat cu rețetă îl coace (19.1↑f, răspunsul 2a).

## Implementarea 19.1↑d (Zero și Zero Rest)

**Ce face omul:** alege relieful și vectorii (ca la stratul din formă). Secțiunea **Zero și Zero Rest** are:
- stratul (implicit cel de sus, și după ce se pune unul nou deasupra);
- unde: înăuntrul regiunii (Zero) sau în afara ei (Zero Rest);
- celulele: goale (implicit) sau 0.

**Aplică** e un pas de anulare. Pe un strat cu rețetă, panoul spune înainte că stratul o pierde (răspunsul 2a): devine copt.

**Cum:**
- **Regiunea** e cea a stratului din formă (`mascaForma`, `src/relief/forme.ts`): contururile închise, par-impar, pe centrele
  celulelor, duse în grilă la scara foii.
- **Valorile** (`zeroPeStrat`, `src/relief/zero.ts`, pur): în partea aleasă, toate celulele devin goale sau 0, și cele goale
  („pune la zero” le face 0). Restul rămân bit cu bit.
- **Stratul nou** vine din cererea `zero` a workerului: stratul ales, citit din dalele lui și cuantizat din nou ca orice strat.
  0 și restul stau deci în toleranța cuantizării dalei (ADR 0310 §2): 0 nu e o treaptă exactă a plajei unei dale. Pe un strat
  de −0,3 … 2,9 mm, de exemplu, iese −0,0000075.
- **Refuzurile:** Zero pe o regiune fără nicio celulă (`forma`); un strat golit de tot (`gol`). În al doilea caz, panoul spune
  că stratul se șterge din listă, dacă asta vrea omul.
- **Stratul ales** se citește din baza reliefurilor, ori se reface din rețetă dacă lipsește (`citesteSauReface`). Harta nouă se
  pune cu `cuStratCopt`: fără rețetă, cu restul neatins. Aceeași hartă înseamnă „nimic de schimbat”, iar rețeta rămâne.

**Proba:**
- `relief.zero.test.ts` (8):
  - pe hârtie, cele patru combinații;
  - stratul după Zero / Zero Rest, pe relief drept, rotit și oglindit, mărit, față de regiunea oracolului;
  - refuzurile;
  - compusul după mod (golul nu-l atinge; 0 la „înlocuiește” îl coboară la planul zero);
  - `cuStratCopt`;
  - **buzunarul tăiat:** un plan de 4 mm cu un cerc golit, finisat, judecat de oracolul 3D, cu vârful bilei la −4.
- `relief.zero.spec.ts` (e2e): Zero („pune la zero”) pe cupolă; vârful compusului revine la al imaginii (5 mm); stratul copt
  are harta pe care o dă și Node; anularea întoarce cupola, cu rețeta.
  - Proba a găsit stratul implicit ținut de la montare: după ce cupola s-a pus deasupra, secțiunea rămânea pe stratul vechi.
    Reparat: cât omul n-a ales, e cel de sus.

## Implementarea 19.1↑e (relieful din text)

La „pornește 19.1↑e” al owner-ului, cu răspunsul 4a (Rotunjit, cu raza cât jumătate din grosimea cea mai mare a literei).

- **Raza din grosime:** jumătate din grosimea cea mai mare a literei e D, cea mai mare distanță la contur din regiune (aceeași
  cu a cupolei). Pe grilă, D e maximul pe centrele celulelor din regiune, deci depinde de grila reliefului; e aceeași cu care se
  face stratul.
  - Cu ρ = D, rotunjitul pe toată regiunea e chiar cupola: (H / D) · √(D² − (D − d)²) = H · √(1 − (1 − d / D)²).
  - Trăsătura cea mai groasă se rotunjește până la mijlocul ei, cele mai subțiri urcă mai puțin.
  - Altă rază, scrisă de om (bifa scoasă), dă altceva decât cupola.
- **În worker:** cererea `din-forma` primește `razaDinGrosime`.
  - Nucleul (`stratDinForma`, al patrulea argument) pune ρ = D după distanțe, iar răspunsul spune raza folosită (`raza`).
  - Rotunjitul cu raza scrisă D dă, bit cu bit, aceeași hartă.
  - Pe celelalte profiluri, bifa nu schimbă nimic.
  - Fără nicio celulă cu grosime (D = 0), refuzul `forma`, cu motivul.
- **Rețeta:** ține raza folosită ca număr, nu bifa. Rețeta e făcută din cererea de dinainte (contururile, celula), cu raza D
  pusă în locul celei scrise. Refăcută oriunde, dă aceeași hartă; o redeschidere din ✎ arată raza ca număr.
- **Ținta** (`tintaStratForma`) numără, printre vectori:
  - piesele-text, după blocul de pe rădăcină, citit fără schema lui, ca panoul să nu aducă valibot;
  - pe cele cu trăsături deschise, adică un font cu o singură linie (ADR 0140);
  - textul, când e unul singur, cu rândurile într-unul.
- **Textul cu o singură linie se refuză întreg, cu motivul spus:** buclele lui închise (un „O”, un „A”) ar face o regiune, dar
  ar fi un relief fără sens. Un text cu o singură linie făcut numai din bucle nu se poate deosebi fără font: acela trece, ca o
  formă.
- **În panou:** cu un text printre vectori, secțiunea „Strat din formă” se numește **Relief din text**.
  - Câmpurile ei sunt ținute separat: Rotunjit, înălțimea 2 mm, bifa **Raza: jumătate din grosimea cea mai mare a literei**.
    Bifată, câmpul razei e oprit.
  - Stratul primește numele textului (cel mult 40 de caractere), iar starea spune raza folosită.
- **Din unealta Text:** pe un text ales, butonul **Relief din text** alege textul și relieful foii (`reliefPentruText`) și trece
  în Proprietăți, cu unealta Selecție. Relieful foii e singura instanță cu relief de pe foaie.
  - Cu mai multe reliefuri, butonul e oprit, iar nota spune să le alegi cu Shift: ghicitul după loc ar alege uneori greșit.
  - Fără relief sau cu un text cu o singură linie, butonul e oprit, cu motivul.

Probele:
- `relief.text.test.ts`:
  - pur: ρ = D bit cu bit ca raza scrisă D și în toleranța Float32 a cupolei. Pe un „T”, piciorul de 1 mm urcă exact la
    (3 / D) · √(D² − (D − 0,375)²). Celelalte profiluri, neatinse.
  - „IL” în Roboto, rotit cu 35°, pe relieful oglindit și rotit cu 20°: ρ e D al oracolului (distanța la literele de pe foaie,
    par-impar). Fiecare celulă e pe hârtie, iar rețeta, refăcută, dă aceeași hartă.
  - „IL” tăiat: finisarea judecată de oracolul 3D (fără scobituri, podeaua, pasul).
  - ținta cu textele și relieful pentru text.
- `relief.text.spec.ts` (e2e):
  - din unealta Text, „Relief din text” alege textul și relieful, iar secțiunea pornește pe Rotunjit cu raza din grosime;
  - stratul „IL” are harta pe care o dă Node din rețetă;
  - textul cu Relief SingleLine e refuzat din panoul textului și din Proprietăți.

## Implementarea 19.1↑f (operațiile simple pe strat)

La „pornește 19.1↑f” al owner-ului, cu răspunsul 2a (operațiile coc stratul).

- **Nucleul** (`src/relief/operatii.ts`, pur) face patru operații: scalarea (z → k · z, cu k > 0), negativul (z → −z), limita
  (z cel mult L, cel puțin L′; cel puțin o margine, iar L′ ≤ L) și planul (z = a·u + b·v + c în centrul celulei, adunat sau în
  locul valorii). Golul stratului rămâne gol, la toate.
- **Planul se dă pe foaie** și e dus în grila reliefului cu matricea lui (`planPeGrila`), în două feluri:
  - prin unghi și direcție: urcă tan α pe mm în direcția θ (de la X spre Y), cu înălțimea z₀ la centrul reliefului de pe foaie;
  - prin trei puncte (X, Y, Z): trece exact prin ele; trei puncte pe o dreaptă, văzute de sus, se refuză.
- **Doar cu + − × ÷:** sin și cos ale direcției vin din seriile nucleului (`sinCosGrade`, nou în `forme.ts`, lângă `tanGrade`;
  multiplii de 90° dau exact 0 și ±1). Harta e deci aceeași în browser și în Node.
- **În worker:** cererea `operatie` primește stratul și operația, deja în grilă; o operație greșită dă refuzul nou `operatie`, cu
  motivul.
- **În aplicație:** `operatiePeRelief` citește stratul (sau îl reface din rețetă), cere operația și coace stratul
  (`cuStratCopt`); aceeași hartă nu face niciun pas.
- **În panou:** secțiunea **Operațiile pe strat** stă în secțiunea Relieful, sub straturi, cu un singur relief ales (nu cere
  vectori). Are stratul (implicit cel de sus), operația și câmpurile ei, iar pierderea rețetei e spusă înainte.
  - **Planul înlocuiește doar celulele cu valoare ale stratului:** un plan pe tot relieful se face pe un strat plin (de exemplu
    unul din imagine).

Probele:
- `relief.operatii.test.ts`:
  - pur: fiecare operație, valoare cu valoare, cu golul și refuzurile;
  - planul prin trei puncte, față de planul oracolului (produsul vectorial al laturilor), plus punctele pe o dreaptă;
  - planul prin unghi și direcție: z₀ la centru, tan α pe mm, nimic de-a curmezișul; sin și cos față de `Math` sub 1e-15;
  - alegerea din panou dusă în grilă;
  - în worker, pe relieful rotit cu 30°, oglindit și mărit de 1,5 ori, fiecare celulă după fiecare operație, pe hârtie;
  - planul de 8° tăiat, judecat de oracolul 3D.
- `relief.operatii.spec.ts` (e2e):
  - negativul pe cupolă, cu compusul pe hârtie (jumătatea imaginii plus negativul cupolei), stratul copt și harta din Node;
  - planul prin trei puncte, în locul valorilor, cu harta din Node (dus în grilă cu matricea din documentul salvat);
  - refuzurile (factorul 0, trei puncte pe o dreaptă) și anularea.

## Implementarea 19.1↑g (netezirea și offsetul)

La „pornește 19.1↑g” al owner-ului. Ambele sunt operații pe strat, ca în 19.1↑f: în workerul reliefului (cererea `operatie`), cu
stratul copt și un pas de anulare. Nucleul e `src/relief/vecinatate.ts` (pur); `operatii.ts` doar le trimite acolo.

- **Netezirea** e gaussiană, cu raza r în mm luată drept cât ajunge: σ = r / 3, nucleul tăiat la R = ⌊r / c⌋ celule și împărțit
  la sumă, întâi pe rânduri, apoi pe coloane, de 1 până la 20 de ori. O rază sub o celulă se refuză.
  - **Marginea grilei se oglindește** (jumătate de celulă dincolo de capăt). Așa, operatorul fiecărei treceri e simetric, cu suma
    1 pe fiecare rând și pe fiecare coloană: păstrează volumul (Σ z) **și** o valoare constantă. Un nucleu doar renormalizat la
    margine (ca netezirea de la import) n-ar păstra volumul; unul care doar împarte masa n-ar păstra constanta.
  - **Golul, la alegere:** „se umple (ca 0)” (golul primește din vecini; o celulă goală devine plină dacă are o celulă plină la cel
    mult R celule pe linia trecerii) sau „rămâne gol” (fiecare șir de celule pline e netezit singur, cu oglinda la capetele lui).
    Implicit se umple pe un strat care adună sau scade, unde golul e totuna cu 0 (marginea unei forme se înmoaie în jur); pe
    celelalte moduri, unde 0 ar schimba compusul, rămâne gol. Volumul se păstrează în ambele.
  - exp-ul e o serie a lui e^(−x / 16), ridicată apoi la pătrat de patru ori (`expNeg`): doar + − × ÷, deci aceeași hartă în
    browser și în Node.
- **Offsetul** e suprafața mutată de o sferă de rază r, pe discul celulelor la cel mult r (între centre): îngroșarea e
  max (z(q) + √(r² − d²)), subțierea min (z(q) − √(r² − d²)). Un platou urcă sau coboară exact cu r.
  - **Conturul crește la îngroșare și scade la subțiere, cu r:** îngroșarea umple o celulă goală cu o celulă plină pe disc,
    subțierea golește una cu o celulă goală pe disc. Așa, emisfera de rază R devine exact emisfera R + r, respectiv R − r, cu
    conturul ei (fără o treaptă la marginea formei). Dincolo de marginea grilei nu se uită: relieful continuă acolo. Cele două
    sunt duale: subțierea lui f e minus îngroșarea lui −f, bit cu bit.
  - În panou: **Sensul** (îngroașă, subțiază) și **Distanța** (mm).
- **Plafonul de calcul:** ~3 ns pe vecin, măsurat pe 1000². Peste 1,5 · 10⁹ vecini vizitați (netezirea: treceri × 2 × celule ×
  (2R + 1); offsetul: celule × celulele discului), refuzul spune raza cea mai mare care încape. Pe un relief de 4000 × 4000 de
  celule de 0,1 mm: netezirea de două ori cu raza de cel mult 1,1 mm, offsetul cu cel mult 0,5 mm. Un algoritm mai rapid pentru
  offset (anvelopa pe rânduri, O(celule · R)) vine doar dacă cere cineva raze mai mari pe reliefuri mari.

Probele:
- `relief.netezire.test.ts`, pe hârtie:
  - netezirea: volumul păstrat în ambele feluri ale golului, pe marginea grilei și cu goluri; constanta, constantă;
  - un vârf izolat devine produsul ponderilor gaussiene ale oracolului (exp din `Math`);
  - „golul se umple” umple exact pătratul de N · R celule în jurul celulelor pline, și de la marginea grilei;
  - un paraboloid cu pantă coboară în interior exact cu 2 · a · N · m₂ (m₂, momentul al doilea al nucleului);
  - offsetul: platoul ± r; o celulă singură devine o calotă de rază r; dualitatea;
  - forța brută pe o grilă cu goluri, valorile și conturul;
  - emisfera R ± r, niciodată de partea greșită a sferei exacte și cel mult cu eroarea de eșantionare de cealaltă
    (½ · κ · c² / 2, cu κ din curburile celor două sfere);
  - refuzurile și raza cea mai mare care încape;
  - workerul (harta lui = funcția pură pe harta decodată);
  - **o emisferă îngroșată și netezită, tăiată, judecată de oracolul 3D.**
- `relief.netezire.spec.ts` (e2e): netezirea și subțierea pe cupolă, cu hărțile din Node, compusul pe hârtie și conturul care
  crește apoi scade; refuzurile (de câte ori 0; o rază sub o celulă, de la worker); anularea; golul implicit după modul stratului.

## Implementarea 19.1↑h (pantele pereților și estomparea)

La „pornește 19.1↑h” al owner-ului, în două părți: pantele (h-1), ca operație pe strat, și estomparea (h-2), ca strat nou.

- **Pantele pereților** (în `vecinatate.ts`, cererea `operatie`, stratul copt): z′(p) = max_q (z(q) − |p − q| · cot α), pe
  centrele celulelor, deci exact pe grilă: cea mai joasă suprafață deasupra stratului cu panta cel mult cot α între oricare două
  celule. Vârfurile rămân, pereții se întind în afară, iar fundul unui buzunar urcă lângă pereți (buzunarul se îngustează spre
  fund, cum cere matrița).
  - Discul conurilor e tăiat la ρ = (z_max − z_min) · tan α: dincolo, un con dă cel mult z_min, iar celula însăși dă cel puțin
    atât. Pentru unghiurile de matriță (câteva grade), ρ e mic.
  - Golul, ca la netezire: „se umple (ca 0)” (golul e și sursă; o celulă goală devine plină doar unde un con trece de 0) sau
    „rămâne gol”; implicit după modul stratului.
  - Calculul depinde de cât urcă stratul, deci se judecă după valori: `motivOperatieValori`, în worker, după decodare, cu
    unghiul cel mai mare care încape spus în motiv. Unghiul e în (0°, 90°), fără capete; tan din seriile nucleului.
- **Estomparea** (nucleul nou `src/relief/estompare.ts`; cererile `estompare` și `estompare-contururi`): un strat nou,
  **Estompare**, în modul „înmulțește” (cel existent), copt, cu valori în [0, 1] pe toată grila, pus chiar deasupra stratului
  ales (implicit cel de sus): coboară lin compusul de sub el spre planul zero. Întreg (1) la primul reper, șters (0) la al
  doilea, cu „Întoarce” pentru invers:
  - liniară: proiecția centrului celulei, dus pe foaie cu matricea reliefului, pe segmentul dintre cele două puncte, tăiată la
    [0, 1];
  - radială: plină până la o rază, liniar până la a doua, ștearsă dincolo;
  - între contururi: d₂ / (d₁ + d₂) între ele (regiunile par-impar și distanța exactă la fiecare contur, pe toată grila:
    `distanteLaContur`, nou în `forme.ts`, același corp cu `distanteForma`, parametrizat cu masca; contractul nucleului se
    extinde, cel de azi rămâne). Dincolo, valoarea reperului de partea aceea; contururile pot fi unul în celălalt (în ambele
    ordini) sau separate, iar două regiuni care se suprapun doar în parte se refuză. Formula din §5 (d₁ / (d₁ + d₂)) e varianta
    întoarsă: aici primul contur e cel întreg, ca la celelalte două.
  - Reperele nescrise iau valori din chenarul reliefului: liniara, de la mijlocul laturii din stânga la cel din dreapta;
    radiala, din centru, până la jumătatea laturii mai mici, plină până la 0.
  - Contururile sunt vectorii aleși alături de relief: întreg pe toți, afară de ultimul ales (Shift + clic), șters pe acela.

Probele:
- `relief.panta.test.ts`: conul unei celule; buzunarul; golul ca 0 sub un strat negativ; forța brută pe o grilă cu goluri, în
  ambele feluri ale golului (valorile, golul, deasupra stratului, panta cel mult cot α între oricare două celule); refuzurile și
  unghiul cel mai mare care încape (și din worker); workerul; **platoul cu pereții la 30°, tăiat, judecat de oracolul 3D**.
- `relief.estompare.test.ts`: liniara și radiala pe hârtie, pe reliefuri drepte, rotite și oglindite; cercurile concentrice în
  ambele ordini, cele separate, refuzurile; compusul înmulțit; workerul; **platoul estompat radial, tăiat, judecat de oracolul 3D**.
- e2e: pantele pe cupolă la 60° (`relief.netezire.spec.ts`), estomparea liniară și radială cu reperele implicite, masca pusă sub
  alta, refuzurile, anularea și estomparea între două cercuri alese (`relief.estompare.spec.ts`), fiecare hartă egală cu cea din
  Node.


## Implementarea 19.1↑i (analiza: hărțile pe planșă și în 3D, numerele)

La „ok” al owner-ului, după ce i s-a oferit felia, în două părți: planșa și numerele (i-1), vederea 3D (i-2). Nimic nu intră în
proiect sau în program: analiza e doar o vedere.

- **Ce arată planșa:** în secțiunea **Analiza** a panoului unui relief, „Pe planșă”: **Umbrit** (de azi), **Culorile înălțimii**
  sau **Pantele**. Alegerea e a browserului, pentru toate reliefurile și proiectele (`cncvs2.relief-analiza`), ca alte vederi.
  Opțiunea „Culorile înălțimii” din ADR 0310 §12 stă aici, nu într-un meniu Vedere: aplicația n-are încă meniul acela.
- **Harta înălțimilor** (pur, `src/relief/analiza.ts`): culoarea după Z, între cel mai jos și cel mai înalt punct al compusului,
  pe o paletă a noastră (albastru, verde-albăstrui, verde, galben, roșu-portocaliu), înmulțită cu lumina umbririi (`lumina`,
  scoasă din umbrire, aceeași), ca forma să se vadă. Un relief plat ia culoarea de jos. Scara, în panou, între Z-ul de jos și cel
  de sus.
- **Harta pantelor:** unghiul pantei fiecărei celule față de orizontală, din gradientul centrat, pe **suprafața care se taie**:
  compusul (care pornește de la planul zero, deci golul unui strat e 0 în el, ADR 0311 §7); în afara grilei, diferența pe o parte,
  ca la umbrire (marginea reliefului e a finisării). Paleta fără lumină, de la 0° (aproape alb) la 90° (albastru închis), ca
  să se citească; ce trece **strict** de prag e roșu. Redusă pentru desen (peste 2 048 de celule pe latură), fiecare bloc ia
  **panta cea mai mare** a celulelor lui, ca un perete îngust să nu se piardă într-o medie.
- **Pragul:** „După freza finisării” (implicit): V-ul de unghi α urmează pantele până la 90° − α / 2, cel mai strâmt dintre
  V-urile finisărilor reliefului; bila, toroidala și plata urmează orice pantă, deci nimic nu e marcat, iar nota o spune.
  „Scris”: un unghi strict între 0° și 90° (altul se spune lângă câmp și nu se primește). „Fără”.
- **Numerele** (cererea nouă `analiza` a workerului reliefului, pe compusul întreg): panta cea mai mare, **aria plină** (a
  celulelor acoperite de cel puțin un strat vizibil: compusul n-are goluri, deci aria lui ar fi mereu toată grila) și, cu prag,
  aria peste el, cu procentul. Z-ul de jos și de sus rămân rândul de deasupra al panoului.
- **Unghiul fără funcțiile motorului:** `atanGrade` (în `forme.ts`, lângă `tanGrade`): peste 1, 90° − arctan(1 / x); unghiul
  înjumătățit de două ori, apoi seria lui Taylor; doar + − × ÷ și √ (paza `relief.determinism`), deci aceeași hartă în browser
  și în Node. Pragul se compară prin tangentă (`tanGrade`), nu prin unghi.
- **Pe planșă, fără clipire:** desenul se ține după cheia imaginii (grila, straturile și harta); cât harta nouă se calculează,
  planșa arată desenul de dinainte al aceluiași relief.
- **În 3D** (i-2): shaderul modelului ia aceeași hartă. Înălțimile, între fundul modelului desenat (cea mai joasă dală) și vârf;
  pantele, din normala suprafeței (unghiul lui |n · z|), cu roșul peste pragul fiecărui relief. Paletele, aceleași, trecute
  shaderului din aceleași constante. Doar pe suprafața modelului (nu pe placă, nu în „Tăiat”); lumina e a vederii 3D, deci
  culorile nu sunt exact cele ale scării, iar pantele vin din triunghiurile plasei, nu din gradientul centrat: scara exactă e a
  planșei.

Probele:
- `relief.analiza.test.ts`: `atanGrade` față de `Math.atan` (sub 1e-11°) și exact la 0, 1 și ∞; pragul V-ului; numerele pe un plan
  înclinat (atan 0,5, și pe margini), peretele spre un gol (z / 2c), pragul strict la 45° fix, aria din acoperire; paleta;
  culorile hărții înălțimilor (× lumina) și ale pantelor (maximul blocului oriunde în el, rândul de sus, pragul strict și pe
  hartă); în worker, umbrirea, cele două hărți și numerele sunt exact funcțiile pure pe compusul decodat, iar pragul rău se
  refuză.
- `relief.desen.test.ts`: harta din vedere, pragul după freza finisării (cel mai strâmt V, doar al elementului), cheia imaginii,
  desenul de rezervă al aceleiași grile, Z-ul din panou.
- e2e (`relief.analiza.spec.ts`), pe relieful în trepte al probelor: panta 45,0°, aria 12 800 mm², culorile planșei (vârful,
  baza, planul, treapta roșie peste 40° și culoarea de la 45° sub 50°), aria peste prag (400 mm², 3,1 %), pragul scris rău,
  vederea după reîncărcare, pragul unei freze V60 (60°); în 3D, culorile vârfului și ale fundului în ambele hărți și pragul
  fiecărui relief.


## Implementarea 19.1↑j (suprafața, volumul și greutatea)

La cuvântul owner-ului din 12.12 („Poti sa pornesti toate sesiunile eventual cu ce recomandari au ele”, transmis de sesiunea
principală), cu recomandarea 5a (densitatea din materialul foii, după nume, sau scrisă). Nimic nu intră în proiect sau în
program: sunt numere pentru ofertă, în panou.

- **Unde:** în panoul unui relief, sub analiză, blocul **Suprafața, volumul și greutatea**. Cu două sau mai multe straturi
  vizibile, „Pentru”: **Relieful întreg** (compusul) sau un strat vizibil, **măsurat singur** (golul lui e planul zero, ca în
  modelul tăiat, ADR 0311 §7). Straturile ascunse nu se măsoară: nu se taie.
- **Pe grilă, exact** (pur, `src/relief/masura.ts`, doar + − × ÷ și √): **aria proiectată**, celulele pline × c² (la compus,
  cele acoperite de un strat vizibil, ca aria plină a analizei); **aria suprafeței**, din triunghiurile dintre centre: fiecare
  pătrat de patru centre vecine se împarte pe **ambele** diagonale, iar fiecare colț plin ia un sfert din aria împărțirii pe
  diagonala lui, deci suprafața n-are direcție preferată (aceeași pe grila oglindită sau transpusă); în afara grilei, valoarea
  celulei de la margine, deci o placă plată are suprafața egală cu proiecția; **volumul piesei**, Σ min(max(z, 0), T)·c² pe
  celulele pline; **lemnul scos**, Σ max(0, T − z)·c² pe toată grila. T e fața plăcii deasupra planului zero: vârful compusului
  (implicit, ADR 0310 §6) sau planul zero al finisării, altfel al degroșării elementului; ce trece de față se taie la ea (spus
  în panou), deci volumul și greutatea sunt ale piesei tăiate. Celula e cea a reliefului (ca „Mărimea” din panou): relieful se
  scalează schimbându-i celula, iar matricile pieselor sunt rotiri și mutări.
- **Greutatea:** volumul piesei × densitatea. **Densitatea** (`src/model/densitati.ts`): lista din §7, cu valori obișnuite, în
  kg/m³, pentru lemnul uscat la aer (MDF 750, PAL 650, pin 520, molid 450, tei 530, fag 720, stejar 700, nuc 650, plexi 1 190),
  potrivită cu eticheta de material a foii după cuvinte, fără majuscule și diacritice (ca seturile frezelor, ADR 0305 §2),
  numele recunoscute și în engleză (oak, beech, acrylic…); la două potriviri, prima din listă (MDF-ul e miezul unui „MDF
  furniruit stejar”). Densitatea **scrisă** trece înaintea listei și se ține în browser după cuvintele materialului
  (`cncvs2.relief-densitati`, cel mult 64): scrisă o dată pentru „Wenge 20”, revine la orice foaie cu același material; câmpul
  golit o ia din nou din listă. Lemnul real diferă cu până la 15 %: panoul o spune ca estimare.
- **În worker:** cererea nouă `masura` a workerului reliefului (compusul și fiecare strat vizibil, cu planul zero); un plan zero
  negativ sau nefinit se refuză. La 4000², o trecere ține ~0,4 s, deci compusul cu trei straturi stă sub cele 2 s din „Se
  redeschide dacă”.

Probele:
- `relief.masura.test.ts`, pe hârtie: placa plată (suprafața = proiecția; planul zero sub vârf și peste vârf), planul înclinat
  (pătratele dinăuntru c²·√(1+α²+β²), cele de la margini plate spre afară, sumă exactă), o singură celulă ridicată (c·√(c² + h²)),
  direcția (grila oglindită și transpusă), valorile sub planul zero, **calota** R 25, h 10 (πa², 2πRh, πh²(3R − h)/3; abaterea
  suprafeței scade liniar cu celula: 0,57 %, 0,28 %, 0,15 %), calota tăiată de fața plăcii la 6 mm (capacul fără vârful lui de
  4 mm), **conul** (πa·√(a² + h²), πa²h/3); densitățile pe material și greutatea; în worker, compusul și straturile vizibile sunt
  funcția pură pe straturile decodate, iar planul zero rău se refuză.
- `relief.desen.test.ts`: planul zero al finisării, altfel al degroșării, doar al elementului.
- e2e (`relief.masura.spec.ts`), pe relieful în trepte al probelor (64 × 32 mm): 2 048,0 mm², 2 048 + 32·(√26 − 1) mm²,
  5,12 cm³; densitatea scrisă și cea a materialului „MDF alb 18”, după reîncărcare; un al doilea strat (compusul 6,40 cm³ și
  14,08 cm³, stratul singur 1,28 cm³ și 8,96 cm³); planul zero al finisării la 8 mm (tăiat la față) și la 3 mm.

## Implementarea 19.1↑j-4 (măsura ținută cât se socotește)

O probă din browser cădea uneori (1 din 8 pe un build curat): după planul zero scris, un clic imediat pe ochiul unui strat
ajungea pe secțiune. Cauza era în panou: cât se socotea măsura nouă, blocul se strângea în rândul „se calculează”, apoi se
lărgea la loc, iar lista straturilor de sub el se muta sub cursor. Pentru om e la fel: un clic pe un ochi, dat cât se schimbă
planul zero, poate cădea alături.

- Cât se socotește o măsură nouă, blocul arată **valorile de dinainte**, estompate și „ocupate” (`aria-busy`, cu titlul „se
  calculează”), fără rândul „se calculează”. Înălțimea lui rămâne, deci nimic de sub el nu se mută.
- Panoul are câte o secțiune pe element (cheia ei e selecția și nodul), deci valorile ținute sunt mereu ale aceluiași relief. La
  un element nou nu e nimic de ținut: se arată „se calculează”, ca înainte.
- O măsură căzută sau straturile lipsă din browser se spun ca înainte; valorile ținute nu stau lângă ele.

Proba: `relief.masura.spec.ts`, cu mesajele workerelor întârziate anume (ordinea rea, forțată): ochiul stratului își păstrează
locul cât se socotește și după ce sosește măsura, iar valorile ținute sunt estompate și „ocupate”. Pe codul de dinainte, ochiul
sărea cu 280 px.

## Implementarea 19.1↑k (fișa plăcii 19)

Fișa e `docs/etape/placa-19.md`, iar generatorul e `test/placi/placa-19/genereaza.ts`. Totul trece pe drumul aplicației:
- relieful de 72 × 40 mm are trei straturi: cupola (Ø20, înaltă de 6) și rotunjitul (18 × 24, raza 3, înalt de 5), ca din
  „Strat din formă”, plus un plan înclinat, făcut din formă și înlocuit cu „Planul înclinat”;
- rolul e „Relief 3D”, cu marginea „trece” și planul zero la 6;
- exportul pune câte un fișier pe freză.

Lângă relief (piesa B) stau doi martori decupați la fel. A e golit până la planul zero, C doar 1 mm. Cântărite, m_B − m_A e
relieful, iar m_C − m_A e stratul de 5 mm în care stă relieful, deci densitatea chiar a acelui strat (MDF-ul e mai dens spre
fețe). Volumul reliefului, din cântar, se pune lângă cel al panoului (§7).

**Prezis.** Pe hârtie, relieful are 3 931,5 mm³, iar panoul spune 3 933,9. Oracolul simulării prezice, pe fișierele plăcii,
4 402,7 mm³ pentru relieful tăiat, cu 12 % mai mult. Diferența e lemnul rămas la piciorul pereților verticali, unde bila nu
ajunge (marginea cupolei, a rotunjitului, peretele planului), plus creasta. **Panoul spune volumul modelului, nu al piesei
tăiate.** Pe un relief cu pereți verticali și cu o bilă mare, diferența se vede pe cântar.

**Două lucruri găsite pe drum, cu ce face placa:**
- Cu marginea „trece”, dincolo de dreptunghiul reliefului nu e nimic (ADR 0310 §4), iar „podeaua (`adancime`) oprește tot”. Rolul
  pune adâncimea cât foaia, deci la cele patru colțuri, unde freza nu mai stă deasupra reliefului, degroșarea și finisarea coboară
  până la 18 mm, prin foaie. Placa pune podeaua cât planul zero (6), cu motivul în fișă, iar proba cere ca, în jurul reliefului,
  nimic să nu fie sub planul zero. O schimbare a CAM-ului (de pildă, cu „trece”, podeaua implicită la planul zero) ar schimba
  programele de azi: e o întrebare pentru owner, nu o parte a plăcii. **Hotărât pe 12.12** („mergem cu recomandarile tale”, prin
  sesiunea principală): podeaua implicită a rolului „Relief 3D” e planul zero. Schimbarea rolului e o felie separată a liniei,
  nepornită încă. Programele plăcii 19 rămân aceleași, fiindcă placa își pune podeaua singură. Tot atunci, materialul plăcii:
  MDF, cu martorul C.
- Pe grila aliniată a judecății materialului, coloanele aflate exact la raza bilei de prima linie a finisării stau pe ecuatorul
  ei. Oracolul le ia sau nu după rotunjirea fiecărei mutări, deci o coloană de lățime zero apare „tăiată” cu 5,355 mm. Proba își
  deplasează grila cu 0,01 mm, ca la litofania plăcii 18 (ramura frezei plate a oracolului are deja paza).

Pe o pantă, finisarea stă cel mult cu o jumătate de celulă × panta deasupra modelului (câmpul conservativ, ADR 0310 §4): ~0,13
mm la 1,5 mm de marginea rotunjitului, unde panta e de 44°. Fișa o spune lângă cotă.

Probele: `placa19.test.ts` (13) și `placa19.aur.test.ts` (2). Otrăvurile: `19.1k.py`.
