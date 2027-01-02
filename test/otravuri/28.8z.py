# Lista de otrăvuri a feliei 28.8↑z (fișa de lucru a dopurilor incrustațiilor; ADR 0293), 14.12.2026, alese de autor:
# rezumatul fiecărui dop în workerul CAM (programul lui, fișierele lui pe freze), dopurile fiecărei foi la „Toate foile”
# (fișierele și amprentele lor), paginile dopurilor (numărul, incrustația, semifabricatul, Z0 pe fața lui, fișierele lor,
# fără operații și fără desen), fișierele dopurilor scoase de pe pagina foii.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FL = 'src/ui/fisaLucru.ts'
FT = 'src/ui/FisaLucruTipar.tsx'
DE = 'src/ui/DialogExport.tsx'
AP = 'src/app/App.tsx'
AC = 'src/ui/actiuniExportCalcul.ts'
CC = 'src/jobs/calculCam.ts'

# Workerul și calculul.
# C01 mutată la 28.9↑h (rezumatul primește contractul postului); aceeași greșeală.
o('C01', CC, "      : rezumatJob(ed.exportat, sculeProgram(d.program), p.setariMasina, [], contract);", "      : rezumatJob(e.exportat, sculeProgram(job.program), p.setariMasina, [], contract);", 'dopuri',
  'rezumatul dopului e al programului foii')
o('C02', CC, "    const rezumat = ed.fisiere.length > 1", "    const rezumat = ed.fisiere.length > 99", 'dopuri',
  'cu un fișier pe freză, rezumatul doar al primului fișier al dopului')
o('C03', AC, "    let dupa = prim.r.fisiere.length;", "    let dupa = 0;", 'dopuri',
  '„Toate foile”: fișierele dopului luate dintre ale foii')
o('C04', AC, "dopuri: f.dopuri.map((d) => ({ ...d, amprente: amprenteDin(d.fisiere) }))", "dopuri: f.dopuri.map((d) => ({ ...d, amprente: amprenteDin(f.fisiere) }))", 'dopuri',
  '„Toate foile”: amprentele dopului sunt ale tuturor fișierelor foii')
# Paginile (pur).
o('Z01', FL, "      dop: { numar: k + 1, pentru, semifabricat: d.semifabricat },", "      dop: { numar: k, pentru, semifabricat: d.semifabricat },", 'dopuri',
  'dopurile numărate de la 0, nu ca fișierele lor')
o('Z02', FL, "    const pentru = (cheie === undefined ? undefined : i.operatii.get(cheie)?.nume) ?? cheie ?? '—';", "    const pentru = cheie ?? '—';", 'dopuri',
  'incrustația spusă cu cheia, nu cu numele ei')
o('Z03', FL, "{ fisa: { ...fisaLucru({ rezumat: r, operatii: i.operatii, fisiere: [] }), operatii: [] } }", "{ fisa: fisaLucru({ rezumat: r, operatii: i.operatii, fisiere: [] }) }", 'dopuri',
  'pagina dopului repetă operația incrustației, cu freza locașului')
o('Z04', FL, "    const fisiere = d.fisiere.map((f) => ({ nume: f.nume, amprenta: f.sha256.slice(0, AMPRENTA_FISA) }));", "    const fisiere = d.fisiere.map((f) => ({ nume: f.nume, amprenta: f.sha256.slice(0, 8) }));", 'dopuri',
  'amprenta dopului prea scurtă ca s-o compari')
o('Z05', FL, "(aleDopurilor.has(nume) ? [] :", "(false ? [] :", 'dopuri', 'fișierele dopurilor rămân și pe pagina foii')
o('Z06', FL, "    return [foaia, ...dopuri];", "    return [foaia];", 'dopuri', '„Toate foile”: fără paginile dopurilor')
# Fereastra, aplicația și tipărirea.
o('E01', DE, "dopuri: dopuriFisa(stare.dopuri ?? [])", "dopuri: []", 'e2e', 'fără pagina dopului la exportul unei foi')
o('E02', DE, "foaie: p.dop ? null : await foaiePagina(p.idFoaie)", "foaie: await foaiePagina(p.idFoaie)", 'e2e',
  'pagina dopului cu desenul foii')
# 28.9↑s-2 (27.12): mutată pe codul de azi (rândul dopului ține și cutia lui).
o('E03', AP, "dop, rezumat: d.rezumat, cutie: f.cutie };", "dop, rezumat: r.rezumat, cutie: f.cutie };", 'e2e', 'timpul dopului e al foii')
o('E04', FT, "<p data-fisa-lucru=\"z0\">{p.dop ? t('export.fisa-lucru.dop.z0') : z0}</p>", "<p data-fisa-lucru=\"z0\">{z0}</p>", 'e2e',
  'pagina dopului spune Z0 al foii, nu pe fața semifabricatului')
o('E05', FT, "<span data-fisa-lucru=\"semifabricat\">", "<span>", 'e2e', 'pagina dopului fără semifabricat')
o('E06', FT, "{p.fisa.operatii.length > 0 && <table data-fisa-lucru-tabel=\"operatii\">", "{true && <table data-fisa-lucru-tabel=\"operatii\">", 'e2e',
  'tabelul operațiilor, gol, pe pagina dopului')

SETURI = {'dopuri': ['test/unit/export.fisaLucru.dopuri.test.ts']}
E2E = ['test/e2e/export.fisaLucru.spec.ts']
