# Lista de otrăvuri a feliei 20.1↑l („Cu placa / Doar piesa” în vederea 3D și nimic de pe pânză peste ea, ADR 0350 §8 și
# ADR 0210 §1), 26.12.2026, alese de autor. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după
# commit. Setul `e2e` cere build-ul (vederea 3D în Edge, cu WebGL2).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/doarPiesaCalcul.ts'
T = 'src/app/doarPiesaTinut.ts'
V = 'src/app/Vedere3D.tsx'
CSS = 'src/app/vedere3d.css'
E = 'src/app/Editare.tsx'
A = 'src/app/App.tsx'
W = 'src/app/modelVedere3d.ts'

o('M00', C, "  const r = new Uint8Array(g.w * g.h);", "  const r  = new Uint8Array(g.w * g.h);", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('M01', C, "  const prag = felie ? felie.jos + EPS_FELIE : -Infinity;", "  const prag = -Infinity;", 'unit', 'felia: celulele de la fundul ei rămân în piesă')
o('M02', C, "if (c.v[j * c.nx + i]! > prag) m[", "if (c.v[j * c.nx + i]! > Math.max(prag, 0)) m[", 'unit', 'rețeaua la baza modelului (0) e socotită lipsă')
o('M03', C, "        if (k && !(k.m[", "        if (false && k && !(k.m[", 'unit', 'masca piesei nu se citește: tot chenarul')
o('M04', C, "u = (d * x - c * y) / det", "u = (d * x + c * y) / det", 'unit', 'inversa matricei greșită (piesa rotită)')
o('M05', C, "const x = g.x0 + (i + 0.5) * g.pas - e,", "const x = g.x0 + i * g.pas - e,", 'unit', 'centrul celulei luat la colț')
o('M06', C, "  if (!m || m[c]! > 0) return z[c]!;", "  return z[c]!;", 'unit', 'marginea nu mai ridică vecinele din afară (CPU)')
o('M07', C, "(h2(i - 1, j) + h2(i, j - 1)) / 2", "(h2(i - 1, j - 1) + h2(i, j)) / 2", 'unit', 'colțul peretelui pe cealaltă diagonală')
o('M08', C, "mij = (a + b) / 2, zm = (h2(i - 1, j) + h2(i, j)) / 2;", "mij = (a + b) / 2, zm = h2(i, j);", 'unit', 'mijlocul laturii verticale dintr-o singură celulă')
o('M09', C, "    if (at <= g.baza && bt <= g.baza) return;\n", "", 'unit', 'pereți sub bază')
o('M10', C, "const x = (i: number): number => (i >= w ? g.x1 : Math.min(g.x0 + i * g.pas, g.x1));", "const x = (i: number): number => g.x0 + i * g.pas;", 'unit',
  'ultima margine nu se oprește la capătul cutiei')

o('V01', V, "  if (u_mod == 0 && u_doar == 1 && texelFetch(u_forma, clamp(ivec2(floor(v_t)), ivec2(0), textureSize(u_forma, 0) - 1), 0).r < 0.5) discard;\n", "", 'e2e',
  'desenul nu se taie la mască')
o('V02', V, "      if (!cuDoar) {\n        gl.enable(gl.STENCIL_TEST);", "      if (true) {\n        gl.enable(gl.STENCIL_TEST);", 'e2e', 'pe „Modelul”, placa rămâne')
o('V03', V, "      cuDoar = acum.current.doar && acum.current.reliefuri.length > 0 && acum.current.reliefuri.every(", "      cuDoar = false && acum.current.reliefuri.every(", 'e2e', 'comutatorul nu face nimic pe „Modelul”')
o('V04', V, "      const piese = acum.current.doar && acum.current.alegere === 'foaie' && simulat ? pieseSimulate(simulat) : null;", "      const piese = null as PiesaVazuta[] | null;", 'e2e',
  'comutatorul nu face nimic pe „Tăiat”')
o('V05', V, "pas, { pereti: pereti && !p, masca: p?.tex ?? null });", "pas, { pereti, masca: p?.tex ?? null });", 'e2e', 'pe „Tăiat”, pereții plăcii rămân')
o('V06', V, "        if (p) { margine(p, r.matrice); varfuriPereti += p.n; }", "        if (p) { varfuriPereti += p.n; }", 'e2e', 'pe „Modelul”, piesa n-are pereți')
o('V07', V, "        if (p) { margine(p, IDENTITATE); varfuriPereti += p.n; }", "        if (p) { varfuriPereti += p.n; }", 'e2e', 'pe „Tăiat”, piesa n-are pereți')
o('V08', V, "  if (u_doar == 1 && texelFetch(u_forma, ivec2(i, j), 0).r < 0.5) {", "  if (u_doar == 7) {", 'e2e', 'marginea nu mai ridică vecinele din afară (shader)')
o('V09', V, "    const masca = acum.current.doar ? mascaCamp(c.camp, f.felie, x.k).m : null;", "    const masca = acum.current.doar ? new Uint8Array(x.w * x.h).fill(255) : null;", 'e2e', 'masca modelului e tot chenarul')
o('V10', V, "  const seIncarca = vedere === 'model' || doar || incarcInCurs.current;", "  const seIncarca = vedere === 'model' || incarcInCurs.current;", 'e2e', 'pe „Tăiat”, măștile nu se încarcă')
o('V11', V, "        {reliefuri.length > 0 && (!taiat || alegere === 'foaie') ? (\n          <span className=\"alegere-3d\" role=\"group\" aria-label={t('editare.3d.placa')}",
  "        {(!taiat || alegere === 'foaie') ? (\n          <span className=\"alegere-3d\" role=\"group\" aria-label={t('editare.3d.placa')}", 'e2e',
  'comutatorul apare și fără relief sau model')
o('T01', T, "    localStorage.setItem(CHEIE, JSON.stringify({ v: 1, doar }));\n", "", 'e2e', 'alegerea nu se ține în browser')
o('T02', T, "    return o.v === 1 && o.doar === true;", "    return false;", 'e2e', 'alegerea ținută nu se citește')
o('O01', CSS, ".panza-cutie:has(.vedere-3d) :is(.controale-foi, .urechi-desen) {", ".panza-cutie:has(.vedere-3d) :is(.urechi-desen) {", 'e2e',
  'comenzile de sub foi rămân peste vederea 3D')
o('O02', CSS, ".panza-cutie:has(.vedere-3d) :is(.controale-foi, .urechi-desen) {", ".panza-cutie:has(.vedere-3d) :is(.controale-foi) {", 'e2e',
  'semnele urechilor rămân peste vederea 3D')

# Felia 20.1↑l-2 (după recenzie).
o('N01', V, "fund, baza: Math.max(fund, Math.min(jos, 0) + dz),", "fund, baza: Math.max(fund, jos + dz),", 'e2e', 'pereții pe „Modelul” pornesc de la cel mai jos vârf')
o('N04', V, "    const masca = acum.current.doar ? mascaCamp(c.camp, f.felie, x.k).m : null;", "    const masca = mascaCamp(c.camp, f.felie, x.k).m;", 'e2e',
  'masca se face și pe „Cu placa”')
o('N08', V, "stare.fel === 'gata' && sim.current.doc !== null", "stare.fel === 'gata' && sim.current.doc === null", 'e2e', 'nota chenarului nu apare')
o('N09', V, "      g.gl.clear(g.gl.COLOR_BUFFER_BIT);\n", "", 'e2e', 'o foaie fără tăieturi lasă ultimul cadru')
o('N10', E, "{surori && unealta !== 'text' && !vedere3d ?", "{surori && unealta !== 'text' ?", 'e2e', 'banda pieselor legate peste vederea 3D')
o('N11', E, "        activa: () => (!vedere3d && inModPanza ? 'motiv.vedere-3d-mod' : true),", "        activa: () => true,", 'e2e',
  'vederea 3D se deschide într-un mod al pânzei')
o('N13', A, "inMod={modDinExport || modImagine !== null}", "inMod={modDinExport}", 'e2e', 'modul imaginii nu e socotit')
o('N14', C, "export const IN = 255;", "export const IN = 1;", 'e2e', 'masca pe un octet citită ca 1/255')

o('N02', C, "  return doar && deAratat(m) === 'asteapta';", "  return deAratat(m) === 'asteapta';", 'unit', 'masca se cere și pe „Cu placa”')
o('N03', C, "  if (m.lipsa || m.motiv !== undefined) return 'chenar';", "  if (m.lipsa) return 'chenar';", 'unit', 'un câmp căzut se așteaptă la nesfârșit')
o('N05', V, "    if (!doar || incarcInCurs.current || !semnal) return;", "    return;", 'e2e', 'masca aleasă după încărcare nu se mai face')
o('N06', V, "  }, [seIncarca, pentruIncarcare, reincercare]);", "  }, [seIncarca, doar, pentruIncarcare, reincercare]);", 'e2e',
  'comutatorul reia încărcarea (și o anulează pe cea din mers)')
o('N07', V, "      if (cum === 'chenar') {\n        r.push(", "      if (cum === 'chenar') {\n        continue;\n        r.push(", 'e2e',
  'un model fără rețea dispare de pe „Tăiat”')
o('N12', E, "    if (inModPanza) setVedere3d(false);\n    // Refuzul", "    if (false) setVedere3d(false);\n    // Refuzul", 'e2e',
  'un mod pornit cu vederea deschisă o lasă peste el')
# Felia 20.1↑l-3.
o('V12', V, "          m.masca = mascaCamp(c.camp, f.felie, m.k).m;", "          m.masca = new Uint8Array(m.w * m.h).fill(255);", 'e2e',
  'masca făcută după alegere e tot chenarul')
o('N15', E, "    else setMesaj((m) => (m?.fel === 'refuz' && m.text === t('motiv.vedere-3d-mod') ? null : m));\n", "", 'e2e', 'refuzul rămâne după mod')
o('N16', E, "aria-label={vedere3d ? t('editare.3d.ascunde') : inModPanza ? t('motiv.vedere-3d-mod') : t('editare.3d.arata')}",
  "aria-label={vedere3d ? t('editare.3d.ascunde') : t('editare.3d.arata')}", 'e2e', 'cititorul de ecran nu află motivul')
o('N17', V, "          raporteaza(k, 'modelul', cazut);\n", "          raporteaza(k, 'modelul', cazut);\n          return;\n", 'e2e',
  'eroarea unui element oprește încărcarea celorlalte')
o('N18', V, "        return !!sm && (r.fel === 'relief' || deAratat(sm) !== 'asteapta');", "        return !sm || r.fel === 'relief' || deAratat(sm) !== 'asteapta';", 'e2e',
  'placa dispare cât se face câmpul')
o('N19', V, "  const seIncarca = vedere === 'model' || doar || incarcInCurs.current;", "  const seIncarca = vedere === 'model' || doar;", 'e2e',
  'trecerea pe „Tăiat” anulează încărcarea')

# Felia 20.1↑l-4.
o('M11', C, "k.m[Math.min(k.h - 1, Math.floor(v / k.pas)) * k.w", "k.m[(k.h - 1 - Math.min(k.h - 1, Math.floor(v / k.pas))) * k.w", 'unit', 'rândurile măștii inversate')
o('N20', V, "    const c = new AbortController();\n    mastiAnulare.current = c;", "    const c = mastiAnulare.current ?? new AbortController();\n    mastiAnulare.current = c;", 'e2e',
  'sub StrictMode, controlerul anulat e refolosit')
o('N21', V, "          else if (!ms.has(k)) reliefCazut(k, x.forma, cazut);\n", "", 'e2e', 'un relief căzut rămâne „se încarcă”')
o('N22', W, "\n      || (r.fel === 'relief' && m.motiv !== undefined);", ";", 'unit', 'un relief căzut nu se mai încearcă')
o('N23', V, "  }, [doar, stareModel]);", "  }, [doar]);", 'e2e', 'masca cerută înaintea capătului încărcării nu se mai face')
o('N24', V, "        return !!sm && (r.fel === 'relief' || deAratat(sm) !== 'asteapta');", "        return !!sm && (r.fel === 'relief' || sm.masca !== null);", 'e2e',
  'un model căzut lasă comutatorul fără efect pe „Modelul”')

# Felia 20.1↑l-5.
o('N25', W, "    if (m?.esuat && m.esuat.forma === r.forma && m.esuat.la === acum && m.s === (r.s ?? 1)) return false;\n", "", 'unit',
  'o comutare reia un element căzut')
o('N26', V, "const alese = new Set(deIncarcat(forme, ms, acum.current.doc)),", "const alese = new Set(deIncarcat(forme, ms)),", 'e2e',
  'efectul nu spune documentul de acum: comutările reiau')
o('N27', V, "          insemneazaCazut(k, x.forma, cazut);\n        }\n      }\n", "        }\n      }\n", 'e2e', 'un relief care aruncă nu e însemnat')
o('N28', V, "    return [...modele.current.values()].some((m) => m.esuat !== undefined);", "    return [...modele.current.values()].some((m) => m.forma.tip === 'model' && m.esuat !== undefined);", 'e2e',
  'un relief căzut nu se mai încearcă după editare')
o('R1', V, "lipsa: false, motiv, k: 1,", "lipsa: false, k: 1,", 'e2e', 'reliefCazut fără motiv: nu se mai reîncearcă')
o('N29', V, "          grila(plan, [1, 1], [0, 0, l, h], 0, { mt: r.matrice, exact: true });\n", "", 'e2e', 'relieful căzut dispare pe „Doar piesa”')
o('G5', C, "[0, p.inaltime], [p.latime, p.inaltime]].map", "[0, p.inaltime]].map", 'unit', 'al patrulea colț lipsește din cutia piesei')

# Felia 20.1↑l-6.
o('P01', V, "motiv = toate.map((m) => m.motiv ?? m.esuat?.motiv).find((x) => x !== undefined);", "motiv = toate.map((m) => m.motiv).find((x) => x !== undefined);", 'e2e',
  'relieful vechi păstrat apare „gata” după o comutare')
o('P02', V, "      if (m?.esuat && m.forma === r.forma && m.esuat.forma !== r.forma) {", "      if (m?.esuat && m.forma === r.forma && m.esuat.forma === r.forma) {", 'e2e',
  'anularea până la forma încărcată păstrează eroarea')
o('P03', V, "    if (raportate.current.get(slot) === cheie) return;\n", "", 'e2e', 'fiecare reîncercare adaugă o intrare în jurnal')
o('P04', V, "          grila(plan, [1, 1], [0, 0, l, h], 0, { mt: r.matrice, exact: true });", "          grila(plan, [1, 1], [0, 0, l, h], 0, { exact: true });", 'e2e',
  'chenarul în originea foii')
o('P05', V, "[r.forma.nx * r.forma.celula, r.forma.ny * r.forma.celula] : r.forma.marime;", "[r.forma.nx, r.forma.ny] : r.forma.marime;", 'e2e',
  'chenarul reliefului în celule, nu în mm')
o('P06', V, "[r.forma.nx * r.forma.celula, r.forma.ny * r.forma.celula] : r.forma.marime;", "[r.forma.nx * r.forma.celula, r.forma.ny * r.forma.celula] : [0, 0];", 'e2e',
  'modelul fără rețea fără chenar')
o('P07', V, "    for (const d of r.dale) punDala(g, m, d);\n", "", 'e2e', 'relieful reîncercat rămâne plat')

# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/vedere3d.doarPiesa.test.ts'],
}
E2E = ['--project=edge', '--trace', 'off', 'test/e2e/model3d.doarPiesa.spec.ts', 'test/e2e/vedere3d.suprapuneri.spec.ts',
       'test/e2e/relief.contur.spec.ts', 'test/e2e/imagini-foaie.spec.ts', 'test/e2e/vedere3d.dezvoltare.spec.ts', '--grep',
       'Doar|Tăiat|marginea piesei|amprenta plină|relief cu bază|foaie schimbată|comenzile de sub foi|semnele urechilor|banda pieselor|nu se deschide cât|cât se face câmpul|eroarea unui relief|căzut nu se recitește|câmpul căzut nu se reface|relieful vechi păstrat|montate de două ori|două modele|nu așteaptă la nesfârșit|se termină și nu se face|căzut nu se recitește|câmpul căzut nu se reface|se vede ca chenar|la locul și cu rotirea|fără rețea se vede ca chenar|relieful vechi păstrat']
