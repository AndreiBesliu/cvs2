# Lista de otrăvuri a feliei 3.Yb (macaraua pe șenile, a șaptea construcție gata a atelierului Easy 3Draw; ADR 0345),
# 08.12.2026, alese de autor: motorul (`constructieGata('senile')`: felul, lungimile care închid șenila, marginile și
# avertismentele, axele și pinioanele, faza axelor, prima zală, îndoirea zalelor, macaraua pe rândul W − 2, cotele),
# brațul de macara comun cu 3.Ci (`bratMacara`, `valoriMacara`), atelierul (felul în listă, câmpurile, ce iese pe hârtie,
# pluralul zalelor) și engleza.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '      nume = tr("Macara pe șenile");', '      nume =  tr("Macara pe șenile");', 'senile', 'martorul (un spațiu în plus)')
# --- motorul: felul, lungimile, marginile, avertismentele
o('M01', LG, '"ventilator", "pod", "senile"] as const;', '"ventilator", "pod"] as const;', 'senile', 'macaraua pe șenile lipsește din șabloane')
o('M02', LG, 'const LUNGI = [8, 11, 14, 17], lc', 'const LUNGI = [8, 11, 14, 16], lc', 'senile', 'o lungime la care șenila nu se închide')
o('M03', LG, '? b : a)) : 11;\n      if (Number.isFinite(lc) && lung !== lc)', '? b : a)) : 8;\n      if (Number.isFinite(lc) && lung !== lc)', 'senile', 'implicit, lungimea de 8')
o('M04', LG, '      if (Number.isFinite(lc) && lung !== lc) avert.push(tr`Șasiul macaralei pe șenile are 8, 11, 14 sau 17 știfturi lungime, ca șenilele să se închidă fără joc: l-am făcut de ${lung}.`);\n', '', 'senile', 'o lungime mutată nu mai e spusă')
o('M05', LG, 'intregSablon(d.lat, 6, 10, 6, avert', 'intregSablon(d.lat, 5, 10, 6, avert', 'senile', 'un șasiu de 5 știfturi, fără avertisment')
# --- motorul: axele, pinioanele, bucșele, faza
o('M06', LG, 'const nAx = lat + 4, iese', 'const nAx = lat + 3, iese', 'senile', 'axele cu un știft mai scurte')
o('M07', LG, 'const pinioane = [0, lung - 2].map(k => {', 'const pinioane = [0, lung - 3].map(k => {', 'senile', 'axul din spate, în penultima gaură')
o('M08', LG, '"rosu", { de: ax, a: capat, b: 1, alunec: iese - (s / 2 - 0.2) - j0 });', '"rosu", { de: ax, a: capat, b: 1, alunec: iese - j0 });', 'senile', 'bucșa, împinsă în pinion')
o('M09', LG, '        pa.unghi = ((pa.unghi + dl) % 360 + 360) % 360;\n', '', 'senile', 'axele nerotite: nicio scobitură sus')
# --- motorul: șenilele
o('M10', LG, 'if (roteste(T[k]!.m, SUS)[2] < -1 + 1e-9) z0 = k;', 'if (roteste(T[k]!.m, SUS)[2] > 1 - 1e-9) z0 = k;', 'senile', 'prima zală, cu fața în sus')
o('M11', LG, 'const D = s * (lung - 2), n = z + D / 6,', 'const D = s * (lung - 2), n = z + D / 6 + 1,', 'senile', 'o zală în plus pe șenilă')
o('M12', LG, '(c === m || c === m + hz || c === 2 * m + hz ? 180 / z', '(c === m || c === 2 * m + hz ? 180 / z', 'senile', 'la ieșirea de pe pinionul din spate, zala îndoită întreagă')
o('M13', LG, '(c > m && c < m + hz) || c > 2 * m + hz ? 360 / z : 0);', '(c > m && c < m + hz) ? 360 / z : 0);', 'senile', 'pe pinionul din față, zalele nu se mai îndoaie')
# --- motorul: macaraua
o('M14', LG, 'const q = bratMacara(placa, 1, lat - 2, v, [1, lat - 4, 1]);', 'const q = bratMacara(placa, 1, (lat - 1) >> 1, v, [1, lat - 4, 1]);', 'senile', 'stâlpul pe mijlocul plăcii')
o('M15', LG, 'const pivot = P.placa + urca + H * (inalt - 1) + h, u', 'const pivot = P.placa + urca + H * inalt + h, u', 'senile', 'pivotul, cu o cărămidă mai sus pe hârtie (și la brațul din 3.Ci)')
o('M16', LG, "unghi: intregSablon(d.unghi, 0, 80, 45, avert,", "unghi: intregSablon(d.unghi, 0, 80, 40, avert,", 'senile', 'implicit, brațul la 40° (și la brațul din 3.Ci)')
# --- motorul: cotele
o('M17', LG, 'cote.ecartament = s * nAx - 0.2 - SENILA.disc;', 'cote.ecartament = s * nAx - SENILA.disc;', 'senile', 'distanța dintre șenile, fără joc')
o('M18', LG, '+ SENILA.zb * Math.cos(Math.PI / z), sub = H - h;', '+ SENILA.zb * Math.sin(Math.PI / z), sub = H - h;', 'senile', 'solul, cu sinusul în loc de cosinus')
o('M19', LG, 'cote.pivot = sol + sub + q.pivot;', 'cote.pivot = sol + q.pivot;', 'senile', 'pivotul, fără ce iese șina deasupra găurii')
o('M20', LG, 'cote.ampatament = D; cote.zale = n;', 'cote.ampatament = D; cote.zale = n - 1;', 'senile', 'zalele, una mai puțin pe hârtie')
# --- atelierul
o('A01', AT, ', ["senile", "Macara pe șenile"]].map(([f, t])', '].map(([f, t])', 'e2e', 'macaraua pe șenile lipsește din listă')
o('A02', AT, 'senile: { lung: "11", lat: 6,', 'senile: { lung: "14", lat: 6,', 'e2e', 'în panou, implicit lungimea de 14')
o('A03', AT, ', ["14", "14 știfturi"], ["17", "17 știfturi"]]], ["lat"', ', ["14", "14 știfturi"]]], ["lat"', 'e2e', 'lungimea de 17 lipsește din listă')
o('A04', AT, '${c.zale! % 100 >= 20 ? tr`${c.zale} de zale`', '${c.zale! >= 30 ? tr`${c.zale} de zale`', 'e2e', '„22 zale”, fără „de”')
o('A05', AT, 'Pivotul, la ${fmt(c.pivot!)} mm de sol; vârful brațului, la ${fmt(c.varf!)} mm înălțime și ${fmt(c.raza!)} mm în spatele', 'Pivotul, la ${fmt(c.varf!)} mm de sol; vârful brațului, la ${fmt(c.pivot!)} mm înălțime și ${fmt(c.raza!)} mm în spatele', 'e2e', 'ce iese pe hârtie, cu pivotul și vârful inversate')
# --- engleza
o('N01', T, ' "Macara pe șenile": "Crawler crane",', ' "Macara pe șenile": "",', 'engleza', 'numele macaralei pe șenile, fără traducere')
o('N02', T, '"Each track has {0}, on 10-tooth sprockets, with the axles {1} mm apart.', '"Each track has {0}, on 10-tooth sprockets.', 'e2e', 'ce iese pe hârtie, fără distanța dintre axe, în engleză')

SETURI = {
    'senile': ['test/unit/trenulet.sabloane.senile.test.ts', 'test/unit/trenulet.sabloane.test.ts'],
    'engleza': ['test/unit/trenulet.engleza.test.ts'],
}
# Proba din panou (pagina de sine stătătoare) și pasul construcțiilor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.sabloane.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'macaraua pe șenile|panoul e strâns|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
