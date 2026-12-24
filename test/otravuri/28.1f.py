# Lista de otrăvuri a feliei 28.1↑f (cele două lucruri rămase deschise la 28.1↑e: Lipire și Grilă peste începutul riglei de
# sus, meniul de clic dreapta închis în zona liberă; ADR 0250), 12.12.2026, alese de autor: ocolirea pe hârtie (cele două
# feluri, alegerea celui cu foaia mai mare, pragul de 100 px, grupul din afara zonei, Insulele neschimbate); în aplicație,
# grupul marcat, Panza care îl citește și se potrivește din nou când vine, meniul pe `body`, deasupra panourilor, în fereastră,
# fără derulare, cu tastele desenului din el.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PO = 'src/canvas/potrivire.ts'
PZ = 'src/canvas/Panza.tsx'
AT = 'src/ui/aranjamentAtelier.ts'
AP = 'src/app/App.tsx'
ED = 'src/app/Editare.tsx'
RC = 'src/canvas/rigle.css'

# Ocolirea, pe hârtie (unitare, `potrivire.ocolite.test.ts`).
o('U01', PO, '    if (s > scara) { scara = s; aleasa = zz; }', '    if (scara < 0) { scara = s; aleasa = zz; }', 'potrivire',
  'se ia primul fel de ocolire, nu cel cu foaia mai mare')
o('U02', PO, "  const sus = o.y + o.h / 2 < z.y + z.h / 2, stanga = o.x + o.w / 2 < z.x + z.w / 2;",
  "  const sus = true, stanga = true;", 'potrivire', 'un grup de jos sau din dreapta se ocolește ca unul de sus, din stânga')
o('U03', PO, 'const ZONA_MINIMA = 100;', 'const ZONA_MINIMA = 0;', 'potrivire', 'o zonă rămasă prea mică (sub 100 px) e luată totuși')
o('U04', PO, '  if (!(o.x < z.x + z.w && z.x < o.x + o.w && o.y < z.y + z.h && z.y < o.y + o.h)) return [z];\n', '', 'potrivire',
  'un grup din afara zonei micșorează totuși foaia')
o('U05', PO, '  const vertical = sus ? { x: z.x, y: o.y + o.h, w: z.w, h: z.y + z.h - (o.y + o.h) }',
  '  const vertical = sus ? { x: z.x, y: o.y, w: z.w, h: z.y + z.h - o.y }', 'potrivire', 'pe sub grup, foaia începe la marginea lui de sus (riglele sub el)')
o('U06', PO, '    tx: aleasa.x + (aleasa.w - foaie.latime * scara) / 2 - x * scara,', '    tx: z.x + (z.w - foaie.latime * scara) / 2 - x * scara,',
  'potrivire', 'scara e a zonei ocolite, dar foaia se centrează în zona întreagă (riglele intră sub grup)')
# În aplicație (e2e, `atelier.potrivire.spec.ts`, `atelier.zoom.spec.ts`, `import.spec.ts`).
o('E01', AT, "      { id: 'ajutoare', intrari: [{ control: 'ajutoare' }], ocolit: true },", "      { id: 'ajutoare', intrari: [{ control: 'ajutoare' }] },", 'e2e',
  'Lipire și Grilă nu sunt marcate de ocolit: rigla de sus iar sub ele')
o('E02', AP, " data-ocolit-potrivirea={g.ocolit ? '' : undefined}", '', 'e2e', 'marcajul aranjamentului nu ajunge în pagină')
o('E03', PZ, '    const v = vedereaPotrivita(marime.latime, marime.inaltime, cutie, zonaLibera(), g);',
  '    const v = vedereaPotrivita(marime.latime, marime.inaltime, cutie, zonaLibera());', 'e2e', 'Panza nu dă grupurile potrivirii')
o('E04', PZ, '    for (const g of grupuri) o.observe(g);\n', '', 'e2e',
  'grupul venit după prima vedere (modulul editării) nu repotrivește foaia: prima vedere rămâne sub Lipire și Grilă')
# 3.Bs (23.12): mutată pe codul de azi (bac8fa645: meniul nu mai primește `motiv`, refuzul stă în zona „mesaj”)
o('E05', ED, '      {meniu ? createPortal(<MeniuContext refMeniu={refMeniu} la={{ x: meniu.ex, y: meniu.ey }} articole={articoleMeniu()} />, document.body) : null}',
  '      {meniu ? <MeniuContext refMeniu={refMeniu} la={{ x: meniu.ex, y: meniu.ey }} articole={articoleMeniu()} /> : null}', 'e2e',
  'meniul rămâne în stratul pânzei: panourile îl acoperă')
o('E06', RC, '  max-height: calc(100dvh - 8px);', '  max-height: min(70vh, 32rem);', 'e2e', 'meniul cere iar derulare la 1280 × 720')
o('E07', ED, '      y: Math.max(4, Math.min(la.y, window.innerHeight - el.offsetHeight - 4)),', '      y: la.y,', 'e2e',
  'meniul deschis jos iese din fereastră')
o('E08', ED, "tinta.closest('.panza-cutie, .bara-editare, .extensie, .meniu-context')", "tinta.closest('.panza-cutie, .bara-editare, .extensie')", 'e2e',
  'o tastă apăsată în meniu (V) îl închide, dar nu-și mai face treaba')
# E09 de dinainte (meniul deschis în pixelii pânzei, nu ai ferestrei) era echivalentă: pânza stă în colțul ferestrei (0, 0),
# deci cele două coincid azi. Aici, locul meniului printre straturi (`z-index: 0` ar fi tot echivalentă: `.aplicatie` n-are
# `z-index`, iar meniul vine după ea pe `body`).
o('E09', RC, '.meniu-context {\n  position: fixed;\n', '.meniu-context {\n  position: fixed;\n  z-index: -1;\n', 'e2e',
  'meniul, pe `body`, dar sub aplicație (bare, panouri, pânză)')

SETURI = {
    'potrivire': ['test/unit/potrivire.ocolite.test.ts'],
}
E2E = ['test/e2e/atelier.potrivire.spec.ts', 'test/e2e/atelier.zoom.spec.ts', 'test/e2e/import.spec.ts']
# Reparația din CI (a719795): observatorul pastilelor, refăcut la fiecare document și la fiecare mărime a pânzei, raportează
# la prima observare; fără comparația mărimilor, foaia se potrivea din nou (o fereastră nouă, o formă adăugată).
o('E10', PZ, '      if (marimiOcolite(ocolite()) === ocoliteFolosite.current) return;\n', '', 'e2e',
  'orice raport al observatorului (și cel de la prima observare) potrivește foaia din nou')

