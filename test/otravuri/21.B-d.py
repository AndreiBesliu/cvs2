# Lista de otrăvuri a feliei 21.B↑d (ADR 0393 §6, răspunsul 5a): „prea îngust” pe reliefuri. Grila de lucru din workerul
# reliefului (cererea `maxim`, `maximPeDala`), citirea ei din bază (`maximRelief`), restul ținut (`neajunsRelief`), drumul din
# locul de judecat (`judecaRelief`: celula · s, freza nescalată), cheia compusului și locurile de judecat (setul „u”); apoi, pe
# aplicația construită, vederea 3D pe un relief (setul „e2e”). Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/relief/model.ts'
W = 'src/jobs/calculRelief.ts'
MR = 'src/app/modelRelief.ts'
M = 'src/app/inaccesibileModel.ts'
C = 'src/app/inaccesibileCalcul.ts'
V = 'src/app/Vedere3D.tsx'

o('D00', R, 'export const FACTORI_MODEL: readonly number[]', 'const NEFOLOSIT_D = 1;\nexport const FACTORI_MODEL: readonly number[]', 'u', 'martorul (trebuie să scape)')
o('D01', R, '      if (x > z[t]!) z[t] = x;\n    }\n  }\n}', '      if (x < z[t]! || z[t] === -Infinity) z[t] = x;\n    }\n  }\n}', 'u',
  'minimul blocului în locul maximului')
# D02 (golul compusului nu mai e 0) a scăpat și era echivalentă: `compune` pornește de la 0 și sare golurile straturilor, deci
# compusul n-are goluri. Regula, de prisos, a ieșit din `maximPeDala`; otrava, odată cu ea.
o('D03', R, '    const rand = Math.floor((j0 + b) / q) * mx;', '    const rand = Math.floor(b / q) * mx;', 'u', 'rândurile fiecărei dale puse de la rândul 0')
o('D04', R, 'const x = c[b * LATURA_DALA + a]!, t = rand + Math.floor((i0 + a) / q);', 'const x = c[b * LATURA_DALA + a]!, t = rand + Math.floor(a / q);', 'u',
  'coloanele fiecărei dale puse de la coloana 0')
# D05 (o dală lipsă se compune oricum, fără stratul ei) a scăpat și e echivalentă: răspunsul e oricum refuzul `dale-lipsa`, deci
# compunerea de prisos nu se vede (doar timpul). Scoasă.
o('D06', W, "  if (lipsa.size > 0) return { ok: false, cod: 'dale-lipsa', detaliu: [...lipsa].join(',') };\n  return { ok: true, tip: 'maxim'",
  "  return { ok: true, tip: 'maxim'", 'u', 'dalele lipsă nu se spun')
o('D07', W, "  if (!Number.isInteger(c.q) || c.q < 1) throw new Error(`factorul grilei de lucru", "  if (c.q < 0) throw new Error(`factorul grilei de lucru", 'u',
  'un q greșit primit')
o('D08', MR, "  for (const s of f.straturi) {\n    if (!s.vizibil) continue;\n    const text = await st.harta(s.dale), harta = text === null ? null : hartaDinText(text);\n    if (text === null || !harta || harta.nx !== f.nx || harta.ny !== f.ny) return 'lipsa';\n    straturi.push({ mod: s.mod, text, harta });\n  }\n  const amprente",
  "  for (const s of f.straturi) {\n    const text = await st.harta(s.dale), harta = text === null ? null : hartaDinText(text);\n    if (text === null || !harta || harta.nx !== f.nx || harta.ny !== f.ny) return 'lipsa';\n    straturi.push({ mod: s.mod, text, harta });\n  }\n  const amprente",
  'u', 'straturile ascunse intră în grila de lucru')
# D09 (dalele lipsă din bază, trimise oricum workerului) a scăpat și e echivalentă: workerul le refuză cu `dale-lipsa`, iar
# `maximRelief` dă tot „lipsa” (doar un drum în plus). Scoasă.
# 3.Bs (23.12): mutată pe codul de azi (11e33ef56, 21.C↑c-4: cheia restului ține și felia, `cheieCuFelie(cheieRelief(f), f)`)
o('D10', M, "  const cheie = `neajuns:${cheieCuFelie(cheieRelief(f), f)}:${c}:${JSON.stringify(freze)}`, tinut = MEMORIE.get(cheie);",
  "  const cheie = `neajuns:${cheieCuFelie(cheieRelief(f), f)}:${JSON.stringify(freze)}`, tinut = MEMORIE.get(cheie);", 'u', 'cheia restului fără celula de pe foaie')
o('D11', M, "  const R = Math.max(...freze.map((x) => x.raza)), q = factorLucru(f.nx, f.ny, c, R), nx = Math.ceil(f.nx / q)",
  "  const R = Math.max(...freze.map((x) => x.raza)), q = factorLucru(f.nx, f.ny, f.celula, R), nx = Math.ceil(f.nx / q)", 'u',
  'grila de lucru după celula reliefului, nu după cea de pe foaie')
o('D12', M, "  const c = x.forma.celula * x.s, rest = await neajunsRelief(", "  const c = x.forma.celula, rest = await neajunsRelief(", 'u',
  'celula reliefului nescalată cu piesa')
o('D13', M, "    numere: numereInaccesibil(x.forma.nx, x.forma.ny, c, null, rest, 1),", "    numere: numereInaccesibil(x.forma.nx, x.forma.ny, x.forma.celula, null, rest, x.s),", 'u',
  'numerele reliefului ca la model (pragul împărțit la s)')
o('D14', C, "    const fr = frezeInaccesibil(doc, r.piesa, r.nod, 1, indexFoaie);", "    const fr = frezeInaccesibil(doc, r.piesa, r.nod, r.matrice ? Math.sqrt(Math.abs(r.matrice.a * r.matrice.d - r.matrice.b * r.matrice.c)) : 1, indexFoaie);", 'u',
  'freza reliefului împărțită la scară, ca la model')
o('D15', C, "    if (fr.freze.length === 0) return [];\n", '', 'u', 'un relief fără finisare intră la judecat')
o('D16', 'src/app/cheieRelief.ts', "  return `relief:${JSON.stringify([f.nx, f.ny, f.celula, f.straturi.flatMap((x) => (x.vizibil ? [[x.mod, x.dale]] : []))])}`;",
  "  return `relief:${JSON.stringify([f.nx, f.ny, f.celula, f.straturi.map((x) => [x.mod, x.dale])])}`;", 'u', 'cheia ține și straturile ascunse')
o('D17', 'src/app/cheieRelief.ts', "  return `relief:${JSON.stringify([f.nx, f.ny, f.celula, f.straturi.flatMap((x) => (x.vizibil ? [[x.mod, x.dale]] : []))])}`;",
  "  return `relief:${JSON.stringify([f.nx, f.ny, f.celula, f.straturi.flatMap((x) => (x.vizibil ? [x.dale] : []))])}`;", 'u', 'cheia fără modul straturilor')
o('D18', C, "    if (r.fel !== 'model' && r.fel !== 'relief') continue;", "    if (r.fel !== 'model') continue;", 'u', 'reliefurile sărite (ca înainte)')

o('F01', V, "        const x = acum.current.inaccesibil ? masti.current.get(r.slot) : undefined;",
  "        const x = acum.current.inaccesibil && r.fel === 'model' ? masti.current.get(r.slot) : undefined;", 'e2e', 'masca nu se desenează pe relief')
o('F02', V, "          ({ m, numere, pas } = j);\n          faraAscuns = true;", "          ({ m, pas } = j);\n          numere = { ariaAscunsa: 0, volumAscuns: 0, ariaIngusta: 0, ariaNejudecata: 0 };\n          faraAscuns = true;", 'e2e',
  'numerele reliefului lipsă de pe bandă')

SETURI = {
    'u': ['test/unit/inaccesibile.relief.test.ts', 'test/unit/inaccesibile.vedere.test.ts'],
}
E2E = ['test/e2e/relief.inaccesibil.spec.ts']
