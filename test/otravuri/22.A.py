# Lista de otrăvuri a feliei 22.A↑ (sculptura reliefului, ADR 0381; linia 3D, 22.A↑a–c): căderile și raza, învelitoarea
# (fiecare celulă o singură dată pe tușă), golul pe straturile care adună, netezirea (fereastra k, prefixele), ștergerea
# (ținta, golul la α = 1), întinderea (σ plafonat la R, biliniarul), dalele citite, harta după tușă (doar dalele schimbate),
# workerul (refuzurile, compusul de dedesubt), peticul văzut (= desenul workerului), compusul tușei, forma după tușă,
# evenimentul dintre panou și editare, modul pânzei (tușa, Escape, editorul oprit, ținta după anulare, tușele la rând). Din
# 22.A↑-2: egalitățile Întinde-ului, capătul exact, q în afara grilei, tușa sub pasul cuantizării, cheia modului, ieșirea care
# așteaptă, alegerea făcută între timp, Înălțimea, stratul ascuns, focusul. Din 22.A↑-5: regula ieșirilor și ușa.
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
o('S07', S, "            if (!(dist < (s.dmin[idx] ?? Infinity) - EGALITATE)) continue;", "            if (!(dist < Infinity)) continue;", 's',
  'o celulă primește pensula la fiecare trecere, nu o dată pe tușă')
o('S08', S, "              else if (u >= 1) { u = 1; qx = ex - px; qy = ey - py; } else { qx", "              else { qx", 's',
  'distanța la dreapta segmentului, nu la segment (capătul de după)')
o('S09', S, "            if (!(dist < R)) continue;", "            if (!(dist <= R)) continue;", 's',
  'celulele de pe cercul razei sunt atinse (cu căderea plată)')
o('S10', S, "    const i0 = Math.max(0, Math.ceil((Math.min(bx, ex) - RL) / c - 0.5))",
  "    const i0 = Math.max(0, Math.ceil((Math.min(bx, ex) - RL) / c + 0.5))", 's', 'cutia segmentului taie o coloană la stânga')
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
o('S23', S, "    let fx = x / c - 0.5, fy = y / c - 0.5;", "    let fx = x / c, fy = y / c;", 's',
  'biliniarul din colțurile celulelor, nu din centre')
# Dalele și harta.
o('S24', S, "      la = a === b || (a !== a && b !== b);", "      la = a === b;", 's',
  'o dală atinsă, cu golurile neschimbate, primește o amprentă nouă')
o('S25', S, "    if (dl.fel === 'gol') intrare = null;", "    if (dl.fel === 'gol') intrare = 0;", 's',
  'o dală golită devine constanta 0')
o('S26', S, "    citite: () => new Set(orig.keys()),", "    citite: () => new Set(stari.keys()),", 's',
  'dalele citite doar cât cele schimbate (netezirea citește și vecinele)')
o('S27', W, "  const lipsa = new Set([...strat.lipsa(), ...sub.flatMap((s) => [...s.citire.lipsa()])]);",
  "  const lipsa = new Set<string>();", 's',
  'workerul lucrează și cu dale lipsă')
o('S28', W, "  const motiv = motivTusa(c.tusa, c.celula, c);\n  if (motiv) return { ok: false, cod: 'sculptura', detaliu: motiv };",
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
o('E08', M, "      if (tinta === null && alegereRef.current === alegereLaApasare) alege(nou.id);", "", 'e2e',
  'după prima tușă pe „Strat nou”, ținta rămâne „nou”')
o('E09', P, "                  onClick={() => { window.dispatchEvent(new CustomEvent(EVENIMENT_SCULPTURA, { detail: { instanta: instanta.id, nod: id } })); }}>",
  "                  onClick={() => { window.dispatchEvent(new CustomEvent(EVENIMENT_SCULPTURA, { detail: { instanta: instanta.id, nod: 'x' } })); }}>",
  'e2e', 'panoul cere sculptura pe alt nod')

# 22.A↑-2, recenzia lui 22.A↑a–c: egalitățile Întinde-ului („primul câștigă”), capătul exact, q în afara grilei, tușa sub pas.
o('S30', S, "            if (!(dist < (s.dmin[idx] ?? Infinity) - EGALITATE)) continue;",
  "            if (!(dist < (s.dmin[idx] ?? Infinity))) continue;", 's',
  'egalitățile hotărâte de zgomotul rotunjirii, fără pragul de 10⁻⁹ mm')
o('S31', S, "            if (!(dist < (s.dmin[idx] ?? Infinity) - EGALITATE)) continue;",
  "            if (!(dist < (s.dmin[idx] ?? Infinity) + EGALITATE)) continue;", 's',
  'la egalitate câștigă segmentul de mai târziu (otrava „<=” a recenziei)')
o('S32', S, "            if (!(dist < (s.dmin[idx] ?? Infinity) - EGALITATE)) continue;",
  "            if (!(dist < (s.dmin[idx] ?? Infinity) + 1e-3)) continue;", 's',
  'un segment de mai târziu câștigă și cu 10⁻³ mm mai departe (otrava „dmin + 1e-3” a recenziei)')
o('S33', S, "        const s = sig < R ? sig : R, zq = biliniar((i + 0.5) * c - s * ux, (j + 0.5) * c - s * uy);",
  "        const s = sig < R ? sig : R, zq = biliniar((i + 0.5) * c - s * ux, (j + 0.5) * c + s * uy);", 's',
  'Întinde trage din direcția greșită pe Y (otrava „uy” a recenziei)')
# S34 scapă, practic echivalentă: bx + dx diferă de ex cel mult cu un ulp, iar distanța cu ~10⁻¹⁵ mm, sub pragul egalității
# (10⁻⁹ mm); capătul exact rămâne o pază în plus, ca regula să nu depindă de prag.
o('S34', S, "              else if (u >= 1) { u = 1; qx = ex - px; qy = ey - py; }",
  "              else if (u >= 1) { u = 1; qx = bx + dx - px; qy = by + dy - py; }", 's',
  'capătul segmentului ca bx + dx, nu ex (forma de dinainte)')
o('S35', S, "    fx = fx < 0 ? 0 : fx > g.nx - 1 ? g.nx - 1 : fx;\n", "", 's',
  'q în afara grilei pe X nu se aduce în dreptunghiul centrelor')
o('S36', S, "    if (intrare === (h.dale[k] ?? null)) continue;\n", "", 's',
  'o dală schimbată sub pasul cuantizării e numărată schimbată (aceeași hartă, „schimbate” nevid)')
o('E10', M, "      if (tinta === null && alegereRef.current === alegereLaApasare) alege(nou.id);",
  "      if (tinta === null) alege(nou.id);", 'e2e',
  'tușa „Strat nou” sosită suprascrie alegerea făcută între timp')
o('E11', E, "            <ModSculptura key={x.id} cerere={x.cerere}",
  "            <ModSculptura cerere={x.cerere}", 'e2e',
  'fără cheie (după loc în listă): modul plecat lasă instanța lui modului nou, cu alegerea celui dinainte')
o('E12', M, "    if (l.inZbor > 0) { l.iese = true; setIese(true); return; }\n", "", 'e2e',
  'Gata și Escape ies fără să aștepte tușele de la rând')
o('E13', M, "    const raza = citesteNumar(c.raza), taria = citesteNumar(c.taria), cuInaltime = c.fel === 'adauga' || c.fel === 'scoate';",
  "    const raza = citesteNumar(c.raza), taria = citesteNumar(c.taria), cuInaltime = true;", 'e2e',
  'Înălțimea judecată la toate pensulele (una greșită oprește Netezește)')
o('E14', M, "      if (ascuns) { setStare({ fel: 'ascuns', nume: ascuns.nume ?? ascuns.id }); return; }", "", 'e2e',
  'o tușă pe un strat ascuns trece, nevăzută')
o('E15', M, "      if (activ instanceof HTMLElement && el.contains(activ)) activ.blur();", "", 'e2e',
  'focusul rămas în bandă ia Ctrl+Z de la istoric')

# 22.A↑-3, recenzia lui 22.A↑-2: marginea razei, punctele mărginite, ieșirile cu tușe la rând, mesajele, rezultatul șirului.
o('S37', S, "            if (!(dist < RL)) continue;", "            if (!(dist < R)) continue;", 's',
  'la marginea razei, segmentul de la [R, R + 10⁻⁹) nu intră în lanț (pe întors, unul la R − 10⁻¹⁵ ia celula)')
o('S38', S, "  if (grila) {\n    const [x0, y0, x1, y1] = margine(grila, celula, p.raza), T = TOLERANTA_PUNCT;",
  "  if (false) {\n    const [x0, y0, x1, y1] = margine(grila, celula, p.raza), T = TOLERANTA_PUNCT;", 's',
  'un punct oricât de departe de grilă trece (rotunjirea distanțelor hotărăște din nou)')
o('S39', S, "  const m = MARGINE_RAZE * raza;", "  const m = raza;", 's',
  'marginea punctelor R, nu 2R (22.A↑-4): Întinde intrată pieziș de dincolo de margine ia altă σ')
o('S40', W, "  const motiv = motivTusa(c.tusa, c.celula, c);", "  const motiv = motivTusa(c.tusa, c.celula);", 's',
  'workerul nu judecă punctele față de grilă')
o('S41', S, "          if (ex === ex) ocoleste(px, py);\n", "", 's',
  'o intrare după o ieșire se leagă în linie dreaptă, nu pe margine (taie colțul dreptunghiului)')
o('E16', M, "    if (pleaca) iesire(pleaca);", "    if (pleaca) termina();", 'e2e',
  'modul care pleacă (vederea 3D, alt relief) iese pe loc, fără tușele de la rând')
o('E17', M, "      while (acum.current.inert || usaSculptura.dialog) {", "      while (false) {", 'e2e',
  'cât Proiectarea e acoperită (sau e deschis un dialog), pasul de anulare nu așteaptă')
o('E18', E, "      {sculpturi.length > 0 && (", "      {sculpturi.length > 0 && p.activ !== false && (", 'e2e',
  'fereastra Mașina demontează modul: tușa trimisă se pierde')
o('E19', M, "      if (n > 0) acum.current.onMesaj(t(`editare.sculptura.nepuse.${TEXT_NEPUSE[cum] ?? 'inchis'}`, { n }));", "", 'e2e',
  'tușele nepuse (relieful plecat, renunțarea) nu se spun în bara de jos')
o('E20', E, "              onIesi={() => { setSculpturi((s) => s.filter((y) => y.id !== x.id)); }}",
  "              onIesi={() => { setSculpturi([]); }}", 'e2e', 'ieșirea amânată a modului vechi închide modul nou')
o('E21', E, "  const t = s.map((x) => (x === deschis ? { ...x, pleaca: 'alt-relief' as const } : x === revine ? { ...x, pleaca: null } : x));",
  "  const t = s.filter((x) => x !== deschis).map((x) => (x === revine ? { ...x, pleaca: null } : x));", 'e2e',
  '„Sculptează…” pe alt relief demontează modul deschis: tușa lui trimisă se pierde')
o('E22', M, "      if (l.iese) { if (p) acum.current.onMesaj(textStare(p)); termina(); return; }",
  "      if (l.iese) { termina(); return; }", 'e2e', 'oprirea unui șir după Gata se pierde (nu rămâne în bara de jos)')
o('E23', M, "      const rezultat: Stare = l.puse > 0 && l.nimicuri > 0 ? { fel: 'sir', puse: l.puse, nimic: l.nimicuri } : { fel: l.nimicuri > 0 ? 'nimic' : 'ok' };",
  "      const rezultat: Stare = { fel: l.nimicuri > 0 ? 'nimic' : 'ok' };", 'e2e', 'rezultatul șirului spune doar despre ultima tușă')
o('E24', M, "    if (l.inZbor === 0) { l.puse = 0; l.nimicuri = 0; l.problema = null; }\n", "", 'e2e',
  'șirul nou păstrează oprirea celui de dinainte (rezultatul lui nu se mai spune)')
o('E25', M, "        {iese && <button type=\"button\" data-buton=\"sculptura-renunta\"", "        {false && <button type=\"button\" data-buton=\"sculptura-renunta\"", 'e2e',
  'fără „Renunță la tușele de la rând”: Gata oprit până se termină coada')
o('E26', E, ", instantaEditata: () => x.cerere.instanta, selectie: () => [x.cerere.instanta] });",
  ", instantaEditata: () => x.cerere.instanta });", 'e2e',
  'tușa unui mod care pleacă e refuzată de selecția nouă (relieful lui nu mai e ales)')
o('E27', M, "      const noi = tusa.taie(g.x, g.y);", "      const noi = [g.x, g.y];", 'e2e',
  'mausul tras dincolo de relief, netăiat: tușa refuzată de worker')

# 22.A↑-4, recenzia lui 22.A↑-3: tăietorul tușei, dialogurile, mesajele de după ieșire, tragerea pierdută, numărarea, lacătul,
# bagheta, cursorul, „revine”.
o('S42', S, "        if (pk < 0) { if (r > t1) afara = true; else if (r > t0) t0 = r; } else", "        if (pk < 0) { if (r > t1) afara = true; } else", 's',
  'un segment care intră nu se taie la intrare: punctul de dinafară trece (refuzat de worker)')
o('S43', S, " else if (r < t0) afara = true; else if (r < t1) t1 = r;", " else if (r < t0) afara = true;", 's',
  'un segment care iese nu se taie la ieșire: punctul de dinafară trece')
o('S44', S, "        if (inauntru(x, y)) pune(x, y);\n", "        pune(x, y);\n", 's',
  'primul punct al tușei, dinafară, trece netăiat')
o('E28', M, "      while (acum.current.inert || usaSculptura.dialog) {", "      while (acum.current.inert) {", 'e2e',
  'un dialog deschis cât tușa e la rând: ușa o refuză (tușa pierdută, motivul înșelător)')
o('E29', M, "      if (opritAcum() || tasteleAltcuiva()) return;", "      if (opritAcum()) return;", 'e2e',
  'Escape cu un dialog deschis peste mod închide modul, nu dialogul')
o('E30', E, "    if (text === null || !seVedeMesajul) return;", "    if (text === null) return;", 'e2e',
  'mesajul de după ieșire (3D, alt mod deschis) se pune nevăzut și se strânge la clicul care te întoarce')
o('E31', M, "    if (l.tusa) { l.tusaPierduta = true; dupa = dupa.fel === 'gata' ? { fel: 'schimbat', n: 1 } : cuIncaUna(dupa); }\n", "", 'e2e',
  'tușa trasă cât relieful se reîncarcă se pierde pe tăcute')
o('E32', M, "    const n = l.deLaRand, oprita: Stare = { fel: 'schimbat', n };", "    const n = l.deLaRand, oprita: Stare = { fel: 'schimbat', n: 1 };", 'e2e',
  'tușele aruncate de o schimbare a reliefului nu se numără (banda vorbește la singular)')
o('E33', M, "      const n = l.deLaRand, alte = n - 1;", "      const n = l.deLaRand, alte = 0;", 'e2e',
  'tușele de după cea refuzată nu se numără')
o('E34', M, "      if (blocat) { setStare({ fel: 'refuz', motiv: t(blocat) }); return; }\n", "", 'e2e',
  'tragerea pe un relief de pe un strat blocat nu se refuză pe loc')
o('E35', E, "                return b ? { ok: false, motiv: b } : ruleaza('document.forma',", "                return ruleaza('document.forma',", 'e2e',
  'tușa trimisă înainte de blocarea stratului ocolește lacătul (selecția dată acțiunii)')
o('E36', E, "        setSculpturi(plecaToate('bagheta'));\n        setBagheta({ instanta, nod, toleranta });", "        setBagheta({ instanta, nod, toleranta });", 'e2e',
  'bagheta pornită nu oprește modul Sculptează')
o('E37', M, "    return () => { panza.style.cursor = vechi; };", "    return undefined;", 'e2e',
  'cursorul de cruce nu se pune la loc când modul nu mai e deschis (rămâne după Gata)')
o('E38', E, "  return revine ? t : [...t, { id: id(), cerere: c, pleaca: null }];", "  return [...t, { id: id(), cerere: c, pleaca: null }];", 'e2e',
  'același relief cerut din nou cât modul lui pleacă face un mod nou (cel vechi pleacă mai departe)')
o('E39', E, "      setVedere3d(false);\n      setSculpturi((s) => cuSculptura(", "      setSculpturi((s) => cuSculptura(", 'e2e',
  '„Sculptează…” pornit din panou lasă vederea 3D deschisă peste mod (ADR 0350, 20.1↑l-2)')
o('E40', E, "  useEffect(() => { if (vedere3d) setSculpturi(plecaToate('vedere3d')); }, [vedere3d]);", "  useEffect(() => { setSculpturi(plecaToate('vedere3d')); }, [vedere3d]);", 'e2e',
  'închiderea vederii 3D face să plece și modul abia pornit din panou')

# Din 22.A↑-5 (recenzia lui 22.A↑-4): o singură regulă a ieșirilor (ce e nepus, o singură funcție de ieșire), `nesalvat()` cu
# tușele nepuse, criteriul dialogului al ușii (`usaSculptura.dialog`), tăietorul și valorile de dinainte ale tușei, tastele.
A = 'src/app/App.tsx'
o('S45', S, "    taie: taietorTusa(g, R).adauga,", "    taie: taietorTusa(g, R / 2).adauga,", 's',
  'tăietorul tușei cu altă rază decât a pensulei ei (marginea R, nu 2R)')
o('S46', S, "    vechi: cubOrig,", "    vechi: (i, j) => cubOrig(j, i),", 's',
  'valorile de dinaintea tușei citite greșit (peticul tușei renunțate nu se șterge bine)')
o('E41', M, "    return (l.trage && !l.tusaPierduta && l.puncte.length > 0 ? 1 : 0) + l.deLaRand;", "    return l.deLaRand;", 'e2e',
  'tragerea în curs nu e numărată la ieșire (altă foaie, Delete, reîncărcarea)')
o('E42', M, "    if (politica === 'renunta' && l.trage) { renuntaLaTragere(); return; }\n", "", 'e2e',
  'Escape în timpul tragerii o pune, nu o renunță (cum spune ADR-ul)')
o('E43', M, "    if (!spusa) setRenuntate((n) => n + 1);", "", 'e2e',
  'tragerea renunțată cu Escape nu se spune pe bandă')
o('E44', M, "    incheieTragerea();\n    if (politica === 'asteapta') return;", "    if (politica === 'asteapta') return;", 'e2e',
  'o ieșire care pune nu încheie tragerea în curs (fără tușe la rând, modul iese și tragerea se pierde)')
o('E45', A, " || [...usaSculptura.nepuse].some((n) => n() > 0);", ";", 'e2e',
  '`nesalvat()` nu socotește tușele nepuse: reîncărcarea și „Proiectele” nu mai întreabă')
o('E46', A, "  usaSculptura.dialog = dialogDeschis.current;\n", "", 'e2e',
  'criteriul dialogului nu e al ușii: cât bucata dialogului se încarcă, tușa e refuzată')
o('E47', M, "      if (e.key === ' ' && e.type === 'keyup') spatiu = false;\n", "", 'e2e',
  'spațiul eliberat sub un dialog rămâne ținut: tușa de după nu se mai trage')
o('E48', M, "document.activeElement?.closest('dialog, [role=\"dialog\"], [role=\"menu\"]') != null", "false", 'e2e',
  'Escape cu meniul contului deschis închide modul, nu meniul')
o('E49', M, "  useEffect(() => { if (!relief) iesire(pleaca === 'foaie' ? 'foaie' : 'sterge'); }, [relief === null]);",
  "  useEffect(() => { if (!relief) termina(); }, [relief === null]);", 'e2e',
  'relieful plecat (altă foaie, Delete) închide modul fără să spună ce n-a fost pus')
o('E50', M, "      l.puse++;\n      l.deLaRand--;", "      l.puse++;", 'e2e',
  'o tușă pusă rămâne socotită nepusă: reîncărcarea întreabă și după ce totul s-a pus')
o('E51', M, "    if (inert) { L.current.cursor = null; iesire('masina'); return; }", "    if (inert) { L.current.cursor = null; return; }", 'e2e',
  'fereastra Mașina deschisă în timpul tragerii nu o încheie (tragerea continuă nevăzută)')

SETURI = {
    's': ['test/unit/relief.sculptura.test.ts', 'test/unit/relief.sculptura.intinde.test.ts',
          'test/unit/relief.sculptura.egalitate.test.ts', 'test/unit/relief.sculptura.margini.test.ts',
          'test/unit/relief.sculptura.taiere.test.ts'],
    'm': ['test/unit/relief.sculptura.mod.test.ts'],
}
E2E = ['test/e2e/relief.sculptura.spec.ts', 'test/e2e/relief.sculptura.iesiri.spec.ts', 'test/e2e/relief.sculptura.pierderi.spec.ts',
       'test/e2e/relief.sculptura.iesiri.toate.spec.ts', 'test/e2e/relief.sculptura.usa.spec.ts']
