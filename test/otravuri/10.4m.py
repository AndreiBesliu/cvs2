# Lista de otrăvuri a feliei 10.4↑m (cotele pleacă odată cu vectorul șters; ADR 0330, cererea owner-ului din 30.11.2026),
# alese de autor: regula „vreun capăt pe forma ștearsă”, foaia activă, pasul de anulare, comanda de prisos.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


# Din 28.2↑-14 (loc în pornire), ștergerea și comanda cotelor stau în calculul adus la cerere.
A = 'src/ui/actiuniDocumentCalcul.ts'
FILTRU = "const nou = cote.filter((c) => !c.puncte?.some((p) => p.legatura && ids.has(p.legatura.instanta)));"

o('S01', A, FILTRU, "const nou = cote.filter((c) => !c.puncte?.every((p) => p.legatura && ids.has(p.legatura.instanta)));", 'unit',
  'pleacă doar cotele cu TOATE capetele pe forma ștearsă (cea dintre două forme rămâne)')
o('S02', A, FILTRU, "const nou = cote.filter((c) => !c.puncte?.some((p) => p.legatura && !ids.has(p.legatura.instanta)));", 'unit',
  'pleacă cotele celorlalte forme, nu ale celei șterse')
o('S03', A, FILTRU, "const nou = cote.filter((c) => !c.puncte?.some((p) => p.legatura && ids.has(p.legatura.nod)));", 'unit',
  'legătura, căutată după nod, nu după instanță')
o('S04', A, FILTRU, "const nou = cote.filter((c) => !c.puncte?.some((p) => p.legatura));", 'unit',
  'pleacă orice cotă legată, de orice formă')
o('S05', A, "const cote = comenzi.length > 0 ? comandaCoteSterse(h.doc, ids, ctx.foaie?.()) : null;", "const cote = null as Comanda | null;", 'unit',
  'ștergerea nu mai ia cotele')
o('S06', A, "return nou.length < cote.length ? { tip: 'inlocuieste-cote', foaie: foaie.id, vechi: cote, nou } : null;",
  "return { tip: 'inlocuieste-cote', foaie: foaie.id, vechi: cote, nou };", 'unit', 'comanda cotelor, și când nu pleacă niciuna (un lot de prisos)')
o('S07', A, "return nou.length < cote.length ? { tip: 'inlocuieste-cote', foaie: foaie.id, vechi: cote, nou } : null;",
  "return nou.length < cote.length ? { tip: 'inlocuieste-cote', foaie: foaie.id, vechi: nou, nou: cote } : null;", 'unit', 'vechi și nou, schimbate între ele')
o('S08', A, "  const foaie = foaieCurenta(doc, idFoaie);\n  const cote = foaie.cote;", "  const foaie = foaieCurenta(doc, undefined);\n  const cote = foaie.cote;", 'unit',
  'cotele, luate mereu de pe prima foaie')
o('S09', A, "const c = pas(cote ? [...comenzi, cote] : comenzi);", "const c = pas(comenzi);\n      if (cote) ctx.scrie(executa(ctx.istoric(), cote));", 'unit',
  'cotele, scoase într-un pas separat (două anulări)')
o('E01', A, "const cote = comenzi.length > 0 ? comandaCoteSterse(h.doc, ids, ctx.foaie?.()) : null;", "const cote = null as Comanda | null;", 'e2e',
  'în browser: ștergerea nu mai ia cotele')

SETURI = {'unit': ['test/unit/cote.stergere.test.ts']}
E2E = ['test/e2e/cote.spec.ts']
