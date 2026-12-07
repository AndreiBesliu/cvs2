# Lista de otrăvuri a reparațiilor recenziei 47700698257 pe felia 29.A↑b-2 (ADR 0400 §G 19), 06.12.2026, alese de autor:
# rezervarea dinaintea pașilor din Stripe (două salvări deodată), preluarea unei rezervări trecute de termen cu aceleași
# chei, generația locului în cheile pașilor care fac un obiect nou (o reducere sau un nivel scoase și puse la loc). Prinse
# de `functions/test/abonamente.emulator.test.ts` (set `e`, sub `firebase emulators:exec --only auth,firestore,functions,storage`).
# Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AC = 'functions/src/abonamente/actiuni.ts'

o('K00', AC, "const IN_LUCRU = ", "const NEFOLOSIT_K = 1;\nconst IN_LUCRU = ", 'e', 'martorul (trebuie să scape)')
o('K01', AC, "    if (s.get('rezervare') !== undefined) throw new HttpsError('aborted', IN_LUCRU);\n", '', 'e',
  'rezervarea nu oprește o salvare deodată')
o('K02', AC, "    if (rezervareDin(s.get('rezervare'))?.token !== r.token) {", "    if (false) {", 'e',
  'o salvare preluată după termen scrie peste cea dusă la capăt')
o('K03', AC, "    if (v.pana > acum.getTime()) throw new HttpsError('aborted', IN_LUCRU);\n", '', 'e',
  'o rezervare încă în termen e preluată (funcția vie e dublată)')
o('K04', AC, "  if (r !== null) await duceLaCapat(db, r, stripe, acum, uid);", "  void r;", 'e',
  'rezervarea trecută de termen nu se duce la capăt (ce s-a făcut în Stripe se pierde)')
o('K05', AC, "    const noua: Rezervare = { ...v, token: randomUUID(), pana: acum.getTime() + TERMEN_REZERVARE_MS };",
  "    const noua: Rezervare = { ...v, generatii: Object.fromEntries(Object.entries(v.generatii).map(([k, x]) => [k, x + 1])), token: randomUUID(), pana: acum.getTime() + TERMEN_REZERVARE_MS };",
  'e', 'preluarea face pașii cu alte generații, deci alte chei (obiecte în plus)')
o('K06', AC, "  const g = loc === null ? 0 : generatii[loc] ?? 0;", "  const g = 0;", 'e',
  'fără generație: reducerea și nivelul puse la loc primesc obiectele oprite sau arhivate')
o('K07', AC, "    if (loc !== null) generatii[loc] = (generatii[loc] ?? 0) + 1;\n", '', 'e', 'generația nu crește')
o('K08', AC, "    tx.set(refSincronizare(db), { ramasi, eroare, cand, versiune: catalog.versiune, generatii: f.generatii });",
  "    tx.set(refSincronizare(db), { ramasi, eroare, cand, versiune: catalog.versiune });", 'e', 'generațiile nu se țin')
o('K09', AC, "      const stare = r.rezervata ? 'de-reluat' : stareSincronizare(r.catalog, r.ramasi);",
  "      const stare = stareSincronizare(r.catalog, r.ramasi);", 'e', 'o salvare în lucru se citește „sincronizat”')

SETURI = {
    'e': ['functions/test/abonamente.emulator.test.ts'],
}
