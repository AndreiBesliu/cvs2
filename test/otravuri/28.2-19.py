# Lista de otrăvuri a feliei 28.2↑-19 (recenzia lui 28.2↑-18, ADR 0254 §2): după o scurtătură cu Ctrl, focusul nu rămâne în
# bară când locul de întoarcere e `body`; pe un meniu deja deschis, cererea „focusul pe primul rând” se aplică pe loc.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


BM = 'src/app/BaraMeniuri.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.meniuri.spec.ts']

o('N01', BM, "      if (ramas instanceof HTMLElement && inauntru(ramas)) ramas.blur();\n", "", 'e2e',
  'întoarcerea pe `body` nu face nimic: focusul rămâne pe titlu (clic ca în Safari), Ctrl+Z nu ajunge la calea Pen')
o('N02', BM, "      focusabile(meniu.current)[0]?.focus();\n    }\n    else focusPrimul.current = 'meniu';",
  "    }\n    else focusPrimul.current = 'meniu';", 'e2e',
  'pe un meniu deja deschis, jos cu focusul pe pagină nu mută focusul pe primul rând')
o('N03', BM, "      focusPrimul.current = null;\n      focusabile(meniu.current)[0]?.focus();",
  "      focusPrimul.current = 'meniu';\n      focusabile(meniu.current)[0]?.focus();", 'e2e',
  'cererea rămâne agățată: mausul pe alt titlu duce focusul pe primul rând al meniului lui')
# N04 (garda submeniului deschis) nu e scrisă: cu un submeniu deschis, `setSub(null)` schimbă starea, efectul rulează oricum
# și pune focusul tot pe primul rând; fără gardă, practic aceeași purtare.
o('N05', BM, "      cuPrimulRand(j);\n      setDeschis(j);", "      focusPrimul.current = 'meniu';\n      setDeschis(j);", 'e2e',
  'Alt + litera pe meniul deja deschis, cu focusul pe pagină, nu duce focusul pe primul rând')
