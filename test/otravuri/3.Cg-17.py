# Lista de otrăvuri a feliei 3.Cg-17 (din recenzia lui 3.Cg-16, ADR 0415: cu cine cade o piesă care, judecată singură, s-a
# sprijinit de o vecină, iar cu sarcinile stă fără ea), 21.12.2026, alese de autor: în motor, vecinele ținute minte din
# ambele judecăți (pe piese, pe masă, cea singură pierdută, doar a doua, doar prima); în proba pe proprietate, nevoia
# (proprietatea 5), prin motor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
TC = '      tine(g, [singur, ies]);\n'
TM = '      tine(g, [singur, ies], peJ);\n'
BUCLA = '      for (const ies of judecati) for (const j of ies.vec?.keys() ?? []) a.add(j);\n'

# martorul: nu schimbă nimic din ce face motorul, deci trebuie să scape
o('U00', LG, TC, '      tine(g, [ies, singur]);\n', 'trasa', 'martorul (aceleași judecăți, în altă ordine)')
# --- vecinele ținute minte
o('U01', LG, TC, '      tine(g, [ies]);\n', 'trasa', 'pe piese: doar judecata cu sarcinile (cum era la 3.Cg-16)')
o('U02', LG, TM, '      tine(g, [ies], peJ);\n', 'trasa', 'pe masă: doar judecata cu sarcinile (cum era la 3.Cg-16)')
o('U03', LG, BUCLA, '      for (const ies of judecati.slice(1)) for (const j of ies.vec?.keys() ?? []) a.add(j);\n', 'trasa',
  'judecata singură nu se ține minte nicăieri')
o('U04', LG, BUCLA, '      for (const ies of judecati.slice(0, 1)) for (const j of ies.vec?.keys() ?? []) a.add(j);\n', 'trasa',
  'doar judecata singură: fără sarcini, ies și singur sunt același obiect, deci scapă (practic echivalentă, ADR 0415)')
o('U05', LG, '      const singur = ies;\n      if (lui.length) jurnal?.({ g, sus: [...lui], lat: [] });\n      if (lui.length && !sta(centruGrup(membri, lui)!, lui, ies = {})) { for (const i of membri) { out[i]!.cade = true;',
  '      const singur: Sprijin = {};\n      if (lui.length) jurnal?.({ g, sus: [...lui], lat: [] });\n      if (lui.length && !sta(centruGrup(membri, lui)!, lui, ies = {})) { for (const i of membri) { out[i]!.cade = true;',
  'trasa', 'pe piese: judecata singură se pierde înainte de a doua')
o('U06', LG, '      const singur = ies;\n      if (lui.length) jurnal?.({ g, sus: [...lui], lat: [] });\n      if (lui.length && !sta(centruGrup(membri, lui)!, lui, ies = {})) { for (const i of membri) { out[i]!.rastoarna = true;',
  '      const singur: Sprijin = {};\n      if (lui.length) jurnal?.({ g, sus: [...lui], lat: [] });\n      if (lui.length && !sta(centruGrup(membri, lui)!, lui, ies = {})) { for (const i of membri) { out[i]!.rastoarna = true;',
  'trasa', 'pe masă: judecata singură se pierde înainte de a doua')
# --- nevoia (proprietatea 5): o piesă care stă, marcată „trasă”, e prinsă și doar cu ce stă sub ea
# din 3.Cg-18 (rundele o dată pe rundă): ancora e alegerea celor care cad într-o rundă
o('U07', LG, '        const runda = plutesc.length ? plutesc : ramase.filter((i, k) => statea(i) && (R[k]!.cade || R[k]!.rastoarna));\n',
  '        const runda = plutesc.length ? plutesc : ramase.filter((i, k) => statea(i) && (R[k]!.cade || R[k]!.rastoarna || (!!out[i]!.staPe.length && R[k]!.staPe.length < out[i]!.staPe.length)));\n',
  'trasa', 'trasă și o piesă care doar a pierdut un sprijin, deși stă pe cele rămase')

SETURI = {
    'trasa': ['test/unit/trenulet.verificare.trasa.test.ts', 'test/unit/trenulet.verificare.trasa.proprietate.test.ts'],
}
for x in O:
    assert x['vechi'] != x['nou'], x['id']
