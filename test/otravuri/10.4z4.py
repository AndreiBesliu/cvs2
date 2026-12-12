# Lista de otrăvuri a feliei 10.4↑z-4 (ADR 0332 §4: alege cota nouă după punere).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/Cote.tsx'
S = 'src/app/setariCote.ts'
T = 'src/app/Setari.tsx'

o('K01', S, "note: false, gauri: false, alege: false }", "note: false, gauri: false, alege: true }", 'unit',
  'pornită implicit')
o('K02', S, "      alege: bif(c['alege'], I.comportament.alege),\n", "      alege: I.comportament.alege,\n", 'unit',
  'setarea ținută nu se citește')
o('K03', C, "      else if (s.setari.comportament.alege && !esteSerie(s.fel)) setAleasa(noua.id);\n", "", 'e2e',
  'în browser: cota pusă nu e aleasă')
o('K04', C, "      else if (s.setari.comportament.alege && !esteSerie(s.fel)) setAleasa(noua.id);",
  "      else if (s.setari.comportament.alege) setAleasa(noua.id);", 'e2e',
  'în browser: aleasă și în lanț')
o('K05', C, "      else if (s.setari.comportament.alege && !esteSerie(s.fel)) setAleasa(noua.id);",
  "      else if (!esteSerie(s.fel)) setAleasa(noua.id);", 'e2e',
  'în browser: aleasă și cu setarea oprită')
o('K06', T, "          valoare={s.comportament.alege} la={(x) => { comp({ alege: x }); }} />\n",
  "          valoare={s.comportament.alege} la={(x) => { comp({ gauri: x }); }} />\n", 'e2e',
  'în browser: bifa schimbă altă setare')

SETURI = {'unit': ['test/unit/cote.setari.test.ts']}
E2E = ['test/e2e/cote.alege.spec.ts']
