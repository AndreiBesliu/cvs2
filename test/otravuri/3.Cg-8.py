# Lista de otrăvuri a feliei 3.Cg-8 (a doua aplecare, după contactul cu o vecină, ADR 0411), 14.12.2026, alese de autor:
# aplecarea oprită la prima vecină, axa (orizontală, la cota mesei, fără cota contactelor, colțul), sensul rotirii,
# înclinarea totală, masa pe o axă oarecare, vecinele atinse la început, capetele axei purtate, bugetul de pași.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '        const generala = za !== 0 || zb !== 0;', '        const generala = (za !== 0 || zb !== 0);', 'aplecare2', 'martorul (paranteze în plus)')
# --- a doua aplecare
o('M01', LG, '        const ux = (C[0] - Q[0]) / d, uy = (C[1] - Q[1]) / d;', '        if (peVecine) return false;\n        const ux = (C[0] - Q[0]) / d, uy = (C[1] - Q[1]) / d;', 'aplecare2', 'oprită pe o vecină, cu centrul afară, se răstoarnă (ca până la 3.Cg-8)')
o('M02', LG, '        const generala = za !== 0 || zb !== 0;', '        const generala = false;', 'aplecare2', 'axa mereu orizontală, la cota mesei (alternativa deciziei 2)')
o('M03', LG, '        if (generala && peMargine) {', '        if (false) {', 'aplecare2', 'axa orizontală, la cota primului capăt, nu prin cele două capete')
o('M04', LG, 'puncte.push(q[0], q[1], q[2] - nivel); }', 'puncte.push(q[0], q[1], 0); }', 'aplecare2', 'contactele cu vecinele la cota aplecării, nu la cota lor')
o('M05', LG, '          if (w[0] * (C[1] - P0[1]) - w[1] * (C[0] - P0[0]) > 0) w = [-w[0], -w[1], -w[2]];', '', 'aplecare2', 'axa oarecare fără sens: pe o învelitoare de două puncte, partea centrului poate urca')
o('M06', LG, '          sus = roteste(M, sus);', '', 'aplecare2', 'înclinarea nu crește la aplecările în jurul unei axe oarecare')
o('M07', LG, 'R = Math.hypot(ca, cb);\n          if (!(R > 1e-12) || Math.abs(c) > R) continue;', 'R = Math.hypot(ca, cb);\n          continue;', 'aplecare2', 'pe o axă oarecare, nu ajunge pe masă')
o('M08', LG, '          if (!(R > 1e-12) || Math.abs(c) > R) continue;\n          const del = Math.atan2(cb, ca), A = Math.acos(-c / R);', '          if (!(R > 1e-12) || Math.abs(c) > R) continue;\n          const del = Math.atan2(cb, ca), A = Math.acos(c / R);', 'aplecare2', 'unghiul la care ajunge pe masă, socotit greșit')
o('M09', LG, '!atinse.has(j) && ', '', 'aplecare2', 'vecina atinsă la începutul pasului îl oprește (alternativa deciziei 4)')
o('M10', LG, '        if (pas > PASI_ASEZARE) return false;', '        if (pas > 1) return false;', 'aplecare2', 'bugetul de pași, doi')
o('M11', LG, '        if (peVecina) peVecine = true;', '        if (peVecina) return true;', 'aplecare2', 'oprită pe o vecină, stă oricum')
# --- în panou: proba din browser, pe aceeași aplecare oprită
o('E01', LG, '        const ux = (C[0] - Q[0]) / d, uy = (C[1] - Q[1]) / d;', '        if (peVecine) return false;\n        const ux = (C[0] - Q[0]) / d, uy = (C[1] - Q[1]) / d;', 'e2e', 'în panou: oprită pe o vecină, cu centrul afară, se răstoarnă')
# purtate = [] (capetele axei de pe vecine nepurtate la pasul următor) e practic echivalentă: pe 1 800 de scene la
# întâmplare n-a schimbat niciun verdict, fiindcă o vecină pierdută sub prag e atinsă iar la primul pas, apăsată de partea
# care coboară. Paza rămâne (ADR 0411, decizia 7): fără ea, pasul acela s-ar apleca peste o margine pe care nu stă nimic.

SETURI = {
    'aplecare2': ['test/unit/trenulet.verificare.aplecare2.test.ts', 'test/unit/trenulet.verificare.aplecare.test.ts',
                  'test/unit/trenulet.verificare.vecine.test.ts', 'test/unit/trenulet.verificare.cade.test.ts',
                  'test/unit/trenulet.verificare.greutate.test.ts', 'test/unit/trenulet.verificare.rastoarna.test.ts'],
}
# Proba din panou (pagina de sine stătătoare).
E2E = ['--project=edge', 'test/e2e/trenulet.verificare.spec.ts', '-g', r'a doua aplecare']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
