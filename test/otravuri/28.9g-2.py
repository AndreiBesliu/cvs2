# Lista de otrăvuri a feliei 28.9↑g-2 (starea calculului și foaia activă goală; constatările R3 și M2 ale auditului ferestrei
# exportului din 26.12.2026), aleasă de autor: starea calculului ținută de fereastră (`calcul` în `ExportConectat`, nimic în
# pornire), butonul Exportă oprit cât se calculează, rezultatul de dinainte ascuns cât se calculează; „Exportă” activ cu piese
# pe alte foi (`deExportat`, `deDeschis`, `oFoaie`, `are`), fereastra pornită pe „Toate foile”, „Foaia activă” goală oprită,
# Mașina fără programul altei foi.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AE = 'src/ui/actiuniExport.ts'
EC = 'src/ui/actiuniExportCalcul.ts'
DE = 'src/ui/DialogExport.tsx'
EXC = 'src/app/ExportConectat.tsx'

# Acțiunile și calculul (unitare).
o('U01', AE, "  oFoaie(ctx, true) || (are(ctx.document(), 0, false)", "  are(ctx.document(), 0, true) || (are(ctx.document(), 0, false)", 'unit',
  'M2 de dinainte: programul și „Trimite la mașină” rămân oprite pe o foaie activă goală, cu piese pe alte foi')
o('U02', AE, "  || ((t) => t?.foi.some((_, k) => are(t, k, taiere)) === true)(ctx.toate?.());",
  "  || ((t) => t?.foi.every((_, k) => are(t, k, taiere)) === true)(ctx.toate?.());", 'unit',
  'altă foaie se caută doar dacă toate au piese: foaia activă goală tot oprește')
o('U03', AE, "=> oFoaie(ctx, false) || 'motiv.nimic-de-exportat';", "=> are(ctx.document(), 0, false) || 'motiv.nimic-de-exportat';", 'unit',
  'M2 de dinainte: „Exportă” din bară oprit pe o foaie activă goală')
o('U04', AE, "(!taiere || taieturiFoaie(doc, k).length > 0 || areFinisare(doc, k))", "true", 'unit',
  'o foaie cu forme fără nicio operație e luată drept una cu ce tăia')
o('U05', EC, "  const sender = activ ? activ.r.sender : false;", "  const sender = afisata.r.sender;", 'unit',
  'de pe o foaie activă goală, Mașina primește programul primei foi cu ceva de tăiat')

# Fereastra (e2e).
o('E01', EXC, "    setCalcul('calcul');\n", "", 'e2e', 'R3 de dinainte: fereastra nu spune că se calculează')
o('E02', DE, "turatieOprita || seCalculeaza || foaieGoala}\n            data-buton=\"exporta\"",
  "turatieOprita || foaieGoala}\n            data-buton=\"exporta\"", 'e2e', 'Exportă rămâne activ cât se calculează')
o('E03', EXC, "    setCalcul((c) => (c === 'calcul' ? 'oprit' : c));\n    reseteazaAplicatia();", "    reseteazaAplicatia();", 'e2e',
  'o editare oprește calculul fără niciun cuvânt')
o('E04', EXC, "      stare={calcul === 'calcul' ? null : stare}", "      stare={stare}", 'e2e',
  'rezultatul de dinainte stă la vedere cât se calculează unul nou')
o('E05', EXC, "  useEffect(() => { if (stare) setCalcul(null); }, [stare]);", "", 'e2e',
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
