# Lista de otrăvuri a feliei 3.Bx (auditul din 21.12, felia 8: plafoanele ușilor de import 2D), 26.12.2026, aleasă de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit. Fără e2e: textele și ușile
# sunt judecate din probele unitare.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CP = 'src/io/capete.ts'
LG = 'src/io/legareImport.ts'
PD = 'src/io/pdfObiecte.ts'
WF = 'src/text/woff.ts'
TF = 'src/trasare/tiff.ts'
DX = 'src/io/dxf.ts'
FT = 'src/text/font.ts'
EP = 'src/io/eps.ts'
ZP = 'src/io/scrieZip.ts'

# ── Legarea capetelor ────────────────────────────────────────────────────────────────────────────────────────────────
o('C01', CP, "          if (radacina(b.membri[0] as number) === radacina(j)) continue;\n", '', 'leg',
  'bucata deja în grupul capătului se cercetează iar: pătratic la rozetă')
o('C02', CP, 'const fx = Math.floor((2 * p.x) / tol), fy = Math.floor((2 * p.y) / tol);', 'const fx = Math.floor(p.x / (2 * tol)), fy = Math.floor(p.y / (2 * tol));', 'leg',
  'bucăți de 2·tol: capetele unei bucăți nu mai sunt sigur în același grup, saltul pierde legături')
o('C03', CP, '      for (let dy = -1; dy <= 1; dy++) {', '      for (let dy = 0; dy <= 1; dy++) {', 'leg',
  'celula de sub nu se mai caută: capete apropiate nu se mai leagă')
o('C04', CP, 'celule.get(`${k}\\n${cx + dx},${cy + dy}`)', 'celule.get(`\\n${cx + dx},${cy + dy}`)', 'leg',
  'cheia (stratul) pierdută la căutare: capetele nu se mai găsesc')
o('C05', LG, 'const grupuri = grupeazaCapete(2 * n, capat, tol, strat);', "const grupuri = grupeazaCapete(2 * n, capat, tol, () => '');", 'leg',
  'PDF: capetele din straturi diferite se leagă între ele')
o('C06', CP, "          if (Math.hypot(Math.max(b.minX - p.x, 0, p.x - b.maxX), Math.max(b.minY - p.y, 0, p.y - b.maxY)) > tol) continue;\n", '', 'leg',
  'cutia bucății nu se mai judecă: două rozete alăturate sunt pătratice')
o('C07', CP, "      b.minX = Math.min(b.minX, p.x); b.maxX = Math.max(b.maxX, p.x);\n", '', 'leg', 'cutia bucății nu crește pe X: capete din ea se pierd')
# ── PDF ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('P01', PD, '    if (start + k > this.plafon) throw', '    if (start + k > this.plafon + 1) throw', 'pdf', 'plafonul fluxului e cu un octet mai mare')
o('P02', PD, '    if (start + k > this.plafon) throw', '    if (start + k >= this.plafon) throw', 'pdf', 'fluxul exact cât plafonul e refuzat')
o('P03', PD, 'export function lzw(date: Uint8Array, early = 1, plafon: number = PLAFON_DECODARE.flux)', 'export function lzw(date: Uint8Array, early = 1, plafon: number = Infinity)', 'pdf',
  'LZW fără plafon implicit: sute de MB scrise înainte de refuz')
o('P04', PD, 'export function runLength(date: Uint8Array, plafon: number = PLAFON_DECODARE.flux)', 'export function runLength(date: Uint8Array, plafon: number = Infinity)', 'pdf',
  'RunLength fără plafon implicit')
# ── WOFF și TIFF ─────────────────────────────────────────────────────────────────────────────────────────────────────
o('W01', WF, '    if (total + value.length > lungime) {', '    if (total + value.length > Infinity) {', 'woff',
  'tabelul nu se mai oprește la lungimea declarată: eroare de alt fel, după dezarhivare')
o('W02', WF, "    if (declarat > PLAFON_WOFF) throw new FontStricat('fontul despachetat e prea mare');\n", '', 'woff',
  'suma declarată nu se mai judecă')
o('T01', TF, 'laMarime(await inflate(d, n), n)', "laMarime(new Uint8Array(await new Response(new Blob([new Uint8Array(d)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), n)", 'tiff',
  'Deflate dezarhivat întreg înainte de tăiat')
o('T02', TF, 'if (W > LATURA_MAXIMA || H > LATURA_MAXIMA)', 'if (H > LATURA_MAXIMA)', 'tiff', 'lățimea fără plafon')
o('T03', TF, 'if (W > LATURA_MAXIMA || H > LATURA_MAXIMA)', 'if (W > LATURA_MAXIMA)', 'tiff', 'înălțimea fără plafon')
o('T04', TF, 'if (spp > ESANTIOANE_MAXIME)', 'if (spp > 65535)', 'tiff', 'eșantioane pe pixel fără plafon')
o('T05', TF, 'if (tw > LATURA_MAXIMA || th > LATURA_MAXIMA)', 'if (false)', 'tiff', 'placa fără plafon de latură')
o('T06', TF, 'if (rand > BUCATA_MAXIMA)', 'if (false)', 'tiff', 'rândul de benzi de gigaocteți se alocă')
# 3.Bx-2 (recenzia): rândul întreg, o singură alocare, placa tăiată la imagine.
o('T07', TF, 'const rand = planuri * peRand * Math.min(th, H) * pr;', 'const rand = Math.min(th, H) * pr;', 'tiff', 'doar o bucată judecată: planurile trec de 1 GB')
o('T08', TF, 'const rand = planuri * peRand * Math.min(th, H) * pr;', 'const rand = planuri * peRand * th * pr;', 'tiff', 'placa înaltă pe o imagine mică e refuzată')
o('T09', TF, '    if (done) return out;', '    if (done) return out.subarray(0, total);', 'tiff', 'bandă scurtă: a doua alocare de mărimea ei')
o('T10', TF, 'ty * peRand + tx, randuri));', 'ty * peRand + tx, placi ? th : randuri));', 'tiff', 'placa întreagă desfăcută')
# Paza pe o lungime și rotunjirea fără biți se acoperă una pe alta (fiecare singură e echivalentă), deci otrava le scoate
# pe amândouă: defectul recenziei.
o('W03', WF, "    if (lungime > PLAFON_WOFF) throw new FontStricat(`tabelul ${k} declară ${lungime} octeți: fontul despachetat e prea mare`);\n    declarat += Math.ceil(lungime / 4) * 4;",
  '    declarat += (lungime + 3) & ~3;', 'woff', 'lungimea uriașă trece de rotunjirea pe 32 de biți și alocă')
# 3.Bx-2: PDF.
o('P06', PD, '    if (this.decodati > PLAFON_DECODARE.total) throw', '    if (this.decodati > 8 * PLAFON_DECODARE.total) throw', 'pdf', 'totalul fișierului de 8 ori mai mare')
PF = 'src/io/pdf.ts'
o('P08', PF, '    w.formeDecodate.set(f, date);\n', '', 'pdf', 'fiecare Do decodează din nou')
# ── DXF ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('D01', DX, '  if (bloc.entitati.length === 0) return;\n', '', 'dxf', 'blocul gol cu 10^18 celule se parcurge')
# ── Fontul compus ────────────────────────────────────────────────────────────────────────────────────────────────────
o('F01', FT, 'const PUNCTE_GLIFA = 65_535;', 'const PUNCTE_GLIFA = 65_536;', 'font', 'plafonul cu un punct mai sus')
o('F02', FT, 'const PUNCTE_GLIFA = 65_535;', 'const PUNCTE_GLIFA = 32_767;', 'font', 'plafonul sub o glifă care încape')
o('F03', FT, '        for (const q of nou) toate.push(q);\n', '', 'font', 'punctele de potrivire nu se mai țin: glifele puse pe puncte dau eroare')
# ── EPS ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('E01', EP, "        this.numara(k);\n        this.pune(new Array<Val>(k).fill(null));", '        this.pune(new Array<Val>(k).fill(null));', 'eps', 'array nu se numără')
o('E02', EP, '        this.numara(k);\n        this.pune(new Sir(new Uint8Array(k)));', '        this.pune(new Sir(new Uint8Array(k)));', 'eps', 'string nu se numără')
o('E03', EP, '        this.numara(k);\n        const parte', '        const parte', 'eps', 'roll nu se numără')
o('E04', EP, '        this.numara(x);\n        // Fără', '        // Fără', 'eps', 'copy pe stivă nu se numără')
o('E05', EP, '          this.numara(sursa.length);\n', '', 'eps', 'copy de tablou nu se numără')
o('E06', EP, '      this.numara(this.stiva.length - i);\n', '', 'eps', 'marca (counttomark) nu se numără')
o('E07', EP, '        this.numara(el.length);\n', '', 'eps', 'aload nu se numără')
o('E08', EP, '        this.numara(a.length);\n', '', 'eps', 'astore nu se numără')
o('E09', EP, '        if (!(o instanceof Sir)) this.numara(n);\n', '', 'eps', 'getinterval nu se numără')
o('E10', EP, '    this.numara(p.corp.length);\n', '', 'eps', 'bind nu se numără')
o('E11', EP, "        if (a instanceof Sir) this.numara(a.b.length);\n        if (b instanceof Sir) this.numara(b.b.length);\n", '', 'eps', 'eq pe șiruri nu se numără')
o('E12', EP, '        if (a instanceof Sir && b instanceof Sir) this.numara(a.b.length + b.b.length);\n', '', 'eps', 'gt pe șiruri nu se numără')
o('E13', EP, 'const x = this.sir(v); this.numara(x.b.length); this.pune', 'const x = this.sir(v); this.pune', 'eps', 'cvn nu se numără')
o('E14', EP, '        this.numara(x instanceof Sir ? x.b.length : x instanceof Nume ? x.v.length : 0);\n', '', 'eps', 'cvs nu se numără')
o('E16', EP, '        if (sursa instanceof Fisier) this.numara(sursa.filtre.length);\n', '', 'eps', 'lanțul de filtre nu se numără')
o('E17', EP, "        if (this.dictionare.length >= DICTIONARE_MAXIME) throw new EroarePs('limitcheck: dictstack');\n", '', 'eps', 'stiva dicționarelor fără plafon')
o('E18', EP, "    if (c.subcai.length >= ELEMENTE_MAXIME) throw new EroarePs('limitcheck: cale');\n", '', 'eps', 'subcăile unei căi fără plafon')
o('E19', EP, '    this.numara(GREUTATE_SUBCALE * c.subcai.length + varfuri);\n', '', 'eps', 'copiile căii la gsave nu se numără')
o('E20', EP, '    const c = this.gs.cale;\n    this.numara(c.subcai.length);\n', '    const c = this.gs.cale;\n', 'eps', 'clip nu se numără')
o('E21', EP, 'const OPERATII_MAXIME = 20_000_000;', 'const OPERATII_MAXIME = 40_000_000;', 'eps', 'plafonul lucrului dublu')
o('E22', EP, '    this.operatii += cat;', '    this.operatii += 1;', 'eps', 'costul operațiilor mari nu se mai adună')
# 3.Bx-2: literalele din proceduri și căutările adânci.
o('E23', EP, '          this.numara();\n          this.pune(t);', '          this.pune(t);', 'eps', 'literalele din proceduri nu se numără')
o('E24', EP, '        if (n - i > CAUTARE_GRATUITA) this.numara(n - i - CAUTARE_GRATUITA);\n', '', 'eps', 'căutarea adâncă, găsită, nu se numără')
o('E25', EP, 'const CAUTARE_GRATUITA = 8;', 'const CAUTARE_GRATUITA = 100;', 'eps', 'toate căutările gratuite')
# 3.Bx-2: bugetul capetelor.
o('C08', CP, '            if (--buget.ramase < 0) return null;\n', '', 'leg', 'fără buget: aranjamentul advers e pătratic')
o('C09', CP, 'export const BUGET_CAPETE = { baza: 1_000_000, peCapat: 40 }', 'export const BUGET_CAPETE = { baza: 1_000_000, peCapat: 4_000 }', 'leg', 'buget de 100 de ori mai mare')
o('C10', CP, 'export const BUGET_CAPETE = { baza: 1_000_000, peCapat: 40 }', 'export const BUGET_CAPETE = { baza: 0, peCapat: 0 }', 'leg', 'fără buget deloc: nimic nu se mai leagă')
o('C11', LG, '  if (!grupuri) return { cai, legate: 0, rezultate: 0, inchise: 0, t: 0, sarit: true };', '  if (!grupuri) return { cai, legate: 0, rezultate: 0, inchise: 0, t: 0 };', 'leg', 'sărit fără să o spună')
o('C12', DX, "?? (n['legare-sarita']++, []);", "?? [];", 'leg', 'DXF: sărit fără avertisment')
# ── ZIP ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('Z01', ZP, "    v.setUint16(la + 2, n.some((c) => c > 0x7f) ? 0x0800 : 0, true); // numele e UTF-8\n", '', 'zip', 'bitul UTF-8 nu se mai pune')
o('Z02', ZP, "n.some((c) => c > 0x7f) ? 0x0800 : 0", 'true ? 0x0800 : 0', 'zip', 'bitul UTF-8 și la numele ASCII: alți octeți decât înainte')

# ── 3.Bx-3: PDF (conținut marcat, buget, niveluri, ASCII), EPS gsave, DXF pe fișier ──────────────────────────────────
PF = 'src/io/pdf.ts'
o('B01', PF, "  marcat.length = baza;\n", '', 'stare', 'forma lasă marcajele ei în stivă')
o('B02', PF, "const ascuns = (): boolean => marcat.length > 0 && !(marcat[marcat.length - 1] as Marcat).vizibil;", "const ascuns = (): boolean => marcat.some((x) => !x.vizibil);", 'stare', 'ascuns parcurge toată stiva la fiecare Do')
o('B03', PF, 'vizibil: x.vizibil && !ascuns(),', 'vizibil: x.vizibil,', 'stare', 'ascunsul de deasupra nu se moștenește')
o('B04', PF, 'strat: x.strat ?? strat() });', 'strat: x.strat });', 'stare', 'stratul de deasupra nu se moștenește')
o('B05', PD, "    this.buget?.consuma(COST_PDF.jeton + this.pos - de);", "    this.buget?.consuma(this.pos - de);", 'clasa', 'jetoanele nu costă')
o('B06', PF, "        doc.consuma(COST_PDF.do);\n", '', 'stare', 'Do nu mai intră în buget')
o('B07', PF, "        if (stiva.length >= NIVELURI_MAXIME.q) throw new PestePlafon('adancime');\n", '', 'stare', 'q fără plafon')
o('B08', PF, "    if (marcat.length >= NIVELURI_MAXIME.marcat) throw new PestePlafon('adancime');\n", '', 'stare', 'conținut marcat fără plafon')
o('B09', PF, "if (e instanceof PestePlafon) return { ok: false, cod: 'plafon', detaliu: e.detaliu,", "if (e instanceof PestePlafon) return { ok: false, cod: 'plafon', detaliu: 'varfuri',", 'stare', 'refuzul nivelurilor spus ca vârfuri')
o('B10', PF, "    date = null;\n    w.doc.marcheazaStricat(f);", "    date = null;", 'pdf', 'forma de nedecodat nu se numără')
o('B11', PD, "export function asciiHex(date: Uint8Array, plafon: number = PLAFON_DECODARE.flux): Uint8Array {\n  const out = new Iesire(plafon);", "export function asciiHex(date: Uint8Array, plafon: number = PLAFON_DECODARE.flux): Uint8Array {\n  const out = new Iesire(2 ** 40);", 'pdf', 'ASCIIHex fără plafon în ieșire')
o('B12', PD, "export function ascii85(date: Uint8Array, plafon: number = PLAFON_DECODARE.flux): Uint8Array {\n  const out = new Iesire(plafon);", "export function ascii85(date: Uint8Array, plafon: number = PLAFON_DECODARE.flux): Uint8Array {\n  const out = new Iesire(2 ** 40);", 'pdf', 'ASCII85 fără plafon în ieșire')
o('B13', PD, "return { date: pentruPastrat(date, f.date), codec, parametri: dpCodec };", "return { date, codec, parametri: dpCodec };", 'pdf', 'octeții decodați duc bufferul de lucru')
o('B14', PD, "if (!r.intreg) this.stricate.add(f);", "if (!r.intreg) this.stricate.add({ ...f } as Flux);", 'pdf', 'fluxul trunchiat numărat la fiecare decodare')
o('B15', EP, 'const GREUTATE_SUBCALE = 16;', 'const GREUTATE_SUBCALE = 1;', 'eps', 'subcalea copiată cât o operație')
o('B16', DX, "rez.push(...lanturi(grup, n, buget));", "rez.push(...lanturi(grup, n, bugetCapete(2 * grup.length)));", 'leg', 'buget pe strat')

# ── 3.Bx-4: regula bugetului și plafoanele de structură ──────────────────────────────────────────────────────────────
L = 'src/io/psLexic.ts'
o('G01', PD, "export const COST_PDF = { jeton: 16,", "export const COST_PDF = { jeton: 14,", 'clasa', 'jetonul cu 14')
o('G02', PD, "export const COST_PDF = { jeton: 16,", "export const COST_PDF = { jeton: 12,", 'clasa', 'jetonul cu 12')
o('G03', PD, "element: 64,", "element: 8,", 'clasa', 'elementele aproape gratis')
o('G05', PD, "treapta: 4096,", "treapta: 0,", 'clasa', 'treptele goale nu costă')
o('G06', PD, "if (filtre.length > PLAFON_STRUCTURA.filtre)", "if (filtre.length > 1000)", 'clasa', 'lanț de filtre fără plafon')
o('G07', PF, "        if (operanzi.length >= PLAFON_STRUCTURA.operanzi) throw new PdfPestePlafon('prea mulți operanzi', 'structura');\n", '', 'clasa', 'operanzii fără plafon')
o('G08', PD, "    if (cate >= PLAFON_STRUCTURA.elemente) throw new PdfPestePlafon('un tablou sau un dicționar prea mare', 'structura');\n", '', 'clasa', 'tablou fără plafon')
o('G09', PD, "    if (this.pos - start > PLAFON_STRUCTURA.jeton) throw new PdfPestePlafon('un jeton prea lung', 'structura');\n", '', 'clasa', 'cuvânt fără plafon')
o('G10', PD, "z - this.pos > PLAFON_STRUCTURA.jeton", "z - this.pos > Infinity", 'clasa', 'șir simplu fără plafon')
o('G11', PD, "    if (n > PLAFON_STRUCTURA.jeton) {", "    if (n > Infinity) {", 'clasa', 'șir hex fără plafon')
o('G12', L, "  if (la - de > JETON_MAXIM) throw new EroarePs('limitcheck: jeton prea lung');\n", '', 'clasa', 'jeton EPS fără plafon')
o('G13', L, "      if (this.n >= JETON_MAXIM) throw new EroarePs('limitcheck: jeton prea lung');\n", '', 'clasa', 'șir EPS fără plafon')
o('G14', PF, "if (curenta && curenta.desenate === 0) curenta = subcai[subcai.length - 1] = goala(p);\n    else curenta", "curenta", 'clasa', 'un m după m adună subcăi')
o('G15', PF, "    if (!curenta || curenta.desenate === 0) return;\n    curenta.autor", "    if (!curenta) return;\n    curenta.autor", 'clasa', 'h pe o subcale goală adaugă una')
o('G16', PF, "    doc.consuma(COST_PDF.subcale);\n", '', 'clasa', 'subcăile gratis')
o('G19', PD, "    return this.sfarsituri[primulPeste(this.sfarsituri, de - 1)] ?? -1;", "    return cauta(this.b, ENDSTREAM, de);", 'clasa', 'endstream căutat de fiecare dată')
o('G20', PF, "    s.judecate.set(d, x);\n", '', 'clasa', 'OCMD judecat la fiecare BDC')
o('G22', PF, "        doc.consuma(COST_PDF.do);\n        if (nume instanceof Nume)", "        if (nume instanceof Nume) doc.consuma(COST_PDF.do);\n        if (nume instanceof Nume)", 'clasa', 'Do fără nume nu costă')
o('G23', PD, "do: 1500 } as const;", "do: 1300 } as const;", 'clasa', 'Do cu 1300')
o('G24', PD, "    if (c === 0x7a && cifre === 0) {", "    if (c === 0x7a) {", 'clasa', 'ASCII85: z și în mijlocul unui grup')
o('G25', EP, "    this.numara(GREUTATE_SUBCALE * c.subcai.length + varfuri);", "    this.numara(GREUTATE_SUBCALE * c.subcai.length);", 'eps', 'vârfurile copiate la gsave nu cântăresc')

# ── 3.Bx-5: recenzia lui 3.Bx-4 ──────────────────────────────────────────────────────────────────────────────────────
o('P05', PD, '      trepte++;\n      this.consuma(date.length);\n    }', '    }', 'clasa', 'ieșirile treptelor nu mai intră în total')
o('G04', PD, "    this.lex.buget?.consuma(COST_PDF.element + (alocat ? COST_PDF.alocare : 0));\n", '', 'clasa', 'elementele ținute nu costă')
o('G17', PD, "    let x = f.citite.get(off);", "    let x: Val | undefined = undefined;", 'clasa', 'offsetul repetat se citește de fiecare dată')
o('G21', PF, "        doc.marcheazaStricat(f);\n      }\n      decodate.set", "      }\n      decodate.set", 'clasa', 'fluxul de conținut stricat nu se numără')
o('N01', PF, "  lex.buget?.consuma(lex.pos - date);\n", '', 'clasa', 'căutarea lui EI nu costă')
o('N02', PD, "        if (!necerut(e)) throw e;\n      }\n      if (o?.sfarsit", "        throw e;\n      }\n      if (o?.sfarsit", 'clasa', 'un obiect necerut stricat oprește reconstruirea')
o('N03', PD, " || (e instanceof PdfPestePlafon && e.detaliu === 'structura')", '', 'clasa', 'plafonul de structură al unui obiect necerut refuză fișierul')
o('N05', PD, "      this.consuma(COST_PDF.treapta + date.length);\n      switch", "      this.consuma(COST_PDF.treapta);\n      switch", 'clasa', 'intrarea treptei nu se plătește')
o('N06', PD, "alocare: 256,", "alocare: 0,", 'clasa', 'alocările gratis')
o('N07', PF, "    let date = decodate.get(f);", "    let date = undefined as Uint8Array | null | undefined;", 'clasa', 'fluxul repetat din /Contents se decodează de fiecare dată')
o('N08', PF, "    if (total > PLAFON_DECODARE.flux) throw new PdfPestePlafon('conținutul paginii trece de plafon');\n", '', 'clasa', 'lipitura fără plafon')
o('N09', PD, "    for (this.sareAlb(); b[this.pos] === 0x29; this.sareAlb()) this.pos++;", "    this.sareAlb();\n    if (b[this.pos] === 0x29) { this.pos++; return this.citeste(); }", 'clasa', '„)” sărit recursiv')
o('N10', PD, "  if (!(rand >= 1)) throw new PdfStricat('parametrii predictorului');\n", '', 'clasa', 'predictorul cu biți negativi')
o('H1', PD, "const out = new Iesire(PLAFON_STRUCTURA.jeton, 'structura');\n    let adancime = 1;", "const out = new Iesire(PLAFON_DECODARE.flux, 'structura');\n    let adancime = 1;", 'clasa', 'șirul cu paranteze fără plafonul jetonului')
o('H4', PD, "const re = /(\\d{1,20})[\\0\\t\\n\\f\\r ]{1,32}(\\d{1,10})[\\0\\t\\n\\f\\r ]{1,32}obj\\b/g;", "const re = /(\\d+)[\\0\\t\\n\\f\\r ]+(\\d+)[\\0\\t\\n\\f\\r ]+obj\\b/g;", 'clasa', '„N G obj” fără margini')
o('H5', PD, "primulPeste(this.sfarsituri, de - 1)", "primulPeste(this.sfarsituri, de)", 'clasa', 'endstream exact la început sărit')
o('H6', PF, "    doc.consuma(COST_PDF.obiect + (Array.isArray(kids) ? COST_PDF.element * kids.length : 0));\n", '', 'clasa', 'nodurile paginilor gratis')
o('H7', PD, "          this.consuma(COST_PDF.element);\n          offseturi.set", "          offseturi.set", 'clasa', 'intrările fluxului de obiecte gratis')
o('H8', PD, "    if (lat === 0) throw new PdfStricat('/W invalid');\n", '', 'clasa', '/W [0 0 0] acceptat')
o('H9', PF, "  doc.consuma(COST_PDF.element * grupuri.length);\n", '', 'clasa', 'grupurile OCMD gratis')

# ── 3.Bx-6: workerul citirii, cu termen ─────────────────────────────────────
BZ = 'src/jobs/bazinImport.ts'
AC = 'src/ui/actiuniImportCalcul.ts'
o('K01', BZ, "const termen = setTimeout(() => { cade(", "const termen = setTimeout(() => { void (", 'bazin', 'termenul nu oprește nimic')
o('K02', BZ, "    semnal?.addEventListener('abort', anuleaza);\n", '', 'bazin', 'anularea ignorată')
o('K03', BZ, "  if (o.semnal?.aborted) return Promise.reject(new ImportAnulat());\n", '', 'bazin', 'o cerere anulată pornește workerul')
o('K04', BZ, "      w.terminate();\n", '', 'bazin', 'workerul rămâne viu')
o('K05', BZ, "cade(oprit(`workerul citirii a căzut", "cade(new Error(`workerul citirii a căzut", 'bazin', 'căderea ca greșeală obișnuită')
o('K06', AC, "    if (e instanceof ImportOprit) return { oprit: { ok: false, cod: 'plafon', detaliu: 'termen' } };\n", '', 'bazin', 'termenul fără refuz spus omului')

# ── 3.Bx-7: recenzia comună a lui 3.Bx-5 și 3.Bx-6 ─────────────────────────
LU = 'src/jobs/lucratorImport.ts'
o('J01', PF, "    if (p > lex.pos + lungime) lex.buget?.consuma(p - lex.pos - lungime);\n", '', 'clasa', 'albul drumului rapid gratis')
o('J02', PD, "    try {\n      return this.citeste();\n    } finally {\n      this.buget?.consuma(COST_PDF.jeton + this.pos - de);\n    }", "    const t = this.citeste();\n    this.buget?.consuma(COST_PDF.jeton + this.pos - de);\n    return t;", 'clasa', 'jetonul refuzat gratis')
o('J03', PD, "        this.pos = z;\n        throw new PdfPestePlafon", "        throw new PdfPestePlafon", 'clasa', 'șirul literal refuzat fără octeții lui')
o('J04', PD, "      this.pos = z;\n      throw new PdfPestePlafon", "      throw new PdfPestePlafon", 'clasa', 'șirul hex refuzat fără octeții lui')
o('J05', PD, "      if (c.pos < pana) continue;\n", '', 'clasa', 'obiecte fantomă din obiectele închise')
o('J06', PD, "t.v === 'endobj' ? { sfarsit: lex.pos }", "t.v === 'endobj' ? {}", 'clasa', 'obiectul cu endobj nu ascunde')
o('J07', PD, "...(recon ? this.sfarsitFlux(flux) : {}) };", "};", 'clasa', 'fluxul închis nu ascunde')
o('J08', PD, "return s >= 0 && s - capat <= 34 ? { sfarsit: s + ENDSTREAM.length } : {};", "return { sfarsit: s >= 0 ? s + ENDSTREAM.length : this.b.length };", 'clasa', 'fluxul fără endstream ascunde restul')
o('J09', PD, "const inchis = recon && t instanceof Cuvant && t.v === 'endobj' ?", "const inchis = recon ?", 'clasa', 'fără endobj ascunde')
o('J10', PD, "pana: risipa > RISIPA_RECONSTRUIRE ? urm : b.length", "pana: b.length", 'clasa', 'obiectele neînchise citite fără limită')
o('J11', PD, "risipa > RISIPA_RECONSTRUIRE ? b.subarray(0, urm) : b,", "b,", 'clasa', 'trailerele citite fără limită')
o('J12', PD, "      else if (this.decodati - inainte > 4 * (urm - c.pos) + 4096) risipa += this.decodati - inainte;\n", '', 'clasa', 'risipa obiectelor neadunată')
o('J13', BZ, "(pornit ? new ImportOprit(motiv) : new ImportNeincarcat(motiv))", "new ImportOprit(motiv)", 'bazin', 'scriptul lipsă spus ca termen')
o('J14', BZ, "      if (m.stiva) greseala.stack = m.stiva;\n", '', 'bazin', 'stiva pierdută')
o('J15', LU, "    lucrator.postMessage(refuz(err));", "    throw err;", 'lucrator', 'DataCloneError lasă fereastra să aștepte')
o('J16', AC, "    if (e instanceof ImportNeincarcat) return { oprit: { ok: false, cod: 'neincarcat' } };\n", '', 'bazin', 'neîncărcarea aruncată')
o('J17', AC, "? previzualizareEps(f, o.semnal)", "? previzualizareEps(f)", 'bazin', 'EPS fără semnalul anulării')
o('J18', AC, "return previzualizareDxf(f, o.unitate, o.semnal);", "return previzualizareDxf(f, o.unitate);", 'bazin', 'DXF fără semnalul anulării')
o('J19', AC, "const im = await citit({ fel: 'imagine-pdf', octeti: f.octeti, pagina }, o.semnal);", "const im = await citit({ fel: 'imagine-pdf', octeti: f.octeti, pagina });", 'bazin', 'imaginea paginii fără semnal')
o('J20', AC, "const im = await citit({ fel: 'imagine-pdf', octeti: f.octeti, pagina: o.pagina }, o.semnal);", "const im = await citit({ fel: 'imagine-pdf', octeti: f.octeti, pagina: o.pagina });", 'bazin', 'imaginea foii fără semnal')
o('J21', AC, "    if (e instanceof ImportAnulat) return { oprit: { ok: false, cod: 'anulat' } };\n", '', 'bazin', 'anularea aruncată mai departe')
o('J22', BZ, "export const TERMEN_IMPORT_MS = 60_000;", "export const TERMEN_IMPORT_MS = 3_600_000;", 'bazin', 'termen de o oră')
o('J23', BZ, "await raspundeImport(structuredClone(cerere));", "await raspundeImport(cerere);", 'bazin', 'în proces, fără copia cererii')
o('J24', PD, "    if (x === undefined) {\n      this.consuma(COST_PDF.obiect);", "    if (x === undefined) {", 'clasa', 'obiectele din fluxul de obiecte gratis')
o('J25', LU, "lucrator.postMessage({ gata: true });\n", '', 'lucrator', 'fără „gata”')

SETURI = {
    'lucrator': ['test/unit/import.lucrator.test.ts'],
    'bazin': ['test/unit/import.bazin.test.ts'],
    'leg': ['test/unit/capete.test.ts', 'test/unit/legare.rozeta.test.ts', 'test/unit/legare.import.test.ts', 'test/unit/dxf.test.ts'],
    'pdf': ['test/unit/pdf.plafon.test.ts', 'test/unit/pdf.obiecte.test.ts'],
    'woff': ['test/unit/text.woff.plafon.test.ts'],
    'tiff': ['test/unit/trasare.tiff.plafon.test.ts', 'test/unit/trasare.tiff.test.ts'],
    'dxf': ['test/unit/dxf.plafon.test.ts'],
    'font': ['test/unit/text.compusa.test.ts', 'test/unit/text.font.test.ts'],
    'eps': ['test/unit/eps.plafon.test.ts', 'test/unit/eps.test.ts'],
    'stare': ['test/unit/pdf.stare.test.ts', 'test/unit/import.pdf.test.ts'],
    'zip': ['test/unit/zip.utf8.test.ts'],
    'clasa': ['test/unit/pdf.clasa.test.ts'],
}
