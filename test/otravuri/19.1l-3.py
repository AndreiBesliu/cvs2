# Lista de otrăvuri a feliei 19.1↑l-3 (recenzia lui 19.1↑l-2: eticheta rotunjită doar la planul zero, comentariul degroșării,
# „cel mult la adâncime”; ADR 0327), 15.12.2026, alese de autor. Prinse de `relief.podea.program.test.ts` și, în aplicația
# construită, de `relief.desene.spec.ts`. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
R = 'src/i18n/export.ro.ts'

o('R00', J, "      // 1e-4, ca pasul lateral, deci cât una scrisă de om.", "      // 1e-4, ca pasul lateral, deci cât una  scrisă de om.", 'unit',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('R01', J, "      const ad = laPlanZero ? Math.round(r.adancime * 1e4) / 1e4 : f.operatie.adancime;",
  "      const ad = Math.round(r.adancime * 1e4) / 1e4;", 'unit', 'rotunjită și fără câmp (octeții programelor de până acum se schimbă)')
o('R02', J, "      const ad = laPlanZero ? Math.round(r.adancime * 1e4) / 1e4 : f.operatie.adancime;",
  "      const ad = laPlanZero ? r.adancime : f.operatie.adancime;", 'unit', 'podeaua socotită, nerotunjită')
o('R03', J, "      const laPlanZero = (f.operatie.tip === 'degrosare' ? f.operatie.degrosare : f.operatie.finisare)?.podea === 'plan-zero';",
  "      const laPlanZero = f.operatie.finisare?.podea === 'plan-zero';", 'unit', 'degroșarea la planul zero, citită ca fără câmp')
o('R04', J, "      const ad = laPlanZero ? Math.round(r.adancime * 1e4) / 1e4 : f.operatie.adancime;",
  "      const ad = f.operatie.adancime;", 'unit', 'eticheta scrie adâncimea, nu podeaua socotită')
o('R05', R, "'export.finisare.plan-zero': 'până la planul zero, cel mult la {mm} mm',", "'export.finisare.plan-zero': 'până la planul zero',", 'e2e',
  'rândul nu spune adâncimea care oprește podeaua')
o('R06', R, "'export.desen.relief.treceri.plan-zero': 'până la planul zero, cel mult la adâncime',",
  "'export.desen.relief.treceri.plan-zero': 'până la planul zero',", 'e2e', 'desenul nu spune că podeaua se oprește la adâncime')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/relief.podea.program.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.desene.spec.ts']
