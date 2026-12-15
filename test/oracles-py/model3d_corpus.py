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
import gzip
import hashlib
import io
import json
import math
import os
import re
import struct
import sys
import xml.etree.ElementTree as ET
import zipfile

import ezdxf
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



# ── 3DS: scriitorul și al doilea cititor (felia 20.1↑i-1, ADR 0350 §5) ──────────────────────────────────────────────────
# Bucățile: id-ul pe 2 octeți și lungimea pe 4, cu antetul de 6, little-endian. Doar ce trebuie unei plase: 0x4D4D (principala),
# 0x3D3D (editorul), 0x4000 (obiectul, cu numele terminat în 0), 0x4100 (plasa), 0x4110 (vârfurile), 0x4120 (fețele, cu
# steagul); plus 0x0002 (versiunea), 0x0100 (scara), 0x4130 (materialul fețelor), 0x4160 (matricea locală), 0x4600 (lumina),
# 0x4700 (camera), 0xB000 (cadrul de animație).

def bucata_3ds(id, *parti):
    c = b''.join(parti)
    return struct.pack('<HI', id, 6 + len(c)) + c


def plasa_3ds(varfuri, fete, matrice=True, material=True):
    v = bucata_3ds(0x4110, struct.pack('<H', len(varfuri)), b''.join(struct.pack('<3f', *p) for p in varfuri))
    m = bucata_3ds(0x4160, struct.pack('<12f', 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0)) if matrice else b''
    mat = bucata_3ds(0x4130, b'lemn\0', struct.pack('<HH', 1, 0)) if material else b''
    fe = bucata_3ds(0x4120, struct.pack('<H', len(fete)), b''.join(struct.pack('<4H', a, b, c, 7) for a, b, c in fete), mat)
    return bucata_3ds(0x4100, v, m, fe)


def fisier_3ds(obiecte, cadru=True):
    """`obiecte`: (numele, bucata de după nume)."""
    ed = bucata_3ds(0x3d3d, bucata_3ds(0x3d3e, struct.pack('<I', 3)), bucata_3ds(0x0100, struct.pack('<f', 1.0)),
                    *[bucata_3ds(0x4000, n.encode('ascii') + b'\0', b) for n, b in obiecte])
    kf = bucata_3ds(0xb000, bucata_3ds(0xb00a, struct.pack('<H', 5))) if cadru else b''
    return bucata_3ds(0x4d4d, bucata_3ds(0x0002, struct.pack('<I', 3)), ed, kf)


def triunghiuri_3ds(o):
    """Al doilea cititor (scris aici, independent de aplicație): triunghiurile, ca liste de 9 numere, și câte lumini și
    camere s-au sărit. Ridică o excepție la orice bucată stricată."""
    def bucati(de, la):
        p = de
        while p < la:
            id, n = struct.unpack_from('<HI', o, p)
            assert n >= 6 and p + n <= la, ('bucată stricată', hex(id))
            yield id, p + 6, p + n
            p += n
    id, n = struct.unpack_from('<HI', o, 0)
    assert id == 0x4d4d and n <= len(o)
    t, sarite = [], 0
    for id, a, b in bucati(6, n):
        if id != 0x3d3d:
            continue
        for id2, a2, b2 in bucati(a, b):
            if id2 != 0x4000:
                continue
            z = o.index(b'\0', a2, b2)
            for id3, a3, b3 in bucati(z + 1, b2):
                if id3 in (0x4600, 0x4700):
                    sarite += 1
                if id3 != 0x4100:
                    continue
                v = []
                for id4, a4, b4 in bucati(a3, b3):
                    if id4 == 0x4110:
                        (nv,) = struct.unpack_from('<H', o, a4)
                        v = [struct.unpack_from('<3f', o, a4 + 2 + 12 * k) for k in range(nv)]
                    elif id4 == 0x4120:
                        (nf,) = struct.unpack_from('<H', o, a4)
                        for k in range(nf):
                            i, j, l, _ = struct.unpack_from('<4H', o, a4 + 2 + 8 * k)
                            t.append(tuple(v[i]) + tuple(v[j]) + tuple(v[l]))
    return t, sarite


# ── VRML 2.0: scrisul și al doilea cititor (felia 20.1↑i-2, ADR 0350 §5) ─────────────────────────────────────────────────
# Al doilea cititor e scris aici din specificație, doar pentru ce scrie corpusul: Transform (translația, rotirea, scara),
# Group, Shape cu IndexedFaceSet (poligoanele în evantai), DEF / USE; celelalte geometrii, sărite, numărate.

def ifs_vrml(varfuri, fete):
    pts = ', '.join(f'{x:g} {y:g} {z:g}' for x, y, z in varfuri)
    idx = ' '.join(' '.join(str(i) for i in f) + ' -1' for f in fete)
    return f'IndexedFaceSet {{ coord Coordinate {{ point [ {pts} ] }} coordIndex [ {idx} ] }}'


def gzip_stocat(date):
    """Un gzip cu blocuri deflate necomprimate (tipul 00): aceiași octeți oriunde, fără să depindă de versiunea lui zlib."""
    import zlib
    corp, k = b'', 0
    while True:
        bucata = date[k:k + 65535]
        k += len(bucata)
        ultim = k >= len(date)
        corp += bytes([1 if ultim else 0]) + struct.pack('<HH', len(bucata), len(bucata) ^ 0xffff) + bucata
        if ultim:
            break
    return b'\x1f\x8b\x08\x00\x00\x00\x00\x00\x00\xff' + corp + struct.pack('<II', zlib.crc32(date), len(date) & 0xffffffff)


def jetoane_vrml(text):
    text = re.sub(r'"(?:[^"\\]|\\.)*"', ' "" ', text)
    text = re.sub(r'#[^\n\r]*', ' ', text)
    return re.findall(r'[{}\[\]]|[^\s,{}\[\]]+', text)


def triunghiuri_vrml(octeti):
    if octeti[:2] == b'\x1f\x8b':
        octeti = gzip.decompress(octeti)
    text = octeti.decode('utf-8')
    assert text.startswith('#VRML V2.0 ')
    j, k, numit = jetoane_vrml(text), [0], {}

    def ia():
        k[0] += 1
        return j[k[0] - 1]

    def nod():
        w = ia()
        if w == 'USE':
            return numit[ia()]
        nume = None
        if w == 'DEF':
            nume, w = ia(), ia()
        assert ia() == '{'
        n = {'t': w}
        while (c := ia()) != '}':
            n[c] = val()
        if nume:
            numit[nume] = n
        return n

    def num(w):
        try:
            return float(w)
        except ValueError:
            return None

    def val():
        if j[k[0]] == '[':
            ia()
            out = []
            while j[k[0]] != ']':
                x = num(j[k[0]])
                if x is not None:
                    ia()
                    out.append(x)
                elif j[k[0]] == '""':
                    ia()
                else:
                    out.append(nod())
            ia()
            return out
        if j[k[0]] == '""':
            ia()
            return []
        if num(j[k[0]]) is None and j[k[0]] not in ('TRUE', 'FALSE'):
            return [nod()]
        out = []
        while k[0] < len(j) and (num(j[k[0]]) is not None or j[k[0]] in ('TRUE', 'FALSE')):
            out.append(num(ia()) or 0.0)
        return out

    radacini = []
    while k[0] < len(j):
        radacini.append(nod())
    t, sarite = [], [0]

    def rot(a):
        x, y, z, u = a
        n = np.array([x, y, z]) / math.sqrt(x * x + y * y + z * z)
        K = np.array([[0, -n[2], n[1]], [n[2], 0, -n[0]], [-n[1], n[0], 0]])
        return np.eye(3) + math.sin(u) * K + (1 - math.cos(u)) * K @ K

    def umbla(lista, A, b):
        for x in lista:
            if x['t'] == 'Transform':
                R = rot(x.get('rotation', [0, 0, 1, 0])) * np.array(x.get('scale', [1, 1, 1]))
                umbla(x.get('children', []), A @ R, A @ np.array(x.get('translation', [0, 0, 0])) + b)
            elif x['t'] == 'Group':
                umbla(x.get('children', []), A, b)
            elif x['t'] == 'Shape':
                g = x['geometry'][0]
                if g['t'] != 'IndexedFaceSet':
                    sarite[0] += 1
                    continue
                p = g['coord'][0]['point']
                P = [A @ np.array(p[3 * i:3 * i + 3]) + b for i in range(len(p) // 3)]
                f = []
                for i in [int(v) for v in g['coordIndex']] + [-1]:
                    if i >= 0:
                        f.append(i)
                        continue
                    for q in range(1, len(f) - 1):
                        t.append(tuple(P[f[0]]) + tuple(P[f[q]]) + tuple(P[f[q + 1]]))
                    f = []
    umbla(radacini, np.eye(3), np.zeros(3))
    return t, sarite[0]


# ── DXF 3D: scrisul (felia 20.1↑i-3, ADR 0350 §5); martorul e `ezdxf` ───────────────────────────────────────────────────

def perechi_dxf(*p):
    return ''.join(f'  {p[k]}\n{p[k + 1]}\n' for k in range(0, len(p), 2))


def pct_dxf(k, x, y, z):
    return (10 + k, f'{x:g}', 20 + k, f'{y:g}', 30 + k, f'{z:g}')


def fata_dxf(a, b, c, d=None):
    d = c if d is None else d
    return perechi_dxf(0, '3DFACE', 8, 'FETE', *pct_dxf(0, *a), *pct_dxf(1, *b), *pct_dxf(2, *c), *pct_dxf(3, *d))


def varf_dxf(fl, p, ix=()):
    return perechi_dxf(0, 'VERTEX', 8, '0', *pct_dxf(0, *p), 70, fl, *[x for k, v in enumerate(ix) for x in (71 + k, v)])


def polyface_dxf(varfuri, fete):
    return (perechi_dxf(0, 'POLYLINE', 8, '0', 66, 1, 10, 0, 20, 0, 30, 0, 70, 64, 71, len(varfuri), 72, len(fete))
            + ''.join(varf_dxf(192, p) for p in varfuri) + ''.join(varf_dxf(128, (0, 0, 0), [i + 1 for i in f]) for f in fete)
            + perechi_dxf(0, 'SEQEND', 8, '0'))


def mesh_dxf(m, n, varfuri, inchis_n=False):
    return (perechi_dxf(0, 'POLYLINE', 8, '0', 66, 1, 10, 0, 20, 0, 30, 0, 70, 16 | (32 if inchis_n else 0), 71, m, 72, n)
            + ''.join(varf_dxf(64, p) for p in varfuri) + perechi_dxf(0, 'SEQEND', 8, '0'))


def fisier_dxf(entitati, unitati=None):
    antet = perechi_dxf(9, '$ACADVER', 1, 'AC1009') + (perechi_dxf(9, '$INSUNITS', 70, unitati) if unitati is not None else '')
    return (perechi_dxf(0, 'SECTION', 2, 'HEADER') + antet + perechi_dxf(0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES') + entitati
            + perechi_dxf(0, 'ENDSEC', 0, 'EOF')).encode('ascii')


UNITATI_DXF = {1: ('inch', 25.4), 4: ('millimeter', 1.0), 5: ('centimeter', 10.0), 6: ('meter', 1000.0)}


def triunghiuri_dxf(octeti):
    """Martorul: `ezdxf` citește fișierul; fețele, poliliniile polyface și mesh, în ordinea din fișier, cu unitatea."""
    doc = ezdxf.read(io.StringIO(octeti.decode('ascii')))
    u = UNITATI_DXF.get(doc.header.get('$INSUNITS', 0), (None, 1.0))[1]
    t, sarite = [], 0
    for e in doc.modelspace():
        tip = e.dxftype()
        if tip == '3DFACE':
            c = [tuple(e.dxf.get(f'vtx{k}')) for k in range(4)]
            t.append(c[0] + c[1] + c[2])
            if c[3] != c[2]:
                t.append(c[0] + c[2] + c[3])
        elif tip == 'POLYLINE' and e.is_poly_face_mesh:
            for f in e.faces():
                v = [tuple(x.dxf.location) for x in f[:-1]]
                v = v if v[3] != v[2] else v[:3]
                for q in range(1, len(v) - 1):
                    t.append(v[0] + v[q] + v[q + 1])
        elif tip == 'POLYLINE' and e.is_polygon_mesh:
            m, n = e.dxf.m_count, e.dxf.n_count
            g = lambda a, b: tuple(e.get_mesh_vertex((a % m, b % n)).dxf.location)
            for a in range(m - 1 if not e.is_m_closed else m):
                for b in range(n - 1 if not e.is_n_closed else n):
                    t.append(g(a, b) + g(a + 1, b) + g(a + 1, b + 1))
                    t.append(g(a, b) + g(a + 1, b + 1) + g(a, b + 1))
        elif tip in ('MESH', '3DSOLID', 'INSERT'):
            sarite += 1
    return [tuple(x * u for x in tr) for tr in t], sarite


# ── OBJ și 3MF: scriitorii (felia 20.1↑e, ADR 0350 §5, ADR 0351 §1) ─────────────────────────────────────────────────────

P_CUB = [(0.0, 0.0, 0.0), (10.0, 0.0, 0.0), (10.0, 10.0, 0.0), (0.0, 10.0, 0.0), (0.0, 0.0, 10.0), (10.0, 0.0, 10.0), (10.0, 10.0, 10.0), (0.0, 10.0, 10.0)]
FETE_CUB = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def evantai(varfuri, fete):
    """Triunghiurile fețelor (indici de la 0), împărțite în evantai din primul vârf: (a, b, c), (a, c, d), …"""
    t = []
    for f in fete:
        for k in range(1, len(f) - 1):
            t.append(varfuri[f[0]] + varfuri[f[k]] + varfuri[f[k + 1]])
    return t


def obj_cub():
    """Cubul, ca OBJ cu de toate: comentarii, `mtllib`, `o`, `vt`, `vn`, `usemtl`, `s`, fețe cu `v/vt/vn`, `v//vn`, `v` și
    `v/vt` (o formă pe față, cum cere formatul)."""
    r = ['# cubul corpusului', 'mtllib cub.mtl', 'o cub']
    r += ['v %r %r %r' % p for p in P_CUB]
    r += ['vt 0 0', 'vt 1 0', 'vn 0 0 -1', 'vn 0 0 1', 'usemtl lemn', 's off']
    forme = ['%d/1/1', '%d//2', '%d', '%d/2']
    for k, f in enumerate(FETE_CUB):
        r.append('f ' + ' '.join(forme[k % 4] % (i + 1) for i in f))
    return ('\n'.join(r) + '\n').encode('ascii')


P_TETRA = [(0.0, 0.0, 0.0), (4.0, 0.0, 0.0), (0.0, 3.0, 0.0), (0.0, 0.0, 2.0)]
FETE_TETRA = [(0, 2, 1), (0, 1, 3), (0, 3, 2), (1, 2, 3)]


def obj_tetra():
    """Tetraedrul, cu CRLF, coordonata w, indici negativi (fiecare față după vârfurile ei) și o linie și un punct, sărite."""
    r, n = ['g tetraedru'], 0
    for k, p in enumerate(P_TETRA):
        r.append('v %r %r %r 1.0' % p)
        n += 1
    r += ['l 1 2', 'p 3']
    for f in FETE_TETRA:
        r.append('f ' + ' '.join(str(i - n) for i in f))
    return ('\r\n'.join(r) + '\r\n').encode('ascii')


def hexagon():
    """Un hexagon regulat (raza 10, vârfurile la miimi), o singură față, și un triunghi fără arie (trei puncte în linie)."""
    v = [(round(10 * math.cos(math.pi * k / 3), 3), round(10 * math.sin(math.pi * k / 3), 3), 0.0) for k in range(6)]
    v += [(0.0, 0.0, 1.0), (1.0, 0.0, 1.0), (2.0, 0.0, 1.0)]
    return v, [(0, 1, 2, 3, 4, 5), (6, 7, 8)]


def obj_hexagon():
    v, fete = hexagon()
    r = ['v %r %r %r' % p for p in v] + ['f ' + ' '.join(str(i + 1) for i in f) for f in fete]
    return ('\n'.join(r) + '\n').encode('ascii')


NS_PRODUCTIE = 'http://schemas.microsoft.com/3dmanufacturing/production/2015/06'
NS_3MF = 'http://schemas.microsoft.com/3dmanufacturing/core/2015/02'
TIPURI_3MF = ('<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
              '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
              '<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>\n')


def rels_3mf(tinta='/3D/3dmodel.model'):
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Target="%s" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>'
            '</Relationships>\n' % tinta)


def obiect_mesh(id, varfuri, fete, tip='model'):
    vs = ''.join('<vertex x="%r" y="%r" z="%r"/>' % p for p in varfuri)
    ts = ''.join('<triangle v1="%d" v2="%d" v3="%d"/>' % t for t in fete)
    return '<object id="%d" type="%s"><mesh><vertices>%s</vertices><triangles>%s</triangles></mesh></object>' % (id, tip, vs, ts)


def model_3mf(unitate, obiecte, articole, inainte=''):
    return ('<?xml version="1.0" encoding="UTF-8"?>\n%s<model unit="%s" xml:lang="en-US" xmlns="%s">\n<resources>%s</resources>\n'
            '<build>%s</build>\n</model>\n' % (inainte, unitate, NS_3MF, ''.join(obiecte), ''.join(articole))).encode('utf-8')


def arhiva_3mf(intrari, comprima):
    """Arhiva (intrările în ordine, data fixă), stocată sau cu deflate."""
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w') as z:
        for nume, date in intrari:
            info = zipfile.ZipInfo(nume, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED if comprima else zipfile.ZIP_STORED
            z.writestr(info, date)
    return b.getvalue()


def pachet_3mf(model, comprima=False, cale='3D/3dmodel.model'):
    return arhiva_3mf([('[Content_Types].xml', TIPURI_3MF.encode()), ('_rels/.rels', rels_3mf('/' + cale).encode()), (cale, model)], comprima)


def tri_fete(fete):
    """Triunghiurile unei liste de fețe cu patru vârfuri, ca indici (evantaiul)."""
    return [t for f in fete for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))]


def cutie_varfuri(x0, y0, z0, x1, y1, z1):
    return [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]


UNITATI_3MF = {'micron': 0.001, 'millimeter': 1.0, 'centimeter': 10.0, 'inch': 25.4, 'foot': 304.8, 'meter': 1000.0}


def transforma(m, p):
    """Un vârf prin matricea 3MF (12 numere, vectorul rând): x' = x·m00 + y·m10 + z·m20 + m30, în ordinea asta."""
    x, y, z = p
    return (x * m[0] + y * m[3] + z * m[6] + m[9], x * m[1] + y * m[4] + z * m[7] + m[10], x * m[2] + y * m[5] + z * m[8] + m[11])


def triunghiuri_3mf(model, parti=None):
    """Al doilea cititor al lui 3dmodel.model (ElementTree, din biblioteca standard): articolele construcției în ordine,
    componentele în adâncime, transformările aplicate pe rând, din interior spre afară, apoi unitatea; obiectele de suport
    sărite, numărate. `parti`: celelalte părți de model ale arhivei (calea, fără „/” în față), pentru componentele cu
    `p:path` (extensia de producție, felia 20.1↑e-2)."""
    rad = ET.fromstring(model)
    u = UNITATI_3MF[rad.get('unit', 'millimeter')]
    q = lambda n: '{%s}%s' % (NS_3MF, n)
    cale_p = '{%s}path' % NS_PRODUCTIE
    radacini = {None: rad}
    for c, date in (parti or {}).items():
        radacini[c] = ET.fromstring(date)
        assert radacini[c].get('unit', 'millimeter') == rad.get('unit', 'millimeter')
    obiecte = {(c, o.get('id')): o for c, r in radacini.items() for o in r.find(q('resources')).findall(q('object'))}
    t, sarite = [], [0]

    def mat(s):
        return [float(x) for x in s.split()] if s else None

    def din(id, lant, cale=None):
        o = obiecte[(cale, id)]
        if o.get('type', 'model') in ('support', 'solidsupport'):
            sarite[0] += 1
            return
        m = o.find(q('mesh'))
        if m is not None:
            vs = [(float(v.get('x')), float(v.get('y')), float(v.get('z'))) for v in m.find(q('vertices')).findall(q('vertex'))]
            for tr in m.find(q('triangles')).findall(q('triangle')):
                tri = []
                for k in ('v1', 'v2', 'v3'):
                    p = vs[int(tr.get(k))]
                    for mm in lant:
                        p = transforma(mm, p)
                    tri += [c * u for c in p]
                t.append(tuple(tri))
        c = o.find(q('components'))
        if c is not None:
            for comp in c.findall(q('component')):
                mm = mat(comp.get('transform'))
                p = comp.get(cale_p)
                din(comp.get('objectid'), ([mm] if mm else []) + lant, cale if p is None else p.lstrip('/'))

    for it in rad.find(q('build')).findall(q('item')):
        mm = mat(it.get('transform'))
        din(it.get('objectid'), [mm] if mm else [])
    return t, sarite[0], rad.get('unit', 'millimeter')


MODEL_CUB = model_3mf('millimeter', [obiect_mesh(1, P_CUB, tri_fete(FETE_CUB))], ['<item objectid="1"/>'])
MODEL_COMPONENTE = model_3mf('centimeter', [
    obiect_mesh(1, cutie_varfuri(0.0, 0.0, 0.0, 2.0, 1.0, 0.5), tri_fete(FETE_CUB)),
    '<object id="2" type="model"><components><component objectid="1"/>'
    '<component objectid="1" transform="0 1 0 -1 0 0 0 0 1 3.5 0.25 0"/></components></object>',
    obiect_mesh(3, cutie_varfuri(5.0, 5.0, 0.0, 6.0, 6.0, 1.0), tri_fete(FETE_CUB), 'support'),
], ['<item objectid="2" transform="1 0 0 0 1 0 0 0 1 0.125 0 1"/>', '<item objectid="3"/>'])
# Ca la Bambu Studio și OrcaSlicer (extensia de producție): plasa stă în alt fișier al arhivei, iar partea principală o
# trimite cu `p:path`, cu o mutare; cutia 2 × 1 × 0,5 mm, mutată cu (10, 20, 0).
MODEL_PRODUCTIE_PARTE = model_3mf('millimeter', [obiect_mesh(1, cutie_varfuri(0.0, 0.0, 0.0, 2.0, 1.0, 0.5), tri_fete(FETE_CUB))], [])
MODEL_PRODUCTIE = model_3mf('millimeter', [
    '<object id="2" type="model"><components><component xmlns:p="%s" p:path="/3D/Objects/object_1.model" objectid="1" '
    'transform="1 0 0 0 1 0 0 0 1 10 20 0"/></components></object>' % NS_PRODUCTIE], ['<item objectid="2"/>'])
PARTI_PRODUCTIE = {'3D/Objects/object_1.model': MODEL_PRODUCTIE_PARTE}


def pachet_productie(parti):
    return arhiva_3mf([('[Content_Types].xml', TIPURI_3MF.encode()), ('_rels/.rels', rels_3mf().encode()),
                       ('3D/3dmodel.model', MODEL_PRODUCTIE)] + list(parti.items()), True)


MODEL_INCH = model_3mf('inch', [obiect_mesh(7, cutie_varfuri(0.0, 0.0, 0.0, 1.0, 2.0, 0.5), tri_fete(FETE_CUB))], ['<item objectid="7"/>'])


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

HEX_V, HEX_F = hexagon()
T_HEX = evantai(HEX_V, HEX_F)
T_COMPONENTE, SARITE_COMPONENTE, _ = triunghiuri_3mf(MODEL_COMPONENTE)
T_INCH_3MF = triunghiuri_3mf(MODEL_INCH)[0]
T_PRODUCTIE = triunghiuri_3mf(MODEL_PRODUCTIE, PARTI_PRODUCTIE)[0]

T_FETE_CUB = [(a, b, c) for f in FETE_CUB for a, b, c in [(f[0], f[1], f[2]), (f[0], f[2], f[3])]]
CUB_3DS = fisier_3ds([('cub', plasa_3ds(P_CUB, T_FETE_CUB)), ('lampa', bucata_3ds(0x4600, struct.pack('<3f', 1, 2, 3))),
                      ('ochi', bucata_3ds(0x4700, struct.pack('<8f', *[0.0] * 8)))])
P_INCH_MUTAT = [(x + 20.0, y + 20.0, z) for x, y, z in cutie_varfuri(0.0, 0.0, 0.0, 1.0, 2.0, 0.5)]
INCH_MUTAT = evantai(P_INCH_MUTAT, FETE_CUB)
DOUA_3DS = fisier_3ds([('tetra', plasa_3ds(P_TETRA, FETE_TETRA, False, False)),
                       ('cutie', plasa_3ds(P_INCH_MUTAT, [(a, b, c) for f in FETE_CUB for a, b, c in [(f[0], f[1], f[2]), (f[0], f[2], f[3])]], False, False))],
                      cadru=False)

# VRML (felia 20.1↑i-2): cubul centrat, mutat de un Transform înapoi în (0, 0, 0)–(10, 10, 10), cu o cutie sărită; tetraedrul
# scalat, rotit și mutat, apoi aceeași formă folosită din nou (USE) într-un alt Transform, comprimat cu gzip.
P_CUB_CENTRAT = [(x - 5.0, y - 5.0, z - 5.0) for x, y, z in P_CUB]
CUB_WRL = ('#VRML V2.0 utf8\n# cubul corpusului, centrat, mutat înapoi\nViewpoint { position 0 0 40 description "fata" }\n'
           'Transform { translation 5 5 5 children [\n  Shape { appearance Appearance { material Material { diffuseColor 0.8 0.6 0.4 } }\n'
           f'    geometry {ifs_vrml(P_CUB_CENTRAT, FETE_CUB)} }}\n  Shape {{ geometry Box {{ size 1 1 1 }} }}\n] }}\n').encode()
TETRA_WRZ = gzip_stocat(('#VRML V2.0 utf8\n'
                           'Transform { translation 10 20 30 rotation 0 0 1 1.5707963267948966 scale 2 2 2\n'
                           f'  children DEF T Shape {{ geometry {ifs_vrml(P_TETRA, FETE_TETRA)} }} }}\n'
                           'Transform { translation 100 0 0 children [ USE T ] }\n').encode())
# Pe hârtie: (x, y, z) → (10 − 2y, 20 + 2x, 30 + 2z), apoi tetraedrul mutat cu (100, 0, 0).
T_TETRA_WRZ = [tuple(c for p in tr for c in p) for tr in
               [[(10.0 - 2 * v[1], 20.0 + 2 * v[0], 30.0 + 2 * v[2]) for v in (P_TETRA[a], P_TETRA[b], P_TETRA[c])] for a, b, c in FETE_TETRA]] \
    + [tuple(c for p in tr for c in p) for tr in [[(v[0] + 100.0, v[1], v[2]) for v in (P_TETRA[a], P_TETRA[b], P_TETRA[c])] for a, b, c in FETE_TETRA]]

# DXF 3D (felia 20.1↑i-3): cubul ca polilinie polyface, în mm; tetraedrul ca fețe 3DFACE, în cm; o plasă 2 × 3 închisă pe
# N, fără unitate, cu o linie (ignorată) și un bloc inserat (sărit).
CUB_DXF = fisier_dxf(polyface_dxf(P_CUB, FETE_CUB), 4)
TETRA_DXF = fisier_dxf(''.join(fata_dxf(P_TETRA[a], P_TETRA[b], P_TETRA[c]) for a, b, c in FETE_TETRA), 5)
T_TETRA_CM = [tuple(x * 10.0 for i in f for x in P_TETRA[i]) for f in FETE_TETRA]
P_PLASA = [(0.0, 0.0, 0.0), (10.0, 0.0, 0.0), (20.0, 0.0, 0.0), (0.0, 10.0, 5.0), (10.0, 10.0, 5.0), (20.0, 10.0, 5.0)]
PLASA_DXF = fisier_dxf(mesh_dxf(2, 3, P_PLASA, inchis_n=True) + perechi_dxf(0, 'LINE', 8, '0', 10, 0, 20, 0, 30, 0, 11, 5, 21, 5, 31, 0)
                       + perechi_dxf(0, 'INSERT', 8, '0', 2, 'B', 10, 0, 20, 0, 30, 0))
# Pe hârtie: (i, j) → P_PLASA[3 i + j], j pe N închis (j = 3 e j = 0); i doar 0 → 1 (M = 2, deschis).
T_PLASA = [tuple(c for k in tr for c in P_PLASA[k]) for b in range(3) for tr in
           [(b % 3, 3 + b % 3, 3 + (b + 1) % 3), (b % 3, 3 + (b + 1) % 3, (b + 1) % 3)]]

# OBJ și 3MF (felia 20.1↑e): numele, octeții, triunghiurile pe hârtie (în mm la 3MF), felul, hârtia, așezările, apoi
# câte s-au sărit (linii, puncte; obiectele de suport) și unitatea fișierului (3MF).
ALTE = [
    ('cub.obj', obj_cub(), CUB, 'obj', {'cutie': [[0, 0, 0], [10, 10, 10]], 'aria': 600.0, 'volum': 1000.0}, [{}], 0, None),
    ('tetraedru-negativ.obj', obj_tetra(), TETRA, 'obj', {'cutie': [[0, 0, 0], [4, 3, 2]], 'aria': 13.0 + math.sqrt(61.0), 'volum': 4.0},
     [{'fata': 'fata'}], 2, None),
    ('hexagon.obj', obj_hexagon(), T_HEX, 'obj', {'cutie': [[-10, -8.66, 0], [10, 8.66, 0]]}, [{}], 0, None),
    ('cub.3mf', pachet_3mf(MODEL_CUB), CUB, '3mf', {'cutie': [[0, 0, 0], [10, 10, 10]], 'aria': 600.0, 'volum': 1000.0}, [{}], 0, 'millimeter'),
    ('componente.3mf', pachet_3mf(MODEL_COMPONENTE, comprima=True), T_COMPONENTE, '3mf', {'cutie': [[1.25, 0.0, 10.0], [36.25, 22.5, 15.0]]},
     [{}, {'tura': 1}], 1, 'centimeter'),  # cutia 2 × 1 × 0,5 cm, a doua oară x' = 3,5 − y, y' = x + 0,25; apoi (0,125, 0, 1), × 10
    ('inch.3mf', pachet_3mf(MODEL_INCH), T_INCH_3MF, '3mf', {'cutie': [[0, 0, 0], [25.4, 50.8, 12.7]], 'aria': 7.0 * 25.4 ** 2, 'volum': 25.4 ** 3},
     [{}], 0, 'inch'),
    ('productie.3mf', pachet_productie(PARTI_PRODUCTIE), T_PRODUCTIE, '3mf', {'cutie': [[10, 20, 0], [12, 21, 0.5]], 'aria': 7.0, 'volum': 1.0},
     [{}], 0, 'millimeter'),
    # 3DS (felia 20.1↑i-1): cubul (fețele lui, în evantai), cu o lumină și o cameră; tetraedrul și o cutie mutată, ca două
    # obiecte într-un fișier, fără matrice, material și cadru.
    ('cub.3ds', CUB_3DS, CUB, '3ds', {'cutie': [[0, 0, 0], [10, 10, 10]], 'aria': 600.0, 'volum': 1000.0}, [{}, {'fata': 'fata'}], 2, None),
    ('doua.3ds', DOUA_3DS, TETRA + INCH_MUTAT, '3ds', {'cutie': [[0, 0, 0], [21, 22, 2]]}, [{}], 0, None),
    # DXF 3D (felia 20.1↑i-3): cubul polyface (mm), tetraedrul din fețe 3DFACE (cm), plasa închisă pe N (fără unitate).
    ('cub.dxf', CUB_DXF, CUB, 'dxf', {'cutie': [[0, 0, 0], [10, 10, 10]], 'aria': 600.0, 'volum': 1000.0}, [{}], 0, 'millimeter'),
    ('tetraedru.dxf', TETRA_DXF, T_TETRA_CM, 'dxf', {'cutie': [[0, 0, 0], [40, 30, 20]]}, [{}], 0, 'centimeter'),
    ('plasa.dxf', PLASA_DXF, T_PLASA, 'dxf', {'cutie': [[0, 0, 0], [20, 10, 5]]}, [{}], 1, None),
    # VRML (felia 20.1↑i-2): cubul (cu o cutie sărită) și tetraedrul transformat, folosit de două ori, comprimat.
    ('cub.wrl', CUB_WRL, CUB, 'vrml', {'cutie': [[0, 0, 0], [10, 10, 10]], 'aria': 600.0, 'volum': 1000.0}, [{}], 1, None),
    ('tetra.wrz', TETRA_WRZ, T_TETRA_WRZ, 'vrml', {'cutie': [[4, 0, 0], [104, 28, 34]], 'aria': 5 * (13.0 + math.sqrt(61.0)), 'volum': 8 * 4.0 + 4.0},
     [{}, {'tura': 1}], 0, None),
]

REFUZATE = [
    ('refuzat-text.stl', b'un fisier oarecare, nu un model\n', 'format'),
    ('refuzat-trunchiat.stl', stl_binar(TETRA)[:-7], 'format'),
    ('refuzat-varfuri.stl', b'solid a\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nvertex 0 0 1\nendsolid a\n', 'format'),
    ('refuzat-degenerat.stl', stl_binar([(0.0, 0.0, 0.0, 1.0, 1.0, 1.0, 2.0, 2.0, 2.0)]), 'fara-triunghiuri'),
    ('refuzat-index.obj', b'v 0 0 0\nv 1 0 0\nf 1 2 3\n', 'format'),
    ('refuzat-fara-fete.obj', b'v 0 0 0\nv 1 0 0\nv 0 1 0\n', 'fara-triunghiuri'),
    ('refuzat-fara-model.3mf', arhiva_3mf([('[Content_Types].xml', TIPURI_3MF.encode())], False), 'format'),
    ('refuzat-doctype.3mf', pachet_3mf(model_3mf('millimeter', [obiect_mesh(1, P_CUB, tri_fete(FETE_CUB))], ['<item objectid="1"/>'],
                                                 '<!DOCTYPE model [<!ENTITY a "x">]>\n')), 'format'),
    ('refuzat-index.3mf', pachet_3mf(model_3mf('millimeter', [obiect_mesh(1, P_TETRA, [(0, 1, 4)])], ['<item objectid="1"/>'])), 'format'),
    ('refuzat-nu-zip.3mf', b'PK nu e o arhiva', 'format'),
    # Felia 20.1↑e-2: un număr stricat refuză fișierul; o parte arătată de `p:path` care lipsește din arhivă, la fel.
    ('refuzat-numar.obj', b'v 0 0 0\nv 1 0 0\nv 0 1 abc\nf 1 2 3\n', 'format'),
    ('refuzat-parte-lipsa.3mf', pachet_productie({}), 'format'),
    # 3DS (felia 20.1↑i-1): trunchiat; o față spre un vârf care nu există; o plasă fără fețe.
    ('refuzat-trunchiat.3ds', CUB_3DS[:-9], 'format'),
    ('refuzat-index.3ds', fisier_3ds([('t', plasa_3ds(P_TETRA, [(0, 1, 4)]))]), 'format'),
    # DXF 3D (felia 20.1↑i-3): binar; o față spre un vârf care nu există; doar o linie.
    ('refuzat-binar.dxf', b'AutoCAD Binary DXF\r\n\x1a\x00', 'format'),
    ('refuzat-index.dxf', fisier_dxf(polyface_dxf(P_TETRA, [(0, 1, 4)])), 'format'),
    ('refuzat-fara-fete.dxf', fisier_dxf(perechi_dxf(0, 'LINE', 8, '0', 10, 0, 20, 0, 30, 0, 11, 5, 21, 5, 31, 0)), 'fara-triunghiuri'),
    # VRML (felia 20.1↑i-2): VRML 1.0; o față spre un punct care nu există; o acoladă neînchisă; doar o cutie.
    ('refuzat-v1.wrl', b'#VRML V1.0 ascii\nSeparator { Cube { } }\n', 'format'),
    ('refuzat-index.wrl', ('#VRML V2.0 utf8\nShape { geometry ' + ifs_vrml(P_TETRA, [(0, 1, 4)]) + ' }\n').encode(), 'format'),
    ('refuzat-neinchis.wrl', ('#VRML V2.0 utf8\nShape { geometry ' + ifs_vrml(P_TETRA, FETE_TETRA) + '\n').encode(), 'format'),
    ('refuzat-cutie.wrl', b'#VRML V2.0 utf8\nShape { geometry Box { size 2 2 2 } }\n', 'fara-triunghiuri'),
    ('refuzat-fara-fete.3ds', fisier_3ds([('t', bucata_3ds(0x4100, bucata_3ds(0x4110, struct.pack('<H', 1), struct.pack('<3f', 0, 0, 0))))]), 'fara-triunghiuri'),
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
    for nume, octeti, scris, fel, hartie, asezari, sarite, unitate in ALTE:
        bune = canonic(scris)
        intrare = {'nume': nume, 'fel': fel, 'triunghiuri': len(bune), 'scoase': len(scris) - len(bune), 'amprenta': amprenta(bune),
                   'hartie': hartie, 'sarite': sarite}
        if unitate is not None:
            intrare['unitate'] = unitate
        v = np.array(bune, dtype=np.float64).reshape(-1, 3)
        assert np.allclose([v.min(axis=0), v.max(axis=0)], hartie['cutie'], atol=1e-3), (nume, v.min(axis=0), v.max(axis=0))
        if fel == 'obj':
            # Martorul: trimesh recitește OBJ-ul (fără prelucrare); fețele, după ce scoate și el triunghiul fără arie.
            m = trimesh.load(io.BytesIO(octeti), file_type='obj', process=False)
            arii = trimesh.triangles.area(m.triangles)
            assert int((arii > 0).sum()) == len(bune), (nume, len(m.faces), int((arii > 0).sum()), len(bune))
            cu_arie = m.triangles[arii > 0].reshape(-1, 3)
            assert np.allclose([cu_arie.min(axis=0), cu_arie.max(axis=0)], [v.min(axis=0), v.max(axis=0)], atol=1e-6), nume
        elif fel == 'dxf':
            # Martorul e `ezdxf`; aria și volumul, din trimesh, pe rețeaua citită.
            t2, s2 = triunghiuri_dxf(octeti)
            assert canonic(t2) == bune and s2 == sarite, nume
            m = trimesh.Trimesh(vertices=v, faces=np.arange(len(v)).reshape(-1, 3), process=False)
        elif fel == 'vrml':
            # Al doilea cititor e cel de aici (`triunghiuri_vrml`); aria și volumul, din trimesh, pe rețeaua citită.
            t2, s2 = triunghiuri_vrml(octeti)
            assert canonic(t2) == bune and s2 == sarite, nume
            m = trimesh.Trimesh(vertices=v, faces=np.arange(len(v)).reshape(-1, 3), process=False)
        elif fel == '3ds':
            # Al doilea cititor e cel de aici (`triunghiuri_3ds`); aria și volumul, din trimesh, pe rețeaua citită.
            t2, s2 = triunghiuri_3ds(octeti)
            assert canonic(t2) == bune and s2 == sarite, nume
            m = trimesh.Trimesh(vertices=v, faces=np.arange(len(v)).reshape(-1, 3), process=False)
        else:
            # Al doilea cititor e ElementTree (biblioteca standard): aceleași triunghiuri ca hârtia, apoi aria și volumul,
            # din trimesh, pe rețeaua citită.
            with zipfile.ZipFile(io.BytesIO(octeti)) as z:
                alte = {n: z.read(n) for n in z.namelist() if n.endswith('.model') and n != '3D/3dmodel.model'}
                t2, s2, u2 = triunghiuri_3mf(z.read('3D/3dmodel.model'), alte)
            assert canonic(t2) == bune and s2 == sarite and u2 == unitate, nume
            m = trimesh.Trimesh(vertices=v, faces=np.arange(len(v)).reshape(-1, 3), process=False)
        if 'aria' in hartie:
            # Relativ: în inch, vârfurile în mm (× 25,4) sunt rotunjite la Float32.
            assert abs(m.area - hartie['aria']) < 1e-6 * hartie['aria'] and abs(abs(m.volume) - hartie['volum']) < 1e-6 * hartie['volum'], (nume, m.area, m.volume)
        with np.errstate(invalid='ignore'):  # hexagonul e plat: volumul 0, centrul de masă nedefinit
            intrare['martor'] = {'aria': float(m.area), 'volum': float(m.volume)}
        intrare['cazuri'] = [caz(bune, a) for a in asezari]
        fisiere[nume] = octeti
        asteptat['fisiere'].append(intrare)
    # Aceeași rețea, scrisă binar și ASCII, are aceeași amprentă; cubul și tetraedrul, la fel în OBJ și 3MF.
    dupa = {f['nume']: f['amprenta'] for f in asteptat['fisiere']}
    assert dupa['cub.stl'] == dupa['cub-ascii.stl'] and dupa['tetraedru-solid-binar.stl'] == dupa['tetraedru-crlf.stl']
    assert dupa['cub.stl'] == dupa['cub.obj'] == dupa['cub.3mf'] == dupa['cub.3ds'] == dupa['cub.wrl'] == dupa['cub.dxf'] and dupa['tetraedru-crlf.stl'] == dupa['tetraedru-negativ.obj']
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
                comis = f.read()
            if nume.endswith('.3mf') and octeti[:2] == b'PK' and len(octeti) > 30:
                # Deflate-ul poate ieși altfel cu alt zlib: arhivele se compară pe intrări (numele și octeții lor).
                with zipfile.ZipFile(io.BytesIO(comis)) as a, zipfile.ZipFile(io.BytesIO(octeti)) as b:
                    assert [(i.filename, a.read(i)) for i in a.infolist()] == [(i.filename, b.read(i)) for i in b.infolist()], 'alte intrări în ' + nume
            else:
                assert comis == octeti, 'alți octeți în ' + nume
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
