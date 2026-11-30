# Fișa plăcii 16

**Ce probează:** operațiile noi ale etapei 16 (ADR 0306), pe lemn, cu frezele pe care le ai:
- **canelura cu capetele în rampă** (§1): adâncimea și lățimea pe rampă și la mijloc;
- **încrucișările** (§2): linia de deasupra trece neîntreruptă, iar cea de dedesubt se oprește înainte și iese în rampă;
- **teșirea** (§3): peretele la 45° și fundul plat, tăiat de freza plată;
- **perna ridicată** (§4): banda coborâtă de jur împrejur și muchia rotunjită a insulei;
- **timpul:** cronometrul față de estimarea aplicației (ADR 0046), cu ±10 %.

Fiecare cotă de mai jos e prezisă de oracolul independent al simulării, pe aceste fișiere (`test/unit/placa16.test.ts`), față
de modelul pe hârtie. Placa arată dacă lemnul spune același lucru. Asta nu se poate dovedi fără mașină: diametrul efectiv al
frezelor, bătaia lor, cum se rupe lemnul pe muchii și timpul.

Programele sunt scrise de aplicație pe drumul ei (`test/placi/placa-16/genereaza.ts`): documentul trece prin ușa aplicației, iar
exportul pune câte un fișier pe freză, pe contractul GRBL 1.1. Ordinea tăierii e de mână (teșirea, încrucișările, perna,
canelura), ca să fie trei schimbări de freză, nu patru.

**Marginea cu decalare (§5)** cere o freză de rotunjire (o freză profilată), pe care n-o ai încă. Rămâne în afara plăcii: spune-mi
ce freză de rotunjire ai sau vrei să cumperi (raza, diametrul) și îi pun partea ei, E, pe aceeași foaie.

## Ce îți trebuie

- O bucată de **MDF de 18 mm**, de cel puțin **200 × 150 mm**.
- Trei freze, toate cu Ø6 la partea tăietoare: **plată** (T1), **bilă** (T2) și **V90** (T3).
- Un șubler cu tijă de adâncime. Pentru capetele în rampă și pentru muchia pernei, o lupă ajută.

## Părțile

Coordonatele sunt pe foaie (zero în colțul stânga-jos al bucății), în mm.

| Partea | Unde | Freza | Pe hârtie |
|---|---|---|---|
| A, canelura | linia de la (20, 120) la (110, 120) | bilă | adâncă de 3, cu capetele în rampă liniară de 20 |
| B, încrucișările | două linii în X: de la (130, 90) la (180, 140), deasupra, și de la (130, 140) la (180, 90), dedesubt; crucea în (155, 115) | V90 | adânci de 2, jocul 1, rampa 5 |
| C, teșirea | cercul Ø50 cu centrul în (50, 55) | V90, fundul cu plata | adâncă de 2,5, peretele la 45° |
| D, perna ridicată | dreptunghiul de 50 × 30 cu colțul în (120, 25) | bilă, banda cu plata | înaltă de 3, muchia un sfert de cerc cu raza 3, banda de 12 |

## Fișierele

| Fișierul | Freza | Ce taie | Linii | SHA-256 |
|---|---|---|---:|---|
| [placa-16-1-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-16/placa-16-1-T1.nc) | plată Ø6 | C: fundul plat al teșirii, Ø45 la 2,5 | 43 | `546463af735bc9cdf03c7b8ad71dc8fcc40f0de259bf544a2068ac0240d155ac` |
| [placa-16-2-T3.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-16/placa-16-2-T3.nc) | V90 | C: peretele teșirii; B: încrucișările | 45 | `24363f28b6faa6900b6de4a589c6055ec56a5b7f63472d232d690d8eff19e238` |
| [placa-16-3-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-16/placa-16-3-T1.nc) | plată Ø6 | D: banda pernei, la 3, în două treceri | 93 | `42eed7e2acb0f85cd8a60d41fef2441fe4aad19dd7d4e331d401b685ceb0ae7d` |
| [placa-16-4-T2.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-16/placa-16-4-T2.nc) | bilă Ø6 | D: muchia pernei; A: canelura | 170 | `299c8339ddabbec21cc9cf9f133f6f6e01205e77462bcd6efc8f3ce3f9277c7a` |

Ca să verifici că fișierul de la mașină e exact acesta, rulează în dosarul lui:

```powershell
Get-FileHash .\placa-16-1-T1.nc -Algorithm SHA256
```

## Cum le tai

1. Prinde bucata pe masă. Zero X și Y e în colțul stânga-jos al bucății, iar **Z0 e pe fața de sus a MDF-ului**.
2. Rulează fișierele în ordine: **1 (T1)**, **2 (T3)**, **3 (T1 din nou)**, **4 (T2)**.
3. La fiecare schimbare de freză, **refă doar zero Z**, pe fața de sus, cu freza nouă. X și Y rămân.

Regimul e cel implicit al aplicației: axul la 18 000 rot/min, cu o pauză de 3 s după pornire; avansul 1 000 mm/min, plonjarea
300 mm/min; Z sigur la 5 mm.

## Timpul (ADR 0046)

Estimarea aplicației, cu modelul planificatorului GRBL 1.1h:

| Fișierul | Pe setările din fabrică ale GRBL 1.1h | Pe o mașină cu $110 = $111 = 5 000, $112 = 1 000, $120 = $121 = 500, $122 = 200 |
|---|---:|---:|
| placa-16-1-T1.nc | 1 min 30 s | 41 s |
| placa-16-2-T3.nc | 1 min 54 s | 51 s |
| placa-16-3-T1.nc | 3 min 45 s | 1 min 45 s |
| placa-16-4-T2.nc | 7 min 18 s | 3 min 13 s |

**Cronometrează fiecare fișier**, de la pornire până la oprirea axului, și trimite-mi timpii împreună cu răspunsul mașinii la
`$$`. Comparația cu estimarea, cu toleranța ±10 %, intră în teste odată cu cotele.

## Ce măsori

Toate cotele se măsoară după cele patru fișiere. Adâncimile se măsoară de pe fața plăcii, cu tija șublerului, în punctele din
tabel; lățimile, la față.

### A, canelura (pe linia y = 120)

| Cota | Unde (x, y) | Valoarea | Toleranța |
|---|---|---:|---:|
| adâncimea la mijloc | (65, 120) | 3,00 | ±0,1 |
| lățimea la mijloc | x = 65 | 6,00 | ±0,2 |
| adâncimea plină începe la | x = 40 și x = 90 | 3,00 | ±0,1 |
| adâncimea la 10 de capăt | (30, 120) și (100, 120) | 1,53 | ±0,1 |
| lățimea la 10 de capăt | x = 30 și x = 100 | 5,22 | ±0,2 |
| adâncimea la 5 de capăt | (25, 120) și (105, 120) | 0,78 | ±0,1 |
| lățimea la 5 de capăt | x = 25 și x = 105 | 4,02 | ±0,2 |

Pe hârtie: adâncimea crește liniar, cu 3 mm pe 20 (panta g = 0,15). Bila taie pe axă puțin mai adânc decât calea, cu
R(√(1 + g²) − 1) = 0,034, deci 1,53 în loc de 1,50 la 10 de capăt. Lățimea la față e 2·√(R² − ((R − g·s) / √(1 + g²))²) la
distanța s de capăt, cu R = 3. Capetele încep foarte subțire, chiar la x = 20 și la x = 110.

### B, încrucișările (crucea în (155, 115))

| Cota | Unde (x, y) | Valoarea | Toleranța |
|---|---|---:|---:|
| linia de deasupra, la cruce | (155, 115) | 2,00, neîntreruptă | ±0,1 |
| lățimea liniilor, la față | departe de cruce | 4,00 | ±0,2 |
| lemnul dintre marginea liniei de deasupra și capătul celei de dedesubt, pe axa ei | de fiecare parte a crucii | 3,0 | ±0,3 |
| linia de dedesubt, la 7,5 de cruce | (160,30; 109,70) și (149,70; 120,30) | 1,00 | ±0,1 |
| linia de dedesubt, plină, de la 10 de cruce | (162,07; 107,93) și (147,93; 122,07) | 2,00 | ±0,1 |

Pe hârtie: cu V90 la 2, linia are 4 la față. Cea de dedesubt nu taie în banda lărgită a celei de deasupra, R = 2 + 1 (jocul)
+ 2 = 5 de axa ei. De acolo urcă pe rampa de 5 până la adâncimea plină, la 10. Între marginea liniei de deasupra (la 2) și
capătul celeilalte (la 5) rămân 3 mm de lemn, de fiecare parte.

### C, teșirea (centrul în (50, 55))

| Cota | Unde (x, y) | Valoarea | Toleranța |
|---|---|---:|---:|
| diametrul la față | — | 50,00 | ±0,2 |
| adâncimea în centru | (50, 55) | 2,50 | ±0,1 |
| diametrul fundului plat | — | 45,0 | ±0,3 |
| adâncimea pe perete, la r = 24 | (74, 55) | 1,00 | ±0,15 |

Pe hârtie: adâncimea e min(2,5, σ), unde σ e distanța de la marginea cercului spre centru. Peretele e la 45°, deci fundul plat
începe la 2,5 înăuntru: Ø45.

### D, perna ridicată (insula de la x 120 la 170, de la y 25 la 55)

| Cota | Unde (x, y) | Valoarea | Toleranța |
|---|---|---:|---:|
| adâncimea benzii | (114, 40) | 3,00 | ±0,1 |
| marginea din afară a benzii, la față | pe y = 40, de la x = 108 la x = 182; pe x = 145, de la y = 13 la y = 67 | 74,00 × 54,00 | ±0,2 |
| fața insulei | (145, 40) | la față, neatinsă | — |
| muchia, la 0,5 de contur | (120,5; 40) | 1,34 | ±0,15 |
| muchia, la 1,5 de contur | (121,5; 40) | 0,40 | ±0,1 |
| muchia se termină (insula e plată) | de la x = 123 | la față | — |

Pe hârtie: muchia e un sfert de cerc convex cu raza 3. Adâncimea ei la distanța σ de contur, spre interior, e
3 − √(9 − (3 − σ)²), până la σ = 3, unde începe fața plată a insulei (44 × 24). Banda de 12 e coborâtă la 3 de jur împrejur, cu
colțurile din afară rotunjite cu raza 12. La baza muchiei, sub jumătatea înălțimii (la mai puțin de 0,4 de contur), bila lasă un
racord cu raza ei, 3, deasupra sfertului de cerc. Freza plată taie fundul benzii până la contur.

## Ce devin măsurătorile

- **Canelura mai lată decât 6,00 la mijloc:** bila taie mai lat (bătaia) sau are raza mai mare. Din adâncimea și lățimea la 10 de
  capăt se vede dacă rampa e liniară.
- **Încrucișările:** dacă linia de dedesubt intră în cea de deasupra, jocul de 1 mm e prea mic pentru freza ta (vârful V90 bate).
  Spune-mi lemnul măsurat dintre ele.
- **Teșirea:** un perete care nu e la 45° înseamnă un vârf teșit al frezei V90. Diferența de adâncime dintre fund și perete, la
  r = 24, dă vârful efectiv.
- **Perna:** o bandă mai adâncă sau mai puțin adâncă decât 3,00 e zero-ul Z refăcut la a doua montare a frezei plate (fișierul 3).
  O muchie cu trepte vizibile cere inele mai dese (pasul lateral e 0,5).
- **Timpul:** față de estimare, pe setările mașinii tale (`$$`).
