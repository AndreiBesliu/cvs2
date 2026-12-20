# Lista de otrăvuri a feliei 28.2↑-13 (recenzia lui 28.2↑-12, ADR 0254 §2, punctul 4), aleasă de autor: cât un meniu al
# barei e deschis, Escape și Enter sunt ale lui oriunde ar fi focusul, nu ale căii Pen.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


BM = 'src/app/BaraMeniuri.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.meniuri.spec.ts', 'test/e2e/pen.spec.ts']

# G01 (garda din calea Pen) a scăpat: bara ia tastele la captură înaintea căii (ascultătorul ei e pus la montare, al
# Pen-ului abia la unealtă), deci garda era cod mort; scoasă, iar G01 retrasă.
# G02–G05 retrase în 28.2↑-16: ascultătorul de captură (`tastaInAfara`) a ieșit; regula nouă (un meniu deschis are mereu
# focusul în bară sau în meniuri) are otrăvurile ei în 28.2-16.py.
