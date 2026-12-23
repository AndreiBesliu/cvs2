# Lista de otrăvuri a feliei 3.Cg-6 (așezarea pe piesele vecine în verificarea din „Modelul”, ADR 0349), 14.12.2026, alese
# de autor: căutarea vecinelor oprită, vecinele (fără piesele pe care stă, cu piesele în care intră, cu propriul grup),
# decizia 4 (stă oricum după contact, fără punctele de contact), înjumătățirea, cutia măturată, rotația ținută, punctele
# ciocnirii (mijlocul pătratului, cadrul lumii, semnul găsit); în atelier, textul de ajutor în ambele limbi.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '          const PAS = Math.PI / 180;', '          const PAS = (Math.PI / 180);', 'vecine', 'martorul (paranteze în plus)')
# --- motorul: căutarea și vecinele
o('M01', LG, '        if (vecine.length && pana > 0) {', '        if (false) {', 'vecine', 'nicio căutare a vecinelor (3.Cg-4, doar masa)')
o('M02', LG, '!membri.some(i => out[i]!.intra.includes(j)));', '!membri.some(i => out[i]!.intra.includes(j) || stePeJ(i, j)));', 'vecine', 'vecine nu sunt piesele pe care stă (regula dintâi a deciziei 2)')
# 3.Bs (23.12): mutată pe codul de azi (34e1a4f61: între grupul propriu și piesele în care intră stă filtrul `poarta`, al
# grupurilor care stau pe el)
o('M03', LG, '!poarta.has(radacina(j)) && !membri.some(i => out[i]!.intra.includes(j)));', '!poarta.has(radacina(j)));', 'vecine', 'vecine sunt și piesele în care intră')
# 3.Bs (23.12): mutată pe codul de azi (34e1a4f61: după grupul propriu vine filtrul `poarta`, al grupurilor care stau pe el)
o('M04', LG, 'filter(j => cutii[j] && radacina(j) !== g && !poarta', 'filter(j => cutii[j] && !poarta', 'vecine', 'vecine sunt și piesele propriului grup')
# --- motorul: decizia 4 și locul nou
o('M05', LG, '        if (peVecina) peVecine = true;', '        if (peVecina) return true;', 'vecine', 'oprită pe o vecină, stă oricum (fără decizia 4)')
o('M06', LG, '          for (let k = 0; k < pt.length; k += 3) sprijin(pt[k]!, pt[k + 1]!, pt[k + 2]!, j);', '', 'vecine', 'locul nou fără punctele de contact cu vecina')
o('M08', LG, '              alfa = lovit;', '              alfa = liber;', 'vecine', 'înjumătățirea întoarce unghiul de dinainte de contact')
o('M09', LG, 'const larg = raza * pana + CIOCNIRE,', 'const larg = CIOCNIRE,', 'vecine', 'cutia vecinelor nemăturată (doar cutia de acum)')
o('M10', LG, '        Racc = compuneTransf(rotatieAici(alfa), Racc);', '', 'vecine', 'rotația grupului neținută între pași')
o('M11', LG, '      p[u] = u0 + (i + 0.5) * s; p[v] = v0 + (j + 0.5) * s;', '      p[u] = u0; p[v] = v0;', 'vecine', 'punctele de contact, toate în colțul grilei')
o('M12', LG, 'const q = aplicaTransf(B.T, [pt[k]!, pt[k + 1]!, pt[k + 2]!]);', 'const q = [pt[k]!, pt[k + 1]!, pt[k + 2]!];', 'vecine', 'punctele de contact în cadrul vecinei, nu în lume')
o('M13', LG, '      gasit = true;', '', 'vecine', 'cu `puncte`, ciocnirea nu spune că a găsit')
# M07 (fără limita de 15° în căutare) și M15 (limita nu scade cu aplecarea de până acum) erau echivalente: dincolo de 15°,
# bucata se răstoarnă oricum, după rotire; limita doar scurtează căutarea. Au ieșit din listă.
# M14 (vecinele atinse din start opresc aplecarea) era echivalentă cu filtrul vecinelor (cele în care intră nu sunt
# vecine, iar un pas de dinainte s-ar fi oprit pe orice altă atinsă): filtrul `libere` a fost scos din motor, cu otrava.
# --- atelierul
o('H01', AT, ', pe masă sau pe o piesă vecină)', ')', 'e2e', 'textul de ajutor, fără piesa vecină')
o('N01', T, ', on the table or on a neighbouring piece)', ')', 'e2e', 'textul de ajutor în engleză, fără piesa vecină')

SETURI = {
    'vecine': ['test/unit/trenulet.verificare.vecine.test.ts', 'test/unit/trenulet.verificare.rastoarna.test.ts',
               'test/unit/trenulet.verificare.greutate.test.ts', 'test/unit/trenulet.verificare.cade.test.ts'],
}
# Probele din panou (pagina de sine stătătoare) și textul de ajutor din proba în engleză, în cvs2.
E2E = ['--project=edge', 'test/e2e/trenulet.verificare.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'așezarea pe piesele vecine|se răstoarnă \(ADR 0347|placa pe cărămidă e prinsă|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
