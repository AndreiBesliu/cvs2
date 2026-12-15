# Lista de otrăvuri a feliei 19.1↑j (suprafața, volumul și greutatea reliefului; ADR 0325 §7), 12.12.2026, alese de autor: celulele
# pline și acoperirea, fața plăcii (vârful sau planul zero), volumul tăiat la față și fără ce e sub planul zero, lemnul scos pe
# toată grila, suprafața din triunghiurile dintre centre (marginile, ambele diagonale, sfertul), densitățile pe material și
# greutatea, cererea din worker (`src/jobs/calculRelief.ts`), planul zero al elementului (`src/app/reliefDesen.ts`,
# `reliefDesenCalcul.ts`), densitatea ținută (`densitateTinuta.ts`) și blocul din panou (`MasuraReliefPanou.tsx`). Prinse de
# `relief.masura.test.ts`, `relief.desen.test.ts` și, în aplicația construită, de `relief.masura.spec.ts`. Plus un martor. Se
# rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/relief/masura.ts'
N = 'src/model/densitati.ts'
C = 'src/jobs/calculRelief.ts'
D = 'src/app/reliefDesen.ts'
K = 'src/app/reliefDesenCalcul.ts'
T = 'src/app/densitateTinuta.ts'
P = 'src/app/MasuraReliefPanou.tsx'

o('J00', M, "  /** mm³, de la fața plăcii în jos, pe toată grila. */", "  /** mm³, de la fața plăcii în jos, pe toată grila.  */", 'unit',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('J01', M, "    p[k] = plin ? (plin[k] === 1 ? 1 : 0) : gol ? 0 : 1;", "    p[k] = gol ? 0 : 1;", 'unit', 'acoperirea ignorată (compusul, plin peste tot)')
o('J02', M, "  const T = planZero ?? (n > 0 ? max : 0);", "  const T = n > 0 ? max : 0;", 'unit', 'planul zero ignorat (fața mereu la vârf)')
o('J03', M, "    if (p[k] === 1) volum += Math.max(0, Math.min(v, T));", "    if (p[k] === 1) volum += Math.max(0, v);", 'unit',
  'piesa netăiată la fața plăcii')
o('J04', M, "    if (p[k] === 1) volum += Math.max(0, Math.min(v, T));", "    if (p[k] === 1) volum += Math.min(v, T);", 'unit',
  'ce e sub planul zero scade din piesă')
o('J05', M, "    if (v < T) scos += T - v;", "    if (p[k] === 1 && v < T) scos += T - v;", 'unit', 'lemnul scos doar pe celulele pline, nu pe toată grila')
o('J06', M, "    taiatLaFata: planZero !== undefined && max > planZero,", "    taiatLaFata: planZero !== undefined,", 'unit',
  '„tăiat la față” la orice plan zero')
o('J07', M, "      const pa = in0 && qi >= 0 ? p[r0 + i0]! : 0,", "      const pa = p[r0 + i0]!,", 'unit',
  'pătratele din afara grilei dau colțul de la margine de două ori')
o('J08', M, "        const t4 = Math.sqrt(c2 + (zb - ze) * (zb - ze) + (zd - ze) * (zd - ze));", "        const t4 = t3;", 'unit',
  'a doua diagonală greșită (direcție preferată)')
o('J09', M, "  return (s * c) / 8;", "  return (s * c) / 4;", 'unit', 'colțul ia jumătate, nu un sfert')
o('J10', M, "    const j0 = qj < 0 ? 0 : qj, j1 = qj + 1 >= ny ? ny - 1 : qj + 1;", "    const j0 = qj < 0 ? 0 : qj, j1 = qj + 1 >= ny ? 0 : qj + 1;", 'unit',
  'rândul de deasupra grilei, luat de jos')
o('J11', M, "        const t1 = Math.sqrt(c2 + (za - zb) * (za - zb) + (ze - zb) * (ze - zb));", "        const t1 = Math.sqrt((za - zb) * (za - zb) + (ze - zb) * (ze - zb));",
  'unit', 'triunghiul fără cateta orizontală')
o('J12', N, "  { id: 'mdf', kgM3: 750, nume: ['MDF'] },", "  { id: 'mdf', kgM3: 800, nume: ['MDF'] },", 'unit', 'densitatea MDF-ului greșită')
o('J13', N, "  const cuvinte = new Set(cuvinteMaterial(eticheta));", "  const cuvinte = new Set(eticheta.split(/\\s+/u));", 'unit',
  'potrivirea cu majuscule și fără normalizare')
o('J14', N, "  return (volumMm3 * kgM3) / 1e6;", "  return (volumMm3 * kgM3) / 1e3;", 'unit', 'greutatea de o mie de ori mai mare')
o('J15', N, "  return Number.isFinite(kgM3) && kgM3 > 0 && kgM3 <= DENSITATE_MAXIMA;", "  return Number.isFinite(kgM3) && kgM3 >= 0 && kgM3 <= DENSITATE_MAXIMA;", 'unit',
  'densitatea 0 primită')
o('J16', C, "    relief: masuraRelief(compus, c.nx, c.ny, c.celula, acoperireStraturi(straturi, n), pz),", "    relief: masuraRelief(compus, c.nx, c.ny, c.celula, null, pz),", 'unit',
  'compusul fără acoperire (toată grila plină)')
o('J17', C, "    straturi: straturi.map((s) => masuraRelief(s.valori, c.nx, c.ny, c.celula, null, pz)),",
  "    straturi: straturi.map((s) => masuraRelief(s.valori, c.nx, c.ny, c.celula, null)),", 'unit', 'straturile fără planul zero')
o('J18', C, "  if (pz !== undefined && !(Number.isFinite(pz) && pz >= 0)) return", "  if (pz !== undefined && !Number.isFinite(pz)) return", 'unit',
  'planul zero negativ primit')
o('J19', D, "  return o?.tip === 'finisare' ? o.finisare?.planZero : o?.degrosare?.planZero;", "  return o?.tip === 'finisare' ? o.finisare?.planZero : undefined;", 'unit',
  'planul zero al degroșării pierdut')
o('J20', D, "  const operatii = (doc.piese.find((p) => p.id === piesa)?.operatii ?? []).filter((o) => o.noduri.includes(nod));",
  "  const operatii = doc.piese.find((p) => p.id === piesa)?.operatii ?? [];", 'unit', 'planul zero al altui element')
o('J21', K, "straturi, ...(planZero === undefined ? {} : { planZero }) }, { transfera: true });", "straturi }, { transfera: true });", 'e2e',
  'planul zero nu ajunge în worker')
o('J22', T, "    localStorage.setItem(CHEIE, JSON.stringify({ v: 1, valori: [...m] }));", "    void CHEIE;", 'e2e',
  'densitatea scrisă nu se ține după reîncărcare')
o('J23', T, "  return eticheta === null ? '' : [...new Set(cuvinteMaterial(eticheta))].sort().join(' ');", "  return '';", 'e2e',
  'o densitate pentru toate materialele')
o('J24', P, "  const densitate = scrisa ?? dinLista?.kgM3 ?? null;", "  const densitate = dinLista?.kgM3 ?? scrisa ?? null;", 'e2e',
  'lista trece înaintea densității scrise')
o('J25', P, "  const proaspata = r && r !== 'eroare' ? (kAles >= 0 ? r.straturi[kAles] : r.relief) : undefined;",
  "  const proaspata = r && r !== 'eroare' ? r.relief : undefined;", 'e2e', 'stratul ales nu se măsoară (ancora mutată în 19.1↑j-4)')
o('J26', P, "    cm3: (x) => t('prop.relief.masura.cm3', { cm3: f2.format(x / 1000) }),", "    cm3: (x) => t('prop.relief.masura.cm3', { cm3: f2.format(x / 100) }),", 'e2e',
  'mm³ în cm³, greșit')
o('J27', P, "{rand(t('prop.relief.masura.scos'), fmt.cm3(m.lemnScos), 'relief-masura-scos')}", "{rand(t('prop.relief.masura.scos'), fmt.cm3(m.volumPiesa), 'relief-masura-scos')}",
  'e2e', 'lemnul scos arată volumul piesei')
o('J28', P, "  const vizibile = f.straturi.filter((s) => s.vizibil);", "  const vizibile = f.straturi;", 'e2e', 'straturile ascunse în alegere (și indicii mutați)')
o('J29', P, "      {m?.taiatLaFata && <p", "      {m?.taiatLaFata === undefined && <p", 'e2e', '„tăiat la față” nespus')
o('J30', P, "  const textRau = valoareText.trim() !== '' && (x === null || !densitateBuna(x));", "  const textRau = false;", 'e2e',
  'o densitate rea, nespusă')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/relief.masura.test.ts', 'test/unit/relief.desen.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.masura.spec.ts']
