# Lista de otrăvuri a feliei 10.9↑g-8 (degajările față de tăieturile care nu sunt profile, la conturul lor, cu pragul
# R + peste + 1; oracolul cu tăieturile neprofil; candidații altor bucle cu pragul pe ambele freze; ADR 0032 §5 a,
# precizarea din 26.12.2026), 26.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o
# clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
R = 'test/oracles/regiune.ts'
D = 'test/oracles/degajari.ts'

# Aplicația: vecinele neprofil, la conturul lor.
o('N01', J, "    if (u.tip === 'profil') return null;", "    return null;", 'app', 'nicio tăietură neprofil (înapoi la bucla primei treceri)')
o('N02', J, "    const prag = diametruDe(iu) / 2 + n.peste + MARJA_SCHELET;", "    const prag = diametruDe(iu) / 2 + n.peste;", 'app', 'fără 1 mm de material până la golul vecinei')
o('N03', J, "    const peste = u.tip === 'tesire' && o?.perna?.sens === 'ridicat' ? (o.perna.margine ?? 0)", "    const peste = u.tip === 'tesire' && o?.perna?.sens === 'ridicat' ? 0", 'app', 'banda pernei ridicate nu iese peste contur')
o('N04', J, "      : u.tip === 'textura' && o?.textura?.margine === 'centru'", "      : u.tip === 'textura' && o?.textura?.margine === 'inauntru'", 'app', 'textura „Centrul pe desen” nu iese peste contur')
o('N05', J, "    return distantaCutii(cx, n.cutie) >= prag || apropiereContururi(x, n.contur, prag).distanta >= prag;", "    return distantaCutii(cx, n.cutie) >= prag || apropiereContururi(x, n.contur, prag).distanta >= prag - 1;", 'app', 'distanța la contur cu 1 mm iertat')
o('N06', J, "      const departe = bucleToate.every((bb, ib) => (neprofil[ib]", "      const departe = bucleToate.every((bb, ib) => (false", 'app', 'vecinele neprofil judecate tot pe buclă')
# Oracolul: regiunea cu tăieturile neprofil, judecata lor la a.
o('N07', R, "const TIPURI_NEPROFIL = new Set(['buzunar', 'gaurire', 'vcarve', 'tesire', 'textura']);", "const TIPURI_NEPROFIL = new Set(['buzunar', 'vcarve', 'tesire', 'textura']);", 'oracol', 'oracolul nu vede găuririle')
o('N08', R, "    const peste = o.tip === 'tesire' && o.perna?.sens === 'ridicat' ? (o.perna.margine ?? 0)", "    const peste = o.tip === 'tesire' && o.perna?.sens === 'ridicat' ? 0", 'oracol', 'oracolul: perna fără bandă')
o('N09', R, "  if (forma.tip === 'bila') return d >= R ? R : Math.sqrt(d * (2 * R - d));", "  if (forma.tip === 'bila') return R;", 'oracol', 'raza la față a bilei: mereu R')
o('N10', D, "    const P = x.R + n.peste + MARJA_SCHELET;", "    const P = x.R + n.peste;", 'oracol', 'oracolul: fără 1 mm la conturul neprofil')
o('N11', D, "    const P = x.R + y.R + MARJA_SCHELET;", "    const P = 2 * x.R + MARJA_SCHELET;", 'oracol', 'candidații altor bucle cu freza candidatului judecat (mărunțișul 2)')
o('N12', R, "  return np.length ? { ...reg, neprofile: np } : reg;", "  return reg;", 'oracol', 'regiunea fără tăieturile neprofil')

SETURI = {
    'app': ['test/unit/cam.degajari.neprofil.test.ts'],
    'oracol': ['test/unit/cam.degajari.neprofil.test.ts', 'test/unit/cam.degajari.freze.test.ts'],
}
E2E = []
