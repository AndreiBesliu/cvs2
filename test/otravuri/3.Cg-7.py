# Lista de otrăvuri a feliei 3.Cg-7 (aplecarea bucăților care stau doar pe alte piese, ADR 0410), 14.12.2026, alese de
# autor: aplecarea oprită, masa la cota bucății (în locul de pornire și în locul nou), cota axei, greutatea fără
# aplecare, sarcinile ca vecine (directe, din a doua treaptă), vecinele bucăților de pe masă pierdute; în atelier, textul de
# ajutor în ambele limbi.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '    const peste = new Map<number, number[]>();', '    const peste = (new Map<number, number[]>());', 'aplecare', 'martorul (paranteze în plus)')
# --- motorul: bucățile de pe piese
o('M01', LG, '        || seAsaza(membri, nivel, puncte, s, vec ??= vecineDe(g, membri), false, cotePuncte, ies);', '        || false;', 'aplecare', 'bucățile de pe piese nu se apleacă (cum era până la 3.Cg-7)')
o('M02', LG, 'vec ??= vecineDe(g, membri), false, cotePuncte, ies);', 'vec ??= vecineDe(g, membri), true, cotePuncte, ies);', 'aplecare', 'bucata de pe piese se apleacă ca una de pe masă (masa la cota ei)')
o('M03', LG, '        if (masa) for (let k = 0; k < v.length; k += 3) if (v[k + 2]! <= PE_MASA) pe.push(v[k]!, v[k + 1]!);', '        for (let k = 0; k < v.length; k += 3) if (v[k + 2]! <= PE_MASA) pe.push(v[k]!, v[k + 1]!);', 'aplecare', 'fără masă, vârfurile de jos tot intră în locul de pornire')
# M04 (fără masă, aplecarea se oprește și pe un plan imaginar, la cota bucății) era echivalentă: oprirea doar împarte aplecarea
# în pași, iar căutarea vecinelor continuă la pasul următor; centrul, mereu deasupra axei (care e la vârful cel mai de jos),
# nu intră în contacte între pași. A ieșit din listă; paza rămâne, ca aplecarea să nu facă pași fără rost.
# M05 (fără masă, vârfurile coborâte intră în locul nou) s-a contopit din 3.Cg-8 cu M03: locul de după o oprire pe o vecină
# e socotit de același rând ca locul de pornire (ADR 0411).
o('M06', LG, '      const nivel = Math.min(...membri.map(i => josRotit(i) + piese[i]!.T.t[2]));', '      const nivel = Math.min(...membri.map(i => josRotit(i) + piese[i]!.T.t[2])) - 5;', 'aplecare', 'axa aplecării cu 5 mm sub vârful cel mai de jos')
o('M07', LG, '      if (lui.length && !sta(centruGrup(membri, lui)!, lui, ies = {})) { for (const i of membri) { out[i]!.cade = true;', '      if (lui.length && inafaraInvelitoare(puncte, centruGrup(membri, lui)![0], centruGrup(membri, lui)![1]) > PE_MASA) { for (const i of membri) { out[i]!.cade = true;', 'aplecare', 'cu greutatea de deasupra, fără aplecare')
# --- motorul: sarcinile nu sunt vecine
# M08 (sarcinile sunt vecine) și M09 (doar sarcinile directe ies din vecine) sunt practic echivalente din 3.Cg-8 (ADR 0411):
# o sarcină, nemișcată ca vecină, poate fi atinsă doar de partea care urcă, deci oprește doar un prim pas mic, cu
# contactele de partea cealaltă a marginii; apoi, atinsă la începutul pasului, nu mai oprește (decizia 4), iar aplecarea
# merge mai departe ca fără ea. Pe scenele căutate anume (o cutie lată peste muchie, două trepte, un stâlp sub capăt, de
# pe masă și de pe un bloc), niciun verdict nu s-a schimbat. Paza rămâne: fără ea, acel prim pas ar fi fără rost.
o('M10', LG, 'seAsaza(membri, nivel, pe(), s, vecineDe(g, membri), true, cotePe, ies);', 'seAsaza(membri, nivel, pe(), s, [], true, cotePe, ies);', 'aplecare', 'bucățile de pe masă își pierd vecinele (3.Cg-6)')
# --- atelierul
o('H01', AT, ', iar aplecată cu cel mult 15° nu se sprijină pe o piesă vecină)', ')', 'e2e', 'textul de ajutor, fără aplecarea bucăților de pe piese')
o('N01', T, ', and leaning by at most 15° it finds no neighbouring piece to rest on)', ')', 'e2e', 'textul de ajutor în engleză, fără aplecarea bucăților de pe piese')

SETURI = {
    'aplecare': ['test/unit/trenulet.verificare.aplecare.test.ts', 'test/unit/trenulet.verificare.vecine.test.ts',
                 'test/unit/trenulet.verificare.cade.test.ts', 'test/unit/trenulet.verificare.greutate.test.ts',
                 'test/unit/trenulet.verificare.rastoarna.test.ts'],
}
# Probele din panou (pagina de sine stătătoare) și textul de ajutor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.verificare.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'aplecarea bucăților de pe piese|placa pe cărămidă e prinsă|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
