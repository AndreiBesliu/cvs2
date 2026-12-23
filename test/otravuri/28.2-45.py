# Lista de otrăvuri a feliei 28.2↑-45 (recenzia 51209132910): refuzul unui nod tras, spus; rezerva barei selecției, cerută din
# nou la selecția următoare și ținută în zona liberă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


E = 'src/app/Editare.tsx'
P = 'src/canvas/Panza.tsx'
SETURI = {}
E2E = ['test/e2e/noduri.refuz.spec.ts', 'test/e2e/bara.selectie.zona.spec.ts']

o('N01', E, "      const rez = s.aplicaForma(mutaNod(x.baza, x.i, r.la), nod);\n      if (!rez.ok) setMotiv(t(rez.motiv));\n",
  "      s.aplicaForma(mutaNod(x.baza, x.i, r.la), nod);\n", 'e2e', 'nodul tras, refuzat, sare înapoi fără mesaj')
o('R01', P, "      reincearca.current = regulaBara === rezerva;\n", "      reincearca.current = false;\n", 'e2e',
  'rezerva rămâne definitivă: bucata regulii nu se mai cere')
o('R02', P, "  return Math.max(z.y + 8, Math.min(", "  return Math.max(72, Math.min(", 'e2e',
  'pe rezervă, limita de sus fixă: bara urcă sub bara de meniuri a Clasicului')
o('R03', P, "(rotire ? 60 : 12)", "(rotire ? 12 : 12)", 'e2e',
  'pe rezervă, cu Transformarea, bara acoperă locul etichetei gestului de sub formă')

# Felia 28.2↑-46 (recenzia 51223283971): mânerul tras, refuzat; eroarea bucății căzute, o singură dată; rezerva în timpul
# reîncercării.
o('N02', E, "        else setMotiv(t(rez.motiv));\n", "", 'e2e', 'mânerul tras, refuzat, sare înapoi fără mesaj')
o('R04', P, "      if (!eroareRegula) reportError(e); // un import căzut e mereu un TypeError\n",
  "      reportError(e); // un import căzut e mereu un TypeError\n", 'e2e', 'fiecare reîncercare căzută scrie încă o eroare în jurnal')
o('R05', P, "    if (regulaBara && !reincearca.current) return;\n    reincearca.current = false;\n",
  "    if (regulaBara && !reincearca.current) return;\n    reincearca.current = false;\n    setRegulaBara(null);\n", 'e2e',
  'cât se reîncearcă, bara e ascunsă')
