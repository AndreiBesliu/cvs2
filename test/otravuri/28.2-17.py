# Lista de otrăvuri a feliei 28.2↑-17 (recenzia lui 28.2↑-16, ADR 0254 §2, punctul 4), aleasă de autor: un meniu deschis se
# închide doar la evenimente explicite: apăsarea în afară, focusul venit pe un element din afară, fereastra care pierde
# focusul, Escape (la captură, oricare ar fi focusul în pagină), un rând ales; calea Pen sare cât un meniu e deschis.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


BM = 'src/app/BaraMeniuri.tsx'
ED = 'src/app/Editare.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.meniuri.spec.ts', 'test/e2e/pen.spec.ts']

o('J01', BM, "      if (e.target instanceof Element && !inauntru(e.target)) inchideAcum();",
  "      inchideAcum();", 'e2e',
  'orice `focusin` închide meniul: clicul ca în Safari nu mai rulează rândul')
o('J02', BM, "    document.addEventListener('focusin', vine, true);\n", "", 'e2e',
  'focusul venit pe un element din afară (paleta, un câmp) nu închide meniul')
o('J03', BM, "    window.addEventListener('blur', inchideAcum);\n", "", 'e2e',
  'fereastra browserului care pierde focusul nu închide meniul')
o('J08', BM, "    if (!cuTastatura) titluri()[k]?.focus();\n", "", 'e2e',
  'deschis cu mausul, meniul lasă focusul unde era (titlul nefocusat la trecerea pe alt titlu)')
# J04–J07 retrase în 28.2↑-18: Escape-ul la captură al barei și garda Pen după `[data-meniu-deschis]` au ieșit (ascultătorul
# din pornire, `tasteMeniu.ts`, cu otrăvurile lui în 28.2-18.py).
