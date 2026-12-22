# Lista de otrăvuri a feliei 3.Cg-12 (greutatea dată vecinelor în verificarea din „Modelul”, ADR 0414), 20.12.2026, alese
# de autor: partea nedată (de pe masă, de pe piese), împărțirea (toată pe vecină, părți egale, fără restul locului, în
# centrul piesei, la înălțimea 0), punctele vecinei luate drept rest, judecata din nou (fără ea, fără sarcinile de
# deasupra, cu alt semn, cu alt fel), locul de la judecata singură ținut și după cea cu sarcinile; în atelier, atributul,
# rândul cu cauza, legarea stării, textul de ajutor în ambele limbi, traducerea unui rând.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit. Rezultatul (20.12): 19 / 20, plus martorul,
# scăpat; M07 scapă, practic echivalentă (mai jos); M14 scăpa întâi, prinsă de cazul contragreutății pe un bloc lat.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'
JM = '      judecaCu.set(g, { fel: "rastoarna", sus: [...lui], sta: s => sta(centruGrup(membri, s)!, s) });\n'
# din 3.Cg-13, cele două chemări diferă: bucata de pe piese nu dă nimic suporturilor ei
DA = '      daVecinelor(g, masaGrup(membri, lui).V, ies);\n'
# din 3.Cg-16 (ADR 0415), între judecată și partea dată vecinelor stă ce se ține minte pentru „odată cu” (din 3.Cg-17, din
# ambele judecăți)
TM = '      tine(g, [singur, ies], peJ);\n'
TC = '      tine(g, [singur, ies]);\n'
# din 3.Cg-15, M02 pe chemarea de pe piese (fără al patrulea argument), iar M03, M04, M06 și M07 pe partea propusă
JC = '      judecaCu.set(g, { fel: "cade", sus: [...lui], sta: s => sta(centruGrup(membri, s)!, s) });\n'
LAT = 'propuse.push({ de: g, la: l.g, v: V * w[k]!, p: [l.p[0], l.p[1], sp.C![2]] })'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '      const r = sp.rest?.length ? centruLoc(sp.rest) : null;', '      const r = sp.rest && sp.rest.length > 0 ? centruLoc(sp.rest) : null;', 'sprijinite', 'martorul (aceeași condiție, scrisă altfel)')
o('M01', LG, JM + TM + DA, JM + TM, 'sprijinite', 'bucățile de pe masă nu dau nimic vecinelor')
o('M02', LG, JC + TC + DA, JC + TC, 'sprijinite', 'bucățile de pe piese nu dau nimic vecinelor')
o('M03', LG, LAT, 'propuse.push({ de: g, la: l.g, v: V, p: [l.p[0], l.p[1], sp.C![2]] })', 'sprijinite', 'toată greutatea pe fiecare vecină')
o('M04', LG, LAT, 'propuse.push({ de: g, la: l.g, v: V / locuri.length, p: [l.p[0], l.p[1], sp.C![2]] })', 'sprijinite', 'părți egale')
o('M05', LG, '      if (r) locuri.push({ g: null, p: r });\n', '', 'sprijinite', 'fără restul locului (masa, contactele): toată greutatea pe vecine')
o('M06', LG, LAT, 'propuse.push({ de: g, la: l.g, v: V * w[k]!, p: [sp.C![0], sp.C![1], sp.C![2]] })', 'sprijinite', 'partea pusă în centrul piesei, nu în locul atins')
# M07 scapă, practic echivalentă: înălțimea părții primite contează doar cât vecina se apleacă și se oprește pe ceva în 15°,
# iar în probe vecina fie se răstoarnă dincolo de 15°, fie stă cu centrul în talpă. Aceeași regulă ca în ADR 0348 (decizia
# 1: „la înălțimea centrului ei”), probată acolo pe banca cu piciorul scurt (`3.Cg-5.py` M14)
o('M07', LG, LAT, 'propuse.push({ de: g, la: l.g, v: V * w[k]!, p: [l.p[0], l.p[1], 0] })', 'sprijinite', 'partea pusă la înălțimea 0')
o('M08', LG, '              if (j === undefined) { rest.push(', '              if (true) { rest.push(', 'sprijinite', 'punctele atinse ale vecinelor luate drept restul locului')
o('M09', LG, '      if (!j.sta([...j.sus, ...lat]))', '      if (!j.sta([...lat]))', 'sprijinite', 'vecina judecată din nou fără sarcinile ei de deasupra')
o('M10', LG, 'out[i]![j.fel] = true; out[i]!.sprijinita = true;', 'out[i]![j.fel] = true; out[i]!.greutate = true;', 'sprijinite', 'cu semnul greutății de deasupra, nu al pieselor sprijinite')
o('M11', LG, '      if (!j) continue;\n', '      if (!j || true) continue;\n', 'sprijinite', 'vecinele nu mai sunt judecate din nou')
o('M12', LG, 'out[i]![j.fel] = true; out[i]!.sprijinita = true;', 'out[i]!.rastoarna = true; out[i]!.sprijinita = true;', 'sprijinite', 'vecina de pe piese „se răstoarnă”, nu „ar cădea”')
o('M13', LG, 'lui, ies = {})) { for (const i of membri) { out[i]!.rastoarna = true;', 'lui, ies)) { for (const i of membri) { out[i]!.rastoarna = true;', 'sprijinite', 'pe masă, locul de la judecata singură ținut și după cea cu sarcinile')
o('M14', LG, 'lui, ies = {})) { for (const i of membri) { out[i]!.cade = true;', 'lui, ies)) { for (const i of membri) { out[i]!.cade = true;', 'sprijinite', 'pe piese, locul de la judecata singură ținut și după cea cu sarcinile')
# --- atelierul
o('A01', AT, ' : st.sprijinita ? " data-sprijinita" : st.vecinaCade', ' : st.vecinaCade', 'e2e', 'fără atributul pieselor sprijinite')
o('A02', AT, ': st.sprijinita ? (st.prinsa.length ? tr("Se răstoarnă, cu piesele de care e prinsă, sub greutatea pieselor sprijinite de ele', ': false ? (st.prinsa.length ? tr("Se răstoarnă, cu piesele de care e prinsă, sub greutatea pieselor sprijinite de ele', 'e2e', '„se răstoarnă” cu textul de până acum, fără cauză')
o('A03', AT, ', greutate: v.piese[i]!.greutate, sprijinita: v.piese[i]!.sprijinita, vecinaCade', ', greutate: v.piese[i]!.greutate, vecinaCade', 'e2e', 'starea din atelier fără piesele sprijinite')
o('H01', AT, ' Și o piesă sprijinită de o vecină apasă pe ea, cu o parte din greutatea ei; dacă vecina nu ține, cade și piesa sprijinită.', '', 'e2e', 'textul de ajutor, fără propoziția nouă')
o('N01', T, ' A piece leaning on a neighbouring piece presses on it too, with part of its weight; if the neighbour cannot hold it, the leaning piece falls as well.', '', 'e2e', 'textul de ajutor în engleză, fără propoziția nouă')
o('N02', T, '"Tips over under the weight of the pieces leaning on it: the centre of gravity, with them, is outside where it stands on the table."', '""', 'engleza', 'rândul „se răstoarnă sub piesele sprijinite”, netradus')

SETURI = {
    'sprijinite': ['test/unit/trenulet.verificare.sprijinite.test.ts', 'test/unit/trenulet.verificare.greutate.test.ts',
                   'test/unit/trenulet.verificare.vecine.test.ts', 'test/unit/trenulet.verificare.aplecare.test.ts'],
    'engleza': ['test/unit/trenulet.engleza.test.ts'],
}
# Proba din panou (pagina de sine stătătoare) și textul de ajutor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.verificare.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'greutatea dată vecinelor|placa pe cărămidă e prinsă|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
