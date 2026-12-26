# Lista de otrăvuri a feliei 3.Bz-2 (opțiunile tăierii și ale legării cu mai multe file deschise; ADR 0180 și ADR 0182, „Mai
# multe file (3.Bz-2, 26.12.2026)”), aleasă de autor: o schimbare din altă filă a aceluiași browser ajunge pe loc în depozitul de
# aici, o singură dată ascultată, doar pentru cheile lui, fără redesenări de prisos; fila de aici nu mai scrie peste ea opțiunile
# vechi, iar câmpurile numerice ale panoului legării arată valoarea nouă. Se rulează cu `scripts/otravuri.py`, dintr-o clonă,
# după commit. o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


OT = 'src/app/optiuniTaiere.ts'
OL = 'src/app/optiuniLegare.ts'
PL = 'src/app/PanouLegare.tsx'

ASCULTA = "  window.addEventListener('storage', dinAltaFila);"
ANUNTA = "  acum = nou;\n  for (const f of ascultatori) f();\n}"

# În browser: două file, cu proiecte diferite, panoul deschis în a doua.
o('E01', OT, ASCULTA, "", 'e2e',
  'tăierea nu mai ascultă filele celelalte: a doua filă arată îmbinarea veche și taie cu ea')
o('E02', OL, ASCULTA, "", 'e2e',
  'legarea nu mai ascultă filele celelalte: a doua filă scrie golul și lipirea vechi peste cele noi')
o('E03', PL, "    setText((t) => (citesteNumar(t) === valoare ? t : textNumar(valoare, virgula)));\n", "", 'e2e',
  'câmpul lipirii din panoul legării rămâne cu numărul vechi, deși opțiunea e cea nouă')
o('E04', OT, ANUNTA, "  acum = nou;\n}", 'e2e',
  'depozitul ia opțiunile tăierii ale celeilalte file, dar panoul Taie deschis nu se redesenează')

# Pe depozite, cu fereastra și stocarea imitate.
o('U01', OL, ASCULTA, "", 'unit',
  'legarea nu mai ascultă filele celelalte')
o('U02', OL, "  if (acum !== null && textOptiuniLegare(nou) === textOptiuniLegare(acum)) return;\n", "", 'unit',
  'aceleași opțiuni ale legării, scrise de altă filă, redesenează și schimbă obiectul')
o('U03', OL, "  if (e.key !== CHEIE && e.key !== null) return;", "  if (e.key !== CHEIE) return;", 'unit',
  'stocarea golită în altă filă (`key: null`) nu aduce implicitele legării')
o('U04', OL, "  if (acum) return acum;\n  ascultaFilele();\n", "  if (acum) return acum;\n", 'unit',
  'legarea ascultă filele celelalte abia la prima scriere, nu la prima citire')
o('U05', OL, ANUNTA, "  for (const f of ascultatori) f();\n}", 'unit',
  'schimbarea legării din altă filă e anunțată, dar depozitul rămâne cu opțiunile vechi')
o('U06', OT, ASCULTA, "", 'unit',
  'tăierea nu mai ascultă filele celelalte')
o('U07', OT, "  if (e.key !== null && !CHEILE.has(e.key)) return;", "  if (!CHEILE.has(e.key ?? '')) return;", 'unit',
  'stocarea golită în altă filă (`key: null`) nu aduce implicitele tăierii')
o('U08', OT, "  if (e.key !== null && !CHEILE.has(e.key)) return;\n", "", 'unit',
  'o cheie străină face tăierea să-și citească din nou opțiunile și să redeseneze')
o('U09', OT, "  if (acum !== null && JSON.stringify(nou) === JSON.stringify(acum)) return;\n", "", 'unit',
  'aceleași opțiuni ale tăierii, scrise de altă filă, redesenează și schimbă obiectul')
o('U10', OT, "  ascultFilele = true;\n", "", 'unit',
  'tăierea pune un ascultător nou la fiecare scriere')
o('U11', OT, "const CHEILE = new Set<string>(Object.values(CHEI));", "const CHEILE = new Set<string>([CHEI.inchide]);", 'unit',
  'pasul îmbinării schimbat în altă filă nu ajunge aici (doar „Închide bucățile” e ascultată)')
o('U12', OT, "  if (acum) return acum;\n  ascultaFilele();\n", "  if (acum) return acum;\n", 'unit',
  'tăierea ascultă filele celelalte abia la prima scriere, nu la prima citire')

SETURI = {'unit': ['test/unit/optiuni.file.test.ts']}
E2E = ['test/e2e/optiuni.file.spec.ts']
