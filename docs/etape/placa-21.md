# Fișa plăcii 21

**Ce probează:** un model 3D mai înalt decât placa, tăiat în felii și lipit (ADR 0394, rândul 105 din prag). O cupolă înaltă
de 54 mm, din trei foi de MDF 18, câte o felie pe foaie, cu găurile de centrare pentru dibluri. Măsurătorile răspund la patru
întrebări:
- **fiecare felie:** platoul de la față, pereții cupolei și pielea de sub fund, față de ce prezice aplicația;
- **lipiturile:** fundul fiecărei felii stă pe platoul celei de dedesubt, cu o treaptă de cel mult 0,3 mm pe o parte;
- **alinierea:** foile puse una peste alta pe două dibluri Ø6 dau cupola fără să se miște feliile între ele;
- **timpul:** cronometrul față de estimarea aplicației (ADR 0046), cu ±10 %.

Fiecare cotă de mai jos e prezisă de oracolul independent al simulării, pe aceste fișiere (`test/unit/placa21.test.ts`). Placa
arată dacă lemnul spune același lucru. Fără mașină nu se pot dovedi: lemnul lăsat pe pereții abrupți, treptele de la lipituri,
alinierea pe dibluri, ținerea urechilor și timpul.

Programele sunt scrise de aplicație pe drumul ei (`test/placi/placa-21/genereaza.ts`):
- modelul vine dintr-o rețea, ca un STL importat, cu precizia (celula) de 0,25 mm;
- rolul e „Model 3D” (întâi degroșarea, apoi finisarea);
- „Taie în felii…” după grosimea foii (18 mm), cu pielea implicită de 0,5 mm și cu găurile de centrare Ø6;
- exportul fiecărei foi pune câte un fișier pe freză, pe contractul GRBL 1.1.

## Ce îți trebuie

- Trei bucăți de **MDF de 18 mm**, de cel puțin **90 × 90 mm** fiecare. Însemnează pe fiecare colțul stânga-jos (zero-ul XY).
- Două freze cu Ø6: **plată** (T1) și **bilă** (T2).
- Cleme sau șuruburi care prind fiecare bucată pe masă în afara zonei feliei (de la x 15 la 75, y 15 la 75): felia o țin
  urechile conturului, de 2 mm (vezi „Urechile”), fără bandă.
- Două **dibluri Ø6** (sau tijă de 6), lungi de cel mult 50 mm, și aracet pentru lemn.
- Un șubler cu tijă de adâncime.

## Cupola și feliile

Cupola e un elipsoid de rotație tăiat la ecuator: baza Ø40, înălțimea 54, centrul în (45, 45) pe fiecare foaie. Pe hârtie,
la distanța d de centru, are înălțimea z(d) = 54 · √(1 − (d / 20)²). Coordonatele sunt pe foaie (zero în colțul stânga-jos).

| Felia | Foaia | Ține din cupolă | Platoul de la față, pe hârtie | Fundul, pe hârtie |
|---|---|---|---|---|
| 1 | prima | z de la 0 la 18 | Ø37,71 (unde z = 18) | Ø40,00 |
| 2 | a doua | z de la 18 la 36 | Ø29,81 (unde z = 36) | Ø37,71 |
| 3 | a treia | z de la 36 la 54 | vârful, la față | Ø29,81 |

Fața plăcii fiecărei felii e sus în cupolă: felia 1 are fața la z = 18, felia 3 la vârf. Fundul feliei de deasupra e chiar
platoul celei de dedesubt, deci puse una peste alta dau cupola.

Pe fiecare foaie, aplicația pune:
- **degroșarea și finisarea** pe cutia cupolei (40 × 40, de la x 25 la 65), până la 17,5 sub față: rămân 0,5 mm de lemn sub
  fund (pielea), care țin felia cât se finisează; ele ocolesc locurile urechilor (ADR 0394, întrebarea 7, a), deci acolo
  lemnul rămâne la vârful urechii, pe un culoar de la ureche spre foaia întreagă;
- **găurile de centrare** Ø6, prin foaie, la (14, 14) și (76, 76), aceleași pe toate trei;
- **conturul feliei**, prin foaie, cu freza plată pe dinafară, cu patru urechi de 2 mm, pe diagonale.

## Fișierele

Pe fiecare foaie, trei fișiere, în ordine: T1, T2, apoi iar T1.

| Fișierul | Freza | Ce taie | Linii | SHA-256 |
|---|---|---|---:|---|
| [placa-21-felia-1-1-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-21/placa-21-felia-1-1-T1.nc) | plată Ø6 | felia 1, degroșarea: trepte de 3 mm, liniile la 2,5, adaosul 0,5 | 1 046 | `14206782b292ab63ff7577147ca9af25ed7937c6e20ceac905b3b9a8f2baf60b` |
| [placa-21-felia-1-2-T2.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-21/placa-21-felia-1-2-T2.nc) | bilă Ø6 | felia 1, finisarea: treceri de 3 mm, liniile la 1,5 | 2 976 | `4ffe088fa76a40e93df9548c1cff7c8194dce0482f57055685544ac85fa0898b` |
| [placa-21-felia-1-3-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-21/placa-21-felia-1-3-T1.nc) | plată Ø6 | felia 1, găurile de centrare și conturul, prin foaie | 999 | `c68e233fbfef803ed5a49b7fd240830b1d13cb38c1725c099128249016cf7524` |
| [placa-21-felia-2-1-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-21/placa-21-felia-2-1-T1.nc) | plată Ø6 | felia 2, degroșarea | 1 580 | `823cabc3b7e607e64b8636461e07ddd73ff207b4bb4584b69be1b86f9eca4614` |
| [placa-21-felia-2-2-T2.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-21/placa-21-felia-2-2-T2.nc) | bilă Ø6 | felia 2, finisarea | 3 561 | `b31f79d9b9df1790b63d502516fbd216dc692aeb3e3523b27d64b343b23387e3` |
| [placa-21-felia-2-3-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-21/placa-21-felia-2-3-T1.nc) | plată Ø6 | felia 2, găurile de centrare și conturul | 6 087 | `86eba92b192ee779edbebc1da41be40933da78c5021f00cec548caa0cc1b8cf5` |
| [placa-21-felia-3-1-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-21/placa-21-felia-3-1-T1.nc) | plată Ø6 | felia 3, degroșarea | 2 068 | `83d3b3d50ec275e6c98f3cf82d1a6e4eb2d8c4157de912ce1ac266213a8be128` |
| [placa-21-felia-3-2-T2.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-21/placa-21-felia-3-2-T2.nc) | bilă Ø6 | felia 3, finisarea | 3 952 | `9cbef80bbbedcbde37b1a032ffe2223c7445137f3f0f0d64a92aa51cf21a5d4a` |
| [placa-21-felia-3-3-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-21/placa-21-felia-3-3-T1.nc) | plată Ø6 | felia 3, găurile de centrare și conturul | 4 023 | `4d63f03eef501f2503a3a3164e800593f7749967b630ba9491ed683d2861a293` |

Ca să verifici că fișierul de la mașină e exact acesta, rulează în dosarul lui:

```powershell
Get-FileHash .\placa-21-felia-1-1-T1.nc -Algorithm SHA256
```

## Cum le tai

Pe fiecare foaie, de la felia 1 la felia 3:

1. Prinde bucata pe masă cu cleme sau șuruburi, în afara zonei feliei. Zero X și Y e în colțul stânga-jos al bucății (cel
   însemnat), iar **Z0 e pe fața de sus a MDF-ului**.
2. Rulează **fișierul 1** (T1, freza plată).
3. Schimbă freza cu bila și **refă doar zero Z**, pe fața de sus. X și Y rămân.
4. Rulează **fișierul 2** (T2). **Măsoară acum cotele foii** (mai jos): după contur, felia e prinsă doar în urechi.
5. Schimbă freza cu cea plată și refă zero Z. Rulează **fișierul 3** (găurile și conturul). Nu rupe urechile.

Regimul e cel implicit al aplicației: axul la 18 000 rot/min, cu o pauză de 3 s după pornire; avansul 1 000 mm/min, plonjarea
300 mm/min; Z sigur la 5 mm. Freza coboară cu avansul de plonjare oriunde coboară abrupt, nu doar la plonjările pe loc.

### Urechile

Conturul lasă patru urechi de 8 mm, înalte de 2 mm deasupra fundului plăcii, pe diagonale. Degroșarea și finisarea nu ating
locurile lor (ADR 0394, întrebarea 7, a; felia 21.C↑e): de la fiecare ureche, un culoar lat de 15 mm merge spre colțul bucății,
cu lemnul la vârful urechii (16 mm sub față), deci urechea ține felia de foaia întreagă, nu de piele. În piesă, lângă ureche,
poate rămâne puțin lemn peste cupolă, cel mult până la vârful urechii: îl scoți la șlefuire, odată cu urma urechii.

## Lipirea

1. Pune foaia 1 cu fața în sus și bagă diblurile în găurile ei. Pune peste ea foaia 2, apoi foaia 3, toate cu fața în sus și cu
   colțul însemnat în același loc, pe dibluri.
2. Ridică foile 2 și 3, unge cu aracet platoul feliei 1 și pe cel al feliei 2, apoi pune-le la loc pe dibluri și strânge-le.
   Feliile rămân prinse în rame de urechi, deci diblurile le țin aliniate.
3. După ce se usucă, taie urechile (au 2 mm; cu un cuțit sau cu un ferăstrău mic) și scoate cupola din rame. Șlefuiește urmele
   urechilor.

## Timpul (ADR 0046)

Estimarea aplicației, cu modelul planificatorului GRBL 1.1h:

| Fișierul | Pe setările din fabrică ale GRBL 1.1h | Pe o mașină cu $110 = $111 = 5 000, $112 = 1 000, $120 = $121 = 500, $122 = 200 |
|---|---:|---:|
| placa-21-felia-1-1-T1.nc | 24 min 6 s | 9 min 21 s |
| placa-21-felia-1-2-T2.nc | 41 min 33 s | 16 min 7 s |
| placa-21-felia-1-3-T1.nc | 4 min 53 s | 1 min 55 s |
| placa-21-felia-2-1-T1.nc | 27 min 23 s | 10 min 34 s |
| placa-21-felia-2-2-T2.nc | 42 min 48 s | 16 min 54 s |
| placa-21-felia-2-3-T1.nc | 4 min 35 s | 1 min 52 s |
| placa-21-felia-3-1-T1.nc | 24 min 20 s | 10 min 4 s |
| placa-21-felia-3-2-T2.nc | 35 min 22 s | 15 min 8 s |
| placa-21-felia-3-3-T1.nc | 4 min 36 s | 1 min 43 s |
| **toate** | **3 h 29 min** | **1 h 23 min** |

**Cronometrează fiecare fișier**, de la pornire până la oprirea axului, și trimite-mi timpii împreună cu răspunsul mașinii la
`$$`. Comparația cu estimarea, cu toleranța ±10 %, intră în teste odată cu cotele.

## Ce măsori

### Pe fiecare foaie, după fișierul 2

Adâncimile se măsoară de pe fața plăcii, cu tija șublerului. Diametrele platoului, cu fălcile, la față, pe rândul prin
centru (y = 45, pe X) și pe coloana prin centru (x = 45, pe Y).

| Felia | Cota | Unde | Prezisă | Pe hârtie | Toleranța |
|---|---|---|---:|---:|---:|
| 1 | platoul de la față, pe X / pe Y | prin (45, 45) | 38,5 / 38,0 | 37,71 | ±0,2 |
| 2 | platoul de la față, pe X / pe Y | prin (45, 45) | 30,6 / 30,0 | 29,81 | ±0,2 |
| 2 | adâncimea pe perete | (29, 45) | 1,82 | 3,60 | ±0,15 |
| 3 | adâncimea pe cupolă | (35, 45) | 6,47 | 7,23 | ±0,15 |
| 3 | adâncimea pe cupolă | (40, 45) | 1,37 | 1,72 | ±0,1 |
| 3 | vârful | (45, 45) | la față | la față | ±0,1 |
| 1, 2, 3 | culoarul urechii, în colțurile cutiei | (25,2, 25,2) și (64,8, 64,8) | 16,00 … 15,88 | 16,00 | ±0,1 |
| 3 | pielea, pe axe, dincolo de fanta conturului | (66,55, 45) și (45, 23,45) | 17,50 … 17,38 | 17,50 | ±0,1 |

**Aplicația nu taie niciodată sub model, dar lasă lemn peste el pe pereții abrupți.** CAM-ul lucrează pe câmpul conservativ al
rețelei, la celula de 0,25 mm (ADR 0350 §4): pe o pantă mare, cea mai înaltă valoare dintr-o celulă e mult deasupra celei din
mijlocul ei, iar bila nu intră în treptele câmpului. Pe cupolă, la (35, 45), rămân 0,8 mm; pe peretele aproape vertical al
feliei 2, la (29, 45), 1,8 mm; de aceea platourile ies cu câteva zecimi mai late decât pe hârtie.

### După fișierul 3, pe fiecare foaie

| Cota | Unde | Prezisă | Toleranța |
|---|---|---:|---:|
| găurile de centrare | (14, 14) și (76, 76) | Ø6, prin foaie | ±0,1 |
| distanța dintre centrele găurilor | pe diagonală | 87,68 | ±0,1 |
| urechile conturului | patru, de 8 mm, pe diagonale | 2 mm | ±0,1 |

### După lipire

| Cota | Unde | Prezisă | Pe hârtie | Toleranța |
|---|---|---:|---:|---:|
| fundul feliei 1 (baza cupolei), pe X / pe Y | jos | 40,0 / 40,0 | 40,00 | ±0,2 |
| fundul feliei 2, pe X / pe Y | la prima lipitură | 37,9 / 37,9 | 37,71 | ±0,2 |
| fundul feliei 3, pe X / pe Y | la a doua lipitură | 30,1 / 30,1 | 29,81 | ±0,2 |
| treapta la prima lipitură (pe o parte) | pe X / pe Y | 0,3 / 0,05 | 0 | ±0,1 |
| treapta la a doua lipitură (pe o parte) | pe X / pe Y | 0,25 / −0,05 | 0 | ±0,1 |
| înălțimea cupolei | de la bază la vârf | 54,0 | 54,00 | ±0,3 |
| deplasarea între felii | la lipituri, cu degetul | nesimțită | 0 | — |

Treapta e jumătate din diferența dintre platoul feliei de jos și fundul celei de sus; una negativă (−0,05 pe Y, la a doua
lipitură) înseamnă că felia de sus iese peste platou cu atât, sub prag.

## Ce devin măsurătorile

- **Platoul mai lat decât în tabel:** freza a lăsat mai mult pe perete (bila bate sau e mai mică decât Ø6). Mai îngust: zero-ul
  Z al lui T2 e prea jos.
- **Adâncimile de pe cupolă, toate mai mari cu aceeași diferență:** zero-ul Z al lui T2 sau lungimea bilei.
- **Pielea diferită de 0,5:** grosimea plăcii (MDF-ul nu e chiar 18) sau zero-ul Z al lui T1.
- **Urechile sub 2 mm:** la fel, grosimea plăcii sau zero-ul Z; sub 1 mm, felia se poate mișca la sfârșitul conturului.
- **O deplasare între felii la lipire:** găurile (bătaia frezei, jocul diblului) sau zero-ul XY diferit între foi.
- **O treaptă mai mare decât în tabel:** conturul feliei de sus sau platoul celei de jos; măsoară-le separat.

Valorile intră ca date ale frezelor (ADR 0300) și ca transcrierea plăcii, citite și de CAM, și de oracol, nu din cod.

## Întrebările

1. **Urechile:** răspunsă pe 10.12 (a): degroșarea și finisarea nu ating locurile urechilor, deci au 2 mm și țin felia fără
   bandă (felia 21.C↑e).
2. **Cupola e îngustă (Ø40)**, ca placa să țină ~3 h 30 min pe setările din fabrică; o semisferă de rază 54 ținea ~13 h.
3. **Precizia modelului e 0,25 mm**, nu cea aleasă singură la import (0,05 pentru 40 mm): la 0,05, programele ar avea de cinci
   ori mai multe puncte pe linie, iar lemnul de pe pereții abrupți ar scădea cam de cinci ori.

## Rezultatul

Trimite-mi cotele măsurate (sau poze cu șublerul pe fiecare), timpii, `$$` și o poză cu cupola lipită, din lateral. Ele intră în
teste ca transcrierea plăcii, legată de aceste fișiere de aur.
