/**
 * Felia 10.9↑g (auditul din 21.12, „Îmbunătățiri”, primul punct): verificarea intrărilor (ADR 0030 §3 c) măsura
 * semicercul fiecărei intrări candidate față de buclele tuturor celorlalte tăieturi cu urechi, deci perechile creșteau cu
 * pătratul numărului de piese. Cutiile sunt o margine de jos a distanței: o buclă cu cutia mai departe decât pragul nu se
 * mai măsoară, iar programul rămâne același. Proba numără perechile măsurate, nu timpul. Felia 10.9↑g-2: o grilă strânsă,
 * cu vecinii mai aproape decât pragul, ca proba să atingă și ramura măsurată; filtrul strict pe cutii (`departeCutii`).
 * Felia 10.9↑g-4: cele două insule ale halterei, gărzile documentului la ulp, buclele tăieturii proprii.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { apropiereContururi, contorApropieri, departeCutii, distantaCutii } from '../../src/geom/apropiere.ts';
import { arc, LINIE, type Contur } from '../../src/geom/contur.ts';
import { conturDeTaiat } from '../../src/cam/contur.ts';
import { alegeIntrarea } from '../../src/cam/intrari.ts';
import { profil } from '../../src/cam/profil.ts';
import { taieturiFoaie } from '../../src/model/lume.ts';
import { cutieContur } from '../../src/geom/cutie.ts';
import { createHash } from 'node:crypto';
import type { Miscare } from '../../src/ir/ir.ts';
import type { Document } from '../../src/model/document.ts';
import { cuOperatie, docDin, ID } from './ajutor-document.ts';

/** O grilă n × n de pătrate de 30 mm, la `pas` mm una de alta, fiecare tăiată pe exterior cu urechi și cu intrări. */
function grila(n: number, pas = 50): Document {
  const forme = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      forme.push({ id: `p${i}x${j}`, forma: { tip: 'dreptunghi' as const, latime: 30, inaltime: 30, razaColt: 0 }, matrice: { ...ID, e: 20 + pas * i, f: 20 + pas * j } });
    }
  }
  const d = docDin({ latime: pas * n + 40, inaltime: pas * n + 40, grosime: 12 }, ...forme);
  const urechi = { numar: 2, latime: 8, grosime: 2 };
  return { ...d, piese: d.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ({ ...o, adancime: 12, pas: 6, urechi, intrari: { raza: 3 } })) })) };
}

function perechi(n: number, pas = 50): { perechi: number; avertismente: readonly string[] } {
  const inainte = contorApropieri.n;
  const j = programDinDocument(grila(n, pas));
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  return { perechi: contorApropieri.n - inainte, avertismente: j.ok ? j.avertismente : [] };
}

test('felia 10.9↑g: perechile măsurate de verificarea intrărilor cresc liniar cu piesele, nu cu pătratul lor', () => {
  // La 50 mm, buclele vecinilor stau la 14 mm, deci cutia oricărui semicerc (cel mult 2ρ = 6 mm în afară) rămâne la cel
  // puțin 8 mm de ele, peste pragul de 7: nicio buclă străină nu se măsoară. Perechile pe piesă (4: două ale marginii
  // atinse, două ale urechilor buclei înseși; grila n-are degajări) rămân aceleași, oricâte piese ar fi; înainte de
  // filtru: 19 la 16 piese, 259 la 256.
  const p4 = perechi(4).perechi, p16 = perechi(16).perechi;
  assert.ok(p4 > 0, 'proba măsoară ceva');
  assert.ok(p16 / 256 <= 2 * (p4 / 16), `perechi pe piesă: ${p4 / 16} la 16 piese, ${p16 / 256} la 256`);
  assert.ok(p16 < 256 * 40, `la 256 de piese: ${p16} perechi`);
});

test('felia 10.9↑g-2: vecinii mai aproape decât pragul se măsoară, iar intrarea refuzată rămâne refuzată', () => {
  // La 40 mm, buclele stau la 4 mm: cutiile semicercurilor ajung sub prag, deci buclele vecine se măsoară (mai mult decât
  // cele 4 perechi pe piesă de la 50 mm). Pătratul din mijloc n-are unde pune intrarea fără să treacă la mai puțin de
  // D + 1 mm de bucla cu urechi a unui vecin (ADR 0030 §3 c), deci intrarea lui se omite, ca înainte de filtru; un
  // filtru care sare perechile apropiate i-ar primi intrarea.
  const { perechi: p, avertismente } = perechi(3, 40);
  assert.ok(p / 9 > 4, `perechi pe piesă la 40 mm: ${p / 9}`);
  assert.deepEqual(avertismente.filter((a) => a.includes('intrarea')).map((a) => a.split(':')[0]), ['p1x1/p1x1']);
});

test('felia 10.9↑g-2: cutia unui arc poate ieși cu câțiva ulp peste distanța măsurată; `departeCutii` nu sare perechea', () => {
  // Semicercul de rază 3 și o linie la exact 7 mm deasupra cutiei lui (găsite prin căutare): cutiile dau 7, măsurarea
  // 6,999999999999998. Un filtru fără marjă ar spune „departe”, deși intrarea trebuie refuzată.
  const a = { x: 7.67, y: 1.34 }, b = { x: 2.458472907618604, y: 4.313211288384112 }, yl = 12.826605644192055;
  const semi = { inchis: false, varfuri: [{ p: a, s: arc(1) }, { p: b, s: LINIE }] };
  const cs = cutieContur(semi);
  const lin = { inchis: false, varfuri: [{ p: { x: cs.minX - 5, y: yl }, s: LINIE }, { p: { x: cs.maxX + 5, y: yl }, s: LINIE }] };
  const cl = cutieContur(lin);
  assert.ok(distantaCutii(cs, cl) >= 7, 'cutiile stau la prag');
  assert.ok(apropiereContururi(semi, lin, 7).distanta < 7, 'măsurarea dă puțin sub prag');
  assert.equal(departeCutii(cs, cl, 7), false);
  assert.equal(departeCutii(cs, cl, 7 - 1e-3), true, 'la un prag mai mic, cutiile sunt departe');
});

test('felia 10.9↑g-3: la 44 mm, cutia măsurată e a semicercului, nu a buclei', () => {
  // Buclele stau la 8 mm: cutiile buclelor sunt peste prag, dar ale semicercurilor (cel mult 6 mm în afară) ajung sub el.
  // Pătratul din mijloc tot n-are unde pune intrarea; un filtru care ar judeca după cutia buclei i-ar sări vecinii.
  const { avertismente } = perechi(3, 44);
  assert.deepEqual(avertismente.filter((a) => a.includes('intrarea')).map((a) => a.split(':')[0]), ['p1x1/p1x1']);
});

/** Amprentele blocurilor insulelor din haltera de mai jos, pe codul de dinainte de filtru (`00dfee48b`). */
const AMPRENTA_INSULA = '9c40f67de177';
const AMPRENTA_INSULA_K = '2e7577c4b28b';

/** Mișcările de după eticheta lui `id`, până la următoarea etichetă, cu coordonatele rotunjite la 1e-6 mm. */
function amprentaBloc(d: Document, id: string): string {
  const j = programDinDocument(d);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return '';
  const m = j.program.miscari;
  const i = m.findIndex((x) => x.tip === 'eticheta' && x.element === id);
  const e = m.findIndex((x, k) => k > i && x.tip === 'eticheta');
  const bloc: readonly Miscare[] = m.slice(i, e < 0 ? undefined : e);
  const txt = JSON.stringify(bloc, (_, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v));
  return createHash('sha256').update(txt).digest('hex').slice(0, 12);
}

const L = { tip: 'L' as const };
const caleInchisa = (pts: readonly (readonly [number, number])[]) => ({ tip: 'cale' as const, inchis: true, varfuri: pts.map(([x, y]) => ({ p: { x, y }, s: L })) });

test('felia 10.9↑g-3: o tăietură cu două bucle cu urechi; fiecare buclă își are cutia ei', () => {
  // Haltera tăiată pe interior: gâtul de 4 mm e sub D = 6, deci profilul are două bucle, ambele cu urechi. Câte o insulă
  // cu intrări în fiecare lob, la 8 mm de pereți: semicercurile de lângă colțul ei ar trece sub D + 1 mm de bucla
  // lobului, deci intrarea se mută. Amprentele blocurilor insulelor sunt cele de pe codul de dinainte de filtru
  // (`00dfee48b`). Cu o insulă în fiecare lob, proba nu depinde de ordinea în care offsetul dă buclele: un filtru care ar
  // lua pentru toate cutia primei bucle, sau a ultimei, mută intrarea uneia dintre insule (felia 10.9↑g-4).
  const pts = [[0, 0], [60, 0], [60, 28], [70, 28], [70, 0], [130, 0], [130, 60], [70, 60], [70, 32], [60, 32], [60, 60], [0, 60]] as const;
  const halt = { id: 'h', forma: caleInchisa(pts), matrice: { ...ID, e: 20, f: 20 } };
  const ins = { id: 'i', forma: { tip: 'dreptunghi' as const, latime: 12, inaltime: 12, razaColt: 0 }, matrice: { ...ID, e: 28, f: 28 } };
  const ink = { id: 'k', forma: { tip: 'dreptunghi' as const, latime: 12, inaltime: 12, razaColt: 0 }, matrice: { ...ID, e: 98, f: 28 } };
  let d = docDin({ latime: 180, inaltime: 100, grosime: 12 }, halt, ins, ink);
  d = cuOperatie(d, 'h', { latura: 'interior', adancime: 12, pas: 6, urechi: { numar: 2, latime: 8, grosime: 2 } });
  d = cuOperatie(d, 'i', { adancime: 12, pas: 6, intrari: { raza: 3 } });
  d = cuOperatie(d, 'k', { adancime: 12, pas: 6, intrari: { raza: 3 } });
  assert.equal(amprentaBloc(d, 'i/i'), AMPRENTA_INSULA);
  assert.equal(amprentaBloc(d, 'k/k'), AMPRENTA_INSULA_K);
});

/** Amprenta programului halterei cu peretele de 0,8 mm de mai jos, pe codul de dinainte de filtru (`00dfee48b`). */
const AMPRENTA_HALTERA = 'e023789ab358';

test('felia 10.9↑g-4: intrarea fiecărei bucle ocolește și cealaltă buclă cu urechi a aceleiași tăieturi', () => {
  // ADR 0030 §3 c: lângă „celelalte bucle ale aceleiași tăieturi”, nu doar ale altora. Haltera, tăiată pe interior cu
  // urechi și cu intrări pe ea însăși, are între lobi un perete de 0,8 mm: buclele stau la 6,8 mm, sub D + 1 mm. Marginea
  // de afară a fiecărui lob e frântă în trei, ca latura dinspre celălalt lob să fie cea mai lungă, deci candidatul ei e
  // încercat devreme: e refuzat la ambele bucle, iar intrările pornesc de pe latura de jos a lobului drept și de pe
  // latura de sus a celui stâng. Un filtru care ar sări buclele tăieturii proprii, la oricare dintre bucle (felia
  // 10.9↑g-5: proba nu depinde de ordinea buclelor), mută una dintre intrări pe latura dinspre celălalt lob.
  const pts = [[0, 0], [30, 0], [30, 28], [30.8, 28], [30.8, 0], [60.8, 0], [61.2, 20], [61.2, 40], [60.8, 60], [30.8, 60], [30.8, 32], [30, 32], [30, 60], [0, 60], [-0.4, 40], [-0.4, 20]] as const;
  const d = cuOperatie(docDin({ latime: 120, inaltime: 100, grosime: 12 }, { id: 'h', forma: caleInchisa(pts), matrice: { ...ID, e: 20, f: 20 } }), 'h',
    { latura: 'interior', adancime: 12, pas: 6, urechi: { numar: 2, latime: 8, grosime: 2 }, intrari: { raza: 3 } });
  const j = programDinDocument(d);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return;
  const rapide = j.program.miscari.filter((x) => x.tip === 'rapida' && 'la' in x && x.la.X !== undefined).map((x) => 'la' in x ? [x.la.X, x.la.Y] : []);
  assert.deepEqual(rapide.slice(0, 2), [[62.829700029994, 26], [37.970299970005996, 74]]);
  assert.equal(amprentaBloc(d, 'h/h'), AMPRENTA_HALTERA);
});

test('felia 10.9↑g-3: semicercul la exact D + 1 mm pe cutii, cu 6,999999999999972 măsurat, e refuzat ca înainte de filtru', () => {
  // Documentul găsit de recenzia lui 10.9↑g-2 (4 din ~2 700 de așezări cu două piese). P e rotit pur, deci ordinea
  // vârfurilor buclei iese din matrice. Primul candidat al lui P (A în 155,0696; 153,1036) stă pe cutii la exact 7 mm de
  // bucla cu urechi a lui N, dar măsurat la 6,999999999999972: un filtru fără marjă l-ar primi; cel strict îl măsoară și
  // îl refuză, ca `00dfee48b`. Nestrict, prima mișcare ar fi chiar acel A.
  const urechi = { numar: 2, latime: 8, grosime: 2 };
  const d = docDin({ latime: 400, inaltime: 400, grosime: 12 },
    { id: 'P', forma: { tip: 'dreptunghi', latime: 30, inaltime: 30, razaColt: 0 }, matrice: { a: -0.12851068979899222, b: 0.9917081236973847, c: -0.9917081236973847, d: -0.12851068979899222, e: 150, f: 150 } },
    { id: 'N', forma: { tip: 'dreptunghi', latime: 30, inaltime: 30, razaColt: 0 }, matrice: { ...ID, e: 139.32411791184722, f: 108.270944480998 } });
  const doc: Document = { ...d, piese: d.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ({ ...o, adancime: 12, pas: 6, urechi, intrari: { raza: 2.4264067999999988 } })) })) };
  // Gărzile (felia 10.9↑g-4): documentul stă încă pe muchie. Primul semicerc al lui P și bucla lui N, refăcute ca în
  // lucrare: cutiile dau exact 7, măsurarea sub 7. Dacă offsetul sau cutia arcului se mută cu câțiva ulp, gărzile cad,
  // în loc ca proba să rămână verde și să nu mai deosebească filtrul strict.
  // Marja din `departeCutii` (1e-5) e probată doar de jos: cutiile stau aici exact la prag, deci marja se compară cu 0,
  // la jumătatea de ulp a lui 7 (~4,4e-16). Proba respinge doar o marjă mai mică; orice marjă de la ~1e-15 în sus trece
  // (felia 10.9↑g-5). Mutat cu câte un ulp, documentul trece cutiile peste 7 doar odată cu măsurarea la 7, deci un
  // document care să fixeze marja mai sus n-am găsit. Orice marjă peste rotunjire dă exact răspunsul măsurării; una mai
  // mare costă doar perechi măsurate în plus. Rotunjirea cutiei unui arc e de câțiva ulp ai coordonatelor (sub 1e-11 mm
  // la 10 m), deci 1e-5 mm e departe peste ea și sub rezoluția G-code-ului.
  // Cutia semicercului e verificată fin doar pe latura de jos (minY), cea de pe muchie aici: o cutie micșorată pe minX,
  // maxX sau maxY trece de probă. Documentul rotit cu 90° nu mai stă pe muchie (ordinea candidaților și rotunjirea se
  // schimbă), deci nu l-am extins; golul rămâne, scris aici.
  const t = taieturiFoaie(doc);
  const bucla = (id: string): Contur => {
    const u = t.find((x) => x.idLume === `${id}/${id}`);
    assert.ok(u);
    const c = conturDeTaiat(u);
    assert.ok(c.ok);
    const p = profil(c.contur, { latura: u.latura, sens: u.sens, diametruScula: u.scula.diametru, adancime: u.adancime, pas: u.pas, oglindit: false });
    assert.ok(p.ok);
    const b = p.treceri[0]?.contururi[0];
    assert.ok(b);
    return b;
  };
  const bP = bucla('P'), bN = bucla('N');
  let semi: Contur | null = null;
  const uP = t.find((x) => x.idLume === 'P/P');
  assert.ok(uP);
  alegeIntrarea(bP, uP.sens, 2.4264067999999988, (x) => { semi ??= x; return false; });
  assert.ok(semi);
  assert.equal(distantaCutii(cutieContur(semi), cutieContur(bN)), 7, 'cutiile stau exact la prag');
  assert.ok(apropiereContururi(semi, bN, 7).distanta < 7, 'măsurarea dă sub prag');
  const j = programDinDocument(doc);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return;
  const m = j.program.miscari[2];
  assert.ok(m && 'la' in m);
  assert.deepEqual(m.la, { X: 113.25150344764782, Y: 157.9166625455385 });
});
