# Otrăvurile feliei 10.4↑j (previzualizarea vie la scalare și rotire, cu cotele; ADR 0330, cererile owner-ului din
# 29.11.2026), alese de autor. Documentul provizoriu al gestului și setarea pânzei au setul „unit”; legarea în mânere, în
# stratul cotelor și în fereastra Setări, setul „e2e” (build înaintea fiecărei otrăvi).
# Nerulate: instanțele înlocuite pe toate foile, nu doar pe cea activă (id-urile instanțelor sunt unice în document:
# echivalentă); opțiunea colțurilor rotunjite nedusă în previzualizare (cere o formă cu colțuri rotunjite și lista din bară);
# curățarea previzualizării la plecarea mânerelor în mijlocul gestului (nu se poate ajunge acolo din interfață: gestul ține
# indicatorul).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


T = 'src/model/transformare.ts'
P = 'src/app/setariPanza.ts'
E = 'src/app/Editare.tsx'
F = 'src/app/Setari.tsx'

o('U01', T, "    piese: piese.size === 0 ? doc.piese : doc.piese.map((x) => piese.get(x.id) ?? x),", "    piese: doc.piese.map((x) => piese.get(x.id) ?? x),", 'unit',
  'piesele, copiate și când nu s-a schimbat niciuna')
o('U02', T, "doc.piese.map((x) => piese.get(x.id) ?? x),", "doc.piese.map((x) => x),", 'unit', 'piesele scalate nu ajung în documentul provizoriu')
o('U03', T, "(k === indexFoaie ? instante.get(i.id) : undefined) ?? noi.get(i.id) ?? i) };", "noi.get(i.id) ?? i) };", 'unit', 'instanțele transformate nu ajung în documentul provizoriu')
o('U04', T, "  if (!doc.foi[indexFoaie] || (r.instante.length === 0 && r.piese.length === 0 && placute.length === 0)) return doc;\n", "", 'unit',
  'un rezultat fără nimic copiază documentul')
o('U05', T, "      if (k !== indexFoaie && alte.length === 0) return f;", "      if (alte.length === 0) return f;", 'unit', 'foaia activă rămâne neschimbată când n-are plăcuțe')
o('U06', T, "  if (!doc.foi[indexFoaie] || (r.instante.length === 0", "  if ((r.instante.length === 0", 'unit', 'o foaie care nu există nu mai dă documentul primit')
o('U07', P, "export const SETARI_PANZA_IMPLICITE: SetariPanza = { previzualizare: true };", "export const SETARI_PANZA_IMPLICITE: SetariPanza = { previzualizare: false };", 'unit',
  'previzualizarea, oprită implicit')
o('U08', P, "typeof o['previzualizare'] === 'boolean' ? o['previzualizare'] : SETARI_PANZA_IMPLICITE.previzualizare", "Boolean(o['previzualizare'])", 'unit',
  'un câmp lipsă sau de alt fel nu ia implicitul')
o('U09', P, "JSON.stringify({ v: 1, ...s });", "JSON.stringify({ ...s });", 'unit', 'textul ținut n-are versiune')

# 3.Bs (23.12): E01 și E02 mutate pe codul de azi (6fe775d1b: după `onPrevizualizare` vine acum `spuneRefuz`, nu `/>`).
o('E01', E, "onPrevizualizare={previzualizareVie ? setDocPreviz : null} spuneRefuz", "onPrevizualizare={setDocPreviz} spuneRefuz", 'e2e', 'setarea oprită nu oprește previzualizarea')
o('E02', E, "onPrevizualizare={previzualizareVie ? setDocPreviz : null} spuneRefuz", "onPrevizualizare={null} spuneRefuz", 'e2e', 'previzualizarea nu pornește niciodată')
o('E03', E, "<StratCote doc={docPreviz ?? doc} indexFoaie", "<StratCote doc={doc} indexFoaie", 'e2e', 'cotele nu urmează gestul')
o('E04', E, "    if (!gest) {\n      onPrevizualizare(null);\n      return undefined;\n    }", "    if (!gest) return undefined;", 'e2e',
  'previzualizarea rămâne după Escape și după eliberare')
o('E05', E, "    return f.instante.filter((i) => alese.has(i.id)).flatMap((i) => {", "    return f.instante.flatMap((i) => {", 'e2e', 'se previzualizează toate formele foii, nu doar cele alese')
o('E06', E, "      onPrevizualizare(r.ok ? documentTransformat(doc, indexFoaie, r) : null);", "      onPrevizualizare(r.ok ? doc : null);", 'e2e',
  'previzualizarea arată documentul netransformat')
o('E07', F, "valoare={s.previzualizare} la={(x) => { schimbaSetariPanza({ ...s, previzualizare: x }); }} />", "valoare={s.previzualizare} la={() => undefined} />", 'e2e',
  'bifa din Setări nu schimbă nimic')
o('E08', F, "          {aleasa === 'panza' ? <SectiunePanza /> : null}\n", "", 'e2e', 'secțiunea Pânza nu se arată')

SETURI = {
    'unit': ['test/unit/transformare.previzualizare.test.ts', 'test/unit/setari.panza.test.ts'],
}
E2E = ['test/e2e/transformare.previzualizare.spec.ts']
