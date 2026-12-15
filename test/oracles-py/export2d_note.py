"""Oracolul independent al notelor operațiilor în exportul 2D (ADR 0332, feliile 10.4↑z-6, z-7 și z-8): recitește `note.dxf` (ezdxf),
`note.svg` (ElementTree), `note.pdf` (PyMuPDF), `note.eps` (prin Ghostscript, `note-eps.pdf`) și `note-trasaturi.dxf` (ezdxf și fontTools) și le compară cu notele pe
hârtie.

Corpusul e descris în antetul lui `scripts/export2d-corpus.ts` (notele, pe foaia goală a cotelor, fără conturul foii); valorile
de aici sunt scrise din descriere și din regulile notelor din ADR 0332 (nota centrată la 0,6 · h deasupra piesei; la găuri,
săgeata din cerc la 45°, până la r + h, umărul de h / 2, textul cu baza la 0,35 · h sub cot, începând la 0,7 · h după el),
nu din codul aplicației (nimic din `src/`). Textul e scris în Helvetica, cu majuscula de h: mărimea fontului e h / 0,718
(CapHeight 718 din AFM-ul Adobe); lățimea unui text e suma lățimilor semnelor lui, date de PyMuPDF (`helv`).
"""
import math
import os
import re
import sys
import xml.etree.ElementTree as ET

import ezdxf
import fitz
from ezdxf import bbox as ezbbox
from fontTools.ttLib import TTFont

K = 72 / 25.4
TOL = 1e-6
TOL_PDF = 0.002
H = 3.5
MARIME = H / 0.718
STRAT = 'DIM_1'
CULOARE = '#ff8800'
FOAIE_H = 200

probleme = []


def verifica(cond, mesaj):
    if not cond:
        probleme.append(mesaj)


def aproape(a, b, tol):
    return abs(a - b) <= tol


# Literele românești din afara WinAnsi: lățimile din AFM-ul Adobe al lui Helvetica (abreve, Abreve, scommaaccent, Scommaaccent,
# tcommaaccent, Tcommaaccent); PyMuPDF nu le știe (dă lățimea spațiului).
AFM_ROMANE = {'ă': 556, 'Ă': 667, 'ș': 500, 'Ș': 667, 'ț': 278, 'Ț': 611}


def latime(text):
    # Semn cu semn: pe un șir întreg cu semne din afara ASCII, `get_text_length` dă altă sumă decât lățimile AFM ale semnelor.
    return sum(AFM_ROMANE[c] / 1000 * MARIME if c in AFM_ROMANE else fitz.get_text_length(c, fontname='helv', fontsize=MARIME) for c in text)


U = math.sqrt(0.5)
C, R = (220, 100), 15
A = (C[0] + R * U, C[1] + R * U)
B = (C[0] + (R + H) * U, C[1] + (R + H) * U)
UMAR = (B[0] + H / 2, B[1])
NOTA = 'Exterior 3 mm'
GAURI = '2× Ø30 adânc 8 mm'
NOTA_RO = 'Degroșare 2 mm'
# Fiecare text: mijlocul bazei, pe hârtie.
TEXTE = {
    NOTA: (100, 100 + 0.6 * H),
    NOTA_RO: (100, 170 + 0.6 * H),
    GAURI: (B[0] + 0.7 * H + latime(GAURI) / 2, B[1] - 0.35 * H),
}


def din_mtext(s):
    return re.sub(r'\\U\+([0-9A-Fa-f]{4})', lambda m: chr(int(m.group(1), 16)), s)


def verifica_dxf(cale):
    doc = ezdxf.readfile(cale)
    msp = doc.modelspace()
    verifica(STRAT in doc.layers, f'{cale}: stratul {STRAT} lipsește')
    texte = [e for e in msp if e.dxftype() == 'MTEXT']
    verifica(len(texte) == 3, f'{cale}: {len(texte)} MTEXT, nu 3')
    vazute = set()
    for e in texte:
        t = din_mtext(e.text)
        verifica(t in TEXTE, f'{cale}: text neașteptat {t!r}')
        if t not in TEXTE:
            continue
        vazute.add(t)
        x, y = TEXTE[t]
        p = e.dxf.insert
        verifica(e.dxf.layer == STRAT, f'{cale}: {t!r} pe stratul {e.dxf.layer}')
        verifica(e.dxf.attachment_point == 5, f'{cale}: {t!r} agățat în {e.dxf.attachment_point}, nu la mijloc (5)')
        verifica(aproape(p.x, x, TOL) and aproape(p.y, y + H / 2, TOL), f'{cale}: {t!r} la ({p.x}, {p.y}), nu la ({x}, {y + H / 2})')
        verifica(aproape(e.dxf.char_height, H, TOL), f'{cale}: {t!r} cu înălțimea {e.dxf.char_height}')
    verifica(vazute == set(TEXTE), f'{cale}: lipsesc {set(TEXTE) - vazute}')
    linii = [e for e in msp if e.dxftype() == 'LWPOLYLINE']
    verifica(len(linii) == 1, f'{cale}: {len(linii)} polilinii, nu una (săgeata găurilor)')
    if linii:
        pts = [(p[0], p[1]) for p in linii[0].get_points('xy')]
        asteptat = [A, B, UMAR]
        verifica(len(pts) == 3 and all(aproape(p[0], q[0], TOL) and aproape(p[1], q[1], TOL) for p, q in zip(pts, asteptat)),
                 f'{cale}: săgeata {pts}, nu {asteptat}')
        verifica(linii[0].dxf.layer == STRAT, f'{cale}: săgeata pe stratul {linii[0].dxf.layer}')
    alte = [e.dxftype() for e in msp if e.dxftype() not in ('MTEXT', 'LWPOLYLINE')]
    verifica(alte == [], f'{cale}: entități în plus {alte}')


def verifica_svg(cale):
    ns = {'s': 'http://www.w3.org/2000/svg'}
    rad = ET.parse(cale).getroot()
    texte = rad.findall('.//s:text', ns)
    verifica(len(texte) == 3, f'{cale}: {len(texte)} texte, nu 3')
    for e in texte:
        t = e.text or ''
        verifica(t in TEXTE, f'{cale}: text neașteptat {t!r}')
        if t not in TEXTE:
            continue
        x, y = TEXTE[t]
        verifica(e.get('text-anchor') == 'middle', f'{cale}: {t!r} nu e centrat')
        verifica(aproape(float(e.get('x')), x, 1e-5) and aproape(float(e.get('y')), FOAIE_H - y, 1e-5),
                 f'{cale}: {t!r} la ({e.get("x")}, {e.get("y")}), nu la ({x}, {FOAIE_H - y})')
        verifica(aproape(float(e.get('font-size')), MARIME, 1e-5), f'{cale}: {t!r} cu mărimea {e.get("font-size")}')
        verifica((e.get('fill') or '').lower() == CULOARE, f'{cale}: {t!r} cu culoarea {e.get("fill")}')
    cai = rad.findall('.//s:path', ns)
    verifica(len(cai) == 1, f'{cale}: {len(cai)} căi, nu una (săgeata găurilor)')
    if cai:
        nr = [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?', cai[0].get('d'))]
        pts = list(zip(nr[0::2], nr[1::2]))
        asteptat = [(p[0], FOAIE_H - p[1]) for p in (A, B, UMAR)]
        verifica(len(pts) == 3 and all(aproape(p[0], q[0], 1e-5) and aproape(p[1], q[1], 1e-5) for p, q in zip(pts, asteptat)),
                 f'{cale}: săgeata {pts}, nu {asteptat}')


def verifica_pdf(cale):
    pag = fitz.open(cale)[0]
    desene = pag.get_drawings()
    puncte = [p for d in desene for it in d['items'] if it[0] == 'l' for p in (it[1], it[2])]
    verifica(len(puncte) >= 2, f'{cale}: săgeata lipsește')
    if len(puncte) < 2:
        return
    # Locul hârtiei pe pagină, din primul capăt al săgeții (A): x în dreapta, y în jos.
    x0 = puncte[0].x / K - A[0]
    y0 = puncte[0].y / K + A[1]
    pe_pagina = lambda p: ((p[0] + x0) * K, (y0 - p[1]) * K)  # noqa: E731
    for q, p in zip(puncte[1:2] + puncte[3:4], [B, UMAR]):
        e = pe_pagina(p)
        verifica(aproape(q.x / K, e[0] / K, TOL_PDF) and aproape(q.y / K, e[1] / K, TOL_PDF), f'{cale}: săgeata trece prin {q}, nu prin {e}')
    spans = [s for b in pag.get_text('dict')['blocks'] for l in b.get('lines', []) for s in l['spans']]
    verifica(len(spans) == 3, f'{cale}: {len(spans)} texte, nu 3')
    for s in spans:
        t = s['text']
        verifica(t in TEXTE, f'{cale}: text neașteptat {t!r}')
        if t not in TEXTE:
            continue
        x, y = TEXTE[t]
        e = pe_pagina((x - latime(t) / 2, y))
        o = s['origin']
        verifica(aproape(o[0] / K, e[0] / K, TOL_PDF) and aproape(o[1] / K, e[1] / K, TOL_PDF),
                 f'{cale}: {t!r} începe la ({o[0] / K:.4f}, {o[1] / K:.4f}) mm, nu la ({e[0] / K:.4f}, {e[1] / K:.4f})')
        verifica(aproape(s['size'] / K, MARIME, TOL_PDF), f'{cale}: {t!r} cu mărimea {s["size"] / K} mm')


def verifica_eps(cale):
    """EPS-ul trecut prin Ghostscript (`note-eps.pdf`): cele trei texte, cu literele lor (ș din vectorul de codare), la mărimea
    lor; locul îl dau probele unitare și PDF-ul (Ghostscript mută pagina după BoundingBox)."""
    if not os.path.exists(cale):
        verifica(False, f'{cale} lipsește: EPS-ul n-a trecut prin Ghostscript')
        return
    pag = fitz.open(cale)[0]
    spans = [s for b in pag.get_text('dict')['blocks'] for l in b.get('lines', []) for s in l['spans']]
    texte = sorted(s['text'] for s in spans)
    verifica(texte == sorted(TEXTE), f'{cale}: textele {texte}, nu {sorted(TEXTE)}')
    for s in spans:
        verifica(aproape(s['size'] / K, MARIME, TOL_PDF), f'{cale}: {s["text"]!r} cu mărimea {s["size"] / K} mm')


# Felia 10.4↑z-8: aceleași note ca trăsăturile fontului cu o singură linie (Relief SingleLine), în `note-trasaturi.dxf`. Pe
# hârtie, din font (fontTools, fără nimic din `src/`): majuscula e vârful lui H, deci scara e h / yMax(H); textul e așezat pe
# avansuri, centrat pe lățimea lor în mijlocul bazei; cerneala lui are, pe verticală, exact marginile glifelor scalate, iar pe
# orizontală, marginile cu avansurile dinaintea lor (crenarea, neluată aici, mută literele cu sutimi: toleranța o cuprinde).
FONT_LINIE = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'fonturi', 'relief-singleline.ttf')
TOL_LINIE = 0.15


def cerneala(text):
    f = TTFont(FONT_LINIE)
    cmap, glyf, hmtx = f.getBestCmap(), f['glyf'], f['hmtx']
    k = H / glyf['H'].yMax
    x, xs, ys = 0.0, [], []
    for c in text:
        n = cmap[ord(c)]
        g = glyf[n]
        if getattr(g, 'numberOfContours', 0) != 0 and hasattr(g, 'xMin'):
            xs += [x + g.xMin * k, x + g.xMax * k]
            ys += [g.yMin * k, g.yMax * k]
        x += hmtx[n][0] * k
    return min(xs) - x / 2, max(xs) - x / 2, min(ys), max(ys)


def verifica_trasaturi(cale):
    doc = ezdxf.readfile(cale)
    msp = doc.modelspace()
    toate = list(msp)
    verifica(not any(e.dxftype() in ('MTEXT', 'TEXT') for e in toate), f'{cale}: text în fișier, nu trăsături')
    verifica(all(e.dxf.layer == STRAT for e in toate), f'{cale}: entități în afara stratului {STRAT}')
    sageti = [e for e in toate if e.dxftype() == 'LWPOLYLINE' and len(e) == 3
              and all(aproape(p[0], q[0], TOL) and aproape(p[1], q[1], TOL) for p, q in zip(e.get_points('xy'), [A, B, UMAR]))]
    verifica(len(sageti) == 1, f'{cale}: {len(sageti)} săgeți ale găurilor, nu una')
    restul = [e for e in toate if e not in sageti]

    def cutie(fereastra):
        x0, y0, x1, y1 = fereastra
        sel = [e for e in restul if (b := ezbbox.extents([e])).has_data and x0 <= b.center.x <= x1 and y0 <= b.center.y <= y1]
        verifica(len(sel) > 3, f'{cale}: prea puține trăsături în {fereastra}')
        b = ezbbox.extents(sel)
        return b.extmin.x, b.extmax.x, b.extmin.y, b.extmax.y

    for text, (x, y) in [(NOTA, (100, 100 + 0.6 * H)), (NOTA_RO, (100, 170 + 0.6 * H))]:
        a0, a1, b0, b1 = cerneala(text)
        c0, c1, d0, d1 = cutie((40, y - 2, 160, y + 6))
        for v, w, nume in [(c0, x + a0, 'stânga'), (c1, x + a1, 'dreapta'), (d0, y + b0, 'jos'), (d1, y + b1, 'sus')]:
            verifica(aproape(v, w, TOL_LINIE), f'{cale}: {text!r}, marginea din {nume} la {v:.3f}, nu la {w:.3f}')
    a0, a1, b0, b1 = cerneala(GAURI)
    y = B[1] - 0.35 * H
    c0, c1, d0, d1 = cutie((UMAR[0], y - 2, UMAR[0] + 80, y + 6))
    verifica(c0 >= B[0] + 0.7 * H - TOL_LINIE and c0 <= B[0] + 0.7 * H + 0.5, f'{cale}: textul găurilor începe la {c0:.3f}, nu la {B[0] + 0.7 * H:.3f}')
    verifica(aproape(c1 - c0, a1 - a0, TOL_LINIE * 2), f'{cale}: textul găurilor lat de {c1 - c0:.3f}, nu de {a1 - a0:.3f}')
    verifica(aproape(d0, y + b0, TOL_LINIE) and aproape(d1, y + b1, TOL_LINIE), f'{cale}: textul găurilor între {d0:.3f} și {d1:.3f}, nu {y + b0:.3f} și {y + b1:.3f}')


def main(dosar):
    verifica_dxf(os.path.join(dosar, 'note.dxf'))
    verifica_svg(os.path.join(dosar, 'note.svg'))
    verifica_pdf(os.path.join(dosar, 'note.pdf'))
    verifica_eps(os.path.join(dosar, 'note-eps.pdf'))
    verifica_trasaturi(os.path.join(dosar, 'note-trasaturi.dxf'))
    if probleme:
        for p in probleme:
            print('PROBLEMĂ:', p)
        sys.exit(1)
    print('notele în exportul 2D: DXF, SVG, PDF și EPS (prin Ghostscript), ca pe hârtie (3 texte, cu ș; săgeata găurilor) și notele ca trăsături în DXF')


if __name__ == '__main__':
    main(sys.argv[1])
