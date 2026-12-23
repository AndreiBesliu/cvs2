# Lista de otrăvuri a feliei 17.C↑d (programul băncii de burghie; ADR 0309 §5), 05.12.2026, alese de autor: postul (contractul,
# G4 P0 înaintea codurilor, axul amânat, codurile rezervate, burghiele lăsate jos), IR-ul împachetat, simularea burghielor
# (decalajul, ridicarea), estimarea, traseul (cota capului, Z-ul de sus), lucrarea (găurile la bancă, banca întâi, banca cu
# greșeli), exportul (banca din Setări până la regim) și fereastra (nota lângă post). Plus un martor, care trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PB = 'src/post/banca.ts'
PO = 'src/post/post.ts'
EX = 'src/post/export.ts'
IM = 'src/jobs/impachetare.ts'
SP = 'src/sim/program.ts'
TI = 'src/sim/timp.ts'
RZ = 'src/jobs/rezumat.ts'
BT = 'src/cam/bancaTraseu.ts'
JB = 'src/cam/job.ts'
CC = 'src/jobs/calculCam.ts'
EC = 'src/app/ExportConectat.tsx'
DX = 'src/ui/DialogExport.tsx'

o('D00', PB, "const REZERVATE: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 30, 60, 61];",
  "const REZERVATE: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 30, 60, 61];\nconst NEFOLOSIT = 1;", 'post', 'martorul: o constantă nefolosită (trebuie să scape)')
# ── Postul ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('D01', PB, "const REZERVATE: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 30, 60, 61];", "const REZERVATE: readonly number[] = [0, 1, 2, 4, 5, 6, 30, 60, 61];", 'post',
  'postul scrie M3 ca un cod al băncii')
o('D02', PO, "  if (!k.banca) throw new EroarePost(", "  if (k.banca === null) throw new EroarePost(", 'post', 'GRBL 1.1 primește banca')
o('D03', PO, "        const p = pauza(0);\n        if (p !== null) adauga(p);\n", '', 'post', 'fără G4 P0 înaintea codurilor burghielor')
o('D04', PO, "  if (!axAmanat) pornesteAx(program.turatie);", "  pornesteAx(program.turatie);", 'post', 'axul pornit în timpul băncii')
o('D05', PO, "          if (jos.length > 0) throw new EroarePost(`burghiele ${nume(jos)} sunt încă jos la oprirea băncii`);\n", '', 'post',
  'banca se oprește cu burghiele jos')
o('D06', PO, "        for (const n of urca) adauga(banca.burghie.find((b) => b.numar === n)?.ridica ?? '');",
  "        for (const n of urca) adauga(banca.burghie.find((b) => b.numar === n)?.coboara ?? '');", 'post', 'ridicarea cu codul coborârii')
o('D07', PO, "  if (m0?.tip === 'banca' && m0.pornita) {", "  if (m0?.tip === 'banca' && m0.pornita && false) {", 'post', 'fișierele separate: banca rămâne în fișierul primei freze')
o('D08', EX, "  if (banca) return `${baza}-${index + 1}-banca.${contract.extensie}`;\n", '', 'post', 'fișierul băncii numit ca al frezei')
# ── IR-ul împachetat și simularea ──────────────────────────────────────────────────────────────────────────────────────
o('D09', IM, "      case 'banca': masti[i] = m.pornita ? PORNITA : 0; break;", "      case 'banca': masti[i] = PORNITA; break;", 'program',
  'împachetarea pierde oprirea băncii')
# 3.Bs (23.12): D10 și D11 mutate pe codul de azi (10037ed46: mutările se scriu în blocuri, cu `pune` în loc de `push`)
o('D10', SP, "        b.out.pune(LINIE, x + b.dx, y + b.dy, z + b.dz, nx + b.dx, ny + b.dy, nz + b.dz, 0, 0, 0);",
  "        b.out.pune(LINIE, x - b.dx, y - b.dy, z + b.dz, nx - b.dx, ny - b.dy, nz + b.dz, 0, 0, 0);", 'sim', 'simularea pune burghiul cu decalajul invers')
o('D11', SP, "        b.out.pune(LINIE, x + b.dx, y + b.dy, z + b.dz, nx + b.dx, ny + b.dy, nz + b.dz, 0, 0, 0);",
  "        b.out.pune(LINIE, x + b.dx, y + b.dy, z, nx + b.dx, ny + b.dy, nz, 0, 0, 0);", 'sim', 'simularea uită dz-ul burghiului')
o('D12', SP, "      jos = [];\n      for (const n of m.jos) {", "      for (const n of m.jos) {", 'sim', 'burghiele ridicate taie mai departe')
# ── Estimarea ──────────────────────────────────────────────────────────────────────────────────────────────────────────
o('D13', RZ, "  return [...b.burghie.flatMap((u) => [u.coboara, u.ridica]), b.pornire, b.oprire].filter((c) => c !== '');",
  "  return [...b.burghie.flatMap((u) => [u.coboara]), b.pornire, b.oprire].filter((c) => c !== '');", 'post', 'estimarea nu știe codurile de ridicare')
# ── Traseul ────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('D14', BT, "    const cap = (z: number): number => z - c.dz;", "    const cap = (z: number): number => z + c.dz;", 'traseu', 'cota capului cu dz cu semnul greșit')
o('D15', BT, "    const sus = Math.max(p.zSigur, cap(p.zSigur));", "    const sus = p.zSigur;", 'traseu', 'capul la Z-ul sigur: vârfurile coborâte intră în material')
o('D16', BT, "    if (-c.adancime - c.dz < -1e-9) return", "    if (-c.adancime - c.dz < -1e9) return", 'traseu', 'capul sub fața foii trece')
o('D17', BT, "    m.push({ tip: 'pauza', secunde: p.pauza });\n    for (const x of pasiCiocanire", "    for (const x of pasiCiocanire", 'program',
  'fără pauza pistonului după coborâre')
# ── Lucrarea ───────────────────────────────────────────────────────────────────────────────────────────────────────────
o('D18', JB, "    if (laBanca.has(it)) continue;\n", '', 'program', 'găurile făcute de bancă sunt găurite și de freză')
o('D19', JB, "      if (felGaurire(cerc.diametru, t.scula.diametru, t.scula.forma?.tip === 'v') !== 'ciocanire') continue;\n", '', 'program',
  'și găurile în elice merg la bancă')
o('D20', JB, "    if (problemeBanca(banca).length > 0) return { ok: false, motiv: 'banca de burghie are o greșeală (Setări › Banca de burghie)' };\n", '', 'program',
  'o bancă cu greșeli e folosită')
o('D21', JB, "    ...(bancaIR ? { banca: bancaIR } : {}),\n", '', 'program', 'programul uită banca (postul și simularea n-o mai văd)')
# ── Exportul și fereastra ──────────────────────────────────────────────────────────────────────────────────────────────
o('D22', CC, "    ...(p.banca?.pornita ? { banca: p.banca } : {}),", "    ...{},", 'e2e', 'exportul ignoră banca din Setări')
# 3.Bs (23.12): mutată pe codul de azi (86a8e1eb4: cererea poartă și setările și mașina judecată, cu sau fără bancă)
o('D23', EC, "    onExporta(noi, banca.pornita ? { ...cuSetari, banca, masina: masinaJudecata } : { ...cuSetari, masina: masinaJudecata });",
  "    onExporta(noi, { ...cuSetari, masina: masinaJudecata });", 'e2e', 'fereastra nu trimite banca')
o('D24', DX, "        {banca !== undefined && postAles && (postAles.banca", "        {banca !== undefined && postAles && (!postAles.banca", 'e2e',
  'nota și avertismentul inversate')

SETURI = {
    'post': ['test/unit/banca.post.test.ts'],
    'sim': ['test/unit/banca.simulare.test.ts'],
    'traseu': ['test/unit/banca.traseu.test.ts'],
    'program': ['test/unit/banca.program.test.ts'],
}
# Setul „e2e” e lista `E2E` (scripts/otravuri.py): fără ea, Playwright ar rula toată suita, pe un lucrător.
E2E = ['test/e2e/banca.export.spec.ts']
