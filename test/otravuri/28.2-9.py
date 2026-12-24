# Lista de otrăvuri a feliei 28.2↑-9 (reparațiile recenziei lui 28.2↑-2 și 28.2↑-7, ADR 0254 §2), aleasă de autor: bara
# editării în modul urechilor deschis din export, oprirea mașinii din paletă și Mașina fără trecerea prin Proiectare.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


APP = 'src/app/App.tsx'
PM = 'src/app/PanouMasina.tsx'
SETURI = {}
E2E = ['test/e2e/urechi-alese.spec.ts', 'test/e2e/actiuniModule.spec.ts']

# 3.Bs (23.12): mutată pe codul de azi (97da946a7: în modul din export trec doar Lipire, Grilă și uneltele, `permisaInMod`)
o('U01', APP, "    if (dialogDeschis.current && !(doarExportInMod.current && permisaInMod(id))) return { ok: false, motiv: 'motiv.nimic-ales' };",
  "    if (dialogDeschis.current) return { ok: false, motiv: 'motiv.nimic-ales' };", 'e2e',
  'în modul urechilor, butoanele barei editării nu fac nimic')
o('O01', PM, "ruleaza: arata(() => { s.eveniment({ tip: 'opreste' }); }) };", "ruleaza: arata(() => undefined) };", 'e2e',
  'Oprește din paletă nu oprește mașina')
o('F01', APP, " && !id.startsWith('masina.')) deschideFereastra('proiectare');", ") deschideFereastra('proiectare');", 'e2e',
  'rândurile Mașinii trec întâi prin Proiectare')
