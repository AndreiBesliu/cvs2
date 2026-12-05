# ADR 0308: Ghilotina (așezarea pe benzi și tăieturile drepte comune)

**Starea:** propus pe 05.12.2026, în sesiunea cloud a liniei frezelor (ramura `wip/16.B-etapa16`), după textura din freză (ADR
0307), la „ok, continua” al owner-ului pentru restul etapei 17 (05.12, prin sesiunea principală: ghilotina, burghiele multiple,
exportul pentru laser, fiecare cu ADR-ul ei). **Linia merge înainte cu recomandările** (regula din 25.11 și 27.11); răspunsurile
owner-ului pot schimba orice felie care nu e încă unită. Rândul din prag (`ACOPERIRE-ARTCAM-DESKPROTO.md`): „Tăieri ghilotină (grilă
de tăieturi drepte, nesting aliniat)”. PLAN.md §5.3, săptămâna 18: „ghilotina (grila și așezarea aliniată)”, cu „grila ghilotină”
pe placa etapei.

## Ce e azi

- **„Așază pe foi”** (ADR 0210 §3, `src/model/asezare.ts`) pune piesele după cutia lor, rând cu rând, din colțul ales, cu
  distanța cel puțin cât freza profilului exterior. Un rând are înălțimea celei mai înalte piese a lui, dar piesele care rămân pe
  foaie sunt ocolite una câte una, deci o tăietură dreaptă de la o margine la alta a foii nu e garantată.
- **Despărțirea foii** (ADR 0037 §2, §8): o cale deschisă tăiată pe linie prin toată foaia, marcată de om (`despartire: true`),
  tăiată la urmă, cu discul frezei doar prin schelet, în afara pieselor.
- **Tăierea în panouri** (10.3↑k, ADR 0180): taie vectorii după o grilă; nu atinge programul.
- Nu există o tăietură care să taie o singură dată marginea comună a două piese dreptunghiulare alăturate.

## Ce fac alții (referință funcțională)

- **Optimizatoarele de croire pentru ferăstraiele de panouri** dau planuri „ghilotină”: fiecare tăietură merge de la o margine la
  alta a bucății pe care o taie (întâi benzile, apoi piesele din fiecare bandă), cu lățimea pânzei între piese.
- **Programele de nesting pentru CNC în mobilier** au tăierea pe linie comună: două piese dreptunghiulare alăturate, la distanța
  frezei, se despart dintr-o singură trecere, pe mijlocul golului; timpul și uzura frezei scad.

## Decizia (propusă)

### §1 Așezarea pe benzi („ghilotină”)

O alegere nouă în „Așază pe foi”, **Așezarea**: „Liberă” (cea de azi, implicită) sau „Pe benzi (ghilotină)”. Pe benzi:
- piesele, după cutia lor (cu rotirea aleasă, ca azi), se iau **cele mai înalte întâi** (la egalitate, ordinea listei); prima piesă a
  unei benzi îi dă înălțimea;
- fiecare piesă intră în **prima bandă în care încape** (pe lățimea rămasă și cel mult cât înălțimea benzii); altfel începe o bandă
  nouă, după cea de dinainte, cu distanța pe Y;
- în bandă, piesele stau una după alta, din colț, cu distanța pe X, aliniate la latura benzii dinspre colț;
- benzile merg de-a lungul **laturii lungi a foii** (pe o foaie mai înaltă decât lată, benzile sunt verticale);
- **piesele rămase pe foaie** nu sunt ocolite una câte una: ocupă o bandă întreagă, de la colț până la latura cea mai depărtată a
  lor (plus distanța lor), iar benzile noi încep după ea;
- ce nu încape trece pe foile următoare goale, apoi pe foi noi, ca azi.

Așa, foaia se desparte în două trepte de tăieturi drepte: întâi liniile dintre benzi, de la o margine la alta a zonei așezate, apoi,
în fiecare bandă, liniile dintre piese, pe toată înălțimea benzii. Planul întoarce și benzile (unde sunt și unde sunt tăieturile),
pentru §2.

### §2 Tăieturile comune („Taie cu ghilotina”)

Pe o foaie așezată pe benzi, la distanța cât freza (golul = D, pe X și pe Y), **piesele dreptunghiulare** (conturul exterior un
dreptunghi paralel cu axele foii, fără colțuri rotunjite) se pot despărți cu tăieturi comune: o comandă, într-un pas de anulare, pune
pe foaie o piesă „Ghilotina” cu liniile tăieturilor (căi deschise), cu operația profil pe linie prin toată foaia, marcată
**despărțire**, și le scoate dreptunghiurilor profilul exterior (operațiile dinăuntru rămân). Fiecare linie merge pe mijlocul golului,
deci freza taie exact marginile ambelor piese; liniile de pe marginea zonei așezate taie marginile din afară.

Ordinea (recomandarea): întâi liniile scurte, din benzi, apoi liniile lungi, dintre benzi, ca piesele să rămână legate de foaie cât mai
mult. Liniile lungi taie la urmă, ca orice despărțire.

### §3 Probele

- **Oracolul independent al ghilotinei** (`test/oracles/ghilotina.ts`): pe cutiile așezate (cu golurile lor), caută recursiv o
  tăietură dreaptă de la o margine la alta a bucății curente care nu taie nicio cutie, pe X sau pe Y, până rămâne câte o piesă pe
  bucată. Nu citește benzile planului: le găsește singur. Așezarea pe benzi trebuie să treacă; cea liberă, cu piese rămase pe foaie,
  poate cădea (cazul pe hârtie).
- Cazurile pe hârtie: mărimile de pe benzi (FFDH) pe exemple scrise de mână; nicio suprapunere; distanța cel puțin freza; piesele
  rămase ocupă o bandă întreagă.
- §2: oracolul simulării pe program: fiecare dreptunghi tăiat exact pe margini (prin toată foaia), nimic tăiat înăuntrul lui;
  despărțirile la urmă. Pe piese de aceeași mărime, lungimea tăiată scade față de profilele lor (grila pe hârtie); în general nu:
  liniile merg de la o margine la alta a bucății, și peste deșeu.

### §4 Documentul

§1 nu schimbă documentul (doar locurile instanțelor, ca azi); alegerea „Pe benzi” se ține în browser, cu celelalte alegeri ale
așezării (`cncvs2.asezare`). §2 folosește ce există: căi deschise, profil pe linie, `despartire: true`. Niciuna nu cere v42.

### §5 Feliile

| Felia | Ce aduce | Documentul |
|---|---|---|
| 17.B↑a | așezarea pe benzi în „Așază pe foi” (modelul, dialogul, ținută în browser), cu oracolul ghilotinei | neschimbat |
| 17.B↑b | „Taie cu ghilotina”: liniile comune pe dreptunghiurile așezate la distanța frezei | neschimbat |
| 17.B↑c | partea ghilotinei pe placa etapei 17 (fișa, generatorul, cotele pe oracol) | neschimbat |

## Ce am respins

- **Ghilotina ca operație nouă în document:** liniile ar sta ascunse în operație, nu pe pânză, iar despărțirea foii, care există,
  face deja tot ce trebuie. Liniile vizibile se pot muta, șterge sau verifica cu uneltele de azi.
- **Benzile ghicite din orice așezare:** o așezare liberă, cu piese rămase pe foaie, nu se poate tăia mereu cu ghilotina; omul alege
  „Pe benzi” când vrea asta, iar oracolul spune dacă se poate.
- **Tăieturi comune pe orice contur:** o margine comună curbă cere un drum care servește două piese, cu alte judecăți; dreptunghiurile
  sunt cazul de atelier (corpurile de mobilier).

## Întrebările pentru owner (cu recomandarea întâi)

1. **Ce înseamnă ghilotina pentru tine:** a) așezarea pe benzi și tăieturile comune pe dreptunghiuri, b) doar așezarea pe benzi
   (o tai pe ferăstrăul de panouri), c) doar tăierea foii în panouri dreptunghiulare, fără piese. *Recomandat: a.*
2. **Direcția benzilor:** a) de-a lungul laturii lungi a foii, b) mereu orizontale, c) la alegere. *Recomandat: a.*
3. **Piesele care nu sunt dreptunghiuri, pe benzi:** a) se așază după cutia lor și își păstrează profilul (doar dreptunghiurile primesc
   tăieturi comune), b) refuz. *Recomandat: a.*
4. **Ordinea tăieturilor comune:** a) întâi cele scurte, din benzi, apoi cele lungi, b) invers, ca la ferăstrăul de panouri.
   *Recomandat: a.*
5. **Piesele rămase pe foaie:** a) ocupă o bandă întreagă, iar benzile noi vin după ea, b) refuz („Pe benzi” doar pe o foaie
   goală). *Recomandat: a.*

## Implementarea (17.B↑a)

Gata pe 05.12, pe `wip/16.B-etapa16`, cu recomandările:

- **Modelul** (`src/model/asezare.ts`): `OptiuniAsezare.asezarea` (`libera`, implicit, sau `benzi`); pe benzi, pe fiecare foaie,
  cele mai groase bucăți întâi, după orientarea ei (la egalitate, ordinea aleasă; reparația din recenzia 47557740877, mai jos),
  fiecare în prima bandă cu loc pe lungime (grosimea nu mai trebuie judecată: bucățile vin cele mai groase întâi, deci încap în
  orice bandă de dinainte a foii; o otravă care o scotea a ieșit echivalentă, iar condiția a plecat), altfel o bandă nouă după ultima, cu distanța; benzile de-a lungul laturii lungi a fiecărei
  foi; piesele rămase pe foaie ocupă o bandă de la colț până la latura lor cea mai depărtată, plus distanța lor; ce nu încape trece
  pe foile următoare goale, apoi pe foi noi. **Rotirea pe benzi** încearcă ambele preferințe (latura lungă de-a lungul benzilor sau
  peste ele) și o ia pe cea care pune mai multe (aceeași judecată ca azi); pe o foaie în picioare, piesele 40 × 150 culcate dau 6 + 2
  în loc de 4 + 4. Așezarea liberă, neschimbată.
- **Fereastra** (`src/app/DialogAsezare.tsx`): „Așezarea: liberă, rând cu rând / pe benzi (ghilotină)”; alegerea se ține în
  browser cu celelalte (`cncvs2.asezare`; una ținută de dinainte, fără câmp, dă „liberă”). Manualul, în ambele limbi.
- **Probele:** oracolul independent al ghilotinei (`test/oracles/ghilotina.ts`: tăieturile drepte, căutate singur, și treptele);
  `asezare.ghilotina.test.ts` (8: oracolul pe hârtie, cu roata de cinci care nu se desparte; foaia culcată și cea în picioare pe
  hârtie; colțul dreapta-sus; piesele rămase; rotirea; 60 de foi la întâmplare, fiecare în cel mult 2 trepte, la distanța aleasă,
  în margini; alegerea ținută); `asezare.spec.ts` (fereastra, pe hârtie).
- **Otrăvurile:** `test/otravuri/17.B-a.py`, 12 / 12, plus martorul (B02 de la prima rulare, echivalentă, înlocuită).
- Documentul nu se schimbă; nimic pe server.

**Reparația din recenzia 47557740877 (05.12, felia 17.B↑a-2).** Bucățile se sortau o singură dată, după grosimea pe foaia țintă,
dar fiecare foaie goală următoare își alege singură direcția benzilor (după latura ei lungă). Pe o foaie următoare cu altă
orientare, „cele mai groase întâi” nu mai ținea, iar fără condiția pe grosime o bucată lată intra pe lungime într-o bandă mai
îngustă, iar banda următoare începea peste ea (ținta culcată 300 × 200 plină, apoi o foaie goală în picioare 200 × 300: P2, lată
de 80, în banda de 40 a lui P1, iar banda 2 la 55). Acum fiecare foaie își sortează coada după grosimea pe ea, cu ordinea aleasă la
egalitate; pe foaia țintă și pe foile noi (ca ea), ordinea e chiar cea de dinainte, deci planurile de azi rămân aceleași (placa
17, octet cu octet). Probele (`asezare.ghilotina.test.ts`, 10): o foaie următoare în picioare, pe hârtie, cu o egalitate de
grosime care cere ordinea listei; 80 de cazuri la întâmplare, cu ținta ocupată pe alocuri de o piesă rămasă și o foaie goală
următoare de altă mărime și orientare: fără suprapuneri (și față de piesa rămasă), în cel mult 2 trepte, în margini. Amândouă
cădeau pe codul de dinainte. Otrăvurile: `test/otravuri/17.B-a2.py`; B01 și B02 din `17.B-a.py`, mutate pe sortarea nouă.

## Implementarea (17.B↑b)

Gata pe 05.12, pe `wip/16.B-etapa16`, cu recomandările:

- **Liniile** (`liniiGhilotina`, `src/model/ghilotina.ts`, pură): drumul frezei, la jumătate de freză de margini; zona e cutia
  tuturor, lărgită cu R. Prima despărțire, cu liniile paralele cu latura lungă a zonei; treptele alternează. Între două grupuri,
  câte o linie la R de fiecare margine, una singură (pe mijloc) când golul e cât freza (±0,01). O piesă singură în bucata ei își
  taie marginile care nu stau pe o linie a bucății (ajustarea piesei mai scunde decât banda). Fiecare linie merge pe toată bucata pe
  care o desparte. Ordinea: cele mai adânci întâi, conturul din afară la urmă. Refuzurile: un gol sub freză, o bucată care nu se mai
  desparte cu o linie dreaptă.
- **Planul** (`planGhilotina`): fiecare instanță aleasă e un dreptunghi (un singur profil exterior, pe un nod al cărui contur e un
  dreptunghi cu colțurile în colțurile cutiei instanței; rotit cu 90° merge, oblic nu), tăiat prin toată foaia, fără urechi, cu
  aceeași freză plată și același pas; o piesă pusă și în afara alegerii se refuză (și-ar pierde profilul peste tot).
- **Comenzile** (`comenziGhilotina`), într-un pas: profilul exterior scos din fiecare piesă (o dată pe piesă; ce taie înăuntru
  rămâne), apoi piesa liniilor (căi deschise, câte un element pe linie, în ordinea tăierii), cu instanța în originea foii și
  operația ei: profil pe linie, adâncimea cea mai mare a profilelor scoase, freza, pasul și sensul lor, **despărțire**. Lucrarea le
  taie la urmă (clasa despărțirilor, ADR 0037 §8), în ordinea lor.
- **Acțiunea** `document.ghilotina` („Taie cu ghilotina”), în meniul de clic dreapta și în paletă; refuzul își spune motivul în
  bara de jos. Manualul, în ambele limbi.
- **Probele:** `ghilotina.test.ts` (7: grila pe hârtie, cu lungimea tăiată 1 032 față de 1 376 a profilelor; ajustarea; golul mai mare;
  refuzurile; 40 de foi așezate pe benzi, judecate independent: fiecare latură acoperită la R, nicio linie în piese; comenzile cu
  inversa exactă; programul exportat, pe oracolul simulării: marginile tăiate prin foaie, nimic înăuntrul pieselor afară de gaură,
  gaura înaintea despărțirilor); `asezare.spec.ts` (din fereastră până la anulare). Lungimea tăiată nu scade în general (liniile
  trec și peste deșeu); scade pe piese de aceeași mărime.
- **Otrăvurile:** `test/otravuri/17.B-b.py`, 16 / 16, plus martorul.
- Documentul nu se schimbă; nimic pe server. **Mișcă mașina** (o tăietură nouă): proba pe mașină, cu placa etapei (17.B↑c).

## Implementarea (17.B↑c)

Gata pe 05.12, pe `wip/16.B-etapa16`, fără mașină:

- **Placa 17, partea D** (`docs/etape/placa-17.md`, `test/placi/placa-17/genereaza.ts`): patru dreptunghiuri, d1–d3 de 25 × 25 și
  d4 de 25 × 15, așezate pe benzi la 6 (cât freza plată Ø6, T1), tăiate pe dinafară prin cei 18 mm, cu pasul 6; generatorul le trece
  prin „Taie cu ghilotina” pe drumul acțiunii (`planGhilotina`, `comenziGhilotina`, într-un lot), deci al treilea fișier
  (`placa-17-3-T1.nc`) e ce exportă aplicația. Opt linii, de la treapta cea mai adâncă la contur: ajustarea lui d4 (y = 92), două pe
  x = 163 (linia comună dintre d3 și d4, apoi dintre d1 și d2), y = 113 (dintre rânduri), conturul 132…194 × 82…144; câte trei
  treceri (−6, −12, −18). T2 și T3, neschimbate.
- **Probele** (`placa17.test.ts`): liniile pe hârtie, în ordine, cu trecerile; pe oracolul simulării, fiecare dreptunghi tăiat pe
  margini prin toată foaia (inelul de la 0,3 la 2,7 în afară) și neatins înăuntru; pasul pe material cel mult 6 cu freza plată;
  nimic tăiat în afara celor patru părți. Aurul (`placa17.aur.test.ts`): trei fișiere, octet cu octet, cu amprentele în fișă;
  profilele exterioare scoase și operația despărțirii.
- **Fișa:** cotele (piesele 25,00 × 25,00 și 25,00 × 15,00, ±0,1), prinderea (bandă dublu adezivă sub zona lui D: piesele n-au
  urechi; bucata prinsă doar pe laturile din stânga și de jos, fiindcă conturul trece la 3 mm de celelalte), timpul (7 min 50 s pe
  setările din fabrică ale GRBL 1.1h), ce devin măsurătorile (diametrul efectiv al frezei, pielița de pe fund cu supracursa 0).
- **Otrăvurile:** `test/otravuri/17.B-c.py`, 9 / 9, plus martorul.
- Documentul nu se schimbă; nimic pe server. Tăierea plăcii e a owner-ului.

## Se redeschide dacă

- owner-ul răspunde altfel la întrebări;
- placa etapei arată că liniile comune lasă bavuri sau pași pe muchii (atunci o trecere de finisare pe fiecare margine, la cerere);
- un atelier cere benzi în trei trepte (benzi în benzi).
