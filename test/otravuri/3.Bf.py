# Otrăvurile feliei 3.Bf (cutiile barei, mai strânse; cererea owner-ului din 30.11.2026, aleasă pe 12.12; ADR 0053,
# completarea din 12.12), alese de autor. Totul e așezare în pagină: setul „e2e” (build înaintea fiecărei otrăvi).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/stil.css'
T = 'src/ui/atelier.css'

E2E = ['test/e2e/bara.strans.spec.ts', 'test/e2e/bara.randuri.spec.ts']

o('S01', C, ".extensie button {\n  padding: 0 var(--sp-2);\n}\n", "", 'e2e',
  'butoanele extensiei rămân de 42 px peste 95rem')
o('S02', C, ":root:not([data-densitate='mare']) .extensie {\n    max-width: min(100% - var(--r-3), 40rem);",
  ":root:not([data-densitate='mare']) .extensie {\n    max-width: none;", 'e2e',
  'insula extensiei rămâne cât fereastra: al doilea rând, câteva butoane și restul gol')
o('S03', C, ":root[data-densitate='mare'] .extensie {\n    max-width: min(100% - var(--r-3), 54rem);",
  ":root[data-densitate='mare'] .extensie {\n    max-width: none;", 'e2e',
  'cu densitatea mare, insula rămâne cât fereastra')
# 3.Bs (23.12): mutată pe codul de azi (75d771af9: „peste telefon” e negația interogării telefonului, `(not (max-width: 40rem))`).
o('S04', C, "@media (not (max-width: 40rem)) and (max-width: 73rem) {", "@media (not (max-width: 40rem)) and (max-width: 60rem) {",
  'e2e', 'pragul de sus coborât: la 1100 px insula nu se mai strânge')
o('S05', T, "  max-width: min(100%, 40rem);\n}", "  max-width: 100%;\n}", 'e2e',
  'în Atelier, insula extensiei rămâne cât toată coloana')
