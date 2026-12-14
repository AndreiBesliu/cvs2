# Lista de otrăvuri a feliei 10.4↑z-8 (ADR 0332, completarea din 14.12: notele operațiilor ca trăsăturile fontului cu o
# singură linie), alese de autor: așezarea notelor și exportul (prinse de unitare), setarea (unitare și în browser), apoi
# oracolul Python (setul „oracol”: corpusul scris din nou și `export2d_note.py`, prin `test/otravuri/oracol-note.ts`).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


RC = 'src/io/raportCote.ts'
EV = 'src/io/exportVectori.ts'
SC = 'src/app/setariCote.ts'
FV = 'src/app/FisaVectori.tsx'

# Așezarea notelor ca trăsături.
o('T01', RC, "    if (!trasaturi) {\n      return {", "    if (true) {\n      return {", 'unit', 'notele rămân text și cu trăsăturile cerute')
o('T02', RC, "bucatiContur(transformaContur(k, translatie(p.x, p.y)), 'COTE', element)",
  "bucatiContur(transformaContur(k, translatie(p.x, 0)), 'COTE', element)", 'unit', 'trăsăturile pe linia de jos a foii, nu deasupra piesei')
o('T03', RC, "    const w = t.contururi.length > 0 ? 2 * Math.max(Math.abs(c.minX), Math.abs(c.maxX)) : 0;",
  "    const w = 0;", 'unit', 'lățimea zero: textul găurilor intră peste umăr')
o('T04', RC, "    for (const x of t.lipsa) lipsa.add(x);\n    let c = CUTIE_GOALA;", "    let c = CUTIE_GOALA;", 'unit',
  'semnele pe care fontul nu le are, nespuse')
# Exportul.
o('T05', EV, "entitatiNote(note.note, note.inaltime, note.trasaturi)", "entitatiNote(note.note, note.inaltime)", 'unit',
  'exportul nu dă mai departe trăsăturile: notele ies text')
o('T06', EV, "    for (const x of en.lipsa) lipsa.add(x);\n", "", 'unit', 'exportul nu spune semnele lipsă ale notelor')
# Setarea.
o('T07', SC, "      note: unul(ex['note'], ['text', 'trasaturi'], I.export.note),", "      note: I.export.note,", 'unit',
  'setarea nu se citește din browser')
o('T08', SC, "cuNote: false, note: 'text' },", "cuNote: false, note: 'trasaturi' },", 'unit', 'implicitul trăsături: fișierele de azi se schimbă')
o('B01', FV, "          if (s.export.note === 'text') return baza;", "          return baza;", 'e2e', 'fereastra nu cere trăsăturile: notele rămân text')
# Oracolul Python, pe corpusul scris din nou.
o('O01', RC, "bucatiContur(transformaContur(k, translatie(p.x, p.y)), 'COTE', element)",
  "bucatiContur(transformaContur(k, translatie(p.x, p.y + 0.3)), 'COTE', element)", 'oracol',
  'notele mai sus cu 0,3 mm (unitarele, cu toleranța lor largă, nu văd)')
o('O02', RC, "    const p = { x: b.x + h * 0.7 + w / 2, y: b.y - h * 0.35 };", "    const p = { x: b.x + h * 0.9 + w / 2, y: b.y - h * 0.35 };", 'oracol',
  'textul găurilor începe la 0,9 h după umăr, nu la 0,7 h')

SETURI = {
    'unit': ['test/unit/export.vectori.note.trasaturi.test.ts', 'test/unit/cote.setari.test.ts', 'test/unit/export.vectori.note.test.ts'],
    'e2e': ['test/e2e/export.vectori.note.spec.ts'],
    'oracol': ['test/otravuri/oracol-note.ts'],
}
