# Otrăvurile feliei 15.C↑a-1 (depozitul pe proiecte, ADR 0370 §1–§2, §7; 29.11.2026), alese de autor. Proiectul filei, pe
# hârtie (setul „unit”): id-ul, ancora, ordinea treptelor, numele blocării și al canalului, memoria filei și a browserului.
# Depozitul și curățarea, în browser (setul „e2e”, build înaintea fiecărei otrăvi): cheile pe proiect, blocarea pe proiect,
# recitirea filei care doar citește, ultimele 20 de versiuni pe proiect, curățarea care citește toate proiectele.
# Nerulată: canalul comun tuturor proiectelor (`numeCanal(PROIECT_IMPLICIT)` în `canalNou`) e echivalentă la ce se vede:
# fila care citește își recitește oricum doar proiectul ei, deci ar face doar citiri în plus.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/app/proiectFila.ts'
L = 'src/app/proiectLocal.ts'
# 28.9↑g-4 (26.12): `citesteVersiunile` și `documentDinText` s-au mutat aici, neschimbate (pornirea).
V = 'src/app/proiectVersiuni.ts'

o('F01', F, "x === PROIECT_IMPLICIT || (typeof x === 'string' && ID.test(x));", "x === PROIECT_IMPLICIT || typeof x === 'string';", 'unit',
  'orice text e un id de proiect')
o('F02', F, "const ID = /^p[0-9a-f]{12}$/;", "const ID = /^p[0-9a-f]{12,}$/;", 'unit', 'un id mai lung de 12 cifre trece')
o('F03', F, "const ID = /^p[0-9a-f]{12}$/;", "const ID = /p[0-9a-f]{12}$/;", 'unit', 'un id cu ceva în față trece')
o('F04', F, "const ID = /^p[0-9a-f]{12}$/;", "const ID = /^p[0-9a-fA-F]{12}$/;", 'unit', 'cifrele hexa mari trec (două chei pentru același proiect)')
o('F05', F, "const ID = /^p[0-9a-f]{12}$/;", "const ID = /^p[0-9a-f]{11,12}$/;", 'unit', 'un id de 11 cifre trece')
o('F06', F, "  return esteIdProiect(id) ? id : null;", "  return id;", 'unit', 'ancora dă orice text ca id')
o('F07', F, "const ANCORA = '#proiect=';", "const ANCORA = '#proiect';", 'unit', 'ancora fără „=”')
o('F08', F, "idDinAncora(ancora) ?? [fila, browser].find(esteIdProiect)", "idDinAncora(ancora) ?? [browser, fila].find(esteIdProiect)", 'unit',
  'browserul înaintea filei: o filă reîncărcată sare pe proiectul altei file')
o('F09', F, "  return idDinAncora(ancora) ?? [fila, browser].find(esteIdProiect) ?? PROIECT_IMPLICIT;",
  "  return [fila, browser].find(esteIdProiect) ?? idDinAncora(ancora) ?? PROIECT_IMPLICIT;", 'unit', 'ancora nu mai câștigă')
o('F10', F, "[fila, browser].find(esteIdProiect) ?? PROIECT_IMPLICIT;", "[fila, browser].find((x) => x !== null) ?? PROIECT_IMPLICIT;", 'unit',
  'o valoare ținută care nu e un id e luată ca proiect')
o('F11', F, "(id === PROIECT_IMPLICIT ? 'cncvs2-proiect-scriitor' : `cncvs2-proiect-scriitor:${id}`);", "`cncvs2-proiect-scriitor:${id}`;", 'unit',
  'proiectul de până acum primește altă blocare decât a aplicației vechi')
o('F12', F, "(id === PROIECT_IMPLICIT ? 'cncvs2-proiect-scriitor' : `cncvs2-proiect-scriitor:${id}`);", "'cncvs2-proiect-scriitor';", 'unit',
  'o singură blocare pentru toate proiectele')
o('F13', F, "(id === PROIECT_IMPLICIT ? 'cncvs2-proiect' : `cncvs2-proiect:${id}`);", "`cncvs2-proiect:${id}`;", 'unit',
  'proiectul de până acum primește alt canal decât al aplicației vechi')
o('F14', F, "(id === PROIECT_IMPLICIT ? 'cncvs2-proiect' : `cncvs2-proiect:${id}`);", "'cncvs2-proiect';", 'unit', 'un singur canal, în nume')
o('F15', F, "  for (const m of memorii) { try { m().setItem(CHEIE_PROIECT, id); } catch { /* fără memorie: fila lucrează oricum */ } }\n", "", 'unit',
  'fila nu-și mai ține minte proiectul')
o('F16', F, "  for (const m of memorii) { try { m().setItem(CHEIE_PROIECT, id); }", "  for (const m of [mediu.fila]) { try { m().setItem(CHEIE_PROIECT, id); }", 'unit',
  'browserul nu mai ține ultimul proiect deschis')
o('F17', F, "  for (const m of memorii) { try { m().setItem(CHEIE_PROIECT, id); }", "  for (const m of [mediu.browser]) { try { m().setItem(CHEIE_PROIECT, id); }", 'unit',
  'fila nu-și mai ține proiectul la reîncărcare')
o('F18', F, "memorii.map((m) => { try { return m().getItem(CHEIE_PROIECT); } catch { return null; } });", "memorii.map((m) => m().getItem(CHEIE_PROIECT));", 'unit',
  'un browser care refuză memoria oprește pornirea (la citire)')
o('F19', F, "{ try { m().setItem(CHEIE_PROIECT, id); } catch { /* fără memorie: fila lucrează oricum */ } }", "{ m().setItem(CHEIE_PROIECT, id); }", 'unit',
  'un browser care refuză memoria oprește pornirea (la scriere)')
o('F20', F, "export const CHEIE_PROIECT = 'cncvs2.proiect';", "export const CHEIE_PROIECT = 'cncvs2.proiecte';", 'unit', 'altă cheie decât cea din ADR')

o('L01', L, "  const cursor = await cerere(store.openCursor(INTERVAL(id), 'prev'));", "  const cursor = await cerere(store.openCursor(null, 'prev'));", 'e2e',
  'ultima versiune din toată baza, nu a proiectului: un proiect nou se deschide cu desenul altuia')
o('L02', L, "        versiuni.put(text, [id, doc.rev]);", "        versiuni.put(text, [PROIECT_IMPLICIT, doc.rev]);", 'e2e', 'orice proiect scrie sub cheia celui de până acum')
o('L03', L, "        const chei = await cerere(versiuni.getAllKeys(INTERVAL(id)));", "        const chei = await cerere(versiuni.getAllKeys());", 'e2e',
  'ultimele 20 din toată baza: lucrul într-un proiect șterge versiunile altuia')
o('L04', L, "    locks.request(numeBlocare(id), optiuni, (lock) => {", "    locks.request(numeBlocare(PROIECT_IMPLICIT), optiuni, (lock) => {", 'e2e',
  'un singur scriitor pe browser: al doilea proiect doar se citește')
o('L05', L, "      deschide(idb, () => expirat, id),", "      deschide(idb, () => expirat, PROIECT_IMPLICIT),", 'e2e', 'fila deschide mereu proiectul de până acum')
o('L06', L, "          const v = await citeste(db, id);\n          const r = await documentDin(v, usaLaCerere);",
  "          const v = await citeste(db, PROIECT_IMPLICIT);\n          const r = await documentDin(v, usaLaCerere);", 'e2e',
  'fila care doar citește recitește proiectul de până acum, nu pe al ei')
o('L07', L, "        u.laScriitor(depozit(db, id, r.v?.rev ?? null, canal), r.doc);", "        u.laScriitor(depozit(db, PROIECT_IMPLICIT, r.v?.rev ?? null, canal), r.doc);", 'e2e',
  'fila care preia scrierea scrie în proiectul de până acum')
o('L08', V, "      const r = db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).openCursor();",
  "      const r = db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).openCursor(IDBKeyRange.bound(['proiect', 0], ['proiect', Number.MAX_SAFE_INTEGER]));", 'e2e',
  'curățarea citește doar proiectul de până acum (capcana din ADR 0370 §7)')
o('L09', V, "        c.continue();\n      };\n      r.onerror = () => { eroare(r.error ?? new Error('IndexedDB')); };\n    });\n  } finally {",
  "        ok();\n      };\n      r.onerror = () => { eroare(r.error ?? new Error('IndexedDB')); };\n    });\n  } finally {", 'e2e',
  'curățarea se oprește la primul text')
# 3.Bs (23.12): mutată pe codul de azi (6c93f1c2d: id-ul filei, citit o dată în `idProiect`, merge și la aplicație)
o('L10', 'src/app/main.tsx', "deschideProiect(idProiect), aranjamentGata", "deschideProiect(), aranjamentGata", 'e2e', 'pornirea nu mai citește proiectul filei')
o('L11', 'src/app/imaginiFoaie.ts', "  await citesteVersiunile((text) => { for (const s of surseDinTexte([text])) folosite.add(s); }, idb);\n", "", 'e2e',
  'curățarea imaginilor nu mai citește versiunile păstrate')
o('L12', 'src/app/reliefStocare.ts', "  await citesteVersiunile((text) => { for (const h of hartiDinTexte([text])) folosite.add(h); }, idb);\n", "", 'e2e',
  'curățarea reliefurilor nu mai citește versiunile păstrate')

SETURI = {
    'unit': ['test/unit/proiect.fila.test.ts'],
    'unit2': ['test/unit/proiect.fila.test.ts', 'test/unit/imagini.foaie.test.ts', 'test/unit/relief.stocare.test.ts'],
}
E2E = ['test/e2e/proiecte.depozit.spec.ts']
