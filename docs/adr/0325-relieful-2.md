# ADR 0325: Relieful 2: straturile din forme și din text, operațiile, estomparea, analiza și volumul

**Starea:** propus pe 29.11.2026, la cuvântul owner-ului transmis de sesiunea principală („ok, ridica plafonul la 1200 kB si
porneste cele patru si poti incepe 4.Proiectele”: una dintre cele patru e Relieful 2); **acceptat în aceeași zi, cu „1a, 2a, 3a,
4a, 5a, 6a, pornește 19.1↑a”**: rețeta stratului în document (v34, cerut la 19.1↑c), operațiile coc stratul, Zero golește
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
| 19.1↑c | rețeta în document, dacă răspunsul la întrebarea 1 e „a” (documentul v34, cerut întâi sesiunii principale; v33 e al frezelor, cu migrarea și corpusul de aur) | nu |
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
     cu aceeași amprentă. Cere documentul v34 (v33 e al frezelor). E mai mult decât pragul: acolo o formă se aplică o dată.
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
