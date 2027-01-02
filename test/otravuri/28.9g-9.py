# Lista de otrăvuri a feliei 28.9↑g-9 (dubla recenzie a lui 28.9↑g-8: „Unește cu freza lui” judecă ordinea reală, pe
# tăieturi; cuprinderile baleiate după x, cu comparațiile cu cutiile în buget; calea deschisă e în gaura în care intră oricare
# parte a ei, în ordine, fereastră și oracol; insulele întinse pe două găuri; riscul insulei e al ei; bugetul spus și de ordinea
# automată a rândurilor), aleasă de autor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'src/model/pieseInGauri.ts'
PC = 'src/model/puncteContur.ts'
UF = 'src/model/unireFreza.ts'
OR = 'src/model/ordine.ts'
OE = 'src/ui/ordineExport.ts'
FI = 'src/model/finisare.ts'
JO = 'src/cam/job.ts'
GA = 'test/oracles/gauri.ts'

# „Unește cu freza lui”: ordinea reală, pe tăieturi.
o('U01', UF, "        if (inainte(noua2) && !inainte(acum)) return { ok: false, motiv: 'unire-exterior' };\n", "", 'g9',
  'exteriorul ramei trece înaintea găurii ei (operația pe ramă și pe insulă), iar unirea nu refuză')
o('U02', UF, "  const ordineNoua = ordineTaieturi(nou, indexFoaie);", "  const ordineNoua = ordine;", 'g9',
  'judecata pe ordinea de acum, nu pe cea nouă: nicio pereche nouă, orice unire trece')
o('U03', UF, "        const inainte = (l: typeof acum): boolean => (l.prim[e] as number) < (l.ultim[o] as number);",
  "        const inainte = (l: typeof acum): boolean => (l.prim[e] as number) > (l.ultim[o] as number);", 'g9',
  'exteriorul socotit invers: cel tăiat după e luat drept „înainte”')
o('U04', UF, "  if (!complet) return { ok: false, motiv: 'unire-nejudecata' };", "", 'g9',
  'cuprinderile lipsă nu opresc unirea: rangurile se scriu pe o judecată făcută pe jumătate')
o('U05', UF, "const BUGET_PERECHI = 50_000_000;", "const BUGET_PERECHI = 0;", 'g9',
  'bugetul perechilor gol: nicio unire nu se mai face, nici cea sigură')
o('U06', UF, "      if (dupa(noua2) && !dupa(acum)) return { ok: false, motiv: 'unire-gaura' };",
  "      if (dupa(noua2) && dupa(acum)) return { ok: false, motiv: 'unire-gaura' };", 'g9',
  'refuzată doar o piesă care era deja după gaura ei: cea nouă trece')

# Cuprinderile: baleierea după x și bugetul.
o('B01', PG, "      if (++cost > buget) return gata(false);", "      if (cost > buget) return gata(false);", 'g9',
  'comparațiile cu cutiile nu se numără: bugetul nu oprește o ramă cu o mie de găuri')
o('B02', PG, "      if (g.cutie.maxX < p.x) continue;\n      active[scrie++] = j;", "      active[scrie++] = j;\n      if (g.cutie.maxX < p.x) continue;", 'g9',
  'găurile trecute nu ies din lista activă: fiecare punct trece prin toate găurile de la stânga lui')
o('B03', PG, "  const ordP = puncte.map((_, i) => i).sort((a, b) => (puncte[a] as (typeof puncte)[number]).p.x - (puncte[b] as (typeof puncte)[number]).p.x);",
  "  const ordP = puncte.map((_, i) => i);", 'g9',
  'punctele nesortate după x: baleierea pierde găurile deja trecute')

# Calea deschisă, în gaura în care intră oricare parte a ei.
o('C01', PC, "  if (c.inchis) return [v0];", "  return [v0];", 'g9',
  'calea deschisă judecată după primul punct: gravura care intră în gaură se taie după gaură')
o('C02', PC, "export const PAS_CALE_DESCHISA = 0.5;", "export const PAS_CALE_DESCHISA = 1000;", 'g9',
  'doar vârfurile căii: o gravură care trece peste toată gaura, cu capetele pe ramă, se taie după gaură')
o('C03', OR, "      ? r.contururi.flatMap((c, j) => puncteContur(c).map((p) => ({ ri, p, element: r.elemente?.[j] })))",
  "      ? r.contururi.flatMap((c, j) => puncteContur(c).slice(0, 1).map((p) => ({ ri, p, element: r.elemente?.[j] })))", 'g9',
  'fereastra judecă calea deschisă după primul punct: riscul gravurii puse după gaură nu se spune')
o('C04', GA, "    for (const q of t.contur.primitive) {", "    for (const q of t.contur.primitive.slice(0, 0)) {", 'g9',
  'oracolul judecă calea deschisă după primul punct: gravura tăiată după gaură trece de poartă')

# Fereastra: insulele pe toate găurile rândului, bugetul pe fâșie, riscul insulei.
o('F01', OR, "    const aceeasi = new Map<number, Set<number>>();\n    for (const [j, c] of r.contururi.entries()) {\n      if (!c.inchis) continue;",
  "    let aceeasi = new Map<number, Set<number>>();\n    for (const [j, c] of r.contururi.entries()) {\n      if (!c.inchis) continue;\n      aceeasi = new Map<number, Set<number>>();", 'g9',
  'insulele numărate pe o singură gaură: cele întinse pe două găuri cer bifa fără motiv')
o('F02', OR, "        if (--ramas < 0) { laDepasire?.(); return rez; }\n", "", 'g9',
  'punctele din fâșia cutiei nu costă: bugetul ferestrei nu se termină pe o ramă cu sute de găuri')
o('R07', OE, "      const cine = insule.has(c) ? c : r.piesa;", "      const cine = r.piesa;", 'g9',
  'riscul insulei pus pe piesă: cele două riscuri se contopesc într-unul (otrava R7 a recenziei)')

# Bugetul spus.
o('E01', FI, "  return ordinePasiDin(doc, indexFoaie, taieturiAutomate(doc, indexFoaie, laDepasire));",
  "  return ordinePasiDin(doc, indexFoaie, taieturiAutomate(doc, indexFoaie));", 'g9',
  'ordinea automată a rândurilor nu spune bugetul terminat')
o('E02', JO, "  const automate = taieturiAutomate(doc, 0, () => { gauriIncomplete = true; });",
  "  const automate = taieturiAutomate(doc, 0);", 'g98',
  'lucrarea nu dă mai departe depășirea: exportul tace')

SETURI = {
    'g9': ['test/unit/pieseInGauri.g9.test.ts'],
    'g98': ['test/unit/pieseInGauri.g9.test.ts', 'test/unit/pieseInGauri.g8.test.ts'],
}
