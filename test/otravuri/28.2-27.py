# Lista de otrăvuri a feliei 28.2↑-27: cursorul din bara de jos urmează vederea nouă cu mausul nemișcat (rotița, zoomul cerut),
# iar în afara pânzei rămâne „—” (recenzia lui 28.2↑-26).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/canvas/Panza.tsx'
SETURI = {}
E2E = ['test/e2e/carcasa.spec.ts']

o('K01', P, "    const p = laDocument(m, vedere);\n    onCursor({ x: p.x, y: p.y });\n  }, [vedere]);",
  "    void laDocument(m, vedere);\n  }, [vedere]);", 'e2e', 'după zoom, onCursor nu se mai cheamă: cursorul rămâne după vederea veche')
o('K02', P, "    onCursor({ x: p.x, y: p.y });\n  }, [vedere]);", "    onCursor({ x: p.x, y: p.y });\n  }, []);", 'e2e',
  'cursorul refăcut doar la montare, nu la fiecare vedere nouă')
o('K03', P, "onPointerLeave={() => { mausPePanza.current = null; onCursor?.(null); }}", "onPointerLeave={() => { onCursor?.(null); }}",
  'e2e', 'mausul plecat de pe pânză rămâne ținut: un zoom cerut aduce înapoi un cursor fals')
o('K04', P, "    mausPePanza.current = { clientX: e.clientX, clientY: e.clientY };\n", "", 'e2e',
  'locul mausului nu se ține: după zoom, cursorul nu se reface')
