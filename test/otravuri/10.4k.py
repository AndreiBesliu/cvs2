# Otrăvurile feliei 10.4↑k (unghiurile în Măsoară; ADR 0330, cererile owner-ului din 29.11.2026), alese de autor.
# Partea pură: setul „unit”. Legarea în unealtă: setul „e2e” (build înaintea fiecărei otrăvi).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/masuraUnghi.ts'
C = 'src/app/Cote.tsx'

o('U01', M, "  return (Math.atan2(Math.abs(u.x * v.y - u.y * v.x), u.x * v.x + u.y * v.y) * 180) / Math.PI;",
  "  return (Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y) * 180) / Math.PI;", 'unit', 'unghiul cu semn (negativ în sensul acelor de ceas)')
o('U02', M, "  return intre(minus(inainte, varf), minus(dupa, varf));", "  return intre(minus(varf, inainte), minus(dupa, varf));", 'unit', 'colțul: suplementul unghiului')
o('U03', M, "const dreapta = (s: Segment): boolean => s.tip === 'L' || (s.tip === 'A' && Math.abs(s.bulge) <= 1e-12);",
  "const dreapta = (s: Segment): boolean => s.tip !== 'C';", 'unit', 'un arc trece drept latură dreaptă')
o('U04', M, "const dreapta = (s: Segment): boolean => s.tip === 'L' || (s.tip === 'A' && Math.abs(s.bulge) <= 1e-12);",
  "const dreapta = (s: Segment): boolean => s.tip === 'L';", 'unit', 'arcul fără săgeată nu mai e latură dreaptă')
o('U05', M, "  if (!c.inchis && (k === 0 || k === n - 1)) return null;\n", "", 'unit', 'capătul unui contur deschis primește un colț')
o('U06', M, "  const kInainte = (k - 1 + n) % n, kDupa = (k + 1) % n;", "  const kInainte = (k + 1) % n, kDupa = (k - 1 + n) % n;", 'unit', 'vecinii colțului, pe dos')
o('U07', M, "  if (!a || !v || !b || !dreapta(a.s) || !dreapta(v.s)) return null;", "  if (!a || !v || !b || !dreapta(v.s)) return null;", 'unit',
  'latura dinaintea vârfului nu mai e cerută dreaptă')
o('U08', M, "  if (!a || !v || !b || !dreapta(a.s) || !dreapta(v.s)) return null;", "  if (!a || !v || !b || !dreapta(a.s)) return null;", 'unit',
  'latura de după vârf nu mai e cerută dreaptă')
o('U09', M, "  if (Math.abs(e1.x * e2.y - e1.y * e2.x) <= 1e-9 * l1 * l2) {", "  if (Math.abs(e1.x * e2.y - e1.y * e2.x) < 0) {", 'unit', 'laturile paralele nu mai sunt recunoscute')
o('U10', M, "    return { fel: 'paralele', distanta: Math.abs(d.x * e1.y - d.y * e1.x) / l1 };", "    return { fel: 'paralele', distanta: Math.abs(d.x * e1.y - d.y * e1.x) / l2 };", 'unit',
  'distanța dintre paralele, împărțită la lungimea celeilalte laturi')
o('U11', M, "    return { fel: 'paralele', distanta: Math.abs(d.x * e1.y - d.y * e1.x) / l1 };", "    return { fel: 'paralele', distanta: Math.hypot(d.x, d.y) };", 'unit',
  'distanța dintre paralele, luată între primele capete')
o('U12', M, "    if (departe(q) > 1e-9 * Math.max(1, departe(latura[0]), departe(latura[1]))) return q;\n", "    if (q) return q;\n", 'unit',
  'punctul din încrucișare nu mai ia semidreapta spre capătul laturii')
o('U13', M, "    return departe(latura[0]) >= departe(latura[1]) ? latura[0] : latura[1];", "    return departe(latura[0]) >= departe(latura[1]) ? latura[1] : latura[0];", 'unit',
  'din încrucișare, spre capătul mai apropiat')
o('U14', M, "  const linie = linieUnghiDinCursor(puncte, { x: (qa.x + qb.x) / 2, y: (qa.y + qb.y) / 2 });", "  const linie = linieUnghiDinCursor(puncte, qa);", 'unit',
  'linia cotei, din primul punct, nu din mijlocul celor două')
o('U15', M, "  const grade = intre(minus(qa, v), minus(qb, v));", "  const grade = intre(e1, e2);", 'unit', 'unghiul dintre laturi, fără partea în care s-a dat clic')

o('E01', C, "        setColtM(!s.masura ? coltLa(r.t) : null);", "        setColtM(null);", 'e2e', 'colțul de sub cursor nu se mai arată')
o('E02', C, "        setColtM(!s.masura ? coltLa(r.t) : null);", "        setColtM(coltLa(r.t));", 'e2e', 'colțul se arată și cu o măsură pusă')
o('E03', C, "        puneCota([varf, inainte, dupa], 'unghi', { d: s.distanta });", "        puneCota([inainte, varf, dupa], 'unghi', { d: s.distanta });", 'e2e',
  'cota colțului, cu vârful în alt punct')
o('E04', C, "        puneCota([varf, inainte, dupa], 'unghi', { d: s.distanta });\n", "", 'e2e', 'Enter pe un colț nu mai păstrează nimic')
o('E05', C, "        const lat = c.foaie === undefined ? laturaMasurii(w, tl) : null;", "        const lat = null;", 'e2e', 'clicul nu mai ține latura')
o('E06', C, "      if (tl?.fel === 'varf') return null;\n      const sub = segmentLa(w);\n      return sub?.fel === 'latura'", "      const sub = segmentLa(w);\n      return sub?.fel === 'latura'", 'e2e',
  'un clic într-un vârf ține una dintre laturile lui')
o('E07', C, "        setLaturaM(s.masura && !s.masura.b && s.masura.la && r.c.foaie === undefined ? laturaMasurii(inLume(e), r.t) : null);", "        setLaturaM(null);", 'e2e',
  'unghiul nu se mai vede la trecerea peste a doua latură')
o('E08', C, "                const linie = { d: Math.round(r.linie.d * 1000) / 1000, s1: r.linie.s1, s2: r.linie.s2 };",
  "                const linie = { d: Math.round(r.linie.d * 1000) / 1000, s1: -r.linie.s1, s2: r.linie.s2 };", 'e2e', 'cota păstrată măsoară sectorul de alături')
o('E09', C, "          {masura?.b && masura.la && masura.lb && intreM?.fel === 'unghi' ? (", "          {masura?.b && masura.la && masura.lb && intreM ? (", 'e2e',
  '„Păstrează unghiul” și la laturi paralele')
o('E10', C, "  if (!m.la || !a_doua || aceeasiLatura(m.la, a_doua)) return null;", "  if (!m.la || !a_doua) return null;", 'e2e', 'aceeași latură de două ori dă „paralele, la 0”')
o('E11', C, "data-testid=\"masura-jos\">{textLaturi ? `${textM} · ${textLaturi}` : textM}</span>", "data-testid=\"masura-jos\">{textM}</span>", 'e2e',
  'bara de jos nu mai spune unghiul dintre laturi')
o('E12', C, "  return `M${p1.x} ${p1.y} A${raza} ${raza} 0 0 ${orar} ${p2.x} ${p2.y}`;", "  return '';", 'e2e', 'arcul din colț nu se mai desenează')
o('E13', C, "        setMasura((m) => (!m || m.b ? { a: c, b: null, la: lat, lb: null } : { a: m.a, b: c, la: m.la, lb: lat }));",
  "        setMasura((m) => (!m || m.b ? { a: c, b: null, la: lat, lb: null } : { a: m.a, b: c, la: m.la, lb: m.la }));", 'e2e', 'a doua latură e luată drept prima')
o('E14', C, "    : intreM.fel === 'unghi' ? t('editare.cote.masura.intre-laturi', { v: scrieUnghi(intreM.grade, format) })",
  "    : intreM.fel === 'unghi' ? t('editare.cote.masura.intre-laturi', { v: scrieUnghi(180 - intreM.grade, format) })", 'e2e', 'cipul arată suplementul unghiului')

SETURI = {'unit': ['test/unit/cote.masura.unghi.test.ts']}
E2E = ['test/e2e/cote.masura.unghi.spec.ts']
