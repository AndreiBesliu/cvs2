# ADR 0293: Fișa de lucru tipărită, din Rezultatul ferestrei „Exportă G-code”

**Starea:** acceptat pe 29.11.2026 (owner-ul, în sesiunea liniei exportului: „ok, porneste 1 si 2”, la propunerea „«Tipărește
fișa» în Rezultat […]: o pagină de lipit lângă mașină, cu frezele în ordinea montării, Z0 și originea, timpul fiecărei
operații și desenul foii”). Alegerile mărunte de mai jos sunt cu recomandarea aplicată; owner-ul le poate întoarce. Al
patrulea număr al intervalului 0290–0299, al liniei exportului (ramura `wip/28.8-export`, canalul `export`). Completează ADR
0290–0292; nu le schimbă.

**De unde vine:** auditul ferestrei exportului (`docs/linii/audit-export.md`, „Ce lipsește față de prag și față de ArtCAM /
DeskProto”, punctul 6): ArtCAM are un rezumat al traseelor de tipărit; aici, raportul foilor are lista de tăiere, iar
Rezultatul are rezumatul jobului, separat, și nimic nu se tipărește dintr-o bucată pentru omul de la mașină. Doar funcția;
nimic copiat.

## Ce face

- **Butonul „Tipărește fișa de lucru”**, în Rezultat › Fișierele, lângă „Deschide în Mașina”, doar după un export cu timpul
  socotit (rezumatul jobului `ok`). Un parametru schimbat face rezultatul vechi: butonul pleacă odată cu el.
- La clic, aplicația cere foaia exportată (mărimea, materialul, desenul: SVG-ul exportului de vectori, ca în raportul
  foilor, cu scriitorii aduși abia acum), pune fișa sub `body` (un portal) și cheamă tipărirea browserului (pe hârtie sau
  ca PDF, de acolo). Pe ecran fișa nu se vede; la tipar se vede doar ea (`@media print`, alături de regula raportului
  foilor). După tipărire (`afterprint`), fișa pleacă; butonul rămâne.
- **Ce scrie fișa:** foaia (mărimea, materialul scris de om) și desenul ei; XY0, Z0, Z-ul sigur, postul și unitățile;
  fișierul de încărcat, cu primele 12 caractere ale amprentei SHA-256 (de comparat cu cel din mașină); frezele în ordinea
  montării și operațiile în ordinea tăierii, fiecare cu timpul ei; la operații, numele întreg (cu locul), freza și
  adâncimea pe care o taie lucrarea (rândul „pe hârtie”, ADR 0291 §1); pornirea și finalul, timpul întreg, opririle pentru
  schimbarea frezei; la capăt, ce de verificat înainte de pornire.
- **De unde vin rândurile:** din rezumatul jobului exportat (`RezumatJob`, socotit pe octeții programului): ordinea frezelor
  și a operațiilor și timpii sunt ai programului, nu ai ferestrei. Fereastra dă doar numele, freza și adâncimea, după
  cheie. Calculul e pur (`src/ui/fisaLucru.ts`); componenta (`src/ui/FisaLucruTipar.tsx`) doar scrie.
- **Nimic nu se ține:** nici în document, nici în browser, nici pe server. Programul, octet cu octet.

## Alegerile (recomandarea aplicată)

1. **Unde stă butonul.**
   - **a (aplicat):** în Rezultat › Fișierele, lângă „Deschide în Mașina”: fișa e a fișierelor descărcate.
   - b: în piciorul ferestrei, lângă Exportă (s-ar vedea și înaintea exportului, fără nimic de tipărit).
2. **Cu „Toate foile”.**
   - a (aplicat până pe 14.12): fișa e a foii active (ca simularea și programul dus în Mașina), iar fișierul e arhiva, cu
     amprenta ei.
   - **b (aplicat din 14.12, felia 28.8↑y):** o pagină pe foaie, fiecare cu frezele, operațiile și desenul ei. Owner-ul, prin
     sesiunea principală, la propunerea liniei: „mergem cu recomandarile tale”.
3. **Cum se tipărește.**
   - **a (aplicat):** tipărirea browserului, cu PDF-ul lui; fără un scriitor de PDF al aplicației.
   - b: un PDF scris de aplicație (scriitorul din exportul vectorilor, ADR 0089), descărcat (mai mult cod, același conținut).

## Ce nu face

- Dopurile incrustațiilor au fișierele lor și semifabricatul lor: fișa nu le avea (o felie a ei, dacă trebuie). **Din 14.12
  le are** (felia 28.8↑z, mai jos).
- Numele frezelor sunt cele din program (ca în tabelul „pe scule” al rezumatului), fără diacritice.

## Probele

- `test/unit/export.fisaLucru.test.ts`: rândurile pe hârtie (ordinea rezumatului, nu a ferestrei; cheia fără rând; amprenta).
- `test/e2e/export.fisaLucru.spec.ts`: după un export cu două freze, frezele și timpii fișei sunt ai tabelului „pe scule”,
  operațiile și timpii lor ai tabelului „pe operații”, timpul întreg al rezumatului, amprenta a fișierului descărcat (sha256
  socotit în probă), originea și Z0, desenul; tipărirea chemată o dată; pe ecran fișa ascunsă, la tipar doar ea; după
  `afterprint`, fișa pleacă, iar butonul tipărește din nou; un parametru schimbat scoate butonul.
- Otrăvurile: `test/otravuri/28.8u.py`.

## Implementarea 28.8↑y (14.12.2026): o pagină pe foaie, la „Toate foile”

La „mergem cu recomandarile tale” al owner-ului (14.12, seara, adus de sesiunea principală), la propunerea liniei din aceeași
zi: alegerea 2 trece pe b. Fără schemă nouă, programul și arhiva octet cu octet, pornirea neschimbată (totul e în bucata
ferestrei, adusă la cerere).

- **Paginile:** cu „Toate foile”, „Tipărește fișa de lucru” face câte o pagină pe foaia din arhivă, în ordinea ei; foile
  identice (tăiate cu același program) au o singură pagină, cu ele numite în titlu („Foaia 1 ×2 (și Foaia 2)”, textul
  Rezultatului pe foi). Fiecare pagină are mărimea, materialul și desenul foii ei, frezele, operațiile și timpii rezumatului
  ei (`FoaieExportata.rezumat`, din 28.8↑q) și fișierele ei din arhivă, fiecare cu începutul amprentei lui, cea pe care o
  vede mașina după dezarhivare, cu arhiva numită dedesubt. Fără „Toate foile”, o singură pagină, ca înainte.
- **La tipar,** fiecare pagină începe pe o foaie de hârtie nouă (`break-before: page`). Doar unele foi se aleg din fereastra
  de tipărire a browserului (paginile), deci nu e nevoie de o alegere în aplicație.
- **O foaie fără timp socotit** (rezumatul ei nu e `ok`) își are pagina, cu foaia, fișierele și motivul, fără tabele: fișa
  nu sare pe tăcute o foaie care se taie.
- **Calculul** (`calculeazaToateFoile`) dă acum, pe fiecare foaie, `id` (al primei din grupul identic: desenul paginii) și
  `amprente` (SHA-256 al fiecărui fișier al ei din arhivă, în ordinea lui `fisiere`), socotite din aceiași octeți scriși în
  arhivă. Paginile le face `paginiFisa` (`src/ui/fisaLucru.ts`, pur), desenul fiecărei foi îl cere fereastra cu id-ul ei
  (`foaieTipar(id)`, `doarFoaia` pe documentul întreg), iar `FisaLucruTipar` scrie paginile, după ce le-au venit desenele.
- **Probele:** `export.fisaLucru.test.ts` (paginile pe hârtie: ordinea, foile identice, amprentele fiecărui fișier, foaia
  fără timp), `export.foi.test.ts` (id-ul primei foi identice și amprentele fișierelor din arhivă, pe o foaie cu două
  fișiere), `export.fisaLucru.spec.ts` (trei foi, a doua copia legată a primei: două pagini, titlurile, operațiile, fișierele
  cu amprentele socotite în probă din arhiva descărcată, timpul fiecărei pagini față de Rezultatul pe foi, desenele
  diferite, ruptura de pagină la tipar).
- **Otrăvurile:** `test/otravuri/28.8y.py`; ancorele E05 și E08 din `28.8u.py`, mutate pe codul nou.

## Implementarea 28.8↑z (14.12.2026): fișa dopurilor

Tot la „mergem cu recomandarile tale” (14.12): după pagina foii, câte o pagină pe dopul unei incrustații. Fără schemă nouă,
programul octet cu octet, pornirea +1 octet gzip (116 535 → 116 536 în bucata ei; 117,0 kB la poartă, neschimbat).

- **Ce scrie pagina dopului:** „Dopul N” (de la 1, pe foaie, ca fișierul lui), incrustația pentru care e (numele rândului ei),
  semifabricatul (lățimea, înălțimea, grosimea cea mai mică; la dopul decupat, grosimea exactă a plăcii, cu punți), XY0 în
  colțul ales, **Z0 pe fața semifabricatului, oricare ar fi Z0 al foii** (dopul se taie mereu așa, ADR 0170 §3), Z-ul sigur,
  postul, fișierele lui cu începutul amprentei, frezele programului lui în ordinea montării, cu timpul fiecăreia, timpul întreg
  și opririle. Fără desen și fără tabelul operațiilor: dopul e tot operația incrustației, iar tabelul i-ar fi pus freza
  locașului. Fișierele dopurilor nu mai stau pe pagina foii.
- **Rezumatul dopului** îl socotește workerul CAM, pe octeții programului dopului, ca pe al foii (cu un fișier pe freză, unit
  din fișierele lui): `DopExportat.rezumat`. Starea ferestrei ține pe fiecare fișier al dopului numărul dopului și rezumatul
  lui (`StareExport.dopuri`), iar fereastra le strânge pe dop.
- **Cu „Toate foile”,** fiecare foaie își poartă dopurile (`FoaieExportata.dopuri`: semifabricatul, rezumatul, fișierele lor
  din arhivă și amprentele lor), iar paginile lor vin după pagina foii.
- **Probele:** `export.fisaLucru.dopuri.test.ts` (rezumatul dopului față de sculele din programul lui și suma timpilor; cu un
  fișier pe freză; dopurile unei foi la „Toate foile”, cu fișierele și amprentele din arhivă și rezumatul dopului exportat cu
  foaia singură; paginile pe hârtie), `export.fisaLucru.spec.ts` (+1: incrustația în V pe un cerc, pagina dopului față de
  fișierul dopului descărcat).
- **Otrăvurile:** `test/otravuri/28.8z.py`; ancorele mutate în `28.8y.py` (Y05, C03, E02) și `28.8u.py` (U03).
