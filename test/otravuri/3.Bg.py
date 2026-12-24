# Lista de otrăvuri a feliei 3.Bg (recenzia independentă a feliilor, din GitHub Actions; ADR 0148, decizia owner-ului din
# 01.12.2026), alese de autor: partea pură (`scripts/agent/recenzie-calcul.ts`): forma intrărilor (commit-ul, felia,
# ADR-urile, plafonul), marja plafonului dat SDK-ului, modelul, calea din depozit (`..`, `.git`, `~`), uneltele permise și
# câmpurile lor de cale, ascunderea cheii în raport, starea și codul de ieșire, raportul și cererea. Scriptul cu Agent SDK
# (`scripts/agent/sdk/recenzie.ts`) nu se poate otrăvi fără o cheie: legătura lui se probează la prima rulare adevărată.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'scripts/agent/recenzie-calcul.ts'

o('A01', C, "const SHA = /^[0-9a-f]{40}$/;", "const SHA = /^[0-9a-fA-F]{8,40}$/;", 'unit', 'un commit scurt sau cu majuscule trece')
o('A02', C, "const FELIA = /^[\\p{L}\\p{N}.↑…\\-–]{0,40}$/u;", "const FELIA = /^.{0,40}$/u;", 'unit',
  'felia primește orice semn (`;`, `$(`), deci și o comandă')
o('A03', C, "if (adr.length > 8 ||", "if (adr.length > 9 ||", 'unit', 'nouă ADR-uri trec')
o('A04', C, "adr.some((x) => !/^\\d{4}$/.test(x))", "adr.some((x) => !/^\\d{3,4}$/.test(x))", 'unit', 'un număr de ADR de 3 cifre trece')
o('A05', C, "if (!(plafon > 0 && plafon", "if (!(plafon >= 0 && plafon", 'unit', 'plafonul 0 trece')
o('A06', C, "plafon <= PLAFON_RECENZIE))", "plafon <= 2 * PLAFON_RECENZIE))", 'unit',
  'plafonul poate trece de cel aprobat de owner')
o('A07', C, "if (!(plafon > 0 && plafon <= PLAFON_RECENZIE))", "if (plafon <= 0 || plafon > PLAFON_RECENZIE)", 'unit',
  'un plafon care nu e număr (NaN) trece')
o('A08', C, "export const MARJA_PLAFON = 0.8;", "export const MARJA_PLAFON = 1;", 'unit', 'SDK-ul primește tot plafonul, fără marjă')
o('A09', C, "export const PLAFON_RECENZIE = 3;", "export const PLAFON_RECENZIE = 5;", 'unit', 'plafonul aprobat, schimbat fără owner')
# A10, mutată în 3.Bp (lista albă a modelelor): cel implicit, schimbat.
# 3.Bs (23.12): mutată pe codul de azi (74f319f5a: implicitul, primul din listă, e Opus 5.6).
o('A10', C, "export const MODELE_RECENZIE = ['claude-opus-5-6', 'claude-opus-5-5'] as const;",
  "export const MODELE_RECENZIE = ['claude-sonnet-5-6', 'claude-opus-5-5'] as const;", 'unit', 'alt model decât cel ales')
o('A11', C, "  if (cale.startsWith('~')) return false;\n", "", 'unit', 'o cale cu `~` (casa runner-ului) trece')
o('A12', C, "if (r === '..' || r.startsWith(`..${sep}`) || isAbsolute(r)) return false;", "if (r === '..' || isAbsolute(r)) return false;",
  'unit', 'o cale cu `../` iese din depozit')
o('A13', C, "return r.split(sep)[0] !== '.git';", "return true;", 'unit', '`.git` se poate citi')
o('A14', C, "if (!(UNELTE_RECENZIE as readonly string[]).includes(unealta))", "if (unealta === 'Bash')", 'unit',
  'scrierea, rețeaua și alte unelte trec (doar Bash oprit)')
o('A15', C, "if (unealta === 'Read') return cale('file_path', true) ?? { permis: true };",
  "if (unealta === 'Read') return cale('file_path', false) ?? { permis: true };", 'unit', 'Read fără cale trece')
o('A16', C, "if (unealta === 'Grep') return cale('path', false) ?? { permis: true };", "if (unealta === 'Grep') return { permis: true };",
  'unit', 'Grep caută oriunde (de pildă în /etc)')
o('A17', C, "if (isAbsolute(p) || p.startsWith('~') || p.split(/[\\\\/]/).includes('..'))", "if (p.startsWith('~'))", 'unit',
  'Glob cu un model absolut sau cu `..` iese din depozit')
o('A18', C, "  return cale('path', false) ?? { permis: true };\n}", "  return { permis: true };\n}", 'unit',
  'Glob cu calea în afara depozitului trece')
o('A19', C, "if (typeof v !== 'string' || v === '') return refuz(", "if (v === '') return refuz(", 'unit',
  'o cale care nu e text trece de judecată')
o('A20', C, "return t.replace(/sk-ant-[A-Za-z0-9_-]{6,}/g, '[ascuns]');", "return t;", 'unit',
  'o cheie Anthropic necunoscută rămâne în raport')
o('A21', C, "if (s && s.length >= 8)", "if (s)", 'unit', 'un „secret” scurt ascunde cuvinte din raport')
o('A22', C, "if (subtype === 'error_max_budget_usd') return 'plafon';", "if (subtype === 'error_max_budget_usd') return 'gata';",
  'unit', 'oprirea la plafon trece drept recenzie terminată')
o('A23', C, "(stare === 'gata' ? 0 : 1)", "(stare === 'eroare' ? 1 : 0)", 'unit', 'o recenzie oprită la plafon iese cu 0')
o('A24', C, "const FISIERE_IN_CERERE = 200;", "const FISIERE_IN_CERERE = 250;", 'unit', 'lista fișierelor, prea lungă în cerere')
o('A25', C, "`${x.toFixed(2).replace('.', ',')} $`", "`${x.toFixed(2)} $`", 'unit', 'costul, cu punct în loc de virgulă')
o('A26', C, "plafon: 'oprită la plafon, fără concluzie", "plafon: 'terminată, fără concluzie", 'unit',
  'raportul nu mai spune că s-a oprit la plafon')
o('A27', C, "Dacă nu găsești nimic, scrie „Nimic de \\\nraportat”", "Dacă nu găsești nimic, scrie ceva \\\n", 'unit',
  'agentul nu mai știe că „nimic” e un răspuns bun (și inventează)')

SETURI = {'unit': ['test/unit/agent.recenzie.test.ts']}
E2E = []
