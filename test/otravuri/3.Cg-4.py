# Lista de otrăvuri a feliei 3.Cg-4 („se răstoarnă” în verificarea din „Modelul”, completarea lui ADR 0347; placa
# „Brațului de macara” care crește), 13.12.2026, alese de autor: marginea judecății, cota mesei (vârful cel mai de jos),
# vârfurile luate fără rotație, sprijinul pe alte piese, așezarea (oprită, pragul de 15° mutat în ambele părți, rotirea
# întoarsă, înclinarea spre partea greșită), semnul doar pe o piesă a bucății; placa (fără creștere, fără jumătatea de știft,
# pătrată la cabina fixă, crescută cu câte unul la cea rotitoare, placa turnantă lăsată pe (1, 1), cercul socotit doar pe x,
# „placa” în cote mereu); în atelier, semnul, vălul, rândul de grup, rezumatul, culoarea semnului, propoziția plăcii,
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
# 3.Bs (23.12): mutată pe codul de azi (2cb4a5817, ac37e9e0f: judecata e lambda `sta`, „stă” cu marginea, apoi contactele
# cu piesele și `seAsaza`)
o('M00', LG, 'inafaraInvelitoare(puncte, c[0]!, c[1]!) <= PE_MASA', 'inafaraInvelitoare(puncte, c[0]!, c[1]!) <=  PE_MASA', 'rastoarna', 'martorul (un spațiu în plus)')
# --- motorul: judecata
# 3.Bs (23.12): mutată pe codul de azi (2cb4a5817, ac37e9e0f: judecata e lambda `sta`, „stă” cu marginea, apoi contactele
# cu piesele și `seAsaza`)
o('M01', LG, 'inafaraInvelitoare(puncte, c[0]!, c[1]!) <= PE_MASA', 'inafaraInvelitoare(puncte, c[0]!, c[1]!) <= 1', 'rastoarna', 'margine de 1 mm: 0,07 mm în afară stă')
o('M02', LG, 'const nivel = Math.max(masa, Math.min(...membri.map(i => josRotit(i) + piese[i]!.T.t[2])));', 'const nivel = masa;', 'senile', 'cota mesei din cutii, nu din plase: zalele rotite nu mai ating masa')
o('M03', LG, '          const q = roteste(A.T.m, [v[0], v[1], v[2]]);\n          if (q[2] <= prag) p.push(q[0], q[1]);', '          const q = [v[0], v[1], v[2]];\n          if (q[2] <= prag) p.push(q[0]!, q[1]!);', 'rastoarna', 'vârfurile de pe masă luate fără rotația piesei')
o('M04', LG, '            if (stePeJ(i, j)) { sprijinPeJ(i, j, pePiese, cotePe); peJ.push(j); }', '            if (false && stePeJ(i, j)) { sprijinPeJ(i, j, pePiese, cotePe); peJ.push(j); }', 'rastoarna', 'fără sprijinul pe alte piese: brațul de pe stâlp se răstoarnă')
# 3.Bs (23.12): mutată pe codul de azi (2cb4a5817: așezarea e ultima parte a lambdei `sta`; fără ea, ce iese din loc se răstoarnă)
o('M05', LG, ' || seAsaza(membri, nivel, pe(), s, vecineDe(g, membri), true, cotePe, ies);', ';', 'rastoarna', 'fără așezare: ce se apleacă puțin și se sprijină se răstoarnă')
o('M06', LG, '  const INCLINARE_MAX = 15;', '  const INCLINARE_MAX = 20;', 'rastoarna', 'pragul la 20°: ce se apleacă 15,2° stă')
o('M07', LG, '  const INCLINARE_MAX = 15;', '  const INCLINARE_MAX = 10;', 'rastoarna', 'pragul la 10°: ce se apleacă 14,8° se răstoarnă')
o('M08', LG, '          return [x + r * ux, y + r * uy, z * co - s * si];', '          return [x + r * ux, y + r * uy, z * co + s * si];', 'rastoarna', 'rotirea întoarsă: vârful care trebuia să atingă masa urcă')
o('M09', LG, '        const ux = (C[0] - Q[0]) / d, uy = (C[1] - Q[1]) / d;', '        const ux = (Q[0] - C[0]) / d, uy = (Q[1] - C[1]) / d;', 'rastoarna', 'se apleacă spre partea opusă centrului')
# 3.Bs (23.12): mutată pe codul de azi (2cb4a5817, ac37e9e0f: semnul se pune după `sta`, judecata bucății singure)
o('M10', LG, '      if (!sta(c0, [], ies)) { for (const i of membri) out[i]!.rastoarna = true; continue; }', '      if (!sta(c0, [], ies)) { out[membri[0]!]!.rastoarna = true; continue; }', 'rastoarna', 'semnul doar pe prima piesă a bucății')
o('M11', LG, '        C = roteste3(C[0], C[1], C[2]);', '', 'rastoarna', 'centrul nu se rotește odată cu bucata: leagănul de 8° se oprește după prima înclinare')
# --- placa macaralei
o('P01', LG, '        if (ramane >= 0 || n >= 24) break;', '        break;', 'placa', 'placa nu crește: macaralele cu brațul lung și jos se răstoarnă')
o('P02', LG, 'Math.hypot(X / V - s * n / 2, Y / V - s * n / 2)) - s / 2;', 'Math.hypot(X / V - s * n / 2, Y / V - s * n / 2));', 'placa', 'fără jumătatea de știft: placa prea mică')
o('P03', LG, '      for (let n = 4; ; n += fixa ? 1 : 2) {', '      for (let n = 4; ; n += 1) {', 'placa', 'la cabina rotitoare, placa crește cu câte un știft: placa turnantă nu mai e la mijloc')
o('P04', LG, 'celule: fixa ? rand(n, 4) : rand(n, n), placi: 1 }', 'celule: rand(n, n), placi: 1 }', 'placa', 'la cabina fixă, placa pătrată')
o('P05', LG, '        const q = bratMacara(placa, 1, 1, v, [n / 2 - 1, n / 2 - 1, 0]);', '        const q = bratMacara(placa, 1, 1, v, [1, 1, 0]);', 'placa', 'placa turnantă lăsată pe știftul (1, 1), nu la mijloc')
o('P06', LG, 'Math.hypot(X / V - s * n / 2, Y / V - s * n / 2)) - s / 2;', 'Math.abs(X / V - s * n / 2)) - s / 2;', 'placa', 'cercul plăcii socotit doar pe x')
o('P07', LG, '        if (n > 4) cote.placa = n; else delete cote.placa;', '        cote.placa = n;', 'placa', '„placa” în cote și când n-a crescut')
# --- atelierul
o('A01', AT, ': st.cade ? "cade" : st.rastoarna ? "rastoarna" : st.staPe.length', ': st.cade ? "cade" : st.staPe.length', 'e2e', 'fără semnul „rastoarna”')
o('A02', AT, 'semn === "cade" || semn === "rastoarna") {', 'semn === "cade") {', 'e2e', 'fără văl și contur la „se răstoarnă”')
# 3.Bs (23.12): mutată pe codul de azi (2cb4a5817: rândul fără cauză e acum ultimul dintre felurile lui „se răstoarnă”)
o('A03', AT, ': st.prinsa.length ? tr("Se răstoarnă, cu piesele de care e prinsă: centrul lor de greutate', ': st.staPe.length ? tr("Se răstoarnă, cu piesele de care e prinsă: centrul lor de greutate', 'e2e', 'rândul de grup ales după contact, nu după prindere')
o('A04', AT, ',\n      rastoarna === 1 ? tr("o piesă se răstoarnă") : rastoarna ? tr`${cuDe(rastoarna)} piese se răstoarnă` : ""].filter(Boolean);', '].filter(Boolean);', 'e2e', 'rezumatul nu numără piesele care se răstoarnă')
o('A05', AT, '` <span class="semn">se răstoarnă</span>`', '` <span class="semn neutru">se răstoarnă</span>`', 'e2e', 'semnul „se răstoarnă” neutru, nu galben')
o('A06', AT, '        + (c.placa === undefined ? "" : " " + (c.rotire', '        + (true ? "" : " " + (c.rotire', 'e2e', 'textul macaralei nu spune placa crescută')
# 3.Bs (23.12): mutată pe codul de azi (e6c52bf5b: paranteza spune și sprijinul pe masă sau pe o piesă vecină)
o('H01', AT, ', care se răstoarnă de pe masă (centrul ei de greutate iese din locul pe care stă pe masă, iar aplecată cu cel mult 15° nu se sprijină pe alt loc, pe masă sau pe o piesă vecină)', '', 'e2e', 'textul de ajutor, fără „se răstoarnă”')
# 3.Bs (23.12): mutată pe codul de azi (e6c52bf5b: paranteza spune și sprijinul pe masă sau pe o piesă vecină)
o('N01', T, ', which one tips over on the table (its centre of gravity is outside where it stands on the table, and leaning by at most 15° it finds no other support, on the table or on a neighbouring piece)', '', 'e2e', 'textul de ajutor în engleză, fără „tips over”')

SETURI = {
    # din 3.Cg-9, și proba contactelor ridicate: din 3.Cg-6, fără sprijinul pe stâlp, brațul se apleacă pe stâlp ca pe o
    # vecină și tot stă, deci M04 scăpa din probele de mai sus; acolo, sprijinul pe stâlp e cel care îl ține
    'rastoarna': ['test/unit/trenulet.verificare.rastoarna.test.ts', 'test/unit/trenulet.verificare.cade.test.ts',
                  'test/unit/trenulet.verificare.ridicate.test.ts'],
    'placa': ['test/unit/trenulet.sabloane.placa.test.ts', 'test/unit/trenulet.sabloane.cabina.test.ts'],
    'senile': ['test/unit/trenulet.sabloane.senile.test.ts'],
}
# Probele din panou (pagina de sine stătătoare) și textul de ajutor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.verificare.spec.ts', 'test/e2e/trenulet.sabloane.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'se răstoarnă|placa pe cărămidă e prinsă|în engleză \(ADR 0165\): căutarea|cutia de angrenaje, brațul de macara și barca']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
