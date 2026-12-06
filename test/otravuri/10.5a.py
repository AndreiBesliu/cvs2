# Lista de otrăvuri a feliei 10.5↑a (refolosirea profilului între copiile rigide; ADR 0183 §2), 06.12.2026, alese de autor:
# relația rigidă (oglinda, scara), garda conturului (punctele, bulge-ul, numărul vârfurilor), transformarea profilului
# (contururile trecerilor, sensul arcelor, punctul porțiunii neatinse), memoria care sare garda, legarea în lucrare (cheia cu
# parametrii, matricea elementului). Din recenzia 47661778360: F11 (matricea) și F12 (sensul arcului), cu proba care numără
# profilele refolosite. Centrul arcului nu e ținut (arcul e bulge-ul între două vârfuri, deci centrul vine din punctele
# transformate, F06), iar o operație care citește foaia nu trece prin memorie (doar profilul; F10 prinde cheia).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/cam/refolosire.ts'
J = 'src/cam/job.ts'

o('F01', R, "  if (!ortonormata || !(r.a * r.d - r.b * r.c > 0)) return null;", "  if (!ortonormata) return null;", 'trasee', 'oglinda trece drept rigidă')
o('F02', R, "  const ortonormata = Math.abs(r.a * r.a + r.b * r.b - 1) <= TOLERANTA_ROTIRE", "  const ortonormata = true || Math.abs(r.a * r.a + r.b * r.b - 1) <= TOLERANTA_ROTIRE", 'trasee', 'scara trece drept rigidă')
o('F03', R, "    if (!v1 || !v2 || v1.s.tip !== v2.s.tip || !aproape(aplica(r, v1.p), v2.p)) return false;", "    if (!v1 || !v2 || v1.s.tip !== v2.s.tip) return false;", 'trasee', 'garda nu judecă punctele')
o('F04', R, "    if (v1.s.tip === 'A' && v2.s.tip === 'A' && !(Math.abs(v1.s.bulge - v2.s.bulge) <= TOLERANTA_BULGE)) return false;\n", "", 'trasee', 'garda nu judecă bulge-ul')
o('F05', R, "  if (c1.inchis !== c2.inchis || c1.varfuri.length !== c2.varfuri.length) return false;", "  if (c1.inchis !== c2.inchis) return false;", 'trasee', 'garda nu judecă numărul vârfurilor')
o('F06', R, "    treceri: p.treceri.map((t) => ({ adancime: t.adancime, contururi: t.contururi.map(tr) })),", "    treceri: p.treceri,", 'trasee', 'trecerile nu se transformă')
o('F07', R, "    neatins: p.neatins.map((n) => ({ ...n, la: aplica(r, n.la) })),", "    neatins: p.neatins,", 'trasee', 'porțiunea neatinsă nu se mută')
o('F08', R, "      if (r && esteTransformat(t.c, c, r)) return profilTransformat(t.p, r);", "      if (r) return profilTransformat(t.p, r);", 'trasee', 'memoria sare garda conturului')
o('F10', J, "    return profilTinut ? profilTinut(`${u.piesa}\\u0000${u.nod}\\u0000${u.operatie}\\u0000${JSON.stringify(p)}`, u.matrice, conturDe(u), calcul) : calcul();",
  "    return profilTinut ? profilTinut(`${u.piesa}`, u.matrice, conturDe(u), calcul) : calcul();", 'trasee', 'cheia nu ține elementul, operația și parametrii')

o('F11', J, "    return profilTinut ? profilTinut(`${u.piesa}\\u0000${u.nod}\\u0000${u.operatie}\\u0000${JSON.stringify(p)}`, u.matrice, conturDe(u), calcul) : calcul();",
  "    return profilTinut ? profilTinut(`${u.piesa}\\u0000${u.nod}\\u0000${u.operatie}\\u0000${JSON.stringify(p)}`, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, conturDe(u), calcul) : calcul();",
  'trasee', 'matricea elementului lipsă: nicio copie mutată nu se mai refolosește')
o('F12', R, "    treceri: p.treceri.map((t) => ({ adancime: t.adancime, contururi: t.contururi.map(tr) })),",
  "    treceri: p.treceri.map((t) => ({ adancime: t.adancime, contururi: t.contururi.map(tr).map((c) => ({ ...c, varfuri: c.varfuri.map((v) => (v.s.tip === 'A' ? { ...v, s: { ...v.s, bulge: -v.s.bulge } } : v)) })) })),",
  'trasee', 'sensul arcelor inversat în copie')

SETURI = {
    'trasee': ['test/unit/trasee.transformare.test.ts'],
}
