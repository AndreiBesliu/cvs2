# Lista de otrăvuri a feliei 21.E↑-2 (după recenzia lui 21.E↑; ADR 0380 §2, precizarea din 26.12, și §5, marginile), 26.12.2026,
# alese de autor: extrudarea ca unire a părților căii, cu „cea mai apropiată dintre părțile care acoperă celula”
# (`src/relief/vectori.ts`), și marja intervalului de celule al patrulaterelor celor două șine (`src/relief/sine.ts`). Prinse de
# `relief.vectori.goluri.test.ts` (pe hârtie, golurile, trasee la întâmplare cu un profil de 8 mm față de oracol) și de
# `relief.vectori.test.ts` (pe hârtie și matricea față de oracol). Plus un martor. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă, după commit. Otrăvurile vechi ale extrudării (21.E.py, E09–E15) sunt mutate pe codul nou.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/relief/vectori.ts'
S = 'src/relief/sine.ts'

o('F00', V, "    // Bucățile blocului în ordinea marginii; centrul blocului, de la care se socotesc marginile.",
  "    // Bucățile blocului în ordinea marginii;  centrul blocului, de la care se socotesc marginile.", 'pur',
  'martorul: un spațiu într-un comentariu (trebuie să scape). Mutată în 21.E↑-3 și în 21.E↑-4')

# ---- Extrudarea: părțile (mutate în 21.E↑-3 pe codul nou, cu același înțeles) ----
o('F01', V, "    if (u >= 0 && u <= W) { dMin = d; idMin = id; uMin = u; }", "    { dMin = d; idMin = id; uMin = u; }", 'pur',
  'câștigă cea mai apropiată parte, chiar dacă nu acoperă celula: groapa din spatele capătului drept, înapoi. Mutată în 21.E↑-3')
o('F02', V, "&& (dorita === 0 || pv !== -dorita) && laInceput((li + 1) % nl, x, y)) parte(dv, latura, 3 * li + 1);",
  "&& (dorita === 0 || pv !== -dorita)) parte(dv, latura, 3 * li + 1);", 'pur',
  'vârful dincolo de unghiul din afară (și înaintea începutului bucății care iese). Mutată în 21.E↑-3 și în 21.E↑-4')
o('F03', V, "            if (sa >= -ovl && sb <= ovl && !(sb > zero ?", "            if (sa >= -ovl && !(sb > zero ?", 'pur',
  'banda laturii trece de capătul ei (piciorul pe dreapta, nu pe segment). Mutată în 21.E↑-3, în 21.E↑-4 (de două ori) și în 21.E↑-6')
o('F04', V, "              if (z !== 2 && !(z !== 0 && zonaArc(l, vx, vy, zero) === 2 && gresit(li + z, x, y))) parte(dc,", "              if (!(z !== 0 && z !== 2 && zonaArc(l, vx, vy, zero) === 2 && gresit(li + z, x, y))) parte(dc,", 'pur',
  'banda arcului pe tot cercul, nu doar pe arc. Mutată în 21.E↑-3 și în 21.E↑-4 (de două ori)')
o('F05', V, "    return m - h > pana + slack ? Infinity : m;", "    return m > pana + slack ? Infinity : m;", 'pur',
  'arborele scapă bucățile care ajung doar la colțurile blocului. Mutată în 21.E↑-3')
o('F06', V, "  const eVarf = ls.map((_, k) => inchisa || k < nl - 1);", "  const eVarf = ls.map((_, k) => k < nl - 1);", 'pur',
  'vârful dintre ultima și prima bucată a unei căi închise uitat. Mutată în 21.E↑-3')
o('F07', V, "            parte(Math.sqrt(fx * fx + fy * fy), TOX[0]! * fy - TOY[0]! * fx, 2);", "            parte(Math.sqrt(fx * fx + fy * fy), TOY[0]! * fx - TOX[0]! * fy, 2);", 'pur',
  'partea capătului de început rotunjit, întoarsă. Mutată în 21.E↑-3')
o('F08', V, "    if (!inColt || !eVarf[k]) return false;", "    if (!eVarf[k]) return false;", 'pur',
  '„rotunjite” se îmbină și ele în colț (sub limită). Mutată în 21.E↑-3')

# ---- Două șine: marja ----
o('F09', S, "const deLa = (z: number): number => Math.ceil(z - MARJA * (1 + Math.abs(z)));", "const deLa = (z: number): number => Math.ceil(z);", 'pur',
  'fără marjă la începutul intervalului: celula de pe secțiunea comună scapă din amândouă patrulaterele')
o('F10', S, "const panaLa = (z: number): number => Math.floor(z + MARJA * (1 + Math.abs(z)));", "const panaLa = (z: number): number => Math.floor(z);", 'pur',
  'fără marjă la capătul intervalului: rândul de pe o șină orizontală iese')
o('F11', S, "      const ey = MARJA * (1 + Math.abs(y / c)) * c;", "      const ey = 0;", 'pur',
  'fără marjă pe Y la tăieturile laturilor: rândul cu centrul cu un ulp deasupra șinei nu atinge latura')


# ---- Seturile ----
SETURI = {
    'pur': ['test/unit/relief.vectori.goluri.test.ts', 'test/unit/relief.vectori.test.ts', 'test/unit/relief.vectori.parte.test.ts'],
}
