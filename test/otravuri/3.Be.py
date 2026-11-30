# Lista de otrăvuri a feliei 3.Be (culorile categoriilor din extensia barei, alese de om; cererea owner-ului din 30.11.2026),
# alese de autor: implicitele, versiunea, valorile din afara listelor, „fără”, bifa, tăria, apoi, în browser, grupurile și
# secțiunile lor, fundalul din CSS, tăriile, nuanțele, fereastra Setări (bifa, mostra, „Înapoi la implicit”) și păstrarea.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/app/setariBara.ts'
E = 'src/app/Editare.tsx'
S = 'src/app/Setari.tsx'
C = 'src/canvas/rigle.css'

o('B01', M, "  culori: true,\n  tarie: 'normala',", "  culori: false,\n  tarie: 'normala',", 'unit', 'implicit, culorile sunt oprite')
o('B02', M, "if (!o || o['v'] !== 1) return SETARI_BARA_IMPLICITE;", "if (!o) return SETARI_BARA_IMPLICITE;", 'unit',
  'un text de altă versiune se citește ca al nostru')
o('B03', M, "return [k, x === 'fara' || din(CULORI_BARA, x) ? x : SETARI_BARA_IMPLICITE.categorii[k]];",
  "return [k, typeof x === 'string' ? x : SETARI_BARA_IMPLICITE.categorii[k]];", 'unit', 'o culoare din afara paletei se ține')
o('B04', M, "return [k, x === 'fara' || din(CULORI_BARA, x) ? x : SETARI_BARA_IMPLICITE.categorii[k]];",
  "return [k, din(CULORI_BARA, x) ? x : SETARI_BARA_IMPLICITE.categorii[k]];", 'unit', '„fără culoare” nu se mai ține')
o('B05', M, "culori: typeof culori === 'boolean' ? culori : SETARI_BARA_IMPLICITE.culori,", "culori: typeof culori === 'boolean' ? culori : false,", 'unit',
  'o bifă greșită în text oprește culorile')
o('B06', M, "tarie: din(TARII_BARA, tarie) ? tarie : SETARI_BARA_IMPLICITE.tarie,", "tarie: typeof tarie === 'string' ? (tarie as TarieBara) : SETARI_BARA_IMPLICITE.tarie,", 'unit',
  'o tărie necunoscută se ține')
o('B07', M, "return s.culori && x !== 'fara' ? x : null;", "return x !== 'fara' ? x : null;", 'unit', 'bifa oprită nu mai oprește culorile')
o('B08', M, "return s.culori && x !== 'fara' ? x : null;", "return s.culori ? (x as CuloareBara) : null;", 'unit', '„fără” ajunge culoare')
o('B09', M, "export const eImplicitBara = (s: SetariBara): boolean => textSetariBara(s) === textSetariBara(SETARI_BARA_IMPLICITE);",
  "export const eImplicitBara = (s: SetariBara): boolean => s.culori === SETARI_BARA_IMPLICITE.culori;", 'unit',
  '„implicit” judecat doar după bifă')
o('B10', M, "categorii: { aliniere: 'albastru', oglindire: 'violet',", "categorii: { aliniere: 'violet', oglindire: 'violet',", 'unit',
  'două categorii cu aceeași culoare implicită')
o('B11', M, "JSON.stringify({ v: 1, culori: s.culori,", "JSON.stringify({ v: 2, culori: s.culori,", 'unit', 'textul ținut, cu altă versiune')
o('B12', M, "export const CATEGORII_BARA = ['aliniere', 'oglindire', 'copiere', 'forme', 'taiere', 'verificare', 'vedere'] as const;",
  "export const CATEGORII_BARA = ['aliniere', 'oglindire', 'copiere', 'forme', 'taiere', 'vedere', 'verificare'] as const;", 'unit',
  'categoriile, în altă ordine decât pe ecran')

o('E01', E, "data-culoare={culoareCategorie(setariBarei, c) ?? undefined} data-tarie={setariBarei.tarie}", "data-tarie={setariBarei.tarie}", 'e2e',
  'grupurile nu-și mai primesc culoarea')
o('E02', E, "{grup('copiere', <>{copiereSectiune}{offsetSectiune}</>)}", "{grup('copiere', copiereSectiune)}\n            {offsetSectiune}", 'e2e',
  'offsetul, în afara grupului copierii')
o('E03', E, "{grup('taiere', <>{taiereSectiune}{conversieSectiune}{coteSectiune}</>)}", "{grup('taiere', <>{taiereSectiune}{conversieSectiune}</>)}\n            {coteSectiune}", 'e2e',
  'cotele, în afara grupului tăierii')
o('E04', E, "data-culoare={culoareCategorie(setariBarei, c) ?? undefined} data-tarie={setariBarei.tarie}",
  "data-culoare={culoareCategorie(setariBarei, c) ?? undefined} data-tarie=\"normala\"", 'e2e', 'tăria aleasă nu ajunge la grupuri')
o('E05', C, ".grup-extensie[data-culoare] {\n  background: color-mix(in oklab, var(--cat) var(--cat-tarie, 22%), transparent);",
  ".grup-extensie[data-culoare] {\n  background: transparent;", 'e2e', 'grupul cu o culoare n-are fundal')
o('E06', C, ".grup-extensie[data-tarie='puternica'] {\n  --cat-tarie: 36%;", ".grup-extensie[data-tarie='puternica'] {\n  --cat-tarie: 22%;", 'e2e',
  'tăria „puternică”, la fel cu cea normală')
o('E07', C, ".grup-extensie[data-tarie='discreta'] {\n  --cat-tarie: 12%;", ".grup-extensie[data-tarie='discreta'] {\n  --cat-tarie: 36%;", 'e2e',
  'tăria „discretă”, la fel cu cea puternică')
o('E08', C, "[data-culoare='rosu'] {\n  --cat: #d93a3a;", "[data-culoare='rosu'] {\n  --cat: #2f6fed;", 'e2e', 'roșul, aceeași nuanță cu albastrul')
o('E09', C, "[data-culoare='turcoaz'] {\n  --cat: #0e9aa7;", "[data-culoare='turcoaz'] {\n  --cat: #2e9d4f;", 'e2e', 'turcoazul, aceeași nuanță cu verdele')
o('E10', C, ".grup-extensie[data-tarie='puternica'] {\n  --cat-tarie: 36%;", ".grup-extensie[data-tarie='puternica'] {\n  --cat-tarie: 90%;", 'e2e',
  'tăria „puternică” atât de tare încât iconițele nu se mai citesc')
o('E20', C, ".grup-extensie[data-tarie='discreta'] {\n  --cat-tarie: 12%;", ".grup-extensie[data-tarie='discreta'] {\n  --cat-tarie: 0%;", 'e2e',
  'tăria „discretă” fără niciun fundal')
o('E11', S, "<fieldset className=\"setari-categorii\" disabled={!s.culori}>", "<fieldset className=\"setari-categorii\" disabled={false}>", 'e2e',
  'cu bifa oprită, alegerile nu se sting')
o('E12', S, "data-culoare={s.culori && ales !== 'fara' ? ales : undefined} data-tarie={s.tarie}", "data-culoare={ales} data-tarie={s.tarie}", 'e2e',
  'mostra arată o culoare și pentru „fără”')
o('E13', S, "data-setari-implicit=\"bara\" disabled={eImplicitBara(s)}", "data-setari-implicit=\"bara\" disabled={false}", 'e2e',
  '„Înapoi la implicit”, aprins și pe implicite')
o('E14', S, "onClick={() => { schimbaSetariBara(SETARI_BARA_IMPLICITE); }}", "onClick={() => undefined}", 'e2e', '„Înapoi la implicit” nu face nimic')
o('E15', S, "if (v) schimbaSetariBara({ ...s, categorii: { ...s.categorii, [c]: v.v } });", "if (v) schimbaSetariBara({ ...s, categorii: { ...s.categorii, aliniere: v.v } });", 'e2e',
  'orice listă schimbă culoarea alinierii')
o('E16', S, "valoare={s.culori} la={(x) => { schimbaSetariBara({ ...s, culori: x }); }} />", "valoare={s.culori} la={() => undefined} />", 'e2e',
  'bifa nu oprește culorile')
o('E17', S, "la={(x) => { schimbaSetariBara({ ...s, tarie: x }); }} />", "la={() => undefined} />", 'e2e', 'lista tăriei nu schimbă nimic')
o('E18', M, "    localStorage.setItem(CHEIE_SETARI_BARA, textSetariBara(acum));", "    void textSetariBara(acum);", 'e2e',
  'setările nu se mai țin în browser')
o('E19', S, "{aleasa === 'bara' ? <SectiuneBara /> : null}", "{null}", 'e2e', 'secțiunea Bara nu se mai arată')

SETURI = {'unit': ['test/unit/setari.bara.test.ts']}
E2E = ['test/e2e/bara.culori.spec.ts']
