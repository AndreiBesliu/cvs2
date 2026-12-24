# Lista de otrăvuri a feliei 28.2↑-50 (recenzia lui 28.2↑-49): în Clasic, fila din dreapta urmează unealta, fără o stare
# „deschis, dar ascuns”; focusul după Escape pe file; panourile extensiei peste rândul contextului.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


E = 'src/app/Editare.tsx'
B = 'src/app/BaraMeniuri.tsx'
C = 'src/ui/clasic.css'
SETURI = {}
E2E = ['test/e2e/clasic.unealta.recenzie2.spec.ts', 'test/e2e/clasic.unealta.recenzie.spec.ts']

o('T01', E, "    if (unealta === 'transformare') { setFilaDreapta('unealta'); return; }", "    if (unealta === 'transformare') return;", 'e2e',
  'Transformarea nu aduce fila Unealta: ancora nu se vede')
o('T02', E, "    if (panouRef.current === 'inclinare') setPanou(null);\n    setFilaDreapta('proprietati');",
  "    setFilaDreapta('proprietati');", 'e2e',
  'înclinarea rămâne deschisă în fila ascunsă, cu previzualizarea pe pânză')
o('T03', E, "  clasicRef.current = locFileDreapta !== null;", "  clasicRef.current = clasicDreapta;", 'e2e',
  'cu docul strâns, schimbarea uneltei nu închide înclinarea: la redeschidere, fila Unealta ascunde panoul textului')
o('T04', E, "  useEffect(() => { if (clasicDreapta && panouInclinare) setFilaDreapta('unealta'); }, [clasicDreapta]);", '', 'e2e',
  'redeschiderea docului (sau trecerea din Insule) cu înclinarea deschisă n-o arată')
o('T05', B, "    p.tinta.querySelector<HTMLElement>(`[data-fila-dreapta=\"${p.fila}\"]`)?.focus();", '', 'e2e',
  'după Escape, focusul rămâne pe fila nealeasă')
o('T06', C, "    z-index: 5;\n  }\n\n  /* Bara de context", "    z-index: 3;\n  }\n\n  /* Bara de context", 'e2e',
  'panourile extensiei cad sub rândul contextului')
# Fără otravă: ștergerea semnului după un cadru (`requestAnimationFrame` în `escape`). Fără el, un Escape care nu schimbă fila
# (Transformarea își păstrează fila) ar lăsa semnul pentru o schimbare de mai târziu; nicio probă nu ajunge sigur în fereastra
# aceea.
