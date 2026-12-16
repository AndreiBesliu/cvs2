# Lista de otrăvuri a feliei 10.4↑z-15 (ADR 0333 §3, „Ctrl+D duce cotele piesei”).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/coteCopiate.ts'
C = 'src/ui/actiuniDocumentCalcul.ts'
o('D01', C, '      if (cote) comenzi.push(cote);\n', '', 'unit', 'cotele nu se mai copiază')
o('D02', M, 'copii.has(a.legatura.instanta)));', 'copii.has(a.legatura.instanta)) || true);', 'unit',
  'se copiază și cotele cu un capăt pe o piesă neduplicată')
o('D03', M, '&& c.puncte.every(', '&& c.puncte.some(', 'unit', 'ajunge un capăt pe piesa duplicată')
o('D04', M, 'x: a.x + dx, y: a.y + dy', 'x: a.x, y: a.y', 'unit', 'punctele copiei nu se mută cu copia')
o('D05', M, "id: idCotaNou([...cote, ...noi])", "id: c.id", 'unit', 'copia are același id ca originalul')
o('D06', M, 'felCunoscut(c.fel) && ', '', 'unit', 'se copiază și o cotă cu un fel necunoscut')
o('D07', C, '        copii.set(original.id, id);\n', '', 'unit', 'harta copiilor goală: nicio cotă copiată')
o('D08', C, "      if (cote) comenzi.push(cote);\n      const c = pas(comenzi);\n      if (!c) return;\n      h = executa(h, c);",
  "      const c = pas(comenzi);\n      if (!c) return;\n      h = executa(h, c);\n      if (cote) h = executa(h, cote);",
  'unit', 'cotele într-un pas separat de anulare')

E2E = ['test/e2e/cote.duplica.spec.ts']
SETURI = {'unit': ['test/unit/cote.duplicate.test.ts']}
