# Lista de otrăvuri a feliei 3.Bv-3 (mărunțișurile recenziei lui 3.Bv-2; ADR 0155, „Completări”), 26.12.2026, aleasă de
# autor: textul salvat mutat la cerere (motivul `rev` pe înțeles), oracolul pe liste mari, jurnalul o singură dată, din cont
# doar resursele lipsă, acordul de plecare pentru o singură plecare, adresa pusă la loc la primul gest, plafonul de 3 s la
# „Deschide”, butoanele după o reîncărcare oprită, Ctrl+S cu fereastra deschisă. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), după commit (setul `e2e` cere `.tmp/pw.config.ts`, cu portul liber).
# „Salvează în cont” care ia lipsa drept rezolvată fără resursele din cont (`if (din) lipsa = 0;` în `proiectCont.ts`) e
# probată doar pe emulatoare (`proiecte.emulator.spec.ts`, proba 3.Bv-3, rulată cu otrava la 26.12: a căzut), deci fără rând.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


TD = 'src/app/textDocument.ts'
AP = 'src/app/App.tsx'
PR = 'src/app/Proiectele.tsx'
PB = 'src/app/proiecteBaza.ts'
RE = 'src/app/reincarca.ts'
CC = 'src/app/proiectContCalcul.ts'
OR = 'test/oracles/document.ts'

o('T01', TD, "    throw new Error(t('proiecte.rev-plin'));\n", "    throw new Error('rev');\n", 't', 'motivul refuzului nu se înțelege')
o('O01', OR, 'for (const y of Object.values(x)) stiva.push(y);', 'stiva.push(...Object.values(x));', 'o',
  'oracolul cade pe o listă mare, în loc să judece')
o('D01', CC, "cerute.has(r.amprenta) || (harta && r.fel === 'dala')", 'true', 'c', 'din cont se aduc toate resursele, nu doar cele lipsă')
o('D02', CC, " || (harta && r.fel === 'dala')", '', 'c', 'o hartă lipsă vine fără dalele ei')
o('V01', RE, 'ramas.abort(); plecare.current = false;', 'ramas.abort();', 'r', 'reîncărcarea care nu pornește lasă acordul dat')
o('J01', AP, "        if (!x.vazuta) jurnal.adauga('salvare', e);\n", "        jurnal.adauga('salvare', e);\n", 'e2e',
  'aceeași eroare intră de N ori în jurnal')
o('C01', AP, 'if (plecare.current) { plecare.current = false; return; }', 'if (plecare.current) return;', 'e2e',
  'acordul de plecare nu se consumă: după o reîncărcare oprită, închiderea nu mai întreabă')
o('C02', AP, '      if (plecare.current) { plecare.current = false; return; }\n', '', 'e2e', '„Deschide oricum” întreabă a doua oară')
o('C03', PR, '        plecare.current = false;\n        setOcupat(false);\n', '        setOcupat(false);\n', 'e2e',
  'proiectul nou nereușit lasă acordul dat: închiderea nu mai întreabă')
o('G01', PR, 'void Promise.race([asteaptaSalvarea().catch(() => undefined), new Promise((gata) => { setTimeout(gata, 3000); })])',
  'void asteaptaSalvarea().catch(() => undefined)', 'e2e', 'o salvare blocată ține „Deschide” ocupat')
o('G02', PR, '      // Butoanele revin și când reîncărcarea e oprită de alt ascultător.\n      setOcupat(false);\n', '', 'e2e',
  'după o reîncărcare oprită, butoanele rămân oprite')
o('H01', PB, "  for (const tip of ['pointerdown', 'keydown']) addEventListener(tip, laLocAcum, { capture: true, signal: ramas.signal });\n", '', 'e2e',
  'fila rămasă păstrează adresa și proiectul celui nou')
o('K01', PR, '    window.addEventListener(\'keydown\', laCtrlSAici);\n', '', 'e2e', 'Ctrl+S ignorat cu „Proiectele” deschisă')
o('K02', PR, '        if (r.cerere !== null) raspundeLaCtrlS(r.cerere, toate, await citesteLegate());\n        else if', '        if', 'e2e',
  'Ctrl+S cu fereastra deschisă nu aduce panoul')

SETURI = {
    't': ['test/unit/proiect.text.test.ts'],
    'o': ['test/unit/usa.nefinite.test.ts'],
    'c': ['test/unit/proiecte.cont.test.ts'],
    'r': ['test/unit/reincarca.test.ts'],
}
E2E = ['test/e2e/salvare.spec.ts', 'test/e2e/pwa.spec.ts', '-g', 'salvare\\.spec|3\\.Bv']
