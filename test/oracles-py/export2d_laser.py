"""Oracolul independent al laserului ca export vectorial (ADR 0390, felia 17.D↑a): recitește `laser.dxf` (ezdxf) și
`laser.svg` (cititorul XML al lui Python) și le compară cu valorile pe hârtie ale corpusului laserului.

Corpusul e descris în `scripts/export2d-corpus.ts` (`CORPUS_LASER`); valorile de aici sunt scrise din descriere și din ADR
(straturile din rolul CNC, §2; culorile, §3; ordinea, §4), nu din codul aplicației (nimic din `src/`). Folosire:
`python test/oracles-py/export2d_laser.py <dosar>`; codul de ieșire 1 la orice abatere. Cere ezdxf 1.4.4
(`test/oracles-py/requirements.txt`).

Ce se judecă:
- straturile: doar GRAVARE (negru), MARCARE (albastru), TAIERE (roșu), cu culoarea exactă (DXF 420, SVG `stroke`) și ACI-ul
  cel mai apropiat (DXF 62: 7, 5, 1), diferite între ele; în SVG, grupurile în ordinea gravare, marcare, tăiere, iar fiecare
  formă își poartă culoarea stratului ei;
- formele: fiecare formă cu rol iese o dată, pe stratul ei, cu geometria de pe hârtie (centrul și raza cercurilor, colțurile
  dreptunghiurilor, colțurile rotunjite ale lui `q` cu bulge = tan 22,5°, capetele căilor deschise); un profil puțin adânc
  (3 pe foaia de 6) e pe MARCARE, iar unul prin foaie, chiar pe linie, și buzunarul prin foaie sunt pe TAIERE (felia 17.D↑a-2);
- absențele: găurirea (R3 în (130, 40)) și forma fără operație (R2 în (200, 150)) nu ies; nici conturul foii;
- ordinea tăierii: niciun contur tăiat, închis sau deschis, nu vine după unul care îl cuprinde (ce cade din piesă se taie
  întâi); fanta deschisă din ramă, scrisă după ea, vine înaintea ei; o cale deschisă care taie înăuntrul unui contur închis
  (intră din margine sau îl traversează cu ambele capete afară) vine înaintea lui (felia 17.D↑a-3): fanta din margine și
  traversa, scrise după ramă, și căile care pornesc chiar de pe latura de sus și din dreapta a ramei (recenzia 47599617696).
"""
import math
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

import ezdxf
import pymupdf

sys.stdout.reconfigure(encoding='utf-8')

TOL = 1e-9
H = 200.0  # înălțimea foii (300 × 200): SVG-ul are Y în jos, y' = H − y
probleme = []


def verifica(cond, mesaj):
    if not cond:
        probleme.append(mesaj)


def aproape(a, b, tol=TOL):
    return abs(a - b) <= tol


# Straturile și culorile, din ADR 0390 §3: tăierea roșie, marcarea albastră, gravarea neagră.
CULORI = {'GRAVARE': (0x000000, 7), 'MARCARE': (0x0000FF, 5), 'TAIERE': (0xFF0000, 1)}
ORDINE_STRATURI = ['GRAVARE', 'MARCARE', 'TAIERE']


def dreptunghi(x, y, w, h):
    return {(x, y), (x + w, y), (x + w, y + h), (x, y + h)}


# Formele de pe hârtie, pe straturi (din descrierea corpusului). Cercurile: (centrul, raza); dreptunghiurile: colțurile.
CERCURI = {
    'GRAVARE': [((110, 85), 6)],                       # rotund, buzunar puțin adânc
    'MARCARE': [],
    # gaura (interior), qg (interior, (160 + 50, 20 + 30)), gol (buzunar prin foaie)
    'TAIERE': [((50, 60), 10), ((210, 50), 5), ((240, 160), 5)],
}
DREPTUNGHIURI = {
    'GRAVARE': [dreptunghi(30, 80, 20, 10)],            # v, V-carve
    'MARCARE': [dreptunghi(60, 35, 20, 10)],            # treapta, profil exterior puțin adânc
    'TAIERE': [dreptunghi(90, 55, 30, 10), dreptunghi(20, 20, 120, 80)],  # fanta, rama
}
LINII = {
    'GRAVARE': [],
    'MARCARE': [((30, 30), (130, 30))],                 # linie, pe linie puțin adâncă
    # fanta2 (pe stânga), prin (pe linie prin foaie), margine (intră în ramă din margine), traversa (traversează rama), sus și
    # dreapta (pornesc chiar de pe latura de sus, respectiv din dreapta, a ramei)
    'TAIERE': [((95, 70), (125, 70)), ((150, 120), (290, 120)), ((0, 95), (40, 95)), ((5, 75), (150, 75)),
               ((100, 100), (100, 85)), ((140, 50), (125, 50))],
}
# Piesa concavă R, pusă în (160, 130): o crestătură în V din latura de sus până în (190, 160) (recenzia 47606396836), și tăietura
# pe linie prin foaie (210, 160) → (170, 160), cu capetele strict înăuntru, care atinge vârful crestăturii exact la mijloc.
CRESTATA = [(160, 130), (220, 130), (220, 190), (200, 190), (190, 160), (180, 190), (160, 190)]
# Piesele în S, puse în (20, 130), și oglinda ei, în (80, 130) (recenzia 47614420078): tăieturile pe linie prin foaie intră în
# piesă și apoi merg pe latura de la y = 155 (bucata dinăuntru are 2,5 mm), fiecare în sensul în care codul de dinainte greșea.
PIESA_S = [(20, 130), (45, 130), (45, 155), (70, 155), (70, 180), (20, 180)]
PIESA_O = [(80, 180), (105, 180), (105, 155), (130, 155), (130, 130), (80, 130)]
POLIGOANE = {'GRAVARE': [], 'MARCARE': [], 'TAIERE': [CRESTATA, PIESA_S, PIESA_O]}
LINII['TAIERE'] += [((210, 160), (170, 160)), ((42.5, 155), (67.5, 155)), ((127.5, 155), (102.5, 155))]
NUMAR = 22
# Căile deschise tăiate care intră în ramă, cu capătul (sau ambele capete) afară ori pe marginea ei: trebuie să vină înaintea ramei.
INTRA_IN_RAMA = [((0, 95), (40, 95)), ((5, 75), (150, 75)), ((100, 100), (100, 85)), ((140, 50), (125, 50))]
# Și tăietura prin vârful crestăturii și cele prin piesele în S: trebuie să vină înaintea piesei lor.
INTRA_IN_POLIGON = [(((210, 160), (170, 160)), CRESTATA), (((42.5, 155), (67.5, 155)), PIESA_S),
                    (((127.5, 155), (102.5, 155)), PIESA_O)]
Q = (160, 20, 100, 60, 5)                               # dreptunghiul rotunjit q: x, y, lățimea, înălțimea, raza
ABSENTE = [((130, 40), 3), ((200, 150), 2)]             # găurirea și forma fără operație


def cutie_q():
    x, y, w, h, _ = Q
    return (x, y, x + w, y + h)


def verifica_q_varfuri(varfuri, unde):
    """Dreptunghiul rotunjit: 8 vârfuri, 4 arce de 90° (bulge tan 22,5°, același semn), pe laturile cutiei."""
    x0, y0, x1, y1 = cutie_q()
    r = Q[4]
    verifica(len(varfuri) == 8, f'{unde}: q are {len(varfuri)} vârfuri, nu 8')
    arce = [b for (_, _, b) in varfuri if b != 0]
    verifica(len(arce) == 4, f'{unde}: q are {len(arce)} arce, nu 4')
    t = math.tan(math.pi / 8)
    verifica(all(aproape(abs(b), t, 1e-9) for b in arce) and len({b > 0 for b in arce}) == 1,
             f'{unde}: bulge-urile lui q nu sunt toate ±tan 22,5° cu același semn: {arce}')
    asteptate = {(x0 + r, y0), (x1 - r, y0), (x1, y0 + r), (x1, y1 - r), (x1 - r, y1), (x0 + r, y1), (x0, y1 - r), (x0, y0 + r)}
    gasite = {(round(px, 9), round(py, 9)) for (px, py, _) in varfuri}
    verifica(gasite == asteptate, f'{unde}: vârfurile lui q {sorted(gasite)} ≠ {sorted(asteptate)}')


def cutie_entitate(fel, date):
    if fel == 'cerc':
        (cx, cy), r = date
        return (cx - r, cy - r, cx + r, cy + r)
    xs = [p[0] for p in date]
    ys = [p[1] for p in date]
    return (min(xs), min(ys), max(xs), max(ys))


def cuprinde(a, b):
    """Cutia a o cuprinde strict pe b (formele corpusului nu se ating)."""
    return a[0] < b[0] and a[1] < b[1] and a[2] > b[2] and a[3] > b[3]


def segment_in_dreptunghi(p, q, c):
    """Segmentul pq are o bucată de lungime nenulă strict înăuntrul dreptunghiului c (Liang–Barsky, apoi mijlocul bucății)."""
    t0, t1 = 0.0, 1.0
    dx, dy = q[0] - p[0], q[1] - p[1]
    for (d, a, lo, hi) in ((dx, p[0], c[0], c[2]), (dy, p[1], c[1], c[3])):
        if d == 0:
            if not (lo < a < hi):
                return False
            continue
        u0, u1 = (lo - a) / d, (hi - a) / d
        t0, t1 = max(t0, min(u0, u1)), min(t1, max(u0, u1))
    if t1 - t0 <= 1e-12:
        return False
    m = (p[0] + dx * (t0 + t1) / 2, p[1] + dy * (t0 + t1) / 2)
    return c[0] < m[0] < c[2] and c[1] < m[1] < c[3]


def segment_in_cerc(p, q, c, r):
    """Segmentul pq trece pe la mai puțin de r de centrul c (are o bucată înăuntrul cercului)."""
    dx, dy = q[0] - p[0], q[1] - p[1]
    l2 = dx * dx + dy * dy
    t = 0.0 if l2 == 0 else max(0.0, min(1.0, ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / l2))
    return math.hypot(p[0] + t * dx - c[0], p[1] + t * dy - c[1]) < r - 1e-9


def in_poligon(m, pts):
    """Punctul m e strict înăuntrul poligonului (par-impar) și la peste 1e-6 de fiecare latură."""
    n = len(pts)
    for k in range(n):
        a, b = pts[k], pts[(k + 1) % n]
        dx, dy = b[0] - a[0], b[1] - a[1]
        l2 = dx * dx + dy * dy
        t = 0.0 if l2 == 0 else max(0.0, min(1.0, ((m[0] - a[0]) * dx + (m[1] - a[1]) * dy) / l2))
        if math.hypot(a[0] + t * dx - m[0], a[1] + t * dy - m[1]) <= 1e-6:
            return False
    inauntru = False
    for k in range(n):
        a, b = pts[k], pts[(k + 1) % n]
        if (a[1] > m[1]) != (b[1] > m[1]) and m[0] < a[0] + (m[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1]):
            inauntru = not inauntru
    return inauntru


def segment_in_poligon(p, q, pts, n=2000):
    """Segmentul pq are un punct strict înăuntrul poligonului: n puncte la distanțe egale, fără capete."""
    return any(in_poligon((p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n), pts) for k in range(1, n))


def taie_in(cale, forma):
    """Calea deschisă (puncte) taie înăuntrul formei închise: ('cerc', centrul, raza), ('dreptunghi', cutia) sau
    ('poligon', vârfurile)."""
    for p, q in zip(cale, cale[1:]):
        if forma[0] == 'cerc' and segment_in_cerc(p, q, forma[1], forma[2]):
            return True
        if forma[0] == 'dreptunghi' and segment_in_dreptunghi(p, q, forma[1]):
            return True
        if forma[0] == 'poligon' and segment_in_poligon(p, q, forma[1]):
            return True
    return False


def forma_inchisa(pts):
    """O polilinie dreaptă închisă: dreptunghiul (cutia lui) sau un poligon oarecare (vârfurile, fără cele repetate)."""
    pts = [p for k, p in enumerate(pts) if p != pts[k - 1]] if len(set(pts)) > 1 else list(pts)
    c = cutie_entitate('poli', pts)
    colturi = {(c[0], c[1]), (c[2], c[1]), (c[2], c[3]), (c[0], c[3])}
    return ('dreptunghi', c) if len(pts) == 4 and set(pts) == colturi else ('poligon', pts)


def verifica_ordinea_taierii(forme, unde):
    """`forme`, în ordinea fișierului: ('cerc', centrul, raza), ('dreptunghi', cutia), ('poligon', vârfurile) sau ('cale',
    punctele)."""
    cutie = lambda f: cutie_entitate('cerc', (f[1], f[2])) if f[0] == 'cerc' else f[1] if f[0] == 'dreptunghi' else cutie_entitate('poli', f[1])
    for i, a in enumerate(forme):
        for j in range(i):
            b = forme[j]
            if b[0] == 'cale':
                continue
            verifica(not cuprinde(cutie(b), cutie(a)), f'{unde}: conturul {j} (tăiat) îl cuprinde pe {i}, tăiat după el')
            if a[0] == 'cale':
                verifica(not taie_in(a[1], b), f'{unde}: calea deschisă {i} taie în conturul {j}, tăiat înaintea ei')
    # Martorul: căile din ramă chiar intră în ea, deci regula de mai sus le-a judecat.
    rama = ('dreptunghi', (20, 20, 140, 100))
    for l in INTRA_IN_RAMA:
        verifica(taie_in(list(l), rama), f'{unde}: judecata nu vede calea {l} intrând în ramă')
        k = [f[1] for f in forme if f[0] == 'cale'].count(list(map(tuple, l)))
        verifica(k == 1, f'{unde}: calea {l} apare de {k} ori printre cele tăiate')
    verifica(sum(1 for f in forme if f[0] == 'poligon') == 3, f'{unde}: piesele concave nu sunt printre cele tăiate, câte o dată')
    for l, poli in INTRA_IN_POLIGON:
        verifica(taie_in(list(l), ('poligon', poli)), f'{unde}: judecata nu vede calea {l} intrând în piesa concavă')
        k = [f[1] for f in forme if f[0] == 'cale'].count(list(map(tuple, l)))
        verifica(k == 1, f'{unde}: calea {l} apare de {k} ori printre cele tăiate')


def verifica_dxf(dosar):
    doc = ezdxf.readfile(f'{dosar}/laser.dxf')
    aud = doc.audit()
    verifica(len(aud.errors) == 0, f'laser.dxf: {len(aud.errors)} erori la audit')
    # ezdxf adaugă singur, la citire, stratul `Defpoints` (nu e în fișier).
    straturi = {l.dxf.name: l for l in doc.layers if l.dxf.name != 'Defpoints'}
    verifica(set(straturi) == {'0', *ORDINE_STRATURI}, f'laser.dxf: straturile {sorted(straturi)}')
    for n, (exacta, aci) in CULORI.items():
        l = straturi.get(n)
        if l is None:
            continue
        verifica(l.dxf.color == aci, f'laser.dxf: {n} are ACI {l.dxf.color}, nu {aci}')
        verifica(l.dxf.hasattr('true_color') and l.dxf.true_color == exacta,
                 f'laser.dxf: {n} are culoarea exactă {l.dxf.get("true_color")}, nu {exacta:#08x}')
    ent = list(doc.modelspace())
    # Ordinea: toată gravarea, apoi marcarea, apoi tăierea.
    ordine = [e.dxf.layer for e in ent]
    verifica(ordine == sorted(ordine, key=ORDINE_STRATURI.index), f'laser.dxf: straturile entităților nu sunt în ordine: {ordine}')
    for e in ent:
        verifica(e.dxf.layer in CULORI, f'laser.dxf: entitate pe stratul {e.dxf.layer}')
        verifica(e.dxf.get('color', 256) == 256, f'laser.dxf: entitatea {e.dxftype()} nu ia culoarea stratului')
    pe = {s: [e for e in ent if e.dxf.layer == s] for s in ORDINE_STRATURI}
    cercuri = {s: [((round(e.dxf.center.x, 9), round(e.dxf.center.y, 9)), round(e.dxf.radius, 9)) for e in pe[s] if e.dxftype() == 'CIRCLE']
               for s in ORDINE_STRATURI}
    poli = {s: [e for e in pe[s] if e.dxftype() == 'LWPOLYLINE'] for s in ORDINE_STRATURI}
    verifica(len(ent) == NUMAR, f'laser.dxf: {len(ent)} entități, nu {NUMAR}')
    for s in ORDINE_STRATURI:
        verifica(sorted(cercuri[s]) == sorted(CERCURI[s]), f'laser.dxf: cercurile pe {s}: {cercuri[s]} ≠ {CERCURI[s]}')
        drepte = [p for p in poli[s] if all(b == 0 for (_, _, _, _, b) in p.get_points('xyseb'))]
        inchise = [{(round(x, 9), round(y, 9)) for (x, y, *_r) in p.get_points('xyseb')} for p in drepte if p.closed]
        for d in DREPTUNGHIURI[s]:
            verifica(inchise.count(d) == 1, f'laser.dxf: dreptunghiul {sorted(d)} pe {s} apare de {inchise.count(d)} ori')
        for g in POLIGOANE[s]:
            verifica(inchise.count(set(g)) == 1, f'laser.dxf: poligonul {g} pe {s} apare de {inchise.count(set(g))} ori')
        verifica(len(inchise) == len(DREPTUNGHIURI[s]) + len(POLIGOANE[s]), f'laser.dxf: {len(inchise)} polilinii drepte închise pe {s}')
        deschise = [[(round(x, 9), round(y, 9)) for (x, y, *_r) in p.get_points('xyseb')] for p in drepte if not p.closed]
        verifica(sorted(deschise) == sorted([list(l) for l in LINII[s]]), f'laser.dxf: căile deschise pe {s}: {deschise}')
    q = [p for p in poli['TAIERE'] if any(b != 0 for (*_r, b) in p.get_points('xyseb'))]
    verifica(len(q) == 1 and q[0].closed, f'laser.dxf: q (rotunjit, închis) apare de {len(q)} ori')
    if q:
        verifica_q_varfuri([(x, y, b) for (x, y, _s, _e, b) in q[0].get_points('xyseb')], 'laser.dxf')
    # Absențele: nimic la găurire sau la forma fără operație.
    for (c, r) in ABSENTE:
        for s in ORDINE_STRATURI:
            verifica((c, r) not in cercuri[s], f'laser.dxf: cercul R{r} în {c} a ieșit pe {s}')
    # Ordinea tăierii, după formele tăiate, în ordinea fișierului (q, rotunjit, după cutia lui: nicio cale nu trece pe lângă el).
    forme = []
    for e in pe['TAIERE']:
        if e.dxftype() == 'CIRCLE':
            forme.append(('cerc', (e.dxf.center.x, e.dxf.center.y), e.dxf.radius))
        else:
            pts = [(round(x, 9), round(y, 9)) for (x, y, *_r) in e.get_points('xyseb')]
            if any(b != 0 for (*_r, b) in e.get_points('xyseb')):
                forme.append(('dreptunghi', cutie_q()))
            elif e.closed:
                forme.append(forma_inchisa(pts))
            else:
                forme.append(('cale', pts))
    verifica_ordinea_taierii(forme, 'laser.dxf')
    return len(ent)


NUM = re.compile(r'-?\d+(?:\.\d+)?')


def puncte_cale(d):
    """Punctele unei căi din linii (M, L, Z): (x, y) cu Y întors înapoi."""
    verifica(re.fullmatch(r'[MLZ0-9.\- ]+', d) is not None, f'laser.svg: calea {d!r} are altceva decât linii')
    v = [float(x) for x in NUM.findall(d)]
    return [(v[k], H - v[k + 1]) for k in range(0, len(v) - 1, 2)]


def verifica_svg(dosar):
    rad = ET.parse(f'{dosar}/laser.svg').getroot()
    ns = '{http://www.w3.org/2000/svg}'
    verifica(rad.get('width') == '300mm' and rad.get('height') == '200mm', f'laser.svg: mărimea {rad.get("width")} × {rad.get("height")}')
    grupuri = [g for g in rad if g.tag == f'{ns}g']
    verifica([g.get('id') for g in grupuri] == ORDINE_STRATURI, f'laser.svg: grupurile {[g.get("id") for g in grupuri]}')
    culori = set()
    n = 0
    forme_taiere = []
    for g in grupuri:
        s = g.get('id')
        if s not in CULORI:
            continue
        culoare = '#%06x' % CULORI[s][0]
        culori.add(g.get('stroke'))
        verifica(g.get('stroke') == culoare and g.get('fill') == 'none', f'laser.svg: {s} are stroke {g.get("stroke")}, fill {g.get("fill")}')
        cercuri = []
        cai = []
        for el in g:
            n += 1
            verifica(el.get('stroke') == culoare, f'laser.svg: o formă din {s} are stroke {el.get("stroke")}, nu {culoare}')
            verifica(el.get('fill') in (None, 'none'), f'laser.svg: o formă din {s} e umplută')
            if el.tag == f'{ns}circle':
                c = ((float(el.get('cx')), H - float(el.get('cy'))), float(el.get('r')))
                cercuri.append(c)
                if s == 'TAIERE':
                    forme_taiere.append(('cerc', c[0], c[1]))
            elif el.tag == f'{ns}path':
                cai.append(el.get('d'))
                if s == 'TAIERE':
                    d = el.get('d')
                    if 'A' in d:
                        forme_taiere.append(('dreptunghi', cutie_q()))
                    elif 'Z' in d:
                        forme_taiere.append(forma_inchisa([(round(x, 9), round(y, 9)) for (x, y) in puncte_cale(d)]))
                    else:
                        forme_taiere.append(('cale', puncte_cale(d)))
            else:
                verifica(False, f'laser.svg: element {el.tag} în {s}')
        verifica(sorted(cercuri) == sorted([((float(x), float(y)), float(r)) for ((x, y), r) in CERCURI[s]]),
                 f'laser.svg: cercurile pe {s}: {cercuri}')
        drepte = [p for p in cai if 'A' not in p]
        deschise = sorted(puncte_cale(p) for p in drepte if 'Z' not in p)
        verifica(deschise == sorted([[tuple(map(float, q)) for q in l] for l in LINII[s]]), f'laser.svg: căile deschise pe {s}: {deschise}')
        colturi = [{(round(x, 9), round(y, 9)) for (x, y) in puncte_cale(p)} for p in drepte if 'Z' in p]
        verifica(len(colturi) == len(DREPTUNGHIURI[s]) + len(POLIGOANE[s]), f'laser.svg: {len(colturi)} căi drepte închise pe {s}')
        for g in POLIGOANE[s]:
            verifica(colturi.count({(float(x), float(y)) for (x, y) in g}) == 1, f'laser.svg: poligonul {g} pe {s}')
        for d in DREPTUNGHIURI[s]:
            verifica(colturi.count({(float(x), float(y)) for (x, y) in d}) == 1, f'laser.svg: dreptunghiul {sorted(d)} pe {s}')
        arce = [p for p in cai if 'A' in p]
        if s == 'TAIERE':
            verifica(len(arce) == 1 and arce[0].count('A') == 4 and arce[0].endswith('Z'), f'laser.svg: q are căile {arce}')
            if arce:
                raze = [float(x) for x in re.findall(r'A(-?[\d.]+) ', arce[0])]
                verifica(raze == [5.0] * 4, f'laser.svg: razele colțurilor lui q {raze}')
        else:
            verifica(arce == [], f'laser.svg: arce pe {s}: {arce}')
    verifica(len(culori) == 3, f'laser.svg: culorile straturilor nu sunt diferite: {culori}')
    verifica(n == NUMAR, f'laser.svg: {n} forme, nu {NUMAR}')
    verifica_ordinea_taierii(forme_taiere, 'laser.svg')
    for ((cx, cy), r) in ABSENTE:
        verifica(f'cx="{cx}" cy="{int(H - cy)}" r="{r}"' not in ET.tostring(rad, encoding='unicode'), f'laser.svg: cercul R{r} în ({cx}, {cy}) a ieșit')
    return n


PT = 72 / 25.4      # punctele într-un mm
HAIRLINE_PT = 0.072  # linia „hairline” a driverelor de imprimare: 0,001″ = 0,072 pt (ADR 0391 §2)


def grupuri_svg(rad):
    ns = '{http://www.w3.org/2000/svg}'
    return {g.get('id'): g for g in rad if g.tag == f'{ns}g'}


def verifica_profiluri(dosar):
    """Profilurile programelor (ADR 0391): Glowforge (SVG, gravarea umplută), driverele de imprimare (PDF, hairline, umplerea),
    LaserGRBL (câte un fișier pe strat). Valorile pe hârtie sunt ale corpusului (CERCURI, DREPTUNGHIURI, POLIGOANE)."""
    intreg = grupuri_svg(ET.parse(f'{dosar}/laser.svg').getroot())
    gravari = len(CERCURI['GRAVARE']) + len(DREPTUNGHIURI['GRAVARE']) + len(POLIGOANE['GRAVARE'])
    # Glowforge: câte o cale umplută par-impar pe fiecare operație a gravării (ADR 0391 §5); în corpus, cercul și dreptunghiul
    # sunt operații diferite (buzunarul și V-carve-ul), deci două căi, câte o sub-cale fiecare. Marcarea și tăierea, liniile
    # fișierului întreg.
    gf = grupuri_svg(ET.parse(f'{dosar}/laser-glowforge.svg').getroot())
    verifica(list(gf) == ORDINE_STRATURI, f'laser-glowforge.svg: grupurile {list(gf)}')
    g = list(gf['GRAVARE'])
    verifica(len(g) == gravari, f'laser-glowforge.svg: {len(g)} căi pe gravare, nu {gravari} (una pe operație)')
    sub = []
    for el in g:
        verifica((el.get('fill'), el.get('fill-rule'), el.get('stroke')) == ('#000000', 'evenodd', 'none'),
                 f'laser-glowforge.svg: gravarea are fill {el.get("fill")}, fill-rule {el.get("fill-rule")}, stroke {el.get("stroke")}')
        s1 = ['M' + x for x in el.get('d', '').split('M') if x]
        verifica(len(s1) == 1, f'laser-glowforge.svg: o operație cu o singură formă are {len(s1)} sub-căi')
        sub += s1
    if g:
        verifica(len(sub) == gravari and all(x.endswith('Z') for x in sub), f'laser-glowforge.svg: sub-căile gravării {sub}')
        for ((cx, cy), r) in CERCURI['GRAVARE']:
            cerc = f'M{cx + r} {int(H - cy)}A{r} {r} 0 1 0 {cx - r} {int(H - cy)}A{r} {r} 0 1 0 {cx + r} {int(H - cy)}Z'
            verifica(cerc in sub, f'laser-glowforge.svg: cercul R{r} în ({cx}, {cy}) lipsește din gravare')
        drepte = [{(round(x, 9), round(y, 9)) for (x, y) in puncte_cale(x)} for x in sub if 'A' not in x]
        for d in DREPTUNGHIURI['GRAVARE']:
            verifica(drepte.count({(float(x), float(y)) for (x, y) in d}) == 1, f'laser-glowforge.svg: dreptunghiul {sorted(d)} din gravare')
    for s in ('MARCARE', 'TAIERE'):
        verifica(ET.tostring(gf[s]) == ET.tostring(intreg[s]), f'laser-glowforge.svg: {s} nu e cel al fișierului întreg')
    # Driverele de imprimare, prin PyMuPDF: linii hairline pe marcare și tăiere, o umplere par-impar pe gravare.
    pagina = pymupdf.open(f'{dosar}/laser-imprimanta.pdf')[0]
    desene = pagina.get_drawings()
    pe = {s: [x for x in desene if x.get('layer') == s] for s in ORDINE_STRATURI}
    verifica(len(desene) == sum(len(x) for x in pe.values()), 'laser-imprimanta.pdf: un desen în afara straturilor laserului')
    for s, rgb in (('MARCARE', (0.0, 0.0, 1.0)), ('TAIERE', (1.0, 0.0, 0.0))):
        verifica(len(pe[s]) == len(list(intreg[s])), f'laser-imprimanta.pdf: {len(pe[s])} linii pe {s}, nu {len(list(intreg[s]))}')
        for x in pe[s]:
            verifica(x['type'] == 's' and tuple(x['color']) == rgb and abs(x['width'] - HAIRLINE_PT) < 1e-6,
                     f'laser-imprimanta.pdf: pe {s}, {x["type"]} {x.get("color")} de {x.get("width")} pt')
    f = pe['GRAVARE']
    verifica(len(f) == gravari, f'laser-imprimanta.pdf: {len(f)} desene pe gravare, nu {gravari} umpleri (una pe operație)')
    for x in f:
        verifica(x['type'] == 'f' and tuple(x['fill']) == (0.0, 0.0, 0.0) and x['even_odd'] is True,
                 f'laser-imprimanta.pdf: gravarea e {x["type"]}, {x.get("fill")}, par-impar {x.get("even_odd")}')
    pe_x = sorted(margini_x(x) for x in f)
    hartie = sorted([(cx - r, cx + r) for ((cx, _), r) in CERCURI['GRAVARE']]
                    + [(min(p[0] for p in d), max(p[0] for p in d)) for d in DREPTUNGHIURI['GRAVARE']])
    verifica(len(pe_x) == len(hartie) and all(aproape(a[0], b[0], 0.01) and aproape(a[1], b[1], 0.01) for a, b in zip(pe_x, hartie)),
             f'laser-imprimanta.pdf: umplerile pe x {pe_x}, nu {hartie}')
    # LaserGRBL: câte un fișier pe strat, în ordinea laserului, fiecare cu stratul lui din fișierul întreg.
    with zipfile.ZipFile(f'{dosar}/laser-lasergrbl.zip') as z:
        nume = z.namelist()
        verifica(nume == [f'{k + 1}-{s}.svg' for k, s in enumerate(ORDINE_STRATURI)], f'laser-lasergrbl.zip: {nume}')
        verifica(all(i.compress_type == zipfile.ZIP_STORED for i in z.infolist()), 'laser-lasergrbl.zip: o intrare comprimată')
        forme = 0
        for k, s in enumerate(ORDINE_STRATURI):
            if f'{k + 1}-{s}.svg' not in nume:
                continue
            g = grupuri_svg(ET.fromstring(z.read(f'{k + 1}-{s}.svg')))
            verifica(list(g) == [s] and ET.tostring(g[s]) == ET.tostring(intreg[s]), f'laser-lasergrbl.zip: {k + 1}-{s}.svg are {list(g)}')
            forme += len(list(g.get(s, [])))
        verifica(forme == NUMAR, f'laser-lasergrbl.zip: {forme} forme, nu {NUMAR}')
    return len(desene)


def margini_x(desen):
    """Marginile pe x ale unui desen PyMuPDF, în mm, pe curbele lui eșantionate (cutia PyMuPDF e a poligonului de control, iar
    la un cerc din curbe Bézier iese mai lată decât cercul)."""
    xs = []
    for it in desen['items']:
        if it[0] == 'l':
            xs += [it[1].x, it[2].x]
        elif it[0] == 'c':
            p0, p1, p2, p3 = it[1], it[2], it[3], it[4]
            for k in range(101):
                t = k / 100
                xs.append((1 - t) ** 3 * p0.x + 3 * (1 - t) ** 2 * t * p1.x + 3 * (1 - t) * t * t * p2.x + t ** 3 * p3.x)
        elif it[0] == 're':
            xs += [it[1].x0, it[1].x1]
    return (round(min(xs) / PT, 4), round(max(xs) / PT, 4))


def in_umplere(d, x, y):
    """Punctul (x, y) al foii e în umplerea par-impar a căii SVG `d`: numărul sub-căilor care îl cuprind e impar. Sub-căile sunt
    poligoane (M, L, Z) sau cercuri scrise ca două arce (M x0 y0 A r r …): centrul e (x0 − r, y0)."""
    py = H - y
    n = 0
    for sc in ['M' + t for t in d.split('M') if t]:
        v = [float(t) for t in NUM.findall(sc)]
        if 'A' in sc:
            r = v[2]
            n += (x - (v[0] - r)) ** 2 + (py - v[1]) ** 2 < r * r
            continue
        pts = [(v[k], v[k + 1]) for k in range(0, len(v) - 1, 2)]
        c = False
        for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
            if (ay > py) != (by > py) and x < ax + (py - ay) * (bx - ax) / (by - ay):
                c = not c
        n += c
    return n % 2 == 1


def verifica_suprapuse(dosar):
    """Două operații de gravare suprapuse (ADR 0391 §5, recenzia 47633004840), pe hârtie din descrierea corpusului: buzunarul pe
    dreptunghiul 40 × 30 în (10, 10), cu insula R5 în (30, 25), și V-carve-ul pe dreptunghiul 8 × 6 în (14, 14). Ce se gravează
    e unirea umplerilor: buzunarul fără insulă, cu V-carve-ul tot înăuntru; nicio umplere nu le anulează pe celelalte."""
    gf = grupuri_svg(ET.parse(f'{dosar}/laser-suprapuse-glowforge.svg').getroot())
    g = list(gf.get('GRAVARE', []))
    verifica(len(g) == 2, f'laser-suprapuse-glowforge.svg: {len(g)} căi pe gravare, nu 2 (una pe operație)')
    cai = [el.get('d', '') for el in g]
    for el in g:
        verifica(el.get('fill-rule') == 'evenodd' and el.get('stroke') == 'none', 'laser-suprapuse-glowforge.svg: o cale fără umplere par-impar')
    # Punctele de pe hârtie: centrul V-carve-ului (18, 17) și un colț al lui (14.5, 14.5), buzunarul liber (40, 35) și (11, 39),
    # gravate; centrul insulei (30, 25) și afara buzunarului (60, 30), negravate.
    for (x, y), da in (((18, 17), True), ((14.5, 14.5), True), ((40, 35), True), ((11, 39), True), ((30, 25), False), ((60, 30), False)):
        verifica(any(in_umplere(d, x, y) for d in cai) == da, f'laser-suprapuse-glowforge.svg: ({x}, {y}) {"negravat" if da else "gravat"}')
    pagina = pymupdf.open(f'{dosar}/laser-suprapuse-imprimanta.pdf')[0]
    f = [x for x in pagina.get_drawings() if x.get('layer') == 'GRAVARE']
    verifica(len(f) == 2 and all(x['type'] == 'f' and x['even_odd'] is True for x in f),
             f'laser-suprapuse-imprimanta.pdf: {len(f)} umpleri pe gravare, nu 2 par-impar')
    cutii = sorted(margini_x(x) for x in f)
    verifica(cutii == [(10.0, 50.0), (14.0, 22.0)], f'laser-suprapuse-imprimanta.pdf: umplerile pe x {cutii}')
    return len(cai)


def main(dosar):
    n_dxf = verifica_dxf(dosar)
    n_svg = verifica_svg(dosar)
    n_pdf = verifica_profiluri(dosar)
    n_sup = verifica_suprapuse(dosar)
    if probleme:
        print('LASERUL: abateri față de hârtie:')
        for x in probleme:
            print('  -', x)
        sys.exit(1)
    print(f'laserul: DXF {n_dxf} entități și SVG {n_svg} forme, pe 3 straturi (gravare, marcare, tăiere), toate cât pe hârtie; '
          f'tăierea dinăuntru în afară (ezdxf {ezdxf.__version__}); profilurile Glowforge, driverele ({n_pdf} desene în PDF, '
          f'PyMuPDF {pymupdf.__version__}) și LaserGRBL, cât pe hârtie; gravarea suprapusă în {n_sup} umpleri, fără găuri')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.tmp/export2d')
