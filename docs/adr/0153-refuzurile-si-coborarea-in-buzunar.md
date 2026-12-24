# ADR 0153: Încrucișările cu urechi, coborârea pe o buclă scurtă și câmpurile buzunarului incrustației drepte

**Starea:** acceptat pe 24.12.2026. Felia 3.Bt, a patra din auditul din 21.12 (`docs/linii/audit-21-12.md`, constatările 8 și 9
și minora despre buzunarul incrustației cu pereți drepți), la cuvântul owner-ului: „4 și 5 (Recommended)”. **Continuă:** ADR
0028 (urechile), ADR 0069 și 0076 (buzunarul și coborârea lui), ADR 0171 (incrustația cu pereți drepți), ADR 0306 §2
(încrucișările împletite). **Documentul:** neschimbat. **Mișcă mașina:** da; probat pe oracolul buzunarului și pe oracolul
simulării; proba pe mașină, întâi în aer, e a owner-ului.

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
  între inele: drumul frezei nu iese din regiune). Avertismentul spune bucla, lungimea ei și inelul pe care s-a coborât;
- o buclă amânată la care nu se ajunge liber până la capătul trecerii (un vârf de stea, un cap rotund după colțul unui canal în
  L, un lob închis după un canal îngust) primește coborârea pe ea, ca înainte de 3.Bt, cât freza coboară pe ea **cel puțin
  `COBORARE_PE_TURA_MINIMA` = 0,002 mm la o tură** (`coborarePeTura`: lungimea rampei ori tan(unghi); rampa și elicea care nu
  încape merg pe toată bucla, zigzagul pe lungimea lui, dacă e mai scurtă decât bucla), adică cel mult 500 de ture pe milimetru
  de adâncime. Pragul nu depinde de pasul pe trecere, de adâncime sau de câte segmente are bucla (felia 3.Bt-4, mai jos).
  Avertismentul spune bucla, lungimea ei și câte ture face pe toată adâncimea („… nu se ajunge la ea: coborârea se face pe ea,
  în N ture pe toată adâncimea”), o singură dată, și cu trecerile inegale; de pe ea se încearcă din nou celelalte amânate;
- doar bucla aproape punct (buzunarul cât freza, R 3,0005, cu bucla de 0,003 mm: la 3°, freza ar coborî 0,00016 mm pe tură, adică
  ~19 000 de ture pe 3 mm) oprește programul, oricare ar fi pasul sau adâncimea, cu motivul spus (cât ar coborî freza pe tură) și
  cu ce se poate face („alege plonjarea, un unghi mai mare sau o freză mai mică”). La un unghi mare, chiar o buclă de câteva
  sutimi coboară destul de repede: R 3,002 la 45° coboară 0,0126 mm pe tură, deci trece.

**Completarea din recenzii (24.12).** Prima formă refuza orice buclă amânată la care nu se ajunge legat. Recenzia cu Opus 5.6 a
arătat un buzunar care pe `main` mergea și pe care prima formă îl refuza: un canal în L, lat de 8 mm, cu un cap rotund de R 5,5
la fiecare capăt (două bucle de 0,680 mm; de pe inelul lung se ajunge drept la una singură). Cercetarea de după a găsit și stele
refuzate: din 200 de stele la întâmplare (Ø6, pasul 2,4, rampa), două, una cu o buclă de 1,101 mm (pe `main`, 645 de mutări pe tot
programul). Cu coborârea pe ea până la plafon, din 1 200 de programe (400 de stele, cu rampa, zigzagul și elicea) niciunul nu e
refuzat. Recenzia cu Opus 5.5 observase că `taieAmanate` nu încearcă din nou buclele sărite după ce taie una; reîncercarea n-a
schimbat niciunul din cele 1 200 de programe, iar o buclă rămasă primește acum coborârea pe ea, deci n-a intrat. Ce ar fi mai
bine, și n-a intrat: freza să meargă pe inelul tăiat deja până lângă bucla amânată și s-o lege de acolo, în loc să coboare pe ea
(o felie a ei, cu oracolul întâi).

Plonjarea nu are nevoie de lungime: rămâne neschimbată. **Un program fără bucle de sub π mm care să ceară intrare iese octet cu
octet ca înainte** (suita unitară: aurul plăcilor, corpusul CAM, corpusurile oracolelor). Pragul nu atinge un inel care e doar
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
- `test/unit/incrustatieDreapta.refuzuri.test.ts`: buzunarul incrustației, cu fiecare câmp al profilului și cu latura exterioară,
  refuzat cu mesajul buzunarului. Căzută pe codul de dinainte. Lângă un buzunar obișnuit de aceeași adâncime, lipit de el,
  buzunarul incrustației nu intră în par-impar (programul iese); proba scrisă după otrava D02, care scăpase.
- Suita unitară întreagă, verde: nimic altceva nu s-a schimbat.
- Otrăvurile: `test/otravuri/3.Bt.py` (D02 prinsă abia după proba de mai sus; C11–C16, ale completării; C18, C20, C21, ale lui
  3.Bt-3, iar C12 și C13 mutate pe regula nouă; G01–G08, ale lui 3.Bt-4); ancora F04 din
  `16.B-c.py`, mutată pe codul nou.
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

**De știut:** oracolul buzunarului judecă sensul fiecărei bucle din G-code. Pe o buclă sub rezoluția lui (0,001 mm) sensul nu se
poate citi, iar oracolul o semnalează și pe codul de dinainte; de aceea proba prin oracol folosește o buclă de 0,3 mm.

## Ce rămâne

- Avertismentul unei bucle legate după o coborâre pe o buclă scurtă poate numi alt inel decât cel de pe care s-a ajuns (doar
  textul; recenzia lui 3.Bt-2).

- Proba pe mașina owner-ului, întâi în aer: un buzunar circular de R 12,6 cu Ø6 și pasul 2,4, cu rampa.
- Urechile pe trecerile încrucișărilor, dacă owner-ul le vrea.
- Legarea unei bucle amânate de pe inelul tăiat deja (freza merge pe el până lângă buclă), în locul coborârii pe ea.
- Avertismentul unei bucle legate după o coborâre pe o buclă scurtă numește inelul ultimei coborâri pe un inel lung, nu bucla pe
  care a coborât freza (doar textul; G-code-ul e corect).
- Pragul de π mm e al documentului (raza minimă a elicei). Dacă o mașină are nevoie de altă lungime minimă de coborâre, devine
  un câmp al coborârii, cu document nou.
