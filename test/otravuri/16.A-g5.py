# Lista de otrăvuri a feliei 16.A↑g-5 (ADR 0305, recenzia lui 16.A↑g-4): conflictul de T din fereastra exportului ține și
# turația (`cheieFrezaT`), iar rândurile reliefului poartă materialul foii. Setul „u” (cheia, pe hârtie) și „e2e” (piesa pe
# ambele foi, cu „Dă-i T2”; materialul pe rândul reliefului). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o
# clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/ui/exportRand.ts'
D = 'src/ui/DialogExport.tsx'
C = 'src/app/ExportConectat.tsx'

o('K00', R, 'export const cheieFrezaT = (cheie: string, turatie: number | undefined): string =>',
  'export const NEFOLOSIT_K = 1;\nexport const cheieFrezaT = (cheie: string, turatie: number | undefined): string =>', 'u',
  'martorul (trebuie să scape)')
o('K01', R, '`${cheie} n${String(turatie ?? TURATIE_IMPLICITA)}`', 'cheie', 'u',
  'cheia fără turație: același T cu două turații nu e conflict')
o('K02', R, '`${cheie} n${String(turatie ?? TURATIE_IMPLICITA)}`', '`${cheie} n${String(turatie ?? 0)}`', 'u',
  'fără turație, 0 în loc de turația lucrării')
o('K03', D, "const turatie = p?.origineScula ? p.origineScula.regim?.turatie : (p ? regimDinRand(p.regimMana)?.turatie : undefined);",
  "const turatie = (p ? undefined : 0) as number | undefined;", 'e2e',
  'turația frezei operației nu ajunge în conflict')
o('K04', D, "etichete.filter((e) => e === x.eticheta).length > 1", 'false', 'e2e',
  'motivul fără turație pentru două freze scrise la fel')
# 3.Bs (23.12): mutată pe codul de azi (c79ebe551: între ascunse și material a intrat zona reliefului)
o('K05', C, '      ...(o.zona ? { zona: o.zona.fel } : {}),\n      ...cuMaterial,\n', '      ...(o.zona ? { zona: o.zona.fel } : {}),\n', 'e2e',
  'rândurile reliefului fără materialul foii (și pe „Foaia activă”)')

SETURI = {
    'u': ['test/unit/export.conflictT.test.ts'],
}
E2E = ['test/e2e/freze.material.foi.spec.ts']
