# Lista de otrăvuri a feliei 10.4↑q (cererea owner-ului din 09.12.2026, ADR 0330: felurile cotelor lângă butonul Cote).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
CSS = 'src/app/cote.css'

o('Q01', ED, "{unealta === 'cote' ? <span className=\"loc-cote\" ref={setLocCote} /> : null}",
  "{unealta === 'cote' ? <span className=\"loc-cote\" /> : null}", 'e2e',
  'în browser: felurile nu se mai pun lângă buton (nicăieri)')
o('Q02', CSS, ".grup-extensie:has(.loc-cote),\n.sectiune-extensie:has(> .loc-cote) {\n  flex-wrap: wrap;",
  ".grup-extensie:has(.loc-cote),\n.sectiune-extensie:has(> .loc-cote) {\n  flex-wrap: nowrap;", 'e2e',
  'în browser (Atelier): grupul Cote nu se rupe, ⚙ iese din extensie peste Proprietăți')
# Q03 (`.loc-cote` cu `display: block` în loc de `contents`) a scăpat: blocul devine un element al secțiunii flex, iar
# butoanele lui curg tot pe rândul butonului Cote, deci așezarea iese aceeași. Practic echivalentă; scoasă.

SETURI = {}
E2E = ['test/e2e/cote.bara.spec.ts']
