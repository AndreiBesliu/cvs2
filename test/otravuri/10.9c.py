# Lista de otrăvuri a feliei 10.9↑c (guilloche în secțiunea Copiere; ADR 0188 §4, §5, §7), 21.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/model/guillocheSelectie.ts'
C = 'src/app/editareCalcul.ts'
E = 'src/app/Editare.tsx'
A = 'src/ui/actiuniDocumentCalcul.ts'

o('H01', S, "  const minim = o.fel === 'rozeta' ? 1 : 0, maxim = o.fel === 'rozeta' ? 2 : 1;", "  const minim = 0, maxim = 2;", 'gs', 'numărul formelor alese nu se mai judecă după fel')
o('H02', S, "    if (!c[0]!.inchis) return { ok: false, motiv: 'deschisa' };", "", 'gs', 'o formă de decupare deschisă nu se mai refuză')
o('H03', S, "    if (c.length !== 1) return { ok: false, motiv: 'compusa' };", "", 'gs', 'o formă de decupare compusă nu se mai refuză')
o('H04', S, ": { x: foaie.stoc.latime / 2, y: foaie.stoc.inaltime / 2 };", ": { x: 0, y: 0 };", 'gs', 'spirograful fără formă aleasă stă în originea foii')
o('H05', S, "  const finale = regiune ? decupeaza(iesite, [regiune]) : iesite;", "  const finale = iesite;", 'gs', 'nu se mai decupează')
o('H06', S, "  if (finale.length === 0) return { ok: false, motiv: 'gol' };", "", 'gs', 'nimic rămas nu mai e refuzat')
o('H07', S, "    const centru = centruCutie(regiune ? cutieContur(regiune) : cutieForme(motiv));", "    const centru = centruCutie(cutieForme(motiv));", 'gs', 'rozeta se rotește mereu în jurul motivului, nu al formei de decupare')
o('H08', C, "  if (!(R > 0 && r > 0 && R <= 10000 && r <= 10000) || (f.felGuilloche === 'hipo' && !(r < R))) return 'raze';", "  if (!(R > 0 && r > 0 && R <= 10000 && r <= 10000)) return 'raze';", 'e2e', 'r ≥ R la hipotrohoidă nu mai e câmp greșit în panou')
o('H09', E, "      ) : form.fel === 'guilloche' ? (", "      ) : form.fel === 'guilloche-x' ? (", 'e2e', 'câmpurile guilloche-ului nu se mai arată')
o('H10', E, "data-testid={eGuilloche ? 'guilloche-previzualizare' : 'chenar-previzualizare'}", "data-testid={'chenar-previzualizare'}", 'e2e', 'previzualizarea guilloche-ului nu mai e a lui')
o('H11', E, "onFa: (forme) => { ruleaza(eGuilloche ? 'foaie.guilloche' : 'foaie.chenar', { formeNoi: () => forme }); setPanou(null); },", "onFa: (forme) => { setPanou(null); void forme; },", 'e2e', 'butonul nu mai pune piesa')
o('H12', A, "  // Guilloche-ul (ADR 0188 §5, felia 10.9↑c): la fel, o piesă nouă, grupată, din formele workerului.\n  'foaie.guilloche': {\n    activa: (ctx) => {\n      const forme = ctx.formeNoi?.();\n      if (!forme) return 'motiv.nimic-ales';", "  // Guilloche-ul (ADR 0188 §5, felia 10.9↑c): la fel, o piesă nouă, grupată, din formele workerului.\n  'foaie.guilloche': {\n    activa: (ctx) => {\n      const forme = ctx.formeNoi?.();\n      if (!forme) return true;", 'gs', 'acțiunea fără forme spune că se poate')

SETURI = {
    'gs': ['test/unit/guilloche.selectie.test.ts'],
}
E2E = ['test/e2e/guilloche.spec.ts']
