# Otrăvurile feliei 15.C↑c (versiunile proiectului deschis: nota fiecărei versiuni, lista lor și „Deschide ca proiect nou”;
# ADR 0370 §5), alese de autor: partea pură și acțiunea în curs a registrului (setul „unit”), baza, fereastra și legătura
# din aplicație (setul „e2e”).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/app/proiecteLista.ts'
R = 'src/ui/actiuni.ts'
B = 'src/app/proiecteBaza.ts'
F = 'src/app/proiectFisier.ts'
P = 'src/app/Proiectele.tsx'
A = 'src/app/App.tsx'

o('U01', L, "({ la, actiune: actiune !== null && ID_ACTIUNE.test(actiune) ? actiune : null });", "({ la, actiune });", 'unit', 'nota ține orice text drept acțiune')
o('U02', L, "const ID_ACTIUNE = /^[a-z0-9][a-z0-9.-]{0,79}$/;", "const ID_ACTIUNE = /^[a-z0-9][a-z0-9.-]{0,199}$/;", 'unit', 'id-ul acțiunii, până la 200 de caractere')
o('U03', L, "  return typeof o['la'] === 'number' && Number.isFinite(o['la']) && (o['actiune'] === null", "  return typeof o['la'] === 'number' && (o['actiune'] === null", 'unit',
  'o notă cu clipa NaN sau infinită trece')
o('U04', L, "(o['actiune'] === null || (typeof o['actiune'] === 'string' && ID_ACTIUNE.test(o['actiune'])));", "(o['actiune'] === null || typeof o['actiune'] === 'string');", 'unit',
  'o notă citită ține orice text drept acțiune')
o('U05', L, "  const rev = [...new Set(revizii)].filter((r) => Number.isInteger(r) && r >= 0).sort((a, b) => b - a);",
  "  const rev = [...new Set(revizii)].filter((r) => Number.isInteger(r) && r >= 0).sort((a, b) => a - b);", 'unit', 'versiunile, cea mai veche întâi')
o('U06', L, "actiune: note.get(r)?.actiune ?? null, curenta: i === 0 }));", "actiune: note.get(r)?.actiune ?? null, curenta: i === rev.length - 1 }));", 'unit', '„cea de acum” e cea mai veche')
o('U07', L, "  const rev = [...new Set(revizii)].filter((r) => Number.isInteger(r) && r >= 0).sort((a, b) => b - a);",
  "  const rev = [...revizii].filter((r) => Number.isInteger(r) && r >= 0).sort((a, b) => b - a);", 'unit', 'o cheie repetată face două rânduri')
o('U08', L, "  const rev = [...new Set(revizii)].filter((r) => Number.isInteger(r) && r >= 0).sort((a, b) => b - a);",
  "  const rev = [...new Set(revizii)].sort((a, b) => b - a);", 'unit', 'o cheie care nu e o revizie face rând')
o('U09', L, "  return rev.slice(0, Math.max(0, rev.length - pastrate));", "  return rev.slice(0, Math.max(0, rev.length - pastrate - 1));", 'unit', 'rămâne o notă în plus')
o('U10', L, "  const rev = [...reviziiNote].sort((a, b) => a - b);", "  const rev = [...reviziiNote];", 'unit', 'pleacă primele venite, nu cele mai vechi')
o('U11', L, "semne(nume).slice(0, Math.max(0, NUME_MAXIM - semne(sufix).length)).join('').trimEnd() + sufix;", "nume + sufix;", 'unit', 'numele cu sufix trece de limita unui nume')
o('U12', L, "semne(nume).slice(0, Math.max(0, NUME_MAXIM - semne(sufix).length)).join('').trimEnd() + sufix;",
  "semne(nume).slice(0, Math.max(0, NUME_MAXIM - semne(sufix).length)).join('') + sufix;", 'unit', 'spațiul rămas la tăietură se dublează')
o('U13', L, "semne(nume).slice(0, Math.max(0, NUME_MAXIM - semne(sufix).length)).join('').trimEnd() + sufix;",
  "nume.slice(0, Math.max(0, NUME_MAXIM - sufix.length)).trimEnd() + sufix;", 'unit', 'numele se taie pe unități UTF-16')
o('U14', L, "la: note.get(r)?.la ?? null, actiune", "la: null, actiune", 'unit', 'clipa din notă nu ajunge pe rând')
# 3.Bs (23.12): mutată pe codul de azi (97da946a7: blocul `finally` spune și rulările observatorului, după `inCurs = afara`)
o('U15', R, "  } finally {\n    inCurs = afara;", "  } finally {\n    inCurs = null;", 'unit', 'după acțiunea dinăuntru, cea de afară nu mai e „în curs”')
# 3.Bs (23.12): mutată pe codul de azi (97da946a7: rularea stă într-un `if (rez.ok)` din `try`, cu rezultatul în `loc`)
o('U16', R, "      loc[1] = rez;\n    }\n  } finally {\n    inCurs = afara;\n", "      loc[1] = rez;\n    }\n    inCurs = afara;\n  } finally {\n", 'unit',
  'o acțiune care aruncă rămâne „în curs”')
# 3.Bs (23.12): mutată pe codul de azi (97da946a7: refuzul nu mai iese devreme, trece prin același `try` / `finally`); otrava
# pune la loc ieșirea devreme a refuzului, după `inCurs = id`, ca în vechea mutație
o('U17', R, "  const afara = inCurs;\n  // Locul ei e luat", "  const afara = inCurs;\n  inCurs = id;\n  if (!rez.ok) return rez;\n  // Locul ei e luat", 'unit', 'o acțiune refuzată rămâne „în curs”')
o('U18', R, "  inCurs = id;\n", "", 'unit', 'nicio acțiune nu e „în curs”')

o('E01', B, "      note.put(notaVersiune(acum, versiune.actiune), [id, versiune.rev]);\n", "", 'e2e', 'nota versiunii nu se scrie')
o('E02', B, "      for (const rev of noteDeSters(chei.map(revizia), VERSIUNI_PASTRATE)) note.delete([id, rev]);\n", "", 'e2e', 'notele vechi nu pleacă')
o('E03', B, "  return noteazaSalvarea(id, acum, prefix, { rev: doc.rev, actiune });", "  return noteazaSalvarea(id, acum, prefix, { rev: doc.rev, actiune: null });", 'e2e', 'acțiunea nu ajunge în notă')
o('E04', B, "  return noteazaSalvarea(id, acum, prefix, { rev: doc.rev, actiune });", "  return noteazaSalvarea(id, acum, prefix, { rev: doc.rev - 1, actiune });", 'e2e', 'nota, pe revizia dinainte')
o('E05', B, "      if (esteNotaVersiune(n)) note.set(revizia(k), n);", "      note.set(revizia(k), n as NotaVersiune);", 'e2e', 'o notă stricată ajunge în fereastră')
o('E06', B, "      note.put(notaVersiune(acum, versiune.actiune), [id, versiune.rev]);", "      note.put(notaVersiune(0, versiune.actiune), [id, versiune.rev]);", 'e2e', 'nota n-are clipa salvării')
o('E07', B, "    tx.objectStore(PROIECTE).delete(id);\n    tx.objectStore(VERSIUNI).delete(versiunile(id));", "    tx.objectStore(PROIECTE).delete(id);", 'e2e', 'un proiect șters de tot își lasă notele')
o('E08', B, "    const v: unknown = await cerere(db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).get([id, rev]));\n    return typeof v === 'string' ? v : null;",
  "    const c = await cerere(db.transaction(VERSIUNI, 'readonly').objectStore(VERSIUNI).openCursor(versiunile(id), 'prev'));\n    return c && typeof c.value === 'string' && rev >= 0 ? c.value : null;", 'e2e',
  'orice versiune cerută dă textul celei de acum')
o('E09', F, "  if (text === null) return { ok: false, motiv: 'lipsa' };\n  const d = await documentDinText(text);", "  const d = await documentDinText(text ?? '');", 'e2e',
  'o versiune care nu mai e păstrată ajunge la ușă (alt refuz)')
o('E10', F, "  if (!d.ok) return { ok: false, motiv: 'document', detaliu: d.motiv };\n  return { ok: true, proiect: await proiectDinDocument(text, d.doc, nume, prefix, acum) };",
  "  if (!d.ok) return { ok: false, motiv: 'lipsa' };\n  return { ok: true, proiect: await proiectDinDocument(text, d.doc, nume, prefix, acum) };", 'e2e', 'refuzul ușii, spus „nu mai e păstrată”')
o('E11', P, "                          {aici ? <button type=\"button\" data-buton=\"versiuni\" aria-expanded={versiuni !== null} onClick={arataVersiunile}>{t('proiecte.versiuni')}</button> : null}",
  "                          <button type=\"button\" data-buton=\"versiuni\" aria-expanded={versiuni !== null} onClick={arataVersiunile}>{t('proiecte.versiuni')}</button>", 'e2e',
  'butonul „Versiunile”, pe fiecare proiect')
o('E12', P, "                            {v.curenta ? null : (\n                              <button", "                            {false ? null : (\n                              <button", 'e2e',
  '„cea de acum” se poate deschide și ea alături')
o('E13', P, "    deschideVersiunea(idProiect, rev, numeIncaput(din, ` ${t('proiecte.versiuni.nume', { rev })}`), prefix).then((r) => {", "    deschideVersiunea(idProiect, rev, din, prefix).then((r) => {", 'e2e',
  'proiectul nou n-are versiunea în nume')
o('E14', P, "      return reciteste().then(() => { setStare(t('proiecte.versiuni.adusa', { rev, nume: r.proiect.nume, din })); });",
  "      return Promise.resolve().then(() => { setStare(t('proiecte.versiuni.adusa', { rev, nume: r.proiect.nume, din })); });", 'e2e', 'lista nu se recitește după deschiderea unei versiuni')
# 3.Bs (23.12): mutată pe codul de azi (c03286167: `curata` golește și starea fișierului schimbat pe disc și ciocnirea)
o('E15', P, "setIntrebare(null); setFisier(null); setVersiuni(null); setSchimbat(null);", "setIntrebare(null); setFisier(null); setSchimbat(null);", 'e2e', 'panoul versiunilor nu se mai închide')
o('E16', P, "                              {v.la === null ? null : <time dateTime={new Date(v.la).toISOString()}>{candVersiune.format(v.la)}</time>}",
  "                              {v.la === null ? null : <time dateTime={new Date().toISOString()}>{candVersiune.format(v.la)}</time>}", 'e2e', 'clipa din pagină e a deschiderii ferestrei')
o('E17', P, "                {versiuni.length === 0 ? <p data-versiuni-gol=\"\">{t('proiecte.versiuni.gol')}</p> : (", "                {false ? <p data-versiuni-gol=\"\">{t('proiecte.versiuni.gol')}</p> : (", 'e2e',
  'un proiect fără versiuni nu o spune')
o('E18', P, "                        const actiune = v.actiune === null ? null : numeActiune(v.actiune);", "                        const actiune = v.actiune;", 'e2e', 'acțiunea se arată cu id-ul ei')
o('E19', P, "        setEroare(t(`proiecte.versiuni.refuz.${r.motiv}`, { rev, detaliu: r.detaliu ?? '' }));\n        return undefined;",
  "        setEroare(t(`proiecte.versiuni.refuz.${r.motiv}`, { rev, detaliu: r.detaliu ?? '' }));\n        return reciteste().then(() => { setStare(t('proiecte.versiuni.adusa', { rev, nume: din, din })); });", 'e2e',
  'un refuz e spus și ca reușită')
o('E20', A, "    scrie: (h) => { curenta.current = { ...curenta.current, istoric: h }; actiuneScrisa.current = actiuneInCurs(); setIstoric(h); },",
  "    scrie: (h) => { curenta.current = { ...curenta.current, istoric: h }; setIstoric(h); },", 'e2e', 'acțiunea care scrie documentul nu se ține minte')
o('E21', A, "    return e === undefined ? null : t(e);", "    return e === undefined ? null : id;", 'e2e', 'numele acțiunii e id-ul ei')
o('E22', A, "dupaSalvare(idProiect, Date.now(), t('proiecte.prefix'), doc, indexActiva, actiune)", "dupaSalvare(idProiect, Date.now(), t('proiecte.prefix'), doc, indexActiva)", 'e2e',
  'acțiunea nu pleacă spre notă')
o('E23', P, "    if (!deschise) void asteaptaSalvarea()", "    void asteaptaSalvarea()", 'e2e', 'a doua apăsare pe „Versiunile” nu le închide')
# Nepuse, fiindcă proba lor ar ține de ceas: fereastra care n-ar aștepta salvarea și nota ei înaintea listei (în probă,
# salvarea și nota sunt gata cu mult înaintea clicului).

SETURI = {'unit': ['test/unit/proiecte.versiuni.test.ts']}
E2E = ['test/e2e/proiecte.versiuni.spec.ts']
