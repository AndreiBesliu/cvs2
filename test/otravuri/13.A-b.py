# Lista de otrăvuri a feliei 13.A↑b (fereastra Mașina adusă în fundal după pornire, ADR 0132 §9), 03.11.2026, alese de autor:
# preîncărcarea, mesajul de încărcare și cel de eșec. Toate trei sunt de interfață, deci prin e2e (build-ul și Playwright prin
# `node`, pe portul din `.tmp/pw.config.ts`), din worktree-ul feliei (în afara Drive-ului), după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


APP = 'src/app/App.tsx'

o('P01', APP, '      void incarcaMasina().catch(() => undefined);\n', '', 'e2e', 'Mașina nu mai e adusă în fundal: primul clic o cere')
o('P02', APP, "<Suspense fallback={<p className=\"fereastra-mesaj\" role=\"status\" data-testid=\"masina-incarca\">{t('fereastra.masina.incarca')}</p>}>",
  '<Suspense fallback={null}>', 'e2e', 'fereastra stă goală cât vine bucata')
o('P03', APP, "const incarcaMasina = () => import('./PanouMasina.tsx').then(cuMesaje).then((m) => { masinaGata = m.PanouMasina; return m; });\nconst PanouMasina = lazy(() => incarcaMasina().then((m) => ({ default: m.PanouMasina }), () => ({ default: MasinaNeincarcata })));", "const incarcaMasina = () => import('./PanouMasina.tsx').then(cuMesaje).then((m) => { masinaGata = m.PanouMasina; return m; });\nconst PanouMasina = lazy(() => incarcaMasina().then((m) => ({ default: m.PanouMasina }), () => ({ default: () => null })));", 'e2e',
  'bucata care nu vine lasă fereastra goală, fără motiv și fără Reîncarcă')
o('P04', APP, '.then((m) => { masinaGata = m.PanouMasina; return m; });', '.then((m) => m);', 'e2e',
  'bucata adusă trece tot prin Suspense: mesajul de încărcare clipește ~300 ms la primul clic')

SETURI = {}
E2E = ['test/e2e/fereastra.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): P03.
