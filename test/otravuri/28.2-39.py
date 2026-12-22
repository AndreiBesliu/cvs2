# Lista de otrăvuri a feliei 28.2↑-39: „Arată traseul” lângă „Verifică vectorii” și „3D”, în extensia barei, în Insule
# (cererea owner-ului din 22.12); pe telefon, în Atelier și în Clasic, unde era.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/app/App.tsx'
E = 'src/app/Editare.tsx'
SETURI = {}
E2E = ['test/e2e/insule.traseu.spec.ts']

o('P01', 'src/ui/aranjament.ts', "  extensie: [{ actiune: 'vedere.traseu' }],", '', 'e2e', 'Insulele nu mai pun traseul în extensie')
o('P02', A, ": zona === 'jos' ? g.intrari.filter((x) => !('actiune' in x && inExtensie.some((u) => u.actiune === x.actiune))) : g.intrari;",
  ': g.intrari;', 'e2e', 'traseul rămâne și jos: două butoane cu aceeași acțiune')
o('P03', A, "const inExtensie = telefon ? [] : aranjament.extensie ?? [];", "const inExtensie = aranjament.extensie ?? [];", 'e2e',
  'pe telefon, traseul pleacă din bara de jos')
o('P04', 'src/ui/aranjamentClasic.ts', "  extensie: [],", '', 'e2e', 'Clasicul își pierde traseul din bara de stare')
o('P05', E, "            {p.extensieCarcasa}\n", '', 'e2e', 'extensia nu pune butonul carcasei')
o('P06', E, "              {grup('verificare', verificareSectiune)}\n              {grup('vedere', vedereSectiune)}",
  "              {grup('verificare', verificareSectiune)}\n              <span className=\"separator\" aria-hidden=\"true\" />\n              {grup('vedere', vedereSectiune)}",
  'e2e', 'Verifică și vederea despărțite de o linie')
o('P07', E, "              3D\n            </button>\n          </span>", "              3D\n            </button>\n            {p.extensieCarcasa}\n          </span>", 'e2e',
  'traseul după 3D, nu între Verifică și 3D (pus de două ori: și înainte, și după)')
