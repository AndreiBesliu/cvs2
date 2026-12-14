# Lista de otrăvuri a feliei 10.6↑b (textul în anvelopă; ADR 0184), 07.12.2026, alese de autor: când rămâne text (instanța
# mutată, singur, fără altă anvelopă), ghidurile în sistemul textului și ordinea lor, amprenta, reașezarea (cutia, ghidarea),
# scalarea, schema, plăcuțele, panoul.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


T = 'src/model/anvelopaText.ts'
I = 'src/text/inAnvelopa.ts'
B = 'src/model/blocText.ts'
L = 'src/text/placute.ts'
P = 'src/app/PanouText.tsx'

o('T01', T, "  if (!(Math.abs(M.a - 1) <= 1e-12 && Math.abs(M.b) <= 1e-12 && Math.abs(M.c) <= 1e-12 && Math.abs(M.d - 1) <= 1e-12)) return [...piese];", "", 'txt', 'un text întors sau oglindit rămâne text')
o('T02', T, "  p: { x: x.p.x - dx, y: x.p.y - dy },", "  p: { x: x.p.x, y: x.p.y },", 'txt', 'ghidurile nu se mută în sistemul textului')
o('T03', T, "  const [jos, sus] = g1.y <= g2.y ? [g1, g2] : [g2, g1];", "  const [jos, sus] = [g1, g2];", 'txt', 'ordinea alegerii hotărăște care ghid e jos')
o('T04', T, "text: { ...fara, anvelopa, amprenta: amprentaContururi(nou.radacina.copii) } }", "text: { ...fara, anvelopa, amprenta: b.amprenta } }", 'txt', 'amprenta veche: blocul nu se potrivește')
o('T05', T, "  if (forme.length !== 1 || !foaie || c.alese.length < 3) return [...piese];", "  if (forme.length < 1 || !foaie || c.alese.length < 3) return [...piese];", 'txt', 'un text ales cu altă formă rămâne text')
o('T06', T, "  if (!b || b.curba || b.anvelopa) return [...piese];", "  if (!b || b.curba) return [...piese];", 'txt', 'un text deja în anvelopă primește a doua anvelopă')
o('I01', I, "  for (const g of drept.glife) {\n    for (const c of g.cai) {\n      const b = cutieContur(c);", "  for (const g of drept.glife.slice(0, 1)) {\n    for (const c of g.cai) {\n      const b = cutieContur(c);", 'txt', 'cutia, doar din prima literă')
o('I02', I, "  const H = hartaGhiduri(jos, sus, k, a.ghidare);", "  const H = hartaGhiduri(jos, sus, k, 'lungime');", 'txt', 'ghidarea blocului ignorată la reașezare')
# 10.6↑b-2: un contur sărit de conversie face textul vectori.
o('S01', T, " || conturSarit(vechi.radacina, nou.radacina)) return [...piese];", ") return [...piese];", 'txt', 'un contur sărit lasă textul text, cu o literă dreaptă')
o('S02', T, "    if (!g || JSON.stringify(g) === JSON.stringify(f)) return true;", "    if (!g) return true;", 'txt', 'conturul sărit nu se vede (doar unul lipsă)')
o('I03', I, "      const v = anvelopaContur(c as Contur, H, a.toleranta, st);", "      const v = anvelopaContur(c as Contur, H, 1, st);", 'txt', 'toleranța blocului ignorată la reașezare')
o('B01', B, "      ...(anvelopa ? { anvelopa } : {}),", "", 'txt', 'scalarea uniformă nu crește ghidurile')
o('B02', B, "export const textNeuniformPosibil = (b: BlocText): boolean => !b.curba && !b.anvelopa && !((b.aldin ?? 0) > 0);", "export const textNeuniformPosibil = (b: BlocText): boolean => !b.curba && !((b.aldin ?? 0) > 0);", 'txt', 'un text în anvelopă rămâne text la scalarea neuniformă')
o('B03', B, "  v.check((b) => !(b.anvelopa && b.curba), 'textul în anvelopă nu stă pe o curbă'),", "", 'txt', 'schema primește anvelopa și curba împreună')
o('L01', L, "  if (bloc.anvelopa) {\n", "  if (false) {\n", 'txt', 'plăcuțele ignoră anvelopa șablonului')
o('P01', P, "    if (p.anvelopa) {\n      const r = modul.aseazaInAnvelopa(dreptul, p.anvelopa);", "    if (false) {\n      const r = modul.aseazaInAnvelopa(dreptul, p.anvelopa!);", 'e2e', 'panoul așază textul drept, fără anvelopă')
o('P02', P, "    faraAnvelopa ? null : anvelopaBloc);", "    anvelopaBloc);", 'e2e', '„Scoate din anvelopă” nu scoate anvelopa')

SETURI = {
    'txt': ['test/unit/anvelopa.text.test.ts'],
}
E2E = ['test/e2e/conversie.spec.ts']
