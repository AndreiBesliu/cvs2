# Otrăvurile feliei 15.C↑a-5 (miniatura și foaia pe scurt pe cartonașul proiectului; ADR 0370 §1, §6; 29.11.2026), alese
# de autor. Desenul și foaia pe scurt, pe hârtie (setul „unit”); ținerea lor după salvare și la deschiderea ferestrei,
# cartonașul, copia și readucerea, în browser (setul „e2e”, build înaintea fiecărei otrăvi).
# E08 (proiectul filei nepus în listă înaintea desenului) scapă și cu proba browserului proaspăt: practic echivalentă,
# fiindcă proiectul filei intră în listă la pornire, prin titlul filei (`puneTitlulProiectului`, a-3); rândul apără
# doar o fereastră deschisă înaintea aceleia.
# Nerulate: `clearTimeout` scos din `dupaSalvare` (ceasurile vechi scriu desene mai vechi, dar ultimul scris e tot al
# ultimei salvări: doar lucru în plus); locul foii dat greșit lui `numeFoaie` (foile probelor își iau numele din id).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/app/miniatura.ts'
L = 'src/app/proiecteLista.ts'
B = 'src/app/proiecteBaza.ts'
P = 'src/app/Proiectele.tsx'
A = 'src/app/App.tsx'

o('U01', M, "piese: f.instante.length, foi: doc.foi.length,", "piese: doc.piese.length, foi: doc.foi.length,", 'unit', 'piesele proiectului, nu ale foii')
o('U02', M, "piese: f.instante.length, foi: doc.foi.length,", "piese: f.instante.length, foi: 1,", 'unit', 'proiectul are mereu o foaie')
o('U03', M, "id: f.id, ...(typeof f.nume === 'string' && f.nume.trim() !== '' ? { nume: f.nume } : {}), index: indexFoaie,",
  "id: f.id, ...(typeof f.nume === 'string' && f.nume.trim() !== '' ? { nume: f.nume } : {}), index: 0,", 'unit', 'locul foii, mereu primul')
o('U04', M, "...(typeof f.nume === 'string' && f.nume.trim() !== '' ? { nume: f.nume } : {})", "...(typeof f.nume === 'string' ? { nume: f.nume } : {})", 'unit',
  'un nume doar din spații trece drept nume scris')
o('U05', M, "latime: f.stoc.latime, inaltime: f.stoc.inaltime, grosime: f.stoc.grosime,", "latime: f.stoc.inaltime, inaltime: f.stoc.latime, grosime: f.stoc.grosime,", 'unit',
  'lățimea și înălțimea foii, pe dos')
o('U06', M, "const grosime = Math.max(v.latime, v.inaltime) / 150;", "const grosime = Math.max(v.latime, v.inaltime) / 100;", 'unit', 'linia mai groasă')
o('U07', M, "const grosime = Math.max(v.latime, v.inaltime) / 150;", "const grosime = Math.min(v.latime, v.inaltime) / 150;", 'unit', 'grosimea după latura mică')
o('U08', M, "  const intreg = scrie([...reliefuri, ...v.entitati]);", "  const intreg = scrie([...v.entitati]);", 'unit', 'relieful nu apare în miniatură')
o('U09', M, "  if (intreg.length <= maxim) return intreg;", "  if (intreg.length < maxim) return intreg;", 'unit', 'exact la plafon, desenul întreg e aruncat')
o('U10', M, "  return peCutii.length <= maxim ? peCutii : scrie(foaie);", "  return peCutii.length < maxim ? peCutii : scrie(foaie);", 'unit', 'exact la plafon, cutiile sunt aruncate')
o('U11', M, "{ x: c.maxX, y: c.minY, bulge: 0 }, { x: c.maxX, y: c.maxY, bulge: 0 }", "{ x: c.maxX, y: c.maxY, bulge: 0 }, { x: c.maxX, y: c.maxY, bulge: 0 }", 'unit',
  'cutia unei forme, cu un colț greșit')
o('U12', M, "  const peCutii = scrie([...cutii, ...foaie]);", "  const peCutii = scrie(cutii);", 'unit', 'pe cutii, fără conturul foii')
o('U13', M, "  return peCutii.length <= maxim ? peCutii : scrie(foaie);", "  return peCutii.length <= maxim ? peCutii : scrie([]);", 'unit', 'peste plafon, nici foaia')
o('U14', M, "  if (!doc.foi[indexFoaie]) return null;\n", "", 'unit', 'o foaie care nu există aruncă, în loc de „fără desen”')
o('U15', M, "  if (intreg.length <= maxim) return intreg;", "  if (intreg.length <= MINIATURA_MAXIMA) return intreg;", 'unit', 'plafonul cerut nu e luat în seamă')
# 3.Bs (23.12): mutată pe codul de azi (ffe5e1c3c: după miniatură vine și legătura cu contul, `cont`)
o('U16', L, "o['miniatura'].length <= MINIATURA_MAXIMA))\n    && (o['cont']", "o['miniatura'].length < MINIATURA_MAXIMA))\n    && (o['cont']", 'unit',
  'o miniatură exact la plafon nu e o înregistrare')
o('U17', L, "(typeof o['miniatura'] === 'string' && o['miniatura'] !== '' && ", "(typeof o['miniatura'] === 'string' && ", 'unit', 'o miniatură goală trece')
# 3.Bs (23.12): mutată pe codul de azi (ffe5e1c3c: după miniatură vine și legătura cu contul, `cont`)
o('U18', L, "o['miniatura'] !== '' && o['miniatura'].length <= MINIATURA_MAXIMA)", "o['miniatura'] !== '')", 'unit', 'o miniatură oricât de mare trece')
o('U19', L, "    && (o['foaie'] === undefined || esteFoaiePeScurt(o['foaie']))\n", "", 'unit', 'orice `foaie` trece drept înregistrare')
o('U20', L, "pozitiv(o['grosime']) && numar(o['piese'], 0) && numar(o['foi'], 1);", "pozitiv(o['grosime']) && numar(o['piese'], 1) && numar(o['foi'], 1);", 'unit',
  'o foaie fără piese nu e o înregistrare')
o('U21', L, "pozitiv(o['grosime']) && numar(o['piese'], 0) && numar(o['foi'], 1);", "pozitiv(o['grosime']) && numar(o['piese'], 0) && numar(o['foi'], 0);", 'unit',
  'un proiect cu zero foi trece')
o('U22', L, "typeof x === 'number' && Number.isInteger(x) && x >= minim;", "typeof x === 'number' && Number.isFinite(x) && x >= minim;", 'unit', 'o piesă și jumătate trece')
o('U23', L, "typeof x === 'number' && Number.isFinite(x) && x > 0;", "typeof x === 'number' && Number.isFinite(x) && x >= 0;", 'unit', 'o foaie cu înălțimea zero trece')
o('U24', L, "(o['nume'] === undefined || typeof o['nume'] === 'string') && numar(o['index'], 0)", "numar(o['index'], 0)", 'unit', 'numele foii, de orice fel')
o('U25', L, "  return typeof o['id'] === 'string' && (o['nume'] === undefined", "  return (o['nume'] === undefined", 'unit', 'id-ul foii, de orice fel')
o('U26', L, "typeof o['nume'] === 'string') && numar(o['index'], 0)\n", "typeof o['nume'] === 'string')\n", 'unit', 'locul foii, de orice fel')

# Desenul ținut după salvare și la deschiderea ferestrei
# 3.Bs (23.12): mutată pe codul de azi (8df537916: `dupaSalvare` primește și acțiunea, iar nota versiunii se ține tot)
o('E01', A, "m.dupaSalvare(idProiect, Date.now(), t('proiecte.prefix'), doc, indexActiva, actiune)",
  "m.noteazaSalvarea(idProiect, Date.now(), t('proiecte.prefix'), { rev: doc.rev, actiune })", 'e2e', 'după salvare nu se mai ține desenul')
# 3.Bs (23.12): mutată pe codul de azi (8df537916: `dupaSalvare` primește și acțiunea)
o('E02', A, "doc, indexActiva, actiune)", "doc, 0, actiune)", 'e2e', 'desenul de după salvare e mereu al primei foi')
o('E03', A, "desen={mod === 'scriitor' ? { doc, indexFoaie: indexActiva } : null}", "desen={null}", 'e2e', 'fereastra nu primește desenul de acum')
o('E04', A, "desen={mod === 'scriitor' ? { doc, indexFoaie: indexActiva } : null}", "desen={mod === 'scriitor' ? { doc, indexFoaie: 0 } : null}", 'e2e',
  'desenul din fereastră e mereu al primei foi')
o('E05', P, "(d ? tineMiniatura(idProiect, d.doc, d.indexFoaie, prefix).catch(() => undefined) : Promise.resolve())", "Promise.resolve()", 'e2e',
  'la deschidere, fereastra nu ține desenul de acum')
o('E06', B, "magazin.put({ ...p, foaie, miniatura: desen } satisfies ProiectListat);", "magazin.put({ ...p, miniatura: desen } satisfies ProiectListat);", 'e2e',
  'foaia pe scurt nu se ține')
o('E07', B, "magazin.put({ ...p, foaie, miniatura: desen } satisfies ProiectListat);", "magazin.put({ ...p, foaie } satisfies ProiectListat);", 'e2e', 'desenul nu se ține')
o('E08', B, "  // Proiectul filei intră în listă și înaintea primei lui salvări.\n  await citesteLista(prefix, id, idb);\n", "", 'e2e',
  'un proiect abia făcut n-are desen la prima deschidere a ferestrei')
o('E09', B, "const PAUZA_MINIATURA_MS = 3000;", "const PAUZA_MINIATURA_MS = 3_000_000;", 'e2e', 'desenul de după salvare nu mai vine')
o('E10', B, "  ceasMiniatura = setTimeout(() => { void tineMiniatura(id, doc, indexFoaie, prefix).catch(() => undefined); }, PAUZA_MINIATURA_MS);\n", "", 'e2e',
  'după salvare se ține doar clipa, fără desen')
# 3.Bs (23.12): mutată pe codul de azi (8df537916: clipa se ține cu nota versiunii scrise)
o('E11', B, "  return noteazaSalvarea(id, acum, prefix, { rev: doc.rev, actiune });", "  return Promise.resolve();", 'e2e',
  'după salvare se ține doar desenul, fără clipă')

# Copia și readucerea
o('E12', B, "    ...(sursa.foaie ? { foaie: sursa.foaie } : {}), ...(sursa.miniatura ? { miniatura: sursa.miniatura } : {}),",
  "    ...(sursa.miniatura ? { miniatura: sursa.miniatura } : {}),", 'e2e', 'copia n-are foaia pe scurt')
o('E13', B, "    ...(sursa.foaie ? { foaie: sursa.foaie } : {}), ...(sursa.miniatura ? { miniatura: sursa.miniatura } : {}),",
  "    ...(sursa.foaie ? { foaie: sursa.foaie } : {}),", 'e2e', 'copia n-are desenul')
o('E14', B, "    return { ...rest, nume: numeLiber(x.nume, active(lista).map((y) => y.nume)) };",
  "    return { id: rest.id, creat: rest.creat, schimbat: rest.schimbat, nume: numeLiber(x.nume, active(lista).map((y) => y.nume)) };", 'e2e',
  'proiectul readus își pierde desenul și foaia pe scurt')

# Cartonașul
o('E15', P, "data-gol={p.miniatura ? undefined : ''}", "data-gol={undefined}", 'e2e', 'locul gol nu e marcat')
o('E16', P, "src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(p.miniatura)}`}", "src={`data:image/svg+xml;charset=utf-8,${p.miniatura}`}", 'e2e',
  'desenul nu e codat în adresă: „#” din culori îl taie')
o('E17', P, "...(f.foi > 1 ? [t('proiecte.foi', { n: f.foi })] : []),", "...(f.foi > 0 ? [t('proiecte.foi', { n: f.foi })] : []),", 'e2e', '„1 foaie” și la un proiect cu o singură foaie')
o('E18', P, "...(f.foi > 1 ? [t('proiecte.foi', { n: f.foi })] : []),", "", 'e2e', 'numărul foilor nu se spune')
o('E19', P, "t('lista.foaie-piese', { n: f.piese }),", "t('lista.foaie-piese', { n: f.foi }),", 'e2e', 'piesele, numărate după foi')
o('E20', P, "t('arbore.foaia', { latime: f.latime, inaltime: f.inaltime, grosime: f.grosime }), ", "", 'e2e', 'mărimea foii nu se spune')
o('E21', P, "                          {p.foaie ? <small className=\"proiect-foaie\">{foaiePeRand(p.foaie)}</small> : null}\n", "", 'e2e', 'foaia pe scurt nu apare')
o('E22', P, "                      <li key={p.id} className=\"proiect\" data-proiect-sters={p.id}>\n                        <Miniatura p={p} />\n",
  "                      <li key={p.id} className=\"proiect\" data-proiect-sters={p.id}>\n", 'e2e', 'un proiect șters nu-și arată desenul')
o('E23', P, "                  <li key={p.id} className=\"proiect\" data-proiect={p.id}>\n                    <Miniatura p={p} />\n",
  "                  <li key={p.id} className=\"proiect\" data-proiect={p.id}>\n", 'e2e', 'cartonașul n-are desen')

# Focusul la deschidere
o('E24', P, "'.proiect:has([data-deschis]) [data-buton=\"deschide\"]'", "'[data-deschis] ~ .proiect-butoane [data-buton=\"deschide\"]'", 'e2e',
  'focusul cade pe primul proiect din listă, nu pe al filei')

SETURI = {
    'unit': ['test/unit/proiecte.miniatura.test.ts'],
}
E2E = ['test/e2e/proiecte.spec.ts']
