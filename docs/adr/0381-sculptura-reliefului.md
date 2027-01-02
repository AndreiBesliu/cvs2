# ADR 0381: Sculptura reliefului: pensulele pe un strat, tușa văzută pe dalele atinse, istoricul pe dale

**Starea:** acceptat pe 26.12.2026, cu recomandările (1a–7a). Linia nouă a 3D-ului, cerută de owner pe 26.12 („Vreau sa
avansam mai repede pa partea de 3d in general”), pornită de sesiunea principală la răspunsul lui „Sculptare (Recommended)”; la
întrebările de proiectare ale liniilor noi, owner-ul a ales „Cu recomandările (Recommended)”: linia nu așteaptă, implementează
recomandarea și o spune. Felia **22.A↑** (etapa 22, „Relieful 3”, din `PLAN.md` §5.3), rândul 74 din prag: „Sculptare: netezire
locală, adăugare / scoatere material, ștergere, întindere (smudge)”.

**Continuă:** ADR 0310 (relieful, straturile, compusul de la planul zero, de jos în sus, §3 calculul în workere, determinist),
ADR 0311 (grila, dalele de 256 × 256 cuantizate pe 16 biți cu scară pe dală, harta și amprentele), ADR 0320 (editarea
straturilor prin `document.forma`, câte un pas de anulare), ADR 0325 §4 (o operație pe un strat îl coace; golul „ca 0” pe un
strat care adună sau scade), ADR 0328 (un mod al pânzei pornit din panou: bagheta). `PLAN.md` §3.4: „Pensula rulează pe firul
principal, pe dalele atinse”; sonda s5 §4.6: 0,3–2,6 ms pe aplicare.

**Nu redeschide:** dalele și cuantizarea (ADR 0311), compusul și cele șase moduri, CAM-ul pe câmpul conservativ (ADR 0310 §4):
sculptura schimbă un strat, deci compusul, deci ce se taie, pe drumul de azi. **Fără schemă nouă:** documentul rămâne **v47**.

## Contextul

Relieful se face azi din imagini, din forme, din text, din simulare și din modele, și se schimbă cu operații pe tot stratul
(scalarea, netezirea, offsetul…). Lipsește mâna: o zonă mică netezită, o umflătură adăugată, un defect șters, materialul tras
într-o parte. ArtCAM le are ca pensule de sculptură (referință funcțională, fără nimic copiat).

Greutatea feliei e interacțiunea: o tușă trebuie să se vadă fluid, iar istoricul de anulare nu are voie să umple memoria (la
3.Bv, un text ținut cât istoricul a făcut-o).

## Întrebările (recomandarea întâi; owner-ul: „Cu recomandările”)

1. **Pensulele din prima felie:**
   - **a) Toate cinci din prag (recomandat):** adaugă, scoate, netezește, șterge, întinde; în pași: întâi adaugă / scoate și
     netezește (22.A↑a), apoi șterge și întinde (22.A↑b).
   - b) Doar adaugă, scoate și netezește; restul, mai târziu.
2. **Căderea pe margine:**
   - **a) Patru profiluri, implicit „netedă” (recomandat):** netedă (1 − u²)², sferică √(1 − u²), liniară 1 − u, plată 1, cu
     u = d / R. Fiecare are valoarea lui pe hârtie; cu „sferică” și înălțimea cât raza, tușa e un semicilindru.
   - b) O „duritate” în procente (miezul plin, apoi căderea).
3. **Cum se adună o tușă:**
   - **a) Învelitoarea tușei (recomandat):** fiecare celulă primește pensula o singură dată pe tușă, după cea mai mică distanță
     d de la centrul ei la drumul tușei (linia frântă, exact). O tușă nu adaugă niciodată mai mult decât înălțimea ei, oricât de
     încet sau de des ar trece mâna peste același loc; pentru mai mult, încă o tușă. Valoarea e exactă pe hârtie.
   - b) Amprente pe drum (ca în programele de desen), adunate: rezultatul crește cu viteza și cu densitatea mișcării.
4. **Unde se sculptează:**
   - **a) Pe stratul ales (recomandat):** implicit cel de sus, ca la operațiile pe strat; în listă și „Strat nou de sculptură”
     (adună, gol), făcut la prima tușă. Stratul ales se coace: un strat cu rețetă o pierde, spus în banda modului înainte de prima
     tușă (răspunsul 2a din ADR 0325). Pensulele lucrează pe valorile stratului; „șterge” îl duce înapoi spre ce e sub el.
   - b) Mereu pe un strat nou, cu pensulele pe compus (netezirea și ștergerea ar scrie diferențe față de compus): nedistructiv,
     dar fiecare pensulă ar depinde de straturile de deasupra și de dedesubt.
   - c) Direct pe compus, într-un strat care ține diferența.
5. **Unde se trage tușa:**
   - **a) Pe planșă (recomandat);** vederea 3D arată rezultatul după fiecare tușă (se reface din document). Sculptura în vederea
     3D (tușa pe plasă) e o felie separată, după ce pensulele sunt probate.
   - b) Și în vederea 3D, acum.
6. **Ce se vede în timpul tușei:**
   - **a) Dalele atinse, compuse și umbrite pe firul principal, la fiecare cadru (recomandat),** peste relieful de pe planșă, cu
     același calcul ca workerul (aceeași funcție pură); la ridicarea mausului, tușa merge în workerul reliefului (cuantizarea și
     amprentele), apoi un pas de anulare.
   - b) Doar urma pensulei, cu relieful refăcut la ridicarea mausului.
7. **Memoria istoricului:**
   - **a) Pe dale (recomandat):** documentul și istoricul țin doar amprenta hărții stratului; o tușă scrie în bază doar dalele
     pe care le-a schimbat, iar o dală neatinsă (sau atinsă, dar cu aceleași valori) își păstrează amprenta, deci octeții ei nu se
     scriu din nou. O tușă pe un relief de 4000² costă istoricului câteva dale, nu stratul.
   - b) Stratul întreg, cuantizat din nou la fiecare tușă, ca operațiile de azi: fiecare dală primește alt pas, alte octeți, altă
     amprentă.

## Decizia (contractul)

Notațiile: grila are nx × ny celule de latură c (mm ai reliefului), cu centrul celulei (i, j) în ((i + ½)c, (j + ½)c) (ADR 0311
§1); z(i, j) e valoarea stratului ales, înainte de tușă (Float32, golul NaN).

### 1. Pensula și tușa

- **Pensula:** felul (`adauga`, `scoate`, `netezeste`, `sterge`, `intinde`), raza R (mm de pe foaie, dusă în grilă împărțind la
  scara elementului: matricea e o asemănare, ADR 0310), tăria t ∈ (0, 1], înălțimea h > 0 (mm, la adaugă și scoate; înălțimile
  nu se scalează cu elementul, ca la finisare), căderea și, la ștergere, ținta (`dedesubt` sau `zero`).
- **Marginile:** c / 2 ≤ R ≤ 512 · c; h ≤ 1000 mm; cel mult 20 000 de puncte pe tușă. Punctele mausului sunt rotunjite la
  10⁻⁶ mm, iar toate stau în grila reliefului lărgită cu 2R, [−2R, W + 2R] × [−2R, H + 2R] (completările din 22.A↑-3 și
  22.A↑-4): workerul refuză un punct de dincolo, iar modul **taie la dreptunghi fiecare segment** al tușei trase dincolo
  (`taietorTusa`): un segment care iese sau intră se taie la margine, cu aceeași pantă, unul tot în afară nu dă nimic, iar o
  intrare după o ieșire se leagă pe marginea dreptunghiului, prin colțurile dintre ele (pe drumul mai scurt). Marginea e la cel
  puțin 2R + c / 2 de orice centru, deci legătura nu atinge nicio celulă și nu intră în lanțul egalității; cu 2R (nu R), după
  orice tăietură piciorul unei celule e la cel puțin R de margine, deci σ (Întinde citește min(σ, R)) e aceeași pe ambele
  drumuri. Tușa tăiată dă aceleași valori ca drumul adevărat, până la ultimul bit al rotunjirii: o celulă de la marginea razei
  poate ieși cu o unitate Float32 alta (distanța la segmentul tăiat se rotunjește altfel decât la cel întreg; completarea din
  22.A↑-5, cu cele două cazuri ale recenziei). Tăietorul e al tușei (`Tusa.taie`), cu raza pensulei ei. Dincolo de dreptunghi, punctul n-ar atinge nicio
  celulă în plus, dar rotunjirea distanțelor (~X · 2⁻⁵² la X mm) ar trece de pragul egalității (măsurat: de la ~4 · 10⁶ mm, 15
  din 200 de tușe dus-întors cu salturi de 21–56 mm).
- **Tușa** e linia frântă a punctelor, în mm ai grilei. Un singur punct (un clic) e un disc.
- **Distanța** d(i, j) e cea mai mică distanță de la centrul celulei la un segment al tușei (exactă: proiecția, apoi √; piciorul
  de dincolo de un capăt e chiar capătul). O celulă cu d ≥ R nu se atinge. La egalitate între două segmente, primul câștigă,
  și la marginea razei (completarea din 22.A↑-3: un segment cu d ∈ [R, R + 10⁻⁹) nu pune nimic, dar ține celula, ca unul de mai
  târziu la R − 10⁻¹⁵ s-o piardă; altfel, la Întinde cu căderea plată, celula era trasă în sens opus):
  **egalitatea înseamnă distanțele la cel mult 10⁻⁹ mm** (completarea din 22.A↑-2), deci un segment ia locul celui de până la el
  doar dacă e mai aproape cu mai mult de atât; distanța cea mai mică de până acum se ține în dublă precizie. Altfel zgomotul de
  rotunjire alege segmentul, iar la Întinde direcția și σ țin de segment: tușa dusă și întoarsă pe același drum dădea, pe panta
  z = x, rânduri vecine trase în sensuri opuse (un salt de 2R), iar pana exterioară a unui colț, celule cu direcții amestecate.
- **Ponderea** α = t · f(d / R), cu f după cădere:

  | Căderea | f(u), 0 ≤ u < 1 |
  |---|---|
  | netedă (implicit) | (1 − u²)² |
  | sferică | √(1 − u²) |
  | liniară | 1 − u |
  | plată | 1 |

- **Golul:** pe un strat care adună sau scade, golul se citește ca 0 și se poate umple (o celulă goală care iese exact 0 rămâne
  goală); pe celelalte moduri, golul rămâne gol și nu se citește (ca la operațiile, ADR 0325 §4).

### 2. Pensulele

Fie ẑ = z, sau 0 pentru un gol citit ca 0.

| Pensula | Valoarea nouă |
|---|---|
| adaugă | ẑ + h · α |
| scoate | ẑ − h · α |
| netezește | ẑ + α · (m − ẑ), cu m media celulelor citite din pătratul de (2k + 1)² celule în jurul ei (în grilă), k = min(64, max(1, round(R / (2c)))); fără nicio celulă citită, neschimbată |
| șterge, spre dedesubt | ẑ + α · (T − ẑ), iar cu α ≥ 1 celula devine goală; T = 0 pe un strat care adună sau scade, 1 pe unul care înmulțește, altfel compusul straturilor vizibile de sub el (de la planul zero, ADR 0311 §7) |
| șterge, spre zero | ẑ + α · (0 − ẑ) (rămâne o valoare) |
| întinde | ẑ + α · (Z(q) − ẑ), cu q = p − min(σ, R) · u: σ lungimea tușei până la punctul ei cel mai apropiat de p, u direcția segmentului acela; Z(q) interpolat biliniar între centrele celulelor din jur (cele citite, cu ponderile împărțite la suma lor); q din afara grilei se aduce întâi pe dreptunghiul centrelor (valoarea marginii se prelungește); toate cele patru goale: neschimbată |

- **Netezirea** citește stratul de dinainte de tușă (m nu se schimbă în timpul ei), iar marginea grilei se sare (nu se
  oglindește: e o netezire locală, nu una care păstrează volumul, ca operația din ADR 0325 §4).
- **Întinderea** trage materialul în direcția tușei, cel mult cu raza pe tușă; la începutul tușei (σ < R) cu cât a mers. Pe o
  pantă z = a · x, cu tușa de-a lungul lui x, plată și cu tăria 1, o celulă cu σ ≥ R devine a · (x − R): panta mutată înainte cu R.
- Golul de pe stratul care nu adună rămâne gol la toate pensulele; ștergerea nu umple niciun gol.
- **Întinderea lângă marginea grilei** (completarea din 22.A↑-2): un q pe jumătate afară lua deja doar centrele dinăuntru, adică
  valoarea marginii; unul cu totul afară lăsa celula neschimbată, deci la trecerea lui q peste marginea din afară a celulei de
  margine valoarea sărea. Acum q se aduce pe dreptunghiul centrelor: valoarea marginii, fără salt. Alternativa (q afară,
  celula neschimbată) ar păstra saltul.

### 3. Pe hârtie (proba)

- **Adaugă,** pe un strat gol care adună, cu tușa dreaptă de la (x₁, y₀) la (x₂, y₀): o celulă cu x₁ ≤ x ≤ x₂ primește
  h · t · f(|y − y₀| / R); dincolo de capete, discul din capătul cel mai apropiat. Tușa dusă înainte și înapoi pe același drum dă
  exact aceleași valori (învelitoarea).
- **Netezește,** plată, cu tăria 1, pe o treaptă verticală (coloanele i < i₀ la H, restul la 0), cu tușa de-a lungul treptei: o
  celulă de pe coloana i, departe de marginea grilei, devine H · clamp(i₀ − i + k, 0, 2k + 1) / (2k + 1). Pe relieful de probă
  (64 × 32 de celule de 2,5 mm, coloanele 0–31 la 5 mm), cu R = 10 mm (k = 2): coloanele 29…34 dau 5, 4, 3, 2, 1, 0.
- **Șterge** spre dedesubt, plată, cu tăria 1: celulele din rază devin goale; cu tăria ½, jumătate din valoare (pe un strat care
  adună), ori la jumătatea drumului spre compusul de sub el (pe unul care înlocuiește).
- **Întinde:** panta mutată înainte cu R, ca mai sus.

### 4. Tușa văzută (pe firul principal)

- Modul pânzei „Sculptura” (`src/app/ModSculptura.tsx`, adus la prima folosire, ca bagheta): pornit din secțiunea Relieful a
  panoului, butonul **Sculptează…** (evenimentul ferestrei `cncvs2-sculptura`; panoul și editarea nu se importă). Cât ține,
  editorul e oprit (`Editare.activ`); Escape și **Gata** ies; spațiul și rotița rămân ale pânzei.
- Banda modului: pensula, stratul, raza (mm), tăria (%), înălțimea (mm, la adaugă și scoate), căderea, ținta ștergerii; `[` și
  `]` micșorează și măresc raza cu 10 %. Cursorul e cercul pensulei.
- La apăsare, modul citește straturile vizibile ale reliefului din bază (un strat din formă lipsă se reface din rețetă). Fiecare
  segment nou al tușei schimbă doar celulele din jurul lui (cutia segmentului plus raza): aceeași funcție pură ca în worker
  (`src/relief/sculptura.ts`) dă valorile noi, apoi compusul și umbrirea doar pe blocurile atinse (cu reducerea desenului de pe
  planșă, `factorReducere`, și lumina lui), desenate peste relief într-o pânză a modului. Între cadre, mișcările se adună.

### 5. Tușa aplicată (în workerul reliefului)

- La ridicarea mausului, cererea nouă `sculptura` a workerului primește harta stratului, octeții doar ai dalelor pe care tușa le
  citește (cele atinse și vecinele lor, până la k sau R), straturile de sub el (doar pentru ștergerea spre dedesubt pe un mod care
  nu adună) și tușa. Răspunsul nou `strat`: harta nouă, amprenta ei și octeții **doar ai dalelor noi**. O dală neatinsă, sau
  atinsă dar cu aceleași valori, își păstrează intrarea din hartă; la fel una schimbată sub pasul cuantizării, care dă aceeași
  intrare (aceiași octeți: completarea din 22.A↑-2), deci o tușă care nu schimbă nicio intrare nu schimbă nimic.
- Aplicația păstrează dalele noi și harta în bază, apoi forma nouă trece prin `document.forma` (cu instanța și nodul date): **un
  pas de anulare pe tușă**. Aceeași hartă nu face niciun pas (banda spune că tușa n-a schimbat relieful). Tușele trase repede una
  după alta merg la rând, fiecare pe rezultatul celei dinainte. Un relief schimbat altfel între timp (o anulare, alt strat
  ascuns) oprește coada și reîncarcă modul, cu „Relieful s-a schimbat între timp” pe bandă. Gata și Escape așteaptă tușele de la
  rând (Gata oprit, cu **Renunță la tușele de la rând** alături), apoi ies. Vederea 3D, „Sculptează…” pe alt relief și bagheta
  pornită din panou fac modul să plece: ascuns, își pune tușele trimise, pe relieful lui, apoi iese; fereastra Mașina sau alt
  mod al pânzei îl opresc, iar pasul de anulare al unei tușe trimise așteaptă întoarcerea (completarea din 22.A↑-3); la fel cât
  ușa acțiunilor refuză pentru un dialog (completările din 22.A↑-4 și 22.A↑-5: același criteriu, `usaSculptura.dialog`, scris de
  ușă, deci și cât bucata unui dialog leneș încă se încarcă).
  Altă foaie face și ea modul să plece, dar relieful nu mai e pe foaia activă, deci tușele trimise nu se mai pun. Ce nu se mai
  poate pune (relieful nu mai e pe foaia activă, renunțarea, o demontare) se spune în bara de jos („N tușe nepuse: …”), la fel
  oprirea unui șir după ieșire, când bara se vede din nou; banda spune rezultatul întregului șir (câte puse, câte fără nicio
  schimbare), nu doar al ultimei tușe, iar o oprire numără tușele aruncate odată cu ea. O tușă trasă cât relieful se schimbă
  (o anulare în timpul tragerii, aceeași piesă sculptată pe altă instanță) nu se pune și se spune.
- **O singură regulă a ieșirilor** (completarea din 22.A↑-5): modul știe într-un singur loc ce e nepus (tragerea în curs și
  tușele trimise încă nepuse), iar toate ieșirile lui, scrise într-o listă (`src/app/sculpturaIesiri.ts`), trec prin aceeași
  funcție: fiecare fie pune ce e nepus (tragerea în curs se încheie ca tușă), fie îl spune, numărat; niciodată tăcere. Escape în
  timpul tragerii o renunță (spus pe bandă; modul rămâne deschis), iar al doilea Escape iese. Tușele nepuse sunt muncă
  nesalvată: `nesalvat()` le socotește, deci reîncărcarea, închiderea filei și fereastra „Proiectele” întreabă întâi.
- **Cuantizarea din nou** atinge doar dalele schimbate: eroarea pe tușă rămâne cel mult (M − m) / 131 068 pe celulă (ADR 0311
  §5), iar celulele unei dale atinse, dar neschimbate de pensulă, se mută cel mult atât.

## Feliile

| Felia | Ce face |
|---|---|
| 22.A↑a | ADR-ul, oracolul pe hârtie și partea pură (`src/relief/sculptura.ts`: distanța, căderile, adaugă, scoate, netezește; dalele schimbate în hartă), cererea `sculptura` a workerului |
| 22.A↑b | Șterge și întinde, în partea pură și în worker |
| 22.A↑c | Modul pânzei „Sculptura”: banda, cursorul, tușa văzută pe dalele atinse, aplicarea în worker, pasul de anulare, butonul din panou, manualul |

## Se redeschide dacă

- o tușă nu se vede fluid pe relieful cel mai mare (8192², raza cea mai mare): atunci se măsoară și se micșorează cadrul (blocurile
  reduse), nu se schimbă contractul pensulelor. **Măsurat pe 26.12** (4000², c = 0,5, raza 512 celule, mutări de R / 8, în Node,
  pe mașina de lucru încărcată): un segment ține 58–261 ms la Adaugă, 268–613 ms la Netezește, 144–331 ms la Întinde, pe firul
  principal (28 de dale atinse); sub raza de ~100 celule, sub un cadru. La raza cea mai mare tușa se vede deci sacadat;
- owner-ul vrea sculptura pe compus (răspunsul 4b), sau în vederea 3D (5b).

## Implementarea (22.A↑a–c, 26.12)

- **22.A↑a** (`src/relief/sculptura.ts`, cererea `sculptura` din `src/jobs/calculRelief.ts`): oracolul pe hârtie
  (`test/oracles/sculptura.ts`, fără importuri din `src/`) și probele, scrise întâi și văzute căzând; adaugă, scoate, netezește.
- **22.A↑b**: șterge (spre dedesubt sau spre zero) și întinde, în partea pură și în worker; probele (`relief.sculptura.intinde.test.ts`)
  au căzut 6 / 6 înaintea codului.
- **22.A↑c** (`src/app/ModSculptura.tsx`, adus la cerere, cu `sculpturaDesen.ts` și `reliefSculptura.ts`): „Sculptează…” în
  secțiunea Relieful trimite evenimentul ferestrei `cncvs2-sculptura`, iar editarea pornește modul, cu editorul oprit cât ține.
  Peticul văzut e desenul workerului, pixel cu pixel (proba pe toată grila, cu reducerea 1 și 2 și pe o felie), iar tușa intră în
  document prin `document.forma`, ca un pas de anulare, cu stratul copt (`cuStratCopt`) sau cu stratul nou (`cuStratNou`).

Hotărâte la implementare, cu motivul (owner-ul le poate întoarce):

- **Un strat ales care pleacă** (anularea stratului nou de sculptură, o ștergere) întoarce ținta la „Strat nou de sculptură”, nu
  la stratul de sus: o tușă nu atinge niciodată un strat pe care omul nu l-a ales. Alternativa: stratul de sus, cum e la pornire.
- **O tușă începută pe „Strat nou”** cât prima tușă a lui era încă la rând merge pe stratul făcut de aceea (workerul o refă din
  puncte, peste dalele lui), deci tușele trase repede dau un singur strat nou. Ținta nu se poate schimba altfel cât sunt tușe la
  rând (alegerea altui strat așteaptă coada).
- **Marginile razei** (o jumătate de celulă … 512 celule) se spun în mm pe foaie, în limba omului, înaintea tușei
  („Pe acest relief, raza e între 1,25 și 1280 mm.”), nu prin motivul nucleului (în română). Înălțimea, cel mult 1 000 mm.
- **Tastele modului:** `[` și `]` schimbă raza cu o zecime (÷ 1,1 și × 1,1, la trei cifre), spațiul ținut mută foaia, Escape și
  **Gata** ies. Cursorul pânzei e o cruce, cu cercul pensulei la mărimea razei.
- **Mărimea:** pornirea, neschimbată (117,3 kB; cu ușa 124,2, cu Atelierul 124,7 / 125); totalul 1 250,2 → 1 262,1 / 1 400 kB
  (+11,9: bucata modului ~9,3 kB gzip cu CSS-ul, partea pură și în workerul reliefului).

## Implementarea (22.A↑-2, recenzia lui 22.A↑a–c, 26.12)

- **Egalitatea dintre segmente** (§1): distanța cea mai mică de până acum în dublă precizie, iar un segment o ia doar dacă e mai
  aproape cu mai mult de 10⁻⁹ mm (`EGALITATE`); piciorul de dincolo de un capăt e chiar capătul. Oracolul (`celMaiApropiatO`,
  `intindeO`, în `test/oracles/sculptura.ts`) urmează aceeași regulă, cu distanța luată pe altă cale; pe tușe la întâmplare, nicio
  celulă diferită. Alternativa recenzentului (distanța rotunjită la Float32, comparată strict) ar fi lăsat egalitatea la
  rezoluția Float32 (~10⁻⁶ mm la 10 mm, ~3 · 10⁻⁵ mm la 256 mm); dubla precizie costă 256 kB în plus pe dala atinsă.
- **q în afara grilei** (§2): adus pe dreptunghiul centrelor (valoarea marginii se prelungește).
- **Harta după tușă** (§5): o dală schimbată doar sub pasul cuantizării nu mai e „schimbată”; aplicația, la o hartă egală cu cea
  de dinainte, nu scrie nimic și nu face niciun pas (înainte spunea „Relieful s-a schimbat între timp” și arunca tușele de la
  rând: Netezește cu tăria de 1–5 % pe o zonă netedă, Adaugă cu h ≤ 0,0001 mm).
- **Modul:** cheia lui e relieful (`instanta/nod`), deci „Sculptează…” pe alt relief îl pornește din nou; Gata și Escape așteaptă
  tușele de la rând; o schimbare din afară cât sunt tușe la rând le oprește (cu mesajul pe bandă); sosirea primei tușe pe „Strat
  nou” nu mai suprascrie un strat ales între timp, iar tușa următoare citește alegerea de acum (nu pe cea randată), deci nu mai
  face un al doilea strat nou; Înălțimea se judecă doar la Adaugă și Scoate; un strat ascuns e refuzat cu motiv („(ascuns)” în
  listă); apăsarea pe pânză scoate focusul din câmpurile benzii, ca Ctrl+Z, `[` și `]` să meargă după tușă.
- **Otrăvurile** (`test/otravuri/22.A.py`): cele trei otrăvi de mână ale recenziei („<=” la egalitate, `dmin + 1e-3`, semnul
  lui `uy`), S31–S33, prinse de probele noi; capătul scris ca bx + dx (S34) scapă, practic echivalentă: distanța diferă cu
  ~10⁻¹⁵ mm, sub pragul egalității, deci capătul exact e o pază în plus. Modul, în browser, 15 / 15.

## Implementarea (22.A↑-3, recenzia lui 22.A↑-2, 26–27.12)

- **Marginea razei** (§1): lanțul „primul câștigă” ține segmentele cu d < R + `EGALITATE`, iar valoarea se scrie doar sub R.
  Cazurile recenzentului (direcții pitagoreice, celule exact la distanța R): 70 din 216 de cazuri cu dus-întors ≠ dus înainte,
  0 după (`relief.sculptura.margini.test.ts`; pe cele 576 ale recenzentului, 0).
- **Punctele mărginite** (§1): `motivTusa(d, celula, grila)` refuză un punct dincolo de grilă plus raza (cu 10⁻⁶ mm pentru
  rotunjire); `punctPeMargine` aducea punctul mausului pe margine. *Înlocuit în 22.A↑-4:* mutarea separată pe fiecare axă strica
  drumul dinăuntru (fraza de aici, că schimbă doar bucata din afară, era falsă: recenzia lui 22.A↑-3 a numărat 392 de celule
  diferite la un salt mare), deci acum se taie segmentul, la grilă plus 2R.
- **Pragul de jos al egalității:** o probă cere dus-întors = dus la 6 000 … 9 500 mm (cade cu un prag de 10⁻¹³: 31 din 40).
- **Ieșirile cu tușe la rând** (§5): în editare, modurile deschise sunt o listă cu cheie stabilă (`id`), nu cheia reliefului:
  cel deschis și cele care pleacă (vederea 3D, altă foaie, „Sculptează…” pe alt relief), ascunse, fără bandă, cât își pun
  tușele; unul cerut din nou (același relief) cât pleacă rămâne, cu coada lui. Ținta acțiunii `document.forma` e relieful
  modului, dat și ca selecție a acțiunii (`selectie`), deci tușele unui mod care pleacă nu cad pe relieful ales între timp și
  nu sunt refuzate de selecția nouă. `p.activ` (fereastra Mașina, modul urechilor, calibrarea imaginii) nu mai demontează modul:
  îl oprește (`inert`: ascuns, fără gesturi și fără taste), iar tușele trimise își așteaptă pasul de anulare până la întoarcere
  (în modul urechilor deschis din export, `document.forma` ar fi refuzat). Relieful plecat de pe foaia activă (altă foaie,
  șters) lasă tușele nepuse, cu mesajul în bara de jos; la fel o demontare neașteptată.
- **Ieșirea amânată a unui mod demontat** nu mai închide alt mod: ieșirea e o singură dată (`iesit`), doar cât modul e montat
  (`montat`), iar în editare scoate doar modul ei (după `id`).
- **StrictMode** (dezvoltarea): demontarea simulată uită semnul (`semn = ''`), deci montarea de după citește relieful din nou;
  efectul semnului e de așezare (`useLayoutEffect`), deci nu poate rula după ce tușa următoare și-a scris semnul nou (cursa
  bănuită de recenzie, reprodusă doar pe model). Verificat prin raționament și pe codul construit; e2e-ul nu rulează pe serverul
  de dezvoltare.
- **„Renunță la tușele de la rând”** (alegerea dintre buton și un termen mai scurt): un buton lângă Gata, cât se așteaptă;
  iese pe loc, cu „N tușe nepuse: ai renunțat la ele.” în bara de jos. Termenul workerului rămâne 60 s pe tușă
  (`TERMEN_RELIEF_MS`): un termen mai scurt ar opri pe nedrept tușele mari de pe un relief mare.
- **Mesajele** în bara de jos sunt un refuz care rămâne și peste o altă selecție (doar o apăsare sau un mesaj nou îl strâng) și
  vin după mesajul acțiunii din același cadru (foaia nouă, ultima tușă), deci nu sunt acoperite de el.
- **Dalele orfane:** dalele unei tușe aruncate (renunțarea, oprirea, relieful plecat) rămân în IndexedDB (`cncvs2-relief`) până
  la curățarea de la pornire, ca înainte: workerul le-a scris înaintea pasului de anulare, iar curățarea le scoate pe cele pe care
  nicio versiune păstrată nu le mai cere.
- **Probele care nu deosebesc reparația:** proba direcției oblice cere acum și dus-întors = dus (585 de celule diferă pe codul de
  dinainte de 22.A↑-2); media netezirii la marginea din stânga rămâne o probă de acoperire, cerută de recenzie, nu a reparației.

## Implementarea (22.A↑-4, recenzia lui 22.A↑-3, 27.12)

- **Un dialog deschis cât o tușă e la rând** (Setări, Proiectele, Frezele mele, Aspectul, raportul foilor, importul, fereastra
  exportului, și după modul urechilor deschis din export): ușa acțiunilor (`App`) refuză atunci `document.forma`, iar tușa se
  pierdea, cu un motiv înșelător („N-ai ales nimic”) sub dialog. Acum tușa își așteaptă pasul de anulare cât e deschis un
  dialog modal (`[role="dialog"][aria-modal="true"]` sau `<dialog open>` vizibil, privit din 150 în 150 ms), ca la `inert`, și
  se pune la închiderea lui. Alegerea: pagina, nu o proprietate nouă din `App` (aceea ar fi crescut pornirea, care e la 124,9 /
  125 kB cu Atelierul); ușa rămâne paza: o tușă refuzată după închidere se spune ca refuz.
- **Escape și tastele modului** sunt ale dialogului de deasupra (Escape închidea modul, nu dialogul).
- **Mesajele din bara de jos** după ieșirea în vederea 3D, cu alt mod Sculptează deschis sau sub fereastra Mașina așteaptă până
  se vede bara: nu se mai pierd la clicul care te întoarce (butonul 3D, Gata). Alternativa (mesajul pe un loc care se vede și
  în 3D) ar fi cerut un loc nou pentru zona „mesaj”.
- **Tragerea pierdută:** o reîncărcare a modului în timpul tragerii (o anulare, tușa altei instanțe a aceleiași piese) o arunca
  pe tăcute. Acum banda spune „Relieful s-a schimbat între timp: tușa n-a fost pusă.” (sau bara de jos, dacă modul nu se vede);
  într-un șir oprit, ea se numără cu celelalte. Alternativa (tragerea păstrată și pusă după reîncărcare, peste relieful nou):
  nu, fiindcă tușa s-a văzut socotită peste relieful de dinainte, iar o anulare în timpul ei arată că omul voia altceva.
- **Ctrl+Z cât o tușă e la rând** anulează tușa de dinainte (ultimul pas din istoric) și oprește coada: tușa de la rând fusese
  socotită peste cea anulată (dalele ei citite, nu punctele), deci pusă după anulare ar aduce înapoi o parte din ce s-a anulat.
  Dispar amândouă, iar banda le numără („Relieful s-a schimbat între timp: N tușe n-au fost puse.”). Alternativa (Ctrl+Z
  amânat până se golește coada, apoi anularea ultimei tușe puse) ar fi cerut o pază în ușa anulării, pentru un singur mod.
- **Oprirea unui șir numără** tușele aruncate odată cu ea: „N tușe n-au fost puse” la o schimbare a reliefului, „Încă N tușe de
  la rând n-au fost puse.” după un refuz, o eroare, un strat lipsă sau un relief plin.
- **Tușa trasă dincolo de relief** (§1): `taietorTusa` taie segmentul la grila lărgită cu 2R, cu legătura pe margine prin
  colțuri; tușe la întâmplare cu ieșiri și intrări, la toate pensulele, dau aceleași valori ca drumul adevărat, până la
  ultimul bit al rotunjirii (îndreptat în 22.A↑-5: „bit cu bit” nu era exact; `relief.sculptura.taiere.test.ts`); cu marginea R în loc de 2R, Întinde intrată pieziș chiar de dincolo de margine dădea
  altă σ (proba o prinde). O tușă tot în afară nu dă niciun punct: banda spune că n-a schimbat nimic.
- **Lacătul stratului de pe ecran** (Clasicul, 28.2↑-14): relieful pe un strat blocat sau ascuns nu se sculptează: tragerea se
  refuză pe loc, iar o tușă trimisă înainte de blocare se refuză la pasul de anulare (selecția dată acțiunii ocolea lacătul).
- **Bagheta** pornită din panou face modul Sculptează să plece (alt mod al pânzei îl oprește, cum spunea §4).
- **Vederea 3D și modurile pânzei** (unirea cu `main`, regula din ADR 0350, felia 20.1↑l-2): „Sculptează…” pornit din panou cu
  vederea 3D deschisă o închide, iar modul rămâne deschis (doar deschiderea vederii 3D îl face să plece, nu și închiderea ei).
  Vederea 3D rămâne deschisă cu Sculptează (§5: modul pleacă, cu tușele lui de la rând), nu refuzată, ca la celelalte moduri;
  alegerea rămâne deschisă pentru owner.
- **Cursorul pânzei** e crucea cât modul e deschis, nu cât e montat: unul care pleacă îl pune la loc chiar atunci, înaintea celui
  nou (React curăță efectele vechi înaintea celor noi), deci două moduri care se suprapun în timp nu-l mai lasă pe dos. Un
  numărător al modurilor deschise, încercat întâi, n-avea ce număra: e deschis cel mult unul odată (otrava lui scăpa).
- **„Revine”** (același relief cerut din nou cât modul lui pleacă) are acum proba lui din browser.
- **Oracolul** `celMaiApropiatO` ține tăietura lanțului la R + 10⁻⁹ (cu raza dată), ca în §1: la R = 0,5, un disc la R + 10⁻⁹ și un
  segment la dublul de sub R dau celule diferite fără ea.


## Implementarea (22.A↑-5, recenzia lui 22.A↑-4, 02.01.2027)

A patra rundă în care recenzia a găsit căi noi de pierdere, deci o singură regulă, nu reparații pe rând (cerută de sesiunea
principală):

- **Ce e nepus, într-un singur loc** (`nepuse()` în `ModSculptura.tsx`): tragerea în curs, dacă a atins relieful și nu s-a spus
  deja (o tragere pierdută la o reîncărcare), plus tușele trimise în generația de acum, încă nepuse (`deLaRand`: la rând, în
  worker sau așteptând ușa). O oprire a șirului (o schimbare a reliefului, un refuz) le trece celui care l-a oprit, care le
  numără; o tușă pusă sau fără nicio schimbare iese din ele.
- **O singură funcție de ieșire** (`iesire(cum)`), după lista ieșirilor (`IESIRI_SCULPTURA`, `src/app/sculpturaIesiri.ts`), cu
  politica fiecăreia: `pune` (Gata, vederea 3D, bagheta, alt relief: tragerea se încheie ca tușă, iar ieșirea așteaptă tot ce e
  la rând), `renunta` (Escape), `asteapta` (fereastra Mașina sau Imprimanta, alt mod al pânzei: tragerea se încheie ca tușă, iar
  modul, oprit, nu iese; înainte, tragerea continua nevăzută peste fereastra Mașina), `spune` (altă foaie, relieful scos cu Delete
  sau o anulare, „Renunță la tușele de la rând”: bara de jos spune câte tușe n-au fost puse, cu tragerea în curs numărată; înainte
  PageDown sau Delete în timpul tragerii o pierdeau pe tăcute) și `intreaba` (reîncărcarea, închiderea filei, alt proiect din
  „Proiectele”: `nesalvat()` socotește ce e nepus, deci browserul sau fereastra întreabă; dacă omul pleacă oricum, demontarea
  trece tot prin funcție, cu `spune`). O ieșire nouă intră în listă: compilatorul îi cere politica și declanșatorul din proba din
  browser.
- **Escape în timpul tragerii** o renunță: peticul ei se șterge de pe planșă (din valorile de dinaintea tușei, `Tusa.vechi`), iar
  banda spune „1 tușă nepusă: ai renunțat la ea cu Escape.” până la tragerea următoare; modul rămâne deschis, iar al doilea
  Escape iese. Alternativa (Escape pune tragerea și iese, ca Gata) ar fi lăsat fără nicio cale de renunțare la o tușă începută
  greșit; iar ieșirea cu tragerea aruncată ar fi spus-o doar în bara de jos, pe care modul deschis n-o arată.
- **`nesalvat()` cu tușele nepuse:** fiecare mod montat își pune numărătorul în `usaSculptura.nepuse`, iar `nesalvat()` (din
  `App`) îl citește; deci `onbeforeunload` (F5, închiderea filei cât lucrează workerul) și `cerePlecarea` din „Proiectele”
  („Creează și deschide”, „Deschide”) întreabă întâi. Înainte, o tușă care aștepta după fereastra „Proiectele” se pierdea la
  reîncărcarea filei pe proiectul nou, fără nicio întrebare.
- **Criteriul dialogului e al ușii:** `App` scrie `usaSculptura.dialog = dialogDeschis.current` odată cu criteriul ușii, iar tușa
  își așteaptă pasul de anulare cât e adevărat (înainte, un `[aria-modal]` văzut în pagină: cât bucata unui dialog leneș se
  încarcă, `<Suspense fallback={null}>` nu arată nimic, iar ușa refuza tușa, cu „N-ai ales nimic”). Tastele nu sunt ale modului
  cât e adevărat sau cât focusul stă într-un dialog ori un meniu deschis (meniul contului: Escape îl închidea pe mod, nu pe el),
  ca la F6. Spațiul eliberat sub un dialog nu mai rămâne ținut.
- **Pornirea, net sub cea de dinainte:** modulul mic `src/app/usaSculptura.ts` și cele două rânduri din `App` adaugă 52 B gzip;
  citirea adresei de întoarcere din Checkout (`intoarcereAbonament.ts`, folosită doar cu `?abonament=` în adresă) vine acum la
  cerere, doar atunci, și scoate 64 B: bucata de pornire 116 407 → 116 395 B gzip (−12 B).
- **Tăietorul e al tușei** (`Tusa.taie`, cu raza pensulei ei): modul nu-i mai poate da altă rază (o otravă `raza / 2` în mod n-ar
  fi fost prinsă de nicio probă).
- **„Bit cu bit” îndreptat** (§1): aceleași valori până la ultimul bit al rotunjirii; proba compară la o unitate Float32 și are
  cele două cazuri ale recenziei (un strat gol, o celulă la marginea razei).
- **Alegerea vederii 3D cu Sculptează deschis** rămâne la owner, cu recomandarea aplicată: permisă, iar modul pleacă, cu tușele lui.
- **Otrăvurile** (`test/otravuri/22.A.py`): S45 și S46 (partea pură) și E41–E51 (în browser), toate prinse. Două scăpaseră la prima
  rulare, iar probele s-au întărit: E47 (spațiul rămas ținut sub un dialog), fiindcă proba cerea doar o revizie nouă a
  documentului, care venea și fără tușă (acum cere starea „ok” și stratul nou); E51 (fereastra Mașina nu încheie tragerea),
  fiindcă ridicarea mausului punea oricum aceeași tușă (acum o probă a ei duce mausul, încă apăsat, sub fereastră, departe pe
  relief, și cere celula de acolo goală). Ancorele mutate pe codul nou (E12, E16, E17, E19, E21, E27–E29, E32, E33, E36, E38,
  E40), rulate din nou: prinse. E02 și E03 ale lui `29.A-e2.py` (întoarcerea din Checkout, mutată la cerere), pe emulatoare:
  prinse.
