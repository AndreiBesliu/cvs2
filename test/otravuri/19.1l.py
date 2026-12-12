# Lista de otrăvuri a feliei 19.1↑l (podeaua rolului „Relief 3D” la planul zero; placa 19, răspunsul „a” al owner-ului),
# 12.12.2026, alese de autor: funcția pură (planul zero, cel mai jos punct, mai multe reliefuri, adâncimea operației, nimic
# de tăiat), legarea în lucrare (feliile laserului nu se schimbă: se opresc oricum la cel mai jos punct), eticheta programului, potrivirea degroșării cu finisarea, rolul și
# rândul din fereastra exportului (citirea, scrierea doar schimbată, perechea); documentul v43 pe ramură (ușa: valoarea
# câmpului; migrarea v42 → v43: ciocnirea pe fiecare câmp, numărul). Plus un martor, care trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


RE = 'src/cam/reliefElement.ts'
JB = 'src/cam/job.ts'
FI = 'src/model/finisare.ts'
RO = 'src/model/rol.ts'
ER = 'src/ui/exportRelief.ts'
VO = 'src/app/valoriOperatii.ts'
EC = 'src/app/ExportConectat.tsx'
MI = 'src/model/migrari.ts'
SD = 'src/model/schemaDocument.ts'

o('L00', RE, "/** Motivul refuzului când podeaua la planul zero ar sta la fața plăcii (`podeaOperatiei` dă null). */",
  "/** Motivul refuzului când podeaua la planul zero ar sta la fața plăcii (`podeaOperatiei` dă null). */\nconst NEFOLOSIT = 1;",
  'podea', 'martorul: o constantă nefolosită (trebuie să scape)')
o('L01', RE, "    let m = dz;\n", "    let m = Infinity;\n", 'podea',
  'planul zero uitat: doar cel mai jos punct (un relief doar din celule goale n-ar mai avea podea)')
o('L02', RE, "    for (let k = 0; k < z.length; k++) { const v = z[k]!; if (v < m) m = v; }\n", "", 'podea',
  'cel mai jos punct uitat: groapa de sub planul zero ar fi tăiată de podea')
o('L03', RE, "    if (m < jos) jos = m;\n", "    if (jos === Infinity) jos = m;\n", 'podea',
  'mai multe reliefuri: primul, nu cel mai adânc')
o('L04', RE, "  const a = Math.min(adancime, -jos);", "  const a = -jos;", 'podea',
  'adâncimea operației ignorată (podeaua poate coborî sub foaie)')
o('L05', RE, "  return a > 1e-3 ? a : null;", "  return a;", 'podea',
  'relieful plat, la față: fără refuz')
o('L06', RE, "  return v?.['podea'] === 'plan-zero' ? adancimeLaPlanulZero(grile, o.adancime) : o.adancime;",
  "  return v?.['podea'] === 'plan-zero' ? o.adancime : o.adancime;", 'podea',
  'câmpul citit, dar ignorat: podeaua rămâne adâncimea (placa 19 la 18 nu mai e aurul)')
o('L07', RE, "  const v = o.tip === 'degrosare' ? o.degrosare : o.finisare;\n  return v?.['podea']",
  "  const v = o.finisare;\n  return v?.['podea']", 'podea',
  'degroșarea își pierde podeaua (citește finisarea, lipsă pe ea)')
o('L08', JB, "    grile.push({ z: g.r.z, dz: g.dz });\n", "    grile.push({ z: g.r.z, dz: 0 });\n", 'podea',
  'planul zero al grilei luat la fața plăcii: podeaua greșită')
o('L09', JB, "    pasLateral: o.pasLateral, pas: o.pas, adancime, zSigur: regim.zSigur,",
  "    pasLateral: o.pasLateral, pas: o.pas, adancime: o.adancime, zSigur: regim.zSigur,", 'podea',
  'lucrarea socotește podeaua, dar trimite adâncimea scrisă')
o('L10', JB, "          ? `${id}: degroșarea reliefului, ${r.adancime} mm, adaosul",
  "          ? `${id}: degroșarea reliefului, ${f.operatie.adancime} mm, adaosul", 'podea',
  'eticheta degroșării cu adâncimea scrisă, nu cu podeaua folosită (octeții plăcii 19 diferă)')
o('L12', FI, "      if (vd?.['podea'] !== vf?.['podea']) {", "      if (false) {", 'podea',
  'degroșarea și finisarea aceluiași relief cu podele diferite trec')
o('L13', RO, "    finisare: finVechi ? structuredClone(finVechi) : { unghi: 0, podea: 'plan-zero' as const },",
  "    finisare: finVechi ? structuredClone(finVechi) : { unghi: 0 },", 'rol',
  'rolul nou nu mai pune podeaua la planul zero')
o('L14', RO, "  if (vf?.['podea'] !== undefined) valori['podea'] = vf['podea'];\n", "", 'rol',
  'degroșarea rolului nu ia podeaua finisării')
o('L15', RO, "  delete valori['margine']; delete valori['planZero']; delete valori['podea'];",
  "  delete valori['margine']; delete valori['planZero'];", 'rol',
  'o degroșare veche își păstrează podeaua, deși finisarea are alta')
o('L16', ER, "podea: f.podeaPlanZero ? 'plan' : 'adancime',", "podea: 'adancime',", 'export',
  'rândul nu citește podeaua din document')
o('L17', ER, "podea: r.podea === 'plan' ? 'plan-zero' : null, adancime, pas,", "podea: null, adancime, pas,", 'export',
  'alegerea de pe rând pierdută la citire')
o('L18', ER, "...(p.podea !== undefined ? { podea: p.podea } : {}),", "", 'export',
  'podeaua nu trece pe perechea rândului')
o('L19', VO, "  if ((c?.['podea'] === 'plan-zero') !== (v.podea === 'plan-zero')) comun.podea = v.podea;\n", "", 'export',
  'Exportă nu scrie podeaua schimbată')
o('L20', VO, "  if ((c?.['podea'] === 'plan-zero') !== (v.podea === 'plan-zero')) comun.podea = v.podea;\n",
  "  comun.podea = v.podea;\n", 'export',
  'Exportă scrie podeaua și neschimbată (operația nu mai e aceeași, la octet)')
o('L21', EC, "      ...(fin?.podea === 'plan-zero' ? { podeaPlanZero: true as const } : {}),\n", "", 'e2e',
  'fereastra nu dă rândului podeaua documentului')

o('L22', SD, "    podea: v.optional(v.literal('plan-zero')),\n  })),\n  // ADR 0313",
  "    podea: v.optional(v.unknown()),\n  })),\n  // ADR 0313", 'doc',
  'ușa primește orice valoare a podelei pe finisare')
o('L23', SD, "    podea: v.optional(v.literal('plan-zero')),\n  })),\n});",
  "    podea: v.optional(v.unknown()),\n  })),\n});", 'doc',
  'ușa primește orice valoare a podelei pe degroșare')
o('L24', MI, "  42: v42v43,\n", "  42: (doc) => ({ ok: true, doc: { ...doc, schema: 43 } }),\n", 'doc',
  'migrarea v42 → v43 nu mai caută ciocnirile (un v42 cu `podea` devine v43 pe tăcute)')
o('L25', MI, "      for (const camp of ['finisare', 'degrosare']) {", "      for (const camp of ['finisare']) {", 'doc',
  'migrarea nu caută ciocnirea pe degroșare')
o('L26', MI, "Object.hasOwn(v, 'podea')) {", "(v as Brut)['podea'] !== undefined && (v as Brut)['podea'] !== null) {", 'doc',
  'migrarea sare `podea: null` (ciocnirea e pe câmp, oricare i-ar fi valoarea)')
o('L27', MI, "  return { ok: true, doc: { ...doc, schema: 43 } };", "  return { ok: true, doc: { ...doc, schema: 42 } };", 'doc',
  'migrarea uită numărul')

E2E = ['test/e2e/degrosare.spec.ts']

SETURI = {
    'podea': ['test/unit/relief.podea.test.ts', 'test/unit/relief.podea.program.test.ts'],
    'rol': ['test/unit/rol.finisare.test.ts', 'test/unit/rol.degrosare.test.ts'],
    'export': ['test/unit/export.relief.test.ts'],
    'doc': ['test/unit/document.v43.oracol.test.ts', 'test/unit/documente.aur.test.ts'],
}
