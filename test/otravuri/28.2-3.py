# Lista de otrăvuri a feliei 28.2↑-3 (bara de meniuri a Clasicului, ADR 0254 §2), aleasă de autor: rândurile din registru,
# rândurile oprite cu motivul lor, tastatura (Alt + litera, F10, săgețile, submeniul, Escape), închiderea la clic în afară,
# fereastra Mașina sub bară și locul făcut în pornire (calculul traseului dus la cerere).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


B = 'src/app/BaraMeniuri.tsx'
M = 'src/app/meniuriClasic.ts'
CSS = 'src/app/baraMeniuri.css'
CL = 'src/ui/clasic.css'
CALC = 'src/ui/actiuniExportCalcul.ts'
SETURI = {'unit': ['test/unit/meniuriClasic.test.ts']}
E2E = ['test/e2e/clasic.meniuri.spec.ts', 'test/e2e/clasic.schelet.spec.ts', 'test/e2e/traseu.spec.ts']

o('R01', B, "motiv: e.stare.ok ? null : t(e.stare.motiv) };", "motiv: null };", 'e2e',
  'un rând refuzat de registru apare activ, fără motiv')
o('R02', B, "    const l = LIPSA[id];\n    return l ?", "    const l = undefined as typeof LIPSA[string] | undefined;\n    return l ?", 'e2e',
  'rândurile Mașinii lipsesc din meniu cât fereastra n-a fost deschisă')
o('R03', B, "onClick={() => { if (r.motiv === null) ruleaza(r.id); }}>", "onClick={() => { ruleaza(r.id); }}>", 'e2e',
  'un rând oprit se poate rula din meniu')
o('R04', M, "  'clasic.meniu.vectori': [\n", "  'clasic.meniu.vectori': ['nu.exista',\n", 'unit',
  'un rând nu e în registre (manualul în Vectori, sus)')
o('K01', B, "      if (e.key === 'F10' && !e.altKey && !e.shiftKey) {", "      if (e.key === 'F11' && !e.altKey && !e.shiftKey) {", 'e2e',
  'F10 nu duce focusul pe bară')
# K02 mutată la 28.2↑-19 pe codul nou: cererea „focusul pe primul rând” trece prin `cuPrimulRand`.
o('K02', B, "      cuPrimulRand(k);\n      setDeschis(k);", "      setDeschis(k);", 'e2e',
  'Alt + litera deschide meniul fără focusul pe primul rând')
o('K03', B, "        setSub(el.dataset['sub']);\n        focusPrimul.current = 'sub';", "        setSub(el.dataset['sub']);", 'e2e',
  'dreapta deschide submeniul fără să-i dea focusul')
# K04 mutată la 28.2↑-19 pe codul de după 28.2↑-12 (întoarcerea ocolește bara).
o('K04', B, "    if (tinta instanceof HTMLElement && tinta.isConnected && !bara.current?.contains(tinta)) tinta.focus();\n    else if (document.activeElement",
  "    if (document.activeElement", 'e2e',
  'după un rând ales, focusul nu se mai întoarce unde era')
o('K05', B, "      else inchide(true);\n    }\n    else if (e.key === 'ArrowLeft')", "      else inchide(false);\n    }\n    else if (e.key === 'ArrowLeft')", 'e2e',
  'Escape în meniu nu lasă focusul pe titlu')
# C01 scapă, echivalentă: fără ascultătorul fundalului, clicul pe fundal tot închide meniul, prin ascultătorul de pe
# `document` (ținta nu e în bară sau în meniu); C02 (fundalul fără clicuri) e prinsă.
o('C01', B, "onPointerDown={(e) => { e.preventDefault(); inchide(false); inapoi.current = null; }} />", "/>", 'e2e',
  'un clic pe pânză nu închide meniul')
o('C02', CSS, "  inset: auto 0 0;\n  z-index: 29;", "  inset: auto 0 0;\n  z-index: 29;\n  pointer-events: none;", 'e2e',
  'fundalul meniului nu prinde clicul din afară')
o('W01', CL, "    grid-row: 3 / -2;\n    margin-top: 0;", "    margin-top: 0;", 'e2e',
  'fereastra Mașina acoperă bara de meniuri')
o('H01', CSS, ":root .aplicatie[data-aranjament='clasic'] .loc-clasic:has(> .bara-meniuri) > .titlu-loc {\n  display: none;",
  ":root .aplicatie[data-aranjament='clasic'] .loc-clasic:has(> .bara-meniuri) > .titlu-loc {\n  display: inline-flex;", 'e2e',
  'numele scheletului rămân sub bară, dublate')
# T01 scapă: garda e mutată neschimbată din App.tsx, iar o cerere rămasă în urmă nu se poate prinde fără un worker întârziat
# anume (nicio probă n-o prindea nici înainte); rămâne ca martor scris.
o('T01', CALC, "    if (!c.viu()) return;\n", "", 'e2e',
  'un calcul al traseului rămas în urmă își pune rezultatul peste cel nou')
