# Lista de otrăvuri a feliei 21.E↑-4 (după recenzia lui 21.E↑-3; ADR 0380 §2, granițele, și §5, costul), 27.12.2026, alese
# de autor: suprapunerea domeniilor (cât rotunjirea), partea bucății vecine în suprapunere, domeniul arcului (zona capetelor),
# arcele în arbore, sortarea candidaților, tablourile buclei pe celule, în `src/relief/vectori.ts`; și oracolul
# (`test/oracles/reliefVectori.ts`): par-impar semideschis la capetele arcelor, suprapunerea lui, partea bucății vecine.
# Prinse de `relief.vectori.granite.test.ts` (pereții de dincolo de capete, chiar în suprapunere, capătul drept, par-impar,
# capetele lângă arce, costul pe arce dese) și de probele de dinainte (`relief.vectori.parte.test.ts`). Plus un martor.
# H30–H41, după a doua recenzie (pe 7dd705a0c): pragul regulii vecinei (doar dincolo de rotunjire), otrăvurile scăpate atunci
# (Q01, Q05, Q06, Q08, Q11), sortarea prin inserție a puținilor candidați.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/relief/vectori.ts'
OR = 'test/oracles/reliefVectori.ts'

o('H00', V, "  // Pe o parte, la o cale deschisă: celula e strict (peste rotunjire)",
  "  // Pe o parte, la o cale deschisă:  celula e strict (peste rotunjire)", 'granite',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')

# ---- Partea bucății vecine, în suprapunere ----
o('H01', V, "    if (dorita === 0 || k < 0 || k >= nl) return false;", "    if (true) return false;", 'granite',
  'fără partea bucății vecine: banda umple, în suprapunere, celule de partea greșită a vecinei (pereții recenziei)')
o('H02', V, "    return lat * dorita < -zero;", "    return lat * dorita > zero;", 'granite',
  'partea bucății vecine întoarsă: banda se oprește tocmai de partea bună')
o('H03', V, "!(sb > zero ? gresit(li + 1, x, y) : sa < -zero && gresit(li - 1, x, y))",
  "!(sb > zero ? gresit(li - 1, x, y) : sa < -zero && gresit(li + 1, x, y))", 'granite',
  'la o latură, vecina de la capăt și cea de la început inversate')
o('H04', V, "zonaArc(l, vx, vy, zero) === 2 && gresit(li + z, x, y)", "zonaArc(l, vx, vy, zero) === 2 && gresit(li - z, x, y)", 'granite',
  'la un arc, vecina de la capăt și cea de la început inversate')

# ---- Domeniul arcului ----
o('H05', V, "    if (s < -e || f < -e) return 2;", "    if (s < -e && f < -e) return 2;", 'toate',
  'arcul mai mic de 180° acoperă și dincolo de raza unui capăt, cât timp e de partea bună a celeilalte')
o('H06', V, "  return laStart === tr ? -1 : 1;", "  return laStart === tr ? 1 : -1;", 'granite',
  'zona de dincolo de capătul arcului luată drept cea dinaintea începutului')

# ---- Suprapunerea ----
o('H07', V, "const SUPRAPUNERE = 4;", "const SUPRAPUNERE = 6;", 'granite',
  'suprapunerea mai mare decât 4 rotunjiri: banda trece de un capăt drept (coloana de la 5,5 rotunjiri se umple)')

# ---- Arborele: arcele, sortarea, tablourile ----
o('H08', V, "      if (!(dorita !== 0 && lat * dorita < -tol) && peArc(l, vx, vy, tol)) m = lat < 0 ? -lat : lat;",
  "      if (!(dorita !== 0 && lat * dorita < -tol)) m = lat < 0 ? -lat : lat;", 'granite',
  'banda unui arc dată oricărui bloc lângă cercul lui (costul pe arce dese: 416 de laturi pe celulă)')
o('H09', V, "      if (!(dorita !== 0 && lat * dorita < -tol) && peArc(l, vx, vy, tol)) m = lat < 0 ? -lat : lat;",
  "      if (!(dorita !== 0 && lat * dorita < -tol) && peArc(l, vx, vy, 0)) m = lat < 0 ? -lat : lat;", 'toate',
  'domeniul arcului, în arbore, fără blocul: blocurile de lângă razele capetelor pierd banda')
o('H10', V, "    CHEI.subarray(0, n).sort();", "    CHEI.subarray(0, n);", 'toate',
  'candidații nesortați: oprirea pe celulă sare o parte mai apropiată')
o('H11', V, "BITI[w] = (BITI[w]! & 0xffff0000) | a;", "BITI[w] = BITI[w]! & 0xffff0000;", 'toate',
  'numărul candidatului pierdut din cheie: toate celulele judecă doar primul candidat')
o('H12', V, "const JOS = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1 ? 0 : 1;",
  "const JOS = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1 ? 1 : 0;", 'toate',
  'cuvântul de jos al cheii luat greșit: numărul scris în biții de sus ai mantisei, ordinea doar aproape crescătoare (cu pana la '
  '6 % relativ). Scăpase la prima rulare (oprirea are marjă, iar probele pe hărți n-o simt); prinsă de proba ordinii, adăugată')
o('H13', V, "const ARC = Uint8Array.from(ls, (l) => (l.arc ? 1 : 0))", "const ARC = Uint8Array.from(ls, (l) => (l.arc ? 0 : 0))", 'toate',
  'arcele judecate ca laturi în bucla pe celule')
o('H14', V, "COLT = Uint8Array.from(colt, (v) => (v ? 1 : 0));", "COLT = Uint8Array.from(colt, (v) => (v ? 0 : 0));", 'toate',
  'vârfurile în colț judecate ca rotunjite în bucla pe celule')
o('H15', V, "cr = ix * py - iy * px, acr", "cr = iy * py - ix * px, acr", 'toate',
  'partea și distanța la latură, din tangenta greșită')

# ---- Oracolul ----
o('H20', OR, "    const gresit = dorita !== 0 && dincolo > zero && vecin >= 0", "    const gresit = false && dorita !== 0 && dincolo > zero && vecin >= 0", 'granite',
  'oracolul: fără partea bucății vecine (ar umple pereții în suprapunere, ca și codul otrăvit)')
o('H21', OR, "  return Math.sign(b.arc.sw) * (b.arc.r - Math.hypot(", "  return -Math.sign(b.arc.sw) * (b.arc.r - Math.hypot(", 'granite',
  'oracolul: partea față de un arc vecin întoarsă')
o('H22', OR, "const SUPRAPUNERE_O = 4;", "const SUPRAPUNERE_O = 6;", 'granite',
  'oracolul: suprapunerea mai mare decât 4 rotunjiri')
o('H23', OR, "      if (s > 1e-12 && s < aw - 1e-12) rupturi.push(s);", "      if (false) rupturi.push(s);", 'granite',
  'oracolul par-impar: arcul nedespărțit în bucăți monotone pe Y (un arc care urcă și coboară, numărat o dată)')
o('H24', OR, "      const [ax, ay] = k === 0 ? [b.ax, b.ay] : punct(s0),", "      const [ax, ay] = punct(s0),", 'granite',
  'oracolul par-impar: capătul de început al arcului din trigonometrie, nu vârful căii (rândul prin el, numărat altfel decât latura vecină)')


# ---- A doua recenzie a lui 21.E↑-4 (pe 7dd705a0c): pragul regulii vecinei, otrăvurile scăpate atunci (Q01, Q05, Q06, Q08, Q11)
o('H30', V, "const SUPRAPUNERE = 4;", "const SUPRAPUNERE = 1;", 'granite',
  'suprapunerea doar cât o rotunjire (Q01; înainte legată doar de sus): prinsă de capătul drept la 2,5 rotunjiri, plin')
o('H31', V, "              const z = zonaArc(l, vx, vy, ovl);", "              const z = zonaArc(l, vx, vy, 0);", 'granite',
  'banda arcului fără suprapunere (Q05): goluri pe razele capetelor care trec prin centre de celule')
o('H32', V, "if (b.arc) { const vx = x - b.cx, vy = y - b.cy; lat = (b.trig ? 1 : -1) * (b.r",
  "if (b.arc) { const vx = x - b.cx, vy = y - b.cy; lat = (1) * (b.r", 'granite',
  'partea față de arcul vecin fără sensul lui (Q06): cu un arc vecin orar, peretele revine (19 celule)')
o('H33', V, "    laStart = s > f;", "    laStart = s < f;", 'granite',
  'zona arcului mai mare de 180° cu capetele inversate (Q08): un asemenea arc care se termină în suprapunere umple peretele')
o('H34', V, "return Math.sqrt(ex * ex + ey * ey) <= distanta(l, x, y) + SUPRAPUNERE * zero;",
  "return Math.sqrt(ex * ex + ey * ey) <= distanta(l, x, y);", 'granite',
  'capătul arcului fără suprapunere (Q11): goluri pe razele capetelor care trec prin centre de celule')
o('H35', V, "!(sb > zero ? gresit(li + 1, x, y) : sa < -zero && gresit(li - 1, x, y))",
  "!(sb > 0 ? gresit(li + 1, x, y) : sa < 0 && gresit(li - 1, x, y))", 'granite',
  'pragul nou, la latură: regula vecinei și în rotunjire (regresia recenziei: celulele chiar pe normala capătului, goale)')
o('H36', V, "!(z !== 0 && zonaArc(l, vx, vy, zero) === 2 && gresit(li + z, x, y))", "!(z !== 0 && gresit(li + z, x, y))", 'granite',
  'pragul nou, la arc: regula vecinei și pe raza capătului')
o('H37', V, "!(sb > zero ? gresit(li + 1, x, y) : sa < -zero && gresit(li - 1, x, y))", "!(sb > ovl ? gresit(li + 1, x, y) : sa < -ovl && gresit(li - 1, x, y))", 'granite',
  'pragul nou, la latură, cât toată suprapunerea: regula vecinei nu se mai aplică (pereții recenziei lui 21.E↑-3 revin)')
o('H38', V, "zonaArc(l, vx, vy, zero) === 2 && gresit", "zonaArc(l, vx, vy, ovl) === 2 && gresit", 'granite',
  'pragul nou, la arc, cât toată suprapunerea: regula vecinei nu se mai aplică după un arc')
o('H39', OR, "    const gresit = dorita !== 0 && dincolo > zero && vecin >= 0", "    const gresit = dorita !== 0 && vecin >= 0", 'granite',
  'oracolul: regula vecinei și în rotunjire (ca regresia codului)')
o('H40', OR, "    const gresit = dorita !== 0 && dincolo > zero && vecin >= 0", "    const gresit = dorita !== 0 && dincolo > 4 * zero && vecin >= 0", 'granite',
  'oracolul: pragul regulii vecinei cât toată suprapunerea')
o('H41', V, "      while (b >= 0 && margini[ORD[b]!]! > m) { ORD[b + 1] = ORD[b]!; b--; }",
  "      while (b >= 0 && margini[ORD[b]!]! < m) { ORD[b + 1] = ORD[b]!; b--; }", 'granite',
  'sortarea prin inserție a puținilor candidați, descrescătoare')

# ---- Seturile ----
SETURI = {
    'granite': ['test/unit/relief.vectori.granite.test.ts'],
    'toate': ['test/unit/relief.vectori.granite.test.ts', 'test/unit/relief.vectori.parte.test.ts'],
}
