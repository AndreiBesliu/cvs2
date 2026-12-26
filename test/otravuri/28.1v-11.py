# Lista de otrăvuri a feliei 28.1↑v-11 (recenzia lui 28.1↑v-10): gestul pleacă împreună cu acțiunea. Paleta pune gestul
# rândului (Enter sau clic) în `gest.acum` cât rulează `executa` și îl uită la capăt; deschizătorul unei ferestre îl cere
# (`gest.ceruta()`, cu gestul luat înaintea unei promisiuni când fereastra vine după ea). Fără listă a rândurilor.
# Întoarcerea făcută de aplicație în cadru nu e un gest; Tab ține cadrul doar imediat după tastă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
PL = 'src/ui/Paleta.tsx'
AP = 'src/app/App.tsx'
EX = 'src/extensii/Extensii.tsx'
E2E = ['test/e2e/tastatura.ferestre.spec.ts', 'test/e2e/trenulet.desen.spec.ts']

o('G01', PL, "        actiune.acum = gest;\n", "", 'e2e',
  'gestul scos din `executa`: Enter pe „Salvează în fișier” (o fereastră după o promisiune) nu mai întoarce focusul')
o('G02', PL, "        } finally {\n          actiune.acum = null;\n        }", "        } finally {\n        }", 'e2e',
  'gestul neuitat la capăt: după Enter pe „Grila”, „Setări…” ales cu mausul întoarce focusul pe Cont')
o('G03', F, "    tabLa = performance.now();\n    ultim.focus", "    ultim.focus", 'e2e',
  'întoarcerea în cadru socotită gest: la a doua fereastră, focusul nu mai revine în cadru')
o('G04', F, "    const cuTab = performance.now() - tabLa < 50;", "    const cuTab = tabLa > -Infinity;", 'e2e',
  'Tab, apoi un clic în cadru: cadrul se ține ca intrat din tastatură')
o('G05', AP, "        gest.ceruta(gestCerut);", "        gest.ceruta();", 'e2e',
  'gestul luat după promisiune (deja uitat): „Proiectele” cerute de Ctrl+S din paletă nu întorc focusul')
o('G06', AP, "    aspect: () => { gest.ceruta(); setAspect(true); },", "    aspect: () => { setAspect(true); },", 'e2e',
  'Aspectul nu cere fereastra: ales cu Enter din paletă, nu întoarce focusul')
o('G07', AP, "      gest.ceruta();\n      setRaport(", "      setRaport(", 'e2e',
  'raportul foilor nu cere fereastra: ales cu Enter din paletă, nu întoarce focusul')
o('G08', AP, "      gest.ceruta();\n      fisierImport.current?.click();", "      fisierImport.current?.click();", 'e2e',
  '„Importă” nu cere fereastra: aleasă cu Enter din paletă, fereastra importului nu întoarce focusul')
o('G09', AP, "    deschideBiblioteca: () => { gest.ceruta(); location.hash = 'biblioteca'; },", "    deschideBiblioteca: () => { location.hash = 'biblioteca'; },", 'e2e',
  'biblioteca aleasă cu Enter din paletă nu întoarce focusul pe butonul paletei')
o('G10', EX, "    lipsa: (id) => { setMeniu(null); gest.ceruta(); deschideBiblioteca(id, false); },", "    lipsa: (id) => { setMeniu(null); deschideBiblioteca(id, false); },", 'e2e',
  'Easy 3Draw neinstalată, aleasă cu Enter din paletă: pagina ei din bibliotecă nu întoarce focusul')
o('G11', AP, "  const deschideExportul = (id: 'export.gcode' | 'export.program' | 'export.trimite' | 'export.vectori' | 'export.ordine'): void => {\n    gest.ceruta();\n",
  "  const deschideExportul = (id: 'export.gcode' | 'export.program' | 'export.trimite' | 'export.vectori' | 'export.ordine'): void => {\n", 'e2e',
  'fereastra exportului aleasă cu Enter din paletă nu întoarce focusul')
o('G12', F, "  gest.ceruta = (g = gest.acum) => { if (g !== null) asteapta = g; };", "  gest.ceruta = () => undefined;", 'e2e',
  'nimeni nu aplică gestul cerut: ferestrele alese cu Enter din paletă nu întorc focusul')
