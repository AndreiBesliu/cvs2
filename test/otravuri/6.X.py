# Lista de otrăvuri a feliei 6.X↑ (unealta Arc: arcul de cerc din trei clicuri; cererea owner-ului din 30.11.2026), alese de
# autor: sensul și mărimea arcului prin trei puncte, coliniarele, împărțirea arcului mare în două, limitele formei, semicercul
# cu Shift, arcul din centru și baleiajul strâns din mișcare, apoi, în browser, tasta, clicurile, Backspace, Esc și felul ținut.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/arcCalcul.ts'
U = 'src/app/UnealtaArc.tsx'
E = 'src/app/Editare.tsx'
D = 'src/app/desenCalcul.ts'

o('U01', C, "const stanga = (m.x - a.x) * (b.y - a.y) - (m.y - a.y) * (b.x - a.x) > 0;",
  "const stanga = (m.x - a.x) * (b.y - a.y) - (m.y - a.y) * (b.x - a.x) < 0;", 'unit', 'sensul arcului prin trei puncte, întors')
o('U02', C, "const bulge = Math.tan((Math.PI - fi) / 2);", "const bulge = Math.tan(fi / 2);", 'unit',
  'bulge-ul din unghiul înscris, nu din suplementul lui (arcul mic în locul celui mare)')
o('U03', C, "if (Math.abs(cruce) <= 1e-9 * marime) return null;", "if (cruce === Infinity) return null;", 'unit',
  'punctele coliniare nu mai sunt refuzate')
o('U04', C, "if (Math.abs(cruce) <= 1e-9 * marime) return null;", "if (Math.abs(cruce) < 1e-9 * marime) return null;", 'unit',
  'două puncte în același loc (produsul 0, mărimea 0) nu mai sunt refuzate')
o('U05', C, "if (k <= 1) return {", "if (k <= 1e9) return {", 'unit', 'arcul de peste 180° rămâne un singur arc')
o('U06', C, "const u = cerc.start + cerc.baleiaj / 2;", "const u = cerc.start + cerc.baleiaj / 3;", 'unit',
  'arcul mare, împărțit la o treime, nu la mijloc')
o('U07', C, "const jumatate = Math.tan(cerc.baleiaj / 8);", "const jumatate = Math.tan(cerc.baleiaj / 4);", 'unit',
  'jumătățile arcului mare, cu bulge-ul arcului întreg')
o('U08', C, "if (Math.max(coarda, (coarda * k) / 2) < minim) return null;", "if (coarda < 0) return null;", 'unit',
  'arcul prea mic nu mai e refuzat')
o('U09', C, "if (!((coarda / 4) * (k + 1 / k) <= PLAFON.latura)) return null;", "if (!(coarda <= PLAFON.latura)) return null;", 'unit',
  'raza peste plafonul documentului nu mai e refuzată')
o('U10', C, "const capat = { x: b.x - a.x, y: b.y - a.y };", "const capat = { x: b.x, y: b.y };", 'unit',
  'capătul, în mm ai foii, nu față de originea piesei')
o('U11', C, "return parte === 0 ? null : formaArc(a, b, parte > 0 ? 1 : -1, minim);",
  "return parte === 0 ? null : formaArc(a, b, parte > 0 ? -1 : 1, minim);", 'unit', 'semicercul cu Shift, de partea cealaltă')
o('U12', C, "const bulge = bulgePrinTrei(a, b, m);\n    return bulge === null ? null : formaArc(a, b, bulge, minim);",
  "const bulge = bulgePrinTrei(a, b, m);\n    return bulge === null ? null : formaArc(a, b, bulge > 0 ? 1 : -1, minim);", 'unit',
  'fără Shift, tot semicercul (arcul nu mai trece prin punct)')
o('U13', C, "const u = Math.atan2(a.y - c.y, a.x - c.x) + baleiaj;", "const u = Math.atan2(a.y - c.y, a.x - c.x) - baleiaj;", 'unit',
  'din centru: capătul, în sensul celălalt')
o('U14', C, "bulge: Math.tan(baleiaj / 4) };", "bulge: Math.tan(baleiaj / 2) };", 'unit', 'din centru: bulge-ul, din jumătatea baleiajului')
o('U15', C, "if (!(r > 0) || !Number.isFinite(baleiaj) || baleiaj === 0) return null;", "if (!Number.isFinite(baleiaj)) return null;", 'unit',
  'din centru: fără rază sau fără baleiaj, tot un arc')
o('U16', C, "while (d > Math.PI) d -= 2 * Math.PI;", "while (d > 4 * Math.PI) d -= 2 * Math.PI;", 'unit',
  'baleiajul sare la trecerea de −π spre π (sensul acelor)')
o('U17', C, "while (d <= -Math.PI) d += 2 * Math.PI;", "while (d <= -4 * Math.PI) d += 2 * Math.PI;", 'unit',
  'baleiajul sare la trecerea de π spre −π (sensul trigonometric)')
o('U18', C, "return Math.min(BALEIAJ_MAXIM, Math.max(-BALEIAJ_MAXIM, baleiaj + d));", "return baleiaj + d;", 'unit',
  'baleiajul nu se mai oprește la un cerc fără un grad')
o('U19', C, "const arc = arcDinCentru(c, a, shift ? Math.round(baleiaj / PAS_15) * PAS_15 : baleiaj);",
  "const arc = arcDinCentru(c, a, baleiaj);", 'unit', 'din centru: Shift nu mai duce baleiajul la pași de 15°')
o('U20', C, "return arc ? formaArc(a, arc.b, arc.bulge, minim) : null;", "return arc ? formaArc(c, arc.b, arc.bulge, minim) : null;", 'unit',
  'din centru: arcul pleacă din centru, nu din început')

o('E01', D, "l: 'linie', a: 'arc', p: 'poligon'", "l: 'linie', p: 'poligon'", 'e2e', 'tasta A nu mai alege unealta')
o('E02', E, "onLinii={setLiniiManere} termina={(f) => { ruleaza('document.deseneaza', { formaNoua: () => f }); }} />",
  "onLinii={setLiniiManere} termina={() => undefined} />", 'e2e', 'arcul terminat nu mai intră în proiect')
o('E03', U, "      if (!f) return;\n      s.termina(f);", "      if (!f) { gata(); return; }\n      s.termina(f);", 'e2e',
  'un al treilea punct fără arc aruncă arcul început')
o('E04', U, "if (e.key === 'Escape') gata();", "if (e.key === 'Escape') scrie(p.slice(0, -1));", 'e2e',
  'Esc scoate doar ultimul punct')
o('E05', U, "        scrie(p.slice(0, -1));\n        scrieBaleiaj(0);", "        gata();", 'e2e', 'Backspace aruncă tot arcul început')
o('E06', U, "      e.preventDefault();\n      e.stopImmediatePropagation();\n      if (e.key === 'Escape') gata();",
  "      if (e.key === 'Escape') gata();", 'e2e', 'tastele arcului început ajung și la editor (Esc schimbă unealta, Delete șterge selecția)')
o('E07', U, "const f = s.fel === 'trei' ? formaArcTrei(a, b, r.q, e.shiftKey, minim)", "const f = s.fel === 'trei' ? formaArcTrei(a, b, r.q, false, minim)", 'e2e',
  'la clic, Shift nu mai face semicercul')
o('E08', U, "      const r = lipit(e);\n      urmeaza(r.q);\n      setCursor(r.q);", "      const r = lipit(e);\n      setCursor(r.q);", 'e2e',
  'din centru: baleiajul nu mai urmează mausul (doar clicul)')
o('E09', U, "if (ultim && ultim.x === r.q.x && ultim.y === r.q.y) return;", "if (ultim && ultim.x === Infinity) return;", 'e2e',
  'al doilea clic pe același punct pune un capăt fără coardă')
o('E10', U, "const f = s.fel === 'trei' ? formaArcTrei(a, b, r.q, e.shiftKey, minim) : formaArcCentru(a, b, s.baleiaj, e.shiftKey, minim);",
  "const f = formaArcTrei(a, b, r.q, e.shiftKey, minim);", 'e2e', 'felul „din centru” desenează tot prin trei puncte')
o('E11', E, "                  setFelArc(k);\n                  scrieLocal(CHEIE_ARC, k);", "                  setFelArc(k);", 'e2e',
  'felul arcului nu se mai ține în browser')
o('E12', U, "        if (p.length === 1 && p[0]) {\n          s.baleiaj = 0;\n          s.unghi = unghiFata(p[0], r.q);",
  "        if (p.length === 1 && p[0]) {\n          s.baleiaj = 0;\n          s.unghi = 0.5 + unghiFata(p[0], r.q);", 'e2e',
  'din centru: unghiul de pornire greșit (baleiajul pleacă strâmb)')
o('E13', E, "{unealta === 'arc' && !vedere3d && !p.doarCitire ? (", "{unealta === 'linie' && !vedere3d && !p.doarCitire ? (", 'e2e',
  'unealta Arc nu se mai montează')

SETURI = {'unit': ['test/unit/arc.unealta.test.ts']}
E2E = ['test/e2e/arc.spec.ts']
