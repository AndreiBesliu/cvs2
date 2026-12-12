/**
 * Textul în anvelopă (ADR 0184, felia 10.6↑b): un text ales singur între două ghiduri rămâne text. Pe Roboto, cu ghiduri pe
 * hârtie: blocul primește anvelopa (ghidurile în sistemul așezării) și amprenta contururilor deformate; contururile, judecate de
 * oracolul independent față de textul drept; reașezarea (editarea) dă aceleași contururi, iar un text nou e judecat din nou;
 * un text întors sau ales cu altă formă devine vectori; scalarea uniformă ține anvelopa, cea neuniformă nu.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { is } from 'valibot';
import { cuTextInAnvelopa } from '../../src/model/anvelopaText.ts';
import { blocScalat, blocText, SchemaBlocText, textNeuniformPosibil, type BlocText } from '../../src/model/blocText.ts';
import { converteste } from '../../src/model/conversie.ts';
import type { Document, Instanta, Piesa, VarfDoc } from '../../src/model/document.ts';
import { aseazaText, type ParametriText } from '../../src/text/asezare.ts';
import { citesteFont } from '../../src/text/font.ts';
import { aseazaInAnvelopa } from '../../src/text/inAnvelopa.ts';
import { piesaText } from '../../src/text/piesaText.ts';
import { textePlacutei } from '../../src/text/placute.ts';
import { judecaAnvelopa } from '../oracles/anvelopa.ts';
import { formeInstanta, type FormaOracol } from '../oracles/taiere.ts';
import { aplica, cale, documentDin, pune, type Pusa } from './ajutor-anvelopa.ts';

const r0 = citesteFont(new Uint8Array(readFileSync(new URL('../../public/fonturi/roboto.ttf', import.meta.url))));
if (!r0.ok) throw new Error(r0.cod);
const font = r0.font;
const P = (continut: string): ParametriText => ({ continut, inaltime: 20, spatiere: 0, interlinie: 1.2, aliniere: 'stanga' });
const TOL = 0.01;

/** Textul `continut`, ca piesă pusă în (x, y), rotit cu `rotire`. */
function textPus(continut: string, x: number, y: number, rotire = 0): Pusa {
  const r = piesaText(aseazaText(font, P(continut)), { ...P(continut), font: 'roboto' }, 't');
  assert.ok(r.ok);
  const inst: Instanta = { id: 't', piesa: 't', x, y, rotire } as Instanta;
  return { piesa: r.piesa, instanta: inst };
}
/** Ghidurile pe hârtie: jos, un acoperiș sub text; sus, un arc boltit deasupra; aleși în ordinea dată. */
const jos = (): Pusa => pune('j', cale([[250, 280], [320, 300], [400, 280]]));
const sus = (): Pusa => pune('s', { tip: 'cale', inchis: false, varfuri: [{ p: { x: 250, y: 360 }, s: { tip: 'A', bulge: -0.3 } }, { p: { x: 400, y: 360 }, s: { tip: 'L' } }] });

function deformeaza(puse: readonly Pusa[], ghidare: 'lungime' | 'x' = 'lungime'): { readonly d: Document; readonly dupa: Document } {
  const d = documentDin(puse);
  const cerere = { alese: puse.map((p) => p.instanta.id), toleranta: TOL, ghidare };
  const r = converteste(d, { fel: 'anvelopa', ...cerere });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  const piese = cuTextInAnvelopa(d, cerere, r.piese, d.foi[0]?.id ?? '');
  return { d, dupa: aplica(d, piese, 'textul în anvelopă') };
}
const piesa = (d: Document, id: string): Piesa => d.piese.find((p) => p.id === id) as Piesa;
/** Ghidurile din bloc, ca forme ale oracolului (în sistemul așezării). */
const ghidOracol = (v: readonly VarfDoc[]): FormaOracol => formeInstanta(documentDin([pune('g', { tip: 'cale', inchis: false, varfuri: [...v] })]), 'g')[0] as FormaOracol;
/** Formele unei piese-text, în sistemul așezării (instanța în origine). */
const formeText = (p: Piesa): FormaOracol[] => formeInstanta(documentDin([{ piesa: p, instanta: { id: 'x', piesa: p.id, x: 0, y: 0, rotire: 0 } as Instanta }]), 'x');
function distantaMaxima(a: readonly FormaOracol[], b: readonly FormaOracol[]): number {
  assert.equal(a.length, b.length);
  let m = 0;
  a.forEach((f, i) => {
    const g = b[i] as FormaOracol;
    assert.equal(f.seg.length, g.seg.length, `forma ${String(i)}: același număr de segmente`);
    f.seg.forEach((s, k) => { const t = g.seg[k]!; m = Math.max(m, Math.hypot(s.a.x - t.a.x, s.a.y - t.a.y), Math.hypot(s.b.x - t.b.x, s.b.y - t.b.y)); });
  });
  return m;
}

for (const ghidare of ['lungime', 'x'] as const) {
  test(`un text ales singur rămâne text, cu anvelopa în bloc, judecat de oracol (${ghidare})`, () => {
    // Pe X, ghidurile alese în ordinea inversă (sus întâi): jos rămâne acoperișul.
    const { d, dupa } = deformeaza(ghidare === 'x' ? [textPus('AB', 300, 300), sus(), jos()] : [textPus('AB', 300, 300), jos(), sus()], ghidare);
    const b = blocText(piesa(dupa, 't').radacina);
    assert.ok(b, 'blocul se potrivește cu contururile deformate');
    assert.ok(b.anvelopa, 'blocul are anvelopa');
    assert.equal(b.anvelopa.ghidare, ghidare);
    assert.equal(b.anvelopa.toleranta, TOL);
    // Ghidurile, în sistemul așezării: cele de pe foaie, mutate cu (−300, −300); jos e acoperișul.
    assert.deepEqual(b.anvelopa.jos.map((x) => x.p), [{ x: -50, y: -20 }, { x: 20, y: 0 }, { x: 100, y: -20 }]);
    assert.deepEqual(b.anvelopa.sus[0]?.p, { x: -50, y: 60 });
    const jud = judecaAnvelopa({ inainte: formeInstanta(d, 't'), dupa: formeInstanta(dupa, 't'), ghiduri: [formeInstanta(d, 'j')[0]!, formeInstanta(d, 's')[0]!], ghidare, toleranta: TOL });
    assert.deepEqual(jud.rau, []);
  });

  test(`editarea reașază textul prin aceeași hartă (${ghidare})`, () => {
    const { dupa } = deformeaza([textPus('AB', 300, 300), jos(), sus()], ghidare);
    const b = blocText(piesa(dupa, 't').radacina) as BlocText;
    assert.ok(b.anvelopa);
    // Același text, reașezat: aceleași contururi (cu aceleași segmente), la rotunjirea dublelor.
    const la = aseazaInAnvelopa(aseazaText(font, P('AB')), b.anvelopa);
    assert.ok(la !== 'anvelopa');
    const din = piesaText(la, { ...P('AB'), font: 'roboto' }, 't');
    assert.ok(din.ok);
    assert.ok(distantaMaxima(formeText(din.piesa), formeText(piesa(dupa, 't'))) <= 1e-9, 'reașezarea dă textul deformat');
    // Un text nou, în aceeași anvelopă: judecat de oracol față de textul drept nou, între ghidurile din bloc.
    const dreptNou = aseazaText(font, P('ABO'));
    const noua = aseazaInAnvelopa(dreptNou, b.anvelopa);
    assert.ok(noua !== 'anvelopa');
    const pDrept = piesaText(dreptNou, { ...P('ABO'), font: 'roboto' }, 't'), pNou = piesaText(noua, { ...P('ABO'), font: 'roboto', anvelopa: b.anvelopa }, 't');
    assert.ok(pDrept.ok && pNou.ok);
    const jud = judecaAnvelopa({ inainte: formeText(pDrept.piesa), dupa: formeText(pNou.piesa), ghiduri: [ghidOracol(b.anvelopa.jos), ghidOracol(b.anvelopa.sus)], ghidare, toleranta: TOL });
    assert.deepEqual(jud.rau, []);
    assert.ok(blocText(pNou.piesa.radacina)?.anvelopa, 'textul nou își ține anvelopa');
  });
}

test('un text întors, unul oglindit sau unul ales cu altă formă devine vectori (blocul nu se mai potrivește)', () => {
  const intors = deformeaza([textPus('AB', 300, 300, 10), jos(), sus()]).dupa;
  assert.equal(blocText(piesa(intors, 't').radacina), null);
  const t = textPus('AB', 300, 300);
  const rad = t.piesa.radacina;
  assert.ok(rad.tip === 'grup');
  const oglindit: Pusa = { ...t, piesa: { ...t.piesa, radacina: { ...rad, matrice: { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 } } } };
  assert.equal(blocText(piesa(deformeaza([oglindit, jos(), sus()]).dupa, 't').radacina), null);
  const cuAlta = deformeaza([textPus('AB', 300, 300), pune('f', cale([[320, 310], [330, 310], [330, 320]], true)), jos(), sus()]).dupa;
  assert.equal(blocText(piesa(cuAlta, 't').radacina), null);
});

test('un contur pe care conversia l-a sărit (rămas drept) face textul vectori (ADR 0184 §3, felia 10.6↑b-2)', () => {
  // Conversia sare pe tăcute un contur pe care nu-l poate deforma; aici, forțat: litera a doua rămâne cum era.
  const puse = [textPus('AB', 300, 300), jos(), sus()];
  const d = documentDin(puse);
  const cerere = { alese: puse.map((p) => p.instanta.id), toleranta: TOL, ghidare: 'lungime' as const };
  const r = converteste(d, { fel: 'anvelopa', ...cerere });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  const vechi = piesa(d, 't').radacina, nou = r.piese.find((p) => p.id === 't');
  assert.ok(vechi.tip === 'grup' && nou && nou.radacina.tip === 'grup' && nou.radacina.copii.length >= 2);
  const copii = nou.radacina.copii.map((c, i) => (i === 1 ? vechi.copii[1]! : c));
  const sarit: Piesa = { ...nou, radacina: { ...nou.radacina, copii } };
  const piese = cuTextInAnvelopa(d, cerere, r.piese.map((p) => (p.id === 't' ? sarit : p)), d.foi[0]?.id ?? '');
  const dupa = aplica(d, piese, 'un contur sărit');
  assert.equal(blocText(piesa(dupa, 't').radacina), null, 'textul devine vectori, nu text cu o literă dreaptă');
  // Fără conturul sărit, același text rămâne text.
  const tot = aplica(d, cuTextInAnvelopa(d, cerere, r.piese, d.foi[0]?.id ?? ''), 'fără contur sărit');
  assert.ok(blocText(piesa(tot, 't').radacina)?.anvelopa);
});

test('un text deja în anvelopă, deformat din nou, devine vectori (anvelopele nu se compun)', () => {
  const { dupa } = deformeaza([textPus('AB', 300, 300), jos(), sus()]);
  const din: Pusa = { piesa: piesa(dupa, 't'), instanta: dupa.foi[0]!.instante.find((i) => i.id === 't')! };
  assert.equal(blocText(piesa(deformeaza([din, jos(), sus()]).dupa, 't').radacina), null);
});

test('scalarea uniformă ține anvelopa (ghidurile cresc cu textul); cea neuniformă nu e posibilă', () => {
  const { dupa } = deformeaza([textPus('AB', 300, 300), jos(), sus()]);
  const rad = piesa(dupa, 't').radacina;
  assert.ok(rad.tip === 'grup');
  const b = blocText(rad) as BlocText;
  assert.equal(textNeuniformPosibil(b), false);
  const s = 2;
  const scala = (v: readonly VarfDoc[]): VarfDoc[] => v.map((x) => ({ p: { x: x.p.x * s, y: x.p.y * s }, s: x.s.tip === 'C' ? { tip: 'C', c1: { x: x.s.c1.x * s, y: x.s.c1.y * s }, c2: { x: x.s.c2.x * s, y: x.s.c2.y * s } } : x.s }));
  const dupaScalare = { ...rad, copii: rad.copii.map((g) => (g.tip === 'grup' ? { ...g, copii: g.copii.map((e) => (e.tip === 'element' && e.forma.tip === 'cale' ? { ...e, forma: { ...e.forma, varfuri: scala(e.forma.varfuri) } } : e)) } : g)) };
  const nou = blocScalat(rad, dupaScalare, s, s, true);
  const bn = blocText(nou);
  assert.ok(bn?.anvelopa);
  assert.deepEqual(bn.anvelopa.jos.map((x) => x.p), b.anvelopa!.jos.map((x) => ({ x: x.p.x * s, y: x.p.y * s })));
  assert.equal(bn.inaltime, b.inaltime * s);
});

test('plăcuțele unui șablon în anvelopă își întind literele prin ea (cu valorile lor)', () => {
  const { dupa } = deformeaza([textPus('{N}', 300, 300), jos(), sus()]);
  const p = piesa(dupa, 't');
  const b = blocText(p.radacina) as BlocText;
  assert.ok(b.anvelopa);
  const r = textePlacutei(p, { N: 'AB' }, () => font);
  assert.ok(r.ok && r.texte);
  const litere = Object.values(r.texte)[0]!.copii;
  const asteptat = aseazaInAnvelopa(aseazaText(font, P('AB')), b.anvelopa);
  assert.ok(asteptat !== 'anvelopa');
  const varfuri = (g: readonly { copii: readonly unknown[] }[]) => g.flatMap((x) => x.copii.flatMap((e) => (e as { forma: { varfuri: VarfDoc[] } }).forma.varfuri.map((v) => v.p)));
  const din = varfuri(litere as never), exp = asteptat.glife.flatMap((x) => x.cai.flatMap((c) => c.varfuri.map((v) => v.p)));
  assert.equal(din.length, exp.length);
  din.forEach((q, i) => { assert.ok(Math.hypot(q.x - exp[i]!.x, q.y - exp[i]!.y) <= 1e-9, `vârful ${String(i)}`); });
  // Nu e textul drept: anvelopa chiar mută literele.
  const drept = aseazaText(font, P('AB')).glife.flatMap((x) => x.cai.flatMap((c) => c.varfuri.map((v) => v.p)));
  assert.ok(din.some((q, i) => drept[i] === undefined || Math.hypot(q.x - drept[i]!.x, q.y - drept[i]!.y) > 1));
});

test('schema: anvelopa și curba nu stau împreună; ghidurile, cel puțin două vârfuri', () => {
  const { dupa } = deformeaza([textPus('AB', 300, 300), jos(), sus()]);
  const b = blocText(piesa(dupa, 't').radacina) as BlocText;
  assert.ok(is(SchemaBlocText, b));
  const curba = { inchis: false, varfuri: b.anvelopa!.jos, s: 0, pozitie: 'baza', distanta: 0, invers: false, orientare: 'rotita', intinsa: false };
  assert.equal(is(SchemaBlocText, { ...b, curba }), false);
  assert.equal(is(SchemaBlocText, { ...b, anvelopa: { ...b.anvelopa!, jos: b.anvelopa!.jos.slice(0, 1) } }), false);
  assert.equal(is(SchemaBlocText, { ...b, anvelopa: { ...b.anvelopa!, toleranta: 5 } }), false);
});
