# Lista de otrăvuri a feliei 21.D↑c-1 (ADR 0395 §4–§5): „Ocolește (lasă lemn)” în export (workerul CAM ocolește pe exact lista
# văzută, judecă din nou, scrie programul ocolit cu linia din antet; fereastra trimite ocolirea și arată locurile). Plus un
# martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/jobs/calculCam.ts'
P = 'src/post/post.ts'
D = 'src/ui/DialogExport.tsx'

o('E00', C, 'function operatiiOcolite(', 'const NEFOLOSIT_E = 1;\nfunction operatiiOcolite(', 'w', 'martorul (trebuie să scape)')
o('E01', C, 'aceleasiColiziuni(p.ocolire, coliziuni)) {', 'false) {', 'w', 'ocolirea cerută nu se face')
o('E02', C, 'aceleasiColiziuni(p.ocolire, coliziuni)) {', 'p.ocolire !== undefined) {', 'w', 'ocolirea trece pe orice listă, nu doar pe cea văzută')
o('E03', C, 'a.maxima.lipsa > 1e-6)', 'a.maxima.lipsa > 1e6)', 'w', 'atingerile rămase după ocolire, uitate (2D trece fără „Exportă oricum”)')
o('E04', C, '    program = o.program;\n', '', 'w', 'se scrie programul neocolit, cu antetul ocolirii')
o('E05', C, '  const simulare = pregatesteProgram(program, 0);', '  const simulare = pregatesteProgram(job.program, 0);', 'w',
  'simularea exportului e a programului neocolit')
o('E06', C, '...(ocolite.length > 0 ? { ocolire: { locuri: ocolite.length, maxim: maximOcolit } } : {}),', '', 'w',
  'antetul nu spune ocolirea')
o('E07', C, "        ...(ocolite.length > 0 ? { ocolita: true } : {}),", '', 'w', 'refuzul de după ocolire nu se deosebește de cel dinainte')
o('E08', P, 'r100 >= 1 && r100 <= 19 ?', 'r100 >= 1 && r100 <= 20 ?', 'p', 'pluralul: „20 locuri”')
o('E09', P, 'cel mult ${numar(maxim, 3)} mm', 'cel mult ${numar(maxim, 1)} mm', 'p', 'ridicarea cu o zecimală în antet')
o('E10', P, "    if (!(maxim > 0 && Number.isFinite(maxim))) throw", "    if (false) throw", 'p', 'o ridicare de 0 sau nefinită trece în antet')
# 28.9↑s-3 (02.01): mutată pe codul de azi („Ocolește” trece prin `exporta`, care ține minte proba în aer).
o('E11', D, '                    exporta({ ocolire: coliziuni });', '                    exporta({});', 'e2e',
  '„Ocolește” trimite cererea fără listă: refuzul vine din nou')
o('E12', D, "  const ocolibile = coliziuni !== undefined && !ocolita && coliziuni.some((c) => c.treiD);",
  "  const ocolibile = coliziuni !== undefined && !ocolita && coliziuni.every((c) => !c.treiD);", 'e2e',
  'butonul „Ocolește” arătat doar pe 2D, nu pe relief')
o('E13', D, ' ?? finisareDupaCheie.get(k)?.descriere;', ';', 'e2e',
  'numele operației doar printre operațiile 2D: fără „Du-mă la …” pe finisarea reliefului')

SETURI = {
    'w': ['test/unit/ocolire.export.test.ts'],
    'p': ['test/unit/post.grbl.test.ts'],
}
E2E = ['test/e2e/coliziune.relief.spec.ts']
