# Lista de otrăvuri a feliei 28.9↑g-2 (starea calculului și foaia activă goală; constatările R3 și M2 ale auditului ferestrei
# exportului din 26.12.2026), aleasă de autor: starea calculului ținută de aplicație (`calculExport`, `anuleazaCalculul`),
# butonul Exportă oprit cât se calculează, rezultatul de dinainte scos la pornire; „Exportă” activ cu piese pe alte foi
# (`deExportat`, `deDeschis`, `altaFoaie`, `deTaiat`), fereastra pornită pe „Toate foile”, „Foaia activă” goală oprită, Mașina
# fără programul altei foi.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AE = 'src/ui/actiuniExport.ts'
EC = 'src/ui/actiuniExportCalcul.ts'
DE = 'src/ui/DialogExport.tsx'
APP = 'src/app/App.tsx'

# Acțiunile și calculul (unitare).
o('U01', AE, "  if (deTaiat(doc, 0) || altaFoaie(ctx, deTaiat)) return true;", "  if (deTaiat(doc, 0)) return true;", 'unit',
  'M2 de dinainte: programul și „Trimite la mașină” rămân oprite pe o foaie activă goală, cu piese pe alte foi')
o('U02', AE, "  return toate !== undefined && toate.foi.length > 1 && toate.foi.some((_, k) => cere(toate, k));",
  "  return toate !== undefined && toate.foi.length > 1 && toate.foi.every((_, k) => cere(toate, k));", 'unit',
  'altă foaie se caută doar dacă toate au piese: foaia activă goală tot oprește')
o('U03', AE, "  elementeFoaie(ctx.document(), 0).length > 0 || altaFoaie(ctx, (d, k) => elementeFoaie(d, k).length > 0) ? true : 'motiv.nimic-de-exportat');",
  "  elementeFoaie(ctx.document(), 0).length > 0 ? true : 'motiv.nimic-de-exportat');", 'unit',
  'M2 de dinainte: „Exportă” din bară oprit pe o foaie activă goală')
o('U04', AE, "(taieturiFoaie(doc, k).length > 0 || areFinisare(doc, k))", "true", 'unit',
  'o foaie cu forme fără nicio operație e luată drept una cu ce tăia')
o('U05', EC, "  const sender = activ ? activ.r.sender : false;", "  const sender = afisata.r.sender;", 'unit',
  'de pe o foaie activă goală, Mașina primește programul primei foi cu ceva de tăiat')

# Fereastra (e2e).
o('E01', APP, "    setCalculExport('calcul');\n", "", 'e2e', 'R3 de dinainte: fereastra nu spune că se calculează')
o('E02', DE, "turatieOprita || seCalculeaza || foaieGoala}\n            data-buton=\"exporta\"",
  "turatieOprita || foaieGoala}\n            data-buton=\"exporta\"", 'e2e', 'Exportă rămâne activ cât se calculează')
o('E03', APP, "    setCalculExport((c) => (rula ? 'oprit' : c === 'calcul' ? null : c));", "    setCalculExport(null);", 'e2e',
  'o editare oprește calculul fără niciun cuvânt')
o('E04', APP, "    setStareExport(null);\n    setCalculExport('calcul');", "    setCalculExport('calcul');", 'e2e',
  'rezultatul de dinainte stă la vedere cât se calculează unul nou')
o('E05', APP, "      exportCalcul.current = null;\n      setCalculExport(null);\n      if (r.ok) {", "      exportCalcul.current = null;\n      if (r.ok) {", 'e2e',
  '„Se calculează” rămâne și după ce a venit fișierul')
o('E06', DE, "  const [toate, setToate] = useState(() => activaGoala && toateFoile !== undefined);", "  const [toate, setToate] = useState(false);", 'e2e',
  'de pe o foaie activă goală, fereastra pornește pe „Foaia activă”, fără nimic de exportat')
o('E07', DE, "turatieOprita || seCalculeaza || foaieGoala}\n            data-buton=\"exporta\"",
  "turatieOprita || seCalculeaza}\n            data-buton=\"exporta\"", 'e2e', 'pe „Foaia activă” goală, Exportă e activ')
o('E08', DE, "  const trimiteAcum = trimite && postAles?.sender !== false && !activaGoala;", "  const trimiteAcum = trimite && postAles?.sender !== false;", 'e2e',
  '„Trimite la mașină” se oferă de pe o foaie activă goală, deși Mașina nu primește nimic')
o('E09', DE, "t(foaieGoala ? 'export.foaia-goala.activa' : 'export.foaia-goala.toate',", "t(foaieGoala ? 'export.foaia-goala.toate' : 'export.foaia-goala.activa',", 'e2e',
  'nota foii goale spune altceva decât ce face fereastra')

SETURI = {'unit': ['test/unit/export.foaieGoala.test.ts', 'test/unit/actiuni.export.test.ts', 'test/unit/export.foi.test.ts']}
E2E = ['test/e2e/export.calcul.spec.ts']
