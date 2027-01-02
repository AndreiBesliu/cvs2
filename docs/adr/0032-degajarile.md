# ADR 0032 — Degajările colțurilor: dog-bone și T-bone (documentul v8)

**Starea:** acceptat pe 11.10.2026, în felia 2.6. **Intră în:** etapa 2. Nimic de aici nu se schimbă fără un ADR nou.
**Precizat de:** ADR 0134 (felia 3.U, 04.11.2026): degajările aceleiași bucle se judecă față de pereții piesei și între ele (§5 d și e).
ADR 0135 (felia 3.V, 05.11.2026): și colțurile cu o latură curbă (arc sau cubică) se degajează, cu Q pe pereții întregi; avertismentul „o latură a colțului e curbă” devine plasa „freza nu ajunge în colț”.

**Problema.** O freză rotundă nu intră într-un colț ascuțit al materialului păstrat. Într-o gaură dreptunghiulară, freza
Ø6 lasă în fiecare colț un rest cu raza de 3 mm, iar un cep cu colțuri drepte nu mai intră. Placa 2 cere gaura de
40,00 × 30,00 cu dog-bone, în care cepul 40 × 30 să intre fără forță.

**În ediția întâi,** degajarea era un cerc separat, de raza frezei, cu centrul la r dincolo de colț, pe bisectoare (pentru
dog-bone) sau perpendicular pe latura mai lungă (pentru T-bone). Cercul trebuia tăiat ca formă separată. Mai mult, el nu
atinge restul lăsat de freză: pe bisectoare, între cerc și traseu rămâne o așchie de ~0,29·r. Cepul nu intra nici așa.

**Decizia.** Operația de profil poate avea degajări: `Operatie.colturi = null | { tip: 'dog-bone' | 't-bone' }`. Pe
fiecare colț de degajat, traseul face un drum dus-întors, dintr-o singură linie: din colțul traseului Q până în punctul E
în care cercul frezei trece exact prin colțul V al piesei, apoi înapoi în Q. Este degajarea minimă. Scoate restul și
taie cât mai puțin din perete.

## Contractul

**1. Documentul v8** (`schema: 8`) = contractul v7 (ADR 0030, ADR 0031), plus `Operatie.colturi`, obligatoriu: `null`
(fără degajări) sau `{ tip }`, cu `tip` = `'dog-bone'` sau `'t-bone'`. Câmpurile necunoscute din `colturi` se păstrează.

**Migrarea v7 → v8** (pură, deterministă):
- fiecare operație primește `colturi: null`;
- o operație v7 care are deja un câmp necunoscut `colturi` e refuzată cu motiv (ciocnire de nume);
- lanțul v1 → … → v8 rămâne;
- o operație nouă (Adaugă) vine cu `colturi: null`;
- programul unui document fără degajări e **același, octet cu octet**, ca în v7.

**2. Colțurile de degajat**, pe o operație `exterior` sau `interior` cu `colturi` ≠ `null`. Un colț de degajat e un vârf V
al conturului elementului (desenul, nu traseul) care îndeplinește toate condițiile:
- tangenta se rupe în V, iar ambele laturi din V sunt **linii**. Colțurile cu un arc vin cu importul SVG (felia 2.7),
  pentru că acolo colțul exact se socotește altfel;
- **colțul e concav pentru materialul păstrat K**. Pe `interior` (o gaură), colțurile convexe ale găurii; pe `exterior`,
  colțurile intrânde ale piesei. Unghiul deșeului din V, notat α, e strict sub 180°;
- traseul are în dreptul lui un vârf ascuțit Q, la R de ambele laturi: Q = V + (R / sin(α/2))·u, cu u bisectoarea
  unitară din V spre deșeu. Dacă decalarea a mâncat colțul (laturi prea scurte), nu există Q, deci nici degajare;
- restul e cel puțin rezoluția declarată: R / sin(α/2) − R ≥ 0,01 mm.

Dreptunghiul cu colțuri ascuțite tăiat `interior` are 4 colțuri de degajat. Tăiat `exterior`, n-are niciunul. Cercul și
dreptunghiul cu colțuri rotunjite n-au colțuri de degajat.

**3. Punctul E**, centrul frezei la capătul drumului:
- **dog-bone:** E = V + R·u, pe bisectoare. Cercul frezei trece prin V. E stă la R·sin(α/2) de fiecare perete, deci
  degajarea intră în fiecare cu R − R·sin(α/2). La 90°, 0,29·R;
- **T-bone:** degajarea intră în **peretele mai lung** dintre cele două din V, ca la Vectric (Aspire) și în ediția întâi.
  E = V + R·m, cu m normala unitară spre deșeu a **celeilalte** laturi (cea mai scurtă). Cercul trece prin V și intră cu
  R în peretele lung (la 90°; nimic în cel scurt). E e pe dreapta traseului paralelă cu latura scurtă, la R / tan(α/2) de
  Q. La egalitate (diferență sub 1e-6 mm), peretele laturii de după V, în sensul de mers.

**4. Drumul de degajare.** Q → E → Q, două linii, la Z-ul curent, cu avansul de tăiere.
- Se face la **fiecare sosire** a traseului în Q, pe orice trecere: după segmentul care se termină în Q și înaintea
  celui care pleacă din Q.
- Sosirea în vârful 0 e la sfârșitul buclei (după ultimul segment). O parcurgere care **pornește** din Q nu face drumul
  la pornire: bucla ajunge în Q mai târziu.
- **Cu urechi:** Z-ul e cel al profilului în Q. Pe un palier, degajarea rămâne la −vârf. Pozițiile s nu numără drumul
  de degajare, deci urechile nu se mută.
- **Cu rampă (ADR 0029):** dacă rampa trece prin Q, drumul se face la Z-ul rampei din Q, iar tura îl reface la adâncime.
  Lungimea buclei P nu se schimbă.
- **Cu intrări (ADR 0030, 0031):** dacă p₀ e un colț de degajat, drumul se face la sfârșitul buclei, înaintea ieșirii.

**5. Condițiile.** O degajare se face doar dacă:
- **a. buclele vecine:** drumul [Q, E] stă la cel puțin (D + D_buclei) / 2 + 1 mm (`MARJA_SCHELET`) de traseul oricărei
  **alte** bucle de pe foaie (alte tăieturi și celelalte bucle ale aceleiași tăieturi), cu D_buclei freza care o taie (cu
  freze egale, D + 1; precizarea din 24.12.2026). Între crestătură și fanta vecină rămâne măcar 1 mm
  de material;
- **b. urechile buclei înseși:** drumul [Q, E] stă la cel puțin D de coloana fiecărei urechi a buclei, numărată de la
  pornirea buclei (ADR 0031, precizarea din 10.10).

Altfel, colțul rămâne fără degajare. Exportul întoarce un avertisment, „degajarea omisă pe <idLume>, colțul (x, y)”, pe
care dialogul îl arată.

Pentru foaie nu e nevoie de o condiție nouă: drumul intră în K, iar ieșirea din foaie (invarianta 5 și confirmarea) se
socotește pe toate mișcările programului, deci și pe el.

**6. Refuzuri, cu motiv:** degajări pe o operație `pe-linie` (nu există parte de deșeu). Dialogul oprește alegerea pe
`pe-linie`.

**7. Invariantele.**
- **1:** pe trecerea k, drumul taie degajarea de la −d_{k−1} (trecerea de dinainte) la −d_k, deci scoate cel mult pasul.
- **2, amendată.** Discul frezei poate intra în K doar pe un drum de degajare care e exact cel de la §3–§4 al unui colț
  de degajat al tăieturii (V, Q și E socotite pe hârtie). Orice altă intrare în K rămâne încălcare.
- **9, amendată.** Un drum dus-întors din Q, două linii pe aceeași dreaptă, nu e o porțiune deschisă greșită. Buclele se
  judecă fără el.
- **10, 11 și 12, amendate.** Pozițiile s nu numără drumurile de degajare.
- **13 (degajările), nouă.** Rulează în poartă cu documentul.
  - Pe o operație cu `colturi`, fiecare colț de degajat (§2) care îndeplinește condițiile de la §5 are drumul lui la
    **fiecare** sosire în Q, pe fiecare trecere, cu E de la §3. Un colț care nu le îndeplinește n-are niciun drum.
  - Nicăieri altundeva nu există drumuri de degajare.
  - Pe o operație fără `colturi`, niciun drum.

**8. Ce verifică oracolul** (sesiune independentă, din acest ADR):
- documentul v8;
- invariantele 2, 9, 10, 11 și 12 amendate și invarianta 13;
- un oracol pe hârtie care citește G-code-ul și măsoară pe fiecare colț Q, E și lungimea drumului. Pe un câmp de
  înălțimi, el verifică:
  - colțul V tăiat la adâncime (restul ≤ 0,005 mm);
  - cât intră degajarea în pereți (dog-bone: R − R·sin(α/2) în fiecare; T-bone la 90°: R în peretele lung, 0 în
    celălalt);
  - nicio mișcare nu scoate mai mult decât pasul.

**Cazurile pe hârtie:**
- gaura 40 × 30, Ø6, cu dog-bone, în urcare și în opoziție: E la (R/√2, R/√2) de fiecare colț, spre interior;
- aceeași gaură cu T-bone: crestăturile în pereții de 40;
- gaura pătrată 30 × 30 cu T-bone (egalitate: peretele laturii de după V);
- dreptunghiul tăiat `exterior` cu `colturi`: niciun drum;
- cu urechi: drumul la Z-ul profilului, urechile pe aceleași poziții;
- cu rampă și cu intrări;
- două găuri la 3 mm una de alta: degajarea care s-ar apropia de vecina se omite, cu avertisment;
- placa 2: gaura 40 × 30 cu dog-bone.

**Martorii negativi**, care trebuie să înroșească oracolul:
- E pus la r dincolo de V (cercul ediției întâi): colțul rămâne netăiat;
- drumul doar la prima trecere;
- T-bone în peretele scurt;
- degajarea pe colțul unei piese tăiate `exterior` (convex pentru K);
- degajarea păstrată deși atinge bucla vecină.

**9. Interfața.** În dialogul de export, fiecare rând are o coloană **Colțuri**, cu alegerea „—”, „dog-bone” sau „T-bone”:
- e oprită pe `pe-linie` și în fila care doar citește;
- valoarea intră în document ca urechile, rampa și intrările.

Avertismentele (degajarea omisă) se arată sub rezultat, ca la intrări.

## Limitele

- Colțurile cu un arc nu primesc degajare: vin cu importul SVG (2.7).
- Pe un dreptunghi cu colțuri rotunjite sub raza frezei, freza lasă raza ei, iar colțul nu primește degajare: desenul
  are colțuri rotunjite, nu ascuțite.
- Direcția T-bone-ului se alege după lungimea pereților. Alegerea de mână vine cu panoul de proprietăți.
- Degajările aceleiași bucle nu se judecă între ele (precizarea din 11.10); formele cu colțuri intrânde apropiate vin cu
  importul SVG.
- Degajarea e minimă: cercul trece prin V. Un joc în plus (un cep cu toleranță strânsă) se dă din desen.

**Precizarea din 11.10.2026** (recenzia feliei 2.6, înainte de orice publicare).
- **Degajările față în față** (§5 a). Condiția judeca drumul doar față de traseele celorlalte bucle. Două găuri 40 × 30 cu
  T-bone, cu un perete de 4–6 mm între ele: fiecare crestătură trecea singură de condiție (8 mm până la traseul vecinei),
  dar crestăturile se întâlneau și tăiau peretele de tot. O bucată din piesă se desprindea, fără niciun avertisment.
  Acum drumul [Q, E] stă la cel puțin D + 1 mm și de drumurile **candidate** ale celorlalte bucle.
  - Un candidat e un colț de la §2–§3 cu Q pe bucla lui și cu drumul departe de traseele celorlalte bucle.
  - Două candidate ale unor bucle diferite, mai apropiate de D + 1 mm, se omit amândouă, deci ordinea tăieturilor nu
    contează. Condiția b nu intră în candidatură (depinde de pornirea buclei), deci un candidat care pică b tot îl
    oprește pe cel din fața lui: e partea sigură.
  - Degajările aceleiași bucle nu se judecă între ele: cu formele de azi nu se pot întâlni (se redeschide la 2.7).
- **c. marginea foii** (condiție nouă). O crestătură putea lăsa o fâșie de 0,5 mm până la marginea foii, fără să iasă din ea.
  Acum, pe fiecare latură a foii, discul de pe drum stă la cel puțin 1 mm de ea. Dacă bucla însăși e mai aproape de acea
  latură (sau iese), drumul poate ajunge cât bucla, nu mai aproape.
- **Avertismentul,** exact: „<idLume>: degajarea omisă la colțul (x, y): <motiv>”, cu V în coordonatele foii, la 3 zecimale.
  Motivul e primul care pică, în ordinea: „prea aproape de altă buclă” (traseele, a), „prea aproape de degajarea altei
  bucle” (candidatele, a), „ar tăia puntea unei urechi” (b), „prea aproape de marginea foii” (c).
- **Conturul curățat** (§2). Colțurile se socotesc pe conturul elementului curățat ca la intrarea în offset: un arc pe care
  curățarea îl scoate (sub 1e-6 mm) face colțul ascuțit, la fel cum îl vede traseul.
- **Arcele sub raza frezei** (§2, limitele). Un colț al elementului concav pentru K, rotunjit cu o rază sub R, nu primește
  degajare: freza lasă acolo raza ei. Exportul o spune, câte un avertisment pe arc: „<idLume>: colțul rotunjit cu raza r mm
  (sub raza frezei, R mm) rămâne cu raza frezei; degajarea pe arce vine cu importul SVG”.
- **Cu urechi** (§4). Drumul e la Z-ul profilului în Q, pe palier sau pe flanc. Sub acel Z, colțul rămâne în ciotul urechii
  și pleacă odată cu ea. Deci, la §8, „colțul V tăiat la adâncime” înseamnă tăiat până la Z-ul drumului: −d_k, sau Z-ul
  profilului în Q.
- **Timpul.** Distanțele de la §5 a se socotesc exact doar unde cutiile nu le despart deja (cutia e o margine de jos):
  1600 de găuri cu dog-bone, 1,3 s în loc de 13 s. Un index spațial vine cu foile mari (etapa 12).

**Precizarea din 24.12.2026** (felia 10.9↑g-7, recenzia lui 10.9↑g-4; pre-existent, ca la ADR 0030 §3 c). Pragul a era
D + 1, cu D freza degajării, deci „măcar 1 mm de material” ținea doar cu freze egale: o degajare Ø3 lângă o buclă Ø12
își intra crestătura în fanta ei. Acum, față de traseul altei bucle și față de drumul candidat al unei degajări a altei
bucle, pragul e (D + D_celeilalte) / 2 + 1. Între degajările aceleiași bucle (condiția e, ADR 0134 §3) freza e aceeași,
deci pragul rămâne D + 1. Cu freze egale, (D + D) / 2 e chiar D, deci programele de azi rămân octet cu octet.

Felia 10.9↑g-7 (recenzia lui g-6, pe siguranța mașinii): cazul în care regula veche tăia peretele piesei. O gaură Ø3 cu
dog-bone, la 0,3 mm de marginea unei piese tăiate pe exterior cu Ø12: discul degajării ajungea la 0,139 mm dincolo de
margine, iar crestătura străpungea peretele (condiția d vede doar pereții aceluiași element). Cu pragul nou, degajarea
stă la cel puțin 1 mm de fanta piesei (o tăietură pe profil, a cărei fantă e bucla ± D / 2), deci de marginea ei:
peretele trebuie să aibă măcar 1,439 mm, oricare ar fi freza piesei. Oracolul degajărilor (`judecaFoaia`) judecă acum
fiecare tăietură cu raza frezei ei (colțurile, drumul, pragul față de bucle și de candidații altor bucle), din
`TaieturaDoc.diametre`. Măsurarea degajărilor din program (după judecată) rămâne cu raza dată porții.

**Precizarea din 26.12.2026** (felia 10.9↑g-8, recenziile duble ale lui g-7; regresia adusă de g-7, cauza mai veche).
Pragul (D + D_celeilalte) / 2 + 1 presupune că fanta celeilalte tăieturi e bucla primei ei treceri ± D_celeilalte / 2.
Asta ține pentru profile, nu pentru tăieturile care nu sunt profile: frezele de rest ale unui buzunar intră în colțuri
dincolo de bucla frezei principale, un V-carve sau o teșire taie la față până în colțul desenului, găurirea n-are buclă
deloc (bucla unei ciocăniri e degenerată), textura cu „Centrul pe desen” iese peste contur, iar banda pernei ridicate stă
în afara lui. Vechiul prag D + 1 acoperea o parte întâmplător, prin rezerva (D − D_celeilalte) / 2; g-7 a scos-o (lângă un
buzunar Ø6 cu rest Ø1,5, la 0,05 mm de colțul unei găuri Ø12, rămâneau 0,38 mm, față de 2,87 înainte). Pericolele erau și
mai vechi: cu freze principale egale (buzunarul Ø12 cu rest Ø1) tot 0,28 mm; lângă o găurire, crestătura intra în gaură.

Alegerea: față de o tăietură care nu e profil (buzunarul, cu frezele lui de rest și fundul plat, găurirea, V-carve-ul,
teșirea, textura, perna), degajarea se judecă față de ce taie ea de fapt: conturul ei desenat, plus cât iese peste el
(`peste`: marginea benzii la perna ridicată, ADR 0306 §4; raza tăieturii la adâncimea plină la textura „Centrul pe desen”,
ADR 0307 §3; altfel 0, completat de felia g-9, mai jos), cu pragul R + peste + 1, deci tot 1 mm de material până la golul ei. Bucla ei nu mai contează
(stă înăuntrul conturului). Față de profile, pragul rămâne (D + D_celeilalte) / 2 + 1. Am respins varianta minimă
(`max(D + 1, pragul g-7)` față de neprofile): ar fi reparat regresia, nu și pericolele vechi. Corpusul CAM și plăcile ies
octet cu octet ca pe `main`: niciun document al lor nu are o degajare lângă o tăietură neprofil.

Oracolul: regiunea (`regiuneDinDocument`) poartă tăieturile neprofil ale foii 0 (`neprofile`: conturul exact, din document,
și `peste`, socotit din geometria frezei), iar `judecaFoaia` le judecă la a, cu același prag. Ce rămâne neacoperit, scris
ca atare: intrările și ieșirile unei bucle vecine (semicercurile ies dincolo de buclă ± D / 2) nu intră în pragul a; la
bucățile fără traseu exact (căile cu cubice), `bucleleFoii` ia buclele din textul programului, deci, judecat pe bucăți, un
program cu două freze nu vede vecinele tăiate cu cealaltă freză; poarta are un singur `diametruScula` (ADR 0030, precizarea
feliei 10.9↑g-8).

**Completarea din 26.12.2026** (felia 10.9↑g-9, recenziile duble ale lui g-8). „Conturul desenat, altfel 0” lăsa afară trei
feluri care taie dincolo de el:
- **Incrustația cu pereți drepți** (ADR 0171, ADR 0175 §3): locașul nu e desenul, ci desenul închis cu ρ = max(0, r_dop − c)
  (umple colțurile intrânde și golurile înguste) și, cu umărul spre exterior, lărgit întâi cu lățimea umărului. Cu un umăr de
  2–3 mm, treapta intra peste crestătura unei degajări acceptate (până la 1,9 mm); fără umăr, într-un colț intrând cu dopul Ø8,
  rămâneau 0,18 mm. Acum degajarea se măsoară față de contururile locașului (`figuraDreapta`, nivelul de sus: îl cuprinde și pe
  cel de jos), cu `peste` = 0; dacă figura e refuzată (programul cade oricum), față de desen, cu marginea ρ + umărul.
- **Finisarea și degroșarea reliefului sau ale modelului** (ADR 0312, 0313): `lume.ts` le sare din tăieturi, deci nu erau
  vecine deloc. Acum sunt, cu grila CAM-ului fiecărui relief (corectat de felia g-10, mai jos).
- **Găurirea:** freza poate fi cu până la 0,02 mm mai mare decât cercul (`TOLERANTA_GAURA`), iar burghiul băncii cade la cel
  mult 0,01 de centru (`EPS_LOC`), deci `peste` = 0,01 + 0,01.

Oracolul nu poate recalcula locașul fără offseturile aplicației, deci îl judecă între marginile lui pe hârtie (felia g-10, mai
jos). Relieful nu e în oracol: regiunea lui citește doar tăieturile pe contur. Pe o cale cu cubice, banda judecății neprofil
crește cu 0,001 (aplicația măsoară pe biarce), iar un contur pe care oracolul nu-l poate citi cade, nu scoate vecina pe tăcute.
Rămâne neacoperit, ca înainte: oracolul judecă după un tabel fel → margini, scris din aceleași ADR-uri, deci un fel nou uitat și
de aplicație, și de tabel, nu-l prinde; judecata față de mutările programului exportat (cu raza frezei după `schimba-scula`)
l-ar prinde singură și e felia ei.

**Completarea din 26.12.2026, a doua** (felia 10.9↑g-10, recenziile stivei g-7…g-9).
- **Relieful și modelul, pe grila CAM-ului.** Vecina e grila pe care o taie finisarea: nx · celulă × ny · celulă, prin
  matricea elementului; la model, grila ⌈mărime / celulă⌉ (`grilaModel`), nu mărimea din document (la semisfera R15 cu celula
  4, grila are 32, mărimea 30: programul tăia 2 mm peste dreptunghiul de până acum, cu degajarea primită). Cu „perete”,
  `peste` = 0. Cu „trece”, centrele liniilor stau în cutia grilei lărgită cu R pe fiecare axă (`reliefFinisare.ts`, `linii`),
  deci la un colț, pe diagonală, la R√2 de el: tăietura ajunge la R(1 + √2), nu la 2R, cât spunea g-9 (bila Ø6 suprapunea
  crestătura cu 0,19 mm, plata Ø12 a degroșării cu 1,36). Acum vecina e grila lărgită cu R, cu colțuri drepte, iar `peste` =
  R: exact cutia centrelor, plus raza. Peretele CAM-ului la mărimea modelului, sau `chenarElement` aliniat cu grila, ar mișca
  mașina altfel: felia lor, dacă e nevoie.
- **Intrările unui profil vecin.** Sferturile de cerc ale intrării și ieșirii (ADR 0030 §2) au raza ρ și pornesc de pe buclă,
  spre deșeu, iar locul lor se alege abia la program. Până la g-7, pragul D + 1 le acoperea cât ρ√2 ≤ (D − D_vecinei) / 2;
  g-7 l-a coborât la (D + D_vecinei) / 2 + 1 și a pierdut acoperirea (gaura Ø12 lângă un pătrat tăiat cu Ø3, intrările la raza
  3: ieșirea suprapunea crestătura cu 0,22 mm pe toată adâncimea). G-10 a pus max(P, min(P + ρ, D + 1)), cu P = (D +
  D_vecinei) / 2 + 1; recenziile lui (felia g-11) au arătat două greșeli. Capătul sfertului e la ρ√2 de punctul de pornire, nu
  la ρ: pornit din începutul colțului rotunjit al unei bucle exterioare, ajunge la √((R_v + ρ)² + ρ²) − R_v de buclă (Ø3, ρ = 3:
  3,91 mm), iar marginea, oriunde pe buclă, e ρ√2. Și plafonul D + 1: cu freza vecinei mai subțire tăia ρ√2 (Ø12 lângă Ø1, ρ
  = 5: 7,5 + 7,07 = 14,57, tăiat la 13, deci intrarea la −0,91 mm în crestătură), iar cu freza vecinei mai groasă, min(P + ρ,
  D + 1) < P, deci ρ dispărea cu totul (gaura Ø3 lângă Ø12, ρ = 3: −2,14 mm). **Pragul față de bucla unui profil cu intrări
  e acum P + ρ√2, cu ρ raza cerută (cea mai mare încercată), oricare ar fi frezele, afară de freze egale, unde rămâne D + 1,
  ca pe `main`** (felia g-11; excepția a plecat în g-12, mai jos). Plafonul avea un singur motiv: cu ρ adăugat, 6 programe din corpusul 2.6 (din 110), toate cu o singură freză,
  ar fi omis colțuri pe care `main` le taie; pe o foaie cu o singură freză, frezele sunt egale, deci excepția îl păstrează
  exact acolo, iar intrările cu freze egale rămâneau o limită (reparată în g-12). **Proba e măsura programului exportat**
  (`test/oracles/degajariMasura.ts`, fără importuri din `src/`, în `cam.degajari.masura.test.ts`): o degajare păstrată lasă
  ≥ 1 mm între zona măturată de drumul ei (centrele frezei din programul cu `colturi` care lipsesc din cel fără, sub fața de
  sus) și orice mișcare de tăiere a vecinei, pe scanarea recenzentului (c pe o grilă, gaura Ø12 / Ø3 / Ø6, vecina Ø1 / Ø3 /
  Ø12, ρ 3–5, colțul vecinei rotit cu 0° și ±20°): pe g-10 cade (169 de cazuri din 1 569 pe grila deasă), pe g-11 trece.
  Oracolul condițiilor ia ρ din document și aceeași formulă, doar ca a doua judecată.
- **Intrările unei vecine cu aceeași freză (felia 10.9↑g-12, decizia owner-ului din 26.12.2026: „Da, felie separată”).**
  Excepția de mai sus pleacă: pragul față de bucla unui profil cu intrări e P + ρ√2 și cu freze egale, deci (D + D) / 2 + 1 +
  ρ√2. De ce: cu excepția, intrarea vecinei putea tăia până la ρ√2 în fanta degajării (măsurat pe program, gaura Ø12 lângă un
  pătrat tăiat tot cu Ø12, ρ = 5, colțul rotit cu −20°, c = 49,5: −4,65 mm), deci o degajare păstrată nu mai ținea promisiunea
  „măcar 1 mm de material”. Pragul rămâne cel de la freze diferite, fără altă formulă: scanarea măsurii cu perechile Ø12 / Ø12,
  Ø6 / Ø6 și Ø3 / Ø3 (ρ 3–5, colțul rotit cu 0° și ±20°, c din 0,5 în 0,5; proba a plecat în g-13) cădea pe g-11 și
  trecea pe g-12 (scanarea a fost refăcută în g-13, mai jos). Felia g-12 omitea însă colțuri și unde intrările vecinei nu pot
  ajunge: în corpusul 2.6, 5 programe cu o singură freză (C04, C54, C104, C107, C108), toate cu degajarea de partea păstrată
  a buclei vecine; felia g-13 le-a pus înapoi.
- **Doar de partea deșeului buclei vecine (felia 10.9↑g-13, recenziile duble ale lui g-12).** ρ√2 se adaugă doar când
  drumul degajării (Q sau E) stă de partea deșeului buclei vecine. De ce: intrările stau mereu de partea deșeului (discul
  intrării iese din regiunea păstrată, condiția de la program), deci de partea cealaltă orice segment de la drum la un
  punct al intrării taie bucla, iar distanța e cel puțin pragul fără ρ, (D + D_vecinei) / 2 + 1. Partea deșeului e cea fără
  elementul vecinei: în aplicație, par-impar pe buclă, comparat cu un vârf al conturului vecinei (înăuntru la o gaură, afară
  la o piesă, înăuntru la buzunarul închis al unei piese în C); pe o buclă deschisă sau pe o tăietură fără parte (pe linie),
  ρ√2 rămâne mereu. Oracolul condițiilor o judecă altfel, din definiție: un punct e de partea deșeului când e în deșeul
  elementului vecinei și mai departe de conturul lui decât raza frezei ei. **Ce se schimbă față de g-12:** corpusul 2.6
  iese din nou întreg ca pe g-11 (110 / 110, cu amprentele de pe `46abd2a` și `417570d`), iar o piesă ca placa 2 (Ø6,
  intrări R3, o gaură cu dog-bone la 3,5–6 mm de margine; cu ρ = 8, până la 13 mm) își păstrează degajările de jos, cu
  2,6–5 mm de material măsurat (5 e plafonul măsurii; pe hârtie, până la 5,1; `cam.degajari.g13.test.ts`, roșie pe g-12, cu
  piesa pe alt T în programul întreg). Fraza din g-12 („colțurile omise lăsau 1,19–5
  mm, fiindcă intrările căzuseră în altă parte a buclei”) era inexactă: motivul era partea, nu locul intrărilor. **Proba**
  e tot măsura programului, acum adaptivă (`cam.degajari.masura.scan.<n>.test.ts`): pe fiecare combinație (perechi diferite
  și egale, ρ 3–8, vecina rotită cu 0° și ±20°), pragul aplicației se caută prin înjumătățire, iar materialul se măsoară
  imediat deasupra lui (de la 0,005 mm la 3,2 mm); cu vecina dreaptă, pragul se compară și cu cel de pe hârtie, la 0,003 mm.
  Materialul măsurat se cere ≥ 1 mm fără toleranță: eșantioanele doar măresc distanța (până la g-12, proba scădea toleranța,
  deci un material adevărat în [0,98; 1) trecea).
- **Regula părții, fixată și unde deșeul vecinei nu e afară (felia 10.9↑g-14, recenziile duble ale lui g-13).** Probele lui
  g-13 o fixau doar pe bucla exterioară a unei piese convexe: o parte luată după latură (`exterior` = deșeul afară), un punct
  de referință de pe buclă ori din mijlocul cutiei sau un prag coborât de partea păstrată treceau de ele (măsurat de recenzii:
  −1,47 / −1,5 / −3,5 mm pe G-code). Acum pragul aplicației se caută prin înjumătățire și se compară cu cel de pe hârtie, la
  0,003 mm, pe: o gaură în gaura vecinei cu intrări (deșeul ei e înăuntru: cu ρ√2), buzunarul închis al unei piese în C
  (deșeul e în buzunar: cu ρ√2) și o gaură lângă latura unei piese, cu foaia rotită și oglindită (de partea păstrată: exact
  (D_A + D_V) / 2 + 1, fără ρ√2); deasupra pragului, materialul măsurat pe program e ≥ 1 mm, iar la gaura în gaură și pe
  partea păstrată și oracolul condițiilor dă același verdict (`cam.degajari.g14.deseu.test.ts`,
  `cam.degajari.g14.pastrata.test.ts`). **Viteza:** partea elementului se socotește o dată pe buclă, iar filtrul pe cutii
  se judecă întâi cu pragul cel mai mare (cu ρ√2), deci `inRegiune` rulează doar pe buclele apropiate (256 de găuri cu
  dog-bone lângă 256 de vecine de 256 de vârfuri: 9,4 s pe g-13, 1,2 s acum); programul, octet cu octet.
- **Bucla de afară a unei vecine cu două bucle (felia 10.9↑g-15, recenziile duble ale lui g-14).** La un C tăiat pe exterior,
  cu gura mai îngustă decât freza, bucla din buzunar iese bucla 0, iar cu ρ√2 ≥ 2R_V + peretele cutia ei intră sub pragul
  cel mai mare și partea ei se socotește întâi. O regulă care ar lua pentru bucla de afară partea ori cutia altei bucle trecea
  de probele lui g-14 (măsurat de recenzii: până la −4,3 mm pe G-code). Acum degajarea stă și în afara C-ului, lângă bucla de
  afară (un C subțire Ø3 cu ρ 5 și unul lat Ø6 cu ρ 8 și 10): pragul aplicației e p + ρ√2 de pe hârtie, la 0,003 mm, e omisă
  sub el și are ≥ 1 mm măsurat peste; la fel cu A în buzunar (`cam.degajari.g15.afara.test.ts`); programul nu se schimbă.
- **Față de `main`, schimbarea nu e doar de omiteri.** Unde vecina are freza mai subțire, pragul (D + D_vecinei) / 2 + 1 e
  mai mic decât D + 1 de pe `main`, deci lanțul g-7…g-13 păstrează degajări pe care `main` le omite (toate cu ≥ 1,004 mm de
  material măsurat de recenzii); unde vecina are intrări de partea degajării, le omite.
- **Marginile oracolului pentru incrustația dreaptă, exact.** Aplicația măsoară față de locaș (închiderea), care cuprinde
  tăietura. Locașul nivelului de sus e închiderea cu ρ a desenului lărgit cu s, deci cuprinde desenul lărgit cu s și stă în
  desenul lărgit cu ρ + s: acestea sunt marginile oracolului. Fraza din g-9 („cel puțin desenul lărgit cu max(0, s − R)”) privea
  tăietura și nu ținea la colțurile convexe cu s < R.
- **Viteza:** figura unei incrustații drepte se socotește o dată pe grup, pentru degajări și pentru program, iar vecinele se
  socotesc doar pe o foaie cu degajări.

Limite scrise, dinainte, la fel pe `main`:
- o degajare aflată **în interiorul** conturului unei vecine neprofil sau al grilei unui relief nu e judecată: pragul e față
  de contur; la relief, pernă și textură, interiorul nu e golit tot, deci n-ar fi un gol în care să cadă crestătura;
- ieșirea unei vecine poate intra în desenul altei tăieturi (condiția c citește doar buclele cu urechi);
- față de o vecină neprofil (buzunarul, felia 10.9↑g-8), pragul se măsoară până la conturul desenat, nu până la arcul
  tăiat de freză: la un colț convex al buzunarului (de pildă un pătrat golit fără rest, Ø6 peste tot, colțul în (c; c), c în
  [~39,83; 40,71)), `main` taie degajarea cu 1,10–2,09 mm de material, iar lanțul g-8…g-13 o omite (aceasta nu e „la fel
  pe `main`”: diferă în sensul prudent, nu periculos);
- umărul spre exterior al unei incrustații drepte poate trece peste tăietura principală a unei găuri, fără refuz.

Limite scrise în felia 10.9↑g-14:
- **ε:** intrarea unei vecine e verificată la R − `EPS_REGIUNE` (ADR 0030 §3 a), deci poate trece peste propria buclă cu cel
  mult ε = 0,005 mm; de partea păstrată, unde pragul n-are ρ√2, garanția e 1 mm − ε (măsurat: 0,995, o gaură-cerc Ø6 de rază
  7,9951 cu intrări ρ = 5), sub orice toleranță de prelucrare. O marjă de 0,01 ar închide-o, dar ar schimba programul C73 al
  corpusului 2.6 și colțurile g01 / g01b, deci n-am pus-o; proba o fixează (≥ 0,995, și < 1, ca să nu se schimbe pe tăcute);
- **oracolul pe o cale:** oracolul condițiilor n-are traseul exact al unei căi, deci ia bucla din program, iar poarta citește
  doar prima buclă închisă a unei căi (limita din 2.7b); la buzunarul închis al unei piese în C, proba e pragul de pe hârtie
  și măsura, nu verdictul oracolului;
- **măsura citește doar dialectul GRBL:** pe Mach3 / Mach4, `T{n}` și `M6` stau pe linii separate și nu sunt recunoscute;
  `G90.1`, `G92` și `G28` nu sunt refuzate. Proba rulează azi doar pe GRBL.

## Ce am respins

- **Cercul separat al ediției întâi**, cu centrul la r dincolo de V: lasă o așchie pe bisectoare și cere o tăietură în plus.
- **Degajarea ca formă în desen** (colțul înlocuit cu un arc): schimbă desenul, iar până la editorul de vectori (etapa 6)
  n-are unde să trăiască. Ca operație, desenul rămâne exact.
- **Vârfuri în buclă** (drumul ca două segmente lipite în contur): schimbă lungimea buclei. Atunci se mută urechile și
  rampa, iar mijloacele „segmentelor” noi ar deveni candidați de intrare.

**Se redeschide dacă:** placa 2 arată că cepul nu intră, atelierele cer un joc sau o altă formă de degajare, sau importul
SVG aduce colțuri cu arce.
