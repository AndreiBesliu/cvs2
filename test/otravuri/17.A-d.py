# Lista de otrăvuri a feliei 17.A↑d (rândul texturii în fereastra exportului; ADR 0307), aleasă de autor: rândul oferit (fără
# profilul desenat), câmpurile scrise (marginile, semnul unghiului, dus-întors), scrierea prin îmbinare (octet cu octet, cheia
# necunoscută, distanța dintre rânduri, ce pleacă la alt fel), grupurile, desenul scobiturii față de lucrare și, în e2e, fișa:
# valorile rolului la trecerea pe textură, refuzul, „Altă variantă”, forma, marginea, redeschiderea și programul rolului.
# Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere
# `.tmp/pw.config.ts`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ER = 'src/ui/exportRand.ts'
VO = 'src/app/valoriOperatii.ts'
FF = 'src/model/formaFrezei.ts'
DE = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'
GR = 'src/ui/exportGrupuri.ts'
DC = 'src/ui/exportDeseneCalcul.ts'
EC = 'src/app/ExportConectat.tsx'

o('X00', DC, "export function scobituraDesen(", "const NEFOLOSIT_TX = 1;\nexport function scobituraDesen(", 'u',
  'martorul (trebuie să scape)')
# ── Rândul oferit ──────────────────────────────────────────────────────────────────────────────────────────────────────
o('F01', FF, "  if (o.tip === 'textura') return formaPeRand(o.scula.forma) && o.scula.forma?.tip !== 'profil';",
  "  if (o.tip === 'textura') return formaPeRand(o.scula.forma);", 'u', 'rândul texturii oferit și cu profilul desenat')
o('F02', FF, "  if (o.tip === 'textura') return formaPeRand(o.scula.forma) && o.scula.forma?.tip !== 'profil';",
  "  if (o.tip === 'textura') return false;", 'u', 'textura fără rând')
# ── Câmpurile scrise ────────────────────────────────────────────────────────────────────────────────────────────────────
o('R01', ER, "    ['unghi-textura', citit(p.unghiTextura, (x) => Math.abs(x) <= M.unghiTextura, true)],",
  "    ['unghi-textura', citit(p.unghiTextura, (x) => Math.abs(x) <= M.unghiTextura)],", 'u', 'unghiul fără semn')
o('R02', ER, "    ['lungime-min-textura', citit(p.lungimeMinTextura, (x) => x > 0 && x <= M.lungimeTextura)],",
  "    ['lungime-min-textura', citit(p.lungimeMinTextura, (x) => x >= 0 && x <= M.lungimeTextura)],", 'u', 'lungimea cea mai mică 0 primită')
o('R03', ER, "    ['suprapunere-textura', citit(p.suprapunereTextura, (x) => x >= 0 && x <= M.lungimeTextura)],",
  "    ['suprapunere-textura', citit(p.suprapunereTextura, (x) => x > 0 && x <= M.lungimeTextura)],", 'u', 'suprapunerea 0 refuzată')
o('R04', ER, "    ['adancime-min-textura', citit(p.adancimeMinTextura, (x) => x > 0 && x <= M.adancimeMinTextura)],",
  "    ['adancime-min-textura', citit(p.adancimeMinTextura, (x) => x > 0)],", 'u', 'adâncimea cea mai mică fără margine de sus')
o('R05', ER, "    unghiTextura: text(x.unghi), lungimeMinTextura: text(x.lungimeMin), lungimeMaxTextura: text(x.lungimeMax),",
  "    unghiTextura: text(x.unghi), lungimeMinTextura: text(x.lungimeMax), lungimeMaxTextura: text(x.lungimeMin),", 'u',
  'câmpurile rândului cu lungimile inversate')
# ── Scrierea ────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('V01', VO, "  const textura = { ...(o.textura ?? {}), ...valori } as NonNullable<Operatie['textura']>;",
  "  const textura = { ...valori } as NonNullable<Operatie['textura']>;", 'u', 'textura rândului înlocuiește textura documentului: cheia necunoscută pleacă')
o('V02', VO, "  const pasLateral = v?.pasLateral ?? o.pasLateral ?? pasLateralTextura(scula.diametru);",
  "  const pasLateral = o.pasLateral ?? v?.pasLateral ?? pasLateralTextura(scula.diametru);", 'u', 'distanța dintre rânduri a documentului, nu a rândului')
o('V04', VO, "  'despartire', 'coborare', 'retragereCompleta', 'directie', 'rest', 'strategie', 'incrustatie', 'incrustatieDreapta', 'decalare', 'canelura',\n  'incrucisari', 'fundPlat', 'tesire', 'perna',",
  "  'despartire', 'coborare', 'retragereCompleta', 'directie', 'rest', 'strategie', 'incrustatie', 'incrustatieDreapta', 'canelura',\n  'incrucisari', 'fundPlat', 'tesire', 'perna',", 'u',
  'decalarea profilului rămâne pe textură')
o('V05', VO, "    ...o, ...(v ?? {}), scula: sculaScrisa(o.scula, scula), tip: 'textura', latura: 'interior', urechi: null, rampa: null, intrari: null,",
  "    ...o, ...(v ?? {}), scula: sculaScrisa(o.scula, scula), tip: 'textura', urechi: null, rampa: null, intrari: null,", 'u',
  'latura profilului rămâne pe textură')
o('V06', VO, "  'incrucisari', 'textura',\n] as const;", "  'incrucisari',\n] as const;", 'u', 'textura rămâne pe o teșire')
o('V07', VO, "incrustatieDreapta: _incDreapta, tesire: _tes, textura: _tx, ...rest", "incrustatieDreapta: _incDreapta, tesire: _tes, ...rest", 'u',
  'textura rămâne pe un profil, un buzunar, o găurire sau un V-carve')
o('V08', VO, "  if (tip === 'textura') return texturaScrisa(o, v, scula);\n", "", 'u', 'textura scrisă ca profil')
# ── Grupurile ───────────────────────────────────────────────────────────────────────────────────────────────────────────
o('G01', GR, "  if (f.tip === 'textura') return ['taietura', 'freza', 'adancime', 'randuri', 'scobituri', 'margine-textura'];",
  "  if (f.tip === 'textura') return [...comune, 'randuri', 'scobituri', 'margine-textura'];", 'u', 'textura cu grupul sensului')
o('G02', GR, "rotunda: 'freza',\n  adancime: 'adancime', pas: 'adancime', decalare: 'adancime', canelura: 'capete', incrucisari: 'incrucisari', perete: 'perete', perna: 'perna', textura: 'scobituri',",
  "rotunda: 'freza',\n  adancime: 'adancime', pas: 'adancime', decalare: 'adancime', canelura: 'capete', incrucisari: 'incrucisari', perete: 'perete', perna: 'perna', textura: 'randuri',",
  'u', 'greșeala texturii spusă la rânduri')
# ── Desenul scobiturii ──────────────────────────────────────────────────────────────────────────────────────────────────
o('C01', DC, "  const N = 2 * Math.ceil(Math.sqrt(d / 0.005) / 2);\n  const puncte: Array<readonly [number, number]> = [[0, 0]];",
  "  const N = Math.ceil(Math.sqrt(d / 0.005));\n  const puncte: Array<readonly [number, number]> = [[0, 0]];", 'u', 'scobitura desenată pe alt număr de bucăți')
o('C02', DC, "  if (forma === 'v') return [[0, 0], [0.5, -d], [1, 0]];", "  if (forma === 'v') return [[0, 0], [0.5, -d / 2], [1, 0]];", 'u',
  'V-ul desenat la jumătatea adâncimii')
# ── Fișa (e2e) ──────────────────────────────────────────────────────────────────────────────────────────────────────────
o('E01', FO, "                    const adancime = Math.min(ADANCIME_TEXTURA, pas);", "                    const adancime = pas;", 'e2e',
  'adâncimea texturii noi cât pasul')
o('E02', FO, "                      ...fara, tip: 'textura' as const, adancime: text(adancime), pasLateral: text(pasLateralTextura(d)),",
  "                      ...fara, tip: 'textura' as const, adancime: text(adancime), pasLateral: text(d / 2),", 'e2e', 'rândurile la D / 2')
o('E03', FO, "texturaImplicita(d, adancime, o.samanta ?? 1)", "texturaImplicita(d, adancime, 1)", 'e2e', 'sămânța fixă, nu a piesei')
o('E04', FO, "          onClick={() => { schimba(o.cheie, { samantaTextura: samantaUrmatoare(p.samantaTextura ?? 1) }); }}>",
  "          onClick={() => { schimba(o.cheie, { samantaTextura: p.samantaTextura ?? 1 }); }}>", 'e2e', '„Altă variantă” nu schimbă nimic')
o('E05', FO, "          onAlege={(v: 'arc' | 'v') => { schimba(o.cheie, { formaTextura: v }); }}", "          onAlege={(v: 'arc' | 'v') => { schimba(o.cheie, { formaTextura: 'arc' }); }}", 'e2e',
  'forma V nu se alege')
o('E06', FO, "          onAlege={(v: 'inauntru' | 'centru') => { schimba(o.cheie, { margineTextura: v }); }}", "          onAlege={(v: 'inauntru' | 'centru') => { schimba(o.cheie, {}); }}", 'e2e',
  'marginea nu se alege')
o('E07', DE, "    textura: p !== undefined && (p.tip !== 'textura' || (campuriTexturaGresite(p).length === 0", "    textura: p !== undefined && (true || (campuriTexturaGresite(p).length === 0", 'e2e',
  'un câmp greșit nu oprește Exportă')
o('E08', DE, "        : inchise && o.valori.tip === 'tesire' ? 'tesire' : inchise && o.valori.tip === 'textura' ? 'textura'",
  "        : inchise && o.valori.tip === 'tesire' ? 'tesire' : false ? 'textura'", 'e2e', 'redeschisă, fereastra nu recunoaște textura')
o('E09', DE, "      ...(o.valori.textura ? campuriTextura(o.valori.textura, text) : {}),", "", 'e2e', 'redeschisă, câmpurile texturii pleacă')
o('E10', DE, "      const textura = texturaDinRand(p), pasLateral = citesteNumar(p.pasLateral);", "      const textura = texturaDinRand(p), pasLateral = citesteNumar(p.pas);", 'e2e',
  'distanța dintre rânduri scrisă din pas')
o('E11', EC, "          ...(o.pasLateral !== undefined ? { pasLateral: o.pasLateral } : {}),\n        } : {}),\n      },\n    };\n  }));",
  "        } : {}),\n      },\n    };\n  }));", 'e2e', 'distanța dintre rânduri a documentului nu ajunge în fereastră')
o('E12', EC, "      samanta: samantaDin(piesa.id),", "      samanta: 1,", 'e2e', 'sămânța ferestrei nu e a piesei')

SETURI = {
    'u': ['test/unit/export.textura.test.ts', 'test/unit/export.grupuri.test.ts', 'test/unit/export.desene.test.ts', 'test/unit/textura.program.test.ts'],
}
E2E = ['test/e2e/export.textura.spec.ts']
