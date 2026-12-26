# ADR 0309: Burghiele multiple (găurirea cu burghiul și banca de burghie)

**Starea:** propus pe 05.12.2026, în sesiunea cloud a liniei frezelor (ramura `wip/16.B-etapa16`), după ghilotină (ADR 0308), la
„ok, continua” al owner-ului pentru restul etapei 17 (05.12, prin sesiunea principală). **Linia merge înainte cu recomandările**
(regula din 25.11 și 27.11); răspunsurile owner-ului pot schimba orice felie care nu e încă unită. Rândul din prag
(`ACOPERIRE-ARTCAM-DESKPROTO.md`): „găurire cu mai multe burghie simultan (drillbanks)”, cu decizia din 07.10: **se acceptă pe
simulare și pe octeții postului**, fiindcă owner-ul n-are bancă de burghie (`BRIEF.md`, excepția scrisă de la regula plăcii). Din
rândul „Găurire” rămâne, de la ADR 0087, „burghiul cu vârf”: îl aduce tot ADR-ul acesta.

## Ce e azi

- **Găurirea** (ADR 0087, `src/cam/gaurire.ts`): pe cercuri, cu freza plată a rândului: ciocănirea în centru pe un cerc cât freza
  (± 0,02), elicea pe perete până la 2·D, doar G0–G3. Freza în V e refuzată la găurire (ADR 0092).
- **Burghiul** există doar în „Frezele mele” (16.A↑h-4: felul `burghiu`, cu unghiul vârfului, silueta R / tan(θ/2)), „în curând în
  proiect” (`FELURI_CU_CAM` nu-l are).
- **Programul** are un singur ax: o freză montată, schimbată prin `schimba-scula` (ADR 0083). Nimic nu știe de burghie care coboară
  separat, lângă ax.

## Ce fac alții (referință funcțională)

- **Mașinile de mobilier** (cu cap de găurire, „drill bank” / „boring head”) au 5–21 de burghie verticale, la pasul de 32 mm, fiecare
  coborât de un piston, cu un motor al lor. Programul coboară burghiele care cad peste găuri, apoi capul coboară o dată pe Z; o
  coborâre face mai multe găuri deodată (șirurile de găuri pentru polițe, la 32).
- **Programele CAM** țin banca în definiția mașinii (fiecare burghiu: decalajul față de ax, diametrul, codul care îl coboară) și
  grupează găurile: la fiecare coborâre, cât mai multe găuri cu burghiele potrivite, apoi restul cu câte unul.
- **Controlerele:** coborârea unui burghiu e o ieșire digitală (grblHAL și FluidNC: `M62 P<n>` / `M63 P<n>` sincron cu mișcarea,
  `M64` / `M65` imediat); NcStudio, Syntec și RichAuto au codurile M ale constructorului mașinii. GRBL 1.1h n-are ieșiri
  digitale programabile.

## Decizia (propusă)

### §1 Găurirea cu burghiul (fără bancă)

Burghiul intră în proiect pe găurire: forma frezei rămâne cea din document, `{ tip: 'v', unghi }` (vârful burghiului e un con;
fără schemă nouă), iar găurirea o primește **doar în centru** (cercul cât burghiul, ± 0,02), cu ciocănirea de azi. Elicea cu un
burghiu se refuză (burghiul nu taie lateral). **Adâncimea e a vârfului** (cel mai de jos punct, ca peste tot în document); partea
cilindrică e adâncimea minus R / tan(θ/2), spusă în fereastră. Prin foaie, vârful trece de fund cu supracursa, ca orice tăietură
cât foaia. V-ul rămâne refuzat la găurire sub 100° (`UNGHI_BURGHIU_MINIM`): burghiele au vârful la 118–140°, iar o freză în V
de 90° sau mai ascuțită are tăișul doar pe con, deci tija ar freca în gaură. În „Frezele mele”, burghiul trece în
`FELURI_CU_CAM`, doar pe găurire.

### §2 Banca de burghie (a mașinii, nu a documentului)

O setare a aplicației, ca Z-ul sigur și parcarea (ADR 0291 §3a), ținută în browser: **Setări › Banca de burghie** (precizarea
din 17.C↑b: o bancă are până la 32 de burghie, cu câte opt câmpuri, deci stă în fereastra Setări, nu în fișa „Mașina și fișierul”
a exportului, care o rezumă doar), cu **„Folosește banca de burghie la export”**, oprită implicit. Banca are:
- **burghiele**, 1–32, fiecare cu: numărul lui (al băncii, nu T), decalajul față de ax (dx, dy, mm), diametrul, unghiul vârfului,
  decalajul vârfului coborât pe Z față de vârful sculei din ax (dz, mm), **codul care îl coboară** și **codul care îl ridică**;
- **pornirea și oprirea motorului băncii** (câte un cod) și **pauza** după coborâre (pistonul), implicit 0,5 s.

**Codurile se judecă:** doar `M<n>` (1–3 cifre), urmat cel mult de `P`, `Q`, `E` cu numere întregi (`M62 P3`, `M101`), câte unul
pe rând; altceva se refuză, pe câmp. Programul scrie doar codurile judecate.

### §3 Ce găuri merg la bancă

Cu banca pornită, **orice găurire în centru** al cărei cerc are un burghiu de același diametru în bancă (± 0,02) se face cu banca;
restul, ca azi, cu freza rândului. Nimic nou în document (v42 nu e nevoie). Fereastra spune câte găuri merg la bancă și în câte
coborâri.

### §4 Gruparea (pur, `src/cam/bancaPlan.ts`)

Găurile băncii se grupează în **coborâri**. O coborâre e o poziție a axului P și o mulțime de perechi (burghiu b, gaură h) cu:
- centrul găurii la P + (dx_b, dy_b), ± 0,01;
- diametrul burghiului cel al găurii, ± 0,02;
- **aceeași cotă a capului:** aceeași adâncime și același dz pentru toate perechile (precizarea din 17.C↑c: așa, fiecare vârf
  coboară cu aceiași pași, deci pasul pe trecere ține pentru fiecare gaură), aceleași pas și retragere;
- **scula din ax deasupra feței:** la fund, capul e la −adâncime − dz ≥ 0; o gaură prea adâncă pentru bancă rămâne frezei;
- **niciun burghiu coborât peste un loc fără gaura lui:** un burghiu coborât în coborâre e mereu într-o pereche.

Alegerea e **lacomă**: dintre pozițiile date de fiecare pereche posibilă, cea cu cele mai multe găuri; la egalitate, cea cu
numerele de burghie cele mai mici (precizarea din 17.C↑c: burghiele de lângă ax; altfel capul ar putea ieși din cursa mașinii),
apoi cea mai mică pe Y, apoi pe X; găurile ei pleacă; până nu mai rămâne niciuna (fiecare gaură are cel puțin coborârea ei, cu un
singur burghiu). Fiecare gaură, o singură dată.

### §5 Programul

**Banca e întâi:** înaintea frezelor (găurile se fac cât piesele sunt încă prinse de foaie, fără schimbarea frezei). Cu câte un
fișier pe freză, banca are fișierul ei, primul. În IR, un eveniment nou: `{ tip: 'burghie', jos: number[] }` (burghiele coborâte de
acum; lista goală le ridică pe toate), plus `{ tip: 'banca', pornita: boolean }` pentru motor. Pe o coborâre: la Z sigur, deasupra
lui P; coborârea burghielor, pauza; ciocănirea pe Z a capului (pașii, retragerile ca la ADR 0087, cu cota capului din §4); la Z
sigur; ridicarea. Postul scrie codurile băncii; **contractul GRBL 1.1 refuză banca** (n-are ieșiri), cu motivul în fereastră;
grblHAL și FluidNC o primesc. Simularea taie, la fiecare pas pe Z, cu fiecare burghiu coborât, la decalajul lui. Estimarea timpului
numără pauzele. Senderul primește codurile M judecate.

### §5b Ce nu face

Burghiele orizontale (în cantul piesei), agregatele unghiulare și ferăstrăul băncii: mai târziu, la cererea unui atelier.

### §6 Probele

- **§1:** găurirea cu burghiul pe oracolul simulării (conul la fund, cilindrul cât cercul, adâncimea vârfului); refuzurile (elicea, V-ul
  sub 90°).
- **§4:** oracolul independent al băncii (`test/oracles/banca.ts`, fără importuri din `src/`), pe planul și pe G-code: fiecare gaură
  găurită o dată, de un burghiu cu diametrul ei, în centrul ei, la adâncimea ei; **niciun burghiu coborât peste un loc fără gaură**;
  niciun pas pe material peste pasul operației. Cazurile pe hârtie: șirul de 5 găuri Ø5 la 32 cu o bancă de 5 la 32 = o coborâre;
  două șiruri la adâncimi diferite = două; un burghiu fără pereche nu coboară.
- **§5:** programul pe oracolul simulării, cu banca dată ca date (codurile și decalajele): găurile, la locul și adâncimea lor, nimic
  în afară; octeții postului (grblHAL), aurul; fără bancă, programul de azi, octet cu octet.

### §7 Feliile

| Felia | Ce aduce | Documentul |
|---|---|---|
| 17.C↑a | găurirea cu burghiul (§1), cu oracolul simulării; burghiul în proiect | neschimbat |
| 17.C↑b | banca în setări (§2: modelul pur, judecata codurilor, ținută în browser, secțiunea din Setări) | neschimbat |
| 17.C↑c | gruparea (§4), pură, cu oracolul independent | neschimbat |
| 17.C↑d | programul băncii (§5: IR, postul, simularea, estimarea, senderul), fișa pe simulare și pe octeți | neschimbat |
| 17.C↑e | câte găuri merg la bancă și în câte coborâri, în fereastră (§3); gruparea, repede, cu același plan | neschimbat |

## Ce am respins

- **Banca în document:** aceeași piesă se găurește pe mașini cu bănci diferite; banca e a mașinii, ca Z-ul sigur.
- **Gruparea optimă** (acoperirea minimă e NP-grea): cea lacomă dă coborârile evidente (șirurile la 32) și e deterministă; o
  optimizare vine doar dacă un atelier arată un caz cu mult mai multe coborâri decât trebuie.
- **Ciclurile fixe (G81 / G83):** ADR 0087 §3 rămâne: doar G0–G3.

## Întrebările pentru owner (cu recomandarea întâi)

1. **Unde stă banca:** a) setare a aplicației (Setări › Banca de burghie), ca Z-ul sigur; b) în document. *Recomandat: a.*
2. **Adâncimea unei găuri cu burghiu:** a) a vârfului (cel mai de jos punct, ca peste tot), cu partea cilindrică spusă alături;
   b) a umărului (diametrul plin). *Recomandat: a.*
3. **Ce găuri merg la bancă:** a) toate găurile în centru care au un burghiu de diametrul lor, cât banca e pornită; b) alese pe
   operație (un câmp nou, v42). *Recomandat: a.*
4. **Codurile burghielor:** a) scrise de om pe fiecare burghiu, judecate (`M<n>` cu P / Q / E), cu GRBL 1.1 refuzat; b) un contract
   de mașină pentru fiecare bancă. *Recomandat: a.*
5. **Când se găurește:** a) banca întâi, înaintea frezelor; b) în ordinea tăierii, ca o freză oarecare. *Recomandat: a.*

## Implementarea (17.C↑a)

Gata pe 05.12, pe `wip/16.B-etapa16`, cu recomandările:

- **Regula formei** (`motivFormaPeOperatie`, `src/model/formaFrezei.ts`): la găurire, o freză în V cu vârful de cel puțin
  `UNGHI_BURGHIU_MINIM` (100°) e un burghiu; mai ascuțită, refuzată, cu motivul ei („la o găurire, freza în V merge doar ca
  burghiu, cu vârful de cel puțin 100°”). Pe o parte și în buzunar, refuzată ca până acum.
- **Traseul** (`traseuGaurire`, `felGaurire`): cu un burghiu, ciocănirea de azi, mișcare cu mișcare, pe un cerc cât el (± 0,02); un
  cerc mai mare e felul `burghiu`, refuzat (nu elicea). Lucrarea îi spune traseului că e burghiu, iar eticheta îl numește („găurire
  cu burghiul”). Adâncimea e a vârfului, deci programul e cel al frezei plate.
- **Biblioteca:** burghiul intră în `FELURI_CU_CAM`; copia lui în proiect e forma V a vârfului; e oferit doar pe găurire (pe
  linie, lucrarea ar primi un V, dar burghiul nu taie lateral).
- **Fereastra exportului:** pe un rând de găurire, freza în V de la 100° (`UNGHI_BURGHIU_RAND`, egal cu cel din model, cu proba);
  pe hârtie, un cerc mai mare decât burghiul e refuzat lângă freză, cu motivul lui.
- **Probele:** `gaurire.burghiu.test.ts` (6: regula, traseul, lucrarea, oracolul simulării cu conul la fund pe hârtie, fereastra
  pe hârtie, biblioteca); `gaurire.spec.ts` (în browser, până la G-code și la oracolul simulării). Manualul, în ambele limbi.
- **Otrăvurile:** `test/otravuri/17.C-a.py`, 14 / 14, plus martorul.
- Documentul nu se schimbă; nimic pe server. Fără un burghiu în V, programele de azi, octet cu octet (găurirea cu freza plată nu
  s-a atins).

## Implementarea (17.C↑b, 17.C↑c, 17.C↑d)

Gata pe 05.12, pe aceeași ramură, cu recomandările; raportate împreună (b și c singure ar fi pus în `main` o setare fără efect).

- **17.C↑b, banca în Setări.** Modelul pur și judecata (`src/model/bancaBurghie.ts`: `problemeBanca`, `bancaDinDate`, pe câmp),
  ținerea în browser (`src/app/setariBanca.ts`, cheia `cncvs2.banca`, cu `v: 1`), secțiunea „Banca de burghie” din Setări
  (burghiele, cu Adaugă / Scoate, motorul, pauza; greșeala lângă câmpul ei). **Codurile:** pe lângă forma din §2, se refuză cele
  care opresc programul, axul sau scula (`CODURI_REZERVATE`: M0–M6, M30, M60, M61; și cu zerouri în față): un `M30` ar încheia
  programul, iar un `M0` sau `M6` l-ar opri la sender. Un burghiu nou primește `M64 P<n>` / `M65 P<n>` (ieșirea imediată).
- **17.C↑c, gruparea** (`src/cam/bancaPlan.ts`, pură, cum scrie §4), cu oracolul independent al planului (`test/oracles/banca.ts`,
  fără importuri din `src/`) și cazurile pe hârtie (șirul de cinci la 32, două adâncimi, burghiul fără pereche, gaura prea adâncă,
  diametrul altul).
- **17.C↑d, programul.** În IR, `{ tip: 'banca', pornita }`, `{ tip: 'burghie', jos }` și `Program.banca` (burghiele, cu codurile
  lor, și motorul), împachetate în worker ca restul. **Lucrarea** (`src/cam/job.ts`): cu banca pornită și fără greșeli, găurile în
  centru (felul `ciocanire`, fără urechi, rampă sau intrări) intră în plan; coborârile se scriu întâi (`src/cam/bancaTraseu.ts`):
  motorul, apoi, pe fiecare coborâre, capul la Z-ul la care vârfurile coborâte stau la Z-ul sigur (zSigur − dz), poziția, burghiele
  jos, pauza, ciocănirea capului (pașii ADR 0087, mutați cu −dz), capul sus, burghiele sus, pauza; la urmă, motorul oprit. O gaură
  făcută de bancă nu mai e găurită de freză. O bancă cu greșeli se refuză, cu motivul (Setări). **Postul:** contractul are
  `banca` (grblHAL și FluidNC: da, documentat; restul: nu, cu motivul „n-are ieșiri pentru banca de burghie”); scrie, în antet,
  câte un comentariu pe burghiu; **`G4 P0` înaintea fiecărei schimbări de burghie** (golește planificatorul: o ieșire `M64`
  imediată s-ar schimba altfel cât mașina încă merge, iar una `M62` sincronă abia la mișcarea următoare, deci după pauză); axul
  principal pornește abia la oprirea băncii, dacă urmează tăieri; refuză o schimbare a sculei cu banca pornită, burghiele lăsate jos
  la oprire și banca rămasă pornită; codurile, judecate încă o dată (`src/post/banca.ts`, aceeași regulă, cu proba că sunt egale).
  Cu fișiere pe freză, banca are fișierul ei, primul (`…-1-banca.nc`). **Simularea:** fiecare burghiu coborât taie cu conul lui, la
  decalajul lui; un arc cu burghiele jos se refuză. **Estimarea:** codurile băncii golesc planificatorul, fără timp; un program cu
  bancă se estimează pe contractul grblHAL. **Fereastra exportului:** cu banca pornită, nota de lângă post („Banca de burghie e
  pornită (N burghie)…”), iar pe un post fără ieșiri, avertismentul; Exportă dă motivul. Câte găuri merg la bancă și în câte
  coborâri (§3) nu se spune încă: ar cere planul în fereastră înaintea exportului, într-o felie a ei (17.C↑e, mai jos).
- **Probele:** `banca.model` (4), `banca.plan` (6), `banca.traseu` (3, pe hârtie), `banca.post` (8: programul grblHAL pe hârtie,
  refuzurile, fișierele, fără bancă octet cu octet, estimarea, senderul), `banca.simulare` (2), `banca.program` (6: cinci găuri la
  32 → o coborâre, întâi, judecată de oracolul independent pe G-code, cu martorii lui; conurile simulate la −12; banca oprită sau
  fără burghie potrivite: programul de dinainte; gaura în elice rămâne frezei; programul trece exact granița workerului), în browser `banca.setari.spec.ts` și `banca.export.spec.ts` (de la Setări la
  octeții descărcați, judecați de oracol). **Oracolul pe G-code** (`judecaProgramBanca`): `G4 P0` înaintea codurilor, un burghiu
  coborât doar cu vârful deasupra feței, nicio mutare XY cu burghiele jos, capul deasupra feței, pauza înaintea materialului,
  vârfurile în material doar în centrele găurilor de diametrul lor, pasul, adâncimile, burghiele sus la urmă.
- **Otrăvurile:** `test/otravuri/17.C-bc.py` (b și c) și `test/otravuri/17.C-d.py` (d), plus martorii.
- Documentul nu se schimbă; nimic pe server. Fără bancă (sau oprită), programele de azi, octet cu octet.

## Implementarea (17.C↑e)

Gata pe 06.12, pe aceeași ramură, la „continua cu felia urmatoare din nota liniei” al owner-ului.

- **17.C↑e-1, gruparea repede, cu același plan.** Măsurat la pornirea feliei: `planBanca` căuta fiecare gaură prin toată lista
  și refăcea toate coborârile la fiecare pas, deci 400 de găuri cu 21 de burghie (o foaie de corpuri cu sistemul de 32) țineau
  ~11 s, iar 800 ~75 s, și la export, și (cu fereastra) la fiecare tastă. Acum gaura de lângă un vârf se caută doar în celulele de
  1 mm din jurul lui (cu marginea 2·`EPS_LOC`), iar dintre cele bune se ia cea mai devreme în listă, ca înainte; o
  coborâre-candidat se refolosește cât niciuna dintre găurile ei n-a plecat (găurile plecate doar scot candidați, deci fiecare
  gaură găsită rămâne prima bună). **Planul e exact cel de dinainte:** proba (`banca.plan.viteza.test.ts`) îl compară cu
  algoritmul din 17.C↑c, copiat neschimbat, pe 600 de cazuri la întâmplare (găuri la marginea lui `EPS_LOC`, pe marginile
  celulelor, suprapuse, numere de burghie amestecate, alt dz) și pe un atelier; 400 / 800 de găuri: ~0,14 / ~0,18 s.
- **17.C↑e-2, planul în fereastră (§3).** Cu banca pornită, nota de lângă post spune, înainte de Exportă: „10 găuri merg la
  bancă, în 2 coborâri.” (`src/app/bancaFereastra.ts`: `foaieBanca`, cercurile găuririlor fiecărui rând în toate instanțele de
  pe foaie; `planFereastra`, cu felul găuririi, adâncimea tăiată cu supracursa și `planBanca`), refăcut pe loc când se schimbă
  freza, adâncimea, pasul, ieșirea sau supracursa; cu „Toate foile”, planul fiecărei foi, adunat. **Precizare:** câte găuri merg
  la bancă nu ține de ordinea găurilor (toate cele cu un burghiu potrivit ajung într-o coborâre), deci fereastra îl spune exact;
  coborârile țin de ordine doar la două găuri la sub 2·`EPS_LOC` una de alta, cu alte valori (adâncime, pas, ieșire), unde
  programul le ia în ordinea tăierii. Acolo fereastra spune doar găurile („Câte coborâri, abia la export”). Fără nicio gaură:
  „Nicio gaură nu merge la bancă” (freza o face în elice, n-are burghiu de diametrul ei sau e prea adâncă). O bancă cu greșeli
  e spusă ca avertisment (lucrarea refuză exportul cu ea pornită, oricâte găuri ar merge la ea).
- **Probele:** `banca.plan.viteza.test.ts` (4, cu două burghie la sub `EPS_LOC`: banca refuză doar același loc, exact), `banca.fereastra.test.ts` (4: pe 150 de documente la întâmplare, cu piesa pusă
  de două ori și rotită, burghiul în V, găuri în elice, supracursa, fereastra spune găurile și coborârile din IR-ul programului;
  excepția; banca cu greșeli; mai multe foi), `banca.plan.spec.ts` (în browser: zece găuri pe două copii, programul descărcat cu
  aceleași două coborâri; freza Ø4, adâncimea și supracursa schimbate pe loc; banca cu greșeli).
- **Otrăvurile:** `test/otravuri/17.C-e.py`, 18 / 18, plus martorul (E05, gaura la două burghie, a scăpat la prima rulare: generatorul n-avea burghie la sub `EPS_LOC`; prinsă după proba nouă).
- Documentul nu se schimbă; nimic pe server; programul băncii, octet cu octet (aceeași grupare). Pornirea 115,1 kB, neschimbată; totalul
  1 108,7 / 1 200 kB (+2,0).

## Mai multe file (3.Bz, 26.12.2026)

Banca de burghie (`cncvs2.banca`) urmează celelalte file ale aceluiași browser: o schimbare făcută într-o filă se vede pe loc în cealaltă, iar
aceea n-o mai acoperă cu valorile ei vechi. Reparația și probele: ADR 0330, „Mai multe file: celelalte setări ale aplicației”.

## Se redeschide dacă

- owner-ul răspunde altfel la întrebări;
- un atelier cu bancă arată un program care nu-i merge (atunci contractul mașinii lui, cu codurile documentate);
- gruparea lacomă dă, pe un caz real, mult mai multe coborâri decât trebuie.
