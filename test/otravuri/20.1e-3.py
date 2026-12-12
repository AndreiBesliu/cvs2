# Lista de otrăvuri a feliei 20.1↑e-3 (mărunțișurile recenziei lui 20.1↑e-2: un p:path spre partea principală, textul
# refuzului cu unitatea, numerele doar zecimale), 12.12.2026, alese de autor. Plus un martor. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


RT = 'src/model3d/retea.ts'
TM = 'src/model3d/trimf.ts'
OB = 'src/model3d/obj.ts'
CR = 'src/app/citireModel.ts'
CM = 'src/jobs/calculModel.ts'
RO = 'src/i18n/import.ro.ts'

o('H00', RT, "export function numarZecimal(t: string): number {", "export function numarZecimal(t: string):  number {", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('H01', RT, "  if (!ZECIMAL.test(t)) return Number.NaN;", "", 'unit', '0x10, 0b11, 0o7 trec ca numere')
o('H02', RT, "  return Number.isFinite(x) ? x : Number.NaN;", "  return x;", 'unit', '1e999 trece (Infinity)')
o('H03', OB, "        const x = numarZecimal(cuvant(o, a, p));", "        const x = Number(cuvant(o, a, p));", 'unit', 'OBJ citește 0x10')
o('H04', TM, "  return numarZecimal(s?.trim() ?? '');", "  const t = s?.trim() ?? ''; return t === '' ? Number.NaN : Number(t);", 'unit', '3MF citește 0x10')
o('H05', TM, "const PRINCIPALA = calePrincipala === undefined ? '\\u0000' : caleParte(calePrincipala);", "const PRINCIPALA = '\\u0000';", 'unit',
  'un p:path spre partea principală se refuză')
o('H06', TM, "const PRINCIPALA = calePrincipala === undefined ? '\\u0000' : caleParte(calePrincipala);",
  "const PRINCIPALA = calePrincipala ?? '\\u0000';", 'unit', 'calea principală fără literele mici: p:path cu majuscule se refuză')
o('H07', CR, "  return { ok: true, model: new Uint8Array(model), cale, parti };", "  return { ok: true, model: new Uint8Array(model), cale: '', parti };",
  'unit', 'arhiva nu spune calea părții principale')
o('H08', CR, "fisier: p.model, cale: p.cale,", "fisier: p.model,", 'unit', 'workerul nu primește calea părții principale')
o('H09', CM, "citeste3mf(c.fisier, {}, c.parti, c.cale)", "citeste3mf(c.fisier, {}, c.parti)", 'unit', 'workerul ignoră calea părții principale')
o('H10', CR, "return p.ok ? citeste3mf(p.model, {}, p.parti, p.cale) :", "return p.ok ? citeste3mf(p.model, {}, p.parti) :", 'unit',
  'drumul aplicației ignoră calea părții principale')
o('H11', RO, " sau e în altă unitate decât modelul.'", ".'", 'unit', 'textul refuzului nu pomenește unitatea')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/model3d.corpus.test.ts', 'test/unit/model3d.formate.test.ts', 'test/unit/model3d.stocare.test.ts'],
}
