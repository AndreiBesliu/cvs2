"""Corpusul independent al secțiunilor orizontale (ADR 0342, felia 3.Cs): plase scrise aici, cu `struct` și cu aritmetica
Python (cutia, o cutie înclinată, corpuri de revoluție: cilindrul, conul, sfera, inelul cu gaură, torul, zigguratul rotund),
și `trimesh` ca martor pentru secțiunea fiecăreia la câteva înălțimi.

Ce face:
- scrie fiecare plasă ca STL binar (Float32, little-endian), fără nicio bibliotecă, cu normalele în afară;
- o recitește cu `trimesh` și cere ca plasa să fie închisă, cu sensurile la fel și volumul pozitiv;
- o taie cu `trimesh` (`mesh.section`) la înălțimile de pe listă (niciuna pe un vârf) și scrie, pentru fiecare: câte bucle,
  aria regiunii par-impar (aria fiecărei bucle, cu semnul după câte alte bucle o cuprind, socotită aici, fără shapely) și
  cutia; aplicația trebuie să dea aceleași valori (proba `test/unit/model3d.sectiuni.corpus.test.ts`).

Folosire: `python -I -X utf8 test/oracles-py/sectiuni_corpus.py [--verifica]` (trimesh și numpy, din
`test/oracles-py/requirements.txt`; secțiunea lui trimesh cere și scipy și networkx, aduse acolo de scikit-image). Scrie `test/fixtures/sectiuni/`; fișierele se comit. `--verifica` (în CI) nu scrie
nimic: reface totul în memorie și cere aceiași octeți în fișierele STL și aceleași valori (la 1e-7) în `asteptat.json`.
"""
import io
import json
import math
import os
import struct
import sys

import numpy as np
import trimesh

DOSAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fixtures', 'sectiuni')


def stl(triunghiuri):
    """STL binar: antetul de 80 de octeți, numărul, apoi normala (0) și cele trei vârfuri ale fiecărui triunghi."""
    o = io.BytesIO()
    o.write(b'cncvs2 sectiuni'.ljust(80, b' '))
    o.write(struct.pack('<I', len(triunghiuri)))
    for t in triunghiuri:
        o.write(struct.pack('<3f', 0.0, 0.0, 0.0))
        for v in t:
            o.write(struct.pack('<3f', *v))
        o.write(struct.pack('<H', 0))
    return o.getvalue()


def cutie(x0, y0, z0, x1, y1, z1):
    """Cutia, cu normalele în afară (fiecare față, două triunghiuri)."""
    def q(a, b, c, d):
        return [(a, b, c), (a, c, d)]
    P = lambda x, y, z: (x, y, z)
    return (q(P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0))
            + q(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1))
            + q(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1))
            + q(P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1))
            + q(P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1))
            + q(P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1)))


def roteste_x(triunghiuri, grade, z_jos):
    """Rotirea în jurul axei X, apoi ridicarea, ca punctul cel mai de jos să fie la z_jos."""
    a = math.radians(grade)
    c, s = math.cos(a), math.sin(a)
    r = [tuple((x, c * y - s * z, s * y + c * z) for (x, y, z) in t) for t in triunghiuri]
    zmin = min(v[2] for t in r for v in t)
    return [tuple((x, y, z - zmin + z_jos) for (x, y, z) in t) for t in r]


def strung(profil, n):
    """Corpul de revoluție al profilului (r, z), închis, în sens trigonometric în semiplanul r ≥ 0, cu n felii; un punct pe
    axă (r = 0) dă triunghiuri, nu patrulatere."""
    tri = []
    m = len(profil)
    for i in range(m):
        (r0, z0), (r1, z1) = profil[i], profil[(i + 1) % m]
        for k in range(n):
            a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            p00 = (r0 * math.cos(a0), r0 * math.sin(a0), z0)
            p01 = (r0 * math.cos(a1), r0 * math.sin(a1), z0)
            p10 = (r1 * math.cos(a0), r1 * math.sin(a0), z1)
            p11 = (r1 * math.cos(a1), r1 * math.sin(a1), z1)
            if r0 > 0:
                tri.append((p00, p10, p01) if r1 == 0 else (p00, p11, p01))
            if r1 > 0:
                tri.append((p00, p10, p11))
    # cu profilul în sens trigonometric în (r, z), ordinea de mai sus dă normalele spre axă: întoarse, ies în afară
    return [(a, c, b) for (a, b, c) in tri]


def cerc(r_centru, z_centru, raza, n):
    """Profilul unui cerc în semiplanul (r, z), în sens trigonometric."""
    return [(r_centru + raza * math.cos(2 * math.pi * k / n), z_centru + raza * math.sin(2 * math.pi * k / n)) for k in range(n)]


def semicerc(raza, n):
    """Profilul sferei: de la polul de jos la cel de sus, pe r ≥ 0 (capetele pe axă)."""
    return [(0.0 if k in (0, n) else raza * math.sin(math.pi * k / n), raza - raza * math.cos(math.pi * k / n)) for k in range(n + 1)]


PLASE = [
    ('cutie', cutie(0, 0, 0, 20, 10, 6), [0.37, 2.41, 5.93]),
    ('cutie-inclinata', roteste_x(cutie(0, 0, 0, 20, 10, 6), 20, 0), [0.53, 3.17, 7.71, 11.07]),
    ('cilindru', strung([(0, 0), (8, 0), (8, 9), (0, 9)], 48), [0.31, 4.77, 8.89]),
    ('con', strung([(0, 0), (10, 0), (0, 15)], 40), [0.29, 7.13, 14.61]),
    ('sfera', strung(semicerc(10, 24), 32), [0.47, 5.37, 10.013, 17.93]),
    ('inel', strung([(4, 0), (10, 0), (10, 5), (4, 5)], 64), [0.19, 2.53, 4.97]),
    ('tor', strung(cerc(12, 4, 4, 24), 48), [0.73, 2.91, 4.07, 7.61]),
    ('ziggurat', strung([(0, 0), (12, 0), (12, 2), (8, 2), (8, 4), (4, 4), (4, 6), (0, 6)], 36), [1.03, 2.97, 4.51, 5.99]),
]


def arie_buclei(p):
    x, y = p[:, 0], p[:, 1]
    return 0.5 * float(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y))


def in_bucla(q, p):
    """Punctul q în bucla p (raza spre +x, numărând traversările)."""
    x, y = q
    n = 0
    for i in range(len(p)):
        (x0, y0), (x1, y1) = p[i], p[(i + 1) % len(p)]
        if (y0 > y) != (y1 > y) and x < x0 + (y - y0) * (x1 - x0) / (y1 - y0):
            n += 1
    return n % 2 == 1


def sectiune(mesh, z):
    s = mesh.section(plane_origin=[0, 0, z], plane_normal=[0, 0, 1])
    if s is None:
        return {'z': z, 'bucle': 0, 'arie': 0.0, 'cutie': None}
    bucle = []
    for d in s.discrete:
        p = np.asarray(d)[:, :2]
        if np.allclose(p[0], p[-1]):
            p = p[:-1]
        bucle.append(p)
    arie = 0.0
    for i, p in enumerate(bucle):
        adancime = sum(1 for j, r in enumerate(bucle) if j != i and in_bucla(p[0], r))
        arie += (-1) ** adancime * abs(arie_buclei(p))
    toate = np.vstack(bucle)
    cut = [float(toate[:, 0].min()), float(toate[:, 1].min()), float(toate[:, 0].max()), float(toate[:, 1].max())]
    return {'z': z, 'bucle': len(bucle), 'arie': round(arie, 9), 'cutie': [round(v, 9) for v in cut]}


def corpus():
    fisiere, asteptat = {}, []
    for nume, tri, zuri in PLASE:
        octeti = stl(tri)
        mesh = trimesh.load(io.BytesIO(octeti), file_type='stl', process=True)
        assert mesh.is_watertight and mesh.is_winding_consistent, nume
        assert mesh.volume > 0, f'{nume}: normalele spre înăuntru ({mesh.volume})'
        fisiere[f'{nume}.stl'] = octeti
        asteptat.append({'nume': f'{nume}.stl', 'triunghiuri': len(tri), 'sectiuni': [sectiune(mesh, z) for z in zuri]})
    return fisiere, {'fisiere': asteptat}


def main():
    verifica = '--verifica' in sys.argv
    fisiere, asteptat = corpus()
    text = json.dumps(asteptat, indent=1, ensure_ascii=False) + '\n'
    if not verifica:
        os.makedirs(DOSAR, exist_ok=True)
        for nume, o in fisiere.items():
            with open(os.path.join(DOSAR, nume), 'wb') as f:
                f.write(o)
        with open(os.path.join(DOSAR, 'asteptat.json'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
        print(f'{len(fisiere)} plase scrise în {DOSAR}')
        return
    gresite = []
    for nume, o in fisiere.items():
        with open(os.path.join(DOSAR, nume), 'rb') as f:
            if f.read() != o:
                gresite.append(nume)
    with open(os.path.join(DOSAR, 'asteptat.json'), encoding='utf-8') as f:
        comis = json.load(f)
    for a, b in zip(comis['fisiere'], asteptat['fisiere']):
        for sa, sb in zip(a['sectiuni'], b['sectiuni']):
            if sa['bucle'] != sb['bucle'] or abs(sa['arie'] - sb['arie']) > 1e-7:
                gresite.append(f"{a['nume']} la z {sa['z']}")
    if len(comis['fisiere']) != len(asteptat['fisiere']):
        gresite.append('numărul plaselor')
    if gresite:
        print('diferă de cele comise:', ', '.join(gresite))
        sys.exit(1)
    print(f'{len(fisiere)} plase, aceiași octeți și aceleași secțiuni ca cele comise')


if __name__ == '__main__':
    main()
