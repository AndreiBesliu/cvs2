# Lista de otrăvuri a feliei 3.Cg-2 (contactul fără prindere, „stă pe”; ADR 0346 §3), 12.12.2026, alese de autor: aria de
# contact scăzută, fețele luate în ambele sensuri, triunghiurile cu fața în jos neîntoarse, toleranța pe verticală mărită,
# piesele care intră una în alta lăsate să stea, sprijinul dintr-o singură trecere, contactul care leagă grupurile, cheia
# ținerii de minte fără verticală; în atelier, ordinea semnelor, vălul pe „stă pe”, rezumatul, rândurile piesei alese, semnul
# neutru, culoarea lui, textul de ajutor în engleză.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
HD = 'extensii/trenulet/sursa/planificator/head.html'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '  const ARIE_PE = 1;', '  const ARIE_PE = 1 ;', 'stape', 'martorul (un spațiu în plus)')
# --- motorul
o('M01', LG, '  const ARIE_PE = 1;', '  const ARIE_PE = 0.2;', 'stape', 'aria de contact, 0,2 mm² (un colț de 0,25 mm² ține)')
o('M02', LG, 'if (!(n > 1e-12) || (sus ? nz : -nz) < 0.9999 * n) continue;', 'if (!(n > 1e-12) || Math.abs(nz) < 0.9999 * n) continue;', 'stape', 'fețele orizontale, în ambele sensuri (practic echivalentă: o față întoarsă iese în sens orar, cu aria 0)')
o('M03', LG, 'const [a, b] = sus ? [q, r] : [r, q];', 'const [a, b] = [q, r];', 'stape', 'fețele cu fața în jos, neîntoarse (aria lor iese negativă)')
o('M04', LG, 'for (let k = laCota(sus, f[6]! - PE_MASA); k < sus.length && sus[k]![6]! <= f[6]! + PE_MASA; k++) {\n      const g = sus[k]!;\n      if (f[7]! >= g[9]! || g[7]! >= f[9]! || f[8]! >= g[10]! || g[8]! >= f[10]!) continue;\n      if ((arie +=',
  'for (let k = laCota(sus, f[6]! - 0.2); k < sus.length && sus[k]![6]! <= f[6]! + 0.2; k++) {\n      const g = sus[k]!;\n      if (f[7]! >= g[9]! || g[7]! >= f[9]! || f[8]! >= g[10]! || g[8]! >= f[10]!) continue;\n      if ((arie +=', 'stape', 'toleranța pe verticală, 0,2 mm')
o('M05', LG, 'radacina(j) === radacina(i) || out[i]!.intra.includes(j) ||', 'radacina(j) === radacina(i) ||', 'stape', 'piesele care intră una în alta, lăsate să stea')
o('M06', LG, 'stau.add(radacina(i)); schimbat = true; }', 'stau.add(radacina(i)); }', 'stape', 'sprijinul dintr-o singură trecere (turnul, citit de sus)')
o('M07', LG, '        if (stePeJ(i, j)) out[i]!.staPe.push(j);', '        if (stePeJ(i, j)) { out[i]!.staPe.push(j); out[i]!.prinsa.push(j); out[j]!.prinsa.push(i); }', 'stape', 'contactul socotit ca o prindere')
o('M08', LG, '[...rel.m, ...rel.t, ...A.T.m]', '[...rel.m, ...rel.t]', 'stape', 'cheia ținerii de minte, fără verticală')
o('M09', LG, 'if (cutii[i] && !stau.has(radacina(i)) && o.staPe.some(j => stau.has(radacina(j))))', 'if (cutii[i] && !stau.has(radacina(i)) && o.staPe.length)', 'stape', 'stă pe orice, și pe o piesă care plutește')
# --- atelierul
o('A01', AT, 'st.intra.length ? "intra" : st.pluteste ? "pluteste" : st.cade ? "cade" : st.rastoarna ? "rastoarna" : st.staPe.length ? "stape" : "");', 'st.intra.length ? "intra" : st.staPe.length ? "stape" : st.pluteste ? "pluteste" : st.cade ? "cade" : st.rastoarna ? "rastoarna" : "");', 'e2e', '„stă pe” înaintea plutirii, în semn')
o('A02', AT, '      if (semn === "intra" || semn === "pluteste" || semn === "cade" || semn === "rastoarna") {', '      if (semn) {', 'e2e', 'văl și contur și pe „stă pe”')
o('A03', AT, '[tr("Verificare: nicio piesă nu plutește și niciuna nu intră în alta."), stauPe, V.bucati', '[tr("Verificare: nicio piesă nu plutește și niciuna nu intră în alta."), V.bucati', 'e2e', 'rezumatul, fără piesele care stau pe altele')
o('A04', AT, '      if (st.staPe.length) { if (!st.cade) stari += `<p class="mic" data-stare="stape">${tr`Stă pe ${numeM(st.staPe)}, fără prindere.`}</p>`; }\n      else if',
  '      if (st.staPe.length) { }\n      else if', 'e2e', 'rândul „Stă pe …”, lipsă')
o('A05', AT, '      else if (!st.prinsa.length && !st.intra.length && !st.pluteste) stari +=', '      if (!st.prinsa.length && !st.intra.length && !st.pluteste) stari +=', 'e2e', '„Nu e prinsă” și lângă „Stă pe”')
o('A06', AT, ': st.staPe.length ? tr("Plutește: stă pe piese care nu ajung la masă.") : tr(', ': tr(', 'e2e', 'plutirea pe o piesă care plutește, spusă ca plutirea în gol')
o('A07', AT, '` <span class="semn neutru">stă pe alta</span>`', '` <span class="semn">stă pe alta</span>`', 'e2e', 'semnul „stă pe”, cu culoarea atenției')
o('H01', HD, '.model-lista .semn.neutru { background: var(--panou-2);', '.model-lista .semn.neutru { background: var(--atentie-moale);', 'e2e', 'semnul neutru, pe fundalul atenției')
# 3.Bs (23.12): mutată pe codul de azi (34e1a4f61: textul spune acum și aplecarea de cel mult 15° după „rests on”).
o('N01', T, 'which one rests on another without a connection, which one would fall off it (its centre of gravity is outside what it rests on', 'which one would fall off it (its centre of gravity is outside what it rests on', 'e2e', 'textul de ajutor, în engleză, fără starea nouă')

SETURI = {
    'stape': ['test/unit/trenulet.verificare.stape.test.ts'],
}
# Probele din panou (pagina de sine stătătoare) și pasul vederii „Modelul” din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.verificare.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'stă pe|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
