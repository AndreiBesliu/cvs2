# ADR 0294: Două butoane, „Importă” și „Exportă”; vectorii în fereastra exportului

**Starea:** acceptat pe 29.11.2026 (owner-ul, în sesiunea liniei exportului, cu o captură a panoului „Exportă vectori”:
„vreau sa unim exporturile astea cu g-code. adica, vreau defpat 2 butoate Import/Export. atat!”). Alegerile mărunte de mai
jos sunt cu recomandarea aplicată; owner-ul le poate întoarce. Al cincilea număr al intervalului 0290–0299, al liniei
exportului. Schimbă ADR 0104 §8 (fișierele din bara de sus erau trei: importul, „Exportă vectori”, „Exportă G-code”) și
locul panoului din ADR 0088; nu schimbă scriitorii (ADR 0088, 0089) și nici programul.

## Ce face

- **În bara de sus, grupul fișierelor are două butoane, cu iconița și cuvântul:** **Importă** (aceeași acțiune,
  `import.svg`, toate formatele de până acum) și **Exportă**. Butonul „Exportă vectori” (panoul de sub el) pleacă. În
  paletă, numele întregi rămân: „Importă SVG / DXF / PDF / AI / EPS / WMF / imagine…” și „Exportă G-code / DXF / SVG / PDF /
  EPS…”.
- **„Exportă” deschide fereastra exportului.** Sub titlu, cartonașele formatului: **G-code**, **DXF**, **SVG**, **PDF**,
  **EPS**. Cu G-code, fereastra e cea de până acum (lista, fișele, Rezultatul). Cu un format de vectori, fereastra arată doar
  ce ține de vectori: nota formatului, „Cu conturul foii”, „Cu cotele (N)” (pe o foaie cu cote) și Exportă, care descarcă
  fișierul, ca panoul de până acum (aceiași octeți).
- **Când se poate apăsa „Exportă”:** cu forme pe foaie (altfel „Desenează întâi ceva”) și cu dreptul de a exporta vectori
  (`export-vectori`, pe care îl are orice plan). Un program G-code cere, ca până acum, o operație și dreptul `export-gcode`:
  fără ele, fereastra se deschide, iar cu G-code ales spune motivul în locul listei, cu Exportă oprit; vectorii merg. Așa,
  „Exportă” nu e oprit pe o foaie fără operații sau pe un plan expirat, cum nu era nici „Exportă vectori”.
- **Formatul ținut:** fereastra se deschide pe formatul ales ultima oară în fila asta (la început, G-code). „Trimite la
  mașină” (Atelierul), „Editează în Exportă G-code” (panoul) și rândul „Exportă G-code” din paletă o deschid pe G-code.
- **Acțiunile:** `export.gcode` rămâne id-ul butonului „Exportă” (al barei, al paletei, al tastei, al probelor și al
  utilizării), acum „deschide fereastra exportului”, cu dreptul `export-vectori`; programul îl scrie acțiunea nouă
  `export.program` („Exportă G-code”), cu regulile de azi (`deExportat`, `export-gcode`).

## Alegerile (recomandarea aplicată)

1. **Unde se aleg vectorii.**
   - **a (aplicat):** cartonașele formatului, sus în fereastra exportului (cererea: „unim exporturile astea cu g-code”).
   - b: „Exportă” deschide un meniu mic: „G-code pentru mașină…” și „Vectori (DXF, SVG, PDF, EPS)…”, fiecare cu fereastra lui.
2. **Formatul la deschidere.**
   - **a (aplicat):** ultimul ales în fila asta (la început, G-code); nu se ține în browser.
   - b: mereu G-code.
3. **Cum arată butoanele.**
   - **a (aplicat):** iconița și cuvântul („Importă”, „Exportă”); „Exportă” rămâne butonul principal (plin).
   - b: doar cuvântul.

## Ce nu se schimbă

- Scriitorii DXF, SVG, PDF, EPS, numele fișierelor (`cncvs2-foaia-N.dxf`), straturile, cotele în export (ADR 0330 §7, §10),
  setările lor (Setări › Cotele › Exportul): aceleași. Exportul vectorilor e tot al foii active.
- Programul G-code, octet cu octet; fereastra cu G-code ales, la fel.
- Importul: același dialog, aceleași formate.

## Probele

- `test/unit/actiuni.export.test.ts`: „Exportă” (`export.gcode`) activ cu forme, și fără operații; oprit fără forme; dreptul
  lui e `export-vectori`. `export.program`, regulile de până acum (fără forme, fără operații, `export-gcode`).
- `test/e2e/export.formate.spec.ts`: bara are doar „Importă” și „Exportă”, cu cuvintele; formatul ales rămâne la redeschidere;
  „Trimite la mașină” și paleta pe G-code; cu un plan expirat, „Exportă” se deschide, G-code spune motivul, iar DXF se descarcă.
- `test/e2e/vectori.spec.ts`, `test/e2e/cote.export.spec.ts`: același conținut al fișierelor, pe drumul nou.
- Otrăvurile: `test/otravuri/28.8v.py`.
