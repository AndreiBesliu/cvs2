# Lista de otrăvuri a feliei 28.2↑-21 (recenzia lui 28.2↑-4, ADR 0254 §2, ADR 0250 §7): pe telefon, Clasicul e Insulele;
# Aspectul nu-l oferă încă; lista zoomului lasă de ales treapta de lângă zoomul de acum.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PT = 'src/app/pornireTelefon.ts'
INC = 'src/ui/incarcaAranjament.ts'
BM = 'src/app/BaraMeniuri.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.schelet.spec.ts', 'test/e2e/clasic.stare.spec.ts', 'test/e2e/aranjament.spec.ts']

o('T01', 'src/app/App.tsx', "  const aranjament = (telefon ? aranjamentAles.telefon : undefined) ?? aranjamentAles;",
  "  const aranjament = aranjamentAles;", 'e2e',
  'pe telefon, Clasicul rămâne cu locurile lui ascunse: Lipire și Grilă nu se văd (ca pe -4)')
# T02, întâi cu un loc gol (`locuri: { stare: [] }`), a scăpat: fără grupurile barei de stare nu se pune `#loc-ajutoare`,
# deci Lipire rămâne la vedere; practic echivalentă. Otrava care contează: varianta de telefon păstrează bara de stare.
o('T02', 'src/ui/aranjamentClasic.ts', "  telefon: { ...ARANJAMENT_MODERN, id: 'clasic' },",
  "  telefon: { ...ARANJAMENT_MODERN, id: 'clasic', locuri: { stare: [] }, stare: [{ id: 'ajutoare', intrari: [{ control: 'ajutoare' }] }] },", 'e2e',
  'pe telefon, varianta păstrează bara de stare (ascunsă): Lipire și Grilă se mută acolo și nu se văd')
o('T03', PT, "  m.addEventListener('change', f);\n", "", 'e2e',
  'lățirea ferestrei peste telefon nu e urmată: bara de stare a Clasicului nu vine înapoi')
o('T04', INC, "export const ARANJAMENTE_OFERITE: readonly IdAranjament[] = ARANJAMENTE_DISPONIBILE.filter((i) => i !== 'clasic');",
  "export const ARANJAMENTE_OFERITE: readonly IdAranjament[] = ARANJAMENTE_DISPONIBILE;", 'e2e',
  'Aspectul oferă Clasicul înaintea răspunsului owner-ului')
o('T05', BM, "value={treapta === undefined ? 'acum' : String(treapta)}", "value={treapta === undefined ? String(intreg) : String(treapta)}", 'e2e',
  'la 99,6 %, lista arată „100 %” ales, deci treapta nu se poate alege')
o('T06', BM, "  const peTreapta = (TREPTE_ZOOM as readonly number[]).includes(intreg);\n", "  const peTreapta = false;\n", 'e2e',
  'zoomul de acum fără zecimală lângă o treaptă: două rânduri „100 %”')
