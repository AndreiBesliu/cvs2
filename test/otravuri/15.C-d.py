# Otrăvurile feliei 15.C↑d (proiectul legat de un fișier: Ctrl+S scrie înapoi, în Chrome și Edge; ADR 0370 §4), alese de
# autor: regulile pure ale legăturii (setul „unit”), baza legăturilor, scrierea în fișier, fereastra și legătura din
# aplicație (setul „e2e”).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


G = 'src/app/legaturaFisier.ts'
LB = 'src/app/legaturiBaza.ts'
PL = 'src/app/proiectLegat.ts'
B = 'src/app/proiecteBaza.ts'
F = 'src/app/proiectFisier.ts'
P = 'src/app/Proiectele.tsx'
A = 'src/app/App.tsx'
T = 'src/ui/scurtaturi.ts'

o('U01', G, "if (typeof l['id'] !== 'string' || l['id'] === '' || typeof l['maner']", "if (typeof l['id'] !== 'string' || typeof l['maner']", 'unit', 'o legătură fără proiect trece')
o('U02', G, "typeof l['maner'] !== 'object' || l['maner'] === null) return false;", "l['maner'] === null) return false;", 'unit', 'un text în locul mânerului trece')
o('U03', G, " || l['fisier'].length > NUME_FISIER_MAXIM || typeof l['faraResurse']", " || typeof l['faraResurse']", 'unit', 'un nume de fișier oricât de lung trece')
o('U04', G, " || typeof l['faraResurse'] !== 'boolean') return false;", ") return false;", 'unit', 'bifa poate fi orice')
o('U05', G, "typeof x === 'number' && Number.isInteger(x) && x >= 0;", "typeof x === 'number' && Number.isInteger(x);", 'unit', 'revizia și mărimea pot fi negative')
o('U06', G, "typeof x === 'number' && Number.isInteger(x) && x >= 0;", "typeof x === 'number' && Number.isFinite(x) && x >= 0;", 'unit', 'revizia și mărimea pot fi fracții')
o('U07', G, "  return intreg(rev) && finit(la) && finit(modificat) && intreg(marime);", "  return intreg(rev) && finit(modificat) && intreg(marime);", 'unit', 'clipa scrierii poate fi NaN')
o('U08', G, "  return intreg(rev) && finit(la) && finit(modificat) && intreg(marime);", "  return intreg(rev) && finit(la) && typeof modificat === 'number' && intreg(marime);", 'unit',
  'clipa modificării poate fi infinită')
o('U09', G, "(rev === null || l.scris.rev === rev ? 'la-zi' : 'in-urma');", "(l.scris.rev === rev ? 'la-zi' : 'in-urma');", 'unit', 'proiectul fără versiuni e „în urmă”')
o('U10', G, "(rev === null || l.scris.rev === rev ? 'la-zi' : 'in-urma');", "(rev === null || l.scris.rev >= rev ? 'la-zi' : 'in-urma');", 'unit', 'o versiune mai veche decât cea scrisă trece drept la zi')
o('U11', G, "  f.lastModified !== l.scris.modificat || f.size !== l.scris.marime;", "  f.lastModified > l.scris.modificat || f.size !== l.scris.marime;", 'unit', 'un fișier înlocuit cu unul mai vechi nu se vede')
o('U12', G, "  f.lastModified !== l.scris.modificat || f.size !== l.scris.marime;", "  f.lastModified !== l.scris.modificat;", 'unit', 'altă mărime, aceeași clipă: nu se vede')
o('U13', G, ": boolean => fel === 'cvs2';", ": boolean => fel !== 'text';", 'unit', 'documentul comprimat se leagă')
o('U14', G, '  ({ id, maner, fisier, faraResurse, scris, ', '  ({ id, maner, fisier, faraResurse: false, scris, ', 'unit', 'legătura nouă pierde bifa')
o('U15', G, "  if (typeof s !== 'object' || s === null) return false;", "  if (typeof s !== 'object') return false;", 'unit', 'o legătură fără „scris” aruncă')

o('E01', LB, "const buna = (x: unknown): x is Legatura => esteLegatura(x) && typeof FileSystemFileHandle", "const buna = (x: unknown): x is Legatura => typeof x === 'object' && x !== null && typeof FileSystemFileHandle", 'e2e',
  'o înregistrare stricată e luată drept legătură')
o('E02', LB, " && typeof FileSystemFileHandle === 'function' && x.maner instanceof FileSystemFileHandle;", ";", 'e2e', 'un obiect oarecare e luat drept mâner de fișier')
o('E03', LB, "    tx.objectStore(LEGATURI).put(l);\n", "", 'e2e', 'legătura nu se ține')
o('E04', LB, "    tx.objectStore(LEGATURI).delete(id);\n", "", 'e2e', '„Dezleagă” nu scoate legătura')
o('E05', LB, "export async function citesteLegaturile(idb: IDBFactory = indexedDB): Promise<Legatura[]> {\n  if (!(await exista(idb))) return [];\n",
  "export async function citesteLegaturile(idb: IDBFactory = indexedDB): Promise<Legatura[]> {\n", 'e2e', 'citirea legăturilor face baza, și fără nicio legătură')

o('E06', PL, "  return typeof m.requestPermission === 'function' && (await m.requestPermission({ mode: 'readwrite' })) === 'granted';", "  return true;", 'e2e',
  'scrie și fără voia browserului')
o('E07', PL, "  if ((await m.queryPermission({ mode: 'readwrite' })) === 'granted') return true;\n", "", 'e2e', 'cere voia și când o are deja')
o('E08', PL, "(await m.requestPermission({ mode: 'readwrite' })) === 'granted';", "(await m.requestPermission({ mode: 'read' as 'readwrite' })) === 'granted';", 'e2e', 'cere voia de citire, nu de scriere')
o('E09', PL, "  if (cum.peste !== true && peDisc && schimbatPeDisc(l, peDisc)) return { ok: false, motiv: 'schimbat', fisier: l.fisier };\n", '', 'e2e', 'fișierul schimbat pe disc e acoperit pe tăcute')
o('E10', PL, '  if (cum.peste !== true && peDisc && schimbatPeDisc(', '  if (cum.peste === true && peDisc && schimbatPeDisc(', 'e2e', 'întreabă doar după „Scrie peste”')
o('E11', PL, '  try {\n    peDisc = await l.maner.getFile();\n  } catch {\n    // Fișierul nu mai e acolo (șters, mutat): n-are ce acoperi, deci se scrie din nou.\n  }',
  '  peDisc = await l.maner.getFile();', 'e2e', 'un fișier șters de pe disc oprește Ctrl+S')
o('E12', PL, '{ rev, la: Date.now(), modificat: dupa.lastModified, marime: dupa.size }, lipsaStiuta));\n    return { ok: true, fisier: maner.name };',
  '{ rev, la: Date.now(), modificat: 0, marime: dupa.size }, lipsaStiuta));\n    return { ok: true, fisier: maner.name };', 'e2e', 'legătura nu ține clipa lăsată de scriere')
o('E13', PL, '{ rev, la: Date.now(), modificat: dupa.lastModified, marime: dupa.size }, lipsaStiuta));\n    return { ok: true, fisier: maner.name };',
  '{ rev, la: Date.now(), modificat: dupa.lastModified, marime: 0 }, lipsaStiuta));\n    return { ok: true, fisier: maner.name };', 'e2e', 'legătura nu ține mărimea lăsată de scriere')
o('E14', PL, '{ rev, la: Date.now(), modificat: dupa.lastModified, marime: dupa.size }, lipsaStiuta));\n    return { ok: true, fisier: maner.name };',
  '{ rev: rev + 1, la: Date.now(), modificat: dupa.lastModified, marime: dupa.size }, lipsaStiuta));\n    return { ok: true, fisier: maner.name };', 'e2e', 'legătura ține altă versiune decât cea scrisă')
o('E15', PL, '  const octeti = faraResurse ? f.fara : f.cu;', '  const octeti = f.cu;', 'e2e', '„Salvează ca fișier…” scrie mereu cu resurse')
o('E16', PL, "{ rev, la: Date.now(), modificat: citit.lastModified, marime: citit.size }));", "{ rev, la: Date.now(), modificat: Date.now(), marime: citit.size }));", 'e2e',
  'fișierul abia deschis pare schimbat pe disc')
o('E17', PL, "    if (renuntat(e)) return null;\n    throw e;\n  }\n}\n\n/** Fișierul de deschis", "    throw e;\n  }\n}\n\n/** Fișierul de deschis", 'e2e', 'fereastra de salvare închisă e o eroare')
o('E18', PL, "    return alese?.[0] ?? null;\n  } catch (e) {\n    if (renuntat(e)) return null;\n    throw e;", "    return alese?.[0] ?? null;\n  } catch (e) {\n    throw e;", 'e2e',
  'fereastra de deschidere închisă e o eroare')
o('E19', PL, '  const fara = cum.faraResurse ?? l.faraResurse;',
  '  const fara = l.faraResurse;', 'e2e', 'bifa din panou nu ajunge la scriere')
o('E20', PL, '  const octeti = fara ? f.fara : f.cu;\n  return octeti ? scrie(id, l.maner,',
  '  const octeti = f.cu;\n  return octeti ? scrie(id, l.maner,', 'e2e', 'Ctrl+S scrie mereu cu resurse')
o('E21', PL, "  if (!voie) return { ok: false, motiv: 'voie', fisier: l.fisier };\n", "", 'e2e', 'refuzul voii nu oprește scrierea')

o('E22', B, "  await dezleaga(id, idb);\n", "", 'e2e', 'un proiect șters de tot își lasă legătura')
o('E23', B, "objectStore(VERSIUNI).openKeyCursor(versiunile(id), 'prev'));", "objectStore(VERSIUNI).openKeyCursor(versiunile(id), 'next'));", 'e2e', 'proiectul e judecat după cea mai veche versiune')
o('E24', F, 'resurse: resurse.length, lipsa, lipsesc, rev: v.rev };', 'resurse: resurse.length, lipsa, lipsesc, rev: 0 };', 'e2e', 'fișierul pregătit nu-și știe versiunea')
o('E25', F, "lipsa: 0, fel: gzip ? 'gzip' : 'text', rev: d.doc.rev };", "lipsa: 0, fel: 'cvs2', rev: d.doc.rev };", 'e2e', 'documentul simplu trece drept arhivă')
o('E26', F, "lipsa: f.lipsa.length, fel: 'cvs2', rev: d.doc.rev };", "lipsa: f.lipsa.length, fel: 'cvs2', rev: d.doc.rev + 1 };", 'e2e', 'fișierul deschis nu-și știe versiunea')

o('E27', P, "      const legat = maner !== undefined && seLeaga(r.fel);", "      const legat = maner !== undefined;", 'e2e', 'orice fișier adus se leagă')
o('E28', P, "        if (ce === 'schimbat' && legat) setSchimbat({ p, fisier: legat.fisier });\n        else alegeFisierul(p, leg);", "        alegeFisierul(p, leg);", 'e2e',
  'fișierul schimbat pe disc: panoul în locul întrebării')
o('E29', P, "scrieInLegat(schimbat.p, { peste: true, ...(schimbat.fara", "scrieInLegat(schimbat.p, { ...(schimbat.fara", 'e2e', '„Scrie peste” întreabă din nou')
o('E30', P, "    dezleaga(p.id).then(reciteste).then(() => {", "    reciteste().then(() => {", 'e2e', '„Dezleagă” doar spune că a dezlegat')
o('E31', P, "      if (!maner) return undefined;\n      return scrieSiLeaga(", "      if (!maner) {\n        curata();\n        return undefined;\n      }\n      return scrieSiLeaga(", 'e2e',
  'fereastra de salvare închisă închide și panoul')
o('E32', P, '        if (f) setFisier({ p, f, fara: f.cu === null || (leg.get(p.id)?.faraResurse ?? false) });', '        if (f) setFisier({ p, f, fara: f.cu === null });', 'e2e', 'panoul uită bifa legăturii')
o('E33', P, "onClick={() => { scrieInLegat(fisier.p, { faraResurse: fisier.fara }); }}", "onClick={() => { scrieInLegat(fisier.p, {}); }}", 'e2e', '„Salvează în …” nu ia bifa din panou')
o('E34', P, "                  {legaturi.has(fisier.p.id) && areFerestre() ? (\n                    <button type=\"button\" data-buton=\"fisier-salveaza-legat\"",
  "                  {areFerestre() ? (\n                    <button type=\"button\" data-buton=\"fisier-salveaza-legat\"", 'e2e', '„Salvează în …” și pe un proiect nelegat')
o('E35', P, "    if (!areFerestre()) {\n      intrareFisier.current?.click();\n      return;\n    }\n", "", 'e2e', 'fără ferestrele browserului, „Deschide un fișier…” nu face nimic')
o('E36', P, "    if (!areFerestre()) {\n      descarca(f.nume, (fara ? null : f.cu) ?? f.fara);\n      curata();\n      setStare(t('proiecte.fisier.salvat', { fisier: f.nume }));\n      return;\n    }\n", '', 'e2e',
  'fără ferestrele browserului, „Salvează” nu face nimic')
o('E37', P, "    if (r.motiv === 'schimbat') setSchimbat({ p, fisier: r.fisier, ...(fara === undefined ? {} : { fara }) });\n    else if (r.motiv === 'gol')", "    if (r.motiv === 'gol')", 'e2e',
  'din panou, fișierul schimbat pe disc e spus ca eroare')
o('E38', P, "      const rev = l.id === idProiect && laDeschidere.current ? laDeschidere.current.doc.rev : await ultimaRevizie(l.id).catch(() => null);",
  "      const rev = laDeschidere.current ? laDeschidere.current.doc.rev : await ultimaRevizie(l.id).catch(() => null);", 'e2e', 'orice proiect legat e judecat după documentul filei')
o('E39', P, "        return reciteste().then(() => { setStare(t('proiecte.fisier.salvat.legat', { fisier: r.fisier })); });", "        setStare(t('proiecte.fisier.salvat.legat', { fisier: r.fisier }));\n        return undefined;", 'e2e',
  'după salvare, cartonașul nu arată legătura')
o('E40', P, "      return (legat ? leagaDeschis(r.proiect.id, maner, fis, r.rev, r.faraResurse) : Promise.resolve()).then(reciteste).then(() => {",
  "      return reciteste().then(() => {", 'e2e', 'proiectul adus nu se leagă, deși mesajul o spune')
o('E41', P, "  useEffect(() => { if (schimbat) cutie.current?.querySelector<HTMLElement>('[data-buton=\"schimbat-renunta\"]')?.focus(); }, [schimbat]);\n", "", 'e2e',
  'întrebarea nu primește focusul')

o('E42', A, "'vedere.proiecte', 'vedere.salveaza-fisier', 'extensii.biblioteca',", "'vedere.proiecte', 'extensii.biblioteca',", 'e2e', 'Ctrl+S nu merge din fereastra Mașina')
o('E43', A, "    // Documentul s-a schimbat: „Salvat în fișier” nu mai e adevărat.\n    setFisierSalvat(null);\n", "", 'e2e', '„Salvat în …” rămâne după o schimbare')
o('E46', A, "onInchide={() => { setProiecte(false); setFisierProiect(null); setCerereProiecte(null); }}", "onInchide={() => { setProiecte(false); setFisierProiect(null); }}", 'e2e',
  'cererea lui Ctrl+S rămâne și la deschiderea următoare')
o('E44', PL, "  return { cip: { fel: 'refuz', text: t(`proiecte.cip.${r.motiv === 'voie' || r.motiv === 'prea-mare'", "  return { cip: { fel: 'ok', text: t(`proiecte.cip.${r.motiv === 'voie' || r.motiv === 'prea-mare'", 'e2e',
  'refuzul voii e arătat ca reușită')
o('E45', PL, "cerere: r.motiv === 'schimbat' || r.motiv === 'lipsa' ? r.motiv : 'salveaza' };", "cerere: r.motiv === 'lipsa' ? r.motiv : 'salveaza' };", 'e2e', 'fișierul schimbat pe disc: fereastra nu întreabă')
o('E47', PL, "await salveazaLegat(id, prefix, asteapta).catch(", "await salveazaLegat(id, prefix, asteapta, { peste: true }).catch(", 'e2e', 'Ctrl+S scrie mereu peste')
o('E48', A, "        setFisierSalvat(r.cip);\n", "", 'e2e', 'Ctrl+S nu spune ce a făcut')
o('E50', A, "      if (id !== 'vedere.salveaza-fisier' && (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)) return;",
  "      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;", 'e2e',
  'dintr-un câmp, Ctrl+S rămâne al browserului')
o('E51', A, "        if (r.cerere === null) return;\n", "", 'e2e', 'fereastra „Proiectele” se deschide după orice Ctrl+S')
o('E52', PL, "  if (!r.ok && r.motiv !== 'voie' && r.motiv !== 'scriere' && r.motiv !== 'prea-mare') return", "  if (!r.ok && r.motiv !== 'scriere' && r.motiv !== 'prea-mare') return", 'e2e', 'refuzul voii deschide panoul salvării')
o('E53', A, "      if (id !== 'vedere.salveaza-fisier' && (e.target instanceof HTMLInputElement", "      if (id === 'vedere.proiecte' && (e.target instanceof HTMLInputElement", 'e2e',
  'dintr-un câmp merg toate tastele, în afară de Ctrl+O')
o('E49', T, "  ['Ctrl+S', 'vedere.salveaza-fisier'],\n", "", 'e2e', 'Ctrl+S nu e legat de acțiune')

SETURI = {'unit': ['test/unit/proiecte.legatura.test.ts']}
E2E = ['test/e2e/proiecte.legat.spec.ts']
