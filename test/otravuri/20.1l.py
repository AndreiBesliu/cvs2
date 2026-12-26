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

o('M00', C, "  const r = new Float32Array(g.w * g.h);", "  const r  = new Float32Array(g.w * g.h);", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('M01', C, "  const prag = felie ? felie.jos + EPS_FELIE : -Infinity;", "  const prag = -Infinity;", 'unit', 'felia: celulele de la fundul ei rămân în piesă')
o('M02', C, "if (c.v[j * c.nx + i]! > prag) m[", "if (c.v[j * c.nx + i]! > Math.max(prag, 0)) m[", 'unit', 'rețeaua la baza modelului (0) e socotită lipsă')
o('M03', C, "        if (k && !(k.m[", "        if (false && k && !(k.m[", 'unit', 'masca piesei nu se citește: tot chenarul')
o('M04', C, "u = (d * x - c * y) / det", "u = (d * x + c * y) / det", 'unit', 'inversa matricei greșită (piesa rotită)')
o('M05', C, "const x = g.x0 + (i + 0.5) * g.pas - e,", "const x = g.x0 + i * g.pas - e,", 'unit', 'centrul celulei luat la colț')
o('M06', C, "  if (!m || m[c]! > 0.5) return z[c]!;", "  return z[c]!;", 'unit', 'marginea nu mai ridică vecinele din afară (CPU)')
o('M07', C, "(h2(i - 1, j) + h2(i, j - 1)) / 2", "(h2(i - 1, j - 1) + h2(i, j)) / 2", 'unit', 'colțul peretelui pe cealaltă diagonală')
o('M08', C, "mij = (a + b) / 2, zm = (h2(i - 1, j) + h2(i, j)) / 2;", "mij = (a + b) / 2, zm = h2(i, j);", 'unit', 'mijlocul laturii verticale dintr-o singură celulă')
o('M09', C, "    if (at <= g.baza && bt <= g.baza) return;\n", "", 'unit', 'pereți sub bază')
o('M10', C, "const x = (i: number): number => (i >= w ? g.x1 : Math.min(g.x0 + i * g.pas, g.x1));", "const x = (i: number): number => g.x0 + i * g.pas;", 'unit',
  'ultima margine nu se oprește la capătul cutiei')

o('V01', V, "  if (u_mod == 0 && u_doar == 1 && texelFetch(u_forma, clamp(ivec2(floor(v_t)), ivec2(0), textureSize(u_forma, 0) - 1), 0).r < 0.5) discard;\n", "", 'e2e',
  'desenul nu se taie la mască')
o('V02', V, "      if (!cuDoar) {\n        gl.enable(gl.STENCIL_TEST);", "      if (true) {\n        gl.enable(gl.STENCIL_TEST);", 'e2e', 'pe „Modelul”, placa rămâne')
o('V03', V, "      cuDoar = acum.current.doar && acum.current.reliefuri.length > 0;", "      cuDoar = false;", 'e2e', 'comutatorul nu face nimic pe „Modelul”')
o('V04', V, "      const piese = acum.current.doar && acum.current.alegere === 'foaie' && simulat ? pieseSimulate(simulat) : null;", "      const piese = null as PiesaVazuta[] | null;", 'e2e',
  'comutatorul nu face nimic pe „Tăiat”')
o('V05', V, "pas, { pereti: pereti && !p, masca: p?.tex ?? null });", "pas, { pereti, masca: p?.tex ?? null });", 'e2e', 'pe „Tăiat”, pereții plăcii rămân')
o('V06', V, "        if (p) { margine(p, r.matrice); varfuriPereti += p.n; }", "        if (p) { varfuriPereti += p.n; }", 'e2e', 'pe „Modelul”, piesa n-are pereți')
o('V07', V, "        if (p) { margine(p, IDENTITATE); varfuriPereti += p.n; }", "        if (p) { varfuriPereti += p.n; }", 'e2e', 'pe „Tăiat”, piesa n-are pereți')
o('V08', V, "  if (u_doar == 1 && texelFetch(u_forma, ivec2(i, j), 0).r < 0.5) {", "  if (u_doar == 7) {", 'e2e', 'marginea nu mai ridică vecinele din afară (shader)')
o('V09', V, "    const { m: masca } = mascaCamp(c.camp, f.felie, x.k);", "    const masca = new Float32Array(x.w * x.h).fill(1);", 'e2e', 'masca modelului e tot chenarul')
o('V10', V, "  const seIncarca = vedere === 'model' || doar;", "  const seIncarca = vedere === 'model';", 'e2e', 'pe „Tăiat”, măștile nu se încarcă')
o('V11', V, "        {reliefuri.length > 0 && (!taiat || alegere === 'foaie') ? (\n          <span className=\"alegere-3d\" role=\"group\" aria-label={t('editare.3d.placa')}",
  "        {(!taiat || alegere === 'foaie') ? (\n          <span className=\"alegere-3d\" role=\"group\" aria-label={t('editare.3d.placa')}", 'e2e',
  'comutatorul apare și fără relief sau model')
o('T01', T, "    localStorage.setItem(CHEIE, JSON.stringify({ v: 1, doar }));\n", "", 'e2e', 'alegerea nu se ține în browser')
o('T02', T, "    return o.v === 1 && o.doar === true;", "    return false;", 'e2e', 'alegerea ținută nu se citește')
o('O01', CSS, ".panza-cutie:has(.vedere-3d) :is(.controale-foi, .urechi-desen) {", ".panza-cutie:has(.vedere-3d) :is(.urechi-desen) {", 'e2e',
  'comenzile de sub foi rămân peste vederea 3D')
o('O02', CSS, ".panza-cutie:has(.vedere-3d) :is(.controale-foi, .urechi-desen) {", ".panza-cutie:has(.vedere-3d) :is(.controale-foi) {", 'e2e',
  'semnele urechilor rămân peste vederea 3D')

# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/vedere3d.doarPiesa.test.ts'],
}
E2E = ['--project=edge', '--trace', 'off', 'test/e2e/model3d.doarPiesa.spec.ts', 'test/e2e/vedere3d.suprapuneri.spec.ts']
