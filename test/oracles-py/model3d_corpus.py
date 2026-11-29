"""Corpusul independent al modelelor 3D (ADR 0350, răspunsul 5a; ADR 0351): fișiere STL scrise aici, octet cu octet, cu
valorile lor pe hârtie, și `trimesh` ca al doilea martor.

Ce face:
- scrie fișierele (binar și ASCII; cu „solid” în antetul binar; cu triunghiuri degenerate și nefinite; în inch; cele
  refuzate), cu `struct`, fără nicio bibliotecă;
- calcula aici, a treia oară (după oracolul TypeScript și după aplicație), rețeaua canonică și amprenta ei (ADR 0351 §1):
  Float32, −0 făcut 0, fără triunghiurile nefinite sau degenerate, „CVM1” + numărul + numerele, SHA-256;
- recitește fiecare fișier cu `trimesh` (fără prelucrare) și cere cutia, aria și volumul de pe hârtie;
- pentru fiecare așezare (ADR 0351 §2) construiește matricea cu `trimesh.transformations`, o aplică rețelei și scrie mărimea
  cutiei și puncte de pe suprafața așezată (`trimesh.triangles.barycentric_to_points`): câmpul conservativ al aplicației
  nu are voie să fie sub niciunul dintre ele.

Folosire: `python -I -X utf8 test/oracles-py/model3d_corpus.py [--verifica]` (trimesh și numpy, din
`test/oracles-py/requirements.txt`). Scrie `test/fixtures/model3d/`; fișierele se comit, iar proba unitară le citește
(`test/unit/model3d.corpus.test.ts`). `--verifica` (în CI) nu scrie nimic: reface totul în memorie și cere aceiași octeți
în fișierele STL și aceleași valori (la 1e-7) în `asteptat.json`.
"""
import hashlib
import io
import json
import math
import os
import struct
import sys

import numpy as np
import trimesh
from trimesh import transformations as tf

sys.stdout.reconfigure(encoding='utf-8')
AICI = os.path.dirname(os.path.abspath(__file__))
IESIRE = os.path.normpath(os.path.join(AICI, '..', 'fixtures', 'model3d'))
VERIFICA = '--verifica' in sys.argv

# ── Formele, ca liste de triunghiuri (9 numere fiecare) ─────────────────────────────────────────────────────────────────


def cutie(x0, y0, z0, x1, y1, z1):
    """12 triunghiuri, cu normalele în afară."""
    p = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    fete = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    t = []
    for a, b, c, d in fete:
        t.append(p[a] + p[b] + p[c])
        t.append(p[a] + p[c] + p[d])
    return t


def tetraedru(a, b, c):
    """Colțul (0, 0, 0), cu muchiile a, b, c pe axe; normalele în afară."""
    o, x, y, z = (0.0, 0.0, 0.0), (a, 0.0, 0.0), (0.0, b, 0.0), (0.0, 0.0, c)
    return [o + y + x, o + x + z, o + z + y, x + y + z]


def trepte(n, latura, pas, inaltime):
    """Terase pătrate concentrice: terasa k (1 … n) e o cutie de la 0 la k · inaltime, cu latura micșorată cu 2 · pas."""
    t = []
    for k in range(1, n + 1):
        a = (k - 1) * pas
        t += cutie(a, a, 0.0, latura - a, latura - a, k * inaltime)
    return t


def semisfera(raza, cx, cy, paralele, meridiane):
    """Semisfera închisă (cu bază), cu vârfurile rotunjite la miimi: aceiași octeți pe orice bibliotecă de matematică."""
    def p(i, j):
        fi, te = (math.pi / 2) * i / paralele, 2 * math.pi * (j % meridiane) / meridiane
        return (round(cx + raza * math.cos(fi) * math.cos(te), 3), round(cy + raza * math.cos(fi) * math.sin(te), 3), round(raza * math.sin(fi), 3))
    varf, t = (float(cx), float(cy), float(raza)), []
    for j in range(meridiane):
        for i in range(paralele - 1):
            t.append(p(i, j) + p(i, j + 1) + p(i + 1, j + 1))
            t.append(p(i, j) + p(i + 1, j + 1) + p(i + 1, j))
        t.append(p(paralele - 1, j) + p(paralele - 1, j + 1) + varf)
        t.append((float(cx), float(cy), 0.0) + p(0, j + 1) + p(0, j))
    return t


# ── STL: scriitorii ─────────────────────────────────────────────────────────────────────────────────────────────────────


def stl_binar(t, antet=b'cncvs2 corpus'):
    o = antet.ljust(80, b'\0')[:80] + struct.pack('<I', len(t))
    for tri in t:
        o += struct.pack('<12fH', 0.0, 0.0, 0.0, *tri, 0)
    return o


def stl_ascii(t, nume='corpus', sfarsit='\n'):
    r = ['solid ' + nume]
    for tri in t:
        r += [' facet normal 0 0 0', '  outer loop']
        r += ['   vertex %s %s %s' % tuple(repr(float(v)) for v in tri[3 * q:3 * q + 3]) for q in range(3)]
        r += ['  endloop', ' endfacet']
    r += ['endsolid ' + nume, '']
    return sfarsit.join(r).encode('ascii')


# ── Rețeaua canonică și amprenta (ADR 0351 §1), a treia implementare ───────────────────────────────────────────────────


def f32(v):
    try:
        return struct.unpack('<f', struct.pack('<f', v))[0]
    except OverflowError:
        return math.inf if v > 0 else -math.inf


def canonic(t):
    bune = []
    for tri in t:
        v = [f32(x) + 0.0 for x in tri]
        if not all(math.isfinite(x) for x in v):
            continue
        ux, uy, uz, wx, wy, wz = v[3] - v[0], v[4] - v[1], v[5] - v[2], v[6] - v[0], v[7] - v[1], v[8] - v[2]
        if uy * wz - uz * wy == 0 and uz * wx - ux * wz == 0 and ux * wy - uy * wx == 0:
            continue
        bune.append(v)
    return bune


def amprenta(bune):
    o = b'CVM1' + struct.pack('<I', len(bune)) + b''.join(struct.pack('<9f', *v) for v in bune)
    return hashlib.sha256(o).hexdigest()


# ── Așezarea (ADR 0351 §2), cu matricele lui trimesh ───────────────────────────────────────────────────────────────────

UNITATI = {'mm': 1.0, 'inch': 25.4, 'cm': 10.0, 'm': 1000.0}
# Rândurile matricei feței: (x, y, z) devine ce scrie tabelul din ADR.
FETE = {
    'sus': [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    'jos': [[1, 0, 0], [0, -1, 0], [0, 0, -1]],
    'fata': [[1, 0, 0], [0, 0, 1], [0, -1, 0]],
    'spate': [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
    'dreapta': [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
    'stanga': [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
}


def matrice(a):
    m = np.eye(4)

    def apoi(pas):
        nonlocal m
        m = pas @ m
    apoi(tf.scale_matrix(UNITATI[a.get('unitate', 'mm')]))
    f = np.eye(4)
    f[:3, :3] = FETE[a.get('fata', 'sus')]
    assert abs(np.linalg.det(f) - 1) < 1e-12, 'fața e o rotație proprie'
    apoi(f)
    apoi(tf.rotation_matrix(a.get('tura', 0) * math.pi / 2, [0, 0, 1]))
    gx, gy, gz = a.get('unghiuri', [0, 0, 0])
    apoi(tf.rotation_matrix(math.radians(gx), [1, 0, 0]))
    apoi(tf.rotation_matrix(math.radians(gy), [0, 1, 0]))
    apoi(tf.rotation_matrix(math.radians(gz), [0, 0, 1]))
    sx, sy, sz = a.get('scara', [1, 1, 1])
    apoi(np.diag([(-1 if a.get('oglX') else 1) * sx, (-1 if a.get('oglY') else 1) * sy, sz, 1.0]))
    return m


# Punctele de pe fiecare triunghi ales: centrul, lângă vârfuri, mijloacele muchiilor.
BARICENTRICE = [(1 / 3, 1 / 3, 1 / 3), (0.98, 0.01, 0.01), (0.01, 0.98, 0.01), (0.01, 0.01, 0.98), (0.5, 0.5, 0.0), (0.0, 0.5, 0.5), (0.5, 0.0, 0.5)]
PUNCTE_PE_CAZ = 350


def caz(retea, a):
    """Mărimea cutiei așezate și puncte de pe suprafața așezată, cu colțul de jos în (0, 0, 0)."""
    tri = np.array(retea, dtype=np.float64).reshape(-1, 3, 3)
    m = matrice(a)
    asezat = tf.transform_points(tri.reshape(-1, 3), m).reshape(-1, 3, 3)
    jos, sus = asezat.reshape(-1, 3).min(axis=0), asezat.reshape(-1, 3).max(axis=0)
    asezat = asezat - jos
    pas = max(1, math.ceil(len(asezat) * len(BARICENTRICE) / PUNCTE_PE_CAZ))
    alese = asezat[::pas]
    puncte = []
    for b in BARICENTRICE:
        puncte.append(trimesh.triangles.barycentric_to_points(alese, np.tile(b, (len(alese), 1))))
    puncte = np.concatenate(puncte)
    return {'asezare': a, 'marime': [float(v) for v in (sus - jos)], 'puncte': [[round(float(v), 9) for v in p] for p in puncte]}


# ── Corpusul ────────────────────────────────────────────────────────────────────────────────────────────────────────────

CUB = cutie(0.0, 0.0, 0.0, 10.0, 10.0, 10.0)
TETRA = tetraedru(4.0, 3.0, 2.0)
TREPTE = trepte(4, 40.0, 5.0, 3.0)
SEMISFERA = semisfera(15.0, 20.0, 20.0, 8, 24)
INCH = cutie(0.0, 0.0, 0.0, 1.0, 2.0, 0.5)
# O cutie mutată, cu un triunghi coliniar, unul cu două vârfuri la fel și unul nefinit printre fețele ei.
STRICATE = cutie(-2.5, 1.0, 0.25, 3.5, 4.0, 2.0)
STRICATE[3:3] = [(0.0, 0.0, 0.0, 1.0, 1.0, 1.0, 2.0, 2.0, 2.0), (1.0, 2.0, 3.0, 1.0, 2.0, 3.0, 5.0, 5.0, 5.0), (0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, math.inf, 0.0)]

AREA_SEMISFERA = None  # doar martorul; hârtia ei e cutia și marginile volumului

ASEZARI_TETRA = [
    {}, {'fata': 'jos'}, {'fata': 'fata', 'tura': 1}, {'fata': 'spate', 'tura': 2}, {'fata': 'dreapta', 'tura': 3}, {'fata': 'stanga'},
    {'unitate': 'cm', 'oglX': True}, {'oglY': True, 'scara': [2.0, 0.5, 3.0]}, {'unghiuri': [30.0, 0.0, 0.0]}, {'unghiuri': [0.0, -45.0, 0.0]},
    {'unghiuri': [0.0, 0.0, 120.0]}, {'fata': 'fata', 'tura': 1, 'unghiuri': [12.0, -7.0, 33.0], 'oglX': True, 'scara': [1.0, 0.5, 1.5]},
]

# Numele, octeții, rețeaua scrisă, felul, hârtia (cutia în unitățile fișierului, aria, volumul) și așezările.
FISIERE = [
    ('cub.stl', stl_binar(CUB), CUB, 'binar', {'cutie': [[0, 0, 0], [10, 10, 10]], 'aria': 600.0, 'volum': 1000.0}, [{}, {'unghiuri': [0.0, 0.0, 45.0]}]),
    ('cub-ascii.stl', stl_ascii(CUB), CUB, 'ascii', {'cutie': [[0, 0, 0], [10, 10, 10]], 'aria': 600.0, 'volum': 1000.0}, [{'fata': 'dreapta'}]),
    ('tetraedru-solid-binar.stl', stl_binar(TETRA, b'solid dar binar'), TETRA, 'binar',
     {'cutie': [[0, 0, 0], [4, 3, 2]], 'aria': 6.0 + 4.0 + 3.0 + math.sqrt(61.0), 'volum': 4.0}, ASEZARI_TETRA),
    ('tetraedru-crlf.stl', stl_ascii(TETRA, 'tetraedru cu spatii', '\r\n'), TETRA, 'ascii',
     {'cutie': [[0, 0, 0], [4, 3, 2]], 'aria': 13.0 + math.sqrt(61.0), 'volum': 4.0}, [{}]),
    ('trepte.stl', stl_binar(TREPTE), TREPTE, 'binar', {'cutie': [[0, 0, 0], [40, 40, 12]]}, [{}, {'tura': 1, 'scara': [0.5, 0.5, 1.0]}]),
    ('semisfera.stl', stl_binar(SEMISFERA), SEMISFERA, 'binar', {'cutie': [[5, 5, 0], [35, 35, 15]]}, [{}, {'fata': 'fata', 'unghiuri': [0.0, 20.0, 0.0]}]),
    ('inch.stl', stl_binar(INCH), INCH, 'binar', {'cutie': [[0, 0, 0], [1, 2, 0.5]], 'aria': 7.0, 'volum': 1.0}, [{'unitate': 'inch'}]),
    ('stricate.stl', stl_ascii(STRICATE).replace(b'inf', b'nan'), STRICATE, 'ascii', {'cutie': [[-2.5, 1, 0.25], [3.5, 4, 2]]}, [{}]),
]

REFUZATE = [
    ('refuzat-text.stl', b'un fisier oarecare, nu un model\n', 'format'),
    ('refuzat-trunchiat.stl', stl_binar(TETRA)[:-7], 'format'),
    ('refuzat-varfuri.stl', b'solid a\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nvertex 0 0 1\nendsolid a\n', 'format'),
    ('refuzat-degenerat.stl', stl_binar([(0.0, 0.0, 0.0, 1.0, 1.0, 1.0, 2.0, 2.0, 2.0)]), 'fara-triunghiuri'),
]


def construieste():
    fisiere, asteptat = {}, {'fisiere': [], 'refuzate': []}
    for nume, octeti, scris, fel, hartie, asezari in FISIERE:
        bune = canonic(scris)
        intrare = {'nume': nume, 'fel': fel, 'triunghiuri': len(bune), 'scoase': len(scris) - len(bune), 'amprenta': amprenta(bune), 'hartie': hartie}
        # Hârtia cutiei, din lista scrisă (în Float32), apoi martorul: trimesh recitește fișierul.
        v = np.array(bune, dtype=np.float64).reshape(-1, 3)
        assert np.allclose([v.min(axis=0), v.max(axis=0)], hartie['cutie'], atol=1e-6), nume
        if nume != 'stricate.stl':
            m = trimesh.load(io.BytesIO(octeti), file_type='stl', process=False)
            assert len(m.faces) == len(bune), (nume, len(m.faces))
            assert np.allclose(m.bounds, hartie['cutie'], atol=1e-6), (nume, m.bounds)
            if 'aria' in hartie:
                assert abs(m.area - hartie['aria']) < 1e-5 and abs(m.volume - hartie['volum']) < 1e-5, (nume, m.area, m.volume)
            if nume == 'semisfera.stl':
                # Rețeaua e înscrisă în semisferă: volumul ei e sub (2 / 3) · π · R³, dar aproape de el.
                assert 0.93 * (2 / 3) * math.pi * 15 ** 3 < m.volume < (2 / 3) * math.pi * 15 ** 3, m.volume
            if nume == 'trepte.stl':
                assert abs(m.area - sum(2 * (40 - 10 * k) ** 2 + 4 * (40 - 10 * k) * 3 * (k + 1) for k in range(4))) < 1e-6, m.area
            intrare['martor'] = {'aria': float(m.area), 'volum': float(m.volume)}
        intrare['cazuri'] = [caz(bune, a) for a in asezari]
        fisiere[nume] = octeti
        asteptat['fisiere'].append(intrare)
    # Aceeași rețea, scrisă binar și ASCII, are aceeași amprentă.
    dupa = {f['nume']: f['amprenta'] for f in asteptat['fisiere']}
    assert dupa['cub.stl'] == dupa['cub-ascii.stl'] and dupa['tetraedru-solid-binar.stl'] == dupa['tetraedru-crlf.stl']
    for nume, octeti, motiv in REFUZATE:
        fisiere[nume] = octeti
        asteptat['refuzate'].append({'nume': nume, 'motiv': motiv})
    return fisiere, asteptat


def aproape(a, b, cale=''):
    if isinstance(a, dict) and isinstance(b, dict):
        assert a.keys() == b.keys(), cale
        for k in a:
            aproape(a[k], b[k], cale + '/' + str(k))
    elif isinstance(a, list) and isinstance(b, list):
        assert len(a) == len(b), cale
        for k, (x, y) in enumerate(zip(a, b)):
            aproape(x, y, cale + '/' + str(k))
    elif isinstance(a, float) or isinstance(b, float):
        assert abs(a - b) <= 1e-7 * max(1.0, abs(a)), (cale, a, b)
    else:
        assert a == b, (cale, a, b)


def main():
    fisiere, asteptat = construieste()
    if VERIFICA:
        for nume, octeti in fisiere.items():
            with open(os.path.join(IESIRE, nume), 'rb') as f:
                assert f.read() == octeti, 'alți octeți în ' + nume
        with open(os.path.join(IESIRE, 'asteptat.json'), encoding='utf-8') as f:
            aproape(json.load(f), json.loads(json.dumps(asteptat)))
        assert sorted(os.listdir(IESIRE)) == sorted(list(fisiere) + ['asteptat.json']), 'fișiere în plus sau în minus'
        print('corpusul modelelor 3D: %d fișiere, egale cu cele comise' % len(fisiere))
        return
    os.makedirs(IESIRE, exist_ok=True)
    for nume, octeti in fisiere.items():
        with open(os.path.join(IESIRE, nume), 'wb') as f:
            f.write(octeti)
    with open(os.path.join(IESIRE, 'asteptat.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(asteptat, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print('corpusul modelelor 3D: %d fișiere scrise în %s' % (len(fisiere), IESIRE))


main()
