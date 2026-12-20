# Lista de otrăvuri a feliei 28.9↑e-2 (reparațiile recenziei lui 28.9↑e, ADR 0295, 20.12.2026), aleasă de autor: câmpurile
# schimbate (`cuCampurileSchimbate`), scrierea Z-ului sigur și a parcării din fereastra exportului doar cu câmpul schimbat,
# fereastra deschisă care urmează depozitul (alegerile, Z-ul sigur și parcarea, supracursa, `$$`, rezultatul devenit vechi) și
# nota „și în cont” după capabilitatea `cloud`. Trecerea la deschiderea Setărilor, pe emulatoare: `28.9e2-emu.py`.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MM = 'src/app/masinaMea.ts'
EC = 'src/app/ExportConectat.tsx'
DE = 'src/ui/DialogExport.tsx'

o('U01', MM, "    if (JSON.stringify(de[k]) === JSON.stringify(la[k]) || JSON.stringify(baza[k]) === JSON.stringify(la[k])) continue;",
  "    if (JSON.stringify(de[k]) === JSON.stringify(la[k])) continue;", 'masina',
  'un câmp deja egal cu baza face un obiect nou (fereastra s-ar reface la propria scriere)')
o('U02', MM, "    noi[k] = la[k];", "    noi[k] = de[k];", 'masina', 'câmpul schimbat ia valoarea de dinainte')
o('U03', MM, "  return schimbat ? { ...baza, ...noi } : baza;", "  return schimbat ? { ...la } : baza;", 'masina',
  'scrierea pleacă întreagă: un câmp schimbat între timp în altă filă se pierde')
o('U04', MM, "    if (JSON.stringify(de[k]) === JSON.stringify(la[k]) || JSON.stringify(baza[k])",
  "    if (JSON.stringify(baza[k])", 'masina', 'și câmpurile neschimbate ale ferestrei se scriu peste depozit')
o('E01', EC, "schimbaMasinaMea({ aer: cuCampurileSchimbate(masinaMea().aer, aer, a) })", "schimbaMasinaMea({ aer: a })", 'e2e',
  'Z-ul sigur și parcarea pleacă întregi: un X încă gol oprește ținerea Z-ului sigur scris după el')
o('E02', EC, "    const a = cuCampurileSchimbate(aer, v.aer, masina.aer);", "    const a = aer;", 'e2e',
  'fereastra deschisă nu urmează parcarea schimbată în altă filă')
o('E03', EC, "    if (masina.supracursa !== v.supracursa && masina.supracursa !== supracursa) { setSupracursa(masina.supracursa); alta = true; }\n", "",
  'e2e', 'fereastra deschisă nu urmează supracursa')
o('E04', EC, "    if (masina.setari !== v.setari && masina.setari !== setariMasina) { setSetariMasina(masina.setari); alta = true; }\n", "",
  'e2e', 'fereastra deschisă nu urmează `$$`-ul')
o('E05', EC, "    if (alta) onReseteaza();\n  }, [masina]);", "  }, [masina]);", 'e2e',
  'rezultatul rămâne după o parcare schimbată în altă filă (al valorilor vechi)')
o('E06', EC, "masinaInCont={cont?.drept ? permite(cont.drept, 'cloud', Date.now()) : false}", "masinaInCont={Boolean(cont?.drept)}", 'e2e',
  'nota spune „și în cont” și fără capabilitatea cloud')
o('E07', EC, "    [masina.post, masina.unitati, masina.strategie, masina.origine, masina.z0]);", "    []);", 'e2e',
  'alegerile date ferestrei rămân cele de la deschidere')
o('E08', DE, "    if (alegeri.origine !== v.origine && alegeri.origine !== origine) { setOrigineAici(alegeri.origine); alta = true; }\n", "",
  'e2e', 'fereastra deschisă nu urmează originea')
o('E09', DE, "    if (alegeri.post !== v.post && p !== post) { setPostAici(p); alta = true; }\n", "", 'e2e',
  'fereastra deschisă nu urmează postul')
o('E10', DE, "    if (alta) onReseteaza();\n  }, [alegeri]);", "  }, [alegeri]);", 'e2e',
  'rezultatul rămâne după o origine schimbată în altă filă')
o('E11', DE, "    if (alegeri.z0 !== v.z0 && alegeri.z0 !== z0) { setZ0Aici(alegeri.z0); alta = true; }\n", "", 'e2e',
  'fereastra deschisă nu urmează Z0')
o('E12', DE, "    if (alegeri.unitati !== v.unitati && alegeri.unitati !== unitatiCerute) { setUnitatiAici(alegeri.unitati); alta = true; }\n", "",
  'e2e', 'fereastra deschisă nu urmează unitățile')

SETURI = {'masina': ['test/unit/masinaMea.test.ts']}
E2E = ['test/e2e/masinaMea.spec.ts']
