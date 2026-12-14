# Lista de otrăvuri a feliei 3.Ye (pinioanele de 14 dinți la macaraua pe șenile; ADR 0346 §1, redeschisă la cuvântul
# owner-ului din 14.12), 14.12.2026, alese de autor: pinioanele cerute ignorate, rotunjirea la 10 / 14 întoarsă, fără
# avertisment, lungimea de 8 lăsată la 14 dinți, pinionul de 10 pus pe construcția de 14 (sau raza, faza și îndoirile luate
# de la 10), pinionul de 10 cu `dinti` scris (construcția de azi nu mai e la octet), stâlpul de 3 cu cabina rotitoare pe 14,
# avertismentul lungimii spus ca la 10; în atelier, câmpul lipsă, lungimea 8 rămasă în listă, marginea stâlpului, lungimea
# care nu trece la 11, editorul care nu se reface, textul cu 10 dinți, citirea dinților; în engleză, eticheta și textul.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, 'const LUNGI = dinti === 14 ? [11, 14, 17] : [8, 11, 14, 17], lc', 'const LUNGI = dinti === 14 ? [11, 14, 17]  : [8, 11, 14, 17], lc', 'senile', 'martorul (un spațiu în plus)')
# --- motorul
o('M01', LG, 'dinti = Number.isFinite(dc) ? (Math.abs(dc - 14) < Math.abs(dc - 10) ? 14 : 10) : 10;', 'dinti = 10;', 'senile', 'pinioanele cerute, ignorate')
o('M02', LG, '(Math.abs(dc - 14) < Math.abs(dc - 10) ? 14 : 10)', '(Math.abs(dc - 14) < Math.abs(dc - 10) ? 10 : 14)', 'senile', 'rotunjirea la 10 / 14, întoarsă')
o('M03', LG, '      if (Number.isFinite(dc) && dinti !== dc) avert.push(', '      if (false) avert.push(', 'senile', 'pinioanele duse în margini, fără avertisment')
o('M04', LG, 'const LUNGI = dinti === 14 ? [11, 14, 17] :', 'const LUNGI = dinti === 14 ? [8, 11, 14, 17] :', 'senile', 'lungimea de 8, lăsată și la 14 dinți')
o('M05', LG, 'pinDef = (dinti === 10 ? { tip: "senila", piesa: "pinion" } : { tip: "senila", piesa: "pinion", dinti }) as DefPiesa',
  'pinDef = { tip: "senila", piesa: "pinion" } as DefPiesa', 'senile', 'pinionul de 10 pus și pe construcția de 14')
o('M06', LG, 'const { z, R } = pinionSenilaCote(dinti), pas = 360 / z,', 'const { z, R } = pinionSenilaCote(10), pas = 360 / z,', 'senile', 'raza, faza și îndoirile, luate de la pinionul de 10')
o('M07', LG, 'pinDef = (dinti === 10 ? { tip: "senila", piesa: "pinion" } :', 'pinDef = (false ? { tip: "senila", piesa: "pinion" } :', 'senile', 'pinionul de 10 cu `dinti` scris: construcția de azi nu mai e la octet')
o('M08', LG, '? intregSablon(d.inalt, 4, 8, 4, avert, x => tr`Cu cabina rotitoare și pinioanele', '? intregSablon(d.inalt, 3, 8, 4, avert, x => tr`Cu cabina rotitoare și pinioanele', 'cabina', 'stâlpul de 3, cu cabina rotitoare pe pinioanele de 14')
o('M09', LG, 'inalt: dintiSenile === 14 && d.cabina === "rotitoare"', 'inalt: dintiSenile === 14 && false', 'cabina', 'pe 14, cu cabina rotitoare, marginea de la 10 (3)')
o('M10', LG, '        : dintiSenile && d.cabina === "rotitoare"', '        : false && d.cabina === "rotitoare"', 'cabina', 'pe 10, cu cabina rotitoare, stâlpul de 2')
o('M11', LG, '      if (Number.isFinite(lc) && lung !== lc) avert.push(dinti === 14', '      if (Number.isFinite(lc) && lung !== lc) avert.push(false', 'senile', 'la 14, avertismentul lungimii spus ca la 10')
# --- atelierul
o('A01', AT, '    senile: [["dinti", "Pinioanele", [["10", "10 dinți"], ["14", "14 dinți"]]],\n', '    senile: [\n', 'e2e', 'câmpul pinioanelor, lipsă')
o('A02', AT, 'alegeri.filter(([x]) => x !== "8") : alegeri;', 'alegeri : alegeri;', 'e2e', 'lungimea de 8, rămasă în listă la 14 dinți')
o('A03', AT, 'String(v.dinti) === "14" ? 4 : 3', 'String(v.dinti) === "14" ? 3 : 3', 'e2e', 'marginea stâlpului pe 14, cu cabina rotitoare, ca la 10')
o('A04', AT, '          if (k === "dinti" && String(val.dinti) === "14" && String(val.lung) === "8") val.lung = "11";\n', '', 'e2e', 'lungimea de 8 nu trece la 11 când pinioanele devin de 14')
o('A05', AT, '        if (k === "cabina" || k === "dinti") {', '        if (k === "cabina") {', 'e2e', 'pinioanele nu refac editorul (lista lungimilor, stâlpul)')
o('A06', AT, 'pe pinioane de ${dintiSenile(g)} dinți', 'pe pinioane de 10 dinți', 'e2e', 'textul, mereu cu 10 dinți')
o('A07', AT, '?.dinti ?? 10);', '?.dinti ?? 14);', 'e2e', 'dinții citiți greșit (cei de 10, ca 14)')
# --- engleza
o('N01', T, '"Pinioanele": "Sprockets"', '"Pinioanele": "Gears"', 'e2e', 'eticheta câmpului, altfel, în engleză')
o('N02', T, '"Each track has {0}, on {1}-tooth sprockets, with the axles {2} mm apart."', '"Each track has {0}, on 10-tooth sprockets, with the axles {2} mm apart."', 'e2e', 'textul, cu 10 dinți, în engleză')

SETURI = {
    'senile': ['test/unit/trenulet.sabloane.senile.test.ts'],
    'cabina': ['test/unit/trenulet.sabloane.cabina.test.ts'],
}
# Proba din panou (pagina de sine stătătoare) și pasul construcțiilor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.sabloane.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'pinioanele de 14|macaraua pe șenile|cabina rotitoare|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
