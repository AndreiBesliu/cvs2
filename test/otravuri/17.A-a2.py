# Lista de otrăvuri a reparațiilor din recenzia 47550282349 (felia 17.A↑a-2), 05.12.2026, alese de autor: abscisele arcului
# (regula semideschisă, bucățile monotone, partea cercului, capătul exact) și marginea distanței dintre rânduri (fereastra,
# fișa, panoul). Plus un martor, care trebuie să scape. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


TX = 'src/cam/textura.ts'
ER = 'src/ui/exportRand.ts'
DX = 'src/ui/DialogExport.tsx'
CT = 'src/app/CampuriTextura.tsx'

o('R00', TX, "export const RIDICARE = 1;", "export const RIDICARE = 1;\nconst NEFOLOSIT = 1;", 'textura', 'martorul: o constantă nefolosită (trebuie să scape)')
o('R01', TX, "        if ((p0.p.y > y) === (p1.p.y > y)) continue;", "        if ((p0.p.y >= y) === (p1.p.y >= y)) continue;", 'textura',
  'regula închisă la capătul de jos: rândul prin vârfuri pierdut')
o('R02', TX, "        if (r > 0 && r < tot) pct.push(", "        if (r > 0 && r < tot && false) pct.push(", 'textura',
  'arcul nerupt în vârful și în fundul cercului (bucăți nemonotone)')
o('R03', TX, "        out.push(Math.cos(k.start + (sens * (p0.u + p1.u)) / 2) >= 0 ? k.centru.x + w : k.centru.x - w);",
  "        out.push(Math.cos(k.start + (sens * (p0.u + p1.u)) / 2) < 0 ? k.centru.x + w : k.centru.x - w);", 'textura',
  'partea cercului inversată')
o('R04', TX, "      const pct: { u: number; p: Punct }[] = [{ u: 0, p: a }, { u: tot, p: b }];",
  "      const pct: { u: number; p: Punct }[] = [{ u: 0, p: a }, { u: tot, p: a }];", 'textura', 'capătul arcului luat greșit')
o('R05', ER, "export const pasLateralTexturaBun = (s: string): boolean => inMargini(s, MARGINI_OPERATIE.pasLateral);",
  "export const pasLateralTexturaBun = (s: string): boolean => inMargini(s, MARGINI_OPERATIE.lungimeTextura);", 'fereastra',
  'fereastra primește din nou până la 10 000')
o('R06', DX, "      && pasLateralTexturaBun(p.pasLateral))),", "      )),", 'e2e', 'Exportă activ cu o distanță greșită')
# R07 (panoul fără marginea de 50) a scăpat la prima rulare și era echivalentă: acțiunea panoului refuză deja peste marginea
# ușii, cu același motiv (`GRESIT` e `motiv.operatie-invalida`); marginea de prisos a plecat din cod, proba e2e a rămas.

SETURI = {
    'textura': ['test/unit/textura.test.ts'],
    'fereastra': ['test/unit/export.textura.test.ts'],
}
# Setul „e2e” e lista `E2E` (scripts/otravuri.py): fără ea, Playwright ar rula toată suita, pe un lucrător.
E2E = ['test/e2e/export.textura.spec.ts', 'test/e2e/textura.spec.ts']
