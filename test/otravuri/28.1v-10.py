# Lista de otrăvuri a feliei 28.1↑v-10 (recenzia lui 28.1↑v-9): regula focusului după paletă, schimbată de la rădăcină.
# Alegerea se pune doar pe rândurile paletei care deschid o fereastră (`data-fereastra`); focusul intrat într-un cadru e un
# gest în afara ferestrelor (cu Tab, cadrul se ține); biblioteca, instalarea și ferestrele imprimantei urmează regula.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
PL = 'src/ui/Paleta.tsx'
EX = 'src/extensii/Extensii.tsx'
IM = 'src/app/PanouImprimanta.tsx'
E2E = ['test/e2e/tastatura.ferestre.spec.ts', 'test/e2e/trenulet.desen.spec.ts', 'test/e2e/imprimanta.spec.ts',
       'test/e2e/biblioteca.spec.ts']

o('V01', F, "      if (e.key === 'Enter') asteapta = rand?.matches(RAND_FEREASTRA) === true ? 'tastatura' : null;",
  "      if (e.key === 'Enter') asteapta = 'tastatura';", 'e2e',
  'Enter pe „Grila” (fără fereastră) din paleta deschisă cu mausul, apoi un SVG lăsat pe planșă: focusul ajunge pe buton')
o('V02', F, "      asteapta = in_(e.target, RAND_FEREASTRA) ? 'maus' : null;", "      asteapta = 'maus';", 'e2e',
  'Ctrl+K, un clic pe „Grila”, apoi fereastra din adresă: focusul nu mai revine pe ce era focusat la Ctrl+K')
o('V03', F, "const RAND_FEREASTRA = '[data-fereastra]:not([aria-disabled=\"true\"])';", "const RAND_FEREASTRA = '[data-fereastra]';", 'e2e',
  'Enter pe „Exportă G-code” oprit, apoi o fereastră fără gest: ia alegerea rămasă')
o('V04', F, "  document.addEventListener('cancel', () => { asteapta = null; }, true);\n", "", 'e2e',
  'selectorul de fișiere închis fără fișier lasă alegerea lui „Importă” pentru fereastra de după')
o('V05', F, "  window.addEventListener('blur', () => { inCadru(document.activeElement); });\n", "", 'e2e',
  'un clic în extensie nu mai e un gest: fereastra cerută de ea întoarce focusul pe butonul ales înainte')
o('V06', F, "    if (!(a instanceof HTMLIFrameElement) || document.querySelector(DESCHISA) !== null) return;",
  "    if (document.querySelector(DESCHISA) !== null) return;", 'e2e',
  'W04 din 28.1↑v-9: orice pierdere a focusului ferestrei (și selectorul de fișiere) șterge alegerea lui „Importă”')
o('V07', F, "    dinTastatura = tab;\n    ultim = tab ? a : null;", "    dinTastatura = false;\n    ultim = null;", 'e2e',
  'intrat cu Tab în extensie, fereastra de deasupra nu mai întoarce focusul în cadru')
o('V08', PL, "const deschideFereastra = (id: string): boolean => id.startsWith('export.') || DESCHID_FEREASTRA.has(id);",
  "const deschideFereastra = (id: string): boolean => DESCHID_FEREASTRA.has(id);", 'e2e',
  'rândurile „Exportă…” nu mai sunt marcate: fereastra aleasă cu Enter din paletă nu întoarce focusul')
o('V09', PL, "new Set(['import.svg', ", "new Set([", 'e2e',
  '„Importă” din paletă nu mai e marcat: fereastra importului, aleasă cu Enter, nu întoarce focusul')
o('V10', EX, "              onModal(cerere !== null || intrebare);\n            }}",
  "              onModal(cerere !== null || intrebare);\n              setTimeout(() => { buton.current?.focus(); }, 0);\n            }}", 'e2e',
  'P04 întoarsă: biblioteca deschisă cu mausul își duce singură focusul pe piesa de puzzle')
o('V11', EX, "              onModal(bib !== null || intrebare);\n              reincarca();", "              reincarca();", 'e2e',
  'instalarea din adresă lasă aplicația inertă la închidere: focusul nu se mai poate întoarce pe Extensii')
o('V12', IM, "    deschizator.current = tastatura ? el : null;", "    deschizator.current = el;", 'e2e',
  '„Din desen…” deschis cu mausul întoarce focusul pe buton')
o('V13', IM, "    deschizator.current = tastatura ? el : null;", "    deschizator.current = null;", 'e2e',
  '„Din desen…” deschis din tastatură lasă focusul pe pagină')
o('V14', IM, "alege(e.detail === 0 ? e.currentTarget : null);", "alege(e.currentTarget);", 'e2e',
  '„Trimite un fișier…” deschis cu mausul întoarce focusul pe buton')
o('V15', IM, "    if (b !== null) requestAnimationFrame(() => { if (b.isConnected) b.focus(); });\n", "", 'e2e',
  '„Trimite un fișier…” deschis din tastatură lasă focusul pe pagină la Renunță')
