# Fișa plăcii 20

**Ce probează:** modelele 3D importate pe lemn (ADR 0350 §4, §8, întrebarea 8a). Două STL-uri cu cotele știute pe hârtie
trec prin rolul „Relief 3D”: degroșarea cu freza plată, apoi finisarea cu bila. Măsurătorile răspund la trei întrebări:
- **lemnul rămas după degroșare:** adaosul pe terase și pe bază;
- **suprafața finisată față de model:** terasele, baza și flancul semisferei la adâncimea lor; vârfurile la față; creasta
  dintre linii;
- **timpul:** cronometrul față de estimarea aplicației (ADR 0046), cu ±10 %.

Fiecare cotă de mai jos e prezisă de oracolul independent al simulării, pe aceste fișiere (`test/unit/placa20.test.ts`). Placa
arată dacă lemnul spune același lucru. Fără mașină nu se poate dovedi: creasta reală (raza adevărată a bilei, bătaia,
încovoierea frezei), suprafața tăiată și timpul.

Programele sunt scrise de aplicație pe drumul ei (`test/placi/placa-20/genereaza.ts`):
- STL-urile sunt citite de cititorul aplicației, iar piesele se fac ca la import, cu „Precizia” aleasă singură (0,05 mm);
- rolul e „Relief 3D” pe fiecare model (întâi degroșarea, apoi finisarea);
- exportul pune câte un fișier pe freză, pe contractul GRBL 1.1.

Decuparea 3D nu există încă: modelele rămân în buzunarele lor, iar placa nu se decupează.

## Ce îți trebuie

- O bucată de **MDF de 18 mm**, de cel puțin **160 × 100 mm**. Treptele stau între x 15 și 75, y 20 și 80; semisfera, între
  x 95 și 145, y 25 și 75.
- Două freze cu Ø6: **plată** (T1) și **bilă** (T2).
- Un șubler cu tijă de adâncime. Pentru creastă, un comparator ajută; altfel, lumina razantă și degetul.

## Modelele

Fiecare model stă cu vârful la fața plăcii. Coordonatele de mai jos sunt pe foaie (zero în colțul stânga-jos al bucății).

| Modelul | Ce e | Unde | Pe hârtie |
|---|---|---|---|
| treptele | trei terase pătrate, concentrice, de 3 mm, late de 10 | cutia x 15–75, y 20–80 | terasa de sus (x 35–55, y 40–60) la față; cea din mijloc la 3,00 sub față; cea de jos la 6,00 |
| semisfera | raza 15, pe o bază plată de 50 × 50 | cutia x 95–145, y 25–75; centrul în (120, 50) | vârful la față; baza la 15,00 sub față |

## Fișierele

Întâi cele două STL-uri: dacă le imporți tu, cu „Importă…” și cu valorile din `test/placi/placa-20/genereaza.ts`, exportul
trebuie să iasă exact ca programele de aici.

| Fișierul | Ce e | Linii | SHA-256 |
|---|---|---:|---|
| [trepte.stl](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-20/trepte.stl) | treptele, STL binar | — | `4a53a040126b27f3bde4dcf38c8e0bccdf9bbd4c4de98b663d011584ec8dd25d` |
| [semisfera.stl](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-20/semisfera.stl) | semisfera pe bază, STL binar | — | `1ce563a384c5b1638f317080717737f515556b8939b13cf60c033dca29a98f37` |
| [placa-20-1-T1.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-20/placa-20-1-T1.nc) | plată Ø6, degroșarea: trepte de 3 mm, liniile la 2,5 mm, adaosul 0,5 | 8 190 | `053e3483f00ada09d524fea505fe12cabea27ded8b4bab27697798945eeece2a` |
| [placa-20-2-T2.nc](https://raw.githubusercontent.com/AndreiBesliu/cvs2/main/test/placi/placa-20/placa-20-2-T2.nc) | bilă Ø6, finisarea: treceri de 3 mm, liniile la 1,5 mm | 28 898 | `ef115c6895feef086b52f60610179c192800faa99086d04f601771fbeb183617` |

Ca să verifici că fișierul de la mașină e exact acesta, rulează în dosarul lui:

```powershell
Get-FileHash .\placa-20-1-T1.nc -Algorithm SHA256
```

## Cum le tai

1. Prinde bucata pe masă. Zero X și Y e în colțul stânga-jos al bucății, iar **Z0 e pe fața de sus a MDF-ului**.
2. Rulează **T1** (freza plată).
3. **Înainte de T2, măsoară cotele „după T1”** de mai jos: după finisare nu se mai pot citi.
4. Schimbă freza cu bila și **refă doar zero Z**, pe fața de sus, cu bila. X și Y rămân.
5. Rulează **T2**.

Regimul e cel implicit al aplicației: axul la 18 000 rot/min, cu o pauză de 3 s după pornire; avansul 1 000 mm/min, plonjarea
300 mm/min; Z sigur la 5 mm. Freza coboară cu avansul de plonjare oriunde coboară abrupt.

## Timpul (ADR 0046)

Estimarea aplicației, cu modelul planificatorului GRBL 1.1h, pe setările din fabrică:

| Fișierul | Timpul estimat |
|---|---:|
| placa-20-1-T1.nc | 36 min 48 s |
| placa-20-2-T2.nc | 55 min 37 s |

**Cronometrează fiecare fișier**, de la pornire până la oprirea axului, și trimite-mi timpii împreună cu răspunsul mașinii la
`$$`. Comparația cu estimarea, cu toleranța ±10 %, intră în teste odată cu cotele.

## Ce măsori

Adâncimile se măsoară de pe fața plăcii, cu tija șublerului, în punctele din tabel.

### După T1 (degroșarea)

| Cota | Unde (x, y) | Valoarea | Toleranța |
|---|---|---:|---:|
| treptele, terasa de jos, adâncimea | (20, 50) | 5,50 | ±0,1 |
| treptele, terasa din mijloc, adâncimea | (30, 50) | 2,50 | ±0,1 |
| baza semisferei, adâncimea | (100, 30) | 14,50 | ±0,1 |
| terasa de sus și vârful semisferei | (45, 50), (120, 50) | neatinse, la față | — |

Pe terase și pe bază, freza plată lasă exact adaosul, 0,5 mm.

### După T2 (finisarea)

| Cota | Unde (x, y) | Valoarea | Toleranța |
|---|---|---:|---:|
| treptele, terasa de jos, adâncimea | (20, 50) | 6,00 | ±0,1 |
| treptele, terasa din mijloc, adâncimea | (30, 50) | 3,00 | ±0,1 |
| baza semisferei, adâncimea | (100, 30) | 15,00 | ±0,1 |
| flancul semisferei, la 9 de centru | (129, 50) | 2,90 | ±0,1 |
| flancul semisferei, la 12 de centru | (132, 50) | 5,83 | ±0,15 |
| terasa de sus și vârful semisferei | (45, 50), (120, 50) | la față (o riglă pe față le atinge) | ±0,1 |
| creasta pe terase și pe bază | între două linii | 0,095 | ±0,05 |
| distanța dintre creste | pe Y | 1,50 | ±0,1 |
| timpul fiecărui fișier, față de estimarea pe setările mașinii tale | — | — | ±10 % |

Valorile pe hârtie:
- **creasta** bilei Ø6 la 1,5 mm între linii: 3 − √(3² − 0,75²) = 0,095 mm. Ca să măsori distanța dintre creste, numără 10
  dungi pe Y: au 15,0 mm;
- **pe flancul semisferei, puțin mai sus decât sfera:** la 9 mm de centru sfera e la 3,00 sub față, dar suprafața tăiată stă cu
  ~0,1 mm mai sus. Câmpul conservativ (maximul rețelei pe fiecare celulă de 0,05 mm, ADR 0351) ține suprafața cam două
  celule în lat deasupra pantei, iar bila lasă creasta. La 12 mm de centru (panta 1,33), cu ~0,17 mm. Nicăieri nu taie sub model;
- **la baza semisferei și la pereții treptelor:** un racord cu raza bilei (3 mm), pentru că bila nu poate face un colț interior.
  La piciorul semisferei, ultimii ~3 mm de flanc rămân mai plini decât sfera.

## Ce devin măsurătorile

- **Terasele și baza după T1:** dacă sunt toate mai adânci cu aceeași diferență, e zero-ul Z al lui T1. Dacă diferă doar
  între ele, e freza (lungimea ei în mandrină).
- **Creasta mai mare decât 0,095:** raza efectivă a bilei e mai mică (sau freza bate). Din creasta măsurată c, raza efectivă e
  r = (c² + 0,75²) / (2 · c).
- **Flancul mult mai sus decât 2,90:** suprafața modelului e prea plină. Atunci trecerea exactă pe rețea lângă pante (ADR 0350,
  „Se redeschide dacă”) intră pe listă.
- **Terasele după T2 mai adânci decât în tabel:** zero-ul Z al lui T2 sau lungimea bilei.

Valorile intră ca date ale frezelor (ADR 0300), citite și de CAM, și de oracol, nu din cod.

## Rezultatul

Trimite-mi cotele măsurate (sau poze cu șublerul pe fiecare), timpii și `$$`. Ele intră în teste ca transcrierea plăcii, legată
de aceste fișiere de aur.
