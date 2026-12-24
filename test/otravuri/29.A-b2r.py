# Lista de otrăvuri a reparațiilor recenziei 47688529399 pe felia 29.A↑b-2 (ADR 0400 §G 19, 21), 06.12.2026, alese de autor:
# abonații numărați după existența abonamentului în Stripe (nu după dreptul de acum), lista albă la scriere și ordinea
# capabilităților, pașii păstrați și combinați după o cădere (prețul vechi, codul vechi, dublurile), starea „de reluat”
# ținută lângă catalog (nu dedusă din port), catalogul scris cu ce s-a făcut până la cădere, pașii ținuți fără port, cheile
# de idempotență din conținut. Prinse de `abonamente.catalog.test.ts` (set `u`) și de `functions/test/abonamente.emulator.test.ts`
# (set `e`, sub `firebase emulators:exec --only auth,firestore,functions,storage`). Plus un martor. Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AB = 'shared/abonamente.ts'
PC = 'shared/abonamenteCatalog.ts'
AC = 'functions/src/abonamente/actiuni.ts'

o('R00', PC, "const sirSauNull = ", "const NEFOLOSIT_R = 1;\nconst sirSauNull = ", 'u', 'martorul (trebuie să scape)')
o('R01', 'shared/abonamentStare.ts', "  return a.stare !== 'canceled' && a.stare !== 'incomplete_expired';", "  return a.stare === 'active' || a.stare === 'trialing';", 'u',
  'doar abonamentele active sunt numărate (plata eșuată scapă)')
o('R02', AB, "      capabilitati: [...n.capabilitati].sort((a, b) => ORDINE_CAP.get(a)! - ORDINE_CAP.get(b)!), ordine: n.ordine, vizibil: n.vizibil,",
  "      capabilitati: [...n.capabilitati], ordine: n.ordine, vizibil: n.vizibil,", 'u', 'capabilitățile în altă ordine fac alt catalog')
o('R03', AB, "  return problemeCatalog(x).length === 0 ? catalogCurat(x as Catalog) : null;", "  return problemeCatalog(x).length === 0 ? (x as Catalog) : null;", 'e',
  'câmpurile necunoscute rămân la citire')
o('R04', PC, "  const cerut = catalogCurat(cerutBrut);", "  const cerut = cerutBrut;", 'u', 'câmpurile necunoscute ajung în catalog')
o('R05', PC, "  return pasi.filter((p) => (p.fel === 'pret' ? p.vechi !== null : p.fel === 'reducere' ? p.vechiCod !== null : p.fel !== 'produs'));",
  "  return pasi.filter((p) => p.fel !== 'produs');", 'u', 'pașii fără nimic vechi se țin (catalogul rămâne „de reluat” fără rost)')
o('R06', PC, "          if (p.vechi === null) rez[i] = { ...p, vechi: r.vechi };", "          if (p.vechi === null) rez[i] = p;", 'u',
  'prețul vechi rămas nu trece pe prețul nou (nu se mai arhivează)')
o('R07', PC, "        if (ar?.fel === 'produs-arhivat') rez[a] = { ...ar, preturi: [...new Set([...ar.preturi, r.vechi])] };",
  "        if (ar?.fel === 'produs-arhivat') rez[a] = ar;", 'u', 'prețul vechi al unui nivel scos se uită')
o('R08', PC, "        else if (!(p?.fel === 'reducere' && p.vechiCod === r.vechiCod)) inainte.push({ fel: 'cod-activ', reducere: r.reducere, cod: r.vechiCod, activ: false });",
  "", 'u', 'codul vechi al unei reduceri scoase rămâne activ')
o('R09', PC, "        if (!rez.some((x) => (x.fel === 'cod-activ' && x.cod === r.cod) || (x.fel === 'reducere' && x.vechiCod === r.cod))) inainte.push(r);",
  "        inainte.push(r);", 'u', 'un cod oprit și pornit apoi rămâne de două ori')
o('R10', PC, "  if (ramasi.length > 0) return 'de-reluat';\n  if (ids.every", "  if (ids.every", 'u', 'pașii rămași nu fac catalogul „de reluat”')
o('R11', PC, "  return ids.every((x) => x === null) ? 'fara-stripe' : 'de-reluat';", "  return 'fara-stripe';", 'u',
  'un catalog cu id-uri lipsă e „fără Stripe”, nu de reluat')
o('R12', AC, "  const ramasi = pasiDePastrat(r.pasi.slice(f.facuti));", "  const ramasi: PasStripe[] = [];", 'e', 'pașii rămași nu se țin')
o('R13', AC, "      return { catalog: gata(), facuti: i, eroare: e, generatii };", "      throw e;", 'e', 'o cădere nu scrie nimic (ce s-a făcut rămâne fără catalog)')
o('R14', AC, "      ramasi: pasiDin(s.get('ramasi')), eroare:", "      ramasi: [] as PasStripe[], eroare:", 'e', 'pașii ținuți nu se citesc la scrierea următoare')

SETURI = {
    'u': ['test/unit/abonamente.catalog.test.ts', 'test/unit/abonamente.test.ts'],
    'e': ['functions/test/abonamente.emulator.test.ts'],
}
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): R01.
