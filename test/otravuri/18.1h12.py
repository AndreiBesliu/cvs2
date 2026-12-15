# Lista de otrăvuri a feliei 18.1↑h-12 (relieful scrie blocuri de tăieri, ADR 0324), 12.12.2026, alese de autor: blocul fiecărei
# bucăți (punctele, ordinea axelor, avansurile, numărătoarea, blocul gol), ultima poziție citită din bloc (`ultimaPozitie`, pentru
# „cel mai scurt drum”) și probele vechi care citesc mișcările reliefului (desfăcute). Fiecare trebuie prinsă de
# `relief.blocuri.test.ts` (și de probele vechi, unde e cazul). Plus un martor, care nu schimbă nimic și trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


RF = 'src/cam/reliefFinisare.ts'
JB = 'src/cam/job.ts'
AJ = 'test/unit/ajutor-relief-finisare.ts'

o('C00', RF, "        // Punctele bucății, într-un bloc de tăieri (ADR 0324, felia 18.1↑h-12): aceleași tăieri, ținute în două tablouri.",
  "        // Punctele bucății, într-un bloc de tăieri (ADR 0324, felia 18.1↑h-12): aceleași tăieri, ținute în două tablouri (martor).",
  'blocuri', 'martorul (trebuie să scape)')
o('C01', RF, "            puncte[3 * k] = xq; puncte[3 * k + 1] = yq; puncte[3 * k + 2] = zq;",
  "            puncte[3 * k] = yq; puncte[3 * k + 1] = xq; puncte[3 * k + 2] = zq;", 'blocuri', 'X și Y schimbate în bloc')
o('C02', RF, "            puncte[3 * k] = xq; puncte[3 * k + 1] = yq; puncte[3 * k + 2] = zq;",
  "            puncte[3 * k] = xq; puncte[3 * k + 1] = yq; puncte[3 * k + 2] = zq || 0;", 'blocuri', '−0 pierdut pe Z în bloc (echivalentă: cota liniei nu iese niciodată −0; pe castronul cu marginea la −0 din grilă, cotele de pe margine ies +0)')
o('C03', RF, "            avansuri[k] = avansSpre(px, py, pz, xq, yq, zq);",
  "            avansuri[k] = o.avans;", 'blocuri', 'avansul de plonjare pierdut pe coborârile abrupte din bloc')
o('C04', RF, "            k++; px = xq; py = yq; pz = zq;",
  "            k++; px = xq; py = yq;", 'blocuri', 'avansul socotit față de Z-ul greșit (punctul dinainte nu-și ține cota)')
o('C05', RF, "        pentruPunctele(l.z, a, b, fund, () => { nb++; });",
  "        pentruPunctele(l.z, a, b, fund, () => { nb++; });\n        nb = Math.max(0, nb - 1);", 'blocuri',
  'blocul pierde ultimul punct al bucății')
o('C06', RF, "        if (nb > 0) {\n          const puncte",
  "        if (nb >= 0) {\n          const puncte", 'blocuri', 'bloc gol scris pentru o bucată fără puncte (echivalentă: o bucată are cel puțin două puncte; linia aliniată cu un singur punct cere o freză mai mică decât celula, refuzată, iar cea nealiniată are cel puțin două)')
o('C07', RF, "          m.push({ tip: 'taieri', puncte, avansuri });",
  "          for (let i = 0; i < nb; i++) m.push({ tip: 'taiere', la: { X: puncte[3 * i]!, Y: puncte[3 * i + 1]!, Z: puncte[3 * i + 2]! }, avans: avansuri[i]! });",
  'blocuri', 'relieful nu mai scrie blocuri (tăierile, una câte una)')
o('C08', RF, "          let k = 0, px = x0, py = y0, pz = z0;",
  "          let k = 0, px = x0, py = y0, pz = z0 + 1;", 'blocuri', 'primul avans al blocului socotit de la alt punct')
o('C09', JB, "      if (n >= 3) { x ??= m.puncte[n - 3]!; y ??= m.puncte[n - 2]!; }",
  "", 'blocuri', 'ultima poziție sare peste bloc (începutul bucății, nu capătul ei)')
o('C10', JB, "      if (n >= 3) { x ??= m.puncte[n - 3]!; y ??= m.puncte[n - 2]!; }",
  "      if (n >= 3) { x ??= m.puncte[0]!; y ??= m.puncte[1]!; }", 'blocuri', 'ultima poziție: primul punct al blocului')
o('C11', JB, "      if (n >= 3) { x ??= m.puncte[n - 3]!; y ??= m.puncte[n - 2]!; }",
  "      if (n >= 3) { x ??= m.puncte[n - 2]!; y ??= m.puncte[n - 1]!; }", 'blocuri', 'ultima poziție: axele decalate (Y, Z)')
o('C12', AJ, "  for (const m of desfaMiscari(miscari)) {\n    // Un bloc rămas nedesfăcut",
  "  for (const m of miscari) {\n    // Un bloc rămas nedesfăcut", 'vechi',
  'pașii vârfului pentru oracolul 3D sar blocurile (proba veche ar judeca doar legăturile)')

SETURI = {
    'blocuri': ['test/unit/relief.blocuri.test.ts'],
    'vechi': ['test/unit/relief.blocuri.test.ts', 'test/unit/reliefFinisare.test.ts', 'test/unit/reliefFinisare.toroidala.test.ts'],
}
