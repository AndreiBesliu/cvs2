# Otrăvurile feliei 15.C↑b-2 (fișierul `.cvs2` în fereastra „Proiectele”; ADR 0370 §3, §4), alese de autor: strângerea
# resurselor și scrierea fișierului, deschiderea lui (ușa, resursele în bazele lor, proiectul nou), panoul și refuzurile.
# Totul în browser: setul „e2e” (build înaintea fiecărei otrăvi). Formatul: `test/otravuri/15.C-b1.py`.
# E08 (fișierul proiectului filei, fără să aștepte salvarea) e practic echivalentă în probe: salvarea ține câteva
# milisecunde și s-a încheiat mereu până la clic; garda rămâne, ca la „Duplică”.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/app/proiectFisier.ts'
B = 'src/app/proiecteBaza.ts'
P = 'src/app/Proiectele.tsx'

# Salvarea.
o('E01', A, "  for (const harta of hartiDinTexte([text])) {", "  for (const harta of [] as string[]) {", 'e2e', 'reliefurile nu intră în fișier')
o('E02', A, "      if (o) resurse.push({ fel: 'dala', amprenta: dala, octeti: o });\n      else altundeva(dala);", '      if (!o) altundeva(dala);', 'e2e', 'dalele reliefului nu intră în fișier')
o('E03', A, "    if (i) resurse.push({ fel: 'imagine', amprenta: sursa, octeti: new Uint8Array(await i.octeti.arrayBuffer()), tip: i.tip, latimePx: i.latimePx, inaltimePx: i.inaltimePx });\n    else altundeva(sursa);",
  '    if (!i) altundeva(sursa);', 'e2e', 'imaginile nu intră în fișier')
o('E04', A, "    document: v.text, resurse, miniatura: p?.miniatura ?? null,", "    document: v.text, resurse, miniatura: null,", 'e2e', 'miniatura nu intră în fișier')
o('E05', A, "    document: v.text, resurse, miniatura: p?.miniatura ?? null,", "    document: JSON.stringify(JSON.parse(v.text), null, 1), resurse, miniatura: p?.miniatura ?? null,", 'e2e',
  'documentul din fișier, rescris cu spații (alți octeți decât ai browserului)')
o('E06', A, '    nume: p?.nume ?? prefix, data: new Date().toISOString()', '    nume: prefix, data: new Date().toISOString()', 'e2e', 'fișierul nu poartă numele proiectului')
# 3.Bs (23.12): mutată pe codul de azi (c03286167: „Salvează” desface `fisier` în `{ p, f, fara }`; descărcarea, fără ferestrele browserului)
o('E07', P, '      descarca(f.nume, (fara ? null : f.cu) ?? f.fara);', '      descarca(f.nume, f.cu ?? f.fara);', 'e2e', 'bifa „Fără imagini și reliefuri” nu schimbă fișierul')
o('E08', P, "    void (p.id === idProiect ? asteaptaSalvarea().catch(() => undefined) : Promise.resolve())\n      .then(() => pregatesteFisier(p.id, prefix))",
  "    void Promise.resolve()\n      .then(() => pregatesteFisier(p.id, prefix))", 'e2e', 'fișierul proiectului filei, fără să aștepte salvarea')
o('E09', P, "                {fisier.f.resurse > 0 ? (", "                {fisier.f.resurse < 0 ? (", 'e2e', 'panoul nu mai arată cele două mărimi și bifa')
o('E10', P, "                  <button type=\"button\" data-buton=\"fisier-renunta\" onClick={() => { setFisier(null); }}>", "                  <button type=\"button\" data-buton=\"fisier-renunta\" onClick={() => undefined}>", 'e2e',
  '„Renunță” nu închide panoul')
# Deschiderea.
# 3.Bs (23.12): mutată pe codul de azi (f32f476c5: resursele se pun prin `punResursele`, comun cu proiectele din cont)
o('E11', A, "  if (!d.ok) return { ok: false, motiv: 'document', detaliu: d.motiv };\n  await punResursele(f.resurse);", "  await punResursele(f.resurse);", 'e2e', 'un document refuzat de ușă intră în listă')
o('E12', A, "    if (r.fel === 'imagine') await pastreazaImaginea(new Uint8Array(r.octeti), r.tip, r.latimePx, r.inaltimePx);\n    else if (r.fel === 'harta') {",
  "    if (r.fel === 'harta') {", 'e2e', 'imaginile din fișier nu ajung în browser')
o('E13', A, "      await pastreazaStrat({ text, amprenta: r.amprenta }, ale);\n", "", 'e2e', 'reliefurile din fișier nu ajung în browser')
o('E14', A, "        if (o) ale[a] = new Uint8Array(o);\n", "", 'e2e', 'harta reliefului e păstrată fără dalele ei')
o('E15', A, "    if (r.fel === 'imagine') await pastreazaImaginea(new Uint8Array(r.octeti), r.tip, r.latimePx, r.inaltimePx);",
  "    if (r.fel === 'imagine') await pastreazaImaginea(new Uint8Array(r.octeti), r.tip, r.inaltimePx, r.latimePx);", 'e2e', 'imaginea păstrată, cu lățimea și înălțimea pe dos')
o('E16', A, "  const proiect = await proiectDinDocument(f.document, d.doc, f.manifest.nume, prefix, acum);", "  const proiect = await proiectDinDocument(f.document, d.doc, '', prefix, acum);", 'e2e',
  'proiectul adus nu poartă numele din fișier')
# 3.Bs (23.12): mutată pe codul de azi (c03286167: rezultatul are și felul fișierului și versiunea)
o('E17', A, "  return { ok: true, proiect, faraResurse: f.manifest.faraResurse, lipsa: f.lipsa.length, fel: 'cvs2'", "  return { ok: true, proiect, faraResurse: false, lipsa: f.lipsa.length, fel: 'cvs2'", 'e2e',
  'fișierul fără resurse nu e spus')
o('E18', B, "    tx.objectStore(VERSIUNI).put(text, [p.id, doc.rev]);\n", "", 'e2e', 'proiectul adus n-are documentul')
o('E19', B, "  await tineMiniatura(p.id, doc, 0, prefix, idb);\n  return (await citesteLista(prefix, null, idb)).find((x) => x.id === p.id) ?? p;", "  return (await citesteLista(prefix, null, idb)).find((x) => x.id === p.id) ?? p;", 'e2e',
  'proiectul adus n-are desen pe cartonaș')
o('E20', P, "        setEroare(t(`proiecte.fisier.refuz.${r.motiv}`, { fisier: fis.name, detaliu: r.detaliu ?? '' }));\n        return undefined;",
  "        return undefined;", 'e2e', 'refuzul nu e spus')
# 3.Bs (23.12): mutată pe codul de azi (c03286167: recitirea vine după legarea fișierului, `.then(reciteste)`)
o('E21', P, ".then(reciteste).then(() => {\n        const nume = r.proiect.nume;", ".then(() => {\n        const nume = r.proiect.nume;", 'e2e', 'lista nu se recitește după un fișier adus')
o('E22', P, "    curata();\n    fis.arrayBuffer()", "    fis.arrayBuffer()", 'e2e', 'eroarea de dinainte rămâne după un fișier bun')
# Fișierul lăsat pe planșă.
o('E23', 'src/app/App.tsx', "    if (/\\.cvs2$/i.test(fisiere[0].name)) {", "    if (/\\.cvs3$/i.test(fisiere[0].name)) {", 'e2e', 'un .cvs2 lăsat pe planșă pornește importul de vectori')
o('E24', P, "              <button type=\"button\" data-buton=\"lasat-renunta\" onClick={() => { setLasat(null); }}>", "              <button type=\"button\" data-buton=\"lasat-renunta\" onClick={() => { setLasat(null); aduFisierul(lasat); }}>", 'e2e',
  '„Renunță” la întrebare aduce totuși fișierul')
# 3.Bs (23.12): mutată pe codul de azi (c03286167: închiderea golește și cererea ferestrei, `setCerereProiecte(null)`)
o('E25', 'src/app/App.tsx', "onInchide={() => { setProiecte(false); setFisierProiect(null); setCerereProiecte(null); }}", "onInchide={() => { setProiecte(false); setCerereProiecte(null); }}", 'e2e', 'fereastra redeschisă de mână întreabă din nou de fișierul vechi')
o('E26', P, "  const [lasat, setLasat] = useState<File | null>(fisierLasat ?? null);", "  const [lasat, setLasat] = useState<File | null>(null);", 'e2e', 'fereastra nu întreabă de fișierul lăsat')

SETURI = {}
E2E = ['test/e2e/proiecte.fisier.spec.ts']
