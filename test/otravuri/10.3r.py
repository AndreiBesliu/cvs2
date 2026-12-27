# Lista de otrăvuri a feliei 10.3↑r (legarea capetelor la importul SVG și PDF; ADR 0182 §7), 05.12.2026, alese de autor:
# legarea pură a importului (lipirea, T-ul, straturile, nodul pe capătul primei, mânerul cubicei, arcul întors, dus-întors,
# locul în listă), ușile (SVG, PDF: cu bifa, fără ea), apoi interfața (e2e: bifa, ținerea ei,
# piesa închisă la import).
# Nețintite, cu motivul: textele (e2e-ul citește doar rezultatul); `inchise` în numărătoare (aceeași condiție ca `inchis`);
# bifa ținută la recitirea cu altă alegere (px-ul, pagina; aceeași linie ca a imaginii paginii). R06 (sensul primei căi) și
# R09 (închiderea găsită în mersul înainte) au scăpat la prima rulare pe `072569b`: erau cod mort (vezi `legareImport.ts`),
# scos; R01 era echivalentă (fără `continue`, grupa de trei sărea oricum), rescrisă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/io/legareImport.ts'
C = 'src/ui/actiuniImportCalcul.ts'
I = 'src/app/ImportConectat.tsx'
D = 'src/ui/DialogImport.tsx'

o('R01', L, "    if (m.length > 2) { t++; continue; }", "    if (m.length > 2) { continue; }", 'import', 'un T nu se numără')
# R02, mutată în 3.Bx (26.12): stratul e acum cheia grupării capetelor.
o('R02', L, "const grupuri = grupeazaCapete(2 * n, capat, tol, strat);", "const grupuri = grupeazaCapete(2 * n, capat, tol, () => '');", 'import', 'straturile diferite se leagă')
o('R03', L, "  if (s.tip === 'A') return { tip: 'A', bulge: -s.bulge };", "  if (s.tip === 'A') return { tip: 'A', bulge: s.bulge };", 'import', 'arcul întors își păstrează semnul')
o('R04', L, "      const X = kS < kD ? u.p : q.p;", "      const X = kS > kD ? u.p : q.p;", 'import', 'nodul e capătul căii de mai târziu')
o('R05', L, "      r[st] = { p: X, s: q.s.tip === 'C' ? { tip: 'C', c1: mutat(q.s.c1, dQ), c2: q.s.c2 } : q.s };",
  "      r[st] = { p: X, s: q.s };", 'import', 'mânerul cubicei nu vine cu capătul')
o('R07', L, "      if (!(Math.abs(arieCuSemn({ inchis: true, varfuri })) > tol * tol)) continue;\n", "", 'import', 'dus-întors se închide fără arie')
o('R08', L, "  const rez = cai.flatMap((c, k) => (inLoc.has(k) ? [inLoc.get(k) as CaleImport] : scoase.has(k) ? [] : [c]));",
  "  const rez = [...cai.flatMap((c, k) => (scoase.has(k) ? [] : [c])), ...inLoc.values()];", 'import', 'calea legată ajunge la capătul listei')
o('R10', C, "  const l = legate(r.cai, leaga);", "  const l = legate(r.cai, false);", 'import', 'ușa SVG nu leagă')
o('R11', C, ", o.leaga === true, true);\n  const c = comune(f, l.cai, r.marime);", ", false, true);\n  const c = comune(f, l.cai, r.marime);", 'import', 'ușa PDF nu leagă')
o('R12', C, "  if (!leaga) return { cai };", "  if (false) return { cai };", 'import', 'fără bifă, se leagă oricum')
# Interfața (e2e).
o('U01', I, "      legare={{ bifat: dialog.leaga === true, onSchimba: (leaga) => { tineLeaga(leaga); recitesteCu({ leaga }); } }}",
  "      legare={{ bifat: dialog.leaga === true, onSchimba: (leaga) => { recitesteCu({ leaga }); } }}", 'e2e', 'bifa nu se ține')
o('U03', D, "              onChange={(e) => { legare.onSchimba(e.target.checked); }} />", "              onChange={() => undefined} />", 'e2e', 'bifa nu face nimic')
o('U04', 'src/ui/actiuniImport.ts', "...(leaga ? { leaga } : {}),\n      };", "\n      };", 'e2e', 'acțiunea nu duce alegerea la uși')

# Recenzia lui 10.3↑q–r: numele SVG (`id`) nu sunt straturi; închiderea după arie.
o('R13', L, "  const strat = (j: number): string => (peStraturi ? (cai[des[j >> 1] as number] as CaleImport).nume ?? '' : '');",
  "  const strat = (j: number): string => (cai[des[j >> 1] as number] as CaleImport).nume ?? '';", 'import', 'id-urile SVG despart căile')
o('R14', C, ", o.leaga === true, true);\n  const c = comune(f, l.cai, r.marime);", ", o.leaga === true);\n  const c = comune(f, l.cai, r.marime);", 'import',
  'PDF fără straturi')
o('R15', L, "      if (!(Math.abs(arieCuSemn({ inchis: true, varfuri })) > tol * tol)) continue;\n", "      if (varfuri.length < 3) continue;\n", 'import',
  'judecata după numărul vârfurilor: două semicercuri rămân deschise')

# Felia 10.3↑r-2: numele căii legate e al celei mai devreme din fișier.
o('R16', L, "    inLoc.set(kPrima, { ...(cai[kPrima] as CaleImport), varfuri, inchis });",
  "    inLoc.set(kPrima, { ...(cai[des[(L[0] as { i: number }).i] as number] as CaleImport), varfuri, inchis });", 'import',
  'numele e al primei căi din lanț')

# Felia 10.3↑r-3 (recenzia lui 10.3↑r-2): textul „Nelegate” din `textLegare.ts`, probat de `legare.text.test.ts`.
T = 'src/app/textLegare.ts'
o('R17', T, "(['departe', 'nuSeIntalnesc',", "(['nuSeIntalnesc',", 'text', 'golurile prea mari nu se spun')
o('R18', T, "      .map((k) => (x[k] > 0 ? t(`editare.legare.nelegate.${k}`, { n: x[k] }) : '')),",
  "      .map((k) => (x[k] > 0 ? t(`editare.legare.nelegate.${k}`, { n: 1 }) : '')),", 'text', 'numărul nu e al numărătorii')
o('R19', T, "    x.piese > 0 ? t('editare.legare.nelegate.piese', { n: x.piese }) : '',",
  "    x.piese > 0 ? t('editare.legare.nelegate.operatii', { n: x.piese }) : '',", 'text', 'piesele spuse ca operații')
o('R20', T, "  ].filter((s) => s !== '');", "  ].filter((s) => s !== '').slice(0, 1);", 'text', 'se spune doar prima numărătoare')
o('R21', T, "    x.t > 0 ? t('editare.legare.nelegate.t', { n: x.t }) : '',", "    x.t > 1 ? t('editare.legare.nelegate.t', { n: x.t }) : '',",
  'text', 'un singur T nu se spune')
o('R22', 'src/i18n/editare.en.ts', "{ one: '{n} gap too wide for the joining options', other: '{n} gaps too wide for the joining options' }",
  "{ one: '{n} gap too wide for the joining options', other: '{n} pairs whose ends do not meet ahead of them' }", 'text', 'în engleză, golul spus ca alt refuz')
o('R23', 'src/i18n/editare.ro.ts', "    few: '{n} perechi cu capetele pe aceeași dreaptă',\n    other: '{n} de perechi cu capetele pe aceeași dreaptă',",
  "    few: '{n} perechi cu capetele pe aceeași dreaptă',\n    other: '{n} perechi cu capetele pe aceeași dreaptă',", 'text', 'fără „de” de la 20')
o('R24', 'src/i18n/editare.ro.ts', "    one: '{n} gol prea mare pentru opțiunile legării',", "    one: '{n} goluri prea mari pentru opțiunile legării',", 'text',
  '„1 goluri”, ca înainte')

SETURI = {
    'import': ['test/unit/legare.import.test.ts'],
    'text': ['test/unit/legare.text.test.ts'],
}
E2E = ['test/e2e/legare.spec.ts']
