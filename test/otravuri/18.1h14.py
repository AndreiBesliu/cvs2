# Lista de otrăvuri a feliei 18.1↑h-14 (postul scrie pe octeți, ADR 0324), 12.12.2026, alese de autor: scriitorul de octeți
# (capătul liniei, granițele dintre bucăți, lipirea finală, semnul ASCII, lungimea în octeți), postul (tăierile unui bloc
# scrise pe loc, liniile mișcărilor, o parte doar din blocuri pe scule, banca), exportul (refuzul din afara ASCII), începutul
# din octeți și comentariile scoase pe octeți. Fiecare trebuie prinsă de `post.amprente.test.ts` (amprentele de dinainte de
# felie), `post.octeti.test.ts`, `ir.blocuri.test.ts` sau probele exportului. Plus un martor, care nu schimbă nimic și trebuie să
# scape. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


OC = 'src/post/octeti.ts'
PO = 'src/post/post.ts'
EX = 'src/post/export.ts'
IN = 'src/post/inceput.ts'
FO = 'src/post/foi.ts'

o('Q00', OC, "/** Bucata cea mai mare: programele mari cresc în bucăți de 1 MiB, cele mici rămân mici. */",
  "/** Bucata cea mai mare: programele mari cresc în bucăți de 1 MiB, cele mici rămân mici (martor). */",
  'post', 'martorul (trebuie să scape)')
o('Q01', OC, "    this.octet(NL);\n    this.linii++;", "    this.linii++;", 'post', 'capătul liniei lipsește')
o('Q02', OC, "        if (p === b.length) { this.pus = p; this.bucataNoua(); b = this.bucata; p = 0; }",
  "        if (p === b.length) { this.pus = p; this.bucataNoua(); b = this.bucata; }", 'post',
  'la granița unei bucăți, scrierea nu pornește de la începutul celei noi')
o('Q03', OC, "    rez.set(this.bucata.subarray(0, this.pus), o);", "    rez.set(this.bucata.subarray(0, Math.max(0, this.pus - 1)), o);", 'post',
  'lipirea finală pierde ultimul octet al ultimei bucăți')
o('Q04', OC, "      this.ascii = false;\n", "", 'post', 'o linie cu diacritice nu notează programul (exportul l-ar da)')
o('Q05', OC, "      if (linie.charCodeAt(i) > 0x7f) return CODOR.encode(linie).length;",
  "      if (linie.charCodeAt(i) > 0x7f) return linie.length;", 'post', 'lungimea liniei în caractere, nu în octeți')
o('Q06', OC, "      this.octeti += linie.length;", "", 'post', 'numărătoarea octeților sare liniile ASCII (tabloul final, prea scurt)')
o('Q07', OC, "    capat = i + 1;\n    linii++;", "    capat = i;\n    linii++;", 'post', 'primele linii: fără capătul ultimei')
o('Q08', PO, "        laBloc.X = puncte[3 * q]!; laBloc.Y = puncte[3 * q + 1]!; laBloc.Z = puncte[3 * q + 2]!;",
  "        laBloc.X = puncte[3 * q + 1]!; laBloc.Y = puncte[3 * q]!; laBloc.Z = puncte[3 * q + 2]!;", 'post',
  'tăierile unui bloc: X și Y schimbate')
o('Q09', PO, "        if (c) adauga(`G1${c}${avans(avansuri[q]!)}`);", "        if (c) adauga(`G1${c}${avans(avansuri[0]!)}`);", 'post',
  'tăierile unui bloc: avansul primei tăieri pe tot blocul')
o('Q10', PO, "      for (let q = 0; q < avansuri.length; q++) {\n        liniiMiscari.push(scriitor.linii);",
  "      for (let q = 0; q < avansuri.length; q++) {", 'post', 'tăierile unui bloc nu-și pun linia (liniile mișcărilor, decalate)')
o('Q11', PO, "const taie = (m: Miscare): boolean => m.tip === 'taiere' || m.tip === 'arc' || (m.tip === 'taieri' && m.avansuri.length > 0);",
  "const taie = (m: Miscare): boolean => m.tip === 'taiere' || m.tip === 'arc';", 'post',
  'pe scule, o parte doar din blocuri nu e fișier (și după bancă, axul nu pornește)')
o('Q12', PO, "  const linii = scriitor.linii, ascii = scriitor.ascii;", "  const linii = scriitor.linii, ascii = true;", 'post',
  'postul spune ASCII și pentru o linie cu diacritice')
o('Q13', EX, "  if (!r.ascii) return null;\n", "", 'post', 'exportul dă un program cu caractere din afara ASCII')
o('Q14', IN, "  return { ...i, restul: p.linii - i.linii.length };", "  return i;", 'inceput',
  'începutul din octeți: restul numărat doar în primele linii')
o('Q15', FO, "      while (i + 1 < o.length && o[i + 1] !== NL) i++;", "      while (i + 1 < o.length) i++;", 'foi',
  'comentariul cu `;` mănâncă și liniile de după')
o('Q16', FO, "      if (j < o.length && o[j] === PI) { i = j; continue; }", "      i = j; continue;", 'foi',
  'o paranteză neînchisă pe rândul ei se scoate până la capăt')

SETURI = {
    'post': ['test/unit/post.amprente.test.ts', 'test/unit/post.octeti.test.ts', 'test/unit/ir.blocuri.test.ts'],
    'inceput': ['test/unit/export.inceput.test.ts'],
    'foi': ['test/unit/export.foi.test.ts'],
}
