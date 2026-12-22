# Lista de otrăvuri a feliei 10.5↑b (bara traseului; ADR 0183 §1, §3), 06.12.2026, alese de autor: clicul pe traseu (liniile,
# arcele, rapidele, schimbarea sculei, toleranța, prefixul instanței), ordinea la clic (conturul, traseul, interiorul), unirea
# pe freză (perechea: freza și clasa; locul de după ea; refuzurile; rangurile scrise), bara (clicul care nu pornește cadrul,
# locul ei peste bara de jos).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/app/traseuAlegere.ts'
D = 'src/ui/actiuniDocument.ts'
U = 'src/model/unireFreza.ts'
E = 'src/app/Editare.tsx'
P = 'src/canvas/Panza.tsx'

o('A01', A, "    if (m.tip !== 'rapida' && element !== null && Number.isFinite(px)", "    if (element !== null && Number.isFinite(px)", 'bara', 'rapidele aleg și ele')
o('A02', A, "        if (d <= toleranta && (cel === null || d < cel.d)) cel = { element, d };", "        if (d <= toleranta && cel === null) cel = { element, d };", 'bara', 'primul, nu cel mai apropiat')
o('A03', A, "  if (u <= Math.abs(b)) return Math.abs(Math.hypot(px - c.x, py - c.y) - r);", "  return Math.abs(Math.hypot(px - c.x, py - c.y) - r);", 'bara', 'arcul măsurat ca cerc întreg')
o('A04', A, "    if (m.tip === 'schimba-scula') {\n      px = Number.NaN;\n      py = Number.NaN;\n      continue;\n    }\n", "", 'bara', 'schimbarea sculei nu rupe drumul')
o('A05', A, "  for (const i of instante) if (element.startsWith(`${i}/`) && (ales === null || i.length > ales.length)) ales = i;", "  for (const i of instante) if (element.startsWith(i) && ales === null) ales = i;", 'bara', 'prefixul fără „/” și primul găsit')
o('A06', A, "  if (b < 0) u = -u;\n", "", 'bara', 'sensul orar al arcului ignorat')
o('D01', D, "      return m.instantaLa(doc, p.x, p.y, p.toleranta, k, true) ?? ctx.traseuLa(p.x, p.y, p.toleranta) ?? m.instantaLa(doc, p.x, p.y, p.toleranta, k);",
  "      return ctx.traseuLa(p.x, p.y, p.toleranta) ?? m.instantaLa(doc, p.x, p.y, p.toleranta, k);", 'bara', 'traseul câștigă conturul')
o('D02', D, "      return m.instantaLa(doc, p.x, p.y, p.toleranta, k, true) ?? ctx.traseuLa(p.x, p.y, p.toleranta) ?? m.instantaLa(doc, p.x, p.y, p.toleranta, k);",
  "      return m.instantaLa(doc, p.x, p.y, p.toleranta, k) ?? ctx.traseuLa(p.x, p.y, p.toleranta);", 'bara', 'interiorul câștigă traseul')
o('U01', U, "    return a !== undefined && b !== undefined && a.freza === b.freza && a.clasa === b.clasa;", "    return a !== undefined && b !== undefined && a.freza === b.freza;", 'bara', 'unirea trece în altă clasă')
o('U02', U, "    return a !== undefined && b !== undefined && a.freza === b.freza && a.clasa === b.clasa;", "    return a !== undefined && b !== undefined && a.clasa === b.clasa;", 'bara', 'unirea ignoră freza')
o('U03', U, "    noua.splice(dupa + 1, 0, k);", "    noua.splice(dupa, 0, k);", 'bara', 'înaintea perechii, nu după')
o('U04', U, "  if (schimbari(noua, despre) >= schimbari(chei, despre)) return { ok: false, motiv: 'unire-deja' };\n", "", 'bara', 'deja unită nu se spune')
o('U08', U, "  if (schimbari(noua, despre) >= schimbari(chei, despre))", "  if (noua.every((k, i) => k === chei[i]))", 'bara',
  'deja unită doar când ordinea e identică, nu după schimbările de sculă câștigate (recenzia pe 03163ec)')
o('U09', U, "despre.get(chei[i] as string)?.freza !== despre.get(chei[i - 1] as string)?.freza) n++", "true) n++", 'bara',
  'schimbările de sculă numărate pe toate vecinele, nu doar pe cele cu freze diferite')
o('U05', U, "      return r === undefined || o.rang === r ? o : { ...o, rang: r };", "      return o;", 'bara', 'rangurile nu se scriu')
o('U06', U, "    for (let i = noua.length - 1; i >= 0; i--) {", "    for (let i = 0; i < noua.length; i++) {", 'bara', 'după prima pereche, nu după ultima')
o('U07', U, "      if (despre.get(noua[i] as string)?.piesa === piesa) {", "      if (false) {", 'bara',
  'o operație fără pereche trece înaintea operațiilor deja puse ale piesei (exteriorul înaintea găurii; recenzia 47672564311)')
o('E01', E, "        ? instantaLa(s.doc, mx, my, tol, s.indexFoaie, true) ?? s.traseuLa(mx, my, tol) ?? instantaLa(s.doc, mx, my, tol, s.indexFoaie)",
  "        ? instantaLa(s.doc, mx, my, tol, s.indexFoaie)", 'e2e', 'clicul pe traseu pornește cadrul')
# P01 (felia 28.2↑-43, recenzia 51150160226): ținta ei (`peste = inaltimeTraseu` din `Panza.tsx`) a plecat cu regula din
# `locBara.ts` (28.2↑-42); înălțimea barei traseului în locul barei selecției o apără L06 din `28.2-42.py`.

SETURI = {
    'bara': ['test/unit/trasee.bara.test.ts'],
}
E2E = ['test/e2e/trasee.bara.spec.ts']
