# Lista de otrăvuri a feliei 28.9↑h-6 (mărunțișurile recenziei lui 28.9↑h): refuzurile „Toate foile”, urechile din rând la
# „Alege pe desen…”, și golurile de probă ale recenzentului (P01, P04–P07, P09, P11, P12). Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă, după commit. V05 (`$$` nu reface timpul) e în `timp.py`, prins acum de `rezumat.spec.ts`.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/ui/actiuniExportCalcul.ts'
D = 'src/ui/DialogExport.tsx'
U = 'src/app/ModUrechi.tsx'
SETURI = {'unit': ['test/unit/export.marunt6.test.ts', 'test/unit/export.foi.test.ts']}
E2E = ['test/e2e/export.numere.spec.ts', 'test/e2e/urechi-alese.spec.ts', 'test/e2e/incrucisari-desen.spec.ts',
       'test/e2e/rezumat.spec.ts']

o('A01', C, "`${nume}: ${await textExport('export.foi.refuz.iese')}`", "`${nume}: freza iese din foaie; exportă foaia singură, cu confirmarea ei`", 'unit',
  'refuzul ieșirii doar în română')
o('A02', C, "`${nume}: ${await textExport('export.foi.refuz.coliziune')}`", "`${nume}: coada, mandrina sau motorul ar atinge lemnul; exportă foaia singură, ca să vezi unde`",
  'unit', 'refuzul coliziunii doar în română')
o('A03', C, "motiv: await textExport('export.foi.refuz.nimic') };", "motiv: 'nicio foaie n-are ce tăia' };", 'unit', 'refuzul fără nimic doar în română')
o('A04', D, "limba === 'ro', dateToate?.foi.map((f) => f.nume) ?? []))}", "limba === 'ro'))}", 'e2e', 'numele foii primește virgula în refuz')
o('A05', U, "latime: urechi.latime, grosime: urechi.grosime };", "latime: urechi.latime, grosime: urechi.latime };", 'e2e',
  'grosimea urechii luată din lățime (P01)')
o('A06', U, "const nume = doc.piese.find((x) => x.id === piesa)?.nume ?? piesa;", "const nume = piesa;", 'e2e', 'banda urechilor spune id-ul piesei (P04)')
o('A07', 'src/app/ModIncrucisari.tsx', "const nume = doc.piese.find((p) => p.id === piesa)?.nume ?? piesa;", "const nume = piesa;", 'e2e',
  'banda încrucișărilor spune id-ul piesei (P11)')
o('A08', 'src/app/ModIncrucisari.tsx', "{ joc, lungimeRampa, ...(forma !== undefined ? { forma } : {}) };", "{ joc, lungimeRampa };", 'e2e',
  'modul încrucișărilor pierde forma rampei (P07)')
o('A09', C, "return () => { stop(); calcul?.abort(); };", "return () => { calcul?.abort(); };", 'unit', 'oprirea nu scoate ascultătorul `$$` (P05)')
o('A10', 'src/app/App.tsx', "return () => { viu = false; stop?.(); };", "return () => { viu = false; };", 'e2e', 'traseul schimbat nu oprește urmărirea (P06)')
o('A11', 'src/app/traseuDesen.ts', "rarit: r.rarit || r.pesteBuget };", "rarit: r.rarit };", 'unit', 'peste buget fără „rărit” (P09)')
o('A12', C, "    if (!prima) pune(null);\n", "", 'unit', 'timpul vechi rămâne sub `$$`-ul nou (P12)')
o('A13', 'src/ui/FisaOperatie.tsx', "numar: numarUrechiScris(p.numarUrechi, o.valori.urechi?.numar), latime", "numar: o.valori.urechi?.numar ?? 4, latime", 'e2e',
  '„Alege pe desen” ia numărul din document')
o('A14', U, "{ ...o.urechi, numar: urechi.numar, latime: urechi.latime, grosime: urechi.grosime }",
  "o.urechi ?? { numar: urechi.numar, latime: urechi.latime, grosime: urechi.grosime }", 'e2e', '„Gata” păstrează urechile vechi ale operației')
o('A15', 'src/ui/exportRand.ts', "return x !== null && intregInMargini(scris, MARGINI_OPERATIE.urechi) ? x :", "return x !== null ? x :", 'unit',
  'un număr nevalid de urechi trece')
