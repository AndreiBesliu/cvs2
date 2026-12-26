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
| Legarea capetelor (DXF, SVG, PDF) | fără plafon: gruparea e liniară (bucăți de `tol / 2`, cu cutie) | aceleași grupuri ca la toate perechile | — |
| LZW, RunLength (PDF) | 128 MB pe flux, verificat cât decodează | plafonul fluxului de la Flate | `plafon` / `decodare` |
| WOFF | tabelul cel mult lungimea declarată; suma declarată cel mult 40 MB, înainte de dezarhivare | plafonul de azi al fontului | font stricat |
| TIFF Deflate | cel mult mărimea bucății | ce e peste se tăia oricum | — |
| TIFF, mărimi | latura imaginii și a plăcii 200 000; 16 eșantioane pe pixel; 1 GB pe bandă sau placă | A0 la 600 dpi în gri, într-o bandă: 0,56 GB | `tiff` cu numele |
| DXF MINSERT | plafonul lucrului de azi (un bloc gol nu se mai parcurge) | | `plafon` |
| Glifa compusă | 65 535 de puncte | cât numără TrueType (`maxp`) | glifa sărită (font stricat) |
| EPS | operațiile liniare se numără la plafonul de 20 000 000; 100 de dicționare deschise; 1 000 000 de subcăi pe cale | memoria stă în același plafon | `plafon` / `ps` |
| ZIP | bitul 11 la numele cu diacritice | numele ASCII, octet cu octet ca până acum | — |

**Limite știute.** Legarea rămâne pătratică doar pentru capete aranjate anume în colțuri (cutia aproape, niciun capăt aproape),
în grupuri diferite. Memoria glifelor ținute crește cu numărul de glife diferite (cel mult 65 535 de puncte fiecare). Alte
bombe posibile, neatinse: IFD-uri TIFF cu multe etichete repetate.

**Se redeschide dacă** un fișier real cade peste un plafon.
