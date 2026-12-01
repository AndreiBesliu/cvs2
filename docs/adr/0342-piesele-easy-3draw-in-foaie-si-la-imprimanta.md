# ADR 0342: Piesele Easy 3Draw în foaie și „Din Easy 3Draw” la imprimantă

**Starea:** acceptat pe 30.11.2026 de owner, în sesiunea liniei atelierului, la cele patru întrebări de la capăt: 1c
(amândouă), 2 (câte un contur pe fiecare treaptă), 3B (feliatorul de azi) și 4, **din ambele locuri** (nu doar din
fereastra Imprimanta, cum recomandase linia). Propus în aceeași zi de linia atelierului, la două cereri ale owner-ului din
30.11, scrise în sesiunea principală (registrul din `main`, cererile 5 și 7): „O sa vreau sa pot importa in foaie orice
piesa din easy 3draw ca sa o pot modifica” și „Vreau ca optiunea 'from drawing' de la printer sa aiba langa ea 'from easy
3draw'.” Feliile 3.Cs–3.Cu pornesc de aici; 3.Cs, gata pe 30.11 (secțiunea de mai jos).
**Atinge:** ADR 0166 (formele între cvs2 și extensii), ADR 0191 (piesele plate pe imprimantă), ADR 0350 (modelele 3D
importate), ADR 0160 (fereastra extensiei).

## Contextul

- **Easy 3Draw face fiecare piesă ca o plasă de triunghiuri** (motorul, `extensii/trenulet/sursa/lego/lego.ts`) și o dă azi
  doar ca STL: „Descarcă STL” și lista de printat (`piese_de_printat.zip`, cu platourile). Felierea se face în afara cvs2
  (OrcaSlicer), apoi fișierul ajunge la imprimantă cu „Trimite un fișier…”.
- **Spre desen există un drum:** `host.forme.propune(nume, date)` (ADR 0166 §C) deschide fereastra „Importă” cu „Propus de
  <extensie>”, iar nimic nu intră în desen fără „Importă”. Azi primește doar SVG și DXF (`TIPURI_FORME`); îl folosește „În
  desenul cvs2” la plăcile CNC ale trenulețului. Înapoi, „Din cvs2” (ADR 0166 §D, ADR 0288) ridică o formă din desen la o
  grosime.
- **Feliatorul cvs2 (ADR 0191, `src/cam/feliere/`) feliază doar piese plate:** contururi ridicate la o înălțime, cu trepte
  care doar scad în sus (pe stratul k, piesa minus treptele terminate sub el). Fără punți, console sau suport. ADR 0191 a
  respins un feliator de modele STL, cu „Se redeschide dacă … owner-ul vrea și modele 3D în cvs2”: cererea a doua e acel
  cuvânt, cel puțin pentru piesele lui Easy 3Draw.
- **cvs2 citește deja STL-ul** (`src/model3d/stl.ts`, ADR 0350, în `main`). Modelul pus pe planșă (forma `model`) e pe PR-ul
  liniei „3D din modele” (`AndreiBesliu/cvs2#111`, felia 20.1↑c-7), neunit; tăierea lui (20.1↑d), nepornită.
- **Piesele atelierului (45 de tipuri) se împart, pentru ambele cereri, în două:**
  1. *în trepte:* fiecare strat stă în întregime pe cel de dedesubt. Probabil decorațiunile de Crăciun (fulgul, steaua,
     brăduțul plat, globul, ornamentul cu nume), rotița, cama, coroana, roata conică pe fața mare, roata cu palete;
  2. *cu goluri dedesubt, punți sau console:* cărămizile și plăcile cu locașuri, grinzile Technic, cadrul (puntea de peste
     gol), elicele, fulia, roata conică dublă, melcul, șenila, brăduțul LEGO.

  Lista de mai sus e estimarea liniei; cea exactă o dă proba pe mostrele fiecărui tip (felia 3.Cs de mai jos).

## Propunerea

Amândouă cererile au nevoie de același lucru: **secțiunile orizontale ale plasei unei piese**. O secțiune la înălțimea z e
conturul piesei tăiate acolo; secțiunile la rând, egale, fac o treaptă. Recomandarea liniei: **un singur modul în cvs2**
(`src/model3d/sectiuni.ts`, pur), care primește un STL (citit de `stl.ts`) și dă secțiunile, treptele și conturul văzut de
sus. Plugin-ul trimite STL-ul pe care îl face deja; cvs2 nu primește cod din plugin (regula `cvs2-fara-extensii`), iar
plugin-ul nu ia cod din cvs2 (`extensia-doar-api`). Același modul servește și orice STL importat, nu doar piesele Easy 3Draw.

### Cererea 1: piesa în foaie, ca s-o modifici

- **a) Ca vectori (recomandat acum).** „În desenul cvs2”, lângă „Descarcă STL” al piesei, trimite STL-ul prin
  `forme.propune` (`TIPURI_FORME` primește `stl`). Fereastra „Importă” întreabă ce iese din el:
  - *câte un contur pe fiecare treaptă* (implicit pentru piesele în trepte): un ornament cu nume în relief dă conturul
    plăcuței și conturul literelor, cu înălțimea în numele grupului; în foaie, ele se taie apoi pe CNC ca orice vector
    (literele ca buzunar sau V-carve);
  - *conturul văzut de sus* (umbra piesei);
  - *secțiunea la o înălțime* aleasă (de pildă, prin mijlocul unei cărămizi).

  Vectorii se editează ca oricare altul; cercurile vin ca linii scurte, iar „Convertește → Arce” (10.3↑d) le face arce.
  **Ce se pierde:** parametrii piesei. Odată în foaie, ea e desen; trimisă înapoi prin „Din cvs2”, e o formă liberă, nu
  rotița cu 24 de dinți.
- **b) Ca model 3D.** Același STL, ales în „Importă” ca model (forma `model`, ADR 0350): piesa întreagă, așezată, rotită și
  scalată pe foaie, apoi sculptată (20.1↑d). Nu se editează ca vectori. Vine singur, fără muncă în plus, când „3D din modele”
  unește 20.1↑c-7 (`AndreiBesliu/cvs2#111`) și primește STL-uri prin `propune`.
- **c) Amândouă**, alese în „Importă”: a acum, b când e gata. **Recomandarea.**

### Cererea 2: „Din Easy 3Draw” lângă „Din desen…” la imprimantă

- **B) Feliatorul de azi, pe treptele plasei (recomandat).** În fereastra Imprimanta, „Din Easy 3Draw…” stă lângă „Din
  desen…”. Ia lista de printat din Easy 3Draw (cu numărul de bucăți), face treptele fiecărei piese cu modulul de mai sus și
  le dă feliatorului de azi (ADR 0191), cu aceleași calități, materiale, pauze la strat și „Trimite la imprimantă”. Piesele
  cu goluri dedesubt, punți sau console nu intră: dialogul le arată cu motivul („puntea de la 5,4 mm”) și cu „Descarcă STL
  pentru OrcaSlicer”. O treaptă care iese peste cea de dedesubt cu cel mult jumătate din lățimea liniei trece (peretele
  stă pe jumătate pe stratul de jos), iar una mai mare e consolă.
- **A) Un feliator întreg**, cu punți, console și suport. Redeschide de tot ADR 0191: toate piesele și orice STL, dar e
  partea grea a unui feliator (suportul și punțile care să iasă ca la OrcaSlicer, măsurate pe K1C). **Recomandarea:** o
  decizie separată, după B și după câteva tipăriri.
- **C) Fără feliere în cvs2:** „Din Easy 3Draw…” doar descarcă STL-urile, iar felierea rămâne în OrcaSlicer. Ieftin (o
  jumătate de felie), dar nu e ce s-a cerut; rămâne drumul pentru piesele pe care B nu le primește.

**Cum ajung piesele (pentru B):** butonul din fereastra Imprimanta (cum ai cerut) cere lista de printat de la Easy 3Draw, dacă
e deschis (fereastra extensiei se ascunde, dar cadrul ei merge mai departe, ADR 0160). Dacă e închis, îl deschide la lista
de printat, cu „Trimite la imprimantă” la vedere; dacă nu e instalat, duce la biblioteca extensiilor. Plugin-ul primește
permisiunea nouă `imprimanta` („Trimite piese la imprimantă”), cu locul ei în `ORDINE_SENSIBILITATE`, după `forme`; nu vede
imprimanta, starea ei sau fișierele din ea, doar trimite plase spre dialog, unde omul alege și apasă. **Cu răspunsul 4
(din ambele locuri),** lista de printat din Easy 3Draw are și ea „Trimite la imprimantă”: cvs2 trece în fereastra
Imprimanta, cu același dialog deschis pe piesele trimise.

## Feliile (cu răspunsurile owner-ului)

| Felia | Ce face | Unde | Cât |
|---|---|---|---|
| 3.Cs | Modulul secțiunilor: plasa → secțiunile, treptele, conturul de sus; proba pe hârtie (cubul, cilindrul, piramida, plasele din corpuri suprapuse ale motorului) și oracolul independent în Python cu `trimesh` (deja în CI); lista exactă a pieselor în trepte, pe mostrele fiecărui tip | cvs2, pur | ~+4 kB în total, la cerere; pornirea +0 |
| 3.Ct | Cererea 1a: `stl` în `forme.propune`, alegerea din „Importă” (trepte / umbra / secțiunea), butonul din plugin | cvs2 și plugin (Easy 3Draw 18.56.0) | ~+2 kB; pornirea +0,1 kB |
| 3.Cu | Cererea 2B: permisiunea `imprimanta`, „Din Easy 3Draw…” lângă „Din desen…” și „Trimite la imprimantă” în lista de printat, dialogul cu piesele refuzate și STL-ul lor | cvs2 și plugin | ~+5 kB în bucata feliatorului; pornirea +0,1 kB |

Pornirea are acum 120,7 / 125 kB; feliile de mai sus adaugă cel mult ~0,2 kB în ea (numele acțiunilor), restul stă în
bucățile aduse la cerere. Cererea 1b nu cere nimic de la linie, iar A e o decizie viitoare. După 3.Cu, proba e a
owner-ului, pe K1C: o decorațiune și o rotiță tipărite din cvs2, alături de aceleași feliate în OrcaSlicer.

## Implementarea (3.Cs)

Felia 3.Cs, pe 30.11, pe ramura liniei atelierului: `src/model3d/sectiuni.ts`, pur, fără nicio interfață încă (nimic din
aplicație nu-l importă: pornirea și totalul, neschimbate).

- **`sectiune(T, z)`:** regiunea plasei de chiar sub planul z (un vârf pe plan e deasupra), ca figură par-impar
  (exteriorul trigonometric, golurile orare), cu aria ei. Segmentele se leagă după muchie (perechea de vârfuri), cu
  vârfurile aproape identice sudate (sub 1e-7 din diagonala plasei: cusătura unui STL scris pe felii, unde cos 2π nu e
  cos 0 la bit); corpurile care se suprapun se unesc cu regula nonzero. Un lanț care nu se închide se refuză (`deschisa`).
- **`trepte(T, { strat, toleranta })`:** straturile de grosimea `strat`, tăiate pe mijlocul lor; cele egale la rând fac o
  treaptă; prima consolă e primul strat care iese din cel de dedesubt lărgit cu `toleranta`, ori care stă peste un gol.
- **Plasa unei piese Easy 3Draw vine în dublă precizie, nu prin STL.** Rotunjirea Float32 face pereții corpurilor
  suprapuse ale motorului aproape suprapuși (diferă cu ~1e-7 mm), iar unirea nonzero îi refuză („nedecis”): prin STL, 10
  din 43 de tipuri se refuză (cărămida, pantele, placa turnantă, grinda, conectorii, cupa, șenila, brăduțul LEGO); în dublă
  precizie, niciunul. Deci 3.Ct și 3.Cu trimit plasa ca numere de 8 octeți, nu ca
  STL. Un STL importat de altundeva e de obicei o singură plasă închisă (fără corpuri suprapuse), iar acolo Float32 merge
  (corpusul de mai jos).
- **Toleranța: 0,3 mm pe un strat de 0,2.** OrcaSlicer nu pune suport în mod implicit peste 30° de la orizontală, adică
  0,2 / tan 30° = 0,35 mm pe strat; 0,3 rămâne puțin mai strict. Cu 0,2 mm (45°), colțurile dinților care cresc la 45° pe
  ambele laturi ieșeau din discul de toleranță (un colț se mută cu 0,2·√2 pe diagonală) și dădeau console de 0,02–0,04 mm²
  pe roata conică și pe cea dublă.
- **Lista exactă a pieselor în trepte**, la straturi de 0,2 și toleranța de 0,3, cu valorile implicite ale motorului: **14
  din 43 de tipuri** (afară de „Din cvs2”): știftul Technic, bucșa, bara, rotița, cama, roata conică, coroana, roata conică
  dublă, roata cu palete și cele cinci decorațiuni (fulgul, steaua, brăduțul, globul, ornamentul). Celelalte 29 au o consolă
  adevărată: puntea de peste locașul de dedesubt (la 2,1 mm), acoperișul cavității unei cărămizi (la 8,6) sau al unei plăci
  (la 2,2), bolta arcului, puntea cadrului, paletele elicelor, rotunjimea unui corp culcat. Estimarea din „Contextul” se
  confirmă, cu încă patru: știftul, bucșa, bara și roata conică dublă (dinții ei cresc la 45°, în toleranță).
- **Pentru 3.Cu:** o treaptă poate ieși cu până la `toleranta` peste cea de dedesubt (un perete puțin înclinat), deci
  feliatorul primește regiunile treptelor așa cum sunt, nu „piesa minus treptele terminate sub ea” (ADR 0191): o piramidă
  întoarsă, tăiată așa, ar ieși prismă.
- **Ce nu face încă:** umbra piesei văzută de sus (cu 3.Ct, unde o folosește „Importă”); prima grosime de strat diferită
  (cu 3.Cu); viteza (coroana, 21 968 de triunghiuri pe 40 de straturi, ~2 s pe un fir; 3.Ct și 3.Cu o rulează în worker).
- **Probele:** `test/unit/model3d.sectiuni.test.ts` (pe hârtie, 18), `model3d.sectiuni.corpus.test.ts` (corpusul independent:
  `test/oracles-py/sectiuni_corpus.py` scrie 8 plase cu `struct`, le taie cu `trimesh` la 29 de înălțimi, pas nou în CI),
  `model3d.sectiuni.atelier.test.ts` (verdictul fiecărui tip al motorului; un tip nou își cere rândul). Otrăvurile:
  `test/otravuri/3.Cs.py`, 16 / 16.

## Implementarea (3.Ct)

Felia 3.Ct, pe 30.11, pe ramura liniei atelierului: cererea 1 (piesa în foaie), cu alegerea din capul ferestrei stabilită cu
linia „3D din modele”.

- **Plasa trimisă din Easy 3Draw e `.cvd`, nu STL** (cum arătase 3.Cs): „CVD1”, numărul triunghiurilor (Uint32), apoi 9
  numere Float64 pe triunghi, în mm, little-endian (`src/model3d/cvd.ts`, cu refuzurile lui; scriitorul din motor,
  `Lego.cvd`). `forme.propune` primește `cvd` (`TIPURI_FORME`); numele se curăță ca la descărcări, dar fără lista albă a
  descărcărilor (`numeCurat`, în `src/extensii/descarcari.ts`), ca o extensie să nu poată descărca `.cvd`-uri doar pentru că le
  poate propune. Documentația lui `HostApi` spune formatul.
- **În plugin:** „În desenul cvs2”, lângă „Descarcă STL”, doar în cvs2 (cu formele deschise extensiei), trimite piesa de pe
  ecran. Easy 3Draw 18.56.0.
- **Fereastra:** sus în fereastra unui model, „Vectori / Model 3D” (`AlegereModel`, ca „Vectori / Relief / Litofanie” la
  imagini). Implicit, un STL se deschide pe „Model 3D” (ca azi), iar un `.cvd` pe „Vectori”. Pe „Model 3D”, fereastra liniei
  „3D din modele” (`FereastraModel`) e neschimbată, afară de alegere și de citirea unui `.cvd` (prin rețeaua canonică
  Float32, deci amprenta și baza modelelor rămân ca la un STL). Pe „Vectori”, fereastra nouă `FereastraVectori3D`: ce vectori
  (câte un contur pe fiecare treaptă, implicit; conturul văzut de sus; secțiunea la o înălțime, implicit la mijloc),
  înălțimea unui strat (0,2 mm), fața de sus, rotirea, mărimea și, doar la un STL, unitatea; fără oglindire (se oglindește în
  foaie). În dreapta, vectorii văzuți de sus; dedesubt, câte piese ies și mărimea lor.
- **Calculul, în workerul modelului:** cererea `vectori` (`src/jobs/calculModel.ts`) așază plasa ca modelul (`asaza`, acum și
  pe Float64), apoi `vectoriPlasei` (`src/model3d/vectori.ts`). Treptele vectorilor nu caută consola: lărgirea cu offsetul lui
  Cavalier s-a mutat în `src/model3d/consola.ts` (`treptePrint`, pentru imprimantă, 3.Cu), deci workerul nu aduce Cavalier.
  `citeste` cu `format: 'cvd'` dă și plasa dublă, la bit (pentru vectori), și rețeaua canonică (pentru „Model 3D”).
- **Umbra** (`umbra`, în `sectiuni.ts`): reuniunea secțiunilor de pe fiecare strat și de lângă fața de jos și cea de sus, pe
  rând, de jos în sus, cu straturile egale cu cel de dedesubt sărite. **Găsit:** toate deodată trec de plafonul unirii
  nonzero la o piesă înaltă (o cutie de 200 mm: 1 002 secțiuni, 4 008 laturi suprapuse; la fel o piesă de 5 mm citită în
  inch).
- **Importul:** câte o piesă pe grup (pe treaptă), toate din aceeași pagină (cutia plasei așezate), deci aliniate, intrate
  împreună (`impreuna`) într-un pas de anulare, cu înălțimile în nume („rotita 0–2,4 mm”); laturile din imbricare
  (`src/app/vectoriImport.ts`).
- **Găsit pe drum, în CSS-ul comun al ferestrelor de import:** când setările nu încap în coloana lor, Chrome strângea
  alegerea de sus la 6 px (și „Vectori / Relief” din fereastra reliefului, la o fereastră de 520 px înălțime), iar rândul
  celor șase fețe de sus tăia textul coloanei la dreapta. Acum rândurile coloanei sunt cât conținutul (coloana se derulează),
  iar alegerile se rup pe rânduri.
- **Mărimea:** pornirea neschimbată; totalul +19,0 kB (1 047,9 → 1 066,9 / 1 200). Workerul modelului crește cu 17,6 kB:
  unirea nonzero (14,4 kB gzip, pe firul principal deja o bucată comună a importului) ajunge și în el. Fereastra, +1,8 kB.
  Estimarea din tabelul feliilor (~+2 kB) n-a socotit unirea în worker. Alternativa ar fi vectorii pe firul principal (~+2
  kB), cu pagina oprită 1–2 s la piesele mari (coroana: 21 968 de triunghiuri); regula „un calcul greu stă în workerul lui”
  a ales workerul.
- **Probele:** pe hârtie, `model3d.sectiuni.vectori.test.ts` (treptele fără consolă, umbra, cititorul `.cvd`),
  `model3d.vectori.test.ts` (grupurile), `model3d.vectori.bazin.test.ts` (cererile workerului), `vectoriImport.test.ts`
  (piesele), `trenulet.cvd.test.ts` (plasa scrisă de motor, citită la bit de cvs2; cărămida, fără refuz),
  `extensii.forme.test.ts`; în browser, `vectori3d.spec.ts` (STL, `.cvd`, refuzul) și `trenulet.desen.spec.ts` (butonul din
  plugin, cap-coadă). Ale liniei „3D din modele” trec neschimbate (`model3d.spec.ts`, `proiecte.fisier.spec.ts`), la fel toate
  ferestrele de import (trasarea, relieful, litofania). Otrăvurile: `test/otravuri/3.Ct.py`, 32 / 32 (trei prinse cu probe
  noi, una de proba descărcărilor); ale lui 3.Cs, cu ancorele mutate în `consola.ts`, 16 / 16.

## Implementarea (3.Cu-1)

Felia 3.Cu s-a împărțit: 3.Cu-1, partea pură, fără interfață (pe 30.11); 3.Cu-2, permisiunea `imprimanta` și fereastra „Din
Easy 3Draw” a imprimantei; 3.Cu-3, „Trimite la imprimantă” din lista de printat a lui Easy 3Draw și butonul „Din Easy 3Draw…”
din fereastra Imprimanta.

- **Treptele pe straturile feliatorului:** `trepte` primește `strat1`, grosimea primului strat (la K1C, 0,2 la toate calitățile
  afară de 0,12, unde primul strat are 0,12): primul strat e [0, strat1], apoi câte `strat`, deci fiecare treaptă ține
  straturi întregi ale feliatorului. Fără `strat1`, straturile sunt cele de la 3.Cs, la bit. Cererea `vectori` a workerului
  modelului îl trece mai departe.
- **Consola, pe treptele vecine (`consolaIntre`, în `consola.ts`):** într-o treaptă straturile sunt egale, deci o consolă poate
  începe doar la marginea a două trepte: o treaptă peste un gol, ori una care iese din cea de dedesubt lărgită cu toleranța.
  Plasa nu se mai taie a doua oară, iar secțiunile (partea grea) rămân în workerul modelului; lărgirea cu offsetul lui
  Cavalier se face pe firul principal, în bucata feliatorului, care îl are deja. `trepte` nu mai socotește consola deloc, iar
  `treptePrint` o adaugă: verdictul celor 43 de tipuri ale atelierului e același, cu z-ul consolei la mijlocul primului ei strat.
- **Toleranța: 1,5 straturi** (0,3 mm pe un strat de 0,2, ca la 3.Cs; 0,12 la 0,08, 0,36 la 0,24): unghiul rămâne același
  (~34° de la orizontală) oricare ar fi stratul.
- **Benzile date feliatorului (`benziDate`, `PiesaPlata.benzi`):** regiunile treptelor, așa cum sunt, fiecare de la stratul de
  după cea de dedesubt până la stratul feliatorului de la z-ul ei de sus; doar o fâșie de deasupra, sub jumătate de strat
  (rotunjirea înălțimii la feliator), pleacă. O piesă cu o singură bandă dă fișierul piesei simple, octet cu octet.
- **Piesa de imprimat (`piesaDinTrepte`, în `src/cam/feliere/plase.ts`):** contururile primei trepte, înălțimea de la masă,
  benzile; sau refuzul (consola, cu z-ul ei de la masă; nicio treaptă). **Așezarea pe pat (`aseazaPePat`):** cutiile pieselor
  (toate benzile), de la cea mai înaltă la cea mai joasă, în rânduri, cu spațiul dintre ele (două brim-uri și 5 mm; fără brim,
  5 mm); grupul centrat pe pat, sau „nu încape”.
- **Mărimea:** nimic din interfață nu le folosește încă (3.Cu-2): pornirea și totalul, neschimbate.
- **Probele:** `imprimanta.feliere.plase.test.ts` (pe hârtie), `model3d.vectori.bazin.test.ts` (`strat1` prin worker); verdictul
  atelierului, neschimbat. Otrăvurile: `test/otravuri/3.Cu-1.py`, 21 / 21, din prima; ale lui 3.Cs (T01, T03, T05) și 3.Ct (S01),
  cu ancorele consolei mutate în `consolaIntre`, prinse.

## Implementarea (3.Cu-2)

- **Permisiunea `imprimanta`** (în catalog, după `forme`; „Piesele la imprimantă: trimite piese la imprimanta 3D din cvs2; tu le
  vezi, le alegi setările și le trimiți (nu vede imprimanta și ce e în ea)”) și **serviciul `host.imprimanta.trimite(piese)`**
  (`src/extensii/imprimanta.ts`): fiecare piesă are numele (cel mult 80 de caractere), bucățile (1–50) și plasa `.cvd`, ca
  octeți sau `Blob`; cel mult 50 de piese și 64 MB. Răspunsul e `deschis`, iar refuzurile au prefixul serviciului
  (`imprimanta:permisiune`, `date`, `prea-mare`, `ocupat`). Încărcătorul cadrului are amprentă nouă în CSP (politica,
  neschimbată).
- **Aplicația** (`App.tsx`) deschide fereastra Imprimanta, iar panoul ei deschide dialogul „Din desen…” pe piesele primite, cu
  titlul „Din Easy 3Draw”: în locul alegerii „Ce se imprimă”, lista pieselor trimise (`src/app/PieseEasy3Draw.tsx`), fiecare
  cu bucățile și verdictul: „în trepte: se feliază aici”, „o consolă la z mm: pentru OrcaSlicer, cu suport”, „nimic de
  imprimat”, ori eroarea plasei. Una refuzată are „Descarcă STL” (STL binar, scris de `scrieStlBinar`, cu normalele din
  ordinea vârfurilor). Restul dialogului (calitatea, materialul, brim-ul, pauzele, straturile, Salvează și Trimite) e cel de
  azi.
- **Treptele, la calitatea aleasă:** câte o cerere `vectori` pe piesă în workerul modelului (`strat`, `strat1` ale calității),
  din nou doar la altă calitate; consola, piesele pe bucăți („Rotiță 1”, „Rotiță 2”; numele de obiect al imprimantei,
  numerotat pe toate) și așezarea pe pat, pe firul principal (`pieseDinPlase`, în bucata feliatorului).
- **Extensia de probă `salut`** are „Trimite la imprimantă”: un turn pe bază, de două ori, și același turn întors.
- **Probele:** `extensii.imprimanta.test.ts` (serviciul, refuzurile, catalogul), `imprimanta.feliere.plase.test.ts` (piesele din
  plase), `model3d.vectori.bazin.test.ts` (STL-ul), `imprimanta.easy3draw.spec.ts` (cap-coadă, în browser: turnul feliat, 30 de
  straturi pe 6 mm; cel întors, cu consola la 4,1 mm și STL-ul de 84 + 50 · 24 de octeți; fără permisiune, refuzul).
  Otrăvurile: `test/otravuri/3.Cu-2.py`.

## Implementarea (3.Cu-3)

- **„Trimite la imprimantă”** (Easy 3Draw 18.57.0, cu permisiunea `imprimanta` în manifest), sub lista de printat, doar în cvs2
  și oprit cât lista e goală: câte o plasă `.cvd` pe piesă, întoarsă cum se printează (ca în arhiva `.zip`), cu bucățile
  rândului ei, și piesele circuitului, dacă intră pe pat. Peste ce primește cvs2 (50 de piese, 50 de bucăți dintr-una), un
  mesaj în locul trimiterii.
- **„Din Easy 3Draw…”**, lângă „Din desen…” în fereastra Imprimanta (și fără imprimantă legată, și în cardul fișierelor):
  cererea trece prin evenimentul paletei (`cncvs2-extensii`, cu `imprimanta`; `src/app/cerereEasy3Draw.ts`, un modul mic, ca
  bucata ferestrei să nu tragă feliatorul sau gazda extensiilor). Gazda (`Extensii.tsx`): cu Easy 3Draw pornit, îl întreabă
  pe loc, fără să-i arate fereastra; închis, îl pornește și îl întreabă după „pornit”; neinstalat, îi deschide pagina din
  bibliotecă (fără nota „un link îți propune”).
- **Cererea, în cadru:** mesajul `imprimanta` către încărcător, care cheamă `host.imprimanta.laCerere(f)` (API-ul nou) și
  întoarce piesele ca `imprimanta-piese`; cvs2 le trece prin același serviciu ca `imprimanta.trimite` (aceleași margini și
  refuzuri). Fără piese (lista goală, o extensie care nu răspunde, una fără permisiune), se arată fereastra extensiei, iar
  Easy 3Draw își arată partea 3D cu lista de printat, derulată la primul cadru desenat: cererea vine cât fereastra e
  ascunsă, iar un cadru ascuns nu se așază (derularea pe loc nu face nimic, deși înălțimea lui rămâne). Încărcătorul are
  amprentă nouă în CSP.
- **Probele:** `trenulet.imprimanta.spec.ts` (Easy 3Draw construit din surse: din listă, cu cărămida cu consola la 8,7 mm și
  steaua în trepte; cu el deschis, cu lista goală, închis, neinstalat), un caz cu imprimanta legată în `imprimanta.spec.ts`,
  evenimentul paletei același în trei locuri (`extensii.descoperire.test.ts`) și controalele numite în manual
  (`manual.test.ts`, acum și cu lista pieselor din Easy 3Draw: „Descarcă STL” din 3.Cu-2 îi scăpa). Otrăvurile:
  `test/otravuri/3.Cu-3.py`.

## Întrebările pentru owner (recomandarea în față; răspunsurile, în „Starea”)

1. **Piesa în foaie:** c) amândouă, alese în „Importă” (vectorii acum, modelul 3D când e gata) / a) doar vectori / b) doar
   model 3D.
2. **Ce vectori ies, implicit:** câte un contur pe fiecare treaptă / umbra piesei văzută de sus / secțiunea la o înălțime
   aleasă (celelalte rămân de ales în „Importă”).
3. **„Din Easy 3Draw” la imprimantă:** B) feliatorul de azi, doar piesele în trepte, restul ca STL pentru OrcaSlicer / A) un
   feliator întreg, cu punți și suport (redeschide ADR 0191, o decizie a ei) / C) doar descărcarea STL-urilor.
4. **De unde pleacă piesele:** butonul din fereastra Imprimanta, care deschide Easy 3Draw dacă e închis / doar din Easy 3Draw,
   „Trimite la imprimantă” în lista de printat / amândouă.
