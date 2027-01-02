# Lista de otrăvuri a feliei 3.By-8 (a șaptea recenzie a lui 3.By; ADR 0158), 02.01.2027: bugetul VRML după memorie (cu numele
# din `DEF`), refuzul lui `prea-complex`, DXF 3D în bucăți, numele UTF-8 ale arhivei, plafonul `_rels` și al matricei 3MF.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/citireModel.ts'
T = 'src/model3d/trimf.ts'
V = 'src/model3d/vrml.ts'
D = 'src/model3d/dxf3d.ts'

o('G01', V, "UNITATE_NOD = 16,", "UNITATE_NOD = 4,", 'v', 'nodul cântărește cât un câmp vechi')
o('G02', V, "UNITATE_CAMP = 32,", "UNITATE_CAMP = 16,", 'v', 'câmpul cântărește cât un nod')
o('G03', V, "UNITATE_ELEMENT = 3,", "UNITATE_ELEMENT = 1,", 'v', 'elementul la o unitate')
o('G04', V, "      cheltuie(UNITATE_NUME + Math.ceil(nume.length / LITERE_PE_UNITATE));\n", "", 'v', 'numele din DEF gratis')
o('G05', V, "Math.ceil(nume.length / LITERE_PE_UNITATE)", "Math.floor(nume.length / LITERE_PE_UNITATE)", 'v', 'numele rotunjit în jos')
o('G06', V, "const cheltuie = (k: number): void => { if ((buget += k) > bugetMaxim) { preaComplex = true;", "const cheltuie = (k: number): void => { if ((buget += k) > bugetMaxim) { preaMare = true;", 'v', 'bugetul refuzat ca prea mare')
o('G07', V, "preaComplex ? 'prea-complex' : preaMare", "preaComplex ? 'prea-mare' : preaMare", 'v', 'motivul bugetului pierdut')
o('G08', C, "  if (motiv === 'prea-complex') return 'import.model.refuz.prea-complex';\n", "", 'v', 'cheia refuzului pierdută')
o('G09', D, "const BITI = 14, BUCATA = 1 << BITI;", "const BITI = 14, BUCATA = (1 << BITI) - 1;", 'o', 'bucata cu o pereche mai mică')
o('G10', D, "    if (j === 0) { coduri.push", "    if (j === 0 && np === 0) { coduri.push", 'o', 'o singură bucată')
o('G11', D, "const poz = (k: number): number => pozitii[k >>> BITI]![k & (BUCATA - 1)]!;", "const poz = (k: number): number => pozitii[0]![k & (BUCATA - 1)]!;", 'o', 'pozițiile numai din prima bucată')
o('G12', C, "new TextDecoder('utf-8', { fatal: true })", "new TextDecoder('utf-8')", 'o', 'nume care nu e UTF-8 stricat')
o('G13', C, "const RELS_MAXIM = 8 * (1 << 20);", "const RELS_MAXIM = 8 * (1 << 20) - 1;", 'o', '`_rels` de 8 MiB refuzat')
o('G14', T, "  if (s.length > CUVANT_MAXIM) return undefined;\n", "  if (s.length >= CUVANT_MAXIM) return undefined;\n", 'o', 'transform de 4096 refuzat')

SETURI = {
    'v': ['test/unit/model3d.vrml.vizite.test.ts'],
    'o': ['test/unit/model3d.plafoane.test.ts'],
}
