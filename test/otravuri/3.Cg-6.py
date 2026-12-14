# Lista de otrăvuri a feliei 3.Cg-6 (așezarea pe piesele vecine în verificarea din „Modelul”, ADR 0349), 14.12.2026, alese
# de autor: căutarea vecinelor oprită, vecinele (cu suporturile, cu piesele în care intră, cu propriul grup), decizia 4
# (stă oricum după contact, fără punctele de contact), bugetul de 15°, înjumătățirea, cutia măturată, rotația ținută,
# punctele ciocnirii (mijlocul pătratului, cadrul lumii, semnul găsit), vecinele atinse din start; în atelier, textul de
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
o('M00', LG, '          const PAS = Math.PI / 180;', '          const PAS = (Math.PI / 180);', 'vecine', 'martorul (paranteze în plus)')
# --- motorul: căutarea și vecinele
o('M01', LG, '        if (vecine.length && pana > 0) {', '        if (false) {', 'vecine', 'nicio căutare a vecinelor (3.Cg-4, doar masa)')
o('M02', LG, ' && !suport.has(j) && !membri', ' && !membri', 'vecine', 'vecine sunt și piesele pe care stă deja')
o('M03', LG, ' && !suport.has(j) && !membri.some(i => out[i]!.intra.includes(j))); };', ' && !suport.has(j)); };', 'vecine', 'vecine sunt și piesele în care intră')
o('M04', LG, 'filter(j => cutii[j] && radacina(j) !== g && !suport', 'filter(j => cutii[j] && !suport', 'vecine', 'vecine sunt și piesele propriului grup')
# --- motorul: decizia 4 și locul nou
o('M05', LG, '        return inafaraInvelitoare(loc, C[0], C[1]) <= PE_MASA;', '        return true;', 'vecine', 'oprită pe o vecină, stă oricum (fără decizia 4)')
o('M06', LG, '        for (const j of vecine) atinge(Racc, j, loc);', '', 'vecine', 'locul nou fără punctele de contact cu vecina')
o('M07', LG, 'pana = Math.min(alfa, ramas + 1e-9);', 'pana = alfa;', 'vecine', 'fără bugetul de 15°: caută vecina până la masă')
o('M08', LG, '              alfa = lovit;', '              alfa = liber;', 'vecine', 'înjumătățirea întoarce unghiul de dinainte de contact')
o('M09', LG, 'const larg = raza * pana + CIOCNIRE,', 'const larg = CIOCNIRE,', 'vecine', 'cutia vecinelor nemăturată (doar cutia de acum)')
o('M10', LG, '        Racc = compuneTransf(rotatie(Q, ux, uy, alfa), Racc);', '', 'vecine', 'rotația grupului neținută între pași')
o('M11', LG, '      p[u] = u0 + (i + 0.5) * s; p[v] = v0 + (j + 0.5) * s;', '      p[u] = u0; p[v] = v0;', 'vecine', 'punctele de contact, toate în colțul grilei')
o('M12', LG, 'const q = aplicaTransf(B.T, [pt[k]!, pt[k + 1]!, pt[k + 2]!]);', 'const q = [pt[k]!, pt[k + 1]!, pt[k + 2]!];', 'vecine', 'punctele de contact în cadrul vecinei, nu în lume')
o('M13', LG, '      gasit = true;', '', 'vecine', 'cu `puncte`, ciocnirea nu spune că a găsit')
o('M14', LG, 'const libere = aproape.filter(j => !atinge(Racc, j)), lovite', 'const libere = aproape, lovite', 'vecine', 'vecinele atinse din start opresc aplecarea')
o('M15', LG, 'const ramas = INCLINARE_MAX * Math.PI / 180 - Math.acos(Math.min(1, sus[2])),', 'const ramas = INCLINARE_MAX * Math.PI / 180,', 'vecine', 'bugetul nu scade cu aplecarea de până acum')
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
