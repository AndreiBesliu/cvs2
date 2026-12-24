# Lista de otrăvuri a feliei 28.1↑v-3: reparațiile recenziei lui 28.1↑v (focusul întors doar din tastatură, câmpul ghidajului
# fără schimbare, meniul foii, Escape în fonturi și în «Din CSV…», Spațiul în modul imaginii, probele care lipseau).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
R = 'src/canvas/Rigle.tsx'
M = 'src/ui/MeniuFoaie.tsx'
SETURI = {'densitate': ['test/unit/densitate.test.ts']}
E2E = ['test/e2e/tastatura.focus.spec.ts', 'test/e2e/editare.spec.ts', 'test/e2e/fonturi.spec.ts',
       'test/e2e/placute-csv.spec.ts', 'test/e2e/imagini-foaie.spec.ts', 'test/e2e/relief.spec.ts',
       'test/e2e/relief.contur.spec.ts', 'test/e2e/incrucisari-desen.spec.ts']

o('R01', F, "  document.addEventListener('keydown', (e) => {", "  document.addEventListener('focusin', (e) => {", 'e2e',
  'orice focus ține elementul (și clicul), ca în 28.1↑v: după Exportă cu mausul, R nu mai merge')
o('R02', F, "    if (e.target instanceof Element && e.target.closest(DESCHIS) !== null) return;\n    ultim = null;",
  "    if (e.target instanceof Element && e.target.closest(DESCHIS) !== null) return;", 'e2e',
  'clicul nu uită elementul ținut din tastatură: fereastra deschisă cu mausul îi întoarce focusul')
o('R03', F, "      if (tinut && a instanceof HTMLElement", "      if (false && a instanceof HTMLElement", 'e2e',
  'focusul rămas pe „Importă” după alegerea fișierului nu se ia: Spațiul cere iar fișierul')
o('R04', F, "    const tinut = !mutat && a === laDeschidere;", "    const tinut = a === laDeschidere || true;", 'e2e',
  'focusul întors singur de o fereastră (Setări, paleta) e luat')
o('R05', F, "const DESCHIS = '[aria-modal=\"true\"], dialog, [role=\"menu\"]';",
  "const DESCHIS = '[aria-modal=\"true\"], dialog, [role=\"menu\"], [role=\"menubar\"]';", 'e2e',
  'în Clasic, focusul rămâne pe titlul meniului după un rând ales cu mausul')
o('R06', R, "          if (editat.text === editat.inceput) return;\n", "", 'e2e',
  'câmpul ghidajului părăsit fără schimbare mută ghidajul (rotunjit)')
o('R07', R, "      if (!(e.target instanceof Element && e.target.closest('.ghidaj-camp'))) aplicaCamp.current?.();", "", 'e2e',
  'un clic pe pânză nu aplică câmpul ghidajului')
o('R08', M, "    const buton = d instanceof HTMLElement && d !== document.body && !radacina.current?.contains(d) ? d\n      : focus",
  "    const buton = false ? d\n      : focus", 'e2e',
  'Escape întoarce focusul pe ⋯, nu pe ce a deschis meniul (numele foii, fila Clasicului)')
o('R09', M, "      : renuntat ? r.querySelector<HTMLElement>('[data-meniu-foaie-articol=\"foaie.sterge\"]')",
  "      : false ? r.querySelector<HTMLElement>('[data-meniu-foaie-articol=\"foaie.sterge\"]')", 'e2e',
  '„Renunță” din meniul listei duce focusul pe primul rând')
o('R10', M, "      if (renunta.current) rand.current", "      if (true) rand.current", 'e2e',
  'trecerea la întrebarea altei foi îi fură focusul de pe „Renunță”')
o('R11', 'src/app/DialogFonturi.tsx', "  useEscapeFereastra(onInchide);",
  "  useEffect(() => { const f = (e: KeyboardEvent): void => { if (e.key === 'Escape') { e.stopPropagation(); onInchide(); } }; document.addEventListener('keydown', f, true); return () => { document.removeEventListener('keydown', f, true); }; }, [onInchide]);", 'e2e',
  'Escape cu manualul deschis peste fereastra fonturilor le închide pe amândouă')
o('R12', 'src/app/DialogCsv.tsx', "  useEscapeFereastra(stare?.fel === 'lucru' ? () => undefined : onInchide);",
  "  useEffect(() => { const f = (e: KeyboardEvent): void => { if (e.key === 'Escape') { e.stopPropagation(); onInchide(); } }; document.addEventListener('keydown', f, true); return () => { document.removeEventListener('keydown', f, true); }; }, [onInchide]);", 'e2e',
  'Escape cu manualul deschis peste «Din CSV…» le închide pe amândouă')
o('R13', 'src/app/ModImagine.tsx', "    window.addEventListener('blur', uita);\n    document.addEventListener('visibilitychange', uita);\n", "", 'e2e',
  'modul imaginii nu uită Spațiul la Alt+Tab')
o('R14', 'src/app/FereastraRelief.tsx', "  useEscapeFereastra(onInchide);", "  useEscapeFereastra(onInchide, false);", 'e2e',
  'Escape nu închide fereastra reliefului')
o('R15', 'src/ui/densitate.ts', "    mq.removeEventListener('change', laSchimbare);\n", "", 'densitate',
  'interogarea veche a densității nu-și scoate ascultătorul')
o('R16', 'src/ui/densitate.ts', "    window.dispatchEvent(new Event('resize'));", "", 'densitate',
  'schimbarea densității nu trimite resize')
o('R17', 'src/app/ModIncrucisari.tsx', "document.addEventListener('visibilitychange', uita);", "", 'e2e',
  'modul încrucișărilor nu uită Spațiul când fila trece în fundal')
o('R18', 'src/app/ModBagheta.tsx', "window.addEventListener('blur', uita);", "", 'e2e',
  'modul baghetei nu uită Spațiul la Alt+Tab')
