# Lista de otrăvuri a feliei 3.Co (lanțul șenilei tipărit dintr-o bucată; ADR 0286), 29.11.2026, alese de autor: motorul
# (zala de lanț: inelul lărgit și centrat cu jocul, aripa scurtată, pereții canalului, prinderile; lanțul: pasul, ultima zală,
# prinderile, marginile, patul; împărțirea în bucăți) și atelierul (piesa „Lanțul”, numele, piesa curentă, câmpurile,
# „Fă șenila” în lanț, textul montajului).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'

# --- motorul: zala de lanț
o('Z01', LG, 'ri = joc === undefined ? e.clemaD / 2 : rb + joc,', 'ri = joc === undefined ? e.clemaD / 2 : rb + joc / 2,', 'lant', 'golul inelului doar jumătate din joc')
o('Z02', LG, 'ri = joc === undefined ? e.clemaD / 2 : rb + joc,', 'ri = joc === undefined ? e.clemaD / 2 : e.clemaD / 2,', 'lant', 'clema din calibrare pe zalele de lanț (bolțul lipit)')
o('Z03', LG, 'yc = joc === undefined ? -S.pas : -S.pas + joc,', 'yc = joc === undefined ? -S.pas : -S.pas,', 'lant', 'inelul necentrat cu jocul (pasul sub tragere 12 + joc)')
o('Z04', LG, 'yc = joc === undefined ? -S.pas : -S.pas + joc,', 'yc = joc === undefined ? -S.pas : -S.pas + 2 * joc,', 'lant', 'inelul mutat cu dublul jocului')
o('Z05', LG, 'a0 = joc === undefined ? a0_ : a0_ + joc,', 'a0 = a0_,', 'lant', 'aripa nescurtată (obrazul zalei următoare pe ea)')
o('Z06', LG, 'a0 = joc === undefined ? a0_ : a0_ + joc,', 'a0 = joc === undefined ? a0_ : a0_ + joc / 2,', 'lant', 'aripa scurtată doar cu jumătate din joc')
o('Z07', LG, 'joc === undefined ? S.zid[0]! : yc + ri + 0.35,', 'S.zid[0]!,', 'lant', 'pereții canalului intră în golul lărgit')
o('Z08', LG, 'joc === undefined ? S.zid[0]! : yc + ri + 0.35,', 'joc === undefined ? S.zid[0]! : yc + ri - 0.3,', 'lant', 'pereții canalului intră 0,3 mm în gol')
# --- motorul: lanțul
o('L01', LG, 'p = SENILA.pas - j, veriga', 'p = SENILA.pas, veriga', 'lant', 'tipărit la pasul 12 (bolțul lipit de spatele inelului)')
o('L02', LG, 'p = SENILA.pas - j, veriga', 'p = SENILA.pas - 2 * j, veriga', 'lant', 'tipărit la pasul 12 − 2·joc')
o('L03', LG, '      const z = i < n - 1 ? veriga : ultima, dy = -i * p;', '      const z = veriga, dy = -i * p;', 'lant', 'ultima zală tot de lanț (nu se poate închide)')
o('L04', LG, '      const z = i < n - 1 ? veriga : ultima, dy = -i * p;', '      const z = i > 0 ? veriga : ultima, dy = -i * p;', 'lant', 'zala separată în față, nu la capăt')
o('L05', LG, '(c.fel === "bara" && i === 0)', '(c.fel === "bara" && i === n - 1)', 'lant', 'bolțul ultimei zale declarat liber')
o('L06', LG, '(c.fel === "clema" && i === n - 1)', '(c.fel === "clema" && i === 0)', 'lant', 'clema primei zale declarată liberă')
o('L07', LG, 'c.fel === "gauraStift" || (c.fel === "bara"', '(c.fel === "gauraStift" && i === 0) || (c.fel === "bara"', 'lant', 'găurile doar la prima zală')
o('L08', LG, 'x => tr`Un lanț de șenilă are între 2 și 40 de zale: l-am făcut cu ${x}.`, true);', 'x => tr`Un lanț de șenilă are între 2 și 40 de zale: l-am făcut cu ${x}.`);', 'lant', 'zalele nerotunjite la întreg')
o('L09', LG, '    const n = campMarginit(avert, zale, 2, 40, 10,', '    const n = campMarginit(avert, zale, 1, 40, 10,', 'lant', 'un lanț de o zală')
o('L10', LG, 'campMarginit(avert, joc, 0.2, 0.6, 0.4,', 'campMarginit(avert, joc, 0.2, 0.8, 0.4,', 'lant', 'jocul până la 0,8')
o('L11', LG, '    if (n > max) {', '    if (n > max + 1) {', 'lant', 'lanțul cu o zală prea lung, fără avertisment')
o('L12', LG, 'lung = String(Math.round(((n - 1) * p + LANT_CAP) * 10) / 10)', 'lung = String(Math.round((n * SENILA.pas + LANT_CAP) * 10) / 10)', 'lant', 'lungimea spusă greșit')
# --- motorul: patul și bucățile
o('P01', LG, 'const [W, H] = P.pat, l = Math.max(W, H) - 2 * P.pat_margine;', 'const [W, H] = P.pat, l = Math.min(W, H) - 2 * P.pat_margine;', 'lant', 'latura mai scurtă a patului')
o('P02', LG, 'const [W, H] = P.pat, l = Math.max(W, H) - 2 * P.pat_margine;', 'const [W, H] = P.pat, l = Math.max(W, H) - P.pat_margine;', 'lant', 'o singură margine scăzută')
o('P03', LG, 'Math.floor((l - LANT_CAP + 1e-6) / (SENILA.pas - joc)) + 1', 'Math.floor((l - LANT_CAP + 1e-6) / SENILA.pas) + 1', 'lant', 'pasul de 12 în loc de cel tipărit')
o('P04', LG, 'Math.floor((l - LANT_CAP + 1e-6) / (SENILA.pas - joc)) + 1', 'Math.floor((l + 1e-6) / (SENILA.pas - joc))', 'lant', 'fără capetele zalelor (17,2)')
o('P05', LG, 'Math.floor(n / k) + (i < n % k ? 1 : 0)', 'Math.ceil(n / k)', 'lant', 'bucățile toate rotunjite în sus (o zală în plus)')
o('P06', LG, 'k = Math.ceil(n / max);', 'k = Math.ceil(n / max) + (n > max ? 1 : 0);', 'lant', 'o bucată în plus')
# --- atelierul
# 3.Bs (23.12): mutată pe codul de azi (ebdd528b6: piesele au acum și „Placa de întindere”, după pinion)
o('A01', AT, '[["zala", "Zala"], ["lant", "Lanțul"], ["pinion", "Pinionul"], ["intindere", "Placa de întindere"]]', '[["zala", "Zala"], ["pinion", "Pinionul"], ["intindere", "Placa de întindere"]]', 'e2e', 'piesa „Lanțul” lipsește')
o('A02', AT, '      if (d.piesa === "lant") return tr`Lanț de șenilă, ${zaleText(+(d.zale ?? 10))}, jocul ${fmt(+(d.joc ?? 0.4))} mm${d.gauriStift === "nu" ? tr(", fără găuri") : ""}`;\n', '', 'e2e', 'lanțul numit „Zală de șenilă”')
o('A03', AT, 'if (p.piesa !== "lant") { delete p.zale; delete p.joc; }', '{ delete p.zale; delete p.joc; }', 'e2e', 'zalele și jocul scoase din lanț (lanțul implicit)')
o('A04', AT, 'p.joc = Math.round(v * 10) / 10; editor(); schimbat();', 'p.joc = Math.round(v * 10) / 10; editor();', 'e2e', 'jocul nu reface piesa')
o('A05', AT, 'p.zale = v; editor(); schimbat();', 'p.zale = v; editor();', 'e2e', 'zalele nu refac piesa')
o('A06', AT, '      for (const k of b.bucati) pune({ tip: "senila", piesa: "lant", gauriStift, zale: k, joc: b.joc }, n);', '      pune({ tip: "senila", piesa: "lant", gauriStift, zale: m.zale, joc: b.joc }, n);', 'e2e', 'lanțul întreg, nu pe bucăți')
o('A07', AT, '    if (p.zalele === "lant") {\n      // în lanț', '    if (p.zalele === "nimic") {\n      // în lanț', 'e2e', '„În lanț” pune tot zalele una câte una')
o('A08', AT, '    const b = p.zalele === "lant" ? Lego.senilaLant(m.zale, p.joc) : null;', '    const b = null as ReturnType<typeof Lego.senilaLant> | null;', 'e2e', 'textul montajului fără bucăți')
# 3.Bs (23.12): mutată pe codul de azi (ebdd528b6: starea șenilei are acum și strângerea și întinderea, după „zalele”)
o('A09', AT, 'zale: 10, joc: 0.4, pereche: 10, distanta: 8, zalele: "una", strangere: 0,', 'zale: 10, joc: 0.4, pereche: 10, distanta: 8, zalele: "lant", strangere: 0,', 'e2e', 'implicit „În lanț” (lista de azi s-ar schimba)')
o('A10', AT, '      $("#at-sn-zalele").onclick = ev => { const b = (ev.target as Element).closest<HTMLElement>("[data-v]"); if (!b) return; p.zalele = b.dataset.v!; editor(); };\n', '', 'e2e', 'butoanele „Zalele” nu fac nimic')

SETURI = {
    'lant': ['test/unit/trenulet.lant.test.ts', 'test/unit/trenulet.prinderi.test.ts', 'test/unit/trenulet.senila.test.ts'],
}
E2E = ['test/e2e/trenulet.senila.spec.ts', 'test/e2e/trenulet.file.spec.ts']
# pagina se face din surse în spec: build-ul aplicației nu o schimbă (docs/otravuri.md)
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
