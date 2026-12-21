# ADR 0188 — Guilloche

**Starea:** propus pe 21.12.2026 de linia tăierii și conversiei (ramura `wip/10.3p-legare`), la „ok, continua cu
recomandarile liniilor” al owner-ului (21.12, transmis de sesiunea principală), din rândul pragului „Vectori decorativi:
guilloche, umbră vectorială din relief, chenar vectorial” (v2; chenarul e ADR 0187). Codul pornește cu recomandările aplicate,
fără să aștepte răspunsurile; ce alege owner-ul altfel se schimbă într-o felie următoare.
**Pornește de la:** ADR 0187 (chenarul: ieșirea ca forme obișnuite, piesa nouă grupată, garda pe ieșire), ADR 0184 (curba sub
o toleranță, cubice Hermite verificate), ADR 0067 / 0186 (booleanul, pentru decuparea la un contur).
**Se face:** felia 10.9↑a (partea pură: spirograful și rozeta, cu oracolul pe hârtie și garda pe ieșire), 10.9↑b (decuparea la
un contur ales), 10.9↑c (felul „Guilloche” în secțiunea Copiere, cu previzualizarea).
**Nu se face aici:** umbra vectorială din relief (aceeași linie din prag, altă felie); valurile paralele care umplu un contur
(întrebarea 1, b).
**Documentul:** neschimbat (guilloche iese ca forme obișnuite). **Programul:** neschimbat. **Pornirea:** +0 kB țintă (codul
în workerul CAM, interfața în modulul editării, adus la cerere).

## Problema

Guilloche-ul e modelul de linii împletite de pe bancnote, diplome, cadrane de ceas și plăcuțe: o curbă închisă care se rotește
de multe ori în jurul unui centru (un spirograf), sau o formă repetată rotit și micșorat în jurul aceluiași centru (o rozetă).
Gravat cu o freză în V, dă un decor fin pe care nu-l poți desena de mână. Azi s-ar face aproximativ, cu copierea pe cerc (ADR
0061): copii rigide, fără curba continuă a spirografului și fără micșorarea treptată.

## Propunerea (recomandarea liniei)

1. **Spirograful** (epitrohoida și hipotrohoida): un cerc de rază r se rostogolește pe dinafara sau pe dinăuntrul unui cerc
   fix de rază R, iar punctul urmărit stă la distanța d de centrul cercului mic:
   - hipotrohoida: x = (R − r)·cos t + d·cos((R − r)/r · t), y = (R − r)·sin t − d·sin((R − r)/r · t);
   - epitrohoida: x = (R + r)·cos t − d·cos((R + r)/r · t), y = (R + r)·sin t − d·sin((R + r)/r · t).
   Câmpurile: R, r, d (mm), felul, centrul (implicit centrul foii sau al formei alese), rotirea de pornire. Curba se închide
   după t = 2π · r / cmmdc(R, r) (cu R și r raționale, rotunjite la 0,001 mm); peste 500 de ture, refuz (`ture`). Iese o
   singură cale închisă, din cubice Hermite cu derivatele exacte, sub toleranța aleasă (implicit 0,01 mm), ca anvelopa.
2. **Rozeta**: o formă aleasă (sau un spirograf) repetată de n ori în jurul centrului, rotită cu un pas egal, iar la alegere
   micșorată treptat spre centru (factorul de la ultima la prima copie, de exemplu 0,5) și rotită în plus pe fiecare treaptă
   (răsucirea). Fiecare copie e o hartă afină exactă a formei, deci liniile, arcele și cubicele rămân exacte.
3. **Mai multe straturi**: guilloche-ul clasic pune două-trei spirografe cu d sau R puțin diferite, care se împletesc. Panoul
   are „Straturi” (1–5) și pasul lui d între ele; fiecare strat e o cale separată.
4. **Decuparea la un contur** (10.9↑b): dacă e aleasă și o formă închisă (ultima), modelul se taie la ea (doar ce e înăuntru),
   cu tăietura exactă pe segmente, ca la tăierea vectorilor (ADR 0180).
5. **Rezultatul**: o piesă nouă, grupată, fără operații, aleasă, într-un pas de anulare (ca la chenar). Omul îi dă apoi rolul
   (de obicei gravarea pe linie, cu freza în V).
6. **Garda pe ieșire, de la început** (lecția chenarului, ADR 0187 a-5): după construcție, fiecare curbă ieșită e eșantionată
   (vârfurile și 7 puncte pe segment) și comparată cu curba exactă la același parametru; peste toleranță, refuz `abatere`.
   Orice caz neprevăzut devine refuz, nu un desen stricat. *Precizarea din 10.9↑c-2:* în aplicație, garda citește abaterea
   măsurată de anvelopă pe eșantioanele ei (deci nu e o măsurătoare independentă), închiderea și numerele; măsurătoarea
   independentă, pe curba ieșită față de curba exactă, e a oracolului (`test/oracles/guilloche.ts`), în probe.
7. **Unde stă**: în secțiunea Copiere, al cincilea fel, „Guilloche”, lângă rețea, cerc, curbă și chenar, cu previzualizarea
   pe pânză, ca la chenar.
8. **Proba**: oracolul independent (`test/oracles/guilloche.ts`, fără importuri din `src/`): curbele pe hârtie (formulele de
   mai sus, puncte știute: la t = 0, hipotrohoida e la (R − r + d, 0)), închiderea după numărul de ture pe hârtie, aria
   rozetei (n copii, aria fiecăreia scalată cu s²), iar pe ieșirea aplicației, distanța fiecărui eșantion la curba exactă.

## Întrebările owner-ului

1. **Ce intră întâi:** a) spirograful și rozeta (recomandat: cele două forme clasice, din aceleași hărți exacte); b) și valurile
   paralele care umplu un contur (liniile sinusoidale ale fundalului de bancnotă); c) doar spirograful.
2. **Curba ieșită:** a) cubice sub toleranță, cu derivatele exacte (recomandat: puține segmente, netede la tăiere); b) linii
   scurte (mai multe vârfuri, mai ușor de citit de alte programe).
3. **Decuparea:** a) la ultima formă aleasă, dacă e închisă (recomandat); b) niciodată (omul folosește apoi Taie / Decupează);
   c) mereu la o formă, cerută.
4. **Locul în interfață:** a) al cincilea fel în Copiere (recomandat, lângă chenar); b) un buton nou în bara de desen, ca o
   unealtă.
5. **Rezultatul:** a) piesă nouă, grupată, fără operații (recomandat, ca la chenar); b) cu rolul „gravare pe linie” pus deja.

## Respinse

- **Guilloche-ul ca relief:** ArtCAM îl are și pe relief; aici e vectorial, iar relieful îl poate face din vectori.
- **Ținut viu, refăcut la schimbarea parametrilor după ce e pus:** ar cere parametrii în document (schemă nouă).

## Implementarea (10.9↑a, partea pură)

`src/model/guilloche.ts`, pur, fără interfață încă (10.9↑c):

- `spirograf(s, o)`: R și r rotunjite la 0,001 mm, numărul de ture r / cmmdc(R, r) (peste 500, `ture`); harta t ↦ P(t), cu
  derivata exactă, dată lui `anvelopaContur` pe un drum de 24 de segmente pe tură, deci curba iese din cubice Hermite sub
  toleranță; ultimul vârf (pe primul) cade, iar calea se închide. Straturile (1–5) cresc d cu `pasD`. Refuzurile:
  `valori` (un număr greșit, R sau r ≤ 0, d < 0, r ≥ R la hipotrohoidă, straturile, toleranța), `ture`, `prea-multe`.
- `rozeta(forme, o)`: copia k rotită cu k · (pas + răsucire) în jurul centrului și scalată cu 1 − (1 − scala) · k / (n − 1),
  printr-o similitudine (`transformaContur`), deci arcele rămân arce; pasul e 360 / n pe cercul întreg, altfel unghi / (n − 1).
- **Garda pe ieșire**, în spirograf: abaterea măsurată peste toleranță, ultimul vârf la peste 1e-6 mm de primul (curba nu se
  închide) sau o coordonată care nu e număr devin `abatere`.

Oracolul independent: `test/oracles/guilloche.ts` (formulele pe hârtie, numărul de ture, distanța de la fiecare eșantion la
curba exactă, urmărită pe parametru, cu o fereastră îngustă: una largă sărea, la o încrucișare, pe celălalt fir; aria pe
eșantioane). Probele: `test/unit/guilloche.test.ts` (8: hipotrohoida, epitrohoida, straturile și rotirea, refuzurile, rozeta
cu aria 100 · f² și centrele pe hârtie, cercul care rămâne arce, martorul oracolului, 100 de încercări din sămânță, hipo și
epi, la 0,01 și 0,003 mm). Otrăvurile `10.9a` 12 / 12 (G04, garda abaterii, echivalentă azi, ca S02 la chenar). Documentul,
programul și pornirea neschimbate; nimic nou în aplicație până la 10.9↑c.

## Implementarea (10.9↑b, decuparea la o regiune)

`decupeaza(forme, regiune)`, în `src/model/guilloche.ts`, pur: din fiecare formă rămân doar bucățile dinăuntrul regiunii
(par-impar, cu `inRegiune`, ca tăierea), ca forme deschise; o formă toată înăuntru rămâne întreagă (închisă), una toată afară
pleacă. Pe fiecare segment, partea se judecă în puncte dese, la pași egali în parametru, cel mult 0,05 mm pe curbă (din
viteza maximă pe segment; vezi 10.9↑c-2 și 10.9↑c-3), cel mult 4 000, iar o schimbare se caută prin înjumătățire până la 1e-12 din parametru; segmentul se taie acolo exact
(`adaugaNod`). Unde partea se schimbă chiar într-un vârf (nicio trecere pe segmente), se taie în vârf. Limita, spusă: o
atingere sau o trecere dublă mai scurtă decât pasul de judecată nu se vede (rămâne bucata de dinainte).

Probele (5 noi în `test/unit/guilloche.test.ts`): cercul R20 tăiat de jumătatea din dreapta (un arc de la (150, 80) la
(150, 120), lung 20π); înăuntru, afară, o linie tăiată în două și o gaură; spirograful tăiat de un cerc R30 (fiecare bucată
înăuntru, capetele pe cerc, punctele pe curba exactă a oracolului); o fâșie de 0,8 mm pe o linie de 100 mm; schimbarea doar
într-un vârf, pe o cale deschisă și pe un romb închis. Otrăvurile `10.9b` 7 / 7 (D06, `t.length === 0` pe o cale închisă,
echivalentă: ramura de dinainte iese deja). Fără interfață până la 10.9↑c.

## Implementarea (10.9↑c, în secțiunea Copiere)

Al cincilea fel din „Copiază în rețea”, **Guilloche**: Hipotrohoidă, Epitrohoidă sau Rozetă, cu câmpurile lor (R, r, d,
straturile și pasul lui d, rotirea, toleranța; copiile, unghiul, scala ultimei copii, răsucirea). Formularul e pur
(`citesteGuilloche`, `src/app/editareCalcul.ts`, cu marginile din `guilloche.ts`), iar câmpul greșit se spune în panou.
Calculul e al workerului CAM (cererea `guilloche`, `guillocheSelectie` în `src/model/guillocheSelectie.ts`), pe documentul și
alegerea de acum, la 200 ms după ultima schimbare, pe același drum ca chenarul (aceeași stare, previzualizarea punctată,
verdictul piesei noi):

- spirograful: fără formă aleasă, în centrul foii; cu una (închisă, un singur contur), în centrul cutiei ei, decupat la ea;
- rozeta: prima formă aleasă e motivul; cu a doua (ultima, închisă), rozeta se rotește în jurul centrului cutiei ei și se
  decupează la ea; fără ea, în jurul centrului cutiei motivului;
- refuzurile: `alese`, `compusa`, `deschisa`, `relief`, `gol` (nimic înăuntru), apoi ale guilloche-ului; garda pe ieșire
  (numerele, formele fără segmente) și pe rezultatul decupării.

„Fă guilloche-ul” pune formele într-o piesă nouă, grupată, fără operații, aleasă, într-un pas de anulare (acțiunea nouă
`foaie.guilloche`, ca `foaie.chenar`). Probele: `test/unit/guilloche.selectie.test.ts` (5: centrul foii pe hârtie, decuparea
la un cerc, rozeta în jurul motivului și al formei de decupare, refuzurile, acțiunea), `test/e2e/guilloche.spec.ts` (2).
Otrăvurile `10.9c` 11 / 11 (H12, garda din calcul, echivalentă: starea o judecă întâi registrul de la pornire). Mărimea:
rândul acțiunii în registrul de la pornire, +13 octeți gzip; restul la cerere.

## Implementarea (10.9↑c-2, reparațiile recenziei lui 10.9↑a–c)

- **Decuparea** judeca pe segment un număr de puncte din coardă (cel puțin 8): o cubică închisă în buclă (coarda 0) era
  judecată în 8 puncte, deci o bucată dinăuntru se pierdea, iar o ieșire scurtă rămânea și s-ar fi gravat dincolo de contur.
  Acum numărul vine dintr-o margine de sus a lungimii: la cubică, lungimea poligonului de control; la arc, lungimea lui
  adevărată; la linie, coarda (în 10.9↑c-3, la cubică, 3 · cea mai lungă latură a poligonului de control). Probele: contraexemplul recenziei (cubica (0, 0)→(0, 0), cu c1 (−30, 40) și c2 (30, 40), față
  de fâșia x ∈ [1, 3], y ∈ [20, 50]) și 120 de cubice cu coarda mică, la întâmplare, față de un eșantionaj dens (aceleași
  bucăți înăuntru, toate în regiune); amândouă căzute pe codul de dinainte.
- **„Fă chenarul” și „Fă guilloche-ul”** sunt două butoane, fiecare cu `data-retea` scris literal: catalogul utilizării
  (ADR 0262) citește doar atribute literale, iar butonul comun le scosese pe amândouă. Proba catalogului le cere.
- Mărunțișurile: starea calculului pornește cu obiectul comun `inCalcul` (nu mai redesenează o dată la montare); în modul
  Guilloche, „Se calculează guilloche-ul…” și „Guilloche-ul nu s-a putut calcula…”; §6 de mai sus spune ce face garda;
  proba straturilor neîntregi; comentariul probei din sămânță.

## Implementarea (10.9↑c-3, mărunțișurile recenziei lui 10.9↑c-2)

- Cubica e eșantionată uniform în t, deci pasul pe curbă e viteza / n, iar viteza poate trece de media dată de lungimea
  poligonului de control (exemplul recenziei: a = c1 = (0, 0), c2 = b = (10, 0), viteza 15 la mijloc, pasul 0,075 mm cu
  200 de puncte). Acum n vine din viteza maximă: la cubică, 3 · cea mai lungă latură a poligonului de control (marginea
  derivatei); arcul și linia, ca în c-2. Proba: o fâșie x ∈ [5,01; 5,06] pe cubica aceea, pierdută pe codul de dinainte.
- Comentariile din cod și §4 de mai sus spun „pe curbă”, nu „pe coardă, de două ori mai dese”; comentariul probei din
  sămânță spune ce face ea (R și r întregi, cazurile peste 8 ture sărite), iar variabila nefolosită a plecat.
