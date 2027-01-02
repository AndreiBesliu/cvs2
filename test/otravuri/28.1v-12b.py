# Lista de otrăvuri a feliei 28.1↑v-12, partea Escape-ului: ascultătorul comun (`useEscapeFereastra`) se pune în același
# commit cu fereastra (`useLayoutEffect`), deci o fereastră care se vede își ascultă deja tasta. Pus după desen, sub
# încărcare, Escape-ul apăsat chiar după deschidere se pierdea (proba din `tastatura.ferestre`, căzută sub încărcare). Și gestul
# ținut cu fiecare fereastră (`focusInapoi`): manualul deschis cu F1 din „Frezele mele” deschise cu mausul nu schimbă gestul lor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ESC = 'src/ui/escapeFereastra.ts'
F = 'src/ui/focusInapoi.ts'
E2E = ['test/e2e/escape.spec.ts', 'test/e2e/freze.spec.ts']

# H14, mutată în 3.Bu-16: importul are și `createElement`, `useSyncExternalStore` (Oprește din ferestrele porții).
o('H14', ESC, "import { createElement, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';",
  "import { createElement, useEffect as useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';", 'e2e',
  'ascultătorul pus după desen: Escape-ul apăsat chiar în clipa deschiderii se pierde, fereastra rămâne')
o('H15', F, "    if (ultima !== undefined && gestul.has(ultima)) dinTastatura = gestul.get(ultima) === true;\n", "", 'e2e',
  'fără gestul ținut cu fereastra: manualul deschis cu F1 din „Frezele mele” (deschise cu mausul) dă focusul pe Cont la închidere')
o('H16', F, "      gestul.set(n, dinTastatura);\n", "", 'e2e',
  'gestul nu se ține la deschidere: la închiderea ultimei ferestre rămâne gestul celei deschise ultima')
