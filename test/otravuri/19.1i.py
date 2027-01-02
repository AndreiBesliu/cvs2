# Lista de otrăvuri a feliei 19.1↑i (analiza reliefului; ADR 0325 §6), 29.11.2026, alese de autor: unghiul (atanGrade), paleta,
# pragul frezei V, panta pe suprafața tăiată (golul = planul zero, marginea grilei pe o parte), pragul strict, aria din acoperire,
# harta înălțimilor (culoarea × lumina) și a pantelor (maximul pe bloc, rândul de sus), workerul (`src/jobs/calculRelief.ts`),
# legarea de planșă (`src/app/reliefDesen.ts`, `reliefDesenCalcul.ts`), vederea ținută (`analizaReliefTinuta.ts`), panoul
# (`AnalizaRelief.tsx`) și vederea 3D (`Vedere3D.tsx`). Prinse de `relief.analiza.test.ts`, `relief.desen.test.ts` și, în
# aplicația construită, de `relief.analiza.spec.ts`. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md),
# dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/relief/analiza.ts'
F = 'src/relief/forme.ts'
C = 'src/jobs/calculRelief.ts'
D = 'src/app/reliefDesen.ts'
K = 'src/app/reliefDesenCalcul.ts'
T = 'src/app/analizaReliefTinuta.ts'
P = 'src/app/AnalizaRelief.tsx'
V = 'src/app/Vedere3D.tsx'

o('I00', A, "/** Ce trece de pragul frezei: roșu. */", "/** Ce trece de pragul frezei: roșu.  */", 'unit', 'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('I01', A, "  if (t >= 1) return p[m]!;", "  if (t >= 1) return p[m - 1]!;", 'unit', 'capătul de sus al paletei, oprirea dinainte')
o('I02', A, "const x = t * m, k = Math.min(m - 1, Math.floor(x)), f = x - k,", "const x = t * (m - 1), k = Math.min(m - 1, Math.floor(x)), f = x - k,", 'unit',
  'paleta întinsă greșit între opriri')
o('I03', A, "  return forma?.tip === 'v' ? 90 - forma.unghi / 2 : null;", "  return forma?.tip === 'v' ? 90 - forma.unghi : null;", 'unit', 'pragul V-ului fără jumătate')
o('I04', A, "  return Number.isFinite(prag) && prag > 0 && prag < 90;", "  return Number.isFinite(prag) && prag >= 0 && prag < 90;", 'unit', 'pragul 0 primit')
o('I05', A, "    return Number.isNaN(v) ? 0 : v;", "    return v;", 'unit', 'golul nu mai e planul zero (peretele spre gol pierdut)')
o('I06', A, "    if (i < 0 || j < 0 || i >= nx || j >= ny) return NaN;", "    if (i < 0 || j < 0 || i >= nx || j >= ny) return 0;", 'unit',
  'în afara grilei, planul zero (pereți la marginea grilei)')
o('I07', A, "      if (g > tp) peste++;", "      if (g >= tp) peste++;", 'unit', 'pragul numerelor, nestrict')
o('I08', A, "pantaMaxima: atanGrade(gmax),", "pantaMaxima: atanGrade(gmax / 2),", 'unit', 'panta cea mai mare, pe jumătate')
o('I09', A, "ariaPlina: (acoperire ? pline : negoale) * a,", "ariaPlina: negoale * a,", 'unit', 'aria plină fără acoperire (toată grila)')
o('I10', A, "d > 0 ? (h - lo) / d : 0), p = 4 * (rand * nx + i);", "d > 0 ? (h - lo) / (2 * d) : 0), p = 4 * (rand * nx + i);", 'unit', 'scara înălțimilor pe jumătate')
o('I11', A, "      const l = lumina(panta(v(i - 1, j), h, v(i + 1, j), celula), panta(v(i, j - 1), h, v(i, j + 1), celula));",
  "      const l = 1;", 'unit', 'harta înălțimilor fără lumină')
o('I12', A, "      if (g > bloc[b]!) bloc[b] = g;", "      bloc[b] = g;", 'unit', 'blocul ia ultima celulă, nu maximul')
o('I13', A, "    const rand = my - 1 - bj;", "    const rand = bj;", 'unit', 'harta pantelor întoarsă pe verticală')
o('I14', A, "const c = g > tp ? CULOARE_PESTE :", "const c = g >= tp ? CULOARE_PESTE :", 'unit', 'pragul hărții, nestrict')
o('I15', A, "culoarePaleta(OPRIRI_PANTE, atanGrade(g) / 90)", "culoarePaleta(OPRIRI_PANTE, atanGrade(g) / 45)", 'unit', 'scara pantelor la 45°')
o('I16', F, "  if (x > 1) return 90 - atanGrade(1 / x);\n", "", 'unit', 'arctan fără reducerea peste 1')
o('I17', F, "  for (let k = 0; k < 2; k++) y = y / (1 + Math.sqrt(1 + y * y));", "  for (let k = 0; k < 1; k++) y = y / (1 + Math.sqrt(1 + y * y));", 'unit',
  'unghiul înjumătățit o singură dată')
o('I18', F, "  for (let n = 12; n >= 0; n--) s = 1 / (2 * n + 1) - y2 * s;", "  for (let n = 3; n >= 0; n--) s = 1 / (2 * n + 1) - y2 * s;", 'unit', 'seria scurtată')
o('I19', F, "  return (4 * y * s * 180) / PI;", "  return (2 * y * s * 180) / PI;", 'unit', 'arctan fără una dintre înjumătățiri')
o('I20', C, "umbrit: hartaPante(compus, c.nx, c.ny, c.celula, k, c.harta.prag), k };", "umbrit: hartaPante(compus, c.nx, c.ny, c.celula, k, null), k };", 'unit',
  'workerul uită pragul pantelor')
o('I21', C, "const umbrit = c.harta?.fel === 'inaltimi' ? hartaInaltimi(", "const umbrit = c.harta?.fel === 'pante' ? hartaInaltimi(", 'unit',
  'înălțimile desenate ca umbrire')
o('I22', C, "  for (const s of straturi) for (let k = 0; k < n; k++) if (!Number.isNaN(s.valori[k]!)) acoperire[k] = 1;",
  "  for (const s of straturi) for (let k = 0; k < n; k++) acoperire[k] = 1;", 'unit', 'acoperirea, toată grila')
o('I23', C, "  return prag === null || pragBun(prag) ? null :", "  return prag === null || prag < 90 ? null :", 'unit', 'pragul 0 și cel negativ, primite')
o('I24', D, "    if (p !== null && (prag === null || p < prag)) prag = p;", "    if (p !== null) prag = p;", 'unit', 'pragul ultimei finisări, nu cel mai strâmt')
o('I25', D, "    if (o.tip !== 'finisare' || !o.noduri.includes(nod)) continue;", "    if (o.tip !== 'finisare') continue;", 'unit',
  'pragul din finisările altui element')
o('I26', D, "vedere.prag === 'fara' ? null : vedere.prag }", "vedere.prag === 'fara' ? 45 : vedere.prag }", 'unit', '„Fără” prag, cu prag')
o('I27', D, "imagine: `${cheie}${SEP}${JSON.stringify(harta)}`,", "imagine: cheie,", 'unit', 'cheia imaginii fără hartă')
o('I28', D, "  for (const [k, v] of desene) if (v && k.startsWith(r.cheie + SEP)) return { cheie: k, desen: v };\n", "", 'unit',
  'fără desenul de rezervă (planșa clipește)')
o('I29', D, "  for (const r of reliefuri) { const d = desene.get(r.imagine); if (d !== undefined) m.set(r.cheie, d); }\n", "", 'unit',
  'Z-ul din panou, al hărții vechi')
o('I30', D, "sursa: `relief:${d?.cheie ?? r.imagine}`,", "sursa: `relief:${r.imagine}`,", 'unit', 'sursa imaginii nu e a desenului arătat')
o('I31', D, "    for (const r of reliefuri) if (!harta.has(r.imagine)) m.set(r.imagine, r);", "    for (const r of reliefuri) if (!harta.has(r.cheie)) m.set(r.imagine, r);", 'e2e',
  'o hartă nouă nu se mai calculează')
o('I32', K, "straturi, ...(harta ? { harta } : {}), ...felieCerere(f) };", "straturi, ...felieCerere(f) };", 'e2e', 'harta nu ajunge în worker')
o('I33', T, "    localStorage.setItem(CHEIE, JSON.stringify({ v: 1, harta: nou.harta, prag: nou.prag }));", "    void CHEIE;", 'e2e',
  'vederea nu se ține după reîncărcare')
o('I34', P, "  const prag = vedere.prag === 'freza' ? dinFreza : vedere.prag === 'fara' ? null : vedere.prag;",
  "  const prag = vedere.prag === 'freza' ? null : vedere.prag === 'fara' ? null : vedere.prag;", 'e2e', 'panoul uită pragul frezei')
o('I35', P, "procent: grade(n.ariaPlina > 0 ? (100 * n.peste) / n.ariaPlina : 0),", "procent: grade(n.ariaPlina > 0 ? (10 * n.peste) / n.ariaPlina : 0),",
  'e2e', 'procentul peste prag, de zece ori mai mic')
o('I36', P, "{z ? t('prop.relief.analiza.mm', { mm: mm(z.min) }) : '—'}", "{z ? t('prop.relief.analiza.mm', { mm: mm(z.max) }) : '—'}", 'e2e', 'scara, cu vârful jos')
o('I37', V, "        gl.uniform1i(u.harta, HARTA_SHADER[an.harta]);", "        gl.uniform1i(u.harta, 0);", 'e2e', '3D fără hartă')
o('I38', V, "        gl.uniform1f(u.zjos, jos + dz);", "        gl.uniform1f(u.zjos, jos);", 'e2e', '3D, fundul scării fără deplasarea modelului')
o('I39', V, "return mix(u_pi[k], u_pi[k + 1], x - float(k)); }", "return u_pi[k]; }", 'e2e', '3D, paleta înălțimilor în trepte')
o('I40', V, "v.prag === 'fara' ? null : v.prag);", "v.prag === 'fara' ? null : null);", 'e2e', '3D uită pragul scris')
# I41 mutată pe 15.12 (felia 18.1↑k): efectul se reia acum și la reliefuri noi (20.1↑d-4); otrava scoate doar analiza din dependențe.
o('I41', V, "  useEffect(() => { cere(); }, [analiza, reliefuri, doar, alegere]);\n", "  useEffect(() => { cere(); }, [reliefuri, doar, alegere]);\n", 'e2e', '3D nu se redesenează la o hartă nouă')
# I31 a scăpat, practic echivalentă: harta citită după cheia desenului lipsește mereu, deci desenul se cere iar (doar timp în plus).
# I42 ține desenul făcut sub cheia desenului, nu a imaginii: planșa nu-l mai găsește.
o('I42', D, "    for (const r of reliefuri) if (!harta.has(r.imagine)) m.set(r.imagine, r);", "    for (const r of reliefuri) if (!harta.has(r.imagine)) m.set(r.cheie, r);", 'e2e',
  'desenul ținut sub cheia desenului: planșa nu-l găsește')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/relief.analiza.test.ts', 'test/unit/relief.desen.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.analiza.spec.ts']
