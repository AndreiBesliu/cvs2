# Lista de otrăvuri a feliei 21.C↑a (ADR 0394 §1, §5): modelul din felii, partea pură. Planul (după grosime și după număr,
# refuzurile), fereastra fiecărei felii, conturul (urma feliei, cu marginea pe marginea celulei unde modelul se termină);
# judecate de oracolul independent `test/oracles/felii.ts`. Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă,
# după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/cam/felii.ts'
Z = 'src/io/feliiZ.ts'
FF = 'src/model/fereastraFelie.ts'

o('A00', F, 'export const MAX_FELII = 100;', 'export const MAX_FELII = 100;\nconst NEFOLOSIT_A = 1;', 'u', 'martorul (trebuie să scape)')
o('A01', F, '  for (let k = 0; k < n; k++) felii.push({ jos: k * t, sus: k === n - 1 ? varf : (k + 1) * t });',
  "  for (let k = 0; k < n; k++) felii.push({ jos: k * t, sus: k === n - 1 && c.fel === 'numar' ? varf : (k + 1) * t });", 'u',
  'ultima felie după grosime trece de vârf')
o('A02', F, '    while (n * t + EPS_FELIE <= varf) if (++n > MAX_FELII)', '    while (n * t <= varf) if (++n > MAX_FELII)', 'u',
  'o felie goală în plus când vârful cade pe o graniță')
o('A03', F, "  for (let k = 0; k < n; k++) felii.push({ jos: k * t, sus: k === n - 1 ? varf : (k + 1) * t });",
  "  for (let k = 0; k < n; k++) felii.push({ jos: k * t, sus: k === n - 1 && c.fel === 'grosime' ? varf : (k + 1) * t });", 'u',
  'după număr, ultima felie nu ajunge exact la vârf')
o('A04', F, "  if (!Number.isInteger(n) || n < 1) return { ok: false, motiv: 'numar' };", "  if (n < 1) return { ok: false, motiv: 'numar' };", 'u',
  'un număr de felii neîntreg primit')
o('A05', F, "    if (!(t > 0) || !Number.isFinite(t)) return { ok: false, motiv: 'grosime' };", "    if (!(t >= 0)) return { ok: false, motiv: 'grosime' };",
  'u', 'grosimea 0 primită')
o('A06', F, "    while (n * t + EPS_FELIE <= varf) if (++n > MAX_FELII) return { ok: false, motiv: 'prea-multe' };",
  '    while (n * t + EPS_FELIE <= varf) ++n;', 'u', 'fără plafonul feliilor după grosime')
o('A07', F, "  if (n > MAX_FELII) return { ok: false, motiv: 'prea-multe' };\n", '', 'u', 'fără plafonul feliilor după număr')
o('A08', F, "  if (!(varf >= EPS_FELIE) || !Number.isFinite(varf)) return { ok: false, motiv: 'varf' };", "  if (!(varf >= 0)) return { ok: false, motiv: 'varf' };",
  'u', 'un model fără înălțime feliat')
o('A09', FF, '  return v === v ? Math.min(Math.max(v, f.jos), f.sus) - f.jos : 0;', '  return v === v ? Math.min(v, f.sus) - f.jos : 0;', 'u',
  'fereastra fără podea (sub fundul feliei, negativ)')
o('A10', FF, '  return v === v ? Math.min(Math.max(v, f.jos), f.sus) - f.jos : 0;', '  return v === v ? Math.max(v, f.jos) - f.jos : 0;', 'u',
  'fereastra fără tavan (felia taie și ce e deasupra ei)')
o('A11', FF, '  return v === v ? Math.min(Math.max(v, f.jos), f.sus) - f.jos : 0;', '  return Math.min(Math.max(v, f.jos), f.sus) - f.jos;', 'u',
  'o celulă fără model dă NaN')
o('A12', F, '  return contururiPrag(g, f.jos + EPS_FELIE);', '  return contururiPrag(g, f.jos);', 'u',
  'urma feliei cuprinde și terasa de pe fundul ei')
o('A13', F, '  return contururiPrag(g, f.jos + EPS_FELIE);', '  return contururiPrag(g, f.sus);', 'u', 'urma feliei luată de la vârful ei')
o('A14', Z, "    const t = a === -Infinity || b === -Infinity ? 0.5 : (prag - a) / (b - a);", '    const t = (prag - a) / (b - a);', 'u',
  'marginea dinspre „fără model” interpolată spre infinit (vârfuri NaN)')
o('A15', Z, '      if (v === v) d[(j + 1) * W + i + 1] = v;', '      d[(j + 1) * W + i + 1] = v === v ? v : 0;', 'u',
  'o celulă fără model luată ca baza modelului (marginea interpolată, nu pe celulă)')
o('A16', Z, '  const d = new Float64Array(W * H).fill(-Infinity);', '  const d = new Float64Array(W * H);', 'u',
  'inelul din jur luat ca bază (marginea grilei interpolată)')

SETURI = {
    'u': ['test/unit/felii.oracol.test.ts'],
}
E2E = []
