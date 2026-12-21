# Lista de otrăvuri a feliei 28.2↑-25: bara de sus din `stil.css` citește „peste telefon” ca negația interogării telefonului
# (`not (max-width: 40rem)`), nu cu `min-width: 40.0625rem`: fără golul dintre 640 și 641 px.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/app/stil.css'
SETURI = {'unit': ['test/unit/aspectFocus.test.ts']}

o('H01', S, "@media not (max-width: 40rem) {", "@media (min-width: 40.0625rem) {", 'unit', 'golul de un pixel, înapoi la bara de sus')
o('H02', S, "@media (not (max-width: 40rem)) and (max-width: 75rem) {", "@media (min-width: 40.0625rem) and (max-width: 75rem) {", 'unit',
  'golul, în interogarea compusă a barei (până la 75 rem)')
