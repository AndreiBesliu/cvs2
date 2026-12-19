# Lista de otrăvuri a feliei 28.2↑-10 (reparațiile recenziilor lui 28.2↑-9 și 28.2↑-8, ADR 0254 §2), aleasă de autor:
# modul urechilor deschis din export nu lasă desenul să se schimbe, iar pașii utilizării țin și o acțiune care aruncă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


APP = 'src/app/App.tsx'
A = 'src/ui/actiuni.ts'
SETURI = {'unit': ['test/unit/utilizare.inregistrator.test.ts']}
E2E = ['test/e2e/urechi-alese.spec.ts']

o('M01', APP, "&& !(doarExportInMod.current && permisaInMod(id))) return", "&& !doarExportInMod.current) return", 'e2e',
  'în mod trece orice acțiune pe document (foaia nouă, alegerea din listă)')
o('M02', APP, "id === 'vedere.lipire' || id === 'vedere.grila' || id.startsWith('unealta.');", "id.startsWith('unealta.');", 'e2e',
  'în mod, Lipire și Grilă sunt refuzate')
# M03 scapă, practic echivalentă azi: cu Setări (sau altă fereastră) deschisă peste mod, aplicația e inertă, deci bara
# editării nu se poate apăsa; garda rămâne pentru o cale viitoare (o tastă, paleta).
o('M03', APP, "&& !(doarExportInMod.current && permisaInMod(id))) return", "&& !permisaInMod(id)) return", 'e2e',
  'Lipire și Grilă trec cu orice dialog deschis, nu doar cu exportul ascuns de mod')
o('P02', A, "    inCurs = afara;\n    if (afara === null) for (const [i, x] of rulari.splice(0)) observator?.(i, x);\n  }\n  return rez;",
  "    inCurs = afara;\n  }\n  if (afara === null) for (const [i, x] of rulari.splice(0)) observator?.(i, x);\n  return rez;", 'unit',
  'pașii se spun doar după o rulare reușită: o acțiune care aruncă lipsește')
o('P03', A, "  rulari.push(loc);", "  if (afara !== null) rulari.unshift(loc); else rulari.push(loc);", 'unit',
  'o acțiune rulată de alta vine înaintea celei care a rulat-o')
o('P04', A, "      loc[1] = rez;\n", "", 'unit',
  'refuzul aflat abia rulând se pierde (rămâne „ok”)')
o('P05', A, "    inCurs = afara;\n    if (afara", "    if (afara", 'unit',
  'după o excepție, registrul rămâne „în rulare” și nu mai spune nimic')
