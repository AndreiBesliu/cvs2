# Lista de otrăvuri a feliei 10.4↑g-2 (setările cotelor și ochiul cotelor cu mai multe file deschise, ADR 0330, 20.12.2026),
# aleasă de autor: o schimbare din altă filă a aceluiași browser ajunge pe loc în depozitul de aici și nu mai e acoperită la
# schimbarea următoare de aici. Cu contul, pe emulatoare: `10.4g2-emu.py`. Se rulează cu `scripts/otravuri.py`, dintr-o clonă,
# după commit. o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


SC = 'src/app/setariCote.ts'
CV = 'src/ui/coteVedere.ts'

o('E01', SC, "  window.addEventListener('storage', dinAltaFila);", "", 'e2e',
  'setările cotelor nu mai ascultă filele celelalte: fila de aici ține setările vechi și le scrie peste cele noi')
o('E02', SC, "  acum = nou;\n  for (const f of ascultatori) f();\n}", "  for (const f of ascultatori) f();\n}", 'e2e',
  'schimbarea din altă filă e anunțată, dar depozitul rămâne cu setările vechi')
o('E03', SC, "  if (acum !== null && textSetariCote(nou) === textSetariCote(acum)) return;\n  acum = nou;\n  for (const f of ascultatori) f();",
  "  if (acum !== null && textSetariCote(nou) === textSetariCote(acum)) return;\n  acum = nou;", 'e2e',
  'depozitul ia setările celeilalte file, dar nimeni nu redesenează (fereastra deschisă, cotele de pe pânză)')
o('E04', SC, "  if (e.key !== CHEIE_SETARI_COTE && e.key !== null) return;", "  if (e.key === CHEIE_SETARI_COTE) return;", 'e2e',
  'schimbarea setărilor cotelor din altă filă e luată drept a altei chei')
o('E05', CV, "    window.addEventListener('storage', ascunseDinAltaFila);", "", 'e2e',
  'ochiul cotelor nu mai ascultă filele celelalte: fila de aici arată ochiul de dinainte și scrie lista ei veche')
o('E06', CV, "  ascunse = nou;\n  for (const f of ascultatoriAscunse) f();\n}", "  for (const f of ascultatoriAscunse) f();\n}", 'e2e',
  'ochiul apăsat în altă filă e anunțat, dar lista foilor ascunse rămâne cea veche')

SETURI = {}
E2E = ['test/e2e/setari.spec.ts', 'test/e2e/cote.panou.spec.ts']
