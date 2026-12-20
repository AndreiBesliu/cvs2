# Lista de otrăvuri a feliei 28.9↑e-3 (mărunțișurile recenziei lui 28.9↑e-2, ADR 0295, 20.12.2026), aleasă de autor: bifa
# „și tăieturile cât foaia”, schimbată din altă parte, face vechi rezultatul ferestrei exportului deschise. Trecerea cotelor la
# aceeași legătură a doua oară, pe emulatoare: `28.9e3-emu.py`. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


EC = 'src/app/ExportConectat.tsx'

o('E01', EC, "    if (masina.prinFoaie !== v.prinFoaie) alta = true;\n", "", 'e2e',
  'rezultatul rămâne după bifa „și tăieturile cât foaia” schimbată în altă filă (fișierul, al bifei vechi)')

SETURI = {}
E2E = ['test/e2e/masinaMea.spec.ts']
