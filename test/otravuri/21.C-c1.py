# Lista de otrăvuri a feliei 21.C↑c-1 (ADR 0394 §3): comenzile feliilor (`comenziFelii`, `src/cam/feliiPiese.ts`): planul pe mm
# adevărați, fereastra în unitățile elementului, foile și piesele noi, operațiile copiate (planul zero, adâncimea, marginea),
# conturul cu urechi și golurile pe dinăuntru, freza lui, instanța care pleacă. Judecate de `felii.piese.test.ts` (pe hârtie,
# ușa documentului și stiva pe oracolul 3D, față de semisfera tăiată dintr-o bucată). Plus un martor. Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/cam/feliiPiese.ts'

o('C00', F, "export const PIELE_IMPLICITA = 0.5;", "export const PIELE_IMPLICITA = 0.5;\nconst NEFOLOSIT_C = 1;", 'u', 'martorul (trebuie să scape)')
o('C01', F, "  const m = gasit.m, s = gasit.el.forma.tip === 'model' ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 1;",
  "  const m = gasit.m, s = 1;", 'u', 'modelul scalat feliat pe unitățile lui, nu pe mm')
o('C02', F, "  const m = gasit.m, s = gasit.el.forma.tip === 'model' ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 1;",
  "  const m = gasit.m, s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));", 'u', 'Z-ul reliefului scalat cu piesa')
o('C03', F, "  const felii: FeliaPiesei[] = plan.felii.map((f, k) => ({ jos: f.jos / s, sus: k === K - 1 ? varf : f.sus / s, grosime: f.sus - f.jos }));",
  "  const felii: FeliaPiesei[] = plan.felii.map((f) => ({ jos: f.jos, sus: f.sus, grosime: f.sus - f.jos }));", 'u',
  'fereastra în mm, nu în unitățile modelului (înaintea scării)')
o('C04', F, "  if (gasit.el.forma['felie'] !== undefined) return { ok: false, motiv: 'are-felie' };\n", "", 'u',
  'o felie feliată din nou (fereastra veche pierdută)')
o('C05', F, "  if (!(piele >= 0) || !Number.isFinite(piele)) return { ok: false, motiv: 'piele' };\n", "", 'u',
  'o piele negativă primită (freza sub fundul plăcii)')
o('C06', F, "  if (felii.some((f) => !(f.grosime > piele))) return { ok: false, motiv: 'subtire' };\n", "", 'u',
  'o felie cât pielea (adâncimea 0) primită')
o('C07', F, "adancime: t - piele, [camp]:", "adancime: t, [camp]:", 'u', 'degroșarea și finisarea până la fundul plăcii, fără piele')
o('C08', F, "planZero: t, margine: 'trece' }", "planZero: t - piele, margine: 'trece' }", 'u', 'planul zero la piele, nu la fundul feliei')
o('C09', F, "planZero: t, margine: 'trece' }", "planZero: t }", 'u',
  'marginea modelului lăsată „peretele rămâne”: fața plăcii ține freza sus lângă dreptunghiul modelului')
# 3.Bs (23.12): C10 și C11 mutate pe codul de azi (ac21cb8b1, 21.C↑e: urechile la locuri alese, cu `URECHI_FELIE`, lățimea W
# și `mod: 'alese'`; a769a3529, 21.C↑l: urechi și pe goluri, deci condiția e exterior sau interior)
o('C10', F, "urechi: g.latura === 'exterior' || g.latura === 'interior'", "urechi: false", 'u',
  'conturul fără urechi (felia cade la desprindere)')
o('C11', F, "grosime: Math.min(2, t / 2), mod: 'alese',", "grosime: 2, mod: 'alese',", 'u', 'urechi de 2 mm pe o felie mai subțire de 4 mm')
o('C12', F, "        latura: g.latura, sens: 'urcare', adancime: t,", "        latura: 'exterior', sens: 'urcare', adancime: t,", 'u',
  'golul urmei tăiat pe dinafară (mănâncă lemnul feliei)')
o('C13', F, "        latura: g.latura, sens: 'urcare', adancime: t,", "        latura: g.latura, sens: 'urcare', adancime: t - piele,", 'u',
  'conturul nu trece prin foaie')
o('C14', F, "    comenzi.push({ tip: 'adauga-foaie', foaie: f, pozitie: kFoaie + 1 + k,", "    comenzi.push({ tip: 'adauga-foaie', foaie: f, pozitie: kFoaie + 1,", 'u',
  'foile feliilor în ordine inversă')
o('C15', F, "      id: idF, stoc: { latime: foaie.stoc.latime, inaltime: foaie.stoc.inaltime, grosime: t },",
  "      id: idF, stoc: { latime: foaie.stoc.latime, inaltime: foaie.stoc.inaltime, grosime: foaie.stoc.grosime },", 'u',
  'foaia feliei cu grosimea foii modelului')
o('C16', F, ", ...(material !== undefined ? { material } : {}),", ",", 'u', 'materialul foii pierdut')
o('C17', F, "piesa: idP, x: inst.x, y: inst.y, rotire: inst.rotire }]", "piesa: idP, x: 0, y: 0, rotire: inst.rotire }]", 'u',
  'felia nu stă la locul modelului pe foaie')
o('C18', F, "    const model: ElementNod = { ...structuredClone({ ...gasit.el, forma: undefined }), forma: { ...gasit.el.forma, felie: { jos: fe.jos, sus: fe.sus } }, matrice: { ...m } };",
  "    const model: ElementNod = { ...structuredClone({ ...gasit.el, forma: undefined }), forma: { ...gasit.el.forma, felie: { jos: fe.jos, sus: fe.sus } }, matrice: { ...gasit.el.matrice } };",
  'u', 'matricea grupului piesei pierdută (modelul nu mai stă unde stătea)')
o('C19', F, "        tip: 'element', id, matrice: { ...m },", "        tip: 'element', id, matrice: IDENTITATE,", 'u',
  'conturul fără matricea modelului')
o('C20', F, "  const alte = doc.foi.some((f) => f.instante.some((i) => i.piesa === piesa.id && i.id !== inst.id));",
  "  const alte = false;", 'u', 'piesa ștearsă și când are altă instanță')
o('C21', F, "  comenzi.push({ tip: 'sterge', foaie: idFoaie, instanta: inst, pozitie: kInst, ...(alte ? {} : { piesa: { piesa, pozitie: kPiesa } }) });\n",
  "", 'u', 'modelul întreg rămâne pe foaia lui, lângă felii')
o('C22', F, "    for (let n = 2; ids.has(idG); n++) idG = `g${n}`;\n", "", 'u', 'grupul piesei cu același id ca modelul')
o('C23', F, "  return structuredClone(plata(ops.find((o) => o.tip === 'degrosare')) ?? plata(ops.find((o) => o.tip === 'finisare'))",
  "  return structuredClone(plata(ops.find((o) => o.tip === 'degrosare'))", 'u', 'plata finisării nefolosită pentru contur')
o('C24', F, "  const plata = (o: Operatie | undefined): Scula | undefined => (o && o.scula.forma === undefined ? o.scula : undefined);",
  "  const plata = (o: Operatie | undefined): Scula | undefined => (o ? o.scula : undefined);", 'u',
  'conturul tăiat cu bila finisării')
o('C25', F, "if (v > varf) varf = v; }", "if (v > varf) varf = v + 1; }", 'u', 'vârful mai sus decât modelul (o felie în plus)')

SETURI = {
    'u': ['test/unit/felii.piese.test.ts'],
}
E2E = []
