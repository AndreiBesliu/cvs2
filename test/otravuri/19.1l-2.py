# Lista de otrăvuri a feliei 19.1↑l-2 (recenzia lui 19.1↑l: desenul și rândul „Podeaua” cu podeaua la planul zero, eticheta
# programului rotunjită), 14.12.2026, alese de autor. Cele ale setului „e2e” trebuie prinse de `relief.desene.spec.ts` (desenul
# fără număr de treceri, rândurile din listă), cele ale setului „eticheta” de `relief.podea.program.test.ts` (eticheta pe un
# relief cu podeaua socotită π, comentariul întreg în fișier). Plus un martor, care trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


JOB = 'src/cam/job.ts'
FF = 'src/ui/FisaFinisare.tsx'
ED = 'src/ui/exportDesene.tsx'
# Ancorele P01, P02, P05 și P06 mutate pe codul din 19.1↑l-3 (rotunjirea doar la planul zero; rândul cu adâncimea).
AD = "      const ad = laPlanZero ? Math.round(r.adancime * 1e4) / 1e4 : f.operatie.adancime;"

o('P00', JOB, AD, AD + ' // martor', 'eticheta', 'martorul (trebuie să scape)')
o('P01', JOB, AD, "      const ad = laPlanZero ? r.adancime : f.operatie.adancime;", 'eticheta',
  'podeaua socotită, nerotunjită în etichetă (ca înainte de felie)')
o('P02', JOB, AD, "      const ad = laPlanZero ? Math.round(r.adancime * 1e3) / 1e3 : f.operatie.adancime;", 'eticheta',
  'podeaua rotunjită la 1e-3, nu ca pasul lateral')
o('P03', FF, "          planZero={r.podea === 'plan'} />;", "          planZero={false} />;", 'e2e',
  'desenul nu mai știe de podeaua la planul zero (ca înainte de felie)')
o('P04', ED, "  if (planZero) {", "  if (planZero && adancime < 0) {", 'e2e', 'desenul planului zero nu se mai arată')
o('P05', FF, "  const jos = t(fin.podeaPlanZero ? 'export.finisare.plan-zero'", "  const jos = t(false ? 'export.finisare.plan-zero'", 'e2e',
  'rândul documentului scrie adâncimea și cu podeaua la planul zero (practic echivalentă: fereastra dă fiecărui rând valorile lui, '
  '`paramRelief`, de la deschidere, deci `metaDocument` rămâne doar rezerva unui rând fără ele; scapă)')
o('P06', FF, "  const jos = t(r.podea === 'plan' ? 'export.finisare.plan-zero'", "  const jos = t(r.podea !== undefined ? 'export.finisare.plan-zero'", 'e2e',
  'rândul scris în fereastră spune „până la planul zero” și la adâncime')

SETURI = {
    'eticheta': ['test/unit/relief.podea.program.test.ts'],
}
E2E = ['test/e2e/relief.desene.spec.ts']
