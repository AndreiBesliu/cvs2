# Otrăvurile feliei 10.4↑l (pragul de zoom al cotelor, hotărât de owner din `/admin`; ADR 0330, cererile owner-ului din
# 29.11.2026), alese de autor: contractul comun, pragul ținut în editor, istoricul (setul „unit”); callable-ul `preferinte`
# și regula (seturile „server” și „reguli”, pe emulatorul Firestore: `firebase emulators:exec --only firestore --project demo-cncvs2
# "python3 -X utf8 scripts/otravuri.py test/otravuri/10.4l.py lot …"`); pânza (setul „e2e”). Paginile de pe emulatoare
# (formularul din `/admin`, sosirea pragului în editor): `test/otravuri/10.4l-emu.py`.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'shared/setariAplicatie.ts'
C = 'shared/preferinte.ts'
Z = 'src/app/pragZoomCote.ts'
S = 'src/app/preferinteSincronizare.ts'
I = 'src/admin/setari/istoric.ts'
F = 'functions/src/preferinte/actiuni.ts'
R = 'firestore.rules'
T = 'src/app/Cote.tsx'

# Contractul.
MARGINI = "  return x >= min && x <= max && Math.abs(x * 10 - Math.round(x * 10)) < 1e-9;"
o('U01', A, MARGINI, "  return x >= min && x <= max;", 'unit', 'pragul cu mai mult de o zecimală trece')
o('U02', A, MARGINI, MARGINI.replace("x >= min", "x > min"), 'unit', 'marginea de jos (1 %) e refuzată')
o('U03', A, MARGINI, MARGINI.replace("x <= max", "x < max"), 'unit', 'marginea de sus (100 %) e refuzată')
o('U04', A, "  if (!d || Object.keys(d).length !== 1) return null;", "  if (!d) return null;", 'unit', 'cererea cu câmpuri în plus trece')
o('U05', A, "export const MARGINI_APLICATIE = { pragZoomCote: [1, 100] } as const;", "export const MARGINI_APLICATIE = { pragZoomCote: [0, 100] } as const;", 'unit',
  'pragul de 0 % trece')
o('U06', A, "export const SETARI_APLICATIE_IMPLICITE: SetariAplicatie = { pragZoomCote: 6 };", "export const SETARI_APLICATIE_IMPLICITE: SetariAplicatie = { pragZoomCote: 5 };",
  'unit', 'implicitul nu mai e 6 %')
o('U07', A, "    setari: { pragZoomCote: pragBun(prag) ? prag : SETARI_APLICATIE_IMPLICITE.pragZoomCote },",
  "    setari: { pragZoomCote: typeof prag === 'number' ? prag : SETARI_APLICATIE_IMPLICITE.pragZoomCote },", 'unit', 'un prag ținut în afara marginilor rămâne')
o('U08', A, "    versiune: typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : 0,", "    versiune: typeof v === 'number' ? v : 0,", 'unit',
  'o versiune stricată rămâne')
o('U09', A, "export const aceleasiSetariAplicatie = (a: SetariAplicatie, b: SetariAplicatie): boolean => a.pragZoomCote === b.pragZoomCote;",
  "export const aceleasiSetariAplicatie = (a: SetariAplicatie, b: SetariAplicatie): boolean => a.pragZoomCote >= b.pragZoomCote;", 'unit',
  'setări diferite trec drept aceleași')
o('U10', C, "  return setari && versiuneBuna(versiune) ? { actiune: 'aplicatie', setari, versiune } : null;",
  "  return setari ? { actiune: 'aplicatie', setari, versiune: Number(versiune) } : null;", 'unit', 'cererea fără versiunea văzută trece')
# Pragul ținut în editor.
o('U11', Z, "export const textPragZoomCote = (prag: number): string => JSON.stringify({ v: 1, pragZoomCote: prag });",
  "export const textPragZoomCote = (prag: number): string => JSON.stringify({ pragZoomCote: prag });", 'unit', 'textul ținut, fără versiune')
o('U12', Z, "export const CHEIE_PRAG_ZOOM_COTE = 'cncvs2.cote.prag-zoom';", "export const CHEIE_PRAG_ZOOM_COTE = 'cncvs2.cote.prag';", 'unit', 'altă cheie în browser')
o('U13', Z, "    // Fără stocare: pragul ține doar cât pagina.\n  }\n  for (const f of ascultatori) f();\n", "    // Fără stocare: pragul ține doar cât pagina.\n  }\n", 'unit', 'pragul nou nu se mai vede pe loc (ascultătorii nu sunt anunțați)')
o('U14', Z, "  if (bun === pragZoomCote()) return;\n", "", 'unit', 'același prag anunță din nou')
o('U15', Z, "  const bun = citestePragZoomCote(textPragZoomCote(prag));", "  const bun = prag;", 'unit', 'un prag stricat venit de la server e ținut')
o('U16', Z, "  acum = bun;\n  try {", "  try {", 'unit', 'pragul venit nu e ținut în pagină')
o('U17', Z, "  return () => { ascultatori.delete(f); };", "  return () => undefined;", 'unit', 'oprirea ascultării nu oprește nimic')
# Sosirea cu citirea setărilor din cont.
SOSIRE = "    if (r.aplicatie !== undefined) d.aplicatie?.(setariAplicatieDin(r.aplicatie).setari);\n"
o('U18', S, SOSIRE, "", 'unit', 'setările aplicației nu mai ajung la editor')
o('U19', S, SOSIRE, "    d.aplicatie?.(setariAplicatieDin(r.aplicatie).setari);\n", 'unit', 'un server mai vechi suprascrie pragul cu implicitul')
o('U20', S, SOSIRE, "    if (r.aplicatie !== undefined) d.aplicatie?.(r.aplicatie);\n", 'unit', 'setările venite, nejudecate')
# Istoricul.
o('U21', I, "  ['setari.aplicatie', schimbariAplicatie],\n", "", 'unit', 'acțiunea `setari.aplicatie` nu e cunoscută istoricului')
o('U22', I, "[{ fel: 'prag', inainte: a.pragZoomCote, dupa: b.pragZoomCote }]", "[{ fel: 'prag', inainte: b.pragZoomCote, dupa: a.pragZoomCote }]", 'unit',
  'istoricul, cu valorile pe dos')
o('U23', I, "  const s: Schimbare[] = a.pragZoomCote === b.pragZoomCote ? [] :", "  const s: Schimbare[] = false ? [] :", 'unit', 'o salvare fără schimbare apare ca schimbare')

# Serverul.
o('S01', F, "    if (!(await drepturiIn(tx, db, uid)).owner) throw new HttpsError('permission-denied', 'doar owner-ul schimbă setările aplicației');\n", "", 'server',
  'oricine are cont schimbă setările aplicației')
o('S02', F, "    if (acolo.versiune !== vazuta) throw new HttpsError('failed-precondition', 'setările s-au schimbat de când le-ai deschis; reîncarcă fila');\n", "", 'server',
  'scrierea pe o versiune veche trece')
o('S03', F, "    if (aceleasiSetariAplicatie(acolo.setari, cerute)) return { ok: true, schimbat: false, versiune: acolo.versiune };\n", "", 'server',
  'aceleași valori scriu din nou (versiune și audit)')
o('S04', F, "    tx.set(r, { schema: 1, ...cerute, versiune: acolo.versiune + 1, modificatLa: cand, modificatDe: uid });",
  "    tx.set(r, { schema: 1, ...cerute, versiune: acolo.versiune, modificatLa: cand, modificatDe: uid });", 'server', 'versiunea ținută nu urcă')
o('S05', F, "      inainte: s.exists ? acolo.setari : null, dupa: cerute,", "      inainte: acolo.setari, dupa: cerute,", 'server', 'auditul primei salvări, cu implicitele ca „înainte”')
o('S06', F, "      inainte: s.exists ? acolo.setari : null, dupa: cerute,", "      inainte: s.exists ? acolo.setari : null, dupa: acolo.setari,", 'server', 'auditul, cu valoarea veche ca „după”')
o('S07', F, "    const aplicatie = setariAplicatieDin((await tx.get(refAplicatie(db))).data()).setari;", "    const aplicatie = setariAplicatieDin(undefined).setari;", 'server',
  'citirea dă mereu implicitele')
o('S08', F, "    return { ok: true, schimbat: true, versiune: acolo.versiune + 1 };", "    return { ok: true, schimbat: true, versiune: acolo.versiune };", 'server',
  'răspunsul scrierii, cu versiunea veche')
o('S09', F, "actiune: 'setari.aplicatie', tinta:", "actiune: 'setari.utilizare', tinta:", 'server', 'auditul, cu acțiunea altei setări')
o('S10', F, "      cand, cine: uid, rol: 'owner', actiune: 'setari.aplicatie', tinta: `${CALE_SETARI_APLICATIE.colectie}/${CALE_SETARI_APLICATIE.id}`,",
  "      cand, cine: uid, rol: 'owner', actiune: 'setari.aplicatie', tinta: 'setari/conturi',", 'server', 'auditul, cu ținta altei setări')
REGULA = "      allow get: if ((id == 'conturi' || id == 'utilizare' || id == 'aplicatie') && eOwner()) || (id == 'raspunsuriRapide' && are('tichete.raspunde'));"
o('S11', R, REGULA, REGULA.replace(" || id == 'aplicatie'", ""), 'reguli', 'owner-ul nu mai citește setările aplicației din /admin')
o('S12', R, REGULA, REGULA.replace("(id == 'conturi' || id == 'utilizare' || id == 'aplicatie') && eOwner()", "(id == 'conturi' || id == 'utilizare') && eOwner()) || (id == 'aplicatie'"), 'reguli',
  'oricine citește `setari/aplicatie`')

# Pânza.
o('E01', T, "  const pragZoom = usePragZoomCote();", "  const pragZoom = 6;", 'e2e', 'pânza nu mai ține seama de pragul ținut în browser')
o('E02', Z, "    text = localStorage.getItem(CHEIE_PRAG_ZOOM_COTE);\n", "", 'e2e', 'pragul ținut în browser nu se mai citește')
o('E03', Z, "  return setariAplicatieDin(brut).setari.pragZoomCote;", "  return (brut as { pragZoomCote: number }).pragZoomCote;", 'e2e',
  'un prag stricat în browser strică pânza')

SETURI = {
    'unit': ['test/unit/setari.aplicatie.test.ts', 'test/unit/prag.zoom.test.ts', 'test/unit/admin.setari.istoric.test.ts'],
    # Câte un fișier pe set: două fișiere de pe același emulator, rulate deodată, își șterg datele unul altuia.
    'server': ['functions/test/preferinte.emulator.test.ts'],
    'reguli': ['functions/test/reguli.emulator.test.ts'],
}
E2E = ['test/e2e/cote.ecran.spec.ts']
