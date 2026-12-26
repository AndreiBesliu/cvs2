# ADR 0053: Unealta Transformare, extensia barei de sus, editarea formelor după plasare

**Starea:** acceptat pe 20.10.2026, odată cu felia 6.D↑. Cererile owner-ului: „cercul, ar trebui sa aiba raza, cum hexagonul
are numar de fete, si vreau sa poata fi editat si post placement” (felia 6.C↑) și „NODURILE de control trebuie sa apara doar
cand selectam unealta de transformare, cea care urmeaza sa fie dezvoltata. bara de aliniere ar trebui sa fie o extensie, nu
un popup, si vreau sa fie mereu vizibila, dar sa fie colapsabila spre stanga. ideea este ca vor mai fi acolo elemente. deci
colapsabil este meniul de aliniere, nu bara in sine. pune asta in felia 6.D”. **Intră în:** etapa 6 („Editorul de
vectori”), adusă în etapa 3, fără mașină (6.D↑). **Continuă:** ADR 0050, 0051, 0052.

**Problema.** Mânerele (ADR 0052) apăreau pe orice selecție, cu unealta Selecție: un clic pentru a alege sau a muta o formă
mică cădea ușor pe un mâner. Alinierea stătea într-un meniu care se deschidea peste pânză și se închidea la loc. O formă pusă
nu se mai putea schimba după plasare: raza cercului, laturile poligonului, razele elipsei, laturile dreptunghiului se dădeau
doar la desen.

## Decizia

**1. Unealta Transformare (S)**, a doua în bara uneltelor, cu pictograma unei cutii cu mânere: mânerele ADR 0052 apar doar cu
ea. Cu Selecția, pânza doar alege și mută. Transformarea nu desenează: clicul alege și tragerea mută, ca la Selecție, iar
mânerele scalează și rotesc. Escape (sau V) întoarce la Selecție. ADR 0052 §4 („cu unealta Selecție”) se citește de acum
„cu unealta Transformare”.

**2. Extensia barei de sus.** Carcasa are un loc nou, `#loc-extensie`: al doilea rând al grilei barei de sus, lipit sub bara
de acțiuni și aliniat la stânga ei, ca o tavă a ei. Extensia e mereu acolo; secțiunile ei se strâng, ea nu. Locul e rezervat
de la pornire (gol și ascuns cât modulul editării e pe drum), ca zona liberă și foaia potrivită în ea să nu sară la sosirea
modulului. Secțiunile vin din modulele la cerere; prima e **Alinierea** (cele 8 alinieri și distribuiri). Butonul ei o
strânge spre stânga (rămâne doar el, ▸) și o deschide la loc (◂); starea stă în browser. Meniul de sub butonul „Aliniere”
(ADR 0052 §1) dispare. Fără acest loc (un alt aranjament), secțiunea stă în bara uneltelor. Săgețile care mută selecția merg
și cu focusul în extensie.

**3. Editarea după plasare**, în panoul de proprietăți, pentru o singură instanță a cărei piesă are un singur element și nu
e folosită de alte instanțe (altfel, o notă, fără câmpuri):
- dreptunghiul: lățimea, înălțimea, raza colțurilor; colțul stânga-jos rămâne;
- cercul: raza; centrul rămâne;
- poligonul regulat: laturile (3–64) și raza; centrul, unghiul primului vârf și sensul rămân;
- elipsa: razele pe X și pe Y; centrul rămâne. Cu razele egale, o elipsă centrată în originea piesei devine un `cerc` exact.

Fiecare câmp aplică acțiunea `document.forma` (un pas de anulare): forma nouă a piesei, cu documentul de după judecat de
schema lui (o latură sau o rază zero ori peste plafon, raza colțurilor peste jumătatea laturii mai mici). Motivul refuzului
vine din dicționarul panoului, adus cu el.

**4. Fără câmp nou în document: geometria e adevărul.** `src/model/formeParametrice.ts` ține generatorii (comuni cu uneltele
de desen, ADR 0051) și recunoașterea pe forma salvată:
- poligonul regulat: o cale închisă din 3–64 de linii, cu vârfurile la aceeași distanță de centrul lor (media vârfurilor)
  și cu același pas de unghi, 2π / n, într-un singur sens (sub 1e-9); steaua cu aceleași vârfuri nu trece;
- elipsa: o cale din cubice pe care generatorul o reface (aceleași vârfuri și puncte de control, sub 1e-9 relativ), cu
  centrul = media vârfurilor, raza pe X din primul vârf, raza pe Y din vârful cel mai depărtat pe Y (vârfurile sunt pe elipsă).

Respins: un câmp cu parametrii pe cale. Ar cere o schemă nouă, iar o versiune veche, care păstrează câmpurile necunoscute dar
ar mișca vârfurile, l-ar lăsa mincinos. O cale care nu se recunoaște (un contur importat oarecare) rămâne de transformat cu
mânerele.

**5. Elipsa e tăiată pe sferturi.** Generatorul face patru arce de 90°, cu extremele ca vârfuri exacte, deci cutia formei e
exact centrul ± razele: înainte, cu o singură bucată de 2π, colțul cutiei ieșea 119,999999663 în loc de 120. Elipsele
desenate înainte de felie (o singură bucată) rămân recunoscute; editate, trec pe sferturi.

**6. Pornirea** primește doar intrarea acțiunii în registru (cu eticheta ei) și locul extensiei din carcasă. Unealta,
extensia, recunoașterea și câmpurile panoului vin la cerere.

## Probele

`test/unit/formeParametrice.test.ts` (pătratul înscris, poligonul descentrat și orar, refuzurile: vârful mutat, steaua, calea
deschisă, 65 de laturi; elipsa centrată și descentrată, extremele ei ca vârfuri, elipsa veche dintr-o bucată, inima și elipsa
strâmbată refuzate; formele desenate refăcute din parametri; laturile schimbate păstrează centrul, raza și primul vârf),
`test/unit/actiuni.editare.test.ts` (`document.forma`: un pas, aceeași formă fără comandă, refuzurile schemei, piesa
împărțită, două alese, niciuna, doar-citirea), `test/e2e/editare.spec.ts` (alinierea în extensie, strânsă și deschisă;
Transformarea din bară și cu S, mânerele doar cu ea; editarea după plasare a celor patru forme, cu refuzurile și anularea;
colțul exact al elipsei).

## Completarea din 29.11.2026 (felia 3.Az): barele trec pe două rânduri când nu încap

Cererea owner-ului, cu o captură a ferestrei lui (~1280 px, extensia ieșită în dreapta, cu „3D” tăiat): „as vrea ca atunci cand
meniul devine prea lat, sa se lase pe 2 randuri”.

**Ce era.** Extensia barei avea ~1 286 px și se rupea pe rânduri doar între 40 și 75 rem (felia 10.3↑, ADR 0180). Între 1 200
și ~1 310 px ieșea din fereastră; la 1280 px (fereastra unui ecran de 1920 px mărit la 150 %), „3D” era tăiat. Bara de sus nu
se rupea deloc: cu opțiunile Transformării are ~1 150 px, deci sub ~1 180 px ieșea „Exportă G-code”. Probele barei verificau
doar bara de sus, nu și extensia.

**Cauza de peste 75 rem.** Rândul barei era o grilă cu trei coloane, a treia `minmax(max-content, 1fr)` (pentru un aranjament
cu uneltele acolo). Extensia, întinsă pe toate coloanele, îi dădea acelei coloane lățimea ei întreagă: grila ieșea din
fereastră, extensia n-avea de ce să se rupă, iar bara de acțiuni nu mai stătea la mijloc (la 1280 px era lipită de stânga).

**Ce e acum.**
- Peste telefon (de la 40 rem), bara de sus, uneltele cu opțiunile lor și extensia se rup pe rânduri când nu încap: grupul
  care nu mai are loc trece întreg pe rândul următor. Pe telefon rămâne ca înainte: bara se derulează (ADR 0132 §10).
- Peste 75 rem, fără coloana uneltelor (Insulele), rândul are o singură coloană, cât fereastra, cu bara la mijlocul ei. Trei
  coloane fără minim ar fi luat barei 24 px (golurile dintre ele): la 1280 px, cu un font lat (Linux), bara cu
  Transformarea ar fi trecut pe două rânduri.
- Sub 95 rem, butoanele extensiei au 36 px (cât ținta), nu 42, ca ale barei de sus (ADR 0181): extensia are ~1 140 px și
  încape pe un rând la 1280 px. Mai îngust (sub ~1 165 px), trece pe două rânduri. Cu densitatea mare (butoane de 48 px),
  trece pe două rânduri mai devreme (la 1440 px le are).
- Când modulul editării umple extensia și ea iese mai înaltă decât locul rezervat (un rând), foaia se potrivește din nou în
  zona liberă, o singură dată: altfel al doilea rând ar acoperi rigla și marginea de sus a foii. Unde extensia încape pe un
  rând, nimic nu se schimbă la pornire.

**Ce nu s-a făcut.** La redimensionarea ferestrei, foaia nu se potrivește singură din nou (Home o face). Linia care desparte
grupurile barei rămâne și la începutul unui rând nou.

**Proba:** `test/e2e/bara.randuri.spec.ts` (7): la 1280 px extensia pe un rând, întreagă, cu „3D” apăsat și bara la mijloc;
la 1100 × 600, două rânduri și foaia potrivită sub ele; de la 1600 la 700 px nimic nu iese din fereastră; fontul lat;
densitatea mare; bara de sus pe un rând la 1280 px cu fiecare unealtă (și cu fontul lat), pe mai multe rânduri mai îngust;
telefonul, neschimbat. Probele vechi ale barei (`ancore.spec.ts`, `cote.spec.ts`, `cutit.spec.ts`) cer acum și un singur
rând: marginea din dreapta singură ar trece mereu, fiindcă bara se rupe. Otrăvurile 10 / 10 (`test/otravuri/3.Az.py`): două au
scăpat întâi (bara fără rupere, trei coloane cu goluri) și au cerut proba întărită: grupul care nu încape trece întreg pe
rândul următor, iar bara are toată lățimea ferestrei. Alte două au arătat reguli de prisos (ruperea grupurilor, lățimea
maximă), scoase din cod.


## Completarea din 30.11.2026 (felia 3.Be): culorile categoriilor din extensie

Cererea owner-ului: „Vreau si ca elementele din submeniu sa poata avea culori pe fundal in functie de categorie, de exemplu
optiunile de aliniere ar pot avea o culoae de fundal comuna. Ca sa fie usor de recunoscut. Asta vreau sa fie configurabil de
catre user.”
- **Categoriile sunt grupurile extensiei**, cele dintre două linii despărțitoare, în ordinea de pe ecran: alinierea și
  distribuirea; oglindirea și înclinarea; copierea și offsetul; formele (unirea, scăderea, intersecția, legarea căilor,
  gruparea); tăierea, conversia și cotele; verificarea vectorilor; vederea 3D. Fiecare grup e un `span.grup-extensie` cu
  `data-categorie`, în jurul secțiunilor lui; n-are margini interioare, deci extensia nu se lățește (la 1280 px rămâne pe un
  rând).
- **Fundalul** e nuanța categoriei amestecată cu ce e dedesubt (`color-mix`, 22 %), deci merge pe ambele teme, iar iconițele
  își păstrează culoarea. Paleta are nouă nume (albastru, turcoaz, verde, galben, portocaliu, roșu, roz, violet, gri), nu
  valori alese liber: nuanțele le ține foaia de stil, ca să rămână lizibile.
- **Omul alege** în **Setări › Bara** (secțiune nouă): bifa „Culori pe categorii”, culoarea fiecărei categorii sau „Fără
  culoare”, tăria (discretă 12 %, normală 22 %, puternică 36 %) și „Înapoi la implicit”. Cu bifa oprită, alegerile rămân
  ținute. Setările stau în browser (`cncvs2.bara`, cu versiunea), ca ale pânzei: sunt ale omului, nu ale proiectului.
- **Codul:** `src/app/setariBara.ts` (pur: citirea, implicitele, `culoareCategorie`), `Editare.tsx` (grupurile),
  `src/canvas/rigle.css` (nuanțele), `Setari.tsx` (secțiunea).
- **Alegerile făcute de sesiunea principală, la owner:** culorile sunt **pornite implicit** (alternativa: oprite, pornite de
  om din Setări); categoriile sunt cele șapte grupuri de azi, nu fiecare buton în parte; fundalul e al grupului întreg, nu al
  fiecărui buton; paleta e fixă, cu nouă culori (alternativa: orice culoare, cu un selector, cu riscul iconițelor greu de
  citit); bara de sus (uneltele, Lipire, Importă, Exportă) rămâne fără culori. Setările nu se țin încă în cont (s-ar adăuga
  ca o cheie nouă a callable-ului `preferinte`).
- **Proba:** `test/unit/setari.bara.test.ts` (7 teste) și `test/e2e/bara.culori.spec.ts` (4 probe în browser: implicitul cu
  fundaluri diferite și secțiunile în grupul lor; Setări › Bara, cu păstrarea după reîncărcare; pe fiecare temă, la fiecare
  tărie, contrastul iconițelor pe fundalul fiecărui grup, de cel puțin 4,5). Otrăvurile: `test/otravuri/3.Be.py`, 32 / 32
  (30 din 31 la prima rulare: proba „iconițele rămân lizibile” compara o culoare pe care grupul n-o poate schimba, deci a
  fost înlocuită cu măsurarea contrastului, cu două otrăvuri noi; o pază de prisos a citirii, scoasă înainte).

## Completarea din 12.12.2026 (felia 3.Bf): cutiile barei, mai strânse

Cererea owner-ului din 30.11.2026: „Pe unele aspecte meniul si uneltele lasa foarte mult spatiu mort. Adica se poate
restrange fiecare box.” Propunerea a stat pe canalul `bara` de pe 30.11; owner-ul a ales-o pe 12.12 („mergem cu
recomandarile tale si la cele vechi”).

- **Butoanele extensiei au 36 px, cât ținta, la orice lățime.** Peste 95rem aveau 42 px: iconița de 16 px, cu 13 px de gol
  de fiecare parte. Extensia are ~1 140 px, nu ~1 286, și încape pe un rând de la 1280 px în sus (felia 3.Az).
- **Când extensia nu încape pe un rând, grupurile ei stau pe două rânduri aproape egale**, iar insula e cât ele, nu cât toată
  fereastra: cel mult 40rem între 40 și 73rem, cu densitatea normală, și cel mult 54rem până la 94rem, cu densitatea mare.
  Înainte, al doilea rând avea câteva butoane și restul gol, pe toată lățimea.
- **În Atelier, la fel**, în coloana din mijloc (40rem, 54rem cu densitatea mare).
- Propunerea din 30.11 dădea și nume lui Lipire și Grilă în bara Atelierului. Din 28.1↑e, ele stau acolo pe planșă, cu nume,
  deci partea aceea a plecat.
- **Proba:** `test/e2e/bara.strans.spec.ts` (lățimea butoanelor doar cu iconiță la 1920 px; cele două rânduri și insula la
  1100 px, cu densitatea mare la 1280 px și în Atelier la 1280 px). Otrăvurile: `test/otravuri/3.Bf.py`.

## Completarea din 22.12.2026 (felia 28.2↑-39): Verifică, Arată traseul și 3D, împreună

Cererea owner-ului din 22.12.2026, cu o captură a Insulelor la ~1000 px, cu cele trei butoane încercuite: „astea 3 ar trebui
sa stea impreuna” („Verifică vectorii” și „3D”, în extensia barei; „Arată traseul”, în colțul din dreapta-jos).

- **În Insule, peste telefon, „Arată traseul” stă în extensie**, în grupul vederii, înaintea lui 3D. Carcasa îl pune acolo
  (lista `extensie` a aranjamentului, `src/ui/aranjament.ts`; modulul editării îi lasă locul) și îl scoate din bara de jos.
  Butonul e același (aceeași acțiune din registru, aceeași tastă T, același sfat), deci și `data-actiune` rămâne unic.
- **Grupurile Verifică și vederea sunt lipite** (`.grupuri-lipite`): fără linia despărțitoare și fără gol, colțurile dintre
  ele drepte. Fiecare își păstrează categoria și culoarea din Setări › Bara: nicio culoare ținută în browser nu se pierde
  (unite într-o singură categorie, una dintre culorile alese ar fi plecat).
- **Pe telefon, în Atelier și în Clasic**, „Arată traseul” rămâne unde era (jos, respectiv bara de stare). Lipirea celor două
  grupuri se vede în toate aranjamentele cu extensia.
- **Locul:** extensia încape pe un rând la 1280 px, cu fontul lat, în ambele limbi; la 1024 px nimic nu iese din fereastră.
- **Proba:** `test/e2e/insule.traseu.spec.ts` și două cazuri noi în `bara.randuri.spec.ts`. Otrăvurile: `test/otravuri/28.2-39.py`.

## Mai multe file (3.Bz, 26.12.2026)

Culorile categoriilor din Setări › Bara (`cncvs2.bara`) urmează celelalte file ale aceluiași browser: o schimbare făcută într-o filă se vede pe loc în cealaltă, iar
aceea n-o mai acoperă cu valorile ei vechi. Reparația și probele: ADR 0330, „Mai multe file: celelalte setări ale aplicației”.
