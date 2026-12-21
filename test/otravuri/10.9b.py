# Lista de otrăvuri a feliei 10.9↑b (guilloche, decuparea la o regiune; ADR 0188 §4), 21.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/model/guilloche.ts'

o('D01', F, "const PAS_DECUPARE = 0.05;", "const PAS_DECUPARE = 5;", 'gu', 'pasul de judecată prea mare: treceri pierdute')
o('D02', F, "        for (let j = 0; j < 60 && b - a > 1e-12; j++) {", "        for (let j = 0; j < 2 && b - a > 1e-12; j++) {", 'gu', 'înjumătățirea se oprește devreme: capetele nu mai cad pe contur')
o('D03', F, "        ts.push((a + b) / 2);", "        ts.push(t0);", 'gu', 'locul de tăiere la punctul de dinainte, nu la trecere')
o('D04', F, "  if (toate === 0 && Array.from({ length: m }, (_, i) => mijloc(i)).every((x) => x === mijloc(0))) return mijloc(0) ? [f] : [];", "  if (toate === 0) return mijloc(0) ? [f] : [];", 'gu', 'o formă cu vârf pe contur, fără treceri pe segmente, păstrată sau scoasă întreagă')
o('D05', F, "    if (!parte[de % ms]) return;", "", 'gu', 'bucățile dinafară rămân și ele')
# Fără D06 („o formă închisă toată afară rămâne”): fără nicio tăietură, ramura de mai sus a ieșit deja (toate segmentele
# de aceeași parte), deci `t.length === 0` nu se atinge azi; pază. Echivalentă.
o('D07', F, "  if (c.inchis && ms > 0 && parte[0] !== parte[ms - 1]) taieturi.add(0);", "", 'gu', 'fără tăietura în vârful 0 al căii închise: bucata de la capăt lipită greșit')
o('D08', F, "    for (let k = ts.length - 1; k >= 0; k--) { c = adaugaNod(c, i, ts[k]! / capat); capat = ts[k]!; }", "    for (let k = ts.length - 1; k >= 0; k--) { c = adaugaNod(c, i, ts[k]!); capat = ts[k]!; }", 'gu', 'parametrul nerescalat după tăierea de pe același segment')

SETURI = {
    'gu': ['test/unit/guilloche.test.ts'],
}
E2E = []
