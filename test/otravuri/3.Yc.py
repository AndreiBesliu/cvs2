# Lista de otrăvuri a feliei 3.Yc (cabina rotitoare a macaralelor; ADR 0346), 12.12.2026, alese de autor: rotirea în sens
# opus, pivotul plăcii turnante la doi știfturi de marginea șasiului (stâlpul rotit intră în zale), stâlpul de 2 pe șenile,
# înălțimea plăcii turnante uitată, stâlpul sau baza mutate cu un știft, partea de sus pusă pe gaura de sus, marginile rotirii
# și ale cabinei; în atelier, rotirea care nu se oprește, stâlpul care nu urcă la 3, textele.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '        unde = stiftPlaca(sub, 0, rand); urca = 2 * P.placa;', '        unde = stiftPlaca(sub, 0, rand);  urca = 2 * P.placa;', 'cabina', 'martorul (un spațiu în plus)')
# --- motorul
o('M01', LG, 'b: gura, unghi: cabina });', 'b: gura, unghi: -cabina });', 'cabina', 'rotirea, în sensul acelor de ceasornic')
o('M02', LG, 'const q = bratMacara(placa, 1, lat - 2, v, [1, lat - 4, 1]);', 'const q = bratMacara(placa, 1, lat - 2, v, [1, lat - 3, 0]);', 'cabina', 'pe șenile, pivotul la doi știfturi de margine')
o('M03', LG, '? intregSablon(d.inalt, 3, 8, 4, avert,', '? intregSablon(d.inalt, 2, 8, 4, avert,', 'cabina', 'pe șenile, stâlpul de 2 cu cabina rotitoare')
o('M04', LG, '        unde = stiftPlaca(sub, 0, rand); urca = 2 * P.placa;', '        unde = stiftPlaca(sub, 0, rand); urca = 0;', 'cabina', 'înălțimea plăcii turnante, uitată în cote')
o('M05', LG, '        unde = stiftPlaca(sub, 0, rand); urca = 2 * P.placa;', '        unde = stiftPlaca(sub, 1, rand); urca = 2 * P.placa;', 'cabina', 'stâlpul, cu un știft mai încolo pe partea de sus')
o('M06', LG, '      if (cabina !== null) cote.rotire = cabina;\n', '', 'cabina', 'fără cota rotirii')
o('M07', LG, 'x = ((r % 360) + 360) % 360;', 'x = Math.min(359, Math.max(0, r));', 'cabina', 'rotirea dusă în margini, nu modulo 360')
o('M08', LG, '      if (d.cabina !== undefined && d.cabina !== "fixa" && d.cabina !== "rotitoare") avert.push(', '      if (false) avert.push(', 'cabina', 'o cabină necunoscută, fără avertisment')
o('M09', LG, 'a: stiftPlaca(placa, bi, bj), b: 0 });', 'a: stiftPlaca(placa, bi + 1, bj), b: 0 });', 'cabina', 'baza plăcii turnante, cu un știft mai încolo')
o('M10', LG, 'c.fel === "gauraStift" && c.d[2] < 0);', 'c.fel === "gauraStift" && c.d[2] > 0);', 'cabina', 'partea de sus, pusă pe pivot cu gaura de sus')
o('M11', LG, '      if (d.cabina !== "rotitoare") return null;', '      if (d.cabina === "fixa") return null;', 'cabina', 'cabina rotitoare și fără să fie cerută')
# --- atelierul
o('A01', AT, 'oprit = c[0] === "rotire" && gata.valori[gata.fel]!.cabina !== "rotitoare";', 'oprit = false;', 'e2e', 'rotirea, pornită și cu cabina fixă')
o('A02', AT, '          if (+val.inalt! < min) val.inalt = min;\n', '', 'e2e', 'stâlpul pe șenile nu urcă la 3 când cabina devine rotitoare')
o('A03', AT, '? [Math.max(String(v.dinti) === "14" ? 4 : 3, min), max] : [min, max];', '? [min, max] : [min, max];', 'e2e', 'marginile stâlpului, fără cabină')
o('A04', AT, '          : tr`Pivotul, la ${fmt(c.pivot!)} mm de sol; vârful brațului, la ${fmt(c.varf!)} mm înălțime și ${fmt(c.raza!)} mm de pivot.` + " " + cabina(c.rotire))',
  '          : tr`Pivotul, la ${fmt(c.pivot!)} mm de sol; vârful brațului, la ${fmt(c.varf!)} mm înălțime și ${fmt(c.raza!)} mm de pivot.`)', 'e2e', 'pe șenile, fără fraza cabinei')
o('A05', AT, 'mm înălțime și ${fmt(c.raza!)} mm de pivot.` + " " + cabina(c.rotire))\n        // placa, crescută',
  'mm înălțime și ${fmt(c.raza!)} mm în față.` + " " + cabina(c.rotire))\n        // placa, crescută', 'e2e', 'brațul de macara cu cabina, iar „în față”')
o('A06', AT, '          editorModel(); $(`#at-cg-${k}`).focus(); return;', '          $("#at-cg-info").innerHTML = infoGata(); return;', 'e2e', 'cabina nu face editorul din nou (rotirea rămâne oprită)')
o('N01', T, '"The cab sits on a turntable, turned by {0}°."', '"The cab sits on a turntable, at {0}°."', 'e2e', 'fraza cabinei, altfel, în engleză')

SETURI = {
    'cabina': ['test/unit/trenulet.sabloane.cabina.test.ts'],
}
# Proba din panou (pagina de sine stătătoare) și pasul construcțiilor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.sabloane.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'cabina rotitoare|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
