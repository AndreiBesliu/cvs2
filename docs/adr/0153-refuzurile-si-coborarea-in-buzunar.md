# ADR 0153: Încrucișările cu urechi, coborârea pe o buclă scurtă și câmpurile buzunarului incrustației drepte

**Starea:** acceptat pe 24.12.2026. Felia 3.Bt, a patra din auditul din 21.12 (`docs/linii/audit-21-12.md`, constatările 8 și 9
și minora despre buzunarul incrustației cu pereți drepți), la cuvântul owner-ului: „4 și 5 (Recommended)”. **Continuă:** ADR
0028 (urechile), ADR 0069 și 0076 (buzunarul și coborârea lui), ADR 0171 (incrustația cu pereți drepți), ADR 0306 §2
(încrucișările împletite). **Documentul:** neschimbat. **Mișcă mașina:** da; probat pe oracolul buzunarului și pe oracolul
simulării; proba pe mașină, întâi în aer, e a owner-ului. **Schimbat pe 24.12 (felia 3.Bt-5):** bucla scurtă la care nu se
ajunge din punctul în care a rămas freza se leagă mergând pe bucla tăiată, iar una la care nu se ajunge legat deloc se refuză
(decizia owner-ului, §2).

**Problema.** Auditul a găsit trei locuri în care lucrarea trecea peste ce scria documentul fără să spună:

- **Încrucișările împletite cu urechi.** Drumul încrucișărilor (`traseuIncrucisari`) taie fiecare trecere pe bucăți și nu pune
  urechile. Un profil pe linie, prin foaie, cu urechi și cu încrucișări ieșea fără nicio ureche, fără avertisment: piesa se
  putea desprinde la ultima trecere.
- **Coborârea pe un inel aproape punct.** Inelele buzunarului stau la R + k·s de perete (ADR 0069). Când ultimul inel cade la
  câteva miimi de mm de centru, bucla lui are lungimea aproape zero, iar rampa sau zigzagul, care cer o lungime orizontală
  (10 mm implicit), se înfășurau pe ea. Măsurat pe `main`: cercul R 12,601 cu freza Ø6 și pasul 2,4 dă un inel de 0,001 mm și
  36 491 de mișcări cu rampa (36 481 cu zigzagul); R 12,6001 dă 364 471; cercul R 3,0005 (inelul la 0,0005 mm) dă 72 901 cu
  rampa, zigzagul și elicea. Programul de câțiva MB stă în fișier, iar freza stă pe loc, coborând foarte încet, până la
  adâncime: lemnul se arde, iar senderul trimite sute de mii de linii.
- **Buzunarul incrustației cu pereți drepți.** Un buzunar cu incrustație dreaptă (ADR 0171) e regiunea lui și se tăia înaintea
  verificării pe care o face orice buzunar: urechile, rampa, intrările, degajările, despărțirea și latura (altă latură decât
  interiorul) treceau pe tăcute. Câmpurile acestea nu le pune aplicația pe un asemenea buzunar; vin doar dintr-un document adus
  din afară.

## Decizia

**1. Încrucișările nu merg cu urechile.** Lucrarea refuză un profil cu încrucișări și cu urechi (`job.ts`, lângă refuzul
despărțirii foii), cu motivul spus („încrucișările împletite nu merg cu urechile: trecerile se taie pe bucăți, iar urechile nu
se pun pe ele”). Fereastra exportului îl judecă tot fără desen (`motivIncrucisariRand` primește `urechi`), deci grupul
„Încrucișările” arată greșeala, iar Exportă rămâne oprit până se scot urechile sau încrucișările. Urechile puse pe trecerile
încrucișărilor (cu flancurile pe fiecare bucată) ar fi o felie a lor, la cuvântul owner-ului.

**2. Coborârea nu se face pe o buclă mai scurtă decât π mm.** Pragul este circumferința elicei celei mai mici pe care o primește
documentul: `BUCLA_COBORARE_MINIMA = 2π · COBORARE_MINIME.raza` = π mm (cu `raza` minimă 0,5 mm). Pe fiecare trecere:

- o buclă care cere o intrare (prima, sau una la care nu se ajunge legat) și e mai scurtă decât pragul nu primește rampă sau
  zigzag și nici elicea care nu încape (cea care încape coboară pe elice, ca până acum: nu are nevoie de lungimea buclei): se
  amână;
- coborârea se face pe primul inel destul de lung (dinăuntru în afară), cu metoda cerută, ca până acum;
- buclele amânate se taie imediat după acel inel, la adâncime, printr-o legătură liberă (`legaturaLibera`, aceeași judecată ca
  între inele: drumul frezei nu iese din regiune), din punctul în care a rămas freza. Avertismentul spune bucla, lungimea ei și
  inelul pe care s-a coborât;
- una la care nu se ajunge așa până la capătul trecerii se leagă **mergând pe bucla tăiată** (`taieMergand`, felia 3.Bt-5):
  freza se întoarce pe legăturile pe care a venit până pe bucla-ancoră (ultima buclă pe care a coborât sau la care a ajuns
  legată de pe alta, nu amânată), merge pe ea în sensul tăierii până la primul punct de unde legătura spre bucla amânată e
  liberă (puncte la cel mult 0,5 mm, între 16 și 1 000 pe buclă, apoi înjumătățirea până la 0,0001 mm) și o leagă de acolo.
  Bucla-ancoră și legăturile sunt tăiate deja la adâncime: drumul pe ele nu scoate material nou. Avertismentul e același;
- o buclă amânată la care nu se ajunge legat nici așa (o gaură izolată abia mai mare decât freza, lobul mic de după un canal
  mai îngust decât freza) **oprește programul**, oricare ar fi pasul, adâncimea sau unghiul, cu motivul spus: „bucla de la X mm
  de contur are Y mm, mai puțin de 3.142 mm (cât cea mai mică elice): pe ea, coborârea ar fi o plonjare, iar freza nu ajunge la
  ea de pe un inel tăiat; alege plonjarea sau o freză mai mică”. E decizia owner-ului din 24.12 (la întrebarea ce facem cu o
  buclă mai mică decât cea mai mică elice la care freza nu ajunge nici de pe inelul tăiat: „Refuz, ca elicea (Recommended)”):
  un singur prag, al elicei (raza de cel puțin 0,5 mm), fără un al doilea număr. Plonjarea aleasă de om rămâne: o face la
  vedere, cu avansul de plonjare.

**Completarea din recenzii (24.12).** Prima formă refuza orice buclă amânată la care nu se ajunge legat. Recenzia cu Opus 5.6 a
arătat un buzunar care pe `main` mergea și pe care prima formă îl refuza: un canal în L, lat de 8 mm, cu un cap rotund de R 5,5
la fiecare capăt (două bucle de 0,680 mm; de pe inelul lung se ajunge drept la una singură). Cercetarea de după a găsit și stele
refuzate: din 200 de stele la întâmplare (Ø6, pasul 2,4, rampa), două, una cu o buclă de 1,101 mm (pe `main`, 645 de mutări pe tot
programul). Cu coborârea pe ea până la plafon, din 1 200 de programe (400 de stele, cu rampa, zigzagul și elicea) niciunul nu e
refuzat. Recenzia cu Opus 5.5 observase că `taieAmanate` nu încearcă din nou buclele sărite după ce taie una; reîncercarea n-a
schimbat niciunul din cele 1 200 de programe, iar o buclă rămasă primea atunci coborârea pe ea, deci n-a intrat. Ce ar fi mai
bine, și n-a intrat atunci: freza să meargă pe inelul tăiat deja până lângă bucla amânată și s-o lege de acolo, în loc să coboare
pe ea (intrat în 3.Bt-5, mai jos).

Plonjarea nu are nevoie de lungime: rămâne neschimbată. **Un program fără bucle de sub π mm care să ceară intrare iese octet cu
octet ca înainte** (suita unitară: aurul plăcilor, corpusul CAM, corpusurile oracolelor); din 3.Bt-5, la fel unul ale cărui bucle
scurte se leagă toate din punctul în care a rămas freza (amprentele din `buzunar.legare.test.ts`). Pragul nu atinge un inel care e doar
mic (un cerc R 10,8 lasă inelul de 0,6 mm, adică 3,77 mm, peste prag: coborârea rămâne pe el).

**3. Buzunarul incrustației drepte trece prin aceeași verificare ca orice buzunar.** În `buzunareSiInsule`, verificarea câmpurilor
profilului (latura interioară, fără urechi, rampă, intrări, degajări sau despărțire) vine înaintea lui `aparte(t)`. Mesajul e cel
al oricărui buzunar.

## Probele

- `test/unit/incrucisari.test.ts`: refuzul cu urechile, lângă celelalte refuzuri; profilul pe linie, prin foaie, cu urechi, are
  mișcări la palierul urechilor fără încrucișări, iar cu încrucișări e refuzat. Căzute pe codul de dinainte.
- `test/unit/export.incrucisari.test.ts`: `motivIncrucisariRand` dă `urechi`; fără încrucișări, nimic; `motivLucrare` refuză.
- `test/e2e/export.incrucisari.spec.ts`: cu urechile bifate, grupul arată greșeala și Exportă e oprit; fără ele, pornit.
- `test/unit/buzunar.inelMic.test.ts`: cercurile R 12,601 și R 12,6001 cu rampa și zigzagul (sub 1 000 de mișcări, coborârea pe
  inelul de 2,401, bucla scurtă tăiată la −3 și −6, avertismentul întreg); R 3,0005 refuzat cu rampa, zigzagul și elicea, iar cu
  plonjarea merge; R 10,8 neschimbat; elicea care nu încape lângă amânare (cele două avertismente, fiecare pe inelul lui);
  „ganterele” (un lob de 6,002 mm, un canal de 2 mm, un lob de 40 × 40): bucla de 0,351 mm din lobul mic primește coborârea pe
  ea (164 de ture), iar oracolul buzunarului vede peretele dintre lobi neatins; steaua cu bucla de 1,101 mm (rampa: coborârea pe
  ea, 52 de ture; zigzagul: legată, fără avertisment), prin oracolul buzunarului; canalul în L cu capetele rotunde (o buclă
  legată, pe cealaltă coborârea, 85 de ture, cu rampa, zigzagul și elicea de rază 3), prin oracolul buzunarului; elicea care
  încape (raza 2, R 12,601) coboară în centru, fără amânare; R 12,9 (bucla de 0,3 mm, 1,885 mm) trecut prin oracolul buzunarului
  și prin oracolul simulării, fără nicio problemă. Steaua, ganterele și canalul în L, căzute pe prima formă (refuzul). Din
  3.Bt-3: plafonul pe toată adâncimea (R 3,001 cu pasul 3, R 3,0005 cu pasul 1 și 0,5, cu rampa și cu zigzagul, refuzate; căzută
  pe plafonul pe trecere, cu „în 9111 ture”), turele pe hârtie (rampa, zigzagul mai scurt decât bucla, elicea care nu încape,
  totalul pe 2 și pe 6 treceri), acordul („1 tură”, „20 de ture”, „101 ture”), iar steaua cu zigzagul, fără avertisment. Din
  3.Bt-4: bucla aproape punct refuzată după coborârea pe tură, cu pasul 3, 1 sau 0,5 mm și la 3 sau 6 mm (R 3,001, R 3,0005 și
  R 3,002, care în 3.Bt-3 trecea), R 3,002 la 45° primită, pragul pe hârtie (R 3,0062 coboară 0,00204 mm pe tură și trece, R 3,0059
  coboară 0,00194 și se refuză), coborarePeTura pe hârtie (și pe o buclă din 40 de segmente, aceeași), canalele cu capetele din 64
  și din 128 de laturi la 6, 12 și 15 mm și cel cu capetele de R 5,8 cu zigzagul de 1 mm pe 18 mm (refuzate în 3.Bt-3), trecerile
  inegale 12, 15, 18 cu un singur avertisment (507 ture), iar turele pe toată adâncimea în avertismentele de până acum. Căzute pe
  3.Bt-3: 14.
- Din 3.Bt-5 (`test/unit/buzunar.legare.test.ts`, nou, și `buzunar.inelMic.test.ts`, rescris): gaura de cheie cu zigzagul de
  20 mm la 0,5°, legată de pe inelul de 3 mm, fără coborâre pe bucla din cot, prin oracolul buzunarului; pe traseu, freza merge
  înainte pe inel după tura plină (în sensul tăierii, lungimea pe inel = tura + drumul până la Q), iar Q e primul punct, din 0,01
  în 0,01 mm, de unde legătura e liberă; canalul în L cu capetele de R 5,43 (0,5°) și R 5,405 (3°), amândouă buclele legate (a
  doua, după întoarcerea pe legătură), prin oracol, iar pe traseu întoarcerea e chiar legătura de dus, invers, urmată de drumul
  înainte pe inel și de legătura liberă spre al doilea cap (proba scrisă după otrăvurile H05 și H06, care scăpaseră); amprentele G-code-ului de pe 25e40f604 pentru gaura de cheie cu rampa la 0,5°
  și cu zigzagul la 1° (legate din punctul în care a rămas freza) și pentru cercurile R 10,8, R 12,601 (rampa, zigzagul, elicea
  care încape) și R 12,9: octet cu octet. Refuzul: R 3,0005, 3,001, 3,002, 3,0062 și 3,4, cu pasul 3, 1 și 0,5 mm, la 3 și 6 mm,
  cu rampa, zigzagul (de 20 și de 1 mm) și elicea care nu încape, la 3° și la 45°, cu textul întreg; plonjarea merge; ganterele
  refuzate, iar cu plonjarea oracolul vede peretele dintre lobi neatins; steaua (rampa: legată mergând pe inel; zigzagul: neamânată),
  canalul în L cu capetele de R 5,5, canalele cu capetele din 64 și 128 de laturi și trecerile inegale: legate, cu un singur
  avertisment. Căzute pe 25e40f604: gaura de cheie (două), canalele de R 5,43 și R 5,405. Probele pragului pe tură (R 3,0062 /
  R 3,0059, `coborarePeTura`, turele, acordul) au plecat odată cu regula.
- `test/unit/incrustatieDreapta.refuzuri.test.ts`: buzunarul incrustației, cu fiecare câmp al profilului și cu latura exterioară,
  refuzat cu mesajul buzunarului. Căzută pe codul de dinainte. Lângă un buzunar obișnuit de aceeași adâncime, lipit de el,
  buzunarul incrustației nu intră în par-impar (programul iese); proba scrisă după otrava D02, care scăpase.
- Suita unitară întreagă, verde: nimic altceva nu s-a schimbat.
- Otrăvurile: `test/otravuri/3.Bt.py` (D02 prinsă abia după proba de mai sus; C16, a completării; G06, a lui 3.Bt-4; H01–H12,
  ale lui 3.Bt-5: drumul pe bucla tăiată, sensul lui, primul punct, judecata legăturii, întoarcerea pe legături, ancora, refuzul
  și textul lui, pragul). C11–C15, C18, C20, C21 și G01–G05, G07, G08 (coborârea pe bucla scurtă, plafoanele, turele) au plecat odată
  cu regula, în 3.Bt-5; ancora F04 din `16.B-c.py`, mutată pe codul nou în 3.Bt.
- Manualul (ambele limbi): coborârea pe un inel scurt și încrucișările cu urechile.

**A doua recenzie (24.12, felia 3.Bt-3).** Recenzia de rezervă a lui 3.Bt-2 a arătat că plafonul se socotea pe o singură
trecere, deci nu mărginea programul: totalul pe adâncime e ≈ adâncimea · segmentele / (P · tan θ), oricare ar fi pasul. Cercul de
R 3,001 (bucla de 0,006 mm) trecea cu 9 111 ture pe trecere (2 · 9 112 segmente = 18 224 ≤ 20 000), iar R 3,0005 cu pasul de 1 mm
(6 074 de ture pe trecere): exact patologia constatării 9. Acum plafonul e pe toată adâncimea, deci amândouă se refuză, cu
pasul 3, 1 sau 0,5 mm. Tot din recenzie: zigzagul mai scurt decât bucla face mai multe ture decât rampa (lungimea lui, nu a
buclei), iar „1 tură” are acordul ei. Cele 1 200 de stele la întâmplare nu se refuză nici acum.

**A treia recenzie (24.12, felia 3.Bt-4).** Recenzia de rezervă a lui 3.Bt-3 a arătat că plafonul pe mutări (ture ×
segmentele buclei × treceri) nu măsura „aproape punct”: refuza bucle normale desenate din multe laturi sau doar mai adânci (canalul
în L cu capetele din 64 de laturi, cu bucla de 0,661 mm, la 12 mm; cel din 128 de laturi la 6 mm; zigzagul de 1 mm pe capetele de
R 5,8, socotit cu toate segmentele buclei), deși în 3.Bt-2 mergeau, și lăsa să treacă bucla de 0,013 mm a lui R 3,002 (9 112 ture
pe 6 mm). Măsurat după aceea, pe 400 de stele la întâmplare, pe canale, pe gantere și pe cercuri aproape punct, la 0,5°, 1°, 3°,
10° și 45°, cu rampa, zigzagul (de 20 și de 1 mm) și elicea care nu încape: nicio măsură în mutări nu desparte o buclă aproape
punct de un canal din poligoane mai adânc (R 3,0005 pe 6 mm la 3° are 72 901 de mutări pe tot programul, canalul din 128 de laturi
pe 18 mm, ~70 000). Ce le desparte e cât coboară freza la o tură: bucla aproape punct coboară sub 0,002 mm (0,00016 la R 3,0005),
iar cea mai scurtă buclă normală din corpus, canalul cu capetele din 16 laturi, coboară 0,00265 mm chiar la 0,5°. Deci:
- regula e `coborarePeTura(b, cob) >= COBORARE_PE_TURA_MINIMA` (0,002 mm), fără segmente, pas sau adâncime;
- avertismentul spune turele pe toată adâncimea, o dată (cu trecerile inegale ieșea de mai multe ori, cu alt număr);
- refuzul spune cât ar coborî freza pe tură și propune și un unghi mai mare.

Pe corpusul de mai sus, regula nouă refuză doar cercurile aproape punct (R 3,0005…3,03, la unghiurile mici) și nimic din rest.
Liniile programului nu le mai mărginește regula buclei: le mărginește plafonul programului (`PLAFON_LINII`, 2 000 000, ADR 0324),
pe tot programul, oricâte bucle ar avea; un singur cap rotund cu sute de segmente mărunte coborât la 0,5° poate scrie sute de
mii de linii, ca pe `main` înainte de 3.Bt.

**A patra recenzie (24.12, felia 3.Bt-5).** Recenzia independentă a lui 3.Bt-4 a reprodus, cap-coadă, un refuz fals: legătura
unei bucle amânate se încerca doar din punctul în care rămăsese freza, deci rezultatul depindea de acel punct. Pe o „gaură de
cheie” (un canal în L cu capetele bulb: brațele de 9,2354 mm, lungi de ~55 mm, capetele de R 5,1206), cu Ø6, pasul 2,4 și 6 mm în
treceri de 3, zigzagul de 20 mm la 0,5° lăsa freza, după un număr par de rampe, chiar în startul inelului de 3 mm (0,92; 1,91), de
unde dreapta spre bucla din cot (0,117 mm) trece prin perete: programul era refuzat, deși din 1 888 din 2 000 de puncte ale
aceluiași inel legătura e liberă, iar cu rampa la 0,5° sau cu zigzagul la 1° aceeași buclă se lega. La fel canalul în L lat de 8
mm, cu capetele rotunde: R 5,4205…5,43 la 0,5°, R 5,4025…5,4055 la 3°. Reparația e legarea mergând pe bucla tăiată (§2), cu
întoarcerea pe legături când freza a plecat deja de pe ea spre altă buclă amânată (canalul cu două capete: primul se leagă din
punctul în care a rămas freza, al doilea după întoarcere). Un program fără bucle rămase la capătul trecerii iese octet cu octet
ca în 3.Bt-4.

Odată cu ea, owner-ul a hotărât ce se face cu o buclă scurtă la care nu se ajunge legat deloc: refuzul (§2). Coborârea pe ea
(3.Bt-2…3.Bt-4) a stat pe trei praguri numerice, pe trecere, pe toată adâncimea, apoi după cât coboară freza la o tură, iar
fiecare recenzie a găsit cazuri de ambele părți: buzunare normale refuzate sau programe foarte lungi primite. Pe o buclă mai mică
decât cea mai mică elice, „rampa” e o plonjare deghizată: centrul frezei coboară aproape pe loc, în mii de ture (pe bucla de 0,003
mm a buzunarului cât freza, R 3,0005, la 3°, ~18 000 de ture pe o trecere de 3 mm; aici scria ~19 000), mai rău decât o plonjare
la vedere pentru o freză care nu taie în centru. Plonjarea rămâne a omului, aleasă la vedere.

Măsurat înaintea refuzului, pe corpusul recenziei (4 semințe × 200 de forme × 6 familii: stele, canale în L cu capetele din arce,
din 16 și din 64 de laturi, doi lobi legați printr-un canal mai îngust decât freza, cercuri din 8–208 laturi), pe benzile ei
(canalul în L cu capetele de R 5,4005…5,5; gaura de cheie cu brațele de 4,6095…4,6455), pe canalele cu capetele din arce și din 16,
64 și 128 de laturi, pe 400 de stele cu 6 treceri și pe cazurile probelor lui 3.Bt…3.Bt-4, la 0,5°, 1°, 3°, 10° și 45°, cu rampa,
zigzagul de 20 și de 1 mm și elicea care nu încape: se refuză doar găurile izolate, regiuni în care toate buclele sunt sub π mm și
din care nu pleacă nicio legătură (329 de lobi mici de după canal, 24 de cercuri de R 3,01…3,5, ganterele, cercurile R 3,0005…3,4);
nicio buclă de lângă un inel lung (capetele canalelor, vârfurile stelelor, cotul găurii de cheie) nu se refuză: toate se leagă,
și cele pe care 3.Bt-4 le refuza (761 de programe) sau cobora pe ele (10 057). Refuzurile noi (7 172 de programe, toate pe
găurile izolate de mai sus) erau în 3.Bt-4 coborâri pe buclă.

**De știut:** oracolul buzunarului judecă sensul fiecărei bucle din G-code. Pe o buclă sub rezoluția lui (0,001 mm) sensul nu se
poate citi, iar oracolul o semnalează și pe codul de dinainte; de aceea proba prin oracol folosește o buclă de 0,3 mm.

## Ce rămâne

- Proba pe mașina owner-ului, întâi în aer: un buzunar circular de R 12,6 cu Ø6 și pasul 2,4, cu rampa; gaura de cheie cu
  zigzagul la 0,5° (drumul pe inel până la Q, apoi legătura).
- Urechile pe trecerile încrucișărilor, dacă owner-ul le vrea.
- Avertismentul unei bucle legate numește inelul ultimei coborâri pe un inel lung, nu bucla de pe care s-a legat (doar textul;
  G-code-ul e corect).
- Legarea mergând pe orice buclă tăiată la adâncime: azi, doar pe bucla-ancoră (cu întoarcerea pe legăturile spre buclele
  amânate). Pe corpusul măsurat nu s-a găsit niciun buzunar care să aibă nevoie de mai mult.
- Pragul de π mm e al documentului (raza minimă a elicei). Dacă o mașină are nevoie de altă lungime minimă de coborâre, devine
  un câmp al coborârii, cu document nou.
