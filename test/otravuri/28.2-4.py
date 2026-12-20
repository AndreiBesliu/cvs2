# Lista de otrăvuri a feliei 28.2↑-4 (ADR 0254 §2, întrebarea 5, a), aleasă de autor: bara de stare a Clasicului, zoomul ca
# listă, Clasicul oferit în Aspectul și locul făcut în pornire (comanda înălțimilor de imprimare, adusă cu fereastra).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


APP = 'src/app/App.tsx'
AR = 'src/ui/aranjament.ts'
AC = 'src/ui/aranjamentClasic.ts'
INC = 'src/ui/incarcaAranjament.ts'
BM = 'src/app/BaraMeniuri.tsx'
CSS = 'src/app/baraMeniuri.css'
PI = 'src/app/PanouImprimanta.tsx'
SETURI = {'unit': ['test/unit/aranjamentClasic.test.ts']}
E2E = ['test/e2e/clasic.stare.spec.ts', 'test/e2e/aranjament.spec.ts', 'test/e2e/imprimanta.spec.ts']

# A01 retrasă la 28.2↑-21: Clasicul nu se mai oferă în Aspectul; otrava inversă e T04 din 28.2-21.
# o('A01', INC, "export const ARANJAMENTE_OFERITE: readonly IdAranjament[] = ARANJAMENTE_DISPONIBILE;",
#   "export const ARANJAMENTE_OFERITE: readonly IdAranjament[] = ARANJAMENTE_DISPONIBILE.filter((i) => i !== 'clasic');", 'e2e',
#   'Aspectul nu oferă Clasicul')

o('S01', APP, "        {l === 'stare' && aranjament.stare ? grupuri('jos', aranjament.stare) : null}\n", "", 'e2e',
  'bara de stare rămâne goală: nici comutatoarele, nici cursorul')
o('S02', AC, "    { id: 'ajutoare', intrari: [{ control: 'ajutoare' }] },\n", "", 'e2e',
  'Lipire și Grilă rămân lângă uneltele de desen, nu în bara de stare')
o('S03', AC, "      { id: 'jurnal', intrari: [{ cip: 'jurnal' }] },\n", "", 'e2e',
  'jurnalul se pierde din Clasic')
o('Z01', BM, "        else if (v !== 'acum') p.zoomLa(Number(v) / exact);", "        else if (v !== 'acum') p.zoomLa(Number(v) / 100);", 'e2e',
  'treapta aleasă e luată drept factor, nu drept zoomul de după')
o('Z02', BM, "        if (v === 'foaia') p.executa('vedere.potriveste');", "        if (v === 'foaia') return;", 'e2e',
  '„Toată foaia” nu potrivește foaia')
o('Z03', CSS, ":root .aplicatie[data-aranjament='clasic'] > [data-loc='stare']:has(> .zoom-lista) .cip-zoom {\n  display: none;\n}",
  ":root .aplicatie[data-aranjament='clasic'] > [data-loc='stare']:has(> .zoom-lista) .cip-zoom {\n  display: inline-flex;\n}", 'e2e',
  'zoomul apare de două ori, ca cip și ca listă')
o('C01', CSS, ":root .aplicatie[data-aranjament='clasic'] > [data-loc='stare'] :is(button, input, select) {\n  min-height: 0;\n  height: 1.375rem;",
  ":root .aplicatie[data-aranjament='clasic'] > [data-loc='stare'] :is(button, input, select) {\n  min-height: 0;\n  height: 2.5rem;", 'e2e',
  'comutatoarele ies din bara de stare (mai înalte decât ea)')
o('V01', AR, "  for (const g of a.stare ?? []) for (const x of g.intrari) {\n    if ('actiune' in x && josActiuni.has(x.actiune)) probleme.push",
  "  for (const g of a.stare ?? []) for (const x of g.intrari) {\n    if (false && 'actiune' in x && josActiuni.has(x.actiune)) probleme.push", 'unit',
  'o acțiune pusă și jos, și în bara de stare trece de verificare')
o('V02', AR, "...ZONE.map((z) => [z, a.zone[z]] as const), ['stare', a.stare ?? []]]", "...ZONE.map((z) => [z, a.zone[z]] as const)]", 'unit',
  'bara de stare nu e judecată: o acțiune necunoscută trece')
o('I01', PI, "scrieInaltimi={scrieInaltimi ? (m) => { scrieInaltimi((d) => comandaInaltimi(d, m)); } : null}",
  "scrieInaltimi={scrieInaltimi ? () => { scrieInaltimi(() => null); } : null}", 'e2e',
  'înălțimea de imprimare nu se mai scrie în proiect')
