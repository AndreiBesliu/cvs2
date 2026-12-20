# Lista de otrăvuri a feliei 10.8↑a-5 (recenzia lotului 10.8↑a-1…a-4, 50688311408: cubica curbă cu mânerul retras, garda de
# la capăt, banda prea înaltă; ADR 0187), 20.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/model/chenar.ts'

o('S01', F, "const segs: Seg[] = segs0.flatMap((g) => capeteRetrase(g, vabs, o.toleranta / 4));", "const segs: Seg[] = segs0;", 'ch', 'capetele retrase nu se mai taie: pintenul revine (garda îl refuză)')
o('S02', F, "  if (st.abatere > o.toleranta * (1 + 1e-9)) return { ok: false, motiv: 'abatere' };\n", "", 'ch', 'abaterea peste toleranță nu se mai refuză')
o('S03', F, "        if (vq < vmin - tolB || vq > vmax + tolB) return false;", "        if (vq < vmin - tolB || vq > vmax + tolB) continue;", 'ch', 'ieșirea din banda laturii nu se mai refuză')
o('S04', F, "        if (inauntru(q, mo)) return false;", "        if (inauntru(q, mo)) continue;", 'ch', 'suprapunerile dintre motive nu se mai refuză')
o('S05', F, "    return tK > tA && eroare(tK, laSfarsit) <= 2 * eps ? tK : tA;", "    return tA;", 'ch', 'coarda nu se întinde peste pliul de lângă capătul retras')
o('S06', F, "  const tolPoli = tol / 4, tolB = tol + tolPoli + 1e-7;", "  const tolPoli = tol / 4, tolB = 1000 * tol;", 'ch', 'garda cu toleranța de o mie de ori mai largă')
o('S07', F, "  const retras0 = vitezaCubica(g, 0) < 1e-3 * poli,", "  const retras0 = vitezaCubica(g, 0) < 0 * poli,", 'ch', 'mânerul retras la început nu se mai recunoaște')
o('S08', F, "  if (o.forma === 'indoit' && !inBanda(", "  if (o.forma === ('nimic' as string) && !inBanda(", 'ch', 'garda benzii nu mai rulează deloc')
o('S09', F, "      for (let j = 1; j < 8; j++) pct.push(punctBucata(bc, j / 8));", "", 'ch', 'garda citește doar vârfurile, nu și punctele de pe segmente')

SETURI = {
    'ch': ['test/unit/chenar.test.ts'],
}
E2E = []
