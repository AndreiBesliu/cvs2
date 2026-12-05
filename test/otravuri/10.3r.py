# Lista de otrăvuri a feliei 10.3↑r (legarea capetelor la importul SVG și PDF; ADR 0182 §7), 05.12.2026, alese de autor:
# legarea pură a importului (lipirea, T-ul, straturile, sensul primei, nodul pe capătul primei, mânerul cubicei, arcul întors,
# lanțul închis, dus-întors, locul în listă), ușile (SVG, PDF: cu bifa, fără ea), apoi interfața (e2e: bifa, ținerea ei,
# piesa închisă la import).
# Nețintite, cu motivul: textele (e2e-ul citește doar rezultatul); `inchise` în numărătoare (aceeași condiție ca `inchis`);
# bifa ținută la recitirea cu altă alegere (px-ul, pagina; aceeași linie ca a imaginii paginii).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/io/legareImport.ts'
C = 'src/ui/actiuniImportCalcul.ts'
I = 'src/app/ImportConectat.tsx'
D = 'src/ui/DialogImport.tsx'

o('R01', L, "    if (m.length > 2) { t++; continue; }", "    if (m.length > 2) { t++; }", 'import', 'un T se leagă')
o('R02', L, "if (strat(l) === strat(j) && dist(p, capat(l)) <= tol)", "if (dist(p, capat(l)) <= tol)", 'import', 'straturile diferite se leagă')
o('R03', L, "  if (s.tip === 'A') return { tip: 'A', bulge: -s.bulge };", "  if (s.tip === 'A') return { tip: 'A', bulge: s.bulge };", 'import', 'arcul întors își păstrează semnul')
o('R04', L, "      const X = kS < kD ? u.p : q.p;", "      const X = kS > kD ? u.p : q.p;", 'import', 'nodul e capătul căii de mai târziu')
o('R05', L, "      r[st] = { p: X, s: q.s.tip === 'C' ? { tip: 'C', c1: mutat(q.s.c1, dQ), c2: q.s.c2 } : q.s };",
  "      r[st] = { p: X, s: q.s };", 'import', 'mânerul cubicei nu vine cu capătul')
o('R06', L, "    if ((L[p0] as { inv: boolean }).inv) {", "    if (false) {", 'import', 'calea legată nu ia sensul primei')
o('R07', L, "      if (varfuri.length < 3) continue;\n", "", 'import', 'dus-întors se închide fără arie')
o('R08', L, "  const rez = cai.flatMap((c, k) => (inLoc.has(k) ? [inLoc.get(k) as CaleImport] : scoase.has(k) ? [] : [c]));",
  "  const rez = [...cai.flatMap((c, k) => (scoase.has(k) ? [] : [c])), ...inLoc.values()];", 'import', 'calea legată ajunge la capătul listei')
o('R09', L, "      if (p === start) { inchis = true; break; }", "      if (p === start) { break; }", 'import', 'lanțul care se întoarce în el rămâne deschis')
o('R10', C, "  const l = legate(r.cai, leaga);", "  const l = legate(r.cai, false);", 'import', 'ușa SVG nu leagă')
o('R11', C, ", o.leaga === true);\n  const c = comune(f, l.cai, r.marime);", ", false);\n  const c = comune(f, l.cai, r.marime);", 'import', 'ușa PDF nu leagă')
o('R12', C, "  if (!leaga) return { cai };", "  if (false) return { cai };", 'import', 'fără bifă, se leagă oricum')
# Interfața (e2e).
o('U01', I, "      legare={{ bifat: dialog.leaga === true, onSchimba: (leaga) => { tineLeaga(leaga); recitesteCu({ leaga }); } }}",
  "      legare={{ bifat: dialog.leaga === true, onSchimba: (leaga) => { recitesteCu({ leaga }); } }}", 'e2e', 'bifa nu se ține')
o('U03', D, "              onChange={(e) => { legare.onSchimba(e.target.checked); }} />", "              onChange={() => undefined} />", 'e2e', 'bifa nu face nimic')
o('U04', 'src/ui/actiuniImport.ts', "...(leaga ? { leaga } : {}),\n      };", "\n      };", 'e2e', 'acțiunea nu duce alegerea la uși')

SETURI = {
    'import': ['test/unit/legare.import.test.ts'],
}
E2E = ['test/e2e/legare.spec.ts']
