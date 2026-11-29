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
   - **a (aplicat):** fișa e a foii active (ca simularea și programul dus în Mașina), iar fișierul e arhiva, cu amprenta ei.
   - b: o pagină pe foaie, fiecare cu frezele, operațiile și desenul ei (o felie a ei, dacă trebuie).
3. **Cum se tipărește.**
   - **a (aplicat):** tipărirea browserului, cu PDF-ul lui; fără un scriitor de PDF al aplicației.
   - b: un PDF scris de aplicație (scriitorul din exportul vectorilor, ADR 0089), descărcat (mai mult cod, același conținut).

## Ce nu face

- Dopurile incrustațiilor au fișierele lor și semifabricatul lor: fișa nu le are (o felie a ei, dacă trebuie).
- Numele frezelor sunt cele din program (ca în tabelul „pe scule” al rezumatului), fără diacritice.

## Probele

- `test/unit/export.fisaLucru.test.ts`: rândurile pe hârtie (ordinea rezumatului, nu a ferestrei; cheia fără rând; amprenta).
- `test/e2e/export.fisaLucru.spec.ts`: după un export cu două freze, frezele și timpii fișei sunt ai tabelului „pe scule”,
  operațiile și timpii lor ai tabelului „pe operații”, timpul întreg al rezumatului, amprenta a fișierului descărcat (sha256
  socotit în probă), originea și Z0, desenul; tipărirea chemată o dată; pe ecran fișa ascunsă, la tipar doar ea; după
  `afterprint`, fișa pleacă, iar butonul tipărește din nou; un parametru schimbat scoate butonul.
- Otrăvurile: `test/otravuri/28.8u.py`.
