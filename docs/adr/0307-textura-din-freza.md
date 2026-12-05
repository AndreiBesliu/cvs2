# ADR 0307: Textura din freză (traseul de textură direct din forma frezei, fără relief)

**Starea:** propus pe 05.12.2026, în sesiunea cloud a liniei frezelor (ramura `wip/16.B-etapa16`), la cuvântul owner-ului spus
în sesiunea liniei: „continua, testez mai tarziu”. Etapa 16 e gata în cod (rămâne calibrarea, 16.A↑d, după placa 4), deci linia ia
primul lucru din etapa 17 (PLAN.md §5.3, săptămâna 18) pe care nu-l ține altă linie. **Linia merge înainte cu recomandările**
(regula din 25.11 și 27.11: o alegere a owner-ului se pune grupat, cu recomandarea în față, iar linia lucrează pe ea); răspunsurile
lui pot schimba orice felie care nu e încă unită. Ghilotina, burghiele multiple și laserul din etapa 17 nu intră aici. Rândul din
prag (`ACOPERIRE-ARTCAM-DESKPROTO.md`, secțiunea B): „Traseu de textură direct din forma frezei, fără relief”. Placa etapei
(propunerea de simplitate, etapa 17): „textura cu pasul 10: 10 perioade pe 100,0 ±0,3; adâncimea texturii 1,00 ±0,1”.

## Ce e azi

- O suprafață texturată (scobituri de daltă, „hand-hewn”) se poate face doar ca relief (etapa 18–19), apoi finisat cu bila. Nu
  există un traseu care să facă textura direct, din tăieturi scurte ale frezei.
- Există ce trebuie dedesubt: regiunea par-impar din contururi închise (`grupeRegiune`), decalarea exactă a regiunii spre interior
  (`offsetRegiune`, `offsetDepartat`), înălțimea frezei pe rază (`inaltimeFreza`: plată, bilă, V, toroidală), simularea exactă a
  liniei înclinate cu toate felurile (nucleul, ADR 0047, 0303), regula avansului pe o coborâre abruptă (ADR 0313, finisarea).

## Ce fac alții (referință funcțională)

- **ArtCAM** (2018): traseul de textură prelucrează o textură pe toată suprafața sau într-o zonă aleasă, folosind doar geometria și
  valorile unei freze din bibliotecă (exemplul lor: bila Ø6).
- **Vectric** (VCarve, Aspire): scobituri pe rânduri, cu lungimea fiecărei tăieturi aleasă la întâmplare între o lungime minimă și
  una maximă, suprapunerea pe direcția rândului (cât din tăietura de dinainte acoperă cea nouă, cu variația ei), adâncimea la
  întâmplare între o adâncime minimă și una maximă, distanța dintre rânduri și unghiul lor; recomandă bila mare și V-ul. Adâncimea
  pe trecere nu se folosește: adâncimea maximă trebuie ținută de om sub ce suportă freza. Textura iese **altfel la fiecare calcul**.
- **Carbide Create**: aceleași câmpuri (pasul lateral cu variația lui, lungimile, suprapunerile, unghiul).

## Decizia (propusă)

### §1 Ce e o textură

O operație nouă, `tip: 'textura'`, pe contururi închise (regiunea par-impar, ca V-carve-ul și teșirea). Regiunea se umple cu
**rânduri** paralele, la unghiul θ, la distanța s una de alta (pasul lateral al operației). Fiecare rând, tăiat de regiune, dă
intervale; pe fiecare interval stau **tăieturi** scurte, una după alta:

- lungimea fiecărei tăieturi, la întâmplare în [L_min, L_max];
- tăietura următoare pornește înaintea capătului celei de dinainte, cu o suprapunere la întâmplare în [0, o_max];
- adâncimea fiecărei tăieturi, la întâmplare în [d_min, d_max] (d_max e adâncimea operației);
- prima tăietură a fiecărui interval are lungimea (1 − u)·L, cu u la întâmplare în [0, 1) (faza), deci pe rânduri vecine
  scobiturile nu stau aliniate; ultima se oprește la capătul intervalului.

O tăietură mai scurtă decât L_min (la capetele intervalelor) e mai puțin adâncă, cu adâncimea înmulțită cu L / L_min, deci panta ei
nu trece de a uneia întregi; una mai scurtă decât L_min / 2 nu se taie. Cu L_min = L_max, o_max = 0 și d_min = d_max, textura e
**regulată**: pe un interval de 100 cu L = 10, exact 10 scobituri (placa etapei).

### §2 Scobitura

Pe lungimea L, centrul frezei merge drept pe rând, iar Z coboară și urcă după o formă:

- **arc** (recomandat): z(u) = −d · 4u(1 − u), u în [0, 1], parabola care la capete e la față și la mijloc la −d; tăiată pe
  segmente, cu abaterea de la parabolă sub 0,005 mm (N = ⌈√(d / 0,005)⌉ segmente egale);
- **V**: două rampe drepte, în jos până la mijloc și în sus până la capăt.

Freza intră și iese din lemn la față (z = 0), pe drum, fără plonjare pe loc. O mutare care coboară mai abrupt decât lasă avansul de
plonjare merge cu avansul de plonjare (regula din ADR 0313).

### §3 Unde stă textura

- **„Înăuntru”** (recomandat, implicit): centrul frezei stă în regiunea decalată spre interior cu r(d_max), raza tăieturii la
  adâncimea cea mai mare (la bilă √(2Rd − d²) sub R; la V, vârful / 2 + d·tan(θ/2); la toroidală a + √(2ρd − d²) sub ρ; la
  plată, R). Tot ce taie textura stă în desen.
- **„Centrul pe desen”**: centrul stă în regiunea desenului, deci textura iese peste margine cu cel mult r(d_max). E pentru o
  zonă care se decupează apoi pe contur.

### §4 Întâmplarea, reproductibilă

Valorile la întâmplare vin dintr-un generator cu **sămânță** (un întreg, ținut în operație), cu operații întregi pe 32 de biți,
deci aceeași sămânță dă același program, octet cu octet, pe orice calculator (spre deosebire de Vectric, unde textura se schimbă la
fiecare calcul). „Altă variantă” (în panou și în fereastra exportului) pune o sămânță nouă, într-un pas de anulare.

### §5 Drumul între tăieturi

Între tăieturile aceluiași interval, freza urcă la **1 mm** deasupra feței și merge la începutul tăieturii următoare: drumul stă
deasupra desenului pe care textura îl taie, deci acolo nu poate fi nimic (nici o clemă). Între intervale și între rânduri, freza
urcă la Z-ul sigur. Rândurile merg în zigzag (sensul se întoarce la fiecare rând).

### §6 Adâncimea pe trecere

Textura e o singură trecere de la față: d_max cel mult pasul pe trecere al operației, altfel lucrarea o refuză cu motiv. Așa
invarianta „niciodată mai adânc decât pasul pe trecere” rămâne adevărată fără treceri pe Z.

### §7 Frezele

Bila (recomandată), V-ul, toroidala și plata; profilul desenat, refuzat deocamdată (cu motiv). Frezele în plus (fundul plat, de rest)
nu au sens aici.

### §8 Probele

- **Pe hârtie:** numărul rândurilor (⌊lățimea / s⌋ + 1 pe un dreptunghi aliniat), numărul scobiturilor pe un interval regulat
  (10 pe 100 cu L = 10), cota fiecărui vârf de segment pe parabolă, faza și suprapunerea în margini, scurtarea la capete.
- **Pe oracolul simulării** (independent): nicio celulă sub −d_max; cu „Înăuntru”, nimic tăiat în afara desenului; adâncimea
  fiecărei scobituri regulate, d, la mijloc, ±0,01; pasul pe material cel mult d_max ≤ pasul.
- **Reproductibil:** aceeași sămânță, același program; altă sămânță, alt program.
- **Otrăvuri** țintite (forma parabolei, faza, suprapunerea, decalarea, ridicarea, avansul pe coborâre).

### §9 Feliile

| Felia | Ce aduce | Documentul |
|---|---|---|
| 17.A↑a | lucrarea pură (`src/cam/textura.ts`): rândurile, tăieturile, sămânța, scobitura, drumul; probele pe hârtie și pe oracol | neschimbat |
| 17.A↑b | operația `textura` în document (v41), legată în lucrare; oracolul documentului, corpusul de aur | v41 |
| 17.A↑c | rolul „textură” în Tăierea, cu câmpurile în panou și „Altă variantă”; manualul | — |
| 17.A↑d | rândul texturii în fereastra exportului (grupurile, desenul scobiturii, „Altă variantă”) | — |
| 17.A↑e | partea texturii pe placa etapei 17 (fișa, generatorul, cotele pe oracol) | — |

## Ce am respins

- **Textura ca relief, apoi finisată:** cere relieful (alt drum, alt cost), iar scobitura n-ar mai avea forma frezei. Rămâne a
  liniei reliefului (texturile pe relief, alt rând din prag).
- **Textura altfel la fiecare calcul, ca la Vectric:** programul n-ar mai fi reproductibil (aurul, plăcile, „același program” între
  traseul de pe pânză și export). Sămânța dă aceeași libertate, la cerere.
- **Plonjarea pe loc la începutul fiecărei scobituri:** urme rotunde la capete și o mișcare pe Z la fiecare scobitură; intrarea pe
  drum e și scobitura însăși.

## Întrebările pentru owner (cu recomandarea întâi)

1. **Forma scobiturii:** a) arc (parabola), b) V (două rampe), c) amândouă, la alegere pe operație. *Recomandat: c, cu a implicit.*
2. **Marginea:** a) „Înăuntru” implicit, cu „Centrul pe desen” la alegere, b) doar „Înăuntru”. *Recomandat: a.*
3. **Întâmplarea:** a) cu sămânță, același program la fiecare calcul, „Altă variantă” la cerere, b) altfel la fiecare calcul.
   *Recomandat: a.*
4. **Drumul între scobituri:** a) la 1 mm deasupra feței în interval, la Z sigur între intervale, b) mereu la Z sigur (mai încet).
   *Recomandat: a.*
5. **Ce vine după textură în etapa 17:** a) ghilotina (grila de tăieturi drepte), b) burghiele multiple, c) exportul pentru laser,
   d) alta. *Recomandat: a, apoi b; laserul la cuvântul tău, după ce vezi textura.*

## Implementarea (17.A↑a)

Gata pe 05.12, pe `wip/16.B-etapa16`, după recomandările de mai sus: lucrarea pură, `src/cam/textura.ts` (`traseuTextura`,
`razaTaieturii`, `RIDICARE`, `ABATERE`, `TAIETURI_MAXIME`).

- **Rândurile:** ⌈H / s⌉, la distanța H / n (cel mult s), primul la jumătate de distanță de margine, deci niciun rând nu stă pe
  o latură a regiunii. Intervalele, cu regula semideschisă a lui `inRegiune` (un capăt contează o dată), pe linii, arce și cubice.
- **Scobiturile:** generatorul mulberry32 (doar operații întregi pe 32 de biți); valorile se trag în ordinea rândurilor, a
  intervalelor și a scobiturilor, de la stânga la dreapta în rândul rotit, deci zigzagul nu schimbă textura. O scobitură de lungime
  plină își păstrează adâncimea întreagă (o lungime de 9,9999999999 nu o scurtează). Faza nu se aplică texturii regulate.
- **Scobitura în arc:** N = 2·⌈√(d / 0,005) / 2⌉ segmente egale (par, deci mijlocul e la −d), abaterea de la parabolă d / N².
- **Drumul:** la fiecare scobitură, freza coboară de la 1 mm la față cu avansul de plonjare (prin aer), apoi taie scobitura;
  la capăt, Z sigur.
- **Probele:** `test/unit/textura.test.ts` (15): raza tăieturii pe hârtie; textura regulată pe 100 × 20 („Centrul pe desen”, 40
  de scobituri cu capetele exacte, zigzagul); „Înăuntru” cu r(1) = √5 (rândurile, capătul de 5,528 adânc de 0,5528); capătul
  lipit; vârfurile parabolei și ale V-ului; drumul și avansul; sămânța; marginile valorilor la întâmplare; pe oracolul simulării,
  nimic sub −d_max și nimic în afara desenului (bila, V-ul, toroidala; un inel cu gaură, din arce, rotit la 30°) și mijlocul
  scobiturii regulate la −d (±0,01).
- **Otrăvurile:** `test/otravuri/17.A-a.py`, 24 / 24, plus martorul.
- **Documentul nu se schimbă:** operația intră în document în 17.A↑b (v41, cerut sesiunii principale).

## Documentul (v41)

Operația nouă `tip: 'textura'`, pe contururi închise (regiunea par-impar a operației, ca teșirea), cu `pasLateral` (distanța
dintre rânduri) și câmpul `textura` ceruți:

- `unghi` (grade, finit, în [−360, 360]); `lungimeMin`, `lungimeMax` (mm, peste 0, cel mult 10 000); `suprapunere` (mm, în
  [0, 10 000]); `adancimeMin` (mm, peste 0, cel mult 1 000; cea mai mare e `adancime` a operației); `samanta` (un întreg în
  [0, 2³² − 1]); `forma` (`arc` sau `v`); `margine` (`inauntru` sau `centru`). Chei necunoscute rămân.
- **Ușa judecă doar forma câmpurilor.** Potrivirea lor între ele (lungimile, suprapunerea față de lungimea minimă, adâncimea
  minimă față de adâncime) și cu freza o judecă lucrarea, cu motiv. `textura` pe alt fel de operație trece de ușă și e refuzată
  de lucrare.
- **Migrarea v40 → v41 schimbă doar numărul.** Un v40 care are deja o operație `textura` sau câmpul `textura` pe o operație nu e
  un v40 valid: e refuzat, cu „v40” în motiv (ciocnirea, ca la v36 și v39).

## Implementarea (17.A↑b)

Gata pe 05.12, pe `wip/16.B-etapa16` (documentul v41, numărul cerut sesiunii principale și folosit cât vine răspunsul):

- **Documentul:** `src/model/document.ts` (`TexturaDoc`, `UNGHI_TEXTURA_MAXIM`, `VERSIUNE_SCHEMA = 41`), schema și cererile pe
  o textură în `src/model/schemaDocument.ts`, migrarea `v40v41` în `src/model/migrari.ts`. Oracolul documentului are partea v41
  (`CAMPURI_NOI_O[41]`, felul, câmpurile pe hârtie), cu cazurile TX01–TX06 (valide) și TX0–TX19 (refuzate) în
  `test/oracles/document.cazuri.ts`, iar proba ușii e `test/unit/document.v41.oracol.test.ts`. Corpusul de aur are v41 (o
  textură regulată pe un dreptunghi de 60 × 30, sămânța 2026).
- **Lucrarea** (`src/cam/job.ts`): textura sapă înăuntrul contururilor închise (`latura: 'interior'`), fără urechi, rampă,
  intrări, degajări sau despărțire, și fără câmpurile altor operații (coborârea, ieșirea la fiecare pas, fundul plat,
  direcția, frezele de rest, strategia, incrustația); `textura` pe alt fel e refuzată. Contururile unei operații dintr-o
  instanță sunt o singură regiune (cheia teșirii); valorile ajung în `traseuTextura` cu avansurile frezei și Z-ul sigur.
  Eticheta programului: „textură, N scobituri, până la d mm”.
- **„Centrul pe desen” nu intră în altă piesă:** discul tăieturii la d_max (`razaTaieturii`) se judecă față de regiunea
  păstrată cu judecata benzii pernei (`verificaBanda`, cu numele tăieturii în motiv). Cu „Înăuntru”, textura stă oricum în
  desen. **Judecata e prudentă** (precizarea din recenzia 47550282349): discul merge pe tot conturul desenului, nu pe rânduri,
  deci refuză și când rândul de sus, la jumătate de distanță de margine, n-ar ajunge în piesa vecină; cu alt unghi sau cu o
  distanță mai mică, rândurile ajung până la margine. Motivul spune cât intră discul de pe contur.
- **Freza:** bila, V-ul, toroidala și plata (`motivFormaPeOperatie`); profilul desenat, refuzat cu motiv. **Fereastra
  exportului n-are încă rând pentru textură** (`operatieCuRand`): rândul vine în 17.A↑d. Prin foaie, nu (`catFoaia`);
  regiunea păstrată n-o socotește perete.
- **Probele:** `test/unit/textura.program.test.ts` (6): textura regulată exportată pe oracol (40 de scobituri, mijlocul la
  −1 ± 0,01, nimic sub −1); „Înăuntru” la 30°, cu valorile la întâmplare (nimic în afara desenului); aceeași sămânță, același
  program; fiecare valoare schimbată schimbă programul; textura fără rând în fereastră; refuzurile lucrării, cu „Centrul pe
  desen” al cărui disc de pe contur ar intra 0,236 mm în piesa vecină (refuzul prudent de mai sus).
- **Otrăvurile:** `test/otravuri/17.A-b.py`, 29 / 29, plus martorul. Trei scăpaseră întâi (un v40 cu felul `textura`, forma
  lipsă, unghiul sub −360°): prinse după cazurile TX17–TX19.

## Implementarea (17.A↑c)

Gata pe 05.12, pe `wip/16.B-etapa16`, cu recomandările (implicitele le poate schimba owner-ul, pe panou sau în ADR):

- **Rolul „textură”** (`src/model/rol.ts`), după pernă, pe contururi închise: o singură operație `textura` pe toate contururile
  piesei (regiunea par-impar, ca teșirea). Freza rămâne (bila, V-ul, toroidala, plata); un profil desenat devine o bilă de
  același diametru (§7). Textura refăcută își păstrează valorile, adâncimea și distanța dintre rânduri; alt rol o scoate.
- **Valorile implicite** (`src/model/texturaDoc.ts`, după diametrul frezei D): rândurile la 0° și la 2·D / 3 una de alta;
  scobiturile în arc, între 2·D și 4·D, cu suprapunerea cel mult D / 2; adâncimea cel mult 1 mm și cel mult pasul (o singură
  trecere, §6), cea mai mică jumătate din ea; „Înăuntru”. **Sămânța** unei texturi noi vine din id-ul piesei (FNV-1a pe 32 de
  biți), deci două piese texturate nu arată la fel, iar același rol pe aceeași piesă dă aceeași textură.
- **„Altă variantă”** pune sămânța următoare, (1664525·s + 1013904223) mod 2³², pe fiecare textură aleasă, într-un pas de
  anulare; din aceeași sămânță, aceeași următoare.
- **Panoul** (`src/app/CampuriTextura.tsx`, sub rol, când toate operațiile alese sunt texturi): unghiul și distanța dintre
  rânduri, scobitura cea mai scurtă și cea mai lungă, suprapunerea cea mai mare, adâncimea cea mai mică, forma, marginea și
  „Altă variantă”. Panoul refuză doar ce ar refuza ușa (o lungime de 0, o suprapunere negativă, un unghi peste 360°); potrivirea
  valorilor între ele rămâne a lucrării, cu motivul ei la export.
- **Rolul personalizat** cu baza „textură” are operația-model o textură, cu valorile ei.
- **Fereastra exportului** n-avea încă rând pentru textură: îl aduce 17.A↑d.
- **Probele:** `test/unit/rol.textura.test.ts` (8: rolul, valorile pe hârtie, sămânța cu vectorii FNV-1a și LCG-ul,
  `cuTextura`, refacerea, freza, rolul personalizat); `test/e2e/textura.spec.ts` (panoul, refuzul, „Altă variantă” și anularea
  pe programul exportat, textura regulată pe oracolul simulării: nimic sub −1, nimic în afara dreptunghiului). Listele
  rolurilor din patru probe e2e au textura.
- **Otrăvurile:** `test/otravuri/17.A-c.py`, 27 / 27, plus martorul. T06 (alt hash al id-ului) a scăpat întâi, prinsă cu vectorii
  FNV-1a pe hârtie; E04 și E07 (o scriere din panou pierdută), prinse după ce proba cere scrierea fiecărui câmp și scobiturile
  întregi la −1; E02 (lungimea 0 primită de panou), echivalentă: acțiunea o refuză singură, cu același motiv.

## Implementarea (17.A↑d)

Gata pe 05.12, pe `wip/16.B-etapa16`, cu recomandările:

- **Rândul** (`operatieCuRand`, `src/model/formaFrezei.ts`): o textură are rând cu orice freză pe care rândul o poartă (plata,
  V-ul, bila, toroidala), afară de profilul desenat (lucrarea îl refuză pe textură); textura n-are freze în plus.
- **Cartonașul „textură”** în Tăietura, după teșire. O operație trecută aici pe textură primește valorile rolului din Tăierea,
  din freza rândului: adâncimea cel mult 1 mm și cel mult pasul, rândurile la 2·D / 3, scobiturile din `texturaImplicita`, cu
  sămânța din id-ul piesei (fereastra o primește de la aplicație, `OperatieExport.samanta`); proba din browser cere același
  program ca rolul din Tăierea. Valorile scrise înainte pe rând rămân.
- **Grupurile:** **Rândurile** (unghiul, cu semn, și distanța dintre ele, desenate de sus: rândurile tăiate la marginea
  lemnului, dus-întors), **Scobiturile** (forma în arc sau în V, cartonașe; lungimea cea mai mică și cea mai mare, suprapunerea,
  adâncimea cea mai mică, „Altă variantă”, desenate din lateral: o scobitură lungă și adâncă, una scurtă și mică, prinse cu
  suprapunerea) și **Marginea** (cartonașe). Fără grupul sensului: rândurile merg dus-întors.
- **Desenul scobiturii** (`scobituraDesen`, `src/ui/exportDeseneCalcul.ts`) e drumul lucrării, punct cu punct: proba îl compară
  cu `traseuTextura` (parabola pe N = 2·⌈√(d / 0,005) / 2⌉ bucăți, V-ul cu mijlocul la −d), iar rândurile, cu direcția fiecărei
  tăieturi a lucrării.
- **Greșelile:** câmpurile citite în marginile ușii (unghiul în [−360, 360], lungimile în (0, 10 000], suprapunerea în
  [0, 10 000], adâncimea cea mai mică în (0, 1 000], distanța dintre rânduri în (0, 50], ca ușa, care o ține cel mult raza plafonului de
  freză; până la recenzia 47550282349 fereastra primea 10 000, iar ușa refuza apoi cu motivul generic); fiecare câmp greșit își spune
  marginile în grupul Scobiturilor (distanța, la ea) și oprește Exportă. Potrivirea valorilor între ele rămâne a lucrării, cu
  motivul ei.
- **Ce scrie Exportă** (`texturaScrisa`, `src/app/valoriOperatii.ts`): valorile rândului ÎMBINATE peste textura din document (o
  cheie necunoscută rămâne, la locul ei), cu distanța dintre rânduri a rândului; latura interior, fără urechi, rampă, intrări,
  degajări, decalare, canelură, încrucișări, fund plat, teșire sau pernă. Fără nicio schimbare, aceeași operație, octet cu octet.
  Trecută pe alt fel, textura pleacă.
- **Probele:** `test/unit/export.textura.test.ts` (6), proba desenului în `export.desene.test.ts`, grupurile în
  `export.grupuri.test.ts`; `test/e2e/export.textura.spec.ts` (2: fișa, refuzul, „Altă variantă”, forma, marginea, textura
  regulată pe oracol, redeschiderea; programul ferestrei egal cu al rolului). Cartonașele tăieturii sunt acum 10.
- **Otrăvurile:** `test/otravuri/17.A-d.py`, 30 / 30, plus martorul, toate la prima rulare; sămânța (E03, E12) o prinde proba
  care cere programul ferestrei egal cu al rolului.

## Implementarea (17.A↑e)

Gata pe 05.12, pe `wip/16.B-etapa16`, fără mașină: partea texturii pe placa etapei 17 (`docs/etape/placa-17.md`).

- **Placa:** MDF 18, foaia 200 × 150, zero XY în colțul stânga-jos, Z0 pe față; bila Ø6 (T2) și V90 (T3), frezele owner-ului.
  **A, textura regulată** (dreptunghiul de 100 × 30 din (20, 100); rândurile la 0°, la 5; scobiturile de 10, fără suprapunere,
  toate adânci de 1, în arc; „Centrul pe desen”): ținta din propunerea de simplitate, 10 perioade pe 100 la adâncimea 1. **B,
  textura rolului** (80 × 40 din (20, 20), valorile implicite ale rolului cu bila Ø6, sămânța piesei). **C, textura în V** (cercul
  Ø50 cu centrul în (155, 50); rândurile la 45°, la 3; scobiturile între 8 și 16, în V; sămânța 7). Ordinea de mână (rangurile
  0–2), deci două fișiere: T2 (A și B), T3 (C).
- **Generatorul** (`test/placi/placa-17/genereaza.ts`) trece documentul prin ușa aplicației și calculul exportului; fișierele de
  aur stau lângă el, iar `placa17.aur.test.ts` le cere octet cu octet, cu amprentele în fișă.
- **Cotele pe hârtie** (`placa17.test.ts`, pe exportul proaspăt): pe A, bila coborâtă pe drumul fiecărui rând (parabola pe 16
  bucăți), comparată cu oracolul simulării pe toată fereastra (la 0,01), mijloacele la 1,00, crestele dintre scobituri (0,19),
  un sfert de scobitură (0,80), șanțul (4,47 la mijloc, 2,03 pe creastă), lemnul neatins dintre rânduri (0,53), capetele
  rândului la față (19,44 și 120,56); pe B și C, nimic sub −1 și nimic în afara desenului, rândurile fișei (B: 9 la 3,95; C: 16 la
  45°, la 3), mișcările scobiturilor (arcul pe 16 bucăți, V-ul pe două). Plus invariantele plăcii: nimic tăiat în afara celor trei
  părți, pasul pe material cel mult 1,5, nicio rapidă în lemn, nicio coborâre mai repede decât plonjarea.
- **Timpul** (ADR 0046): 7 min 23 s și 4 min 26 s pe GRBL 1.1h din fabrică; cronometrul owner-ului îl compară, cu ±10 %.
- **Otrăvurile:** `test/otravuri/17.A-e.py`, 16 / 16, plus martorul: documentul plăcii (marginea, lungimile, adâncimea cea mai
  mică, forma, unghiul, sămânța) și regulile din CAM pe care le citește placa (N, primul rând la jumătate, numărul rândurilor,
  parabola, raza la „Înăuntru”, plonjarea, ridicarea dintre scobituri). P12 de la prima rulare era echivalentă, înlocuită.
- Ghilotina, burghiele multiple și exportul pentru laser își pun părțile pe aceeași foaie (sau pe una mai mare), în feliile lor.

## Reparațiile din recenzia 47550282349 (05.12)

- **Rândul prin capătul unui arc:** `abscise` primea ambele capete ale arcului, deci un rând care trecea exact printr-un vârf
  dintre două arce (un cerc din două semicercuri, un dreptunghi cu colțuri rotunde, „Centrul pe desen”, unghiul 0) avea
  abscisele dublate: rândul cel mai lat lipsea, iar cu o gaură se tăia gaura. Acum arcul merge pe bucăți monotone pe Y, cu
  regula semideschisă a liniei și a cubicei. Probele: cercul drept (cu și fără gaură), pe hârtie și pe oracolul simulării;
  rombul, „D”-ul din arc și linii și cercul din cubice, cu vârfurile pe rând.
- **Distanța dintre rânduri:** fereastra primește ce primește ușa, (0, 50] (`pasLateralTexturaBun`); panoul Tăierea o refuza deja
  prin acțiune (proba e2e o cere).
- **Proba benzii:** spune că refuzul e prudent (mai sus).

## Se redeschide dacă

- placa arată că scobitura cu parabola nu seamănă cu o daltă (atunci, un arc de cerc sau forma desenată de om);
- Vectric sau ArtCAM se dovedesc altfel la o funcție pe care owner-ul o cere (de pildă variația unghiului pe rând).
