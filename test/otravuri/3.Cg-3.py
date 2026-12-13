# Lista de otrăvuri a feliei 3.Cg-3 („ar cădea” în verificarea din „Modelul”; ADR 0347), 12.12.2026, alese de autor:
# marginea judecății (prea strictă, prea largă), bucata judecată doar prin piesele care ating sprijinul, greutatea după
# numărul pieselor, semnul doar pe piesele care ating sprijinul, grupurile de pe masă confundate cu restul, centrul luat din
# locul piesei, învelitoarea (fără jumătatea de sus, întoarsă), judecata „înăuntru” întoarsă, ținerea de minte fără mutare,
# fețele nesortate (căutarea binară a lui „stă pe”); în atelier, semnul, vălul, rândurile, rezumatul, culoarea semnului,
# textul de ajutor în ambele limbi.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '        V += v; X += v * w[0]; Y += v * w[1];', '        V += v;  X += v * w[0]; Y += v * w[1];', 'cade', 'martorul (un spațiu în plus)')
# --- motorul
o('M01', LG, 'inafaraInvelitoare(puncte, c[0], c[1]) > PE_MASA) for (const i of membri) out[i]!.cade', 'inafaraInvelitoare(puncte, c[0], c[1]) > 0) for (const i of membri) out[i]!.cade', 'cade', 'fără marginea socotelii: 0,04 mm în afară cade')
o('M02', LG, 'inafaraInvelitoare(puncte, c[0], c[1]) > PE_MASA) for (const i of membri) out[i]!.cade', 'inafaraInvelitoare(puncte, c[0], c[1]) > 1) for (const i of membri) out[i]!.cade', 'cade', 'margine de 1 mm: 0,1 mm în afară stă')
o('M03', LG, '        V += v; X += v * w[0]; Y += v * w[1];', '        if (out[i]!.staPe.length) { V += v; X += v * w[0]; Y += v * w[1]; }', 'cade', 'centrul doar al pieselor care ating sprijinul')
o('M04', LG, '        V += v; X += v * w[0]; Y += v * w[1];', '        V += 1; X += w[0]; Y += w[1];', 'cade', 'piesele cântărite după număr, nu după volum')
o('M05', LG, 'for (const i of membri) out[i]!.cade = true;', 'for (const i of membri) if (out[i]!.staPe.length) out[i]!.cade = true;', 'cade', 'semnul doar pe piesele care ating sprijinul')
o('M06', LG, ', peMasa = new Set(stau);', ', peMasa = stau;', 'cade', 'grupurile de pe masă, aceeași mulțime cu cele sprijinite (nimic judecat)')
o('M07', LG, 'w = aplicaTransf(piese[i]!.T, c);', 'w = piese[i]!.T.t;', 'cade', 'centrul luat din locul piesei, nu din plasă')
o('M08', LG, '    for (const parte of [p, [...p].reverse()]) {', '    for (const parte of [p]) {', 'cade', 'învelitoarea fără jumătatea de sus')
o('M09', LG, 'crucis(inv[inv.length - 2]!, inv[inv.length - 1]!, q) <= 0) inv.pop();', 'crucis(inv[inv.length - 2]!, inv[inv.length - 1]!, q) >= 0) inv.pop();', 'cade', 'învelitoarea întoarsă')
o('M10', LG, '      if (crucis(a, b, [x, y]) < 0) inauntru = false;', '      if (crucis(a, b, [x, y]) > 0) inauntru = false;', 'cade', '„înăuntru” judecat pe dos')
o('M11', LG, '        sp = lume.map((x, k) => x - (k % 2 ? ty : tx));', '        sp = lume;', 'cade', 'sprijinul ținut minte în lume, nu față de piesă (alt loc, același răspuns vechi)')
o('M12', LG, '    return out.sort((a, b) => a[6]! - b[6]!);', '    return out;', 'cade', 'fețele nesortate: căutarea binară a lui „stă pe” sare contacte')
# --- atelierul
o('A01', AT, ': st.cade ? "cade" : st.rastoarna ? "rastoarna" : st.staPe.length ? "stape"', ': st.rastoarna ? "rastoarna" : st.staPe.length ? "stape"', 'e2e', 'fără semnul „cade”: se vede „stă pe alta”')
o('A02', AT, 'semn === "pluteste" || semn === "cade" || semn === "rastoarna") {', 'semn === "pluteste" || semn === "rastoarna") {', 'e2e', 'fără văl și contur la „ar cădea”')
o('A03', AT, '${st.prinsa.length ? tr("Ar cădea, cu piesele de care e prinsă', '${st.staPe.length ? tr("Ar cădea, cu piesele de care e prinsă', 'e2e', 'rândul de grup ales după contact, nu după prindere')
o('A04', AT, '{ if (!st.cade) stari += `<p class="mic" data-stare="stape">', '{ stari += `<p class="mic" data-stare="stape">', 'e2e', '„Stă pe” spus și când ar cădea')
o('A05', AT, '      cad === 1 ? tr("o piesă ar cădea") : cad ? tr`${cuDe(cad)} piese ar cădea` : "",\n', '', 'e2e', 'rezumatul nu numără piesele care ar cădea')
o('A06', AT, '` <span class="semn">ar cădea</span>`', '` <span class="semn neutru">ar cădea</span>`', 'e2e', 'semnul „ar cădea” neutru, nu galben')
o('H01', AT, 'care ar cădea de pe ea (centrul ei de greutate iese din locul pe care stă), care se răstoarnă', 'care ar cădea de pe ea, care se răstoarnă', 'e2e', 'textul de ajutor, fără „centrul de greutate”')
o('N01', T, 'which one would fall off it (its centre of gravity is outside what it rests on)', 'which one would fall off it', 'e2e', 'textul de ajutor în engleză, fără „centre of gravity”')

SETURI = {
    'cade': ['test/unit/trenulet.verificare.cade.test.ts', 'test/unit/trenulet.verificare.stape.test.ts'],
}
# Probele din panou (pagina de sine stătătoare) și textul de ajutor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.verificare.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'ar cădea|placa pe cărămidă e prinsă|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
