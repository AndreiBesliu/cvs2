# Lista de otrăvuri a feliei 28.2↑-36: mărunțișurile recenziei lotului -15…-33 (timpul lipsă ajunge din App la
# `timpRespins`; săgețile, Home și End închid meniul foii vechi).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/app/App.tsx'
B = 'src/app/BaraMeniuri.tsx'
SETURI = {}
E2E = ['test/e2e/clasic.trasee.spec.ts', 'test/e2e/clasic.foi.spec.ts']

o('E01', 'src/ui/actiuniExportCalcul.ts', "      void timpRespins().then((r) => { if (!c.signal.aborted) pune({ program, r }); });",
  "      pune(null);", 'e2e', 'respingerea estimării nu ajunge la `timpRespins`: fila rămâne pe „se calculează”')
o('E02', 'src/ui/actiuniExportCalcul.ts', "if (!c.signal.aborted) pune({ program, r }); });",
  "if (!c.signal.aborted && r.ok) pune({ program, r }); });", 'e2e',
  'timpul lipsă calculat, dar pus în stare doar când e un timp: fila rămâne pe „se calculează”')
o('E03', B, "    if (meniu !== null) setMeniu(null);\n    p.onActiveaza(f.id);", "    p.onActiveaza(f.id);", 'e2e',
  'săgețile trec pe altă filă cu meniul foii vechi deschis')
