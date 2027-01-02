# ADR 0183 — Transformarea traseelor calculate

**Starea:** acceptat pe 06.12.2026: owner-ul a răspuns la toate patru întrebările cu recomandarea (1a, 2a, 3a, 4a; transmis
de sesiunea principală). Propus pe 06.12.2026, pentru felia 10.5↑ (etapa 10, ultimul rând v1 al ei), la cererea sesiunii
principale („ADR 0182 e încheiat. Din etapa 10 rămâne un singur rând v1 […] Felia e a ta: 10.5↑”), după „ok, continua” al
owner-ului. Linia tăierii și conversiei, ramura `wip/10.5-trasee`. **Se fac feliile 10.5↑a, 10.5↑b și 10.5↑c; 10.5↑d și
10.5↑e nu se fac** (variantele b și c din §4 rămân în afara lui v1). Partea despre ArtCAM din „Ce am aflat” e scrisă din
memorie și rămâne de verificat.
**Închide:** rândul de prag „Transformarea traseelor calculate: mutare, rotire, oglindire, copiere, unire”
(`ACOPERIRE-ARTCAM-DESKPROTO.md`, rândul 50) și proba plăcii etapei 10, „traseul oglindit și rotit” (`PLAN.md` §4, rândul 10).
**Documentul:** neschimbat în recomandare (§4, varianta a); variantele b și c cer o schemă nouă, cu numărul dat de sesiunea
principală.

**Problema.** În ArtCAM (și în ediția întâi a planului), un traseu calculat e un obiect al lui: după calcul se mută, se
rotește, se oglindește, se copiază pe placă și se unește cu altele, fără să recalculezi și fără să atingi vectorii. Rândul de
prag cere același lucru. Întrebarea e ce înseamnă el în cvs2, unde traseul nu se ține nicăieri: se calculează din document la
fiecare export, traseu și simulare (ADR 0008).

## Ce am aflat (cercetarea din 06.12)

- **Traseul în cvs2 nu e un obiect** [citit]. IR-ul (`src/ir/ir.ts`) e un program de mișcări în coordonatele documentului,
  calculat de `programDinDocument` / `programFoii` (`src/jobs/calculCam.ts`, în workerul CAM) din foaia activă, la fiecare
  export, la „Arată traseul” (T) și pentru vederea 3D; documentul ține doar operațiile pe piese (rolul, freza, adâncimea,
  sensul…). Nimic din program nu se păstrează între două calcule.
- **Fiecare instanță se calculează în lume** [citit, `src/cam/job.ts`]: o piesă pusă de mai multe ori (ADR 0210 §2), mutată,
  rotită (Transformare, ADR 0052–0053), oglindită (ADR 0054) sau copiată în rețea, pe cerc sau pe curbă (ADR 0061, 0066) își
  primește traseul calculat din nou, cu matricea ei: exact, cu toate regulile (urechile, degajările, intrările, verificarea
  vecinătății, `catFoaia`). Pe o parte, sub o matrice care oglindește, partea frezei se inversează (`oglindit: oglindeste(...)`,
  ADR 0037 §3), deci **sensul de tăiere rămâne cel cerut** (urcarea rămâne urcare, ADR 0027): oglindirea piesei nu e oglindirea
  literală a traseului.
- **Transformarea exactă a unui program există deja, o dată** [citit, `src/ir/montaj.ts`, `src/post/post.ts`]: montajul e o
  afinitate document → mașină, aplicată doar de post, iar o oglindire (determinant negativ) inversează sensul arcelor G2 / G3.
  Azi e doar o translație (colțurile, centrul, ADR 0291 §6).
- **„Unirea”** [citit]: programul unei foi e deja unul singur, cu operațiile grupate pe freză (ADR 0084, `grupeazaPeScula`) și
  ordinea automată sau de mână (ADR 0133, „Ordinea tăierii” din fereastra exportului); foile identice ies o dată, cu `×N`
  (ADR 0210 §5).
- **Ce lipsește, de fapt** [dedus]: (1) un loc pe traseu din care să faci aceste lucruri: azi le faci pe desen, iar traseul
  urmează; (2) refolosirea calculului: o piesă pusă de 40 de ori (sau un relief, un V-carve) se calculează de 40 de ori;
  (3) un traseu mutat față de desenul lui (desenul rămâne, traseul pleacă) și oglindirea literală; (4) repetarea programului pe
  masa mașinii, dincolo de foaie.
- **ArtCAM** [din memorie, de verificat pe documentația din `PlanNou-CNC`, doar ca referință funcțională]: panoul traseelor
  are „Transform Toolpaths” (mutare, rotire, oglindire, copii în bloc sau pe cerc, pe traseele alese) și „Merge Toolpaths”
  (traseele cu aceeași freză într-unul singur). Un traseu transformat acolo nu se mai recalculează din vectori.
- **Profilul mașinii nu știe cursa mesei** [citit, `src/ir/masina.ts`]: doar pașii, vitezele și accelerațiile (`$100`–`$123`);
  `$130`–`$132` nu se citesc. Deci „iese de pe masă” nu se poate judeca azi.

## Decizia

### 1. Traseul se transformă prin piesa lui (varianta a, recomandată)

„Transformarea traseului” e transformarea piesei care îl poartă, făcută din locul traseului. Cu „Arată traseul” pornit, un
clic pe o linie a traseului alege piesa (instanța) căreia îi aparține (eticheta `element` din IR), iar bara traseului are
**Mută**, **Rotește**, **Oglindește**, **Copiază** (rețea, cerc, „Încă…”: comenzile de azi) și **Ordinea** (fereastra
exportului, la rândul lui). Comenzile sunt cele existente (`document.transforma`, `document.copiaza-in-retea`, copiile legate),
deci traseul nou e recalculat exact, cu toate regulile; nimic nou în document.

- **Mutarea, rotirea, copierea** (doar rigide: translație, rotire, oglindire, fără scalare): traseul nou e, pe hârtie, chiar
  transformarea celui de dinainte (§5, proba 1).
- **Oglindirea păstrează sensul de tăiere** (urcarea rămâne urcare), cum face azi oglindirea piesei; traseul oglindit nu e
  imaginea literală a celui vechi: ordinea pe buclă e inversă, iar intrările, rampele și urechile se pun din nou pe drumul
  nou. Se spune lângă buton.
- **Copiile care se suprapun** (traseele a două copii se ating sau o freză ar intra în altă piesă): refuzul de azi al
  exportului (regiunea păstrată, ADR 0026 §2), spus și la copiere, ca avertisment; **o copie care iese din foaie**: avertismentul
  de azi al ieșirii din foaie (felia 1.10, `BRIEF.md` §16.3).

### 2. Calculul se refolosește între copii (doar viteza, fără nimic vizibil)

Două instanțe ale aceleiași piese, cu aceleași operații, care diferă doar printr-o mișcare rigidă **fără oglindire**, au
același traseu, mutat. Workerul CAM calculează o dată (în sistemul piesei) și pune pentru fiecare copie programul transformat
exact (punct cu punct, centrele arcelor cu el, sensul arcelor neschimbat). Se refolosește doar ce nu depinde de vecini:
o operație care citește foaia (urechile „unde ține”, banda unei perne, încrucișările între piese, `verificaBanda`) se
calculează pe fiecare copie, ca azi. **Proba:** programul cu refolosire = programul de azi, la 1e−9 mm pe coordonate, pe tot
corpusul CAM cu copii rotite la unghiuri oarecare; fără copii, octet cu octet.

### 3. „Unirea” e ordinea de azi

„Unește traseele” = traseele cu aceeași freză tăiate unul după altul, fără schimbarea sculei între ele: e gruparea pe freză
(ADR 0084) și „Ordinea tăierii” (ADR 0133). Felia adaugă doar, în bara traseului, „Unește cu freza lui” (trimite rândurile
alese unul lângă altul în „A mea”) și spune în manual unde e unirea. Fără mișcări noi între trasee (o legătură fără ridicare
între două operații ar trece prin material neverificat).

### 4. Variantele lăsate owner-ului

- **b. Traseul separat de desen:** pe operație, o listă de transformări (`transformari: [{ matrice }]`), deci traseul
  tăiat în altă parte decât desenul, sau de mai multe ori fără copii ale desenului; oglindirea la alegere literală (urcarea
  devine opoziție, spus) sau cu sensul păstrat. Cere o schemă nouă; refolosirea din §2 ar fi aceeași.
- **c. Repetarea programului pe masă:** în fereastra exportului, „Repetă pe masă” (rânduri × coloane cu pasul, sau o listă de
  decalaje și rotiri), ținut în proiect pe foaie: același program tăiat pe mai multe foi prinse pe masă, cu toate copiile
  unei freze înaintea schimbării sculei. Cere o schemă nouă și cursa mesei (`$130`–`$132` citite din `$$`, sau scrise), ca
  ieșirea de pe masă să se refuze, nu doar să se spună.

## Feliile

| Felia | Ce face | Mișcă mașina |
|---|---|---|
| 10.5↑a | Oracolul transformării pe IR (§5, probele 1–3) și refolosirea calculului între copii (§2), fără nimic vizibil | da (programul copiilor) |
| 10.5↑b | Bara traseului: clic pe traseu alege piesa; Mută, Rotește, Oglindește, Copiază, „Unește cu freza lui”; avertismentele | nu (comenzile de azi) |
| 10.5↑c | Fișa plăcii 10, partea traseelor: traseul oglindit față de x = 150 și rotit 90°, cotele prezise de oracolul simulării | — |
| 10.5↑d / e | Nu se fac: owner-ul a ales a (§4 b și c rămân în afara lui v1) | — |

## Proba (înaintea codului)

1. **Pe hârtie:** un dreptunghi 80 × 50 cu profil exterior Ø6 (urcare), copiat cu translația (120, 0), rotit cu 90° în jurul
   (150, 100) și oglindit față de x = 150: fiecare mișcare a copiei = transformarea mișcării originalului (translația și
   rotirea: punct cu punct; arcele, centrul transformat, sensul păstrat); oglinda: aceleași puncte ca imaginea, parcurse invers,
   cu sensul arcelor păstrat (G2 rămâne G2 pe buclă). Pasul pe trecere și adâncimea, neschimbate.
2. **Invariantele, pe programul exportat** (oracolele de azi: poarta, buzunarul, simularea): niciodată mai adânc decât pasul;
   freza nu intră în piesă; sensul de tăiere al fiecărei operații, același în copii (inclusiv în oglindire).
3. **Fără transformări, programul octet cu octet** (corpusul CAM, aurul plăcilor 1, 2, 4, 11, 16, 17, 18, al atelierelor).
4. **Otrăvurile** pe refolosire (copie oglindită luată din cache, centrul arcului netransformat, sensul arcului inversat,
   operația care citește foaia refolosită) și pe bara traseului.

## Întrebările pentru owner (răspunse pe 06.12: 1a, 2a, 3a, 4a)

1. **Ce înseamnă „transformarea traseului” pentru tine?** **a (recomandat):** prin piesa lui, din locul traseului (§1), cu
   refolosirea calculului (§2): nimic nou în document, rândul de prag închis cu ce există plus bara traseului. b: traseul
   separat de desen (§4 b, schemă nouă). c: repetarea programului pe masă (§4 c, schemă nouă și cursa mesei). Se pot și
   combina (a acum, b sau c mai târziu).
2. **Oglindirea:** **a (recomandat):** sensul de tăiere păstrat (urcarea rămâne urcare), cum oglindește azi piesa. b: și
   oglindirea literală, la alegere, cu urcarea devenită opoziție, spusă.
3. **Unirea:** **a (recomandat):** ordinea de azi (gruparea pe freză și „Ordinea tăierii”), plus „Unește cu freza lui” din
   bara traseului. b: trasee legate fără ridicare între ele (cere verificarea drumului prin material; o felie a ei).
4. **Copiile care se ating sau ies din foaie:** **a (recomandat):** ca azi: atingerea refuzată la export și spusă la copiere,
   ieșirea din foaie spusă (avertismentul din bara de jos). b: ambele refuzate la copiere.

## Ce am respins

- **Un traseu ținut în document** (programul calculat salvat și transformat ca obiect): ar dubla sursa de adevăr (ADR 0008),
  ar rămâne în urmă la orice schimbare a desenului și ar sări peste regulile care citesc foaia.
- **Scalarea traseului:** nu e o mișcare rigidă: diametrul frezei nu se scalează, deci traseul scalat ar tăia altă formă;
  scalarea rămâne a desenului.

## Se redeschide dacă

- owner-ul alege b sau c (§4);
- refolosirea calculului (§2) nu dă programul de azi pe corpus, la 1e−9 mm;
- cursa mesei intră în profilul mașinii (atunci ieșirea de pe masă se poate refuza).

## Implementarea (10.5↑a, 06.12)

- **Ce se refolosește:** doar profilul (decalarea conturului, `profil`), în `src/cam/refolosire.ts`, legat în `src/cam/job.ts`.
  Cheia e piesa, elementul, operația și parametrii profilului; o copie ia profilul ținut, transformat, doar dacă relația
  dintre matricele elementelor e o rotire cu translație (fără oglindire, fără scară) și dacă conturul ei în lume e chiar
  conturul ținut transformat, vârf cu vârf (la 1e−9 mm, bulge-ul la 1e−12). Garda prinde biarcele altfel tăiate ale unei
  cubice și plăcuțele cu alt text; o adâncime sau o freză schimbată o deosebește cheia (parametrii profilului), nu garda. Degajările, intrările, urechile, încrucișările, regiunea păstrată
  rulează pe fiecare copie, peste profilul transformat, ca înainte.
- **Nu se refolosesc încă:** V-carve-ul, teșirea, textura, buzunarul (buzunarele de aceeași adâncime sunt unul singur, peste
  piese). V-carve-ul (Delaunay pe eșantioane) poate alege alt triunghi la puncte conciclice sub o rotire, deci n-ar da
  recalculul la 1e−9 mm: se judecă într-o felie a lui, dacă viteza o cere.
- **Proba** (`test/unit/trasee.transformare.test.ts`): pe hârtie, copia mutată, cea rotită cu 90° în jurul (150, 100) și cea
  oglindită față de x = 150, segment cu segment; refolosirea față de recalcul, la 1e−9 mm, pe tot corpusul CAM cu fiecare
  instanță pusă încă de două ori, la 37° și la 211,5°, și pe doi gemeni ai aceleiași piese cu operații diferite; fără copii,
  același rezultat cu refolosirea pornită și oprită; pe corpus, profilele refolosite se și numără (un contor în locul lui `true`),
  ca o gardă care le-ar refuza pe toate să nu treacă. Otrăvurile `test/otravuri/10.5a.py`: 11 / 11, cu F11 (matricea
  elementului) și F12 (sensul arcelor inversat), adăugate după recenzia 47661778360. Din „Proba” 4: centrul arcului nu e ținut
  (arcul e bulge-ul dintre două vârfuri, deci centrul vine din punctele transformate: F06), oglinda luată din memorie e F01, iar
  o operație care citește foaia nu trece prin memorie (se refolosește doar profilul; F10 prinde cheia).
- **Rotunjirea, deci oprită implicit:** la 1e−9 mm, o coordonată care cade exact pe jumătatea ultimei zecimale a postului
  (0,0005 mm) poate ieși rotunjită în partea cealaltă. Pe placa 11 (freza Ø3,175, raza 1,5875), ramele ar avea 167 de linii
  mutate cu 0,001 mm; în corpusurile de lipire 2.3a–2.5c (338 de documente, câteva cu copiile aceleiași piese), 5 programe
  diferă cu 3e−14 mm în IR, iar amprentele lor fixate de sesiunea independentă (`poarta-cale.octeti.oracol.test.ts`, 417570d)
  nu mai ies. Refolosirea e deci oprită implicit (`refolosire = false` în `programDinDocument`): programul de azi, octet cu
  octet, peste tot. Pornirea ei (cu amprentele și aurul refăcute) e întrebarea 5, pentru owner.

### Întrebarea 5 (după 10.5↑a)

5. **Refolosirea calculului, cu rotunjirea în partea cealaltă la 1e−9 mm?** **a (recomandat):** rămâne oprită: câștigul e doar
   viteza decalării (ieftină față de V-carve și buzunar), iar prețul ar fi programe schimbate cu 0,001 mm la jumătatea
   zecimalei și amprente fixate de o sesiune independentă refăcute. b: pornită, cu aurul plăcii 11 și amprentele 417570d
   refăcute.

## Implementarea (10.5↑b, 06.12)

- **Clicul pe traseu** (`src/app/traseuAlegere.ts`, pur, adus la cerere cu primul traseu arătat): cea mai apropiată mișcare
  de tăiere (G1, G2, G3; nu G0), la cel mult toleranța clicului (4 px), exactă pe linie și pe arc, dă elementul etichetei ei,
  deci instanța foii. O schimbare a sculei rupe drumul (poziția nu se mai știe). La clic, ordinea e: un contur de lângă
  punct, apoi traseul, apoi forma în care cade punctul (`selectie.la-punct`, cu `traseuLa` în context). Modulul editării
  trece un clic pe traseu la pânză, ca pe o formă (altfel ar porni cadrul selecției).
- **Bara traseului** (în modulul editării, sub bara selecției, în locul `#loc-bara-traseu`, doar cu traseul arătat):
  **Mută** pune unealta Transformare; **Rotește 90°** e `document.transforma` (rotire, față de ancoră); oglindirea, cea de azi
  (`oglindeste`, Shift+H / Shift+V); **Copiază…** deschide panoul de copiere (rețea, cerc, curbă); **Unește cu freza lui**
  scrie rangurile prin `document.aplica-operatii`. Nota „Oglindirea păstrează sensul de tăiere” stă în bară, la vedere.
  Nimic nou în document; traseul arătat se calculează din nou singur după fiecare schimbare (ADR 0112 §8).
- **Unirea** (`src/model/unireFreza.ts`, pur): pe ordinea de acum a foii (`ordineTaieturi`), fiecare operație a piesei trece
  imediat după ultima operație a foii cu aceeași freză (numărul T și diametrul, ca `grupeazaPeScula`) **din aceeași clasă**
  (interioarele, pe linie, exterioarele, despărțirile) și niciodată înaintea operațiilor deja puse ale piesei ei (recenzia
  47672564311): un exterior nu trece înaintea unei găuri din el. Una fără pereche rămâne după vecina ei de dinainte. Rangurile 0 … n−1 se scriu pe toate operațiile foii, ca la Exportă în „A mea”. Refuzurile: piesa fără
  trasee pe foaie, nicio altă tăietură cu freza ei (în clasa ei), deja unită (ordinea nouă n-ar avea mai puține schimbări de
  sculă decât cea de acum; felia 10.5↑b-2, după recenzia sesiunii principale pe `03163ec`: înainte, doar o ordine identică era
  „deja unită”, deci două găuri cu aceeași freză, deja vecine, își schimbau locul și rangurile se scriau pe toată foaia).
- **Avertismentele** sunt cele de azi: copiile care se ating dau refuzul traseului (semnul de jos), cele care ies din foaie,
  avertismentul ieșirii din foaie.
- **Locul barei:** pânza măsoară bara traseului și urcă bara selecției cu înălțimea ei, ca bara de jos să n-o acopere;
  lățimea măsurată o ține în pânză. Fără bara traseului, locul e cel de azi. Pe telefon nu se desenează (ADR 0250 §7).

## Implementarea (10.5↑c, 06.12)

Fișa plăcii 10, partea traseelor (`docs/etape/placa-10.md`): un L de 70 × 60 cu o gaură Ø12, pe MDF 18 de 300 × 200, cu freza
plată Ø6 la 2: originalul în (30, 110), oglinda față de x = 150 (piesa ei, cu reflexia în rădăcină, ca după Oglindește
orizontal) și rotitul cu 90° în (180, 20). Generatorul și fișierul de aur în `test/placi/placa-10/`; cotele prezise de oracolul
simulării celulă cu celulă, la 0,25 mm, față de modelul pe hârtie (șanțul de 6 în afara L-ului, cu racordul de rază 3 în colțul
dinăuntru al nișei, și gaura), în `test/unit/placa10.test.ts`; bucla conturului merge orar pe toate trei locurile (urcarea
păstrată, nu oglinda literală). Din 10.5↑b-2: „niciodată sub țintă” și nimic tăiat în afara celor trei locuri, pe
toată foaia; nicio coborâre mai repede decât plonjarea (300); timpul fișei, 4 min 12 s, egal cu estimarea pe GRBL 1.1h din
fabrică (acolo viteza maximă e 500 mm/min, deci avansul de 1 000 nu se vede în timp: cronometrul owner-ului se compară cu
estimarea pe `$$`-ul lui). Restul plăcii etapei 10 (curba în arce, decuparea) se adaugă în aceeași fișă, cu feliile lor.

## Precizarea din 02.01 (felia 28.9↑g-9)

Dubla recenzie a lui 28.9↑g-8 a găsit că „Unește cu freza lui” putea face nesigură o ordine automată sigură, fără să refuze:
rangurile țin toate tăieturile unei operații împreună, deci o operație cu tăieturi pe mai multe niveluri (rolul „exterior” pe o
ramă și pe insula din gaura ei, o gaură a ramei și gaura insulei în aceeași operație) își pierdea nivelurile, iar judecata, pe
operații, vedea încălcarea ca „existentă”. Acum unirea cere ordinea programului cu rangurile noi (`ordineTaieturi` pe documentul
nou) și o judecă **pe tăieturi**, față de ordinea de acum: refuză dacă aduce o tăietură nouă după gaura prin foaie care o
cuprinde (`unire-gaura`) sau un exterior nou înaintea unei alte tăieturi a aceleiași instanțe (`unire-exterior`). Judecata e pe
ordinile reale, deci ține și dacă ele s-au socotit cu niveluri lipsă; ce trebuie complet sunt cuprinderile ei. Cu bugetul cuprinderilor (ADR 0133) sau al perechilor (50 000 000 de comparații) terminat, nu
scrie nimic (`unire-nejudecata`). Alternativa, refuzul oricărei operații cu tăieturi pe niveluri diferite, e mai aspră decât
trebuie (o unire care ține ordinea sigură pe tăieturi ar fi refuzată), deci n-a fost aleasă. Probele: `test/unit/pieseInGauri.g9.test.ts`
(reproducerile recenziei, cu programul scris și poarta, și martorul unei uniri sigure care se face).
