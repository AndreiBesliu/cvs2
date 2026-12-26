# Lista de otrăvuri a feliei 10.9↑g-11 (pragul degajării față de o vecină cu intrări: ρ√2, fără plafonul D + 1 afară de freze
# egale; măsura programului exportat; ADR 0032 §5 a, completarea a doua din 26.12.2026), 26.12.2026, alese de autor. Se
# rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
D = 'test/oracles/degajari.ts'
M = 'test/oracles/degajariMasura.ts'
P = "    return rho === 0 || diametruDe(ib) === diametruDe(iu) ? p : p + rho * Math.SQRT2;"

# Aplicația.
o('R01', J, P, "    return rho === 0 || diametruDe(ib) === diametruDe(iu) ? p : p + rho;", 'app', 'ρ în loc de ρ√2 (capătul sfertului la ρ, ca pe g-10)')
o('R02', J, P, "    return rho === 0 || diametruDe(ib) === diametruDe(iu) ? p : Math.max(p, Math.min(p + rho * Math.SQRT2, pragDe(iu)));", 'app', 'plafonul D + 1 înapoi')
o('R03', J, P, "    return rho === 0 || diametruDe(ib) >= diametruDe(iu) ? p : p + rho * Math.SQRT2;", 'app', 'freza vecinei mai groasă: ρ uitat (ramura D_v > D)')
o('R04', J, P, "    return rho === 0 || diametruDe(ib) === diametruDe(iu) ? p : p + rho * Math.SQRT1_2;", 'app', 'ρ / √2')
# Oracolul condițiilor.
o('R05', D, "    const P = rho > 0 && b.D !== 2 * x.R ? P0 + rho * Math.SQRT2 : P0;", "    const P = rho > 0 && b.D !== 2 * x.R ? P0 + rho : P0;", 'oracol', 'oracolul: ρ în loc de ρ√2')
o('R06', D, "    const P = rho > 0 && b.D !== 2 * x.R ? P0 + rho * Math.SQRT2 : P0;", "    const P = rho > 0 && b.D < 2 * x.R ? P0 + rho * Math.SQRT2 : P0;", 'oracol', 'oracolul: ramura D_v > D uitată')
# Măsura.
o('R07', M, "  return { material: best - (da + db) / 2, a: pa, b: pb };", "  return { material: raza - (da + db) / 2, a: pa, b: pb };", 'masura', 'măsura dezactivată (mereu „departe”)')
o('R08', M, "    if (e.tip !== 'mutare' || e.m.cod === 0 || !e.m.startCunoscut) continue;", "    if (e.tip !== 'mutare' || e.m.cod !== 1 || !e.m.startCunoscut) continue;", 'masura', 'arcele (sferturile intrărilor) sărite')
o('R09', M, "      if (z >= 0) continue;", "      if (z >= 1) continue;", 'masura', 'și mișcările de deasupra feței')
o('R10', M, "    const m = /^\\s*T(\\d+)\\b.*M0?6\\b/.exec(l);", "    const m = /^\\s*T(\\d+)\\s+M7\\b/.exec(l);", 'masura', 'schimbarea sculei necitită (totul pe prima sculă)')
o('R11', M, "  return cu.filter((p) => !f.has(cheie(p)));", "  return [...cu];", 'masura', 'drumul degajării = toată tăietura')
o('R12', M, "  return { material: best - (da + db) / 2, a: pa, b: pb };", "  return { material: best - Math.max(da, db) / 2, a: pa, b: pb };", 'masura', 'o singură rază scăzută')

SETURI = {
    'app': ['test/unit/cam.degajari.g10.test.ts', 'test/unit/cam.degajari.masura.test.ts'],
    'oracol': ['test/unit/cam.degajari.g10.test.ts'],
    'masura': ['test/unit/cam.degajari.masura.test.ts'],
}
