# ADR 0284: Construcțiile din Easy 3Draw: piese noi pe familii, punctele de prindere și Modelul ca asamblare

**Starea:** acceptat pe 24.11.2026, cu toate recomandările (1a, 2a, 3a și toate cele patru grupe de piese, alese de owner
la întrebările puse în sesiune; „Răspunsurile owner-ului”, mai jos). Propus în aceeași zi, la cererea lui („ok, vreau sa
adaugi mai multe tipuri de piese pentru fiecare categoire, sau sa imbunatatesti piesele si configuratoarele care exista
deja. vreau ca userii sa poata crea cat mai multe piese, care sa fie si compatibile intre ele nu doar una cate una ci si
ca constructii complexe”), în sesiunea cloud a liniei bibliotecii (ramura `wip/3.Xh-biblioteca-ui`). **Felia 3.Ca
(conectorul perpendicular) implementată pe 24.11** („Implementat”, la capăt).
**Continuă:** ADR 0169 (rotițele), 0280 (roțile, fuliile, conicele, șenila), 0281 (piesele pe file), 0282 (elicele),
0168 (înălțimile din profilul imprimantei). **Se leagă de:** felia 3.Tu (unde stă axul pieselor rotunde în vederea „Modelul”;
propusă ca ADR 0283, la răspunsurile owner-ului): partea D de aici pleacă de la ce hotărăște ea. 3.Tu a fost a liniei
elicelor; din 24.11 seara e a acestei linii (predarea, la cererea owner-ului, în `docs/linii/elice.md`).

## Ce e azi (inventarul din 24.11, Easy 3Draw 18.23.0)

Atelierul are **27 de piese în patru familii** (`FAMILII`, `extensii/trenulet/sursa/planificator/atelier.ts`), fiecare cu
configuratorul ei, făcute de motorul `extensii/trenulet/sursa/lego/lego.ts` (`TIPURI`):

| Familia | Piesele |
|---|---|
| Cărămizi (10) | cărămidă / placă (orice formă pe grilă, știfturi sus sau la mijloc, găuri, știfturi laterale), pantă, pantă inversă, pană / aripă, rotund / con, știfturi pe lateral, suport, grindă (dreaptă, pe grilă, îndoită), cărămidă Technic, placă cu găuri |
| Legături (8) | știft (de 2 sau 3, și cu capăt de ax), ax, bucșă / conector, clemă, bară, mâner, bilă, cupă |
| Roți (7) | roată dințată, conică, coroană, conică dublă, fulie, roată cu anvelopă, șenilă (zala și pinionul) |
| Elice (3) | elice, elice de barcă, ventilator cu carcasă |

**Ce se potrivește azi cu ce:**

- toate piesele țin cotele LEGO (pasul de 8 mm, placa de 3,2 mm, gaura de știft, crucea axului), cu jocurile din
  calibrarea imprimantei: o piesă făcută aici se prinde de una LEGO și de alta făcută aici;
- perechile au ajutorul lor, câte unul pe mecanism: „Fă perechea” (roți dințate, conice, elice), cureaua dintre două
  fulii, „Fă șenila”, „Fă ventilatorul”; fiecare spune distanța dintre axe și pune piesele în listă;
- **vederea „Modelul”** așază piesele pe grila de știfturi (X și Y câte un știft, Z câte o placă, rotire din 90° în 90° în
  jurul verticalei), le colorează și le trimite în lista de printat. Textul ei o spune: „Nu verific dacă piesele se
  prind”. Există un singur model.

## Ce lipsește pentru „construcții complexe”

1. **Nimic nu leagă piesele în 3D.** Grinzile, axele și știfturile se pot înșira într-un plan; singura trecere între
   planuri e cărămida Technic (găuri orizontale, știfturi sus). Lipsesc conectorii cu găuri pe două sau trei axe și
   conectorii în unghi, adică exact piesele din care se fac cadre, șasiuri și brațe.
2. **Mecanismele se opresc la rotație.** Există angrenaje, curele și șenile; lipsesc mișcarea dreaptă (cremaliera),
   demultiplicarea mare (melcul), mișcarea alternativă (cama, manivela) și piesele care se rotesc una față de alta
   (placa turnantă, balamaua).
3. **Cărămizile n-au forme de clădit.** Arcul, balamaua, placa turnantă, cadrul (fereastra) lipsesc.
4. **Modelul nu știe ce e o prindere.** Piesele stau doar culcate, cum ies de pe pat: o roată nu se poate pune în
   picioare pe un ax, un ax nu se poate trece prin găurile a două grinzi. Nu se vede dacă două piese se prind, dacă
   plutesc sau dacă intră una în alta.
5. **O construcție nu e un lucru al ei.** Nu are nume, nu se pot ține mai multe, nu are o listă de piese a ei și nu se
   poate porni de la una gata făcută.

## Decizia propusă

Un program în cinci părți. Fiecare felie se termină cu ceva ce se poate printa sau încerca, cu Easy 3Draw la o versiune
nouă și cu rândul ei de „ce e nou” în bibliotecă.

### A. Piesele care leagă în 3D (familia Legături)

- **Conectorul perpendicular** („bloc cu găuri”): un bloc de 1 × 1 până la 1 × 5 pași, cu găuri de știft sau de ax pe
  lungime și, la alegere, cu găuri perpendiculare pe ele, pe a doua și pe a treia axă. Acoperă, dintr-un configurator,
  blocurile în cruce, conectorii 1 × 2 și 1 × 3 perpendiculari și colțarul.
- **Conectorul în unghi**: două manșoane de ax (sau un manșon și un știft) la un unghi ales, de la 0° la 180°, din
  22,5° în 22,5° (unghiurile conectorilor LEGO numerotați) sau scris de mână.
- **Axul cu opritor** și **știftul lung cu bucșă**: opțiuni noi în configuratoarele „Ax” și „Știft”, nu piese noi.

### B. Mecanismele și formele noi (Roți, Cărămizi, Elice)

- **Roți:** cremaliera (modulul roților dințate de aici, lungimea în știfturi, prinsă pe știfturi sau cu găuri de știft),
  melcul (pe ax, pentru roata dințată de 8, 16 sau 24), cama și manivela (discul excentric cu gaură de ax).
- **Cărămizi:** arcul (deschiderea și săgeata în știfturi), balamaua (cele două jumătăți, cu bolțul printat), placa
  turnantă (două discuri care se rotesc, 2 × 2 și 4 × 4), cadrul (fereastra: o cărămidă cu gol).
- **Elice:** roata cu palete (de apă sau de vânt), pe butucul roților.

### C. Punctele de prindere (motorul)

Fiecare piesă își spune **prinderile**: felul (știft, locaș, gaură de știft, gaură de ax, știft Technic, capăt de ax,
bară, clemă, bilă, cupă), locul și direcția, în milimetri, în sistemul piesei. Calculul stă în motor, pur, lângă piesa
lui (`Lego.prinderi(def)`), și e probat ca restul motorului: locurile pe hârtie și, pentru fiecare pereche care trebuie
să se prindă, cele două piese montate nu se pătrund și nu au joc peste cel din calibrare.

În configurator apare **„Se prinde cu”**: piesele din atelier care se potrivesc cu cea de pe ecran, fiecare cu un clic
care o deschide cu mărimile potrivite (axul de lungimea bună, grinda cu găurile la distanța angrenajului). E „Fă
perechea” de azi, făcut pentru toate piesele, dintr-un singur loc.

### D. Modelul ca asamblare

- **Orientarea pe trei axe:** o piesă se poate pune în picioare sau pe o parte (cele 24 de așezări drepte), nu doar
  rotită pe masă; pozițiile la jumătate de pas, pentru Technic.
- **Alipirea la prinderi:** o piesă nouă se așază pe prinderea aleasă a celei alese (știftul în locaș, axul în gaură),
  nu doar „deasupra”.
- **Verificarea:** modelul spune, pentru fiecare piesă, dacă e prinsă, dacă plutește sau dacă intră în alta. E un
  avertisment, nu un refuz: omul poate lăsa o piesă cum vrea.
- **Mai multe construcții:** fiecare cu numele ei, ținute în atelier ca lista de azi; lista de piese a construcției
  (câte bucăți din fiecare, grame, timp) și „Pune construcția în lista de printat”.

### E. Construcțiile gata

Câteva construcții de pornire, făcute din piesele de mai sus și deschise în Model, cu mărimile la alegere: șasiul cu
patru roți, cutia de angrenaje (raportul ales, cu grinzile găurite la distanțele bune), brațul de macara, barca cu
elice. Fiecare e un șablon din parametri, nu un desen fix.

## Feliile (propunere; fiecare, cam o jumătate de zi)

| # | Felia | Ce aduce |
|---|---|---|
| 3.Ca | Conectorul perpendicular | piesa și configuratorul; „Repede” pentru formele uzuale (gata pe 24.11) |
| 3.Cb | Conectorul în unghi; axul cu opritor, știftul lung cu bucșă | piesa și opțiunile noi |
| 3.Cc | Cremaliera | cu montajul față de roata dințată și „Fă perechea” (gata pe 24.11); melcul a trecut în 3.Cj |
| 3.Cd | Arcul | piesa și configuratorul (gata pe 25.11) |
| 3.Ce | Punctele de prindere și „Se prinde cu” | motorul și panoul din configurator, pentru toate piesele (gata pe 25.11) |
| 3.Cf | Modelul: orientarea pe trei axe și alipirea la prinderi | după 3.Tu (ADR 0283; a acestei linii din 24.11 seara); pe bucăți: 3.Cf-1, alipirea la prinderi, cu piesele legate (gata pe 25.11), și 3.Cf-2, orientarea pe trei axe și pozițiile la jumătate de pas |
| 3.Cg | Modelul: verificarea (prins, plutește, se ciocnește) | avertismente pe piese și în listă |
| 3.Ch | Construcțiile cu nume și lista lor de piese | mai multe construcții în atelier |
| 3.Ci | Construcțiile gata | patru șabloane |
| 3.Cj | Melcul, cama și manivela, cadrul, roata cu palete | restul pieselor din B, pe bucăți: 3.Cj-1, cama, 3.Cj-2, roata cu palete, 3.Cj-3, cadrul, și 3.Cj-4, șurubul melc (toate gata pe 25.11) |
| 3.Ck | Balamaua și placa turnantă | despărțite de 3.Cd: au jocuri de mișcare care se potrivesc pe piese tipărite; pe bucăți: 3.Ck-1, placa turnantă, și 3.Ck-2, balamaua (amândouă gata pe 26.11) |

## Marginile

- **Doar pachetul extensiei se schimbă.** Nimic în aplicația cvs2: nici pornirea, nici totalul, nici documentul, nici
  serverul. Fiecare felie ia versiunea următoare a lui Easy 3Draw și își scrie rândul în `extensii/biblioteca.json`.
- **Aceleași date.** O listă sau un model salvat azi se deschide la fel; piesele noi sunt tipuri noi, iar ce adaugă
  Modelul (orientarea) lipsește din piesele vechi și înseamnă „culcată”, ca azi.
- **Referințele v18 ale motorului nu se schimbă**; piesele noi își au probele lor: plasa închisă, cotele pe hârtie,
  perechea montată fără pătrundere, e2e în atelier, engleza, otrăvurile.
- **Cotele LEGO se măsoară, nu se copiază:** din fișierele LDraw, ținute în afara repo-ului, ca la roți și la elice.
  Nicio piesă nu poartă nume sau desene ale altcuiva; „Ca LEGO <număr>” e doar un reper de mărime.
- **Se printează fără suport** unde se poate; unde nu, configuratorul o spune.

## Întrebările (recomandarea e „a”)

1. **Cu ce începem.** (a) Cu piesele care leagă în 3D și cu mecanismele (3.Ca–3.Cc), fiindcă fără ele construcțiile nu
   ies din plan; (b) cu Modelul ca asamblare (3.Ce–3.Cg), pe piesele de azi; (c) cu cărămizile de clădit (3.Cd).
2. **Verificarea din Model.** (a) Avertisment: arăt ce nu se prinde sau se ciocnește, dar piesa rămâne unde o pui;
   (b) refuz: o piesă care nu se prinde nu se poate pune.
3. **Construcțiile gata (3.Ci).** (a) Da, cele patru de mai sus, după Model; (b) nu acum; (c) altele: spune care.
4. **Lista pieselor noi.** (a) Cea de mai sus; (b) scoți sau adaugi: spune care.

## Răspunsurile owner-ului (24.11.2026)

1. **Cu ce începem:** a, piesele care leagă în 3D și mecanismele (3.Ca–3.Cc).
2. **Verificarea din Model:** a, avertisment (piesa rămâne unde o pui).
3. **Construcțiile gata:** a, cele patru (șasiul, cutia de angrenaje, brațul de macara, barca cu elice), după Model.
4. **Lista pieselor noi:** toate cele patru grupe (conectorii 3D, mecanismele, cărămizile de clădit, roata cu palete).

## Răspunsurile owner-ului la 3.Cf (25.11.2026)

Trei întrebări de proiectare, puse în sesiunea liniei înaintea codului:

1. **Cu ce parte începe felia:** alipirea la prinderi (recomandarea). Orientarea de mână pe trei axe și pozițiile la
   jumătate de pas vin după ea, în 3.Cf-2.
2. **Cum se alege prinderea pe care se așază piesa nouă:** din puncte în vederea 3D (recomandarea), cu aceeași listă
   și în editor, pentru tastatură și pentru prinderile greu de atins.
3. **După alipire, piesele rămân legate?** „Da, piesa alipită urmează baza” (recomandarea era ca piesa doar să fie pusă
   acolo): o piesă alipită ține minte de ce e prinsă și se mută odată cu baza ei.

## Se redeschide dacă

- owner-ul alege altă ordine sau altă listă de piese;
- 3.Tu (axul pieselor rotunde în Model) hotărăște altfel decât presupune partea D;
- o piesă nouă nu se poate printa fără suport la mărimile uzuale (atunci, în două bucăți sau cu altă așezare);
- pachetul extensiei trece de o mărime care îngreunează instalarea (azi, sub 0,5 MB).

## Implementat (3.Ca, 24.11.2026)

**Conectorul perpendicular** (tipul `conector`, fila Legături, Easy 3Draw 18.24.0):

- **Piesa:** un bloc culcat, de 1 până la 5 pași, cu secțiunea pătrată cât grosimea grinzii groase (7,8 × 7,8 mm) și
  lungimea 8·n − 0,2 mm. Fiecare pas are gaura lui, în mijlocul pasului: de știft (cu lamaj pe fețele prin care iese), de
  ax (crucea) sau niciuna, pe axa lui: în sus, de-a latul sau, doar la capete, în lung. Găurile stau în pași diferiți,
  deci nu se taie una pe alta; cea în lung intră din capăt cât un pas și se oprește în vecin (singură, trece prin tot).
  Diametrele și jocurile sunt cele ale grinzii, din calibrare. Se printează culcat, fără suport.
- **Configuratorul:** lungimea, formele gata („Repede”: crucea 1 × 2, ax–știft–ax, două știfturi și ax, colțul pe trei
  axe) și, pe fiecare pas, felul găurii și axa ei. „În lung” se poate alege doar la capete; un pas ajuns la mijloc își
  trece gaura în sus; un pas plin n-are axă. Numele piesei își spune pașii („Conector 1×3: ax în lung, știft sus, știft
  lateral”), deci două forme diferite au nume și fișiere diferite.
- **Față de propunere:** formele gata nu poartă numere de piese LEGO. Cotele pieselor LEGO se măsoară din LDraw, iar
  fișierele lui nu sunt în containerul sesiunii; forma (ce gaură, pe ce axă) nu are nevoie de ele, iar mărimile sunt
  cele ale grinzii de aici. Colțurile blocului sunt drepte (stă cu o față întreagă pe pat).
- **Motorul spune ce nu se poate:** o gaură în lung la mijloc rămâne plină, cu avertisment; blocul fără nicio gaură, la
  fel. Peste 5 pași se iau primii cinci; un cod necunoscut e o gaură de știft în sus.
- **Probele:** unitare 8 (`test/unit/trenulet.conector.test.ts`): corpul închis și cotele pe toată plaja (peste 80 de
  forme), iar găurile judecate punct cu punct, după numărul de înfășurare al plasei (în lemn sau în gol), fără să știe
  cum e făcută piesa: diametrul din calibrare în cele patru direcții, lamajul pe fețe, crucea axului, gaura în lung care
  se oprește în vecin, blocul dintr-o bucată. E2e 4 (`test/e2e/trenulet.conector.spec.ts`): fila și piesa, configuratorul,
  STL-ul descărcat (închis, cu cotele), lista și modelul, avertismentul. Probele filelor, căutării („con” o găsește) și
  pictogramelor, la zi.
- **Mărimea:** doar pachetul extensiei (480,9 → 481,1 kB cu stilul); aplicația, neschimbată.
- **Felia următoare (3.Cb):** conectorul în unghi, axul cu opritor, știftul lung cu bucșă (mai jos).

## Implementat (3.Cb, 24.11.2026)

**Conectorul în unghi** (tipul `conectorUnghi`, fila Legături), **axul cu opritor** și **știftul cu bucșă** (opțiuni noi
ale axului și ale știftului); Easy 3Draw 18.25.0.

- **Conectorul în unghi:** un butuc rotund în picioare (Ø 7,8), cu gaura lui verticală (de știft, cu lamaj pe ambele
  fețe; de ax; sau plin), din care pleacă 1–4 brațe pătrate (7,8 × 7,8), culcate pe masă. Fiecare braț are pe axa lui un
  manșon orb, adânc de un pas: de la 4 mm de centrul butucului până la gură (11,9 mm); de ax (crucea) sau de știft (gaura
  grinzii, cu lamaj la gură). Laturile brațului pleacă tangent din butuc (un „umăr” plin, fără cercul găurii), deci
  piesa n-are crestături între butuc și brațe. Se printează culcat, fără suport.
- **Unghiurile:** două brațe stau la cel puțin 90° unul de altul. Sub 90°, un braț ar intra în manșonul celuilalt
  (socotit pe hârtie: la 67,5°, colțul manșonului cade în brațul vecin); de aceea plaja din propunere („de la 0° la
  180°”) e, de fapt, 90°–180° pentru două brațe, iar „0°” e conectorul cu un singur braț. Motorul lasă afară brațul
  care nu încape și o spune.
- **Configuratorul:** formele gata („Repede”: Nr. 1–6, cu unghiurile conectorilor LEGO numerotați: un braț, 180°,
  157,5°, 135°, 112,5°, 90°; apoi T, Cruce, Y), numărul brațelor (1–4), butucul, iar pe fiecare braț manșonul și, de la
  al doilea, unghiul față de primul (în trepte de 22,5° sau scris de mână, la zecimi de grad). Câmpul primește doar ce
  încape între marginile lui (la cel puțin 90° de vecini; cu două brațe, până la 180°, fiindcă dincolo e aceeași piesă,
  întoarsă); un braț mutat îi împinge pe următorii. O formă gata și un alt număr de brațe țin manșoanele alese. Numele
  piesei își spune brațele („Conector în unghi: ax, știft 120°, ax 240°, butuc de ax”).
- **Axul cu opritor:** bifa „Cu opritor la un capăt” în configuratorul axului. Un disc cât gulerul știftului (Ø 6),
  gros de 1 mm, în lungimea axului (axul 4 are tot 31,8 mm), tăiat de masă ca să stea culcat. Se sprijină pe fața
  grinzii (intră în lamajul găurii, Ø 6,4). Fără bifă, axul e cel de până acum, triunghi cu triunghi.
- **Știftul cu bucșă:** al treilea capăt scurt al știftului („Știft”, „Ax”, „Bucșă”), la 2 și la 3. Partea scurtă e un
  cilindru plin de Ø 7,2 (cât bucșa), lung de un pas, tăiat de masă; știftul nu mai are guler (bucșa se sprijină pe
  grindă) și are fantă doar la capătul rotund.
- **Găsite pe drum, de probe și la privire:** (1) discul opritorului ieșea teșit sub axă (conturul sărea de la masă
  direct la mijloc): l-a prins proba punct cu punct; (2) brațul conectorului pornea drept din peretele rotund al
  butucului, cu crestături de jumătate de milimetru pe părți: văzut în captură, îndreptat cu umărul tangent; (3) colțul
  umărului cădea exact pe un vârf al cercului butucului, deci două corpuri închise își împărțeau o muchie, iar STL-ul
  ieșea „deschis” la cine îl citește: l-a prins proba din browser a STL-ului; umărul începe acum la 0,2 mm după centru,
  iar proba unitară judecă plasa și ca STL (`muchiiFaraPereche`).
- **Lăsat cum era:** știftul obișnuit „fără fantă” iese mai lung cu 0,02 mm (corpul lui pornește de la −0,01); e așa din
  v18, iar referințele lui sunt fixate. Știftul cu bucșă nu moștenește abaterea.
- **Probele:** unitare 13 (`test/unit/trenulet.unghi.test.ts`, 9; `test/unit/trenulet.opritor.test.ts`, 4), cu
  ajutoarele comune în `test/unit/ajutor-plasa-lego.ts` (numărul de înfășurare, amprenta plasei, muchiile ca în STL);
  e2e 6 (`test/e2e/trenulet.unghi.spec.ts`; una deschide un conector stricat venit din stocare și îl cere îndreptat ca în
  motor). Probele filelor („Legături 10”), galeriilor, căutării („con”) și
  pictogramelor, la zi.
- **Mărimea:** doar pachetul extensiei (481,1 → 485,4 kB); aplicația, neschimbată.
- **Felia următoare (3.Cc):** cremaliera (mai jos).

## Implementat (3.Cc, 24.11.2026)

**Cremaliera** (tipul `cremaliera`, fila Roți; Easy 3Draw 18.26.0).

- **Piesa:** o bară lată cât un știft (7,8 mm), lungă de 2–24 de știfturi, cu dinți drepți deasupra. Dinții au profilul
  cu care motorul taie roțile de aici (20°, capul m, piciorul 1,25·m): la linia de divizare, dintele are π·m / 2 − 2 ×
  jocul din calibrare, deci jocul cu o roată e același ca între două roți. Încap doar dinți întregi, așezați pe mijlocul
  piesei (cremaliera 1 × 4 are 10 dinți, ca cea LEGO). Se printează în picioare, cu dinții în sus, fără suport.
- **Prinderea:** pe știfturi (dedesubt e chiar placa 1 × n a motorului, fără știfturi sus) sau cu găuri de știft de-a
  latul, câte una pe pas, la înălțimea găurilor unei grinzi.
- **Înălțimea, după roata pereche:** linia de divizare stă acolo unde axul roții cade pe grilă: în gaura unei cărămizi
  Technic (5,8 mm) ridicate cu k plăci, respectiv în găurile de la k pași (8 mm) deasupra găurilor cremalierei, cu cel mai
  mic k la care sub dinți rămâne lemn (0,5 mm peste placă; 0,8 mm peste lamajul găurii). Pentru roata de 8, pe știfturi:
  linia de divizare la 5 mm, axul la 9 mm, cărămida cu o placă mai sus. Configuratorul scrie montajul în cuvinte și cât
  înaintează cremaliera la o rotație a roții (π·m·z); „Fă perechea” pune în listă cremaliera și roata ei (aceeași piesă
  cu roata din editorul roților).
- **Angrenarea e probată pe plase, nu doar pe hârtie:** roata făcută de motor, cu axul unde spune montajul, se
  rostogolește peste un pas întreg fără să intre în cremalieră; martorii (axul coborât peste jocul de la fund, o jumătate
  de pas alături, rostogolirea în sensul greșit) intră, iar jocul dintre dinți iese cel de pe hârtie (2 × jocul de fiecare
  parte).
- **Lăsat pentru mai târziu:** dinții nu se continuă de la o cremalieră la alta pusă cap la cap (pasul π·m nu cade pe
  grila de 8 mm; LEGO folosește pasul de 3,2 mm): pentru o cursă lungă se face o cremalieră mai lungă (până la 24 de
  știfturi, 191,8 mm). Pasul „pe grilă” rămâne o opțiune de adăugat dacă e cerută.
- **Melcul a trecut în 3.Cj.** Are nevoie întâi de dovada, pe plase, că nu se pătrunde cu roata dreaptă (dinții roții
  sunt drepți, spira e înclinată) și de o hotărâre despre tipărire: la diametrul de divizare de 8 mm, cerut de grila
  LEGO (axele la 4 + z / 2 mm), între gaura de ax și fundul spirei rămân 0,25 mm, iar flancul de jos al spirei stă în
  consolă la 70°.
- **Găsit pe drum:** fețele barei cu dinți nu se pot triunghiula cu `prisma` (poligonul are multe colțuri intrate și
  ieșea cu muchii deschise); se fac cu `prismaGauri` (earcut). Câmpurile editorului au prefixul lor (`at-crm-`): `at-cr-`
  e al coroanei, `at-cm-` al clemei.
- **Probele:** unitare 9 (`test/unit/trenulet.cremaliera.test.ts`), e2e 4 (`test/e2e/trenulet.cremaliera.spec.ts`).
  Probele filelor („Roți 8”), galeriilor și pictogramelor, la zi.
- **Mărimea:** doar pachetul extensiei (485,4 → 488,7 kB); aplicația, neschimbată.
- **Felia următoare (3.Cd):** arcul (mai jos).

## Implementat (3.Cd, 25.11.2026)

**Arcul** (tipul `arc`, fila Cărămizi; Easy 3Draw 18.27.0).

- **Piesa:** o cărămidă 1 × n (3–16 știfturi), înaltă de 1–4 cărămizi, cu știfturi pe toată lungimea și cu o boltă
  dedesubt. Picioarele sunt primul și ultimul știft: două cărămizi 1 × 1 ale motorului, goale pe dedesubt, deci stau pe
  știfturi; între ele, puntea, care intră 0,5 mm în pereții picioarelor.
- **Bolta:** un arc de cerc prin cele două colțuri de jos ale deschiderii (deschiderea e (n − 2) × 8 + 0,2 mm). Urcă
  jumătate din deschidere (semicerc), dar nu mai mult decât înălțimea piesei fără 1,6 mm: arcul 1 × 4 urcă 8 mm și lasă
  1,6 mm deasupra; arcul 1 × 6 × 2 e un semicerc de 16,1 mm. „Joasă” urcă pe jumătate.
- **Configuratorul:** lungimea, înălțimea în cărămizi, bolta (înaltă sau joasă), mărimile uzuale („Repede”: 1×3, 1×4,
  1×6, 1×6×2, 1×8×2, 1×12×3) și cotele bolții în cuvinte. Numele e ca la arcele LEGO („Arc 1×6×2”).
- **Tipărirea:** în picioare. O boltă rotundă și mică iese de obicei curat fără suport; una lată sau joasă are vârful
  aproape orizontal și cere suport sub ea. Configuratorul o spune; pragul adevărat îl arată imprimanta.
- **Găsit pe drum:** muchia de la piciorul bolții cădea exact pe muchia de jos a peretelui piciorului (două corpuri cu
  o muchie comună); marginea de jos a punții stă acum la 0,01 mm de masă.
- **Balamaua și placa turnantă au trecut în 3.Ck.** Amândouă au jocuri de mișcare (între articulații, între discuri)
  care nu se pot hotărî pe hârtie: se potrivesc pe piese tipărite, după ce owner-ul încearcă primele piese ale liniei.
- **Probele:** unitare 7 (`test/unit/trenulet.arc.test.ts`: bolta judecată punct cu punct pe cerc, picioarele comparate
  cu o cărămidă 1 × 1, legătura, știfturile), e2e 3 (`test/e2e/trenulet.arc.spec.ts`). Probele filelor („Cărămizi 11”),
  galeriilor și pictogramelor, la zi.
- **Mărimea:** doar pachetul extensiei (488,7 → 491,4 kB); aplicația, neschimbată.
- **Felia următoare (3.Ce):** punctele de prindere și „Se prinde cu”.

## Implementat (3.Ce, 25.11.2026)

**Punctele de prindere și „Se prinde cu”** (Easy 3Draw 18.28.0).

- **Fiecare piesă își spune prinderile**, odată cu plasa: `construieste(def).prinderi` (și `Lego.prinderi(def)`). O
  prindere are felul, locul `p`, direcția `d` (unitară, spre afară) și lungimea, în milimetri, în sistemul plasei.
  Felurile sunt unsprezece: știft, locaș, gaură de știft, gaură de ax, **gaură de bară** (știftul gol; adăugată față de
  lista de mai sus), știft Technic, capăt de ax, bară, clemă, bilă, cupă.
- **Convenția:** la tată (știft, știft Technic, capăt de ax, bară, bilă), `p` e rădăcina, unde ajunge fața piesei
  pereche când prinderea e făcută până la capăt; la mamă (locaș, găuri, clemă, cupă), `p` e mijlocul gurii, pe fața
  piesei. Două prinderi sunt făcute când `p` coincid și `d` sunt opuse. În plus: `orb` (gaura nu trece), `r` (un braț
  al crucii, la ax și la gaura lui), `guler` și `lamaj` (gulerul unui știft Technic intră în lamajul găurii, cât
  încap amândouă: într-o grindă subțire sau într-o placă, știftul rămâne cu gulerul afară).
- **Compilatorul cere prinderile fiecărei piese:** `prinderi` e câmp obligatoriu al rezultatului unei piese (tipul
  `Corp`), deci o piesă nouă nu se poate scrie fără el; proba îi cere și o mostră, cu numerele de pe hârtie.
- **Montajul** (`Lego.montaj(a, b, unghi)`): mutarea rigidă care duce piesa prinderii `b` pe prinderea `a`. Două cruci
  se potrivesc singure, braț pe braț; un tată mai lung decât o gaură oarbă se oprește în fundul ei; gulerul intră în
  lamaj. E baza alipirii din Model (3.Cf).
- **„Se prinde cu”, în configurator**, sub butoanele piesei: închis, un rând cu ce are piesa, numărat ca un om („8
  știfturi · 8 locașuri”, „5 găuri de știft”, „1 ax”); deschis, câte un rând pe fel („Pe știfturi”, „În găurile de ax”,
  „Pe ax”…), cu piesele atelierului care se potrivesc, fiecare cu pictograma ei. Celelalte piese se judecă așa cum sunt
  acum în editoarele lor (o roată fără gaură nu mai stă pe ax). Un clic deschide piesa; **axul și știftul vin cu
  lungimea potrivită** piesei de pe ecran (axul trece prin gaura cea mai adâncă și mai iese un pas; știftul de 3, doar
  unde gaura trece de un pas) și o spun. De la piesa deschisă, drumul înapoi e în același panou.
- **Roata dințată își spune și grinda perechii:** când axele cad pe grila de 8 mm (24 cu 24: o grindă de 4; 24 cu 8: de
  3), cu „Pune grinda în listă”; altfel spune că nu cad pe grilă.
- **Ce nu face încă:** celelalte piese se deschid cu mărimile din editorul lor (o cărămidă nu ia forma știfturilor de
  sub ea: i-ar șterge omului forma desenată); alipirea în Model vine în 3.Cf.
- **Găsit pe drum, pe plase:**
  - **bila nu stă în centrul găurii cupei.** Gaura sferică a cupei are fundul plat, cu 0,3 mm peste polul ei, iar bila
    (Ø 5,9 în gaura de Ø 6,1) ajunge cu 0,2 mm sub el. Bila se așază deci pe fundul plat, cu centrul la 0,2 mm deasupra
    centrului găurii, și e ținută de buza gurii; prinderea cupei e dată acolo. Geometria cupei nu s-a schimbat
    (referințele v18): dacă articulația tipărită iese prea strânsă sau prea moale, aici e locul de umblat;
  - **știfturile plăcii 2 × 2 de sub bilă și de sub cupă nu sunt prinderi:** o piesă pusă pe ele ar intra în bilă sau
    în cupă (motorul avertiza deja la cupă);
  - **clema e mai îngustă în față decât raza ei:** marginea piesei e la capetele gurii, nu la raza inelului.
- **Probele:** unitare 15 (`test/unit/trenulet.prinderi.test.ts`): 88 de mostre, cel puțin una pe fiecare tip al
  motorului, cu numerele de pe hârtie; **fiecare prindere declarată e întrebată pe plasă**, punct cu punct (știftul e
  plin și are loc în jur, locașul îl ține din două părți, gaura e rotundă sau în cruce, cu lamajul spus, bara e liberă,
  clema are o singură gură, bila și cupa); o declarație mincinoasă (mutată cu 0,4 mm, întoarsă, de alt fel, prea
  lungă) cade; 17 perechi montate pe plasele amândurora nu se pătrund, iar mutate cu 0,4 mm într-o parte se pătrund.
  În browser 7 (`test/e2e/trenulet.prinderi.spec.ts`), plus engleza panoului în proba limbii.
- **Proba pe plase, mai repede:** „în lemn / în gol” se socotește doar pe triunghiurile din dreptul punctului
  (`infasurareRepede`, în `test/unit/ajutor-plasa-lego.ts`), cu aceeași aritmetică pe triunghi; o probă o compară cu
  numărarea completă pe 13 500 de puncte. Proba prinderilor ține 8 s (50 s fără).
- **Mărimea:** doar pachetul extensiei (491,4 → 501,6 kB: a trecut de pragul de 0,5 MB din „Se redeschide dacă”;
  instalarea nu se simte, dar pragul e de hotărât din nou); aplicația, neschimbată.
- **Felia următoare:** 3.Tu (piesele rotunde pe același ax în „Modelul”), la răspunsurile owner-ului, apoi 3.Cf.
  (3.Tu, făcută pe 25.11: ADR 0283, Easy 3Draw 18.33.0.)

## Implementat (3.Cj-1, 25.11.2026)

**Cama** (tipul `cama`, fila Roți; Easy 3Draw 18.29.0). Prima piesă din 3.Cj, care se face pe bucăți: 3.Cj-1 cama, apoi
roata cu palete, cadrul și melcul.

- **Piesa:** un disc pe ax, cu marginea la o distanță de ax care se schimbă în timpul rotației, de la raza de bază
  (jumătate din diametrul cerut) la raza de bază plus cursa. Un tachet sprijinit pe ea (capătul unei grinzi, un ax într-un
  ghidaj) urcă și coboară cu cursa, o dată pe tură. Se tipărește culcată, fără suport.
- **Trei forme:** excentricul (un cerc cu axul mutat din mijloc cu jumătate din cursă: urcă și coboară lin), para
  (cercul de bază și un nas rotund, legate prin tangente: stă jos mai mult de jumătate de tură, apoi urcă scurt) și
  melcul (raza crește liniar pe o tură întreagă, apoi cade: într-un singur sens).
- **Parametrii:** diametrul de bază 10–64 mm, cursa 1–24 mm, grosimea 1–20 mm (implicit 7,8, cât o grindă), gaura de ax
  sau rotundă. La cea mai mică, între colțul crucii și margine rămân 2,3 mm.
- **„Manivela” din planul de mai sus nu e o piesă nouă:** o grindă cu o gaură de ax la un capăt și găuri de știft în
  rest se face deja din editorul grinzilor, iar discul cu găuri de știft pe cercul de 8 mm e fața „cu găuri de știft” a
  fuliei.
- **Prinderile:** gaura de pe ax; „Se prinde cu” îi propune axul de lungimea bună, iar axul o propune înapoi.
- **Probele:** unitare 6 (`test/unit/trenulet.cama.test.ts`): **raza se judecă pe plasă**, din 5 în 5 grade, față de
  formula de pe hârtie a fiecărei forme (para, ca înfășurătoare convexă a două cercuri, socotită altfel decât în motor);
  e2e 3 (`test/e2e/trenulet.cama.spec.ts`). Probele filelor („Roți 9”), galeriilor, pictogramelor și ale panoului „Se
  prinde cu”, la zi.
- **Mărimea:** doar pachetul extensiei (501,6 → 504,7 kB); aplicația, neschimbată.

## Implementat (3.Cj-2, 25.11.2026)

**Roata cu palete** (tipul `roataPalete`, fila Elice; Easy 3Draw 18.30.0). A doua piesă din 3.Cj.

- **Piesa:** butucul roților, paletele pornite din el, egal depărtate, până la diametrul cerut, și, la alegere, un disc
  pe fața de jos, care le ține între ele. Pe un ax, între două grinzi, împinge o barcă sau e învârtită de un jet de apă
  ori de aer. Paletele sunt pereți drepți, deci se tipărește culcată, fără suport.
- **Parametrii:** diametrul 24–160 mm (implicit 64; „Repede”: 32, 48, 64, 96, adică 4, 6, 8 și 12 știfturi), paletele
  4–24 (implicit 8), lățimea 4–40 mm (implicit 15,8, cât două grinzi), palete drepte sau curbate, cu disc sau fără,
  gaura de ax sau rotundă.
- **Paletele:** groase de 2 % din diametru, cel puțin 1,6 mm; discul, 1,2 mm. Drepte: pe rază. Curbate: arce de cerc cu
  coarda pe rază și săgeata de o cincime din lungimea paletei, toate în aceeași parte, ca niște cupe. Vârful fiecărei
  palete stă pe cercul roții (colțurile și mijlocul lui), deci roata are chiar diametrul cerut.
- **Butucul crește cu paletele:** cel al roților (raza 4,8), dar cel puțin 2,5 grosimi de paletă și cât să rămână 0,8 mm
  între palete lângă el; paleta curbată taie butucul pieziș, deci ține acolo de 1,38 ori grosimea ei. Butucul nu trece
  de jumătatea razei: de aici, câte palete încap pe o roată mică (la Ø24, 15 drepte sau 12 curbate). Motorul aduce
  numărul în margine și o spune; editorul ține paletele câte încap și scrie marginea lângă câmp.
- **Hotărât la implementare, capătul de la butuc al paletei curbate:** paleta pleacă din butuc pieziș (la 43,6° de
  rază), deci marginea ei de jos începe în afara butucului. Prima formă prelungea arcul înapoi până intrau amândouă
  colțurile în butuc; la roțile mici, marginea de jos doar atingea butucul, iar arcul îl ocolea și ieșea de partea
  cealaltă, ca o a doua paletă. A arătat-o proba, care numără paletele pe plasă (8 în loc de 4). Acum capătul coboară
  de la marginea de jos pe rază, până în butuc, și nu rămâne nicio crăpătură între paletă și butuc.
- **Prinderile:** gaura de pe ax; „Se prinde cu” îi propune axul de 3 (la lățimea implicită), iar axul o propune înapoi.
- **Probele:** unitare 8 (`test/unit/trenulet.palete.test.ts`). **Paletele se numără pe plasă:** pe cercuri dintre
  butuc și vârf, lemnul și golul alternează de atâtea ori câte palete sunt, iar fiecare e groasă cât pe hârtie; arcul
  paletei curbate, în puncte de pe hârtie (pe arc, lemn; la 1,1 mm de el, gol); butucul, pe hârtie, la zece mărimi;
  pe toată plaja (64 de roți), plasa închisă, gaura liberă, paletele câte s-au cerut și prinse de butuc. În browser 3
  (`test/e2e/trenulet.palete.spec.ts`), plus engleza editorului în proba limbii. Probele filelor („Elice 4”),
  galeriilor, pictogramelor, căutării și ale panoului „Se prinde cu”, la zi.
- **Mărimea:** doar pachetul extensiei (504,7 → 508,4 kB); aplicația, neschimbată.

## Implementat (3.Cj-3, 25.11.2026)

**Cadrul (fereastra)** (tipul `cadru`, fila Cărămizi; Easy 3Draw 18.31.0). A treia piesă din 3.Cj.

- **Piesa:** o cărămidă 1 × n cu un gol prin ea: o fereastră, o ușă, un portal. Jos, pragul: o placă obișnuită, goală pe
  dedesubt, deci piesa stă pe știfturi. Pe margini, doi stâlpi groși cât rama. Sus, buiandrugul: o placă plină, cu
  știfturi pe toată lungimea, deci se clădește peste ea. Se tipărește în picioare, fără suport: buiandrugul trece peste
  gol ca o punte.
- **Parametrii:** lungimea 2–8 știfturi (implicit 4), înălțimea 2–6 cărămizi (implicit 3), rama 1,2–4 mm (implicit 1,6),
  colțurile de sus ale golului, drepte sau teșite; mărimile uzuale („Repede”): 1×2×2, 1×2×3, 1×4×3, 1×4×5, 1×4×6.
- **Golul:** lat cât piesa fără cele două rame, înalt cât piesa fără prag și fără buiandrug (câte o placă). Cu colțurile
  teșite la 45°, puntea de sus (ce se tipărește în aer) se scurtează până la un știft, cât îi lasă înălțimea golului
  fără 2 mm (cât rămâne stâlpul drept). Editorul scrie golul și puntea, iar peste 40 mm spune că puntea se poate lăsa.
- **Hotărât la implementare:** stâlpii și buiandrugul sunt un singur corp (profilul cu golul, întins pe adâncime), la
  fața pragului și intrat 0,3 mm în capacul lui. Prima formă îl retrăgea cu 0,01 mm față de fețele pragului, ca două
  corpuri să nu-și împartă muchii; otrava care scotea retragerea a trecut toate probele (muchiile nu coincid nici fără
  ea), deci retragerea a ieșit din cod.
- **Prinderile:** locașurile pragului (câte unul pe știft) și știfturile de pe buiandrug; „Se prinde cu” îl leagă de
  cărămizi în amândouă sensurile.
- **Probele:** unitare 6 (`test/unit/trenulet.cadru.test.ts`): golul, judecat pe plasă la 0,15 mm de marginile lui, pe
  toată adâncimea; teșitura, în puncte de pe hârtie de o parte și de alta a ei; știfturile, până la marginea lor;
  locașurile, libere până sub capac; 120 de cadre pe toată plaja, cu plasa închisă și cotele de pe hârtie. În browser 3
  (`test/e2e/trenulet.cadru.spec.ts`). Probele filelor („Cărămizi 12”), galeriilor, pictogramelor, căutării și ale
  panoului „Se prinde cu”, la zi.
- **Mărimea:** doar pachetul extensiei (508,4 → 510,8 kB); aplicația, neschimbată.

## Implementat (3.Cj-4, 25.11.2026)

**Șurubul melc** (tipul `melc`, fila Roți; Easy 3Draw 18.32.0). Ultima piesă din 3.Cj.

- **Piesa:** un șurub pe ax, cu o spiră (un singur început, pe dreapta, ca la LEGO 4716). Într-un plan care trece prin
  ax, spira are profilul cremalierei de referință a roților de aici (20°, capul 1, piciorul 1,25, pasul π: modulul 1).
  În planul de mijloc al roții pereche, melcul e deci chiar cremaliera cu care motorul taie roțile: se prinde cu orice
  roată dreaptă de aici, cu axele în cruce, la `diam / 2 + z / 2`. La o tură a melcului, roata înaintează cu un dinte;
  roata nu poate întoarce melcul.
- **Parametrii:** diametrul de divizare, 8 mm („ca LEGO”) sau 16 mm („gros”); lungimea, 1–4 știfturi (8 · n − 0,2 mm);
  gaura de ax, în cruce, prin toată lungimea. Roata pereche (8–80 de dinți) e a editorului, nu a piesei: din ea se
  scrie montajul și pe ea o pune „Fă perechea” în listă (dreaptă, de 3,8 mm, cu gaură de ax: aceeași piesă cu cea din
  editorul roților).
- **Măsurat în LDraw, înaintea codului (4716):** Ø10,16 la vârf, Ø5,6 la fund, pasul 3,2 mm (8 LDU), 16 mm lungime,
  flancuri de aproape 20°, spira pe dreapta. Al nostru are Ø10 la vârf, Ø5,5 la fund și pasul π, al roților de aici
  (modelul LDraw rotunjește pasul la grilă).
- **Montajul:** cu melcul Ø8, roțile de 8, 24 și 40 de dinți cad la 1, 2 și 3 știfturi (ca la LEGO), iar cea de 16, la
  un știft și jumătate; cu melcul Ø16, roțile de 16 și 32 cad la 2 și 3 știfturi. Editorul spune unde cade axul roții:
  pe grila de știfturi, la jumătatea ei sau în afara ei (pe grilă cad roțile cu dinții din 8 în 8).
- **Subțierea spirei:** spira e înclinată (7,1° la Ø8, 3,6° la Ø16), iar dinții roții sunt drepți: spre marginile
  roții, spira mănâncă din joc. În studiul dinaintea codului (melcul pe hârtie, roata motorului pe plasă), fără
  subțiere, jocul pe o parte era 0,21 mm la Ø8 și 0,26 mm la Ø16, față de 2 · jocul dinților = 0,30 mm, cât e între
  două roți. Spira e deci subțiată pe fiecare flanc cu 0,1 mm la Ø8 și cu 0,05 mm la Ø16. Măsurat apoi pe plasele
  motorului: 0,30–0,32 mm pe o parte, cu roțile de 8, 16, 24, 40 și 80 de dinți, late de 3,8 și de 7,8 mm, fără nicio
  pătrundere la nicio fază; jocul urmează calibrarea (0,10–0,12 mm la jocul de 0,05; 0,47–0,52 mm la 0,25).
- **Miezul subțire la Ø8:** între colțul crucii (√(2,5² + 1²) = 2,69 mm de ax) și fundul spirei (2,75 mm) rămân
  0,06 mm; la vârful brațului, 0,25 mm (cifra din secțiunea 3.Cc). Un program de feliere nu tipărește asemenea pereți:
  miezul e, de fapt, patru coloane între brațele crucii, legate între ele de spiră. Editorul o spune și trimite la Ø16
  pentru sarcină (acolo rămân 4,06 mm). Nu e un avertisment al piesei: tot așa e făcută și piesa LEGO.
- **Tipărirea:** în picioare. Flancul de jos al spirei stă în consolă, la 70° de verticală; editorul recomandă straturi
  subțiri sau suport. **Nedovedit pe imprimantă:** rândul din coada owner-ului (fișa etapei 3).
- **Plasa:** secțiunea de-a latul axului (vârful, flancurile, care în secțiune sunt spirale ale lui Arhimede, fundul),
  repetată pe straturi rotite, 48 pe tură (săgeata sub 0,02 mm), cu punctele urcând pe elice. Mijlocul vârfului e un
  punct al secțiunii, deci din sfert în sfert de tură cade pe o axă, iar cutia piesei iese exactă.
- **Găsit de proba scrisă întâi:** `prismaStraturi` tăia fețele dintre straturi pe diagonala care, la straturi rotite,
  se întinde pe două laturi; triunghiurile mâncau din miez 0,06 mm la Ø16 („miezul e plin sub fundul spirei” cădea).
  Funcția a primit opțiunea `elice`: fețele se taie pe diagonala aproape verticală. Roata conică și conica dublă, care
  mai folosesc funcția, sunt neschimbate.
- **Prinderile:** gaura de ax, la amândouă capetele; „Se prinde cu” îl leagă de ax (axul de 3 pentru melcul de 2).
- **Probele:** unitare 8 (`test/unit/trenulet.melc.test.ts`): profilul spirei, judecat pe plasă la 0,07 mm de flancuri
  (trei raze, opt unghiuri, trei înălțimi: deci și pasul, și sensul); **angrenarea, pe plase:** roata motorului, cu
  axul unde spune montajul, nu intră în melc la nicio fază (opt faze, patru perechi), are jocul între 0,23 și 0,43 mm
  și intră cu o jumătate de pas alături sau cu axele apropiate cu 0,45 mm (martorii); la fel la marginile calibrării.
  În browser 3 (`test/e2e/trenulet.melc.spec.ts`). Probele filelor („Roți 10”), galeriilor, pictogramelor, ale stării
  unei liste vechi și ale panoului „Se prinde cu”, la zi.
- **Mărimea:** doar pachetul extensiei (510,8 → 514,4 kB); aplicația, neschimbată.
- **Cu melcul, 3.Cj e încheiată:** cama, roata cu palete, cadrul și melcul; manivela nu e o piesă nouă (secțiunea
  3.Cj-1).

## Implementat (3.Cf-1, 25.11.2026)

Easy 3Draw 18.34.0, pe ramura `wip/3.Xh-biblioteca-ui`, în sesiunea cloud a liniei atelierului.

- **Ce vede omul.** Piesa aleasă din model își arată prinderile: puncte în vederea 3D (albe, cu contur, văzute și prin
  piesă, ca prinderile de dedesubt să se poată alege fără întoarcerea vederii) și numere în editor, pe feluri („știft
  8”, „gaură de știft 5”, „capăt de ax 2”). Un clic pe un punct sau pe un număr o face **ținta** (portocalie; al doilea
  clic o scoate), iar butonul piesei devine „Alipește în model”. Piesa următoare se așază cu prinderea ei pe țintă și e
  aleasă, deci lanțul se continuă de la prinderile ei.
- **Piesa alipită rămâne legată de bază** (răspunsul 3): o urmează când baza e mutată sau rotită, oricât de lung e
  lanțul (grindă, ax, roată). Butoanele ei: „Altă prindere” (următoarea prindere a ei care se potrivește), „Alt loc pe
  bază” (aceeași prindere a ei, pe următoarea prindere a bazei care i se potrivește), „Rotește ↻” (un sfert de tură în
  jurul prinderii; și tasta R), „Glisează −” și „Glisează +” (câte 4 mm de-a lungul prinderii; doar pe o tijă: axul,
  știftul Technic, bara) și „Desprinde”.
- **Desprinsă**, piesa rămâne unde era. Dacă stă drept pe grilă, e din nou o piesă de pe grilă, cu mutările de până
  acum; altfel e **liberă**: se mută câte 8 mm pe X și Y și câte o placă pe Z și se rotește în jurul verticalei prin
  mijlocul cutiei ei. La fel rămân pe loc piesele unei baze scoase din model.
- **Care prindere a piesei noi:** cea care o întoarce cel mai puțin față de cum stă în editor (o cărămidă pe un știft
  rămâne în picioare; pe un știft lateral, se culcă); la egalitate, prima a piesei. O piesă fără nicio prindere
  potrivită se pune deasupra, ca până acum, cu un mesaj.
- **„Înlocuiește în model”:** o legătură rămâne cât prinderea ei e în același loc al piesei (același fel, aceeași
  direcție, același loc de-a latul direcției): cărămida devenită placă își ține piesele de pe știfturi, iar una care
  pierde un pătrățel le ține pe cele de pe știfturile rămase, deși numerele lor se schimbă. Fără prindere, piesa rămâne
  unde era.
- **Datele ținute.** O piesă din model poate avea `prins` (`de`, `a`, `b`, `unghi`, `alunec`) sau `liber` (matricea de
  rotație și mutarea). Locul de pe grilă (x, y, z, rotirea) rămâne în date și e locul de rezervă: un model cu o legătură
  stricată (baza lipsă, un cerc, un indice greșit, prinderi care nu se potrivesc) se deschide, cu piesa pe locul acela.
  Un model ținut de dinainte se deschide neschimbat.
- **Motorul** (`extensii/trenulet/sursa/lego/lego.ts`, secțiunea „alipirea in model”), funcții pure: `transfGrila`
  (așezarea din ADR 0283, ca transformare), `transfPrins` (`montaj`, cu unghiul și glisarea), `rezolvaModel` (așezările
  tuturor pieselor, cu lanțurile și cercurile), `potriviriPrindere`, `seGliseaza`, `grilaDinTransf` (inversa așezării),
  `cutieTransf`, `rotitLiber`, `prindereaRamasa`.
- **Atelierul** (`planificator/atelier.ts`): scena pune fiecare plasă cu transformarea ei (`asezari`, `arataModel`);
  punctele au grupul lor, deci nu intră în mărimea modelului (`punctePrinderi`); ținta (`alegeTinta`, `tintaBuna`);
  `lasaPeLoc`, `scoateM`, `inlocuiesteM`; `incarca` citește legăturile doar cu forma bună.
- **Ce n-a intrat:** orientarea de mână pe trei axe și pozițiile la jumătate de pas (3.Cf-2); verificarea (3.Cg): o
  piesă alipită poate intra în alta (un ax intrat până la capăt într-o gaură își ține roata în grindă până e glisat).
  Mărimea modelului e cutia pieselor, exactă doar la piesele întoarse cu sferturi de tură.
- **Probele.** Unitară, scrisă întâi (`test/unit/trenulet.alipire.test.ts`, 15 teste, cu valorile pe hârtie din cotele
  pieselor): placa pe ultimul știft al cărămizii, piesa care urmează baza pe toate locurile și rotirile, lanțul grindă,
  ax, roată, cu glisarea, potrivirile, piesa liberă, modelele stricate, locul regăsit pe grilă, rotirea piesei libere,
  prinderea rămasă. E2e (`test/e2e/trenulet.alipire.spec.ts`, 7 scenarii): scena, judecată prin mărimea modelului;
  punctul din vedere, atins în mijlocul pânzei. Proba în engleză din cvs2 (`trenulet.spec.ts`) alipește un ax în gaura
  unei roți.
- **Otrăvurile:** `test/otravuri/3.Cf-1.py`, 132 (motorul 53 / 53 (49 la prima rulare; patru scăpate, prinse după
  întărirea probei; a cincea, echivalentă, scoasă cu codul ei), atelierul 75 / 75, textele 4 / 4); `3.Cf-1-en.py`, 13 /
  13. Listele lui 3.Tu (`3.Tu.py`, `3.Tu-en.py`), aduse la zi: scena pune acum plasa cu transformarea motorului, deci 30
  de ancore s-au mutat; cele mutate, rulate din nou: 30 / 30.
- **Mărimea:** pachetul Easy 3Draw, 524,4 kB (era 516,3); aplicația, neschimbată.
- **Felia următoare:** 3.Cf-2 (orientarea pe trei axe și pozițiile la jumătate de pas), apoi 3.Cg (verificarea).

## Implementat (3.Cf-2, 26.11.2026)

Easy 3Draw 18.39.0, pe ramura `wip/3.Xh-biblioteca-ui`, în sesiunea cloud a liniei atelierului.

- **Ce vede omul.** Piesa aleasă din model (de pe grilă sau liberă) are trei butoane noi:
  - **„Răstoarnă ↓”** și **„Răstoarnă →”** o culcă un sfert de tură: vârful ei cade spre față (↓ Y), respectiv spre
    dreapta (X →). Piesa se întoarce în jurul mijlocului cutiei ei: mijlocul rămâne pe loc pe X și Y, iar partea de
    jos, la aceeași înălțime. Cu „Rotește ↻”, cele două dau toate cele 24 de așezări drepte. A patra răsturnare la
    rând pune piesa exact de unde a plecat, deci iar pe grilă.
  - **„Jumătăți de pas”** e un comutator al vederii: cu el ales, X și Y mută câte o jumătate de știft (4 mm), iar
    „Sus” și „Jos”, câte o jumătate de placă (1,6 mm). Nu se ține minte de la o deschidere la alta.
- **Rândul piesei.** O piesă răsturnată sau pusă între știfturi e „liberă”, ca una desprinsă. Rândul ei spune în plus
  cum stă: „cu partea de sus spre ↓ Y” (sau X →, ← X, Y ↑), „cu fața în jos”, ori „între știfturi: x 1,5, y 0, z 0,5”
  (locul, în știfturi și plăci). Ajunsă iar drept pe grilă, e din nou o piesă de pe grilă.
- **Tastele**, cu vederea 3D aleasă: X și Y răstoarnă; Shift + săgeată (sau PageUp / PageDown) mută cu o jumătate de
  pas, oricum ar fi comutatorul. Cu Ctrl, Alt sau Meta, tastele rămân ale browserului (înainte, Ctrl + R era oprit de
  vedere).
- **O piesă prinsă** n-are răsturnări: se mișcă în jurul prinderii ei. Răstorni baza, iar piesele prinse o urmează.
- **O piesă rotundă care stă drept, între știfturi, se rotește în jurul axului ei**, nu al cutiei (la camă și la melc,
  axul nu e în mijlocul cutiei).
- **Datele ținute** nu se schimbă: o piesă răsturnată sau dintre știfturi e `liber` (transformarea ei), ca una
  desprinsă. Un model ținut de dinainte se deschide la fel.
- **Motorul** (`extensii/trenulet/sursa/lego/lego.ts`, secțiunea „orientarea pe trei axe”), funcții pure: `intorsLiber`
  (răsturnarea, cu matricele exacte ale sferturilor de tură), `loculDrept` (locul unei piese care stă drept, și între
  știfturi), `susTransf` (încotro e partea de sus); `rotitLiber` primește pivotul.
- **Atelierul** (`planificator/atelier.ts`): `pasFin`, `SPRE`; `mutaM(op, fin)`: o piesă de pe grilă răsturnată sau
  mutată cu o jumătate de pas trece prin transformarea ei, iar `lasaPeLoc` o ține liberă cât nu stă drept pe grilă.
- **Ce n-a intrat:** alinierea la o prindere a unei piese răsturnate de mână se face tot prin alipire (3.Cf-1);
  verificarea (3.Cg). Pasul pe Z rămâne placa sau jumătatea ei: gaura unei grinzi Technic culcate nu cade pe el, deci
  un ax se pune prin ea cu alipirea, nu cu săgețile.
- **Probele.** Unitară, scrisă întâi (`test/unit/trenulet.intoarcere.test.ts`, 10 teste, cu valorile pe hârtie din
  cotele cărămizii 2 × 4): cele două răsturnări, piesa ridicată, cele patru răsturnări care se întorc pe grilă (cinci
  piese, patru locuri, două axe), cele 24 de așezări (cu mijlocul și partea de jos neschimbate), piesa prinsă de una
  răsturnată, locul dintre știfturi, partea de sus, cama rotită în jurul axului. E2e
  (`test/e2e/trenulet.intoarcere.spec.ts`, 6 scenarii): butoanele, rândul piesei și mărimea modelului, jumătățile de
  pas, tastele, piesa prinsă care urmează baza și modelul redeschis, cama. Proba în engleză din cvs2
  (`trenulet.spec.ts`) răstoarnă roata de 24 și o mută cu o jumătate de pas.
- **Otrăvurile:** `test/otravuri/3.Cf-2.py`, 71 / 71 la prima rulare (motorul 29, atelierul 38, textele 4);
  `3.Cf-2-en.py`, 10 / 10. Ancorele a șase otrăvuri mai vechi, mutate de această felie și de 3.Cl-3 și 3.Cl-4 (3.Cf-1
  A53; 3.Cl-2 A01, A14, T02; 3.Cl-2-en N09; 3.Cl-3 A01), aduse la zi și rulate din nou: 6 / 6. Într-un commit
  separat, 30 de ancore rămase în urmă în opt liste mai vechi ale pluginului (`3.Tg` … `3.Ts`): 30 / 30.
- **Mărimea:** pachetul Easy 3Draw, 555,4 kB (era 553,0); aplicația, neschimbată.
- **Felia următoare:** 3.Cg (verificarea: prinsă, plutește, se ciocnește).

## Implementat (3.Cg, 26.11.2026)

Easy 3Draw 18.40.0, pe ramura `wip/3.Xh-biblioteca-ui`, în sesiunea cloud a liniei atelierului.

- **Ce vede omul.** În vederea „Modelul”, de la două piese în sus, fiecare piesă e verificată:
  - **în listă**, rândul ei are un semn: „intră în alta” (roșu) sau „plutește” (galben); ciocnirea trece înaintea
    plutirii;
  - **deasupra listei**, rezumatul: „Verificare: 2 piese intră una în alta · o piesă plutește.” sau „Verificare: nicio
    piesă nu plutește și niciuna nu intră în alta.”, urmat de „Toate piesele se țin între ele.” ori „Modelul e din 3
    bucăți care nu se țin între ele.”;
  - **la piesa aleasă**: „Intră în Cărămidă 2×4.”, „Plutește: nu stă pe masă și nu e prinsă de nimic.” (sau
    „Plutește, cu piesele de care e prinsă: niciuna nu ajunge la masă.”), „Prinsă de Ax 4, Roată dințată 24.”, „Nu e
    prinsă de alte piese.”; o piesă alipită a cărei prindere nu mai ține (axul glisat afară din gaură) o spune:
    „Legată de Grindă, dar prinderea lor nu mai ține.”;
  - **în vederea 3D**, piesa cu un avertisment are un văl și un contur în culoarea lui (roșu sau galben), oricare i-ar
    fi culoarea.
- **E un avertisment, nu un refuz** (răspunsul 2a): piesa rămâne unde a fost pusă, nimic nu se schimbă în model și
  nimic din verificare nu se ține în el.
- **Prinsă** înseamnă o prindere făcută cu altă piesă, oricum ar fi ajuns acolo (alipită sau adusă cu săgețile):
  felurile se prind (`sePrind`), direcțiile sunt opuse (cel mult 1° abatere) și axele coincid (cel mult 0,05 mm).
  Știftul în locaș și bila în cupă țin doar până la capăt, unde le pune montajul. O tijă (axul, știftul Technic,
  bara) ține cât are cel puțin 2 mm în gaură (sau cât e gaura ori tija, când sunt mai scurte). Crucea axului ține
  doar braț pe braț.
- **Intră în alta** se judecă pe plase, nu pe cutii: cele două piese au lemn comun mai gros de un sfert de milimetru.
  Lemnul fiecăreia se citește pe raze paralele, la 0,25 mm una de alta, cu numărul de înfășurare (corpurile suprapuse
  ale unei piese sunt lemn, un gol rămâne gol); e ciocnire când patru raze vecine au aceeași bucată de lemn comun,
  lungă de cel puțin 0,25 mm. Deci jocurile dintre două piese prinse nu sunt ciocniri (16 perechi montate, de toate
  felurile: niciuna), iar un lemn comun care cuprinde un cub de 0,5 mm este mereu (aceleași perechi, mutate cu 1 mm
  într-o parte: toate, afară de clema trasă prin deschizătura ei). Între 0,25 și 0,5 mm, răspunsul ține de locul
  razelor.
- **Plutește** o piesă care nu stă jos și nu e prinsă, nici prin alte piese, de una care stă jos. „Jos” e masa (z = 0,
  cu 0,05 mm joc); o piesă care trece sub masă (o roată pe un ax) stă jos. Când nimic nu ajunge la masă, piesa cea
  mai de jos ține loc de masă: un model ridicat cu totul nu plutește.
- **Găsit de verificare și reparat în felie:** „Pune în model”, cu o piesă aleasă, punea piesa nouă „deasupra” la
  înălțimea celei alese rotunjită la cea mai apropiată placă; o roată de 3,8 mm ținea o placă (3,2), deci piesa de
  deasupra intra 0,6 mm în ea. Acum „deasupra” e prima placă liberă (roata ține două). Piesa de deasupra unei roți
  plutește, fiindcă între ele nu e niciun ax: verificarea o spune.
- **Ce spune verificarea despre drumurile vechi.** „Dublează” pune copia cu un știft mai la dreapta, peste original:
  intră una în alta până e mutată. O roată pusă „deasupra” unei cărămizi stă la înălțimea știfturilor ei: intră în
  ele. Un ax intrat până la capăt într-o gaură își ține roata în grindă până e glisat. Sunt adevărate și rămân
  avertismente; drumul bun e alipirea (3.Cf-1).
- **Motorul** (`extensii/trenulet/sursa/lego/lego.ts`, secțiunea „verificarea modelului”), funcții pure:
  `prinseInLume` (prinderile făcute între două piese așezate), `seCiocnesc` (două plase, cu așezarea uneia față de
  cealaltă), `verificaModel` (pentru fiecare piesă: de cine e prinsă, în cine intră, dacă plutește; câte bucăți are
  modelul). Ciocnirea se socotește în coordonatele primei piese, deci nu ține de locul modelului și se ține minte
  (`memo`, după cele două piese și așezarea uneia față de cealaltă): o piesă mutată își rejudecă doar perechile ei.
- **Atelierul** (`planificator/atelier.ts`): `verificare(A)` (refăcută doar când modelul s-a schimbat), `semnM`,
  rândurile `#at-m-stare`, rezumatul `#at-m-verificare`, `data-avert` pe rândurile listei; în vedere, grupul
  `v3.avert` (vălul și conturul; nu intră în mărimea modelului și se ascunde în vederea „Piesa”).
- **Cât durează:** o pereche de piese care se ating, 1–20 ms (măsurat pe 16 perechi: cărămizi, grinzi, roți, bila în
  cupă); un model se judecă întreg la deschidere, apoi doar perechile piesei mutate.
- **Ce n-a intrat:** contactul fără prindere (o piesă culcată peste alta nu e „prinsă”, deci plutește); angrenarea
  (două roți dințate alăturate nu se țin una pe alta); pasul pe Z pentru Technic (rămâne placa sau jumătatea ei).
- **Probele.** Unitară, scrisă întâi (`test/unit/trenulet.verificare.test.ts`, 18 teste): ciocnirea pe cutii, cu
  valorile pe hârtie (0,2 mm nu, 0,6 mm da, pe fiecare axă; felii subțiri pe raze și de-a latul lor; pana unei cutii
  rotite; corpuri suprapuse; un gol), ciocnirea pe 12 perechi montate ale motorului, prinderile făcute (placa pe
  patru știfturi, o jumătate de placă mai sus, înclinată, tija cu 3 și cu 1 mm în gaură, crucea întoarsă, gaura de
  1,9 mm, știftul mai înalt decât locașul), verificarea (placa prinsă, ridicată, coborâtă; grupul care plutește; axul
  în grindă cu rotița pe el; modelul mutat și rotit cu totul; ținerea de minte; modelul stricat). E2e
  (`test/e2e/trenulet.verificare.spec.ts`, 7 scenarii): semnele, rândurile piesei alese, rezumatul, culorile din
  vedere (numărate pe pixeli: vălul și conturul, separat), mărimea neschimbată, „Dublează”, grupul, tija făcută din
  butoane, modelul ținut de dinainte, telefonul, „deasupra”. Proba în engleză din cvs2 (`trenulet.spec.ts`) pune o
  roată deasupra alteia, pe un ax, și o coboară în ea.
- **Probele vechi atinse** (rândurile listei au acum semnele verificării): `trenulet.alipire.spec.ts` (copia peste
  original, piesa lăsată în aer, axul culcat pe știfturi), `trenulet.model.spec.ts` (rotorul în aer, rotorul ieșit
  din carcasă, „deasupra” unei roți, roata pusă pe știfturile unei cărămizi).
- **Otrăvurile:** `test/otravuri/3.Cg.py`, 98 / 98 (la prima rulare 90 / 97: șapte scăpate pe proba unitară, care a
  fost întărită: așezarea stricată la funcțiile directe, lemnul numărat par-impar, feliile subțiri la marginea de jos,
  grupul cu o piesă prinsă de două, cheia ținerii de minte pe amândouă piesele; plus V21, nouă); `3.Cg-en.py`, 11 / 11.
- **Mărimea:** pachetul Easy 3Draw, 562,6 kB (era 555,4); aplicația, neschimbată.
- **Felia următoare:** 3.Ch (construcțiile cu nume și lista lor de piese).

## Implementat (3.Ch, 26.11.2026)

Easy 3Draw 18.41.0, pe ramura `wip/3.Xh-biblioteca-ui`, în sesiunea cloud a liniei atelierului.

- **Ce vede omul.** Vederea „Modelul” arată una dintre construcțiile atelierului. Sus, în editorul ei:
  - **Construcția:** lista construcțiilor, din care alege una; fiecare își ține piesele, cu așezările și legăturile lor;
  - **Numele:** scris de om, pe loc (Enter sau ieșirea din câmp); gol, construcția e „Construcția N” (N, numărul ei),
    în limba paginii;
  - **„Construcție nouă”** (goală, cu câmpul numelui gata de scris), **„Dublează construcția”** (aceleași piese, cu
    legăturile lor, după ea) și **„Șterge construcția”** (după „Sigur?”; cu una singură, oprit: golirea rămâne
    „Golește modelul”).
  Jos, **„Piesele construcției”**: un rând pe piesă (aceeași piesă se adună, oricum i-ar fi scrise câmpurile), cu
  bucățile, filamentul și timpul de printat, și totalul. Butonul de sub vedere e acum **„Pune construcția în lista de
  printat”**: pune aceleași rânduri, cu aceleași bucăți și grame. Cotele vederii au și timpul.
- **Timpul** e socotit din filament: gramele (ca în lista de printat), împărțite la densitatea PLA (1,24 g/cm³) și la
  **debitul mediu al imprimantei**, un câmp nou în „Imprimanta și potrivirea pieselor” (mm³/s, întreg, între 1 și 50,
  implicit 5; ținut în profilul fiecărei imprimante). E aproximativ și nu cuprinde încălzirea: pagina o spune sub tabel.
  Se scrie rotunjit la minut: „< 1 min”, „≈ 12 min”, „≈ 1 h 5 min”, „≈ 2 h”.
- **Numele sunt ale omului:** nu se traduc (`translate="no"`, pe care traducerea paginii îl respectă acum), nu intră în
  pagină ca HTML, au cel mult 60 de caractere, fără spațiile de prisos. Un nume luat de altă construcție primește
  numărul următor („Macara” → „Macara 2”; „Macara 2” → „Macara 3”), la fel copia unei construcții cu nume; copia uneia
  fără nume rămâne fără nume, cu numărul ei. O construcție nouă ia cel mai mic număr liber.
- **Datele.** Stocarea ține `constructii` (`{ id, nume, nr, model }`) și `activa`; `model` rămâne al construcției
  alese, deci un model salvat înainte se deschide ca o construcție fără nume, „Construcția 1”, iar o pagină de dinainte
  găsește construcția aleasă. O intrare stricată se citește cât se poate: cele fără piese se sar, id-urile și numerele
  se fac unice, numele se curăță, piesele se citesc ca înainte. (O pagină de dinainte care salvează păstrează doar
  construcția aleasă: e drumul înapoi, la o versiune mai veche a pachetului.)
- **Motorul** (`lego.ts`, secțiunea „construcțiile”), funcții pure: `cheieDef` (cheia unei piese, cu câmpurile în
  ordine alfabetică), `pieseConstructie` (rândurile, cu bucățile), `timpPrint` și `durataPrint`, `curataNume`,
  `numeLiber`, `nrLiber`. Lista de printat adună acum aceeași piesă după `cheieDef`.
- **Atelierul** (`atelier.ts`): `constructii`, `activa`, `tineConstructia` (construcția aleasă, cu piesele de acum),
  `treciPe`, `constructieNoua`, `dubleazaConstructia`, `stergeConstructia`, `redenumesteConstructia`, `grameDef` (ținute
  minte), blocul `#at-c` și tabelul `#at-c-piese` în `editorModel`; debitul (`debit`, `debitBun`) în setări și în
  imprimantă. O schimbare a imprimantei reface și editorul modelului (era doar vederea): timpul și verificarea urmează
  setările.
- **Ce n-a intrat:** o construcție ca fișier (exportul și importul ei); o listă a construcțiilor în afara vederii
  „Modelul”; timpul spus de un slicer (piesele mici durează mai mult decât spune debitul: stratul are un timp minim);
  construcțiile gata (3.Ci).
- **Alegeri făcute cu recomandarea, de întrebat owner-ul:** (1) timpul din filament, la un debit mediu (implicit 5
  mm³/s), nu dintr-un slicer; (2) numele implicit „Construcția N” și copia „Macara 2”, nu „Macara (copie)” (un cuvânt
  scris ar rămâne în limba în care a fost făcută copia); (3) vederea se cheamă tot „Modelul”, cu construcțiile alese în
  ea; (4) ultima construcție nu se șterge (se golește).
- **Găsite și reparate în felie:** lista de printat ținea aceeași piesă pe două rânduri când câmpurile ei erau scrise în
  altă ordine (acum, după `cheieDef`); o imprimantă aleasă din profiluri reîmprospăta doar vederea, nu și editorul
  modelului (nici verificarea din 3.Cg nu urma variantele noi); „Sigur?” rămânea românește în engleză (o etichetă cu
  semnul întrebării nu era cerută ca text de tradus).
- **Probele.** Unitară, scrisă întâi (`test/unit/trenulet.constructii.test.ts`, 10 teste, pe hârtie): cheia, rândurile,
  timpul (12,4 g = 10 000 mm³; 2 000 s la 5 mm³/s), scrierea lui la praguri, numele și numerele. E2e
  (`test/e2e/trenulet.constructii.spec.ts`, 8 scenarii): modelul de dinainte, construcția nouă, copia (cu legăturile și
  cu piesele ei), ștergerea, numele omului, stocarea stricată, tabelul cu timpul pe hârtie, debitul și imprimanta
  aleasă, lista de printat, reîncărcarea. Proba în engleză din cvs2 (`trenulet.spec.ts`): butoanele, tabelul, nota,
  „Sure?”, un nume „Roți” rămas „Roți”.
- **Otrăvurile:** `test/otravuri/3.Ch.py`, 68 / 70 (la prima rulare 59 / 70: unsprezece scăpate, din care șapte prinse
  după probele întărite, A25 înlocuită, A15 plecată cu codul ei; A03 și A11, practic echivalente, rămân ca pază; A42,
  nouă); `3.Ch-en.py`, 10 / 10.
- **Mărimea:** pachetul Easy 3Draw, 567,9 kB (era 562,6); aplicația, neschimbată.
- **Felia următoare:** 3.Ci (construcțiile gata, patru șabloane), făcută mai jos.

## Implementat (3.Ci, 26.11.2026)

Felia 3.Ci, în sesiunea cloud a liniei (ramura `wip/3.Xh-biblioteca-ui`), după unirea lui 3.Ch: **construcțiile gata**
(partea E), Easy 3Draw **18.42.0**.

- **Ce vede omul.** În editorul vederii „Modelul”, sub construcții, panoul **„Construcții gata”** (strâns la deschidere;
  rămâne cum l-a lăsat omul cât fereastra e deschisă). În el: **Felul** (șasiul cu patru roți, cutia de angrenaje,
  brațul de macara, barca cu elice), câmpurile felului, **ce iese pe hârtie** (mărimile mecanismului și câte piese are,
  cu avertismentul motorului, dacă e unul) și **„Fă construcția”**: o construcție nouă, după cele de acum, aleasă, cu
  numele felului (cu numărul următor, dacă e luat: „Șasiu cu patru roți 2”) și cu piesele prinse între ele. Un număr
  scris în afara marginilor se întoarce la cel mai apropiat din ele. Valorile fiecărui fel țin cât fereastra e deschisă
  (nu se țin minte).
- **Cele patru șabloane** (fiecare din parametri; prima piesă stă pe grilă, celelalte sunt prinse de una de dinaintea
  lor, prindere în prindere, deci construcția își urmează baza):
  - **Șasiul cu patru roți** (lungimea 6–16 știfturi, lățimea 4–10, roțile Ø30,4, Ø43,2 sau Ø56): placa L × W, două
    cărămizi Technic 1 × L sub marginile ei (șinele), două axe de W + 5 prin prima și ultima gaură, câte o roată la
    fiecare capăt de ax și câte o bucșă ½ lângă fiecare șină (axul nu alunecă). Axele stau la 8 · (L − 2) mm, iar roțile
    de pe un ax, la 8 · W + 26,2 mm. Un șasiu prea scurt pentru roți (între axe trebuie să încapă două raze și un
    milimetru) se lungește, cu avertismentul: Ø43,2 cere 8 știfturi, Ø56, 10.
  - **Cutia de angrenaje** (raportul 1 : 1, 1 : 3, 1 : 5, 1 : 9, 1 : 15, 1 : 25): placa, doi pereți (cărămizi 1 × L, cât
    trebuie ca roata cea mai mare să treacă cu 0,4 mm peste știfturile plăcii, și deasupra o cărămidă Technic), axele de
    W + 2 cu câte o bucșă ½ pe fețele de afară și roțile treptelor (24 / 24; 8 / 24; 8 / 40; două trepte de 8 / 24; 8 /
    24 și 8 / 40; două de 8 / 40), fiecare treaptă cu axele la (z1 + z2) / 2 mm, deci în găurile cărămizii Technic.
    **Dinții sunt îmbucați:** axul roții conduse (într-o gaură rotundă) se rotește cât să stea un gol al ei în fața
    dintelui celeilalte (θA · zA / 2π + θB · zB / 2π, cu partea fracționară ½).
  - **Brațul de macara** (stâlpul de 2–8 cărămizi, brațul de 5–15 găuri, unghiul 0–80°): placa 4 × 4, stâlpul (cărămizi
    1 × 2 și sus o cărămidă Technic 1 × 2), știftul Technic în gaura ei, brațul (o grindă) pe știft, la unghiul cerut,
    spre +x, și în vârf axul de 3 cu fulia în față și o bucșă ½ în spate. Pivotul stă la 3,2 + 9,6 · (H − 1) + 5,8 mm.
  - **Barca cu elice** (lungimea 8–16, lățimea 4, 6 sau 8, elicea de 24–48 mm, 3–5 palete): corpul (o placă cu prora
    ascuțită: ultimele W / 2 − 1 coloane, tot mai înguste), cabina 2 × 2 la mijloc, blocul motorului la pupă (o cărămidă
    Technic 1 × 2, rotită, cu gaura de-a lungul bărcii), axul cu bucșa ½ în față și elicea de barcă în spatele pupei, la
    2 mm de ea, cu fața dinspre barcă spre bloc.
- **Pe masă:** baza se ridică (cu plăci întregi) cât cea mai de jos piesă să atingă masa (roțile, elicea); judecat pe
  plasă, nu pe cutie (o piesă rotită are cutia mai mare decât ea).
- **Motorul** (`lego.ts`, secțiunea „construcțiile gata”): `SABLOANE`, `RAPOARTE`, `ROTI_SASIU`, `constructieGata(fel,
  valori)` (pură: piesele, cu definiția, locul pe grilă, culoarea și prinderea, numele, avertismentele, cotele) și
  `intregSablon`. Definițiile au doar câmpurile care le deosebesc de implicite.
- **Atelierul** (`atelier.ts`): `gata` (felul, panoul, valorile), `CAMPURI_GATA`, `constructiaGata`, `infoGata`,
  `faConstructiaGata`; panoul `#at-cg` în `editorModel`. **Piesele se completează ca în editor**: `defCurenta` primește
  o sursă (`STARE0`, câmpurile editorului de la pornire, peste care vin cele din șablon), deci o piesă pusă din editor e
  aceeași cu una din șablon și se adună pe rândul ei.
- **Ce n-a intrat:** o construcție gata salvată de om ca șablon nou; alte construcții (un pod, o macara pe șenile);
  manivela cutiei de angrenaje; mișcarea angrenajelor în vederea 3D.
- **Găsit de probă și reparat în felie:** panoul își lua starea (deschis sau strâns) din `toggle`, care vine după
  deschidere; o alegere făcută imediat după deschidere refăcea panoul strâns. Acum starea se citește din pagină în clipa
  în care editorul se reface.
- **Probele.** Unitară, scrisă întâi (`test/unit/trenulet.sabloane.test.ts`, 10 teste): pe fiecare șablon, la valori
  diferite, verificarea din 3.Cg (fiecare piesă prinsă, nicio piesă în alta, niciuna nu plutește, un singur grup, cea mai
  de jos pe masă) și mecanismul pe hârtie (distanțele dintre axe și dintre roți, dinții îmbucați, raportul, unghiul și
  lungimea brațului, înălțimea pivotului, forma corpului bărcii, elicea în spatele pupei, întoarsă spre barcă); proba de
  control (roata condusă întoarsă cu o jumătate de dinte intră în cealaltă); marginile, cu avertismentele. E2e
  (`test/e2e/trenulet.sabloane.spec.ts`, 3 scenarii): panoul, ce iese pe hârtie, marginile câmpurilor, cele patru
  construcții puse și verificate în pagină, o roată din editor pe același rând cu cele ale șasiului, numele următor.
  Proba în engleză din cvs2 (`trenulet.spec.ts`): panoul, felurile, ce iese pe hârtie cu punctul zecimal, avertismentul,
  numele construcției noi.
- **Otrăvurile:** `test/otravuri/3.Ci.py`, 55 / 57 (la prima rulare 51 / 55: M04 scăpată, prinsă după proba unui număr
  cu zecimale; M07 a arătat cod mort în citirea raportului, simplificat, cu M37 și M38 noi; M20 și M36 rămân, practic
  echivalente pentru cele patru șabloane: rotirea pusă pe axul condus e 0 sau exact o jumătate de dinte, iar piesele
  cele mai de jos sunt rotite doar cu sferturi de tură); `3.Ci-en.py`, 6 / 6. Ancorele tuturor listelor pluginului:
  2 590, fiecare găsită exact o dată.
- **Găsit tot de otrăvuri și reparat:** un raport scris ca număr (nu ca text) dădea tăcut 1 : 3; acum are avertismentul.
- **Mărimea:** pachetul Easy 3Draw, 576,4 kB (era 567,9); aplicația, neschimbată.
- **Alegeri făcute cu recomandarea, de întrebat owner-ul:** (1) cele patru construcții, cu mărimile de mai sus; (2) roțile
  șasiului, în trei mărimi (nu orice diametru); (3) cutia, cu rapoartele reducătoare (axul de ieșire mai încet); pentru
  mai repede, se învârte celălalt ax; (4) construcția gata se deschide ca o construcție nouă, nu în cea aleasă.
- **Felia următoare:** 3.Ck (balamaua și placa turnantă), pornită pe 26.11 cu jocul din calibrare (mai jos).

## Implementat (3.Ck-1, 26.11.2026)

Felia 3.Ck-1, în sesiunea cloud a liniei (ramura `wip/3.Xh-biblioteca-ui`), după unirea lui 3.Ci, la cuvântul owner-ului
transmis de sesiunea principală („Zi-le ca pot continua cu ce urmeaza la fiecare”), cu recomandarea ei: 3.Ck acum, cu
jocul din calibrare, iar jocul de mișcare rămâne de verificat la tipărire. 3.Ck s-a despărțit: **3.Ck-1, placa
turnantă** (aici), și **3.Ck-2, balamaua** (felia următoare). Easy 3Draw **18.43.0**.

- **Piesa** (tipul `turnanta`, fila Cărămizi, după cadru): două plăci de 2 × 2 sau 4 × 4 știfturi, înalte cât o placă
  fiecare, ca placa turnantă LEGO.
  - **Baza:** o placă plină, cu fața de sus netedă (fără știfturi, ca partea de sus să se rotească pe ea) și cu locașurile
    dedesubt, deci stă pe știfturi. În mijloc, **pivotul**: un capăt de știft Technic (Ø4,75, cu fanta de 0,8 mm a
    capetelor știftului, deci cele două jumătăți se strâng la intrare), înalt de 3,1 mm (placa fără 0,1 mm, ca să nu
    iasă peste fața de sus a celeilalte piese). Pivotul e lipit de placă (intră 0,01 mm în ea), deci piesa e una.
  - **Partea de sus:** placa motorului cu știfturi și locașuri, cu o gaură de știft Technic în mijloc (aceeași gaură ca
    la plăcile cu găuri), deci se pune peste bază, pe pivot, și se rotește; se clădește pe ea și sub bază ca pe orice placă.
- **Jocul din calibrare:** gaura părții de sus e cea din pasul de calibrare al imprimantei (Ø5 la varianta de mijloc),
  iar pivotul e cât știftul Technic, deci se potrivesc cum se potrivesc știfturile Technic tipărite pe aceeași
  imprimantă (0,125 mm de jur împrejur la valorile implicite). Pentru o rotire mai strânsă sau mai largă, baza are
  **jocul pivotului** (−0,1 … 0,2 mm, din 0,05 în 0,05; implicit 0), scăzut din raza pivotului: −0,1 îl îngroașă la
  4,95 mm, 0,2 îl subțiază la 4,35 mm. Jocul e al bazei: partea de sus e aceeași, oricare ar fi el.
- **Configuratorul:** baza sau partea de sus, mărimea (2 × 2, 4 × 4) și, la bază, jocul pivotului; textul de sub ele
  spune pivotul, gaura din calibrare și jocul de jur împrejur, plus ce faci după prima tipărire (prea greu: jocul mai mare
  cu 0,05 mm; iese prea ușor de pe pivot: mai mic). **„Fă placa turnantă”** pune în listă amândouă piesele (baza cu
  jocul ales și partea de sus), câte bucăți sunt cerute. Numele: „Placă turnantă 2×2, baza” (cu „, jocul 0,1” când jocul nu
  e 0), „Placă turnantă 2×2, partea de sus”.
- **Prinderile:** baza, locașurile dedesubt și pivotul, ca un capăt de **știft Technic** în sus; partea de sus, ale plăcii
  cu gaură (știfturile, locașurile, gaura de știft în ambele sensuri). Deci pivotul se prinde în gaura părții de sus prin
  perechea existentă (știftul Technic în gaura de știft), iar „Se prinde cu” arată, pentru pivot, și piesele cu găuri de
  știft ale atelierului (de exemplu grinzile). În „Modelul”, alipirea pune partea de sus pe pivot, iar verificarea o spune prinsă.
- **Tipărirea:** amândouă culcate pe fața mare, fără suport: baza cu pivotul în sus, partea de sus cu știfturile în sus.
- **Nedovedit fără tipărire:** cât de greu se rotește partea de sus și cât de bine stă pe pivot (pivotul n-are
  bordura de prindere a știftului Technic LEGO; ține doar strângerea fantei). De aceea jocul e un câmp, iar textul spune
  în ce sens se schimbă. Bila și cupa (3.Ce) rămân și ele de încercat la tipărire.
- **Ce n-a intrat:** alte mărimi (6 × 6, plăcile turnante rotunde), o bordură care să țină partea de sus pe pivot,
  rotirea părții de sus în vederea 3D.
- **Probele.** Unitară, scrisă întâi (`test/unit/trenulet.turnanta.test.ts`, 9 teste): implicitele și cotele (15,8 ×
  15,8 × 6,3), valorile pe hârtie ale lui `turnantaCote` (pivotul, gaura, jocul de jur împrejur), baza (fața de sus fără
  știfturi, plină, cu locașurile), pivotul (raza, înălțimea, fanta, lipit de placă), partea de sus egală cu placa
  motorului cu gaură, prinderile (numărate pe fel), partea de sus montată pe pivot fără nicio pătrundere la cinci
  unghiuri de rotire, cu martori (pivotul mutat cu 0,4 sau −0,2 mm intră în placă), jocul 0,2 față de 0, gaura după
  varianta din calibrare (5 → Ø5,2, 0,225 mm de jur împrejur), verificarea din 3.Cg (partea de sus prinsă de bază),
  marginile cu mesajele lor. E2e (`test/e2e/trenulet.turnanta.spec.ts`, 4 scenarii): galeria („Cărămizi 13”), editorul
  (piesa, mărimea, jocul cu marginile și rotunjirea, numele, cotele, textul), STL-ul închis cu cotele de pe hârtie, „Fă
  placa turnantă” și adunarea rândurilor, prinderile și „Se prinde cu”, o construcție din stocare cu partea de sus
  scrisă de mână cu un joc (numele ei, fără joc). Proba în engleză din cvs2 (`trenulet.spec.ts`):
  piesa, butoanele, jocul, textul cu punctul zecimal. Probele filelor, galeriilor, pictogramelor, căutării, prinderilor și
  modelului, la zi (13 piese în Cărămizi, 43 de pictograme).
- **Otrăvurile:** `test/otravuri/3.Ck-1.py`, 45 / 45 (la prima rulare 42 / 45: M18, pivotul colțuros, prinsă după proba
  care cere pivotul rotund din grad în grad; A05, partea de sus care își spune jocul, prinsă după proba construcției din
  stocare; A16, fără pictogramă, prinsă de proba unitară a pictogramelor, pusă în setul ei); `3.Ck-1-en.py`, 6 / 6.
  Ancorele tuturor listelor pluginului: 2 641, fiecare găsită exact o dată (ancora `PD` din `3.Cj-3.py` se termina cu
  `function lateral(`, despărțit acum de placa turnantă: scurtată).
- **Mărimea:** pachetul Easy 3Draw, 579,3 kB (era 576,4); aplicația, neschimbată; nimic pe server.
- **Alegeri făcute cu recomandarea, de întrebat owner-ul:** (1) pivotul e capătul de știft Technic, deci jocul vine din
  calibrare (nu un disc pe disc, ca la placa LEGO, al cărui joc nu se poate hotărî pe hârtie); (2) mărimile 2 × 2 și 4 × 4;
  (3) jocul pivotului, un câmp al bazei, în pași de 0,05 mm; (4) fiecare piesă înaltă cât o placă (împreună, cât o
  cărămidă fără o placă, 6,4 mm până la fața de sus).
- **Felia următoare:** 3.Ck-2 (balamaua), tot cu jocul din calibrare, de verificat la tipărire.

## Implementat (3.Ck-2, 26.11.2026)

Felia 3.Ck-2, în sesiunea cloud a liniei (ramura `wip/3.Xh-biblioteca-ui`), după 3.Ck-1, la cuvântul sesiunii
principale („Poți porni 3.Ck-2 (balamaua)”), tot cu jocul din calibrare, de verificat la tipărire. Easy 3Draw
**18.44.0**. Cu ea, ADR-ul are toate feliile făcute.

- **Piesa** (tipul `balama`, fila Cărămizi, după placa turnantă): două plăci de câte o placă, de 1 sau 2 știfturi
  lățime și 1–4 lungime, legate la capătul lor de o balama cu axa pe lățime. Axa stă la 4 mm după capătul fiecărei
  plăci, deci, puse cap la cap, știfturile celor două plăci rămân pe grila de 8 mm, cu un pas liber între ele (cât
  balamaua), și la înălțimea razei de afară a inelului clemei (2,75 la valorile implicite), deci inelul atinge masa.
  - **Jumătatea cu bolțul:** placa motorului (cu știfturi și locașuri) și, la capăt, obrajii (pe margini și, la lățimea 2,
    între cele două cleme), de la placă până la 1 mm după bolț și 0,6 mm deasupra lui; între ei, **bolțul**, o bară de
    Ø3,2 culcată (bara motorului, cea pe care o ține clema din calibrare), cu capetele în obrajii de pe margini. În
    dreptul fiecărui știft al lățimii, bolțul rămâne liber pe 4,6 mm, cu gol sub el (acolo trece inelul clemei).
  - **Jumătatea cu clema:** placa motorului și, la capăt, în dreptul fiecărui știft al lățimii, o **clemă** lată de 3,8
    mm (0,4 mm de fiecare obraz), cu inelul din calibrarea barei (Ø3,3 la varianta de mijloc, peretele de 1,1 mm) și
    gura de 2,5 mm în sus, legată de placă printr-un gât. Se pune peste bolț de sus și se rotește în jurul lui.
- **Jocul din calibrare:** inelul clemei e cel din pasul de calibrare al barei, iar bolțul e bara de 3,2, deci se
  potrivesc cum se potrivesc clemele tipărite pe barele tipărite pe aceeași imprimantă (0,05 mm de jur împrejur la
  valorile implicite). Clema are **jocul clemei** (−0,1 … 0,2 mm, din 0,05 în 0,05; implicit 0), adunat la raza de
  dinăuntru a inelului: cea de afară rămâne, deci axa rămâne la aceeași înălțime, oricare ar fi jocul (cu −0,1, clema
  strânge bolțul). Jocul e al clemei: bolțul e același, oricare ar fi el.
- **Cât se pliază:** clema pusă pe bolț nu atinge nimic de la 110° în jos până la 130° în sus (măsurat pe plase; prima
  atingere, a plăcilor între ele, vine pe la 118° în jos și 136° în sus).
- **Configuratorul:** jumătatea (cu bolțul, cu clema), lățimea (1 sau 2 știfturi), lungimea (1–4) și, la clemă, jocul;
  textul de sub ele spune bolțul, clema (din calibrare sau, cu un joc ales, cu el), jocul de jur împrejur, cât se pliază
  și ce faci după prima tipărire (prea greu: jocul mai mare cu 0,05 mm; nu stă unde o lași: mai mic). **„Fă balamaua”**
  pune în listă amândouă jumătățile (aceeași lățime și lungime; jocul, doar la clemă), câte bucăți sunt cerute. Numele:
  „Balama 1×2, cu bolțul”, „Balama 1×2, cu clema” (cu „, jocul 0,1” când jocul nu e 0); lățimea întâi, ca la plăcile LEGO.
- **Prinderile:** ale plăcii și, la bolț, câte o **bară** pe fiecare loc liber (în ambele sensuri, numărată ca una), la
  clemă, câte o **clemă** cu două guri pe fiecare inel. Deci clema se prinde pe bolț prin perechea existentă (bara în
  clemă), „Se prinde cu” arată, pentru bolț, clemele atelierului, iar pentru clemă, barele lor; în „Modelul”, alipirea pune
  clema pe bolț, iar verificarea din 3.Cg o spune prinsă, oricât ar fi pliată. În model, piesa se așază după placa ei
  (lungimea × lățimea), cu balamaua ieșită dincolo, ca clema și mânerul. Motorul exportă și `balamaMontaj` (clema pe bolț,
  pliată cu un unghi), folosit de probe.
- **Tipărirea:** amândouă culcate, cu știfturile în sus, fără suport: obrajii și bolțul se sprijină pe placă, iar inelul
  clemei atinge masa, cu gura în sus.
- **Nedovedit fără tipărire:** cât de ușor intră clema pe bolț fără să crape, cât de greu se rotește și dacă stă unde o
  lași. De aceea jocul e un câmp, iar textul spune în ce sens se schimbă.
- **Ce n-a intrat:** balamaua cu degete prinse una în alta, tipărită dintr-o bucată; pozițiile cu clic (crestăturile);
  balamaua cu axa în picioare; alte lățimi.
- **Găsit în felie:** prefixul id-urilor editorului (`at-bl-`) era deja al brăduțului LEGO (3.Cl-4); două editoare nu
  sunt niciodată în pagină deodată, deci nimic nu se strica, dar o probă sau o otravă ar fi putut nimeri câmpul altuia:
  balamaua ia `at-bm-`. Textul de sub configurator spunea „clema din calibrare” și cu un joc ales: acum spune „cu jocul
  ales”.
- **Probele.** Unitară, scrisă întâi (`test/unit/trenulet.balama.test.ts`, 9 teste): implicitele și cotele (22,5 × 7,8
  × 5,1), valorile pe hârtie ale lui `balamaCote` (axa, clemele, jocul de jur împrejur), jumătatea cu bolțul pe plasă
  (placa, obrajii, bolțul rotund, golul de sub el), jumătatea cu clema (inelul care atinge masa, gura după lățime, gâtul,
  marginile clemei), prinderile, montajul față de transformarea de pe hârtie la patru unghiuri și grila de 8 mm, plierea
  fără nicio pătrundere de la −110° la 130° și atingerea dincolo (cu martori: clema mutată cu 0,5 mm pe lățime sau în jos
  intră în lemn), jocul 0,2 față de 0, inelul după varianta din calibrare, verificarea din 3.Cg (clema prinsă la 0° și la
  60°), marginile cu mesajele lor; probele unitare ale prinderilor și ale modelului, cu rândurile balamalei. E2e
  (`test/e2e/trenulet.balama.spec.ts`, 4 scenarii): galeria („Cărămizi 14”), editorul (jumătatea, lățimea, lungimea,
  jocul cu marginile și rotunjirea, numele, cotele, textul), STL-urile închise cu cotele de pe hârtie, „Fă balamaua” și
  adunarea rândurilor, prinderile și „Se prinde cu”, o construcție din stocare cu bolțul scris de mână cu un joc (numele
  lui, fără joc). Probele filelor, galeriilor, pictogramelor, căutării și prinderilor, la zi (14 piese în Cărămizi, 44 de
  pictograme; balamaua stă acum pe știfturi și în locașuri, iar bolțul ei intră în clemă). Proba în engleză din cvs2
  (`trenulet.spec.ts`): pasul balamalei (piesa, jumătățile, lățimea, lungimea, jocul, textul cu punctul zecimal). Proba
  aceea trecuse de 30 s în CI (felia 3.Ax, cu bugetul de 90 s), deci e acum împărțită pe ecrane, în trei, fiecare pornită
  din instalare și trecerea în engleză (`inEngleza`): paleta, circuitele și exportul CNC; galeriile atelierului, filă cu
  filă, cu editoarele lor; căutarea, „Se prinde cu”, „Modelul” și construcțiile. Local: 4,5, 12,9 și 8,9 s (întreagă,
  25,4).
- **Otrăvurile:** `test/otravuri/3.Ck-2.py`, 55 / 55 (la prima rulare 53 / 55: M02, lățimea 1,5 făcută de 1, și M06, o
  lungime rotunjită fără mesaj, prinse după proba marginilor cu valorile dintre ele); `3.Ck-2-en.py`, 8 / 8. Ancorele
  tuturor listelor pluginului: 2 704, fiecare găsită exact o dată (liniile jocului și ale editorului erau ca la placa
  turnantă: ancorele din `3.Ck-1.py` au primit rândul de după; la fel S08 din `3.Cl-4.py` și harta plăcilor din `3.Tu.py`).
- **Mărimea:** pachetul Easy 3Draw, 582,8 kB (era 579,3); aplicația, neschimbată; nimic pe server.
- **Alegeri făcute cu recomandarea, de întrebat owner-ul:** (1) două jumătăți, bolțul și clema, nu o balama tipărită
  dintr-o bucată (jocul vine din calibrarea clemei, iar jumătățile se tipăresc culcate, fără suport); (2) lățimea 1 sau 2
  și lungimea 1–4; (3) axa la 4 mm după capătul plăcii, deci, desfăcută, balamaua ține grila de 8 mm cu un pas liber; (4)
  jocul clemei, un câmp al clemei, în pași de 0,05 mm.

## Implementat (3.Cy, 07.12.2026)

- **De ce:** la „continua cu felia urmatoare din nota liniei” al owner-ului (07.12), cu lista rămasă a liniei goală: prima
  dintre cele lăsate deschise la 3.Ci („Ce n-a intrat: … manivela cutiei de angrenaje”). Nu cere o decizie nouă (ADR 0284
  spune deja, la 3.Cj-1, că manivela nu e o piesă nouă, ci o grindă cu gaură de ax pe un capăt), deci fără ADR nou.
- **Ce vede omul.** În panoul „Construcții gata”, la cutia de angrenaje, câmpul **„Manivela”** (Cu manivelă, implicit /
  Fără); textul cu ce iese pe hârtie spune și brațul („Manivela, pe axul de intrare, are brațul de 8 mm.”). Construcția
  pusă are manivela pe axul de intrare (al roții conducătoare a primei trepte), în fața primului perete, cu mânerul în
  sus; învârtind-o, axul de ieșire se rotește de câte ori spune raportul mai încet.
- **Cum e făcută, din piesele atelierului:** axul de intrare are un știft în plus (W + 3) și iese în față cu 16 mm (în
  spate, tot 8); lângă perete, bucșa ½ de până acum; apoi grinda groasă (7,8) cu gaura de ax în prima gaură, deci
  învârte axul, și găuri rotunde în rest; apoi încă o bucșă ½, care ține grinda pe ax; în ultima gaură, știftul Technic de
  3, cu partea scurtă în grindă și cea lungă spre afară (mânerul). Pe hârtie, de la fața din afară a peretelui: bucșa în
  [0,1; 3,9], grinda în [4; 11,8], bucșa din afară în [11,9; 15,7], vârful axului la 16, știftul în [3,9; 27,7].
- **Brațul, după masă:** cel mai lung, de 2 sau 3 găuri, care, rotit o tură întreagă, rămâne la cel puțin 1 mm de masă.
  Axul de intrare stă la 3,2 + 9,6 · c + 5,8 mm de masă (c, cărămizile pereților sub cea Technic), iar capătul grinzii
  ajunge la brațul plus 3,6: la cutiile cu roți de 24 (1 : 1, 1 : 3, 1 : 9), axul la 18,6 și brațul de 8 (cu 16, capătul
  ar coborî la −1); cu roata de 40 (1 : 5, 1 : 15, 1 : 25), axul la 28,2 și brațul de 16. **Corectat la 3.Cy-2:** brațul
  ține seama și de axul vecin care iese în față, deci la 1 : 15 e de 8 (vezi „Implementat (3.Cy-2)”).
- **Fără manivelă, cutia de dinainte, octet cu octet:** proba ține amprentele construcției, pentru fiecare raport, luate
  înaintea feliei. O valoare necunoscută a câmpului dă manivela, cu un avertisment.
- **Motorul** (`lego.ts`, ramura `angrenaje` a lui `constructieGata`): `cuManivela`, `iese` (cât iese fiecare ax în față),
  grinda, bucșa și știftul puse după roți și după îmbucarea dinților, apoi grinda rotită în jurul axului cât să-i stea
  ultima gaură deasupra primei; `cote.manivela` (brațul, mm), doar cu manivelă. **Atelierul** (`atelier.ts`): câmpul în
  `CAMPURI_GATA.angrenaje`, valoarea implicită în `gata.valori`, fraza în `infoGata`.
- **Probele.** Unitară, scrisă întâi (`test/unit/trenulet.sabloane.manivela.test.ts`, 3 teste): fără manivelă, amprentele
  de dinainte; cu manivelă, la fiecare raport, verificarea din 3.Cg (totul prins, nimic în altceva, nimic nu plutește),
  piesele în plus, axul de intrare mai lung și celelalte ca înainte, pozițiile de pe hârtie de mai sus, grinda prinsă cu
  gaura de ax, știftul de 3 în ultima gaură, mânerul în sus la brațul de pe hârtie, manivela rotită deasupra mesei cu cel
  puțin 1 mm (și că un braț mai lung ar atinge-o), roțile pe locul lor; valoarea necunoscută. În
  `trenulet.sabloane.test.ts`, bucșele cutiei: câte două pe ax, plus a manivelei. E2e (`trenulet.sabloane.spec.ts`):
  câmpul și alegerile lui, ce iese pe hârtie la 1 : 3, 1 : 9, 1 : 1 și 1 : 5, cutia fără manivelă și cea cu manivelă,
  puse și verificate, cu piesele lor; proba în engleză din cvs2 (`trenulet.spec.ts`), fraza manivelei.
- **Otrăvurile:** `test/otravuri/3.Cy.py`, 24 / 24 (plus martorul, scăpat), din prima: implicitul, „nu”, avertismentul,
  axul de intrare, bucșele, roata lui, grinda, bucșa din afară, gaura de ax, știftul și mânerul, rotirea, brațul și masa,
  cota, câmpul din panou, fraza și engleza. Ancorele M17, M18 și M24 din `3.Ci.py`, mutate pe codul nou, rulate din nou:
  prinse.
- **Mărimea:** doar pachetul extensiei, Easy 3Draw 18.63.0: 611 896 octeți (18.62.0, 611 020); aplicația, neschimbată;
  nimic pe server.
- **Alegeri făcute cu recomandarea, de întrebat owner-ul:** (1) manivela, pe axul de intrare, în față, pusă implicit în
  cutia gata (se scoate din panou); (2) brațul ales singur după înălțimea axului (8 sau 16 mm), nu un câmp; alternativa:
  pereții cu o cărămidă mai înalți, ca brațul să fie mereu de 16; (3) mânerul, știftul Technic de 3 (nu un ax cu o
  bucșă); (4) grinda groasă, mai tare la tipărire decât cea subțire.

## Implementat (3.Cz, 07.12.2026)

- **De ce:** la „continua cu felia urmatoare din nota liniei” al owner-ului (07.12, repetat după 3.Cy): prima dintre cele
  rămase, „alte construcții” lăsate la 3.Ci (un pod, o macara pe șenile); întâi podul, din piese care există (arcul din
  3.Cd). Fără ADR nou: e în planul de mai sus (partea E).
- **Ce vede omul.** În „Construcții gata”, al șaselea fel, **„Pod cu arce”**, cu Lungimea (4–16 știfturi, implicit 8),
  Lățimea (3–8, implicit 4), Înălțimea arcelor (1–4 cărămizi, implicit 2) și Bolta (Înaltă, implicit / Joasă); ce iese pe
  hârtie: „Sub boltă: 48,2 mm lățime și 17,6 mm înălțime; puntea, la 22,4 mm de masă.”
- **Cum e făcut:** W arce 1 × n (piesa „arc”), alăturate, cu picioarele pe masă (primul, pe grilă); puntea, o placă n × W,
  pe știfturile primului arc, iar celelalte arce, prinse dedesubtul ei, câte unul pe fiecare rând de știfturi; parapetul,
  câte o cărămidă 1 × n pe primul și pe ultimul rând al punții. Pe hârtie, din cotele arcului: deschiderea w = 8 · (n − 2)
  + 0,2, arcul înalt de H = 9,6 · c, bolta înaltă la s = min(w / 2, H − 1,6), cea joasă la jumătate, puntea la H + 3,2.
- **Motorul** (`lego.ts`): `"pod"` în `SABLOANE` (după ventilator, deci felurile de până acum rămân în aceeași ordine),
  ramura lui în `constructieGata`, cotele `deschidere`, `sub`, `punte`. **Atelierul** (`atelier.ts`): felul în listă,
  `CAMPURI_GATA.pod`, valorile implicite, fraza în `infoGata`.
- **Probele.** Unitară, scrisă întâi (`test/unit/trenulet.sabloane.pod.test.ts`, 3 teste): felul și implicitele (piesele,
  cotele), la patru mărimi verificarea din 3.Cg, piesele, așezarea lor (arcele pe rânduri, pe masă; puntea pe arce, cât ele;
  parapetul pe margini) și cotele de pe hârtie; marginile, cu un avertisment fiecare. Probele vechi care numărau felurile, la
  zi (și „pod” nu mai e exemplul de fel necunoscut). E2e (`trenulet.sabloane.spec.ts`): câmpurile, ce iese pe hârtie,
  marginea lățimii, podul pus și verificat, cu piesele lui; proba în engleză din cvs2 (`trenulet.spec.ts`).
- **Otrăvurile:** `test/otravuri/3.Cz.py`, 19 / 19 (plus martorul, scăpat), din prima: felul, marginile, bolta, arcele,
  puntea, parapetul, cotele, felul în listă, câmpul bolții, fraza, valorile implicite și engleza. Ancorele V01 și A02 din
  `3.Cn.py`, mutate pe lista nouă de feluri, rulate din nou: prinse. Privit pe randare: arcele dedesubt, puntea, parapetul.
- **Mărimea:** doar pachetul extensiei, Easy 3Draw 18.64.0: 612 792 octeți (18.63.0, 611 896); aplicația, neschimbată.
- **Alegeri făcute cu recomandarea, de întrebat owner-ul:** (1) numele „Pod cu arce” (nu doar „Pod”); (2) parapetul pus
  mereu (se scoate din model, piesă cu piesă); (3) lățimea de cel puțin 3, ca între parapete să rămână un rând de
  știfturi; (4) macaraua pe șenile, cealaltă construcție lăsată la 3.Ci, rămâne o felie următoare (făcută pe 08.12, cu
  ADR 0345, în feliile 3.Ya și 3.Yb).

## Implementat (3.Cy-2, 08.12.2026)

- **De ce:** recenzia independentă a lui 3.Cy (47943573318) a găsit că la raportul 1 : 15 manivela nu face o tură întreagă.
  Prima treaptă e 8 / 24, deci axul vecin stă la 16 mm de cel de intrare, pe același rând, și iese și el 8 mm în față;
  brațul de 16, ales doar după masă, ducea capătul grinzii (19,6 mm de axul de intrare) și știftul-mâner (cu centrul chiar
  la 16) prin capătul lui: manivela se bloca după un sfert de tură. Proba trecea fiindcă judeca tura întreagă doar față de
  masă. Cerut de sesiunea principală, cu prioritate (felia era deja în `main`).
- **Alegerea:** brațul ține seama și de axul vecin, nu se mută manivela. E cel mai lung (de 2 sau 3 găuri) care, rotit o
  tură întreagă, rămâne la cel puțin 1 mm de masă și de cercul celui mai apropiat ax vecin; un ax se rotește odată cu
  roțile, deci ocupă cercul cu raza colțului crucii, √(2,375² + 0,875²) ≈ 2,531. La 1 : 15: 16 − 2,531 − 19,6 < 1, deci
  brațul e de 8 (16 − 2,531 − 11,6 = 1,87). Celelalte rapoarte rămân ca înainte: la 1 : 1, 1 : 5 și 1 : 25 axul vecin e la
  24 mm (24 − 2,531 − 19,6 = 1,87 la brațul de 16), iar la 1 : 3 și 1 : 9 brațul era deja de 8 (după masă). Mutarea manivelei
  (în spate, sau pe axul de ieșire) ar fi schimbat ce vede omul la toate rapoartele, pentru unul singur.
- **Motorul** (`lego.ts`, ramura `angrenaje`): `rAx` (raza colțului crucii), `vecin` (distanța la cel mai apropiat ax, din
  găurile cutiei) și `incape(k)` (masa și axul vecin, pentru grinda de k găuri); `n = incape(3) ? 3 : 2`.
- **Probele.** Unitară, scrisă întâi și văzută căzând la 1 : 15 (`trenulet.sabloane.manivela.test.ts`, un test nou): la
  fiecare raport, (1) pe hârtie, fără unghiuri, ce mătură manivela (grinda: adâncimea [4; 11,8], până la brațul plus 3,6;
  știftul: [3,9; 27,7], la brațul ± 2,375; bucșa din afară: [11,9; 15,7], până la 3,6) nu cuprinde niciun vârf al
  celorlalte piese; (2) pe plase, cu judecata motorului (ca „intră în alta” din 3.Cg), grinda, știftul și bucșa rotite în
  jurul axului de intrare din 2° în 2°, o tură întreagă, nu intră în nicio altă piesă. Fiecare dintre cele două prinde
  singură greșeala (la 1 : 15, rotită cu 250°, grinda intră în axul al doilea). În testul cotelor: brațul de 8 la 1 : 15,
  distanța la axul vecin pe hârtie (**măsurată până la colțul crucii, nu până la centru: corectat la 3.Cy-3**), iar „un braț
  mai lung ar atinge masa” devine „masa sau un ax vecin”. Fără manivelă,
  amprentele de dinainte. E2e (`trenulet.sabloane.spec.ts`): 1 : 15, cu brațul de 8 și 23 de piese.
- **Otrăvurile:** `test/otravuri/3.Cy-2.py`, 8 / 8 (plus martorul, scăpat), din prima: axul vecin uitat, marja negativă, cel
  mai depărtat ax în locul celui mai apropiat, primul ax vecin uitat, raza cu semnul greșit, grinda judecată cu o gaură mai
  puțin, capătul socotit cu o gaură mai aproape și proba din panou. M15 și M16 din `3.Cy.py`, cu ancorele mutate pe codul nou,
  rulate din nou: prinse.
- **Mărimea:** doar pachetul extensiei, Easy 3Draw 18.65.0: 612 934 octeți (18.64.0, 612 792); aplicația, neschimbată;
  nimic pe server.
- **Alegere făcută cu recomandarea, de întrebat owner-ul:** la 1 : 15, brațul de 8. Alternativa: axul al doilea fără capăt
  în față (ca brațul să rămână de 16), care i-ar cere altă prindere, cu bucșele doar în spate; pereții mai înalți nu ajută,
  fiindcă axul vecin e pe același rând, la 16 mm.

## Implementat (3.Cy-3, 08.12.2026)

- **De ce:** recenzia independentă a lui 3.Cy-2 (47974694790) a găsit că proba pe hârtie din testul cotelor măsura distanța
  de la axul de intrare până la originea plasei axului vecin, nu până la linia lui de centru. Axul e construit cu crucea în
  cutia [0; 4,75]², deci originea e colțul cutiei, la √2 · 2,375 ≈ 3,36 mm de centru, iar distanța ieșea oriunde în D ± 3,36,
  după cum e rotit axul condus: la 1 : 15, 18,53 în loc de 16; la 1 : 1, 26,18 în loc de 24. Aserțiunea „capătul grinzii
  trece la cel puțin 1 mm de cercul axului vecin” ar fi lăsat deci să treacă o grindă cu până la ~2,5 mm prea aproape.
  Motorul era corect (distanțele lui vin din găurile peretelui). Cerut de sesiunea principală, cu prioritate.
- **Reparația, doar în probă** (`trenulet.sabloane.manivela.test.ts`, `vecini()`): axul vecin se măsoară prin capătul lui
  (prinderea 0, `capatAx`, la [0, d / 2, d / 2] în piesă), care e pe linia de centru. Testul cotelor cere acum, în plus, fiecare
  distanță egală cu cea de pe hârtie, la 1e-6: din găurile peretelui, câte 8 mm pe gaură (1 : 1 și 1 : 5, 24; 1 : 3, 16; 1 : 9,
  16 și 32; 1 : 15, 16 și 40; 1 : 25, 24 și 48). Scrisă întâi și văzută căzând pe ancora veche (26,18 în loc de 24).
- **Otrăvurile:** `test/otravuri/3.Cy-3.py`, pe oracol: ancora din recenzie (originea piesei), vârful unui braț al crucii și un
  punct la ~2 mm de linia de centru, 3 / 3 prinse (plus martorul, scăpat). În motor, o grindă mutată spre ax nu se poate scrie
  fără să cadă cotele de pe hârtie (o piesă se prinde doar pe prinderi, brațul e pe grila de 8 mm, iar capătul grinzii e
  cerut la brațul plus 3,6), iar un ax vecin mutat își mută roata (cade „roțile, pe locul lor”); de aceea otrăvurile sunt pe
  punctul măsurat. Listele `3.Cy.py` și `3.Cy-2.py` (partea unitară), rulate din nou pe proba nouă.
- **Mărimea:** nimic; pachetul rămâne Easy 3Draw 18.65.0 (felia schimbă doar proba).
