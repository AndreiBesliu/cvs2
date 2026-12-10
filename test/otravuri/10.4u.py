# Lista de otrăvuri a feliei 10.4↑u (ADR 0331 §3: „Aliniază cotele”, „Depărtează cotele”, mai multe cote alese).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/coteOrdine.ts'
V = 'src/ui/coteVedere.ts'
C = 'src/app/Cote.tsx'

o('V01', M, "if (!c || !pa || !pb || !liniar(c.fel)) continue;", "if (!c || !pa || !pb) continue;", 'unit',
  'raza intră și ea la aliniere')
o('V03', M, "if (l.some((x) => Math.abs(x.u.x * ref.u.y - x.u.y * ref.u.x) > 1e-9)) return { ok: false, motiv: 'paralele' };", "", 'unit',
  'Depărtează primește și cote neparalele')
o('V04', M, "const semn = dDe(ref.c) < 0 ? -1 : 1;", "const semn = 1;", 'unit',
  '„în afară” e mereu în sus, oricare ar fi partea primei')
o('V05', M, "sort((p, q) => p.v.linie - q.v.linie || p.i - q.i)", "sort((p, q) => p.i - q.i)", 'unit',
  'ordinea alegerii, nu locul liniei')
o('V06', M, "Math.max(pe + pas, v.forma)", "pe + pas", 'unit',
  'linia poate intra peste punctele cotei')
o('V07', M, "cuD(v.x.c, (tinta - v.mijloc) / v.k)", "cuD(v.x.c, tinta - v.mijloc)", 'unit',
  'normala întoarsă a unei aliniate nu se socotește')
o('V08', M, "if (l.length < 2) return { ok: false, motiv: 'putine' };\n  const d = dDe", "const d = dDe", 'unit',
  'Aliniază cu o singură cotă liniară nu refuză')
o('V09', V, "    schimba({ ...stare, aleasa: urm === undefined ? null : { foaie, id: urm }, alteAlese: rest });", "    schimba({ ...stare, aleasa: null, alteAlese: [] });", 'unit',
  'Shift + clic pe prima le scoate pe toate, nu doar pe ea')
o('V10', C, "if (e.shiftKey) { comutaCota(idFoaieRef.current, sub.cota.id); return; }", "", 'e2e',
  'în browser: Shift + clic doar alege, nu adaugă')
o('V11', C, "alese: 1 + alteAlese.length,", "alese: 1,", 'e2e',
  'în browser: panoul nu vede celelalte alese (fără butoane)')
o('V12', C, "departeaza: () => ordine((cote, lume) => departeazaCote(cote, [id, ...alteAlese], lume, pasBaza(acum.current.stil))),", "departeaza: () => ordine((cote, lume) => departeazaCote(cote, [id, ...alteAlese], lume, pasBaza(acum.current.stilHartie))),", 'e2e',
  'în browser: pasul în mm de hârtie, nu pe măsura ecranului')

SETURI = {'unit': ['test/unit/cote.ordine.test.ts', 'test/unit/cote.alese.test.ts']}
E2E = ['test/e2e/cote.serie.spec.ts']
