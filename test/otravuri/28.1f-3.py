# Lista de otrăvuri a feliei 28.1↑f-3 (zona liberă așezată înaintea clicului dreapta din `atelier.potrivire.spec.ts`, după căderea din completul
# lui 3.Bc, 12.12.2026), aleasă de autor: cu zona măsurată după ce bara selecției s-a așezat, meniul care nu se deschide la
# clicul dreapta pe pânză tot e prins, iar căderea spune
# cine a primit `contextmenu` (aici pânza, deci aplicația).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
E2E = ['test/e2e/atelier.potrivire.spec.ts']

o('E01', ED, '      if (e.target !== panza || s.vedere3d) return;', '      if (e.target === e.target) return;', 'e2e',
  'clicul dreapta pe pânză nu mai deschide meniul (căderea spune „contextmenu: CANVAS.panza”)')
o('E02', ED, '      setMeniu({ ...p, ex: e.clientX, ey: e.clientY });', '      setMeniu(null);', 'e2e',
  'clicul dreapta pe pânză e primit, dar meniul nu se pune')
