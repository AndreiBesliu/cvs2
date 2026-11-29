# Lista de otrăvuri a feliei 16.A↑f-6 („Pune-o înapoi în bibliotecă” pentru o freză profilată, ca „Desenată”; ADR 0304 §5),
# 29.11.2026, aleasă de autor: copia cu profil de pe rând, freza „Desenată” din copie (felul, punctele ținute, lipsa lor), silueta
# ținută din interfață (rotunjirea, pasul, punctele strânse, h care nu scade, capătul), aceeași siluetă (în fereastră, în cheia
# ciocnirii T, în lucrare) și punctele rândului păstrate după punerea înapoi.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FZ = 'src/model/freza.ts'
ER = 'src/ui/exportRand.ts'
DE = 'src/ui/DialogExport.tsx'
JB = 'src/cam/job.ts'

# ── Copia și freza din copie ─────────────────────────────────────────────────────────────────────────────────────────
o('F01', ER, "  if (!loc || !o) return null;\n", "  if (!loc || !o) return null;\n  if (loc.forma?.tip === 'profil') return null;\n", 'm',
  'un profil nu se mai copiază (butonul lipsește)')
o('F02', FZ, " : f?.tip === 'profil' ? 'desenata' : null;", " : null;", 'm', 'profilul pus înapoi ca plată')
o('F03', FZ, "puncteDesenate({ fel: 'desenata', diametru: c.diametru, puncte: f.puncte }) ?? []",
  "f.puncte.map(([r, h]): [number, number] => [r, h])", 'm', 'punctele copiei puse neținute (nerotunjite)')
o('F04', FZ, "    ...(puncte !== null ? { puncte } : {}),\n", "", 'm', 'freza „Desenată” fără puncte')
# ── Silueta ținută din interfață ─────────────────────────────────────────────────────────────────────────────────────
o('F05', ER, "const rotunjitSilueta = (x: number): number => Math.round(x / PAS_SILUETA) / 1e4;",
  "const rotunjitSilueta = (x: number): number => x;", 'm', 'silueta ținută fără rotunjire')
o('F06', ER, "const PAS_SILUETA = 1e-4;", "const PAS_SILUETA = 1e-3;", 'm', 'silueta ținută la alt pas decât biblioteca')
o('F07', ER, "    if (!ultim && !(r > rl)) continue;\n    rez.push([ultim ? R : r, Math.max(h, hl)]);",
  "    rez.push([ultim ? R : r, Math.max(h, hl)]);", 'm', 'punctele strânse la rotunjire rămân')
o('F08', ER, "    rez.push([ultim ? R : r, Math.max(h, hl)]);\n  }\n  return rez.length >= 2 && rez.length <= PUNCTE_SILUETA",
  "    rez.push([ultim ? R : r, h]);\n  }\n  return rez.length >= 2 && rez.length <= PUNCTE_SILUETA", 'm', 'h poate scădea după rotunjire')
o('F09', ER, "    while (ultim && rez.length > 1 && rez[rez.length - 1]![0] >= R) rez.pop();\n", "", 'm',
  'un punct rotunjit pe capăt rămâne lângă capăt')
# ── Aceeași siluetă ──────────────────────────────────────────────────────────────────────────────────────────────────
o('F10', ER, "    const x = siluetaTinuta(a.puncte) ?? a.puncte, y = siluetaTinuta(b.puncte) ?? b.puncte;",
  "    const x = a.puncte, y = b.puncte;", 'm', 'aceeași siluetă cerută punct cu punct, exact')
o('F11', ER, "    const aceeasiSilueta = acum?.tip === 'profil' && s.forma?.tip === 'profil' && formeEgale(acum, s.forma);",
  "    const aceeasiSilueta = false;", 'm', 'punctele rândului înlocuite cu cele rotunjite după punerea înapoi')
o('F12', JB, "(puncteDesenate({ fel: 'desenata', diametru: s.diametru, puncte: s.forma.puncte }) ?? s.forma.puncte)", "s.forma.puncte", 'm',
  'lucrarea refuză copia și freza pusă înapoi pe același T')
o('F13', DE, "(siluetaTinuta(profil) ?? profil)", "profil", 'e2e', 'fereastra spune „T7 are două freze” pentru copie și freza pusă înapoi')

SETURI = {
    'm': ['test/unit/export.profilInapoi.test.ts', 'test/unit/export.profil.test.ts', 'test/unit/exportFreze.inapoi.test.ts',
          'test/unit/canelura.profil.test.ts'],
}
E2E = ['test/e2e/export.profilInapoi.spec.ts']
