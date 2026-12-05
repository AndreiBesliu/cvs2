# Lista de otrăvuri a feliei 17.A↑c (rolul „textură” în Tăierea; ADR 0307), aleasă de autor: rolul oferit (contururile închise,
# ordinea), grupa, freza (păstrată; profilul devine bilă), valorile implicite (lungimile, suprapunerea, adâncimea minimă, distanța
# dintre rânduri, adâncimea cel mult 1 mm și cel mult pasul, sămânța din id), textura refăcută, câmpul scos la alt rol, rolul
# personalizat, „Altă variantă” și, în e2e, câmpurile din panou, refuzul și programul pe oracol. Plus un martor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


RL = 'src/model/rol.ts'
RP = 'src/model/rolPersonal.ts'
TD = 'src/model/texturaDoc.ts'
CT = 'src/app/CampuriTextura.tsx'

o('X00', TD, "export const ADANCIME_TEXTURA = 1;", "export const ADANCIME_TEXTURA = 1;\nconst NEFOLOSIT_TX = 1;", 'r',
  'martorul (trebuie să scape)')
# ── Rolul ────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('R01', RL, "    textura: inchise && forme.length <= PLAFON.noduriOperatie,", "    textura: forme.length <= PLAFON.noduriOperatie,", 'r',
  'textura oferită și pe o cale deschisă')
o('R02', RL, "'tesire', 'perna', 'textura', 'incrustatie', 'incrustatie-drept',\n", "'tesire', 'textura', 'perna', 'incrustatie', 'incrustatie-drept',\n", 'r',
  'textura înaintea pernei în listă')
o('R03', RL, "    case 'tesire':\n    case 'textura':\n      return bucati(rol, rol, 'interior', toate);", "    case 'tesire':\n      return bucati(rol, rol, 'interior', toate);\n    case 'textura':\n      return bucati(rol, 'tesire', 'interior', toate);", 'r',
  'grupa texturii e o teșire')
o('R04', RL, "    if (s.forma?.tip !== 'profil') return s;", "    if (s.forma?.tip !== 'bila') return s;", 'r',
  'freza: doar bila rămâne, restul devin bile')
o('R05', RL, "    return { ...baza, numar: numarFreza(doc, s.diametru, forma), nume: 'freza bila', forma };\n  }\n  // Finisarea", "    return s;\n  }\n  // Finisarea", 'r',
  'profilul desenat rămâne pe textură (refuzat de lucrare)')
o('R06', RL, "  const adancimeTx = eraTextura ? adancime : Math.min(ADANCIME_TEXTURA, pas);", "  const adancimeTx = eraTextura ? adancime : ADANCIME_TEXTURA;", 'r',
  'adâncimea implicită peste pas')
o('R07', RL, "  const adancimeTx = eraTextura ? adancime : Math.min(ADANCIME_TEXTURA, pas);", "  const adancimeTx = Math.min(ADANCIME_TEXTURA, pas);", 'r',
  'textura refăcută își pierde adâncimea')
o('R08', RL, "    textura: eraTextura ? structuredClone(texVechi) : texturaImplicita(", "    textura: false ? structuredClone(texVechi) : texturaImplicita(", 'r',
  'textura refăcută își pierde valorile')
o('R09', RL, "    pasLateral: eraTextura && pasVechi !== undefined ? pasVechi : pasLateralTextura(scula.diametru),", "    pasLateral: pasLateralTextura(scula.diametru),", 'r',
  'textura refăcută își pierde distanța dintre rânduri')
o('R10', RL, "texturaImplicita(scula.diametru, adancimeTx, samantaDin(p.id))", "texturaImplicita(scula.diametru, adancimeTx, 1)", 'r',
  'sămânța fixă, nu din id-ul piesei')
o('R11', RL, "tesire: tesVechi, perna: pernaVeche, textura: texVechi, ...necunoscute", "tesire: tesVechi, perna: pernaVeche, ...necunoscute", 'r',
  'textura trece la alt rol (necunoscută păstrată)')
o('R12', RL, "    adancime: tx ? adancimeTx : adancimeRol, pas,", "    adancime: adancimeRol, pas,", 'r',
  'textura ia adâncimea profilului de dinainte')
o('P01', RP, "    case 'tesire':\n    case 'textura':\n      return { tip: baza, latura: 'interior' };", "    case 'tesire':\n      return { tip: baza, latura: 'interior' };\n    case 'textura':\n      return { tip: 'tesire', latura: 'interior' };", 'r',
  'rolul personalizat al texturii, cu operația-model teșire')
# ── Valorile implicite și „Altă variantă” ───────────────────────────────────────────────────────────────────────────────
o('T01', TD, "unghi: 0, lungimeMin: 2 * diametru, lungimeMax: 4 * diametru,", "unghi: 0, lungimeMin: 2 * diametru, lungimeMax: 3 * diametru,", 'r',
  'lungimea maximă 3·D')
o('T02', TD, "suprapunere: jos(diametru / 2), adancimeMin: jos(adancime / 2),", "suprapunere: diametru / 2, adancimeMin: jos(adancime / 2),", 'r',
  'suprapunerea nerotunjită în jos')
o('T03', TD, "suprapunere: jos(diametru / 2), adancimeMin: jos(adancime / 2),", "suprapunere: jos(diametru / 2), adancimeMin: adancime,", 'r',
  'adâncimea minimă cât adâncimea (textura doar regulată în adâncime)')
o('T04', TD, "  return jos((diametru * 2) / 3);", "  return jos(diametru / 2);", 'r',
  'rândurile la D / 2')
o('T05', TD, "  return (Math.imul(s >>> 0, 1664525) + 1013904223) >>> 0;", "  return (s + 1) >>> 0;", 'r',
  'altă formulă a sămânței următoare')
o('T06', TD, "    h = Math.imul(h, 0x01000193);", "    h = Math.imul(h, 0x01000192);", 'r',
  'alt hash al id-ului')
o('T07', TD, "  if (o.tip !== 'textura' || !o.textura) return o;", "  if (!o.textura) return o;", 'r',
  'cuTextura schimbă și un profil care poartă câmpul')
o('T08', TD, "forma: 'arc', margine: 'inauntru',", "forma: 'arc', margine: 'centru',", 'r',
  'marginea implicită „Centrul pe desen”')
# ── Panoul (e2e) ─────────────────────────────────────────────────────────────────────────────────────────────────────
o('E01', CT, "onClick={() => { scrie((o) => cuTextura(o, (x) => ({ ...x, samanta: samantaUrmatoare(x.samanta) }))); }}", "onClick={() => { scrie((o) => o); }}", 'e2e',
  '„Altă variantă” nu schimbă nimic')
o('E02', CT, "'tx-lungime-min', comun((o) => tx(o).lungimeMin), 'mm', pozitiv((x) => ({ lungimeMin: x })))}", "'tx-lungime-min', comun((o) => tx(o).lungimeMin), 'mm', (x) => scrieTextura({ lungimeMin: x }))}", 'e2e',
  'lungimea 0 primită din panou')
o('E03', CT, "{camp(t('prop.tx.lungime-max'), 'tx-lungime-max', comun((o) => tx(o).lungimeMax), 'mm', pozitiv((x) => ({ lungimeMax: x })))}", "{camp(t('prop.tx.lungime-max'), 'tx-lungime-max', comun((o) => tx(o).lungimeMax), 'mm', pozitiv((x) => ({ lungimeMin: x })))}", 'e2e',
  'lungimea maximă scrisă ca minimă')
o('E04', CT, "(x) => (x >= 0 ? scrieTextura({ suprapunere: x }) : GRESIT))}", "(x) => (x > 0 ? scrieTextura({ suprapunere: x }) : GRESIT))}", 'e2e',
  'suprapunerea 0 refuzată din panou')
o('E05', CT, "(v) => { if (v === 'arc' || v === 'v') scrieTextura({ forma: v }); })}", "(v) => { if (v === 'arc') scrieTextura({ forma: v }); })}", 'e2e',
  'forma V nu se scrie')
o('E06', CT, "{camp(t('prop.tx.pas-lateral'), 'tx-pas-lateral', comun((o) => o.pasLateral ?? Number.NaN), 'mm',", "{camp(t('prop.tx.pas-lateral'), 'tx-pas-lateral', comun((o) => o.adancime), 'mm',", 'e2e',
  'distanța dintre rânduri arată adâncimea')
o('E07', CT, "{camp(t('prop.tx.adancime-min'), 'tx-adancime-min', comun((o) => tx(o).adancimeMin), 'mm', pozitiv((x) => ({ adancimeMin: x })))}", "{camp(t('prop.tx.adancime-min'), 'tx-adancime-min', comun((o) => tx(o).adancimeMin), 'mm', pozitiv((x) => ({ adancimeMin: x / 2 })))}", 'e2e',
  'adâncimea minimă scrisă la jumătate')

SETURI = {
    'r': ['test/unit/rol.textura.test.ts', 'test/unit/rol.test.ts', 'test/unit/rolPersonal.test.ts'],
}
E2E = ['test/e2e/textura.spec.ts']
