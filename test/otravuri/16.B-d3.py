# Lista de otrăvuri a feliei 16.B↑d-3 (rolul „teșire” în Tăierea; ADR 0306 §3), aleasă de autor: rolul oferit (contururile
# închise, plafonul), grupa, freza păstrată, secțiunea implicită (V-ul frezei, 90°), pasul lateral (10 %, cel păstrat),
# adâncimea (conul, profilul), fundul plat (din V-carve, fără rest, nu din profil), câmpul `tesire` scos la alt rol, peretele
# schimbat din panou (felul, raza, unghiul, pasul lateral) și, în e2e, panoul și programul pe oracol.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


RL = 'src/model/rol.ts'
TD = 'src/model/tesireDoc.ts'
CT = 'src/app/CampuriTesire.tsx'

# ── Rolul ────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('R01', RL, "    tesire: inchise && forme.length <= PLAFON.noduriOperatie,", "    tesire: forme.length <= PLAFON.noduriOperatie,", 'r',
  'teșirea oferită și pe o cale deschisă')
o('R02', RL, "    tesire: inchise && forme.length <= PLAFON.noduriOperatie,", "    tesire: false,", 'r', 'teșirea nu se oferă')
# 3.Bs (23.12): mutată pe codul de azi (fe04e4ddd: „perna” și, apoi, „textura” intră în ROLURI după teșire)
o('R03', RL, "'vcarve', 'tesire', 'perna', 'textura', 'incrustatie', 'incrustatie-drept',",
  "'vcarve', 'perna', 'textura', 'incrustatie', 'incrustatie-drept', 'tesire',", 'r',
  'teșirea în altă ordine în listă')
# 3.Bs (23.12): mutată pe codul de azi (0642e6bd1: `case 'textura'` intră în același grup cu teșirea)
o('R04', RL, "    case 'vcarve':\n    case 'tesire':\n    case 'textura':\n      return bucati(rol, rol, 'interior', toate);",
  "    case 'vcarve':\n    case 'textura':\n      return bucati(rol, rol, 'interior', toate);\n    case 'tesire':\n      return bucati(rol, 'vcarve', 'interior', toate);", 'r',
  'rolul teșirii face un V-carve')
# 3.Bs (23.12): mutată pe codul de azi (fe04e4ddd: perna păstrează și ea freza, în aceeași condiție)
o('R05', RL, "  if (rol === 'tesire' || rol === 'perna') return s;\n", "  if (rol === 'perna') return s;\n", 'r', 'bila sau V-ul schimbate în plată la teșire')
o('R06', RL, "      : { sectiune: scula.forma?.tip === 'v' ? { fel: 'v' as const, unghi: scula.forma.unghi } : { fel: 'v' as const, unghi: 90 } },",
  "      : { sectiune: { fel: 'v' as const, unghi: 90 } },", 'r', 'cu o freză în V, peretele tot la 90°, nu cu unghiul frezei')
o('R07', RL, "      : { sectiune: scula.forma?.tip === 'v' ? { fel: 'v' as const, unghi: scula.forma.unghi } : { fel: 'v' as const, unghi: 90 } },",
  "      : { sectiune: scula.forma?.tip === 'v' ? { fel: 'v' as const, unghi: scula.forma.unghi } : { fel: 'v' as const, unghi: 60 } },", 'r',
  'peretele implicit al unei freze care nu e în V la 60°')
o('R08', RL, "    tesire: tipVechi === 'tesire' && tesVechi ? structuredClone(tesVechi)", "    tesire: false && tesVechi ? structuredClone(tesVechi)", 'r',
  'o teșire refăcută își pierde secțiunea')
o('R09', RL, "    pasLateral: tipVechi === 'tesire' && pasVechi !== undefined && pasVechi <= scula.diametru / 2 ? pasVechi : pasLateralFinisare(scula.diametru),",
  "    pasLateral: pasLateralFinisare(scula.diametru),", 'r', 'o teșire refăcută își pierde pasul lateral')
o('R10', RL, "    pasLateral: tipVechi === 'tesire' && pasVechi !== undefined && pasVechi <= scula.diametru / 2 ? pasVechi : pasLateralFinisare(scula.diametru),",
  "    pasLateral: tipVechi === 'tesire' && pasVechi !== undefined && pasVechi <= scula.diametru / 2 ? pasVechi : pasLateralImplicit(scula.diametru),", 'r',
  'pasul lateral implicit 40 % în loc de 10 %')
# 3.Bs (23.12): mutată pe codul de azi (fe04e4ddd: teșirea și perna, în `teș`)
o('R11', RL, "  const v = rol === 'vcarve' || rol === 'incrustatie' || teș;", "  const v = rol === 'vcarve' || rol === 'incrustatie' || rol === 'perna';", 'r',
  'adâncimea teșirii peste conul frezei în V')
# 3.Bs (23.12): mutată pe codul de azi (fe04e4ddd: teșirea și perna, în `teș`)
o('R12', RL, "    : teș && scula.forma?.tip === 'profil' ? inaltimeProfil(scula.forma.puncte) : Infinity;", "    : Infinity;", 'r',
  'adâncimea teșirii peste înălțimea profilului')
# 3.Bs (23.12): mutată pe codul de azi (fe04e4ddd: teșirea și perna, în `teș`)
o('R13', RL, "  const fundTesire = teș && fundVechi && (tipVechi === 'vcarve' || tipVechi === 'tesire') ? (() => {",
  "  const fundTesire = teș && fundVechi ? (() => {", 'r', 'fundul plat al unui profil trece pe teșire')
o('R14', RL, "    const { rest: _rest2, ...f } = fundVechi;\n    void _rest2;\n    return f;", "    return fundVechi;", 'r',
  'frezele de rest ale fundului plat trec pe teșire (lucrarea le refuză)')
# 3.Bs (23.12): mutată pe codul de azi (fe04e4ddd: teșirea și perna, în `teș`)
o('R15', RL, "  const fundPlat = teș ? fundTesire : rol !== 'incrustatie'", "  const fundPlat = teș ? undefined : rol !== 'incrustatie'", 'r',
  'fundul plat al unui V-carve pierdut la teșire')
# 3.Bs (23.12): mutată pe codul de azi (c788fa3f4, 0642e6bd1: `perna` și `textura` scoase și ele din destructurare)
o('R16', RL, "degrosare: _deg, tesire: tesVechi, perna: pernaVeche, textura: texVechi, ...necunoscute", "degrosare: _deg, perna: pernaVeche, textura: texVechi, ...necunoscute", 'r',
  'secțiunea teșirii rămâne pe un profil sau pe un V-carve (lucrarea le refuză)')
o('R17', RL, "...(fin ? structuredClone(fin) : {}), ...(tes ? structuredClone(tes) : {}),", "...(fin ? structuredClone(fin) : {}),", 'r',
  'teșirea fără secțiune și fără pas lateral')
# ── Peretele din panou ───────────────────────────────────────────────────────────────────────────────────────────────
o('T01', TD, "  return s.fel === 'rotund' ? s.spre : s.fel;", "  return s.fel === 'rotund' ? 'convex' : s.fel;", 'r', 'scobit citit ca rotunjit')
o('T02', TD, "  if (felPerete(s) === fel) return s;", "", 'r', 'același fel resetează valorile')
o('T03', TD, "  return { fel: 'rotund', raza: s.fel === 'rotund' ? s.raza : adancime, spre: fel };", "  return { fel: 'rotund', raza: adancime, spre: fel };", 'r',
  'raza pierdută între rotunjit și scobit')
o('T04', TD, "  return { fel: 'rotund', raza: s.fel === 'rotund' ? s.raza : adancime, spre: fel };", "  return { fel: 'rotund', raza: s.fel === 'rotund' ? s.raza : 1, spre: fel };", 'r',
  'raza unui sfert nou nu e adâncimea')
o('T05', TD, "  if (o.tip !== 'tesire' || !o.tesire) return o;", "  if (!o.tesire) return o;", 'r', 'secțiunea schimbată și pe o operație care nu e teșire')
o('T06', TD, "  if (fel === 'v') return { fel: 'v', unghi: UNGHI_PERETE_IMPLICIT };", "  if (fel === 'v') return { fel: 'v', unghi: 60 };", 'r', 'peretele în V nou la 60°')
o('E01', CT, "    scrie((o) => cuSectiune(o, (s, x) => sectiuneCuFel(s, v, x.adancime)));", "    scrie((o) => o);", 'e2e', 'lista Peretele nu schimbă nimic')
# E02 (garda razei din panou scoasă) e practic echivalentă: fără ea, acțiunea `document.aplica-operatii` refuză singură raza 0,
# cu același motiv (`motiv.operatie-invalida`), iar documentul rămâne neschimbat. Scoasă, ca S08 din 16.B-d.py.
o('E03', CT, "          {optiune('concav')}\n          {fel === 'puncte' && optiune('puncte')}", "          {optiune('concav')}\n          {optiune('puncte')}", 'e2e',
  'linia frântă oferită în listă')
o('E04', CT, "  if (ops.length === 0 || !ops.every((o) => o.tip === 'tesire' && o.tesire)) return null;", "  if (ops.length === 0) return null;", 'e2e',
  'câmpurile teșirii apar și pe alte operații')

SETURI = {
    'r': ['test/unit/rol.tesire.test.ts', 'test/unit/rol.test.ts', 'test/unit/tesireDoc.test.ts', 'test/unit/rolPersonal.test.ts'],
}
E2E = ['test/e2e/tesire.spec.ts']
