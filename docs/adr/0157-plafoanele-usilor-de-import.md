# ADR 0157: Plafoanele ușilor de import 2D

**Starea:** acceptat pe 26.12.2026. Felia 3.Bx, a opta din auditul din 21.12 (`docs/linii/audit-21-12.md`, „Plafoanele ușilor
de import 2D”), aprobată de owner pe 26.12. **Continuă:** ADR 0035 §7 (plafonul lucrului), ADR 0101, 0104, 0106, 0115, 0229.
**Documentul:** neschimbat. **Mișcă mașina:** nu.

**Problema.** Fișiere mici și stricate (sau răuvoitoare) înghețau fila sau ocupau gigaocteți: rozeta cu zeci de mii de capete în
același punct, bombele LZW / RunLength / Deflate (PDF, WOFF, TIFF), matricele MINSERT cu bloc gol, glifele compuse care se
înmulțesc, programele PostScript cu tablouri de un milion.

**Decizia.** Fiecare ușă refuză devreme, cu un motiv existent; pentru fișierele obișnuite rezultatul nu se schimbă.

| Ce | Plafonul | De ce atât | Refuzul |
|---|---|---|---|
| Legarea capetelor (DXF, SVG, PDF) | liniară pe desenele obișnuite (bucăți de `tol / 2`, cu cutie); peste 1 000 000 + 40 × capete distanțe judecate, pe fișier, nelegate (la DXF, straturile următoare) | două grămezi de capete cu cutiile aproape, dar niciunul aproape de altul, cer toate perechile (un DXF de 3 MB: 19 s) | importă nelegat, spus în raport |
| LZW, RunLength, ASCIIHex, ASCII85 (PDF) | 128 MB pe flux, verificat cât decodează | plafonul fluxului de la Flate | `plafon` / `decodare` |
| Lanțuri de filtre și forme (PDF) | fiecare treaptă intră în cei 512 MB; o formă se decodează o dată (cel mult 64 MB ținuți), iar refolosirea se plătește la lexer, cât e citită | un filtru de după poate arunca tot, iar `Do` repeta munca | `plafon` / `decodare` |
| Operatorii și `Do` (PDF) | 16 octeți pe operator și 512 pe `Do`, în cei 512 MB | o formă goală, sau scurtă, repetată de milioane de ori nu costa nimic | `plafon` / `decodare` |
| `q` și conținutul marcat (PDF) | 10 000 de niveluri; stiva marcată e una pe pagină, fiecare nivel cu ce moștenește | fără plafon, memoria creștea cu fișierul; copiată la fiecare `Do`, costul era pătratic | `plafon` / `adancime` |
| `gsave` (EPS) | o subcale copiată cât 16 operații, un vârf copiat cât una | în cele 20 de milioane încăpeau ~2 GB de copii | `plafon` / `operatii` |
| WOFF | fiecare lungime declarată și suma lor cel mult 40 MB, înainte de dezarhivare (fără operatori pe 32 de biți); tabelul cel mult lungimea lui | plafonul de azi al fontului | font stricat |
| TIFF Deflate | cel mult mărimea bucății | ce e peste se tăia oricum | — |
| TIFF, mărimi | latura imaginii și a plăcii 200 000; 16 eșantioane pe pixel; 1 GB pe un rând de benzi sau plăci, pe toate planurile (placa tăiată la imagine) | A0 la 600 dpi în gri, într-o bandă: 0,56 GB | `tiff` cu numele |
| DXF MINSERT | plafonul lucrului de azi (un bloc gol nu se mai parcurge) | | `plafon` |
| Glifa compusă | 65 535 de puncte | cât numără TrueType (`maxp`) | glifa sărită (font stricat) |
| EPS | operațiile liniare și elementele din proceduri se numără la plafonul de 20 000 000, la fel căutările de nume peste 8 dicționare; 100 de dicționare deschise; 1 000 000 de subcăi pe cale | memoria și timpul stau în același plafon | `plafon` / `ps` |
| ZIP | bitul 11 la numele cu diacritice | numele ASCII, octet cu octet ca până acum | — |

**Limite știute.** Memoria glifelor ținute crește cu numărul de glife diferite (cel mult 65 535 de puncte fiecare). Alte
bombe posibile, neatinse: IFD-uri TIFF cu multe etichete repetate.

**Recenzia (3.Bx-2, 26.12).** Plafonul WOFF se ocolea cu lungimi de peste 2 GB (rotunjirea pe 32 de biți); TIFF aloca de
două ori mărimea bucății și ținea un rând întreg de plăci fără plafon; PDF număra doar ultimul filtru și decoda o formă la
fiecare `Do`; EPS nu număra literalele; legarea era pătratică în aranjamentul advers. Toate, închise mai sus.

**A doua recenzie (3.Bx-3, 26.12), lucruri mai vechi decât felia:** stiva marcată copiată la fiecare `Do`; operatorii și `Do`
fără cost; `q` fără plafon; ASCIIHex și ASCII85 adunați într-un tablou înaintea plafonului; copiile de la `gsave`; bugetul
legării pe strat. Închise mai sus. Tot acolo: o formă sau un flux de obiecte ținute nu mai duc bufferul de lucru, iar un
flux stricat se numără o singură dată, oricât e desenat.

## Implementarea 3.Bx-4 (26.12): regula bugetului PDF

A patra rundă de recenzie pe aceeași ușă a găsit fișiere de zeci de KB care umpleau memoria sau țineau fila minute întregi.
În loc de încă un plafon pe fiecare caz: **orice lucru pe care parserul îl face sau îl ține costă din același buget** (512 MB
„octeți ai totalului”, `PLAFON_DECODARE.total`), iar ce un fișier real nu face are un plafon mic. Tabelul de mai jos
înlocuiește rândurile „Operatorii și `Do`” și „`q` și conținutul marcat” de mai sus.

**Costurile** (`COST_PDF`):

| Ce | Cost | De ce | La buget plin ține |
|---|---|---|---|
| Fiecare jeton al lexerului (și operanzii rămași fără operator) | 16 + octeții parcurși (alb, comentarii, jeton) | orice citire, și din fluxurile de obiecte, și a formelor reluate | ≤ ~30 de milioane de jetoane; ~8–18 s |
| Element pus într-un tablou / dicționar; intrare xref sau de flux de obiecte; grup OCG judecat | 64; plus 256 pentru un șir nevid, un tablou sau un dicționar (obiect de sine stătător în memorie, ~200–300 de octeți) | se țin | ≤ ~8 milioane de elemente simple, ~1,5 milioane de șiruri |
| Obiect parsat (și fiecare „N G obj” la reconstruire) | 256 | se parsează și se ține | ≤ 2 milioane |
| Treaptă de filtru, și un flux decodat fără filtru (chiar gol) | 4096 + octeții intrați, înaintea decodării (deci și dacă decodarea cade), + octeții ieșiți | un `DecompressionStream` gol costă timp; un lanț care nu lasă nimic costă cât citește | ≤ ~130 000 de trepte |
| Subcale a paginii | 64 | se ține până la pictare | ≤ ~5 milioane (~550 MB) |
| `Do` (și fără nume) | 1500 | cât o decodare mică în timp | ≤ ~350 000 |

**Plafoanele de structură** (`PLAFON_STRUCTURA`, refuz `plafon` / `structura`): un jeton (nume, șir, șir hex, cuvânt, număr;
și în EPS) 1 MB; operanzii unui operator 10 000; elementele unui tablou sau dicționar 100 000; lanțul de filtre 8; `q`
100 000, conținutul marcat 10 000.

**Fără muncă repetată** (liniar în loc de pătratic): la reconstruire, „endstream” se caută o dată în tot fișierul; căutarea „N G obj” are margini pe cifre și
alb; un offset dintr-un flux de obiecte se parsează o dată; un OCMD se judecă o dată; un `m` înlocuiește subcalea goală, iar
`h` pe una goală nu face nimic; fluxurile de conținut se lipesc eliberând bucățile (unul singur, deloc); octeții decodați
pleacă fără bufferul de lucru; un flux de nedecodat se numără o dată. `/W` cu toate lățimile 0 (ciclu nesfârșit) e refuzat.

**Măsurat** (nodul 26, container de 4 nuclee, load ~40): cele mai scumpe pagini la buget plin țin până la ~8 s de procesor
(~28 s de ceas la load 40; subcăile fără vârfuri, operatorii) și memoria crește cu până la ~630 MB (subcăile fără vârfuri;
~440 MB cu șirurile mici din tablouri). Înainte: OOM sau minute. Peste acestea nu e o garanție, ci o măsurătoare; garanția
o dă workerul cu termen (felia următoare).

**Apărarea a doua** (workerul cu termen): felia 3.Bx-6, mai jos.

## Recenzia lui 3.Bx-4 (3.Bx-5, 27.12)

- Octeții căutați și săriți de o imagine inline (`BI … EI`) se plătesc: fără `EI`, într-o formă reluată, costau nimic.
- Reconstruirea nu mai taie valorile la următorul „N G obj” (un șir cu acest text strica desenul pe tăcute); bugetul
  mărginește citirea valorilor neînchise.
- Un obiect necerut, stricat sau peste un plafon de structură, nu refuză fișierul: la reconstruire e sărit, iar obiectele
  unui flux de obiecte se parsează abia când sunt cerute.
- Un flux pus de mai multe ori în `/Contents` se decodează o dată; conținutul lipit al paginii are plafonul unui flux.
- Un șir sau un dicționar ținut plătește și alocarea; `)` fără pereche se sar în buclă; predictorul cu biți negativi e un flux
  stricat, nu o cădere.

**Se redeschide dacă** un fișier real cade peste un plafon.

## Workerul cu termen (3.Bx-6, 27.12)

Plafoanele și bugetul rămân. Sub ele, ușile PDF / AI, EPS și DXF citesc fișierul într-un worker al lor
(`src/jobs/lucratorImport.ts`, `bazinImport.ts`, `calculImport.ts`), oprit:

- la răspuns (câte un worker pe citire, fără stare între cereri);
- la anulare (o citire nouă, fișierul următor, închiderea ferestrei);
- la **termen: 60 s**. Cele mai scumpe fișiere pe care plafoanele le lasă să treacă țin ~8 s de procesor; termenul lasă
  loc unui calculator de atelier lent. O gaură a contabilității nu mai poate ține fila: omul primește refuzul „Fișierul
  cere prea mult ca să-l citesc (nu s-a terminat în timp util sau n-a încăput în memorie)”. Același refuz la un worker
  căzut (de obicei fără memorie) sau care trimite un mesaj necitibil.

Alegeri:

- **Doar cititorii intră în worker** (`citestePdf`, `imagineaPaginiiPdf`, `citesteEps`, `citesteDxf`). Imbricarea,
  piesa și textele rămân pe firul principal, cu plafoanele lor. SVG-ul (parserul browserului) și WMF-ul rămân și ele pe
  firul principal; trasarea și modelele 3D au deja workerele lor.
- **Regula de import:** `src/jobs` nu importă ușile (`bazinul-fara-interfata`); calculul importului are regula lui,
  `calculul-importului-doar-usile` (ușile, geometria, modelul), cu capcana ei.
- **În Node (testele), fără `Worker`,** același cod rulează în proces, prin `structuredClone`; în codul construit ramura
  aceea dispare.
- **Costul:** totalul 1 267,7 → 1 285,4 kB (+17,7, sub estimarea de 30–40), pornirea neschimbată (117,4 kB). Cititorii au
  ieșit din bucata importului de pe firul principal (−29 kB); în worker intră ei și copia geometriei (47,8 kB).
  Mai ieftin s-ar putea doar cu workerele construite ca module ES, care ar împărți bucățile cu firul principal: o
  schimbare a tuturor workerelor, în afara feliei.
- **Ce nu face:** termenul nu limitează memoria; un fișier care umple memoria înaintea termenului face workerul să cadă,
  iar browserul poate închide fila dacă toată mașina rămâne fără memorie. Plafoanele rămân prima apărare.
