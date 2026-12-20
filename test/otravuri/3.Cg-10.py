# Lista de otrăvuri a feliei 3.Cg-10 (limita de 15° a căutării vecinelor, socotită exact, ADR 0413), 20.12.2026, alese de
# autor: limita veche, pragul de 15°, axa pasului (sensul, cea orizontală pentru toate), termenii formulei (c, a, b),
# rădăcina (semnul, una singură, cea mai mică), plafonul când înclinarea nu ajunge la 15°.
# O limită mai mare decât cea adevărată nu schimbă un verdict pe axa orizontală (dincolo de 15° înclinarea tot crește, deci
# bucata oprită acolo iese oricum „se răstoarnă” sau „ar cădea”; costă doar timp). Pe o axă înclinată, doar dacă e aproape
# verticală, iar rotirea trece de cea mai mare înclinare (precizat în 3.Cg-11, ADR 0413). M08, M09 și M10 dau mereu o limită
# cel puțin cât cea adevărată, deci sunt echivalente pentru verdict pe axa orizontală, practic și pe cea înclinată, și trebuie
# să scape; M03 și M07 o dau mai mare pe toate scenele probelor și pe 8 000 la întâmplare (o limită mai mică ar cere o
# verticală aplecată în partea opusă coborârii următoare).
# M11 pune limita 0 peste tot (și pe ramura cu rădăcină), deci o prind probele vechi, nu ramura fără rădăcină: aceea are
# lista ei, `3.Cg-11.py` (precizat în 3.Cg-11, după recenzia 50612124294).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('M00', LG, '        const K = Math.cos(INCLINARE_MAX * Math.PI / 180), R = Math.hypot(a, b);', '        const K = Math.cos((INCLINARE_MAX * Math.PI) / 180), R = Math.hypot(a, b);', 'limita', 'martorul (paranteze în plus)')
# --- limita veche și pragul
o('M01', LG, 'const ramas = panaLaInclinare(sus, generala ? w : [-uy, ux, 0]),', 'const ramas = INCLINARE_MAX * Math.PI / 180 - Math.acos(Math.min(1, sus[2])),', 'limita', 'limita veche: cât mai e până la 15° din înclinarea de acum (ca până la 3.Cg-10)')
o('M02', LG, '        const K = Math.cos(INCLINARE_MAX * Math.PI / 180), R = Math.hypot(a, b);', '        const K = Math.cos(12 * Math.PI / 180), R = Math.hypot(a, b);', 'limita', 'pragul, 12° în loc de INCLINARE_MAX')
# --- axa pasului
o('M03', LG, 'const ramas = panaLaInclinare(sus, generala ? w : [-uy, ux, 0]),', 'const ramas = panaLaInclinare(sus, generala ? w : [uy, -ux, 0]),', 'limita', 'pe axa orizontală, rotirea socotită în sens invers (practic echivalentă: o limită mai mare)')
o('M04', LG, 'const ramas = panaLaInclinare(sus, generala ? w : [-uy, ux, 0]),', 'const ramas = panaLaInclinare(sus, [-uy, ux, 0]),', 'limita', 'axa oarecare socotită ca una orizontală')
# --- formula
o('M05', LG, 'c = ax[2] * wr, a = r[2] - ax[2] * wr,', 'c = 0, a = r[2] - ax[2] * wr,', 'limita', 'fără termenul constant (pe axa oarecare)')
o('M06', LG, 'c = ax[2] * wr, a = r[2] - ax[2] * wr,', 'c = ax[2] * wr, a = r[2],', 'limita', 'termenul în cos φ, fără proiecția pe axă')
o('M07', LG, 'b = ax[0] * r[1] - ax[1] * r[0];', 'b = ax[1] * r[0] - ax[0] * r[1];', 'limita', 'termenul în sin φ, cu semnul schimbat (practic echivalentă: o limită mai mare)')
o('M08', LG, '          const del = Math.atan2(b, a), A = Math.acos((K - c) / R);', '          const del = Math.atan2(b, a), A = Math.acos((c - K) / R);', 'limita', 'rădăcina, socotită greșit (echivalentă: o limită cel puțin cât cea adevărată)')
o('M09', LG, '          for (const phi of [del + A, del - A]) {\n            const f = ((phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);\n            if (f > 1e-12) primul = Math.min(primul, f);', '          for (const phi of [del + A]) {\n            const f = ((phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);\n            if (f > 1e-12) primul = Math.min(primul, f);', 'limita', 'doar una dintre cele două rădăcini (echivalentă: o limită cel puțin cât cea adevărată)')
o('M10', LG, '            if (f > 1e-12) primul = Math.min(primul, f);\n          }\n        }\n        return primul;', '            if (f > 1e-12) primul = f;\n          }\n        }\n        return primul;', 'limita', 'ultima rădăcină, nu cea mai mică (echivalentă: o limită cel puțin cât cea adevărată)')
# --- plafonul
o('M11', LG, '        let primul = Math.PI / 2;\n        if (R > 1e-12 && Math.abs(K - c) <= R) {\n          const del = Math.atan2(b, a), A = Math.acos((K - c) / R);', '        let primul = 0;\n        if (R > 1e-12 && Math.abs(K - c) <= R) {\n          const del = Math.atan2(b, a), A = Math.acos((K - c) / R);', 'limita', 'limita 0 peste tot (prinsă de probele vechi; ramura fără rădăcină, singură: 3.Cg-11.py)')

SETURI = {
    'limita': ['test/unit/trenulet.verificare.limita.test.ts', 'test/unit/trenulet.verificare.aplecare2.test.ts',
               'test/unit/trenulet.verificare.ridicate.test.ts', 'test/unit/trenulet.verificare.aplecare.test.ts',
               'test/unit/trenulet.verificare.vecine.test.ts', 'test/unit/trenulet.verificare.cade.test.ts',
               'test/unit/trenulet.verificare.greutate.test.ts', 'test/unit/trenulet.verificare.rastoarna.test.ts'],
}
# Fără probă din browser: atelierul nu se schimbă, iar verdictul vine din același `verificaModel`, probat direct.
E2E = []
E2E_BUILD = False
