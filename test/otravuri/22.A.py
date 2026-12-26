# Lista de otrăvuri a feliei 22.A↑ (sculptura reliefului, ADR 0381; linia 3D, 22.A↑a–c): căderile și raza, învelitoarea
# (fiecare celulă o singură dată pe tușă), golul pe straturile care adună, netezirea (fereastra k, prefixele), ștergerea
# (ținta, golul la α = 1), întinderea (σ plafonat la R, biliniarul), dalele citite, harta după tușă (doar dalele schimbate),
# workerul (refuzurile, compusul de dedesubt), peticul văzut (= desenul workerului), compusul tușei, forma după tușă,
# evenimentul dintre panou și editare, modul pânzei (tușa, Escape, editorul oprit, ținta după anulare, tușele la rând).
# Setul „s” (partea pură și workerul), setul „m” (ajutoarele modului) și setul „e2e” (`relief.sculptura.spec.ts`, cu build
# înaintea fiecărei otrăvi). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/relief/sculptura.ts'
W = 'src/jobs/calculRelief.ts'
D = 'src/app/sculpturaDesen.ts'
R = 'src/app/reliefSculptura.ts'
M = 'src/app/ModSculptura.tsx'
E = 'src/app/Editare.tsx'
P = 'src/app/PanouProprietati.tsx'

o('S00', S, "export const PUNCTE_MAXIM = 20_000;", "export const PUNCTE_MAXIM = 20_000; // martor", 's',
  'martorul (trebuie să scape)')
# Căderile și marginile pensulei.
o('S01', S, "    case 'neteda': { const a = 1 - u * u; return a * a; }", "    case 'neteda': { const a = 1 - u * u; return a; }", 's',
  'căderea netedă fără pătrat')
o('S02', S, "    case 'sferica': return Math.sqrt(1 - u * u);", "    case 'sferica': return 1 - u * u;", 's', 'căderea sferică fără radical')
o('S03', S, "  if (!(u < 1)) return 0;", "  if (!(u <= 1)) return 0;", 's', 'căderea plată pune și pe marginea cercului')
o('S04', S, "  return Math.min(K_MAXIM, Math.max(1, Math.round(raza / (2 * celula))));",
  "  return Math.min(K_MAXIM, Math.max(1, Math.floor(raza / (2 * celula))));", 's', 'k rotunjit în jos')
o('S05', S, "  if (!(Number.isFinite(p.raza) && p.raza >= celula / 2 && p.raza <= RAZA_MAXIMA_CELULE * celula)) {",
  "  if (!(Number.isFinite(p.raza) && p.raza > 0 && p.raza <= RAZA_MAXIMA_CELULE * celula)) {", 's',
  'o rază sub o jumătate de celulă trece')
o('S06', S, "  if (n < 2 || n % 2 !== 0 || n > 2 * PUNCTE_MAXIM)", "  if (n < 2 || n > 2 * PUNCTE_MAXIM)", 's',
  'un număr impar de coordonate trece')
# Învelitoarea și distanța.
o('S07', S, "            if (!(dist < (s.dmin[idx] ?? Infinity))) continue;", "            if (!(dist < Infinity)) continue;", 's',
  'o celulă primește pensula la fiecare trecere, nu o dată pe tușă')
o('S08', S, "              if (u < 0) u = 0; else if (u > 1) u = 1;", "              if (u < 0) u = 0;", 's',
  'distanța la dreapta segmentului, nu la segment (capătul de după)')
o('S09', S, "            if (!(dist < R)) continue;", "            if (!(dist <= R)) continue;", 's',
  'celulele de pe cercul razei sunt atinse (cu căderea plată)')
o('S10', S, "    const i0 = Math.max(0, Math.ceil((Math.min(bx, ex) - R) / c - 0.5))",
  "    const i0 = Math.max(0, Math.ceil((Math.min(bx, ex) - R) / c + 0.5))", 's', 'cutia segmentului taie o coloană la stânga')
# Golul.
o('S11', S, "  return mod === 'aduna' || mod === 'scade';", "  return mod === 'aduna';", 's', 'golul unui strat care scade nu se umple')
o('S12', S, "    if (gol && !gol0) return NaN;", "    if (gol && !gol0) return 0;", 's', 'golul unui strat care înlocuiește se umple')
o('S13', S, "        return gol && v === 0 ? NaN : v;\n      }\n      case 'sterge':",
  "        return v;\n      }\n      case 'sterge':", 's', 'netezirea face din golul care rămâne 0 o celulă plină')
# Netezirea.
o('S14', S, "        const s = v === v ? v : 0, n = v === v || gol0 ? 1 : 0;", "        const s = v === v ? v : 0, n = 1;", 's',
  'golul numărat în medie pe un strat care nu adună')
o('S15', S, "        const a0 = Math.max(x0, i - k), a1 = Math.min(x1, i + k), b0 = Math.max(y0, j - k), b1 = Math.min(y1, j + k);",
  "        const a0 = Math.max(x0, i - k), a1 = Math.min(x1, i + k - 1), b0 = Math.max(y0, j - k), b1 = Math.min(y1, j + k);", 's',
  'fereastra netezirii nesimetrică')
o('S16', S, "        const v = zh + a * (m - zh);\n        return gol && v === 0 ? NaN : v;\n      }\n      case 'sterge':",
  "        const v = m;\n        return gol && v === 0 ? NaN : v;\n      }\n      case 'sterge':", 's',
  'netezirea ignoră tăria și căderea')
# Ștergerea.
o('S17', S, "  const tinta = p.spre === 'zero' || gol0 ? 0 : d.mod === 'inmulteste' ? 1 : null;",
  "  const tinta = p.spre === 'zero' || gol0 ? 0 : null;", 's', 'ștergerea pe un strat care înmulțește merge spre compusul de dedesubt')
o('S18', S, "        if (p.spre === 'dedesubt' && a >= 1) return NaN;", "        if (a >= 1) return NaN;", 's',
  'ștergerea spre zero lasă golul în loc de 0')
o('S19', S, "        return zh + a * ((tinta ?? cubSub(i, j)) - zh);", "        return zh + a * ((tinta ?? 0) - zh);", 's',
  'ștergerea spre dedesubt nu citește compusul de dedesubt')
# Întinderea.
o('S20', S, "        const s = sig < R ? sig : R, zq = biliniar(", "        const s = sig, zq = biliniar(", 's',
  'întinderea trage de mai departe decât raza')
o('S21', S, "            s.nou[idx] = valoareNoua(i, j, dist, med, sig0 + u * lung, ux, uy);",
  "            s.nou[idx] = valoareNoua(i, j, dist, med, sig0, ux, uy);", 's', 'σ fără lungimea parcursă pe segment')
o('S22', S, "      lungime += Math.sqrt((x - ax) * (x - ax) + (y - ay) * (y - ay));", "      lungime += 0;", 's',
  'σ uită lungimea segmentelor de dinainte')
o('S23', S, "    const fx = x / c - 0.5, fy = y / c - 0.5,", "    const fx = x / c, fy = y / c,", 's',
  'biliniarul din colțurile celulelor, nu din centre')
# Dalele și harta.
o('S24', S, "      la = a === b || (a !== a && b !== b);", "      la = a === b;", 's',
  'o dală atinsă, cu golurile neschimbate, primește o amprentă nouă')
o('S25', S, "    if (dl.fel === 'gol') intrari[k] = null;", "    if (dl.fel === 'gol') intrari[k] = 0;", 's',
  'o dală golită devine constanta 0')
o('S26', S, "    citite: () => new Set(orig.keys()),", "    citite: () => new Set(stari.keys()),", 's',
  'dalele citite doar cât cele schimbate (netezirea citește și vecinele)')
o('S27', W, "  const lipsa = new Set([...strat.lipsa(), ...sub.flatMap((s) => [...s.citire.lipsa()])]);",
  "  const lipsa = new Set<string>();", 's',
  'workerul lucrează și cu dale lipsă')
o('S28', W, "  const motiv = motivTusa(c.tusa, c.celula);\n  if (motiv) return { ok: false, cod: 'sculptura', detaliu: motiv };",
  "  const motiv = null;\n  if (motiv) return { ok: false, cod: 'sculptura', detaliu: motiv };", 's', 'workerul nu judecă pensula')
o('S29', W, "    sub: (k) => compune(LATURA_DALA * LATURA_DALA, sub.map((s) => ({ mod: s.mod, vizibil: true, valori: s.citire.dala(k) }))),",
  "    sub: (k) => compune(LATURA_DALA * LATURA_DALA, sub.slice(0, 1).map((s) => ({ mod: s.mod, vizibil: true, valori: s.citire.dala(k) }))),",
  's', 'compusul de dedesubt doar din primul strat')
# Ajutoarele modului.
o('M01', D, "      case 'aduna': r = Math.fround(r + x); break;", "      case 'aduna': r = r + x; break;", 'm',
  'compusul peticului fără pasul în Float32')
o('M02', D, "    const st = c.straturi[s]!, x = s === c.tinta ? c.valoare(i, j) : st.dala(t)[q] ?? NaN;",
  "    const st = c.straturi[s]!, x = st.dala(t)[q] ?? NaN;", 'm', 'peticul nu citește tușa pe stratul ales')
o('M03', D, "  const bi0 = Math.max(0, Math.floor(b.i0 / k) - 1)", "  const bi0 = Math.max(0, Math.floor(b.i0 / k))", 'm',
  'peticul fără blocul vecin (panta marginii rămâne veche)')
o('M04', D, "  return { x: bi0, y: my - 1 - bj1, latime, inaltime, rgba };", "  return { x: bi0, y: bj0, latime, inaltime, rgba };", 'm',
  'peticul pus cu axa Y întoarsă')
o('M05', R, "  if (idTinta === null) { tinta = vazute.length; vazute.push({ mod: 'aduna', dala: gol }); }",
  "  if (idTinta === null) { tinta = vazute.length; vazute.push({ mod: 'inalt', dala: gol }); }", 'm',
  'stratul nou de sculptură văzut ca „cel mai înalt”, nu ca „adună”')
o('M06', R, "  if (!s || s.dale !== baza) return null;", "  if (!s) return null;", 'm',
  'tușa se pune peste un strat schimbat între timp')
o('M07', R, "    const forma = cuStratNou(f, { dale: amprenta, nume, mod: 'aduna' });",
  "    const forma = cuStratNou(f, { dale: amprenta, nume, mod: 'inlocuieste' });", 'm', 'stratul nou înlocuiește, nu adună')
o('M08', R, "  return d.pensula.fel === 'sterge' && d.pensula.spre === 'dedesubt' && !golCaZero(d.mod) && d.mod !== 'inmulteste';",
  "  return d.pensula.fel === 'sterge' && d.pensula.spre === 'dedesubt' && d.mod !== 'inmulteste';", 'm',
  'ștergerea pe un strat care adună cere degeaba compusul de dedesubt')
o('M09', R, "    if (typeof e === 'string' && o) out[e] = o;", "    if (typeof e === 'string' && o) out[e] = o;\n  }\n  for (const [a, o] of Object.entries(s.octeti)) {\n    out[a] = o;", 'm',
  'workerul primește octeții tuturor dalelor stratului')
o('M10', P, "const EVENIMENT_SCULPTURA = 'cncvs2-sculptura';", "const EVENIMENT_SCULPTURA = 'cncvs2-sculptura-panou';", 'm',
  'panoul trimite alt eveniment decât ascultă editarea')
# Modul pânzei, în aplicația construită.
o('E01', E, "  const activ = p.activ !== false && bagheta === null && sculptura === null;",
  "  const activ = p.activ !== false && bagheta === null;", 'e2e', 'editorul rămâne pornit cât ține sculptura')
o('E02', M, "      if (e.key === 'Escape') {", "      if (e.key === 'Esc') {", 'e2e', 'Escape nu mai iese din mod')
o('E03', M, "      return { x: (sx - w.tx) / w.scara, y: (w.ty - sy) / w.scara, sx, sy };",
  "      return { x: (sx - w.tx) / w.scara, y: (sy - w.ty) / w.scara, sx, sy };", 'e2e', 'tușa citită cu axa Y a ecranului')
o('E04', M, "  const idTinta: string | null = alegere !== NOU && f?.straturi.some((s) => s.id === alegere) ? alegere : null;",
  "  const idTinta: string | null = alegere !== NOU && f?.straturi.some((s) => s.id === alegere) ? alegere : f?.straturi.at(-1)?.id ?? null;",
  'e2e', 'după anularea stratului nou, ținta trece pe stratul de sus (o tușă pe un strat neales)')
o('E05', M, "      const tinta = tintaLaApasare ?? l.tinta;", "      const tinta = tintaLaApasare;", 'e2e',
  'o tușă începută pe „Strat nou” cât prima era la rând face încă un strat')
o('E06', M, "    const p: Pensula = { fel: c.fel, raza: raza / k, taria: taria / 100,",
  "    const p: Pensula = { fel: c.fel, raza: raza / k, taria: taria,", 'e2e', 'tăria luată în procente, nu în fracțiune')
o('E07', M, "    if (!(p.raza >= celula / 2 && p.raza <= RAZA_MAXIMA_CELULE * celula)) {", "    if (false) {", 'e2e',
  'marginile razei nu mai sunt spuse în limba omului')
o('E08', M, "      if (tinta === null) alege(nou.id);", "", 'e2e', 'după prima tușă pe „Strat nou”, ținta rămâne „nou”')
o('E09', P, "                  onClick={() => { window.dispatchEvent(new CustomEvent(EVENIMENT_SCULPTURA, { detail: { instanta: instanta.id, nod: id } })); }}>",
  "                  onClick={() => { window.dispatchEvent(new CustomEvent(EVENIMENT_SCULPTURA, { detail: { instanta: instanta.id, nod: 'x' } })); }}>",
  'e2e', 'panoul cere sculptura pe alt nod')

SETURI = {
    's': ['test/unit/relief.sculptura.test.ts', 'test/unit/relief.sculptura.intinde.test.ts'],
    'm': ['test/unit/relief.sculptura.mod.test.ts'],
}
E2E = ['test/e2e/relief.sculptura.spec.ts']
