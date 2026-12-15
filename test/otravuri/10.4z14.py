# Lista de otrăvuri a feliei 10.4↑z-14 (ADR 0333 §5, „Sfatul mai scurt”).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


o('S01', 'src/i18n/editare.ro.ts', "'Al doilea punct · latura oblică întreagă: clic pe latură (Automată) · Esc renunță'",
  "'Alege al doilea punct (pentru lungimea adevărată a unei laturi oblice, clic pe latură la Automată, nu pe vârfuri) · Esc renunță'",
  'e2e', 'textul vechi, în română: se taie la 1280 px')
o('S02', 'src/i18n/editare.en.ts', "'Second point · a whole slanted side: click the side (Automatic) · Esc cancels'",
  "'Pick the second point (for the true length of a slanted side, click the side in Automatic, not its vertices) · Esc cancels'",
  'e2e', 'textul vechi, în engleză: se taie la 1280 px')

E2E = ['test/e2e/cote.marunte.spec.ts']
