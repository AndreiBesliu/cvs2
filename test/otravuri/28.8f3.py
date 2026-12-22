# Lista de otrăvuri a feliei 28.8↑f-3 (fișa operației ca componentă de sine stătătoare, ADR 0290), 24.11.2026, alese de autor:
# legătura dintre fereastră și fișă (contextul) și fișa însăși: totalul, schimbarea, conflictul frezelor, grosimea foii la gaură,
# supracursa în desen, frezele de rest, fișa randată pentru alt rând.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit; toate „e2e” (cer build-ul).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


DLG = 'src/ui/DialogExport.tsx'
FIS = 'src/ui/FisaOperatie.tsx'

# E01 reorientată la 28.9↑f-8 (22.12): `param` a devenit `param: paramVazut` (28.8↑i)
# E01 reorientată la 28.9↑f-8 (22.12): totalul vine pe fiecare fișă (`total={poz.n}`, al foii cu „Toate foile”, 28.8↑q); cel din context rămâne doar rezervă
o('E01', DLG, 'loc={poz.nr - 1} total={poz.n} c={contextFisa} />', 'loc={poz.nr - 1} total={poz.n + 1} c={contextFisa} />', 'e2e', 'totalul din „locul N din M”, altul decât al ordinii')
o('E02', DLG, "doarCitire, schimba, randBun,", "doarCitire, schimba: () => undefined, randBun,", 'e2e', 'fișa nu mai schimbă nimic')
# E03 reorientată la 28.9↑f-8 (22.12): contextul are `hartie` în locul lui `treceri` (28.8↑h)
o('E03', DLG, 'greseliRand, conflict, hartie:', 'greseliRand, conflict: undefined, hartie:', 'e2e', 'conflictul frezelor nu ajunge în fișă')
# E04 reorientată la 28.9↑f-8 (22.12): contextul e scris pe alte rânduri
# E04 reorientată la 28.9↑f-8 (22.12): grosimea vine pe fiecare rând (`o.grosime`, 28.8↑q); cea din context rămâne doar rezervă
o('E04', FIS, '  const grosimeFoaie = o.grosime ?? grosimeActiva;', '  const grosimeFoaie: number | undefined = undefined;', 'e2e', 'fișa fără grosimea foii (gaura incrustației)')
o('E05', DLG, "supracursaCitita, cuSupracursa, onAlegeUrechi,", "supracursaCitita, cuSupracursa: false, onAlegeUrechi,", 'e2e',
  'desenul adâncimii fără supracursă')
o('E06', FIS, "  const p = o ? param[o.cheie] : undefined;", "  const p = o ? param[[...dupaCheie.keys()][0] ?? o.cheie] : undefined;", 'e2e',
  'fiecare fișă arată rândul primei operații')
o('E07', FIS, "{frezeRest(o.cheie, p, 'buzunar', doarCitire)}", "{null}", 'e2e', 'frezele de rest ale buzunarului lipsesc din fișă')

SETURI = {}
E2E = ['test/e2e/export.fisa.spec.ts', 'test/e2e/export.desene.spec.ts', 'test/e2e/export.spec.ts', 'test/e2e/incrustatieDreapta.spec.ts']
