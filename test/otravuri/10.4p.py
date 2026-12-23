# Lista de otrăvuri a feliei 10.4↑p (mărunțișurile din constatarea 10 a auditului cotelor, `docs/linii/audit-cote.md`): linia
# trasă lipită la 1 mm (Alt, liberă), sfatul și Shift + clic pe cadranul unui cerc la Automată, sfatul laturii după un vârf.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


COTE = 'src/app/Cote.tsx'

o('P01', COTE, "linie: e.altKey ? l : laMilimetru(l, d.cota.fel) };", "linie: l };", 'e2e',
  'în browser: linia trasă nu se mai lipește la 1 mm')
o('P02', COTE, "linie: e.altKey ? l : laMilimetru(l, d.cota.fel) };", "linie: laMilimetru(l, d.cota.fel) };", 'e2e',
  'în browser: Alt nu mai lasă linia liberă')
o('P03', COTE, "  if (fel === 'automata' && peCadran) return 'editare.cote.sfat.cadran';", "  if (fel === 'automata' && peCadran && aleasa) return 'editare.cote.sfat.cadran';", 'e2e',
  'în browser: pe cadran, sfatul nu spune Shift + clic')
o('P04', COTE, "if (s.fel === 'automata' && e.shiftKey && tl?.fel === 'cadran') {", "if (s.fel === 'automata' && e.shiftKey && tl?.fel === 'centru') {", 'e2e',
  'în browser: Shift + clic pe cadran nu ia cercul')
# 3.Bs (23.12): mutată pe codul de azi (3ba9446db și 939c3da04: sfatCote se cheamă acum în obiectul cu numele felului și
# primește după cadran și zero-ul ales, `zeroPoz !== null`).
o('P05', COTE, "tinta?.fel === 'cadran', zeroPoz !== null))", "tinta !== null, zeroPoz !== null))", 'e2e',
  'în browser: sfatul cadranului apare pe orice punct, și departe de cerc')
o('P06', COTE, "return varf ? 'editare.cote.sfat.al-doilea-varf' : 'editare.cote.sfat.al-doilea';", "return varf ? 'editare.cote.sfat.al-doilea' : 'editare.cote.sfat.al-doilea';", 'e2e',
  'în browser: după un vârf, sfatul nu pomenește latura')
o('P07', COTE, "p.capete[0]?.legatura?.loc.fel === 'varf'", "p.capete[0]?.legatura != null", 'e2e',
  'în browser: sfatul laturii și după mijlocul unei laturi, nu doar după un vârf')

SETURI = {}
E2E = ['test/e2e/cote.marunte.spec.ts']
