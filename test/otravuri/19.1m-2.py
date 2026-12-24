# Lista de otrăvuri a feliei 19.1↑m-2 („Contur din relief” în panou, ADR 0328; linia 3D): conturul dus pe foaie prin matricea
# elementului, acțiunea `foaie.contur-relief` (piesa nouă, fără operații, aleasă, un pas), calculul din aplicație și blocul din
# panou. Setul „p” (`conturRelief.piesa.test.ts`) și setul „e2e” (`relief.contur.spec.ts`, cu build înaintea fiecărei otrăvi).
# Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/app/conturReliefForme.ts'
A = 'src/ui/actiuniDocumentCalcul.ts'
C = 'src/app/reliefConturCalcul.ts'
P = 'src/app/ConturReliefPanou.tsx'

o('N00', F, "    inchis: true,\n", "    inchis: true,\n    // martor\n", 'p', 'martorul (trebuie să scape)')
o('N01', F, "      p: aplica(m, v.p),", "      p: { x: v.p.x, y: v.p.y },", 'p',
  'vârfurile lăsate în milimetrii grilei: conturul nu urmează relieful mutat sau rotit')
o('N02', F, "      s: v.s.tip === 'C' ? { tip: 'C', c1: aplica(m, v.s.c1), c2: aplica(m, v.s.c2) } : { tip: 'L' },",
  "      s: v.s.tip === 'C' ? { tip: 'C', c1: v.s.c1, c2: v.s.c2 } : { tip: 'L' },", 'p',
  'punctele de control ale cubicelor nemutate: curbele se strâmbă pe foaie')
o('N03', F, "      s: v.s.tip === 'C' ? { tip: 'C', c1: aplica(m, v.s.c1), c2: aplica(m, v.s.c2) } : { tip: 'L' },",
  "      s: { tip: 'L' },", 'p', 'cubicele făcute linii: netezirea pierdută')
o('N04', A, "      const r = comandaDesenCota(h.doc, forme, null, ctx.foaie?.());\n      if (!r.ok) return;\n      ctx.scrie(executa(h, r.comanda));\n      ctx.selecteaza([r.id]);\n    },\n  },\n  // Imaginile foii",
  "      const r = comandaDesenCota(h.doc, forme, null, ctx.foaie?.());\n      if (!r.ok) return;\n      ctx.scrie(executa(h, r.comanda));\n    },\n  },\n  // Imaginile foii", 'p',
  'piesa nouă nu e aleasă după')
o('N05', A, "  'foaie.contur-relief': {\n    activa: (ctx) => {\n      const forme = ctx.formeNoi?.();\n      if (!forme) return 'motiv.nimic-ales';\n      const s = scrie(ctx);\n      if (s !== true) return s;\n      const r = comandaDesenCota(ctx.istoric().doc, forme, null, ctx.foaie?.());\n      return r.ok ? true : r.motiv;",
  "  'foaie.contur-relief': {\n    activa: (ctx) => {\n      const forme = ctx.formeNoi?.();\n      if (!forme) return 'motiv.nimic-ales';\n      const s = scrie(ctx);\n      if (s !== true) return s;\n      return true;", 'p', 'activă și fără forme de pus (un relief fără niciun contur)')
o('N06', C, "  return { ok: true, forme: formeContur(r.contururi, m), abatere: r.abatere * scara };",
  "  return { ok: true, forme: formeContur(r.contururi, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), abatere: r.abatere * scara };", 'e2e',
  'calculul din aplicație uită matricea elementului: conturul rămâne în colțul foii')
o('N07', P, "    if (jos === null || (campuri.sus.trim() !== '' && sus === null) || (sus !== null && sus <= jos)) { setStare({ fel: 'scris' }); return; }",
  "    if (jos === null || (campuri.sus.trim() !== '' && sus === null)) { setStare({ fel: 'scris' }); return; }", 'e2e',
  'intervalul întors nu mai e spus înaintea calculului')
o('N08', P, "    const jos = citesteNumar(campuri.jos, true);", "    const jos = Number(campuri.jos);", 'e2e',
  'virgula zecimală („2,0”) necitită')
o('N09', P, "      const a = onFa(r.forme);", "      const a = onFa(r.forme.slice(0, 0));", 'e2e',
  'piesa nu ajunge pe foaie')

SETURI = {
    'p': ['test/unit/conturRelief.piesa.test.ts'],
}
E2E = ['test/e2e/relief.contur.spec.ts']
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): N05.
