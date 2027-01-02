# Lista de otrăvuri a feliei 21.E↑ (relieful din vectori: extrudarea, Spin, Turn, două șine; ADR 0380), 26.12.2026, alese de
# autor: profilul citit ca grafic (`src/relief/profilGrafic.ts`), vectorii duși în grilă și straturile (`src/relief/vectori.ts`),
# cele două șine (`src/relief/sine.ts`), cererea `din-vectori` a workerului reliefului (`src/jobs/calculRelief.ts`) și rolurile
# din ordinea alegerii (`src/model/vectoriRelief.ts`). Prinse de `relief.vectori.test.ts` (pe hârtie și față de oracolul
# independent `test/oracles/reliefVectori.ts`), `relief.vectori.roluri.test.ts` și `relief.vectori.strat.test.ts` (prin worker).
# Plus un martor. Rulate pe 26.12: 32 prinse, martorul scăpat, E06 practic echivalentă; E10, E24–E27 și E33 au scăpat la prima
# rulare și au primit fiecare o probă țintită (prinse la a doua). Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/relief/profilGrafic.ts'
V = 'src/relief/vectori.ts'
S = 'src/relief/sine.ts'
C = 'src/jobs/calculRelief.ts'
R = 'src/model/vectoriRelief.ts'
A = 'src/app/reliefVectori.ts'
U = 'src/app/VectoriRelief.tsx'

o('E00', V, "  // Cât de departe de cale poate fi o parte care acoperă.",
  "  // Cât de departe de cale poate fi o parte care acoperă. ", 'pur',
  'martorul: un spațiu într-un comentariu (trebuie să scape). Mutată în 21.E↑-3')
o('E01', P, "  for (const v of c.varfuri) if (v.p.y < ymin) ymin = v.p.y;", "", 'pur',
  'baza fără vârfuri: o latură verticală coborâtă pe axă nu mai face baza (cilindrul strunjit iese cu baza greșită)')
o('E02', P, "  if (bs.some((b) => (b.xb > b.xa) !== sens)) return", "  if (false) return", 'pur',
  'un profil care se întoarce pe X trece (refuzul `profil-intors` lipsește)')
o('E03', P, "  if (c.inchis) return { ok: false, cod: 'profil-inchis'", "  if (false) return { ok: false, cod: 'profil-inchis'", 'pur',
  'un contur închis e citit ca profil')
o('E04', P, "  if (b.arc && b.sus && b.cx > b.u0 && b.cx < b.u1) { const v = b.cy + b.r; return v > m ? v : m; }", "", 'pur',
  'înălțimea profilului fără vârful arcului (doar capetele bucății)')
o('E05', P, "  return b.sus ? b.cy + s : b.cy - s;", "  return b.cy + s;", 'pur',
  'arcul de jos citit ca jumătatea de sus (profilul cu un arc coborât)')
o('E06', P, "  return h > 0 ? h : 0;", "  return h;", 'pur',
  'înălțimea negativă trece (sub bază). Practic echivalentă (scapă): baza e minimul bucăților și al vârfurilor, deci h ≥ 0 '
  'până la rotunjire (cel mult ~1e-15 mm, sub cuantizarea dalelor); paza rămâne pentru rotunjire. Dovada în DEVLOG (21.E↑).')

# ---- Vectorii în grilă ----
o('E07', V, "  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));\n  return { a: s * inv.a,",
  "  const s = 1;\n  return { a: s * inv.a,", 'pur',
  'scara matricei uitată: pe un relief mărit, distanțele sunt în mm de relief, nu pe foaie')
o('E08', V, "  const semn = G.a * G.d - G.b * G.c < 0 ? -1 : 1;\n  return {", "  const semn = 1;\n  return {", 'pur',
  'oglinda nu întoarce bulge-ul: arcele căii pe un relief oglindit se întorc spre partea cealaltă')

# ---- Extrudarea ----
o('E09', V, "co = TOX[kn]! * ey - TOY[kn]! * ex, ai = ci < 0 ? -ci : ci, ao = co < 0 ? -co : co;\n                dv = ai > ao ? ai : ao;",
  "co = TOX[kn]! * ey - TOY[kn]! * ex, ai = ci < 0 ? -ci : ci, ao = co < 0 ? -co : co;\n                dv = ai < ao ? ai : ao;", 'pur',
  'colțul ramei cu distanța cea mai mică (greșeala din prima formă a ADR-ului: o fâșie iese din colț). Mutată în 21.E↑-2 și în 21.E↑-3')
o('E10', V, "    return ix * ox + iy * oy >= -COS_LIMITA;", "    return true;", 'pur',
  'limita colțului uitată: un colț foarte ascuțit iese ca un vârf nesfârșit. Mutată în 21.E↑-2')
o('E11', V, "            } else if (capRotund) parte(Math.sqrt(ex * ex + ey * ey), ix * ey - iy * ex, 3 * li + 1);",
  "            } else parte(Math.sqrt(ex * ex + ey * ey), ix * ey - iy * ex, 3 * li + 1);", 'pur',
  'capătul drept doar la început: dincolo de capătul căii profilul se rotunjește. Mutată în 21.E↑-2 și în 21.E↑-3')
o('E12', V, "    const sd = masca ? (inauntru ? d : -d) : semn * lat * d;", "    const sd = semn * lat * d;", 'pur',
  'la o cale închisă, semnul vine din sensul desenului, nu din regiune (pătratul orar își pune profilul pe dos). Mutată în 21.E↑-2 și în 21.E↑-3')
o('E13', V, "    const u = o.asezare === 'mijloc' ? W / 2 - sd : o.asezare === 'stanga' ? sd : -sd;",
  "    const u = o.asezare === 'mijloc' ? W / 2 + sd : o.asezare === 'stanga' ? sd : -sd;", 'pur',
  'profilul centrat, oglindit (stânga și dreapta lui inversate față de cale). Mutată în 21.E↑-2 și în 21.E↑-3')
o('E14', V, "    const u = o.asezare === 'mijloc' ? W / 2 - sd : o.asezare === 'stanga' ? sd : -sd;",
  "    const u = o.asezare === 'mijloc' ? W / 2 - sd : o.asezare === 'stanga' ? -sd : sd;", 'pur',
  'stânga și dreapta căii inversate. Mutată în 21.E↑-2 și în 21.E↑-3')
o('E15', V, "  const masca = inchisa ? mascaForma(g, [cale]) : null, semn = oglinda ? -1 : 1;",
  "  const masca = inchisa ? mascaForma(g, [cale]) : null, semn = 1;", 'pur',
  'oglinda nu întoarce stânga căii deschise: pe un relief oglindit profilul trece pe partea cealaltă. Mutată în 21.E↑-2')
o('E16', V, "  const z = o.start + o.scara * h, lim = o.limita ?? Infinity;", "  const z = o.start + h, lim = o.limita ?? Infinity;", 'pur',
  'scara înălțimii uitată')

# ---- Spin, Turn ----
o('E17', V, "      if (r > W || (sector && !sector(vx, vy))) continue;", "      if (r > W) continue;", 'pur',
  'sectorul Spin-ului uitat: tot cercul, oricare ar fi unghiurile')
o('E18', V, "    const [ax, ay] = dir(de), [bx, by] = dir(la), sg = G.a * G.d - G.b * G.c < 0 ? -1 : 1;",
  "    const [ax, ay] = dir(de), [bx, by] = dir(la), sg = 1;", 'pur',
  'sensul sectorului nu se întoarce sub o oglindă (sectorul complementar)')
o('E19', V, "  const l = Math.sqrt(G.a * G.a + G.b * G.b), ex = G.a / l, ey = G.b / l;",
  "  const l = Math.sqrt(G.a * G.a + G.b * G.b), ex = 1, ey = 0;", 'pur',
  'axa Turn-ului pe X-ul grilei, nu pe X-ul foii (relieful rotit)')
o('E20', V, "      valori[j * nx + i] = inaltime(o, Math.sqrt(q));", "      valori[j * nx + i] = inaltime(o, r);", 'pur',
  'Turn fără rotunjire: profilul ridicat drept, ca o extrudare (cilindrul devine o prismă)')

# ---- Două șine ----
o('E21', S, "  const invers = d(a1, z2) + d(z1, a2) < d(a1, a2) + d(z1, z2);", "  const invers = false;", 'pur',
  'a doua șină, desenată invers, nu se întoarce: secțiunile se încrucișează')
o('E22', S, "v = z(cum === 'scalata' ? (h * latime) / W : h)", "v = z(h)", 'pur',
  'înălțimea scalată cu lățimea uitată (rămâne mereu păstrată)')
o('E23', S, "  const [si, co] = sinCosGrade(b.teta * g);", "  const [si, co] = sinCosGrade(b.teta * g * g);", 'pur',
  'punctul de pe arcul șinei nu mai e uniform pe lungime (fracțiile pe cele două șine nu se mai potrivesc)')
o('E24', S, "        if (v === v && (vechi !== vechi || v > vechi)) valori[k2] = v;", "        if (v === v) valori[k2] = v;", 'pur',
  'la suprapuneri câștigă ultima secțiune, nu cea mai înaltă (pe cusătura dintre două patrulatere)')
o('E25', S, "    if (w >= -e && w <= 1 + e) return [t < 0 ? 0 : t > 1 ? 1 : t, w < 0 ? 0 : w > 1 ? 1 : w];",
  "    if (w >= -e && w <= 1 + e) return [t < 0 ? 0 : t > 1 ? 1 : t, w < 0 ? 0 : w > 1 ? 1 : 1 - w];", 'pur',
  'w întors: profilul începe la a doua șină')
o('E26', V, "    if (v.sina1.inchis || v.sina2.inchis) return { ok: false, cod: 'sina-inchisa'",
  "    if (v.sina1.inchis) return { ok: false, cod: 'sina-inchisa'", 'pur',
  'a doua șină închisă trece de refuz')

# ---- Workerul ----
o('E27', C, "  const r = stratDinVectori({ nx: c.nx, ny: c.ny, celula: c.celulaFoaie }, c.spreGrila, c.vectori);",
  "  const r = stratDinVectori({ nx: c.nx, ny: c.ny, celula: c.celula }, c.spreGrila, c.vectori);", 'strat',
  'grila vectorilor cu celula reliefului, nu cu cea de pe foaie (relieful mărit)')
o('E28', C, "  return r.ok ? dinValori(r.valori, g) : { ok: false, cod: 'forma', detaliu: r.cod };",
  "  return r.ok ? dinValori(r.valori, g) : { ok: false, cod: 'forma', detaliu: r.motiv };", 'strat',
  'detaliul refuzului e textul românesc, nu codul (panoul nu-l mai poate traduce)')
o('E29', C, "  if (motivGrila(g) !== null || !(c.celulaFoaie > 0 && Number.isFinite(c.celulaFoaie))) return { ok: false, cod: 'celula' };\n  const r = stratDinVectori",
  "  if (motivGrila(g) !== null) return { ok: false, cod: 'celula' };\n  const r = stratDinVectori", 'strat',
  'celula pe foaie nulă trece de cerere')

# ---- Rolurile ----
o('E30', R, "  const p = v[v.length - 1];\n  if (!p) return { ok: false, motiv: 'fara-profil' };",
  "  const p = v[0];\n  if (!p) return { ok: false, motiv: 'fara-profil' };", 'pur',
  'profilul e prima formă aleasă, nu ultima')
o('E31', R, "    const a = v[v.length - 3], b = v[v.length - 2];", "    const a = v[v.length - 2], b = v[v.length - 3];", 'pur',
  'șinele luate în ordinea inversă a alegerii')
o('E32', R, "  return { ok: true, profil: p.instanta, cale: c.instanta, caleInchisa: c.deschise === 0, sarite: v.length - 2 };",
  "  return { ok: true, profil: p.instanta, cale: c.instanta, caleInchisa: c.deschise === 0, sarite: 0 };", 'pur',
  'formele în plus nu mai sunt numărate (panoul nu le mai spune)')
o('E33', R, "    if (!acc.relief && acc.contururi > 0) out.push(", "    if (acc.contururi > 0) out.push(", 'pur',
  'o instanță cu relief intră printre vectori (ar ajunge profil sau cale)')

# ---- Panoul și aplicația (prin browser) ----
o('E34', A, "{ ...cerere, profil: profil[0]!, sina1: s1[0]!, sina2: s2[0]! }", "{ ...cerere, profil: profil[0]!, sina1: s2[0]!, sina2: s1[0]! }", 'e2e',
  'șinele trimise invers: profilul pornește de la a doua șină aleasă')
o('E35', U, "  if (c.fel === 'sine') return { fel: 'sine', inaltimeSine: c.inaltimeSine, ...inaltime };",
  "  if (c.fel === 'sine') return { fel: 'sine', inaltimeSine: 'pastrata', ...inaltime };", 'e2e',
  'alegerea „Înălțimea profilului” ignorată: mereu păstrată')
o('E36', U, "...(roluri.sine ? { sine: roluri.sine } : {}) }, cerere, c.mod, nume)", "}, cerere, c.mod, nume)", 'e2e',
  'șinele nu ajung la calcul: „Fă stratul” la două șine nu face nimic')


# ---- Seturile ----
SETURI = {
    'pur': ['test/unit/relief.vectori.test.ts', 'test/unit/relief.vectori.roluri.test.ts'],
    'strat': ['test/unit/relief.vectori.strat.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.vectori.spec.ts']
