# Lista de otrăvuri a feliei 20.1↑e-2 (reparațiile recenziei lui 20.1↑e: extensia de producție a 3MF-ului, numerele
# stricate, formatul după antet, plafonul instanțelor, comentariile XML, „prea-mare” fără număr, fereastra „Vectori”),
# 07.12.2026, alese de autor. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după
# commit. Setul `e2e` cere build-ul.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


OB = 'src/model3d/obj.ts'
TM = 'src/model3d/trimf.ts'
CR = 'src/app/citireModel.ts'
CM = 'src/jobs/calculModel.ts'
FV = 'src/app/FereastraVectori3D.tsx'

o('G00', TM, "export const INSTANTE_MAXIME = 1_000_000;", "export const INSTANTE_MAXIME =  1_000_000;", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('G01', OB, "        if (!Number.isFinite(x)) return { ok: false, motiv: 'format' };", "", 'unit', 'un număr stricat al unui vârf OBJ trece (NaN, triunghi scos)')
o('G02', TM, "      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return 'format';", "", 'unit',
  'un număr stricat al unui vârf 3MF trece')
o('G03', TM, "  return s === undefined || s.trim() === '' ? Number.NaN : Number(s);", "  return Number(s);", 'unit', 'un atribut gol se citește 0')
o('G04', TM, ".replace(/<!--[\\s\\S]*?(?:-->|$)/g, ' ')", "", 'unit', 'comentariile XML se citesc ca etichete')
o('G05', TM, "    return id === undefined || m === undefined ? 'format' : { cale: p === undefined ? cale : caleParte(p), id, m };",
  "    return id === undefined || m === undefined ? 'format' : { cale, id, m };", 'unit', '`p:path` ignorat: obiectul luat din partea principală')
o('G06', TM, "      if (p !== 'format' && p.unitate !== principala.unitate) p = 'format';", "", 'unit', 'o parte cu altă unitate trece')
o('G07', TM, "    if (++instante > INSTANTE_MAXIME) return 'prea-mare';", "", 'unit', 'fără plafonul instanțelor (2³¹ de apeluri)')
o('G08', TM, "    const p = parteLa(t.cale), cheie = `${t.cale}\\u0000${t.id}`;", "    const p = parteLa(t.cale), cheie = t.id;", 'unit',
  'același id în două părți e luat drept ciclu')
o('G09', CR, "  if (o[0] === 0x50 && o[1] === 0x4b && o[2] === 0x03 && o[3] === 0x04) return '3mf';", "", 'unit',
  'o arhivă cu alt nume nu e recunoscută ca 3MF')
o('G10', CR, "  if (new TextDecoder().decode(o.subarray(i, i + 6)).match(/^solid(?![\\w])/)) return 'stl';", "", 'unit',
  'un STL text cu alt nume nu e recunoscut')
o('G11', CR, "  if (dupaNume === 'cvd' || !octeti) return dupaNume;", "  if (!octeti) return dupaNume;", 'unit', 'un .cvd judecat după antet')
o('G12', CR, "  for (const [c, o] of dupa) if (c !== cale && c.endsWith('.model')) parti[c] = new Uint8Array(o);", "", 'unit',
  'celelalte părți de model nu ajung la cititor')
o('G13', CR, "  if (motiv === 'prea-mare') return triunghiuri === undefined ? 'import.model.refuz.prea-mare-fisier' : 'import.model.refuz.prea-mare';",
  "  if (motiv === 'prea-mare') return 'import.model.refuz.prea-mare';", 'unit', '„prea-mare” spune „0 triunghiuri”')
o('G14', CM, "c.format === '3mf' ? citeste3mf(c.fisier, {}, c.parti) :", "c.format === '3mf' ? citeste3mf(c.fisier) :", 'e2e',
  'workerul nu primește părțile (3MF-ul de producție se refuză)')
o('G16', FV, "            {!cvd && !(gata && citit.unitate !== undefined) && (", "            {!cvd && (", 'e2e', 'unitatea unui 3MF se poate alege pe „Vectori”')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/model3d.corpus.test.ts', 'test/unit/model3d.formate.test.ts', 'test/unit/model3d.stocare.test.ts'],
}
E2E = ['--project=edge', '--trace', 'off', 'test/e2e/model3d.formate.spec.ts', 'test/e2e/vectori3d.spec.ts']
