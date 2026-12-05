# Lista de otrăvuri a feliei 10.3↑p („Leagă” în unealta Noduri; ADR 0182 §5), 05.12.2026, alese de autor: perechea aleasă de
# om (lipirea ei, golul refuzat, refuzul operațiilor, același capăt de două ori, fără grila celorlalte capete), căutarea
# partenerului (capătul însuși, T-ul, toleranța, matricea instanței), apoi legăturile interfeței (e2e: butonul oprit fără
# partener, capătul ales, clicul, alegerea care trece pe calea legată).
# Nețintite, cu motivul: `goluri` (cererea „noduri” nu ajunge la ramurile golului: după lipire rămâne un singur lanț deschis
# din două căi alese, sau unul închis; echivalent), textele (e2e-ul nu le citește).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/model/legareCai.ts'
C = 'src/model/legareCapat.ts'
E = 'src/app/Editare.tsx'

# Perechea aleasă (worker).
o('P01', L, "    if (d > tol) return { ok: false, motiv: 'prea-departe', gol: d };\n", "", 'legare', 'golul peste lipire se leagă')
o('P02', L, "    const de = refuz(cai[a >> 1] as Cale, cai[b >> 1] as Cale);\n    if (de) return { ok: false, motiv: de };\n", "",
  'legare', 'operațiile diferite se leagă')
o('P03', L, " || (ids.length === 1 && c.capat.capat === c.alt.capat)) return", ") return", 'legare', 'același capăt de două ori')
o('P04', L, "  for (let j = 0; j < 2 * n && c.fel !== 'noduri'; j++) {", "  for (let j = 0; j < 2 * n; j++) {", 'legare',
  'celelalte capete care se ating se leagă și ele')
o('P05', L, "    partener[a] = b;\n    partener[b] = a;\n  }\n  const celule", "    partener[a] = b;\n  }\n  const celule", 'legare',
  'perechea leagă doar într-un sens')
# Partenerul (firul principal).
o('P06', C, "      if (e.idLume === c.element && k === c.capat) continue;\n", "", 'legare', 'capătul se găsește pe el însuși')
o('P07', C, "      if (gasit) return 't';", "      if (gasit) continue;", 'legare', 'un T dă primul capăt găsit')
o('P08', C, "      if (Math.hypot(q[k].x - p.x, q[k].y - p.y) > tol) continue;", "      if (Math.hypot(q[k].x - p.x, q[k].y - p.y) > 10 * tol) continue;",
  'legare', 'partenerul, peste toleranță')
o('P09', C, "    return [aplica(e.matrice, (v[0] as VarfDoc).p), aplica(e.matrice, (v[v.length - 1] as VarfDoc).p)];",
  "    return [(v[0] as VarfDoc).p, (v[v.length - 1] as VarfDoc).p];", 'legare', 'capetele, fără matricea instanței')
# Interfața (e2e).
o('U01', E, "          <button type=\"button\" className=\"aliniaza\" disabled={doarCitire || !partener || partener === 't'}",
  "          <button type=\"button\" className=\"aliniaza\" disabled={doarCitire || partener === 't'}", 'e2e', '„Leagă” activ fără partener')
o('U02', E, "    const k = ales.i === 0 ? 0 : ales.i === fo.varfuri.length - 1 ? 1 : null;",
  "    const k = ales.i === 0 ? 1 : ales.i === fo.varfuri.length - 1 ? 0 : null;", 'e2e', 'capetele ales, inversate')
o('U03', E, "            aria-label={t('editare.noduri.leaga')} data-editare=\"nod-leaga\" data-partener={partener === 't' ? 't' : partener ? 'da' : 'nu'} onClick={leagaLaNod}>",
  "            aria-label={t('editare.noduri.leaga')} data-editare=\"nod-leaga\" data-partener={partener === 't' ? 't' : partener ? 'da' : 'nu'}>",
  'e2e', 'clicul nu leagă')
o('U04', E, "      if (ramasa) ruleaza('selectie.din-lista', { alese: () => [ramasa] });\n", "", 'e2e',
  'alegerea nu trece pe calea legată')

SETURI = {
    'legare': ['test/unit/legare.noduri.test.ts'],
}
E2E = ['test/e2e/legare.spec.ts']
