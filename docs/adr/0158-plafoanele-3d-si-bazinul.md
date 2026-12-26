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
   refolosesc noduri (DXF sare `INSERT`), iar 3MF are deja plafonul instanțelor.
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

**Ce rămâne.**

- PNG-ul pe 8 biți, JPEG-ul, WebP-ul, GIF-ul și BMP-ul le decodează browserul întregi înaintea verificării mărimii (1 MB
  care anunță 16 384² devine ~1 GiB), în relief, în trasare și în imaginile de pe foaie, fiecare cu plafonul ei. Citirea
  mărimii din antet, într-un singur loc, e propusă ca felia 3.By-3.
- Calculul reliefului la 8192² ține oricum câteva tablouri de 64 de milioane de valori (sursa, netezirea, stratul).
