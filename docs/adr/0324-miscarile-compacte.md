# ADR 0324: Mișcările finisării, ținute compact, și plafonul programului

**Starea:** acceptat pe 29.11.2026 de owner (mai jos); propus pe 29.11.2026, la cererea owner-ului („scrie ADR-ul pentru întrebarea 6, mișcările compacte”); **acceptat în
aceeași zi, cu „1a, 2a, 3a, pornește refuzul devreme”**: plafonul în două trepte, blocul de tăieri în IR, nu încă mai puține
puncte. Linia reliefului, felia **18.1↑h-9** (măsurătorile și ADR-ul, fără cod de produs), apoi 18.1↑h-10 (refuzul). Răspunde la
întrebarea 6 din ADR 0323. La implementare, refuzul s-a dovedit posibil doar după cote, nu înaintea lor: vezi „Corectura”.

**Continuă:** ADR 0323, întrebarea 6 („mișcările reliefului ținute în tablouri, până la post, cu un ADR al IR-ului”); ADR 0008
(un singur IR, în coordonatele documentului; postul aplică montajul); ADR 0023 (plafoanele stau pe artefact, pentru toate ușile;
bugetul de linii se socotește înaintea generării); ADR 0109 §3 (programul împachetat între workerul CAM și firul principal);
ADR 0047 (mutările simulării); ADR 0046 (estimarea pe G-code-ul exportat).

## Ce s-a aflat înaintea memoriei: postul nu scrie peste 2 milioane de linii

`PLAFON_LINII` (`src/post/post.ts`, T23: „se reglează cu capacitatea senderului, în etapa 3”) e 2 000 000, iar postul refuză un
program care trece de el. Plafonul punctelor finisării (`PUNCTE_FINISARE_MAXIM`, 20 000 000) e de 10 ori mai mare. Între cele
două, lucrarea calculează cotele (zeci de secunde la 4000², chiar și pe workere), ține mișcările (GB), apoi exportul cade la post.
Programul nu iese.

O finisare are câte un punct la fiecare celulă de calcul de-a lungul liniei, adică 0,05 mm la o celulă a reliefului de 0,1 mm
(`diviziune`, ADR 0310 §4). Cu o singură trecere pe Z, programul are deci aria / (pasul lateral · 0,05) puncte. Socotit așa:

| Relieful (celula 0,1 mm) | puncte pe linie | pasul lateral cel mai mic sub 2 M de linii | creasta pe plan, bila Ø3 |
|---|---:|---:|---:|
| 1000² (100 mm) | 2 000 | 0,2 mm | 0,003 mm |
| 2000² (200 mm) | 4 000 | 0,5 mm | 0,021 mm |
| 4000² (400 mm) | 8 000 | 1,7 mm | 0,264 mm |

Cu pasul lateral 0,3 (condiția din ADR 0310), sub plafon încap cel mult ~30 000 mm² de relief, adică ~170 × 170 mm. **Condiția
din ADR 0310 (4000², pasul 0,3) e refuzată de post, oricâtă memorie ar avea fila:** ar avea ~10,7 M de linii. Măsurătoarea din
18.1↑h-8 (2000², pasul 0,5, 1,58 M de mișcări, 44 MB de G-code) a stat sub plafon.

## Măsurătorile: cât costă o mișcare, în fiecare formă și la fiecare consumator

Un program de finisare sintetic, pe drumul aplicației: 1 900 001 mișcări, linii de 8 000 de puncte la 0,05 mm (ca la 4000²),
X, Y și Z pe fiecare punct, avansul de tăiere sau de plonjare. Măsurat în Node 26, în containerul liniei, cu un script în afara
repo-ului. „Ținut” e memoria rămasă după pas; „vârful” e memoria trecătoare din mijlocul lui. Coloanele de la 10,6 M (4000², pasul
0,3) și 20 M (plafonul punctelor) sunt socotite din costul pe mișcare.

| Forma sau consumatorul | pe mișcare | la 10,6 M | la 20 M | timpul la 1,9 M |
|---|---:|---:|---:|---:|
| mișcările ca obiecte IR (azi, în workerul CAM), ținut | 137 B | 1,45 GB | 2,7 GB | 0,5 s |
| programul împachetat (ADR 0109 §3), ținut | 34 B | 0,36 GB | 0,68 GB | 0,5 s |
| despachetat din nou pe firul principal (traseul, animația), în plus | 176 B | 1,9 GB | 3,5 GB | 0,7 s |
| postul: lista liniilor, vârful | 153 B | 1,6 GB | 3,1 GB | 4,8 s |
| postul: textul G-code-ului, ținut | 28 B | 0,30 GB | 0,56 GB | |
| amprenta SHA-256 (octeții textului), vârful | 86 B | 0,91 GB | 1,7 GB | 0,2 s |
| simularea: pregătirea mutărilor, vârful | 402 B | 4,3 GB | 8,0 GB | 0,6 s |
| simularea: mutările, ținut | 80 B | 0,85 GB | 1,6 GB | |
| estimarea pe mișcare (animația), vârful | 167 B | 1,8 GB | 3,3 GB | 13,7 s |
| blocul propus mai jos (X, Y, Z și avansul pe `Float64`), socotit | 32 B | 0,34 GB | 0,64 GB | |

- **Simultan, la export,** workerul CAM ține obiectele, lista liniilor, textul și octeții amprentei: ~350 B pe mișcare, deci
  ~3,7 GB la 10,6 M. Pe firul principal, traseul mai adaugă 176 B pe mișcare (obiectele refăcute din pachet).
- **Sub plafonul programului de azi (2 M),** costul e mic: obiectele, ~0,27 GB; exportul, ~0,7 GB în vârf; traseul, ~0,35 GB
  pe firul principal. Cât postul nu scrie mai mult de 2 M de linii, mișcările ca obiecte nu sunt problema.
- **Timpul nu ține de memorie.** Postul ia ~2,5 µs pe linie, deci ~27 s la 10,6 M. Estimarea pe mișcare ia ~7,2 µs pe linie,
  deci ~77 s la 10,6 M: parcurge textul, iar planificatorul GRBL e secvențial. Ce iese pe mai multe nuclee (cotele) e făcut în
  18.1↑h-8.
- **Senderul** (`src/machine/program.ts`) desparte textul în linii și face un obiect pe linie, la fel ca postul (nemăsurat aici).

## Ce mai limitează un program mare, dincolo de memorie

1. **Un singur șir de text** are în V8 (Chrome, Edge, Node) cel mult 536 870 888 de caractere. La 28 de octeți pe mișcare, un
   G-code ținut ca un singur șir încape până la ~19 M de mișcări, iar lipirea liniilor cere încă o dată pe atât. Peste ~19 M,
   textul trebuie ținut pe bucăți.
2. **Legătura serială** (socotit, doar legătura): la 115 200 baud trec ~11 520 de octeți pe secundă, deci ~397 de linii de
   29 de octeți pe secundă. Segmentele finisării au ~0,05 mm, deci la avansul de 1 000 mm/min mașina cere ~333 de linii pe secundă
   (84 % din legătură). Peste ~1 190 mm/min, legătura nu mai ține pasul, iar mașina ar aștepta după linii. Un program de
   10,6 M de linii la 1 000 mm/min ține ~8,8 ore de tăiere. Pentru senderul nostru (etapa 3), asta înseamnă proba pe emulator la
   mărimea nouă, plus ritmul liniilor pe secundă, nu doar memoria.
3. **Mai puține puncte pe linie** ar micșora totul (memoria, textul, senderul), dar schimbă programul, deci mișcă mașina.
   Măsurat pe 1000², pasul 0,5, cu o simplificare doar în sus pe liniile drepte: coarda nu coboară sub niciun vârf scos (deci nu
   apare nicio scobitură nouă: aceleași XY, doar Z mai sus) și nu urcă peste el cu mai mult de toleranță. Câștigul e mic:

   | Relieful | toleranța 0,001 | 0,0025 | 0,005 | 0,01 mm |
   |---|---:|---:|---:|---:|
   | neted (sinusurile din ADR 0323) | 1,9 × | 2,0 × | 2,1 × | 2,1 × |
   | cu zgomot de ±0,05 mm (ca o fotografie) | 1,1 × | 1,3 × | 1,6 × | 1,9 × |

   Pe o linie, câmpul conservativ are coturi la fiecare celulă de calcul. Doar punctele de sub coardă se pot scoate, adică cam
   jumătate. O altă cale ar fi punctele pe celula reliefului (0,1 mm), nu pe cea de calcul: de 2 ori mai puține, tot fără
   scobituri, fiindcă fiecare segment își socotește cota pe toată lungimea lui, dar cu ceva mai mult lemn rămas.

## Variantele

### Plafonul programului și ordinea

- **a) În două trepte (recomandat):**
  - **Întâi refuzul devreme** față de plafonul de azi (T23 cere bugetul de linii înaintea generării), ca la 5a din ADR 0323.
    Liniile, punctele de pe trecere și marginea de jos a trecerilor se știu înaintea cotelor, deci o finisare care ar trece de
    2 M de linii e refuzată în câteva secunde, nu după cote. Motivul spune pasul lateral cel mai mic care încape. Plafonul
    punctelor finisării se aliniază la cel al programului. Programele care ies, octet cu octet.
  - **Apoi lanțul compact** (mai jos) și proba senderului pe emulator la 10 M și 20 M de linii: memoria, timpul, nicio linie
    pierdută, ritmul pe secundă.
  - **Plafonul programului urcă abia după probă,** cu cifrele, la cuvântul tău, într-un ADR nou (T23 se completează, nu se
    ocolește).
- b) Doar refuzul devreme. Plafonul de 2 M rămâne, deci un relief mare se finisează doar cu un pas lateral mare (tabelul de
  sus).
- c) Plafonul urcat acum, fără lanțul compact. Workerul CAM ar trece de 3,7 GB la 10,6 M, iar fila ar cădea.

### Forma mișcărilor, pentru lanțul compact

- **a) Un bloc de tăieri în IR (recomandat):** un fel nou de mișcare, `{ tip: 'taieri', puncte: Float64Array, avansuri:
  Float64Array }`. Înseamnă exact șirul de n mișcări `taiere` cu `la: { X, Y, Z }` și avansul fiecăreia (`puncte` are 3n
  numere, `avansuri` are n). Îl scriu doar finisarea și degroșarea reliefului, câte unul pe linie (după coborâre). Legăturile,
  coborârile, ridicările și restul strategiilor rămân obiecte, fiindcă sunt puține. 32 B pe mișcare, de ~4 ori mai puțin decât
  obiectele. ADR 0008 rămâne neschimbat: tot un singur IR, în coordonatele documentului.
- b) Tot IR-ul pe coloane (programul împachetat devine IR-ul): uniform (~34 B pe mișcare), dar fiecare strategie CAM, fiecare
  consumator și sute de probe care construiesc programe din obiecte s-ar rescrie.
- c) Mișcările rămân obiecte (azi). Merge doar cu plafonul de 2 M.

### Mai puține puncte pe linie

- **a) Nu acum (recomandat):** câștigul măsurat e de 1,1–2,1 ori, schimbă programul (proba pe mașină, placa 18 refăcută) și nu
  scutește lanțul compact. Se reia după placa 18, cu suprafața măsurată.
- b) Simplificarea doar în sus, la toleranța proiectului (0,001 mm, T2), cu oracolul 3D.
- c) Punctele pe celula reliefului, nu pe cea de calcul: de 2 ori mai puține la celula de 0,1 mm.

## Lanțul compact (dacă a și a), pe felii

Fiecare felie are proba întâi. Programul scris e același, octet cu octet: aurul plăcilor, al atelierelor și corpusul CAM, pe
toate posturile.

1. **18.1↑h-10, refuzul devreme** față de plafonul programului (făcut după cote, înaintea mișcărilor: vezi „Corectura”). Plafonul trece în `src/ir` (e al artefactului,
   T23), iar postul îl reexportă: `cam` nu importă `post`.
2. **18.1↑h-11, blocul în IR,** fără ca vreo strategie să-l scrie încă. Pentru orice program P, fiecare consumator dă pe P
   exact ce dă pe P cu blocurile desfăcute în obiecte (`desfa`): postul (textul, liniile mișcărilor), simularea (mutările, bit cu
   bit), estimarea, verificarea tăișului, traseul, animația, împachetarea (blocul pleacă prin tablourile lui transferate, nu
   recodat). Indicele unei mișcări rămâne cel din programul desfăcut: refuzurile, liniile mișcărilor și timpii animației.
3. **18.1↑h-12, relieful scrie blocuri.** Programul desfăcut e cel de azi, la `Object.is` pe fiecare număr.
4. **18.1↑h-13, consumatorii fără copii mari:**
   - postul scrie pe bucăți și codează octeții o singură dată, în worker;
   - amprenta se face pe octeți, cu WebCrypto, fără încă o copie;
   - octeții pleacă transferați spre firul principal și se descarcă prin `Blob`;
   - un singur șir de text se face doar la cerere (probele, programele mici);
   - simularea alocă mutările o singură dată, după ce le numără (80 B ținuți, fără vârful de 402 B);
   - estimarea parcurge octeții fără să-i despartă în linii, cu timpii într-un `Float64Array`;
   - pe firul principal, traseul și animația citesc blocurile, fără obiecte.
5. **18.1↑h-16 (până la 12.12, h-14), senderul pe octeți** (făcut pe 12.12, mai jos): `program.ts` fără un obiect pe linie. Plus proba pe emulatorul GRBL (fixtura din 3.5a) la
   10 M și 20 M de linii. Senderul e al liniei lui (etapa 3). Felia se cere prin sesiunea principală, sau o face linia reliefului,
   ca refactor octet cu octet, dacă sesiunea principală așa hotărăște.

După 5, cu cifrele măsurate în browser și pe calculatorul tău, plafonul programului (și al punctelor) poate urca, la cuvântul
tău, într-un ADR nou.

## Se redeschide dacă

- proba senderului pe emulator pierde linii sau nu ține ritmul la mărimea nouă: plafonul rămâne la ce a trecut proba;
- un consumator nou al programului (o strategie, o vedere) nu poate citi blocul fără să-l desfacă: atunci varianta b a formei
  (IR-ul pe coloane);
- placa 18 arată că punctele dese nu se văd în lemn: atunci simplificarea (b sau c de la „mai puține puncte”) vine înaintea
  lanțului compact.

## Corectura de la implementare (felia 18.1↑h-10)

La 1a, ADR-ul spunea că liniile programului se știu înaintea cotelor, deci refuzul ar veni „în câteva secunde, nu după cote”, iar
plafonul punctelor s-ar alinia la cel al programului. **Nu se poate, fără refuzuri false.** O trecere scrie doar bucățile de sub
nivelul trecerii dinainte, iar punctele de mijloc ale unui palier drept (aceeași cotă pe aceeași dreaptă) se sar. Un relief plat de
204 800 de puncte (80 mm, celula 0,5) are ~7 700 de linii, nu 204 800: bila urcă doar lângă pereți. Cotele decid deci câte linii
are programul. Refuzul vine cel mai devreme **după cote, înaintea oricărei mișcări**, cu numărul socotit exact, cu regulile
scrierii. Plafonul punctelor (20 M) rămâne o pază a memoriei înaintea cotelor, nu plafonul programului.

Ce se câștigă totuși: fără mișcări ținute (137 B fiecare), fără post (2,5 µs pe linie) și fără refuzul lui după toate acestea. Ce
nu se câștigă: timpul cotelor, care rămâne al bazinului (18.1↑h-8).

## Implementarea 1a, prima treaptă (felia 18.1↑h-10)

- **Plafonul în IR:** `PLAFON_LINII` (`src/ir/ir.ts`, T23), reexportat de post. `cam` nu importă `post`.
- **Numărătoarea:** scrierea mișcărilor reliefului (`miscariTreceri`, `src/cam/reliefFinisare.ts`) se face acum prin două
  parcurgeri comune, `pentruBucati` (bucățile de sub nivelul trecerii, cu vecinii lor) și `pentruPunctele` (punctele scrise, fără
  mijlocul palierelor). `liniiScrise` numără prin aceleași două, deci numărătoarea nu e o copie a regulilor.
- **Marginea de jos a liniilor:** punctele scrise ale bucăților, de după primul, pe liniile cu pasul peste `PAS_SCRIS` (0,0015 mm).
  Pe o astfel de linie, fiecare e o mișcare `taiere` pe aceeași dreaptă, la cel puțin pasul liniei de punctul scris dinainte.
  X sau Y se schimbă deci cu peste √2 · 0,001 mm, iar în orice contract (3 zecimale în mm, 5 în inch) cel puțin o coordonată
  rotunjită e alta: postul scrie o linie. Liniile mai dese nu se numără, iar verdictul lor rămâne al postului.
- **Refuzul:** peste plafon, după cote și înaintea mișcărilor, la finisare și la degroșare. Motivul spune marginea, plafonul și
  pasul lateral în jurul căruia ar încăpea: pasul de acum · liniile / plafon, la celule întregi (aliniat) sau la sutimi. E o
  estimare, fiindcă liniile scad cam cât crește pasul. Peste diametrul frezei, motivul spune pasul pe trecere (cu mai multe
  treceri) sau un relief mai mic.
- **Programele care ies, octet cu octet:** 49 de amprente (finisarea și degroșarea, trei reliefuri, patru feluri de linii, trei
  freze, două reliefuri rotite), aurul plăcii 18, probele finisării, ale degroșării, ale bazinului și ale posturilor (172 / 172).
- **Proba:** `test/unit/reliefFinisare.plafonLinii.test.ts`:
  - plafonul, același în IR și în post, și cel implicit;
  - zecimalele fiecărui contract;
  - pe șapte feluri de finisare (unghiuri, nealiniat, două reliefuri, trei treceri cu V-ul, toroidala), la plafonul cât liniile
    G1 programul iese neschimbat, iar la 70 % e refuzat, cu marginea între plafon și liniile G1;
  - relieful plat, cu multe puncte și puține linii, nerefuzat;
  - motivul, cu pasul și cu pasul pe trecere;
  - punctele mai dese de 0,0015 mm, nenumărate;
  - degroșarea.
- **Măsurat** (`scripts/masura-relief.ts 4000 0.3 6`: 4000², pasul 0,3, o trecere, un fir): refuzul vine după cote, în 84 s,
  cu marginea de 10 567 790 de linii și pasul „în jur de 1,6 mm” (estimarea; tabelul de sus, socotit exact, dă 1,7). Vârful
  memoriei e 1,49 GB; înainte, 10,6 M de mișcări în 3,1 GB (18.1↑h-4), apoi refuzul postului.
- **Otrăvurile:** `test/otravuri/18.1h10.py`, 13 / 13, martorul a scăpat.


## Implementarea 2a, felia 18.1↑h-11 (blocul în IR)

- **Blocul:** felul nou de mișcare `{ tip: 'taieri', puncte: Float64Array, avansuri: Float64Array }` (`src/ir/ir.ts`): exact șirul
  de n tăieri cu `la: { X, Y, Z }` și avansul fiecăreia; `puncte` are 3n numere. Niciun CAM nu-l scrie încă (relieful, în
  18.1↑h-12).
- **Citirea** (`src/ir/blocuri.ts`): `desfa` (programul desfăcut; fără blocuri, chiar programul dat, același obiect),
  `desfaMiscari`, `numarMiscari`. Un bloc stricat (alt număr de puncte decât 3 × avansurile) nu se desface pe tăcute.
- **Consumatorii desfac la intrare:** postul (`posteaza`, `posteazaPeScule`), ieșirea din foaie (cu amprenta mișcărilor
  desfăcute), tăișul (`refuzTais`), simularea (`pregatesteProgram`), coliziunea, timpii pe mișcare (`numarMiscari`), animația,
  traseul pe pânză și alegerea pe el. Indicele unei mișcări e deci cel din programul desfăcut. Fără blocuri, nimic nu se copiază:
  programele de azi trec neatinse. **Felia 18.1↑h-13 îi face să citească blocurile fără să le desfacă.**
- **Împachetarea** (ADR 0109 §3) poartă blocul prin tablourile lui: un fel nou la capătul listei (indicii felurilor de azi,
  aceiași), tablourile în `blocuri`, transferate o dată (blocuri care își împart un tablou îl transferă o singură dată: un
  transfer dublu e o eroare). Despachetat, blocul rămâne bloc.
- **Proba întâi** (`test/unit/ir.blocuri.test.ts`): blocurile le face proba, din sămânță (rulările de tăieri cu X, Y și Z,
  tăiate în bucăți de 1–40), nu codul aplicației. Pe corpusul CAM, pe relieful plăcilor 18 și 19 (mii de blocuri) și pe un
  program cu −0, fiecare consumator dă pe blocuri exact ce dă pe program: postul pe fiecare contract (și pe scule), ieșirea din
  foaie, tăișul, mutările simulării, coliziunea, rezumatul și timpii, cronologia animației, șirurile traseului (și în buget),
  elementul de sub cursor, împachetarea și clona cu transferul.
- **Otrăvurile:** `test/otravuri/18.1h11.py`, 18 / 18, martorul a scăpat. **Mărimea:** pornirea +0, totalul +1,0 kB.
- **Paza nucleului simulării** (`simulare.unghi.test.ts`: din IR, nucleul importă doar tipuri, ca nicio funcție de acolo să nu-i
  ocolească trigonometria) a căzut în CI pe desfacere: `src/sim/coliziune.ts` și `src/sim/program.ts` importă `desfa`. Paza o
  permite acum doar pe ea, cât `src/ir/blocuri.ts` nu cheamă `Math` și din IR importă doar tipuri (amândouă verificate pe sursă).

## Implementarea 2a, felia 18.1↑h-12 (relieful scrie blocuri)

- **Ce scrie:** finisarea și degroșarea reliefului (și a unui model 3D, prin același CAM) pun punctele fiecărei bucăți într-un bloc
  `taieri` (`miscariTreceri`, `src/cam/reliefFinisare.ts`): punctele se numără întâi, apoi se scriu în două tablouri, cu avansul
  fiecărui punct socotit ca înainte. Legăturile dintre bucăți (la adâncime sau prin aer), coborârile și rapidele rămân mișcări
  obișnuite. Pe plăcile 18 și 19, programul are de 27–48 de ori mai puține obiecte decât mișcări (593 pentru 28 570; 1 089 pentru
  29 661).
- **Lucrarea:** `ultimaPozitie` (`src/cam/job.ts`, pentru „cel mai scurt drum” al unei tăieturi pe linie) citește ultimul punct al
  blocului; fără asta, ar fi luat începutul bucății. Niciun alt loc al lucrării nu citește mișcările reliefului înainte de program.
- **Proba întâi** (`test/unit/relief.blocuri.test.ts`): amprentele programelor desfăcute (fiecare număr pe cei 8 octeți ai lui),
  luate pe codul de dinainte de felie, pe 17 cazuri (finisări și degroșări pe toate felurile de freză, unghiuri, margini și treceri;
  plăcile 18 și 19; placa 19 și o rampă, fiecare cu o linie „scurt” după relief), aceleași; fiecare bucată e un bloc, niciun bloc
  gol; pe rampă, primul punct al blocului sau alte axe ar alege celălalt capăt al liniei, iar programul îl alege pe cel bun.
  G-code-ul plăcilor 18 și 19 rămâne octet cu octet (probele de aur). Probele vechi care citesc mișcările reliefului le desfac, iar
  pașii vârfului dați oracolului 3D refuză un bloc nedesfăcut (altfel ar judeca pe tăcute doar legăturile).
- **Otrăvurile:** `test/otravuri/18.1h12.py`, 11 / 13 prinse, martorul a scăpat; două echivalente pe ce poate intra în CAM: −0 pe Z
  în bloc (cota unei linii nu iese niciodată −0: pe un castron cu marginea la −0 în grilă, cotele de pe margine ies +0) și blocul
  gol (o bucată are cel puțin două puncte: o linie aliniată cu un singur punct ar cere o freză mai mică decât celula, refuzată, iar
  cea nealiniată are cel puțin două). **Mărimea:** pornirea +0, totalul +0,1 kB (1 140,2 / 1 200).
- **Urmează** 18.1↑h-13 (consumatorii citesc blocurile fără copii mari: postul, simularea, timpii, traseul), apoi 18.1↑h-14
  (senderul pe octeți și proba lui pe emulator, la 10 și 20 de milioane de linii). Plafonul programului rămâne 2 000 000 până la
  proba senderului.

## Implementarea 2a, felia 18.1↑h-13 (consumatorii citesc blocurile pe loc)

Punctul 4 din lanț s-a împărțit în trei felii, numerotate cu cifre (id-ul unei felii nu poartă literă după cratimă): **18.1↑h-13**
(consumatorii din worker și de pe firul principal, fără desfacere), **18.1↑h-14** (postul pe octeți, amprenta cu WebCrypto,
descărcarea prin `Blob`, textul doar la cerere) și **18.1↑h-15** (estimarea pe octeți). Senderul pe octeți, cu proba pe emulator
(punctul 5), devine **18.1↑h-16**.

- **Parcurgerea** (`miscariPeRand`, `src/ir/blocuri.ts`): mișcările listei desfăcute, una câte una, fără s-o desfacă. O mișcare
  obișnuită e chiar ea; tăierile unui bloc vin, în ordine, în **același obiect refolosit**, rescris la fiecare pas, iar blocul se
  verifică înainte (un bloc stricat nu trece). Consumatorul citește mișcarea și trece mai departe: n-o ține minte și n-o schimbă
  (fiecare consumator a fost citit pentru asta: niciunul nu păstrează mișcarea sau `la` ei).
- **Consumatorii trecuți pe parcurgere:** simularea (`pregatesteProgram`), coliziunea (amândouă trecerile), animația
  (`cronologie`, cu indicele din programul desfăcut și numărul din `numarMiscari`), traseul pe pânză (`siruriDinProgram`) și
  alegerea pe el (`elementPeTraseu`), ieșirea din foaie (desface doar pentru amprentă, când programul chiar iese din foaie) și
  tăișul (`refuzTais`). Rămâne să desfacă doar postul (18.1↑h-14).
- **Simularea alocă mutările o singură dată:** `pregatesteProgram` face două treceri prin program. Prima numără mutările fiecărui
  grup (scula de la început, fiecare schimbare, fiecare grup al băncii de burghie) și refuză ce nu se simulează; a doua scrie
  mutările direct în tablourile alocate cât trebuie, în aceleași grupuri, în aceeași ordine. Fără tabloul de numere crescut pe
  parcurs și fără copia lui la capăt.
- **Măsurat** (`node --expose-gc scripts/masura-blocuri.ts 3`: un relief sintetic de 3 009 001 mișcări în 12 001 obiecte;
  memoria e cea de la capăt, cu tablourile tipizate, înaintea curățării), codul de dinainte față de cel de acum:
  - simularea: 1 600 ms și +1 508 MiB → 567 ms și +244 MiB (cât mutările care ies: 80 B pe mișcare);
  - traseul: 859 ms și +586 MiB → 318 ms și +61 MiB.
- **Proba întâi** (`test/unit/ir.blocuri.test.ts`): parcurgerea dă exact mișcările programului desfăcut (copiate pe loc), cele
  obișnuite sunt chiar obiectele lor, iar tăierile tuturor blocurilor vin într-un singur obiect străin; un bloc stricat se
  refuză. Probele din 18.1↑h-11 (pe blocuri, același rezultat ca pe programul desfăcut, la fiecare consumator) și probele
  simulării (pe programe obișnuite, cu scule și cu bancă de burghie) rămân oracolul celor două treceri.
- **Otrăvurile:** `test/otravuri/18.1h13.py`, 22 / 22 (parcurgerea, cele două treceri, fiecare consumator), martorul a scăpat.
- **Programul scris nu se schimbă** (postul încă desface): aurul plăcilor și corpusul CAM, neatinse. **Mărimea:** pornirea +0,
  totalul +0,3 kB (1 140,7 / 1 200).

## Implementarea 2a, felia 18.1↑h-14 (postul scrie pe octeți)

- **Scriitorul** (`ScriitorProgram`, `src/post/octeti.ts`): fiecare linie, urmată de `\n`, direct în bucăți de octeți (de la 4 KiB,
  crescute până la 1 MiB), lipite o singură dată la capăt, într-un tablou cât trebuie. O linie se codează în UTF-8, ca înainte
  (`TextEncoder` pe text): un caracter din afara ASCII nu se pierde, ci notează programul (`ascii: false`), iar exportul îl
  refuză, ca înainte. Plafonul liniei se socotește tot în octeți, înaintea scrierii ei.
- **Postul** (`posteaza`, `posteazaPeScule`): fără tablou de linii, fără `join`, fără desfacere. Tăierile unui bloc se scriu pe
  loc, cu aceleași cuvinte ca tăierile desfăcute, iar fiecare își pune linia în `liniiMiscari`. Pe scule și după bancă, un bloc
  cu tăieri contează ca tăiere. Rezultatul are `octeti` și `ascii`, nu `text`.
- **Exportul** (`exporta`): octeții vin din post, fără a doua codare; amprenta SHA-256 se face pe ei, cu WebCrypto.
  `ProgramExportat` nu mai are `text`: octeții trec granița workerului transferați, iar textul îl face, la cerere, `textProgram`
  (o dată pe tablou). Pe firul principal, începutul fiecărui fișier (ADR 0292) decodează doar primele 40 de linii
  (`inceputDinOcteti`, cu restul din numărul liniilor), iar foile identice se compară pe octeți, fără comentarii
  (`faraComentariiOcteti`, aceleași reguli ca pe text). Estimarea citește încă textul, făcut în worker (18.1↑h-15 o trece pe
  octeți).
- **Măsurat** (`scripts/masura-blocuri.ts`, postul GRBL 1.1 pe 1 504 501 mișcări, rezultatul ținut): 3 722 ms și +447 MiB →
  2 098 ms și +123 MiB. La export se câștigă în plus a doua codare și textul trimis peste granița workerului.
- **Proba întâi** (`test/unit/post.amprente.test.ts`): amprentele ieșirii postului, luate pe codul de dinainte de felie, pe 15
  programe (corpusul CAM, relieful plăcilor 18 și 19 cu blocurile lui, un program cu bancă de burghie), pe toate cele 8
  contracte, cu bariera senderului, inch, ieșirea confirmată, parcarea, alt colț cu Z0 jos și pe scule: aceleași.
  `post.octeti.test.ts`: aceiași octeți ca `linii.join('\n') + '\n'` pe orice graniță dintre bucăți, lungimea în octeți, textul
  la cerere, primele linii; o linie cu diacritice se păstrează și se notează, iar exportul o refuză. Începutul din octeți și
  comentariile scoase pe octeți, față de calea de pe text (pe hârtie și pe 2 000 de șiruri din sămânță). Probele care citeau
  `.text` pe rezultatul postului sau al exportului (60 de fișiere) iau `textProgram(...)`.
- **Otrăvurile:** `test/otravuri/18.1h14.py`, 16 / 16 (scriitorul, postul, exportul, începutul, comentariile), martorul a scăpat.
- **Programul scris nu se schimbă:** aurul plăcilor și al atelierelor, corpusul CAM, pe toate posturile. **Mărimea:** pornirea
  +0, totalul +1,2 kB (1 145,3 / 1 200).

## Implementarea 2a, felia 18.1↑h-15 (estimarea pe octeți)

- **Liniile, una câte una** (`Linii`, `src/sim/timp.ts`): `estimeazaTimp` primește textul sau octeții programului și dă liniile
  exact ca `split('\n')`, cu bucata de după ultimul capăt (goală la un program care se termină cu capăt), fără să facă tabloul
  lor. Pe octeți, o linie ASCII devine text fără decodor, iar una cu un octet peste 0x7f trece prin `TextDecoder` (UTF-8), deci
  litera numită de un refuz și lungimea utilă (79 de caractere, GRBL `error:11`) sunt cele de pe text.
- **Porțiunile pe câmpuri:** secundele, pauzele, tăierea și rapidele fiecărei porțiuni stau în câte un `Float64Array`, nu într-un
  obiect pe porțiune (cu timpii pe mișcare, un program de milioane de linii ține milioane de porțiuni). `portiune(p, k)` dă una
  ca obiect; totalul se adună în aceeași ordine ca înainte, deci aceleași numere, bit cu bit.
- **Rezumatul jobului** (`rezumatJob`, `timpiPeMiscare`, în workerul CAM): estimarea pe octeții exportului, fără `textProgram`.
- **Măsurat** (`scripts/masura-blocuri.ts`, programul GRBL 1.1 de 1 504 501 mișcări, limitele pe fiecare mișcare): 9 173 ms și
  +294 MiB → 4 941 ms și +108 MiB.
- **Proba întâi** (`test/unit/timp.octeti.test.ts`): amprentele estimării, luate pe codul de dinainte de felie, pe 15 programe
  (corpusul CAM, plăcile 1, 2, 18 și 19, banca), fiecare cu limitele goale, pe secțiuni și pe mișcări, cu și fără opriri:
  aceleași pe text și pe octeți. Textele scrise de mână (fără capăt la sfârșit, `\r`, diacritice în comentariu și în cod, gol,
  limita pe ultima bucată): pe octeți, exact ce dă pe text, cu refuzul la fel.
- **Otrăvurile:** `test/otravuri/18.1h15.py`, 10 / 10 (liniile, decodarea, porțiunile, totalul, rezumatul), martorul a scăpat.
  T03 (linia cu diacritice citită octet cu octet) a scăpat întâi: litera de după `Y` nu ajungea în refuz. Proba are acum o
  literă cu diacritice chiar după un cuvânt bun și o linie de 78 de caractere utile plus `ă`.
- **Timpul nu se schimbă**, nici programul scris. **Mărimea:** pornirea +0, totalul +0,4 kB (1 145,7 / 1 200).

## Implementarea 2a, felia 18.1↑h-16 (senderul pe octeți)

- **Încărcarea** (`incarcaProgram`, `src/machine/program.ts`) nu mai face textul întreg și câte un obiect pe linie. Programul
  încărcat ține octeții (aceiași, fără copie), începutul fiecărei linii (`inceputuri`, un `Uint32Array` de `numar + 1` valori)
  și barierele, doar pe liniile care le au (`bariere`). O trecere numără liniile; a doua notează începuturile și judecă, în
  ordinea de dinainte, octetul peste 0x7F, `\r` și lungimea. Textul unei linii se face doar până la primul WCS și pe liniile cu
  `M` sau `m` (doar ele pot avea o barieră sau un `M6` străin).
- **Citirea pe loc:** `textLinie`, `costLinie`, `barieraLinie`. Fluxul (`umple`), grupul barierelor, scula la oprire și montajul
  declarat le folosesc. Panoul, confirmarea și senderul extensiilor citesc `numar`. Fluxul scrie aceiași octeți ca înainte.
- **Emulatorul** primește opțiunea `jurnal: false`: o probă de milioane de linii n-are loc pentru câte un obiect pe scriere și
  pe răspuns. Implicit, jurnalul rămâne.
- **Măsurat** (`scripts/masura-blocuri.ts`, programul GRBL 1.1 scris, 1 504 512 linii, 40 MiB): încărcarea 6 115 ms și +181 MiB
  ținuți → 237 ms și +6 MiB (doar începuturile).
- **Proba întâi** (`test/unit/sender.octeti.test.ts`): încărcarea de dinainte, copiată neschimbată ca martor
  (`ajutor-sender-vechi.ts`), pe cele 26 de plăci, pe texte scrise de mână (fiecare refuz, ordinea lor pe aceeași linie,
  barierele, `m` mic, comentariile cu `M`) și pe 3 000 de programe din sămânță: același refuz (codul și linia), aceeași amprentă,
  același WCS și aceeași linie, cost și barieră pe fiecare rând, cu sursa `export` și `fisier`, cu amprenta bună și cu cea
  greșită.
- **Proba pe emulator** (`test/unit/sender.milioane.test.ts`): programul trece prin flux la emulatorul GRBL fără jurnal, exact
  (amprenta octeților primiți, fără cei de timp real, e a programului), fără pierderi, cu suma niciodată peste 128 și bufferul
  plin, terminat în origine. 1 M de linii rulează în rapid (7,3 s). 10 M (77 s) și 20 M (158 s) rulează doar în complet, la
  cererea sesiunii principale, fiindcă ar duce o felie a rapidului aproape de pragul de 15 minute. **Variabila
  `CNCVS2_COMPLET=1` o pune `complet.yml`, pe pasul „Nivelul rapid”** (singurul job care rulează toate probele, fără `FELIA`). În
  CI, în afara unei felii a rapidului, fără variabilă, proba cade (`probeleMari`), nu trece în gol.
- **Otrăvurile:** `test/otravuri/18.1h16.py`, 18 / 18 (încărcarea, citirea unei linii, grupul barierelor, fluxul,
  emulatorul fără jurnal, garda variabilei), martorul a scăpat. S02 (octetul 0x80 trecut drept ASCII) a scăpat întâi: proba are acum chiar 0x80
  (refuzat) și 0x7F (primit).
- **Programul scris nu se schimbă**, nici ce pleacă la controler. **Plafonul programului rămâne 2 000 000 de linii:** cu
  punctul 5 făcut, el poate urca doar într-un ADR nou, la cuvântul owner-ului, cu cifrele măsurate în browser. **Mărimea:**
  pornirea +0, totalul +0,2 kB (1 145,9 / 1 200).

## Recenzia lanțului, reparată în felia 18.1↑h-18 (timpul de lângă traseu)

Recenzia lui 18.1↑h-11 … h-16 (14.12.2026, un recenzent separat, doar citire) a găsit o greșeală adevărată, confirmată prin
rulare. **G-code-ul nu era atins:** exportul pleacă în worker din document.

- **Ce era:** blocul împachetat pleacă prin referință, cu tablourile lui transferate (h-11). Pe drumul worker → fir principal e
  ce trebuie: programul e al workerului. Dar `timpTraseu` împachetează **pe firul principal** chiar programul traseului, ținut
  mai departe de aplicație, iar `timpInBazin` transfera și blocurile lui. Detașate, ele aveau lungimea 0, deci erau blocuri
  goale.
- **Urmarea, fără nicio eroare:** după primul calcul al timpului, desenul traseului la altă treaptă de zoom pierdea tăierile
  reliefului, clicul pe traseu nu mai alegea piesa, iar animația rula fără finisare și degroșare. Un al doilea calcul al
  timpului pe același program (un `$$` nou, un calcul anulat) dădea `DataCloneError`.
- **De ce scăpase:** `ir.blocuri.test.ts` cerea chiar detașarea, gândită doar pentru worker → fir principal. Nicio probă din
  browser nu arăta traseul sau animația unui relief.
- **Reparația:** cererea `timp` transferă doar tablourile făcute de împachetare (`transferabileImpachetare`: felurile, măștile,
  numerele). Blocurile pleacă prin copie, cum plecau înaintea lanțului. Pe drumul worker → fir principal rămâne transferul
  întreg (`transferabileProgram`). Nicio altă cerere de pe firul principal nu trimite tablourile unui program.
- **Probele, întâi, roșii pe codul de dinainte:**
  - `test/unit/timp.firPrincipal.test.ts`: relieful plăcii 19, trecut prin granița workerului ca traseul. După timp, blocurile,
    șirurile desenului, elementele sub cursor, timpii și cronologia animației sunt aceleași. Al doilea și al treilea timp, pe
    același program, sunt cei calculați direct.
  - `test/e2e/relief.traseu.spec.ts`: în Edge, traseul unui relief după cipul timpului, mărit pe relief, apoi „Arată toată foaia”:
    aceleași vârfuri. Animația are mii de pași. Pe codul de dinainte, traseul avea 91 de vârfuri, nu peste 1 000.
- **Otrăvurile:** `test/otravuri/18.1h18.py`, 5 / 5 (blocurile întregi, doar primul bloc, avansurile, numerele lăsate pe loc,
  plus ca T01 în Edge). Martorul a scăpat.
- **Costul:** la cererea `timp`, blocurile se copiază o dată în worker. E memoria de dinaintea lanțului pentru această cerere,
  nu un consumator nou: programul traseului rămâne o singură dată pe firul principal.
