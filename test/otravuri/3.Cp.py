# Lista de otrăvuri a feliei 3.Cp (întinzătorul șenilei, placa de întindere; ADR 0287), 29.11.2026, alese de autor: motorul
# (cât mută axul: s din montaj și strângerea, gaura axului pe placă, pinioanele care s-ar atinge, marginile; placa: grosimea,
# lățimea, lamajul doar la găurile de știft, gaura axului, prinderile) și atelierul (piesa „Placa de întindere”, numele, piesa
# curentă, strângerea și montajul care o refac, textul montajului, „Întinderea” la „Fă șenila”).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'

# --- motorul: cât mută axul
o('S01', LG, 'const s = m.aproape ? 0 : m.intins - 8 * k + str;', 'const s = m.aproape ? 0 : m.intins - 8 * k;', 'placa', 'strângerea ignorată')
o('S02', LG, 'const s = m.aproape ? 0 : m.intins - 8 * k + str;', 'const s = m.aproape ? 0 : 8 * k - m.intins + str;', 'placa', 'axul mutat spre primul pinion')
o('S03', LG, 'const s = m.aproape ? 0 : m.intins - 8 * k + str;', 'const s = m.aproape ? str : m.intins - 8 * k + str;', 'placa', 'pinioanele care s-ar atinge: axul mutat tot cu strângerea')
o('S04', LG, 'ax: 2 * P.pas + s,', 'ax: P.pas + s,', 'placa', 'gaura axului la 8 + s de prima gaură')
o('S05', LG, 'campMarginit(avert, strangere, -1, 1, 0,', 'campMarginit(avert, strangere, -2, 2, 0,', 'placa', 'strângerea până la ±2')
o('S06', LG, 'x => tr`Între axe sunt între 2 și 60 de știfturi: am pus ${x}.`, true);', 'x => tr`Între axe sunt între 2 și 60 de știfturi: am pus ${x}.`);', 'placa', 'știfturile nerotunjite la întreg')
o('S07', LG, 'campMarginit(avert, distanta, 2, 60, 8,', 'campMarginit(avert, distanta, 2, 80, 8,', 'placa', 'distanța până la 80 de știfturi')
o('S08', LG, 'if (m.aproape) avert.push(tr`Pinioanele de ${m.z1} și ${m.z2} s-ar atinge cu axele la', 'if (false) avert.push(tr`Pinioanele de ${m.z1} și ${m.z2} s-ar atinge cu axele la', 'placa', 'pinioanele care s-ar atinge, fără avertisment')
o('S09', LG, 'am făcut-o de ${x.replace("-", "−")} mm.', 'am făcut-o de ${x} mm.', 'placa', 'minusul strângerii scris cu cratimă')
# --- motorul: placa
o('P01', LG, '(lamaj && i < 2 ? e.lamajD : e.gauraD)', '(lamaj ? e.lamajD : e.gauraD)', 'placa', 'lamaj și la gaura axului')
o('P02', LG, '(lamaj && i < 2 ? e.lamajD : e.gauraD)', '(lamaj && i < 1 ? e.lamajD : e.gauraD)', 'placa', 'lamaj doar la prima gaură')
o('P03', LG, 'prinGaura("gauraStift", [x, 0, g], [x, 0, 0], PE_X, i < 2 ? h : 0)', 'prinGaura("gauraStift", [x, 0, g], [x, 0, 0], PE_X, h)', 'placa', 'gaura axului declarată cu lamaj')
o('P04', LG, 'prinGaura("gauraStift", [x, 0, g], [x, 0, 0], PE_X, i < 2 ? h : 0)', 'prinGaura("gauraStift", [x, 0, g], [x, 0, 0], PE_X, i < 1 ? h : 0)', 'placa', 'a doua gaură de știft declarată fără lamaj')
o('P05', LG, 'r = P.grinda_lat / 2, g = P.grinda_groasa, h = P.lamaj_h;\n    const xs', 'r = P.grinda_lat / 2, g = P.grinda_subtire, h = P.lamaj_h;\n    const xs', 'placa', 'placa subțire')
o('P06', LG, 'r = P.grinda_lat / 2, g = P.grinda_groasa, h = P.lamaj_h;\n    const xs', 'r = 4, g = P.grinda_groasa, h = P.lamaj_h;\n    const xs', 'placa', 'placa lată de 8')
o('P07', LG, 'const xs = [0, P.pas, c.ax]', 'const xs = [0, P.pas, 2 * P.pas]', 'placa', 'gaura axului pe grilă')
o('P08', LG, '    if (piesa === "intindere") return placaIntindere({ dinti, pereche, distanta, strangere });\n', '', 'placa', 'placa de întindere e o zală')
# --- atelierul
o('A01', AT, '["pinion", "Pinionul"], ["intindere", "Placa de întindere"]]', '["pinion", "Pinionul"]]', 'e2e', 'piesa „Placa de întindere” lipsește')
o('A02', AT, '        return tr`Placă de întindere pentru șenilă, ${d.dinti ?? 10} + ${d.pereche ?? 10} la ${stifturiText(k)}${sf}`;\n', '        return tr`Zală de șenilă`;\n', 'e2e', 'placa numită „Zală de șenilă”')
o('A03', AT, 'const k = +(d.distanta ?? 8), str = +(d.strangere ?? 0), sf = str > 0 ?', 'const k = +(d.distanta ?? 8), str = +(d.strangere ?? 0), sf = str > 1 ?', 'e2e', 'numele fără strângerea pozitivă')
o('A04', AT, '      if (p.piesa === "intindere") { delete p.gauriStift; delete p.gaura; delete p.zale; delete p.joc; }\n      else {', '      if (p.piesa === "nimic") { delete p.gauriStift; delete p.gaura; delete p.zale; delete p.joc; }\n      else {', 'e2e', 'placa fără perechea, distanța și strângerea (placa implicită)')
o('A05', AT, 'const montajul = () => { editor(); if (p.piesa === "intindere") schimbat(); };', 'const montajul = () => { editor(); };', 'e2e', 'distanța și celălalt pinion nu refac placa')
o('A06', AT, 'p.strangere = Math.round(v * 10) / 10 + 0; editor(); schimbat();', 'p.strangere = Math.round(v * 10) / 10 + 0; editor();', 'e2e', 'strângerea nu reface placa')
o('A07', AT, 'if (p.piesa !== "intindere" && p.intinderea !== "cu") return "";', 'if (p.piesa !== "intindere") return "";', 'e2e', 'montajul tace despre plăci la „Cu plăcile”')
o('A08', AT, 'if (c.strangere === 0 && Math.abs(c.s) < 0.005) return', 'if (c.strangere === 0 && Math.abs(c.s) < -1) return', 'e2e', 'fără textul „șenila stă întinsă chiar pe grilă”')
o('A09', AT, 'găurile grinzii de la ${c.k - 2} și ${stifturiText(c.k - 1)} de axul', 'găurile grinzii de la ${c.k - 1} și ${stifturiText(c.k)} de axul', 'e2e', 'găurile grinzii spuse cu un știft mai departe')
o('A10', AT, '      if (p.intinderea !== "cu") return "";\n', '      if (p.intinderea !== "nimic") return "";\n', 'e2e', '„Cu plăcile” nu pune plăcile')
o('A11', AT, 'pune({ tip: "senila", piesa: "intindere", dinti: m.z1, pereche: m.z2, distanta: c.k, strangere: c.strangere }, 2 * n);', 'pune({ tip: "senila", piesa: "intindere", dinti: m.z1, pereche: m.z2, distanta: c.k, strangere: c.strangere }, n);', 'e2e', 'o singură placă pe șenilă')
o('A12', AT, 'zalele: "una", strangere: 0, intinderea: "fara" },', 'zalele: "una", strangere: 0, intinderea: "cu" },', 'e2e', 'implicit „Cu plăcile” (lista de azi s-ar schimba)')
o('A13', AT, '      $("#at-sn-intinderea").onclick = ev => { const b = (ev.target as Element).closest<HTMLElement>("[data-v]"); if (!b) return; p.intinderea = b.dataset.v!; editor(); };\n', '', 'e2e', 'butoanele „Întinderea” nu fac nimic')

SETURI = {
    'placa': ['test/unit/trenulet.intindere.test.ts', 'test/unit/trenulet.prinderi.test.ts', 'test/unit/trenulet.senila.test.ts'],
}
E2E = ['test/e2e/trenulet.senila.spec.ts', 'test/e2e/trenulet.file.spec.ts']
# pagina se face din surse în spec: build-ul aplicației nu o schimbă (docs/otravuri.md)
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
