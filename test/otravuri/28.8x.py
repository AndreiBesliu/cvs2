# Lista de otrăvuri a feliei 28.8↑x (țintele de atingere ale benzii listei pe telefonul culcat, 640 × 360), alese de autor.
# Felia dă butoanelor listei ținta întreagă (lista e un `nav`, iar `nav button` le dădea cu 4 px mai puțin; rândurile aveau
# 32 px) și, pe bandă, pune mânerul, locul și săgețile ordinii mele pe un rând, lângă nume. Otrăvurile cer că proba nouă din
# `export.privire.spec.ts` („fiecare țintă a benzii listei are cel puțin 44 px…”) prinde: ținta scurtată înapoi (X01, X02),
# coloana ordinii mele pusă la loc una sub alta (X03, fișelor le rămân 52 px) și rândul ordinii mele neîntins (X04).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CSS = 'src/app/stil.css'

o('X01', CSS, ".dialog-export .dx-lista button {\n  min-height: var(--tinta);\n}",
  ".dialog-export .dx-lista button {\n  min-height: auto;\n}", 'e2e',
  'butoanele listei își pierd ținta: rândurile de 38 px și „Automată / A mea” de 40, ca înainte')
o('X02', CSS, ".dialog-export .dx-lista button {\n  min-height: var(--tinta);\n}",
  ".dialog-export .dx-lista button {\n  min-height: calc(var(--tinta) - 4px);\n}", 'e2e',
  'ținta listei cu 4 px mai mică, ca la `nav button`: 40 px la atingere')
o('X03', CSS, "  .dx-nav-op .ordine {\n    flex-direction: row;", "  .dx-nav-op .ordine {\n    flex-direction: column;", 'e2e',
  'pe bandă, mânerul, locul și săgețile ordinii mele una sub alta: banda crește, fișelor le rămân 52 px')
o('X04', CSS, "  .dx-lista > .dx-nav-op:has(.trage) {\n    flex-basis: 22rem;", "  .dx-lista > .dx-nav-op:has(.trage) {\n    flex-basis: 15rem;", 'e2e',
  'rândul ordinii mele rămâne cât cel obișnuit: numele trece peste mâner și săgeți')

SETURI = {}
E2E = ['test/e2e/export.privire.spec.ts']
