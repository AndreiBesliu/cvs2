# ADR 0305: Valorile frezei pe material și calculatorul avansului

**Starea:** propus pe 28.11.2026, în sesiunea cloud a liniei frezelor (ramura `wip/16.A-freze-g`, din vârful lui 16.A↑f-5), la
cuvântul owner-ului transmis de sesiunea principală pe 28.11: „Porneste sesiunile, pune-le sa continue cu ce aveau la rand”,
cu „Apoi g (valorile pe material), tot cu recomandările acolo unde sunt întrebări”. Întrebările de la capăt merg la owner
grupat; linia merge mai departe cu recomandările, ca la ADR 0303 și 0304. **Făcut:** g-1, g-2 și g-3 pe 28.11 (mai jos,
„Implementarea”); g-4 pe 12.12 (materialul foii fiecărui rând, cu „Toate foile”) și g-5 pe 14.12 (reparațiile recenziei lui
g-4). **Completează:** ADR 0300 §1 („mai târziu și seturi
pe material (§11, felia g)”), §2 (numărul de tăișuri, „calculatorul avansului”, felia g) și §11 (felia 16.A↑g); ADR 0210 §1
(materialul foii: „Biblioteca de materiale (esența, avansurile) vine mai târziu, cu câmpul ei”).

## Ce e azi

- Fiecare freză din „Frezele mele” are un singur set de valori de lucru: turația, avansul, plonjarea, pasul pe trecere și
  pasul lateral (în procente din diametru). Numărul de tăișuri (`taisuri`) e ținut, dar nefolosit.
- Foaia are o etichetă liberă de material („MDF alb 18”), pentru lista de tăiere și numele fișierelor; nu schimbă tăierea
  și nu e în schemă (`materialFoaie`, ADR 0210, felia 11.1↑).
- Când omul alege o freză din bibliotecă (Tăierea, rândurile exportului, frezele în plus ale rândului), copia din proiect
  primește valorile ei (`regim`, documentul v27) și pașii; nota „s-a schimbat în bibliotecă” (16.A↑b-4) compară copia cu
  freza din bibliotecă.
- Același lemn nu se taie cu aceleași valori ca acrilul sau ca aluminiul; azi omul ține câte o freză pe material („Plată Ø6
  MDF”, „Plată Ø6 acril”), cu același diametru și același T, deci rândul T le vede ca două freze diferite.

## Ce fac alții (referință funcțională)

- Vectric (VCarve, Aspire, de la 10): baza de scule are o listă de materiale, iar fiecare sculă are valori pe material;
  materialul jobului alege setul.
- Fusion 360 și Carbide Create: presetări pe sculă, pe material; calculatorul din Fusion pornește de la viteza de așchiere
  (Vc, m/min) și avansul pe dinte (fz, mm).
- Formula e aceeași peste tot: turația n = Vc · 1000 / (π · D), avansul F = n · z · fz (z, tăișurile).

## Decizia (propusă)

### 1. Seturile pe material stau în freză

- Câmpul nou `materiale` pe freza din bibliotecă: o listă de cel mult 16 seturi (cu cea mai mare freză desenată, încap în cont, `OCTETI_FREZA`), fiecare cu numele materialului (≤ 40 de
  caractere, unic în freză fără majuscule și fără diacritice) și cele cinci valori de lucru (turația, avansul, plonjarea,
  pasul, pasul lateral), cu marginile valorilor de azi.
- Valorile de azi rămân setul implicit („Orice material”), folosit când foaia n-are material sau niciun set nu se potrivește.
- Biblioteca în cont nu se schimbă: freza stă ca text JSON, îmbinată pe câmpuri (16.A↑c), deci `materiale` e un câmp ca
  oricare altul (o schimbare pe ambele calculatoare a listei întreabă o dată, pentru toată lista). Un client vechi ține
  câmpul neatins.
- Fișierul JSON îl poartă dus-întors. CSV-ul poartă doar setul implicit (o freză e un rând); un import CSV peste o freză cu
  seturi le păstrează pe ale ei.

### 2. Potrivirea cu eticheta foii

- Un set se potrivește cu eticheta foii când toate cuvintele lui sunt printre cuvintele etichetei, fără majuscule și fără
  diacritice: „MDF” se potrivește cu „MDF alb 18” și cu „mdf 16”, „Lemn tare” cu „lemn tare stejar”, dar nu cu „lemn moale”.
- Dintre seturile care se potrivesc, câștigă cel cu cele mai multe cuvinte („MDF alb” înaintea lui „MDF”); la egalitate,
  primul din listă.
- Pur, în model (`setPentru(freza, eticheta)`, `valoriPeMaterial`), cu probele pe hârtie.

### 3. Alegerea în proiect

- Unde se alege o freză din bibliotecă (Tăierea, rândurile exportului, frezele în plus ale rândului, „Ia valorile noi”),
  copia primește valorile setului potrivit materialului foii active (altfel, implicitul); din g-4, în fereastra exportului cu
  „Toate foile”, materialul foii rândului (mai jos, „Implementarea (16.A↑g-4)”); documentul nu se schimbă (copia ține
  deja valorile, `regim`, v27), deci **fără schemă nouă**.
- Rândul și Tăierea spun ce set s-a folosit („valorile pentru „MDF””), ca omul să vadă de ce turația nu e cea din fișă.
- Nota „s-a schimbat în bibliotecă” compară copia cu setul foii active; un material schimbat pe foaie după alegere arată
  aceeași notă, cu „Ia valorile noi”, nu schimbă copia singur (ADR 0300 §4a: un proiect nu se schimbă singur).
- O piesă pusă pe două foi cu materiale diferite are o singură copie (operațiile sunt ale piesei): valorile sunt ale foii
  active la alegere; cu „Toate foile”, rândurile celeilalte foi arată nota. Limita e spusă în fișă.

### 4. Calculatorul avansului

- În editorul frezei, lângă valorile de lucru (implicitul și fiecare set), un calculator la cerere: avansul pe dinte (fz,
  mm) și, la alegere, viteza de așchiere (Vc, m/min). Cu Vc, scrie turația (rotunjită la 10 rot/min); cu tăișurile frezei,
  scrie avansul (rotunjit la 1 mm/min); plonjarea rămâne a omului.
- Calculatorul doar scrie în câmpuri: nu ține fz și Vc (o freză are doar valorile de lucru, ca azi).
- Fără tăișuri sau cu un rezultat în afara marginilor, calculatorul spune motivul, fără să scrie.

### 5. Feliile

| Felia | Ce aduce | Se încearcă |
|---|---|---|
| 16.A↑g-1 | Modelul (`materiale`, judecata, potrivirea, JSON, CSV-ul care le păstrează), editorul seturilor în „Frezele mele”, fișa | canalul `freze` |
| 16.A↑g-2 | Alegerea în proiect: Tăierea, rândurile exportului, frezele în plus, nota bibliotecii, cu setul foii active | canalul `freze` |
| 16.A↑g-3 | Calculatorul avansului în editor | canalul `freze` |

### 6. Mărimea

Fără nimic în pornire (fereastra și modelul sunt la cerere); totalul, ~+3 kB pe toate trei.

## Probele

- **Pe hârtie:** marginile setului (cele ale valorilor de azi), numele (gol, lung, dublat fără majuscule și diacritice),
  potrivirea (cuvintele, cel mai lung, ordinea, fără potrivire), calculatorul (n și F pe exemple scrise de mână).
- **Programul:** fără `materiale`, aceiași octeți (corpusul CAM, plăcile); cu un set ales, turația și avansurile scrise, pe
  hârtie.
- **E2e (Edge):** editorul (set nou, valori, ștergere, reîncărcare), alegerea pe o foaie cu material și fără, nota la
  schimbarea materialului, calculatorul; 1280 px cu fontul lat și telefonul (390, 360, 320 px), în ambele limbi.
- **Otrăvurile** fiecărei felii, în clonă (`test/otravuri/16.A-g*.py`).

## Ce am respins

- **O bibliotecă de materiale separată** (o listă a aplicației, aleasă pe foaie): ar cere eticheta foii în schemă și o
  fereastră nouă; eticheta liberă de azi, potrivită pe cuvinte, ajunge pentru seturi.
- **Valorile pe material în proiect** (copia ține toate seturile): proiectul ar duce valorile tuturor materialelor; ține
  doar ce taie.
- **Calculatorul care ține fz și Vc în freză:** două câmpuri în plus pe fiecare set, iar o turație scrisă de mână ar
  contrazice fz; pot veni mai târziu, cu cererea omului.
- **Seturi de pornire pe materiale** (MDF, placaj, acril) în frezele standard și în catalog: valorile depind de mașină;
  ar fi numere ale noastre luate drept adevăr.

## Întrebările pentru owner (doar ce se exclude), cu recomandarea în față

1. **Unde stau valorile pe material:**
   - **a (recomandat):** în fiecare freză, ca seturi după numele materialului, potrivite cu eticheta foii;
   - b: o bibliotecă de materiale a aplicației, aleasă pe foaie (eticheta intră în schemă), iar freza ține valori pe materialul
     ales.
2. **Cum se potrivește un set cu eticheta foii:**
   - **a (recomandat):** toate cuvintele setului sunt în etichetă, fără majuscule și diacritice; cel mai lung câștigă;
   - b: eticheta întreagă, egală (după aceeași normalizare);
   - c: omul alege setul pe foaie, din listă.
3. **Ce face calculatorul:**
   - **a (recomandat):** scrie turația și avansul în câmpuri, fără să țină fz și Vc;
   - b: ține fz (și Vc) în fiecare set, iar avansul urmează turația.
4. **CSV-ul:**
   - **a (recomandat):** doar setul implicit; seturile merg în JSON și rămân la un import CSV;
   - b: un rând în plus pe set (coloana `material`), după rândul frezei.

## Implementarea (16.A↑g-1, g-2, g-3)

Pe 28.11, pe `wip/16.A-freze-g` (din vârful lui 16.A↑f-5), cu recomandările aplicate (1a, 2a, 3a, 4a):

- **g-1, modelul și editorul.** `src/model/freza.ts`: câmpul `materiale` (`SetMaterial`, `CAMPURI_SET`), `problemaMateriale`
  (motivul, setul și câmpul primei greșeli: `materiale-multe`, `material-gol`, `material-caractere`, `material-lung`,
  `material-folosit`, apoi marginile valorilor), `cuvinteMaterial` (NFD fără semnele diacritice, fără majuscule, despărțite
  de orice nu e literă sau cifră), `setPentru` și `valoriPeMaterial`. Dublat înseamnă aceleași cuvinte, în orice ordine
  („alb mdf” e „MDF alb”). **Plafonul e 16, nu 20:** cu cea mai mare freză desenată (200 de puncte, nota și grupul la
  margine), 20 de seturi la margine ajung la ~8 160 de octeți din cei 8 192 ai contului (`OCTETI_FREZA`); cu 16, ~7 440.
  O înlocuire la import pune freza adusă peste cea din bibliotecă (`cuFreza`, ca până acum), deci un CSV, care nu poartă
  seturile, i le lasă; un JSON cu seturi le pune pe ale lui. În editor (`src/app/MaterialeFreza.tsx`), grupul „Valorile pe
  material”: un set nou pornește de la valorile de lucru de acum, cu focusul pe material; „✕” îl scoate; greșeala sub
  seturi, „Setul N, câmpul: motivul”, cu câmpul marcat; sugestiile câmpului sunt materialele celorlalte freze. Fișa are
  tabelul seturilor.
- **g-2, în proiect.** Tăierea (`PanouProprietati.tsx`) și fereastra exportului (`ExportConectat.tsx`: frezele rândurilor,
  ale reliefului și biblioteca întreagă a notei) văd frezele prin `valoriPeMaterial`, cu materialul foii active; nota „Cu
  valorile pentru „MDF”, materialul foii.” stă sub rândul „Freza” din Tăierea și sub freza la zi din fișa operației
  (`FrezaOferita.set`). O freză cu altă copie decât setul (materialul schimbat după alegere) are nota bibliotecii, nu nota
  setului. Documentul nu se schimbă (v32).
- **g-3, calculatorul.** `src/model/calculatorAvans.ts` (pur; `MARGINI_FZ` 2 mm, `MARGINI_VC` 2 000 m/min), în editor
  sub valorile de lucru și în fiecare set (`CalculatorAvans`), strâns la început.
- **Probele:** `test/unit/freza.materiale.test.ts` (10), `test/unit/calculatorAvans.test.ts` (3, valorile socotite de mână),
  `test/e2e/freze.materiale.spec.ts` (6, cu fontul lat la 1280, 390, 360, 320 px), `test/e2e/freze.material.proiect.spec.ts`
  (2: programul cu turația, avansul și plonjarea setului; fără potrivire; materialul schimbat după alegere),
  `test/e2e/freze.calculator.spec.ts` (1).
- **Otrăvurile:** `test/otravuri/16.A-g.py`, 36 / 36 (22 pe model, 14 e2e). G27 scăpase la prima rulare: proba cerea „niciun
  tabel al seturilor” înainte să apară fișa de după „Salvează”, deci trecea în gol; acum cere întâi o valoare a fișei.
- **Mărimea:** pornirea neschimbată (112,1 kB; cu ușa și cu Atelierul 117,9 / 125), totalul 951,1 → 953,8 / 1 000 (față de
  vârful lui f-5).
- **Limita, spusă:** o piesă pusă pe două foi cu materiale diferite are o singură copie a frezei (operațiile sunt ale
  piesei); cu „Toate foile”, nota bibliotecii se socotește cu materialul foii active.

## Implementarea (16.A↑g-4)

Pe 12.12.2026, la propunerea liniei, aprobată de sesiunea principală („E o greșeală adevărată: un rând de pe fag primește
turația și avansul pentru MDF”), după decizia owner-ului din aceeași zi ca liniile să pornească cu recomandările lor.

- **Ce era greșit:** fereastra exportului lua eticheta primei foi a documentului văzut (foaia activă). Cu „Toate foile”,
  freza aleasă pe rândul altei foi primea setul foii active, iar nota rândului îl spunea; o copie pusă bine (setul foii ei)
  apărea „schimbată în bibliotecă”, iar „Pe toate (N)” dădea tuturor rândurilor valorile rândului apăsat.
- **Ce s-a schimbat:** fiecare rând își poartă eticheta foii lui (`material`, pe `OperatieExport` și `FinisareExport`,
  pus de `randuriFoii`). Biblioteca pe un material e `bibliotecaPeMaterial` (`src/model/freza.ts`): `valoriPeMaterial` pe
  fiecare freză, o dată pe etichetă. Fereastra cere listele „Din frezele mele” (`frezeOferite`, `frezeRelief`) și
  biblioteca notei (`bibliotecaToata`) pe materialul rândului; „Pe toate (N)” și „Ia valorile noi” pe toate judecă fiecare
  rând cu biblioteca lui (`cuAceeasiFreza`, mutat din `FisaOperatie.tsx` în `exportRand.ts`, `cuValorileNoiPeToate`,
  `reliefCuAceeasiFreza`, `cuValorileNoiPeToateRelief`; tipul `BibliotecaRand`). „Pune-o înapoi în bibliotecă” n-are set
  (o freză pusă la loc din copie n-are seturi), ca înainte.
- **Același program pe o singură foaie:** pe o singură etichetă, biblioteca e chiar socoteala de dinainte (proba unitară
  o compară), deci aceleași copii; programul foii active iese octet cu octet la fel cu „Foaia activă” și din arhiva „Toate
  foile” (proba din browser). Documentul și serverul, neschimbate.
- **Mișcă mașina doar aici:** pe un export „Toate foile” cu foi cu etichete diferite, turația, avansul și plonjarea scrise
  în programul fiecărei foi sunt acum ale materialului ei. Proba pe mașină, întâi în aer, e a owner-ului.
- **Limita rămasă:** o piesă pusă pe două foi cu materiale diferite are tot o singură copie a frezei (operațiile sunt ale
  piesei); cu „Toate foile”, rândul ei stă la prima foaie pe care e pusă (`grupeFoi`), deci ia materialul acelei foi.
  Tăierea (`PanouProprietati.tsx`) lucrează mai departe pe foaia activă.
- **Probele:** `test/unit/freza.materialFoi.test.ts` (5, roșie înaintea codului), `test/e2e/freze.material.foi.spec.ts`
  (3: fiecare rând cu setul foii lui și arhiva cu turația și avansul fiecăreia, căzută pe codul de dinainte; „Pe toate (2)”
  după seturile schimbate; foaia activă octet cu octet).
- **Otrăvurile:** `test/otravuri/16.A-g4.py`, 14 / 14 (8 pe model, 6 în browser), plus martorul. Ancorele mutate pe codul
  nou și rulate din nou: 16.A-b4 W01, W03; 16.A-b5 W14; 16.A-g G32; 18.1e E35, toate prinse.
- **Mărimea:** pornirea neschimbată (116,0 kB), totalul 1 137,0 → 1 137,2 / 1 200.

## Implementarea (16.A↑g-5, recenzia lui g-4)

Pe 14.12.2026, recenzentul separat al sesiunii principale, pe `bfa49241a`: nimic care taie greșit, mai adânc sau mai repede;
un caz care duce la un export refuzat, plus trei mărunțișuri. Reparate cu probele întâi.

- **O piesă pe două foi și două turații pe același T (important, mic).** Foaia 1 de MDF, foaia 2 (activă) de fag; piesa P pe
  amândouă, Q doar pe a doua. Pe „Foaia activă”, P și Q primesc aceeași freză cu setul „Fag”, pe același T. Cu „Toate
  foile”, rândul lui P stă la foaia 1, deci nota îi propune setul „MDF”; „Ia valorile noi” păstra T-ul, iar programul foii 2
  ar fi avut un T cu două turații, refuzat de lucrare abia la Exportă. Acum identitatea frezei pe T, în conflictul ferestrei, ține și
  turația (`cheieFrezaT`, `src/ui/exportRand.ts`; fără turație, a lucrării, 18 000), ca în lucrare (ADR 0300 §5): greșeala
  „T{n} are două freze” apare înainte de clic, cu „Dă-i T{n}”, iar Exportă e oprit. În motiv, două freze care se scriu la fel
  își spun și turația („Ø6 mm la 20000 rot/min”).
- **Numărul T cu „Toate foile” (mărunțișul 2, ce se vrea):** în fereastră, un T e o singură freză montată, cu o singură
  turație, pe toate foile ei (ca diametrul și forma). Regula rolurilor ține și turația, deci aceeași freză din bibliotecă
  poate primi alt T pe foi cu alt material (altă turație, deci altă freză montată). Fiecare program e consecvent; cu un
  schimbător automat, locașurile pot diferi de la o foaie la alta. Cine vrea același locaș pe toate foile alege pe ele același
  set (sau scrie turația de mână).
- **Materialul pe rândurile reliefului (mărunțișul 3):** nicio probă nu-l ținea; acum una din browser (o foaie de MDF cu un
  relief: degroșarea cu „Plată Ø6” pornește axul la 20 000, setul „MDF”, nu la 18 000).
- **Documentele (mărunțișul 4):** starea și §3 spun acum și g-4.
- **Probele:** `test/unit/export.conflictT.test.ts` (cheia pe T cu turația, căzută înaintea codului) și două în
  `test/e2e/freze.material.foi.spec.ts` (piesa pe ambele foi: amândouă pe T2, al bibliotecii, apoi „T2 are două freze” și „Dă-i T1”; materialul pe rândul reliefului).
  Otrăvurile: `test/otravuri/16.A-g5.py`, 5 / 5 prinse (cheia fără turație, fără turația lucrării, turația frezei operației
  lăsată afară, motivul fără turație, rândurile reliefului fără material), martorul scăpat.

