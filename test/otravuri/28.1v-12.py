# Lista de otrăvuri a feliei 28.1↑v-12 (recenzia lui 28.1↑v-7…v-11): gestul luat înaintea unei promisiuni se aplică doar
# dacă n-a fost alt gest în afara ferestrelor între timp (numărătoarea lui `focusInapoi`, ținută din clipa în care paleta
# pune `gest.acum`) și nu e deschisă altă fereastră; o fereastră deschisă dinăuntrul alteia ia gestul care a deschis-o; un
# clic cu `detail` 0 pe un rând al paletei e tastatura; apăsarea se ascultă pe fereastră, înaintea uneltelor desenului;
# deschizătorii rămași (Frezele mele, Setări, Proiectele, „Instalează din fișier”) au proba lor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
PL = 'src/ui/Paleta.tsx'
AP = 'src/app/App.tsx'
EX = 'src/extensii/Extensii.tsx'
E2E = ['test/e2e/tastatura.ferestre.spec.ts']

# 28.1↑v-14: H01, H02, H04 mutate (fiecare cerere își ține numărătoarea, `{ g, n }`).
o('H01', F, "(c.n !== nr || document.querySelector(DESCHISA) !== null)", "(document.querySelector(DESCHISA) !== null)", 'e2e',
  'fără numărătoare: un clic pe pagină cât se așteaptă Ctrl+S nu oprește gestul de dinainte')
o('H02', F, "(c.n !== nr || document.querySelector(DESCHISA) !== null)", "(c.n !== nr)", 'e2e',
  'fără fereastra deschisă: „Proiectele” vin peste biblioteca din adresă cu gestul de dinainte')
o('H03', F, "asteapta = inFereastra = null; nr++; };", "asteapta = inFereastra = null; };", 'e2e',
  'un gest în afara ferestrelor nu crește numărătoarea: clicul pe pagină nu oprește gestul de dinainte')
# 28.1↑v-13: mutată (numărătoarea se ia când se citește gestul, nu când paleta îl pune).
o('H04', F, "{ g: acum, n: nr }", "{ g: acum, n: 0 }", 'e2e',
  'numărătoarea nu se ia la citire: Ctrl+S ales cu Enter nu mai întoarce focusul')
o('H05', F, "      inFereastra = 'maus';\n", "", 'e2e',
  'clicul dintr-o fereastră nu e ținut: raportul deschis din export ia gestul exportului (tastatura)')
o('H06', F, "    const g = asteapta ?? inFereastra;", "    const g = asteapta;", 'e2e',
  'fereastra deschisă dinăuntrul alteia nu ia gestul care a deschis-o')
o('H07', F, "    if (document.querySelector(DESCHISA) === null) inFereastra = null;\n", "", 'e2e',
  'gestul din fereastră rămâne după ce s-au închis toate: biblioteca din adresă, după „Grila” cu Enter, întoarce focusul')
o('H08', PL, "alege(e, ev.detail === 0 ? 'tastatura' : 'maus');", "alege(e, 'maus');", 'e2e',
  'un clic cu `detail` 0 (din tastatură, de la un cititor de ecran) pe un rând e socotit maus')
o('H09', F, "  window.addEventListener('pointerdown', (e) => {", "  document.addEventListener('pointerdown', (e) => {", 'e2e',
  'apăsarea ascultată pe document: unealta de pe pânză o oprește, deci clicul pe pagină nu e un gest')
o('H10', AP, "    freze: () => { gest.ceruta(); setFreze(true); },", "    freze: () => { setFreze(true); },", 'e2e',
  'Frezele mele nu cer fereastra: alese cu Enter din paletă, nu întorc focusul')
o('H11', AP, "    setari: () => { gest.ceruta(); setSetari(true); },", "    setari: () => { setSetari(true); },", 'e2e',
  'Setări nu cer fereastra: alese cu Enter din paletă, nu întorc focusul')
o('H12', AP, "    proiecte: () => { gest.ceruta(); setProiecte(true); },", "    proiecte: () => { setProiecte(true); },", 'e2e',
  '„Proiectele” nu cer fereastra: alese cu Enter din paletă, nu întorc focusul')
o('H13', EX, "  }, () => { setMeniu(null); gest.ceruta(); fisier.current?.click(); });", "  }, () => { setMeniu(null); fisier.current?.click(); });", 'e2e',
  '„Instalează din fișier” nu cere fereastra: confirmarea venită după selectorul de fișiere nu întoarce focusul')
