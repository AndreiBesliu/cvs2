# Lista de otrăvuri a feliei 10.9↑a (guilloche, partea pură: spirograful și rozeta; ADR 0188), 21.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/model/guilloche.ts'

o('G01', F, "  const k = fel === 'hipo' ? R - r : R + r, q = k / r, sd = fel === 'hipo' ? 1 : -1;", "  const k = fel === 'hipo' ? R - r : R + r, q = k / r, sd = 1;", 'gu', 'epitrohoida cu semnul hipotrohoidei')
o('G02', F, "      const dx = -k * Math.sin(t) - sd * d * q * Math.sin(w), dy = k * Math.cos(t) - d * q * Math.cos(w);", "      const dx = -k * Math.sin(t) - sd * d * Math.sin(w), dy = k * Math.cos(t) - d * Math.cos(w);", 'gu', 'derivata fără factorul q: Hermite cu tangentele greșite')
o('G03', F, "  const nTure = ri / cmmdc(Ri, ri);", "  const nTure = Ri / cmmdc(Ri, ri);", 'gu', 'numărul de ture din R, nu din r')
# Fără G04 („garda abaterii scoasă”): anvelopa ajunge sub toleranță pe orice hartă netedă, iar spirograful e neted, deci
# refuzul `abatere` e o pază care nu se atinge azi (ca S02 la chenar). Echivalentă; închiderea și numerele au G12, G13.
o('G05', F, "  if (s.fel === 'hipo' && ri >= Ri) return { ok: false, motiv: 'valori' };", "", 'gu', 'r ≥ R la hipotrohoidă nu se mai refuză')
o('G06', F, "  if (nTure > TURE_MAXIME) return { ok: false, motiv: 'ture' };", "", 'gu', 'prea multe ture nu se mai refuză')
o('G07', F, "    const d = s.d + k * o.pasD;", "    const d = s.d;", 'gu', 'straturile au același d')
o('G08', F, "  const a = (rotire * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);", "  const a = rotire, ca = Math.cos(a), sa = Math.sin(a);", 'gu', 'rotirea în radiani, nu în grade')
o('G09', F, "  const pas = o.unghi >= 360 ? 360 / o.n : o.unghi / (o.n - 1);", "  const pas = o.unghi / o.n;", 'gu', 'un unghi sub cerc împărțit la n, nu la n − 1')
o('G10', F, "    const f = 1 - ((1 - o.scala) * k) / (o.n - 1);", "    const f = 1 - ((1 - o.scala) * k) / o.n;", 'gu', 'ultima copie nu ajunge la scala cerută')
o('G11', F, "compune(rotatie(k * (pas + o.rasucire)), compune(scalare(f),", "compune(rotatie(k * pas), compune(scalare(f),", 'gu', 'răsucirea nu se mai aplică')
o('G12', F, "  if (Math.hypot(ultim.p.x - prim.p.x, ultim.p.y - prim.p.y) > 1e-6) return 'abatere';\n  const varfuri = v.slice(0, -1);", "  const varfuri = v.slice(0, -2);", 'gu', 'calea pierde ultimul segment (și garda închiderii)')
o('G13', F, "  const T = 2 * Math.PI * nTure, n = SEGMENTE_PE_TURA * nTure;", "  const T = 2 * Math.PI * nTure - 0.01, n = SEGMENTE_PE_TURA * nTure;", 'gu', 'curba se oprește puțin înainte de capăt (garda închiderii trebuie să refuze)')

SETURI = {
    'gu': ['test/unit/guilloche.test.ts'],
}
E2E = []
