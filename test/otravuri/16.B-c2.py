# Lista de otrăvuri a feliei 16.B↑c-2 (încrucișările întoarse pe desen; ADR 0306 §2), aleasă de autor: încrucișările piesei
# pe fiecare copie (ordinea căilor, direcția trecerilor, cererea prin workerul CAM), regula întoarcerii (pragul razei, cea mai
# apropiată încrucișare, paritatea, coordonatele piesei, punctele moarte), modul pânzei (clicul, desenul de deasupra), legarea
# (butonul, numărul din rând, scrierea la „Gata”).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`
# în clonă).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PI = 'src/cam/incrucisariPiesei.ts'
AC = 'src/app/incrucisariAleseCalcul.ts'
CC = 'src/jobs/calculCam.ts'
MI = 'src/app/ModIncrucisari.tsx'
AP = 'src/app/App.tsx'
EC = 'src/app/ExportConectat.tsx'
FO = 'src/ui/FisaOperatie.tsx'

# ── Încrucișările piesei (workerul CAM) ────────────────────────────────────────────────────────────────────────────────
o('P01', PI, "    pe.set(t.instanta, [...(pe.get(t.instanta) ?? []), t]);", "    pe.set(t.instanta, [t, ...(pe.get(t.instanta) ?? [])]);", 'm',
  'căile operației în ordinea inversă: alternarea nu mai e a lucrării')
o('P02', PI, "          { ...x.treceri[0], t: directie(cai[x.treceri[0].cale] as Contur, x.treceri[0].s) },",
  "          { ...x.treceri[0], t: directie(cai[x.treceri[1].cale] as Contur, x.treceri[1].s) },", 'm',
  'direcția primei treceri luată de pe cealaltă cale: desenul împletiturii greșit')
o('P03', PI, "    if (i.piesa !== cerere.piesa || !lista || lista.length === 0) continue;", "    if (!lista || lista.length > 1) continue;", 'm',
  'copiile piesei pierdute (doar cele cu o singură cale)')
o('P04', CC, "    case 'incrucisari':\n      return { raspuns: incrucisariPiesei(c.document, c.cerere, c.indexFoaie ?? 0), transfer: [] };\n", '', 'm',
  'cererea nu ajunge în workerul CAM')
# ── Regula întoarcerii ─────────────────────────────────────────────────────────────────────────────────────────────────
o('R01', AC, "  return best >= 0 && bd <= raza + PRAG ? best : -1;", "  return best >= 0 && bd < raza ? best : -1;", 'm',
  'un punct la exact 0,5 mm nu mai întoarce (lucrarea îl ia)')
o('R02', AC, "    if (d < bd) { bd = d; best = k; }", "    if (best < 0 && d <= raza) { bd = d; best = k; }", 'm',
  'prima încrucișare din rază, nu cea mai apropiată')
o('R03', AC, "    if (k >= 0) rez[k] = !rez[k];", "    if (k >= 0) rez[k] = true;", 'm', 'două puncte pe aceeași încrucișare o întorc (ar trebui să se anuleze)')
o('R04', AC, "  if (ale.length % 2 === 1) return rest;", "  if (ale.length > 0) return rest;", 'm',
  'o încrucișare cu două puncte nu se mai întoarce: punctele pleacă, dar ea rămâne neîntoarsă')
o('R05', AC, "  return [...rest, aplica(inversa(copie.matrice) as Matrice, x.punct)];", "  return [...rest, x.punct];", 'm',
  'punctul scris în lume, nu în coordonatele piesei: pe o copie mutată întoarce altceva')
o('R06', AC, "  const puncte = inversate.filter((q) => tinta(c0, q, raza) >= 0);", "  const puncte = [...inversate];", 'm',
  'punctele fără încrucișare rămân în proiect la „Gata”')
# ── Modul pânzei ───────────────────────────────────────────────────────────────────────────────────────────────────────
o('M01', MI, "      acum.current.inversate = l;\n      setInversate(l);\n", "      acum.current.inversate = l;\n", 'e2e',
  'clicul întoarce în memorie, dar pânza nu se schimbă')
o('M02', MI, "              data-sus={x.treceri[sus].cale}", "              data-sus={x.treceri[x.sus].cale}", 'e2e',
  'desenul arată mereu calea de deasupra a alternării implicite')
o('M03', MI, "      if (!b || b.d > PRINDERE_PX / v.scara) return;", "      if (!b || b.d > PRINDERE_PX) return;", 'e2e',
  'prinderea clicului în mm, nu în pixeli (la scara pânzei, clicul pe semn nu mai prinde)')
# ── Legarea ────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('L01', FO, "            onClick={() => { const r = incrucisariDinRand(p); if (r) onAlegeIncrucisari?.(o.cheie, r); }}>",
  "            onClick={() => undefined}>", 'e2e', 'butonul nu pornește modul')
o('L02', EC, "      ...(o.tip === 'profil' && (o.incrucisari?.inversate?.length ?? 0) > 0 ? { inversari: o.incrucisari?.inversate?.length ?? 0 } : {}),\n",
  '', 'e2e', 'fereastra nu mai spune câte puncte întoarse are operația')
o('L03', AC, "    return { ...o, incrucisari: { ...baza, ...(inversate.length > 0 ? { inversate: inversate.map((q) => ({ x: q.x, y: q.y })) } : {}) } };",
  "    return { ...o, incrucisari: { ...baza } };", 'm', '„Gata” nu scrie punctele în operație')
o('L04', AC, "    const { inversate: _vechi, ...baza } = o.incrucisari ?? dinRand;", "    const { inversate: _vechi, ...baza } = dinRand;", 'm',
  '„Gata” scrie încrucișările din rând peste cele din document (cheile lor pleacă)')
o('L05', AP, "    if (a) ruleaza(registru, 'document.aplica-operatii', context({ operatiiNoi: () => new Map([[a.piesa, operatii]]) }));",
  "    void a; void operatii;", 'e2e', '„Gata” nu ajunge în document')

SETURI = {
    'm': ['test/unit/incrucisariAlese.test.ts'],
}
E2E = ['test/e2e/incrucisari-desen.spec.ts']
