# Fișa plăcii 17

**Ce probează:** textura din forma frezei (ADR 0307), pe lemn, cu frezele pe care le ai:
- **textura regulată**: ținta din propunerea de simplitate a etapei 17, „textura cu pasul 10: 10 perioade pe 100,0 ±0,3;
  adâncimea texturii 1,00 ±0,1”;
- **textura rolului** „textură” din Tăierea, cu valorile ei implicite pentru bila Ø6: cum arată și că nu iese din desen;
- **textura în V**, la 45°, pe un cerc: forma V și unghiul rândurilor;
- **timpul:** cronometrul față de estimarea aplicației (ADR 0046), cu ±10 %.

Fiecare cotă de mai jos e prezisă de oracolul independent al simulării, pe aceste fișiere (`test/unit/placa17.test.ts`), față
de modelul pe hârtie. Placa arată dacă lemnul spune același lucru. Asta nu se poate dovedi fără mașină: diametrul efectiv al
frezelor, bătaia lor, cum se rupe lemnul pe crestele subțiri și timpul.

Programele sunt scrise de aplicație pe drumul ei (`test/placi/placa-17/genereaza.ts`): documentul trece prin ușa aplicației, iar
exportul pune câte un fișier pe freză, pe contractul GRBL 1.1. Ordinea tăierii e de mână: A și B cu bila, apoi C cu V90.

**Restul etapei 17** (ghilotina, burghiele multiple, exportul pentru laser) își pune părțile pe aceeași foaie (sau pe una mai
mare), în feliile lor. Fișa crește odată cu ele.

## Ce îți trebuie

- O bucată de **MDF de 18 mm**, de cel puțin **200 × 150 mm**.
- Două freze, amândouă cu Ø6 la partea tăietoare: **bilă** (T2) și **V90** (T3).
- Un șubler cu tijă de adâncime și o lupă (scobiturile sunt de 1 mm).

## Părțile

Coordonatele sunt pe foaie (zero în colțul stânga-jos al bucății), în mm.

| Partea | Unde | Freza | Pe hârtie |
|---|---|---|---|
| A, textura regulată | dreptunghiul de 100 × 30 cu colțul în (20, 100) | bilă | 6 rânduri la 0°, la 5; pe fiecare, 10 scobituri de 10, toate adânci de 1, în arc; „Centrul pe desen” |
| B, textura rolului | dreptunghiul de 80 × 40 cu colțul în (20, 20) | bilă | rânduri la 0°, la 4; scobituri între 12 și 24, suprapuse cel mult 3, adânci între 0,5 și 1, în arc; „Înăuntru”; sămânța piesei |
| C, textura în V | cercul Ø50 cu centrul în (155, 50) | V90 | rânduri la 45°, la 3; scobituri între 8 și 16, suprapuse cel mult 2, adânci între 0,5 și 1, în V; „Înăuntru”; sămânța 7 |

## Fișierele

| Fișierul | Freza | Ce taie | Linii | SHA-256 |
|---|---|---|---:|---|
| [placa-17-1-T2.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-17/placa-17-1-T2.nc) | bilă Ø6 | A: 60 de scobituri; B: 46 de scobituri | 1 848 | `b569b40f160d27a4139e209b83dd32f01f783fd241b636395b60a51675186273` |
| [placa-17-2-T3.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-17/placa-17-2-T3.nc) | V90 | C: 60 de scobituri | 330 | `1eb6f0342c8c3d0ff4c79c0765970edb8d40ac75322c288c195e66e367ec013e` |

Ca să verifici că fișierul de la mașină e exact acesta, rulează în dosarul lui:

```powershell
Get-FileHash .\placa-17-1-T2.nc -Algorithm SHA256
```

## Cum le tai

1. Prinde bucata pe masă. Zero X și Y e în colțul stânga-jos al bucății, iar **Z0 e pe fața de sus a MDF-ului**.
2. Rulează fișierele în ordine: **1 (T2)**, apoi **2 (T3)**.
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

**Cronometrează fiecare fișier**, de la pornire până la oprirea axului, și trimite-mi timpii împreună cu răspunsul mașinii la
`$$`. Comparația cu estimarea, cu toleranța ±10 %, intră în teste odată cu cotele. Scobiturile sunt multe mișcări scurte, deci
aici accelerațiile mașinii contează mai mult decât avansul.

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

## Ce devin măsurătorile

- **A, adâncimea la mijloc mai mică sau mai mare decât 1,00:** zero-ul Z sau raza efectivă a bilei. Adâncimea pe creastă (0,19)
  și lățimea șanțului (4,47) o despart: o bilă mai mare dă un șanț mai lat la aceeași adâncime.
- **A, crestele nu la 10:** pasul mașinii pe X (`$100`), dacă lungimea de 80,0 iese altfel; spune-mi cât ai măsurat.
- **A, creasta dintre rânduri ruptă:** MDF-ul nu ține 0,53; o distanță mai mare între rânduri (6) o lasă mai groasă.
- **B, C:** cum arată. Spune-mi dacă textura rolului îți place așa sau vrei alte valori implicite (scobiturile mai lungi, mai
  dese, mai adânci).
- **Timpul:** față de estimare, pe setările mașinii tale (`$$`).
