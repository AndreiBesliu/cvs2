# Fișa plăcii 17

**Ce probează:** textura din forma frezei (ADR 0307), pe lemn, cu frezele pe care le ai:
- **textura regulată**: ținta din propunerea de simplitate a etapei 17, „textura cu pasul 10: 10 perioade pe 100,0 ±0,3;
  adâncimea texturii 1,00 ±0,1”;
- **textura rolului** „textură” din Tăierea, cu valorile ei implicite pentru bila Ø6: cum arată și că nu iese din desen;
- **textura în V**, la 45°, pe un cerc: forma V și unghiul rândurilor;
- **ghilotina** (ADR 0308): patru dreptunghiuri tăiate doar cu linii drepte, prin toată foaia, cu tăietura comună acolo unde
  stau la un diametru de freză unul de altul; mărimea pieselor și ordinea liniilor;
- **timpul:** cronometrul față de estimarea aplicației (ADR 0046), cu ±10 %.

Fiecare cotă de mai jos e prezisă de oracolul independent al simulării, pe aceste fișiere (`test/unit/placa17.test.ts`), față
de modelul pe hârtie. Placa arată dacă lemnul spune același lucru. Asta nu se poate dovedi fără mașină: diametrul efectiv al
frezelor, bătaia lor, cum se rupe lemnul pe crestele subțiri și timpul.

Programele sunt scrise de aplicație pe drumul ei (`test/placi/placa-17/genereaza.ts`): documentul trece prin ușa aplicației, iar
exportul pune câte un fișier pe freză, pe contractul GRBL 1.1. Ordinea tăierii e de mână: A și B cu bila, apoi C cu V90. D,
ghilotina, are profilele exterioare ale celor patru dreptunghiuri înlocuite de „Taie cu ghilotina”, ca în aplicație; liniile ei
sunt despărțiri, deci vin ultimele, cu freza plată.

**Restul etapei 17:** burghiele multiple își pun partea pe aceeași foaie (sau pe una mai mare), în felia lor. **Exportul pentru
laser** (ADR 0390) are o bucată a lui, de placaj de 3 mm, tăiată pe laser: [Partea laserului](#partea-laserului), la capătul
fișei.

## Ce îți trebuie

- O bucată de **MDF de 18 mm**, de cel puțin **200 × 150 mm**.
- Trei freze, toate cu Ø6 la partea tăietoare: **bilă** (T2), **V90** (T3) și **plată** (T1), cu tăiș destul de lung pentru
  18 mm.
- Un șubler cu tijă de adâncime și o lupă (scobiturile sunt de 1 mm).
- Bandă dublu adezivă (sau două șuruburi în placa de sacrificiu): ghilotina n-are urechi, deci piesele lui D se desprind la
  ultima trecere a conturului.

## Părțile

Coordonatele sunt pe foaie (zero în colțul stânga-jos al bucății), în mm.

| Partea | Unde | Freza | Pe hârtie |
|---|---|---|---|
| A, textura regulată | dreptunghiul de 100 × 30 cu colțul în (20, 100) | bilă | 6 rânduri la 0°, la 5; pe fiecare, 10 scobituri de 10, toate adânci de 1, în arc; „Centrul pe desen” |
| B, textura rolului | dreptunghiul de 80 × 40 cu colțul în (20, 20) | bilă | rânduri la 0°, la 4; scobituri între 12 și 24, suprapuse cel mult 3, adânci între 0,5 și 1, în arc; „Înăuntru”; sămânța piesei |
| C, textura în V | cercul Ø50 cu centrul în (155, 50) | V90 | rânduri la 45°, la 3; scobituri între 8 și 16, suprapuse cel mult 2, adânci între 0,5 și 1, în V; „Înăuntru”; sămânța 7 |
| D, ghilotina | d1 25 × 25 în (135, 116), d2 25 × 25 în (166, 116), d3 25 × 25 în (135, 85), d4 25 × 15 în (166, 95) | plată | 8 linii drepte, prin 18, pasul 6: ajustarea lui d4 (y = 92, de la x 163 la 194), două pe x = 163 (de la y 82 la 113 și de la 113 la 144), y = 113 (de la x 132 la 194), apoi conturul 132…194 × 82…144 |

## Fișierele

| Fișierul | Freza | Ce taie | Linii | SHA-256 |
|---|---|---|---:|---|
| [placa-17-1-T2.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-17/placa-17-1-T2.nc) | bilă Ø6 | A: 60 de scobituri; B: 46 de scobituri | 1 848 | `b569b40f160d27a4139e209b83dd32f01f783fd241b636395b60a51675186273` |
| [placa-17-2-T3.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-17/placa-17-2-T3.nc) | V90 | C: 60 de scobituri | 330 | `1eb6f0342c8c3d0ff4c79c0765970edb8d40ac75322c288c195e66e367ec013e` |
| [placa-17-3-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-17/placa-17-3-T1.nc) | plată Ø6 | D: 8 linii, câte 3 treceri | 113 | `64e2ff2a0b6663933a64e0fb87fee1c29af2b516eddb1c872d2795ec398cead7` |

Ca să verifici că fișierul de la mașină e exact acesta, rulează în dosarul lui:

```powershell
Get-FileHash .\placa-17-1-T2.nc -Algorithm SHA256
```

## Cum le tai

1. Prinde bucata pe masă, pe o placă de sacrificiu, **doar pe laturile din stânga și de jos**: conturul lui D trece la 3 mm de
   latura din dreapta și de cea de sus. Sub zona lui D (de la x 132 la 194, de la y 82 la 144), bandă dublu adezivă. Zero X și
   Y e în colțul stânga-jos al bucății, iar **Z0 e pe fața de sus a MDF-ului**.
2. Rulează fișierele în ordine: **1 (T2)**, apoi **2 (T3)**, apoi **3 (T1)**.
3. La schimbarea frezei, **refă doar zero Z**, pe fața de sus, cu freza nouă. X și Y rămân.

Regimul e cel implicit al aplicației: axul la 18 000 rot/min, cu o pauză de 3 s după pornire; avansul 1 000 mm/min, plonjarea
300 mm/min (și pe coborârile mai abrupte decât lasă ea); Z sigur la 5 mm. Între două scobituri ale unui rând, freza
urcă la 1 mm deasupra feței; între intervale, la Z sigur.

## Timpul (ADR 0046)

Estimarea aplicației, cu modelul planificatorului GRBL 1.1h:

| Fișierul | Pe setările din fabrică ale GRBL 1.1h | Pe o mașină cu $110 = $111 = 5 000, $112 = 1 000, $120 = $121 = 500, $122 = 200 |
|---|---:|---:|
| placa-17-1-T2.nc | 7 min 23 s | 2 min 29 s |
| placa-17-2-T3.nc | 4 min 26 s | 1 min 19 s |
| placa-17-3-T1.nc | 7 min 50 s | 3 min 20 s |

**Cronometrează fiecare fișier**, de la pornire până la oprirea axului, și trimite-mi timpii împreună cu răspunsul mașinii la
`$$`. Comparația cu estimarea, cu toleranța ±10 %, intră în teste odată cu cotele. Scobiturile sunt multe mișcări scurte, deci
aici accelerațiile mașinii contează mai mult decât avansul; la ghilotină, cele 24 de urcări la Z sigur și plonjările.

## Ce măsori

Toate cotele se măsoară după ambele fișiere. Adâncimile se măsoară de pe fața plăcii, cu tija șublerului; lățimile, la față.

### A, textura regulată (rândurile la y = 102,5, 107,5, 112,5, 117,5, 122,5, 127,5)

| Cota | Unde (x, y) | Valoarea | Toleranța |
|---|---|---:|---:|
| adâncimea la mijlocul unei scobituri | (25, 102,5), (75, 112,5), (115, 127,5) | 1,00 | ±0,1 |
| adâncimea la un sfert de scobitură | (27,5; 102,5) | 0,80 | ±0,1 |
| adâncimea pe creasta dintre două scobituri | (30, 102,5) | 0,19 | ±0,1 |
| crestele dintre scobituri, pe un rând | 9 creste, la x = 30, 40, …, 110 | de la prima la ultima, 80,0 | ±0,3 |
| lungimea rândului, la față | de la x = 19,44 la x = 120,56 | 101,1 | ±0,3 |
| lățimea șanțului la mijlocul unei scobituri | x = 25 | 4,47 | ±0,2 |
| lățimea șanțului pe o creastă | x = 30 | 2,03 | ±0,2 |
| lemnul dintre două rânduri, la mijlocul scobiturilor | y = 105, 110, …, 125 | 0,53, la față, neatins | ±0,2 |

Pe hârtie: centrul bilei coboară pe parabola −4u(1 − u) (u de la 0 la 1, pe fiecare scobitură de 10), tăiată în 16 bucăți drepte.
Bila taie, la fiecare punct, cel mai adânc dintre locurile ei pe drum, deci la un sfert de scobitură ajunge la 0,80, nu la 0,75,
iar pe creasta dintre două scobituri lasă 0,19, nu 0. Șanțul unui rând e lat de 2·√(2R·1 − 1) = 4,47 la față, cu R = 3, deci între
două rânduri, la 5, rămâne o creastă neatinsă de 0,53. Cele 10 scobituri ale unui rând au 10 perioade pe 100,0: mijloacele lor sunt
la x = 25, 35, …, 115, iar crestele la 30, 40, …, 110. Rândul iese la față cu 0,56 dincolo de fiecare capăt al drumului (x = 20 și
x = 120), unde bila începe să coboare.

### B, textura rolului (dreptunghiul de la x 20 la 100, de la y 20 la 60)

| Cota | Unde | Valoarea | Toleranța |
|---|---|---:|---:|
| adâncimea cea mai mare | oriunde | 1,00 | ±0,1 |
| rândurile | 9, la y = 24,21, 28,16, …, 55,79 (la 3,95) | — | ±0,2 |
| marginea dreptunghiului | x = 20 și 100, y = 20 și 60 | neatinsă | — |

Pe hârtie: „Înăuntru” ține toată tăietura în desen, deci rândurile și scobiturile stau la 2,24 (jumătatea șanțului de 1) de
margine. Scobiturile au lungimi și adâncimi alese din sămânța piesei, deci textura arată „lucrată de mână”; adâncimea cea mai
mică a unei scobituri întregi e 0,5.

### C, textura în V (centrul în (155, 50))

| Cota | Unde | Valoarea | Toleranța |
|---|---|---:|---:|
| adâncimea cea mai mare | oriunde | 1,00 | ±0,1 |
| unghiul rândurilor | față de latura de jos a plăcii | 45° | ±2° |
| rândurile | 16, la 3,0 unul de altul, perpendicular pe ele | — | ±0,2 |
| lățimea unei scobituri de 1, la față | — | 2,0 | ±0,2 |
| marginea cercului | r = 25 | neatinsă | — |

Pe hârtie: V90 la adâncimea d taie 2d la față; scobitura e un V în lung (coboară liniar până la mijloc și urcă). „Înăuntru”
ține tăietura la 1 de cerc.

### D, ghilotina (după fișierul 3)

| Cota | Unde | Valoarea | Toleranța |
|---|---|---:|---:|
| d1, d2, d3 | fiecare latură | 25,00 × 25,00 | ±0,1 |
| d4 | fiecare latură | 25,00 × 15,00 | ±0,1 |
| colțurile | pe fiecare piesă | drepte (90°) | ±0,5° |
| diagonalele | d1, d2, d3 | egale între ele, 35,36 | ±0,3 |
| marginile | de jur împrejur, pe fiecare piesă | tăiate până la fund, fără treaptă | — |

Pe hârtie: centrul frezei merge la R = 3 de fiecare margine, deci între d3 și d4 (la 6 unul de altul) e o singură linie,
pe x = 163, iar latura de jos a lui d4 (y = 95, mai sus decât a lui d3) se ajustează întâi, pe y = 92. Ordinea e de la treapta cea
mai adâncă la cea dinafară: ajustarea, cele două linii pe x = 163, linia pe y = 113, apoi conturul. Fiecare linie are trei treceri
(−6, −12, −18), toate pe același drum. Piesele n-au urechi: rămân legate de rama din jur până la ultima trecere a conturului.

## Ce devin măsurătorile

- **A, adâncimea la mijloc mai mică sau mai mare decât 1,00:** zero-ul Z sau raza efectivă a bilei. Adâncimea pe creastă (0,19)
  și lățimea șanțului (4,47) o despart: o bilă mai mare dă un șanț mai lat la aceeași adâncime.
- **A, crestele nu la 10:** pasul mașinii pe X (`$100`), dacă lungimea de 80,0 iese altfel; spune-mi cât ai măsurat.
- **A, creasta dintre rânduri ruptă:** MDF-ul nu ține 0,53; o distanță mai mare între rânduri (6) o lasă mai groasă.
- **B, C:** cum arată. Spune-mi dacă textura rolului îți place așa sau vrei alte valori implicite (scobiturile mai lungi, mai
  dese, mai adânci).
- **D, toate piesele mai mici (sau mai mari) cu aceeași valoare:** diametrul efectiv al frezei plate: o piesă iese
  25 − (D_efectiv − 6). Dacă doar pe o axă, pasul mașinii pe axa aceea (`$100`, `$101`).
- **D, o pieliță pe fund:** supracursa e 0 pe placă (tăietura merge exact la 18), deci un MDF mai gros de 18 o lasă; spune-mi
  grosimea măsurată.
- **D, o piesă mișcată la ultima trecere:** banda nu ține; urechile pe linii drepte sunt o felie a lor.
- **Timpul:** față de estimare, pe setările mașinii tale (`$$`).

## Partea laserului

**Ce probează:** exportul pentru laser (ADR 0390, feliile 17.D↑a–17.D↑b-3; programele, ADR 0391, felia 17.D↑f), pe laserul
tău (Ruida, CO2), cu LightBurn sau RDWorks:
- **straturile pe culori:** roșu taie, albastru marchează, negru gravează; programul laserului le pune fiecare pe stratul ei,
  fără „cea mai apropiată” (ADR 0390 §3);
- **ordinea tăierii:** gaura și fanta înaintea conturului piesei, ca piesa să nu se miște înainte (ADR 0390 §4);
- **tăietura fasciculului:** laserul taie pe linia desenului, fără decalaj, deci piesa iese mai mică și gaura mai mare cu
  lățimea tăieturii. Din ea afli cât pui la „Kerf offset” în LightBurn.

Fișierele sunt scrise de aplicație pe drumul ei (`test/placi/placa-17/laser.ts`): documentul trece prin ușa aplicației, iar
exportul e cel al cartonașului „Laser” din fereastra „Exportă”, fără nicio schimbare de strat, cu programul **LightBurn**
(SVG-ul) și **RDWorks (Ruida)** (DXF-ul). Pe aceste fișiere,
`test/unit/placa17.laser.test.ts` citește straturile, culorile, formele și ordinea cu un cititor al lui, față de valorile de mai
jos. Asta nu se poate dovedi fără laser: cum citește programul tău culorile, lățimea tăieturii și ce face puterea pe placaj.

### Ce îți trebuie

- O bucată de **placaj de 3 mm**, de cel puțin **100 × 80 mm**.
- Setările laserului pentru placajul de 3 mm (din biblioteca ta de materiale): o tăiere prin el, o linie arsă care nu-l
  trece, o umplere.
- Un șubler.

### Piesa

O etichetă de 60 × 40, cu colțul în (20, 20). Coordonatele sunt pe bucată (zero în colțul stânga-jos), în mm.

| Ce | Unde | Stratul | Pe hârtie |
|---|---|---|---|
| conturul | dreptunghiul de la x 20 la 80, de la y 20 la 60 | Tăiere (roșu) | profil exterior prin foaie |
| gaura | cercul Ø20 cu centrul în (50, 40) | Tăiere (roșu) | profil interior prin foaie |
| fanta | linia de la (65, 10) la (65, 30): pornește la 10 sub piesă și intră 10 în ea | Tăiere (roșu) | tăietură pe linie prin foaie |
| marcajul | dreptunghiul de 12 × 10, de la x 25 la 37, de la y 45 la 55 | Marcare (albastru) | profil pe linie de 0,3 |
| gravura | pătratul de 10 × 10, de la x 66 la 76, de la y 42 la 52 | Gravare (negru) | buzunar de 0,3 |

În fișier, straturile vin în ordinea gravare, marcare, tăiere, iar pe stratul tăierii: gaura, fanta, apoi conturul.

### Fișierele

| Fișierul | Pentru | Entități | SHA-256 |
|---|---|---:|---|
| [placa-17-laser.svg](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-17/placa-17-laser.svg) | LightBurn | 5, pe 3 straturi | `896f7a715b894b465429eaba81cf0855a0e5f31d1cfc2214906d914ce8ecc52a` |
| [placa-17-laser.dxf](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-17/placa-17-laser.dxf) | RDWorks (și LightBurn) | 5, pe 3 straturi | `8a738b4482d2f7bb146d3d36307e9f90d36a68ad6e6fe4d88c232f732166b29d` |

Din aplicație ies aceiași octeți când alegi la „Programul laserului” **LightBurn** (SVG-ul) sau **RDWorks (Ruida)**
(DXF-ul). Cu alt program (LaserGRBL, xTool, Glowforge, driverul de imprimare, Personalizat), formele sunt aceleași, dar
fișierul diferă (alt format, altă linie, câte un fișier pe strat), deci amprenta nu se mai potrivește. Ca să verifici că
fișierul e exact acesta, rulează în dosarul lui:

```powershell
Get-FileHash .\placa-17-laser.svg -Algorithm SHA256
```

### Cum o tai

1. Deschide `placa-17-laser.svg` în LightBurn (sau `placa-17-laser.dxf` în RDWorks). **Fără „Kerf offset”** pe stratul roșu:
   placa măsoară chiar tăietura.
2. Uită-te întâi la straturi: trebuie să fie exact trei, negru, albastru și roșu, fiecare cu forma lui din tabelul de mai sus.
   Dacă programul a unit două culori pe un strat sau a pus o formă pe altul, oprește-te și spune-mi (culorile nu se potrivesc
   cu paleta lui; de aici vine întrebarea din ADR 0390 §3).
3. Pune setările: roșu, tăiere prin placaj (linie); albastru, linie arsă slab; negru, umplere. Tăierea (roșu) trebuie să fie
   **ultima** în lista straturilor. Dacă optimizarea ordinii e pornită, lasă formele dinăuntru întâi (sau ordinea din fișier).
4. Prinde placajul plat pe grătar și taie.

### Ce măsori

`k` e lățimea tăieturii: o afli din piesă și din gaură, iar cele două trebuie să dea același `k`.

| Cota | Unde | Valoarea | Toleranța |
|---|---|---:|---:|
| lățimea piesei | latura de jos și cea de sus | 60,00 − k | ±0,1 |
| înălțimea piesei | latura din stânga și cea din dreapta | 40,00 − k | ±0,1 |
| diametrul găurii | pe X și pe Y | 20,00 + k | ±0,1 |
| marginea dintre gaură și piesă | stânga și dreapta | 20,00 − k, egale între ele | ±0,1 |
| marginea dintre gaură și piesă | jos și sus | 10,00 − k, egale între ele | ±0,1 |
| fanta | de la latura de jos a piesei, în sus | 10,00 | ±0,2 |
| fanta | lățimea | k | — |
| marcajul | pe față; pe spatele plăcii nu se vede | o linie de 12 × 10 | — |
| gravura | pe față | un pătrat de 10 × 10, umplut uniform | — |

Pe hârtie: fasciculul ia k / 2 de fiecare parte a liniei, deci conturul strânge piesa cu k pe fiecare axă, iar gaura crește
cu k. Fanta merge de la y = 10 la y = 30, iar și latura piesei, și capătul fantei se mută cu k / 2, deci în piesă rămâne
exact 10.

### Ce devin măsurătorile

- **k:** pune la „Kerf offset” al stratului roșu k / 2 (LightBurn decalează în afară la contur și înăuntru la gaură). Dacă `k`
  din piesă și `k` din gaură diferă cu peste 0,05, spune-mi amândouă: fasciculul nu e rotund sau focalizarea nu e bună.
- **Marginile găurii inegale (peste 0,1):** piesa s-a mișcat până la tăierea găurii, deci ordinea din fișier nu s-a păstrat
  (sau placajul nu stă plat). Spune-mi și ce ordine arăta programul laserului.
- **Fanta mai scurtă sau strâmbă:** piesa a căzut sau s-a mișcat înaintea fantei: tot ordinea.
- **Marcajul a trecut prin placaj, sau gravura a ars până la capăt:** puterea straturilor albastru și negru; spune-mi
  valorile cu care a ieșit bine, le trec în fișă.
- **Culorile:** spune-mi pe ce straturi (numerele paletei) le-a pus programul tău; de aici rămâne sau se schimbă §3. Până
  atunci, dacă le pune greșit, alege la „Programul laserului” **Personalizat** și schimbă culoarea stratului în tabel; spune-mi
  culorile cu care a mers, le trec în profilul lui (ADR 0391, „De verificat pe programul owner-ului”).
