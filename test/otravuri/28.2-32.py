# Lista de otrăvuri a feliei 28.2↑-32: reparațiile recenziei lui -15 (filele foilor ascunse sub Mașina și Imprimanta,
# Escape pe filă închide meniul, meniul ultimei file rămâne în locul filelor, timpul lipsă când estimarea cade).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CL = 'src/ui/clasic.css'
B = 'src/app/BaraMeniuri.tsx'
X = 'src/ui/actiuniExportCalcul.ts'
SETURI = {
  'trasee': ['test/unit/traseeFila.test.ts'],
}
E2E = ['test/e2e/clasic.foi.spec.ts']

o('U01', X, "  return { ok: false, sursa: 'program', linie: 0, motiv: e instanceof Error ? e.message : String(e) };",
  "  return { ok: false, sursa: 'program', linie: 0, motiv: '' };", 'trasee', 'timpul lipsă pierde motivul erorii')
o('E01', CL, "  :root .aplicatie[data-aranjament='clasic'] > :is(.fereastra-masina, .fereastra-imprimanta, .fereastra-extensie):not([hidden]) ~ [data-loc='foi'] {\n    visibility: hidden;\n  }\n",
  "", 'e2e', 'filele foilor rămân peste fereastra Mașina și Imprimanta')
o('E02', CL, ":is(.fereastra-masina, .fereastra-imprimanta, .fereastra-extensie):not([hidden]) ~ [data-loc='foi']",
  ":is(.fereastra-masina, .fereastra-extensie):not([hidden]) ~ [data-loc='foi']", 'e2e', 'filele rămân peste Imprimanta')
o('E04', B, "    if (e.key === 'Escape' && meniu !== null) {", "    if (e.key === 'Escape' && meniu === undefined) {", 'e2e',
  'Escape cu focusul pe filă nu închide meniul')
o('E05', B, "el.style.left = `${Math.max(0, Math.min(meniu.x, p.tinta.clientWidth - el.offsetWidth))}px`;",
  "el.style.left = `${Math.max(0, meniu.x)}px`;", 'e2e', 'meniul ultimei file iese din locul filelor la dreapta')
# E06, practic echivalentă în probă: meniul foii e deja adus (îl aduce arborele), deci are lățimea la prima așezare;
# observatorul păzește o rețea lentă.
o('E06', B, "    const ro = new ResizeObserver(aseaza);\n    ro.observe(el);\n", "    const ro = new ResizeObserver(aseaza);\n",
  'e2e', 'meniul venit la cerere nu se mai așază după ce își primește lățimea')
