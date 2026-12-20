# Lista de otrăvuri a feliei 28.2↑-18 (recenzia lui 28.2↑-17, ADR 0254 §2, punctul 4; propunerea sesiunii principale, aleasă
# de owner): cât un meniu e deschis, orice tastă merge întâi la bară, prin ascultătorul pus la pornire, înaintea uneltelor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


TM = 'src/ui/tasteMeniu.ts'
BM = 'src/app/BaraMeniuri.tsx'
ED = 'src/app/Editare.tsx'
MA = 'src/app/main.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.meniuri.spec.ts', 'test/e2e/pen.spec.ts']

o('K01', MA, "  pazesteTasteleMeniului();\n", "", 'e2e',
  'ascultătorul nu e pus la pornire: tastele cu meniul deschis ajung la unelte (săgețile mută selecția, Escape anulează arcul)')
o('K02', TM, "    m(e);\n  }, true);", "    m(e);\n  });", 'e2e',
  'ascultătorul pus la bubble, nu la captură: uneltele, la captură, iau tastele înaintea lui')
o('K03', BM, "    e.stopImmediatePropagation();\n    if (e.key === 'F10'", "    if (e.key === 'F10'", 'e2e',
  'tasta trece prin bară, dar merge mai departe la unelte')
# K04 retrasă: focusul pe titlu de pe pagină nu schimba nimic din ce se vede (peBara primește indicele); linia a ieșit.
o('K05', BM, "    seteazaManerMeniu((e) => { tastaDeschis.current(e); });\n", "", 'e2e',
  'bara nu-și pune mânerul cât e un meniu deschis')
o('K06', BM, "      if (tinta instanceof HTMLElement && tinta.isConnected && !inauntru(tinta)) tinta.focus();\n      else if (f instanceof HTMLElement && inauntru(f)) f.blur();\n      return;",
  "      return;", 'e2e',
  'o scurtătură cu Ctrl închide meniul, dar focusul rămâne în bară: Ctrl+Z nu mai ajunge la calea Pen')
o('K07', ED, "      if (f instanceof Element && f.closest('[role=\"menu\"], [role=\"menubar\"]') !== null) return;\n", "", 'e2e',
  'calea Pen ia tastele cu focusul în bară (Enter dintr-un meniu deschis din tastatură îi termină calea)')
o('K08', BM, "    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;\n", "", 'e2e',
  'tastele ținute (Shift, Ctrl, Alt) sunt înghițite de meniu: Alt nu mai deschide nimic, Ctrl nu mai ajunge la scurtătură')
o('K09', BM, "        if (tinta instanceof HTMLElement && tinta.isConnected && !bara.current?.contains(tinta)) tinta.focus();\n        else titluri()[k]?.blur();",
  "        if (tinta instanceof HTMLElement && tinta.isConnected) tinta.focus();\n        else titluri()[k]?.blur();", 'e2e',
  'al doilea Escape pe titlu, după un meniu deschis cu mausul, lasă focusul pe titlu')
