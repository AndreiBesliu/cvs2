# Lista de otrăvuri a feliei 28.2↑-41: reparațiile recenziei lui -39 și -40 (51088697021): bara selecției în zona liberă,
# loc pentru mânerul de rotire doar cu Transformarea, extensia judecată de `verificaAranjament`.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/canvas/Panza.tsx'
E = 'src/app/Editare.tsx'
U = 'src/ui/aranjament.ts'
SETURI = {'aranjament': ['test/unit/aranjament.test.ts']}
E2E = ['test/e2e/bara.selectie.zona.spec.ts', 'test/e2e/bara.selectie.rotire.spec.ts']

o('Z01', P, "const susMinim = z ? z.y + 8 : 72;", "const susMinim = 72;", 'e2e', 'bara selecției urcă sub barele de sus')
o('Z02', P, "- 56 - (cuRotire ? 32 : 0) - peste;", "- 56 - 32 - peste;", 'e2e',
  'cei 32 px se scad și fără Transformare (bara urcă sub barele de sus)')
o('Z03', P, "- 56 - (cuRotire ? 32 : 0) - peste;", "- 56 - peste;", 'e2e', 'bara acoperă mânerul de rotire')
o('Z04', E, "  useEffect(() => { onRotire?.(cuManere); }, [cuManere, onRotire]);", "", 'e2e',
  'aplicația nu află că mânerul de rotire e pe pânză')
o('Z05', U, "    if (inExtensie.has(u.actiune)) probleme.push(`extensia: acțiunea „${u.actiune}” apare de două ori`);\n", "", 'aranjament',
  'o dublură în extensie trece')
o('Z06', U, "    if (!actiuni.has(u.actiune)) probleme.push(`extensia: acțiunea „${u.actiune}” nu e în registru`);\n", "", 'aranjament',
  'o acțiune necunoscută în extensie trece')
o('Z07', U, "    if (u.aspect !== undefined && !cunoscut(ASPECTE, u.aspect)) probleme.push(`extensia: aspectul „${u.aspect}” nu există`);\n", "",
  'aranjament', 'un aspect necunoscut în extensie trece')
