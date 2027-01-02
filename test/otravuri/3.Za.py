# Lista de otrăvuri a feliei 3.Za (celelalte setări ale aplicației cu mai multe file deschise: Pânza, Bara, Banca de burghie,
# Mandrina și motorul, pragul de zoom al cotelor; ADR 0330, „Mai multe file: celelalte setări ale aplicației”, 26.12.2026),
# aleasă de autor: o schimbare din altă filă a aceluiași browser ajunge pe loc în depozitul de aici, o singură dată ascultată,
# doar pentru cheia lui, fără redesenări de prisos, iar fila de aici nu mai scrie peste ea setările vechi. Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit. o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier;
# altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SP = 'src/app/setariPanza.ts'
SB = 'src/app/setariBara.ts'
BC = 'src/app/setariBanca.ts'
MD = 'src/app/setariMandrina.ts'
PZ = 'src/app/pragZoomCote.ts'

ASCULTA = "  window.addEventListener('storage', dinAltaFila);"

# În browser: două file, Setări deschise în a doua.
o('E01', SP, ASCULTA, "", 'e2e',
  'pânza nu mai ascultă filele celelalte: a doua filă arată bifa veche')
o('E02', SB, ASCULTA, "", 'e2e',
  'bara nu mai ascultă filele celelalte: a doua filă ține culorile vechi și le scrie peste cele noi')
o('E03', SB, "  acum = nou;\n  for (const f of ascultatori) f();\n}", "  for (const f of ascultatori) f();\n}", 'e2e',
  'schimbarea barei din altă filă e anunțată, dar depozitul rămâne cu setările vechi')
o('E04', BC, ASCULTA, "", 'e2e',
  'banca nu mai ascultă filele celelalte: a doua filă pornește banca fără burghiele adăugate între timp')
o('E05', BC, "  acum = nou;\n  for (const f of ascultatori) f();\n}", "  acum = nou;\n}", 'e2e',
  'depozitul ia banca celeilalte file, dar nimeni nu redesenează (fereastra Setări deschisă)')
o('E06', MD, ASCULTA, "", 'e2e',
  'mandrina nu mai ascultă filele celelalte: a doua filă scrie motorul vechi peste cel nou')
o('E07', MD, "  if (e.key !== CHEIE_MANDRINA && e.key !== null) return;", "  if (e.key === CHEIE_MANDRINA) return;", 'e2e',
  'schimbarea mandrinei din altă filă e luată drept a altei chei')

# Pe depozite, cu fereastra imitată.
o('U01', SP, "  if (acum) return acum;\n  ascultaFilele();\n", "  if (acum) return acum;\n", 'unit',
  'pânza ascultă filele celelalte abia la prima scriere, nu la prima citire')
o('U02', SP, "  if (acum !== null && textSetariPanza(nou) === textSetariPanza(acum)) return;\n", "", 'unit',
  'aceeași valoare scrisă de altă filă redesenează pânza și îi schimbă obiectul')
o('U03', SB, "  if (e.key !== CHEIE_SETARI_BARA && e.key !== null) return;", "  if (e.key !== CHEIE_SETARI_BARA) return;", 'unit',
  'stocarea golită în altă filă (`key: null`) nu aduce implicitele barei')
o('U04', BC, "  ascultFilele = true;\n", "", 'unit',
  'banca pune un ascultător nou la fiecare scriere')
o('U05', BC, "  if (acum !== null && textBanca(nou) === textBanca(acum)) return;\n", "", 'unit',
  'aceeași bancă scrisă de altă filă redesenează și îi schimbă obiectul')
o('U06', MD, "  const nou = citesteMandrina(e.key === null ? null : e.newValue);", "  const nou = citesteMandrina(e.key === null ? null : JSON.stringify({ v: 1 }));", 'unit',
  'mandrina din altă filă e citită ca valorile de pornire, oricare ar fi ea')
o('U07', PZ, ASCULTA, "", 'unit',
  'pragul de zoom al cotelor nu mai ascultă filele celelalte')
o('U08', PZ, "  if (nou === acum) return;", "  if (nou !== acum) return;", 'unit',
  'pragul pus de altă filă e lăsat deoparte, iar același prag redesenează')
o('U09', PZ, "  if (acum !== null) return acum;\n  ascultaFilele();\n", "  if (acum !== null) return acum;\n", 'unit',
  'pragul nu mai pune ascultătorul la prima citire')
o('U10', PZ, "  if (e.key !== CHEIE_PRAG_ZOOM_COTE && e.key !== null) return;", "  if (e.key !== CHEIE_PRAG_ZOOM_COTE) return;", 'unit',
  'stocarea golită în altă filă (`key: null`) nu aduce pragul implicit')

SETURI = {'unit': ['test/unit/setari.panza.test.ts']}
E2E = ['test/e2e/setari.file.spec.ts']
