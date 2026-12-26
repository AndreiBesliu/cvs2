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

**Ce rămâne.** PNG-ul pe 8 biți îl decodează browserul întreg înaintea verificării mărimii (ca până acum).
