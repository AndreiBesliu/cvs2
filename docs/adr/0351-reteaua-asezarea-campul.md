# ADR 0351: Contractul modelelor 3D: rețeaua canonică, așezarea, grila și câmpul conservativ

**Starea:** acceptat pe 29.11.2026, în cadrul ADR 0350 (acceptat de owner cu „Da, 1a–8a”): e contractul exact al feliilor
20.1↑a–b, scris înaintea nucleului (`src/model3d/`), ca oracolul (`test/oracles/model3d.ts`, întrebarea 4a) să-l citească
de aici, nu din cod. Nu adaugă nicio decizie de produs; precizează ce ADR 0350 §2–§4 lasă deschis (numerele, ordinea
operațiilor, rotunjirile). O schimbare față de ADR 0350 §3, scrisă la §2.6: locul pe Z e al operației, ca la relief.

## 1. Rețeaua canonică

- **Triunghiurile** sunt în ordinea din fișier, fiecare cu 9 numere (x, y, z de trei ori), în unitățile fișierului.
- Fiecare număr e rotunjit la **Float32** (`Math.fround`); −0 devine 0.
- Un triunghi **se scoate** (numărat) dacă are un număr nefinit sau dacă e degenerat: produsul vectorial (b − a) × (c − a),
  calculat în dublă precizie pe valorile Float32, are toate cele trei componente exact 0.
- Fără normale, fără contopirea vârfurilor, fără reparații.
- **Octeții:** „CVM1” (4 octeți ASCII), numărul triunghiurilor rămase (Uint32, little-endian), apoi numerele (Float32,
  little-endian): 8 + 36 · n octeți. **Amprenta** e SHA-256 a lor, în hexazecimal mic.
- O rețea fără niciun triunghi rămas se refuză la import.
- **STL:** fișierul e binar dacă mărimea lui e exact 84 + 50 · n, cu n citit la octetul 80 (chiar dacă începe cu
  „solid”); altfel e ASCII dacă începe cu „solid” și are un număr de rânduri `vertex x y z` multiplu de 3; altfel se
  refuză. Normalele și atributul din fișier nu se citesc.
- **OBJ** (felia 20.1↑e): rândurile `v x y z [w]` (primele trei numere) și `f a b c …`; indicele unui vârf e numărul de
  dinaintea primului „/”, de la 1, iar unul negativ e față de vârfurile scrise până la față (−1: ultimul). O față cu k
  vârfuri dă k − 2 triunghiuri, în evantai din primul: (a, b, c), (a, c, d), … Un indice 0, nefracționar sau în afara
  vârfurilor, un vârf cu mai puțin de trei numere ori o față cu mai puțin de trei indici refuză fișierul. Liniile (`l`) și
  punctele (`p`) se sar, numărate; restul se ignoră. Fără unitate (se alege în fereastră).
- **3MF** (felia 20.1↑e): arhiva o desface fereastra (partea țintită de relația `3dmodel` din `_rels/.rels`, altfel
  `3D/3dmodel.model`); workerul primește doar partea de model. Un `<!DOCTYPE>` sau un `<!ENTITY>` refuză fișierul.
  Triunghiurile ies în ordinea articolelor din `<build>`; un obiect își dă întâi plasa, apoi componentele, în ordine, în
  adâncime (un ciclu, un obiect lipsă sau peste 32 de niveluri refuză fișierul). Un vârf trece prin transformări pe rând,
  din interior spre afară (a componentei, a obiectului care o cuprinde, …, a articolului), fiecare în dublă precizie, exact
  așa: x' = x·m00 + y·m10 + z·m20 + m30 (y' și z' la fel, cu coloanele 1 și 2), adunate de la stânga; apoi se înmulțește cu
  unitatea fișierului, în mm (micron 0,001, millimeter 1, centimeter 10, inch 25,4, foot 304,8, meter 1000; alta refuză),
  apoi rotunjirea la Float32 de mai sus. Rețeaua unui 3MF e deci în mm, iar unitatea scrisă în fișier se spune. Obiectele
  `support` și `solidsupport` se sar, numărate. Din felia 20.1↑e-2: o componentă sau un articol cu `p:path` (extensia de
  producție) ia obiectul din partea de model arătată a arhivei (lipsă, cu altă unitate sau fără obiect: refuz); cel mult
  1 000 000 de obiecte puse, cu instanțele lor (peste: „prea-mare”); comentariile XML se sar. Un număr stricat al unui vârf
  (OBJ sau 3MF) refuză fișierul. Din felia 20.1↑e-3: un `p:path` spre partea principală ia obiectul din ea; numerele (vârfuri,
  transformări) sunt doar zecimale și finite (`0x10`, `0b11`, `0o7`, `1e999`: refuz).

## 2. Așezarea

Se aplică fiecărui vârf, în dublă precizie, în ordinea de mai jos.

1. **Unitatea:** înmulțirea cu 1 (mm), 25,4 (inch), 10 (cm) sau 1000 (m).
2. **Fața de sus** (o rotație proprie, cu intrări 0 și ±1; direcția numită a modelului ajunge în +Z):

   | Fața | (x, y, z) devine |
   |---|---|
   | sus (+Z) | (x, y, z) |
   | jos (−Z) | (x, −y, −z) |
   | față (−Y) | (x, z, −y) |
   | spate (+Y) | (x, −z, y) |
   | dreapta (+X) | (−z, y, x) |
   | stânga (−X) | (z, y, −x) |

3. **Sferturile de tură** (0–3), în jurul lui Z, în sens trigonometric văzut de sus: (x, y) devine (−y, x), de atâtea ori.
   Fața și tura dau cele 24 de așezări drepte, fără nicio rotunjire.
4. **Unghiurile libere** (grade): rotația în jurul lui X, apoi a lui Y, apoi a lui Z, fiecare după regula mâinii drepte.
   Un unghi 0 nu face nicio înmulțire. În aplicație, sinusul și cosinusul sunt cele proprii (`src/sim/unghi.ts`); oracolul
   le ia din `Math`, deci cu unghiuri libere comparația se face cu toleranță, nu la bit.
5. **Oglindirea** pe X (x devine −x), pe Y (y devine −y), apoi **scara** (sx, sy, sz > 0), prin înmulțire.
6. **Mutarea:** colțul de jos al cutiei rețelei ajunge în (0, 0, 0). Deci rețeaua așezată stă în [0, Lx] × [0, Ly] ×
   [0, Lz], cu originea elementului în colțul stânga-jos, ca la relief, iar cotele ei sunt înălțimi peste baza modelului.
   **Locul pe Z** (vârful la fața plăcii, baza pe fund, o adâncime scrisă) e al operației, prin `planZero`-ul finisării
   și al degroșării (ADR 0312, 0313), nu al rețelei: codul reliefului îl face deja.

## 3. Grila

- Celula `c` e pătrată, în mm, cu 0,001 ≤ c ≤ 100.
- nx = max(1, ⌈Lx / c⌉), ny = max(1, ⌈Ly / c⌉), fiecare cel mult 8192; peste, importul cere o celulă mai mare.
- Celula (i, j), cu j **în sus**, e pătratul închis [i · c, (i + 1) · c] × [j · c, (j + 1) · c]; valoarea ei stă la
  `v[j · nx + i]`.

## 4. Câmpul conservativ

- **Valoarea** unei celule e maximul cotei z peste toate punctele rețelei așezate care stau deasupra pătratului închis al
  celulei. Pentru un triunghi, bucata lui de deasupra pătratului (triunghiul tăiat cu cele patru semiplane, cu z
  interpolat pe muchii) are maximul într-un vârf al ei.
- **Rotunjirea:** în sus, la cel mai mic Float32 care nu e sub maxim.
- **Golul:** o celulă al cărei pătrat nu e atins de niciun triunghi e NaN.
- **Marginile judecății** (calculul în virgulă mobilă nu poate hotărî un contact exact pe latura unui pătrat), cu
  ε = 10⁻⁹ mm:
  - dacă pătratul strâns cu ε pe fiecare latură atinge rețeaua, celula are o valoare, cel puțin maximul de acolo minus ε;
  - dacă pătratul lărgit cu ε nu atinge rețeaua, celula e goală;
  - valoarea nu trece de maximul pe pătratul lărgit, rotunjit în sus, plus 10⁻⁶ mm (un câmp umflat lasă lemn fără motiv).
- Câmpul e **derivat**: nu intră în document și nu trece prin cuantizarea dalelor reliefului (ADR 0311 §5).

## 5. Ce probează oracolul (felia 20.1↑a)

- §1 pe octeți scriși de mână (un triunghi), cu amprenta lor; triunghiurile scoase; STL-ul binar și ASCII, cu aceeași
  amprentă.
- §2 pe o cutie de 4 × 3 × 2: direcția fiecărei fețe, cele 24 de așezări (rotații proprii, toate diferite), unitatea,
  scara, oglindirea, unghiurile.
- §4 pe hârtie: un triunghi înclinat peste 2 × 2 celule; o cutie; treptele plăcii (câmpul e cota celei mai înalte
  terase care atinge celula).
- **CL-ul** (drop-cutter-ul exact pe triunghiuri, din oracolul reliefului) pe trepte (freza plată: cea mai înaltă terasă
  la cel mult R; bila lângă muchie: h − R + √(R² − d²)) și pe semisferă (între sfera înscrisă în plasă și sfera adevărată).
- **Controalele negative**, care cad: eșantionul în nod pe peretele de 0,01 mm (4,5 mm sub model); rotunjirea în jos la
  Float32; câmpul umflat; golul umplut și plinul golit; fața greșită; drop-cutter-ul fără muchii, fără fețe, doar în
  noduri; un traseu pe câmpul din noduri, care scobește.

## Se redeschide dacă

- un fișier real arată că o regulă de aici strică un model (de pildă triunghiuri foarte subțiri scoase ca degenerate):
  atunci o regulă nouă, cu proba ei, și o versiune nouă a octeților („CVM2”), fiindcă amprenta s-ar schimba.
