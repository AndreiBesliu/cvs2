# ADR 0187 — Chenarul vectorial

**Starea:** acceptat pe 20.12.2026 (propus în aceeași zi de linia tăierii și conversiei, ramura `wip/10.3p-legare`, la
alegerea owner-ului, în sesiunea liniei: „Chenarul vectorial (Recommended)”, din rândul pragului „Vectori decorativi:
guilloche, umbră vectorială din relief, chenar vectorial”, v2, adus acum doar pentru chenar). Răspunsurile owner-ului, în
sesiunea liniei: la 1, „Amândouă, la alegere” (c: îndoit implicit, rigid la alegere); la 2, „toate optiunile la dispozitia
omului” (a, b și c, la alegere, cu a implicit); la 3, „Motiv de colț sau bisectoare” (a); la 4 și 5, „Piesă grupată, în
Copiere” (4a, 5a).
**Pornește de la:** ADR 0066 (copierea de-a lungul unei curbe: locurile la distanțe egale pe lungime, `src/model/curba.ts`),
ADR 0185 (anvelopa pe normală: harta P = J(u) + v · h · n(u), cu derivatele exacte), ADR 0184 (forma deformată ca o cale
obișnuită, sub o toleranță).
**Se face:** felia 10.8↑a-1 (partea pură: laturile, cele trei feluri ale numărului, îndoit sau rigid, motivul de colț, partea,
refuzurile, cu oracolul), 10.8↑a-2 (reparațiile recenziei lui a-1), 10.8↑a-3 (laturile tăiate pe bisectoare, fără motiv de
colț), 10.8↑a-4 (reparațiile recenziei lui a-2: vârful dublat), 10.8↑a-5 (recenzia lotului a-1…a-4: cubica curbă cu mânerul
retras, garda de la capăt), 10.8↑b (felul „Chenar” în secțiunea Copiere, cu previzualizarea).
**Nu se face aici:** guilloche și umbra vectorială din relief (aceeași linie din prag, felii separate, la cererea owner-ului).
**Documentul:** neschimbat (chenarul iese ca forme obișnuite). **Programul:** neschimbat (doar geometria desenului, la
clicul omului). **Pornirea:** +0 kB (codul stă în workerul CAM și într-o bucată adusă la cerere).

## Problema

O ramă de plăcuță, o bordură de tablou sau un chenar de diplomă se face azi de mână: un motiv copiat pe o curbă (ADR 0066)
stă rigid, rotit după tangentă, deci pe o margine curbă motivele se depărtează în afară și se suprapun înăuntru, la colțuri
se calcă unul pe altul, iar ultimul nu se potrivește cu primul (numărul copiilor nu împarte lungimea). ArtCAM are „chenarul
vectorial”: un motiv de latură repetat de-a lungul unui contur, un motiv de colț la colțuri, umplut exact.

## Propunerea (recomandarea liniei)

1. **Alegerea, ca la copierea pe curbă:** se aleg întâi motivul de latură, apoi (opțional, cu Shift + clic) motivul de
   colț, iar la urmă conturul (ultima formă aleasă: un dreptunghi, un cerc, o cale închisă sau deschisă, o singură formă).
   Panoul spune care e care.
2. **Laturile:** conturul se împarte în colțurile lui (vârfurile unde tangenta se rupe cu peste un unghi ales, implicit 30°,
   ca la „Arce”, ADR 0180); fiecare bucată dintre două colțuri primește **un număr întreg de motive**, cel mai apropiat de
   lungimea bucății / lățimea motivului, iar motivele se întind sau se strâng pe lungime ca să umple bucata exact (cel mult
   ±50 %; peste, refuz cu motiv). La alegere (răspunsul 2: toate opțiunile): lățimea motivului păstrată, cu golul împărțit
   egal (jumătate de gol la fiecare capăt al motivului), sau un număr scris de om (același pe toate laturile), cu motivele
   întinse ca la implicit. Un contur fără colțuri (un cerc) e o singură bucată închisă, umplută exact, fără cusătură.
3. **Motivul urmează curba:** fiecare motiv trece prin harta pe normală a bucății lui (ADR 0185): baza lui stă pe contur,
   înălțimea pe normală, deci pe o margine curbă motivele se îngustează sau se lățesc ca să se atingă, fără goluri și fără
   suprapuneri. Ies linii și cubice Hermite sub toleranța aleasă (implicit 0,01 mm), ca anvelopa. La alegere (răspunsul 1c),
   „rigid”: motivul doar se rotește după tangenta din mijlocul lui (și se întinde pe lungime, la umplere), ca la copierea pe
   curbă.
4. **Colțurile:** motivul de colț se pune în fiecare colț, nedeformat; e desenat pentru un colț drept, deci la 90° stă ca
   latura de dinainte (susul pe normala ei), iar la alt unghi φ se rotește cu (φ ∓ 90°) / 2, cu diagonala pe bisectoare;
   laturile pornesc de la marginea lui. Fără motiv de colț, laturile se întâlnesc în colț (fiecare motiv de capăt tăiat pe bisectoare).
5. **Partea:** chenarul stă pe contur, înăuntru sau în afară (baza motivului pe contur, înălțimea spre partea aleasă); un
   decalaj (mm) îl depărtează de contur.
6. **Rezultatul:** o piesă nouă, grupată (motivele unei laturi, ca forme ale ei), într-un pas de anulare; motivele și
   conturul rămân neschimbate. Refuzurile cu motiv: conturul compus, motivul gol sau mai lat decât o latură, normala care se
   pliază (o rază de curbură mai mică decât înălțimea motivului, pe partea dinăuntru), întinderea peste ±50 %.
7. **Unde stă:** în secțiunea Copiere a extensiei barei, al patrulea fel, „Chenar”, lângă rețea, cerc și curbă; previzualizarea
   cutiilor motivelor pe pânză, ca la rețea.
8. **Proba:** oracolul independent (`test/oracles/chenar.ts`, fără importuri din `src/`): numărul motivelor pe latură, umplerea
   exactă (capătul ultimului motiv pe capătul bucății, la 1e-6 mm), baza pe contur, nicio suprapunere între motive vecine
   (pe un raster), colțul pe bisectoare.

## Întrebările owner-ului

1. **Motivul pe o margine curbă:** a) se îndoaie după curbă, pe normală (recomandat; motivele se ating mereu); b) rămâne
   rigid, doar rotit, ca la copierea pe curbă (se depărtează pe curbe); c) amândouă, la alegere, cu a implicit.
2. **Numărul motivelor pe latură:** a) cel mai apropiat număr întreg, cu motivele întinse sau strânse (recomandat); b)
   lățimea motivului păstrată, cu golul împărțit egal între motive; c) un număr ales de om pe fiecare latură.
3. **Colțurile:** a) motivul de colț, dacă e ales, altfel laturile tăiate pe bisectoare (recomandat); b) doar motivul de
   colț (fără el, refuz); c) fără colțuri: conturul tratat ca o singură bucată, și la dreptunghi.
4. **Rezultatul:** a) o piesă nouă, grupată, cu motivele ca forme (recomandat; se poate degrupa); b) fiecare motiv o piesă
   separată; c) o singură formă unită (booleanul pe toate, ADR 0186).
5. **Locul în interfață:** a) al patrulea fel în secțiunea Copiere (recomandat); b) un bloc nou în panoul Convertește, lângă
   Anvelopă.

## Respinse

- **Chenarul ca relief:** ArtCAM îl are și pe relief; aici chenarul e vectorial, iar relieful îl poate face apoi din vectori
  (linia reliefului, „Strat din formă”).
- **Chenarul ținut viu, refăcut la mutarea conturului:** ar cere legătura în document (schemă nouă), ca anvelopa „vie”.

## Implementarea (10.8↑a-1, partea pură)

`src/model/chenar.ts` (`chenar(contur, motiv, colt, optiuni)`), pur, fără interfață încă (10.8↑b). Conturul se parcurge cu
partea aleasă în stânga (închis: înăuntru în sens trigonometric, în afară invers; deschis: în afară, întors), deci motivul nu
iese oglindit; laturile sunt bucățile dintre colțuri (tangenta rotită cu peste `unghiColt`, implicit 30°), citite cu
parcurgerea anvelopei (`ghidDinSegmente`, `laLungime`, `lungimiImbinari`, scoase în `anvelopa.ts`, fără nicio schimbare a
anvelopei). Fiecare motiv trece prin `anvelopaContur` cu harta lui: îndoit, P = C(u) + v · n(u), ∂P/∂x = s · (1 − v · κ) · T;
rigid și colțurile, prin hărți afine. **Abatere de la propunere:** motivul de colț nu stă rotit pe bisectoare (s-ar face romb
la un colț drept și ar intra peste laturi), ci ca latura de dinainte, rotit cu (φ ∓ 90°) / 2 (§4, la zi). Lungimea unei
laturi vine din tabelul des al conturului (coarde), deci factorul pe lungime e al hârtiei la 1e-5; capetele laturii sunt
exacte. Fără motiv de colț, laturile se întâlnesc în colț netăiate (în afară, colțul rămâne gol; înăuntru, capetele se
suprapun): tăierea pe bisectoare e 10.8↑a-3 (mai jos).

Oracolul independent: `test/oracles/chenar.ts` (fără importuri din `src/`), pe un cerc, un dreptunghi (în afară, cu colțurile
drepte) și un dreptunghi rotunjit, cu motivul un dreptunghi plin: banda (fiecare punct la distanța cuvenită de contur), aria
(suma motivelor = aria benzii, pe hârtie) și acoperirea pe o rețea de puncte (fiecare punct al benzii în exact un motiv).
Probele: `test/unit/chenar.test.ts` (19). Otrăvurile `10.8a-1` 15 / 15 (patru, scăpate întâi, prinse după probele cu numărul
rotunjit în sus, golul la capetele unei căi, rigidul pe o cale dreaptă și segmentele motivului îndoit).

## Implementarea (10.8↑a-2, recenzia lui 10.8↑a-1)

Recenzia independentă (50658796504) a găsit două lucruri importante și o probă lipsă, făcute aici, cu probele întâi:

1. **Un vârf al conturului sub unghiul colțurilor, cu motivul îndoit** (de pildă un poligon cu 16 laturi): proba pliului citea
   doar curbura, 0 pe linii, deci normala care sare în vârf lăsa o suprapunere (pe partea dinăuntru) sau un gol (pe cea
   dinafară) de până la 2 · |v| · tan(α / 2), cu `ok: true`. Acum, peste toleranță, refuz cu motivul nou `varf` („coboară
   unghiul colțurilor, ca vârful să fie colț, sau alege rigid”); sub toleranță (o ruptură de sutimi de grad dintr-un import),
   trece. Proba pliului se face acum pe fiecare segment al laturii, exact pe arce (curbura constantă) și pe 256 de puncte pe
   cubice, deci și o racordare foarte scurtă, cu raza sub înălțimea motivului, se refuză.
2. **Tangenta nulă la capătul unei cubice** (mânerul retras în capăt, des în SVG-urile din Inkscape și Illustrator) devenea
   (1, 0): un colț ratat sau unul fals, și un vârf mutat în harta îndoită. Tangenta și curbura se iau acum din limită
   (`tangentaCapat`, `laLungime`, din `anvelopa.ts`; anvelopa însăși nu le folosește, probele ei trec neschimbate).
3. **Proba colțului la alt unghi decât 90°:** triunghiul (120°, înăuntru) și hexagonul (60°, în afară), cu un motiv de colț
   nesimetric (6 × 3): direcția de 45° a sistemului motivului trece prin vârful poligonului, iar centrul lui e la d de ambele
   laturi.
4. **La „centru”**, conturul închis se parcurge ca în afară, deci decalajul pozitiv depărtează motivul spre exterior, oricum ar
   fi fost desenat conturul (pe o cale deschisă, spre stânga ei).

Otrăvurile `10.8a-2`: 7 / 8 la felie (P05 a scăpat; prinsă abia de proba din 10.8↑a-4, cu cubica de la capătul căii).

## Implementarea (10.8↑a-3, laturile tăiate pe bisectoare)

Fără motiv de colț, laturile se întâlnesc în colț (răspunsul 3 al owner-ului: „Motiv de colț sau bisectoare”):

1. **Unde încep motivele.** Pe latura care pleacă din colț, banda de înălțime v începe la u = v · tan(φ / 2) față de vârf
   (φ cotitura, cu semn: pozitivă spre partea benzii), iar pe cea care ajunge, se termină la L − v · tan(φ / 2): acolo e
   bisectoarea colțului (dreapta prin vârf și prin punctul de teșitură al benzii). Motivele se așază de la
   min(v · tan(φ / 2)) pe înălțimea motivului: negativ, latura se **prelungește** drept dincolo de vârf, pe tangenta din
   capăt (colțul din afară); pozitiv, se **scurtează** (colțul dinăuntru, cu banda depărtată de contur prin decalaj). Așa,
   niciun motiv nu rămâne întreg dincolo de bisectoare. Numărul și întinderea se socotesc pe lungimea astfel prelungită (la
   dreptunghiul 100 × 60 în afară, cu motivul de 5 mm: 110 și 70, deci 11 și 7 motive).
2. **Tăietura.** Fiecare motiv atins de bisectoare (în raza |v| · |tan(φ / 2)| a vârfului) se taie pe ea, după ce a trecut
   prin hartă: liniile și cubicele se despart în punctele de trecere (de Casteljau), punctele se pun exact pe dreaptă, iar o
   formă închisă se închide la loc pe bisectoare, legând trecerile ordonate pe dreaptă două câte două (o curbă simplă intră
   și iese alternativ: un pieptene tăiat prin ambii dinți rămâne o singură formă, cu crestătura). O linie deschisă a
   motivului se taie în bucăți. Un punct pe dreaptă e păstrat, de ambele părți.
3. **Ce iese.** În afară, colțul se umple ca o teșitură (la 90°, pătratul); înăuntru, suprapunerea dintre laturi pleacă. Pe o
   latură curbă, curbele motivului se rup exact unde latura trece în prelungirea dreaptă (curbura sare acolo). Merge îndoit
   și rigid, pe căi deschise (doar la colțurile dintre capete) și la „centru” (prelungirea ține seama și de partea benzii de
   sub contur).

Oracolul are acum și poligonul convex (distanța = cea mai mare distanță cu semn la o latură, deci banda cu teșituri), iar
probele judecă acoperirea exactă, fără goluri și fără suprapuneri, pe dreptunghi, triunghi și hexagon, în afară și înăuntru,
cu motivul îngust și cu decalaj. Otrăvurile `10.8a-3` (13 / 13; „motivele tăiate de tot” ar fi echivalentă, deci nu e în
listă); M13 din `10.8a-1` a primit ancora nouă și e prinsă din nou.

## Implementarea (10.8↑a-4, recenzia lui 10.8↑a-2)

Recenzia independentă a lui 10.8↑a-2 (50670364334) a găsit încă două lucruri importante, făcute aici, cu probele întâi (a
cerut tăierea pe bisectoare ca a-4; ea era deja gata ca a-3, deci reparațiile sunt a-4):

1. **Un vârf pus de două ori ascundea colțul.** Segmentul fără lungime n-are tangentă, deci cotitura citită peste el era 0:
   colțul nu se găsea, iar refuzul `varf` nu-l prindea nici el; dreptunghiul cu un vârf dublat ieșea `ok`, cu un gol de până
   la 10 mm. Acum segmentele fără lungime (sub 1e-9 mm; la o cubică, și cu mânerele în același punct) se scot înaintea
   oricărui calcul, deci colțurile se găsesc ca pe conturul curat; un contur doar din ele e refuzat (`contur`). O buclă
   dintr-o singură cubică, cu capetele în același punct, are lungime și rămâne.
2. **Proba tangentei din limită** (10.8↑a-2): o cale care pornește cu o cubică cu mânerul retras în capăt, cu motivul îndoit;
   normala din capăt e (1, 0), banda rămâne [0, 5] × [−100, 0], cu aria 500. Pe codul de dinainte de a-2, normala ieșea (0, 1).
3. **Intrările ciudate ale unei căi, pe proprietăți, din sămânță:** 24 de poligoane convexe pe cercul R = 80 (cotiturile între
   40° și 150°), cu vârfuri dublate și laturi drepte scrise ca cubice degenerate (mânerul retras în capăt, pe latură, sau
   amândouă retrase), în afară și înăuntru, îndoit și rigid; fiecare chenar e judecat de oracolul independent ca al
   poligonului curat (banda, aria pe hârtie, acoperirea fără goluri și fără suprapuneri). Arcele de rază mică și contururile cu
   un singur segment au probele lor (refuzul `pliu` pe R0,05, cercul ca o latură fără colțuri, calea dreaptă, bucla).

Otrăvurile `10.8a-4`: 3 / 3. Din nou, pe codul de acum: `10.8a-1` 15 / 15, `10.8a-2` 8 / 8, `10.8a-3` 13 / 13.

## Implementarea (10.8↑a-5, recenzia lotului 10.8↑a-1…a-4)

Recenzia lotului (50688311408) a găsit al treilea caz la rând în care o intrare ciudată ieșea `ok` cu un desen stricat: o
cubică **curbă** cu un mâner retras într-un colț, cu motivul îndoit, dădea un pinten de ~20 mm. Lângă capătul retras,
curbura crește ca 1 / t (lungimea ca t²), deci harta îndoită are acolo derivata nemărginită, iar Hermite nu se mai apropie.

1. **Întâi garda generală, pe ieșire.** După construcție, refuz dacă abaterea măsurată trece de toleranță (`abatere`) sau,
   la motivul îndoit, dacă vreun punct al unui motiv de latură (vârfurile și câte 7 pe segment) iese din banda laturii lui
   ori stă înăuntrul altui motiv (de latură sau de colț), mai departe de marginea lui decât toleranța (`banda`). Banda se
   judecă pe latura citită ca linie frântă, cu pasul după curbură (abaterea liniei sub max(¼ toleranță, 1 µm)). Așa, orice
   caz rămas devine refuz, nu un desen stricat. La rigid, garda e doar a abaterii: rigidul nu ține banda pe curbe, prin
   alegerea owner-ului.
2. **Apoi capetele retrase.** O cubică a cărei viteză în capăt e sub 1e-3 din poligonul ei de control își înlocuiește bucata
   de lângă capăt cu coarda ei, cât unghiul dintre coardă și tangentă și depărtarea curbei de coardă, înmulțite cu înălțimea
   benzii, rămân sub un sfert din toleranță; dacă partea dinăuntru s-ar plia acolo (|κ| · |v| > 0,9), coarda se întinde și
   peste pliu, cât abaterea rămâne sub jumătate din toleranță. Scenariul recenziei iese bun în afară; înăuntru, pliul din
   capăt e mai mare decât toleranța de 0,01, deci refuz `pliu` (cinstit); de la 0,015 iese bun.
3. **Ce a mai găsit garda:** benzile laturilor opuse, înăuntru, într-un contur mai îngust decât de două ori banda
   (dreptunghiul 100 × 6, motivul de 5), și două laturi lângă un colț dinăuntru ascuțit pe care motivul de colț nu-l acoperă
   (triunghiul cu motivul 6 × 3), ieșeau `ok` cu suprapuneri: acum refuz `banda`. Proba colțului la alt unghi decât 90° se
   face acum pe hexagon înăuntru și pe triunghi în afară.

Probele: scenariul recenziei; banda prea înaltă; colțul ascuțit; proba din sămânță cu **cubice curbe** cu un mâner retras,
bombate în afară, pe poligoane convexe, în afară și înăuntru (fiecare chenar bun e judecat pe conturul exact: distanța
euclidiană în bandă și fiecare punct al benzii într-un singur motiv; altfel refuz cu `pliu`, `varf`, `banda` sau `abatere`);
garda, direct, pe ieșiri stricate anume (un motiv mutat din bandă, o cubică bombată între vârfuri bune, două motive încrucișate
fără vârfuri unul în altul); tangenta din limită, direct (cu capetele retrase tăiate în coardă, `laLungime` și
`tangentaCapat` nu mai ajung la ramura ei din chenar, deci P04 și P05 se probează pe ele). Otrăvurile `10.8a-5`: 8 / 8 (S02,
refuzul abaterii scos, e echivalentă azi: anvelopa ajunge sub toleranță pe orice hartă netedă, iar o otravă care strică
doar derivatele face mai multe segmente, nu un desen stricat; o otravă care strică harta, S10, e refuzată de gardă). Din nou,
pe codul de acum: `10.8a-1` 15 / 15, `10.8a-2` 8 / 8, `10.8a-3` 13 / 13, `10.8a-4` 3 / 3.

## Implementarea (10.8↑b, felul „Chenar” în secțiunea Copiere)

1. **Alegerea** (§1): `src/model/chenarSelectie.ts` (`chenarSelectie`), pur, în workerul CAM (cererea `chenar` a
   protocolului, `chenarVectori` din `actiuniExportCalcul.ts`): două sau trei forme alese, în ordinea alegerii: motivul de
   latură, apoi (opțional) motivul de colț, la urmă conturul. Refuzurile noi: `alese` (una singură, patru sau mai multe, sau
   aceeași de două ori), `compusa` (conturul cu mai multe contururi), `relief` (un relief sau un model printre ele); restul
   sunt ale chenarului. Totul în lume, deci formele ieșite intră direct în piesă.
2. **Panoul** (§7): al patrulea fel în „Copiază în rețea”, „Chenar”, cu „Pe margini curbe” (Îndoit / Rigid), „Pe fiecare
   latură” (Umplut exact / Lățimea păstrată / Număr ales, cu „Motive pe latură”), „Partea” (În afară / Înăuntru / Pe contur),
   „Depărtat de contur”, „Colț peste” și „Toleranța”, ținute cu formularul rețelei (`cncvs2.retea`). Marginile câmpurilor
   (`citesteChenar`, în `editareCalcul.ts`) sunt scrise acolo, ca modulul editării să nu aducă tot chenarul. Calculul pleacă la
   200 ms după ultima schimbare (a câmpurilor, a alegerii sau a documentului) și se anulează la următoarea; panoul spune
   motivul (întâi câmpul greșit, apoi alegerea, apoi refuzul chenarului, apoi verdictul piesei noi) sau câte motive, laturi și
   colțuri ies. **Previzualizarea:** formele chenarului, punctate, nu doar cutiile motivelor (aceeași cale ca offsetul).
3. **Rezultatul** (§6): „Fă chenarul” rulează acțiunea nouă `foaie.chenar` cu formele calculate pe documentul de acum: o
   piesă nouă, grupată (un element pe formă), fără operații, cu instanța în originea foii, aleasă, într-un pas de anulare
   (aceeași comandă ca „Contur din relief”, `comandaDesenCota`). Motivele și conturul rămân. Un rezultat calculat pe alt
   document nu se pune (panoul se întoarce la „Se calculează…”).

Mărimea: pornirea +0,1 kB (rândul acțiunii din registru și eticheta ei; cu ușa și cu Atelierul 124,2 / 125), totalul
+6,5 kB (chenarul în workerul CAM). Probele: `test/unit/chenar.selectie.test.ts` (alegerea pe hârtie: 36 de motive pe
dreptunghiul 100 × 60 cu motivul 10 × 5, în banda [15, 125] × [15, 85]; colțurile; refuzurile; acțiunea), `test/e2e/chenar.spec.ts`
(cu motivul 10 × 10: 40 de motive; panoul, previzualizarea, piesa nouă, anularea, motivul întinderii și al câmpului greșit). Manualul, în ambele limbi (capitolul
transformărilor, „Chenar”).

## Implementarea (10.8↑b-2, recenzia lui 10.8↑b)

Recenzia independentă (50715900265) n-a găsit nimic important; cele cinci mărunțișuri, făcute aici:

1. Rândul rezultatului spune „motive de colț: N” (motivele de colț ieșite), nu „colțuri”: la un dreptunghi fără motiv de
   colț, „colțuri: 0” părea greșit.
2. Starea „în calcul” e un singur obiect (`inCalcul`), deci setată din nou nu mai redesenează editarea, și cu panoul închis.
3. Verdictul piesei noi (`comandaDesenCota`, care execută comanda și judecă documentul întreg) se ține minte pe rezultat și
   document (`verdictChenar`), nu se reface la fiecare randare.
4. **Proba din sămânță a lui 10.8↑a-5** (mărunțișul recenziei lotului a-1…a-5, 50700652965, făcut în `7672e579`):
   `judecaPeContur` ia limita benzii pe latură, nu una singură: înăuntru, vmax + toleranța; în afară, lângă un vârf V al
   poligonului, vmax / cos(φ_V / 2) + toleranța (teșitura colțului), deci titlul probei („distanța în bandă”) e adevărat.
5. Panoul numește formele alese (§1): „Motivul”, „Motivul de colț” (doar cu trei forme), „Conturul”, cu numele lor din
   listă; nota cu ordinea alegerii rămâne doar cât nu sunt alese două sau trei forme.

Mărimea: pornirea neschimbată (117,2 kB; cu ușa și cu Atelierul 124,5 / 125), totalul +0,3 kB. Otrăvurile `10.8b-2` 3 / 3 (două echivalente, scrise în listă).
