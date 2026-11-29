# Lista de otrăvuri a feliei 19.1↑h (pantele pereților, h-1, și estomparea, h-2; ADR 0325 §5), 29.11.2026, alese de autor:
# conul cu panta cot α, sursele (golul ca 0), raza conurilor, plafonul de calcul și unghiul spus (`src/relief/vecinatate.ts`,
# `operatii.ts`, judecata din worker), masca liniară, radială și între contururi (`src/relief/estompare.ts`, distanța pe toată
# grila din `forme.ts`), cererile workerului, reperele implicite, locul măștii și modul ei (`src/app/reliefEstompare.ts`) și
# câmpurile din panou (`OperatiiRelief.tsx`, `EstompareRelief.tsx`). Prinse de `relief.panta.test.ts`, `relief.estompare.test.ts`
# și, în aplicația construită, de `relief.netezire.spec.ts` și `relief.estompare.spec.ts`. Plus un martor. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/relief/vecinatate.ts'
R = 'src/relief/operatii.ts'
C = 'src/jobs/calculRelief.ts'
E = 'src/relief/estompare.ts'
F = 'src/relief/forme.ts'
A = 'src/app/reliefEstompare.ts'
P = 'src/app/OperatiiRelief.tsx'
U = 'src/app/EstompareRelief.tsx'

o('H00', E, "/** De ce nu se poate face estomparea, sau null. */", "/** De ce nu se poate face estomparea, sau null.  */", 'estompare', 'martorul: un spațiu într-un comentariu (trebuie să scape)')
# Pantele (h-1)
o('H01', V, "const cotGrade = (unghi: number): number => 1 / tanGrade(unghi);", "const cotGrade = (unghi: number): number => tanGrade(unghi);", 'panta', 'panta tan α în loc de cot α')
o('H02', V, "return { z, rho: (sus - jos) * tanGrade(unghi) };", "return { z, rho: (sus - jos) * tanGrade(unghi) / 2 };", 'panta', 'raza conurilor pe jumătate')
o('H03', V, "const v = valori[k] ?? NaN, x = v === v ? v : umple ? 0 : NaN;", "const v = valori[k] ?? NaN, x = v === v ? v : NaN;", 'panta', 'golul ca 0 nu e sursă')
o('H04', V, "out[k] = v === v ? best[k]! : umple && best[k]! > 0 ? best[k]! : NaN;", "out[k] = v === v ? best[k]! : umple ? best[k]! : NaN;", 'panta',
  'golul umplut și unde niciun con nu trece de 0')
o('H05', V, "rand[x + m] = L * Math.sqrt((x * x + y * y) * celula * celula);", "rand[x + m] = L * ((x * x + y * y) * celula * celula);", 'panta',
  'coborârea pe pătratul distanței')
o('H06', V, "const v = z[q0 + dx]! - cc[dx + m]!; if (v > b) b = v;", "const v = z[q0 + dx]! - cc[dx]!; if (v > b) b = v;", 'panta', 'coborârea luată de la alt dx')
o('H07', V, "unghi > 0 && unghi < 90 ? null", "unghi > 0 && unghi <= 90 ? null", 'panta', 'unghiul de 90° primit')
o('H08', V, "if (!sr || n * discPanta(sr.rho, g.celula, 1).celule <= LUCRU_MAXIM) return null;", "return null;", 'panta', 'pantele fără plafonul de calcul')
o('H09', V, "max = (Math.atan((R * g.celula) / urca) * 180) / Math.PI;", "max = (Math.atan(((R + 1) * g.celula) / urca) * 180) / Math.PI;", 'panta',
  'unghiul cel mai mare spus e prea mare')
o('H10', R, "  if (o.fel === 'panta') return pantaStrat(valori, g, o.unghi, o.umple);", "  if (o.fel === 'panta') return pantaStrat(valori, g, o.unghi, !o.umple);", 'panta',
  'golul pantelor, întors')
o('H11', C, "  const v = grilaDinDale(c.nx, c.ny, d.dale), dupa = motivOperatieValori(c.operatie, v, g);\n  if (dupa) return { ok: false, cod: 'operatie', detaliu: dupa };\n",
  "  const v = grilaDinDale(c.nx, c.ny, d.dale);\n", 'panta', 'workerul nu judecă calculul după valori')
o('H12', P, "      if (!(a < 90)) return { camp: t('prop.relief.op.unghiPanta'), motiv: 'prop.relief.op.unghi.motiv' };\n", "", 'e2e',
  'unghiul de 90° trimis la calcul')
o('H13', P, "return { fel: 'panta', unghi: a, umple: (c.gol ?? golImplicit(mod)) === 'umple' };", "return { fel: 'panta', unghi: a, umple: (c.gol ?? golImplicit(mod)) === 'ramane' };", 'e2e',
  'golul pantelor ales, întors')
# Estomparea (h-2)
o('H20', E, "        t = 1 - (p < 0 ? 0 : p > 1 ? 1 : p);", "        t = 1 - p;", 'estompare', 'liniara netăiată la [0, 1]')
o('H21', E, "      const u = (i + 0.5) * c, x =", "      const u = i * c, x =", 'estompare', 'colțul celulei în loc de centru')
o('H22', E, "(o.raza - d) / (o.raza - o.plina)", "(o.raza - d) / o.raza", 'estompare', 'radiala fără raza plină în pantă')
o('H23', E, "      out[j * nx + i] = o.intoarce ? 1 - t : t;", "      out[j * nx + i] = t;", 'estompare', '„Întoarce” ignorat')
o('H24', E, "o.plina >= 0 && o.raza > o.plina ? null", "o.plina >= 0 && o.raza >= o.plina ? null", 'estompare', 'raza egală cu raza plină primită')
o('H25', E, "const fel = doar1 === 0 ? 'primul-inauntru' :", "const fel = doar1 === 0 ? 'separate' :", 'estompare', 'primul în al doilea, luate drept separate')
o('H26', E, "ambele === 0 ? 'separate' : null;", "'separate';", 'estompare', 'regiunile suprapuse doar în parte, primite')
o('H27', E, "  return s > 0 ? d2 / s : 0.5;", "  return s > 0 ? d1 / s : 0.5;", 'estompare', 'raportul distanțelor întors')
o('H28', E, "else if (fel === 'al-doilea-inauntru') t = b ? 0 : a ? raport(d1[k]!, d2[k]!) : 1;", "else if (fel === 'al-doilea-inauntru') t = b ? 0 : a ? raport(d1[k]!, d2[k]!) : 0;", 'estompare',
  'dincolo de primul contur, 0 în loc de 1')
o('H29', F, "  return distanteInMasca(g, laturi(contururi), new Uint8Array(g.nx * g.ny).fill(1));", "  return distanteInMasca(g, laturi(contururi), new Uint8Array(g.nx * g.ny).fill(0));", 'estompare',
  'distanța la contur nesocotită nicăieri')
o('H30', C, "  const motiv = motivEstompare(c.estompare);\n  if (motiv) return { ok: false, cod: 'forma', detaliu: motiv };\n", "", 'estompare', 'workerul nu judecă estomparea')
o('H31', A, "a: o.a ?? pe(0, H / 2), b: o.b ?? pe(W, H / 2)", "a: o.a ?? pe(W, H / 2), b: o.b ?? pe(0, H / 2)", 'e2e', 'reperele implicite ale liniarei, întoarse')
o('H32', A, "raza: o.raza ?? (s * Math.min(W, H)) / 2", "raza: o.raza ?? (s * Math.max(W, H)) / 2", 'e2e', 'raza implicită din latura mai mare')
o('H33', A, "const c1 = grup((id) => id !== ultim), c2 = grup((id) => id === ultim);", "const c1 = grup((id) => id === ultim), c2 = grup((id) => id !== ultim);", 'e2e',
  'contururile, întoarse (șters pe primii aleși)')
o('H34', A, "    const jos = mutaStrat(nou, id, 'jos');\n    if (!jos) break;\n    nou = jos;\n", "    break;\n", 'e2e', 'masca rămâne sus, nu deasupra stratului ales')
o('H35', A, "let nou = cuStratNou(f, { dale: r.amprenta, nume, mod: 'inmulteste' });", "let nou = cuStratNou(f, { dale: r.amprenta, nume });", 'e2e', 'masca adună, nu înmulțește')
o('H37', U, "    if (r === null || !(r > plina)) return", "    if (r === null) return", 'e2e', 'raza nu mai mare decât raza plină, trimisă')
o('H38', U, " || (c.fel === 'contururi' && vectori < 2)", "", 'e2e', 'între contururi fără doi vectori: butonul pornit')


# ---- Seturile ----
SETURI = {
    'panta': ['test/unit/relief.panta.test.ts'],
    'estompare': ['test/unit/relief.estompare.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.netezire.spec.ts', 'test/e2e/relief.estompare.spec.ts']
