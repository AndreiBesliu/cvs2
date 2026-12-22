# ADR 0415: Căderea trage după ea piesele care se țin de piesa care cade

**Starea:** propus pe 21.12.2026 de linia atelierului, cu recomandarea aplicată în cod, la cuvântul owner-ului „ok, continua
cu recomandarile liniilor” (21.12, dimineața, dat mai departe de sesiunea principală). Felia 3.Cg-16 (ramura
`wip/3.Xh-biblioteca-ui`), din intervalul 0410–0419. Întrebările de mai jos sunt ale owner-ului și le poate întoarce.
**Schimbă:** ADR 0414, „Ce nu face” („O vecină care cade din alte cauze nu trage după ea bucata sprijinită de ea, cum nici
piesele de deasupra unei piese care cade nu sunt marcate”).

## Recomandarea, întâi

**Ce cade se scoate din scenă, iar restul se judecă din nou, cu aceeași masă, până nu mai cade nimic nou.** O piesă care stătea
pe o piesă care cade, sau se sprijinea de ea, cade odată cu ea, iar rândul ei spune cu care.

## De ce aceasta, dintre cele rămase

Nota liniei avea deschise, după 3.Cg-15: frecarea, vecina deja atinsă, atingerea din ultimul grad, partea primită dusă mai
departe, forțele orizontale și căderea care nu trage după ea piesele care se țin de ea.

- **E singura care mai lasă verificarea să spună „stă” despre o piesă care cade, în modele obișnuite.** O cărămidă pusă pe
  alta care cade sub greutatea ei (ADR 0348) are azi semnul liniștit „stă pe”, deși la montaj cad amândouă; la fel o piesă
  sprijinită de un stâlp care se răstoarnă singur (ADR 0414). Ce trebuie să se întâmple e limpede, fără model nou.
- **E o singură regulă, nu o excepție pe caz:** aceeași judecată, pe scena fără ce a căzut (lecția seriei 3.Cg-12…3.Cg-15).
- Celelalte cer fizică nouă (frecarea, forțele orizontale: coeficienți, direcții), greșesc în partea sigură (vecina deja
  atinsă, ADR 0412) sau sunt sub un grad (atingerea din ultimul grad). Partea primită dusă mai departe e următoarea, dacă o
  cere owner-ul.

## Decizia (cu recomandarea aplicată)

1. **O piesă care se ține de o piesă care cade cade și ea.** „Se ține”: stă pe ea (fără prindere), se sprijină de ea după ce
   s-a aplecat (ADR 0349, ADR 0410, ADR 0411) sau stă pe masă doar cu ajutorul contactului cu ea. *Alternativa:* ca azi, doar
   piesa care cade e marcată (verificarea tace despre ce stă pe ea).
2. **Cum se află: scena fără ce a căzut, judecată din nou.** După judecata obișnuită, piesele care cad (se răstoarnă sau ar
   cădea, din orice cauză) se scot, iar restul se judecă din nou, cu toate regulile de până acum și cu aceeași masă (cota ei
   rămâne cea a scenei întregi, ca piesa cea mai de jos să nu devină masă după ce cade cea de sub ea). Ce cade acum se scoate
   și el, până nu mai cade nimic. Judecata se reia doar când o piesă care stă se ține de una care a căzut. *Alternativa:*
   marcată orice piesă care atinge una care cade (prea larg: o piesă care stă și pe altele, sau doar se atinge de ea, ar fi
   marcată fără motiv).
3. **Felul și cauza.** O piesă care cade așa se răstoarnă (de pe masă) sau ar cădea (de pe piese, ori când rămâne fără
   niciun sprijin spre masă); `trasa` spune că a căzut abia după altele. Când judecata din nou îi dă și o cauză a ei (sub
   greutatea pieselor de deasupra, sub cea a pieselor sprijinite de ea, vecina care nu ține), o păstrează; altfel, rândul ei
   spune piesele cu care cade (`odataCu`: cele căzute înainte sau odată cu ea pe care stătea sau de care se sprijinea la
   judecata obișnuită). O piesă care stătea pe ea nu e o cauză: o piesă se judecă întâi singură (ADR 0347), deci o sarcină
   doar o poate face să cadă, nu s-o țină. *Alternativa:* un text la fel pentru toate („cade după alte piese”).
4. **Piesele care plutesc nu se scot.** Plutirea e avertismentul ei; o piesă care plutește nu poate ține ceva care stă jos.
   Doar o piesă care stătea și rămâne fără niciun sprijin spre masă după ce se scoate ce a căzut se scoate și ea (cade odată
   cu acelea, decizia 3): altfel ar da încă contacte și opriri celor de lângă ea.
5. **Doar avertisment, nimic ținut în model** (ca în ADR 0347, decizia 4). Judecățile de la prima trecere (cu jurnalul
   probelor, ADR 0414) rămân cele de până acum.

## Întrebările owner-ului (recomandarea e aplicată)

1. O piesă care stă pe una care cade, sau se sprijină de ea, e marcată „ar cădea” / „se răstoarnă”? **a) da, odată cu ea
   (recomandat);** b) un semn mai slab, „în pericol”; c) nu, ca azi.
2. Cum se află? **a) scena fără ce a căzut, judecată din nou (recomandat);** b) orice piesă care o atinge.
3. Rândul spune piesele cu care cade? **a) da, pe nume (recomandat);** b) un text la fel pentru toate.
4. Piesele care plutesc se scot și ele? **a) nu (recomandat);** b) da (o piesă sprijinită de una care plutește ar cădea).

## Ce nu face

- **Nu urmărește căderea:** o piesă care cade nu lovește și nu împinge ce e lângă ea; se scoate doar, iar restul stă sau nu
  stă fără ea.
- Nu știe de forțele orizontale, de frecare, de vecina deja atinsă și de atingerea din ultimul grad (ADR 0411, ADR 0413,
  ADR 0414), ca până acum.
- Partea primită de o vecină tot nu merge mai departe (ADR 0414, decizia 3).
- O piesă care stă pe una care plutește tot plutește (ADR 0346 §3), nu „cade”.

## Implementarea (3.Cg-16)

Easy 3Draw 18.88.0, doar pachetul extensiei; aplicația, documentul și serverul, neatinse.

- **Motorul** (`verificaModel`, `extensii/trenulet/sursa/lego/lego.ts`): după judecata obișnuită, dacă a căzut ceva și a
  rămas ceva care stătea, piesele căzute se scot, iar restul se judecă din nou, recursiv, cu `podea` = masa scenei întregi
  (judecata din nou își face singură rundele ei). Piesele care stăteau și plutesc acum (rămase fără sprijin spre masă) se scot
  și ele, iar restul se judecă din nou, până nu mai rămâne niciuna așa: o piesă care plutește tot dă contacte și opriri. O piesă
  care stătea și acum cade sau plutește primește `trasa`, felul din judecata din nou (se răstoarnă, altfel ar cădea) și
  semnele cauzei de acolo (`greutate`, `sprijinita`, `vecinaCade`). Fără o cauză a ei, `odataCu` spune piesele cu care cade:
  cele de care se ținea grupul ei la judecata obișnuită (`atinse`: vecinele de care s-a sprijinit, aplecat, și piesele pe
  care se mai sprijină un grup de pe masă) și cele pe care stăteau piesele lui (`staPe`), doar dintre cele căzute înainte
  sau odată cu el. Și pentru o piesă trasă la judecata din nou se ia tot cauza din judecata obișnuită: acolo nu se văd
  piesele scoase înainte (Z, pe N2 și pe U4, cade odată cu amândouă, deși fără N2 cade doar odată cu U4). Cauza de la
  judecata din nou ar adăuga doar vecinele de care piesa s-a aplecat abia acolo; pe 3 000 de scene din sămânță n-a adăugat
  nimic, deci nu e în cod.
- **Atelierul**: rândul unei piese trase spune „Ar cădea odată cu …” / „Se răstoarnă odată cu …” (cu „cu piesele de care e
  prinsă”, la un grup), iar rândul are `data-trasa`; o piesă cu o cauză a ei își păstrează rândul cauzei. Textul de ajutor din
  „Modelul” are o propoziție în plus, în ambele limbi.
- **Probele, scrise întâi și văzute căzând pe motorul de dinainte:** `test/unit/trenulet.verificare.trasa.test.ts`, șapte
  probe cu valorile pe hârtie (o cărămidă pe brațul care se răstoarnă, lanțul de două, o cărămidă pe o piesă căzută sub
  greutate, o bucată sprijinită de un stâlp care se răstoarnă, o placă ținută de o bucată care se răstoarnă, o piesă de pe
  masă care se mai sprijină de una care se răstoarnă, o piesă care stătea pe două căzute pe rând), cu martorii lor; `test/unit/trenulet.verificare.trasa.proprietate.test.ts`, 300 de scene din sămânță (turnuri cu stâlp,
  consolă, placă și sarcini, cu o bucată aplecată pe ele), judecate pe patru proprietăți: nicio piesă care stă nu stă doar pe
  piese căzute sau care plutesc; închiderea (scena fără tot ce a căzut lasă în picioare ce stă); geamănul (scoaterea făcută
  de probă, pas cu pas, dă aceleași verdicte, același fel, aceleași semne și aceeași cauză); cauza (orice piesă trasă are o
  cauză a ei sau `odataCu`, iar fiecare piesă din `odataCu` a căzut, e lângă ea și nu stă pe ea). Pe ultima rulare: 476 de
  piese trase, 56 prin sprijin, 202 în lanț.
- **Probele vechi schimbate**, 18 așteptări unitare, toate piese care stăteau pe o piesă care cade sau se sprijineau de ea:
  `aplecare` 3, `cade` 2, `greutate` 7, `rastoarna` 1, `sprijinite` 5. Fiecare are acum „din 3.Cg-16 (ADR 0415)” lângă ea;
  patru (`greutate`, ordinea inversă și proba cu ținerea de minte; `sprijinite`, `[sub, suportL(5), peL(6, 5)]` și varianta
  pe trei niveluri) au primit eticheta abia la 3.Cg-18, după recenzie. În `apasa` nu s-a schimbat nicio așteptare, doar
  ajutorul `cazut` (o piesă trasă a stat la prima judecată și și-a dat greutatea). În browser, două scene din
  `trenulet.verificare.spec.ts` și textul ajutorului din editor, în română (acolo) și în engleză (`trenulet.spec.ts`);
  construcțiile gata ies neschimbate.
- **Otrăvurile** (`test/otravuri/3.Cg-16.py`): rundele, bucla celor rămase fără sprijin, aceeași masă, felul, semnele
  cauzei, cauza doar de la judecata din nou, cele de care se ținea, cele pe care stătea, sarcinile drept cauză, filtrul
  celor căzute, ce stătea, rândul din atelier: 15 / 15 în motor, 2 / 2 în atelier, plus martorul, scăpat. La prima rulare
  au scăpat patru, care au dus la regula de acum (sarcinile nu mai sunt cauză, cauza vine din judecata obișnuită) și la trei
  probe noi. Zece ancore din listele vechi (3.Cg, 3.Cg-4, 3.Cg-9, 3.Cg-12, 3.Cg-13), mutate pe codul nou și prinse.

## Implementarea (3.Cg-17, din recenzia lui 3.Cg-16)

Recenzia independentă a lui 3.Cg-16 (50907026231) a găsit o scăpare a regulii de mai sus: `atinse` lua vecinele doar de la a
doua judecată a grupului, cea cu sarcinile. Când sarcinile aduc centrul grupului înapoi pe sprijin, a doua judecată stă fără
să se aplece (centrul e în locul de sprijin, deci `seAsaza` nu mai e chemat) și nu dă nicio vecină. Vecina de care grupul s-a
sprijinit judecat singur se pierdea. Când vecina cade, grupul cade și el la judecata din nou (se judecă întâi singur, ADR
0347), dar fără cauză: rândul spunea „Ar cădea de pe …”, nu „Ar cădea odată cu …”.

- **Motorul:** `tine` primește ambele judecăți ale grupului, singur și cu sarcinile, pe piese și pe masă; vecinele lor se
  unesc. Fără sarcini, cele două sunt aceeași judecată. Verdictele (cade, stă, felul, semnele) nu se schimbă: `atinse` hrănește
  doar `odataCu`. Vecinele găsite doar de judecata cu sarcinile nu pot fi, practic, o cauză (o piesă trasă fără o cauză a ei a
  căzut singură, deci n-o ținea judecata cu sarcinile); unirea rămâne, ca regula să nu depindă de asta.
- **Probele, scrise întâi și văzute căzând:** în `trenulet.verificare.trasa.test.ts`, scena recenziei, pe piese (placa P pe
  stâlpul S, aplecată singură pe consola lui N, adusă pe S de sarcina H) și pe masă (K aplecată pe consola lui N2, adusă pe
  talpă de H2), cu valorile pe hârtie și cu martorii (fără H, P tot cade, judecată singură). În proba pe proprietate,
  generatorul pune o sarcină și pe piesa aplecată, uneori grea, cu centrul lângă muchia tălpii: o aduce înapoi pe talpă.
  Proprietatea 4 („trasă fără cauză”) a prins scăparea în 4 scene din 300 pe motorul de dinainte. Proprietatea nouă, 5
  (nevoia): o piesă trasă fără o cauză a ei nu stă nici în scena doar cu ea și cu piesele care stau sub ea. E altă scenă decât
  a geamănului, care face chiar pașii motorului (mărunțișul recenziei).
- **Otrăvurile** (`test/otravuri/3.Cg-17.py`): doar judecata cu sarcinile, pe piese și pe masă; judecata singură pierdută,
  pe piese și pe masă; nicio judecată singură în buclă; o piesă care doar a pierdut un sprijin marcată „trasă” (prinsă și de
  nevoie): 6 / 6 prinse. Doar judecata singură (U04) scapă, practic echivalentă, cum spune primul punct; martorul, scăpat.
  Varianta de pe piese (U01) o prinde doar proba pe hârtie: piesa aplecată din generator stă pe masă, deci proba pe
  proprietate prinde varianta de pe masă (U02). Ancorele lui `3.Cg-12` (M01, M02) și `3.Cg-16` (T13–T15), mutate pe liniile
  noi, rulate din nou: prinse toate.

## Implementarea (3.Cg-18, din recenzia lui 3.Cg-16 și 3.Cg-17)

Recenzia lor împreună (50932294517) n-a găsit nimic important, dar a semnalat un cost: judecata din nou a scenei fără ce a
căzut își făcea singură rundele, iar când în ea plutea o piesă, rezultatul se arunca și chemarea se relua, cu toate rundele
ei. Pe un nivel cu o piesă căzută, o sarcină pe ea și o piesă sprijinită de ea, munca se dubla, deci ~2ᵏ judecăți pe k
niveluri, în atelier, la fiecare mutare, pe firul principal.

- **Motorul:** rundele le face doar judecata de sus, câte o judecată a scenei pe rundă: judecata din nou primește `runda`
  (al optulea argument al lui `verificaModel`, doar al motorului) și nu-și mai face rundele ei. Dacă în rundă plutesc piese
  care stăteau, se scot doar ele și runda se reia; altfel se scot cele care cad, cu verdictul lor din rundă. Aceeași ordine
  ca înainte, deci aceleași verdicte. Ciocnirile bucăților aplecate cu vecinele (`atinge`, în `seAsaza`) se țin minte pe
  toată verificarea, și la judecățile rundelor, după cheile celor două piese și asezarea uneia față de cealaltă, scrisă
  întreagă: aceeași aplecare, la runda următoare, dă exact aceleași numere, iar alta nu ia răspunsul ei. Lista stă în
  verificare, nu în ținerile de minte ale atelierului (acelea se golesc la 4 000 de intrări).
- **Aceleași verdicte:** 3 005 scene din sămânță (generatorul probei pe proprietate, cu și fără ancoră, 1 962 cu căderi
  trase), cu și fără ținerile de minte ale atelierului, plus dominoul de 1 … 5 niveluri, comparate cu motorul de dinainte:
  nicio diferență. Toate probele verificării, 112 / 112; toate ale lui Easy 3Draw, 602 / 602.
- **Proba, scrisă întâi și văzută căzând** (`trenulet.verificare.trasa.munca.test.ts`, numită `….timp.test.ts` până la
  3.Cg-20): un domino pe hârtie (N2 se
  răstoarnă singur; D0 se apleacă pe consola lui; fiecare Dk, mai înaltă, pe Dk₋₁; câte o sarcină Hk pe brațul fiecăreia),
  cu cauza fiecărei căderi; munca, numărată în citirile contactelor ținute minte, pe 4 și pe 8 niveluri (cel mult de 6 ori:
  azi de ~4, înainte de 17); timpul dominoului de 9 niveluri față de același domino care stă, o singură judecată (cel mult
  de 4 ori: azi ~1,9, fără ciocnirile aplecărilor ținute minte ~10, înainte ~120). Pe calculatorul liniei, 9 niveluri: 44 s
  înainte, 0,7 s acum.
- **Otrăvurile** (`test/otravuri/3.Cg-18.py`): cine își face rundele (judecata din nou, iar și cu aceeași listă), lista
  aplecărilor (a fiecărei judecăți, cheia rotunjită, cheia fără vecină, punctele trunchiate, o ciocnire citită mereu „da”),
  alegerea rundei (cele care plutesc rămân, verdictul altei piese), măsura muncii în probă: 10 / 10 prinse, martorul scăpat.
  O ciocnire ținută minte citită greșit nu schimbă verdictele (căutarea unghiului de contact se îndreaptă singură, pe
  unghiuri noi și cu punctele cerute la capăt): citită mereu „da”, o prinde proba de timp (de ~8 ori; din 3.Cg-19, numărătoarea
  trecerilor prin plase); citită pe dos, scapă.
  Ancorele lui `3.Cg-16` (T00–T03) și `3.Cg-17` (U07), mutate pe codul nou și rulate din nou: T01, T03 și U07 prinse; T02
  (cele care plutesc se scot odată cu cele care cad) scapă acum, practic echivalentă (o piesă care plutește nu apasă și nu e
  judecată, deci cu ea în scenă cad cel mult aceleași piese, iar cele pe care le ține cad la runda următoare). T08, scoasă:
  judecata din nou nu mai are runde, deci acolo nicio piesă nu iese trasă.
- **Ce rămâne:** fiecare rundă judecă din nou toată scena, deci munca e pătratică în numărul nivelurilor care cad unul după
  altul (12 niveluri: ~1,4 s). O judecată doar a grupurilor atinse de ce s-a scos ar coborî-o, cu altă regulă de cache; nu
  e necesară azi.


## Completarea (3.Cg-19, din recenzia lui 3.Cg-18)

- **Ce a găsit recenzia** (50949579659, 0,76 $, un mărunțiș sigur doar pe jumătate): proba de timp a dominoului (de 9
  niveluri, față de același domino care stă, cu cea mai bună din trei rulări) rula alături de celelalte probe, cu o rezervă
  de ~2× (~1,9 măsurat, marginea 4). Un calculator de CI încărcat exact în fereastra celor trei rulări ale uneia dintre
  scene o putea face să cadă la întâmplare.
- **Ce face:** proba nu mai cronometrează. Numără trecerile prin plasele pieselor: câte triunghiuri citește verificarea,
  oricum le-ar citi (`for … of` sau cu indice), printr-un Proxy pus pe plasa fiecărei piese. Numărul e același la fiecare
  rulare, pe orice calculator. Pe codul de azi, dominoul care cade face 39 228 de treceri, cel care stă 29 664 (de 1,3 ori);
  marginea probei, de 3 ori. Otrăvurile pe care până acum le prindea doar timpul ies acum din numărătoare cu rezervă: fără
  ciocnirile aplecărilor ținute minte de la o rundă la alta, de ~8 ori (241 980); o ciocnire ținută minte citită mereu „da”,
  de ~8 ori (582 948, față de 72 228 cu aceeași otravă pe dominoul care stă); judecata din nou care își face iar rundele
  (cum era la 3.Cg-16), de ~53 de ori (1 579 908). Motorul, neschimbat; Easy 3Draw rămâne 18.90.0.
- **Otrăvurile** (`test/otravuri/3.Cg-19.py`): cele trei din motor de mai sus, prinse de numărătoare, și numărătoarea
  probei (Proxy-ul care nu numără, prins de paza „verificarea citește plasele”); martorul scapă.
- **Numele, la zi (3.Cg-20, din recenzia lui 3.Cg-19, 50976725811):** fișierul probei se numește
  `trenulet.verificare.trasa.munca.test.ts` (nu mai cronometrează nimic), iar proba rescrisă aici, „3.Cg-19: …”. Listele de
  otrăvuri care îl numesc arată spre numele nou, iar setul `timp` din `3.Cg-18.py` se numește `munca`. Nimic altceva nu se
  schimbă.
