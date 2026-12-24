# Lista de otrăvuri a feliei 10.4↑z-5 (ADR 0332, răspunsul 3a: notele și găurile în raportul foilor).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/io/raportCote.ts'
S = 'src/app/setariCote.ts'
D = 'src/app/DialogRaportFoi.tsx'

o('L01', R, "const p = { x: (n.cutie.minX + n.cutie.maxX) / 2, y: n.cutie.maxY + h * 0.6 };",
  "const p = { x: n.cutie.minX, y: n.cutie.maxY + h * 0.6 };", 'unit', 'nota necentrată')
o('L02', R, "const p = { x: b.x + h * 0.7 + w / 2, y: b.y - h * 0.35 };", "const p = { x: b.x + h * 0.7, y: b.y - h * 0.35 };", 'unit',
  'textul găurilor centrat pe cot, nu început după el')
o('L03', R, "const umar = { x: b.x + h * 0.5, y: b.y };", "const umar = b;", 'unit', 'fără umăr')
o('L04', R, "const en = note && note.note.length > 0 ? entitatiNote(note.note, stilRaport(note.stil, latura).inaltime) : null;",
  "const en = note && note.note.length > 0 ? entitatiNote(note.note, note.stil.inaltime) : null;", 'unit',
  'notele la înălțimea pânzei, nu a raportului')
o('L05', R, "const cutii = [ec?.cutie, en?.cutie].filter((c): c is Cutie => !!c);", "const cutii = [ec?.cutie].filter((c): c is Cutie => !!c);", 'unit',
  'notele fără cote nu ajung pe desen')
o('L06', S, "raport: { cuCote: false, cuNote: false },", "raport: { cuCote: false, cuNote: true },", 'unit', 'pornită implicit')
o('L07', S, "cuNote: bif(rp['cuNote'], I.raport.cuNote) },", "cuNote: I.raport.cuNote },", 'unit', 'setarea ținută nu se citește')
o('L08', D, "        if (!note || !x) return [];\n", "        if (!x) return [];\n", 'e2e', 'în browser: notele pe desen și cu bifa oprită')
# 3.Bs (23.12): mutată pe codul de azi (059eeb07c: notele și găurile scrise s-au mutat în `noteScrise`, în textNote.ts, comună
# cu exportul vectorilor; fereastra raportului îi dă găurile foii). Otrava le scoate doar din raport.
o('L09', D, "        return noteScrise(x.note, x.gauri, format, s.raza.prefixD);",
  "        return noteScrise(x.note, [], format, s.raza.prefixD);", 'e2e', 'în browser: găurile lipsesc din raport')
o('L10', D, "      setCuNote((x) => x ?? m.setariCote().raport.cuNote);", "      setCuNote((x) => x ?? false);", 'e2e',
  'în browser: bifa nu pornește din setări')
o('L11', D, "  const nNote = useMemo(() => [...noteFoi.values()].reduce((n, x) => n + x.note.length + x.gauri.length, 0), [noteFoi]);",
  "  const nNote = useMemo(() => [...noteFoi.values()].reduce((n, x) => n + x.note.length, 0), [noteFoi]);", 'e2e',
  'în browser: numărul fără găuri')

SETURI = {'unit': ['test/unit/cote.raport.note.test.ts', 'test/unit/cote.setari.test.ts']}
E2E = ['test/e2e/cote.raport.note.spec.ts']
