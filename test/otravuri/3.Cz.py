# Lista de otrăvuri a feliei 3.Cz (podul cu arce, a șasea construcție gata a atelierului Easy 3Draw; ADR 0284, partea E,
# „alte construcții”, lăsate la 3.Ci), 07.12.2026, alese de autor: motorul (`constructieGata('pod')`: felul, marginile și
# avertismentele, bolta, arcele, puntea, parapetul, cotele) și atelierul (felul în listă, câmpurile, ce iese pe hârtie,
# valorile implicite) și engleza.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '      nume = tr("Pod cu arce");', '      nume =  tr("Pod cu arce");', 'pod', 'martorul (un spațiu în plus)')
# --- motorul: felul, marginile, avertismentele, bolta
o('M01', LG, '"ventilator", "pod", "senile"] as const;', '"ventilator", "senile"] as const;', 'pod', 'podul lipsește din șabloane')
o('M02', LG, 'intregSablon(d.lung, 4, 16, 8,', 'intregSablon(d.lung, 3, 16, 8,', 'pod', 'un pod de 3 știfturi, fără avertisment')
o('M03', LG, 'intregSablon(d.lat, 3, 8, 4,', 'intregSablon(d.lat, 3, 8, 3,', 'pod', 'implicit, lat de 3')
o('M04', LG, 'intregSablon(d.inalt, 1, 4, 2,', 'intregSablon(d.inalt, 1, 3, 2,', 'pod', 'arcele, cel mult de 3 cărămizi')
o('M05', LG, '      if (d.bolta !== undefined && d.bolta !== "inalta" && d.bolta !== "joasa") avert.push(tr("Bolta podului e înaltă sau joasă: am făcut-o înaltă."));\n', '', 'pod', 'o boltă necunoscută nu mai e spusă')
o('M06', LG, 'const bolta = d.bolta === "joasa" ? "joasa" : "inalta", arcDef', 'const bolta = "inalta", arcDef', 'pod', 'bolta joasă nu se mai poate alege')
# --- motorul: arcele, puntea, parapetul
o('M07', LG, '{ de: arc0, a: stift0, b: locas0 }', '{ de: arc0, a: stift0 + 1, b: locas0 }', 'pod', 'puntea mutată cu un știft')
o('M08', LG, '      for (let j = 1; j < lat; j++) pune(arcDef,', '      for (let j = 2; j < lat; j++) pune(arcDef,', 'pod', 'un arc lipsește de sub punte')
o('M09', LG, '      for (const cj of [0, lat - 1]) pune(', '      for (const cj of [0, lat - 2]) pune(', 'pod', 'parapetul din spate, pe penultimul rând')
o('M10', LG, 'pune({ tip: "caramida", celule: rand(lung) } as DefPiesa, "galben", { de: puntea', 'pune({ tip: "caramida", celule: rand(lung), placi: 1 } as DefPiesa, "galben", { de: puntea', 'pod', 'parapetul din plăci')
# --- motorul: cotele
o('M11', LG, 'cote.punte = q.H + P.placa;', 'cote.punte = q.H;', 'pod', 'puntea, fără placă')
o('M12', LG, 'cote.sub = q.s;', 'cote.sub = q.R;', 'pod', 'înălțimea sub boltă, raza ei')
o('M13', LG, 'cote.deschidere = q.w;', 'cote.deschidere = q.xb;', 'pod', 'deschiderea, greșită')
# --- atelierul
o('A01', AT, ', ["pod", "Pod cu arce"], ["senile"', ', ["senile"', 'e2e', 'podul lipsește din listă')
o('A02', AT, ', ["inalt", "Înălțimea (cărămizi)", 1, 4], ["bolta", "Bolta", [["inalta", "Înaltă"], ["joasa", "Joasă"]]]],', ', ["inalt", "Înălțimea (cărămizi)", 1, 4]],', 'e2e', 'câmpul bolții lipsește')
o('A03', AT, 'tr`Sub boltă: ${fmt(c.deschidere!)} mm lățime și ${fmt(c.sub!)} mm înălțime;', 'tr`Sub boltă: ${fmt(c.sub!)} mm lățime și ${fmt(c.deschidere!)} mm înălțime;', 'e2e', 'ce iese pe hârtie, cu cotele inversate')
o('A04', AT, 'pod: { lung: 8, lat: 4, inalt: 2, bolta: "inalta" }', 'pod: { lung: 8, lat: 5, inalt: 2, bolta: "inalta" }', 'e2e', 'în panou, implicit lat de 5')
# --- engleza
o('N01', T, ' "Pod cu arce": "Arch bridge",', ' "Pod cu arce": "",', 'engleza', 'numele podului, fără traducere')
o('N02', T, '"Under the vault: {0} mm wide and {1} mm high; the deck, {2} mm above the table."', '"Under the vault: {0} mm wide; the deck, {2} mm above the table."', 'e2e', 'ce iese pe hârtie, fără înălțimea sub boltă, în engleză')

SETURI = {
    'pod': ['test/unit/trenulet.sabloane.pod.test.ts', 'test/unit/trenulet.sabloane.test.ts'],
    'engleza': ['test/unit/trenulet.engleza.test.ts'],
}
# Proba din panou (pagina de sine stătătoare) și pasul construcțiilor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.sabloane.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'podul cu arce|panoul e strâns|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
