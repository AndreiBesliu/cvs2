# Lista de otrăvuri a feliei 28.2↑-42: locul barei selecției, o regulă (`src/canvas/locBara.ts`): sub formă, deasupra ei,
# în ea; toată în zona liberă; fără niciun mâner al Transformării atins (recenzia 51108822043).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/canvas/locBara.ts'
P = 'src/canvas/Panza.tsx'
SETURI = {'loc': ['test/unit/locBara.test.ts']}
E2E = ['test/e2e/bara.selectie.zona.spec.ts', 'test/e2e/bara.selectie.rotire.spec.ts']

o('L01', L, "  const loc = [sub, deasupra - h].find((top) => top >= z.y0 + 8 && top + h <= z.y1 - 8);",
  "  const loc = [sub, deasupra - h].find(() => true);", 'loc', 'locul iese din zona liberă')
o('L02', L, "  return loc ?? Math.min(Math.max(c.y0 + DISTANTA, susZona), z.y1 - 8 - h);", "  return loc ?? Math.max(deasupra - h, z.y0 + 8);", 'loc',
  'fără loc afară, bara urcă peste mânerele de sus')
o('L03', L, "  const sub = cuRotire ? c.y1 + 16 + ETICHETA_PX + 10 : c.y1 + DISTANTA;", "  const sub = cuRotire ? c.y1 + 16 + ETICHETA_PX + 10 : c.y1;",
  'loc', 'sub formă, bara atinge mânerele de jos')
o('L08', L, "  const sub = cuRotire ? c.y1 + 16 + ETICHETA_PX + 10 : c.y1 + DISTANTA;", "  const sub = c.y1 + DISTANTA;", 'loc',
  'sub formă, cu Transformarea, bara acoperă eticheta gestului de sub cutie (proba DXF din import.spec.ts)')
o('L09', L, "  const susZona = cuRotire ? z.y0 + 8 + ETICHETA_PX + 4 : z.y0 + 8;", "  const susZona = z.y0 + 8;", 'loc',
  'în formă, cu Transformarea, bara acoperă eticheta gestului de sub barele de sus')
o('L04', L, "  const deasupra = cuRotire ? c.y0 - ROTIRE_PX - ETICHETA_PX - 4 : c.y0 - 10;", "  const deasupra = cuRotire ? c.y0 - ROTIRE_PX - 10 : c.y0 - 10;",
  'loc', 'deasupra, bara acoperă eticheta gestului')
o('L05', L, "  const deasupra = cuRotire ? c.y0 - ROTIRE_PX - ETICHETA_PX - 4 : c.y0 - 10;", "  const deasupra = c.y0 - ROTIRE_PX - ETICHETA_PX - 4;",
  'e2e', 'locul mânerului se lasă și fără Transformare')
o('L06', P, "      const inaltime = Math.max(inaltimeBara, 46 + inaltimeTraseu);", "      const inaltime = 46;", 'e2e',
  'înălțimea barei (cu bara traseului de sub ea), neștiută')
o('L07', L, "    zona: z ? { x0: z.x, y0: z.y, x1: z.x + z.w, y1: z.y + z.h } :",
  "    zona: z && false ? { x0: z.x, y0: z.y, x1: z.x + z.w, y1: z.y + z.h } :", 'e2e', 'zona liberă neștiută')

# Felia 28.2↑-43 (recenzia 51150160226): golul de sub cutie, aliniat cu banda etichetei din `Manere`.
o('L10', L, "  const sub = cuRotire ? c.y1 + 16 + ETICHETA_PX + 10 : c.y1 + DISTANTA;", "  const sub = cuRotire ? c.y1 + 16 + ETICHETA_PX + 4 : c.y1 + DISTANTA;",
  'loc', 'eticheta nu mai încape sub cutie, cu 4 px, și sare sub barele de sus, peste formă')
E = 'src/app/Editare.tsx'
E2E += ['test/e2e/noduri.refuz.spec.ts']
o('C01', P, "      setRegulaBara('cazuta');\n", "", 'e2e', 'fără bucata regulii, bara rămâne ascunsă')
o('C02', P, "      reportError(e instanceof Error ? e : new Error(`bara selecției: ${String(e)}`));\n", "", 'e2e',
  'fără bucata regulii, eroarea nu ajunge în jurnal')
o('N01', E, """        if (!rez.ok) {
          setMotiv(t(rez.motiv));
          return;
        }
        setAles({ e: k, i: lat.i + 1 });""", "        setAles({ e: k, i: lat.i + 1 });", 'e2e',
  'dublul clic pe o latură refuzat: alt nod ales, fără motiv')
o('N02', E, """      const rez = aplicaForma(r.cale, elemente[ales.e]!.nod);
      if (!rez.ok) {
        setMotiv(t(rez.motiv));
        return;
      }""", "      aplicaForma(r.cale, elemente[ales.e]!.nod);", 'e2e', 'tipul nodului refuzat: fără motiv')
