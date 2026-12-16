# ADR 0394: Modelul mai înalt decât freza sau decât placa, construit din felii

**Starea:** propus pe 09.12.2026, în sesiunea cloud a liniei frezelor (ramura `wip/16.B-etapa16`), pe ordinea sesiunii
principale din 09.12, la „ok, continua cu frezele si ce mai este la cote” al owner-ului: „Rândul 105 din prag („Model mai înalt
decât freza sau decât placa: construit din felii”, v1, de făcut). E un ADR nou, din 0394–0399, propus cu întrebările și
recomandarea în față; mergi cu recomandările, ca până acum. Mișcă mașina, deci oracolul se scrie întâi.” Rândul din prag
(`ACOPERIRE-ARTCAM-DESKPROTO.md`, rândul 105): „după grosime sau după numărul de felii” (S + D, v1). **Linia merge înainte cu
recomandările**; răspunsurile owner-ului pot schimba orice felie care nu e încă unită. Câmpul nou al documentului cere întâi
numărul schemei de la sesiunea principală. **Întrebarea 7 (urechile pe felii), răspunsă pe 10.12:** „mergem cu recomandarile
tale” (owner-ul, ~08:00, transmis de sesiunea principală), deci a: degroșarea și finisarea unei felii nu ating locurile
urechilor (felia 21.C↑e). **Întrebarea 8 (o insulă în golul altei insule), răspunsă pe 16.12:** „Urechi pe orice gol” (owner-ul,
în sesiunea principală, la întrebarea grupată), deci b: orice gol al unei felii primește urechi (felia 21.C↑l).

## Ce e azi

- Un **relief** (ADR 0310) sau un **model 3D** (ADR 0350) se taie cu degroșarea și finisarea, dintr-o singură placă: planul zero
  (`planZero`, ADR 0312 §2) stă sub fața plăcii, iar ce e mai adânc decât placa nu se poate tăia. Un model mai înalt decât
  placa (o statuetă de 60 mm din MDF de 18) n-are cum ieși.
- **Lungimea liberă** a frezei (ADR 0392) spune când freza nu ajunge la fund fără să atingă mandrina; coliziunea oprește
  exportul. Un model adânc cere o freză lungă, deci subțire și scumpă, ori nu se poate tăia deloc.
- **Feliile pe Z ale laserului** (ADR 0390 §5, `src/io/feliiZ.ts`) fac din adâncimi contururi, cu un marching squares propriu:
  aceeași izolinie dă conturul fiecărei felii de lemn.

## Ce fac alții (referință funcțională)

Programele de relief taie relieful în felii după grosimea feliei sau după numărul de felii, fiecare felie fiind un relief de
sine stătător; programele care pornesc din modele împart modelul în straturi pe Z, fiecare tăiat din placa lui, apoi lipite.
Rândul 142 din prag (feliile după vector sau desenate de mână) a fost scos: nu apare la niciunul. Fără cod, texte sau interfață
copiate.

## Decizia (propusă)

### §1 Felia

- O **felie** e fereastra [jos, sus] pe Z a modelului (mm ai elementului; la model, înaintea scării, ca înălțimile lui), cu
  grosimea t = sus − jos. Pe fiecare celulă, suprafața feliei e z′ = clamp(z, jos, sus) − jos ∈ [0, t]: unde modelul e mai sus
  decât felia, fața plăcii rămâne; unde e mai jos, nu e lemn al feliei.
- **Conturul feliei** e izolinia {z ≥ jos + 1 µm} (marching squares din `feliiZ.ts`, pe aceeași grilă), adică locul lemnului
  ei: între centre, la interpolarea liniară; unde modelul se termină (marginea grilei, o celulă fără model), pe marginea
  celulei, cu un colț al modelului teșit pe jumătatea celulei.
- **Stiva:** feliile k = 1…K, de jos în sus, cu jos₁ = 0 (baza modelului), sus_k = jos_{k+1}, sus_K = vârful (ultima se oprește
  chiar la vârf, și când el trece de K · t cu zgomotul rotunjirii; precizarea din 09.12, recenzia lui 21.C↑a). Fiecare felie are
  lemn: fundul ei e cu cel puțin 1 µm sub vârf (altfel conturul ei, {z ≥ jos + 1 µm}, ar fi gol și foaia ei, goală), deci o
  rămășiță mai subțire rămâne în felia de sub ea, iar un model sub 1 µm nu se feliază. Lipite una peste
  alta, fiecare la jos_k, dau modelul: pe fiecare celulă, înălțimea stivei e clamp(z, 0, sus_K), exact (proprietatea pe care o
  probează oracolul, §5).
- **Ce e exact și ce nu** (precizarea din 09.12, recenzia lui 21.C↑c-1): exactă e **suprafața din care lucrează operațiile**,
  z′: stiva lui z′ dă clamp(z, 0, sus_K) pe fiecare celulă. **Piesa tăiată nu e exactă:**
  - **pielea** p (§3) rămâne la fundul fiecărei felii, deci unde jos_k < z < jos_k + p, felia tăiată iese la jos_k + p: la
    fiecare îmbinare, o treaptă de cel mult p (0,5 mm implicit) peste model; lângă ea, bila finisării nu ajunge pe perete nici
    pe R · (1 − cos θ) deasupra pielii (θ, panta peretelui), ca la orice perete coborât până la o podea;
  - **restul e al CAM-ului**, ca la modelul tăiat dintr-o bucată: creasta finisării, câmpul conservativ pe celula lui (pe un
    perete abrupt, până la ~0,9 mm peste model la celula de 0,5 mm), zonele în care freza nu ajunge (ADR 0393);
  - **conturul** stă pe izolinia de 1 µm, interpolată pe celulă, cu colțul modelului teșit pe jumătatea celulei.

  Lipite, feliile tăiate nu intră în model (afară de fațetele rețelei) și nu ies peste programul aceluiași model tăiat dintr-o
  bucată, cu aceleași freze, afară de treapta pielii.

### §2 Feliile în document

- **Câmpul nou** `felie: { jos, sus }` pe forma `relief` și pe forma `model` (o schemă nouă, cu numărul cerut sesiunii principale;
  migrarea schimbă doar numărul, iar o versiune dinainte care îl are e o ciocnire). Fără câmp, totul ca azi, octet cu octet.
- **Nedistructiv:** fiecare felie e o piesă a ei, cu același relief (aceleași straturi) sau același model (aceeași rețea) și
  fereastra ei. (Precizarea din 14.12, recenzia lotului: fiecare felie are copia ei a formei, cu aceleași dale sau aceeași rețea,
  deci datele grele nu se dublează, dar o schimbare a modelului făcută într-o felie rămâne a ei; o schimbare pe tot modelul cere
  feliile din nou, ca la contur, §3.) Lucrarea (degroșarea, finisarea, vederea 3D, simularea,
  coliziunea, zonele inaccesibile) citește câmpul ferestruit, z′, în locul câmpului întreg.
- **Planul zero** al operațiilor unei felii e fundul ei (`planZero` = t): fața plăcii e sus_k, fundul plăcii e jos_k.

### §3 „Taie în felii…”

- Din panou (secțiunea Relieful sau Modelul), o fereastră: **după grosime** (implicit grosimea foii) sau **după numărul de
  felii** (grosimea egală, cât să încapă vârful); arată câte felii ies și grosimea fiecăreia, cu ultima felie cât rămâne (o placă
  de grosimea ei, nu una întreagă). Un pas de anulare.
- **Fiecare felie** primește o foaie nouă, cu grosimea t_k și mărimea foii de acum, cu piesa la același loc pe foaie (deci
  feliile se suprapun când foile se pun una peste alta); operațiile modelului (degroșarea, finisarea) se copiază pe fiecare,
  cu planul zero la fundul feliei și adâncimea t_k − p, unde **pielea** p (implicit 0,5 mm) rămâne la fundul plăcii.
- **Conturul feliei** se socotește la tăiere și se pune ca vector al piesei feliei, cu un profil exterior prin foaie și urechi,
  tăiat la urmă: pielea ține piesa cât se finisează, conturul o desprinde. După o schimbare a modelului, conturul nu se reface
  singur (o notă în panou o spune): se taie din nou în felii.
- **Găurile de centrare** (la alegere, oprite implicit): două găuri prin fiecare foaie, în aceleași locuri, în afara
  contururilor, cu diametrul unui diblu (implicit Ø6), găurite (ADR 0087) înaintea conturului.

### §4 Unde se vede

- Fiecare felie e o piesă obișnuită: pe planșă, umbrită (z′), în vederea 3D, cu simularea ei; „Unde nu ajunge freza” (ADR 0393)
  judecă z′. Raportul foilor (ADR 0210 §6) are câte o foaie pe felie, cu grosimea ei.

### §5 Probele (întâi)

- **Oracolul independent** (`test/oracles/felii.ts`, fără importuri din `src/`): pe hârtie, o semisferă, o piramidă în trepte și o
  vale îngustă, tăiate după grosime și după număr; stiva feliilor dă clamp(z, 0, sus_K) pe fiecare celulă; fiecare z′ ∈ [0, t];
  conturul feliei conține exact centrele cu z ≥ jos + 1 µm (par-impar). **Vârful îl ia din model** (cea mai înaltă celulă), nu din
  felii, deci un plan care se oprește sub el cade. **Planul** se judecă pe proprietăți, nu refăcut: jos₁ = 0, feliile lipite,
  sus_K = vârful, fiecare cu lemn (fundul la cel puțin 1 µm sub vârf); după grosimea t, ⌈vârf / t⌉ felii, toate de t afară de
  ultima, cât rămâne (una mai puțin când ultimei i-ar rămâne sub 1 µm); după numărul n, n felii egale (precizarea din 09.12,
  recenzia lui 21.C↑a).
- **Lucrarea, pe oracolul simulării:** programul fiecărei felii, simulat pe placa ei, apoi stiva lor față de model, în
  toleranța finisării (creasta), cu pielea la fund; niciodată mai adânc decât pasul pe trecere; niciodată sub fundul plăcii,
  afară de conturul prin foaie. Fără `felie`, programul de azi, octet cu octet (corpusul și aurul plăcii 18).
- **Cât primește oracolul** (precizarea din 09.12, recenzia lui 21.C↑c-1), pe semisfera de probă (R = 20, celula 0,5, bila
  Ø6, pielea 0,5): (i) stiva simulată nu intră sub model mai mult de 0,06 mm, pe normală (fațetele rețelei); (ii) nu iese peste
  programul semisferei tăiate dintr-o bucată, cu aceleași freze, mai mult de 1e-6 mm; la (ii) nu se judecă punctele de lângă
  fundul unei felii, unde z − jos < p + R · (1 − cos θ) (treapta pielii, cel mult p, plus colțul bilei); (iii) pe o singură
  felie, trecerea cea mai joasă a finisării stă cel mult 0,5 mm peste felia exactă, max(cl, −(t − p)) (câmpul conservativ pe
  celula de 0,25 mm iese cu până la ~0,37 mm). Cât iese CAM-ul peste model (creasta, câmpul conservativ) nu e al feliilor:
  oracolul nu-l mărginește aici, îl compară cu martorul tăiat dintr-o bucată.
- **Fereastra și piesele:** e2e (o semisferă de 40 mm din foi de 18: trei felii, 18 / 18 / 4), cu foile, contururile, planul zero.

### §6 Ce nu se face acum

- Feliile după vector sau desenate de mână (rândul 142, scos).
- Lucrul pe două fețe (răsturnarea feliei): etapa 22.
- Lipirea simulată (stiva în vederea 3D, cu toate feliile odată): după ce feliile există, într-o felie a ei, la cuvântul owner-ului.

## Feliile

| Felia | Ce aduce |
| --- | --- |
| 21.C↑a | Oracolul independent întâi (§5); partea pură: planul feliilor (după grosime, după număr), fereastra z′, conturul feliei |
| 21.C↑a-2 | Oracolul independent pe plan și pe vârful modelului (recenzia lui 21.C↑a); ultima felie până la vârf, fără felii fără lemn |
| 21.C↑b | Câmpul `felie` în document (schema nouă, cu numărul cerut), în lucrare (relieful și modelul), oracolul documentului, corpusul de aur; programul pe oracolul simulării |
| 21.C↑c-1 | Comenzile feliilor, pure: foile, piesele, operațiile, conturul cu urechile; stiva pe oracolul 3D |
| 21.C↑c-2 | „Taie în felii…”: fereastra, acțiunea (un pas de anulare), găurile de centrare; manualul, e2e |
| 21.C↑c-3 | Vederile pe z′: „Modelul” din vederea 3D, umbrirea de pe planșă, analiza reliefului |
| 21.C↑c-4 | „Unde nu ajunge freza” pe o felie: ascunsul din fereastra ei (cererea `ascunse` a workerului modelului primește felia), restul frezelor pe z′ |
| 21.C↑d-1 | Offsetul trece de segmentele foarte scurte, aproape coliniare, ale conturului unei felii (găsit de fișa plăcii) |
| 21.C↑d-2 | Fișa plăcii (o cupolă din trei felii), fără mașină |
| 21.C↑e | Urechile feliei (întrebarea 7, a): degroșarea și finisarea unei felii nu coboară lemnul din locurile urechilor conturului, deci urechile rămân cât le cere conturul; oracolul simulării întâi; fișa plăcii 21 fără bandă |
| 21.C↑f | Urechea conturului cel puțin Ø + 2 (recenzia lotului, 1): cu o plată peste Ø6, fiecare felie era refuzată la export |
| 21.C↑g | Pe o buclă mică a conturului, câte urechi încap (recenzia lotului, 2): vârful unui con făcea foaia neexportabilă |
| 21.C↑h | Culoarul urechii se oprește înaintea altei insule a feliei (recenzia lotului, 3): lăsa lemn peste ea, împotriva umărului promis |
| 21.C↑h-2 | Culoarul se oprește în fanta îngustă a insulei urechii (recenzia reparațiilor, 1): trecea prin brațul opus până la L |
| 21.C↑h-3 | Culoarul ține banda frezei, nu ia alt profil al aceluiași contur drept insulă și se spune când se oprește (recenzia reparațiilor, 3–5) |
| 21.C↑h-4 | Toleranța opririi în fantă, de un pas, și banda din frezele finisării (recenzia lui 21.C↑h-2 și 21.C↑h-3) |
| 21.C↑i | Discul urechii care ajunge pe altă insulă a feliei: exportul spune insula și lemnul rămas peste model (cel mult N mm, din program); programul, octet cu octet |
| 21.C↑c-5 | Suprafața, volumul și lemnul scos (ADR 0325 §7) pe fereastra feliei (recenzia lotului, 4), după ce lotul a intrat în `main`; gata pe 15.12 |
| 21.C↑j | Varianta b a lui 21.C↑i („Fă și varianta b”, owner-ul, 15.12): cilindrul urechii nu mai ocrotește partea lui de pe altă insulă; insula se taie ca fără urechi, afară de fâșia de lângă partea din gol, pe care exportul o spune; gata pe 15.12 |
| 21.C↑j-2 | Reparațiile recenziei lui 21.C↑j: golul de referință al probei pe hârtie, marginea insulei tăiată exact la cilindru (fără sub-estimarea de până la 8 mm), arcul cu bulge-ul uriaș, fără `Math.hypot`, fâșia la degroșare, proba inelului de la 22 pe tot discul; gata pe 15.12 |
| 21.C↑j-3 | A doua rundă a recenziei: marginea insulei lipită de latura cilindrului (tăiată la r + 1e-6), garanția „niciodată peste” calificată la insulele curbe (feliile au doar linii), „e pe o insulă?” pe benzi de y (de sute de ori mai repede, același răspuns); gata pe 15.12 |
| 21.C↑k | Proba pieselor desprinse pe felie (11.3↑c; linia 3D): golul unei insule se taie prin foaie pe dinăuntru, fără urechi, deci tot ce e în el cade, cu tot cu cupola; exportul o spune, la orice rază a inelului; doar proba, programul neschimbat; gata pe 15.12 |
| 21.C↑l | Urechi pe orice gol (întrebarea 8, b; linia 3D): golul primește urechi la locuri alese, în dreptul urechilor insulelor din el, altfel la distanțe egale; degroșarea și finisarea le ocolesc, cu culoarul prin gol; mișcă mașina; gata pe 16.12, recenzia (un recenzent separat) a găsit două lucruri importante, reparate în 21.C↑l-2 |
| 21.C↑l-2 | Reparațiile recenziei lui 21.C↑l: la o ureche a golului, insula ei e inelul care ține golul, deci cilindrul și măsura văd și insulele de dincolo de inel; 12 otrăvuri vechi fără ancoră, aduse la zi; golul strâmt fără urechi; cel mult `PLAFON.urechi` pe gol; proba golurilor în goluri; mișcă mașina; gata pe 16.12; a doua recenzie a găsit încă un lucru important, reparat în 21.C↑l-3 |
| 21.C↑l-3 | Reparațiile recenziei lui 21.C↑l-2: un contur cu mai multe profile se numără o dată (altfel regiunea celorlalte insule se întorcea, iar urechea golului ieșea tăiată în gol; la urechile de afară, un inel cu două profile dădea doar un avertisment fals); un profil exterior pus chiar pe gol nu e inelul; puntea urechii golului probată în gol; mișcă mașina; gata pe 16.12 |
| 21.C↑l-4 | Reparațiile recenziei lui 21.C↑l-3: proba profilului exterior pus pe gol îl pune înaintea golului (altfel `faraDubluri` îl scotea înaintea pazei, iar otrava scăpa); cheia conturului ținută pe contur (144 de goluri: 0,4 s în loc de 9,4 s); textele despre inelul dublat îndreptate; profilul exterior și interior pe același contur și un alt element cu geometria golului, limite știute; programul, neschimbat; gata pe 16.12 |

### Implementarea

- **21.C↑a** (09.12): oracolul independent întâi (`test/oracles/felii.ts`), apoi partea pură în `src/cam/felii.ts` (`planFelii`,
  cel mult 100 de felii, cu refuzurile `varf`, `grosime`, `numar`, `prea-multe`; `fereastraFelie`; `conturFelie`). Urma feliei
  vine din `contururiPrag` (nou în `src/io/feliiZ.ts`, cu izoliniile feliilor laserului): o celulă fără model (NaN) și inelul din
  jurul grilei sunt „fără model”, cu marginea pe marginea celulei, deci un colț al modelului iese teșit pe jumătatea celulei
  (c² / 8); feliile laserului, octet cu octet. Probele: o semisferă de rază 40 (18 / 18 / 4 și trei de 13,33), o piramidă în
  trepte cu terasele pe granițe, o vale îngustă, marginea grilei și o celulă fără model, matricea. Otrăvurile `21.C-a.py`, 16 / 16,
  plus martorul (A03, ultima felie după număr la k · t, scăpată întâi: 3 · (40 / 3) e chiar 40; prinsă după cazul 0,9 în 3).
  Fără interfață și nimic în document încă: v43 (dat de sesiunea principală pe 09.12) vine în 21.C↑b.
- **21.C↑b** (09.12): **documentul v43**: `felie: { jos, sus }` pe forma `relief` și pe forma `model` (0 ≤ jos < sus ≤ 10 000,
  cheile necunoscute rămân); migrarea v42 → v43 schimbă doar numărul, iar un v42 cu `felie` pe forma unui relief sau a unui model
  (oriunde în arbore, chiar `null`) e o ciocnire; pe altă formă, `felie` rămâne un câmp necunoscut. Oracolul documentului întâi
  (`problemeFelieO`, cazurile pe hârtie FL01–FL06 și FC0–FM3, `document.v43.oracol.test.ts`), apoi schema și migrarea; corpusul
  de aur la v43 (vaza tăiată în felia ei de sus, 7,4–25,4; medalionul în felia de jos, 0–2,5). **Lucrarea:** grila CAM-ului
  (`reliefElement`, deci degroșarea, finisarea, simularea, coliziunea și feliile laserului) e fereastra z′, înaintea planului zero
  (fără plan zero, vârful ferestrei la fața plăcii) și, la model, înaintea scării piesei. Probele: pe hârtie, relieful (cu
  fundul la −1, scalat cu 2) și modelul (rotit și scalat, cu celulele fără rețea la fundul feliei); programul finisării feliei
  [5, 12] a unei semisfere de rază 15, pe o placă de 7, judecat de oracolul 3D pe rețeaua tăiată exact la planele feliei: nicio
  scobitură, trecerile cel mult cât pasul, nimic sub adâncimea operației, iar pe tot peretele dinăuntru freza stă pe felie (cel
  mult 0,37 mm deasupra ei, cât dă câmpul conservativ pe celule de 0,25 mm; fără fereastră ar fi 5 mm). Fără `felie`, programul
  de azi, octet cu octet (corpusul CAM, aurul plăcilor). Vederea 3D („Modelul”), umbrirea de pe planșă și „Unde nu ajunge
  freza” citesc încă modelul întreg: vin în 21.C↑c, odată cu fereastra care face feliile (până atunci, doar un fișier adus poate
  avea o felie). Stiva feliilor pe oracolul simulării (§5) vine tot în 21.C↑c, când planul zero și operațiile fiecărei felii le
  pune fereastra. Otrăvurile `21.C-b.py`, 12 / 12, plus martorul (B12, migrarea care schimbă și `rev`, prinsă de corpusul
  de aur). Pornirea neschimbată, totalul +0,1 kB.
- **21.C↑c-1** (09.12): comenzile feliilor, pure (`comenziFelii`, `src/cam/feliiPiese.ts`), fără interfață încă. Felia 21.C↑c
  s-a împărțit: c-1 comenzile, c-2 fereastra „Taie în felii…” (cu găurile de centrare, oprite implicit), c-3 vederile pe z′.
  Ce fac comenzile, într-un singur lot (un pas de anulare): planul pe mm adevărați (la model, vârful înmulțit cu scara piesei;
  la relief, Z-ul nu se scalează), fereastra în unitățile elementului; câte o **foaie nouă** după foaia modelului, în ordinea
  feliilor (de jos în sus), cu mărimea și materialul ei și grosimea feliei; pe fiecare, o **piesă nouă** („<nume> k/K”) la
  locul instanței: modelul (cu matricea compusă din piesă și `felie`), degroșarea și finisarea lui copiate cu planul zero t,
  adâncimea t − p și **marginea „freza trece”** (precizare: cu „peretele rămâne”, dincolo de dreptunghiul modelului ar fi fața
  plăcii, care ține freza sus pe tot fundul feliei de lângă margine; pe semisfera de probă, stiva ieșea cu până la 3,7 mm peste),
  și **conturul feliei**, câte un vector pe buclă, cu matricea modelului: profil prin foaie, cu laturile din regula rolului
  „exterior” (ADR 0112: golurile urmei pe dinăuntru), urechile {4, 8 mm, min(2, t / 2)} doar pe exterior, cu plata
  degroșării (altfel a finisării, dacă e plată; altfel o plată Ø6, T1). **Instanța modelului pleacă** de pe foaia ei (și piesa,
  dacă n-are altă instanță). Refuzurile noi: `instanta`, `element`, `are-felie` (o felie nu se feliază din nou), `piele`,
  `subtire` (o felie cel mult cât pielea). **Precizarea probei stivei (§5):** „în toleranța finisării” se judecă față de
  programul modelului întreg cu aceleași freze: lipite, feliile nu intră niciodată sub model (cel mult fațetele rețelei) și nu
  ies mai sus decât semisfera tăiată dintr-o bucată (peste 600 de puncte, diferența ≤ 1 µm; lângă capacul unei felii ies chiar
  mai jos, fiindcă felia de deasupra nu mai stă în drum). Cât iese CAM-ul peste model pe câmpul conservativ (până la ~0,9 mm pe
  pantele de 60°, cu celula de 0,5 mm) e al lui, nu al feliilor. Lângă fundul feliei, sub p + R · (1 − cos θ), bila nu ajunge
  pe perete (ar coborî sub piele): rămâne lemn, cât pielea și colțul bilei. Probele (`felii.piese.test.ts`): semisfera din foi
  de 8 (8 / 8 / 4), modelul scalat (pe element și pe grupul piesei), relieful scalat, un inel, freza conturului, refuzurile,
  id-urile, o piesă pusă de două ori, ușa documentului, anularea exactă, și stiva pe oracolul 3D. Otrăvurile `21.C-c1.py`,
  25 / 25, plus martorul. Pornirea și totalul neschimbate (modulul vine cu fereastra, în 21.C↑c-2).
- **21.C↑c-2** (09.12): fereastra **„Taie în felii…”** (`src/app/DialogFelii.tsx`, adusă la primul clic), din panou, în
  secțiunea Modelul 3D sau Relieful, pe singura instanță aleasă: **După grosime** (implicit grosimea foii) sau **După număr**,
  **Pielea de la fund** (0,5 mm) și, la alegere, **Găurile de centrare**, cu diametrul diblului (Ø6). Înainte de clic, fereastra
  spune câte felii ies și grosimea fiecăreia („3 felii: 6 / 6 / 3 mm.”), din același plan ca al comenzilor (`planFeliere`), sau
  motivul. Câmpul elementului îl aduce fereastra (`src/app/feliiGrila.ts`): la model, câmpul conservativ din aceeași memorie ca
  al CAM-ului și al vederii 3D; la relief, compusul straturilor vizibile, la grila lui. **„Taie în felii”** aplică lotul
  comenzilor într-un pas de anulare, prin acțiunea nouă `document.taie-felii` (registrul documentului, ca `document.taie`: pe
  documentul de la clic, altfel refuzul `editare.felii.motiv.veche`), apoi face activă foaia primei felii și o alege; pe o felie,
  panoul îi spune fereastra („de la … la … mm”), fără buton (o felie nu se feliază din nou). **Precizarea găurilor de centrare
  (§3):** două, pe diagonala cutiei urmei feliei de jos (care le cuprinde pe celelalte), la a = D + 2 + d / 2 de cutie pe
  fiecare axă (deci la cel puțin 2 mm de lemn între drumul conturului și marginea găurii), aceleași pe fiecare foaie; cercuri ale
  piesei feliei, găurite prin foaie cu freza conturului (ADR 0087: diametrul între D − 0,02 și 2 · D, altfel refuzul
  `gauri-freza`), ca operație pe dinăuntru, deci înaintea conturului. O gaură care ar ieși din foaie se refuză (`gauri-foaie`:
  piesa se mută spre mijloc). **Plafonul foilor** documentului (1 000) se refuză înainte (`plafon`). Probele unitare
  (`felii.piese.test.ts`): locurile găurilor pe hârtie, pe fiecare foaie, ordinea lor înaintea conturului, programul fiecărei
  foi, refuzurile; plafonul; planul ferestrei egal cu al comenzilor; acțiunea pe registru (fără date, doar citind, documentul
  schimbat, un pas, foaia activă, felia aleasă). Probele e2e (`felii.spec.ts`): semisfera în felii de 6 mm (planul, numărul,
  refuzul găurilor lângă colțul foii, documentul, nota feliei, anularea) și un relief în felii de 2 mm (grila reliefului,
  conturul jumătății albe), un model scalat din mânere (scara intră în așezare, nu în matrice: planul urmează modelul mărit).
  Otrăvurile `21.C-c2.py`, 27 / 27, plus martorul; două echivalente (G16, E01). Pornirea +0,1 kB (cu ușa și cu Atelierul
  123,1 / 125), totalul +5,4 kB (1 140,5 / 1 200).
- **21.C↑a-2** (09.12): mărunțișul recenziei lui 21.C↑a (48294939446), trimis de sesiunea principală: oracolul copia planul
  aproape rând cu rând (`planO`), iar `judecaFelii` lua vârful din ultima felie, deci `planFelii(36 + 5e-10, { grosime: 18 })`,
  care se oprea la 36, sub vârf, trecea nevăzut (scriptul de control, pe oracolul de dinainte: nicio abatere). Acum oracolul
  e independent: `judecaPlan` judecă planul pe proprietăți (§5), iar `judecaFelii` ia vârful din model și cere sus_K ≥ vârf și
  lemn în fiecare felie. **Planul** (`planFelii`): ultima felie se oprește chiar la vârf în ambele feluri; o felie se face doar
  cu fundul la cel puțin `EPS_FELIE` (1 µm) sub vârf (pragul de dinainte, 1e-9, lăsa o felie fără lemn pentru o rămășiță între
  1e-9 și 1 µm); un vârf sub 1 µm se refuză (`varf`), iar după număr, felii mai subțiri de 1 µm (`numar`). **„Taie în felii”**
  (`feliiPiese.ts`): ultima felie primește vârful din grilă, în unitățile elementului, nu vârf · s / s (la scara 3,
  21,345999999999997 · 3 / 3 cade sub vârf). Probele întâi, văzute căzând: zgomotul (36 ± 5e-10, 36 + 5e-7, 36 + 2e-6), refuzurile
  noi, oracolul care nu e orb (un plan scurt, o felie fără lemn, alt număr, altă grosime) și modelul scalat cu 3. Otrăvurile
  `21.C-a2.py` (planul, „Taie în felii” și oracolul însuși), 12 / 12, plus martorul: la prima rulare, două ale oracolului
  scăpau (numărul feliilor nejudecat), fiindcă numărul era implicat de alte verificări; acum, după grosime, numărul ⌈vârf / t⌉
  e verificarea (grosimea ultimei felii decurge din el), iar după număr, grosimile egale (numărul decurge din ele). Ancorele lui
  `21.C-a.py` (16 / 16), `21.C-c1.py` (25 / 25) și `17.D-d3.py` (7 / 7; P02, VOID din 21.C↑a), mutate pe codul de acum.
  Pornirea și totalul, neschimbate (116,1; 1 141,0 / 1 200).
- **21.C↑c-3** (09.12): vederile pe z′. Fereastra feliei stă acum în `src/model/fereastraFelie.ts` (`zFelie`, `fereastraFelie`,
  `aplicaFelie`; `src/cam/felii.ts` o reexportă): o cer și workerele vederilor, fără conturul feliei. **Relieful:** workerul
  reliefului pune fereastra pe compus înaintea reducerii, la desen (umbrirea, înălțimile, pantele și Z-ul), la analiză (numerele)
  și la dalele modelului din vederea 3D (`dalaModel`, cu felia); cheia desenului (`cheieDesen`) și cheile dalelor (`cheiModel`) țin
  felia, deci o altă felie nu refolosește desenul întregului; cererile spre worker sunt pure (`cerereDesen`, `cerereAnaliza`).
  **Modelul 3D:** previzualizarea de pe planșă umbrește fereastra pe celulele cu rețea (golul rămâne gol, deci transparent), cu
  cheia desenului (`cheieModel`) și cererea (`cererePreviz`) care țin felia; în vederea 3D, textura e a câmpului ferestrei
  (`campFelie`, ca `reliefElement` al CAM-ului: fără rețea, 0). Probele întâi, văzute căzând: workerul pe hârtie (dalele, desenul,
  hărțile, Z-ul, numerele, previzualizarea), cheile, cererile, câmpul ferestrei, iar e2e (`felii.spec.ts`), „Modelul” arată 15 mm
  pe semisfera întreagă, 6 pe felia de jos și 3 pe cea de sus (pe codul de dinainte, 15 pe felie). Otrăvurile `21.C-c3.py`,
  15 / 15 (14 unitare și una în browser), plus martorul; ancorele mutate (`21.C-a.py` A09–A11, `19.1i.py` I32, `20.1c-7.py` M14,
  `20.1c.py` P03), prinse din nou. Pornirea neschimbată (116,1; cu ușa și cu Atelierul 123,1 / 125), totalul +0,5 kB
  (1 141,5 / 1 200). „Unde nu ajunge freza” pe o felie rămâne 21.C↑c-4.
- **21.C↑c-4** (09.12): „Unde nu ajunge freza” pe o felie (ADR 0393 pe z′). **Ascunsul:** placa feliei ține doar Z din [jos, sus],
  deci aerul ascuns al unei coloane e doar partea din fereastră a aerului de sub cea mai înaltă trecere (`ascunseBanda` și
  `ascunse` primesc fereastra; fără ea, aerul de până acum, bit cu bit); o coloană fără trecere sau nejudecată rămâne la fel.
  Nu trebuie o cerere nouă (cum scria planul feliilor): cererea `ascunse` a workerului modelului primește felia, iar câmpul se
  cere tot întreg. **Restul frezelor** se judecă pe z′: la model, pe câmpul ferestrei (fără rețea, 0, ca în lucrare); la relief,
  fereastra pusă pe grila de lucru după maxim, care dă exact maximul ferestrei (fereastra e crescătoare). **Cheile:** cheia
  locului (`modeleDeJudecat`), ascunsul și restul ținute și semnul locurilor de pe planșă țin felia (`cheieCuFelie`, în
  `src/model/fereastraFelie.ts`; fără felie, cheia de până acum). Probele întâi, văzute căzând: oracolul ascunsului
  (`test/oracles/ascunse.ts`) primește fereastra, scrisă din ADR; pe hârtie, sub borul unei ciuperci (6, 2 și 0 mm pe trei
  felii, suma lor cât aerul întreg); pe rețele la întâmplare, ca oracolul, iar trei felii lipite dau aerul întreg; benzile și
  workerul; judecata locului pe două ciuperci (ariile și volumele inelelor, pe hârtie, și restul pur pe z′); relieful cu o groapă
  (deasupra podelei, nimic; toată grosimea, ca întregul); cheile; e2e (`model3d.inaccesibil.spec.ts`): ciuperca cu blocurile,
  tăiată în două felii de 7 mm, are inelul de 384 mm² cu 1 152 și 1 920 mm³ (pe codul de dinainte, 3 072 pe felie), iar prea
  îngustul e altul pe fiecare felie. Otrăvurile `21.C-c4.py`, 19 / 19 (17 unitare și două în browser; E02, cheia locului fără
  felie, scăpase întâi: proba nu cerea prea îngustul celei de-a doua felii), plus martorul. Pornirea neschimbată (116,1), totalul
  +0,2 kB (1 141,7 / 1 200).
- **21.C↑d-1** (09.12): offsetul trece de segmentele foarte scurte, aproape coliniare. Felia 21.C↑d s-a împărțit: generatorul
  plăcii a găsit întâi un refuz. Pe o semisferă de rază 54, conturul feliei a doua (izolinia de la 18 mm, pe celula de 0,25 mm)
  are segmente de 1–2 µm, aproape coliniare cu vecinii lor; cavalier pune acolo un semicerc fals, la 0,022 mm în afara curbei de
  nivel, iar garda offsetului (`verificaIesire`, toleranța 0,002 mm) refuza exteriorul, deci felia nu se putea exporta. A treia
  încercare (`src/geom/offset.ts`) decalează intrarea fără vârfurile acelea (un segment vecin sub 0,01 mm, vârful la cel mult
  1e-4 mm de coarda vecinilor, cel puțin trei vârfuri rămase) și judecă ieșirea față de intrarea întreagă; vine doar după cele două
  încercări de până acum, deci tot ce trecea iese octet cu octet ca înainte. Probele întâi, văzute căzând
  (`test/unit/geom.offset.garzi.test.ts`): un cerc cu un segment de 1 µm, decalat la 3, −3 și 1,5 mm; trei segmente scurte;
  un contur care trecea iese la fel, iar o crestătură adevărată rămâne. Otrăvurile `21.C-d1.py`, 4 / 4, plus martorul. Pornirea
  neschimbată (116,1), totalul +0,5 kB (1 142,2 / 1 200).
- **21.C↑d-2** (09.12): fișa plăcii feliilor (placa 21, `docs/etape/placa-21.md`), fără mașină. O cupolă (un elipsoid de
  rotație: baza Ø40, înălțimea 54) din trei foi de MDF 18, câte o felie pe foaie, cu găurile de centrare Ø6, pe drumul
  aplicației (`test/placi/placa-21/genereaza.ts`): rețeaua la celula de 0,25, rolul „Model 3D”, „Taie în felii…” după grosimea
  foii, exportul fiecărei foi. Cupola e îngustă ca placa să țină ~3 h 29 min pe GRBL 1.1h din fabrică (o semisferă de rază 54
  ar fi ținut ~13 h). Cotele prezise de oracolul simulării (`test/unit/placa21.test.ts`): platourile ies cu câteva zecimi mai
  late decât pe hârtie (câmpul conservativ pe pereții abrupți), deci fundul fiecărei felii stă pe platoul celei de dedesubt, cu o
  treaptă de cel mult 0,3 mm pe o parte; pe fiecare felie și în stivă, nicăieri sub model; pasul pe material cel mult 3; găurile
  aceleași pe toate foile. **Găsit:** urechile conturului au doar grosimea pielii (0,5 mm, cel mult 0,8), fiindcă degroșarea a
  coborât lemnul din jurul conturului la piele înaintea lui; fișa cere bandă dublu adezivă, iar reparația (degroșarea și
  finisarea nu ating locurile urechilor; sau fără urechi pe felii; sau pielea mai groasă când sunt urechi) e întrebarea 7 de mai
  jos. Otrăvurile `21.C-d2.py`, 13 / 13, plus martorul.
- **21.C↑e** (10.12): urechile feliei, neatinse de degroșare și finisare (întrebarea 7, a). Conturul exterior al feliei are
  patru urechi la locuri alese (ADR 0211), la (k + ½) / 4 din lungimea lui (`locuriUrechi`, `src/cam/feliiPiese.ts`), deci
  documentul le poartă și lucrarea le știe. Pentru CAM-ul reliefului, fiecare ureche e un **culoar** (`ObstacolRelief`,
  `src/cam/reliefFinisare.ts`): de la locul ales, dus pe drumul frezei conturului, spre afară, lung cât diagonala foii, cu raza
  W / 2 + Ø / 2 + 0,5 în jurul segmentului și cu vârful la vârful urechii; CL-ul lui, pentru freza cotei, e vârful minus urcarea
  frezei la distanța de la culoar, până la raza lui plus raza frezei (la degroșare, cu R + a, ridicat cu adaosul). Culoarul, nu
  doar un cilindru: lemnul urechii trebuie să ajungă la foaia întreagă, altfel ar sta pe o insulă înconjurată de piele. Doar pe
  o degroșare sau o finisare a unui relief ori model cu `felie`, și doar din profilele exterioare ale aceleiași piese și
  instanțe (`urechiFeliei`, `src/cam/job.ts`); fără felie sau fără urechi alese, programul de azi, octet cu octet (CAM-ul fără
  obstacole nu se schimbă). **Probele întâi:** pe oracolul 3D independent, cu culoarul ca prisme înscrise adăugate modelului,
  nicio scobitură, iar martorul (fără ureche, sau doar cu cilindrul de la capăt) le scobește; pe hârtie, plata Ø6 stă la vârf
  până la raza + R de segment și coboară la fund departe; degroșarea lasă adaosul peste ureche; cotele date de bazinul cotelor
  primesc aceleași urechi (`reliefFinisare.urechi.test.ts`). **Placa 21:** urechile au 2 mm (vârful la −16) pe toată
  lățimea fantei, pe vârful lor plat (palierul de 8 mm minus raza frezei de pe flancuri, de fiecare parte: 2 mm în lung, ADR
  0028), iar culoarele de pe diagonale ajung în colțurile cutiei: fișa nu mai cere bandă. **Stiva** (`felii.piese.test.ts`):
  feliile fără urechi dau tot semisfera tăiată dintr-o bucată; cu urechi, lemnul e peste tot cel puțin cât fără ele, iar unde
  e mai mult, niciodată peste vârful urechii plus creasta bilei între două linii, R − √(R² − s²). Lângă urechi, în piesă, poate
  rămâne lemn peste model cel mult până la vârful urechii (un umăr de cel mult W / 2 + 0,5 spre piesă), de scos la șlefuire.
  Otrăvurile `21.C-e.py`, 14 / 14, plus martorul.
- **Recenzia lotului** (14.12, recenzentul separat al sesiunii principale, pe `27c69a59`): trei lucruri importante, reproduse cu
  scenariile lui, reparate cu probele întâi (`test/unit/felii.urechi.test.ts`, `culoarFelie.test.ts`), plus trei mărunțișuri.
  - **21.C↑f:** palierul urechilor e `latimeUrecheFelie` = max(8, Ø + 2) (`src/cam/feliiPiese.ts`): lucrarea refuză o ureche mai
    îngustă decât freza (puntea ține grosimea doar pe W − D, ADR 0028), deci cu plata degroșării Ø10 o semisferă dădea trei felii
    din trei refuzate. Până la Ø6, 8 mm, ca înainte.
  - **21.C↑g:** `urechiCareIncap` decalează conturul cu Ø / 2, ca lucrarea, și ia cele mai multe urechi, până la patru, ale căror
    locuri, la distanțe egale pe contur, trec de regula ei pe drum (între centre cel puțin W / 0,9, `urecheCareNuIncape`); pe o
    buclă prea scurtă și pentru una, niciuna (conturul se taie fără urechi). Conul de 40 feliat la 18: vârful are acum mai puține
    urechi și iese la export.
  - **21.C↑h:** culoarul se oprește înainte ca discul lui să intre în altă insulă a feliei (contururile profilelor aceleiași
    piese și instanțe, exterioarele și golurile, citite par-impar, deci un inel poate înconjura urechea) sau, după ce a ieșit,
    înapoi în a lui (un contur concav): `lungimeCuloar` (`src/cam/culoarFelie.ts`, pur),
    pe pași de 0,25 mm, cu o margine de jumătate de pas (distanța e 1-lipschitziană, deci niciun disc al culoarului nu intră în
    insulă). Dincolo de cutia insulelor, culoarul merge cât diagonala foii, ca înainte (placa 21, octet cu octet). O insulă mai
    aproape de ureche decât raza culoarului lasă doar discul urechii: acolo, umărul poate intra în ea cât raza minus distanța.
    Cupola cu un inel plat în jur: pe inel, lemnul e acum cel fără urechi (înainte, −8,08 în loc de −8,48). Golurile insulei
    urechii nu sunt alte insule: pe un inel subțire (golul la 6 mm de drum, sub raza culoarului), culoarul trece de disc.
    Otrăvurile `21.C-f.py`: 17 / 17 (H07, golurile luate drept altă insulă, scăpată întâi, prinsă de proba inelului subțire).
  - **Mărunțișurile:** (4) măsura reliefului pe felie rămâne felia 21.C↑c-5, după lot (spusă de sesiunea principală); (5) §2
    precizat mai sus, iar nota din panou spune acum că conturul nu se reface după o schimbare a modelului; (6) doar urechile
    „alese pe desen” se ocolesc: cu alte locuri, exportul avertizează o dată pe tăietură (`urechiFeliei`, `src/cam/job.ts`).
- **Recenzia reparațiilor** (15.12, recenzentul separat al sesiunii principale, pe `49777408`): un lucru important și patru
  mărunțișuri la culoar (al doilea, la gardă, e în ADR 0395).
  - **21.C↑h-2:** într-o fantă a insulei urechii mai îngustă decât 2 · (raza + banda) + pas (cu banda din 21.C↑h-3; la Ø6,
    cu bila Ø6 a finisării, 2 · (7,5 + 3) + 0,25 = 21,25 mm, de pildă între degetele unei mâini), discul nu ieșea niciodată din
    insulă, deci verificarea de după ieșire nu pornea, iar culoarul trecea prin brațul opus până la L. Acum, înainte de ieșire, culoarul se oprește când distanța discului la
    insula urechii începe să scadă: pe tot culoarul dinaintea ieșirii, discul nu intră în insula urechii mai adânc decât discul
    urechii. Între brațe paralele distanța rămâne aceeași, deci un culoar de-a lungul fantei iese pe gura ei, ca înainte.
    Probele întâi (`culoarFelie.test.ts`: fanta de 10 la Ø6 și de 20 la Ø10, roșii pe codul de dinainte cu 300 și 400 în loc de
    2 și 5). Otrăvurile `21.C-h2.py`: 3 / 3 (K04, practic echivalentă, scoasă).
  - **21.C↑h-3:** (3) insulele de ocolit scot acum toate contururile aceluiași element (`idLume`), nu doar tăietura urechii: cu
    încă un profil exterior pe același contur, conturul propriu intra printre celelalte, iar culoarele ieșeau 0. (4) Un culoar
    oprit înainte de foaia întreagă (lângă altă insulă sau într-o fantă a piesei) se spune o dată pe tăietură: urechea ține piesa
    de o fâșie înconjurată de piele. (5) Măsurat întâi, cu simularea, pe cupola cu inel: degroșarea și finisarea țin freza sus
    cât vârful ei e la cel mult raza ei de culoar, deci cu discul oprit la jumătate de pas de cealaltă insulă rămâneau până la
    0,52 mm de lemn peste model, pe o fâșie de ~1,75 mm (bila Ø6). Oprirea ține acum și o **bandă**: raza celei mai mari freze a
    reliefului de pe piesă (din 21.C↑h-4, a finisărilor; mai jos), aceeași pentru toate operațiile, ca degroșarea și finisarea să aibă același culoar; pragul ei ține și
    de insula urechii. Pe inel, de la o jumătate de celulă de margine, nu mai rămâne nimic (sub 0,001 mm); în trecerea grilei
    (celula 0,5), piciorul peretelui se schimbă cu cel mult 0,1 mm, sub fața inelului (degroșarea ridicată lângă inel, peste
    piele). Pe o margine înclinată, freza atinge suprafața și la o rază de centrul ei; măsurat pe un inel cu marginea înclinată
    pe 1, 1,5, 3 și 6 mm, tot nimic, fiindcă lângă margine modelul e jos, iar ridicarea frezei ajunge acolo sub el. Adaosul
    degroșării nu intră în bandă: o poziție ridicată a frezei plate e acoperită de vecinele ei neridicate (otrava care îl scotea
    a scăpat, deci a ieșit din cod). Placa 21, octet cu octet (o singură insulă pe felie, convexă). Probele întâi
    (`felii.urechi.test.ts`). Otrăvurile `21.C-h3.py`: 6 / 6.
- **Recenzia lui 21.C↑h-2 și 21.C↑h-3** (15.12, același recenzent, pe diferența `49777408..06c00adf`): nimic important, două
  mărunțișuri și o observație, în 21.C↑h-4.
  - **Toleranța:** oprirea dinaintea ieșirii avea o toleranță absolută (1e-9), care se aduna: brațe aproape paralele (contururile
    din marching squares, un zigzag de 0,01 mm, latura unui L aproape verticală) opreau culoarul degeaba. Acum se oprește doar
    când distanța scade sub cea de la ureche sau cu mai mult de un pas sub cea mai mare de până atunci; în fanta îngustă, discul
    nu ajunge mai aproape de brațul opus decât urechea. Comentariile spun pragul cu banda (mai sus).
  - **Banda, din frezele finisării** (observația): raza celei mai mari freze a finisărilor piesei, iar a degroșărilor doar pe o
    piesă fără finisare. Finisarea vine după degroșare și pornește de la fața plăcii (ADR 0313 §8), deci taie ce lasă degroșarea
    ridicată în afara benzii ei. Măsurat cu simularea, cu degroșarea plată Ø10 și finisarea cu bila Ø6: pe marginea unui inel de
    la raza 32, nimic peste model; o insulă aflată la 15,5 mm de axa unui culoar nu-l mai oprește (cu banda degroșării se oprea
    după 13 mm, cu avertismentul). Doar cu degroșarea, banda ei e nevoie: cu banda zero rămâneau 0,5 mm peste suprafața ei pe
    marginea inelului. Probele întâi (`culoarFelie.test.ts`, `felii.urechi.test.ts`). Otrăvurile `21.C-h4.py`: 8 / 8.
  - **Găsit la măsurătoare, rămas:** discul urechii însuși poate atinge altă insulă (cu degroșarea plată Ø10, urechile au 12 mm,
    raza 11,5; o cupolă de rază 10 cu drumul la 15 ajunge până la raza 26,5, iar un inel de la raza 26 primește 0,53 mm de lemn
    peste model pe marginea lui). Culoarul are atunci lungimea 0, iar avertismentul culoarului oprit se dă, dar nu spune lemnul
    lăsat pe insula vecină. Nu ține de bandă (la fel cu oricare); propus ca felie separată.
- **21.C↑i** (15.12, varianta a a propunerii; b, urechea tăiată la golul dintre insule, a devenit 21.C↑j, mai jos): **discul
  urechii peste altă insulă, spus cu lemnul rămas.** Programul nu se schimbă; exportul spune, o dată pe tăietură și pe insulă,
  câte urechi alese ajung acolo și cât lemn rămâne peste model, cel mult N mm, rotunjit în sus: „pe o felie, 4 urechi alese ajung
  peste insula …: acolo rămân cel mult 0,50 mm de lemn peste model; mută-le pe desen mai departe de ea”.
  - **De unde vine N:** din programul ieșit, nu din geometrie. Pe punctele celorlalte insule (regiunea par-impar a contururilor
    lor, ca la culoar: un inel e conturul lui de afară și golul lui, chiar dacă sunt două tăieturi) la cel mult raza + 2 · banda
    de discul sau culoarul urechii (freza lucrează sub vârf până la raza ei, iar urma ei încă o rază), suprafața traseului cu toate
    urechile se compară cu a aceluiași traseu fără urechile tăieturii (cu celelalte). Suprafața într-un punct e cel mai jos punct
    al frezei deasupra lui, pe pozițiile ei din ultima trecere, eșantionate din 0,1 în 0,1 mm (`lemnLasat`, în
    `reliefFinisare.ts`). Așa lemnul ținut de urechile insulei însăși (care ocrotesc și o bucată din ea, ADR-ul de mai sus) nu
    intră în socoteală.
  - **Pe ce operații:** pe finisările piesei, care pornesc de la fața plăcii și taie tot ce lasă degroșarea deasupra lor; fără
    finisare, pe degroșări (aceeași regulă ca a benzii). Cu mai multe, cel mai mare lemn.
  - **Marginea:** doar punctele la cel puțin o celulă a reliefului înăuntrul insulei. Pe margine, conturul (din celule) și
    relieful nu cad exact unul peste altul, iar acolo lemnul e la piciorul peretelui, nu peste model (inelul de la 32: 0,11 mm
    acolo, pe pielea din gol; simularea dă același lucru).
  - **Pragul:** 0,01 mm, cât creasta măsurată a bilei între pași.
  - **Măsurat:** inelul de la raza 26 (degroșarea Ø10, finisarea cu bila Ø6): simularea dă 0,50 mm peste suprafața fără urechi,
    de la o celulă înăuntrul inelului (0,53 de la un sfert de milimetru, pe piciorul peretelui); avertismentul spune cel mult
    0,50. Inelul de la 27, dincolo de disc, doar în urma bilei ridicate lângă el: simularea 0,26, avertismentul 0,27. Inelul
    de la 32 și insula de lângă culoar: nimic.
  - **Găsit la probă:** pe insula mică de lângă culoar (proba lui 21.C↑h-4) rămân 0,53 mm peste model, dar de la urechile
    insulei însăși, nu de la culoar: discul unei urechi ocrotește lemnul până la raza ei minus raza frezei înăuntrul piesei, iar o
    insulă de rază 3 e acolo toată. E regula de mai sus (urechea ține piesa); nu se spune.
  - Probele întâi (`felii.urechi.test.ts`: lemnul spus față de simulare, pe inelul de la 26 și pe cel de la 27, amprenta
    programului luată pe codul de dinainte, doi martori). Otrăvurile `21.C-i.py`: 9 / 10, plus martorul; I01 (măsurat și pe
    degroșare) e practic echivalentă: lemnul degroșării ridicate e cel mult cel al finisării, plus o fâșie cât adaosul pe care
    finisarea o taie.
- **21.C↑c-5** (15.12, la cuvântul sesiunii principale, după unirea 256): măsura reliefului pe felie. Blocul „Suprafața, volumul
  și greutatea” din panou (ADR 0325 §7) măsura pe o felie modelul întreg, cu fața la vârful lui: pe cupola de 54 din trei foi
  de 18, fiecare felie avea volumul cupolei întregi.
  - **Ce se măsoară acum:** pe o felie, valorile sunt z′ = `fereastraFelie` (aceeași funcție ca lucrarea), iar celulele pline
    sunt urma feliei, z ≥ jos + `EPS_FELIE`, cum o desenează conturul ei (`masuraReliefFelie`, `src/relief/masura.ts`, în
    workerul reliefului, cererea `masura` cu `felie`). Fața plăcii e la vârful ferestrei, ori la planul zero al finisării
    feliei (fundul ei, §2): volumul, suprafața și lemnul scos sunt ale feliei; lemnul scos, pe toată grila, ca înainte. Un strat
    măsurat singur trece prin aceeași fereastră. Panoul spune felia. **`EPS_FELIE` stă acum lângă fereastră**
    (`src/model/fereastraFelie.ts`, reexportat din `src/cam/felii.ts`): workerul reliefului îl ia fără conturul feliei.
  - **Fără felie, aceleași numere, octet cu octet** (`relief.masura.test.ts`, neschimbat, și martorul din proba nouă).
  - **Proba întâi** (`relief.masura.felie.test.ts`): pe hârtie, celulele din jurul ferestrei (golul, fundul, jos + ε / 2, jos + 2ε,
    peste fereastră) și placa plată; pe cupola Ø40 × 54 din planul feliilor de 18, suma volumelor și a lemnului scos ale celor
    trei felii e a modelului întreg tăiat la vârf, iar aria fiecărei felii e urma ei; în worker, felia și straturile ei.
    În browser (`felii.spec.ts`, relieful cu jumătatea albă la 5 mm, în felii de 2 mm): felia de jos are 1 024 mm² și 2,05 cm³
    (relieful întreg: 2 048 mm² și 5,12 cm³), felia de sus 1,02 cm³.
  - Programul, documentul și serverul, neatinse. Otrăvurile `21.C-c5.py` (rezultatul, în fișa etapei 3).

- **21.C↑j** (15.12, varianta b a lui 21.C↑i; la răspunsul owner-ului, transmis de sesiunea principală: „Fă și varianta b”):
  **urechea tăiată la golul dintre insule.** Mișcă mașina: oracolul a fost scris înaintea codului, iar proba pe mașină, întâi în
  aer, e a owner-ului, după unire.
  - **Ce face urechea la gol.** Cilindrul unei urechi alese (discul cu culoarul, S) ocrotește doar partea lui din gol, S \ I,
    cu I regiunea par-impar a celorlalte insule ale feliei (aceeași ca la culoar și la măsura lui 21.C↑i). În gol, degroșarea
    și finisarea nu coboară sub vârful urechii, ca până acum. Pe insulă, unde freza e la cel puțin raza ei de partea din gol,
    lucrează ca fără urechi.
  - **Ce rămâne pe insulă.** O fâșie lângă partea din gol a urechii, cel mult cât raza frezei cotei (la finisare, raza frezei;
    la o degroșare fără finisare, raza frezei plate plus adaosul), plus cel mult 0,15 mm, mai jos: freza nu poate tăia marginea
    insulei fără să atingă urechea. Lângă gol, lemnul fâșiei ajunge aproape la vârful urechii. Avertismentul din 21.C↑i o spune,
    cu N-ul măsurat din program, la fel ca acolo.
  - **Când se aplică.** Doar pe urechile al căror cilindru intră pe altă insulă (`urecheTaiata`, `src/cam/urecheTaiata.ts`, dă
    null altfel). Celelalte urechi, octet cu octet. Martorii, cu amprentele luate pe codul de dinainte: inelul de la 27
    (discul se oprește la 26,5, iar pe inel ajunge doar urma bilei), inelul de la 32 și insula de lângă culoar; placa 21, cu aurul
    ei.
  - **Ce nu se schimbă.** Urechea însăși (lățimea, vârful, culoarul), urechile insulei proprii, profilele, documentul (fără câmp
    nou) și pornirea (geometria stă în modulul nou, adus doar de `job.ts`; `reliefFinisare.ts` primește doar bucățile).
  - **Distanța, în `distantaUreche`** (`reliefFinisare.ts`). Dacă punctul cilindrului cel mai apropiat de segmentul frezei e în
    gol, distanța e a cilindrului, exact, ca până acum. Altfel e distanța până la marginea lui S \ I: marginea cilindrului din
    afara insulelor (bucățile cu mijlocul în afara lor), plus marginea insulelor dinăuntrul lui, tăiată exact la cilindru
    (21.C↑j-2, mai jos). Marginea e eșantionată în bucăți de cel mult 0,05 mm, doar cu + − × ÷ √: arcele prin împărțirea
    bulge-ului, cubicele prin de Casteljau. Din distanță se scad două bucăți. Rezultatul nu e niciodată mai mare decât distanța
    adevărată (freza nu intră în lemnul din gol), pe insule din linii, cum sunt contururile feliilor; la arce și cubice, afară de
    golurile mai subțiri decât săgeata unei coarde (21.C↑j-3, mai jos) și e cel mult cu trei bucăți (0,15 mm) mai mic (două scăzute anume, plus o
    jumătate de bucată a cilindrului ținută pe insulă, lângă trecerea dintre ele); cu atât ține freza fâșia mai lată.
  - **Măsurat.** Inelul de la 22 (degroșarea Ø10, finisarea cu bila Ø6), cu discul intrat 4,5 mm pe inel:
    - de la raza 25,5 încolo, inelul se taie ca fără urechi (cu 21.C↑i, rămâneau 0,5 mm până la 26,5, plus urma);
    - în gol, pe tot discul fiecăreia dintre cele patru urechi (din 21.C↑j-2; înainte, doar pe axe), relieful lasă vârful urechii;
    - fâșia: simularea dă 0,45 mm, exportul spune 0,49;
    - nicio mutare a degroșării sau a finisării nu taie peste pasul de 4 mm, pe materialul simulat.

    Inelul de la 26: 0,43 măsurat, 0,47 spus (cu 21.C↑i, 0,50). Discul intră doar 0,5 mm pe el, deci fâșia ține aproape tot.
  - **Găsit la probă, rămas.** Pe aceste inele apropiate (22 și 26), profilul golului inelului (Ø10, drumul la 17, respectiv la
    21) taie prin foaie peste partea din gol a urechilor cupolei: lemnul urechii, ținut de relief, e tăiat apoi de profilul altei
    insule, deci cupola nu mai e ținută de foaie. Nu ține de varianta b (era la fel cu 21.C↑i). Dacă proba urechilor la export
    (11.3↑c, piesele desprinse) o spune pe felie nu s-a verificat aici; e o întrebare separată.
  - Probele întâi (`urecheTaiata.test.ts`: distanța pe hârtie, pe un pătrat, pe un cerc din arce și din cubice, pe o insulă
    abia intrată în cilindru, și față de o căutare densă; `felii.urechi.test.ts`: inelul de la 22 pe simulare, inelul de la 26
    cu programul schimbat, martorii cu amprentele lor). Otrăvurile `21.C-j.py`: 13 / 13, plus martorul.
- **21.C↑j-2** (15.12, recenzia independentă a lui 21.C↑j, făcută de un agent separat al sesiunii principale; în cod nu găsise
  nimic important). Mișcă mașina doar prin a doua reparație, mai jos; probele, scrise întâi.
  - **Golul de referință, pe hârtie.** Căutarea densă a probei lua golul din `peInsula` al codului verificat, deci o greșeală în
    mulțimea insulelor (M04: un contur aflat cu totul în cutia cilindrului, uitat) strica la fel și codul, și referința:
    distanța ieșea cu până la 4,2 mm peste cea adevărată, iar proba trecea. Acum golul e socotit în probă, din forme
    (dreptunghiul fără cercul golului), cu un caz nou: un gol al insulei și o insulă mică, amândouă cu totul în cilindru.
  - **Marginea insulei, tăiată exact la cilindru.** Cu regula de până acum (bucățile insulei ținute până la o bucată în afara
    cilindrului, după mijloc), o insulă care îmbracă cilindrul pe dinafară la sub 0,05 mm își punea marginea de afară drept
    margine a golului: pe insula din cilindru, distanța ieșea până la 8 mm sub cea adevărată (lemn în plus, nu mai puțin).
    Recenzia propusese doar mijlocul în cilindru (`d <= r`); proba a găsit că nu ajunge: pe o margine în zigzag mai deasă decât
    o bucată, cu dinții chiar pe mijloacele bucăților cilindrului, toate bucățile cad, iar distanța iese cu 9 mm **peste** cea
    adevărată. Acum fiecare bucată a insulei se taie exact la cilindru (distanța la segmentul urechii e convexă pe bucată:
    minimul prin împărțirea în trei, capetele prin înjumătățire, doar + − × ÷ √), deci rămâne partea ei din cilindru (la
    precizia înjumătățirii; lărgit cu 1e-6 din 21.C↑j-3). O greșeală a tăierii mai mică decât o bucată ar fi acoperită de marja
    celor două bucăți, deci probele n-o văd: garanția e pe distanță, nu pe fiecare bucată. Programul inelului de la 26 se schimbă (amprenta nouă); martorii (inelele de la 27 și 32, insula de
    lângă culoar), placa 21 și fâșiile măsurate (0,43 / 0,47 și 0,45 / 0,49), neschimbate.
  - **Arcul cu bulge-ul uriaș.** La |β| peste ~1,3e154, β² iese infinit, iar arcul se punea ca o singură coardă (un cerc al
    insulei pe o coardă minusculă nu mai intra în cilindru). Acum jumătățile se fac cu forma fără pătrat, ca în
    `cerculArcului`. Feliile dau doar linii, deci nu apărea în practică.
  - **Fără `Math.hypot` în urechea tăiată.** `urecheTaiata.ts` și textul lui `distantaUreche` socoteau lungimile cu
    `Math.hypot`, pe care regula de determinism a reliefului o interzice (poate diferi între motoare), iar `ceil(hypot / h)`
    alegea numărul bucăților. Acum `Math.sqrt`, cu o plasă pe sursă în probă. `distSegmente` (prin `distPunctSegment`), comun cu
    cotele reliefului și chemat și de `distantaUreche`, rămâne pe `Math.hypot`: mutat, ar schimba amprentele tuturor reliefurilor;
    Node și Edge (V8) dau aceleași valori, deci amprenta nu e în pericol.
  - **Fâșia la degroșare** (mai sus, „Ce rămâne pe insulă”): fără finisare, raza cotei e a frezei plate plus adaosul.
  - **Proba inelului de la 22**, pe tot discul fiecărei urechi din gol, nu doar pe axe: o parte ocrotită mai îngustă lateral
    trecea pe axe (otrava J20).
  - **Cutia lui S ∩ I** (comentariul tipului `UrecheTaiata`): o intrare a insulei în cilindru mai mică decât o bucată poate
    rămâne în afara ei, iar acolo punctul e luat drept gol, deci ocrotit; direcția e cea sigură.
  - **Timpul**, măsurat: un relief de 244 × 244 mm (cupola, inelul de la 22 până la 120, cu marginea golului netedă sau
    unduită), degroșarea Ø10 și finisarea cu bila Ø6 la pasul 0,5: programul feliei, 13,5 s cu urechea tăiată, 14,0 s fără
    (12,2 / 12,5 cu marginea unduită); urechea tăiată nu se vede în timp, deci nu s-a decupat eșantionarea la cutia cilindrului.
  - Generatorul probelor e mulberry32 (cel de dinainte trecea de 2^53 și degenera). Otrăvurile `21.C-j.py`: J14–J20 noi, plus
    J09, J10, J13 mutate pe codul nou; toată lista, 20 / 20, plus martorul.
- **21.C↑j-3** (15.12, a doua rundă a recenziei independente, pe `abd98c78..38a483c7`, cu un harness al ei: ~5 900 de
  configurații, ~880 000 de distanțe, adevărul din 0,002 mm). Pentru o placă tăiată prin `job.ts`, nimic important (sub-estimarea
  cea mai mare, 0,1255); două contraexemple construite, degenerate, și mărunțișuri. Probele, scrise întâi.
  - **Marginea insulei lipită de latura cilindrului, din afară.** O insulă lipită de latură la δ sub ~1e-9 (sau care o atinge
    exact) își pierdea bucățile (`parteInCilindru` le găsea afară), iar mijloacele bucăților cilindrului erau luate drept insulă
    de raza ridicată din `inRegiune` (1e-9): golul din spatele ei rămânea fără margine. Pe un culoar la 30° (r = 2), punctul de la
    0,3 deasupra laturii primea 3,41 în loc de 0,30; zigzagul cu dinții chiar pe latură, 9,9 în loc de 1. Acum bucățile insulei
    se taie la r + 1e-6 (`LIPIRE`), mult peste ridicarea razei; distanța scade cu cel mult atât. Probele: zigzagul cu dinții la
    y = 5 și 5 + 1e-10, dreptunghiul lipit la δ = 0 și 1e-12. Amprentele (inelul de la 26, martorii, placa 21), neschimbate.
  - **Garanția, calificată.** Pe insule curbe (arce, cubice), un gol mai subțire decât săgeata unei coarde se poate pierde: când o
    insulă curbă abia intră în cilindru, iar partea aceea e gol (altă insulă o acoperă, par-impar), coardele ei rămân afară și
    lentila de gol n-are margine (recenzia: 1,2 mm peste, pe un exemplu construit; cu găuri de rază 0,003, al căror arc e o
    singură coardă, 5,8 mm). Ce se pierde e cel mult săgeata în adâncime și ~o bucată în lățime. Varianta a (aleasă, recomandată
    de sesiunea principală): „niciodată peste” ține pe insule din linii, iar **contururile feliilor sunt doar linii** (proba în
    `felii.piese.test.ts`, otrava J23). Varianta b (fiecare coardă tăiată la r plus abaterea ei) ar fi stricat sub-estimarea
    (4,6 mm pe cercurile minuscule).
  - **„E pe o insulă?” pe benzi de y** (`insuleInBenzi`): `inRegiune` trecea, la fiecare întrebare, prin toate segmentele
    insulelor din jur. Acum segmentele stau pe benzi de y (0,05 mm, cel mult 4 096), făcute o dată pe ureche, iar o întrebare
    numără traversările doar pe banda ei, cu aceeași funcție, deci același răspuns, bit cu bit (proba: 6 000 de puncte, pe linii,
    arce, cubice și un poligon des, față de `inRegiune`). Măsurat, 20 000 de întrebări: 4 000 de segmente, 14 ms față de 565;
    40 000, 22 ms față de 5,6 s; 200 000, 72 ms față de 37 s.
  - Mărunțișuri: antetul listei de otrăvuri; „nici mai mult, nici mai puțin” (mai sus) și textul despre `Math.hypot`, îndreptate.
    Otrăvurile `21.C-j.py`: 23 / 23, plus martorul (J21–J23 noi).

- **21.C↑k** (15.12, linia 3D, doar proba; programul nu se schimbă). Felia cerută la unirea lui 21.C↑j: dacă proba urechilor la
  export (ADR 0210, 11.3↑c) spune că, pe inelele apropiate, cupola nu mai e ținută de foaie.
  - **Cauza, mai largă decât urechile.** `comenziFelii` taie golurile unei insule (golul inelului) pe dinăuntru, prin foaie,
    **fără urechi**. Tot ce e în gol cade: lemnul dintre cupolă și inel și cupola, ale cărei urechi o țin doar de lemnul acela.
    Nu ține de raza inelului și nici de urechile feliei (varianta a sau b): cupola cade și cu inelul de la 40, departe de
    discul urechilor.
  - **Proba urechilor o spune.** `calculeazaExportul(…).desprinse` numește cupola (conturul din gol, la centrul ei) la inelele de
    22, 26, 27, 32 și 40; inelul ține de foaie prin urechile conturului lui de afară. Martorul, fără inel: nimic desprins.
    Proba: `felii.desprinse.test.ts`. Otrăvurile `21.C-k.py`: 6 / 6, plus martorul (K05: golul cu urechi, cupola nu mai cade).
  - **Găsit la probă, rămas: „Pune urechile unde țin” nu ajută aici.** Butonul (ADR 0211, b) e oferit pentru conturul cupolei
    (`operatiiDesprinse`), dar cu urechile „unde ține” cupola cade la fel: lemnul de care s-ar putea ține e tot în gol, deci nu
    e legat de foaie. Omul primește un buton care nu repară. Reparația mișcă mașina, deci e întrebarea 8.

- **21.C↑l** (16.12, linia 3D; **mișcă mașina**). Răspunsul la întrebarea 8: b, „Urechi pe orice gol”.
  - **Ce face.** `comenziFelii` dă fiecărui gol al feliei (profilul pe dinăuntru) urechi la locuri alese, cu lățimea și grosimea
    celor ale conturului de afară (`latimeUrecheFelie`, min(2, t / 2)). Lucrarea le taie ca pe orice urechi alese (ADR 0211).
  - **Locurile** (`urechiGol`, `src/cam/feliiPiese.ts`). Cu insule direct în gol (exterioarele din el care nu stau într-un alt gol
    din el), câte una în dreptul fiecărei urechi a unei insule: de la ureche, pe normala spre afară a insulei, până la gol
    (`inDreptul`). Normala e perpendiculara pe coarda insulei dintre punctele de la ± W / 2 de ureche: conturul vine din celulele
    reliefului, în trepte, iar „punctul golului cel mai apropiat” devia (măsurat: 2,7° pe inelul de la 32, 1,5 mm din puntea de
    2 mm a urechilor de 12 cu Ø10); cu coarda, 0,5° (0,3 mm). Într-un gol îngust, unde drumul insulei și al golului se
    suprapun, lemnul rămâne doar unde ambele tăieturi urcă, deci cele două punți trebuie să stea pe aceeași rază; într-unul lat,
    puntea insulei o ține de lemnul din gol, iar a golului, lemnul din gol de piesă. Pe drumul golului (conturul decalat cu Ø / 2
    spre interior), cele prea apropiate pleacă, pe rând, după regula lucrării (`urecheCareNuIncape`). Fără insule, ca pe un contur
    exterior: la distanțe egale, câte încap pe drumul dinăuntru (`urechiCareIncap`, cu latura „interior”). Freza care nu încape
    în gol: niciuna (lucrarea refuză oricum golul).
  - **Ocrotirea** (`src/cam/job.ts`, `src/cam/culoarFelie.ts`). Urechile golului intră în ocolirea degroșării și a finisării
    (întrebarea 7, a), cu discul lor și un culoar prin gol: `lungimeCuloar` cu `dinauntru` citește insula urechii ca tot ce e în
    afara golului, deci culoarul se oprește înainte ca discul să ajungă la peretele opus sau la o insulă din gol; celelalte
    insule sunt doar contururile din gol; cilindrul care intră pe o insulă din gol e tăiat la golul dintre ele (21.C↑j).
    Avertismentul „culoarul se oprește înainte de foaia întreagă” nu se spune pentru un gol (se oprește mereu).
  - **Costul.** Pe piesă, lângă gol, urechile golului lasă umărul discului lor, ca urechile conturului de afară pe insula lor
    (întrebarea 7, a): unde modelul e sub vârful urechii, cel mult vârful minus modelul (plus creasta frezei), pe discul urechii
    și banda frezei; dincolo, nimic. Deșeul din golurile goale rămâne și el prins, deci se scoate de mână, cu urechile rupte.
    Programul oricărei felii cu goluri se schimbă; fără goluri (feliile plăcii 21), octet cu octet ca înainte.
  - **Probele, întâi.** `felii.desprinse.test.ts`: pe inelele de 22, 26, 27, 32 și 40, nimic desprins, judecat și de proba
    aplicației, și de simulatorul independent din oracole (`test/oracles/simulare.ts`, pe fișierele exportate: lemnul de la fund,
    umplut din marginea ferestrei pe 4 vecini, ajunge la centrul cupolei, și nu doar prin piele: drumul are peste tot cel puțin
    grosimea inelului); martorul, fără urechile golului, cade la ambele judecăți (cazurile lui 21.C↑k). `felii.urechi.test.ts`:
    pe hârtie (pătrate concentrice, insule apropiate, un gol mic și unul în care freza nu încape) și pe felie (inelul de la 32:
    urechile golului pe aceeași rază cu ale cupolei, la 1°; lemnul la vârful lor în gol; pe inel, cel mult umărul, iar departe
    de urechi nimic; pe cupolă, nimic). Probele 21.C↑h–j judecă urechile cupolei pe programul fără urechile golului: amprentele
    lor rămân aceleași, deci urechile cupolei și ale conturului de afară ies octet cu octet ca înainte. `culoarFelie.test.ts`:
    culoarul prin gol, pe hârtie. Otrăvurile `21.C-l.py`; K05 din `21.C-k.py` a ieșit (reparația pe care o simula e acum regula).
  - **Limitele știute.** Normala unei urechi a insulei poate trece, până la gol, pe lângă altă insulă din el: urechea golului e
    atunci după ea, iar punțile nu se mai întâlnesc într-un gol îngust (proba urechilor la export o spune). Pe un gol cu multe
    insule, urechile lui pot fi mai puține decât ale insulelor (regula spațierii).
- **21.C↑l-2** (16.12, linia 3D; **mișcă mașina**). Reparațiile recenziei lui 21.C↑l, făcută de un recenzent separat (limita
  contului API refuză `agent.yml`), pe `a769a352`.
  - **Insula de dincolo de inel (constatarea 1, importantă).** La o ureche a golului, celelalte insule pentru cilindru (21.C↑j)
    și pentru măsură (21.C↑i) erau doar cele din gol. Discul trece însă de peretele golului cu W / 2 + 0,5 mm, plus banda: pe
    un inel subțire ajunge pe o insulă vecină, de dincolo de inel, unde nu era nici tăiat, nici măsurat (măsurat de recenzent:
    inelul 15–16, freza Ø2, un vecin la ~2,3 mm de inel; +0,19 mm pe vecin, nespus). Acum, ca la urechile de afară, insula
    urechii e inelul care ține golul: cel mai dinăuntru contur exterior care îl cuprinde (H), cu golurile lui directe (cele care
    nu stau într-o insulă dinăuntrul lui H); celelalte insule sunt tot restul, citit par-impar (`insuleDinAfaraInelului`, pur,
    în `src/cam/insuleUrechi.ts`; `alteleDisc`, în `src/cam/job.ts`). Culoarul rămâne în gol (`altele`, `dinauntru`). Pe cazul recenzentului, lemnul urechii
    golului pe vecin: 0,185 → 0 mm.
  - **Otrăvurile rămase fără ancoră (constatarea 2).** 21.C↑l schimbase codul sub zece otrăvuri vechi ale culoarului și benzii
    (G02, G04, G05, H01, A01 în `21.C-f.py`; M01, M02, M05, M06, M07 în `21.C-h3.py`), iar redenumirea din 21.C↑l-2 încă două
    (I03 în `21.C-i.py`, J01 în `21.C-j.py`); toate aduse la zi și rulate din nou. Celelalte VOID-uri din listele vechi sunt la
    fel și pe `main`: ale altor felii.
  - **Mărunțișurile.** Golul în care freza nu încape nu primește nicio ureche, și fără insule (constatarea 5; înainte, patru).
    Un gol primește cel mult `PLAFON.urechi` urechi, cât primește ușa documentului pe un element: peste el, câte una la rând, la
    pași egali (scoaterea doar mărește distanțele; o insulă rămasă fără punte o spune exportul) (constatarea 4). Golurile în
    goluri au proba lor (constatarea 3): pe o elipsă din golul unui inel, golul de afară primește urechi doar în dreptul
    inelului; fără filtrul insulelor directe, șase în loc de patru.
  - **Probele, întâi** (roșii pe codul dinainte). `felii.urechi.test.ts`: vecinul de dincolo de inel (lemnul tăiat sau spus),
    golul strâmt fără insule, plafonul pe un gol de 1 200 cu 160 de insule, golurile în goluri. `insuleUrechi.test.ts`, pe
    hârtie, regiunea „celorlalte insule”: un inel cu două goluri, o insulă cu gol în gol, inelul în golul unei rame, două profile
    pe același contur și un element compus, un gol fără inel. Otrăvurile `21.C-l2.py`.
- **21.C↑l-3** (16.12, linia 3D; **mișcă mașina**). Reparațiile celei de-a doua recenzii (un recenzent separat), pe 21.C↑l-2.
  - **Profilele dublate (constatarea 1, importantă).** Lista „celorlalte insule”, citită par-impar, ținea de două ori un contur
    cu două profile (două tăieturi, același contur). Cu o ramă dublată în jurul inelului, regiunea se întorcea: golul și inelul
    ieșeau insule, iar insula din gol și vecinul, goluri, deci urechea golului era tăiată chiar în gol (măsurat de recenzent:
    puntea de 2 mm scădea la 1 mm). Slăbiciunea era veche la urechile de afară (o ramă sau un inel dublat dădeau avertismente
    fără sens; programul ieșea același, măsurat de a treia recenzie); 21.C↑l-2 o adusese și la urechile golului, unde schimba
    tăietura. Acum fiecare contur se numără o dată pe element și
    geometrie (`faraDubluri`, `src/cam/insuleUrechi.ts`), la construcția lui `contururiPiesei` (`src/cam/job.ts`) și în regula
    inelului.
  - **Profilul exterior pus pe gol (constatarea 2).** Condiția scoasă în 21.C↑l-2 nu era de prisos: un profil exterior pe chiar
    conturul golului (al aceluiași element) poate ieși „înăuntrul” lui însuși, după vârful 0, și lua locul inelului. Acum un
    contur cu geometria golului nu poate fi inelul.
  - **Proba care nu proba (constatarea 3).** Pe cazul vecinului, lemnul rămas pe vecin e 0, deci jumătatea „se spune” a probei nu
    rula. Acum proba cere și ca puntea urechilor golului să rămână în gol (la 1 și 2 mm de perete, cel puțin 1,5 mm peste
    pielea de fără ele), ce ar prinde o ocrotire pusă pe dos.
  - **Probele, întâi** (roșii pe codul dinainte): pe hârtie, o ramă și o insulă cu două profile, un profil exterior pe gol; în
    program, rama dublată (puntea −6,94 pe codul dinainte, la vârful urechii acum) și un profil dublat pe inelul cupolei
    (aceleași avertismente cu și fără el; pe codul dinainte, „4 urechi … 1,51 mm” în loc de „2 urechi … 0,04 mm”). Otrăvurile
    `21.C-l3.py`, în 21.C↑l-4.
- **21.C↑l-4** (16.12, linia 3D). Reparațiile celei de-a treia recenzii (un recenzent separat), pe 21.C↑l-3. Programul nu se
  schimbă.
  - **Proba care nu atingea paza (constatarea 1, importantă).** Pe hârtie, profilul exterior pus pe gol venea după gol, deci
    `faraDubluri` îl scotea (cheia nu ține latura) înaintea pazei, iar otrava care scoate paza scăpa. Acum vine întâi, ca în
    ordinea de mână a tăierii, singura în care paza contează: fără ea, golul ieșea insulă, iar urechea golului, tăiată în gol.
  - **Inelul dublat (constatarea 2).** Pe cupola cu un profil dublat pe inel, programul iese octet cu octet același înainte și
    după 21.C↑l-3 (măsurat de recenzent); se schimba doar avertismentul urechilor de afară. Proba cere tăietura și avertismentele
    neschimbate de profilul dublat, iar textele care spuneau că „culoarele treceau peste inel” sunt îndreptate (culoarul se
    oprește pe distanța la contururi, care nu ține de paritate).
  - **Viteza (constatarea 3).** Cheia unui contur (`JSON.stringify` pe vârfuri) se scria din nou pentru toate contururile piesei,
    la fiecare gol cu urechi, de două ori pe calcul. Acum se ține pe contur (`WeakMap`), iar dublurile se caută pe element: pe o
    grilă de 144 de inele cu gol și insulă, 0,41 s (21.C↑l-2: 0,28 s; 21.C↑l-3: 9,4 s).
  - **Limite știute (constatările 4 și 5, mai vechi decât felia).** Un element cu un profil exterior și unul interior pe același
    contur ține doar profilul care vine întâi în ordinea tăierii: dacă e cel interior, insula lui nu e ocrotită, deci rămâne lemn
    pe ea, nespus (înainte, în ambele ordini). Un alt element exterior, cu exact geometria golului, întoarce regiunea. Amândouă
    cer contururi suprapuse puse de mână; direcția e cea sigură (lemn în plus, nu tăiat în piesă).

## Întrebările (cu recomandarea în față)

1. **Ce se feliază?** a) reliefurile și modelele 3D (recomandat: rândul e S + D); b) doar modelele 3D acum.
2. **Cum se dau feliile?** a) după grosime (implicit grosimea foii) sau după număr, la alegere în fereastră (recomandat: cum
   spune rândul); b) doar după grosime.
3. **În document?** a) un câmp `felie` pe forma reliefului sau a modelului, nedistructiv, câte o piesă pe felie (recomandat: o
   schimbare a modelului se vede în toate feliile, iar un model 3D nu se poate „coace”); b) feliile coapte ca reliefuri noi
   (doar reliefurile).
4. **Fundul feliei?** a) degroșarea și finisarea lasă pielea (0,5 mm) la fund, iar conturul se taie prin foaie, cu urechi, la
   urmă (recomandat: felia nu se desprinde în timpul finisării); b) până la fund, fără contur (piesa se desprinde singură).
5. **Centrarea la lipire?** a) găurile de centrare, la alegere, oprite implicit (recomandat); b) mereu; c) deloc.
6. **Conturul feliei?** a) socotit la „Taie în felii” și pus ca vector al piesei, editabil (recomandat); b) socotit de lucrare la
   fiecare export, din câmp (fără vector).
7. **Urechile pe felii?** (precizarea din 09.12, găsită de fișa plăcii 21: azi au doar grosimea pielii, 0,5 mm, fiindcă
   degroșarea coboară lemnul din jurul conturului la piele) a) degroșarea și finisarea unei felii nu ating locurile urechilor,
   deci urechile rămân de 2 mm (recomandat: țin felia și fără bandă; o felie a liniei, cu oracolul întâi); b) fără urechi pe
   felii, felia ținută de bandă sau de vacuum; c) pielea implicită mai groasă când sunt urechi. **Răspunsul (10.12): a** (felia 21.C↑e).
8. **O insulă în golul altei insule a feliei** (precizarea din 15.12, felia 21.C↑k: golul se taie prin foaie fără urechi, deci
   tot ce e în el cade; „Pune urechile unde țin” e oferit, dar nu repară) a) urechi pe golul unei insule, doar când în gol e altă
   insulă a feliei (recomandat: lemnul din gol ține de inel, cupola ține de lemn prin urechile ei; o felie fără insulă în gol
   iese octet cu octet ca azi; o felie a liniei, cu oracolul întâi și recenzia, apoi proba pe mașină, întâi în aer); b) urechi
   pe orice gol al unei felii (și deșeul din golurile goale rămâne prins; schimbă programul oricărei felii cu goluri; feliile
   plăcii 21 n-au); c) ca azi, doar avertismentul, cu „Pune urechile unde țin” ascuns pentru o parte care cade
   cu golul altei insule. **Răspunsul (16.12): b** („Urechi pe orice gol”; felia 21.C↑l).

## Consecințe

- O felie nouă care **schimbă câmpul** (relieful, modelul) o schimbă și pentru felii: lucrarea citește z′ prin aceeași funcție
  (fereastra), deci o schimbare a câmpului se probează și pe o felie.
- Un câmp nou al documentului ia numărul următor al schemei (cerut sesiunii principale).
- Nimic pe server; nimic în pornire (fereastra și calculul vin la cerere).
