# Lista de otrăvuri a feliei 3.By-3 (a doua recenzie a lui 3.By; ADR 0158), 26.12.2026: a recenzentului (X01–X10) și a autorului:
# ponderea unui Transform plătită doar la vizita a doua, plafoanele nodurilor și câmpurilor VRML, TIFF-ul ca relief fără RGBA
# întreg (cu orientarea), PNG-ul pe 16 biți (canalele din antet, blocurile, fișierul). Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă a ramurii, după commit. Mutările listelor mai vechi (3.By, 18.1g) pe codul nou sunt
# făcute în listele lor.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/relief/png16.ts'
R = 'src/jobs/calculRelief.ts'
V = 'src/model3d/vrml.ts'
T = 'src/trasare/tiff.ts'

# ── Ale recenzentului ────────────────────────────────────────────────────────────────────────────────────────────────
o('X01', P, "out.set(gri(unRand, latime, 1, sursa), (inaltime - 1 - y) * latime);", "out.set(gri(unRand, latime, 1, 'l'), (inaltime - 1 - y) * latime);", 'g', 'gri ignoră sursa')
o('X02', P, "const c = x >= bpp && y > 0 ? brut[q + x - rand - bpp] ?? 0 : 0;", "const c = x >= bpp && y > 0 ? brut[q + x - rand - bpp + 1] ?? 0 : 0;", 'g', 'Paeth: c citit greșit')
o('X03', P, "const a = x >= bpp ? brut[q + x - bpp] ?? 0 : 0,", "const a = x >= oct ? brut[q + x - oct] ?? 0 : 0,", 'g', 'a la distanța unui eșantion, nu a unui pixel')
o('X04', P, "if (inaltime * rand > (plafoane.octetiDesfacuti", "if (inaltime * pas > (plafoane.octetiDesfacuti", 'p', 'plafonul fără octeții de filtru')
o('X05', P, "if (total < n) out.set(x.value.subarray(0, n - total), total);", "if (total < n) out.set(x.value, total);", 'p', 'surplusul scris peste capăt')
o('X06', P, "if (++blocuri > (plafoane.blocuriMaxime", "if (blocuri++ > (plafoane.blocuriMaxime", 'p', 'blocurile cu unu în plus')
o('X07', R, "if (b.size > OCTETI_IMAGINE_MAXIMI) return", "if (b.size >= OCTETI_IMAGINE_MAXIMI) return", 'p', 'chiar 400 MiB refuzat')
o('X08', R, "f.celula !== undefined ? 'l' : c.optiuni.sursa);", "f.celula !== undefined ? 'l' : 'l');", 'g', 'relieful ignoră sursa')
o('X09', P, "gris = canale <= 2", "gris = canale <= 1", 'g', 'gri cu alfa citit ca RGB')
o('X10', P, "  if (brut.length < inaltime * rand) return { eroare: 'stricat' };\n", "\n", 'p', 'un IDAT scurt citit cu zerouri')

# ── VRML ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('V01', V, "if (vizitate.has(x)) muncit(0, LUCRU_TRANSFORM - 1); else vizitate.add(x);", "muncit(0, LUCRU_TRANSFORM - 1);", 'v', 'ponderea la fiecare Transform: fișierele cinstite refuzate')
o('V02', V, "if (vizitate.has(x)) muncit(0, LUCRU_TRANSFORM - 1); else vizitate.add(x);", "vizitate.add(x);", 'v', 'nicio pondere')
o('V03', V, "if (++noduri > noduriMaxime) {", "if (false) {", 'v', 'nodurile parsate fără plafon')
o('V04', V, "if (++noduri > noduriMaxime) {", "if (++noduri >= noduriMaxime) {", 'v', 'chiar la plafonul nodurilor, refuzat')
o('V05', V, "if (!n.f.has(camp) && ++campuri > campuriMaxime) {", "if (false) {", 'v', 'câmpurile parsate fără plafon')
o('V06', V, "if (!n.f.has(camp) && ++campuri > campuriMaxime) {", "if (++campuri > campuriMaxime) {", 'v', 'un câmp repetat numărat de două ori')
o('V07', V, "const NODURI_MAXIME = 4_000_000;", "const NODURI_MAXIME = 40_000_000;", 'v', 'plafonul nodurilor de zece ori mai mare')

# ── TIFF ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('T01', R, "const q = indexOrientat(x, y, W, H, orientare);", "const q = y * w + x;", 't', 'orientarea TIFF ignorată')
o('T02', R, "const intors = orientare >= 5 && orientare <= 8, w", "const intors = orientare >= 6 && orientare <= 8, w", 't', 'orientarea 5 nu mai schimbă laturile')
o('T03', R, "out[(h - 1 - Math.floor(q / w)) * w + (q % w)]", "out[Math.floor(q / w) * w + (q % w)]", 't', 'rândurile întoarse pe dos')
o('T04', T, "\n    case 6: X = H - 1 - y; Y = x; break;", "\n    case 6: X = y; Y = x; break;", 't', 'orientarea 6 greșită')
o('T05', R, "s = sursa(undefined);", "s = 'l' as const;", 't', 'TIFF-ul ignoră sursa')

# ── PNG ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('F01', R, "if (canale && cap[28] === 0 && inaltime * (latime * canale * 2 + 1) > OCTETI_DESFACUTI_MAXIMI) return", "if (false) return", 'p', 'canalele nu se mai judecă din antet')
o('F02', R, "if (p.eroare === 'prea-multe-blocuri') return", "if (p.eroare === 'stricat') return", 'p', 'prea multe blocuri: „browserul nu decodează”')
o('F03', R, "Math.ceil(b.size / (1 << 20))} MiB", "Math.floor(b.size / (1 << 20))} MiB", 'p', '„are 400 MiB; cel mult 400 MiB”')
o('F04', R, "gri: p.gri(sursa(fisier))", "gri: p.gri('l')", 'g', 'relieful PNG16 ignoră sursa')

SETURI = {
    'v': ['test/unit/model3d.vrml.vizite.test.ts', 'test/unit/model3d.vrml.test.ts'],
    'p': ['test/unit/png16.plafon.test.ts', 'test/unit/png16.test.ts'],
    'g': ['test/unit/png16.test.ts', 'test/unit/relief.calcul.test.ts', 'test/unit/png16.plafon.test.ts'],
    't': ['test/unit/relief.tiff.test.ts'],
}
