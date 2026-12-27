# Lista de otrăvuri a feliei 3.By-6 (a cincea recenzie a lui 3.By; ADR 0158), 27.12.2026: plafoanele cuvintelor, elementelor și
# vârfurilor, textul PNG, denormalele, creditul doar pentru arie finită, factorii ținuți, PNG-ul întrețesut. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/model3d/vrml.ts'
T = 'src/model3d/retea.ts'
B = 'src/model3d/obj.ts'
S = 'src/model3d/stl.ts'
X = 'src/model3d/dxf3d.ts'
M = 'src/model3d/trimf.ts'
C = 'src/app/citireModel.ts'
P = 'src/relief/png16.ts'
R = 'src/jobs/calculRelief.ts'

o('E01', T, "export const CUVANT_MAXIM = 4096;", "export const CUVANT_MAXIM = 65_536;", 'v', 'cuvinte peste pragul hash-ului V8')
o('E02', V, "    if (la - de > CUVANT_MAXIM) throw new Stricat();\n", "", 'v', 'cuvinte VRML fără plafon')
o('E03', V, "const element = (): void => { if (++elemente > elementeMaxime) { preaMare = true; throw new Stricat(); } };", "const element = (): void => {};", 'v', 'liste fără plafon')
o('E04', V, "export const ELEMENTE_MAXIME = 40_000_000;", "export const ELEMENTE_MAXIME = 400_000_000;", 'v', 'plafonul elementelor de zece ori mai mare')
o('E05', V, "        else { const n = nod(adanc + 1); if (n) { element(); noduri.push(n); } }", "        else { const n = nod(adanc + 1); if (n) noduri.push(n); }", 'v', 'referințele USE nu se numără')
o('E06', V, "      element();\n      nr.push(y);", "      nr.push(y);", 'v', 'numerele unui câmp nu se numără')
o('E07', V, "Math.abs(v) < 1e-300 ? 0 : v", "Math.abs(v) < 1e-200 ? 0 : v", 'v', 'prag prea mare: scara 1e-299 pierdută')
o('E08', V, "      mutare(-c[0]!, -c[1]!, -c[2]!)].map((a) => a.map(curat));", "      mutare(-c[0]!, -c[1]!, -c[2]!)];", 'v', 'factorii cu denormale')
o('E09', V, "r.push(curat(a[4 * i]!", "r.push((a[4 * i]!", 'v', 'produsele cu denormale')
o('E10', V, "for (let q = 0; q < 9; q++) if (!Number.isFinite(T[o + q]!)) return false;", "", 'v', 'coordonatele nefinite dau credit')
o('E11', V, "if (!f) { f = factori(x); if (tinute.size < FACTORI_MAXIMI) tinute.set(x, f); }", "if (!f) { f = factori(x); if (tinute.size < FACTORI_MAXIMI) tinute.set(x, f); } f = [...tinute.values()][0] ?? f;", 'v', 'factorii primului frate ținut')
o('E12', B, "        if (p - a > CUVANT_MAXIM) return { ok: false, motiv: 'format' };\n        const x = numarZecimal", "        const x = numarZecimal", 'o', 'numerele `v` fără plafon')
o('E13', B, "        if (p - a > CUVANT_MAXIM) return { ok: false, motiv: 'format' };\n        const x = Number(", "        const x = Number(", 'o', 'indicii `f` fără plafon')
o('E14', B, "      if (nv >= 3 * varfuriMaxime) return { ok: false, motiv: 'prea-mare' };\n", "", 'o', 'vârfuri fără plafon')
o('E15', B, "        if (idx.length >= maxim + 2) return { ok: false, motiv: 'prea-mare' };\n", "", 'o', 'fețe fără plafon')
o('E16', B, "export const VARFURI_MAXIME = 15_000_000;", "export const VARFURI_MAXIME = 150_000_000;", 'o', 'plafonul vârfurilor de zece ori mai mare')
o('E17', S, "          if (coada[q]! - cap[q]! > CUVANT_MAXIM) return { ok: false, motiv: 'format' };\n", "", 'o', 'STL text fără plafon')
o('E18', X, "    if (b - a > CUVANT_MAXIM) { preaLung = true; return null; }\n", "", 'o', 'rânduri DXF fără plafon')
o('E19', X, "    if (preaLung) return { ok: false, motiv: 'format' };\n", "", 'o', 'rândul prea lung trece ca sfârșit de fișier')
o('E20', M, "      if (id === undefined || id.length > ID_MAXIM || obiecte.has(id)) return 'format';", "      if (id === undefined || obiecte.has(id)) return 'format';", 'o', 'id-uri 3MF fără plafon')
o('E21', M, "    if ((id?.length ?? 0) > ID_MAXIM || (p?.length ?? 0) > CUVANT_MAXIM) return 'format';\n", "", 'o', 'trimiteri fără plafon')
o('E22', C, "z.intrari.filter((i) => i.nume.length <= CUVANT_MAXIM).map(", "z.intrari.map(", 'o', 'nume de intrări uriașe în părți')
o('E23', P, "latin1(d.subarray(0, z)) === CHEIE_TEXT && d.length - z - 1 <= TEXT_MAXIM", "latin1(d.subarray(0, z)) === CHEIE_TEXT", 'p', 'textul fără plafon')
o('E24', P, "      if (d[z] === 0 && latin1(d.subarray(0, z)) === CHEIE_TEXT && d.length - z - 1 <= TEXT_MAXIM) valoare = d.subarray(z + 1);", "      if (d.indexOf(0) > 0) valoare = d.subarray(d.indexOf(0) + 1);", 'p', 'orice cheie de text')
o('E25', R, "      if (p.eroare === 'intretesut') return { ok: false, cod: 'png-intretesut' };\n", "", 'p', 'al doilea drum la întrețesut')
o('E26', R, "    if (cap[28] !== 0) return { ok: false, cod: 'png-intretesut' };\n", "", 'p', 'antetul întrețesut citește fișierul întreg')

SETURI = {
    'v': ['test/unit/model3d.vrml.vizite.test.ts', 'test/unit/model3d.vrml.test.ts'],
    'o': ['test/unit/model3d.plafoane.test.ts'],
    'p': ['test/unit/png16.plafon.test.ts', 'test/unit/png16.test.ts'],
}
