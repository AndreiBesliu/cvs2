# Lista de otrăvuri a feliei 19.1↑e (relieful din text; ADR 0325 §3, răspunsul 4a), 29.11.2026, alese de autor: raza din grosime
# în nucleu (`src/relief/forme.ts`) și în worker (`src/jobs/calculRelief.ts`), textele din țintă și relieful pentru text
# (`src/model/stratForma.ts`), stratul din aplicație (`src/app/reliefForma.ts`), secțiunea din panou (`src/app/StratFormaRelief.tsx`,
# `src/app/campuriProfil.tsx`) și butonul din unealta Text (`src/app/PanouText.tsx`, `src/app/Editare.tsx`). Prinse de
# `relief.text.test.ts` și, în aplicația construită, de `relief.text.spec.ts`. Plus un martor. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/relief/forme.ts'
C = 'src/jobs/calculRelief.ts'
T = 'src/model/stratForma.ts'
R = 'src/app/reliefForma.ts'
S = 'src/app/StratFormaRelief.tsx'
P = 'src/app/campuriProfil.tsx'
X = 'src/app/PanouText.tsx'
E = 'src/app/Editare.tsx'

o('E00', T, "/** Piesa are un element-relief? */", "/** Piesa are un element-relief?  */", 'unit', 'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('E01', F, "  const p: Profil = razaDinGrosime && o.profil.fel === 'rotunjit' ? { ...o.profil, raza: D } : o.profil;",
  "  const p: Profil = o.profil;", 'unit', 'raza din grosime ignorată: rămâne raza scrisă')
o('E02', F, "  const p: Profil = razaDinGrosime && o.profil.fel === 'rotunjit' ? { ...o.profil, raza: D } : o.profil;",
  "  const p: Profil = razaDinGrosime && o.profil.fel === 'rotunjit' ? { ...o.profil, raza: D * 2 } : o.profil;", 'unit',
  'raza din toată grosimea, nu din jumătate')
o('E03', F, "      if (!razaDinGrosime && !(finit(p.raza) && p.raza > 0)) return 'raza racordării trebuie să fie un număr pozitiv';",
  "      if (!(finit(p.raza) && p.raza > 0)) return 'raza racordării trebuie să fie un număr pozitiv';", 'unit',
  'raza scrisă judecată și când vine din grosime')
o('E04', C, "  const dinGrosime = c.razaDinGrosime === true && c.parametri.profil.fel === 'rotunjit';",
  "  const dinGrosime = false;", 'unit', 'workerul ignoră cererea razei din grosime')
o('E05', C, "  return st.ok && dinGrosime ? { ...st, raza: r.dMax } : st;", "  return st;", 'unit', 'răspunsul nu spune raza folosită')
o('E06', C, "  return st.ok && dinGrosime ? { ...st, raza: r.dMax } : st;", "  return st.ok ? { ...st, raza: r.dMax } : st;", 'unit',
  'raza spusă și fără cerere')
o('E07', T, "  return typeof c === 'string' ? c.replace(/\\s+/g, ' ').trim() : '';", "  return typeof c === 'string' ? c : '';", 'unit',
  'rândurile textului rămân în nume')
o('E08', T, "    if (t !== null) { texte++; nume.push(t); if (areDeschise(p.radacina)) linie++; }", "    if (t !== null) { texte++; nume.push(t); }", 'unit',
  'textul cu o singură linie nu e numărat')
o('E09', T, "numeText: texte === 1 ? nume[0]! : null };", "numeText: nume[0] ?? null };", 'unit', 'două texte, numite după primul')
o('E10', T, "  if (areDeschise(p.radacina)) return { fel: 'linie' };\n", "", 'unit', 'relieful pentru un text cu o singură linie')
o('E11', T, "  if (cuRelief.length > 1) return { fel: 'mai-multe-reliefuri', n: cuRelief.length };\n", "", 'unit',
  'cu două reliefuri, primul, fără întrebare')
o('E12', T, "  if (!p || textPiesei(p) === null) return { fel: 'nu-e-text' };", "  if (!p) return { fel: 'nu-e-text' };", 'unit',
  'relieful pentru o piesă care nu e text')
o('E13', R, "  const reteta = raza !== undefined && parametri.profil.fel === 'rotunjit' ? cuParametri(prima, { ...parametri, profil: { ...parametri.profil, raza } }) : prima;",
  "  const reteta = prima;", 'e2e', 'rețeta ține raza scrisă (1), nu pe cea folosită: refăcută, altă hartă')
o('E14', R, "...(dinGrosime ? { razaDinGrosime: true } : {}) });", "});", 'e2e', 'aplicația nu cere raza din grosime')
o('E15', S, "      <h3>{t(eText ? 'prop.relief.text' : 'prop.relief.forma')}</h3>", "      <h3>{t('prop.relief.forma')}</h3>", 'e2e',
  'secțiunea textului nu-și spune numele')
o('E16', S, "  const oprit = dezactivat || inchise === 0 || linie > 0 || (stare?.cheie === cheie && stare.stare === 'lucru');",
  "  const oprit = dezactivat || inchise === 0 || (stare?.cheie === cheie && stare.stare === 'lucru');", 'e2e',
  'textul cu o singură linie se face relief din buclele lui')
o('E17', S, "mod: 'aduna', razaGrosime: true };", "mod: 'aduna', razaGrosime: false };", 'e2e', 'raza din grosime nu e implicită la text')
o('E18', S, "    const nume = eText ? (textAles ? numeText(textAles) : t('prop.relief.text')) : t(`prop.relief.forma.profil.${c.profil}`);",
  "    const nume = t(`prop.relief.forma.profil.${c.profil}`);", 'e2e', 'stratul textului numit după profil')
o('E19', P, "      {c.profil === 'rotunjit' && camp('raza', grosime?.bifat === true)}", "      {c.profil === 'rotunjit' && camp('raza')}", 'e2e',
  'raza se scrie și când vine din grosime')
o('E20', X, "<button type=\"button\" data-text=\"relief\" disabled={relief.fel !== 'ok' || doarCitire}",
  "<button type=\"button\" data-text=\"relief\" disabled={doarCitire}", 'e2e', 'butonul din panoul textului, pornit pentru un text cu o linie')
o('E21', E, "const r = ruleaza('selectie.din-lista', { alese: () => [textAles.instanta, rel] });",
  "const r = ruleaza('selectie.din-lista', { alese: () => [textAles.instanta] });", 'e2e', 'butonul alege doar textul, fără relief')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/relief.text.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.text.spec.ts']
