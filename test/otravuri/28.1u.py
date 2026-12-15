# Lista de otrăvuri a feliei 28.1↑u (insula zoomului din Insule, felia 28.5↑ a ADR 0250; răspunsul owner-ului din 14.12),
# aleasă de autor: cele trei butoane pe planșă, „Arată toată foaia” o singură dată, rândul compact, coloana mare a Atelierului.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AR = 'src/ui/aranjament.ts'
ST = 'src/app/stil.css'
AT = 'src/ui/atelier.css'
SETURI = {}
E2E = ['test/e2e/insule.zoom.spec.ts', 'test/e2e/atelier.zoom.spec.ts']

o('U01', AR, "    panza: [{ id: 'zoom', intrari: [{ actiune: 'vedere.mareste' }, { actiune: 'vedere.micsoreaza' }, { actiune: 'vedere.potriveste', aspect: 'principal' }] }],",
  "    panza: [],", 'e2e', 'Insulele n-au zoomul pe planșă')
o('U02', AR, "{ actiune: 'vedere.toate-foile' }, { actiune: 'vedere.traseu' }] },",
  "{ actiune: 'vedere.toate-foile' }, { actiune: 'vedere.traseu' }, { actiune: 'vedere.potriveste' }] },", 'e2e',
  '„Arată toată foaia” rămâne și în bara de jos (de două ori pe pagină)')
o('U03', AR, "    panza: [{ id: 'zoom', intrari: [{ actiune: 'vedere.mareste' }, { actiune: 'vedere.micsoreaza' },",
  "    panza: [{ id: 'zoom', intrari: [{ actiune: 'vedere.micsoreaza' },", 'e2e', 'lipsește +')
o('U04', ST, ".pe-panza > [data-grup='zoom'] {\n  flex-direction: row;\n  align-items: center;\n}",
  ".pe-panza > [data-grup='zoom'] {\n  flex-direction: column;\n  align-items: flex-end;\n}", 'e2e',
  'insula din Insule e coloană (înaltă), nu un rând')
o('U05', ST, ".pe-panza > [data-grup='zoom'] button.principal > .eticheta {\n  position: absolute;",
  ".pe-panza > [data-grup='zoom'] button.nimic > .eticheta {\n  position: absolute;", 'e2e',
  'numele „Arată toată foaia” se vede în Insule (butonul lat, rândul trece de planșă pe telefon)')
o('U06', AT, ":root .aplicatie[data-aranjament='atelier'] .pe-panza > [data-grup='zoom'] {\n  flex-direction: column;",
  ":root .aplicatie[data-aranjament='atelier'] .pe-panza > [data-grup='zoom'] {\n  flex-direction: row;", 'e2e',
  'Atelierul își pierde coloana mare')
o('U07', AT, ":root .aplicatie[data-aranjament='atelier'] .pe-panza > [data-grup='zoom'] button.principal > .eticheta {\n  position: static;",
  ":root .aplicatie[data-aranjament='atelier'] .pe-panza > [data-grup='zoom'] button.nimic > .eticheta {\n  position: static;", 'e2e',
  'Atelierul își pierde numele „Arată toată foaia”')
