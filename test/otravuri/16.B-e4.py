# Lista de otrăvuri a feliei 16.B↑e-4 (documentul v39 și legarea pernei în lucrare; ADR 0306 §4, „Documentul (v39)” și
# „Implementarea (16.B↑e-4)”), aleasă de autor: ușa (forma câmpului, ciocnirea migrării), lucrarea (felul, perna ignorată,
# etichetele), banda față de regiunea păstrată (piesa pernei, gaura, raza, prima intrare, buclele benzii, punctul dinăuntru) și
# felul schimbat (rolul, rândul exportului).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MI = 'src/model/migrari.ts'
SD = 'src/model/schemaDocument.ts'
JB = 'src/cam/job.ts'
RG = 'src/cam/regiune.ts'
PR = 'src/cam/perna.ts'
VO = 'src/app/valoriOperatii.ts'
RL = 'src/model/rol.ts'

o('D01', MI, "      if (ob(o) && Object.hasOwn(o, 'perna')) {", "      if (ob(o) && Object.hasOwn(o, 'pernă')) {", 'd',
  'un v38 cu `perna` migrat pe tăcute la v39')
o('D02', SD, "    inaltime: v.picklist(['latime', 'distanta']),", "    inaltime: v.optional(v.picklist(['latime', 'distanta'])),", 'd',
  'înălțimea pernei lipsă primită la ușă')
# 3.Bs (23.12): mutată pe codul de azi (31eca6b8d: textura, v41, intră în schemă după perna, înaintea comentariului ADR 0069)
o('D03', SD, "    margine: v.optional(pozitiv(PLAFON.latura)),\n  })),\n  // ADR 0307 (v41)", "    margine: v.optional(v.number()),\n  })),\n  // ADR 0307 (v41)", 'd',
  'marginea 0, negativă sau peste plafon primită la ușă')
o('J01', JB, "      if (o.perna !== undefined && o.tip !== 'tesire') return `${unde}: perna e doar a unei teșiri`;", "", 'p',
  'perna pe un profil, primită pe tăcute')
o('J02', JB, "      const r = pr\n        ? traseuPerna(", "      const r = false\n        ? traseuPerna(", 'p',
  'perna ignorată: se taie teșirea')
o('J03', JB, "      if (r.banda && r.banda.length > 0) {", "      if (false && r.banda && r.banda.length > 0) {", 'p',
  'banda pernei nejudecată: intră în altă piesă')
o('J04', JB, "verificaBanda(regiune.regiune, t.idLume, punctInauntru(contururiT), r.banda, D / 2, pereti)",
  "verificaBanda(regiune.regiune, t.idLume, punctInauntru(contururiT), r.banda, D / 4, pereti)", 'p',
  'banda judecată cu jumătate din raza frezei')
o('J05', JB, "      const fel = pr ? (pr.sens === 'ridicat' ? 'pernă ridicată' : 'pernă adâncită') : 'teșire';", "      const fel = 'teșire';", 'p',
  'eticheta pernei spune teșire')
o('G01', RG, "  const voie = (i: number | null): boolean => i === null || r.inele[i]?.rol !== 'piesa' || i === proprie;",
  "  const voie = (i: number | null): boolean => i === null || r.inele[i]?.rol !== 'piesa';", 'p',
  'banda refuzată și în piesa pernei')
o('G02', RG, "  const oprite = r.inele.filter((x, i) => !(voie(i) && voie(x.parinte)));", "  const oprite = r.inele.filter((x, i) => !voie(i));", 'p',
  'marginea unei găuri nejudecată: banda trece din gaură în piesa din jur')
o('G03', RG, "    if (m && (!cea || m.a.distanta < cea.a.distanta)) cea = m;", "    if (m && !cea) cea = m;", 'p',
  'motivul spune prima intrare, nu cea mai adâncă')
o('G04', RG, "  const proprie = iProprie !== null && r.inele[iProprie]?.rol === 'piesa' ? iProprie : null;", "  const proprie = null;", 'p',
  'fără piesa pernei: banda refuzată în ea')
o('B01', PR, "    for (const x of r) if (x.d < -1e-9) banda.push(...x.bucle);", "    for (const x of r) if (x.d < -R) banda.push(...x.bucle);", 'p',
  'buclele benzii de lângă contur nejudecate: o piesă mică de acolo scapă')
o('B02', PR, "    ...(ridicat ? { banda } : {}),", "    ...({}),", 'p',
  'banda nespusă lucrării: nejudecată')
o('B03', PR, "        if (inSt !== inDr) return inSt ? st : dr;", "        if (inSt !== inDr) return inSt ? dr : st;", 'p',
  'punctul „dinăuntru” luat în afara pernei: piesa ei necunoscută')
o('V01', VO, "  const { decalare: _dec, canelura: _can, incrucisari: _incr, perna: _perna, ...faraDecalare } = rest;",
  "  const { decalare: _dec, canelura: _can, incrucisari: _incr, ...faraDecalare } = rest;\n  const _perna = 0;", 'r',
  'perna rămâne pe un V-carve sau pe un buzunar din fereastra exportului')
o('V02', VO, "  const { perna: _pernaProfil, ...restProfil } = rest;", "  const _pernaProfil = 0; const restProfil = rest;", 'r',
  'perna rămâne pe un profil din fereastra exportului')
o('R01', RL, "    ...structuredClone(necunoscute), id: x.id,",
  "    ...structuredClone({ ...necunoscute, ...(pernaVeche ? { perna: pernaVeche } : {}) }), id: x.id,", 'r',
  'perna trece la alt rol')
# 3.Bs (23.12): mutată pe codul de azi (fe04e4ddd: rolul „pernă” ține perna de dinainte; rolul „teșire” o scoate, ca toate
# celelalte). Echivalentul: perna refăcută (rolul „pernă” peste o teșire cu pernă) își pierde valorile, primind-o pe cea implicită.
o('R02', RL, "perna: tipVechi === 'tesire' && pernaVeche ? pernaVeche : pernaImplicita(scula.diametru)", "perna: pernaImplicita(scula.diametru)", 'r',
  'perna refăcută își pierde valorile (ia perna implicită)')

SETURI = {
    'd': ['test/unit/document.v39.oracol.test.ts'],
    'p': ['test/unit/perna.program.test.ts'],
    'r': ['test/unit/export.tesire.test.ts', 'test/unit/rol.tesire.test.ts'],
}
