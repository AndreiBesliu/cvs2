"""Oracolul independent al feliilor pe Z ale laserului (ADR 0390 §5, precizarea din 06.12, felia 17.D↑d-2): recitește
`laser-felii.dxf` (ezdxf), `laser-felii.svg` (cititorul XML al lui Python) și `laser-felii-mult.zip` și le judecă față de grila
de pe hârtie a corpusului (`GRILA_FELII` din `scripts/export2d-corpus.ts`), fără nimic din `src/`. Folosire:
`python test/oracles-py/export2d_laser_felii.py <dosar>`; codul de ieșire 1 la orice abatere.

Grila, din descrierea corpusului: 24 × 18 celule de 1,5 mm, centrul celulei (i, j) la ((i + ½)·1,5, (j + ½)·1,5) în grilă,
dusă pe foaie cu x' = 100 − y, y' = 40 + x; adâncimea d(i, j) = min(3, ((7i + 13j + ij) mod 11) · 0,4), iar în afara grilei 0.
Cu pasul Δ, felia k e regiunea {d ≥ (k − ½)·Δ}, iar K = numărul feliilor care au cel puțin un centru (ADR 0390 §5.3).

Ce se judecă, pe fiecare felie (§5.4–§5.5):
- par-impar: fiecare centru al grilei (și al inelului din jur, cu d = 0) e în felie exact când d ≥ prag;
- fiecare vârf stă pe latura dintre două centre vecine, la interpolarea liniară a pragului (d de o parte ≥ prag, de cealaltă <);
- conturul de afară e trigonometric, o gaură orară (adâncimea în cuprindere, pe foaie, cu Y în sus); fără vârfuri coliniare;
- straturile: `FELIA-01`…`FELIA-K` chiar după gravare, înaintea marcării și a tăierii (tăierea e ultima, §4), cu culori
  distincte, altele decât roșul, albastrul și negrul celor trei;
- SVG-ul (LightBurn) are aceleași contururi ca DXF-ul (RDWorks), ca linie; peste 27 de felii, arhiva: câte un fișier pe strat,
  numerotate în ordinea tăierii (feliile, apoi rama, ultima), fiecare doar cu stratul lui.
"""
import io
import math
import sys
import xml.etree.ElementTree as ET
import zipfile

import ezdxf

sys.stdout.reconfigure(encoding='utf-8')

NX, NY, CEL, PODEA = 24, 18, 1.5, 3.0
H = 200.0  # înălțimea foii: în SVG, y' = H − y
TREI = {0xFF0000, 0x0000FF, 0x000000}
probleme = []


def verifica(cond, mesaj):
    if not cond:
        probleme.append(mesaj)


def adancime(i, j):
    """Adâncimea centrului (i, j); în afara grilei (inelul), 0."""
    if i < 0 or j < 0 or i >= NX or j >= NY:
        return 0.0
    return min(PODEA, ((7 * i + 13 * j + i * j) % 11) * 0.4)


def pe_foaie(gx, gy):
    return (100.0 - gy, 40.0 + gx)


def din_foaie(x, y):
    return (y - 40.0, 100.0 - x)


def centru(i, j):
    return pe_foaie((i + 0.5) * CEL, (j + 0.5) * CEL)


def felii_pe_hartie(pas):
    dmax = max(adancime(i, j) for j in range(NY) for i in range(NX))
    K = math.floor(dmax / pas + 0.5) if dmax >= pas / 2 else 0
    praguri = []
    for k in range(1, K + 1):
        prag = (k - 0.5) * pas
        if not any(adancime(i, j) >= prag for j in range(NY) for i in range(NX)):
            break
        praguri.append(prag)
    return praguri


def in_par_impar(p, poligoane):
    x, y = p
    n = 0
    for pts in poligoane:
        for a in range(len(pts)):
            (x1, y1), (x2, y2) = pts[a], pts[(a + 1) % len(pts)]
            if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
                n += 1
    return n % 2 == 1


def arie(pts):
    return sum(pts[a][0] * pts[(a + 1) % len(pts)][1] - pts[(a + 1) % len(pts)][0] * pts[a][1] for a in range(len(pts))) / 2


def judeca_felia(poligoane, prag, unde, tol):
    # Par-impar pe toate centrele, cu inelul din jur.
    gresite = [(i, j) for j in range(-1, NY + 1) for i in range(-1, NX + 1)
               if in_par_impar(centru(i, j), poligoane) != (adancime(i, j) >= prag)]
    verifica(not gresite, f'{unde}: {len(gresite)} centre de partea greșită a pragului {prag:.4f}, de pildă {gresite[:3]}')
    for pts in poligoane:
        verifica(len(pts) >= 3, f'{unde}: un contur cu {len(pts)} vârfuri')
        # Fiecare vârf, pe o latură dintre două centre, la interpolarea pragului.
        for (x, y) in pts:
            gx, gy = din_foaie(x, y)
            u, v = gx / CEL - 0.5, gy / CEL - 0.5
            if abs(u - round(u)) <= tol / CEL:
                i, j0 = round(u), math.floor(v)
                d1, d2, t = adancime(i, j0), adancime(i, j0 + 1), v - j0
            elif abs(v - round(v)) <= tol / CEL:
                j, i0 = round(v), math.floor(u)
                d1, d2, t = adancime(i0, j), adancime(i0 + 1, j), u - i0
            else:
                verifica(False, f'{unde}: vârful ({x}, {y}) nu e pe o latură a grilei')
                continue
            if not ((d1 >= prag) != (d2 >= prag)):
                verifica(False, f'{unde}: vârful ({x}, {y}) e pe o latură pe care pragul nu trece (d {d1}, {d2})')
                continue
            verifica(abs(t - (prag - d1) / (d2 - d1)) * CEL <= tol, f'{unde}: vârful ({x}, {y}) nu e la interpolarea pragului')
        # Fără vârfuri coliniare (§5.4: se unesc).
        n = len(pts)
        for a in range(n):
            (x0, y0), (x1, y1), (x2, y2) = pts[a - 1], pts[a], pts[(a + 1) % n]
            cr = (x1 - x0) * (y2 - y1) - (y1 - y0) * (x2 - x1)
            verifica(abs(cr) > 1e-9, f'{unde}: vârf coliniar în ({x1}, {y1})')
    # Orientarea: de afară trigonometric, gaura orară.
    for a, pts in enumerate(poligoane):
        adanc = sum(1 for b, alt in enumerate(poligoane) if b != a and in_par_impar(pts[0], [alt]))
        verifica((arie(pts) > 0) == (adanc % 2 == 0), f'{unde}: un contur cu adâncimea {adanc} are aria {arie(pts):.4f}')


def judeca_dxf(dosar, praguri):
    doc = ezdxf.readfile(f'{dosar}/laser-felii.dxf')
    verifica(len(doc.audit().errors) == 0, 'laser-felii.dxf: erori la audit')
    nume = [f'FELIA-{k:02d}' for k in range(1, len(praguri) + 1)]
    straturi = {l.dxf.name: l for l in doc.layers if l.dxf.name != 'Defpoints'}
    verifica(set(straturi) == {'0', 'TAIERE', *nume}, f'laser-felii.dxf: straturile {sorted(straturi)}')
    culori = {}
    for n in nume:
        l = straturi.get(n)
        if l is None:
            continue
        verifica(l.dxf.hasattr('true_color'), f'laser-felii.dxf: {n} fără culoarea exactă')
        culori[n] = l.dxf.get('true_color')
    verifica(len(set(culori.values())) == len(culori), f'laser-felii.dxf: culori repetate {culori}')
    verifica(not (set(culori.values()) & TREI), f'laser-felii.dxf: o felie are culoarea unuia dintre cele trei straturi {culori}')
    ent = list(doc.modelspace())
    ordine = [e.dxf.layer for e in ent]
    asteptata = [*nume, 'TAIERE']  # corpusul n-are gravare sau marcare: feliile, apoi tăierea
    verifica(ordine == sorted(ordine, key=asteptata.index), f'laser-felii.dxf: ordinea straturilor {ordine}')
    rama = [e for e in ent if e.dxf.layer == 'TAIERE']
    verifica(len(rama) == 1 and {(round(x, 9), round(y, 9)) for (x, y, *_r) in rama[0].get_points('xyseb')}
             == {(20, 20), (70, 20), (70, 60), (20, 60)}, 'laser-felii.dxf: rama nu e cea de pe hârtie')
    pe_felii = {}
    for n, prag in zip(nume, praguri):
        poli = [e for e in ent if e.dxf.layer == n]
        for e in poli:
            verifica(e.dxftype() == 'LWPOLYLINE' and e.closed, f'laser-felii.dxf: pe {n}, {e.dxftype()} deschisă')
            verifica(all(b == 0 for (*_r, b) in e.get_points('xyseb')), f'laser-felii.dxf: pe {n}, o polilinie cu arce')
        pts = [[(x, y) for (x, y, *_r) in e.get_points('xyseb')] for e in poli]
        judeca_felia(pts, prag, f'laser-felii.dxf, {n}', 1e-9)
        pe_felii[n] = pts
    return pe_felii, culori


def grupuri_svg(text):
    rad = ET.fromstring(text)
    ns = '{http://www.w3.org/2000/svg}'
    return [g for g in rad if g.tag == f'{ns}g'], ns


def poligoane_svg(g, ns):
    r = []
    for p in g.iter(f'{ns}path'):
        d = p.get('d')
        verifica(set(d) <= set('MLZ0123456789.- '), f'SVG: calea {d[:40]}… are altceva decât linii')
        v = [float(x) for x in d.replace('M', ' ').replace('L', ' ').replace('Z', ' ').replace('-', ' -').split()]
        r.append([(v[k], H - v[k + 1]) for k in range(0, len(v) - 1, 2)][:-1])  # ultimul punct închide conturul
    return r


def judeca_svg(dosar, pe_felii, culori):
    grupuri, ns = grupuri_svg(open(f'{dosar}/laser-felii.svg', encoding='utf-8').read())
    verifica([g.get('id') for g in grupuri] == [*pe_felii, 'TAIERE'], f'laser-felii.svg: grupurile {[g.get("id") for g in grupuri]}')
    for g in grupuri[:-1]:
        n = g.get('id')
        verifica(g.get('fill') == 'none', f'laser-felii.svg: {n} nu e ca linie')
        verifica(int(g.get('stroke', '#?')[1:], 16) == culori.get(n), f'laser-felii.svg: {n} are culoarea {g.get("stroke")}, nu ca în DXF')
        # Aceleași contururi, vârf cu vârf, la 1e-6 (SVG-ul scrie 6 zecimale): fiecare contur din SVG are perechea lui în DXF.
        ramase = list(pe_felii.get(n, []))
        for pts in poligoane_svg(g, ns):
            pereche = next((d for d in ramase if len(d) == len(pts)
                            and all(abs(a[0] - b[0]) <= 1e-6 and abs(a[1] - b[1]) <= 1e-6 for a, b in zip(pts, d))), None)
            verifica(pereche is not None, f'laser-felii.svg: pe {n}, un contur de {len(pts)} vârfuri nu e în DXF')
            if pereche is not None:
                ramase.remove(pereche)
        verifica(not ramase, f'laser-felii.svg: pe {n}, {len(ramase)} contururi din DXF lipsesc')


def judeca_arhiva(dosar):
    praguri = felii_pe_hartie(0.1)
    verifica(len(praguri) == 30, f'laser-felii-mult.zip: pe hârtie, {len(praguri)} felii, nu 30')
    z = zipfile.ZipFile(f'{dosar}/laser-felii-mult.zip')
    nume = z.namelist()
    K = len(praguri)
    verifica(nume == [*[f'{k}-FELIA-{k:02d}.svg' for k in range(1, K + 1)], f'{K + 1}-TAIERE.svg'],
             f'laser-felii-mult.zip: fișierele {nume[:3]}… {nume[-1:]} ({len(nume)})')
    g0, _ = grupuri_svg(z.read(nume[-1]).decode('utf-8'))
    verifica([g.get('id') for g in g0] == ['TAIERE'], f'laser-felii-mult.zip: ultimul fișier are {[g.get("id") for g in g0]}')
    for k, prag in enumerate(praguri, start=1):
        f = f'{k}-FELIA-{k:02d}.svg'
        if f not in nume:
            continue
        g, ns = grupuri_svg(z.read(f).decode('utf-8'))
        verifica([x.get('id') for x in g] == [f'FELIA-{k:02d}'], f'laser-felii-mult.zip: {f} are {[x.get("id") for x in g]}')
        if g:
            judeca_felia(poligoane_svg(g[0], ns), prag, f'laser-felii-mult.zip, {f}', 1e-6)
    return len(praguri)


def main(dosar):
    praguri = felii_pe_hartie(0.6)
    verifica(len(praguri) == 5, f'pe hârtie, {len(praguri)} felii cu pasul 0,6, nu 5')
    pe_felii, culori = judeca_dxf(dosar, praguri)
    judeca_svg(dosar, pe_felii, culori)
    n_mult = judeca_arhiva(dosar)
    if probleme:
        print('FELIILE LASERULUI: abateri față de hârtie:')
        for x in probleme[:40]:
            print('  -', x)
        sys.exit(1)
    n = sum(len(v) for v in pe_felii.values())
    print(f'feliile laserului: {len(praguri)} felii ({n} contururi) în DXF și SVG, {n_mult} în arhivă, fiecare cu centrele '
          f'grilei de partea bună a pragului și vârfurile la interpolarea lui (ezdxf {ezdxf.__version__})')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.tmp/export2d')
