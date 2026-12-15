/**
 * Anvelopa pe normală (ADR 0185, felia 10.6↑d): pe hârtie (un dreptunghi pe un arc de rază 100, sub un arc concentric de rază
 * 130: laturile ies pe raze, cea de jos pe cercul de 100, cea de sus pe cel de 130), ghidurile drepte paralele (aceeași hartă
 * ca „Pe lungimea ghidurilor”), refuzurile cu motivul lor (colțul, ghidul de sus prea scurt, pliul pe partea concavă), un
 * corpus din sămânță judecat de oracolul independent și textul în anvelopă, cu `ghidare: 'normala'` în bloc.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { citesteGhid } from '../../src/model/anvelopa.ts';
import { cuTextInAnvelopa } from '../../src/model/anvelopaText.ts';
import { blocText, type BlocText } from '../../src/model/blocText.ts';
import { converteste, type CerereConversie } from '../../src/model/conversie.ts';
import type { Document, FormaDoc, Instanta, VarfDoc } from '../../src/model/document.ts';
import { aseazaText, type ParametriText } from '../../src/text/asezare.ts';
import { citesteFont } from '../../src/text/font.ts';
import { aseazaInAnvelopa } from '../../src/text/inAnvelopa.ts';
import { piesaText } from '../../src/text/piesaText.ts';
import { judecaAnvelopa } from '../oracles/anvelopa.ts';
import { distantaLaForme, esantioane, formeInstanta, type FormaOracol } from '../oracles/taiere.ts';
import { aplica, cale, documentDin, ghidAleator, pune, type Pusa } from './ajutor-anvelopa.ts';
import { aleator, formaCorpus, intre } from './ajutor-taiere.ts';

type P = { readonly x: number; readonly y: number };

function cerere(puse: readonly Pusa[], toleranta = 0.01): CerereConversie {
  return { fel: 'anvelopa', alese: puse.map((p) => p.instanta.id), toleranta, ghidare: 'normala' };
}
function ruleaza(puse: readonly Pusa[], toleranta = 0.01): { readonly d: Document; readonly dupa: Document; readonly curbe: number } {
  const d = documentDin(puse);
  const r = converteste(d, cerere(puse, toleranta));
  assert.ok(r.ok, `refuzat: ${r.ok ? '' : r.motiv}`);
  return { d, dupa: aplica(d, r.piese, 'pe normală'), curbe: r.curbe };
}
const motiv = (puse: readonly Pusa[]): string => {
  const r = converteste(documentDin(puse), cerere(puse));
  return r.ok ? 'ok' : r.motiv;
};

/** Un arc de cerc cu centrul în origine, de raza R, între unghiurile a0 > a1 (în grade), parcurs în sens orar. */
function arcOrar(R: number, a0: number, a1: number): FormaDoc {
  const rad = (g: number): number => (g * Math.PI) / 180;
  const p = (g: number): P => ({ x: R * Math.cos(rad(g)), y: R * Math.sin(rad(g)) });
  return { tip: 'cale', inchis: false, varfuri: [{ p: p(a0), s: { tip: 'A', bulge: -Math.tan(rad(a0 - a1) / 4) } }, { p: p(a1), s: { tip: 'L' } }] as VarfDoc[] };
}
const varfuri = (f: FormaOracol): P[] => f.seg.map((s) => s.a);
const aproape = (a: P, b: P, eps: number): boolean => Math.hypot(a.x - b.x, a.y - b.y) <= eps;

test('pe hârtie: dreptunghiul pe arcul de 100, sub arcul de 130, are laturile pe raze și pe cele două cercuri', () => {
  const tol = 0.005;
  // Ghidul de sus e mai lung (de la −10° la 190°): lungimea lui nu contează, doar înălțimea, 30 peste tot.
  const { dupa } = ruleaza([pune('f', cale([[0, 0], [100, 0], [100, 10], [0, 10]], true), 300, 300), pune('j', arcOrar(100, 180, 0)), pune('s', arcOrar(130, 190, -10))], tol);
  const f = formeInstanta(dupa, 'f')[0] as FormaOracol;
  const v = varfuri(f);
  for (const q of [{ x: -100, y: 0 }, { x: 100, y: 0 }, { x: 130, y: 0 }, { x: -130, y: 0 }]) {
    assert.ok(v.some((p) => aproape(p, q, 1e-6)), `lipsește colțul (${String(q.x)}, ${String(q.y)}); are ${JSON.stringify(v)}`);
  }
  // Fiecare punct al formei noi: pe cercul de 100, pe cel de 130, sau pe raza orizontală (laturile u = 0 și u = 1).
  let jos = 0, sus = 0, raze = 0;
  for (const q of esantioane(f, 64)) {
    const R = Math.hypot(q.x, q.y);
    if (Math.abs(R - 100) <= tol + 1e-6) jos++;
    else if (Math.abs(R - 130) <= tol + 1e-6) sus++;
    else if (Math.abs(q.y) <= tol + 1e-6 && R > 100 && R < 130) raze++;
    else assert.fail(`(${q.x.toFixed(4)}, ${q.y.toFixed(4)}) nu stă pe niciun cerc și nicio rază (R = ${R.toFixed(5)})`);
  }
  assert.ok(jos > 30 && sus > 30 && raze > 30, `laturile chiar au fost găsite: ${String(jos)}, ${String(sus)}, ${String(raze)}`);
  assert.ok(distantaLaForme({ x: 0, y: 100 }, [f]) <= tol + 1e-6 && distantaLaForme({ x: 0, y: 130 }, [f]) <= tol + 1e-6, 'mijloacele, pe verticală');
});

test('o latură verticală a formei iese pe raza cercului, nu înclinată (deosebirea față de „Pe lungimea ghidurilor”)', () => {
  // O linie verticală la mijlocul cutiei: pe normală, pe raza de 90°, adică x = 0; pe lungime, cu ghidul de sus mai lung,
  // capătul de sus s-ar duce spre mijlocul lui (tot x = 0, din simetrie), deci luăm linia de la un sfert.
  const puse = [pune('f', cale([[0, 0], [100, 0], [100, 10], [0, 10]], true), 300, 300), pune('l', cale([[325, 300], [325, 310]])), pune('j', arcOrar(100, 180, 0)), pune('s', arcOrar(130, 190, -10))];
  const { dupa } = ruleaza(puse, 0.005);
  const l = formeInstanta(dupa, 'l')[0] as FormaOracol;
  // u = 0,25: unghiul 135°; capetele la raza 100 și 130, pe aceeași rază.
  const c = Math.cos((3 * Math.PI) / 4), s = Math.sin((3 * Math.PI) / 4);
  assert.ok(aproape(l.seg[0]!.a, { x: 100 * c, y: 100 * s }, 1e-6), JSON.stringify(l.seg[0]!.a));
  assert.ok(aproape(l.seg[l.seg.length - 1]!.b, { x: 130 * c, y: 130 * s }, 1e-6), JSON.stringify(l.seg[l.seg.length - 1]!.b));
});

test('ghiduri drepte paralele: aceeași hartă ca pe lungime, doar linii', () => {
  const { dupa } = ruleaza([pune('f', cale([[10, 50], [110, 50], [110, 100], [10, 100]], true), 500, 500), pune('j', cale([[0, 0], [200, 0]])), pune('s', cale([[-50, 20], [250, 20]]))]);
  const f = formeInstanta(dupa, 'f')[0] as FormaOracol;
  assert.equal(f.seg.length, 4);
  assert.ok(f.seg.every((s) => s.fel === 'L'), 'harta e afină: liniile rămân linii');
  for (const q of [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 20 }, { x: 0, y: 20 }]) assert.ok(varfuri(f).some((p) => aproape(p, q, 1e-9)), JSON.stringify(varfuri(f)));
});

test('raza ia prima trecere prin ghidul de sus, chiar când ghidul se întoarce mai departe (otrava N10)', () => {
  // Ghidul de sus merge la y = 20, apoi coboară spre dreapta și se întoarce pe deasupra (y între 25 și 48 deasupra formelor).
  const sus = cale([[-150, 20], [250, 20], [500, -10], [-100, 60]]);
  const { dupa } = ruleaza([pune('f', cale([[10, 50], [110, 50], [110, 100], [10, 100]], true), 500, 500), pune('j', cale([[0, 0], [200, 0]])), pune('s', sus)]);
  const f = formeInstanta(dupa, 'f')[0] as FormaOracol;
  for (const q of [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 20 }, { x: 0, y: 20 }]) assert.ok(varfuri(f).some((p) => aproape(p, q, 1e-9)), JSON.stringify(varfuri(f)));
});

test('o îmbinare netedă a ghidului de jos (linie, apoi arc) e o ruptură: vârfurile laturilor cad exact pe ea (otrava N13)', () => {
  // Jos: linia (0, 0) → (100, 0), apoi sfertul de cerc tangent, cu centrul în (100, 100), până la (200, 100). Sus: linia la
  // y = 30, apoi arcul de rază 70 cu același centru. Pe îmbinare (u = 100 / (100 + 50π)), coloana e verticală, de la (100, 0)
  // la (100, 30).
  const jos = { tip: 'cale' as const, inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' as const } }, { p: { x: 100, y: 0 }, s: { tip: 'A' as const, bulge: Math.tan(Math.PI / 8) } }, { p: { x: 200, y: 100 }, s: { tip: 'L' as const } }] as VarfDoc[] };
  const capat = { x: 100 + 70 * Math.cos(Math.PI / 6), y: 100 + 70 * Math.sin(Math.PI / 6) };
  const sus = { tip: 'cale' as const, inchis: false, varfuri: [{ p: { x: -50, y: 30 }, s: { tip: 'L' as const } }, { p: { x: 100, y: 30 }, s: { tip: 'A' as const, bulge: Math.tan(Math.PI / 6) } }, { p: capat, s: { tip: 'L' as const } }] as VarfDoc[] };
  const { dupa } = ruleaza([pune('f', cale([[0, 0], [100, 0], [100, 10], [0, 10]], true), 300, 300), pune('j', jos), pune('s', sus)], 0.01);
  const v = varfuri(formeInstanta(dupa, 'f')[0] as FormaOracol);
  for (const q of [{ x: 100, y: 0 }, { x: 100, y: 30 }]) assert.ok(v.some((p) => aproape(p, q, 1e-7)), `lipsește (${String(q.x)}, ${String(q.y)}); are ${JSON.stringify(v)}`);
});

test('refuzurile: colțul ghidului de jos, ghidul de sus prea scurt, pliul pe partea concavă', () => {
  const f = (): Pusa => pune('f', cale([[0, 0], [10, 0], [10, 10], [0, 10]], true), 500, 500);
  assert.equal(motiv([f(), pune('j', cale([[0, 0], [100, 0], [200, 30]])), pune('s', cale([[-50, 80], [250, 80]]))]), 'normala-colt');
  assert.equal(motiv([f(), pune('j', cale([[0, 0], [200, 0]])), pune('s', cale([[50, 20], [150, 20]]))]), 'normala-iese');
  // Un arc sub, concav spre ghidul de sus (raza 12,5), cu ghidul de sus la 30: coloanele s-ar încrucișa.
  const jos = { tip: 'cale' as const, inchis: false, varfuri: [{ p: { x: -10, y: 0 }, s: { tip: 'A' as const, bulge: 0.5 } }, { p: { x: 10, y: 0 }, s: { tip: 'L' as const } }] as VarfDoc[] };
  assert.equal(motiv([f(), pune('j', jos), pune('s', cale([[-100, 30], [100, 30]]))]), 'normala-pliu');
  // Ghidul de sus cu o treaptă pe care normala sare de pe o bucată pe alta.
  assert.equal(motiv([f(), pune('j', cale([[0, 0], [200, 0]])), pune('s', cale([[-50, 20], [100, 20], [100, 60], [80, 60], [80, 40], [250, 40]]))]), 'normala-iese');
});

test('corpusul din sămânță, judecat de oracol: fiecare formă, la cel mult toleranța de imaginea ei pe normală', () => {
  let cazuri = 0, curbe = 0;
  for (let k = 0; k < 18; k++) {
    const r = aleator(185_000 + k);
    const forme: Pusa[] = Array.from({ length: 1 + Math.floor(r() * 3) }, (_, i) => formaCorpus(r, `f${String(i)}`, 500 + 180 * i, 500 + intre(r, -60, 60)));
    // Ghidul de jos fără colțuri (linie, cubică sau arc); cel de sus mai lung, deci întâlnit de orice normală.
    let jf: FormaDoc;
    do jf = ghidAleator(r, intre(r, 0, 40), 1200); while (jf.tip !== 'cale' || jf.varfuri.length !== 2);
    // Un arc de sus care se curbează în jos (săgeata lui ajunge la 400) ar trece sub ghidul de jos: acolo refuzul e corect,
    // deci aici doar arcele boltite în sus (media lui y, peste capete).
    let sf: FormaDoc;
    do sf = ghidAleator(r, intre(r, 200, 260), 2000);
    while (sf.tip === 'cale' && sf.varfuri.length === 2 && sf.varfuri[0]!.s.tip === 'A' && (citesteGhid(sf)?.mediaY ?? 0) < Math.max(sf.varfuri[0]!.p.y, sf.varfuri[1]!.p.y));
    const j = pune('j', jf), s = pune('s', sf, -400, 0);
    const tol = [0.005, 0.01, 0.05][k % 3] as number;
    const puse = [...forme, ...(r() < 0.5 ? [j, s] : [s, j])];
    const d = documentDin(puse);
    const rez = converteste(d, cerere(puse, tol));
    const mesaj = `cazul ${String(k)} (toleranța ${String(tol)})`;
    assert.ok(rez.ok, `${mesaj}: refuzat (${rez.ok ? '' : rez.motiv})`);
    const dupa = aplica(d, rez.piese, mesaj);
    const inainte: FormaOracol[] = [], noi: FormaOracol[] = [];
    for (const f of forme) { inainte.push(...formeInstanta(d, f.instanta.id)); noi.push(...formeInstanta(dupa, f.instanta.id)); }
    const g: [FormaOracol, FormaOracol] = [formeInstanta(d, 'j')[0]!, formeInstanta(d, 's')[0]!];
    const jud = judecaAnvelopa({ inainte, dupa: noi, ghiduri: g, ghidare: 'normala', toleranta: tol });
    assert.deepEqual(jud.rau, [], mesaj);
    cazuri++;
    curbe += rez.curbe;
  }
  assert.equal(cazuri, 18);
  assert.ok(curbe > 50, 'anvelopa chiar face curbe');
});

test('textul în anvelopă primește ghidarea pe normală în bloc, iar reașezarea dă aceleași contururi', () => {
  const r0 = citesteFont(new Uint8Array(readFileSync(new URL('../../public/fonturi/roboto.ttf', import.meta.url))));
  if (!r0.ok) throw new Error(r0.cod);
  const font = r0.font;
  const P = (continut: string): ParametriText => ({ continut, inaltime: 20, spatiere: 0, interlinie: 1.2, aliniere: 'stanga' });
  const rt = piesaText(aseazaText(font, P('AB')), { ...P('AB'), font: 'roboto' }, 't');
  assert.ok(rt.ok);
  const puse: Pusa[] = [{ piesa: rt.piesa, instanta: { id: 't', piesa: 't', x: 300, y: 300, rotire: 0 } as Instanta }, pune('j', arcOrar(100, 150, 30)), pune('s', arcOrar(140, 170, 10))];
  const d = documentDin(puse);
  const c = { alese: puse.map((p) => p.instanta.id), toleranta: 0.01, ghidare: 'normala' as const };
  const r = converteste(d, { fel: 'anvelopa', ...c });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  const dupa = aplica(d, cuTextInAnvelopa(d, c, r.piese, d.foi[0]?.id ?? ''), 'textul pe normală');
  const b = blocText(dupa.piese.find((p) => p.id === 't')!.radacina) as BlocText;
  assert.ok(b?.anvelopa, 'blocul are anvelopa');
  assert.equal(b.anvelopa.ghidare, 'normala');
  const jud = judecaAnvelopa({ inainte: formeInstanta(d, 't'), dupa: formeInstanta(dupa, 't'), ghiduri: [formeInstanta(d, 'j')[0]!, formeInstanta(d, 's')[0]!], ghidare: 'normala', toleranta: 0.01 });
  assert.deepEqual(jud.rau, []);
  const la = aseazaInAnvelopa(aseazaText(font, P('AB')), b.anvelopa);
  assert.ok(la !== 'anvelopa', 'textul se reașază pe normală');
});
