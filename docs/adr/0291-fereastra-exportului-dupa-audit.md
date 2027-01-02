# ADR 0291: Fereastra „Exportă G-code” după audit: desenele din lucrare, viteza, greșelile pe înțeles și ce lipsea

**Starea:** acceptat pe 25.11.2026, cu toate recomandările („1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a”), la cele nouă întrebări
ale auditului ferestrei. Al doilea număr al intervalului 0290–0299, al liniei exportului (ramura `wip/28.8-export`, canalul
`export`). Completează ADR 0290; nu-l schimbă.

**De unde vine:** owner-ul a cerut, prin sesiunea principală, pe 25.11, înaintea arhivării liniei: „vreau sa le intrebi ce
pot imbunatati in zona in care au lucrat? dar, defapt, pune-le sa faca un audit complet in acest sens”. Auditul
(`docs/linii/audit-export.md`, în `main` din `ee492406`; schița: <https://claude.ai/artifact/QYhaU4zsmM9Uiu1uprV7YK>) a
parcurs aplicația construită și a comparat desenele cu G-code-ul descărcat. Are 21 de constatări, feliile 28.8↑h–m și
nouă întrebări. Răspunsurile au venit în sesiunea liniei.

## Ce a găsit auditul, pe scurt

- **Două desene nu spun ce taie programul.** Programul e corect și sigur în amândouă cazurile:
  - cu supracursa prin foaie, desenul și nota spun 3 treceri de 6 mm, iar programul taie 4 treceri de 4,575 mm;
  - găurirea cu elice e desenată ca ciocănire.

  Cauza e una de structură: interfața nu importă lucrarea (regula `interfata-prin-actiuni`), deci fereastra își rescrie
  formulele (9 funcții în `src/ui/exportDeseneCalcul.ts`).
- **Viteza:** cu 150 de piese, fereastra se deschide în 7,6–8,8 s. Are 37 487 de noduri, iar o tastă ține 90–112 ms, fiindcă
  toate fișele sunt randate deodată.
- **Frecările de la fiecare export:**
  - „T1 are două freze” la orice freză schimbată;
  - avertismentul de viteză maximă la orice program;
  - id-urile interne în refuzurile din calcul;
  - capul listei suprapus în „A mea”.
- **Ce lipsea ca funcție:** avansul, turația și Z-ul sigur pe operație; originea în centru; numele fișierului; „Toate foile”
  cu operațiile tuturor foilor; adaosul și trecerea de finisare.

## Deciziile (răspunsurile owner-ului)

1. **Ordinea (1a):** întâi 28.8↑h (desenele adevărate), apoi 28.8↑i (viteza), apoi 28.8↑j–l. Toate pornesc după ce
   16.A↑b-5 (linia frezelor, care lucrează acum în fișa operației) e în `main`.
2. **Conflictul T la o freză schimbată (2a):** butonul „Dă-i T{n}” lângă greșeală.
   - Numărul îl dă regula de azi: cel al bibliotecii cât e liber, altfel cel al unei freze identice, altfel cel mai mic liber
     (`numarPentruRand`, ADR 0300 §4).
   - Roșu doar pe câmpurile cu numărul ciocnit.
3. **Avansul, turația, plonjarea, Z-ul sigur (3a):**
   - pe o freză din bibliotecă, valorile ei de lucru (v27, `regim`), ca azi;
   - pe „Scrisă de mână”, trei câmpuri în grupul Freza al fișei (turația, avansul, plonjarea), scrise în `regim` pe freza
     operației. Fără schemă nouă: documentul le are de la v27;
   - Z-ul sigur și locul de parcare de la final stau în „Mașina și fișierul”, ca setări ale aplicației, cum stă supracursa.

   Fără valori, programul de azi, octet cu octet.
4. **Avertismentul de viteză cu setările din fabrică (4a):**
   - până când omul își lipește `$$`-ul, Rezultatul spune o notă („timpul e estimat cu setările GRBL din fabrică; lipește
     `$$` pentru timpul mașinii tale”), nu avertismentul;
   - avertismentul rămâne doar față de `$$`-ul lipit.
5. **Numele fișierului (5a):** stă în „Mașina și fișierul” și se poate schimba înainte de Exportă; Rezultatul îl arată.
   - Documentul n-are încă un nume de proiect (proiectele multiple, cu fișierul `.cvs2`, sunt o linie a lor). Deci propunerea
     de azi pornește din numele foii, iar numele proiectului intră când există.
   - Cu foaia nenumită, numele de azi rămâne (`cncvs2-<colțul>`), deci aceiași octeți și aceleași nume în probe.
   - Contractele cu nume scurte (`numeScurt`, RichAuto) își păstrează regula de 8 caractere.
6. **Originea XY0 (6a):** centrul foii devine a cincea alegere, lângă cele patru colțuri; deplasarea, mai târziu.
   - Atinge contractul montajului (`src/ir/montaj.ts`, ADR 0008: o singură transformare, aplicată doar de post), antetul
     programului citit de sender (`(origine …, Z0 …)`, `src/machine/program.ts`) și desenul XY0.
   - Colțurile de azi rămân octet cu octet. Felia mișcă mașina, deci cere proba ei pe oracole (poarta, regiunea) și pe
     emulator.
7. **„Toate foile” (7a):** lista arată operațiile fiecărei foi, grupate pe foi, editabile; Rezultatul, pe foi.
   - Vine după 28.8↑i, fiindcă înmulțește fișele, deci are nevoie întâi de randarea doar a celor văzute.
   - Programul fiecărei foi rămâne cel al documentului doar cu ea (`doarFoaia`, ADR 0210 §5).
8. **„Trimite la mașină” în Atelier (8a):** un pas scurt (originea, Z0, frezele în ordine, timpul, Trimite), cu „Arată tot”
   pentru fereastra întreagă. E a liniei aranjamentelor (ADR 0250); fereastra îi dă bucățile (vezi 28.8↑m).
9. **Adaosul lateral, trecerea de finisare, punctul de start (9a):** o felie de CAM după placa 2.
   - Întâi adaosul și trecerea de finisare pe profil, apoi punctul de start.
   - Cer un document nou: v30 sau numărul liber de atunci, dat de sesiunea principală. Vin cu ușa, migrarea, oracolul
     documentului, corpusul de aur și oracolul fizic.
   - Linia care o face o stabilește sesiunea principală.

## Feliile

| # | Felia | Ce rezolvă (constatările auditului) | Depinde de | Costul |
|---|---|---|---|---|
| 28.8↑h | Previzualizarea pe hârtie: desenele și notele calculate de stratul de acțiuni cu funcțiile lucrării (adâncimea tăiată, felul găuririi, centrele urechilor); cercul peste 2·D, greșeală în fișă, înainte de clic | 1, 2, 3 | 16.A↑b-5 în `main` | ~½ zi |
| 28.8↑i | Viteza: doar fișa văzută și vecinele ei randate, `memo`, `ContextFisa` stabil, proba de buget (150 de operații) | 4 | 28.8↑h | ~½ zi, +0,3 kB |
| 28.8↑j | Greșelile pe înțeles: „Dă-i T{n}” (2a), roșu doar unde e conflictul, id-urile din calcul traduse și „Du-mă la …”, greșeala pe câmp, nota în locul avertismentului de viteză (4a) | 5, 6, 7, 15 | 28.8↑i | ~½ zi, +0,5 kB |
| 28.8↑k | Curățenia vizuală: capul listei în „A mea”, bifele, bifa prin foaie, desenul Z0, desenul frezei în V, engleza, textele lungi | 8, 10, 11, 12, 16, 17, 21 | 28.8↑j | ~½ zi |
| 28.8↑l | Tastatura și cititorul de ecran: focusul în fișă, titlul înaintea explicației, `aria-describedby` | 13 | 28.8↑k | ~1,5 h |
| 28.8↑m | Starea ca hook (`useStareExport`) și foaia, mașina și Rezultatul ca componente, pentru Clasic, Pas cu pas și pasul scurt din Atelier (8a) | „Cât e de gata” | 28.8↑l; la pornirea lui 28.2↑, 28.4↑ sau a pasului din Atelier | ~1 zi |
| 28.8↑n | Numele fișierului (5a) | 19 | nimic din fișă | ~½ zi |
| 28.8↑o | Centrul foii ca origine XY0 (6a), cu montajul, antetul și senderul | lipsa 3 | nimic din fișă | ~½–1 zi |
| 28.8↑p | Avansul, turația și plonjarea pe „Scrisă de mână”; Z-ul sigur și parcarea (3a) | lipsurile 1 și 2 | 28.8↑j; cu linia frezelor | ~½ zi |
| 28.8↑q | „Toate foile” cu operațiile fiecărei foi, grupate (7a) | 18 | 28.8↑i | ~1 zi |

Costurile vin din duratele măsurate ale feliilor 28.8↑b–g (20 de minute – o oră fiecare, cu probele și documentele) și ale
lui 28.8↑a (3 h 20 min, carcasa).

**Ordinea:**
- 28.8↑n și 28.8↑o nu ating fișa operației, deci pot merge cât 16.A↑b-5 e în lucru. Propunerea liniei, spusă owner-ului
  odată cu acest ADR: întâi n, apoi o.
- 28.8↑h–l urmează ordinea din 1a.
- 28.8↑p și 28.8↑q vin după feliile de care depind.
- Frezele de rest fără etichete (constatarea 9) le face linia frezelor, în 16.A↑b-5.
- Numele elementelor cu punct zecimal (constatarea 14) e al liniei principale (`src/app/descriereElement.ts`).

## Ce nu se schimbă

- **Programul, octet cu octet,** pentru tot ce există azi:
  - h, i, k, l nu ating lucrarea;
  - j schimbă doar textele și o notă;
  - n schimbă numele fișierului doar când omul îl schimbă sau foaia are un nume;
  - o adaugă o alegere, iar colțurile rămân;
  - p, fără valori scrise, lasă programul de azi.
- **Schema documentului nu se schimbă** până la felia de CAM din 9a: rămâne cea de azi (v28, a reliefului; v29 e dat liniei
  reliefului pentru 18.1↑c), iar 9a ia v30 sau numărul liber de atunci.
- **Regulile ferestrei** din ADR 0290 și din `docs/linii/export.md` rămân:
  - un câmp nou își cere grupul în `GRUP_CAMP`, explicația în ambele limbi și locul în proba privirii;
  - ce nu se aplică nu apare.

## Implementarea 28.8↑n (25.11)

- **Regula numelor** stă în `src/post/numeFisier.ts`, pură, fără importuri:
  - `bazaFisier(origine)`: baza de azi, `cncvs2-<colț>`. `numeFisier`, `numeInArhiva` și numele arhivei o iau de aici, deci
    nu mai sunt două scrieri ale ei.
  - `propunereNume(numeFoaie, origine)`: numele scris al foii, fără diacritice, cu litere mici, cu liniuțe, cel mult 60 de
    caractere; fără nume (sau din care nu rămâne nimic), baza de azi.
  - `motivNume(nume)`: refuză numele gol, cel de peste 80 de caractere, caracterele oprite de sistemele de fișiere
    (`< > : " / \ | ? *` și cele de control), spațiul sau punctul la capete și numele rezervate de Windows.
  - `cuBaza(nume, origine, baza)`: înlocuiește doar baza întreagă din fața unui nume (urmată de `-`, `.` sau nimic).
    Sufixele pe sculă, ale dopurilor și ale foilor rămân, iar numele scurte (`CNCVS2.NC`, `F2X3/CV1T2.NC`) n-au bază.
- **Numele se aplică după calcul, pe firul principal** (`cuNumele` în `src/ui/actiuniExportCalcul.ts`, la cerere): fișierele,
  dopurile, programul dus în Mașina, numele din arhiva „Toate foile” și arhiva. Workerul CAM nu-l vede (`numeFisier` din
  cerere e ignorat acolo), deci octeții sunt aceiași. Nimic nou în pachetul de pornire: `App.tsx` trimite doar numele foii.
- **Fereastra:** grupul nou `fisier` în „Mașina și fișierul”, după Unități (`GRUP_CAMP`: `nume-fisier`). Câmpul
  `data-camp="nume-fisier"` urmează propunerea cât omul nu scrie în el. Sub el, `data-nume-rezultat` spune ce se descarcă.
  Un nume greșit oprește Exportă, cu greșeala în grup, punctul pe „Mașina și fișierul” și „Du-mă la …”. Pe un contract cu
  `numeScurt` (RichAuto), câmpul e oprit, iar nota spune numele controlerului. Rezultatul unui singur fișier poartă
  `data-fisier`.
- **Neschimbat:** cu foaia nenumită și câmpul neatins, cererea nu trimite nimic, deci numele de azi, octet cu octet; numele
  ales nu intră în proiect (ca supracursa).
- **Probele:** `export.numeFisier.test.ts` (4) și unul nou în `export.foi.test.ts` (arhiva, numele din ea, Mașina, aceiași
  octeți); `export.nume.spec.ts` (2 e2e). Spec-urile e2e ale exportului, 289 / 289. **Otrăvurile:** `28.8n.py`, 16 / 16.
- **Mărimea:** pornirea +0,1 kB (111,2; cu ușa 116,2, cu Atelierul 116,5 / 125), totalul +1,0 kB (885,8 / 1 000).

## Implementarea 28.8↑o (25.11)

- **Montajul** (`src/ir/montaj.ts`): `OrigineXY` = colțurile și `centru`, cu lista `ORIGINI` (colțurile, apoi centrul).
  Centrul e tot o translație, cu jumătatea foii: e = −L/2, f = −H/2, iar Z0 jos ridică programul cu grosimea, ca la
  colțuri. Transformarea rămâne una, aplicată doar de post (ADR 0008). Colțurile nu s-au schimbat: corpusurile de aur și
  amprentele plăcilor trec neatinse.
- **Antetul** spune `(origine centru, Z0 …)`. Senderul îl citește (`montajDeclarat`), iar panoul Mașina scrie lângă zero
  „Originea XY a programului: centrul foii.”. Un dop exportat cu centrul se cheamă `cncvs2-centru-dop-N` (`numeFisierDop`
  recunoaște și baza fără liniuță). Raportul foilor spune „originea în centrul foii”.
- **Fereastra:** „Unde e XY0” (titlul grupului) are în listă și „centrul foii”. În desen, punctul din mijlocul foii se alege
  la clic, cu eticheta și nota lui („XY0 în centrul foii”).
- **I / J** vin din startul deja rotunjit (strategia B a postului). Cu centrul, pot diferi de cele ale unui colț cu o unitate
  a ultimei zecimale; arcul văzut de GRBL îl judecă poarta.
- **Probele** (`montaj.centru.oracol.test.ts`):
  - transformarea, pe hârtie;
  - corpusul CAM: rând cu rând, programul cu centrul e cel al colțului mutat cu jumătatea foii, cu Z, avansurile și
    comentariile neatinse;
  - poarta, pe căi: aceleași verdicte și aceeași abatere ca pe colțul cazului;
  - oracolul buzunarului fără probleme. Martorii: programele cu centrul, citite ca din stânga-jos, sunt prinse de amândouă
    oracolele;
  - antetul citit de sender, numele și rejucarea pe emulatorul GRBL (coordonatele negative trec, 0 pierderi);
  - `export.centru.spec.ts` (2 e2e).

  Oracolele porții și buzunarului citesc centrul pe hârtie (L/2, H/2). Spec-urile e2e care deschid exportul, 313 / 313;
  unitarele, 10 462 / 0. **Otrăvurile:** `28.8o.py`, 13 / 13.
- **Mărimea:** pornirea +0 (111,2 kB), totalul +0,1 kB (885,9 / 1 000).
- **Pe mașină:** zero-ul XY se pune în mijlocul foii. Proba pe mașina owner-ului (o placă cu centrul, privită în aer întâi)
  rămâne a owner-ului.


## Implementarea 28.8↑h (25.11)

- **Rândul „pe hârtie”** (`src/app/hartieExport.ts`, `hartieRand`): ce face lucrarea cu valorile scrise într-un rând, socotit de
  fereastra conectată cu funcțiile lucrării. Fișa îl primește prin `ContextFisa.hartie` și doar îl desenează. Contractul
  (`IntrareHartie`, `HartieRand`) stă în `src/ui/exportRand.ts`.
  - **Adâncimea tăiată** (`adancimeTaiata`, în `src/cam/prinFoaie.ts`): cu bifa „și tăieturile cât foaia”, o tăietură cât foaia
    trece cu supracursa (`catFoaia`, regula pe care o folosește și `cuTaieturiPrinFoaie`), iar gaura incrustației (ADR 0175) e
    grosimea foii plus supracursa, ca `cuGauriPrinFoaie`. Rândul primește supracursa și bifa ca cererea de la Exportă: supracursa
    doar cât e pozitivă și bună, bifa doar cu ea.
  - **Trecerile** (`adancimiTreceri`, mutată din `profil.ts` în `src/cam/treceri.ts`, fără importuri) pe adâncimea tăiată:
    desenul adâncimii, nota („4 treceri de 4,58 mm, până la 18,3 mm (prin foaie, cu supracursa)” când lucrarea taie mai adânc
    decât câmpul), rampa și coborârea.
  - **Găurirea** (`src/cam/gaurireFel.ts`, fără importuri, folosit și de `traseuGaurire`): felul fiecărui cerc
    (`felGaurire`: ciocănire, elice, mic, mare) și pașii ciocănirii (`pasiCiocanire`). Diametrele cercurilor rândului
    (`OperatieExport.diametre`) vin cu `diametruCerc`, formula lui `cercInLume` din lucrare.
- **Constatarea 1:** cu supracursa 0,3 și bifa, 18 mm cu pasul 6 se arată 4 treceri de 4,575 până la 18,3, ca programul.
- **Constatarea 2:** desenul găuririi are trei feluri (`data-gaurire`): ciocănirea, elicea (din lateral: o tură pe trecere, pe
  cercul de rază (Dc − D) / 2, apoi una la fund) și „nu merge”. Câmpul ieșirii lipsește când toate cercurile sunt pe elice (cu
  o valoare greșită rămâne la vedere). Un cerc pe care freza nu-l poate găuri e greșeală în grupul Freza, cu freza cea mai
  mică bună (Dc / 2), și oprește Exportă înainte de clic, cu „Du-mă la …”.
- **Ce rămâne în fereastră, cu proba lui față de lucrare** (`exportDeseneCalcul.ts`, `export.desene.test.ts`):
  - **locurile urechilor pe schiță:** lucrarea lor (`urechiPeLaturi`, cu `laturiBucla` și `geometrieUrechi`) ar aduce în
    bucata ferestrei 1,3 kB (măsurat), pentru un desen care nu e la scară și pe care nicio regulă a lucrării nu-l schimbă;
  - **pasul lateral și coborârea:** cer motorul de contururi, care stă doar în workerul CAM;
  - **V-carve-ul și incrustațiile:** cer o operație întreagă, pe care fereastra o face abia la Exportă; vin cu 28.8↑m, când
    starea ferestrei devine un hook.
- **Neschimbat:** programul, octet cu octet (aurul plăcilor 1, 2, 4, 11 și al atelierelor, corpusul CAM): mutările din lucrare
  păstrează aceleași calcule, în aceeași ordine. Documentul rămâne v28; nimic pe server.
- **Probele:**
  - `export.hartie.test.ts` (4): adâncimea tăiată față de documentul tăiat de lucrare, pe corpusul CAM și pe foaia cu toate
    felurile, cu supracursa 0 / 0,5 / 2 și bifa sau fără (martorul cere operații schimbate); constatarea 1 până la G-code;
    felul găuririi față de `traseuGaurire` pe o grilă de cercuri și freze, cu pașii ciocănirii = mișcările lui pe Z;
    constatarea 2 față de refuzul exportului;
  - `export.hartie.spec.ts` (2 e2e): cele două constatări în fereastră;
  - `export.desene.test.ts` și `gaurire.spec.ts`, aduse la zi (găurirea pe hârtie din rând; greșeala lângă freză în locul
    refuzului după clic). Spec-urile e2e care deschid exportul, 321 / 321.
- **Otrăvurile:** `28.8h.py`, 21 / 21 (11 unitare, 10 e2e). Patru vechi, îndreptate, prinse: F01 și F02 din `12.1f-4.py`
  (regula din `cuTaieturiPrinFoaie`) țintesc acum `catFoaia`; E07 din `28.8a.py` și D01 din `28.8b.py` (copia trecerilor)
  țintesc `treceri.ts`, cu un caz nou pe hârtie pentru D01 (19,05 cu pasul 1,5875: 12 treceri, nu 13).
- **Mărimea:** pornirea +0 (111,2 kB), totalul +1,4 kB (891,7 / 1 000); bucata ferestrei +1,1 kB gzip (elicea desenată,
  greșeala găuririi, textele, modulele mici ale lucrării). Estimarea din tabel (kB ±0) nu socotise desenul elicei.

## Implementarea 28.8↑h-2 (25.11)

Reparația lui „Du-mă la …”, cerută de sesiunea principală după unirea lui 28.8↑h peste 16.A↑b-4: completul unirii a căzut la
`export.hartie.spec.ts:51` (greșeala cercului, sub marginea panoului, după clic). Reprodusă la fiecare rulare: la 1280 × 720,
panoul 71..596, greșeala 651..696.

- **Cauza:** `du(cheie, true)` aducea doar capul fișei sus și punea focusul cu `preventScroll` pe primul câmp marcat greșit.
  O greșeală de sub prima înălțime a panoului rămânea ascunsă. Pe 28.8↑h, proba trecea la limită: cu vreo 4 px ai greșelii în
  panou. 16.A↑b-4 pune în lista frezei „Scrisă de mână (ca „…”)”, iar rândul se rupe pe două (118 px), deci greșeala iese de
  tot. În plus, pe un cerc care nu se găurește niciun câmp nu era marcat greșit, deci focusul rămânea pe buton.
- **Reparația** (`DialogExport.tsx`, `du`): după capul fișei, aduce în vedere prima greșeală a fișei, adică primul grup cu un
  câmp greșit sau cu un text de greșeală. Încearcă, în ordine, trei întinderi și o ia pe cea mai largă care încape în panou (cu
  8 px margine):
  1. de la titlul grupului până la textul greșelii;
  2. câmpul și textul;
  3. doar textul.

  Derulează cât mai puțin. Când nici textul nu încape, primul lui rând vine sus. Focusul trece pe câmpul greșit, fără altă
  derulare. Diametrul frezei e marcat greșit (`aria-invalid`) cât un cerc al rândului e prea mic sau prea mare pentru ea
  (`FisaOperatie.tsx`, `gauraRea`, din rândul pe hârtie, ca greșeala).
- **Probele** (`export.hartie.spec.ts`, scrise întâi și văzute căzând):
  - greșeala trebuie să fie întreagă în partea vizibilă a panoului, după dreptunghiuri (nu `toBeInViewport`, care se mulțumește
    cu un pixel), cu focusul pe diametru, la 1280 × 720;
  - aceeași probă la 1024 × 600 și 1280 × 560, cu fontul lat, și pe telefon, la 390 × 844 și 844 × 390. Pe fiecare, cu
    biblioteca de pornire („Scrisă de mână (ca „…”)” în listă) și cu panoul derulat întâi la capăt;
  - la 844 × 300, unde greșeala e mai înaltă decât panoul, primul ei rând stă sus;
  - cu nota bibliotecii desfăcută (16.A↑b-6: „nu mai e în bibliotecă”, cu „Pune-o înapoi în bibliotecă”), la 1280 × 720 și la
    844 × 390: freza „Plată Ø12” intră în proiect pe un cerc de R10, e ștearsă din bibliotecă, apoi cercul crește la R15.
- **Peste 16.A↑b-6:** ramura are `origin/unire-2511w` adus (b-6 și 3.Tu). Ciocnirile au fost doar în listele de proprietăți
  ale ferestrei (`hartie` și `inapoi`, amândouă păstrate).
- **Peste 18.1↑c** (`origin/unire-2511x`, `f7ca20b6`): relieful scosese finisarea din tăieturile cât foaia pe vechiul `prin`
  din `cuTaieturiPrinFoaie`, iar 28.8↑h mutase regula în `catFoaia`, comună lucrării și ferestrei. Finisarea intră în
  `catFoaia`, deci o finisare cât foaia rămâne la adâncimea scrisă, cu bifa și cu supracursa, și în lucrare, și pe hârtie;
  un profil cât foaia din același document coboară ca până acum. Proba: `export.hartie.test.ts` („cu 18.1↑c: …”), văzută
  căzând fără finisarea în `catFoaia`; partea lucrării pe program o ține și proba reliefului din `finisare.program.test.ts`.
  Rândul unei finisări nu ajunge la `hartie`: e doar de citit (`FisaFinisare.tsx`), iar `peRand` îl scoate din rândurile
  fișei operației.
- **Otrăvurile:** E11–E16 în `28.8h.py`, 6 / 6. E12 (capătul de sus scăpat când nu încape) scăpase întâi; proba de la
  844 × 300 o prinde. E01 din `28.8a.py` (derularea capului fișei) e tot prinsă.
- **Mărimea:** pornirea +0 (111,2 kB), totalul +0,2 kB (893,5 / 1 000). Programul, documentul și serverul: neschimbate.
- **Găsit pe drum, în afara reparației:** pe un telefon culcat îngust (640 × 360), banda listei lasă fișelor 9 px: fereastra
  nu se poate folosi acolo. E de judecat cu 28.8↑l (privirea) sau cu aranjamentele.

## Implementarea 28.8↑i (25.11)

Constatarea 4 a auditului: pe 150 de operații, toate fișele stăteau randate una sub alta. Măsurat aici înaintea feliei (1280 ×
720, aceeași probă): deschiderea 9,7 s, 37 800 de noduri în fereastră, 150 de fișe randate, o tastă 96 ms (mediana).

- **Doar fișele din jurul panoului se randează** (`DialogExport.tsx`, `PRAG_FISE`, `fereastra`, `randata`):
  - peste 12 fișe de operații, se randează cele care ating panoul sau stau la cel mult o înălțime de panou de el, cea curentă cu
    vecinele ei și cea cu focusul (golită când focusul pleacă din panou);
  - restul își țin locul: o secțiune cu titlul și înălțimea măsurată a fișei (`data-gol`), deci lista, derularea și „Du-mă la …”
    o găsesc;
  - „Du-mă la …” randează întâi fișa (`flushSync`), apoi derulează și caută greșeala în fișa adevărată;
  - până la 12 fișe, toate rămân randate, cum erau (căutarea în pagină, probele vechi). Pragul e 12, nu 20: cu 20 de fișe
    randate, o tastă ținea ~17 ms, prea aproape de buget pe un runner mai lent.
- **Rândurile listei** (`RandListaOp`, `memo`) primesc doar ce arată (datele rândului, locul, starea tragerii) și acțiunile
  printr-un obiect stabil (`ActiuniLista`, cu funcțiile de acum puse după fiecare randare). Pe 150 de operații, lista randată la
  fiecare tastă ținea cam jumătate din timpul ei (cu lista scoasă de probă: 6,3 ms în loc de 13); `memo` a câștigat ~2 ms.
- **Fără `content-visibility` pe rândurile listei.** Încercat în felie, a fost scos după primul complet (pe `da8ef7a5`): un
  rând departe de vedere avea înălțimea 0, nu cele 3,5 rem cerute (lista de 150 de rânduri măsura 1 969 px în loc de
  12 491), iar adus în vedere o primea pe a lui, 79 px. Rândurile se mutau sub clic: cu opt lucrători pe patru procesoare,
  clicul pe un rând de departe a căzut pe listă în 4 din 64 de rulări (fără proprietate, 0 din 48). Câștigul lui la o tastă
  era sub zgomotul măsurătorii (cea mai bună tastă, 5–7 ms cu el sau fără el).
- **Fișa operației nu e `memo`, iar `ContextFisa` rămâne cum e.** Măsurat: o fișă randată costă ~0,5 ms la o tastă, iar cu
  fereastra rămân 3–5 randate. Un context stabil ar fi cerut refacerea tuturor funcțiilor lui, pentru cel mult ~2 ms. Se
  redeschide dacă 28.8↑q („Toate foile”) sau o fișă mai grea mută iar costul în fișe.
- **După felie**, aceeași probă: prima deschidere ~0,45–0,5 s (cu ~170 ms așteptarea bucății ferestrei), următoarele
  ~0,14–0,18 s, 2 667 de noduri, 3 fișe randate, o tastă 8,6–11,7 ms (mediana; cea mai bună 5,6–7,8). Pe 60 de operații,
  ~7 ms; pe 10 (toate randate), ~9 ms (măsurate cu rândurile cu `content-visibility`).
- **Probele** (`test/e2e/export.viteza.spec.ts`, scrise întâi; primele două au căzut la deschidere, cu fereastra neapărută în
  5 s):
  - 150 de operații: deschiderea sub 1 s, cel mult 6 fișe randate, sub 6 000 de noduri, o tastă sub 30 ms. Timpii se măsoară
    în pagină (deschiderea, de la clic la cadrul desenat), iar proba ia cel mai bun: din cel mult trei deschideri și din 11
    taste. Primul complet a citit deschiderea cu `expect` din Playwright, care întreabă pagina la 0, 100, 350, 850 ms…: 1 159 ms
    pentru o deschidere de sub 850, deci roșu. Cu patru probe deodată pe patru procesoare, mediana unei taste a ieșit 9–31 ms,
    iar cea mai bună 6–17: zgomotul doar adaugă timp, iar fără fereastra fișelor o tastă ținea 90–112 ms. Fiecare tastă scrie
    altă valoare: una la fel cu cea din câmp nu randează nimic, iar cea mai bună ar fi tocmai ea;
  - un rând al listei are, departe de vedere, înălțimea pe care o are adus în vedere (rândurile 20, 75, 110, 149);
  - derulată până jos, din listă, cu focusul ținut cât omul derulează departe, cu „Du-mă la …” la o greșeală departe
    (focusul pe diametru); ce s-a scris rămâne după ce fișa iese din vedere;
  - până la 12 operații toate randate, peste nu;
  - la 1280 × 2400, fișele randate sunt exact cele cerute de regulă (din dreptunghiuri), iar marginea ajunge dincolo de vecine.
- **Otrăvurile:** `28.8i.py`, 10 / 10 (pragul în ambele sensuri, fișele din jurul panoului, vecinele, focusul și golirea lui,
  marginea, fereastra nesocotită, „Du-mă la …” fără randarea fișei, `content-visibility` pus la loc pe rânduri). `memo`
  schimbă doar timpul: îl judecă măsurătoarea, nu o otravă.
- **Mărimea:** pornirea +0 (111,4 kB), totalul +0,3 kB (909,4 / 1 000). Programul, documentul și serverul: neschimbate.
- **Pragurile la care felia se redeschide** (cerute de sesiunea principală după primul complet): judecata e pe ce se numără
  (cel mult 6 fișe randate la deschidere pe 150 de operații, sub 6 000 de noduri, regula ferestrei la 1280 × 2400); ceasul e
  plasa largă, la cea mai bună încercare măsurată în pagină: deschiderea sub 1 s (cea mai bună ~0,15 s) și o tastă sub 30 ms
  (cea mai bună ~6 ms). Peste ele, felia se redeschide. Completul a trecut de două ori la rând pe `8c309846`.

## Implementarea 28.8↑j (26.11)

Constatările 5, 6, 7 și 15 ale auditului, cu răspunsurile 2a și 4a. Programul rămâne octet cu octet: se schimbă doar ce spune
fereastra și un număr T, la clicul omului.

- **„Dă-i T{n}” (2a, constatarea 5).** Lângă greșeala „T{n} are două freze”, în grupul fiecărei freze cu numărul ciocnit (freza
  operației, fundul plat, dopul, banda, frezele de rest), un buton îi dă frezei alt număr (`numarDupaConflict`,
  `src/ui/exportRand.ts`):
  - regula rolurilor (`numarPentruRand`, ADR 0114 §5), fără numărul ciocnit: numărul aceleiași freze, cât pe el stau doar freze
    identice; altfel cel mai mic liber, printre toate frezele ferestrei și ale finisărilor reliefului;
  - identitatea e cea a conflictului (`cheieFreza`: diametrul, unghiul V cu vârful plat, bila), deci mutarea nu face alt
    conflict;
  - butonul apare pe fiecare freză cu numărul ciocnit, nu doar pe cea „în minoritate”: fiecare clic face un pas (mută freza pe
    numărul aceleiași freze sau pe unul liber), iar după el conflictul se socotește din nou;
  - roșii sunt doar câmpurile (T și Ø) frezelor cu numărul ciocnit, și la frezele de rest; azi, conflictul înroșea toate
    frezele rândului (pe V-carve-ul cu fund plat, și T2 Ø3,175).
- **Greșeala pe câmp (constatarea 15).** Numărul sculei, diametrul, unghiul V, adâncimea și pasul își spun fiecare greșeala, cu
  marginile lor („Pasul: scrie un număr mai mare ca 0, cel mult 1000 mm.”), fără gruparea miilor („1.000 mm” s-ar citi un
  milimetru); roșu e doar câmpul greșit (`campuriSculaGresite`). În listă, un număr lipsă e „—” („T— Ø6 · —”), nu „ mm”. Fraza
  generală rămâne doar lângă Exportă, unde o întoarce și registrul.
- **Nota vitezei (4a, constatarea 6).** Cu setările GRBL din fabrică, avansul peste viteza lor maximă se spune ca notă, cu „Lipește
  $$ pentru timpul mașinii tale”; avertismentul rămâne doar față de `$$`-ul lipit (`data-sursa` pe rândul rezumatului).
- **Refuzurile din calcul (constatarea 7).** Înainte de afișare, id-urile din lume („e2/c1”) devin numele elementelor, ca în
  listă, iar în română numerele lucrării primesc virgula („1,000 mm”, „X 24,0”) (`motivPeInteles`, `src/ui/motivCalcul.ts`,
  pur). Lângă refuz, „Du-mă la …” aduce fișa operației primului element numit; harta element → operație o face
  `ExportConectat.tsx` (`operatiiLume`, prima operație de pe rând, în orice instanță a piesei). Textele motivelor rămân ale
  lucrării (`src/cam/`); selecția elementului pe pânză, la închidere, nu e în felie.
- **Ce rămâne nepotrivit:** numele elementelor își scriu încă numerele cu punct („dreptunghi 100.00 × 60.00”), deci un refuz
  le are lângă numerele cu virgulă ale lucrării. E constatarea 14, a liniei principale (`src/app/descriereElement.ts`).
- **Probele:** `test/unit/export.conflictT.test.ts` (5: identitatea, numărul nou, freza identică cu numărul ei curat sau ciocnit,
  niciodată numărul ciocnit, scrierea pe rând), `test/unit/export.motivCalcul.test.ts` (3) și `test/e2e/export.greseli.spec.ts`
  (5: „Dă-i T3” pe ambele fișe, cu roșul doar pe T1 și un clic care repară; greșeala pe câmp la pas, adâncime, număr, diametru
  și unghi, cu „—” în listă; nota față de avertisment, cu `$$`-ul unei mașini lente; refuzul regiunii cu numele, virgula și
  „Du-mă la …”; engleza). Trei probe vechi aduse la zi: `rezumat.spec.ts` (nota), `export.spec.ts` și `incrustatie.spec.ts`
  (numele și virgula). E2e-ul care deschide exportul: 352 / 352.
- **Otrăvurile:** `28.8j.py`, 16 / 16 (numărul nou, scrierea pe rând, butonul și grupul lui, roșul, greșeala pe câmp, „—” în listă,
  marginile fără grupare, nota vitezei, refuzul cu numele, virgula, cheia și harta elementelor).
- **Mărimea:** pornirea +0 (111,4 kB), totalul +1,1 kB (910,5 / 1 000), peste estimarea de +0,5 kB: patru părți în loc de una
  (butonul, greșelile pe câmp, nota și refuzul pe înțeles). Programul, documentul și serverul: neschimbate.

## Implementarea 28.8↑k (26.11)

Constatările 8, 10, 11, 12, 16, 17 și 21 ale auditului. Programul rămâne octet cu octet: se schimbă doar cum arată fereastra.

- **Capul listei (constatarea 8).** Rândurile listei au `flex-shrink: 0`: `min-height: 32px` al butoanelor le înlocuia minimul
  automat al coloanei flex, deci, pe o fereastră joasă sau cu „A mea” pornită, „Foaia și originea” și „Mașina și fișierul” se
  strângeau la 32 px și treceau peste rândul următor (la 1280 × 720, și în ordinea automată). Pe telefon, banda le strânge pe
  lățime, ca înainte.
- **Bifele și fundul plat (constatarea 10).** Orice bifă a ferestrei are căsuța lângă etichetă (regula `.dialog label` e o
  grilă, pentru câmpurile cu eticheta deasupra; `:where`, ca să rămână confirmările de sub fișe cum sunt). Fundul plat are
  câmpurile pe rânduri, ca freza operației: lista „Din frezele mele” pe rândul ei (și la freza operației), apoi numărul,
  diametrul și pasul; câmpul T al fundului și al dopului e îngust, ca al frezei operației.
- **Bifa „și tăieturile cât foaia” (constatarea 11).** Se arată doar cu o supracursă bună, peste 0; la 0 nu schimbă nimic, iar
  „bifată și oprită” nu spunea dacă e pornită. Alegerea omului rămâne ținută de aplicație și reapare cu supracursa.
- **Desenul Z0 (constatarea 12).** Golul incrustației doar dacă foaia are o incrustație cu pereți drepți și gaură prin foaie;
  tăietura „scrisă cât foaia” doar cu supracursa peste 0 și bifa ei; cota supracursei lângă golul care se vede.
- **Freza în V (constatarea 17).** Diametrul sub vârf, ca la freza plată, cu liniile ajutătoare din marginile conului: pe coadă,
  „Ø 3,175 mm” trecea peste „T1”.
- **Titlurile în engleză (constatarea 16).** „Cut type”, „Clearing”, „Descent” (ca eticheta câmpului; „Plunge” e una dintre
  alegerile lui) și „Rest machining”. Titlurile în română („Ce tăiere”, „Cum golește”, „Cum coboară”) au rămas, cum spunea
  auditul, la owner; pe 26.11 a ales recomandarea („da, Tăietura, Golirea, Coborârea”), într-un commit separat, după 28.8↑q.
- **Textele lungi (constatarea 21).** Peste 160 de caractere, un text arată prima propoziție și „…” (`scurtat`, `textStrans`,
  `src/ui/exportRand.ts`; o propoziție se termină cu un punct urmat de spațiu și de o literă mare, o paranteză sau ghilimele):
  - în caseta explicației, „Mai mult” / „Mai puțin” e al grupului, nu al textului: deschis, arată întregi toate explicațiile
    grupului, și pe ale câmpurilor pe care treci apoi (drumul mausului spre buton trece de obicei peste alte câmpuri, care
    schimbă textul). Butonul se vede doar într-un grup cu un text lung (`data-lung`, pus de `rezervaExplicatii`), iar caseta își
    rezervă înălțimea textelor prescurtate cât e strâns: la treaptă, ~6 rânduri în loc de 11;
  - nota ordinii automate și notele dopului au „Mai mult” al lor (`TextScurt`, `src/ui/TextScurt.tsx`). Notele dopului spun acum
    întâi ce face varianta aleasă („Fără freză dreaptă, freza în V face tot…”, „Marginile semifabricatului rămân întregi…”):
    prima lor propoziție era fișierul dopului, aceeași la toate variantele, deci prescurtarea ar fi ascuns tocmai ce se schimbă.
- **Probele:** `test/e2e/export.privire.spec.ts` (bifele pe rândul etichetei, în `ceIese`, la fiecare tăietură; câmpurile
  fundului plat pe un rând; lista cu trei operații, în ordinea automată și în „A mea”, la 1280 × 720), `export.desene.spec.ts`
  (golurile Z0, bifa și cota supracursei; cotele frezei în V, cu trei diametre), `export.texte.spec.ts` (4: treapta cu „Mai
  mult” al grupului, supracursa, notele, engleza), `test/unit/export.textScurt.test.ts` (5, pe hârtie), `supracursa.spec.ts`
  (bifa ascunsă la 0); scrise întâi și văzute căzând. Două probe ale incrustației au prins nota dopului prescurtată greșit
  (`incrustatie.spec.ts`, `incrustatieBanda.spec.ts`), de unde ordinea nouă a notelor. E2e-ul care deschide exportul: 190 / 190.
- **Otrăvurile:** `28.8k.py`, 17 / 17 (lista, bifele, fundul plat, bifa la 0, golurile și cota Z0, freza în V, prescurtarea,
  caseta, „Mai mult” al grupului și al notelor). B02 din `12.1f-4.py`, mutată pe codul nou, scăpase: proba bifei ascunse din
  `supracursa.spec.ts` trecea înainte să apară fereastra (vine la cerere); acum așteaptă întâi câmpul supracursei, iar B02 e prinsă.
- **Mărimea:** pornirea +0 (111,6 kB), totalul +0,5 kB (919,2 / 1 000). Programul, documentul și serverul: neschimbate.

## Implementarea 28.8↑l (26.11)

Constatarea 13 a auditului. Programul rămâne octet cu octet: se schimbă doar focusul și ce aude un cititor de ecran.

- **Focusul adus de listă.** Un rând al listei (Enter sau clic) și „Du-mă la …” al unui refuz din calcul duc focusul pe titlul
  fișei (`<h3 tabindex="-1">`, nu o oprire a lui Tab), deci Tab merge apoi în câmpurile ei: de pe rândul dreptunghiului, un Tab,
  nu 19. „Du-mă la …” al greșelilor duce focusul pe câmpul greșit, ca înainte (28.8↑h-2); Rezultatul adus singur după export nu
  mută focusul (`du(cheie, cum)`, `cum` = `'titlu'`, `'repara'` sau nimic).
- **Ordinea grupului.** Titlul grupului (`h4`) e acum înaintea desenului și a explicației în DOM, deci cititorul îl spune întâi;
  așezarea rămâne a grilei (`grid-template-areas`: explicația în stânga, titlul și câmpurile în dreapta). Pe telefon, titlul stă
  deasupra explicației. Fișa doar de citit a finisării și a degroșării are aceeași ordine.
- **Descrierile.** Fiecare câmp al unui grup e descris (`aria-describedby`) de explicația întreagă a grupului (o copie
  ascunsă, `[data-descriere]`, și când pe ecran e prescurtată de 28.8↑k) și de greșelile grupului; legătura o pune pasul de după
  randare (`legaDescrierile`, `src/ui/exportRand.ts`, lângă `rezervaExplicatii`), fiindcă câmpurile stau în corpul scris de fișă.
  Id-urile vin din cheia grupului (`idDescriere`).
- **Anunțurile.** `aria-live` stă doar pe greșelile grupului (`[data-greseli]`, mereu prezent, ca o greșeală nouă să se anunțe),
  nu și pe explicații, care se schimbau la fiecare mutare a mausului și a focusului.
- **Telefonul culcat (găsit la 28.8↑h-2).** La 640 × 360, cu fontul lat, banda listei lăsa fișelor 80 px. Pe un ecran îngust și
  jos (`max-height: 30rem`), banda arată doar numele, pe un rând, tăiat cu „…” (fișa aleasă îl arată întreg în titlul ei), iar
  titlul ferestrei e mai strâns: fișelor le rămân 150 px.
- **Probele:** `test/e2e/export.tastatura.spec.ts` (2: Enter și clic pe rânduri, Tab în fișă, `tabindex`; ordinea titlului și locul
  lui deasupra câmpurilor, `aria-live`, descrierile cu explicația, cu greșeala pasului și cu explicația întreagă a treptei) și
  telefonul culcat în `export.privire.spec.ts`, scrise întâi și văzute căzând. E2e-ul care deschide exportul: 193 / 193.
- **Otrăvurile:** `28.8l.py`, 13 / 13 (focusul pe titlu de la listă, de la rânduri și de la mașină, `tabindex` lipsă, „Du-mă la …” pe
  titlu în loc de câmp, ordinea grupului, `aria-live` pe explicații și lipsă pe greșeli, descrierile lipsă, fără greșeli,
  prescurtate sau cu același id, numele benzii pe două rânduri). L06 (titlul mutat în coloana explicației) scăpase: ordinea din
  DOM rămânea bună, iar proba nu se uita la așezare; acum cere și titlul deasupra câmpurilor. E04 din `28.8b.py`, mutată pe
  efectul care leagă și descrierile, prinsă.
- **Mărimea:** pornirea +0 (111,6 kB), totalul +0,3 kB (919,5 / 1 000). Programul, documentul și serverul: neschimbate.

## Implementarea 28.8↑q (26.11)

Constatarea 18 a auditului, cu răspunsul 7a. Programul fiecărei foi rămâne cel al documentului doar cu ea (`doarFoaia`, ADR
0210 §5): fereastra schimbă doar ce arată și ce scrie în document la Exportă.

- **Grupele foilor** (`grupeFoi`, `src/model/foiExport.ts`, pură). Operațiile stau pe piesă, nu pe instanță: o piesă pusă pe
  mai multe foi (o copie legată a foii, plăcuțele din CSV) are aceleași operații pe toate. Rândurile ei stau deci o singură
  dată, la prima foaie pe care e pusă (în ordinea foilor, apoi a instanțelor), cu prima ei instanță de acolo; pe foile de
  după, piesa e „comună” cu foaia ei de început. O foaie fără nicio piesă e goală.
- **Rândurile tuturor foilor** (`ExportConectat.tsx`): construirea rândurilor unei foi e o funcție (`randuriFoii`), chemată
  pentru foaia activă, ca înainte, și pentru fiecare foaie, cu elementele ei în lume (`elementeFoaie`), descrierile ei, ordinea
  ei automată și grosimea ei. Cu mai multe foi, fereastra primește un getter (`toateFoile`) care le socotește abia când omul
  alege „Toate foile”, o singură dată pe document și pe limbă. Exportă scrie, cu „Toate foile”, operațiile tuturor pieselor
  puse pe foi; altfel, ale foii active, ca înainte.
- **Fereastra** (`DialogExport.tsx`): setul văzut e al alegerii. Cu „Foaia activă”, rândurile foii active, exact ca înainte.
  Cu „Toate foile”:
  - lista și fișele au capul fiecărei foi (`[data-foaie-lista]`, `[data-foaie-fise]`), cu nota pieselor comune („Și o operație
    a pieselor de pe Foaia 1 (o schimbi acolo)”; în „A mea”: „…se taie înaintea celor de aici”) și a foii fără piese;
  - rândurile celorlalte foi intră cu valorile din document; cele ale foii active își păstrează ce a scris omul (aceleași
    chei). Greșelile, „Pe toate (N)” și golul incrustației din desenul Z0 numără doar rândurile văzute: o greșeală pe altă
    foaie oprește doar „Toate foile”;
  - ordinea e foaie după foaie: rangurile pun în ordine fiecare foaie a ei (`ordineDinRanguriPeFoi`), numerele pornesc de la 1
    pe fiecare foaie, săgețile se opresc la marginea foii, iar o tragere pe altă foaie e refuzată (`mutaRand`). Rangurile se
    scriu pe toată lista, deci în ordinea fiecărui program. Rândurile legate și riscurile se socotesc pe foaie, cu numele ei în
    față („Foaia 1: Exteriorul din rândul 1…”);
  - fiecare rând își socotește „pe hârtie” cu grosimea foii lui (`OperatieExport.grosime`): o tăietură cât foaia de 18 a foii
    1 trece cu supracursa și când foaia activă are 12;
  - schimbarea alegerii scoate rezultatul de până atunci (era al celeilalte).
- **Rezultatul pe foi:** calculul „Toate foile” ține rezumatul (timpul pe operații și pe scule) al fiecărui program
  (`FoaieExportata.rezumat`) și însemnează foaia activă (`activa`). Sub Timpul, fiecare foaie are rezumatul ei, strâns sub
  numele ei (`[data-rezumat-foaie]`); al foii active, deschis. Simularea spune că e a foii active.
- **Pe telefon,** pe bandă, capul foii e doar numele ei, pe un rând; nota stă în capul din fișe.
- **Ce nu se judecă:** riscul unui exterior al unei piese comune (rândul ei e pe foaia de început) față de o piesă din
  interiorul lui pusă doar pe o foaie de după. Riscul e un avertisment, nu o regulă a programului.
- **Probele:** `test/unit/export.grupeFoi.test.ts` (3, pe hârtie), `ordineExport.test.ts` (+2: rangurile pe foi, despărțirea
  pe foi), `export.foi.test.ts` (rezumatul fiecărei foi = al foii exportate singure, foaia activă) și
  `test/e2e/export.toateFoile.spec.ts` (6: lista și fișele pe foi, cu piesa comună o dată și numerele pe foaie; o schimbare pe
  foaia 1 intră în document, iar arhiva are programul fiecărei foi exportate singure; rezultatul pe foi; greșeala pe altă foaie;
  „A mea” doar în foaie, cu săgețile, cu tragerea și cu riscul cu numele foii; banda de pe telefon; grosimea foii pe rând).
  Scrise după cod, deci probate cu otrăvurile. E2e-ul care deschide exportul: 377 / 377; unitarele, 10 734 / 0.
- **Otrăvurile:** `28.8q.py`, 17 / 17 (12 e2e, 5 unitare). Q12 (tragerea pe altă foaie) scăpase: pe o foaie cu un singur rând,
  rândul tras în ordinea întreagă se arăta tot pe foaia lui; pe o foaie cu două rânduri, tragerea celui de-al doilea i-ar fi
  schimbat ordinea. Proba trage acum al doilea rând al foii 2 pe foaia 1.
- **Mărimea:** pornirea +0 (111,6 kB), totalul +1,7 kB (921,1 / 1 000): bucata ferestrei (rândurile și capetele foilor,
  rezumatul pe foi) și `grupeFoi`. Programul, documentul (v30) și serverul: neschimbate.

## Implementarea 28.8↑p (26.11)

Lipsurile 1 și 2 ale auditului, cu răspunsul 3a. Mișcă mașina, deci s-a probat întâi pe oracole; fără valori, programul de
azi, octet cu octet.

- **Z-ul sigur** (`ParametriExport.zSigur`, mm deasupra feței de sus a foii): o setare a aplicației, ca supracursa, între 1 și
  100 mm, implicit 5 (`src/cam/regimExport.ts`, pur, citit și de fereastră). Exportul îl pune în regimul lucrării, al foii și al
  dopurilor (`dopurileFoii` primește regimul). Minimul de 1 mm: ciocănirea găuririi urcă rapid cu 1 mm peste fundul trecerii
  de dinainte (`RETRAGERE_PARTIALA`), deci un Z sigur mai mic ar strica ordinea mișcărilor. Traseul, timpul de lângă el și
  vederea 3D rămân la 5 mm, ca la supracursă.
- **Parcarea** (`ParametriExport.parcare`): un punct în coordonatele PROGRAMULUI (față de XY0, cum îl arată mașina), cel mult
  10 000 mm pe fiecare axă. Postul (`OptiuniPost.parcare`) o scrie ca `G0 X Y` după `M5`, înaintea liniilor de final ale
  contractului: freza e deja sus, la Z-ul sigur, iar axul se oprește înainte ca mașina să plece. Nu trece prin montaj (e deja
  în coordonatele programului), doar prin unitate și zecimale. Fiecare fișier o are: pe freză, ale dopurilor, ale foilor.
  Fereastra: „Rămâne sus” (implicit, fără linie), „La XY0” (punctul (0, 0)) și „Într-un punct” (X și Y, cu semn).
- **Valorile frezei scrise de mână** (`Rand.regimMana`, `SculaOperatie.regim`): pe „Scrisă de mână”, grupul Freza are turația,
  avansul și plonjarea. Un câmp gol ia valoarea lucrării (18 000, 1 000, 300); toate goale = fără `regim` (programul de azi);
  cu unul scris, Exportă le scrie pe toate trei în `scula.regim` (v27, fără schemă nouă), prin `cuOrigine`, la locul lor dacă
  documentul le avea. Marginile, ale ușii documentului: turația un întreg în [1, 100 000], avansul și plonjarea în
  (0, 100 000]. O freză din bibliotecă își păstrează valorile ei; câmpurile apar doar fără origine. Deschisă din nou, fereastra
  le citește din document (`ExportConectat`). Regula numerelor T (`frezeRanduri`) știe turația scrisă de mână.
  Câmpurile stau într-un rând strâns (`details`), chiar sub lista „Din frezele mele”, cu un rezumat al valorilor folosite („ale
  lucrării (18.000 rot/min, 1.000 și 300 mm/min)”, cele scrise, sau „o valoare e greșită”). La vedere, sub formă, depărtau
  diametrul de greșeala de sub el: pe telefonul culcat (844 × 390, coloana câmpurilor de 210 px), cele trei câmpuri țineau
  181 px, iar „Du-mă la …” nu mai putea aduce în panou (177 px) și câmpul, și greșeala (proba din 28.8↑h-2 a căzut). „Du-mă la
  …” desface rândul când câmpul greșit e în el. Recunoașterea „Scrisă de mână (ca „…”)” (`stareOrigine`, 16.A↑b-4) cere,
  cu valori scrise, aceleași valori și frezei din bibliotecă (una fără ele contează cu cele ale lucrării); fără valori scrise,
  ca înainte (semnalat de linia frezelor).
- **Fereastra:** grupul nou `aer` („Z-ul sigur și parcarea”), în „Mașina și fișierul”, între schimbarea frezei și setări, cu
  cartonașele parcării; câmpurile frezei în grupul ei. O valoare greșită oprește Exportă, cu greșeala în grupul ei și punctul
  pe rândul fișei. Nota `export.regim` nu mai spune Z-ul sigur.
- **Senderul și antetul:** antetul nu se schimbă (senderul citește din el doar originea și Z0); programul cu parcarea se
  încarcă și rulează pe emulatorul GRBL fără pierderi, oprindu-se în punctul de parcare, la Z-ul sigur.
- **Probele** (scrise înaintea codului): `test/unit/export.zSigur.oracol.test.ts` (8: fără valori, octet cu octet, pe tot
  corpusul; Z-ul sigur schimbă doar cuvântul lui, pe tot corpusul și pe toate cele opt posturi, în mm și în inch, cu Z0 sus și
  jos; parcarea, o linie după `M5`, în fiecare fișier și în dopuri; poarta, cu verdictele de azi și cu martorul unei parcări sub
  fața foii; oracolul simulării, aceeași suprafață tăiată, celulă cu celulă; senderul și emulatorul GRBL, oprit în punctul de
  parcare; marginile), `test/unit/export.regimMana.test.ts` (6) și `test/e2e/export.regimZ.spec.ts` (2), plus proba privirii.
  Rapidul, 10 765 / 0; e2e-ul exportului, 379 / 379. Primul complet al ramurii a căzut la proba vitezei (28.8↑i): la
  1280 × 2400, marginea ferestrei fișelor ajunge dincolo de vecine doar cât o fișă e mai scundă decât panoul, iar rândul
  valorilor scrise de mână (36 px) a dus fișa (~2 230 px) peste panou (2 243 px) pe Linux. Proba merge acum la 1280 × 3200,
  cu condiția spusă înaintea aserțiunii.
- **Otrăvurile:** `28.8p.py`, 29 / 29 (21 unitare, 8 e2e).
- **Mărimea:** pornirea +0 (111,6 kB), totalul +1,8 kB (922,9 / 1 000). Documentul (v30) și serverul: neschimbate.
- **Rămâne a owner-ului:** proba pe mașină, întâi în aer (un Z sigur nou, o parcare în afara foii).

## Implementarea 28.8↑x (12.12)

Rămășița lui 28.8↑l, găsită de linia frezelor (17.D↑b-2) și lăsată liniei exportului; pornită la cuvântul owner-ului din 12.12
(„Poti sa pornesti toate sesiunile eventual cu ce recomandari au ele”), adus de sesiunea principală. Programul rămâne octet cu
octet: se schimbă doar mărimea și așezarea țintelor din listă.

- **Ținta listei.** Lista e un `nav`, deci `nav button` le dădea butoanelor ei cu 4 px mai puțin decât ținta (32 px cu mausul,
  40 la atingere), iar rândurile (`.dx-nav`) aveau minimul de 32 px. Pe telefonul culcat (640 × 360), unde banda arată doar
  numele, rândurile aveau 38 px și „Automată / A mea” 40, sub ținta de 44 px la atingere. Acum butoanele listei au ținta
  întreagă (`.dialog-export .dx-lista button`), cu orice densitate: 36 px cu mausul, 44 la atingere, 48 și 56 la densitatea
  mare (regula densității mari păstrează doar câmpurile și selectoarele).
- **Ordinea mea pe bandă.** Cu ținta întreagă, mânerul, locul și săgețile, una sub alta, făceau coloana ordinii de 119 px, iar
  pe telefonul culcat banda creștea la 136 px și fișelor le rămâneau 52 px din 360. Pe bandă (sub 48 rem), ele stau acum pe un
  rând, lângă nume, iar rândul unei operații cu mâner se lățește la 22 rem: banda rămâne de 61 px, ca în ordinea automată, iar
  fișelor le rămân 127 px.
- **Proba** (scrisă întâi, văzută căzând: rândurile de 38 px, „Automată / A mea” de 40): `export.privire.spec.ts`, pe telefonul
  culcat, aduce fiecare țintă a benzii în ecran și cere cel puțin 44 px pe fiecare latură, centrul lovit și ținta întreagă în
  bandă, în ambele ordini, apoi o treime din fereastră pentru fișe și nimic ieșit, cu ordinea mea.
- **Otrăvurile:** `28.8x.py`, 4 / 4, toate prinse de proba nouă (ținta pierdută sau scurtată cu 4 px, care pică și probele
  Atelierului cu densitate mare; coloana ordinii mele una sub alta; rândul cu mâner neîntins).
- **Mărimea:** doar CSS, în bucata de stil a aplicației; programul, documentul și serverul: neschimbate.

## Implementarea 28.9↑f (22.12): turația scrisă cu punct

Constatarea 1 din auditul din 21.12 (`docs/linii/audit-21-12.md`); pornită la „Pornește 1, 2 și 3” al owner-ului (22.12), adus
de sesiunea principală. În română, câmpul gol al turației arăta „18.000”, iar rezumatul „18.000 rot/min, 1.000 mm/min”; cine
scria ce vedea primea 18 rot/min și avansul 1 mm/min, deci `M3 S18`. Cititorul primește punctul și virgula ca zecimală în
ambele limbi, deci și „18,000” (engleza) dădea 18. **Mișcă mașina:** proba pe mașină, întâi în aer, e a owner-ului.

- **Valorile sugerate, fără gruparea miilor** (`sugestieRegim`; în fișă, `text`): câmpurile goale, rezumatul și sfatul
  etichetei arată „18000”, „1000”, „300”, în ambele limbi. Scrise cum se văd, dau exact valorile lucrării, deci programul
  câmpurilor goale, octet cu octet (proba unitară și cea din browser). Nota „s-a schimbat în bibliotecă” rămâne cu gruparea
  limbii: nu e o valoare de scris (o aplică „Ia valorile noi”).
- **Refuzul, doar pe viteze** (`citesteViteza`, `pareMii`, în `src/ui/numar.ts`): turația, avansul și plonjarea refuză forma
  care arată a separator de mii, o grupă de 1–3 cifre care nu începe cu 0, apoi grupe de câte trei cifre despărțite de punct
  **sau** de virgulă, **în ambele limbi** („18.000”, „18,000”, „1.000.000”), cu motivul pe câmp și forma bună („Turația: scrie
  18000, fără punct sau virgulă între mii”). Mai larg decât cererea (doar punctul în română, doar virgula în engleză), fiindcă
  cititorul primește oricum ambele separatoare ca zecimală: „18,000” scris în română era tot 18. „0.250”, „1.25”, „1,5” se
  citesc ca până acum. **Câmpurile de milimetri nu se schimbă** (`citesteNumar("1.250")` rămâne 1,25): acolo trei zecimale
  sunt obișnuite, iar un refuz ar opri valori bune. Aceeași citire în „Frezele mele” (valorile de lucru, seturile pe material,
  turația calculatorului avansului).
- **Turația mică, o confirmare, nu un refuz** (`turatieMaximaDin`, `pragTuratieMica` în `src/ir/masina.ts`; `turatiiSubPrag`):
  pragul e o zecime din `$30` (din `$$`-ul lipit în fereastră sau ținut în „Mașina mea”), altfel 1000 rot/min. Sub el, fereastra
  exportului spune frezele (T-ul și turația) și cere bifa „Turația e cea pe care o vreau” înainte de Exportă (și de „Ocolește”);
  „Frezele mele” cer aceeași bifă înainte de „Salvează”, pentru turația de lucru și pentru fiecare set pe material. Bifa ține
  lista văzută: o turație nouă sau alt prag cere o bifă nouă. Nu un prag fix de 1000: pe un controler cu `$30=1000`, S e o
  scară 0–1000, iar S500 e bun. `$30` lipsă, zero, de necitit sau scris de două ori înseamnă necunoscut. O turație peste `$30`
  (pe care GRBL o taie la `$30`) nu se judecă aici.
- **Proba** (scrisă întâi, văzută căzând pe codul de dinainte: câmpul gol arăta „18.000” și „18,000”, iar „18.000” trecea în
  „Frezele mele”): `test/unit/export.turatiePunct.test.ts` (cititorul, câmpurile, sugestiile, programul octet cu octet, `$30`,
  pragul, turațiile sub prag) și `test/e2e/export.turatie.spec.ts` (în română, în engleză, bifa cu și fără `$30`, „Frezele
  mele” cu un set pe material).
- **Otrăvurile:** `28.9f.py`, 21 (10 unitare, 11 din browser).
- **Mărimea:** fără schemă nouă; documentul și serverul, neschimbate; pornirea, neschimbată (codul stă în fereastra exportului
  și în „Frezele mele”, aduse la cerere).

## Implementarea 28.9↑f-2 (22.12): reparațiile recenziei lui 28.9↑f

Recenziile lui 28.9↑f (51039029648 și 51039059561, cerute de sesiunea principală cu ambele modele) au găsit două lucruri
importante, un al treilea dinainte de felie și un mărunțiș; toate făcute aici, cu proba întâi. **Mișcă mașina** (aceeași
regulă ca 28.9↑f): proba pe mașină, întâi în aer, e a owner-ului.

- **O viteză salvată cu exact trei zecimale se citește înapoi neatinsă** (`textViteza`, `faraAmbiguitate`, în
  `src/ui/numar.ts`). Fereastra exportului umplea câmpul din document cu `textNumar`, iar un avans de 98,425 mm/min (3,875
  in/min, un avans din inch) ieșea „98,425”, pe care `citesteViteza` îl refuza: câmpul roșu și Exportă oprit, fără nicio
  schimbare a omului. La fel în „Frezele mele” (valorile de lucru și seturile pe material). Acum o viteză se arată fără forma
  care arată a mii: cu un zero la capăt („98,4250”), deci se citește înapoi la exact aceeași valoare și dă același program,
  octet cu octet. Aceeași formă în rezumatul și sugestiile fișei operației, în calculatorul avansului și în tabelul seturilor.
  Ales față de „ține minte textul din document”: textul arătat se citește mereu cum arată, oricine l-ar fi scris.
- **Motivul spune ambele citiri** (`citiriMii`): „Avansul: nu se știe dacă „98,425” înseamnă mii sau zecimale. Scrie 98425
  sau 98,4250, după cum ai vrut.”, nu doar ×1000. Citirea cu zecimale lipsește doar când nu e o valoare bună a câmpului: cu mai
  multe grupe („1.000.000”), sau la turație, care e întreagă, cu zecimale („16,500” rot/min: „scrie 16500”). „18.000” la
  turație are și citirea 18 (întreagă).
- **Bifa turației mici e a frezei din editor** („Frezele mele”): cheia bifei nu avea freza, iar bifa nu se golea la altă
  freză, deci o freză B cu aceeași turație ca A, bifată, trecea fără bifă. `deschide` (altă freză, „Freză nouă”, catalogul) o
  golește acum. Ales față de id-ul frezei în cheie: freza nouă își schimbă id-ul la salvare, iar bifa s-ar fi pierdut.
- **CSV-ul frezelor, sub aceeași regulă** (`vitezaCuMii`, `src/io/frezeFisier.ts`): o celulă de turație, avans sau plonjare
  care arată a mii („18.000”, „1.000”, „18,000” între ghilimele) sare rândul, numărat separat (`vitezeMii`), iar fereastra
  importului spune de ce. Înainte, „18.000” se citea 18 rot/min, iar avansul „1.000” 1 mm/min, fără niciun semn (dinainte de
  felie). Regula e copiată, nu importată (ușile nu importă interfața, `io-doar-model-geom`); proba le ține la fel. **Limita:**
  un avans adevărat cu exact trei zecimale („98,425”) se sare și el; în fișier se scrie „98.4250”, cu punct (din 28.9↑f-3:
  sfatul de atunci, „98,4250”, se rupea într-un CSV cu virgule), cum spun fereastra și manualul. JSON-ul nu se schimbă (numerele n-au separatoare). Aplicația nu scrie CSV, deci niciun fișier al ei nu se strică.
- **Mărunțișul:** `sugestieRegim` nu era chemată de aplicație, doar de probă și de otrava U05; a ieșit, iar proba judecă
  `textViteza`, pe care fișa o cheamă (prin `faraAmbiguitate` peste textul ei).
- **Proba** (scrisă întâi; pe codul lui 28.9↑f cad cinci din cele șase probe din browser): `test/unit/export.turatiePunct.test.ts`
  (98,425 citit înapoi, în ambele limbi, și programul neschimbat; ambele citiri; CSV-ul, cu regula ținută la fel cu
  `pareMii`), `test/e2e/export.turatie.spec.ts` (fereastra redeschisă cu avansul 98,4250 din document, bună și cu același
  program; „Frezele mele” cu avansul și un set salvate, redeschise bune; bifa pe altă freză și pe „Freză nouă”; importul CSV
  cu motivul).
- **Otrăvurile:** `28.9f-2.py`, 16 (9 unitare, 7 din browser); în `28.9f.py`, ancorele U05, E01, E02, E07 și E12, mutate pe
  codul nou și rulate din nou.
- **Mărimea:** fără schemă nouă; documentul și serverul, neschimbate.

## Implementarea 28.9↑f-3 (22.12): reparațiile recenziei lui 28.9↑f-2

Recenziile lui 28.9↑f-2 (51060430415, Opus 5.5: două mărunțișuri; 51060435326, Opus 5.6: un lucru important la probe și trei
care ating valorile trimise mașinii), aduse de sesiunea principală, care unește 28.9↑f-2 și 28.9↑f-3 împreună. Toate făcute,
cu proba întâi. **Mișcă mașina** (turația și avansurile din CSV): proba pe mașină, întâi în aer, e a owner-ului.

- **Proba bifei pe altă freză cade acum fără golire.** Pasul „altă freză, cu aceeași turație” trecea și fără reparație: A avea
  un set MDF, B nu, deci cheile bifei difereau. Acum B (și „Freză nouă”) primesc exact aceeași listă sub prag ca A (turația
  500 și setul MDF cu 800), iar fără golirea din `deschide` proba cade (otrava E03 din `28.9f-2.py`, rulată din nou).
- **Sfatul pentru CSV e „98.4250”, cu punct.** „98,4250”, urmat într-un CSV cu virgule, se rupea: `A,plata,6,18000,98,4250,300`
  intra cu avansul 98 și plonjarea 4250 mm/min. Punctul se citește bine cu orice separator (cu `;`, cititorul ia și virgula,
  și punctul). Textul importului și manualul, la zi.
- **Un rând CSV cu celule pline în plus se sare, cu motiv** (`celuleMulte`): de obicei un număr cu virgulă, rupt de separatorul
  virgulă (și „18,000” fără ghilimele, care intra cu 18 rot/min); luat cum e, celulele de după ar intra pe coloana vecină.
  Celulele goale la capăt (separatorul de la sfârșit, din Excel) nu contează. Un rând cu o celulă plină fără antet, primit
  până acum cu celula lăsată deoparte, se sare și el: nu se știe pe ce coloană ar fi trebuit să stea.
- **Semnul nu ocolește regula** (`vitezaCuMii`): celula CSV primește semnul, deci „+18.000” dădea 18 rot/min și „+1.000” un avans
  de 1; acum sar rândul, ca fără semn. Câmpurile aplicației refuză oricum semnul.
- **Fișa frezei din „Frezele mele” arată vitezele cu `textViteza`** („98,4250 mm/min”), ca editorul: omul scrie ce vede.
- **Motivul dă doar citirile bune** (`citiriMii` cu plafonul câmpului, `MARGINI_OPERATIE.regimFreza` în fereastră,
  `MARGINI_FREZA` în „Frezele mele”): citirea cu mii peste plafon nu se mai propune („150,500” la avans: „scrie 150,5”, cu
  mesajul nou „doar zecimale”); fără nicio citire bună, motivul obișnuit, cu marginile.
- **Proba** (scrisă întâi; pe codul lui 28.9↑f-2 cad trei probe unitare și două din browser): `test/unit/export.turatiePunct.test.ts`
  (citirile cu plafonul; semnul; rândurile cu celule în plus, cu virgule; „98.4250” în ambele separatoare), `test/unit/frezeFisier.test.ts`
  (rândul cu o celulă plină în plus, sărit; cu una goală, primit), `test/e2e/export.turatie.spec.ts` (bifa pe B și pe „Freză
  nouă” cu aceeași listă; fișa cu textul exact; „150,500”; CSV-ul cu virgule și cu semn).
- **Otrăvurile:** `28.9f-3.py`, 11 (7 unitare, 4 din browser); E03 din `28.9f-2.py`, rulată din nou pe proba bifei; ancorele
  mutate (U03, U04, U05, U08, E04 în `28.9f-2.py`; E12 în `28.9f.py`), rulate din nou.
- **Mărimea:** fără schemă nouă; documentul și serverul, neschimbate.

## Implementarea 28.9↑f-4 (22.12): reparațiile recenziei lui 28.9↑f-3

Recenziile lui 28.9↑f-3 (51093781969, Opus 5.5; 51093787618, Opus 5.6) au găsit amândouă același lucru important, plus un
mărunțiș adus de f-3; sesiunea principală unește 28.9↑f-2…f-4 împreună. Toate făcute, cu proba întâi. **Mișcă mașina**
(plonjarea și avansul din CSV): proba pe mașină, întâi în aer, e a owner-ului.

- **Rândul rupt care se termină cu o celulă goală se sare** (`randRupt`, `src/io/frezeFisier.ts`). Regula din f-3 cerea o
  celulă *plină* după antet, deci trei rânduri rupte treceau: (1) antetul cu `nota` și `A,plata,6,18000,98,4250,300,` intra cu
  avansul 98, plonjarea 4250 și nota „300”; (2) cu plonjarea lăsată goală, `A,plata,6,18000,98,4250,` (și `…,1,500,`) intra cu
  plonjarea 4250 (500); (3) cu separatorul la capătul fiecărui rând și al antetului, „300” cădea sub coloana fără nume. Regula
  nouă, aleasă de linie:
  - cu separatorul virgulă, **orice rând mai lung decât antetul se sare**, și cel care se termină cu o celulă goală; separatorul
    la capătul rândurilor e bun doar când îl are și antetul (atunci rândurile au cât el);
  - cu orice separator, **un rând cu o valoare sub o coloană fără nume se sare**: o celulă plină după antet, sau sub o celulă
    goală a antetului (de exemplu cea de după separatorul de la capătul antetului, și când rândul n-are separatorul acela);
  - cu `;` sau tab, un număr nu se rupe: celulele goale de la capăt, mai multe decât în antet, rămân bune.
  **Schimbare de comportament:** un CSV cu virgule cu separatorul la capătul rândurilor, dar nu și al antetului, se primea
  până acum; din 28.9↑f-4 se sare rând cu rând. (Sfatul pus atunci în mesaj, „dacă rândurile se termină cu virgulă, pune una
  și la capătul antetului”, a ieșit în 28.9↑f-5: urmat, lăsa rândul rupt să intre deplasat.)
  **Limita, scrisă și în probă:** un număr rupt urmat de ultima valoare lipsă cu totul (`A,plata,6,18000,98,4250` sub un antet
  de 6 coloane, sau `…,98,4250,` sub unul cu separatorul la capăt) are exact celulele unui rând bun: nimic din fișier nu le
  deosebește. Apără sfatul „98.4250”, cu punct (și ghilimelele), din mesaj și din manual.
- **„Frezele mele”, fără nicio citire bună, dă motivul cu marginile** („Peste 0 și cel mult 100000.”), ca fereastra
  exportului, în locul lui „Scrie un număr.”: avansul „1.000.000”, turația „150,500” (150500 trece de plafon, 150,5 nu e
  întreg; se alege marginea, care spune ce nu merge la citirea cu mii) și pe un set pe material („Setul 1, avansul: …”).
- **Proba** (scrisă întâi; pe codul lui 28.9↑f-3 cad două probe unitare, ambele probe din browser ale „Frezelor mele” la motiv,
  iar cu motivul reparat, cea din browser la import): `test/unit/export.turatiePunct.test.ts` (cele trei cazuri, rândul cu
  separatorul la capăt doar pe rând, rândul fără el sub antetul care îl are), `test/unit/frezeFisier.test.ts` (o valoare sub o
  coloană fără nume, cu `;`), `test/e2e/export.turatie.spec.ts` (motivul la turație, la avans și pe un set; cele trei fișiere,
  apoi freza bună a celui de-al treilea importată cu plonjarea 300).
- **Otrăvurile:** `28.9f-4.py` (4 unitare, 4 din browser); ancorele U05, U06, U07 din `28.9f-3.py`, mutate pe `randRupt` și
  rulate din nou.
- **Mărimea:** fără schemă nouă; documentul și serverul, neschimbate.

## Implementarea 28.9↑f-5 (22.12): proba pe proprietate a CSV-ului frezelor

Recenziile lui 28.9↑f-4 (51108828504, Opus 5.5: un mărunțiș; 51108835147, Opus 5.6: un lucru important) au găsit a treia
cale prin care un rând rupt intra deplasat: sfatul nou din mesaj („dacă rândurile se termină cu virgulă, pune una și la
capătul antetului”), urmat, lăsa `I,plata,6,18000,98,4250,` să intre cu avansul 98 și plonjarea 4250. La a treia rundă,
reparația nu e încă un caz, ci o probă pe proprietate. **Mișcă mașina** (avansul și plonjarea din CSV): proba pe mașină,
întâi în aer, e a owner-ului.

- **Proprietatea** (`test/unit/frezeFisier.proprietate.test.ts`, 12 480 de rânduri): un rând cu avansul și plonjarea scrise
  cu virgulă zecimală ori se sare cu un motiv numărat (`celuleMulte` sau `vitezeMii`), ori intră cu valorile exacte (avansul
  scris, plonjarea scrisă sau 300), niciodată deplasat. Combinațiile: separatorul virgulă sau `;`; antetul cu sau fără
  separator la capăt și rândul cu sau fără el, independent unul de altul (ca după ce omul adaugă o virgulă doar la antet);
  ordinile coloanelor (toate rotirile listei și ale listei întoarse, 8–12); plonjarea scrisă cu virgulă, întreagă, goală sau
  fără coloană; nota lipsă, goală sau plină; apoi aceleași rânduri după fiecare sfat din mesaje (numerele cu punct, numerele
  între ghilimele). Ca proba să nu treacă
  sărind tot, rândurile fără nicio virgulă ruptă, fără trei zecimale și (cu virgula ca separator) fără separatorul la capătul
  rândului trebuie să intre. Pe codul lui 28.9↑f-4 cade.
- **Regula, mai strânsă** (`randRupt`, `coloaneCuNume`): cu virgula ca separator, un rând nu poate avea mai multe celule decât
  **coloanele cu nume** ale antetului; separatorul de la capătul antetului (o coloană fără nume) nu mai lărgește rândul.
  Motivul: un rând rupt cu ultima valoare goală (`…,98,4250,`) are exact celulele unui rând bun cu separatorul la capăt, deci
  un antet cu separator la capăt nu poate să-l deosebească. Cu orice separator, o valoare sub o coloană fără nume se sare, ca
  în f-4. Cu `;` sau tab, nimic nou.
  **Schimbare de comportament:** un CSV cu virgule cu separatorul la capătul fiecărui rând și al antetului, primit în f-4, se
  sare acum rând cu rând, cu motivul. Mesajul nu mai dă niciun sfat despre virgula de la capăt: orice sfat de felul acesta,
  urmat pe un rând rupt cu ultima valoare goală, l-ar fi lăsat să intre deplasat.
- **Ghilimelele chiar merg** (mai vechi, din f-3): cu virgula ca separator, `numar("98,4250")` dădea NaN, deci rândul urmând
  sfatul „pune-le între ghilimele” se sărea fără motiv numărat (la fel `"6,35"`). Acum virgula zecimală merge cu orice
  separator: cu virgula ca separator, o virgulă ajunge într-o celulă doar între ghilimele. „98,425” între ghilimele arată tot a
  mii și se sare, cu motivul vitezelor.
- **Mesajul importului**: „mai multe celule decât coloanele cu nume ale antetului sau o valoare sub o coloană fără nume […]
  Scrie numerele cu punct sau pune-le între ghilimele.” Manualul, la zi.
- **Limita** (rămâne cea din f-4, scrisă și în probă): proprietatea e pe rânduri cu o celulă pentru fiecare coloană a
  antetului, cum le scrie orice program. Un rând scris de mână căruia îi lipsește o celulă și care are și un număr rupt are
  exact celulele unui rând bun; niciun mesaj nu cere să scoți o celulă.
- **Mărunțișurile:** propoziția din f-4 de mai sus („se sărea”) îndreptată; comentariul lui `CitireFreze` spune regula de azi.
- **Otrăvurile:** `28.9f-5.py`; ancorele din `28.9f-4.py` (U01, U02, E03) și `28.9f-3.py` (U05, U06), mutate pe regula nouă și
  rulate din nou.
- **Mărimea:** fără schemă nouă; documentul și serverul, neschimbate.

## Implementarea 28.9↑h-2 (26.12): avertismentele pe înțeles și numele frezei

Din auditul din 26.12 (R6, M9; decizia 5a). Avertismentele din Rezultat trec prin `motivPeInteles`, ca refuzurile: numele
elementelor în locul id-urilor din lume, la cele care vorbesc pe operație (piesă/operație) numele rândului, și „Du-mă la …”
unde lucrul numit are un rând. În română, numerele lucrării primesc virgula zecimală în fereastră (lista
avertismentelor rămâne cum o scrie lucrarea, contractul oracolelor); al pieselor desprinse, deja în limba omului
(`traduse`), nu se atinge. Numele implicit al
frezei („freza plata”) rămâne ASCII în document și în G-code; pe ecran și pe fișa de lucru se arată în limba omului, cu
diacritice (`src/ui/numeFreza.ts`), iar numele date de om, cum sunt. Limba refuzurilor din CAM rămâne româna (golul din
ADR 0026).

## Implementarea 28.9↑h-3 (26.12): textele la zi

Din auditul din 26.12 (R7, M3, M5, M6, M14). „Ce mai scrie programul” și manualul spun ce e azi (turația, avansul și
plonjarea ale fiecărei freze; Z-ul sigur din „Mașina și fișierul”; `$$`-ul dă timpul și pragurile turației mici și ale
vitezei). Pe RichAuto, nota numelui numește fișierele pe freză (`CV1T….NC, CV2T….NC`) sau arhiva foilor. Pasul aliniat al
reliefului spune „mărit la o celulă”, nimic sau „rotunjit în jos” (`felPasAliniat`, `src/cam/celuleAliniate.ts`). Găurirea
numai pe elice își explică elicea. Pragul: rândurile timpului și simulării, la zi.

## Implementarea 28.9↑h-4 (26.12): numerele și literele

Din auditul din 26.12 (M7, M8, M10). Un singur fel de a scrie numerele în fereastră și pe fișa de lucru: fără separator de
mii (câmpurile refuză „18.000”, ADR 0291 §2a și 28.9↑f, deci nici afișarea nu-l folosește), cu cel mult trei zecimale pentru
diametre, în ambele tabele ale fișei, din valoarea citită, nu din textul tastat. Greșeala din antetul tabelului straturilor
(laser, „Personalizat”) nu moștenește majusculele antetului.

## Implementarea 28.9↑h-5 (26.12): tastatura și ecranele mici

Din auditul din 26.12 (M11, M12, M13). Un mod al pânzei pornit din fereastră (urechile alese, încrucișările) ia focusul pe
banda lui și îl dă înapoi pe butonul din fișă. Pe atingere (`pointer: coarse`), ținta de 44 px (decizia 6a) e a câmpurilor,
listelor, bifelor și rezumatului setărilor, la orice densitate; la densitatea mare rămâne 56 px. Pe un ecran scund, cartonașele
formatelor care nu încap lângă titlu trec pe rândul al doilea (schimbă „titlul și formatele pe un singur rând” de la 28.8↑l); o
listă lungă dintr-un rând se strânge în fișă, în loc să iasă din ea.

## Implementarea 28.9↑g (26.12): „Toate foile” și ordinea

Felia 1 din al doilea audit al ferestrei (26.12, constatările R1, R2 și M1), pornită la „Da, toate 8 (Recommended)” al
owner-ului, cu răspunsul lui 2a („doar numele foii pe buton și pe program; alegerea foii vine cu etapa 13”), adusă de sesiunea
principală. **Mișcă mașina:** ordinea și riscul ajung în program.

- **R1, ordinea „A mea” trece în „Toate foile” și înapoi** (`cuOrdineaFoii`, `intrareToate`, `iesireToate` în
  `src/ui/ordineExport.ts`; `alegeToate` în fereastră). Până acum „Toate foile” pornea din rangurile documentului, deci o
  ordine aleasă pe foaia activă, nescrisă încă, se pierdea fără niciun cuvânt, iar arhiva tăia foaia în ordinea automată. Acum,
  la intrare, ordinea pornește din cea arătată ultima oară acolo (altfel din ranguri), cu rândurile foii active în ordinea ei:
  în fiecare foaie, rândurile foii active își iau între ele locurile pe care le ocupau, restul nu se mișcă, iar o foaie nu se
  amestecă cu alta. Rândurile unei piese puse întâi pe o foaie de dinainte (comune) stau acolo și se mută doar între ele, ca
  rangurile, care sunt ale piesei. La ieșire, ce s-a mutat în „Toate foile” se vede și pe foaia activă (Automată de acolo dă
  Automată); fără nicio schimbare acolo, ordinea foii active rămâne a ei (dus-întors, aceeași, și cu piese comune). Cu totul
  automat, ordinea rămâne null: la Exportă nu se scrie niciun rang, ca înainte. „Toate foile” e o singură ordine (A mea sau
  Automată pentru toate foile), deci o foaie activă pe Automată intră acolo în ordinea ei automată, iar Exportă scrie atunci
  rangurile tuturor foilor, ca înainte.
- **R2, bifa „Taie în ordinea mea” e a riscurilor văzute** (`cheieRiscuri`, `riscOprit`): ține lista riscurilor, cu ordinea în
  care stau, ca bifele turației, plăcuțelor și ieșirii din foaie. Un risc apărut după ea (o latură trecută pe exterior) o
  scoate, iar Exportă și „Ocolește” cer iar omul; o schimbare care nu atinge riscurile (adâncimea) o lasă. Se șterge, ca
  înainte, și la orice mutare (ADR 0133, precizarea din 26.12).
- **M1, numele foii** (`export.in-masina.foaie`, `export.trimite.foaie`): cu mai multe foi, „Deschide în Mașina” și „Trimite
  la mașină” spun foaia activă („Deschide în Mașina: Foaia 2”); cu „Toate foile”, programul ei pentru Mașina are numele ei din
  arhivă (`cncvs2-stanga-jos-foaia-2.nc`, fără `-x<N>`: e foaia de pe masă), deci și panoul Mașina o spune. Octeții, aceiași;
  antetul nu se schimbă (programul fiecărei foi rămâne cel exportat singur). Alegerea foii (sau coada foilor) vine cu etapa 13
  (ADR 0210 §5).
- **Proba** (scrisă întâi, văzută căzând pe `92672917d`): `test/unit/ordineExport.foi.test.ts` (partea pură, pe hârtie, cu
  piesele comune și dus-întorsul), `test/unit/export.foi.test.ts` (numele programului pentru Mașina) și
  `test/e2e/export.ordine.foi.spec.ts`: ordinea mea în arhivă, citită din programul descărcat (rapidele foii 1, apoi poarta pe
  regiunea documentului, cu rangurile scrise), înapoi pe „Foaia activă”; mutarea făcută în „Toate foile”; ordinea altei foi,
  păstrată după un drum pe foaia activă; bifa după un risc nou și după o adâncime; numele foii pe ambele butoane și în Mașina,
  cu amprenta programului din arhivă.
- **Otrăvurile:** `28.9g.py`; ancorele din `5.9.py` (E06, E07), `11.4c.py` (E09), `11.5.py` (K17) și `28.8n.py` (U09), mutate
  pe codul nou și rulate din nou.
- **Mărimea:** fără schemă nouă; documentul și serverul, neschimbate; pornirea, neschimbată (codul stă în fereastra
  exportului, adusă la cerere).

## Implementarea 28.9↑g-2 (26.12): starea calculului și foaia activă goală

Felia 2 din al doilea audit al ferestrei (26.12, constatările R3 și M2), tot la „Da, toate 8 (Recommended)” al owner-ului,
adusă de sesiunea principală. Programul nu se schimbă: felia spune ce face calculul și ce foaie se exportă.

- **R3, cât se calculează, fereastra o spune** (starea `calcul` în `src/app/ExportConectat.tsx`, adus la cerere; proprietatea
  `calcul` a ferestrei). Până acum, după Exportă, fereastra tăcea până venea fișierul, iar rezultatul de dinainte (Descărcat, amprenta,
  „Deschide în Mașina”) stătea la vedere, deci un fișier vechi se putea lua drept nou, iar un al doilea clic pornea alt calcul.
  Acum, cât rulează, rezultatul de dinainte nu se mai arată, sub butoane apare „Se calculează programul…” (`role="status"`), iar Exportă
  și „Ocolește” sunt oprite până vine rezultatul sau refuzul. O editare care oprește calculul (o valoare din fereastră,
  „Înapoi la ce e în proiect”, „Alege pe desen…”) o spune: „Exportul s-a oprit la schimbare; apasă din nou Exportă.”, iar
  calculul oprit nu mai scrie nimic, nici dacă workerul vine după. Nota pleacă la Exportă nou, la deschiderea ferestrei din nou
  și la un rezultat.
- **M2, „Exportă” de pe o foaie activă goală** (`deExportat`, `deDeschis`, `oFoaie`, `are` în `src/ui/actiuniExport.ts`;
  `activaGoala`, `foaieGoala` în fereastră; `calculeazaToateFoile`). Până acum, pe o foaie activă fără nimic de tăiat,
  „Exportă” era oprit, deși alte foi aveau piese. Acum e activ cât o foaie are ce tăia (cu forme pe ea, fereastra se
  deschide), iar fereastra pornește pe „Toate foile”, cu nota „Foaia N n-are nimic de tăiat: arhiva are celelalte foi, iar
  Mașina nu primește niciun program.”; arhiva are doar foile cu ce tăia. Pe „Foaia activă”, Exportă e oprit, cu nota care
  trimite la „Toate foile”. Mașina nu primește niciodată programul altei foi decât cea activă: fără program pe foaia activă,
  nici „Deschide în Mașina”, nici „Trimite la mașină” (butonul e atunci „Exportă”, iar fereastra rămâne). Simularea și
  rezumatul arată prima foaie cu ce tăia, cu nota care o numește.
- **Proba** (scrisă întâi, văzută căzând pe codul feliei 1): `test/e2e/export.calcul.spec.ts` (workerul CAM ținut de probă:
  nota și butonul oprit, al doilea clic forțat care nu mai pornește nimic, un singur fișier; editarea care oprește calculul,
  fără nicio descărcare până la Exportă nou, apoi programul cu adâncimea nouă; rezultatul de dinainte scos cât se calculează;
  foaia activă goală, cu arhiva citită și nota; „Trimite la mașină” de pe ea) și `test/unit/export.foaieGoala.test.ts`
  (acțiunile și calculul „Toate foile” cu foaia activă goală: arhiva, nimic pentru Mașina, prima foaie arătată). O probă veche,
  `foi.spec.ts`, cerea „Exportă” oprit pe o foaie activă goală cu piese pe alta: acum îl cere activ (găsită de complet).
- **Otrăvurile:** `28.9g-2.py`; ancorele din `11.4c.py` (E09), `11.5.py` (K04, K05, K17), `28.1d.py` (E04), `28.8f2.py` (E06),
  `28.9f.py` (E04) și `5.9.py` (E07), mutate pe codul nou și rulate din nou.
- **Mărimea:** fără schemă nouă; documentul și serverul, neschimbate. Prima formă a feliei (`b16c805a7`) ținea starea calculului
  în `App.tsx` și creștea pornirea cu 149 B gzip; mutată în fereastră (la 28.9↑g-3), pornirea crește doar cu verdictul M2 din
  registru (care trebuie să judece și celelalte foi): 116 758 → 116 830 B gzip, +65 B cu amprentele bucăților scoase (cifra
  porții rămâne 117,4 kB; cu ușa 124,2 → 124,3, cu Clasicul 124,6 → 124,7, cu Atelierul 124,7 / 125). Textele stau în mesajele
  exportului.

## Implementarea 28.9↑g-3 (26.12): greșelile înainte de clic

Felia 4 din al doilea audit al ferestrei (26.12, constatarea R5), tot la „Da, toate 8 (Recommended)” al owner-ului, adusă de
sesiunea principală. Programul nu se schimbă: felia oprește mai devreme ce lucrarea oricum refuza.

- **Marginea dopului decupat** (`margineMinimaDopDecupat`, `margineDopPreaMica`, `TRECERE_DOP` în `src/model/incrustatie.ts`;
  `margineDop`, `margineDopMica` în `src/ui/exportRand.ts`). Până acum, fereastra judeca doar marginea între 0 și plafon, iar
  „marginea dopului decupat (5 mm) trebuie să fie cel puțin cât freza lui (Ø6)” venea abia după clic, deși cu valorile propuse
  chiar de fereastră (marginea 5, freza Ø6) „decupat” nu se putea exporta niciodată. Acum regula e una singură, în model, citită
  și de lucrare (`dopDrept.ts` ia `TRECERE_DOP`) și de fereastră: la dopul decupat simplu, marginea cel puțin cât cea mai mică
  freză a dopului (ale dopului, cu bifa „Altă freză pentru dop”, altfel ale locașului); în trepte, cât prima freză plus 0,5 mm.
  O margine prea mică se spune în grupul Dopul, cu câmpul marcat, „Du-mă la …” și Exportă oprit.
- **Marginea propusă trece cu freza propusă** (`margineDopPropusa`): la alegerea dopului decupat, o margine prea mică urcă la
  cea mai mică bună, rotunjită în sus la milimetru (cu Ø6, 6; în trepte cu Ø6, 7); una care trece rămâne. Nu coboară singură
  (o freză a dopului mai mică, aleasă după, lasă marginea cum e), iar implicitul documentului (5 mm) nu se schimbă, deci
  documentele de azi și programele lor rămân.
- **Urechile** (`urechiGresite` în `src/ui/exportRand.ts`), cu regula lucrării (`job.ts`): mai groase decât foaia; tăietura care
  nu ajunge la vârful lor (foaia minus grosimea, de la fața de sus), deci n-ar exista; mai scurte decât freza. Se spun în grupul
  Urechile (grosimea, respectiv lungimea, marcată), cu Exportă oprit și cu motivul lângă el. La locurile alese fără niciun loc nu
  se judecă (n-au urechi), ca lucrarea.
- **Proba** (scrisă întâi, văzută căzând pe codul feliei 2): `test/unit/export.greseliInainte.test.ts` (regula pe hârtie,
  citirea din rând, propunerea și aceeași hotărâre ca lucrarea pe documente, de o parte și de alta a pragului: dopul simplu și în
  trepte, urechile) și `test/e2e/export.greseliInainte.spec.ts` (propunerea la „decupat”, exportul cu dopul, greșeala în Dopul
  cu „Du-mă la …”; dopul în trepte; urechile la 7 mm pe 18, cât foaia și mai scurte decât freza). **Proba octeților**
  (`test/unit/dopDrept.margine.octeti.test.ts`), pe cele cinci dopuri decupate ale corpusului: cu marginea scrisă (5 sau 8),
  programul locașului și al dopului octet cu octet ca pe `92672917d`; cu marginea propusă pornind de la 0,5 (3, 2, 7, 4 și 7),
  locașul, aceiași octeți, iar dopul, aceleași linii mutate cu Δ pe X și Y și semifabricatul din antet mai mare cu 2·Δ: diferența
  vine doar din margine. `incrustatieDreapta.spec.ts` și `incrustatie3d.spec.ts` (dopul decupat, simplu și la gaură) cer marginea
  propusă (6) și scriu apoi 5, cu freza dopului Ø3, ca secțiunea și potrivirea să rămână cele de dinainte.
- **Otrăvurile:** `28.9g-3.py`. Regula marginii și propunerea, scrise și în ADR 0171 („Precizarea din 26.12”).
- **Mărimea:** fără schemă nouă; documentul și serverul, neschimbate; programul, octet cu octet (`dopDrept.ts` ia aceeași
  valoare din model); pornirea, neschimbată (codul stă în fereastra exportului, adusă la cerere).

## Implementarea 28.9↑g-4 (26.12): pornirea, net zero

Cerută de sesiunea principală după 28.9↑g-3: verdictul M2 rămâne întreg (+65 B gzip în pornire), iar în altă parte ies din
pornire cel puțin atâția octeți, fără nicio schimbare de comportament. Două mutări de cod care stătea în pachetul de pornire
doar fiindcă era în același modul cu ceva din pornire, deși îl folosesc doar module aduse la cerere:

- **`documentDinText` și `citesteVersiunile`** ies din `src/app/proiectLocal.ts` (pornire) în `src/app/proiectVersiuni.ts`,
  neschimbate; le folosesc doar curățarea imaginilor, a reliefurilor și a modelelor, fișierul `.cvs2` și proiectele din cont.
  Ușa (`usaLaCerere`, `documentDin`) și baza (`deschideBaza`, `VERSIUNI`) rămân în `proiectLocal.ts`, doar exportate. Codul
  mutat ajunge în bucata `imaginiFoaie`, pe care acele module o aduc deja: nicio bucată nouă, nicio cerere în plus.
- **`cresteCopia`, `DECALAJ_COPIE` și `istoricDin`** ies din registrul documentului (`src/ui/actiuniDocument.ts`) în calculul
  adus la cerere (`src/ui/actiuniDocumentCalcul.ts`), singurul care le folosea.

Cifrele (bucata de pornire, gzip; cifrele porții): pe `92672917d`, 116 758 B, pornirea 117,4 kB, cu ușa 124,2, cu Clasicul
124,6, cu Atelierul 124,7 / 125; pe `4124610f2` (g-3), 116 830 B, 117,4 / 124,3 / 124,7 / 124,7; după g-4, 116 504 B, 117,1 /
123,9 / 124,4 / 124,4. Lista de preîncărcare, aceeași (aceleași 150 de nume). Proba: probele unitare ale proiectelor, ale
imaginilor, ale reliefurilor și modelelor, ale acțiunilor documentului și ale clipboardului; e2e-urile Ctrl+D, clipboardului,
pieselor legate, proiectelor (depozitul, fișierul `.cvs2`), imaginilor de pe foaie și modelelor 3D. Otrăvurile
`15.Ca1.py` L08 și L09 (curățarea citește toate proiectele), mutate pe `proiectVersiuni.ts`.

## Implementarea 28.9↑g-5 (26.12): piesele comune în „Toate foile” și reparațiile recenziilor lui g-1…g-3

Cerută de sesiunea principală după recenzia Opus a lui g-1…g-3. **Mișcă mașina:** ordinea scrisă se schimbă când foile au piese
comune și „A mea”.

- **Golul (obligatoriu):** rangul e al operației, deci al piesei, iar o piesă pusă pe mai multe foi are același rang pe toate.
  Fereastra îi arăta rândul doar pe prima foaie și judeca riscul fiecărei foi doar pe rândurile pieselor puse întâi pe ea, cu
  `cuprinse` socotit fără piesele comune. Lista „Toate foile” era foaie după foaie, deci o piesă comună primea un rang mai mic
  decât rândurile foilor de după: pe foaia 2, un dreptunghi comun R se tăia înaintea cercului C desenat în el doar acolo, fără
  niciun risc spus (piesa se putea desprinde înainte de gaură). Acum:
  - rândul unei piese comune stă pe fiecare foaie a ei, la locul lui în ordinea foii, cu cheia `<operație>@<foaie>`
    (`cheieComuna`, `cheieDeBaza` în `src/ui/ordineExport.ts`) și cu „fișa pe Foaia 1”; fișa (valorile) rămâne una, pe foaia de
    început, iar un clic pe rând duce la ea;
  - riscul fiecărei foi se socotește pe ordinea ei reală de tăiere, cu piesele comune, iar ce stă în interiorul fiecărui rând,
    pe geometria ei (`FoaieFereastra.inauntru`, `randuri`; `riscuriToate`);
  - **ordinea arătată pe fiecare foaie chiar se taie** (recomandarea aplicată): rangurile scrise sunt o ordine globală, sortarea
    topologică a listelor tuturor foilor (`ordineGlobala`; între rândurile libere, întâi cel apărut primul, deci fără piese comune,
    listele puse cap la cap, ca înainte). Când două foi au piese comune în ordini opuse, ciclul se rupe înăuntrul lui, la rândul
    care strică cele mai puține foi, la egalitate cel care lasă foile de sus în ordinea lor (felia 28.9↑g-6; înainte, la rândul
    nepus apărut primul, chiar dacă doar urma după ciclu), iar foaia care nu-și mai poate urma lista spune „Nu se poate tăia în
    ordinea arătată” pe capul ei și în riscuri (`conflict`, cu ordinea reală): Exportă cere bifa;
  - proba pe proprietate: `test/unit/ordineExport.comune.test.ts`, 5 000 de cazuri cu piese comune la întâmplare (orice foaie își
    urmează lista sau spune conflictul; niciun conflict când listele se pot tăia toate, verificat cu un DFS scris acolo; niciun
    exterior înaintea unei operații din el nespus, socotit direct pe ordinea reală), plus 300 de documente exportate (fiecare foaie
    fără conflict se taie în ordinea listei, citită din `ordineTaieturi`) și cazul recenziei, citit din arhivă.
- **Riscul numește fiecare rând pus în pericol** (a doua recenzie): `riscuri` dădea un singur risc pe exterior, deci cheia bifei
  nu se schimba când același exterior punea în pericol încă un rând (A exterior, cu B și C înăuntru: C trecut de pe exterior pe
  interior lăsa bifa pusă). Acum riscul ține și celelalte rânduri (`alte`), cheia bifei le cuprinde, iar textul le numește
  („înaintea rândurilor 2 și 3”).
- **Ieșirea din „Toate foile”:** foaia activă își ia rândurile din foaia ei (`activaDin`), cu piesele comune la locul lor, nu
  primele (cum le punea filtrarea listei întregi); intrarea le pune la locul lor (`laAfisate`). Comparația se face pe rândurile
  foii active, ca liste (Automată = ordinea ei automată), nu pe referința ordinii întregi: o mutare pe altă foaie nu mai trece
  foaia activă de pe Automată pe „A mea” (cu rangurile de la deschidere, care nu se mai refac după o freză schimbată).
- **Ordinea celorlalte foi rămâne cea de la deschidere** (o freză schimbată nu le regrupează): spus în nota „A mea” cu „Toate
  foile”; în Automată, nota spune deja că ordinea se reface la export.
- **Urechile unei piese comune** se judecă pe grosimea fiecărei foi a ei (`alteFoi`, `urechiGresitePeFoi`), cu numele foii în
  greșeală și câmpul marcat în fișă: lucrarea exportă fiecare foaie singură și le-ar refuza acolo.
- **Marginea dopului decupat, o regulă:** `dopDrept.ts` judecă marginea cu `margineDopPreaMica` / `margineMinimaDopDecupat`, ca
  fereastra; proba pe lucrare, la marginea exactă (cea mai mică freză; în trepte, spre interior și spre exterior, prima plus
  0,5), prinde o schimbare a modelului. Marginea propusă trece mereu (fără trepte, regula e strictă: Ø3,0000000005 cere 4).
  Panoul de proprietăți spune o margine prea mică, cu aceeași regulă.
- **Foaia goală, o regulă:** fereastra primește „foaia activă n-are nimic de tăiat” din verdictul lui „Exportă” (`areFoaia`), nu
  din rândurile ei; verdictul trece o singură dată prin foile proiectului, cu judecățile ținute pe document.
- **Mașina, la o foaie activă identică cu una de dinainte (×N):** primește chiar intrarea din arhivă (`…-foaia-1-x2.nc`), cu
  numele, octeții și amprenta de pe fișa de lucru (înainte, `…-foaia-3.nc`, cu alte comentarii, deci altă amprentă).
- **Vectorii de pe o foaie activă goală:** „Exportă” se deschide de acolo pentru „Toate foile”, dar vectorii sunt ai foii
  active: fereastra o spune și nu scrie un fișier gol (doar chenarul foii).
- **Otrăvurile:** `28.9g-5.py`, plus probele care prind cele două scăpate din a doua recenzie (treapta spre exterior, cu
  `gaura-exterior` în proba octeților; pragul urechilor la D − 0,001 și la D).

## Implementarea 28.9↑g-6 (27.12): reparațiile recenziei lui 28.9↑g-5

Recenzia dublă a lui 28.9↑g-5 (Opus 5.5 și Opus 5.6) a găsit două lucruri importante și cinci mai mici, toate în ordinea „Toate
foile” și în greșelile urechilor:

- **Cuprinderea, pe toate instanțele** (important): ce stă în interiorul unui rând se judeca doar pe prima instanță a fiecărei
  piese de pe foaie. Cu o placă pusă de două ori pe o foaie și cercul doar în a doua, placa mutată înaintea cercului nu spunea
  niciun risc, iar programul o desprindea înaintea găurii. Acum `cuprinseFoaie` (`src/model/cuprinseFoaie.ts`) dă contururile
  și primul punct ale fiecărei instanțe, ale pieselor proprii și ale celor comune, iar `cuprinse` adună cuprinderile aceleiași
  chei (înainte o lua pe ultima). Limita scrisă în ADR 0133 a plecat; exteriorul din exteriorul altei piese rămâne nejudecat, cu
  motivul scris acolo.
- **„A mea” fără nicio mutare nu mai aduce conflict** (important): pornea din listele automate ale foilor puse cap la cap, iar
  ordinea automată a două foi poate pune piesele comune altfel (instanțele în altă ordine, o altă freză montată întâi), deci
  rangul piesei, unul pe toate foile, dădea un conflict pe care omul nu-l făcuse (REC-1: A cu T1, B cu T2 pe ambele foi, C cu T2
  doar pe foaia 2). Acum „A mea”, intrarea în „Toate foile” cu foaia activă nemutată de la deschidere și rangurile egale pleacă
  din listele automate puse în ordinea globală (`aliniatePeGlobal`): fiecare foaie arată exact ce se taie, fără conflict. Pe
  „Automată”, programul e cel de dinainte, octet cu octet (fără ranguri).
- **Ruptura unui ciclu, înăuntrul lui:** `ordineGlobala` trăgea înainte primul rând nepus, chiar unul care doar urma după ciclu
  (`[[Y], [A, B, Y], [B, A]]` strica și foaia 2). Acum caută componentele tare conexe ale rândurilor nepuse și rupe la un rând
  al unei componente fără alt rând nepus înaintea ei, cel care strică cele mai puține foi noi; la egalitate, cel care lasă foile
  de sus în ordinea lor, apoi cel apărut primul. Proba pe proprietate: orice pereche vecină tăiată invers stă pe un ciclu al
  listelor.
- **Pe o foaie cu conflict, ordinea reală se vede:** riscul `conflict` spune ordinea în care se taie de fapt, pe locurile din
  listă (`reala`: „ci în ordinea rândurilor 2, 1, 3”); celelalte rânduri puse în pericol (`alte`) sunt pe locurile listei,
  crescător, iar rândurile legate („cu N”) se socotesc pe ordinea reală (`legaturiPeOrdine`).
- **Urechile:** o foaie cu grosimea foii rândului nu repetă greșeala de acolo (proba care lipsea); urechile prea scurte (lungimea
  față de freză, aceeași pe orice foaie) se spun o dată, fără numele altei foi, și când pe foaia rândului nu încap.
- **Rangurile egale la deschidere** dădeau un conflict (bănuit de recenzie, confirmat de probă): `ordineDinRanguriPeFoi` le lua
  în ordinea automată a fiecărei foi; acum, în ordinea globală.
- **Otrăvurile:** `28.9g-6.py`, cu cele două scăpate din recenzie (M03, `alte` pe locurile ordinii reale; M07, urechile judecate
  de două ori pe aceeași grosime), acum prinse.

## Recenzia lui 28.9↑h și locul în pornire (27.12)

- **Numerele:** și laturile ieșirii din foaie, și rezultatul simulării sunt fără separator de mii (`numarSimulare`).
- **Avertismentele:** numele foilor, puse de „Toate foile” la începutul lor, rămân cum le-a scris omul
  (`avertismentPeInteles`, `src/ui/motivCalcul.ts`); cele deja traduse nu trec prin virgulă.
- **Probe:** rezumatul dopului pe dialectul fiecărui post; întoarcerea la scula de la pornire e o oprire.
- **Pornirea:** timpul de lângă traseu (`urmaresteTimpTraseu`), bucățile stratului (`pregatesteTraseu`), căutarea clicului
  (`instantaPeTraseu`) și „Gata” al urechilor alese au trecut în bucățile lor, aduse la cerere. Nimic din ele nu rulează înaintea
  primei randări, iar bucățile sunt aceleași de până acum (niciun nume nou în lista de preîncărcare).

## Implementarea 28.9↑g-7 (27.12): piesa din gaură, „A mea” nemutată, foile stricate, conflictul pe scurt

Dubla recenzie a lui 28.9↑g-6 (Opus 5.5 și Opus 5.6) a găsit o greșeală de siguranță în ordinea automată a lucrării și câteva
în ordinea „Toate foile”:

- **Piesa din gaura altei piese, întâi** (siguranță, mișcă mașina): ordinea automată tăia gaura prin foaie a unei rame înaintea
  piesei așezate în ea, deci piesa se decupa dintr-o bucată deja eliberată. Acum fiecare piesă se taie toată înaintea găurilor
  care o cuprind, pe oricâte niveluri (ADR 0133, precizarea din 27.12). Pe „A mea”, gaura pusă înaintea piesei din ea e un risc
  (felul `gaura`, cu bifa); „Unește cu freza lui” refuză o unire care ar aduce un asemenea risc (`unire-gaura`). Fără piese în
  găuri, toate programele ies octet cu octet ca înainte; pe corpusurile de lipire se schimbă 6 programe din 338 în patru
  familii, toate cu un cerc în gaura altui cerc, iar poarta (invarianta 15, `test/oracles/gauri.ts`) le judecă pe toate.
- **„A mea” nemutată nu mai aduce un risc pe care „Automată” nu-l are:** după ruptura unui ciclu, alt rând liber (de pildă o
  operație a altei piese) putea intra înaintea restului componentei rupte, deci un exterior trecea înaintea unei operații din el
  (reproduceri ale recenziei: `repro1`, `probaA`, `probaD`). Acum, după o ruptură, rândurile componentei se termină întâi
  (pe proba recenziei, 0 din 1 500 de documente, față de 11 din 1 500 cu regula de dinainte).
- **Cele mai puține foi stricate, exact:** manualul promitea „ordinea care strică cele mai puține foi”, iar regula era lacomă
  (pe `[[a, c], [c, b, a], [c, a]]` strica foile 2 și 3 în loc de foaia 1). Acum, cu cel mult 8 foi implicate în cicluri
  (`FOI_CAUTARE_EXACTA`), se caută toate submulțimile, crescător după mărime, prima fără ciclu în muchiile rămase; la egalitate,
  cele de mai jos (foile de sus își păstrează ordinea). Peste 8, regula lacomă rămâne, iar manualul o spune. Proba pe
  proprietate, față de căutarea prin forță brută, pe 2 000 de liste la întâmplare; proba legăturii la egalitate cu cel puțin două
  foi stricate (regula lacomă, cu `limitaExacta = 0`), ca otrava scăpată Q08 a recenziei să fie prinsă.
- **Ordinea globală, ținută minte** cât listele nu se schimbă (fereastra o cere la fiecare randare): o singură intrare, care dă
  copii (cine le primește le poate schimba).
- **Conflictul spune doar ce diferă:** „rândurile 1–2 se taie în ordinea 2, 1” (`ceDifera`), nu toate rândurile foii.
- **Bugetul cuprinderilor** (5 000 000 de vârfuri) nu se mai termină tăcut: lângă ordine, fereastra spune că riscurile pot lipsi.
- **„Automată” după „A mea” în „Toate foile”, apoi intrare din nou** (bănuit de recenzie, confirmat de o probă în browser, roșie
  pe codul de dinainte): foaia activă pe „Automată” intra cu ordinea ei singure, deci o piesă comună putea aduce un conflict fără
  nicio mutare. Acum intră aliniată pe ordinea globală, ca „A mea” nemutată.
- **Pornirea:** ordinea tăieturilor s-a mutat din `lume.ts` (în pachetul de pornire) în `src/model/ordineTaieturi.ts`, adus doar
  de lucrare, export și unire: lăsată acolo, cuprinderea (`inRegiune`) aducea în pornire ~1,7 kB. Pornirea scade cu 112 octeți.
- **C6** (otrava recenziei) e practic echivalentă: schimbă doar ordinea în care se încearcă rupturile cu același cost, pe care
  legătura la egalitate o hotărăște oricum.
- **Otrăvurile:** `28.9g-7.py`; ancorele rămase fără țintă în `5.9.py`, `18.1c.py`, `28.9g.py`, `28.9g-5.py` și `28.9g-6.py`,
  mutate pe codul de azi.

## Implementarea 28.9↑g-8 (02.01): nivelul pe tăietură, gruparea pe niveluri, bugetul spus, pragul postului

Dubla recenzie a lui 28.9↑g-7 (Opus 5.5 și Opus 5.6) a găsit patru lucruri importante, toate de siguranță, și câteva mai mici:

- **Nivelul, pe tăietură** (mișcă mașina): o piesă cu mai multe elemente (primul afară, al doilea în gaură) și insula din gaura
  aceleiași piese se tăiau după gaură, iar poarta tăcea (judeca și ea pe instanță). Acum nivelul e al fiecărei tăieturi, în cod,
  în fereastră și în oracol (ADR 0133, precizarea din 02.01). În fereastră, fiecare contur al unei operații își dă punctul, aceeași
  instanță intră în cuprinderi (afară de același element), iar exteriorul insulei din gaura propriei piese nu mai e exteriorul
  piesei (`insule` pe rând): pe ordinea automată, insula tăiată înaintea găurii nu mai e un risc fals, iar gaura înaintea insulei
  e riscul `gaura`. O operație care ține și rama, și insula are un singur loc, deci orice ordine de mână are un risc (spus).
- **Gruparea pe freză** nu mai trece granița nivelurilor (grupează pe clasă și nivel).
- **Bugetul ordinii automate** (50 000 000 de vârfuri) nu se mai termină fără semn: exportul o spune printre avertismente.
- **Pragul „prin foaie”**, unul singur, al postului (cel mult 0,0005 sub grosime, cât se scrie cât foaia la a treia zecimală): în
  ordine, în riscul ferestrei (`adancimePrinFoaie`) și în poartă. Pe 17,9996 din 18, gaura se scrie `Z-18.000`; cu 28.9↑g-7, nici
  codul, nici poarta n-o vedeau gaură.
- **„A mea” nemutată și piesele comune** (îndreptare a celor scrise aici pe 27.12): fără mutare, „A mea” nu aduce conflict, dar
  poate aduce un risc pe care „Automată” nu-l are. Cu o piesă comună în gaura alteia pe o foaie și alături pe alta, rangul e al
  piesei, deci o singură listă taie piesa după gaură pe una dintre foi; ordinea globală nu alege după risc. Fereastra spune riscul
  și cere bifa (proba, în `pieseInGauri.g8.test.ts`); „Automată” rămâne sigură, fiecare foaie cu ordinea ei.
- **`ceDifera` pe o ordine identică** nu mai dă bucata „de la n + 1 la n”, ci nicio bucată (`de` și `pana` 0).
- **Probele octeților** (`poarta-cale.octeti`, `intrari-rampa.octeti`) cer acum toate etichetele tăieturii din gaură înaintea
  primei etichete a găurii, nu doar începutul piesei, iar un refuz e verificat după motiv (doar al regiunii).
- **Pornirea:** `grupeazaPeScula` a plecat din `lume.ts` (pachetul de pornire) în `ordineTaieturi.ts`.
- **Otrăvurile:** `28.9g-8.py`; ancorele rămase fără țintă în listele de dinainte, mutate pe codul de azi.

## Implementarea 28.9↑g-9 (02.01): unirea pe tăieturi, baleierea cuprinderilor, căile deschise, insulele pe două găuri

Dubla recenzie a lui 28.9↑g-8 a găsit două lucruri importante și câteva mai mici (ADR 0133, „Precizarea din 02.01,
completată”):

- **„Unește cu freza lui”** judecă ordinea reală a tăieturilor, cu rangurile noi (ADR 0183, „Precizarea din 02.01”): o operație pe
  o ramă și pe insula din gaura ei nu se mai poate uni fără să strice ordinea, iar unirea se refuză, cu motivul; cu bugetul
  terminat, nu scrie nimic.
- **Cuprinderile** se baleiază după x, cu comparațiile cu cutiile în buget (mișcă mașina doar prin buget: aceleași cuprinderi).
- **O cale deschisă** e în gaura în care intră oricare parte a ei: în ordine, în fereastră (rândul găurii o are înăuntru, deci
  riscul ei se spune) și în oracol.
- **Insulele întinse pe două găuri** ale aceluiași rând sunt insule: „A mea” nemutată nu mai cere bifa fără motiv.
- **Bugetul ferestrei** (5 000 000) costă și punctele din fâșia cutiei, nu doar vârfurile judecate; ordinea automată a rândurilor îl
  spune și ea (`cuprindereIncompleta`).
- **Otrăvurile:** `28.9g-9.py`; ancorele rămase fără țintă în `18.1c.py`, `5.9.py`, `28.9g-7.py` și `28.9g-8.py`, mutate pe codul de
  azi (W03 din `28.9g-8.py` scoasă: judecata pe operații nu mai există).

## Implementarea 28.9↑h-6 (27.12): mărunțișurile recenziei lui 28.9↑h

- **Refuzurile „Toate foile”** (ieșirea din foaie, coada sau mandrina, nimic de tăiat) sunt în textele exportului, în limba
  ferestrei; `motivPeInteles` primește numele foilor și la refuz, deci „Raft 1.2” rămâne cum l-a scris omul.
- **„Alege pe desen…”** trimite modului numărul scris în rând (`numarUrechiScris`, aceeași regulă ca Exportă: cel scris, cât
  se citește; altfel al operației, ori 4). **„Gata” scrie în operație numărul, lungimea și grosimea din rând**, și peste
  urechile pe care le avea: locurile au fost judecate cu lungimea din rând.
- **Probele** pentru ce scăpa (otrăvurile recenziei): banda modurilor spune piesa pe nume, forma rampei încrucișărilor ajunge
  în proiect, urmărirea lui `$$` se oprește când traseul se schimbă sau se ascunde, traseul peste buget se spune rărit.
- **Testul incrustației** așteaptă un export cu dop 30 s (pe o mașină încărcată, 6–9 s).
