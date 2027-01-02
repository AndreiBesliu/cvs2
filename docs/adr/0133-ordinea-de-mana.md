# ADR 0133: Ordinea de mână a operațiilor

**Starea:** acceptat pe 03.11.2026. Felia 5.9↑, adusă din etapa 5 în etapa 3, fără mașină. Întrebarea: „Repar întâi tăcerea de
pe Ctrl+G, apoi pornesc reordonarea de mână?”. Răspunsul: „Da, pornește”. La schița cu trei planșe, „continua”, cu cele patru
recomandări. **Rândul din prag:** „Ordinea operațiilor și a vectorilor; câte un fișier separat pe sculă”
(`ACOPERIRE-ARTCAM-DESKPROTO.md`). Cu felia asta, partea rămasă (reordonarea de mână a operațiilor) e făcută, deci rândul devine
**făcut**, cu placa etapei 5. **Urmează:** ADR 0084 („Ordinea e automată … reordonarea de mână a operațiilor rămâne în rândul de
prag”). **Documentul:** v19.

**Problema.** Ordinea programului e automată (ADR 0025, 0037 §8, 0084): întâi interioarele, apoi liniile, la urmă exterioarele
și despărțirile foii; în fiecare clasă, operațiile se grupează pe freză. Ordinea asta e sigură, dar nu e mereu cea pe care o vrea
atelierul. Uneori o piesă trebuie terminată înaintea alteia. Alteori o gravură trebuie tăiată la urmă, sau ordinea frezelor
trebuie să urmeze raftul. ArtCAM și VCarve lasă omul să mute operațiile în listă. Ordinea listei e cea a fișierului.

## Decizia

**1. Documentul v19.** Câmpul opțional `rang?: number` pe operație, un întreg în [0, 100 000] (plafonul operațiilor). Dacă nicio
operație a pieselor de pe foaie n-are rang, ordinea e automată, exact ca în v18. Altfel, foaia e în ordinea omului. Migrarea
v18 → v19 schimbă doar numărul. Un document marcat v18 cu un câmp propriu `rang` pe o operație e refuzat: v18 nu-l cunoaște.
Oracolul documentului trece la v19. Câmpul intră în corpusul de aur (ADR 0121) ca adăugirea versiunii 19.

**2. Ordinea tăierii** (`ordineTaieturi`, `src/model/lume.ts`). În ordinea automată, rezultatul e cel de azi:
`grupeazaPeScula(taieturiFoaie(doc))`. În ordinea omului, aceeași listă se sortează stabil după rangul operației fiecărei
tăieturi. O operație fără rang vine după toate cele cu rang. Pe ranguri egale (o copie a unei operații) și între cele fără rang
rămâne ordinea automată. Regulile regiunilor nu se schimbă:
- V-carve-urile unei piese dintr-o instanță, cu aceleași valori (freza, adâncimea, pasul, sensul, fundul plat), se sapă ca o
  singură regiune, la prima lor tăietură din ordine (ADR 0090, precizarea din 5.8↑b);
- buzunarele nu se unesc: fiecare buzunar se taie la locul lui, iar o insulă (ADR 0073) n-are traseu, o ocolește buzunarul care
  o cuprinde.

Schimbările de freză urmează ordinea, deci pot fi mai multe decât în ordinea automată. La fișierele separate pe sculă (ADR 0084),
fiecare șir cu aceeași freză e un fișier, numerotat în ordine.

**3. Fereastra exportului.**
- **Ordinea tăierii:** „Automată” (implicit) sau „A mea”, două butoane apăsabile.
- **Rândurile:** stau în ordinea în care se taie, cu numărul lor (coloana `#`).
  - În „Automată”, ordinea e cea a documentului la deschidere. O schimbare de latură sau de freză în fereastră o reface la
    export (nota de sub comutator o spune).
  - În „A mea”, fiecare rând are un mâner de tras și săgețile Sus / Jos. Lista pornește din ordinea automată. „Înapoi la ordinea
    automată” o readuce.
- **Rândurile legate:** V-carve-urile aceleiași piese, cu aceleași valori, arată „cu N”. Ele se sapă odată cu rândul N, primul
  dintre ele din ordine.
- **Riscul**, doar în „A mea”: exteriorul unei piese poate veni înaintea unei alte operații (interior, linie, buzunar, V-carve,
  găurire) a aceleiași piese sau din interiorul ei. Un dreptunghi și cercul desenat în el sunt piese separate, dar cercul stă pe
  placa pe care o decupează dreptunghiul. „Din interior” înseamnă: primul punct al operației stă într-un contur închis al
  exteriorului, oricare, deci și într-o gaură a lui (`cuprinse`, `src/model/ordine.ts`). O despărțire a foii poate veni
  înaintea altei operații. În aceste cazuri, piesa se poate desprinde înainte să fie gata. Avertismentul numește rândurile, câte
  unul pe piesa exteriorului, iar Exportă cere bifa „Taie în ordinea mea”. Bifa se șterge la orice mutare.
- **Exportă** scrie rangul pe fiecare operație a pieselor de pe foaie, 0 … n−1 în ordinea omului, sau îl scoate în „Automată”.
  Scrierea are loc odată cu celelalte valori, într-un singur pas. Fereastra redeschisă arată ordinea scrisă.

**4. Celelalte comenzi.**
- **Copiile** (duplicarea, rețeaua, degruparea, gruparea) păstrează rangul. Copiile au același rang, deci între ele rămâne ordinea
  automată.
- **O operație nouă** (o formă desenată, un import, un text) n-are rang. În ordinea omului, ea vine la capăt.
- **Rolul aplicat** (`document.rol`, de bază sau personalizat) păstrează locul piesei. O operație nouă primește rangul operației
  vechi cu același id; dacă nu există, primește cel mai mic rang al piesei.
- **Rolul personalizat** nu ține rangul (ca despărțirea, ADR 0114).

**5. Același program peste tot.** Traseul de pe pânză, timpul, animația, simularea și vederea 3D citesc ordinea din document,
deci după Exportă arată ordinea omului.

## Probele

- **Pe hârtie** (`test/unit/ordine.test.ts`). Trei piese: A, cu un exterior și o gaură; B, cu un exterior; C, cu o linie pe T2.
  - Ordinea automată: gaura A, linia C (T2), apoi exteriorul A și exteriorul B (T1); două schimbări de freză.
  - Cu rangurile B = 0, A-exterior = 1, A-gaură = 2, C = 3, programul taie în ordinea asta, cu schimbările de freză numărate.
  - Rangurile egale și operațiile fără rang păstrează ordinea automată.
  - Două V-carve-uri ale aceleiași piese, cu aceleași valori, se sapă la primul. Buzunarul cu insulă rămâne neschimbat.
  - Un document fără rang dă programul de azi, octet cu octet: corpusul CAM și plăcile.
- **Ușa v19 și migrarea:** rangul 0 și 100 000 trec. −1, 100 001, 1,5, „1” și NaN sunt refuzate. Un v18 cu `rang` e refuzat.
  Oracolul independent (`test/oracles/document.ts`) are aceleași frontiere, pe hârtie. Corpusul de aur are versiunea 19.
- **Rolul:** aplicat în ordinea omului, piesa își păstrează locul. Rolul personalizat salvat n-are rang.
- **Fereastra, pe hârtie** (`test/unit/ordineExport.test.ts`): ordinea de la deschidere, mutarea, rândurile legate și riscurile
  (pe aceeași piesă, din interior, despărțirea). Cuprinderea (în gaură, afară, aceeași piesă, bugetul), în
  `test/unit/ordine.test.ts`.
- **E2e** (Edge), în fereastra exportului:
  - comutarea, săgețile și tragerea; avertismentul, bifa și exportul;
  - programul descărcat, în ordinea omului;
  - fereastra redeschisă, cu ordinea scrisă; „Înapoi la ordinea automată” scoate rangurile;
  - V-carve-urile legate, cu „cu N”.
- **Mutațiile țintite:** în jurnalul feliei (`docs/etape/etapa-03.md`, 5.9↑).

## Precizarea din 26.12 (felia 28.9↑g)

Bifa ordinii riscante se șterge, ca până acum, la orice mutare, și în plus când se schimbă lista riscurilor văzute (o latură
schimbată după bifă aduce un risc nou): bifa ține riscurile, cu ordinea în care stau, ca bifele turației, plăcuțelor și ieșirii
din foaie. Ordinea „A mea” a foii active trece în „Toate foile” și înapoi (ADR 0291, „Implementarea 28.9↑g”). Cu „Toate
foile”, „A mea” pornește din listele automate puse în ordinea globală (ADR 0291, „Implementarea 28.9↑g-6”), ca rangul piesei,
unul pe toate foile, să nu aducă un conflict fără nicio mutare.

## Precizarea din 27.12 (felia 28.9↑g-7)

Dubla recenzie a lui 28.9↑g-6 a arătat că limita de mai jos („un exterior tăiat înaintea exteriorului unei piese din el”) numea
greșit cazul care contează: o piesă așezată în golul alteia stă de fapt în **gaura prin foaie** a ramei (un profil pe interior,
cel puțin cât foaia), iar ordinea automată tăia gaura (un interior, clasa 0) înaintea exteriorului piesei din ea (clasa 2). Gaura
eliberează bucata, deci piesa se decupa dintr-o bucată desprinsă: o greșeală de siguranță, nu doar a riscului spus.

- **Ordinea automată** (`taieturiAutomate`, `src/model/ordineTaieturi.ts`): tăieturile contractului, sortate stabil după câte
  găuri prin foaie ale altor instanțe cuprind instanța lor, descrescător (`cuPieseleInainteaGaurilor`,
  `src/model/pieseInGauri.ts`), apoi grupate pe freză în fiecare clasă; despărțirile foii rămân la urmă. Unde stă o instanță o
  spune primul punct al conturului primei ei tăieturi cu contur, ca la cuprindere. Fără piese în găuri, lista e exact cea de
  dinainte, deci programul, octet cu octet (corpusul CAM, aurul plăcilor, toate posturile). Pe corpusurile de lipire se schimbă 6
  programe din 338 în fiecare din patru familii (intrările, intrările cu rampă, rampa, urechile): cele cu un cerc în gaura altui
  cerc; al șaptelea document cu piesă în gaură e refuzat, ca înainte, de regiune.
- **Riscul pe „A mea”** (`riscuri`, felul `gaura`): o gaură prin foaie pusă înaintea unei piese care stă în ea cere bifa.
- **„Unește cu freza lui”** refuză (`unire-gaura`) o ordine care ar adăuga o piesă tăiată după gaura ei.
- **Oracolul**: poarta are invarianta 15 (o etichetă a unei instanțe după eticheta unei găuri prin foaie care o cuprinde,
  `test/oracles/gauri.ts`), iar ordinea §8 a căilor deschise e amendată la fel (`ordineCuGauriO`).
- **Bugetul** cuprinderilor din fereastră (5 000 000 de vârfuri) nu se mai termină tăcut: fereastra spune lângă ordine că
  riscurile pot lipsi. Bugetul ordinii automate e același; peste el, cuibăririle rămase nu se mai caută (practic de neatins: o
  foaie cu sute de piese și sute de găuri, după filtrul cutiilor).

## Precizarea din 02.01 (felia 28.9↑g-8)

Dubla recenzie a lui 28.9↑g-7 (Opus 5.5 și Opus 5.6) a găsit, măsurat pe G-code, trei cazuri în care promisiunea de mai sus nu
ținea, fără ca poarta să spună ceva: piesa cu mai multe elemente (primul afară, al doilea în gaură), insula din gaura aceleiași
piese (un import DXF: rama, gaura și insula, o singură piesă) și gruparea pe freză, care muta o tăietură peste granița
nivelurilor. Plus bugetul, care se termina fără semn, și pragul „prin foaie”, diferit în cod, în fereastră și în poartă.

- **Nivelul, pe tăietură**: unde stă o tăietură o spune primul punct al conturului ei, nu al instanței; găurile care o cuprind
  pot fi ale oricărei instanțe, și ale aceleiași (insula), afară de gaura pe același element. Un profil are nivelul lui; o
  operație care sapă o regiune (buzunarul, V-carve-ul, teșirea, textura, găurirea) ia nivelul cel mai mare al tăieturilor ei și
  rămâne întreagă. La fel în oracol (`gauriCareCuprindO`, pe `idLume`), în „Unește cu freza lui” (o încălcare e o pereche
  tăietură – gaură) și în fereastră (fiecare contur își dă punctul; aceeași instanță intră și ea; exteriorul unei insule din gaura
  propriei piese nu e exteriorul piesei: `insule`).
- **Gruparea pe freză** (`grupeazaPeScula`, mutată din `lume.ts` în `ordineTaieturi.ts`, deci în afara pornirii) grupează pe
  bucăți de aceeași clasă și același nivel.
- **Bugetul ordinii automate**: 50 000 000 de vârfuri ale găurilor (sub o secundă; cu 28.9↑g-7, 5 000 000, prea puțin pentru o
  gaură de 25 000 de vârfuri cu 300 de piese). Peste el, exportul spune printre avertismente că ordinea pieselor din găuri nu s-a
  putut socoti toată. Nu e un refuz: o foaie cu găuri de sute de mii de vârfuri s-ar putea altfel exporta doar fără găuri.
- **Pragul „prin foaie”** e al postului: adâncimea pe care postul o scrie cât foaia la a treia zecimală (cel mult 0,0005 sub
  grosime; `PRAG_PRIN_FOAIE`, `src/model/pragPrinFoaie.ts`), în ordine și în riscul ferestrei; oracolul îl are scris din ADR.
- **Pe corpusurile de lipire** se mai schimbă 28 de programe din 338 în fiecare din cele patru familii (insula din gaura aceleiași
  piese); celelalte 304, octet cu octet ca pe 83a007ce0. Pe documentele fără combinație ale intrărilor cu rampă, oracolul vede 105
  documente cu tăieturi în găuri, 57 de programe; restul, refuzate de regiune, ca înainte (insula prea aproape de gaură pentru
  freză).

## Precizarea din 02.01, completată (felia 28.9↑g-9)

Dubla recenzie a lui 28.9↑g-8 a găsit două lucruri importante și patru mai mici, toate reparate cu probele întâi
(`test/unit/pieseInGauri.g9.test.ts`):

- **„Unește cu freza lui” judecă ordinea reală, pe tăieturi** (ADR 0183, „Precizarea din 02.01”): cu rangurile noi, toate
  tăieturile unei operații stau împreună, deci o operație pe mai multe niveluri își pierdea nivelurile, iar judecata, pe
  operații, vedea încălcarea ca „existentă”. Se cere ordinea programului cu rangurile noi și se refuză o tăietură nouă după
  gaura care o cuprinde (`unire-gaura`) sau un exterior nou înaintea altei tăieturi a aceleiași instanțe (`unire-exterior`); cu
  un buget terminat, nimic nu se scrie (`unire-nejudecata`).
- **Cuprinderile se baleiază după x** (`gauriCareCuprind`): un punct se compară doar cu găurile a căror cutie îi cuprinde x-ul,
  iar fiecare comparație cu o cutie costă 1 în buget (înainte, fiecare punct trecea prin toate găurile și comparațiile nu se
  numărau: o ramă cu 100 × 100 de găuri ținea 40 s, acum sub o secundă, cu costul sub 2 000 000).
- **O cale deschisă e în gaura în care intră oricare parte a ei** (`puncteContur`): vârfurile ei și puncte pe fiecare segment, la
  cel mult 0,5 mm; în ordine, în fereastră și în oracol (`gauriCareCuprindO`, la 0,25 mm). O gravură care pleacă de pe ramă și
  intră în gaură se taie înaintea găurii (înainte, după primul ei punct, afară, se tăia după, peste miezul desprins).
- **Insulele întinse pe mai multe găuri** ale aceleiași operații (`ins = [c1, c2]`, câte una în fiecare gaură a lui
  `int = [b1, b2]`) sunt insule: fereastra le numără pe toate găurile rândului, nu pe fiecare, deci „A mea” nemutată nu mai cere
  bifa fără motiv.
- **Riscul insulei e al ei**: proba cere rândul care îl provoacă (otrava R7 a recenziei scăpa).
- **Bugetele**: ordinea automată și „Unește cu freza lui”, 50 000 000 (comparațiile cu cutiile și vârfurile găurilor judecate;
  la unire, și perechile exterior × tăietură); fereastra, 5 000 000 (aceeași unitate, `cuprinseFoaie`). Ordinea automată a
  rândurilor din fereastră (`ordinePasi`) spune și ea bugetul terminat, ca riscurile. Lucrarea socotește ordinea automată o
  singură dată (`taieturiAutomate`, apoi rangurile și pașii reliefului din ea). Dopurile incrustațiilor se numerotează în ordinea
  lucrării pe același document, cu același buget: peste el, exportul spune avertismentul programului foii, iar numerele sunt
  aceleași în fișiere și în vederea 3D.
- PROGRAME_SCHIMBATE

## Limitele

- **Vectorii dintr-o operație** se taie în ordinea operației (ADR 0025), afară de cei din găuri, aduși înaintea găurilor (precizarea
  din 02.01). Ordinea lor de mână vine la cerere.
- **O operație cu tăieturi pe mai multe niveluri** (rama și insula din gaura ei în aceeași operație) are un singur loc în „A
  mea”, deci orice ordine de mână are un risc, spus de fereastră; ordinea automată le taie pe rând, pe tăietură.
- **Doar prima foaie** are program (ADR 0024). Pe mai multe foi, rangul e al operației, deci același pe fiecare foaie.
- **Insula unui buzunar** nu e marcată în listă. Locul ei nu schimbă nimic, fiindcă n-are traseu.
- **Ordinea automată arătată** e cea de la deschidere. Valorile schimbate în fereastră o refac abia la export.
- **Cuprinderea** se judecă pe toate instanțele pieselor de pe foaie (felia 28.9↑g-6, `cuprinseFoaie`; înainte, doar pe prima,
  deci un cerc din a doua copie a unei plăci scăpa), și ale pieselor comune, după primul punct al fiecărui contur al operației
  (precizarea din 02.01; înainte, doar al primului): o formă care doar intersectează exteriorul poate scăpa. Peste buget (5 000 000 de vârfuri măsurate), cuprinderile rămase nu se mai caută și
  rămâne riscul pe aceeași piesă.
- **Un exterior tăiat înaintea exteriorului unei piese din el** fără o gaură prin foaie între ele (o piesă așezată peste
  lemnul altei piese, de exemplu o gravură pusă ca piesă separată) nu e judecat: exteriorul nu eliberează ce stă pe lemnul
  piesei lui decât odată cu ea. Cazul care contează, piesa din gaura prin foaie a altei piese, e reparat în ordinea automată
  (precizarea din 27.12): limita scrisă aici pe 26.12 îl numea greșit.
- **Un contur închis care doar atinge sau intersectează marginea găurii** e judecat după primul lui punct: dacă punctul cade afară,
  tăietura nu e mutată (regiunea refuză contururile închise care se ating). O cale deschisă, nu: e în gaura în care intră oricare
  parte a ei (precizarea completată din 02.01); o trecere mai scurtă decât pasul punctelor (0,5 mm), peste colțul unei găuri,
  poate scăpa.
- **Un contur închis tăiat pe linie (sau pe o parte) prin foaie** eliberează ce e în el, dar nu e socotit gaură (doar profilul pe
  interior): o piesă din el poate ieși tăiată după el; exportul avertizează deja la o tăietură pe linie prin foaie într-o piesă
  (ADR 0037).
- **Gruparea pe freză** (ADR 0084) poate pune gaura prin foaie înaintea altei tăieturi pe același element (un prag mai puțin adânc,
  cu altă freză, pe conturul găurii): tăieturile pe același element nu se judecă între ele ca piesă în gaură; o ordine de mână o
  poate schimba.
- **O piesă pusă de mai multe ori pe niveluri diferite** (o copie în gaura ramei, alta alături) are un singur loc pe operație în
  „A mea”, deci „A mea” nemutată poate fi nesigură (22 din 25 de cazuri la întâmplare ale recenziei); fereastra spune riscul de
  fiecare dată și cere bifa.
- **O piesă într-o gaură care nu trece prin foaie** (un interior sau un buzunar mai puțin adânc decât pragul „prin foaie”) nu e
  mutată înaintea ei: gaura nu eliberează nimic, deci ordinea e cea a claselor.
- **Un exterior din interiorul altui exterior** (o insulă tăiată după exteriorul ramei, o piesă peste lemnul alteia) nu e judecat
  ca risc în fereastră: în ordinea ramei, gaura dintre ele îl prinde.

## Respinse

- **O listă de chei pe foaie** (`<piesă>/<operație>`): degruparea, gruparea și rolul schimbă id-urile pieselor și ale operațiilor.
  Fiecare comandă ar fi trebuit să țină lista la zi, altfel cheile rămâneau moarte. Rangul stă pe operație și pleacă odată cu ea.
- **Mutarea doar în interiorul clasei** (interioarele rămân întâi): owner-ul vrea controlul. Riscul se spune și se confirmă.
- **Refuzul ordinii riscante:** atelierul poate ști de ce o face, de exemplu cu urechi care țin piesa. Confirmarea ajunge.
- **Ordinea scrisă imediat**, fără Exportă: fereastra scrie toate valorile la Exportă, deci ordinea urmează aceeași cale.

## Se redeschide dacă

- owner-ul cere ordinea vectorilor dintr-o operație, ordinea pe foi separate sau ordinea scrisă imediat;
- placa etapei 5 arată o problemă de ordine.
