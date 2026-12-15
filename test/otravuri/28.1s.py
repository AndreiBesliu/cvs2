# Lista de otrăvuri a feliei 28.1↑s (problemele verificării ca carduri, în Atelier; ADR 0250, ideea 64), aleasă de autor:
# cardul, butoanele de 64 px, „Arată” ascuns în celelalte aranjamente, „Arată” care alege.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/verificare.css'
PV = 'src/app/PanouVerificare.tsx'
SETURI = {}
E2E = ['test/e2e/verificare.atelier.spec.ts']

o('S01', C, "  padding: var(--sp-2);\n  border: 1px solid var(--l-margine);\n  border-radius: var(--r-2);\n}",
  "  padding: var(--sp-2);\n  border: 0;\n  border-radius: var(--r-2);\n}", 'e2e', 'cardul fără margine')
o('S02', C, "  min-height: max(var(--tinta), 64px);", "  min-height: var(--tinta);", 'e2e', 'butoanele cardului sub 64 px')
o('S03', C, ".lista-verificare .arata-verificare {\n  display: none;\n}", ".lista-verificare .arata-verificare {\n  display: flex;\n}",
  'e2e', '„Arată” se vede și în Insule')
o('S04', PV, "data-arata={k} title={t('editare.verificare.arata.titlu')} onClick={arata}>",
  "data-arata={k} title={t('editare.verificare.arata.titlu')} onClick={() => { onAlege([]); }}>", 'e2e', '„Arată” nu alege problema')
o('S05', C, "  white-space: normal;\n  overflow-wrap: anywhere;\n", "  white-space: nowrap;\n", 'e2e', 'textul lung al unui buton iese din el')
