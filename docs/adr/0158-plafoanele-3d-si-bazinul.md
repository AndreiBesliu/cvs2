# ADR 0158: Plafoanele 3D (VRML, PNG pe 16 biți) și oprirea bazinului cotelor

**Starea:** acceptat pe 26.12.2026. Felia 3.By, a noua din auditul din 21.12 (`docs/linii/audit-21-12.md`), la cuvântul
owner-ului. **Continuă:** ADR 0350 (modelele 3D), ADR 0322 (PNG-ul pe 16 biți), ADR 0323 (bazinul cotelor). **Documentul:**
neschimbat. **Mișcă mașina:** nu (intrările normale ies octet cu octet).

**Problema.** Auditul a găsit trei locuri unde un fișier ostil sau o cădere consumă fără capăt:

1. Cititorul VRML plimbă de fiecare dată un nod refolosit cu `USE`. Câteva mii de octeți de grupuri fără fețe cer miliarde de
   vizite, iar plafonul triunghiurilor nu se atinge niciodată.
2. PNG-ul pe 16 biți al reliefului se desfăcea întâi și abia apoi își verifica mărimea, iar IDAT-ul se desfăcea oricât.
3. Bazinul cotelor nu oprea celelalte workere la prima cădere: lucrau mai departe lângă calculul de rezervă.

**Decizia.**

1. **VRML:** se numără lucrul: fiecare nod vizitat, fiecare intrare din `coordIndex` citită și fiecare nod dintr-o listă de
   noduri parcursă. Peste **8 × triunghiurile maxime (40 000 000)**, refuz cu motivul `prea-repetat`. Un fișier cinstit
   cere cel mult ~4 pe triunghi (intrările `coordIndex` ale triunghiurilor, cu `-1`), deci 20 000 000 la 5 milioane; marja
   e de două ori. Punctele se transformă abia când ajung într-un triunghi (aceeași expresie, aceeași rotunjire în
   Float32), deci o listă mare de puncte refolosită nu mai costă de fiecare dată. Cititoarele OBJ, 3DS, STL și DXF 3D nu
   refolosesc noduri (DXF sare `INSERT`), iar 3MF are deja plafonul instanțelor (cuvintele și vârfurile lor au plafoanele din
   „A cincea recenzie”).
2. **PNG pe 16 biți:** mărimea din antet se verifică înaintea citirii întregului fișier și înaintea desfacerii (latura cel
   mult 8 192, plafonul reliefului; a doua verificare în `citestePng`, pe ultimul IHDR). Desfacerea e plafonată la
   mărimea cerută de antet plus 1 MiB (surplusul mic se ignoră, ca până acum); peste, „stricat”.
3. **Bazinul cotelor:** un semnal al bazinului, legat de cel al apelantului; primul lot căzut îl anulează, deci celelalte
   workere se opresc înainte de calculul de rezervă (ca la câmpurile modelelor).

## După recenzie (felia 3.By-2, 26.12.2026)

1. **Unitățile VRML nu costau la fel.** Un `Transform` își face matricele (~1–6 µs), o intrare din `coordIndex` ~0,02 µs:
   un lanț de `Transform` de 19 kB ținea 66 s, peste termenul bazinului (60 s), deci ajungea tot „n-a răspuns”. Un
   `Transform` cântărește acum **64** de unități, iar un `children` cu un singur nod se numără (1). Cele mai rele fișiere
   măsurate sunt refuzate în ~2–3 s. Un fișier cinstit cu 20 000 de piese mici trece (~1,3 milioane de unități).
2. **PNG-ul pe 16 biți la plafon** (RGBA16 de 8192², 0,5 MB în fișier) lua ~3,6 GiB. Acum rândurile se defiltrează pe loc
   în octeții desfăcuți, iar relieful scoate doar sursa lui (luminanța sau canalul), rând cu rând, fără RGBA în virgulă
   mobilă. Octeții desfăcuți au plafon: **8192 × (8192 × 6 + 1)** (un RGB pe 16 biți la latura maximă, ~384 MiB); un RGBA pe
   16 biți peste ~50 de milioane de pixeli se refuză, cu motivul lui (`png-canale`), înaintea desfacerii.
3. **Blocurile și fișierul:** cel mult 200 000 de blocuri într-un PNG; un fișier de imagine peste 400 MiB nu se citește ca
   relief (`fisier-mare`).

## A doua recenzie (felia 3.By-3, 26.12.2026)

1. **Ponderea 64 refuza fișiere cinstite** (350 000 de cuburi cu `USE`; 560 000 de dale fără niciun `DEF`). Se plătește acum
   doar la a doua vizită a aceluiași `Transform`. **Granița de refuz:** 8 × 5 000 000 = 40 000 000 de pași; un fișier cinstit
   cere pe triunghi ~4 (intrările `coordIndex`) plus nodurile pieselor mici (cel mai scump măsurat, dalele de 2 triunghiuri,
   ~7). Lanțurile și frunzele `Transform` refolosite rămân refuzate (marginea de timp: „A patra recenzie”).
2. **Memoria parsării:** cel mult 4 000 000 de noduri și 12 000 000 de câmpuri distincte, altfel `prea-mare` (30 MB de
   `a{}`: ~1,1 GB în loc de 2,7 GB și mai mult). Un `Transform` distinct se plătește o singură dată, deci plafonul
   nodurilor mărginește și timpul unei scene fără refolosiri.
3. **TIFF ca relief:** doar sursa reliefului, rând cu rând, cu orientarea aplicată pe grila gri (gri 8192²: 3,0 GB →
   ~1,0 GB; 5000² rotit: 1,6 GB → 0,44 GB); ieșirea, aceeași.
4. **PNG-ul pe 16 biți:** canalele se judecă din antet, înaintea citirii; octeții desfăcuți se eliberează după ce sursa e
   scoasă (RGB16 8192²: 3,3 GB → 1,1 GB); peste 200 000 de blocuri, refuz cu motivul lui.

## A treia recenzie (felia 3.By-4, 26.12.2026)

1. **Un grup cu `Transform`-uri, refolosit cinstit** (rânduri de 100 de dale, 560 000 în 0,3 MB) era refuzat. Fiecare triunghi
   dat scade acum **32** din suprataxa vizitelor repetate: două triunghiuri pe `Transform` o anulează, iar o scenă refolosită
   e mărginită de lucrul ei adevărat (triunghiurile, cel mult 5 000 000). Scenele fără fețe destule rămân refuzate. Mesajul
   sfătuiește iar exportul fără refolosiri.
2. **Cuvintele:** un cuvânt (nume, număr, fel de nod) are cel mult **65 536** de caractere și se face dintr-o bucată; mai
   lung, fișierul se refuză ca `format`. Făcut caracter cu caracter, un cuvânt cerea ~40 de octeți pe caracter.
3. **Banda Deflate a unui TIFF** se oprește deja la mărimea ei (felia 3.Bx, ADR 0157, intrată în `main` între timp).
4. **Nodurile VRML:** o piesă cu aspect are 6 noduri (`Transform`, `Shape`, `IndexedFaceSet`, `Coordinate`, `Appearance`,
   `Material`) și ~9 câmpuri, deci 560 000 de piese fac ~3,4 milioane de noduri și ~5 milioane de câmpuri, sub plafoane.
5. Un PNG întrețesut peste plafonul desfăcut spune întâi că e întrețesut, ca înainte.

## A patra recenzie (felia 3.By-5, 26.12.2026)

1. **Creditul se cumpăra cu triunghiuri degenerate** (un punct, `coordIndex [0 0 … -1]`: 4,99 milioane din ~20 kB, deci
   ~3 milioane de vizite repetate). Credit dau acum doar triunghiurile cu arie, cele pe care `strange` le păstrează (numere
   finite, arie nenulă). N-am pus cost pe cele degenerate: plafonul triunghiurilor le mărginește deja.
2. **Factorii matricei** unui `Transform` refolosit se țin pe nod (cel mult 4 096 de noduri), în aceeași ordine a înmulțirilor,
   deci ieșirea e aceeași la bit. Unghiuri uriașe sau denormale nu mai costă de fiecare dată.
3. **Marginea de timp:** vezi „A cincea recenzie”, punctul 6 (cifrele de aici au fost îndreptate).
4. **Cuvintele** se fac caracter cu caracter: `String.fromCharCode.apply` cu 65 536 de argumente depășea stiva unui worker
   (~500 kB în Chromium) și dădea „altă greșeală”, nu „format”. Plafonul lungimii ține memoria.
5. **Textele:** `prea-repetat` pomenește și rețeaua foarte mare (un singur `IndexedFaceSet` de peste ~10 milioane de
   triunghiuri ajunge la plafonul pașilor înaintea celui al triunghiurilor).
6. **PNG-ul pe 16 biți:** un al doilea `IHDR` se refuză („stricat”), iar un antet întrețesut se refuză din primii octeți;
   verificarea din antet și cititorul judecă același `IHDR`.

## A cincea recenzie (felia 3.By-6, 27.12.2026)

1. **Numele lungi blocau VRML.** Peste 16 383 de caractere, V8 dă unui șir un hash făcut doar din lungime, deci un `Map` cu
   nume de aceeași lungime devine o listă (4 700 de nume de 65 536: 143 s). **Un cuvânt are cel mult 4 096** (constanta comună
   `CUVANT_MAXIM`, în `retea.ts`). La 3MF, id-urile obiectelor au cel mult 256, căile și numele atributelor cel mult 4 096, iar
   o intrare de arhivă cu un nume mai lung nu intră în părți.
2. **PNG pe 16 biți:** se citește doar blocul `tEXt` al aplicației (`cncvs2-relief`, cel mult 4 096 de octeți); restul se sar
   fără să fie decodate (50 MB de text țineau un heap de 1,6 GB).
3. **VRML, elementele listelor:** cel mult **40 000 000** pe tot fișierul (numere, noduri, referințe `USE`), refuz `prea-mare`
   (60 de milioane de numere luau 1,57 GB; peste ~112 milioane, `RangeError`). O rețea de 5 milioane de triunghiuri cu vârfuri
   comune cere ~28 de milioane; una fără vârfuri comune ar cere ~65, deci un VRML scris așa la plafonul triunghiurilor e refuzat.
4. **OBJ, STL text, DXF 3D:** un număr, respectiv un rând, are cel mult 4 096 de caractere (un număr de 30 MB dădea 1,2 GB).
   OBJ are cel mult **15 000 000 de vârfuri** (cât 5 milioane de triunghiuri fără vârfuri comune), iar o față cu mai mulți indici
   decât plafonul triunghiurilor permite se refuză.
5. **Denormalele:** intrările matricelor VRML sub 1e-300 sunt 0, în factori și în produse. Fișierele cinstite ies la bit la fel.
6. **Marginea de timp:** cifrele de aici erau incomplete (memoria); vezi „A șasea recenzie”, punctul 6.
7. **Creditul** se dă doar triunghiurilor cu coordonate finite și arie; **PNG întrețesut pe 16 biți** are textul lui
   (`png-intretesut`: „salvează-l neîntrețesut”).

## A șasea recenzie (felia 3.By-7, 02.01.2027)

1. **3MF, `_rels/.rels`:** expresia care căuta `<Relationship …>` rulează pe firul paginii și era pătratică pe un fișier fără
   `>` (1,9 kB: 10 s în Chrome). Acum etichetele se parcurg liniar, cu plafon de 8 MiB pe fișier. Numele intrărilor arhivei se
   citesc ca UTF-8, ca `p:path` (o cale cu diacritice era refuzată).
2. **`numarZecimal`** era pătratic pe un cuvânt stricat (`\d+\.?\d*`): acum `\d+(?:\.\d*)?`, aceleași texte recunoscute.
3. **`trimf.ts`:** etichetele XML se citesc liniar, numele atributelor se încearcă doar de la început, iar o valoare numerică de
   peste 4 096 de caractere refuză fișierul.
4. **VRML, memoria:** câmpurile necitite (normale, UV, culori, `Script` …) se parsează pentru `DEF`, dar nu se țin și nu se
   numără; nodurile, câmpurile ținute și elementele lor au un **buget comun**, în locul plafonului separat al elementelor
   (cifrele lui, schimbate în „A șaptea recenzie”). Plafoanele nodurilor (4 milioane) și ale câmpurilor (12 milioane) rămân.
5. **DXF 3D:** perechile se țin în tablouri tipizate (codul și locul valorii), iar entitățile doar codurile citite (punctele și
   steagurile); o polilinie ține locul și steagul fiecărui vârf. 300 MB de perechi scurte: ~0,95 GB în loc de 4,5 GB.
6. **Marginea de timp și de memorie** (Node, fișierul citit de pe disc, mașină de 4 nuclee; load ~30 la măsurătorile de
   memorie, deci timpul de perete e de 2–3 ori timpul de procesor):
   - un VRML cinstit de 5 milioane de triunghiuri (213 MB): ~9 s CPU, ~1,0 GB;
   - fișierele cinstite cu multe piese cer **1,8–2,3 GB pe amândouă versiunile** (cu și fără buget): 600 000 de piese
     (148 MB) ~1,8 GB și ~25 s CPU; 540 000 cu aspect (172 MB) ~1,8–2,3 GB și ~29 s CPU; 625 000 cu aspect (196 MB, chiar
     plafonul de 5 milioane de triunghiuri) ~1,9 GB și ~31 s CPU;
   - ostil, la bugetul de 300 000 000: 4 milioane de noduri cu un câmp și 23 de milioane de numere (130 MB): refuzat în
     ~15 s CPU, ~2,6 GB (cel mai mult măsurat); 2,15 milioane de noduri cu trei câmpuri: ~13 s, ~2,2 GB; 100 de milioane de
     numere într-o listă (200 MB): ~11 s, ~1,7 GB; 50 de milioane de `USE`: `prea-repetat`, ~1,1 GB;
   - 300 MB de numere într-un câmp necitit: 18–22 s CPU (codul de dinainte refuza în 7–8 s, dar ținea totul în memorie);
   - ostil, cu unghiuri uriașe sau matrice denormală: 9–18 s CPU (cu mașina încărcată), sub termenul bazinului (60 s).
   Deci un fișier ostil poate cere ~2,6 GB într-un worker (limita unui worker de browser e de ~4 GB) și ceva mai mult timp.

## A șaptea recenzie (felia 3.By-8, 02.01.2027)

Bugetul comun de 50 000 000 refuza fișiere cinstite pe care versiunea de dinainte le citea (600 000 de piese; 540 000 cu
aspect). Decizie (aplicată cu recomandarea, spusă owner-ului): **un fișier cinstit primit înainte nu se refuză.**

1. **Bugetul: 300 000 000 de unități de ~8 octeți**, cu ponderile după memoria măsurată: nod 16 (~130 de octeți), câmp
   ținut 32 (primul câmp al unui nod, ~380 de octeți, cu harta lui; următoarele, ~220), element de listă sau număr 3 (26 de
   octeți la vârf, cu creșterea tabloului), numele dintr-un `DEF` 8 + ⌈litere / 4⌉ (~225 de octeți la 36 de litere). O piesă
   cinstită cu aspect costă ~450, deci 625 000 de piese (plafonul de 5 milioane de triunghiuri) încap în ~281 000 000.
2. **Refuzul bugetului are motivul lui** (`prea-complex`) și textul lui: spune bugetul depășit, nu un număr de noduri și de
   câmpuri pe care fișierul nu le are. `prea-mare` rămâne pentru plafoanele nodurilor și ale câmpurilor.
3. **Numele din `DEF` intră în buget** (un fișier cu 4 milioane de nume de 36 de litere trecea cu 2,4 GB).
4. **DXF 3D:** perechile se țin în bucăți de 2^14, făcute pe măsură, nu în tablouri dimensionate după numărul de rânduri
   (un fișier de 300 MB numai din rânduri goale rezerva 2 × 600 MB înaintea refuzului). O scriere peste capătul unei bucăți e
   o eroare, nu se pierde pe tăcute.

**Ce rămâne.**

- 3MF, DXF, OBJ, STL: fișierul întreg e în memorie (cel mult 300 MB), cu textele lui XML.

- PNG-ul pe 8 biți, JPEG-ul, WebP-ul, GIF-ul și BMP-ul le decodează browserul întregi înaintea verificării mărimii (1 MB
  care anunță 16 384² devine ~1 GiB), în relief, în trasare și în imaginile de pe foaie, fiecare cu plafonul ei. Citirea
  mărimii din antet, într-un singur loc, rămâne o felie nouă, la cuvântul owner-ului.
- Calculul reliefului la 8192² ține oricum câteva tablouri de 64 de milioane de valori (sursa, netezirea, stratul).
