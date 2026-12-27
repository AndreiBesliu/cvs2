# Lista de otrăvuri a feliei 28.9↑s-6 (S1-1b în cerere: drumul cel mai scurt spus în antetul programului și citit de poartă; RichAuto fără
# comentarii nu-l primește; bifa e singura poartă a reordonării), aleasă de autor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PO = 'src/post/post.ts'
JOB = 'src/cam/job.ts'
CC = 'src/jobs/calculCam.ts'
PA = 'test/oracles/poarta.ts'
DE = 'src/ui/DialogExport.tsx'

# Antetul (postul) și lucrarea.
o('P01', PO, "    adauga(`${k.comentariu.deschidere}${DECLARATIE_DRUM_SCURT}${k.comentariu.inchidere}`);\n", "", 'program',
  'programul reordonat nu-și spune drumul scurt în antet')
o('P02', PO, "export const DECLARATIE_DRUM_SCURT = 'drum scurt: piesele fiecarei operatii';",
  "export const DECLARATIE_DRUM_SCURT = 'drum scurt';", 'program', 'declarația scrisă altfel decât o citește poarta')
o('J01', JOB, "    else reordonat = true;", "    else reordonat = false;", 'program', 'un program reordonat, spus ca fiind în ordinea desenului')
o('J02', JOB, "    ...(reordonat ? { reordonat: true as const } : {}),", "    reordonat: true as const,", 'program',
  'declarația scrisă și pe programul rămas în ordinea desenului (antetul de dinainte se schimbă)')
o('C01', CC, "    ...(job.reordonat === true ? { drumScurt: true as const } : {}),", "    ...(p.drumScurt === true ? { drumScurt: true as const } : {}),", 'program',
  'declarația urmează bifa, nu programul: și fără reordonare')
o('C02', CC, "    ...(p.drumScurt === true && contract.comentariu !== null ? { drumScurt: true } : {}),", "    ...(p.drumScurt === true ? { drumScurt: true } : {}),",
  'program', 'pe RichAuto, drumul scurt se aplică: exportul cade (postul nu-l poate spune)')

# Poarta (oracolul): citește declarația doar singură pe linie, în antet.
o('G01', PA, "      const drumScurt = comentarii.some((c) => c.singur && c.text === DECLARATIE_DRUM && c.linia < antet);",
  "      const drumScurt = false;", 'program', 'poarta nu citește declarația: programul reordonat e judecat nod cu nod')
o('G02', PA, "c.singur && c.text === DECLARATIE_DRUM && c.linia < antet);", "c.singur && c.text === DECLARATIE_DRUM);", 'program',
  'declarația scrisă după prima etichetă schimbă ordinea judecată')
o('G03', PA, "c.singur && c.text === DECLARATIE_DRUM && c.linia < antet);", "c.text === DECLARATIE_DRUM && c.linia < antet);", 'program',
  'declarația lipită de o mișcare e citită')

# Fereastra (e2e): RichAuto.
o('E01', DE, "            <input type=\"checkbox\" checked={drumScurt && postAles?.comentarii !== false} data-camp=\"drum-scurt\"",
  "            <input type=\"checkbox\" checked={drumScurt} data-camp=\"drum-scurt\"", 'e2e', 'pe RichAuto, bifa arată pornită')
o('E02', DE, "              disabled={!onDrumScurt || postAles?.comentarii === false}", "              disabled={!onDrumScurt}", 'e2e',
  'pe RichAuto, bifa se poate schimba (și schimbă alegerea ținută pentru celelalte posturi)')
o('E03', DE, "          {postAles?.comentarii === false && (\n            <p className=\"nota\" data-nota=\"drum-fara-comentarii\">",
  "          {false && (\n            <p className=\"nota\" data-nota=\"drum-fara-comentarii\">", 'e2e', 'pe RichAuto, fără nota care spune de ce')

SETURI = {'program': ['test/unit/drumScurt.program.test.ts']}
E2E = ['test/e2e/export.drumScurt.spec.ts']
