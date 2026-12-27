# Lista de otrăvuri a feliei 16.A↑b-3 (freza din „Frezele mele” pe rândurile ferestrei exportului; ADR 0300 §4), aleasă de autor:
# regula T a rândului (al bibliotecii, al frezei identice, cel mai mic liber; turația, forma), scrierea originii la Exportă
# (numele, ștergerea la „scrisă de mână”, păstrarea fără câmp, tăișul și valorile care pleacă), fereastra (diametrul și unghiul
# schimbate de mână, pasul, frezele ferestrei fără rândul ales, originea trimisă la Exportă și citită din document) și aplicația
# (frezele potrivite tăieturii rândului).
# Din 16.A↑b-5, scrierea originii (`cuOrigine`), pasul ales (`cuFrezaAleasa`) și frezele ferestrei (`frezeRanduri`) s-au mutat:
# S01–S04, W03 și W04 țin codul nou.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. o(id, fis, vechi, nou, set, ce):
# `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/ui/exportRand.ts'
V = 'src/app/valoriOperatii.ts'
F = 'src/ui/FisaOperatie.tsx'
D = 'src/ui/DialogExport.tsx'
A = 'src/app/ExportConectat.tsx'

o('R01', R, '  if (peNumar.every((a) => aceeasiFrezaRand(a, f))) return f.numar;', '  if (peNumar.length === 0) return f.numar;', 'model',
  'T-ul al unei freze identice nu mai e al frezei alese')
o('R02', R, '  const identica = alte.find((a) => aceeasiFrezaRand(a, f));\n  if (identica) return identica.numar;\n', '  const identica = alte.find((a) => aceeasiFrezaRand(a, f));\n', 'model', 'fără T-ul frezei identice')
o('R03', R, '(a.turatie === undefined || b.turatie === undefined || a.turatie === b.turatie)', 'true', 'model', 'turația nu contează')
# 3.Bs (23.12): mutată pe codul de azi (91009cf6d: forma se compară cu `formeEgale`, și pe bilă și toroidală)
o('R04', R, '  return formeEgale(a.forma, b.forma) && Math.abs(a.diametru - b.diametru) < 1e-9', '  return Math.abs(a.diametru - b.diametru) < 1e-9', 'model',
  'forma nu contează')
o('S01', V, '    ...x, nume: origine.nume, biblioteca:', '    ...x, biblioteca:', 'model', 'numele frezei din bibliotecă nu se scrie')
# 3.Bs (23.12): mutată pe codul de azi (719ee7f08: freza scrisă de mână trece și prin valorile ei de lucru, `cuRegimMana`)
o('S02', V, '    return cuRegimMana({ ...fara, nume: numeMana }, regimMana);', '    return cuRegimMana({ ...x, nume: numeMana }, regimMana);', 'model',
  '„scrisă de mână” lasă originea în document')
o('S03', V, '  if (origine === undefined) return x;\n', '', 'model', 'un apelant fără câmpul `origine` nu mai păstrează scula')
o('S04', V, "  if (origine.tais === undefined) delete c['tais'];\n", '', 'model', 'tăișul frezei de dinainte rămâne')
o('W01', F, '{ diametruScula: ev.target.value, origineScula: null }', '{ diametruScula: ev.target.value }', 'e2e',
  'diametrul schimbat de mână păstrează originea')
o('W02', F, '{ unghiV: ev.target.value, origineScula: null }', '{ unghiV: ev.target.value }', 'e2e', 'unghiul schimbat de mână păstrează originea')
o('W03', R, '      pas: text(f.pas), ', '      ', 'e2e', 'pasul frezei nu trece pe rând')
o('W04', R, 'if (fara && fara.cheie === cheie && acelasiLoc(fara.unde, unde)) return;', 'if (false) return;', 'e2e', 'freza veche a rândului ocupă T-ul')
o('W05', D, '      origine: p.origineScula,\n', '', 'e2e', 'Exportă nu primește originea rândului')
o('W06', D, 'origineScula: o.valori.scula?.origine ?? null,', 'origineScula: null,', 'e2e', 'rândul nu citește originea din document')
o('A01', A, '          origine: origineDin(o.scula),', '          origine: null,', 'e2e', 'aplicația nu dă rândului originea din document')
# 3.Bs (23.12): mutată pe codul de azi (ce407b13f: frezele oferite se aleg pe material, cu adâncimea fără margine)
# 20.2↑a-2 (27.12): ancora mutată pe codul de azi (decuparea 3D trece prin aceeași chemare, cu `decupare3d`).
o('A02', A, 'frezePotrivite(f, [{ tip: r.tip, latura: r.latura, adancime: Number.POSITIVE_INFINITY, decupare3d: dec }])',
  "frezePotrivite(f, [{ tip: 'profil', latura: 'exterior', adancime: Number.POSITIVE_INFINITY, decupare3d: dec }])", 'e2e', 'frezele oferite nu urmează tăietura rândului')

SETURI = {'model': ['test/unit/exportFreze.test.ts']}
E2E = ['test/e2e/exportFreze.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): A01, R02.
