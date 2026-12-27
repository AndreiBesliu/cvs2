# Lista de otrăvuri a feliei 16.A↑g-4 (setul pe material, pe foaia fiecărui rând, cu „Toate foile”; ADR 0305 §3), 12.12.2026,
# aleasă de autor: biblioteca pe un material (socotită o dată pe etichetă, cu seturile), „Pe toate (N)” și valorile noi pe toate
# cu biblioteca fiecărui rând (și pe relief), materialul pus pe rânduri și, în fereastră, listele, nota și biblioteca rândului
# ținute pe material.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FZ = 'src/model/freza.ts'
ER = 'src/ui/exportRand.ts'
EL = 'src/ui/exportRelief.ts'
EC = 'src/app/ExportConectat.tsx'
DE = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'
FF = 'src/ui/FisaFinisare.tsx'

# ── Martorul ─────────────────────────────────────────────────────────────────────────────────────────────────────────
o('M00', FZ, "/** Biblioteca văzută pe un material: frezele", "/** Biblioteca văzută pe un material (martor): frezele", 'u',
  'martorul: un comentariu schimbat nu prinde nimic')
# ── Biblioteca pe un material ────────────────────────────────────────────────────────────────────────────────────────
o('M01', FZ, "    const g = gata.get(eticheta);", "    const g = gata.values().next().value;", 'u', 'prima etichetă cerută ține loc tuturor')
o('M02', FZ, "      if (r.set !== null) seturi.set(f.id, r.set);\n", "", 'u', 'numele seturilor pierdute')
o('M03', FZ, "    gata.set(eticheta, b);", "", 'u', 'socotită din nou la fiecare cerere (alt obiect)')
# ── „Pe toate (N)” și valorile noi pe toate ──────────────────────────────────────────────────────────────────────────
o('M04', ER, "    const b = biblioteca(k);", "    const b = biblioteca(Object.keys(param)[0] ?? k);", 'u', '„Pe toate (N)” cu biblioteca primului rând')
o('M05', ER, "    const fk = biblioteca(k)?.find((x) => x.id === f.id) ?? f;", "    const fk = f;", 'u',
  'valorile noi ale rândului apăsat pe toate rândurile')
o('M06', ER, "    if (!chei.has(k)) continue;\n    const fk", "    const fk", 'u', 'valorile noi și pe rândurile nevăzute')
o('M07', EL, "stareOrigineRelief(r, biblioteca(k))?.fel === 'schimbata'", "stareOrigineRelief(r, biblioteca(Object.keys(randuri)[0] ?? k))?.fel === 'schimbata'", 'u',
  '„Pe toate (N)” pe relief cu biblioteca primului rând')
o('M08', EL, "cuValorileNoiRelief(r, biblioteca(k)?.find((x) => x.id === f.id) ?? f, text)", "cuValorileNoiRelief(r, f, text)", 'u',
  'valorile noi pe relief: ale rândului apăsat pe toate')
# ── Fereastra (e2e) ──────────────────────────────────────────────────────────────────────────────────────────────────
o('E01', EC, "      ...cuMaterial,\n      // Câte căi deschise", "      // Câte căi deschise", 'e2e', 'rândurile fără materialul foii (fără set)')
# 20.2↑a-2 (27.12): ancora mutată pe codul de azi (decuparea 3D trece prin aceeași chemare, cu `decupare3d`).
o('E02', EC, "const k = `${material ?? ''}\\u0000${r.tip}/${r.latura}${dec ? '/decupare3d' : ''}`;", "const k = `${r.tip}/${r.latura}${dec ? '/decupare3d' : ''}`;", 'e2e',
  'listele ținute după tăietură, nu și după material: primul rând cerut le dă tuturor')
o('E03', EC, "      const gata = peFoaie.get(material);", "      const gata = peFoaie.values().next().value;", 'e2e',
  'biblioteca notei: prima foaie cerută ține loc tuturor')
o('E04', DE, "bibliotecaToata(materialRand.get(k) ?? null)", "bibliotecaToata(null)", 'e2e',
  '„Pe toate” cu biblioteca fără material pe toate rândurile')
o('E05', FO, "  const material = o.material ?? null;\n  const bib", "  const material = null;\n  const bib", 'e2e',
  'fișa unui rând vede biblioteca fără material')
o('E06', EC, "  const material = doc.foi[0] ? materialFoaie(doc.foi[0]) : null;", "  const material = null as string | null;", 'e2e',
  'nicio foaie nu-și dă materialul rândurilor')

SETURI = {
    'u': ['test/unit/freza.materialFoi.test.ts'],
}
E2E = ['test/e2e/freze.material.foi.spec.ts', 'test/e2e/freze.material.proiect.spec.ts']
