# Lista de otrăvuri a feliei 28.9↑g-6 (recenzia dublă a lui 28.9↑g-5: cuprinderea pe toate instanțele, „A mea” din ordinea globală,
# ruptura ciclului înăuntrul lui, ordinea reală pe o foaie cu conflict, urechile pe foi), aleasă de autor; M03 și M07 sunt cele
# scăpate din recenzie.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


OE = 'src/ui/ordineExport.ts'
OR = 'src/model/ordine.ts'
CF = 'src/model/cuprinseFoaie.ts'
DE = 'src/ui/DialogExport.tsx'
EC = 'src/app/ExportConectat.tsx'
ER = 'src/ui/exportRand.ts'

# Partea pură (unitară).
o('U01', OR, "    if (gasite.size > 0) rez.set(r.cheie, [...new Set([...(rez.get(r.cheie) ?? []), ...gasite])]);", "    if (gasite.size > 0) rez.set(r.cheie, [...gasite]);", 'unit',
  'aceeași cheie de două ori: cuprinderile celei de-a doua instanțe le înlocuiesc pe ale primei')
o('U02', CF, "    const p = piese.has(i.piesa) ? dupaId.get(i.piesa) : undefined;",
  "    const p = piese.has(i.piesa) && (doc.foi[0]?.instante ?? []).find((x) => x.piesa === i.piesa) === i ? dupaId.get(i.piesa) : undefined;", 'unit',
  'doar prima instanță a fiecărei piese: cercul din a doua copie a plăcii nu e cuprins')
# 28.9↑g-8 (02.01): mutată pe codul de azi (instanța și elementele rândului).
o('U03', CF, "        forme.push({ cheie, piesa: p.id, instanta: i.id, contururi: [], elemente: [], punct: centru(i.id, o) });", "        forme.push({ cheie, piesa: p.id, instanta: i.id, contururi: [], elemente: [], punct: null });", 'unit',
  'finisarea reliefului fără punct: nu stă în placa care o cuprinde')
o('U04', CF, "    return { x: (k.minX + k.maxX) / 2, y: (k.minY + k.maxY) / 2 };", "    return { x: k.minX, y: k.minY };", 'unit',
  'punctul reliefului în colțul chenarului, nu în centru (în afara plăcii)')
# 28.9↑g-7 (27.12): U05, U07, U08, U09, E03, E05 și E06 mutate pe codul de azi (ordinea globală rescrisă, căutarea exactă, bugetul spus).
o('U05', OE, "    const r = rupeCiclul(chei.length, pusAici, dupa, inainte, foiMuchie, stricate, permise);",
  "    const r = { x: pusAici.indexOf(false), comp: new Set<number>() };", 'unit', 'ciclul rupt la primul rând nepus, chiar unul care doar urmează după ciclu')
o('U06', OE, "    if (pus[x] || !sursa[comp[x] as number]) continue;", "    if (pus[x]) continue;", 'unit',
  'ruptura la orice rând nepus, și în afara unei componente sursă')
o('U07', OE, "  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return (a[i] as number) > (b[i] as number);",
  "  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return (a[i] as number) < (b[i] as number);", 'unit',
  'la egalitate, ruptura strică foile de sus (nu se mai taie în ordinea primei foi)')
o('U08', OE, "  if (a.length !== b.length) return a.length < b.length;", "  if (a.length !== b.length) return a.length > b.length;", 'unit',
  'ruptura care strică mai multe foi câștigă')
o('U09', OE, "    for (const p of inainte[r.x] as number[]) if (!pus[p]) for (const k of foiMuchie(p, r.x)) stricate.add(k);",
  "    void stricate;", 'unit', 'foile stricate de o ruptură se socotesc din nou la ruptura următoare')
o('U10', OE, "        } else if (pePila[w]) jos[top.v] = Math.min(jos[top.v] as number, index[w] as number);", "        }", 'unit',
  'componentele tare conexe greșite: un ciclu nu e văzut ca o componentă')
o('U11', OE, "    if (conflicte.has(k)) rez.push({ fel: 'conflict', a: 0, b: 0, reala: reala.map((c) => inLista.get(c) as number), foaie: k });",
  "    if (conflicte.has(k)) rez.push({ fel: 'conflict', a: 0, b: 0, reala: f.map((_, i) => i + 1), foaie: k });", 'unit',
  'conflictul spune ordinea listei, nu pe cea în care se taie')
o('M03', OE, "...(r.alte ? { alte: r.alte.map(inListaLoc).sort((x, y) => x - y) } : {})", "...(r.alte ? { alte: [...r.alte].sort((x, y) => x - y) } : {})", 'unit',
  'alte lăsate pe locurile ordinii reale, nu ale listei (scăpată din recenzie)')
o('U12', OE, "...(r.alte ? { alte: r.alte.map(inListaLoc).sort((x, y) => x - y) } : {})", "...(r.alte ? { alte: r.alte.map(inListaLoc) } : {})", 'unit',
  'alte nesortate pe o foaie cu conflict')
o('U13', OE, "  return foi.map((f) => [...f].sort((a, b) => (loc.get(cheieDeBaza(a)) as number) - (loc.get(cheieDeBaza(b)) as number)));",
  "  return foi.map((f) => [...f]);", 'unit', 'listele aliniate sunt chiar listele automate: conflict fără nicio mutare')
o('U14', OE, "  return new Map([...legaturi(reala, randuri)].map(([c, l]) => [c, inLista.get(reala[l - 1] as string) as number] as const));",
  "  return new Map([...legaturi(reala, randuri)]);", 'unit', 'rândurile legate spun locul din ordinea reală, nu din listă')
o('M07', ER, "  const alese = o.valori.urechi?.alese ?? 0, vazute = new Set([o.grosime]);", "  const alese = o.valori.urechi?.alese ?? 0, vazute = new Set<number | undefined>();", 'unit',
  'urechile judecate de două ori pe aceeași grosime (scăpată din recenzie)')
o('U15', ER, "      if (g.fel !== 'scurte') rez.push({ foaie: f.foaie, g });\n      else scurte ??= g;", "      if (g.fel !== 'scurte' || !scurte) rez.push({ foaie: f.foaie, g });", 'unit',
  'urechile prea scurte, spuse cu numele altei foi')
o('U16', ER, "  if (!scurte && rez.some((x) => x.g.fel === 'incap')) {", "  if (!scurte && rez.length < 0) {", 'unit',
  'unde urechile nu încap pe foaia rândului, prea scurte nu se mai spun')

# Fereastra (e2e).
o('E01', DE, "    setOrdineMea(aMea ? (dateToate ? pornireToate(dateToate) : [...automata]) : null);", "    setOrdineMea(aMea ? [...automata] : null);", 'e2e',
  '„A mea” pornește din listele automate cap la cap: conflict fără nicio mutare (REC-1)')
o('E02', DE, "    return ordineDinRanguriPeFoi(aliniatePeGlobal(d.foi.map((f) => f.randuri)), ", "    return ordineDinRanguriPeFoi(d.foi.map((f) => f.randuri), ", 'e2e',
  'rangurile egale, în ordinea automată a fiecărei foi: conflict la deschidere')
o('E03', DE, "    const intrare = ordineFoaie !== null && !proprie ? baza ?? pornire", "    const intrare = ordineFoaie !== null && proprie === null ? baza ?? pornire", 'e2e',
  'foaia activă nemutată intră în „Toate foile” ca o ordine a omului: conflict adus de ea')
o('E04', DE, "    const reala = toateOrdine && conflicte.has(k) ? toateOrdine.reale[k] : undefined;", "    const reala = toateOrdine && conflicte.has(k) && k < 0 ? toateOrdine.reale[k] : undefined;", 'e2e',
  'rândurile legate ale unei foi cu conflict, socotite pe listă, nu pe ordinea reală')
o('E05', DE, "t('export.ordine.risc.conflict', { de: x.de, pana: x.pana, reala: x.ordine.join(', ') })", "t('export.ordine.risc.conflict', { de: x.de, pana: x.pana, reala: '' })", 'e2e',
  'conflictul nu spune ordinea în care se taie')
o('E06', EC, "  const inauntru = cuprinseFoaie(doc, new Set(lista.map((x) => x.piesa.id)), dupaIdLume, undefined,",
  "  const inauntru = cuprinseFoaie({ ...doc, foi: doc.foi.map((f) => ({ ...f, instante: f.instante.filter((i, j, l) => l.findIndex((x) => x.piesa === i.piesa) === j) })) }, new Set(lista.map((x) => x.piesa.id)), dupaIdLume, undefined,",
  'e2e', 'fereastra judecă cuprinderea doar pe prima instanță a fiecărei piese')

SETURI = {'unit': ['test/unit/ordineExport.ciclu.test.ts', 'test/unit/ordineExport.aliniere.test.ts', 'test/unit/cuprinseFoaie.test.ts',
                   'test/unit/export.greseliInainte.test.ts', 'test/unit/ordineExport.comune.test.ts', 'test/unit/ordineExport.test.ts',
                   'test/unit/ordineExport.foi.test.ts',
                   # 28.9↑g-7: regula lacomă (U08, U09) se probează acum doar peste căutarea exactă, cu `limitaExacta = 0`.
                   'test/unit/ordineExport.minim.test.ts']}
E2E = ['test/e2e/export.comune.spec.ts', 'test/e2e/export.instante.spec.ts']
