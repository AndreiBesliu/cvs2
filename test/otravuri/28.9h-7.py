# Lista de otrăvuri a feliei 28.9↑h-7 (recenziile lui 28.9↑h-6): „Alege pe desen…” cu greșelile rândului, refuzul lui „Gata”,
# refuzurile arhivei, cererea mesajelor, refuzul traseului pe nume; și otrăvurile recenzenților (R3, R5, P4). Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. Refuzul arhivei din „Toate foile” (peste 65 535 de
# fișiere sau 4 GB) nu se poate atinge dintr-o probă; se probează textul lui (B10).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/ui/actiuniExportCalcul.ts'
F = 'src/ui/FisaOperatie.tsx'
U = 'src/app/ModUrechi.tsx'
SETURI = {'unit': ['test/unit/export.marunt7.test.ts', 'test/unit/export.marunt6.test.ts']}
E2E = ['test/e2e/urechi-alese.spec.ts', 'test/e2e/incrucisari-desen.spec.ts', 'test/e2e/export.ecrane.spec.ts', 'test/e2e/export.fisa.spec.ts']

o('B01', F, "|| !b.latime || !b.grosime || motiveAlege.length > 0}", "|| !b.latime || !b.grosime}", 'e2e', 'butonul activ cu urechi greșite')
o('B02', 'src/ui/DialogExport.tsx', "...motiveUrechi(dupaCheie.get(cheie), p && { ...p, modUrechi: 'egale' }, true),", "", 'e2e',
  'la „alese” fără locuri, urechile nu se judecă')
o('B02b', 'src/ui/DialogExport.tsx', ".filter(({ g }) => !doarValori || g.fel !== 'varf')", "", 'e2e',
  'tăietura sub vârful urechilor oprește alegerea')
o('B03', F, "title={motiveAlege.length > 0 ? motiveAlege.join(' ') : undefined}", "title={undefined}", 'e2e', 'butonul oprit fără motiv')
o('B04', F, "numar: numarUrechiScris(p.numarUrechi, o.valori.urechi?.numar), latime", "numar: citesteNumar(p.numarUrechi) ?? 4, latime", 'e2e',
  'un număr nevalid trimis modului (R3)')
o('B05', F, "numar: numarUrechiScris(p.numarUrechi, o.valori.urechi?.numar), latime", "numar: numarUrechiScris(p.numarUrechi, undefined), latime", 'e2e',
  'numărul documentului pierdut (R5)')
o('B06', 'src/app/App.tsx', "      if (!r.ok) return r.motiv;\n    }\n    setUrechiAlese(null);", "    }\n    setUrechiAlese(null);", 'e2e',
  '„Gata” refuzat închide modul fără un cuvânt')
o('B07', U, '{refuz && <span className="motiv-urechi" role="alert" data-testid="urechi-refuz">{t(refuz)}</span>}', "", 'e2e',
  'banda urechilor tace la refuz')
o('B07b', 'src/app/ModIncrucisari.tsx', "    if (operatii) setRefuz(onGata(operatii));", "    if (operatii) onGata(operatii);", 'e2e',
  'banda încrucișărilor tace la refuz')
o('B08', U, "= { ...o.urechi, numar: urechi.numar,", "= { numar: urechi.numar,", 'e2e', 'cheile necunoscute ale urechilor se pierd (P4)')
o('B09', C, "  await cereMesaje('export').catch(() => undefined);\n  return t(cheie);", "  return t(cheie);", 'unit', 'textele refuzului nu se cer')
o('B10', C, "cod === 'fisiere' ? 'export.foi.refuz.fisiere' : 'export.foi.refuz.marime'", "cod === 'fisiere' ? 'export.foi.refuz.marime' : 'export.foi.refuz.fisiere'",
  'unit', 'textele arhivei încurcate')
o('B11', C, "c.refuz(motivPeInteles(r.motiv, nume, new Map(), limba() === 'ro').text);", "c.refuz(r.motiv);", 'e2e', 'refuzul traseului cu id-ul brut')
o('B12', 'src/i18n/export.en.ts', "'export.foi.refuz.coliziune': 'the shank, the collet or the spindle", "'export.foi.refuz.coliziune': 'the tool holder or the spindle",
  'unit', 'altă terminologie în refuz')
