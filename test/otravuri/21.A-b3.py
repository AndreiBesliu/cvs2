# Lista de otrăvuri a feliei 21.A↑b-3 (ADR 0392 §1, §4): mandrina și motorul în Setări (modelul pur, ținerea în browser,
# secțiunea). Setul „u”: proba modelului și a ținerii; „e2e”: secțiunea din Setări. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/model/mandrina.ts'
T = 'src/app/setariMandrina.ts'
S = 'src/app/Setari.tsx'

o('C00', M, "export type FelMandrina = 'cilindru' | 'con';", "export type FelMandrina = 'cilindru' | 'con';\nconst NEFOLOSIT_C = 1;", 'u', 'martorul (trebuie să scape)')
o('C01', M, "fel: 'cilindru', diametru: 32, jos: 22,", "fel: 'cilindru', diametru: 30, jos: 22,", 'u', 'altă valoare de pornire a mandrinei')
o('C02', M, "  diametru: MARGINI_MANDRINA.diametru, jos: MARGINI_MANDRINA.diametru,", "  diametru: MARGINI_MANDRINA.diametru, jos: MARGINI_MANDRINA.inaltime,", 'u',
  'diametrul de jos cu marginea înălțimii')
o('C03', M, '    return !(finit(v) && v >= a && v <= b);', '    return !(finit(v) && v > a && v <= b);', 'u', 'marginea de jos deschisă (marja 0 refuzată)')
o('C04', M, "  if (!obiect(x) || (x['fel'] !== 'cilindru' && x['fel'] !== 'con')) return null;", "  if (!obiect(x)) return null;", 'u',
  'un fel necunoscut trece din date')
o('C05', M, "    : { fel: 'con' as const, jos: s.jos, sus: s.sus, inaltime: s.inaltime };", "    : { fel: 'con' as const, jos: s.sus, sus: s.jos, inaltime: s.inaltime };", 'u',
  'conul judecății întors')
o('C06', M, "  s.fel === MANDRINA_IMPLICITA.fel && CAMPURI_MANDRINA.every", "  CAMPURI_MANDRINA.every", 'u', '„implicit” nu vede felul')
o('C07', M, '  return problemeMandrina(s).length === 0 ? s : null;', '  return s;', 'u', 'o valoare în afara marginilor trece din date')
o('C08', T, 'export const textMandrina = (s: SetariMandrina): string => JSON.stringify({ v: 1, ...s });',
  'export const textMandrina = (s: SetariMandrina): string => JSON.stringify({ ...s });', 'u', 'fără versiune în text')
o('C09', T, '    localStorage.setItem(CHEIE_MANDRINA, textMandrina(acum));', '    void textMandrina;', 'e2e', 'nu se ține în browser')
# 3.Bs (23.12): mutată pe codul de azi (fb24b590f, 28.9↑b-2: lista secțiunilor are și „masina”, între „bara” și „banca”)
o('C10', S, "export const SECTIUNI_SETARI = ['cote', 'panza', 'bara', 'masina', 'banca', 'mandrina'] as const;",
  "export const SECTIUNI_SETARI = ['cote', 'panza', 'bara', 'masina', 'banca'] as const;", 'e2e', 'secțiunea lipsește din listă')
o('C11', S, "        {s.fel === 'con' ? nr('jos', D, t('setari.mandrina.jos.nota')) : null}", "        {nr('jos', D, t('setari.mandrina.jos.nota'))}", 'e2e',
  'diametrul de jos și la cilindru')
o('C12', S, "<button type=\"button\" className=\"setari-implicit\" data-setari-implicit=\"mandrina\" disabled={eMandrinaImplicita(s)}",
  "<button type=\"button\" className=\"setari-implicit\" data-setari-implicit=\"mandrina\" disabled={false}", 'e2e', '„Înapoi la implicit” mereu activ')
o('C13', S, "      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden=\"true\" data-mandrina=\"desen\" data-fel={s.fel}>",
  "      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden=\"true\" data-mandrina=\"desen\" data-fel=\"cilindru\">", 'e2e', 'desenul nu urmează felul')
o('C14', S, "        {nr('marja', MARGINI_MANDRINA.marja, t('setari.mandrina.marja.nota'))}", "        {nr('marja', MARGINI_MANDRINA.motor, t('setari.mandrina.marja.nota'))}", 'e2e',
  'marja cu marginile motorului (11 trece)')

SETURI = {
    'u': ['test/unit/mandrina.setari.test.ts'],
}
E2E = ['test/e2e/mandrina.setari.spec.ts']
