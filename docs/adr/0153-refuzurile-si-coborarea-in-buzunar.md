# ADR 0153: Încrucișările cu urechi, coborârea pe o buclă scurtă și câmpurile buzunarului incrustației drepte

**Starea:** acceptat pe 24.12.2026. Felia 3.Bt, a patra din auditul din 21.12 (`docs/linii/audit-21-12.md`, constatările 8 și 9
și minora despre buzunarul incrustației cu pereți drepți), la cuvântul owner-ului: „4 și 5 (Recommended)”. **Continuă:** ADR
0028 (urechile), ADR 0069 și 0076 (buzunarul și coborârea lui), ADR 0171 (incrustația cu pereți drepți), ADR 0306 §2
(încrucișările împletite). **Documentul:** neschimbat. **Mișcă mașina:** da; probat pe oracolul buzunarului și pe oracolul
simulării; proba pe mașină, întâi în aer, e a owner-ului. **Schimbat pe 24.12 (felia 3.Bt-5):** bucla scurtă la care nu se
ajunge din punctul în care a rămas freza se leagă mergând pe bucla tăiată, iar una la care nu se ajunge legat deloc se refuză
(decizia owner-ului, §2). **Schimbat pe 24.12 (felia 3.Bt-6):** o buclă amânată pe care n-o leagă nici ancora se leagă de pe
oricare buclă tăiată în trecere, cu freza ridicată și coborâtă pe drumul tăiat, deci rezultatul nu mai depinde de vârful de
pornire; refuzul spune și locul buclei (§2, a cincea recenzie). **Schimbat pe 24.12 (felia 3.Bt-7):** o buclă amânată se leagă
doar de pe buclele rădăcinii ei, de unde a rămas freza, mergând pe ancoră și de sus: un gât mai îngust decât freza, oricât de
puțin, nu e loc de legătură, deci lobul de după el se refuză din orice vârf de pornire (§2, a șasea recenzie). **Schimbat pe
24.12 (felia 3.Bt-8):** rădăcinile se aleg la R − δ (δ = 10⁻⁴ mm), deci un canal lat exact cât freza (6,000 mm cu Ø6), pe care
offsetul la R îl desparte, e din nou loc de legătură, ca pe `main` (§2, a șaptea recenzie). **Schimbat pe 26.12 (felia
3.Bt-9):** fiecare trecere a buzunarului are același drum în plan (rampa, zigzagul și elicea iau lungimea pentru cea mai mare
coborâre dintre treceri), iar deschiderea de sub umărul incrustației în trepte pornește de la d (§4, a opta recenzie). **Schimbat
pe 26.12 (felia 3.Bt-10):** un canal cât freza între două rădăcini, pe care nu-l scoate nicio freză a operației, e spus la
export, cu locul lui, iar programul rămâne același (§5: varianta (a) din „Ce rămâne”, aleasă de owner pe 26.12); oracolul
buzunarului judecă fiecare nivel al incrustației cu pereți drepți față de pereții lui (a noua recenzie). **Schimbat pe 26.12
(felia 3.Bt-11):** avertismentul canalului urmează o regulă generală, nu două rădăcini: orice canal cât una dintre frezele
operației, oricare ar fi rădăcinile de la capete (o insulă lângă perete, două insule, o fantă oarbă), și pe strategia paralelă,
cu cel mult cinci locuri pe tăietură și lățimea cerută în desen; o freză de rest sau a dopului cu alt nume nu mai desparte
desenul unei incrustații drepte (§5, a zecea recenzie); oracolul buzunarului judecă fundul nivelului de sus și la gaură, pasul și
rapidele pe pașii scurți ai frezelor de rest, restul din alt fișier și etichetele tăiate de linia postului (a unsprezecea
recenzie). **Schimbat pe 27.12 (felia 3.Bt-12):** discul unui canal se judecă și în punctele lui cele mai apropiate de pereți,
fiecare loc se judecă singur, înainte de unire, iar căutarea ia mai puține distanțe; oracolul buzunarului judecă din nou acoperirea
locașului incrustației și pe cea a nivelurilor în trepte (§5, a douăsprezecea recenzie). **Schimbat pe 27.12 (felia
3.Bt-13):** netăiatele se unesc doar pe malurile aceluiași canal, ale aceleiași freze, nu pe lanț (§5, a treisprezecea recenzie).
**Schimbat pe 02.01.2027 (felia 3.Bt-14):** malurile se recunosc după bucățile lor, nu după locuri, deci un canal pe care
distanța la rădăcini are un platou e un singur avertisment, pe axă; un șanț lat exact cât freza (o coroană de 6,000 mm cu Ø6) e
refuzat cu un motiv care spune ce e de făcut (§5, a paisprezecea recenzie). **Schimbat pe 02.01.2027 (felia 3.Bt-15):** două maluri se
unesc doar dacă drumul dintre ele stă pe culoar (nu trece printr-o fantă a peretelui sau peste un dinte), un offset de la R − ε
care cade se spune, cu cutia buzunarului, iar refuzul șanțului spune lățimea din desen doar pe buzunarul desenat (§5, a
cincisprezecea recenzie).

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
- **o buclă amânată se leagă doar de pe o buclă a rădăcinii ei** (felia 3.Bt-7): rădăcina e bucata regiunii centrului frezei de
  la R − δ (δ = `DELTA_RADACINA` = 10⁻⁴ mm, sub rotunjirea G-code-ului; felia 3.Bt-8) în care stă bucla. Freza leagă de unde a
  rămas doar bucle ale rădăcinii buclei pe care e, merge pe ancoră doar spre bucle ale rădăcinii ancorei, iar de sus caută doar
  pe buclele tăiate ale rădăcinii buclei amânate. Între două rădăcini, o legătură liberă (la cel puțin R − ε de margine) ar trece
  printr-un gât lat de w, cu 2(R − ε) ≤ w < 2(R − δ), pe un culoar de w − 2R + 2ε < 2ε = 0,01 mm: un șanț plin, cu un perete
  tăiat în opoziție, care intră în pereți cât toleranța oricărei legături (cel mult (2R − w) / 2 ≤ ε = 0,005 mm, cum o primește
  și oracolul). Un asemenea culoar l-ar găsi orice căutare doar din noroc (punctele la 0,5 mm, punctul în care a rămas freza),
  deci după vârful de pornire. **Un gât mai îngust decât freza (cu mai mult de 2δ) nu e loc de legătură între rădăcini**: bucla
  la care se ajunge doar prin el se refuză, ca orice buclă la care nu se ajunge. La fel între inele: un inel lung al altei
  rădăcini decât cea pe care e freza nu se mai leagă de unde a rămas ea (prin gât), ci primește coborârea cerută, pe el, ca orice
  inel la care nu se ajunge legat (cu plonjarea, o intrare în plus). În aceeași rădăcină, legătura liberă primește, ca orice
  legătură, culoarul de la R − ε, deci și un gât cu cel mult 2ε mai îngust decât freza, când bucățile lui sunt legate și pe alt
  drum: pe camera [20; 60] × [0; 40] cu un lob de rază 3,4, legat de cameră direct, printr-un gât de 5,991 mm, și printr-un canal
  de 6,000 mm îndoit în L în jurul unei insule (aceeași rădăcină la R − δ), inelul lobului se leagă prin gât în 8 din 150 de
  programe, cu legătura intrând în pereți 0,0045 mm, sub ε, ca pe `main` (recenzia generală a lui 3.Bt-8). Un prag mai strict
  între rădăcinile aceluiași grup nu s-a pus: e la owner, lângă întrebarea canalului („Ce rămâne”). De ce R − δ, nu R: offsetul la R desparte un canal lat exact cât freza (6,000 mm cu Ø6, și până pe la
  6,000005 mm, după vârful de pornire), deși freza încape; la R − δ, canalul e o singură bucată (pragul, măsurat pe lobul de
  după un canal de 10 mm: 5,9998 mm despărțit, 5,99985 mm legat);
- una la care nu se ajunge așa până la capătul trecerii se leagă **mergând pe bucla tăiată** (`taieMergand`, felia 3.Bt-5):
  freza se întoarce pe legăturile pe care a venit până pe bucla-ancoră (ultima buclă pe care a coborât sau la care a ajuns
  legată de pe alta, nu amânată), merge pe ea în sensul tăierii până la primul punct de unde legătura spre bucla amânată e
  liberă și o leagă de acolo. Căutarea: n = min(1 000, max(16, ⌈P / 0,5⌉)) puncte la distanțe egale pe ancora de lungime P,
  deci la P / n unul de altul: P / 16 sub 8 mm, cel mult 0,5 mm de la 8 la 500 mm, P / 1 000 peste 500 mm; apoi înjumătățirea
  până la 0,0001 mm între ultimul punct de unde legătura nu e liberă și primul de unde e. Bucla-ancoră și legăturile sunt tăiate
  deja la adâncime: drumul pe ele nu scoate material nou. Avertismentul e același;
- una pe care n-o leagă nici ancora se leagă, la capătul trecerii, **de pe oricare buclă tăiată în trecere a rădăcinii ei**
  (`taieDeSus`, `cautaLegareaDeSus`; felia 3.Bt-6, rădăcina din 3.Bt-7), de la bucla cea mai apropiată (cutiile), iar pe fiecare
  buclă n = max(16, ⌈P / 0,5⌉) puncte (`puncteDeCautare`), deci la cel mult 0,5 mm (P / 16 sub 8 mm), fără plafon, de la cel mai
  apropiat de bucla amânată: o fereastră de cel puțin 0,5 mm de unde se vede bucla are mereu un punct în ea. De la primul punct
  Q de unde legătura e liberă: freza se ridică la Z-ul de siguranță, vine în rapidă deasupra
  lui Q și coboară acolo până la adâncimea trecerii, cu avansul de plonjare (Q e pe drumul tăiat deja la −d, deci coborârea nu
  atinge lemn, iar oracolul buzunarului o judecă așa: o coborâre e „în material” doar unde găsește lemn), apoi legătura și bucla.
  De pe ea, celelalte, din punctul în care a rămas freza sau mergând pe bucla lui Q, care devine ancora. Avertismentul spune
  inelul lui Q: „bucla de la X mm de contur are Y mm, mai puțin de 3.142 mm: se taie după, la adâncime, legată de pe inelul de
  la Z mm, tăiat deja (freza se ridică și coboară pe drumul lui)”;
- o buclă amânată la care nu se ajunge legat de pe nicio buclă tăiată a rădăcinii ei (o gaură izolată abia mai mare decât
  freza, lobul mic de după un canal mai îngust decât freza, oricât de puțin) **oprește programul**, oricare ar fi pasul,
  adâncimea, unghiul sau vârful de pornire al conturului, cu motivul spus: „bucla de la X mm de contur, lângă (x; y), are Y mm,
  mai puțin de 3.142 mm (cât cea mai mică elice): pe ea, coborârea ar fi o plonjare, iar freza nu ajunge la ea de pe niciun inel
  tăiat; alege plonjarea sau o freză mai mică”. Locul e mijlocul cutiei buclei, în coordonatele foii (ca riglele), oricare ar fi
  originea XY0, cu coordonatele despărțite de „;” (în română, virgula zecimală le-ar amesteca: „(13,087; 43,001)”); dintre mai
  multe bucle rămase, cea mai din stânga, cu o toleranță de 10⁻⁶ mm pe x (doi lobi aliniați pe hârtie diferă după offset cu
  ~5·10⁻¹⁶), apoi cea mai de jos. E decizia owner-ului din 24.12 (la întrebarea ce facem cu o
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
scurte se leagă toate din punctul în care a rămas freza (amprentele din `buzunar.legare.test.ts`); din 3.Bt-6, la fel unul ale cărui
bucle scurte se leagă din punctul în care a rămas freza sau mergând pe ancoră (cele 24 000 de programe primite ale corpusului de
mai jos, octet cu octet ca în 3.Bt-5). Pragul nu atinge un inel care e doar
mic (un cerc R 10,8 lasă inelul de 0,6 mm, adică 3,77 mm, peste prag: coborârea rămâne pe el).

**3. Buzunarul incrustației drepte trece prin aceeași verificare ca orice buzunar.** În `buzunareSiInsule`, verificarea câmpurilor
profilului (latura interioară, fără urechi, rampă, intrări, degajări sau despărțire) vine înaintea lui `aparte(t)`. Mesajul e cel
al oricărui buzunar.

**4. Trecerile au același drum în plan (felia 3.Bt-9).** Rampa și elicea iau lungimea, iar zigzagul numărul rampelor, pentru cea
mai mare coborâre dintre treceri, max(d_k − d_{k−1}), cu d_0 adâncimea de pornire, nu pentru coborârea trecerii lor
(`lungimePe` în `intrareRampa`, `intrareZigzag`, `intrareElice`). Pe o trecere care coboară mai puțin, panta iese mai mică decât
unghiul. Așa, fiecare trecere are, mutare cu mutare, același drum în plan, iar doar Z-ul diferă: punctul în care rămâne freza
după coborâre e același, deci și legăturile, ancora și legarea de sus. De aici invarianta pe orice trecere, și pe trecerile
inegale: o mutare a trecerii k trece pe unde a trecut aceeași mutare a trecerii k − 1, care a lăsat acolo cel mult −d_{k−1} (o
legătură, o buclă, ori tura plină de după rampă, care acoperă și drumul rampei, pe buclă), deci nu scoate mai mult decât
d_k − d_{k−1}, nici printr-un culoar pe care nu-l acoperă niciun inel (canalul cât freza, legat la R − δ, §2). Pe prima trecere,
totul stă deasupra lui −d_1, iar materialul începe la adâncimea de pornire. Cu treceri egale (`adancimiTreceri`, singurele pe
care le dă aplicația), lungimea e cea de dinainte, până la un ulp: când adâncimea nu se împarte exact la numărul trecerilor
(7 / 3, 7 / 2,5, 9,7 / 1,3, 12,7 / 4,2), diferențele d_k − d_{k−1} diferă între ele cu un ulp, iar maximul ia cea mai mare, deci
coborârea poate fi cu un ulp mai lungă decât cea a trecerii ei. Măsurat în recenziile lui 3.Bt-9: pe 6 688 de traiectorii, 911
diferă de cele de dinainte cu ~10⁻¹⁵ mm în dublă precizie, niciuna la 3 zecimale; pe 250 de programe exportate, 2 diferă în
ultima cifră a lui I / J (patrulaterul, vârful 2, rampa la 0,5°, cu 7 / 3 și 9,7 / 1,3). Lungimea nu s-a luat dintr-o singură
formulă: drumul în plan e același pe toate trecerile oricum (aceeași `lungimePe`), iar diferența stă sub rotunjirea G-code-ului
(o cifră a treia schimbată doar când valoarea cade chiar la jumătatea unei miimi).

Deschiderea de sub umărul incrustației cu pereți drepți în trepte (ADR 0175 §3) pornește de la d (`adancimeStart`, implicit 0):
deschiderea stă în nivelul de sus, cu umărul împrejur, iar nivelul de sus a scos tot până la d, deci prima ei trecere coboară cu
avansul de plonjare până la d, apoi cu coborârea cerută, cu aceeași coborâre ca celelalte (trecerile ei sunt d + (D − d)·k / n).
Înainte, rampa primei treceri pornea de la față: de două ori mai lungă, jumătate prin aer, și altfel decât a doua. O adâncime de
pornire în afara [0, d_1) se refuză.

De ce amândouă: pornirea de la d, singură, face egale trecerile deschiderii, deci, în aplicație, singurele treceri inegale; dar
`traseuBuzunar` primește orice treceri, iar cu unele inegale (de pildă [2, 6, 9]) rampa ar fi din nou altfel pe fiecare trecere.
Lungimea din cea mai mare coborâre, singură, ține invarianta pentru orice treceri, dar pe deschidere ar lungi rampa primei
treceri la 6 mm de coborâre, de la față. Cealaltă variantă propusă, legăturile dintre rădăcini hotărâte o dată și refolosite pe
fiecare trecere, cerea ca freza să ajungă pe fiecare trecere în același punct: exact ce face drumul în plan comun, fără o listă
de legături ținută între treceri, și pentru orice legătură, nu doar pentru cele dintre rădăcini.

**5. Canalul cât freza, spus la export (felia 3.Bt-10; regula generală din 3.Bt-11).** Un canal lat cât freza (6,000 mm cu Ø6)
sau mai îngust cu mai puțin de 2ε (5,9905 mm, da; 5,990 mm, nu) lipsește din regiunea centrului frezei de la R (rădăcinile):
niciun inel nu trece prin el, iar dacă
nicio legătură nu-l străbate, rămâne netăiat. Owner-ul a ales pe 26.12 varianta (a) din „Ce rămâne” („Da”, la „Pun
avertismentul cu locul canalului?”): programul rămâne același, iar exportul spune unde e canalul, printre avertismentele
buzunarului (fereastra exportului, Rezultatul): „canalul de lângă (x, y) e cât freza (Ø6) sau mai îngust: nu se taie;
lărgește-l în desen la cel puțin 6.001 mm sau alege o freză mai mică” (lățimea: 2R + 0,001 mm; „lărgește-l cu 0,001 mm” ar fi
fost fals pentru un canal de 5,995 mm). Locul, „(x, y)”, ca la celelalte avertismente ale lucrării (curba, degajarea; două
spun „X a, Y b”, iar refuzul buclei scurte „(x; y)”), cu punctul zecimal: avertismentele lucrării sunt încă doar în română, cu
punct, iar felia care le traduce le atinge pe toate (din 3.Bt-11; în 3.Bt-10, „(x; y)”).

Regula (`src/cam/canale.ts`, din 3.Bt-11): regiunea de la R − ε (ε, toleranța oricărei legături) cuprinde canalul, ca un culoar
a cărui margine e departe de rădăcini, oricâte ar fi și oricare ar fi la capetele lui; în rest, marginea de la R − ε stă la ε de
ele. Deci eșantioanele marginii de la R − ε (din 0,1 în 0,1 mm) depărtate cu mai mult de 0,05 mm de toate rădăcinile se adună
pe bucăți ale marginii, iar o bucată mai lungă de 0,3 mm e un canal. Un colț mai ascuțit de ~11° lasă și el vârful marginii
departe de rădăcini, dar pe o bucată scurtă, 2(ε / tan(θ/2) − 0,05): peste 0,3 mm abia sub 2,9°, iar un vârf așa de ascuțit e
chiar un canal care se îngustează sub freză. Locul: punctul bucății cel mai depărtat de rădăcini (mijlocul canalului; la fanta
oarbă, capătul ei), găsit pe eșantioane, apoi prin secțiunea de aur între vecini. Distanțele la rădăcini, dintr-un singur index
al tuturor segmentelor lor (pe 3.Bt-10, fiecare eșantion parcurgea toate segmentele tuturor rădăcinilor: pe grila de 12 × 12
insule, 25 s); din 3.Bt-12, doar câteva: distanța e 1-Lipschitz pe drumul marginii, deci după un eșantion departe cu d, următorii
k sunt departe cât d − k·h > 0,05 (fără să-i socotim), iar cel mai depărtat se caută doar unde marginea de sus a distanței
(vecinii știuți, plus drumul până la ei) ajunge la cea mai mare știută; același eșantion ca înainte, cu aceeași distanță. Regiunea
de la R e chiar prima regiune a inelelor, ținută (`offsetRegiuneTinut`), nu socotită a doua oară.

Se caută la raza fiecărei freze a operației, a buzunarului și a celor de rest (un canal lat exact cât freza de rest nu-l scoate
nimic), și se spune doar dacă frezele nu scot discul din jurul locului până la 0,05 mm de perete: o legătură pe axa canalului îl
scoate (stă la cel mult ε de axă), discurile de pe inelele de la capete nu (rămân colțuri pe pereți, √((l/2)² + R²) − R pe un
canal lung de l, deci chiar și pe unul scurt), o freză de rest mai mică, da. Strategia paralelă, la fel: se judecă mișcările ei.
Discul se judecă pe centrul lui, pe 24 de puncte ale marginii, pe 12 la jumătatea razei și, din 3.Bt-12, pe margine, chiar
punctul cel mai apropiat de fiecare perete din jur (conturul și insulele, dintr-un index): acolo rămâne fâșia, oricum ar fi rotit
canalul. Fiecare loc se judecă singur (pe un canal între două camere, câte unul pe fiecare mal), iar abia locurile netăiate ale
aceleiași freze ale căror bucăți (eșantioanele marginii de la R − ε depărtate de rădăcini) se apropie sub pragul malurilor,
min(2·`DEPARTE`, 2(R − ε)) (0,1 mm de la Ø0,11 în sus, adică R − ε ≥ 0,05), iar drumul drept dintre ele stă pe culoar, sunt un
singur avertisment: malurile aceluiași canal. Locul lui e primul loc al grupei, mutat la jumătatea drumului spre cel mai apropiat
punct al celuilalt mal, deci pe axa canalului. Un eșantion stă la peste `DEPARTE` de rădăcini, deci
segmentul dintre două eșantioane la sub 2·`DEPARTE` nu atinge nicio rădăcină (nu le desparte o lărgire tăiată). Pragul singur nu
ține un perete: peste un perete întreg eșantioanele stau la cel puțin 2(R − ε), dar printr-o fantă a lui (0,03–0,055 mm într-un
perete de 0,001, cu Ø0,1) sau peste gâtul lăsat de un dinte care închide culoarul, fără perete (0,01001 × 0,001 pe un platou, cu
Ø6), pot sta la sub prag. De aceea, din 3.Bt-15, două eșantioane se unesc doar dacă tot drumul drept dintre ele stă la cel puțin
R − ε − 10⁻⁶ de pereți (distanța exactă a segmentului la pereții din jur): drumul dintre malurile aceluiași canal trece peste
culoar, cel printr-o fantă sau peste un dinte, nu. Doar mijlocul nu ajunge: cu dintele mutat în lungul gâtului, mijlocul a două
eșantioane de pe laturile lui poate sta la 0,04 mm de el, deci la peste R − ε. Malurile stau la 2ε, iar eșantioanele lor, la
pasul h ≤ 0,1, la cel mult √((2ε)² + (h/2)²) ≈ 0,051 mm, sub prag de la R ≈ 0,031. Pe bucăți, nu pe locuri: pe un canal pe care
distanța la rădăcini are un platou (o insulă subțire paralelă cu peretele, la 6,000 mm de el), locul cel mai depărtat cade
oriunde pe fiecare mal, deci locurile celor două maluri pot sta la capete diferite ale canalului. Din 3.Bt-14; pe 3.Bt-13, locurile
la cel mult 2·`DEPARTE` (pe platou, două avertismente, câte unul pe mal); pe 3.Bt-12 se uneau la raza frezei, pe lanț, deci un
lanț de canale scurte ieșea un singur avertisment, pe o lărgire tăiată, iar pe 3.Bt-11, toate locurile la cel mult 1 mm, înainte
de judecată, cu discul judecat doar în media lor. Malurile se unesc doar pe aceeași freză: marginile de la R − ε a două freze
stau la cel puțin |R1 − R2| una de alta (distanța la pereți e 1-Lipschitz), iar o freză de rest cere doar o rază mai mică
(`rest.ts`), deci cu Ø6 și restul Ø5,995, un canal de 5,992 mm pe care nu-l scoate niciuna are două avertismente în același
loc, câte unul pe freză, fiecare cu lățimea lui. Un canal frânt are câte un avertisment pe fiecare braț: la fiecare cot,
regiunea de la R are o bucată mică (centrul frezei încape în colțul dinăuntru), deci brațele sunt canale despărțite. O grupă cu o
singură bucată care ține ambele maluri (jumătatea unui culoar închis de un dinte, cu un capăt rotunjit) n-are alt mal în altă
bucată: din 3.Bt-15, locul e la jumătatea drumului spre malul opus, primul punct în care normala prin loc, spre regiune, taie din
nou marginea de la R − ε (până acolo, normala stă în regiune, deci pe culoar), dacă e la sub pragul malurilor și pe o margine
paralelă (cel mult 20°); la capătul unei fante oarbe, normala merge în lungul fantei și nu găsește nimic aproape, deci locul
rămâne (pe 3.Bt-14, pe mal, la ε de axă).

Dacă offsetul de la R − ε cade (Cavalier, pe un canal de 6,000005 sau 6,0002 mm cu Ø6 și un dinte de 0,005 × 0,001 pe perete:
și la R − ε − 0,001, și până la 2,9 mm), canalele frezei nu se pot căuta. Din 3.Bt-15, avertismentul spune asta, cu cutia
buzunarului și lățimea sub care un canal poate rămâne netăiat: „nu s-au putut căuta canalele cât freza (Ø6) ale buzunarului dintre
(20.000, 20.000) și (100.000, 50.000): un canal lat cât freza sau mai îngust (sub 6.001 mm în desen) poate rămâne netăiat, fără alt
semn; lărgește-l în desen sau alege o freză mai mică” (pe 3.Bt-14 se tăcea, deși oracolul vede canalul netăiat). Un astfel de
avertisment stă înaintea locurilor și nu intră în cele cinci.

Pe o tăietură se spun cel mult cinci locuri, apoi câte mai sunt („încă 154 de canale cât freza sau mai înguste nu se taie…”: pe o
grilă de insule la 6,000 mm, sute de canale aproape la fel). Pe nivelurile incrustației în trepte care nu urmează desenul
(deschiderea spre interior, desenul micșorat cu s; nivelul de sus spre exterior, desenul lărgit cu s), avertismentul numește
nivelul și spune lățimea cerută în desen: 2R + 0,001 + 2s la deschidere (12,001 mm cu Ø6 și s = 3). Avertismentul îl dă lucrarea
buzunarului (`job.ts`), nu `traseuBuzunar`: fundul plat al V-carve-ului, perna și teșirea folosesc și ele `traseuBuzunar`, dar
acolo un canal îngust îl ia freza în V. La 6,0005 mm, canalul e în rădăcină și se taie (inelul trece prin el), deci fără
avertisment.

Un șanț lat exact cât freza dă la R o regiune de grosime zero, pe care offsetul o refuză („se atinge singur”, sau „un contur
deschis”, și la a doua încercare): închis (o coroană de 6,000 mm în jurul unei insule rotunde, cu Ø6) sau deschis, când regiunea
de la R îl atinge la un capăt (un canal de 6,000 mm sub două insule subțiri cap la cap, cu un gol de 0,05 mm între ele, prin care
regiunea de deasupra lor atinge linia de la R). Din 3.Bt-14, când regiunea iese la R + 0,001 mm (sau freza nu mai încape acolo),
refuzul spune șanțul (`refuzLaRaza`, pe inele și pe liniile paralele), doar pentru regiunea de la R: la un inel mai departe,
R + 0,001 ar ieși și el, iar refuzul ar vorbi de un șanț unde nu e (cu golul de 0,01, inelele cad la 5,4 mm). Pe buzunarul desenat
(`job.ts`, pe freza buzunarului; pe frezele de rest, fără cifră), refuzul spune lățimea din desen: „un șanț al buzunarului e lat exact cât freza (Ø6): nu se poate tăia; lărgește-l în
desen la cel puțin 6.001 mm sau alege o freză mai mică” (pe nivelurile incrustației în trepte, cu nivelul și lățimea lui, ca
avertismentul canalelor; acolo, însă, deschiderea mai îngustă decât freza e refuzată înainte). Pe fundul plat al V-carve-ului, al
teșirii și al pernei (regiunea e desenul decalat), din 3.Bt-15 sfatul e fără cifră: „un șanț lat exact cât freza (Ø6) nu se
poate tăia: lărgește-l în desen sau alege o freză mai mică” (pe 3.Bt-14, „al buzunarului … cel puțin 6.001 mm” și acolo, fals: pe
o coroană desenată de 10,004 mm, cu V90 Ø20 și fundul Ø6, pragul adevărat e pe la 10,0045). Refuzul nu spune locul șanțului
(„Ce rămâne”). Tăierea lui e altă decizie („Ce rămâne”).

## Probele

Starea de după 3.Bt-9. Probele pragurilor de ture și de mutări din 3.Bt-2…3.Bt-4 au plecat odată cu regula (3.Bt-5).

- `test/unit/incrucisari.test.ts`: refuzul cu urechile, lângă celelalte refuzuri; profilul pe linie, prin foaie, cu urechi, are
  mișcări la palierul urechilor fără încrucișări, iar cu încrucișări e refuzat. Căzute pe codul de dinainte.
- `test/unit/export.incrucisari.test.ts`: `motivIncrucisariRand` dă `urechi`; fără încrucișări, nimic; `motivLucrare` refuză.
- `test/e2e/export.incrucisari.spec.ts`: cu urechile bifate, grupul arată greșeala și Exportă e oprit; fără ele, pornit.
- `test/unit/buzunar.inelMic.test.ts`: cercurile R 12,601 și R 12,6001 cu rampa și zigzagul (sub 1 000 de mișcări, coborârea pe
  inelul de 2,401, bucla scurtă tăiată la −3 și −6, avertismentul întreg); R 3,0005 refuzat cu rampa, zigzagul și elicea, cu
  textul întreg și locul, iar cu plonjarea merge; găurile abia mai mari decât freza (R 3,0005…3,4, cu pasul 3, 1 și 0,5 mm, la 3
  și 6 mm, la 3° și 45°) refuzate; R 10,8 neschimbat; elicea care nu încape lângă amânare (cele două avertismente, fiecare pe
  inelul lui); elicea care încape coboară în centru, fără amânare; R 12,9 prin oracolul buzunarului și prin oracolul simulării;
  „ganterele” (un lob de 6,002 mm, un canal de 2 mm, un lob de 40 × 40) refuzate, cu locul lobului, iar cu plonjarea oracolul
  vede peretele dintre lobi neatins; steaua cu bucla de 1,101 mm (rampa și zigzagul) și canalul în L cu capetele rotunde (rampa,
  zigzagul, elicea de rază 3), legate, prin oracolul buzunarului; canalele cu capetele din 64 și 128 de laturi și cel cu
  capetele de R 5,8 cu zigzagul de 1 mm pe 18 mm, legate; trecerile inegale 12, 15, 18, cu un singur avertisment.
- `test/unit/buzunar.legare.test.ts`: gaura de cheie cu zigzagul de 20 mm la 0,5°, legată de pe inelul de 3 mm, fără coborâre pe
  bucla din cot, prin oracol; pe traseu, freza merge înainte pe inel după tura plină, iar Q e primul punct, din 0,01 în 0,01
  mm, de unde legătura e liberă; canalul în L cu capetele de R 5,43 (0,5°) și R 5,405 (3°), amândouă buclele legate, prin
  oracol, iar pe traseu întoarcerea e chiar legătura de dus, invers, urmată de drumul înainte pe inel și de legătura spre al
  doilea cap; din 3.Bt-6, mai multe legări mergând într-o trecere: „T”-ul cu trei capete (R 5,5 și R 5,43, foaia 170 × 120,
  zigzagul de 20 mm la 0,5°, din vârful 1 și din vârful 7) și „U”-ul cu capetele de R 5,43 (rampa la 0,5°), prin oracol, iar pe
  traseu: nicio ridicare în trecere, 2·capete − 1 legături, fiecare întoarcere egală cu legătura de dus, invers, drumul dintre
  ele pe inel, înainte, până la Q, iar Q primul punct liber; canalul cu capetele bulb (w 5,65, R 8,06, din corpusul lui 3.Bt-5),
  unde primul cap se leagă de pe inelul de la 5,4 mm, iar al doilea mergând pe inelul de la 3 mm, la care freza a ajuns legată:
  fiecare legătură a trecerii, liberă, prin oracol (proba scrisă după otrava I03, care scăpase); amprentele G-code-ului de pe
  25e40f604 pentru gaura de cheie cu
  rampa la 0,5° și cu zigzagul la 1° și pentru cercurile R 10,8, R 12,601 și R 12,9: octet cu octet.
- `test/unit/buzunar.legareTrecere.test.ts` (3.Bt-6), pe cazurile recenziei lui 3.Bt-5 (`ajutor-buzunar-legare.ts`): (a) canalul
  în L cu capetele de R 5,5 și R 5,43 și o cameră de 28 × 30 legată printr-un gât de 2 mm (două rădăcini); (b) patrulaterul cu
  două insule; (c) doi L legați printr-un șanț de 2 mm și canalul în L unit cu dreptunghiuri, cu o insulă de R 4. Pe toate
  rotirile vârfurilor, cu rampa, zigzagul de 20 și de 1 mm și elicea care nu încape, la 0,5°, 3° și 10°: niciun refuz. Pe
  traseu, (a) din vârful 5 cu rampa la 3°: coborârea în Q cu avansul de plonjare, de la Z-ul de siguranță, după rapida deasupra
  lui Q; Q pe o buclă lungă tăiată înainte în trecere; legătura liberă; apoi bucla scurtă; avertismentul cu inelul lui Q.
  „T”-ul cu camera, din vârful 5: o singură ridicare pe trecere, apoi întoarcerea prin Q și drumul pe inelul lui Q la al
  doilea cap, prin oracol. Lobul izolat, refuzat la fel pe toate cele 12 rotiri, cu locul „lângă (13.087; 43.001)”; doi lobi
  izolați: refuzul numește pe cel din stânga, pe toate rotirile. `capatBucata` dă, bit cu bit, capătul lui `bucataBuclei` (peste
  1 000 de puncte, și pe arce și lângă vârfuri). Din 3.Bt-7: matricea are și invarianta legării de sus (`coborariInMaterial`:
  coborârea în Q ajunge la adâncimea unei treceri, cu avansul de plonjare, pe o buclă tăiată deja la acea adâncime, în aceeași
  trecere), pe trecerile [3, 6] și [3, 6, 8], în urcare și în opoziție; lobii de după gâturile de 5,991, 5,995 și 5,999 mm
  (camera de 40,37 × 38,9, trei rădăcini), refuzați la fel pe toate rotirile și cu toate coborârile, cu lobul cel mai din stânga;
  camera cu bucla capului ei legată mergând pe inel și lobul după gât (două rădăcini), refuzat la fel; lobul din stânga după gât:
  cu plonjarea, nicio mutare la adâncime prin gât, cu rampa și zigzagul, refuzul; doi lobi aliniați pe hârtie: refuzul numește
  lobul de jos, (3.087; 3.001); din 3.Bt-8, canalul lat de 6,000, 6,000001 și 6,000005 mm spre lobul din stânga: o singură
  rădăcină la R − δ (`grupeRadacini`), iar lobul legat prin canal pe fiecare trecere, pe toate cele 1 440 de programe (3 poziții ×
  8 rotiri × 5 coborâri × 2 seturi de treceri × 2 sensuri; toate refuzate pe 3.Bt-7), cu invarianta coborârii în Q; aceeași gaură
  de cheie prin oracol (zigzagul la 3°, 4 rotiri × 3 lățimi): nicio problemă; martorul de 5,9997 mm, despărțit; cutiile
  candidaților legării de sus, ținute (a doua căutare nu citește niciun vârf al lor); „T”-ul cu camera din vârful 5, cu rampa și cu elicea la 0,5°, în opoziție: al doilea cap legat
  direct de la capătul primului, legat de sus; `puncteDeCautare`: n = max(16, ⌈P / 0,5⌉), fără plafon (600 × 50: 2 600 de
  puncte), bit cu bit pe `capatBucata`; fanta: o buclă de 0,1 mm văzută de pe o buclă tăiată de 1 300 mm doar printr-o fereastră
  de 0,742 mm, găsită doar cu punctele la 0,5 mm (nu din 2 în 2, nu cu plafonul de 1 000, nu la 1 mm). Lângă ea, de ce `k = 0`
  după o legare de sus și `taiate.push(x)` rămân fără probă (practic echivalente; mai jos).
- `test/unit/buzunar.numaratori.test.ts` (3.Bt-7): numără vârfurile citite (un `Proxy` pe vârfurile buclelor scurte, la strategia paralelă pe ale insulelor),
  deci nu depinde de mașină: camerele în lanț, fiecare cu o buclă scurtă, de la 10 la 20 de camere, citirile cresc de mai puțin
  de 2,5 ori (pe 3.Bt-6, de 4,48 ori: 151 208 → 676 772; acum 1 434 → 2 918); strategia paralelă, pe 4 × 4 și 8 × 8 insule,
  marginea se face o dată (citirile pe insulă, cel mult 50 și egale; pe 3.Bt-6, 8 764 și 16 084).
- `test/unit/buzunar.legareTrecere.oracol.{1…4}.test.ts`: 69 de programe ale cazurilor de mai sus (rotirile și cele 12 coborâri,
  pe rând), exportate și judecate de oracolul buzunarului: nicio problemă.
- Pe eddf164b1 (3.Bt-5): din cele 69 de programe ale oracolului, 51 sunt refuzate; cele trei refuzuri cu locul din
  `buzunar.inelMic.test.ts` cad; `buzunar.legareTrecere.test.ts` nu se încarcă (`capatBucata` și `bucatiRadacini` nu existau),
  iar matricea lui, pusă pe codul de atunci, refuză (a) R 5,5 și R 5,43 din vârfurile 5–10 cu toate coborârile, (c) pe toate
  rotirile și (b) cu mai multe coborâri; „T”-ul și „U”-ul din `buzunar.legare.test.ts` trec și acolo (păzesc legările mergând,
  neschimbate).
- Pe 2e7d2033c (3.Bt-6): `buzunar.numaratori.test.ts` cade amândouă (citirile cresc de 4,48 ori de la 10 la 20 de camere;
  8 764 și 16 084 de citiri pe insulă); cele trei texte cu locul din `buzunar.inelMic.test.ts` cad („,” între coordonate);
  `buzunar.legareTrecere.test.ts` nu se încarcă (`puncteDeCautare`, `cautaLegareaDeSus`, `marginea` nu existau), iar cazurile
  lui, puse pe codul de atunci: lobii de după gâtul de 5,995 mm se leagă pe 19 din 48 de programe și se refuză pe celelalte cu doi
  lobi diferiți; lobul din stânga, cu plonjarea, trece prin gât pe 24 din 96 de programe pentru fiecare w; doi lobi aliniați:
  refuzul numește lobul de sus.
- `test/unit/buzunar.treceri.test.ts` (3.Bt-9): trecerile inegale ([6, 9], [5, 6], [2, 6, 9], [3, 6, 8] și [6, 9] de la 3), pe
  dreptunghi și pe lobul de rază 4 de după canalul de 6 mm (2 poziții × 3 vârfuri), cu plonjarea, rampa la 3° și 10°,
  zigzagurile (10° pe 1 mm, 3° pe 20 mm) și elicea, în urcare și în opoziție (420 de programe): fiecare trecere are, mutare cu
  mutare, același drum în plan ca prima, iar panta nu trece de unghi; adâncimea de pornire: coborârea verticală până la ea, cu
  avansul de plonjare, înaintea rampei, zigzagului și elicei, plonjarea direct la prima trecere, iar în afara [0, d_1), refuzul.
  Căzută pe codul de dinainte (trecerea a doua se abate de la prima la prima mutare; adâncimea de pornire ignorată).
- `test/unit/incrustatieDreapta.treapta.pas.test.ts` (3.Bt-9): gaura de cheie a recenziei lui 3.Bt-8, în trepte, exportată, cu
  rampa la 3° și cu zigzagul la 10° pe 1 mm, din vârfurile 0, 3 și 30, în urcare și în opoziție: oracolul buzunarului nu găsește
  nicio mutare peste pas și nicio rapidă prin material; canalul se taie pe ambele treceri ale deschiderii sau pe niciuna; prima
  coborâre a deschiderii e până la umăr (`G1 Z-3.000 F300.0`); martorii oracolului (o mutare a deschiderii coborâtă la −15, o
  rapidă la −12), semnalați. Pe 3.Bt-8, cu oracolul nou: „taie 6 mm de material dintr-o dată, peste pasul de 3 mm” (linia 1160) și prima coborâre
  până la față.
- `test/unit/buzunar.canale.test.ts` (3.Bt-10), pe programul exportat și pe oracolul buzunarului: canalul de 6,000 mm dintre două
  camere, cu plonjarea, rampa și zigzagul, din două vârfuri: un singur avertisment, cu textul întreg și locul (55.000, 35.000),
  iar oracolul vede lemnul netăiat; canalul scurt (6 × 4 mm), tot cu avertisment; pe hârtie, la 5,995, 6,000 și 6,000005 mm, pe
  canale lungi de 6,5 și 14 mm, locul e pe axă, la mijloc (la 0,0005 mm); lobul de R 3,15 după canalul de 6,000 mm, cu plonjarea,
  din fiecare vârf: avertismentul exact când oracolul vede canalul netăiat (măcar o dată), iar cu rampa și zigzagul lobul se leagă
  prin canal, fără avertisment; fără avertisment la 6,0005, 6,001 și 7 mm, cu freza de rest Ø3 și pe dreptunghi și pe
  patrulaterul cu insule. Căzută pe 07564d5 (patru teste din cinci; al cincilea, doar cu „fără”). Din 3.Bt-11, textul cu
  „(x, y)” și „în desen”.
- `test/unit/buzunar.canale.general.test.ts` (3.Bt-11): insula la 6,000 mm de perete, două insule la 6,000 mm, insula cu 6,000
  sus și 7 jos (o singură rădăcină la capete), cu plonjarea și rampa: un avertisment, locul pe hârtie la 0,0005 mm, oracolul vede
  canalul netăiat; fanta oarbă de 6,000 × 15 mm, cu locul în fantă, la capătul ei; canalul de 3,000 mm cu restul Ø3, cu Ø3 și
  3,001 mm în text, iar la 3,0001 mm nimic; strategia paralelă (0° și 90°), cu avertisment; grila de 12 × 12 insule: cinci
  locuri și „încă 154 de canale”, sub 2 000 000 de distanțe socotite (pe 3.Bt-10, ~10⁸); deschiderea incrustației în trepte cu un
  canal de 12 mm în desen: „în deschiderea de sub umăr (desenul micșorat cu 3 mm)… 12.001 mm”, iar la 12,0005 nimic; săgeata cu
  vârful de 5°, fără avertisment; discul judecat direct (`discTaiat`): o linie a cărei cutie, lărgită cu raza, nu-i cuprinde
  centrul și un arc cu capetele departe îl scot și ele. Căzute pe 6990031, toate șase (fără săgeată, scrisă după otrava P01, și
  fără discul judecat direct, scris după otrăvurile P05 și P06, care scăpaseră). După a unsprezecea recenzie (otrăvurile ei
  scăpate, X02–X05 și X08): inelul în jurul unei insule cu golul de 6,000 mm pe două părți (cu rampa, două avertismente; cu
  plonjarea, unul: o legătură scoate canalul de jos); canalul scurt (6,000 × 1,5 mm), drept și oblic la 30°, cu avertismentul,
  iar cu restul Ø3 nimic; canalul dintre două insule scos de restul Ø3, fără avertisment; coroana de 6,000 mm din jurul unei
  insule rotunde, netăiată cu avertismentul, iar scoasă de restul Ø3 pe arce, fără.
- `test/unit/incrustatieDreapta.oracol.buzunar.test.ts`, din 3.Bt-11: litera cu gol pe două operații cu aceleași valori (alt
  rang, alt nume sau regim al frezei, cheile coborârii în altă ordine, alt nume sau regim al frezei de rest, alt nume al frezei
  dopului), în trepte și fără: aceleași mișcări ca o singură operație, iar oracolul nu găsește nimic; un profil pe același
  element, fără „etichetă necunoscută”; secțiunea necunoscută e acum o etichetă a incrustației fără nivel (restul cu T7, care nu
  e al operației; deschiderea pe un locaș fără treaptă). Pe 6990031: rangul și profilul cad în oracol, numele restului în
  lucrare („lucrarea le taie altfel”). După a unsprezecea recenzie: la gaură, în trepte, umărul coborât cu 0,4 mm („fund” pe
  nivelul de sus); cu fiecare sculă în fișierul ei, programul adevărat fără „etichetă necunoscută”, iar restul din fișierul al
  patrulea, dus 0,1 mm în umăr, prins pe deschidere; cu id-uri de 30 + 20 și 50 + 10 caractere (etichetele tăiate în mijlocul
  descrierii), programul adevărat curat, iar coborârea la −15 după fiecare etichetă prinsă; restul cu T12 tăiat după „T1”, curat;
  eticheta tăiată înainte de descriere, nu tace; fiecare nivel tăiat de freza incrustației („nu taie nimic” pe locaș, pe nivelul
  de sus și în deschidere); o mutare lungă care iese din locaș doar la mijloc, lângă colțul intrând al unui L; la gaură, restul
  deschiderii cu T2 coborât cu 6 mm pe pașii de 0,02. Toate căzute pe oracolul de dinainte (fundul, fișierele, etichetele,
  plasa deschiderii, marja), afară de ieșirea de la mijloc, scrisă după otrava X07, care scăpase.
- `test/unit/buzunar.oracol.rest.test.ts` (3.Bt-11): buzunarul de 60 × 40 cu Ø6 și restul Ø3: programul adevărat curat; o
  mutare a primei treceri a restului coborâtă la −9 („trecere”; căzută cu marja de σ/2); 25 de pași ai restului din colț
  înlocuiți cu o rapidă („rapida”).
- `test/unit/buzunar.canale.general.test.ts`, din 3.Bt-12: canalul de 6,000 × 1,8 mm rotit cu 7,5°, 22,5°, 37,5° și cu trei
  unghiuri din sămânță, cu plonjarea și rampa: un avertisment, la mijloc (0,002 mm), iar oracolul vede lemnul; două canale cât
  freza, lungi de 0,8 mm, despărțite de o lărgire de 0,1 mm (Ø1, Ø3 și Ø0,4, cu pasul lateral 0,4·D și celula oracolului D / 20):
  un avertisment, în mijlocul primului (pe al doilea îl scoate legătura dintre lărgire și cameră), iar oracolul vede lemnul;
  `discTaiat` cu linia la 3, 3,005, 3,01 și 3,03 mm de un punct al discului, și cu punctele date în plus. Căzute pe 695c757
  (unghiurile, lanțul, punctele în plus). Pentru otrăvurile pragurilor căutării: canalul de 0,8 mm cu Ø1, cu avertismentul la
  mijloc (fâșia de 0,14 mm de pe perete), și două insule de 6 × 6 la 6,000 mm de perete și una de alta, cu trei avertismente la
  8,5 mm unul de altul (pragul unirii, H05), verzi și pe 695c757; discul de rază 1 sub crucea a două tăieri (|x| ≤ 0,6 sau
  |y| ≤ 0,6): nescos, fiindcă marginea lui de la 45° rămâne (discul judecat și între axe, X03). Din 3.Bt-13: lanțurile de canale
  netăiate (șase de 6,000 × 1,5 cu lărgiri de 6,004 × 0,5; cinci și două de 6,000 × 2 cu lărgiri de 6,5 × 0,5; trei de 0,4 × 0,65
  cu Ø0,4), câte un avertisment pe canal, în mijlocul lui (cel mult cinci locuri și „încă un canal”), iar oracolul vede lemn;
  căzute pe 1c079f6. Din 3.Bt-14, probele malurilor stau în `buzunar.canale.maluri.test.ts`, iar ajutoarele în `ajutor-canale.ts`.
- `test/unit/buzunar.canale.maluri.test.ts` (3.Bt-14): lanțurile de mai sus, plus trei canale de 1 × 0,47 cu lărgiri de 1,1 ×
  0,03 (Ø1) și trei de 1,2 × 0,55 cu lărgiri de 1,204 × 0,03 (Ø1,2), câte un avertisment pe canal, iar în fiecare canal rămâne
  lemn, citit din G-code (nicio tăiere a adâncimii finale nu trece la cel mult raza de un punct de lângă peretele lui; martorul,
  camera, tăiată); canalul pe platou (insula de 40 × 1 la 6,000 mm de perete, 80 × 40; insula de 160 × 4, 200 × 40): un avertisment,
  pe axă, iar oracolul vede lemnul (căzut pe a8c664a: două, câte unul pe mal); șase canale pe platou: cinci locuri și „încă un
  canal” (căzut pe a8c664a: „încă 7 canale”); două canale de 0,1 cu Ø0,1 despărțite de un perete de 0,001: două avertismente, pe
  axele lor; canalul de 5,992 cu Ø6 și restul Ø5,995: două avertismente în același loc, câte unul pe freză.
  Din 3.Bt-15: canalul A (5 × 0,091 cu Ø0,1) sub un perete de 0,001 cu o fantă de 0,03, 0,045 sau 0,055 spre fanta oarbă B: două
  avertismente, pe axa lui A și în B, cu lemn în amândouă (căzut pe 6e23173: unul, în B); canalul pe platou strâns de un dinte de
  0,01001 × 0,001 (la 100 și la 100,037) sau 0,01002 × 0,002 (la 99,913), fără perete: două avertismente, pe axa fiecărei jumătăți,
  cu lemn în amândouă (căzut pe 6e23173: unul); canalele de 6,000005 și 6,0002 cu Ø6 și un dinte de 0,005 × 0,001 pe perete:
  avertismentul căutării căzute, cu cutia buzunarului (căzut pe 6e23173: nimic).
- `test/unit/buzunar.canale.cautare.test.ts` (3.Bt-15): offsetul de la R − ε înlocuit cu unul care cade: un „necăutat”, cu cutia
  conturului, și textul lui (și pe un nivel mutat); un necăutat nu intră în cele cinci locuri și nici în „încă N”; cel mai apropiat
  punct al unei bucăți închise ține și segmentul de la ultimul eșantion la primul; malul opus (`malOpus`): primul punct pe normala
  spre regiune, doar paralel și sub prag (culoarul drept, din ambele maluri; capătul lui și un capăt oblic, nimic; un U; un mal din
  două bucăți, fără prelungirea celei de-a doua; culoarul pe arc; capătul rotunjit, fără restul cercului lui).
- `test/unit/buzunar.sant.test.ts` (3.Bt-14): coroanele R20 / R14 cu Ø6 și R20 / R17 cu Ø3, pe inele și pe liniile paralele: refuzul
  spune șanțul lat exact cât freza și ce e de făcut, nu „se atinge singur” (căzut pe a8c664a). Din 3.Bt-15: lățimea spusă
  (6,001, 3,001); canalul de 6,000 sub două insule cap la cap cu golul de 0,05, pe inele și pe liniile la 0° și 37° (regiunea iese
  la R + 0,001); cu golul de 0,01, inelele se refuză la 5,4 mm fără „șanț”; cu canalele de 6,000 și 7,000 (la R + 0,5 se atinge din
  nou), refuzul spune șanțul; pe liniile paralele, coroana R20 / R14,5 rămâne „nu încape”; fundul plat al unui V-carve pe o coroană
  desenată de 10,004 mm (V90 Ø20, fundul Ø6): refuzul fără „al buzunarului” și fără cifră (căzut pe 6e23173); sfatul după desen,
  direct pe `refuzLaRaza` (nivelul mutat cu −3: 12,001 și numele lui; cel puțin 0,001; fără desen, fără cifră).
- `test/unit/geom.offset.garzi.test.ts`, din 3.Bt-13: două pătrate la 2 mm, decalate cu 1 spre exterior, lipite pe latura x = 11;
  două cercuri de rază 4 la 10 mm, decalate cu 1, tangente în (5, 0); două pătrate la 2,000000999 mm (sub toleranța atingerii; din
  3.Bt-14, lângă ea: la 2,0000005, o marjă de 3·10⁻⁷ trecea proba; din 3.Bt-15, la 2,0000009, una de 4,6·10⁻⁷): „se ating”;
  martorii la 2,01 și 10,01 mm, nimic. Pentru marja cutiilor (A05, A06, B11), care cere cel puțin 5·10⁻⁷.
- `test/unit/incrustatieDreapta.oracol.buzunar.test.ts`, din 3.Bt-12: șase tăieri ale ultimei treceri a locașului fără treaptă
  lăsate la −6 (în loc de −9); în trepte, la fel pe nivelul de sus spre interior (lăsate la față) și pe deschiderea spre
  exterior, apoi pe deschiderea spre interior (desenul micșorat cu s) și pe locașul prin foaie (la −15, în loc de −18): „acoperire”
  sau „pas-lateral” pe nivelul lor; eticheta deschiderii înlocuită cu una de 70 de caractere tăiată înainte de descriere: mutările
  „în afara oricărei tăieturi”, nu ale nivelului de sus; granița, pe programul adevărat: cu id-ul de 65 de caractere, curat, de
  la 66, doar „în afara oricărei tăieturi”. Căzute pe oracolul lui 695c757. Pentru otrăvurile fundului: la gaură, locașul fără
  treaptă merge la −18 și e curat, iar fără gaură o trecere la −9,5 e „fund”, verde și pe 695c757.
- `test/unit/incrustatieDreapta.oracol.buzunar.test.ts` (3.Bt-10): programele adevărate ale incrustației în trepte (spre interior
  și spre exterior, cu și fără freza de rest), fără nicio problemă; martorii: deschiderea dusă 0,1 mm în umăr, nivelul de sus
  ieșit 0,1 mm, restul deschiderii cu T2 dus 0,1 mm în umăr („perete”); coborârea la −15 pe deschidere, cu id-uri scurte, cu id-uri
  lungi și cu insula întâia („trecere” și „fund”); o secțiune necunoscută („eticheta”). Toate căzute pe 07564d5. În
  `incrustatieDreapta.treapta.pas.test.ts`, gaura de cheie în trepte nu mai are nicio problemă de niciun fel (nu doar pas și
  rapide); din 3.Bt-12, cu acoperirea deschiderii judecată din nou, lemnul din canalul ei (cât freza) apare exact când nicio
  legătură nu-l străbate, iar atunci exportul spune canalul (rampa în opoziție și zigzagul: 8 din 12 programe).
- `test/unit/buzunar.treceri.test.ts`, din 3.Bt-10: cu adâncimea de pornire 3 și trecerile [6, 9], drumul coborârii primei treceri
  (rampa și elicea, la 3° și 10°) e (6 − 3) / tan θ, la 10⁻⁶ mm; căzută cu otrava L16.
- `test/unit/incrustatieDreapta.refuzuri.test.ts`: buzunarul incrustației, cu fiecare câmp al profilului și cu latura exterioară,
  refuzat cu mesajul buzunarului. Căzută pe codul de dinainte. Lângă un buzunar obișnuit de aceeași adâncime, lipit de el,
  buzunarul incrustației nu intră în par-impar (programul iese); proba scrisă după otrava D02, care scăpase.
- Suita unitară, verde.
- Otrăvurile: `test/otravuri/3.Bt.py`: T01–T04 (urechile), C01–C10 și C16 (pragul, amânarea, legătura liberă, refuzul), D01–D02
  (incrustația), G06, H01–H12 (3.Bt-5: drumul pe ancoră, sensul, primul punct, judecata legăturii, întoarcerea, ancora,
  textul refuzului, pragul), I01–I05 (3.Bt-6, mai multe legări mergând într-o trecere: întoarcerea prin Q, ancora în Q,
  `inapoi` golit după o legătură de pe alt inel, prinsă abia după proba canalului cu capetele bulb, o singură legare,
  înjumătățirea pe bucla găsită) și J01–J12 (3.Bt-6: legarea de
  sus, coborârea în Q și avansul ei, ridicarea, inelul de coborâre între buclele tăiate, ancora după legarea de sus, drumul
  mergând după ea, `capatBucata`, indexul marginii, locul din refuz, bucățile la R − ε, inelul din avertisment) și K01–K13
  (3.Bt-7: rădăcina la legarea de unde e freza, la mersul pe ancoră, de sus și la legătura directă dintre inele, rădăcina
  frezei după o intrare și după o legare de sus, toleranța departajării, „;” din loc, punctele fără plafon și toate punctele,
  marginea strategiei paralele o singură dată, buclele tăiate ale trecerii, adâncimea coborârii în Q) și K14–K17 (3.Bt-8:
  rădăcinile la R, rădăcinile neunite, δ prea mare, cutiile candidaților socotite din nou) și L01–L15 (3.Bt-9: lungimea rampei,
  a zigzagului și a elicei din coborârea trecerii lor, cea mai mică coborâre în loc de cea mai mare, prima trecere de la față,
  verificarea adâncimii de pornire, pornirea de la d nedată deschiderii, oracolul fără mutările deschiderii, eticheta fără
  diacritice, pragul pasului dublat pe deschidere) și L16, M01–M10, N01–N12 (3.Bt-10: lungimea coborârii de la față pe prima
  trecere; avertismentul canalului: depărtarea de rădăcini, înjumătățirea, adunarea punctelor, discul judecat pe un singur punct
  sau doar în loc, locul și sfatul din text, rădăcinile, frezele de rest și avertismentul nepuse în export; oracolul
  incrustației: nivelul de sus și deschiderea judecate față de desen, discul fără ρ, ieșirea fără scăderea lui ρ, restul cu raza
  frezei operației sau mereu al nivelului de sus, deschiderea nerecunoscută, doar conturul din afară, secțiunea necunoscută sărită,
  fundul nejudecat, distanța fără semn, eticheta veche) și P01–P10, Q01–Q06, R01–R02 (3.Bt-11: bucata minimă, secțiunea de aur
  întoarsă, segmentul vecinului mereu „aproape”, indexul cu o singură rădăcină, cutia arcului fără rază, discul căutat doar în
  centru, lățimea în desen cu semnul greșit, nivelul deschiderii nespus, plafonul și „de”; cheia desenului veche, cu numele
  frezei, neordonată sau cu numele restului, orice secțiune a incrustației, restul nu al incrustației; cheia regiunii în lucrare
  cu numele frezelor de rest și ale dopului) și S01–S11, X02–X08 (3.Bt-11, a doua parte: fundul nivelului de sus sărit la gaură,
  umărul tăiat mai jos la gaură, marja de σ/2, restul legat de nivelul din același fișier, descrierile tăiate nerecunoscute,
  linia postului greșită, „buzunar, restu” nerecunoscut, numărul tăiat luat drept al frezei, plasa doar pe nivelul de sus,
  „incr” și „deschiderea de” nerecunoscute; ale recenzentului: arcele care nu scot nimic, discul pe axe, fâșia de perete de
  0,2 mm, insulele uitate la perete, plasa scoasă, pereții judecați din 5 în 5 mm, pragul depărtării de 0,6 mm). Din 3.Bt-12, M03,
  M08 și X05 sunt mutate pe codul nou (M03: pragul unirii netăiatelor, în locul lui `ACELASI`). Din 3.Bt-11, L13,
  Q04 și Q05 sunt mutate și ele pe codul nou. Din 3.Bt-11, L11, M02, M04, M06, M07, M08 și M10 sunt mutate pe codul nou (M08:
  rădăcinile nu mai vin din `job.ts`; acum, canalele căutate doar la raza frezei buzunarului). Din 3.Bt-10, L11, L12, L14 și L15 sunt mutate pe codul nou. Din 3.Bt-7, C07, H08,
  H09, I01–I03, J05, J06 și J10 sunt mutate pe codul nou, iar J11 (ramura altor rădăcini) a plecat cu codul ei. Ancora F04 din
  `16.B-c.py`, mutată pe codul nou în 3.Bt.
- `test/otravuri/3.Bt-12.py`: E01–E09 (otrăvurile recenziei lui 3.Bt-11 care scăpau: toleranța discului, pragul depărtării,
  bucata minimă, pasul eșantioanelor, fundul locașului în oracol) și H01–H16 (punctele discului spre pereți, locurile judecate
  înainte de unire și pragul unirii, marginea Lipschitz, ramificarea și mărginirea, segmentele secțiunii de aur, eșantioanele
  știute, regiunea ținută fără distanță în cheie, verificarea ieșirii offsetului pe cutii și adâncimea de includere, acoperirea
  incrustației în oracol, deschiderea micșorată cu s, adâncimea la gaură, eticheta tăiată fără descriere).
- `test/otravuri/3.Bt-13.py`: A01–A06 (pragul malurilor, unirea de pe 3.Bt-12, malurile neunite, locul pe un mal, marja cutiilor
  la verificarea ieșirii offsetului); A01–A04 mutate pe regula din 3.Bt-14.
- `test/otravuri/3.Bt-14.py`: B01–B11 (pragul malurilor fără limita 2(R − ε), fără ε, la 0,6 mm; unirea și între freze; bucata
  doar locul; cel mai apropiat punct al celuilalt mal; refuzul șanțului, pe inele și pe linii; marja cutiilor de 3·10⁻⁷).
- `test/otravuri/3.Bt-15.py`: C01–C… (drumul pe culoar la unirea malurilor; malul opus; bucata închisă; căutarea căzută;
  sfatul refuzului după desen; a doua încercare și garda regiunii de la R; marja cutiilor sub 5·10⁻⁷).
- Manualul (ambele limbi): coborârea pe un inel scurt și încrucișările cu urechile; din 3.Bt-10, canalul cât freza; din
  3.Bt-11, canalul între o insulă și perete, între insule, fanta oarbă, freza de rest, plafonul și lățimea în desen.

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

**A cincea recenzie (24.12, felia 3.Bt-6).** Recenzia lui 3.Bt-5 a arătat că `taieMergand` căuta doar pe ultima ancoră a
trecerii, deci o buclă amânată la care se ajunge de pe un inel tăiat mai devreme în trecere era refuzată, iar rezultatul depindea
din nou de vârful de pornire al conturului: (a) un canal în L unit cu o cameră de 28 × 30 printr-un gât de 2 mm (două rădăcini;
din vârfurile 5–10, ancora ajunge în cameră, de unde nu se vede niciun cap); (b) ultima buclă tăiată e în jurul unei insule
(patrulaterul cu două insule); (c) doi L legați printr-un șanț de 2 mm și canalul în L unit cu dreptunghiuri. Reparația: la
capătul trecerii, o buclă pe care n-o leagă nici ancora se leagă de pe oricare buclă tăiată în trecere (§2), cu freza ridicată și
coborâtă pe drumul tăiat: un drum la adâncime până acolo, doar pe bucle și legături tăiate, ar cere căutarea lui prin toate
legăturile trecerii, iar ridicarea e scurtă și nu atinge lemn. Refuzul rămâne doar pentru o buclă la care nu se ajunge de pe
nicio buclă tăiată, iar textul lui spune locul. Cazurile (a), (b), (c) sunt primite pe toate rotirile, cu toate coborârile, prin
oracol.

Corpusul lui 3.Bt-5 (aceleași familii, benzi și cazuri), refăcut față de eddf164b1: din 31 280 de programe, cele 24 000 primite
ies octet cu octet ca în 3.Bt-5 (23 177 cu bucle legate, 823 fără), iar cele 7 280 refuzate rămân refuzate (lobii mici de după
canal, cercurile aproape punct, ganterele: găurile izolate), cu textul nou; niciun buzunar cu o buclă de lângă un inel lung nu e
refuzat; niciunul n-a avut nevoie de legarea de sus. Timpul lui `traseuBuzunar` pe tot corpusul: 33,9 s, față de 52,8 s în
3.Bt-5.

Timpul (mărunțișul 3 al recenziei): pe un pieptene cu N dinți terminați cu capete bulb de R 5,5 (N + 2 bucle scurte), Ø6, pasul
2,4, 6 mm în 2 treceri, rampa la 3°, doar `traseuBuzunar`, pe containerul de lucru (4 nuclee, cu alte sesiuni pornite):

| N | 3.Bt-4 | 3.Bt-5 | 3.Bt-6 |
|---|---|---|---|
| 10 | 38 ms | 382 ms | 130 ms |
| 25 | 84 ms | 1 241 ms | 223 ms |
| 50 | 313 ms | 5 757 ms | 525 ms |
| 100 | 1 917 ms | 23 016 ms | 1 709 ms |
| 200 | 15 249 ms | 122 708 ms | 6 239 ms |

În 3.Bt-4 programul avea mii de ture pe capete (176 292 de mutări la N = 200, față de 11 248). În 3.Bt-5, timpul venea din
legătura judecată cu indexul conturului făcut din nou la fiecare chemare și din bucata de pe ancoră construită la fiecare punct
al căutării. Acum marginea (conturul și insulele, cu cutiile și indexul segmentelor) se face o dată pe traseu, iar punctul de pe
ancoră e `capatBucata` (sumele lungimilor și căutarea binară, bit cu bit capătul lui `bucataBuclei`), cu bucata construită o
singură dată, în Q. Ce crește încă ~N²: la fiecare legare, căutarea judecă fiecare buclă rămasă în fiecare punct până la Q.

**A șasea recenzie (24.12, felia 3.Bt-7).** Recenzia de rezervă a lui 3.Bt-6 (patru lentile, fiecare cu un sceptic opus) n-a
găsit niciun program care să taie greșit, dar a găsit:

- **Legarea de pe altă rădăcină din aceeași bucată de la R − ε** (ramura din `taieDeSus`, cu `bucatiRadacini`): ea există doar
  printr-un gât lat de w, cu 2(R − ε) ≤ w < 2R, pe un culoar de cel mult 0,01 mm, găsit de punctele la 0,5 mm doar din noroc.
  Pe o cameră de 40,37 × 38,9 cu doi lobi de R 3,15 după canale de 10 × 5,995 mm (Ø6, pasul 2,4, 3 + 3 mm), pe 3.Bt-6, din cele
  48 de programe (12 rotiri × 4 coborâri), 19 legau lobii (prin gât, cu oracolul semnalând „sens”), 14 îl refuzau pe cel de
  sus, 15 pe cel din dreapta. Ramura a plecat, cu `bucatiRadacini` și `sePotVedea`: o buclă amânată se leagă doar de pe buclele
  rădăcinii ei (§2), iar lobul se refuză din orice vârf, cu lobul cel mai din stânga. Același lucru și pe legătura directă
  dintre inele: un lob mai mic din stânga, după un asemenea gât, cu plonjarea, se lega prin gât pe 24 din 96 de programe pentru
  fiecare w (5,991, 5,995, 5,999), pe 3.Bt-6 și pe `main` dinainte de 3.Bt (00dfee48b); acum freza coboară în el. Cât de grav era
  (precizat de recenzia lui 3.Bt-7, cu Opus): legătura prin gât intra în pereți cel mult (2R − w) / 2 ≤ 5 µm, adică toleranța
  `EPS_LEGATURA` pe care o are orice legătură, primită și de oracol; nu tăia în lemnul păstrat. Defectul era de calitate: gâtul
  tăiat ca un șanț plin, cu un perete în opoziție (oracolul, „sens”), și rezultatul după vârful de pornire.
- **Timpul.** (a) După o legare de sus, căutarea mergând pe bucla lui Q judeca, în fiecare punct, toate buclele amânate rămase,
  și pe cele din alte rădăcini (nevăzute de acolo). (b) Strategia paralelă chema `legaturaInBuzunar` pentru fiecare capăt
  candidat, iar ea făcea de fiecare dată marginea (segmentele și indexul conturului și ale tuturor insulelor). Acum `taieMergand`
  și `taieAmanate` judecă doar buclele rădăcinii ancorei, respectiv a frezei, iar `paralel.ts` face marginea o dată
  (`marginea`, `legaturaLibera`). G-code-ul iese octet cu octet ca în 3.Bt-6 (amprentele de mai jos). Pe containerul de lucru,
  cu o altă rulare pornită (doar raportul contează), `programDinDocument` pe camerele în L legate prin gâturi de 2 mm (fiecare cu
  o buclă scurtă în cap, rampa la 3°) și `traseuParalel` pe un pătrat de 300 mm cu G × G insule:

  | Camere | `main` (00dfee48b) | 3.Bt-6 | 3.Bt-7 |
  |---|---|---|---|
  | 20 | 194 ms | 571 ms | 137 ms |
  | 40 | 448 ms | 2 209 ms | 283 ms |
  | 80 | 793 ms | 11 771 ms | 551 ms |

  | Insule | 3.Bt-5 | 3.Bt-6 | 3.Bt-7 |
  |---|---|---|---|
  | 10 × 10 cercuri | 714 ms | 4 142 ms | 322 ms |
  | 20 × 20 cercuri | 5 849 ms | 24 249 ms | 794 ms |
  | 10 × 10 poligoane din 64 | 2 774 ms | 18 023 ms | 783 ms |
  | 20 × 20 poligoane din 64 | 21 638 ms | 243 140 ms | 6 455 ms |

  Pe `main`, camerele aveau coborârea pe bucla scurtă (alt program); în 3.Bt-6 și 3.Bt-7, aceeași amprentă (8f828dbfcddf,
  05530c5b3e13, 3028a38573c3). Pe insule, aceeași amprentă în toate trei. Probele numără, nu cronometrează
  (`buzunar.numaratori.test.ts`).
- **Departajarea refuzului** compara x-urile exact: doi lobi aliniați pe hârtie (camera [16; 56] × [−17; 43], lobii de 6,002 la
  x 0, y 0 și y 20, canalele de 2 mm) diferă după offset cu ~5·10⁻¹⁶, iar 3.Bt-6 numea lobul de sus, (3.087, 23.001). Acum
  toleranța de 10⁻⁶ mm: lobul de jos, (3.087; 3.001), pe toate rotirile.
- **Textul locului:** în română, virgula zecimală amesteca „(153,784, 131,655)”. Acum „(153.784; 131.655)”, în română
  „(153,784; 131,655)” (doar textul nou; mesajele vechi cu același tipar au rămas).
- **Grila spusă exact** (§2): pe ancoră n = min(1 000, max(16, ⌈P / 0,5⌉)), deci P / n e o margine de sus, nu „max(0,5 mm,
  P / 1 000)”; de sus, `puncteDeCautare`, fără plafon. „O prinde căutarea” e pentru o fereastră de cel puțin 0,5 mm.
- **Probele care lipseau** (mutații care scăpau pe setul b): plafonul de 1 000 de puncte și punctele la 1 mm (proba
  `puncteDeCautare` și fanta: otrăvurile K06, K07); buclele tăiate ținute de la o trecere la alta (invarianta din matrice, K12).
  Fără `k = 0` după o legare de sus și fără `taiate.push(x)` în `taieDeSus` (X2, X5) rămân fără probă: sunt practic echivalente.
  Legarea de sus vine la capătul trecerii, când inelul de la R al rădăcinii buclei amânate e tăiat; de pe orice punct p al ei,
  drumul spre cel mai apropiat punct b al peretelui are d(x) = |x − b|, deci punctul lui de la R e pe un inel de la R al
  aceleiași rădăcini, iar segmentul stă la cel puțin R de pereți: bucla se vede de pe acel inel, iar x sau o reîncercare n-au ce
  aduce. Garanția e pentru un punct, nu pentru o fereastră de 0,5 mm; măsurat, cu fiecare dintre ele, pe corpusul lui 3.Bt-5 și pe
  matricea de cazuri (mai jos): G-code-ul și refuzurile, identice, octet cu octet. Argumentul stă lângă probă.

Corpusul lui 3.Bt-5 (aceleași familii, benzi și cazuri), față de 3.Bt-6 (2e7d2033c): din 31 280 de programe, cele 24 000
primite ies octet cu octet ca în 3.Bt-6 (23 177 cu bucle legate, 823 fără), iar cele 7 280 refuzate rămân refuzate, cu același
text (doar „;”). Niciun program nu trece din „legat” în „refuzat”: corpusul n-are gâturi pe banda ε. Timpul lui `traseuBuzunar`
pe tot corpusul: 32,4 s, față de 40,5 s în 3.Bt-6 (cu alte rulări pornite). Matricea cazurilor probelor (cazurile lui 3.Bt-6, „T”-ul
cu camera, lobii de 5,995 și de 5,985 mm; fiecare rotire, cele 12 coborâri și plonjarea, trecerile [3, 6], [3, 6, 8] și
[2, 4, 6, 8], urcarea și opoziția: 7 878 de programe): diferă doar lobii de 5,995 mm, 689 de programe, din care 389 legate pe
3.Bt-6 sunt acum refuzate, iar 300 refuzate pe lobul din dreapta numesc acum lobul cel mai din stânga. Matricea lui 3.Bt-6
prin oracolul buzunarului (cazurile (a), (b), (c), fiecare rotire × cele 12 coborâri, 732 de programe exportate): nicio
problemă.

**A șaptea recenzie (24.12, felia 3.Bt-8).** Recenzia lui 3.Bt-7 pe siguranța mașinii (Opus) n-a găsit nicio mișcare nesigură,
dar a găsit o regresie: rădăcinile luate exact la R. Offsetul la R desparte în două rădăcini un canal lat exact cât freza (6,000
mm cu Ø6) și chiar unul de 6,000001 sau 6,000005 mm (pragul la R e între 6,000001 și 6,00001 mm, după vârful de pornire), deși
freza încape. Pe gaura de cheie (camera [20; 60] × [0; 40], un canal de 6,000 × 10 mm, un lob de R 3,15), pe `main` cele 240 de
programe cu rampa, zigzagul sau elicea legau lobul prin canal (221 curate la oracol, 19 cu „sens”), iar pe 3.Bt-7 toate erau
refuzate, cu „freza nu ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică”: text fals, iar cu plonjarea
canalul rămânea netăiat în toate cele 48 de programe (pe `main`, în 36). Reparația: rădăcinile se aleg la R − δ, cu δ = 10⁻⁴ mm
(`DELTA_RADACINA`, `grupeRadacini`; §2). Măsurat:

- pragul, pe lobul de după un canal de 10 mm (3 poziții × 8 rotiri): 5,9998 mm (adică 2(R − δ)) despărțit pe toate, 5,99985 mm
  unit pe toate; la R, chiar și 6,000005 mm despărțit;
- la 6,000, 6,000001 și 6,000005 mm, traseele ies identic cu 3.Bt-6 (720 de programe pe fiecare lățime: lobul din stânga pe 3
  poziții și cei doi lobi, cu plonjarea, rampa, zigzagurile și elicea, pe [3, 6] și [3, 6, 8], în urcare și în opoziție), iar prin
  oracol, pe gaura de cheie de 6,000, 6,000001 și 6,000005 mm (288 de programe pe fiecare), exact ca pe `main`: la 6,000 mm, din
  cele 240 de programe fără plonjare, 221 curate și 19 cu „sens” (canalul tăiat ca un șanț plin, cu un perete în opoziție), iar cu
  plonjarea 12 curate și 36 cu „acoperire” (canalul netăiat);
- cât intră legătura prin canal în perete, la 6,000 mm: 0,005 mm, adică ε, toleranța oricărei legături (judecată la R − ε), ca pe
  `main` și pe 3.Bt-6; o legătură pe axa canalului (cu plonjarea), 0. δ alege doar rădăcinile, nu cât se apropie o legătură de
  perete;
- între 5,9998 și 5,99995 mm, canalul e o rădăcină, dar culoarul legăturii (w − 2(R − ε) ≈ 0,0099 mm) se găsește tot din noroc:
  pe cei doi lobi, la 5,99985 mm 2 din 240 de programe se refuză, la 5,9999 mm 16 din 240 (aceleași ca pe 3.Bt-6), iar de la
  5,99995 mm niciunul; lobul din stânga se leagă pe toate. E o bandă de 0,00015 mm, sub rotunjirea G-code-ului;
- corpusul lui 3.Bt-5 (31 280 de programe), matricea cazurilor (7 878) și G-code-ul exportat al corpusului CAM și al cazurilor
  probelor (818 programe) ies identic cu 3.Bt-7: niciun gât de acolo nu e în banda [2(R − δ), 2R). Timpul pe corpus: 27,2 s față de 25,0 s în 3.Bt-7 (offsetul la R − δ, o dată pe traseu, doar cu cel
  puțin două rădăcini; cu alte rulări pornite).

Tot din recenzii: §2 spune acum „între rădăcini” (în aceeași rădăcină, legătura liberă primește culoarul de la R − ε, ca orice
legătură); cutiile candidaților legării de sus se țin din nou (`cutiaBuclei`, cum le ținea 3.Bt-6); manualul spune că un inel lung
de după un gât mai îngust decât freza primește coborârea lui.

**A opta recenzie (26.12, felia 3.Bt-9).** Recenzia lui 3.Bt-8 (Opus) a reprodus prin exportul adevărat o tăiere mai adâncă
decât pasul, o regresie față de 3.Bt-7 (pe `main` la fel, pe o bandă mai largă). Incrustația cu pereți drepți, în trepte, spre
exterior, pe o gaură de cheie (camera 40 × 40, canalul de 6,000 × 8 mm, lobul rotund de rază 4), Ø6, D = 9, d = 3, pasul 3,
rampa la 3°: deschiderea de sub umăr primea trecerile [6, 9], cu prima pornită de la față (`traseuBuzunar` lua dp = 0 pe prima
trecere), deci rampa ei avea 6 / tan 3°, iar a doua 3 / tan 3°. Freza rămânea în locuri diferite, iar legătura prin canal (pe care
nu-l acoperă niciun inel; culoarul ei, de ~0,01 mm, între rădăcinile unite la R − δ, se găsește din noroc) se făcea doar pe a doua
trecere: canalul, lăsat de umăr la −3, se tăia de la −3 la −9 dintr-odată, 6 mm, cu freza îngropată pe toată lățimea
(`G1 X52.893 Y60.200` de la (97,0; 60,2; −9), linia 1160). Benzile: pe 3.Bt-8, lățimile 5,99985…6,00001 mm; pe `main`,
5,9998…6,00001; pe 3.Bt-7, niciuna (canalul nu se lega deloc). Direct pe `traseuBuzunar`, cu trecerile [6, 9], [5, 6], [2, 6, 9] și
zigzagul la 10° pe 1 mm, canalul se tăia pe o trecere și nu pe cea dinainte în 12 programe. Golul din oracole: oracolul
buzunarului vedea deschiderea ca altă tăietură (eticheta ei n-are „buzunar”) și nu-i judeca mutările, iar oracolul treptelor
măsoară doar potrivirea, deci nimic nu judeca acolo „niciodată mai adânc decât pasul”.

Reparația e §4. Oracolul buzunarului judecă acum pasul și rapidele și pe mutările deschiderii de sub umăr (eticheta „…,
deschiderea de sub umăr, …”), cu pasul operației bucății cu aceeași etichetă; pereții și acoperirea ei nu (alt contur decât
desenul). Măsurat:

- pe 3.Bt-8, cu oracolul nou, gaura de cheie cu rampa la 3° în urcare: „taie 6 mm de material dintr-o dată, peste pasul de 3
  mm”, pe toate vârfurile de pornire încercate; acum nicio problemă de pas sau de rapidă, cu rampa și cu zigzagul, în urcare și în
  opoziție;
- scriptul recenziei, pe exportul adevărat: pe 3.Bt-8 (cu `main` adus), la 6,000 mm cu canalul la y 20,2, 142 de programe din 284
  cu rampa la 3° peste pas (toate cele în urcare); acum, pe lățimile 5,99985, 6 și 6,00001 mm, cu canalul la y 15, 20, 20,2 și 25,
  oglindit și nu, cu lobul rotund și cu cel pătrat, din 8 vârfuri, cu plonjarea, rampa la 3° și 10°, zigzagurile și elicea, în
  urcare și în opoziție (4 608 programe): niciunul peste pas, iar canalul se taie pe ambele treceri ale deschiderii sau pe
  niciuna;
- scriptul trecerilor inegale, direct pe `traseuBuzunar` (lobul de rază 4 după canalul de 6 mm, 3 poziții × 8 vârfuri, 6
  coborâri, 5 seturi de treceri, 2 sensuri): niciun canal tăiat pe o trecere fără cea dinainte (pe 3.Bt-8, 12);
- corpusul lui 3.Bt-5 (31 280 de programe) și G-code-ul exportat al corpusului CAM și al cazurilor probelor (818 programe),
  față de 3.Bt-8 cu `main` adus: identice, octet cu octet, afară de cele 38 de programe ale trecerilor inegale [12, 15, 18] (rampa,
  zigzagurile și elicea la 0,5° și 1°), unde coborârea are acum lungimea pentru 12 mm pe fiecare trecere (aceleași stări,
  legate); aurul plăcilor și corpusurile oracolelor din suita unitară, neschimbate.

Tot din recenzia generală a lui 3.Bt-8: §2 spunea că recenzenții n-au construit niciun caz în care contează culoarul de la R − ε
în aceeași rădăcină, iar manualul, că un inel lung de după un canal mai îngust decât freza primește coborârea lui. Cazul care le
contrazice e camera cu lobul de rază 3,4 legat și printr-un gât de 5,991 mm, și printr-un canal de 6,000 mm în L (§2); frazele
sunt îndreptate. Pragul mai strict între rădăcinile aceluiași grup nu s-a schimbat: e la owner, lângă întrebarea canalului.

**A noua recenzie (26.12, felia 3.Bt-10).** Cele două recenzii ale lui 3.Bt-9 (generală și Opus) n-au găsit nimic important în
program, ci goluri în oracol și în texte:

- **Oracolul putea sări deschiderea de sub umăr.** Postul taie comentariul la 68 de caractere, deci cu o etichetă a conturului de
  ~14 caractere „umăr” se pierdea (martorul de −15 dădea 5 probleme de pas cu id-uri scurte, 0 cu id-uri lungi); cu o insulă ca
  primul contur al desenului, eticheta era a insulei, pe care oracolul n-o lega de bucată. Reparația: eticheta deschiderii începe
  cu „deschiderea de sub umăr” (`job.ts`: „…: deschiderea de sub umăr, incrustație cu pereți drepți, de la d la D mm”), iar
  oracolul leagă o secțiune a incrustației de orice contur al desenului ei; o secțiune a incrustației pe care n-o cunoaște e o
  problemă („eticheta”), nu se sare.
- **Oracolul nu judeca pereții nivelurilor** (Opus; gaura e mai veche decât 3.Bt-9): bucățile lui erau contururile desenului, deci
  la incrustația în trepte el judeca de fapt doar pasul și rapidele, iar nimic nu prindea o tăiere în umăr; restul cu o freză mai
  mică al deschiderii era pus pe bucata desenului, deci judecat față de alți pereți decât umărul. Acum fiecare tăietură a
  incrustației (locașul; nivelul de sus; deschiderea; restul fiecăreia, cu freza lui) se judecă față de pereții nivelului ei:
  închiderea cu ρ a figurii nivelului, prin X ⊆ (A ⊕ ρ) ⊖ ρ ⟺ X ⊕ ρ ⊆ A ⊕ ρ (discul frezei, lărgit cu ρ, stă în figura lărgită
  cu ρ), pe puncte ale drumului și ale discului; plus fundul fiecărui nivel. Pe programele adevărate (dreptunghiul și L-ul, spre
  interior și spre exterior, cu și fără freza de rest; gaura de cheie a lui 3.Bt-9), nicio problemă. Martorii: o mutare a
  deschiderii dusă 0,1 mm în umăr, una a nivelului de sus ieșită 0,1 mm din el și restul deschiderii cu T2 dus 0,1 mm în umăr,
  prinse; pe 07564d5 (3.Bt-9), oracolul le lăsa pe toate, iar pe programul adevărat spre exterior vedea pereți „încălcați”
  (desenul nu e peretele nivelului de sus). Oracolul potrivirii (`incrustatieDreapta.ts`) prinde o mutare dusă în lateral, pe
  oricare nivel, ca joc mai mare (0,2 față de 0,1 ± 0,02, pe cazul „dreptunghi-umar”), dar doar unde o probă îl rulează pe
  programul acela și doar la cele două înălțimi la care măsoară; nu judecă pasul, fundul sau rapidele, iar o coborâre sub umăr
  pe o bucată scurtă nu-i schimbă mediana.
- **O otravă scăpa:** lungimea coborârii socotită de la față pe prima trecere (`k === 0 ? 0`): toate trecerile aveau tot același
  drum. Proba nouă cere drumul rampei și al elicei primei treceri a deschiderii egal cu (d₁ − d) / tan θ.
- **§4 spunea „lungimea e cea de dinainte” cu treceri egale:** adevărat până la un ulp; acum §4 spune exact cât.
- **Antetul lui `coborare.ts`** spunea că rampa și elicea coboară „cu panta `unghi`”; pe o trecere care coboară mai puțin decât cea
  mai mare, panta e mai mică (din 3.Bt-9).

Tot în 3.Bt-10, avertismentul canalului (§5). Măsurat: pe corpusul CAM, cazurile oracolului buzunarului și cazurile probelor lui
3.Bt (841 de programe), G-code-ul identic cu 3.Bt-9, octet cu octet, și niciun avertisment nou. Pe 560 de programe la întâmplare
(două camere sau un lob după un canal de 5,985…6,001 mm, lung de 0,3…20 mm, din orice vârf, cu plonjarea, rampa, zigzagul și
elicea; 2 refuzate), oracolul buzunarului n-a văzut niciodată lemn netăiat fără avertisment (150 de programe cu amândouă, 301 fără
niciunul); avertisment fără „acoperire” în oracol: 101 la canalele sub 6 mm (oracolul nu judecă un canal mai îngust decât freza)
și 6 la canale de 6,000 și 6,000005 mm lungi de 1,1…1,25 mm, unde fâșia rămasă pe perete (0,05…0,065 mm) stă sub toleranța lui.

**A zecea recenzie (26.12, felia 3.Bt-11).** Recenzia generală a lui 3.Bt-10 a găsit trei lucruri importante aduse de felie
(programul rămăsese, cum spunea felia, octet cu octet):

- **Avertismentul tăcea când cele două capete ale canalului dau în aceeași rădăcină** (`canaleCatFreza` cerea cel puțin două):
  dreptunghiul 80 × 40 cu o insulă la exact 6,000 mm de peretele de jos (21 175 de celule netăiate în oracol, niciun
  avertisment), două insule la 6,000 mm (9 164), o insulă cu 6,000 sus și 7 jos (3 175), un canal lat exact cât freza de rest
  (3,000 mm cu restul Ø3: 2 284). Manualul promitea fără condiții. Reparația e regula generală din §5: bucățile marginii de la
  R − ε departe de toate rădăcinile, oricâte ar fi, la raza fiecărei freze; prinde și fanta oarbă și strategia paralelă (pe
  3.Bt-10, „Nu acoperă”).
- **Costul creștea cu pătratul rădăcinilor** (fiecare eșantion parcurgea, fără index, toate segmentele tuturor rădăcinilor): pe
  grile de insule la 6,000 mm, 658 ms la 4 × 4 (25 de rădăcini), 4,1 s la 8 × 8, 25 s la 12 × 12 (169), față de 164–431 ms pentru
  inele; `programDinDocument` rulează și la traseul arătat, la 300 ms după fiecare schimbare. Acum un singur index al tuturor
  segmentelor, distanța fiecărui eșantion pornind de la a vecinului, iar pe o tăietură cel mult cinci locuri, apoi câte mai sunt
  (pe grila de 12 × 12 ieșeau 159 de avertismente aproape la fel). Proba numără distanțele socotite (~400 000 pe grila de 12 × 12,
  plafonul probei 2 000 000), nu ceasul: un prag de ceas strâns cade pe un runner încărcat.
- **Oracolul incrustației dădea alarme false pe programe bune** (doar în probe): cheia desenului era tot JSON-ul operației
  (rangul, numele frezei, regimul, ordinea cheilor), deci litera cu gol pe două operații cu aceleași valori, dar cu rangul 0 și 1
  (ordinea „A mea”) sau cu alt nume al frezei, era judecată ca două desene (6 probleme), iar un profil pe același element era o
  „etichetă necunoscută”. Acum cheia o scrie oracolul din ce taie (freza, adâncimea, pasul, sensul, pasul lateral, coborârea,
  strategia, frezele de rest și incrustația; fără nume, regim sau rang, cu cheile sortate), iar la judecata incrustației merg
  doar etichetele ei (locașul sau nivelul de sus, deschiderea, restul cu o freză).

Găsit pe drum, de oracolul cu cheia nouă: **lucrarea** compara frezele de rest și ale dopului cu tot cu numele și regimul
(`valoriBuzunarDrept`), deci o literă cu gol pe două operații cu alt nume al frezei de rest se tăia ca două buzunare, gaura și
conturul, iar insula literei se scotea (oracolul: „duce freza cu 7.833 mm dincolo de peretele nivelului”). **Mișcă mașina:** acum
o freză intră în cheia regiunii doar cu numărul, diametrul, forma și pasul lateral. Programele în care frezele de rest au același
nume, octet cu octet. Mărunțișurile recenziei: pe nivelurile derivate ale incrustației în trepte, sfatul cerea lățimea nivelului,
nu a desenului (spre interior, 6,001 în loc de 12,001 mm); locul apărea în trei formate (acum „(x, y)”, ca la celelalte
avertismente ale lucrării). Măsurat: corpusul CAM, cazurile oracolului buzunarului și cazurile probelor lui 3.Bt (841 de
programe), G-code-ul identic cu 3.Bt-10, octet cu octet, și niciun avertisment nou. Pe 300 de programe la întâmplare (camerele
și lobul lui 3.Bt-10, plus insula lângă perete, două insule și fanta oarbă, la 5,991…6,001 mm, lungi de 0,3…20 mm, din orice
vârf, cu plonjarea, rampa, zigzagul și elicea; 1 refuzat), oracolul buzunarului n-a văzut niciodată lemn netăiat fără
avertisment (102 cu amândouă, 149 fără niciunul); avertisment fără „acoperire” în oracol: 48, toate la canalele sub 6 mm.

**A unsprezecea recenzie (26.12, felia 3.Bt-11, a doua parte).** Recenzia cu Opus a lui 3.Bt-10 a găsit, toate în oracolul
buzunarului (lucrarea nu se schimbă în partea aceasta):

- **La gaură, fundul nivelului de sus nu se judeca** (important): la locașul prin foaie fundul locașului nu se judecă (`D` e
  null), dar condiția sărea și fundul nivelului de sus, d. Pe dreptunghiul [60; 120] × [50; 90] cu d = 5, s = 3, pasul 3, cu
  trecerea de la −5 a nivelului de sus mutată la −5,4, oracolul nu găsea nimic (martorul fără gaură, cinci probleme). Acum fundul
  nivelului de sus e d și la gaură.
- **Pe pașii scurți ai frezelor de rest, nici trecerile sub pas, nici rapidele nu se vedeau:** câmpul tăia discul frezei lărgit
  cu σ/2 (0,05 mm), ca să nu rămână deasupra tăierii exacte dintre două eșantioane; restul merge în colțuri pe pași de 0,02, deci
  discul lărgit al fiecărui eșantion tăia dinainte lemnul de sub eșantionul următor. Pe buzunarul de 60 × 40 cu Ø6 și restul Ø3,
  o mutare a restului pe prima trecere coborâtă la −9 nu dădea nimic; la fel pe gaură, cu T2. Acum marja e jumătate din pasul
  dintre eșantioane, cel mult σ/2: cât trebuie ca discurile să acopere drumul. **Limita:** o rapidă pe un singur pas de 0,02 (sau
  pe mai mulți la rând, fiecare de 0,02) scoate o fâșie mai îngustă decât celula câmpului (0,2 mm), deci nu se vede; una peste
  0,5 mm, da. La fel o coborâre sub trecere pe un singur pas scurt, nu doar o rapidă: din 60 de asemenea coborâri, recenzia lui
  3.Bt-11 a văzut prinse doar 6–16. Suita oracolului, cu marja nouă: 154 de probe, toate verzi, fără nicio alarmă nouă.
- **Cu fiecare sculă în fișierul ei (`fisiere-separate`), restul era o „etichetă necunoscută”:** nivelul de dinaintea restului se
  căuta în același fișier, iar restul stă în fișierul următor. Acum după id (fișierele se citesc în ordine).
- **Etichetele tăiate de linia postului** (70 de caractere): cu id-urile instanței și elementului de 30 + 20 de caractere,
  etichetele ies „incrustatie cu”, „buzunar, restu”, „deschiderea de”, iar restul și deschiderea se săreau fără nicio problemă
  (coborârea la −15 trecea). Acum o descriere care umple linia se recunoaște după început (locașul sau nivelul de sus,
  deschiderea, restul; numărul frezei restului, din freza activă la etichetă, când e tăiat și el), iar fiecare nivel al
  incrustației trebuie tăiat de freza ei („nu taie nimic” pe locaș, pe nivelul de sus și, nou, în deschidere). **Limita** (scrisă
  exact în 3.Bt-12): eticheta se citește cât rămâne o literă din descriere, adică cu id-ul (instanța și elementul, cu „ +N”) de
  cel mult 65 de caractere; de la 66, din descriere nu rămâne nimic („(id:)”), deci tăietura nu se poate citi. Până în 3.Bt-12,
  secțiunea de dinainte rămânea atunci deschisă (mutările deschiderii se judecau ca ale nivelului de sus); acum se închide, iar
  mutările ies „în afara oricărei tăieturi”.
- **Probele care lipseau**, cu otrăvurile recenzentului care scăpau (acum în listă, X02–X08): inelul cu golul de 6,000 mm pe două
  părți, canalul scurt (1,5 mm), coroana scoasă pe arce, canalul dintre două insule scos de rest, o ieșire din perete la mijlocul
  unei mutări lungi, plasa „nu taie nimic”.

Timpul pe pieptenele cu 30 de camere (canale de 6,000 × 4): `programDinDocument` 398–490 ms înainte de 3.Bt-10, 940–947 ms pe
3.Bt-10, 533–607 ms acum (regula generală, cu indexul și plafonul; măsurat de câte două ori, pe un container încărcat).

**A douăsprezecea recenzie (27.12, felia 3.Bt-12).** Cele două recenzii ale lui 3.Bt-10…11 au găsit:

- **Canalele scurte și oblice tăceau** (important, mișcă mașina doar prin avertismentul lipsă): discul se judeca pe 24 de puncte
  pe margine și 12 la jumătatea razei, deci din 15 în 15°; canalul de 6,000 × 1,8 mm rotit cu 7,5°, 22,5° sau 37,5° lăsa pe
  perete o fâșie de 0,14 mm, iar punctele discului cădeau toate pe lângă ea. Acum discul se judecă și în punctele lui cele mai
  apropiate de fiecare perete pe care îl poate atinge (punctul exact al peretelui, din indexul pereților, adus pe marginea
  discului), deci unghiul nu mai contează.
- **Locurile se uneau în lanț înainte să fie judecate** (important): două locuri la cel mult 1 mm se legau (`ACELASI`), iar
  grupul se judeca o singură dată, în media lui; două canale cât freza, lungi de 0,8 mm, despărțite de o lărgire de 0,1 mm, cu Ø1,
  Ø3 sau Ø0,4, ieșeau într-un singur loc, pe lărgire, unde discul era tăiat: niciun avertisment. Acum fiecare loc se judecă singur,
  iar dintre cele netăiate, cele la cel mult raza frezei se spun o dată, în media lor (doar textul). Constanta `ACELASI` a plecat.
- **Oracolul nu mai judeca acoperirea locașului incrustației** (o regresie față de `main`, din 3.Bt-10, când bucățile
  incrustației au trecut pe judecata nivelurilor): o ultimă trecere a locașului lăsată la −6 în loc de −9 nu se vedea. Acum
  acoperirea și pasul lateral se judecă pe locaș și pe nivelurile în trepte unde desenul nivelului se știe exact: nivelul de sus
  spre interior (desenul, la d), deschiderea spre interior (desenul micșorat cu s, la D: distanța la el e distanța la desen minus
  s, exactă) și deschiderea spre exterior (desenul, la D). La locașul prin foaie, adâncimea e cea mai joasă tăiere a frezei
  locașului. Nivelul de sus spre exterior (desenul lărgit cu s) nu se judecă încă la acoperire (Ce rămâne).
- **Timpul:** pe grila de 30 × 30 de insule mici, 3.Bt-11 ținea ~4 × cât `main`. Distanța la rădăcini e 1-Lipschitz pe drumul
  eșantioanelor, deci un eșantion departe de rădăcini cu d le ține departe și pe următoarele, cât d scade cu pasul și rămâne peste
  prag; cel mai depărtat se caută cu ramificare și mărginire (aceleași locuri, octet cu octet); regiunea la −R a buzunarului se ia
  din `ineleBuzunar` și din frezele de rest, nu se socotește din nou. Restul venea din verificarea offsetului (`verificaIesire`,
  ADR 0010), care judeca toate perechile de contururi ieșite: acum le judecă doar pe cele cu cutiile atinse (marja 10⁻⁵ mm),
  cu aceleași verdicte. Măsurat (`programDinDocument`, cel mai bun din trei, ms, pe un container încărcat; „main + cutii” e `main`
  cu aceeași verificare pe cutii):

  | Caz | `main` | `main` + cutii | 3.Bt-11 | 3.Bt-12 |
  | --- | --- | --- | --- | --- |
  | grila 12 × 12 (insule de 15 mm, canale de 6) | 673 | 525 | 1 676 | 794 |
  | pieptenele cu 60 de dinți de 150 mm | 388 | 341 | 2 052 | 763 |
  | grila 30 × 30 (insule de 2 mm) | 8 731 | 5 483 | 35 165 | 7 596 |

  Ținta recenziei (grila de 30 × 30 sub +20 % față de `main`) e atinsă, dar doar datorită verificării pe cutii; față de `main`
  cu ea, regula canalelor costă încă +39 % (30 × 30), +51 % (12 × 12) și +124 % (pieptenele): offsetul la R − ε și cel al
  rădăcinilor la R − δ (Ce rămâne).
- **Etichetele de peste ~62–65 de caractere** lăsau deschisă secțiunea de dinainte (mutările deschiderii se judecau ca ale
  nivelului de sus); acum un comentariu care e doar începutul unei etichete o închide, iar limita e scrisă exact (65 de caractere
  ale id-ului, mai sus, la a unsprezecea recenzie).
- **„Octet cu octet” nu era exact** în două locuri: (1) în 3.Bt-10, eticheta deschiderii schimbată („deschiderea de sub umăr”)
  schimbă comentariul, deci amprenta SHA-256, fiecărui program cu o incrustație în trepte (16 în corpusul CAM), cu aceleași
  mutări (găsit și la unirea 382: proba dopului decupat din `main`, `dopDrept.margine.octeti.test.ts`, felia 28.9↑g-3, avea
  amprentele locașului scrise pe `92672917d`; pe cele trei cazuri în trepte, doar linia deschiderii diferă, iar oracolul
  buzunarului e curat pe toate cinci; amprentele puse la zi în 3.Bt-14, cu amprenta mutărilor, fără comentarii, scrisă pe
  `92672917d` și cerută la fel); (2) cheia regiunii din 3.Bt-11 (`valoriBuzunarDrept`) **mișcă mașina** când frezele de rest sau ale dopului diferă doar
  prin nume, regim sau origine (acum aceeași regiune, înainte două). Felia 3.Bt-12 însăși: corpusul CAM, cazurile oracolului și
  ale probelor lui 3.Bt (841 de programe), același G-code ca 3.Bt-11, octet cu octet, și aceleași avertismente; dar corpusul n-are
  niciun canal cât freza, deci „aceleași avertismente” nu spunea nimic despre canale: pe lanțurile de canale scurte, 3.Bt-12 le
  unea într-unul (a treisprezecea recenzie).
- **Manualul** spunea „cu cel mult 0,01 mm mai îngust”: 5,990 mm nu dă avertisment, 5,9905 da (pragul e 2ε, strict). Acum
  scrie exact.
- **Otrăvurile care scăpau**, fiecare acum prinsă sau scrisă ca echivalentă: toleranța discului 0,02 / 0,04 (E01, E02), pragul
  depărtării 0,4 / 0,5 (E03, E04), bucata minimă 1,0 / 1,2 (E05, E06), pasul 0,3 (E07), fundul locașului cu 1 mm mai jos (E08),
  fundul locașului fără treaptă luat din d (E09), în `test/otravuri/3.Bt-12.py`. Echivalente: `ACELASI` 1 → 6 (constanta a plecat; și
  înainte, într-un lanț de canale, legăturile scot toate canalele afară de unul, deci un prag mai mare nu schimba ce se spunea);
  tăierea socotită doar cu ambele capete sub față (`&&` în loc de `||`, în `taieriFrezelor`): orice coborâre e urmată de o tăiere
  pe același drum, la fund, care scoate același lemn. Din lista nouă, H09 (eșantioanele știute lăsate afară din căutarea celui mai
  depărtat) e practic echivalentă: ramificarea cu mărginire tot cercetează intervalele din jurul celui mai mare, deci doar taie mai
  târziu; pe 300 de canale la întâmplare (lungi de 0,4…12,4 mm, la orice unghi, cu un perete oblic sau nu, late de 5,991…6 mm),
  locurile diferă cu cel mult 1,3·10⁻⁸ mm (prima rulare, oprită de termen, era a containerului încărcat: cu termenul de 1500 s,
  verde). H05 schimbă grila și pragul împreună: cu pragul singur, grila cu latura razei nu compară locurile depărtate. Din
  `3.Bt.py`, rulate din nou pe codul nou (M01–M08, P01–P10, X02–X05, X08): X03 (discul judecat doar pe axe) scăpa, fiindcă pe
  canale punctele cele mai apropiate de pereți decid singure; acum o prinde proba crucii (mai jos, „Probele”).

**A treisprezecea recenzie (27.12, felia 3.Bt-13).** Cele două recenzii ale lui 3.Bt-12 au găsit același lucru important, doar
în textul avertismentelor (G-code-ul, identic peste tot unde l-au măsurat):

- **Unirea pe lanț înghițea canale netăiate reale** (o regresie față de 3.Bt-11): netăiatele se uneau tranzitiv la raza frezei,
  cu locul în media grupului. Un lanț de șase canale de 6,000 × 1,5 mm, cu lărgiri de 6,004 × 0,5 (Ø6, strategia paralelă la 0°,
  plonjarea), ieșea un singur avertisment, pe lărgirea dintre canalele 3 și 4, la 5 mm de cele de la capete (3.Bt-11: șase);
  cinci canale de 6,000 × 2 cu lărgiri de 6,5 × 0,5: unul în loc de cinci; două: unul, pe lărgirea tăiată. Acum se unesc doar
  malurile aceluiași canal (§5): locurile aceleiași freze la cel mult 2·`DEPARTE` (0,1 mm, cel mult raza), deci nedespărțite de
  nicio rădăcină și de niciun perete; locul e mijlocul malurilor, pe axa canalului. O grupă are o singură freză, deci textul o
  numește pe a ei.
- **Mărunțișurile:** marja cutiilor la verificarea ieșirii offsetului are acum proba ei (două contururi lipite pe o latură, două
  tangente într-un punct, două la 5·10⁻⁷ mm, adică sub toleranța atingerii, cu cutiile exacte despărțite; din 3.Bt-14, la
  9·10⁻⁷ mm); varianta fără „/” a
  începutului de etichetă din oracol a plecat (id-ul instanței are cel mult 64 de caractere, deci „/” rămâne mereu în cele 68); în
  „Ce rămâne”: bucata minimă fixă de 0,3 mm, canalele puțin mai înguste decât freza, pe care oracolul nu le judecă, canalul pe arc
  refuzat și două note de rotunjire.
- **Măsurat:** pe 300 de programe la întâmplare (camerele, lobul, insula, două insule, fanta oarbă și lanțuri de 1–6 canale cu
  lărgiri, cu plonjarea, rampa, zigzagul și elicea, și cu strategia paralelă), avertismentele diferă de 3.Bt-12 doar pe două lanțuri
  (unul în loc de cinci, unul în loc de două); familiile n-aveau canale frânte, pe care diferă și ele (un avertisment pe braț, nu
  unul pe canal; a paisprezecea recenzie); corpusul CAM (841 de programe), același G-code și aceleași avertismente (n-are
  canale cât freza); aurul plăcilor, neschimbat.
- **Otrăvurile** (`test/otravuri/3.Bt-13.py`, A01–A06): pragul malurilor mare (2,5 mm) și unirea de pe 3.Bt-12, prinse de lanțuri;
  pragul sub 2ε, prins de canalele obișnuite (două avertismente pe canal); locul pe primul mal, prins de axa canalului; marja
  cutiilor 0 și −10⁻⁴, prinse de proba atingerii. Echivalente: unirea și între freze diferite (locurile a două freze stau la cel
  puțin diferența razelor minus ε, peste 0,1 mm când razele diferă cu atât; frezele de rest sunt mai mici decât freza dinainte cu
  mult mai mult) și un prag al malurilor până la ~0,6 mm (două canale diferite au bucățile de cel puțin 0,3 mm, deci locurile la
  peste atât; cu Ø0,4, lanțul de canale de 0,65 mm le are la 0,75 mm). Mutate pe codul nou: M03 (`3.Bt.py`), H05 (`3.Bt-12.py`).
  **Îndreptat în 3.Bt-14** (a paisprezecea recenzie), amândouă false: argumentul pragului ține doar până pe la 0,3–0,4 mm (cu Ø1 și
  Ø1,2, canalele de 0,47 și 0,55 mm cu lărgiri de 0,03 au locurile la 0,50 și 0,58 mm, iar la 0,6 mm ies un avertisment în loc de
  trei), iar marginile a două freze stau la cel puțin |R1 − R2| (nu „diferența minus ε”), pe când `rest.ts` cere doar o rază mai
  mică: cu Ø6 și restul Ø5,995, unirea între freze ar face din două avertismente unul.

**A paisprezecea recenzie (02.01.2027, felia 3.Bt-14).** Cele două recenzii ale lui 3.Bt-13 au găsit un lucru important, tot
doar în textul avertismentelor (G-code-ul, identic):

- **Platoul distanței:** pe un canal pe care distanța la rădăcini e aceeași pe toată lungimea (insula de 40 × 1 la 6,000 mm de
  peretele buzunarului de 80 × 40: rădăcina cea mai apropiată e regiunea de deasupra insulei, la 7 mm de tot canalul, prin
  insulă; sau insula de 160 × 4 în 200 × 40), locul cel mai depărtat cade oriunde pe fiecare mal: pe 3.Bt-13, la 12–14 mm unul
  de altul, deci două avertismente, câte unul pe mal, nu pe axă; iar „încă N canale” număra malurile (șase canale pe platou:
  cinci locuri și „încă 7”). Acum malurile se recunosc după bucățile lor (§5): două locuri ale aceleiași freze sunt același canal
  când eșantioanele bucăților lor se apropie sub min(2·`DEPARTE`, 2(R − ε)), iar locul e pe axă (primul loc, mutat la jumătatea
  drumului spre celălalt mal). Canalele unui lanț rămân despărțite (eșantioanele lor, la peste 2·`DEPARTE` peste lărgire), ca și
  cele de peste un perete.
- **Mărunțișurile:** echivalența pragului de ~0,6 mm și cea a frezelor diferite, false (îndreptate mai sus, la a treisprezecea
  recenzie), cu probele lor: lanțurile de Ø1 și Ø1,2, cu lemn în fiecare canal (citit din G-code, nu oriunde), și canalul de 5,992
  cu Ø6 și restul Ø5,995 (două avertismente, câte unul pe freză); limita 2(R − ε), cu două canale de 0,1 cu Ø0,1 despărțite de un
  perete de 0,001 (malurile lor stau la 0,091: fără limită, un singur avertisment, pe perete); marja cutiilor, probată la
  9·10⁻⁷ mm, lângă toleranța atingerii; coroana lată exact cât freza (R20 / R14 cu Ø6, R20 / R17 cu Ø3), refuzată cu mesajul
  intern al offsetului, are acum refuzul pe înțeles (§5); canalele frânte au câte un avertisment pe braț, spus în §5 (cotul de 5°
  sau 10°: două; serpentina de zece brațe: zece, cinci locuri și „încă 5”; pe 3.Bt-12, unul); în „Ce rămâne”, numerele fâșiei
  canalelor scurte, refăcute din √((l/2)² + R²) − R, și lanțul de canale de 0,40 mm cu Ø0,2, care tace.
- **Măsurat:** pe 300 de programe la întâmplare (familiile lui 3.Bt-13, cu insula la lățimea canalului de perete), avertismentele
  diferă de 3.Bt-13 doar pe cinci, toate pe platou (două avertismente, acum unul, pe axă); cazurile recenziei (lanțuri de Ø0,2 …
  Ø6, canale oblice, pereți subțiri între canale, canale frânte, pe arc, T, cruce, serpentina, coroanele): aceleași avertismente,
  octet cu octet, afară de platouri (unul în loc de două) și de coroane (refuzul pe înțeles); corpusul CAM (841 de programe),
  același G-code și aceleași avertismente; aurul plăcilor, neschimbat.
- **Otrăvurile** (`test/otravuri/3.Bt-14.py`, B01–B11), pe regula nouă: pragul fără limita 2(R − ε) sau fără ε, prinse de pereții
  subțiri; pragul la 0,6 mm, de lanțurile Ø1 și Ø1,2; unirea între freze, de canalul de 5,992; bucata redusă la loc și cel mai
  apropiat punct greșit, de platou; refuzul șanțului ocolit (pe inele, pe linii, a doua încercare tot la R), de coroane; marja de
  3·10⁻⁷, de proba atingerii. Mutate pe codul nou: A01–A04 (`3.Bt-13.py`), M02, M03 (`3.Bt.py`), H04, H05 (`3.Bt-12.py`).

**A cincisprezecea recenzie (02.01.2027, felia 3.Bt-15).** Cele două recenzii ale lui 3.Bt-14 au găsit trei lucruri importante,
tot doar în textele avertismentelor și ale refuzurilor (G-code-ul, identic cu 3caf75a71):

- **Malurile unite printr-o fantă:** canalul A (5 × 0,091 cu Ø0,1) între două camere, sub un perete de 0,001 cu o fantă de
  0,03–0,055, iar dincolo de perete fanta oarbă B: malul lui A și capătul lui B stau prin fantă la sub pragul malurilor, deci pe
  3.Bt-14 se uneau, iar rămânea doar avertismentul lui B; în A, lemn pe toți cei 5 mm, fără semn (pe 806f0769a, două). Cauza:
  „peste un perete stau la cel puțin 2(R − ε)” e adevărat doar pentru un perete întreg. Acum două eșantioane se unesc doar dacă
  drumul drept dintre ele stă pe culoar (§5). Aceeași regulă desparte și jumătățile unui culoar închis de un dinte fără perete
  (0,01001 × 0,001 pe un platou: pe 3.Bt-14, unul; acum două), găsite de recenzie ca mărunțiș; iar locul unei grupe cu o singură
  bucată, cu ambele maluri, vine pe axă (malul opus al bucății, pe normală), nu pe un mal.
- **Sfatul refuzului, fals în afara buzunarului desenat:** pe fundul plat al V-carve-ului, al teșirii și al pernei, regiunea e
  desenul decalat, deci „lărgește-l în desen la cel puțin 2R + 0,001” nu era lățimea din desen (coroana desenată de 10,004 mm cu
  V90 Ø20 și fundul Ø6 se refuza cu „cel puțin 6.001”, pragul adevărat fiind ~10,0045), iar „al buzunarului” nu era al unui
  V-carve. Acum cifra o spune doar lucrarea buzunarului (`job.ts`, cu nivelul incrustației în trepte), iar în rest sfatul e fără
  cifră (§5).
- **Golurile probei lui `refuzLaRaza`:** cifra din mesaj (otrăvurile cu 2R în loc de 2R + 0,001 scăpau), ramura în care regiunea
  iese la R + 0,001 (canalul de 6,000 sub două insule cap la cap, cu golul de 0,05), garda regiunii de la R (cu golul de 0,01,
  inelele cad la 5,4 mm: fără gardă, refuzul ar spune fals „șanț”), „nu încape” pe liniile paralele, a doua încercare la R + 0,001
  (nu R + 0,5: canalele de 6,000 și 7,000) și marja cutiilor (proba prindea doar sub 4,5·10⁻⁷, cerința e 5·10⁻⁷): probate acum.
- **Dinainte de felie:** offsetul de la R − ε care cade (canalul de 6,000005 sau 6,0002 mm cu Ø6 și un dinte de 0,005 × 0,001 pe
  perete) lăsa căutarea canalelor fără niciun semn, deși oracolul vede 8 984 / 613 celule netăiate. Acum se spune, cu cutia
  buzunarului (§5). Încercat și un offset puțin mai aproape de perete (R − ε − a, a până la 0,001, și mai departe, până la 2,9 mm):
  cade și el, deci n-a intrat.
- **Mărunțișurile:** „0,1 mm la frezele de peste Ø0,2” era de la Ø0,11 (R − ε ≥ 0,05); refuzul șanțului vine și pe canalele
  deschise, nu doar pe cele închise (manualul și §5, îndreptate), și nu spune locul („Ce rămâne”); cel mai apropiat punct al unei
  bucăți care e toată bucla ține și segmentul de la ultimul eșantion la primul.
- **Măsurat:** G-code-ul, identic cu 3caf75a71 peste tot: corpusul CAM (841 de programe, cu aceleași avertismente), 300 de
  programe la întâmplare ale familiilor lui 3.Bt-13 (aceleași avertismente), cazurile recenziei lui 3.Bt-13 (aceleași) și 200 de
  programe ale familiilor recenziei lui 3.Bt-14 (platouri, capete, dinți, canale suprapuse), pe care avertismentele diferă doar pe
  19, toate cu dinte: 3 cu „necăutatul” (offsetul căzut; înainte, nimic), 5 cu un avertisment în plus (jumătățile gâtului,
  despărțite) și 11 cu locul mutat de pe mal pe axă (sau la 0,002 de ea, lângă dinte). Lângă capătul unei jumătăți, locul rămâne
  pe mal („Ce rămâne”).
- **Otrăvurile** (`test/otravuri/3.Bt-15.py`, C01–C34): drumul pe culoar (ocolit, doar mijlocul, toleranța cu semnul greșit sau de
  10⁻⁴, pereții căutați în cutia nelărgită), de fantă și de dinte; malul opus (ignorat, normala spre afară, fără paralelism,
  ultimul punct, punctele din spate, fără prag, o singură rădăcină a cercului, cercul întreg, dreapta întreagă), de dinte și de
  probele lui directe; bucata închisă fără ultimul segment; căutarea căzută tăcută, fără „necăutat”, numărată în cele cinci, fără
  nivel; sfatul refuzului (cifra fără desen, fără delta, fără pragul de 0,001, nivelul nenumit, 2R, R + 0,5, ramura în care
  regiunea iese, fără gardă, inelele și liniile fără desen, „nu încape” pierdut, lucrarea fără desen), de coroane, de insulele cap
  la cap și de V-carve; marja cutiilor de 4,6·10⁻⁷, de proba atingerii. Mutate pe codul nou: H04 (`3.Bt-12.py`), A04
  (`3.Bt-13.py`), B09, B10 (`3.Bt-14.py`), M02, M07, M08, P07 (`3.Bt.py`).

**De știut:** oracolul buzunarului judecă sensul fiecărei bucle din G-code. Pe o buclă sub rezoluția lui (0,001 mm) sensul nu se
poate citi, iar oracolul o semnalează și pe codul de dinainte; de aceea proba prin oracol folosește o buclă de 0,3 mm.

## Ce rămâne

- Proba pe mașina owner-ului, întâi în aer: un buzunar circular de R 12,6 cu Ø6 și pasul 2,4, cu rampa; gaura de cheie cu
  zigzagul la 0,5° (drumul pe inel până la Q, apoi legătura); canalul cu camera (freza se ridică, vine deasupra lui Q și coboară
  pe drumul tăiat, apoi legătura); o incrustație cu pereți drepți în trepte, cu rampa (prima coborâre a deschiderii, până la
  umăr).
- Urechile pe trecerile încrucișărilor, dacă owner-ul le vrea.
- Avertismentul unei bucle legate numește inelul ultimei coborâri pe un inel lung, nu bucla de pe care s-a legat (doar textul;
  G-code-ul e corect).
- Timpul crește încă ~N² cu numărul buclelor scurte ale aceleiași rădăcini (pieptenele cu 200 de capete: ~6 s). Un index al
  buclelor amânate l-ar scurta, dacă un desen adevărat o cere.
- **Canalul lat exact cât freza:** varianta (a), avertismentul cu locul, aleasă de owner pe 26.12 („Da”, la „Pun avertismentul cu
  locul canalului?”), e făcută în 3.Bt-10 și, pentru orice canal, oricare ar fi rădăcinile de la capete, și pe strategia paralelă,
  în 3.Bt-11 (§5). Rămâne, la owner: (b) o trecere pe axa canalului, pentru canalele cât freza (1–2 zile, cu oracolul învățat să
  judece o canelură plină). La 6,0005 mm (și la 6,00001…6,0004) canalul se taie, dar oracolul semnalează sensul (inelul din
  canal e aproape linie), ca înainte; strategia paralelă pe canalul de 6,000 mm la 90°: oracolul semnalează și liniile. Din
  3.Bt-9, un canal care se taie se taie pe toate trecerile, iar unul care nu se taie, pe niciuna (§4).
- **Gâtul cu cel mult 2ε mai îngust decât freza, în aceeași rădăcină** (bucățile lui unite și pe alt drum, de pildă printr-un
  canal cât freza): legătura poate trece prin el, intrând în pereți cel mult ε, ca pe `main` (§2). Un prag mai strict între
  rădăcinile aceluiași grup e la owner.
- Pe un canal cât freza scos doar de freza de rest (Ø3 într-un canal de 6,000 mm), oracolul buzunarului spune „freza de rest T2
  merge peste 2 mm pe lângă ce a tăiat freza dinainte (pragul R_a − R)” (ADR 0093), ca pe codul de dinainte: restul merge și pe
  gura canalului, lângă ce a scos freza mare. Probele canalului judecă avertismentul și acoperirea, nu și regula aceea; dacă e o
  alarmă falsă a oracolului sau un drum de scurtat în lucrare, se vede într-o felie a frezelor de rest.
- Oracolul buzunarului judecă nivelurile incrustației cu pereți drepți pe pas, rapide, fund și pereți (a noua recenzie) și, din
  3.Bt-12, acoperirea și pasul lateral pe locaș, pe nivelul de sus spre interior și pe deschideri; sensul nivelurilor nu se judecă,
  iar nivelul de sus spre exterior (desenul lărgit cu s) nu se judecă la acoperire. Pereții deschiderii spre interior se judecă pe
  o margine de jos a distanței la desenul micșorat cu s (exactă pe un perete drept; lângă un colț ascuțit al desenului, mai slabă).
- La locașul prin foaie, fundul deschiderii nu se judecă (`D` e null), ca fundul locașului; acoperirea se judecă la cea mai joasă
  tăiere a frezei locașului.
- Pe un colț convex al lemnului din locaș (colțul unei insule), o tăietură lipsă de 0,02 mm scapă oracolului în 2 din 33 de poziții
  (recenzia lui 3.Bt-11): o fâșie atât de îngustă cade sub celula câmpului; un pas mai mic ar costa timp pe toate probele.
- Timpul regulii canalelor față de `main` cu verificarea offsetului pe cutii (a douăsprezecea recenzie): +39…124 %, din offsetul
  la R − ε și din cel al rădăcinilor la R − δ (3.Bt-6). Le-ar scurta un offset ținut și pentru ele, dacă un desen adevărat o cere.
- Pragul de π mm e al documentului (raza minimă a elicei). Dacă o mașină are nevoie de altă lungime minimă de coborâre, devine
  un câmp al coborârii, cu document nou.
- **Bucata minimă a canalului e fixă (0,3 mm)**, nu crește sau scade cu freza (a treisprezecea recenzie, mai vechi): cu freze mici,
  un canal scurt lasă pe perete o fâșie peste `PERETE_LIBER` fără avertisment: √((l/2)² + R²) − R, la Ø0,4 pe un canal de
  0,35–0,39 mm, 0,016–0,029 mm peste; la Ø0,2, de 0,30–0,39 mm, 0,03–0,07 mm peste (numerele din 3.Bt-13, refăcute în 3.Bt-14).
  Tace și un lanț de patru canale de 0,40 mm cu lărgiri de 0,25 × 0,05, cu Ø0,2 (a paisprezecea recenzie: oracolul vede lemnul,
  1 268 de celule): bucata depărtată de rădăcini apare abia de la l > 2√((R + 0,05)² − (R − ε)²) (Ø0,2: 0,23 mm), iar
  avertismentul cere încă 0,3. Pragul fix ține vârfurile colțurilor ascuțite: bucata lor depărtată de rădăcini depinde de ε și de
  `DEPARTE`, nu de freză, deci un prag după freză ar face din colțuri canale cu frezele mici.
- Canalele puțin mai înguste decât freza (5,9905…5,999 mm cu Ø6) au avertismentul, dar oracolul buzunarului tace: lemnul rămas e
  în afara regiunii la care ajunge freza, pe care oracolul n-o judecă la acoperire.
- **Șanțul lat exact cât freza** (o coroană de 6,000 mm cu Ø6, de 3,000 mm cu Ø3, sau un canal deschis, atins de regiunea de la R
  la un capăt): din 3.Bt-14, refuzul spune șanțul și ce e de făcut (§5); tăierea lui (o trecere pe axă) e altă decizie, a
  owner-ului, lângă varianta (b) a canalului. Refuzul nu spune locul șanțului: offsetul care cade nu-l dă, iar găsirea lui (de
  pildă ca un canal, pe regiunea de la R + 0,001) ar fi o felie a ei.
- Locul unui canal cu o singură bucată (jumătatea unui culoar închis de un dinte) rămâne pe mal, la ε de axă, când normala prin el
  nu taie un mal paralel la sub prag: lângă capătul rotunjit al jumătății, unde normala taie capătul (3.Bt-15, familiile recenziei
  lui 3.Bt-14). Doar textul locului.
- Când offsetul de la R − ε cade, avertismentul spune cutia buzunarului, nu locul canalului (3.Bt-15): nimic nu-l dă (un offset
  puțin mai aproape de perete cade și el, până la 2,9 mm, pe cazurile găsite). Pe buzunarele mari, cutia e largă.
- Un canal pe arc lat exact cât freza între două camere (6,000 mm, raza exterioară 25,23, 47°) face exportul refuzat („inelul la
  3.000 mm … se atinge singur”), și pe 7f2d8d7d5, deci înaintea feliilor 3.Bt (a treisprezecea recenzie): o felie a lui.
- Două margini de rotunjire, fără efect văzut (a treisprezecea recenzie): marginea Lipschitz a eșantioanelor (10⁻⁹ mm) stă sub
  ruptura din `capatBucata` (`EPS_RUPTURA`, 10⁻⁶ mm), iar cavalier are o toleranță a unghiului pe arce sub ~0,01 mm.
