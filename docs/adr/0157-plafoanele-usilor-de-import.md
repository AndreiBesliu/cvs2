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
| Lanțuri de filtre și forme (PDF) | fiecare treaptă intră în cei 512 MB; o formă se decodează o dată (cel mult 64 MB ținuți), iar refolosirea intră cât lungimea ei | un filtru de după poate arunca tot, iar `Do` repeta munca | `plafon` / `decodare` |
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

**Se redeschide dacă** un fișier real cade peste un plafon.
