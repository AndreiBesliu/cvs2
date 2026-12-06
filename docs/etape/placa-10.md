# Fișa plăcii 10

**Partea traseelor** (ADR 0183, felia 10.5↑c). Restul plăcii etapei 10 (curba în arce, decuparea; `PLAN.md` §4, rândul 10) se
adaugă aici, cu feliile lor.

**Ce probează:** transformarea traseelor prin piesa lor (ADR 0183 §1), pe lemn:
- **oglindirea față de x = 150**: L-ul oglindit stă exact în oglinda celui original, iar **sensul de tăiere rămâne urcarea**
  (bucla conturului merge tot orar), nu imaginea literală a traseului;
- **rotirea cu 90°**: L-ul rotit stă unde spune rotirea, cu șanțul și gaura la locul lor;
- **același șanț pe toate trei**: lățimea, adâncimea și racordul din colțul dinăuntru, identice;
- **timpul:** cronometrul față de estimarea aplicației (ADR 0046), cu ±10 %.

Fiecare cotă de mai jos e prezisă de oracolul independent al simulării, pe acest fișier (`test/unit/placa10.test.ts`), față de
modelul pe hârtie, celulă cu celulă, la 0,25 mm. Placa arată dacă lemnul spune același lucru. Fără mașină nu se poate dovedi:
diametrul efectiv al frezei, bătaia ei și timpul.

Programul e scris de aplicație pe drumul ei (`test/placi/placa-10/genereaza.ts`): documentul trece prin ușa aplicației, iar
exportul îl scrie pe contractul GRBL 1.1. Cele trei L-uri sunt ce faci în aplicație cu bara traseului: originalul, apoi
**Oglindește orizontal** cu ancora pe x = 150 și **Rotește 90°**.

## Ce îți trebuie

- O bucată de **MDF de 18 mm**, de cel puțin **300 × 200 mm**.
- Freza **plată Ø6** (T1).
- Un șubler cu tijă de adâncime.

## Piesa și locurile

Piesa e un **L** de 70 × 60, cu brațele late de 25 (colțul L-ului în (0, 0); brațul de jos până la x = 70, cel din stânga până
la y = 60), cu o **gaură Ø12** cu centrul în (12,5; 45). Pe fiecare loc: șanțul conturului pe exterior și gaura, la **2 mm**,
dintr-o trecere, fără urechi (piesa nu se desprinde).

Coordonatele sunt pe foaie (zero în colțul stânga-jos al bucății), în mm.

| Locul | Cum | Colțul L-ului | Gaura (centrul) | Colțul dinăuntru al nișei |
|---|---|---|---|---|
| I, originalul | — | (30, 110) | (42,5; 155) | (55, 135) |
| O, oglinda | față de x = 150: x' = 300 − x | (270, 110), cu brațul de jos spre stânga | (257,5; 155) | (245, 135) |
| R, rotitul | cu 90°, în (180, 20): (x, y) ↦ (180 − y, 20 + x) | (180, 20), cu brațul de jos în sus | (135; 32,5) | (155, 45) |

## Fișierul

| Fișierul | Freza | Ce taie | Linii | SHA-256 |
|---|---|---|---:|---|
| [placa-10-1-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-10/placa-10-1-T1.nc) | plată Ø6 | I, O, R: gaurile, apoi conturul, la 2 | 76 | `63037b2042a054e989aa550f0e6e535719edea5a25fe1e4b204cfc6c6906f035` |

Ca să verifici că fișierul de la mașină e exact acesta, rulează în dosarul lui:

```powershell
Get-FileHash .\placa-10-1-T1.nc -Algorithm SHA256
```

## Cum îl tai

1. Prinde bucata pe masă. Zero X și Y e în colțul stânga-jos al bucății, iar **Z0 e pe fața de sus a MDF-ului**.
2. Rulează fișierul. **Uită-te la conturul lui O**: freza îl ocolește în același sens ca pe I (orar, privit de sus), nu invers.

Regimul e cel implicit al aplicației: axul la 18 000 rot/min, cu o pauză de 3 s după pornire; avansul 1 000 mm/min, plonjarea
300 mm/min; Z sigur la 5 mm.

## Timpul (ADR 0046)

Estimarea aplicației, cu modelul planificatorului GRBL 1.1h, pe setările lui din fabrică: **4 min 12 s**.

**Cronometrează fișierul**, de la pornire până la oprirea axului, și trimite-mi timpul împreună cu răspunsul mașinii la `$$`.

## Ce măsori

Adâncimile se măsoară de pe fața plăcii, cu tija șublerului; lățimile, la față. Pe fiecare loc, aceleași cote:

| Cota | I | O | R | Valoarea | Toleranța |
|---|---|---|---|---:|---:|
| adâncimea șanțului, lângă brațul din stânga (la 3 de el) | (27, 140) | (273, 140) | (150, 17) | 2,00 | ±0,1 |
| lățimea șanțului, la față | peste tot | peste tot | peste tot | 6,00 | ±0,2 |
| adâncimea în gaură | (42,5; 155) | (257,5; 155) | (135; 32,5) | 2,00 | ±0,1 |
| diametrul găurii, la față | — | — | — | 12,00 | ±0,2 |
| fața L-ului (neatinsă) | (80, 122) | (220, 122) | (168, 70) | 0 | — |
| nișa, departe de L (neatinsă) | (75, 155) | (225, 155) | (135, 65) | 0 | — |
| racordul din colțul dinăuntru al nișei | raza 3, cu centrul în (58, 138) | în (242, 138) | în (152, 48) | 3,0 | ±0,3 |
| distanța dintre marginile din afară ale șanțurilor stângi ale lui I și O, pe y = 140 | x = 24 | x = 276 | — | 252,0 | ±0,3 |

Pe hârtie: drumul frezei e L-ul decalat cu 3 spre afară, cu colțurile din afară rotunjite cu raza 3; freza Ø6 taie de la L
până la 6 de el. În colțul dinăuntru al nișei, freza nu intră: lasă un racord cu raza ei, 3. Gaura e freza pe un cerc cu raza
3, deci Ø12 plin la 2. Pe O, totul e oglinda lui I față de x = 150; pe R, lucrul lui I rotit cu 90°.

## Ce devin măsurătorile

- **O nu e în oglinda lui I** (distanța de 252 sau cotele lui O față de cele ale lui I): oglindirea s-a făcut cu altă ancoră;
  spune-mi cotele măsurate.
- **Conturul lui O tăiat în sens invers** (alt finisaj pe perete decât la I): oglindirea a schimbat sensul de tăiere; e o
  greșeală a aplicației, trimite-mi o poză cu pereții celor două.
- **Șanțul mai lat decât 6,00:** freza bate sau are alt diametru; e același pe toate trei locurile.
- **Timpul:** față de estimare, pe setările mașinii tale (`$$`).
