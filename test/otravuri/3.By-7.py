# Lista de otrăvuri a feliei 3.By-7 (a șasea recenzie a lui 3.By; ADR 0158), 02.01.2027: 3MF (`_rels`, etichete, atribute, nume),
# `numarZecimal`, bugetul memoriei VRML și câmpurile necitite, DXF 3D în tablouri, PNG. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/citireModel.ts'
T = 'src/model3d/trimf.ts'
R = 'src/model3d/retea.ts'
V = 'src/model3d/vrml.ts'
D = 'src/model3d/dxf3d.ts'
P = 'src/relief/png16.ts'
F = 'src/app/refuzRelief.ts'

o('F01', C, "    const q = text.indexOf('>', m.index);\n    if (q < 0) return;", "    const q = text.indexOf('>', m.index);\n    if (q < 0) continue;", 'o', 'rels fără închidere: iarăși pătratic')
o('F02', C, "const INCEPUT_RELATIE = /<Relationship(?![A-Za-z0-9_])/gi;", "const INCEPUT_RELATIE = /<Relationship/g;", 'o', 'relația doar cu majuscula scrisă')
o('F03', C, "    INCEPUT_RELATIE.lastIndex = q + 1;\n", "", 'o', 'avansul peste etichetă uitat')
o('F04', C, ".map((i) => [caleParte(numeUtf8(i.nume)), i.octeti]));", ".map((i) => [caleParte(i.nume), i.octeti]));", 'o', 'nume citite ca latin1')
o('F05', T, "const ATRIBUT = /(?<![\\w.:-])([\\w.:-]+)", "const ATRIBUT = /([\\w.:-]+)", 'o', 'atribute pătratice')
o('F06', T, "const INCEPUT = /<(?:\\s*(\\/))?\\s*", "const INCEPUT = /<\\s*(\\/?)\\s*", 'o', 'spații pătratice')
o('F07', T, "    if (q < 0) return;\n    yield", "    if (q < 0) { p = text.indexOf('<', p + 1); continue; }\n    yield", 'o', 'etichetă neînchisă: caută mai departe, pătratic')
o('F08', T, "    p = text.indexOf('<', q + 1);", "    p = text.indexOf('<', p + 1);", 'o', 'etichete repetate din interior')
o('F09', T, "  if (s.length > CUVANT_MAXIM) return undefined;\n", "", 'o', 'transform fără plafon')
o('F10', T, "  if ((s?.length ?? 0) > CUVANT_MAXIM) return Number.NaN;\n", "", 'o', 'număr de atribut fără plafon')
o('F11', T, "    if (nume.length > CUVANT_MAXIM) continue;\n", "", 'o', 'nume de atribut lung citit')
o('F12', R, "const ZECIMAL = /^[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)", "const ZECIMAL = /^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)", 'o', 'zecimale pătratice')
o('F13', R, "(?:\\d+(?:\\.\\d*)?|\\.\\d+)", "(?:\\d+(?:\\.\\d+)?|\\.\\d+)", 'o', '`1.` nu mai e număr')
o('F14', V, "const CITITE = new Set(['translation', 'center', 'scale', 'scaleOrientation', 'rotation', 'children',", "const CITITE = new Set(['translation', 'center', 'scale', 'scaleOrientation', 'children',", 'v', 'rotirea nu se ține')
o('F15', V, "      if (!tine) continue;\n", "", 'v', 'câmpurile necitite se țin')
o('F16', V, "valoare(adanc, false); continue; }", "valoare(adanc, true); continue; }", 'v', 'Script ținut')
o('F17', V, "        if (!Number.isNaN(x)) { if (tine) { cheltuie(1); nr.push(x); } }", "        if (!Number.isNaN(x)) { cheltuie(1); if (tine) nr.push(x); }", 'v', 'numerele necitite se numără')
o('F18', V, "    cheltuie(UNITATE_NOD);\n    const n: Nod", "    const n: Nod", 'v', 'nodurile nu cheltuie')
o('F19', V, "        cheltuie(UNITATE_NOD);\n      }", "      }", 'v', 'câmpurile nu cheltuie')
o('F20', V, "export const BUGET_MAXIM = 50_000_000;", "export const BUGET_MAXIM = 500_000_000;", 'v', 'buget de zece ori mai mare')
o('F21', V, "if ((buget += k) > bugetMaxim)", "if ((buget += k) >= bugetMaxim)", 'v', 'chiar la buget refuzat')
o('F22', D, "    for (; q < np && cod[q] !== 0; q++) if (CODURI.has(cod[q]!) && !g.has(cod[q]!)) g.set(cod[q]!, val(q));", "    for (; q < np && cod[q] !== 0; q++) if (CODURI.has(cod[q]!)) g.set(cod[q]!, val(q));", 'o', 'ultimul cod repetat câștigă')
o('F23', D, "cod[np] = n >= -2147483648 && n <= 2147483647 ? n : -1;", "cod[np] = n;", 'o', 'codul uriaș trunchiat')
o('F24', D, "    while (sf > de && o[sf - 1]! <= 0x20) sf--;\n", "", 'o', 'valoarea păstrează spațiile de la capăt')
o('F25', D, "        while (r < np && val(r) === 'VERTEX') { const e = entitate(r); Vr.push(r); Vf.push(steag(e.g, 70)); r = e.q; }", "        while (r < np && val(r) === 'VERTEX') { const e = entitate(r); Vr.push(r); Vf.push(0); r = e.q; }", 'o', 'steagul vârfului pierdut')
o('F26', P, "      if (d[z] === 0 && latin1(d.subarray(0, z)) === CHEIE_TEXT", "      if (latin1(d.subarray(0, z)) === CHEIE_TEXT", 'p', 'o cheie mai lungă se citește')
o('F27', F, "'png-intretesut': 'import.relief.refuz.png-intretesut'", "'png-intretesut': 'import.relief.refuz.png-canale'", 'p', 'textul altui refuz')

SETURI = {
    'v': ['test/unit/model3d.vrml.vizite.test.ts', 'test/unit/model3d.vrml.test.ts'],
    'o': ['test/unit/model3d.plafoane.test.ts', 'test/unit/model3d.dxf3d.test.ts', 'test/unit/model3d.formate.test.ts'],
    'p': ['test/unit/png16.plafon.test.ts'],
}
