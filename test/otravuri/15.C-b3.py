# Otrăvurile feliei 15.C↑b-3 (documentul simplu, `.json`, și cel comprimat, `.json.gz`, deschise ca proiecte; ADR 0370 §3),
# alese de autor: felul fișierului și numele proiectului (setul „unit”), deschiderea (setul „e2e”).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/app/fisierCvs2.ts'
A = 'src/app/proiectFisier.ts'

o('U01', F, "  if (octeti.length >= 4 && octeti[0] === 0x50 && octeti[1] === 0x4b && octeti[2] === 0x03 && octeti[3] === 0x04) return 'cvs2';",
  "  if (octeti[0] === 0x50 && octeti[1] === 0x4b) return 'cvs2';", 'unit', 'doi octeți „PK” trec drept arhivă')
o('U02', F, "  if (octeti.length >= 2 && octeti[0] === 0x1f && octeti[1] === 0x8b) return 'gzip';\n", "", 'unit', 'gzip-ul nu e recunoscut')
o('U03', F, "  if (octeti.length >= 4 && octeti[0] === 0x50 && octeti[1] === 0x4b && octeti[2] === 0x03 && octeti[3] === 0x04) return 'cvs2';\n", "", 'unit',
  'arhiva nu e recunoscută')
o('U04', F, "  return fisier.replace(/\\.gz$/i, '').replace(/\\.json$/i, '');", "  return fisier.replace(/\\.gz$/, '').replace(/\\.json$/, '');", 'unit', 'extensiile cu majuscule rămân în nume')
o('U05', F, "  return fisier.replace(/\\.gz$/i, '').replace(/\\.json$/i, '');", "  return fisier.replace(/\\.json$/i, '');", 'unit', '„.gz” rămâne în nume')
o('U06', F, "  return fisier.replace(/\\.gz$/i, '').replace(/\\.json$/i, '');", "  return fisier.replace(/\\..*$/, '');", 'unit', 'numele e tăiat la primul punct')

o('E01', A, "  if (fel !== 'cvs2') return deschideDocumentul(octeti, fel === 'gzip', fisier, prefix, acum);\n", "", 'e2e', 'documentul simplu e refuzat ca „nu e o arhivă”')
o('E02', A, "  if (fel !== 'cvs2') return deschideDocumentul(octeti, fel === 'gzip', fisier, prefix, acum);", "  if (fel !== 'cvs2') return deschideDocumentul(octeti, false, fisier, prefix, acum);", 'e2e',
  'documentul comprimat nu se dezarhivează')
o('E03', A, "  if (text === null || !text.trimStart().startsWith('{')) return { ok: false, motiv: 'nu-e-arhiva' };",
  "  if (text === null) return { ok: false, motiv: 'nu-e-arhiva' };", 'e2e', 'un JSON care nu e obiect ajunge la ușă (alt refuz)')
o('E04', A, "  const proiect = await proiectDinDocument(text, d.doc, numeDinFisier(fisier), prefix, acum);", "  const proiect = await proiectDinDocument(text, d.doc, fisier, prefix, acum);", 'e2e',
  'proiectul poartă numele fișierului cu extensie')
o('E05', A, "  const d = await documentDinText(text);\n  if (!d.ok) return { ok: false, motiv: 'document', detaliu: d.motiv };\n  const proiect = await proiectDinDocument(text, d.doc, numeDinFisier(fisier), prefix, acum);",
  "  const d = await documentDinText(text);\n  if (!d.ok) return { ok: false, motiv: 'nu-e-arhiva' };\n  const proiect = await proiectDinDocument(text, d.doc, numeDinFisier(fisier), prefix, acum);", 'e2e',
  'refuzul ușii, spus „nu e un fișier de proiect”')
o('E06', A, "  } catch {\n    return null;\n  }\n  const out = new Uint8Array(n);", "  } catch {\n    return new Uint8Array(0);\n  }\n  const out = new Uint8Array(n);", 'e2e',
  'un gzip stricat nu e spus (text gol)')

SETURI = {'unit': ['test/unit/fisierCvs2.test.ts']}
E2E = ['test/e2e/proiecte.fisier.spec.ts']
