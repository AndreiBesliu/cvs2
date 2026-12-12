# Fișa plăcii 19

**Ce probează:** Relieful 2 pe lemn (ADR 0325). Relieful e făcut din forme, cu profilurile feliilor 19.1↑b și 19.1↑f: o cupolă,
un dreptunghi rotunjit și un plan înclinat. Se degroșează cu freza plată, se finisează cu bila, apoi se decupează. Lângă el
se decupează doi martori de aceeași mărime. Placa răspunde la trei întrebări:
- **suprafața tăiată față de model:** planul zero, platoul, cupola și planul înclinat, fiecare la adâncimea lui;
- **volumul și greutatea spuse de panou** (felia 19.1↑j, „Suprafața, volumul și greutatea”): relieful tăiat, cântărit, față de
  volumul modelului din panou și față de cel prezis de oracol;
- **timpul:** cronometrul față de estimarea aplicației (ADR 0046), cu ±10 %.

Fiecare cotă și volumul pieselor de mai jos sunt prezise de oracolul independent al simulării, pe aceste fișiere
(`test/unit/placa19.test.ts`). Numerele panoului sunt cele ale aplicației, pe aceeași grilă. Placa arată dacă lemnul spune
același lucru. Fără mașină nu se pot dovedi lemnul rămas la piciorul pereților, creasta reală și densitatea MDF-ului pe adâncime.

Programele sunt scrise de aplicație pe drumul ei (`test/placi/placa-19/genereaza.ts`):
- straturile vin din formă, ca din „Strat din formă” (cupola și rotunjitul);
- planul înclinat e o operație pe un strat;
- rolul e „Relief 3D” (întâi degroșarea, apoi finisarea), cu marginea „trece” și planul zero la 6 mm;
- exportul pune câte un fișier pe freză, pe contractul GRBL 1.1.

## Ce îți trebuie

- O bucată de **MDF de 18 mm**, de cel puțin **220 × 155 mm**. Piesele stau în ea:
  - B, relieful: x de la 20 la 92, y de la 30 la 70;
  - martorul A: x de la 128 la 200, y de la 30 la 70;
  - martorul C: x de la 128 la 200, y de la 95 la 135.
- Două freze cu Ø6: **plată** (T1) și **bilă** (T2).
- Un șubler cu tijă de adâncime.
- **Un cântar de bijuterii, la 0,01 g.** Relieful cântărește vreo 3 g, iar diferența pe care o căutăm e de vreo 0,35 g.

## Relieful

Relieful are 72 × 40 mm, cu celula de 0,25 mm. Planul zero e la 6 mm sub față, iar vârful cupolei atinge fața. Coordonatele de
mai jos sunt pe foaie (zero în colțul stânga-jos al bucății). Cele trei straturi se adună.

| Trăsătura | Unde | Pe hârtie |
|---|---|---|
| planul zero | tot ce nu e cupolă, rotunjit sau plan | la 6,00 sub față |
| cupola | centrul în (34,125; 50,125), raza 10 | o jumătate de elipsoid înaltă de 6: vârful la față, marginea verticală |
| rotunjitul | x de la 48 la 66, y de la 38 la 62 | platoul la 1,00 sub față; marginea, un sfert de elipsă de 3 × 5, începe vertical |
| planul înclinat | x de la 72 la 88, y de la 38 la 62; panta 0,25 (~14°) | de la 6,00 sub față (stânga) la 2,00 (dreapta), unde se termină cu un perete de 4 |

Pe hârtie, volumul reliefului de deasupra planului zero e **3 931,5 mm³**. Cupola are (2 / 3) · π · 10² · 6 = 1 256,6, rotunjitul
5 · 12 · 18 + (5 / 3) · (135π + 72) = 2 018,9, iar planul 4 / 2 · 16 · 24 = 768.

## Fișierele

| Fișierul | Freza | Ce taie | Linii | SHA-256 |
|---|---|---|---:|---|
| [placa-19-1-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-19/placa-19-1-T1.nc) | plată Ø6 | degroșarea reliefului: două trepte de 3 mm, liniile la 2,5 mm, adaosul 0,5 | 7 168 | `c3ca85cac71b15935b008b929a5f3689ba6d9a0f1c3bf690e7a75a4290742537` |
| [placa-19-2-T2.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-19/placa-19-2-T2.nc) | bilă Ø6 | finisarea reliefului: două treceri de 3 mm, liniile la 1 mm | 22 148 | `8dbd4e5941eb84f8b30b363e52fc61bf4d350bb039158c589fce29db04db6ff2` |
| [placa-19-3-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-19/placa-19-3-T1.nc) | plată Ø6 | golirea martorilor (A la 6 mm, C la 1 mm), apoi decuparea lui B, A și C, prin toată placa, câte 4,5 mm, cu patru urechi de 6 × 2 | 353 | `09cb1e089f4b2d5c893b8023b409bdb0c3d89615bd56da3d0c529fc8eea67042` |

Ca să verifici că fișierul de la mașină e exact acesta, rulează în dosarul lui:

```powershell
Get-FileHash .\placa-19-1-T1.nc -Algorithm SHA256
```

## Cum le tai

1. Prinde bucata pe masă, peste o placă de sacrificiu: decuparea trece prin toată foaia. Zero X și Y e în colțul stânga-jos al
   bucății, iar **Z0 e pe fața de sus a MDF-ului**.
2. Rulează **fișierul 1** (T1, freza plată).
3. **Înainte de T2, măsoară cotele „după T1”** de mai jos: după finisare nu se mai pot citi.
4. Schimbă freza cu bila și **refă doar zero Z**, pe fața de sus, într-un loc netăiat (de pildă la (5, 5)). X și Y rămân.
5. Rulează **fișierul 2** (T2) și măsoară cotele „după T2”.
6. Pune la loc freza plată, **refă zero Z** tot pe fața netăiată și rulează **fișierul 3** (T1).
7. Desprinde cele trei piese. Taie urechile la fel pe toate (cu cutterul, apoi șmirghel până la perete) și **cântărește-le
   imediat, una după alta**. MDF-ul ia apă din aer, deci toate trei trebuie cântărite în aceleași condiții.

Regimul e cel implicit al aplicației: axul la 18 000 rot/min, cu o pauză de 3 s după pornire; avansul 1 000 mm/min, plonjarea
300 mm/min; Z sigur la 5 mm. Freza coboară cu avansul de plonjare oriunde coboară abrupt, nu doar la plonjările pe loc.

**De ce adâncimea reliefului e 6, nu 18.** Rolul „Relief 3D” pune adâncimea (podeaua) cât foaia. Cu marginea „trece”, dincolo de
dreptunghiul reliefului nu e nimic. La cele patru colțuri, unde freza nu mai stă deasupra reliefului, ar coborî până la podea:
patru găuri de 18 mm, prin foaie. Cu podeaua la 6, cât planul zero, marginea rămâne netedă, la planul zero.

**Hotărât pe 12.12** (owner-ul, prin sesiunea principală: „mergem cu recomandarile tale”, la cele două întrebări ale fișei):
- **materialul: MDF, cu martorul C** (C − A dă densitatea stratului în care stă relieful). Varianta cu tei masiv și A singur a
  ieșit;
- **podeaua rolului „Relief 3D” stă la planul zero.** Placa o pune deja așa (`adancime: 6`). Schimbarea implicitului rolului în
  aplicație e felia 19.1↑l (ADR 0327, ramura `wip/19.1l-podea`, PR-ul `#202`; intră după recenzie): câmpul `podea: 'plan-zero'`,
  cu podeaua socotită în lucrare. Programele acestei plăci nu se schimbă prin ea, fiindcă placa își scrie podeaua singură; proba
  felia o face chiar pe placa asta (adâncimea 18 cu podeaua la planul zero dă aceleași fișiere de aur, octet cu octet).

## Timpul (ADR 0046)

Estimarea aplicației, cu modelul planificatorului GRBL 1.1h:

| Fișierul | Pe setările din fabrică ale GRBL 1.1h | Pe o mașină cu $110 = $111 = 5 000, $112 = 1 000, $120 = $121 = 500, $122 = 200 |
|---|---:|---:|
| placa-19-1-T1.nc | 12 min 42 s | 4 min 41 s |
| placa-19-2-T2.nc | 27 min 29 s | 10 min 53 s |
| placa-19-3-T1.nc | 18 min 44 s | 8 min 8 s |

**Cronometrează fiecare fișier**, de la pornire până la oprirea axului, și trimite-mi timpii împreună cu răspunsul mașinii la
`$$`. Comparația cu estimarea, cu toleranța ±10 %, intră în teste odată cu cotele.

## Ce măsori

Adâncimile se măsoară de pe fața plăcii, cu tija șublerului, în punctele din tabel.

### După T1 (degroșarea)

| Cota | Unde (x, y) | Valoarea | Toleranța |
|---|---|---:|---:|
| planul zero, adâncimea | (24, 34) | 5,50 | ±0,1 |
| platoul rotunjitului, adâncimea | (57, 50) | 0,50 | ±0,1 |
| planul înclinat la mijloc, adâncimea | (80, 50) | 3,34 | ±0,15 |
| vârful cupolei | (34, 50) | neatins, la față | — |

Pe plat, freza plată lasă exact adaosul de 0,5 mm. Pe planul înclinat rămâne mai mult (ADR 0313 §3). Liniile sunt de-a lungul
pantei, deci sus rămân cel puțin a · (1 + g) = 0,625 mm. Oracolul prezice 0,66, deci adâncimea de 3,34 în loc de 4,00.

### După T2 (finisarea)

| Cota | Unde (x, y) | Valoarea | Toleranța |
|---|---|---:|---:|
| planul zero, adâncimea | (24, 34) | 6,00 | ±0,1 |
| platoul rotunjitului, adâncimea | (57, 50) | 1,00 | ±0,1 |
| rotunjitul, la 1,5 de marginea din stânga | (49,5; 50) | 1,54 | ±0,1 |
| cupola, la 5 de centru | (39,1; 50,1) | 0,77 | ±0,1 |
| planul înclinat la mijloc, adâncimea | (80, 50) | 3,96 | ±0,1 |
| vârful cupolei | (34, 50) | la față (o riglă pe față atinge cupola) | ±0,1 |
| creasta pe planul zero și pe platou | între două linii | 0,042 | abia se simte |
| distanța dintre creste | pe Y | 1,00 | ±0,1 |

Valorile pe hârtie:
- **rotunjitul are 1,67 pe hârtie, dar oracolul prezice 1,54.** La 1,5 mm de margine, panta e de 44°. Aplicația ia, pe fiecare
  celulă de 0,25 mm, cel mai înalt punct al modelului (câmpul conservativ, ADR 0310 §4), ca freza să nu scobească niciodată
  modelul. Pe o pantă, asta lasă cel mult o jumătate de celulă × panta: ~0,12 mm aici. La fel, cupola are 0,80 pe hârtie (panta
  0,35, deci ~0,03), iar planul are 4,00 (panta 0,25, deci ~0,04);
- **creasta** bilei Ø6 la 1 mm între linii: 3 − √(3² − 0,5²) = 0,042 mm. Ca să măsori distanța dintre creste, numără 10 dungi pe
  Y: au 10,0 mm;
- **la piciorul pereților verticali** (marginea cupolei, marginea rotunjitului, peretele de 4 de la capătul planului) rămâne un
  racord cu raza bilei, 3 mm: bila nu poate face un colț interior.

### După fișierul 3 (decuparea) și pe cântar

| Cota | Valoarea | Toleranța |
|---|---:|---:|
| B, A și C, lungimea × lățimea | 72,00 × 40,00 | ±0,2 |
| A, grosimea | 12,00 | ±0,1 |
| C, grosimea | 17,00 | ±0,1 |
| B, grosimea la margine (sub planul zero) | 12,00 | ±0,1 |
| m_A, m_B, m_C | cântărite | ±0,01 g |

## Ce devin măsurătorile

**Densitatea stratului.** MDF-ul e mai dens spre fețe. O densitate scoasă din A (cu fața de jos, densă) ar putea greși cu cât
diferența pe care o căutăm. De aceea, densitatea se ia din C − A: stratul dintre 1 și 6 mm sub față, de 72 × 40 × 5 = 14,40 cm³,
chiar cel în care stă relieful (doar 49 mm³ din model, vârful cupolei, sunt deasupra lui):

```text
ρ = (m_C − m_A) / 14,40 cm³        (g/cm³; în panou, ori 1 000, în kg/m³)
```

**Volumul reliefului tăiat**, din cântar:

```text
V = (m_B − m_A) / ρ
```

Prezisul, pentru V:

| De unde | Volumul | La ρ = 0,75 g/cm³ (doar ca exemplu) |
|---|---:|---:|
| oracolul, pe aceste fișiere (relieful tăiat) | 4,40 cm³ | 3,30 g |
| panoul aplicației (modelul) | 3,93 cm³ | 2,95 g |

Diferența de 12 % e lemnul pe care bila nu-l poate scoate: racordurile de la piciorul pereților și creasta. Panoul spune volumul
**modelului**, nu al piesei tăiate. Pe acest relief, cu pereți verticali și bila de 3 mm, piesa tăiată are cu ~12 % mai mult lemn.
- **V în jur de 4,40 (±3 %):** suprafața tăiată e cea prezisă de oracol, iar panoul spune corect volumul modelului.
- **V mai aproape de 3,93:** bila a scos lemn de la piciorul pereților, unde n-ar fi trebuit să ajungă. Raza ei efectivă e mai
  mică decât 3, sau freza bate.
- **V peste 4,55:** a rămas lemn în plus. Verifică cotele „după T2” (zero-ul Z al lui T2, lungimea bilei).

**Numerele panoului**, cum le arată aplicația pe acest relief, cu planul zero la 6: aria proiectată 1 129,6 mm², suprafața
1 555,3 mm², volumul piesei 3,93 cm³, lemnul scos 13,35 cm³, cu nota „fața plăcii e la 6 mm deasupra lui”. Cu densitatea ta
scrisă în panou (ρ · 1 000 kg/m³), greutatea spusă e ρ · 3,93 g.

Pentru celelalte cote, ca la placa 18:
- **planul zero și platoul după T1, mai adânci cu aceeași diferență:** e zero-ul Z al lui T1. Dacă diferă doar între ele, e freza
  (lungimea ei în mandrină);
- **creasta mai mare decât 0,042:** raza efectivă a bilei e mai mică (sau freza bate).

## Rezultatul

Trimite-mi:
- cotele măsurate (sau poze cu șublerul pe fiecare);
- cele trei greutăți;
- timpii și `$$`.

Ele intră în teste ca transcrierea plăcii, legată de aceste fișiere de aur.
