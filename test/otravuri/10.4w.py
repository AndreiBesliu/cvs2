# Lista de otrăvuri a feliei 10.4↑w (ADR 0331 §6: numele felului ales, în fața sfatului).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/Cote.tsx'
R = 'src/i18n/editare.ro.ts'

o('X01', C, "    nume: t(`editare.cote.nume.${fel}`), sfat:", "    nume: t('editare.cote.nume.automata'), sfat:", 'e2e',
  'în browser: numele e mereu „Automată”')
o('X02', R, "  'editare.cote.sfat.cu-nume': '{nume}: {sfat}',", "  'editare.cote.sfat.cu-nume': '{sfat}',", 'e2e',
  'în browser: fără nume în fața sfatului')
o('X03', R, "  'editare.cote.nume.baza': 'Linie de bază',", "  'editare.cote.nume.baza': 'Lanț',", 'e2e',
  'în browser: numele greșit al liniei de bază')

SETURI = {}
E2E = ['test/e2e/cote.serie.spec.ts']
