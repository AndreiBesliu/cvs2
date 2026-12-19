# Lista de otrăvuri a feliei 28.2↑-2 (Clasicul: acțiunile editării în registru; ADR 0254 §2, acceptat cu „Da, 1a–5a”),
# aleasă de autor: lista acțiunilor, purtarea lor în modulul editării, butoanele care trec prin ele, registrul dat carcasei
# (starea, rularea, eticheta, tasta, paleta), grupurile paletei.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AE = 'src/app/actiuniEditare.ts'
ED = 'src/app/Editare.tsx'
APP = 'src/app/App.tsx'
PAL = 'src/ui/Paleta.tsx'
SETURI = {
  'lista': ['test/unit/actiuniEditare.test.ts', 'test/unit/manual.test.ts'],
}
E2E = ['test/e2e/actiuniEditare.spec.ts']

# Lista, pe hârtie.
o('A01', AE, "  { id: 'vectori.verifica', eticheta: 'actiune.verifica-vectorii' },\n", '', 'lista', 'Verifică vectorii lipsește din registru')
o('A02', AE, "  ...FELURI_ALINIERE.map((f) => ({ id: idAliniere(f), eticheta: `actiune.aliniaza.${f}` as const })),\n", '', 'lista',
  'alinierea lipsește din registru')
o('A03', AE, "  { id: 'vedere.grila', eticheta: 'actiune.grila' },", "  { id: 'vedere.paleta', eticheta: 'actiune.grila' },", 'lista',
  'un id al editării se bate cu al vederii')
o('A04', AE, "  { id: 'vectori.offset', eticheta: 'actiune.offset' },", "  { id: 'vectori.offset', eticheta: 'editare.offset' },", 'lista',
  'eticheta e sfatul lung, nu un rând de meniu')
# Purtarea, în browser.
o('P01', ED, "        ruleaza: () => { if (u === 'cote') pornesteCote('d'); else setUnealta(u); setVedere3d(false); },",
  "        ruleaza: () => { if (u === 'cote') pornesteCote('d'); setVedere3d(false); },", 'e2e', 'unealta aleasă din paletă nu se schimbă')
o('P02', ED, "          : selectie.length < minimAliniere(fel) ? 'motiv.aliniere-trei' : true),\n        ruleaza: () => { aliniere(fel); },",
  "          : selectie.length < minimAliniere(fel) ? 'motiv.aliniere-trei' : true),\n        ruleaza: () => undefined,", 'e2e',
  'alinierea din paletă nu mută nimic')
o('P03', ED, "selectie.length !== 2 ? 'motiv.boolean-doua' : true),", "selectie.length === 0 ? 'motiv.boolean-doua' : true),", 'e2e',
  'booleanul se poate rula cu o singură formă')
o('P04', ED, "      case 'vedere.lipire': return mereu(comutaLipire);\n", '', 'e2e', 'Lipire din paletă nu face nimic')
o('P05', ED, "      case 'vectori.offset': return mereu(() => { setPanou(panou === 'offset' ? null : 'offset'); });",
  "      case 'vectori.offset': return mereu(() => { setPanou(panou === 'offset' ? null : 'retea'); });", 'e2e', 'Offset deschide alt panou')
o('P06', ED, "      case 'trasee.vedere-3d': return mereu(() => { setVedere3d(!vedere3d); });", "      case 'trasee.vedere-3d': return mereu(() => undefined);",
  'e2e', 'vederea 3D din paletă nu se deschide')
o('P07', ED, "    if (!registru) return undefined;\n", "    return undefined;\n", 'e2e', 'acțiunile editării nu ajung în registru')
o('P08', ED, "        ...(tasta === null ? {} : { tasta }),\n", '', 'e2e', 'paleta nu arată tasta uneltei')
o('B01', ED, "onClick={() => { din(idUnealta(u)); }}>", "onClick={() => { din('unealta.selectie'); }}>", 'e2e',
  'butonul uneltei rulează altă acțiune')
# Carcasa, actiuni.ts și paleta.
AC = 'src/ui/actiuni.ts'
o('C01', APP, " registru={registru}", '', 'e2e', 'carcasa nu-i dă modulului registrul')
o('C02', AC, "stare: stare(r, a.id, ctx), tasta: a.tasta }));", "stare: stare(r, a.id, ctx), tasta: undefined }));", 'e2e',
  'tasta acțiunii nu ajunge în paletă')
o('C03', PAL, "                const k = e.tasta ?? tasta(e.id);", "                const k = tasta(e.id);", 'e2e', 'paleta ignoră tasta acțiunii')
o('G01', PAL, "  ['paleta.grup.unelte', ['unealta']],\n", '', 'e2e', 'uneltele nu au grup în paletă')
