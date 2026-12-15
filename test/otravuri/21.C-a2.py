# Lista de otrăvuri a feliei 21.C↑a-2 (ADR 0394 §1, §5; recenzia lui 21.C↑a): planul feliilor se oprește chiar la vârf (sus_K =
# vârf, și cu zgomotul rotunjirii), fiecare felie are lemn (fundul ei la cel puțin ε sub vârf), iar „Taie în felii” pune vârful
# din grilă pe ultima felie, în unitățile elementului. Plus otrăvurile oracolului însuși (vârful din felii, nu din model),
# judecate de proba lui („oracolul nu e orb”), și un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/cam/felii.ts'
P = 'src/cam/feliiPiese.ts'
OR = 'test/oracles/felii.ts'

o('G00', F, 'export const EPS_FELIE = 1e-6;', 'export const EPS_FELIE = 1e-6;\nconst NEFOLOSIT_G = 1;', 'u', 'martorul (trebuie să scape)')
o('G01', F, '  for (let k = 0; k < n; k++) felii.push({ jos: k * t, sus: k === n - 1 ? varf : (k + 1) * t });',
  '  for (let k = 0; k < n; k++) felii.push({ jos: k * t, sus: Math.min((k + 1) * t, varf) });', 'u',
  'ultima felie la min((k + 1)·t, vârf): sub vârf când vârful trece de K·t cu zgomotul (planul de dinainte)')
o('G02', F, '    while (n * t + EPS_FELIE <= varf)', '    while (n * t + 1e-9 < varf)', 'u',
  'pragul de dinainte (1e-9): o rămășiță sub 1 µm face o felie fără lemn')
o('G03', F, '    while (n * t + EPS_FELIE <= varf)', '    while (n * t < varf)', 'u', 'fără prag: o felie fără lemn pentru orice rămășiță')
o('G04', F, "  if (!(varf >= EPS_FELIE) || !Number.isFinite(varf)) return { ok: false, motiv: 'varf' };",
  "  if (!(varf > 0) || !Number.isFinite(varf)) return { ok: false, motiv: 'varf' };", 'u', 'un model sub 1 µm feliat (o felie fără lemn)')
o('G05', F, "    if (!((n - 1) * t + EPS_FELIE <= varf)) return { ok: false, motiv: 'numar' };\n", '', 'u',
  'după număr, felii mai subțiri decât ε (cele de sus fără lemn)')
o('G06', P, '  const felii: FeliaPiesei[] = plan.felii.map((f, k) => ({ jos: f.jos / s, sus: k === K - 1 ? varf : f.sus / s, grosime: f.sus - f.jos }));',
  '  const felii: FeliaPiesei[] = plan.felii.map((f) => ({ jos: f.jos / s, sus: f.sus / s, grosime: f.sus - f.jos }));', 'p',
  'vârful împărțit înapoi la scară (rotunjește sub cea mai înaltă celulă)')
o('G07', P, '  const felii: FeliaPiesei[] = plan.felii.map((f, k) => ({ jos: f.jos / s, sus: k === K - 1 ? varf : f.sus / s, grosime: f.sus - f.jos }));',
  '  const felii: FeliaPiesei[] = plan.felii.map((f, k) => ({ jos: f.jos / s, sus: k === 0 ? varf : f.sus / s, grosime: f.sus - f.jos }));', 'p',
  'vârful pus pe prima felie, nu pe ultima')
o('G08', OR, '  for (let c = 0; c < nx * ny; c++) if (z[c]! > varf) varf = z[c]!;',
  '  if (felii.length > 0) varf = felii[felii.length - 1]!.sus;', 'o', 'oracolul: vârful din felii, nu din model (orb la un plan scurt)')
o('G09', OR, '    if (!(felii[k]!.jos + EPS_CONTUR <= varf)) rele.push(`felia ${k + 1} (de la ${felii[k]!.jos}) n-are lemn: vârful modelului e ${varf}`);\n',
  '', 'o', 'oracolul: o felie fără lemn peste model, nevăzută')
o('G10', OR, '  if (felii[K - 1]!.sus !== varf) rele.push(`ultima felie se oprește la ${felii[K - 1]!.sus}, nu la vârful ${varf}`);\n', '', 'o',
  'oracolul: planul nu cere ultima felie la vârf')
o('G11', OR, '    if (K !== asteptat) rele.push(`${K} felii, pe hârtie ⌈${varf} / ${t}⌉ = ${asteptat}`);\n', '', 'o',
  'oracolul: numărul feliilor după grosime nejudecat')
o('G12', OR, '      if (Math.abs(f.sus - f.jos - varf / c.numar) > TOL * Math.max(1, varf))', '      if (false)', 'o',
  'oracolul: grosimile feliilor după număr nejudecate (deci nici numărul)')

SETURI = {
    'u': ['test/unit/felii.oracol.test.ts'],
    'p': ['test/unit/felii.piese.test.ts'],
    'o': ['test/unit/felii.oracol.test.ts'],
}
E2E = []
