/**
 * Felia 28.9↑s-1 (ADR 0297, S1), proba în lucrare: cu `drumScurt`, programul are aceleași bucăți (eticheta și mișcările
 * fiecărei piese, neatinse), doar în altă ordine și doar în interiorul unui rând (o operație într-o instanță); ordinea
 * rândurilor, schimbările de freză și rândurile care nu se reordonează (despărțirile, „Direcție: cel mai scurt drum”) rămân;
 * rapidele în XY nu cresc. Fără `drumScurt`, programul de azi, mișcare cu mișcare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou, operatieImplicita, type Document, type FormaDoc, type Nod, type Operatie } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { posteaza } from '../../src/post/post.ts';
import { GRBL_11 } from '../../src/post/contracte/grbl11.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { poarta, type ContextPoarta } from '../oracles/poarta.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';
import type { DocV47O } from '../oracles/document.ts';

function aleator(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const T = (x: number, y: number) => ({ a: 1, b: 0, c: 0, d: 1, e: x, f: y });
const linie = (dx: number, dy: number): FormaDoc => ({ tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: dx, y: dy }, s: { tip: 'L' } }] });

type Fel = 'gauri' | 'cercuri-interior' | 'dreptunghiuri' | 'linii' | 'linii-scurt' | 'despartiri';

/** O piesă cu mai multe forme, toate tăiate de o singură operație, puse în celulele date (40 × 40 mm, fără să se atingă). */
function piesa(id: string, fel: Fel, celule: readonly (readonly [number, number])[], r: () => number, scula: Operatie['scula']): Document['piese'][number] {
  const copii: Nod[] = celule.map(([cx, cy], k) => {
    const x = 40 * cx + 20, y = 40 * cy + 20;
    const forma: FormaDoc = fel === 'gauri' ? { tip: 'cerc', raza: scula.diametru / 2 }
      : fel === 'cercuri-interior' ? { tip: 'cerc', raza: 8 + Math.floor(r() * 8) }
        : fel === 'dreptunghiuri' ? { tip: 'dreptunghi', latime: 12 + Math.floor(r() * 10), inaltime: 10 + Math.floor(r() * 10), razaColt: 0 }
          : linie(10 + Math.floor(r() * 12), Math.floor(r() * 12) - 6);
    const m = fel === 'dreptunghiuri' ? T(x - 10, y - 9) : fel === 'linii' || fel === 'linii-scurt' || fel === 'despartiri' ? T(x - 10, y) : T(x, y);
    return { tip: 'element', id: `${id}-${k}`, forma, matrice: m };
  });
  const noduri = copii.map((c) => c.id);
  const baza = operatieImplicita(noduri[0] as string, (copii[0] as { forma: FormaDoc }).forma, scula);
  const op: Operatie = fel === 'gauri' ? { ...baza, id: `${id}-op`, tip: 'gaurire', latura: 'interior', noduri, adancime: 6, pas: 3 }
    : fel === 'cercuri-interior' ? { ...baza, id: `${id}-op`, latura: 'interior', noduri, adancime: 4, pas: 2 }
      : fel === 'dreptunghiuri' ? { ...baza, id: `${id}-op`, latura: 'exterior', noduri, adancime: 3, pas: 3 }
        : fel === 'despartiri' ? { ...baza, id: `${id}-op`, latura: 'pe-linie', noduri, adancime: 18, pas: 6, despartire: true }
          : { ...baza, id: `${id}-op`, latura: 'pe-linie', noduri, adancime: 1, pas: 1, ...(fel === 'linii-scurt' ? { directie: 'scurt' as const } : {}) };
  return { id, radacina: { tip: 'grup', id: `${id}-g`, matrice: T(0, 0), copii }, operatii: [op] };
}

/** Bucățile programului: fiecare etichetă cu mișcările de după ea; o schimbare de freză e o bucată a ei. */
function bucati(miscari: readonly Miscare[]): { readonly rand: string; readonly text: string }[] {
  const rez: { rand: string; parti: Miscare[] }[] = [];
  for (const m of miscari) {
    if (m.tip === 'eticheta' && m.element !== undefined) rez.push({ rand: `${m.element.split('/')[0]}|${m.operatie}`, parti: [m] });
    else if (m.tip === 'schimba-scula') rez.push({ rand: `scula|${m.scula.numar}`, parti: [m] });
    else if (rez.length === 0) rez.push({ rand: 'inceput', parti: [m] });
    else rez.at(-1)?.parti.push(m);
  }
  return rez.map((b) => ({ rand: b.rand, text: JSON.stringify(b.parti) }));
}

/** Rapidele în XY, urmărind poziția prin tot programul. */
function rapideXY(miscari: readonly Miscare[]): number {
  let x: number | undefined, y: number | undefined, s = 0;
  for (const m of miscari) {
    if (m.tip === 'schimba-scula') { x = undefined; y = undefined; continue; }
    if (!('la' in m)) continue;
    const nx = m.la.X ?? x, ny = m.la.Y ?? y;
    if (m.tip === 'rapida' && x !== undefined && y !== undefined && nx !== undefined && ny !== undefined) s += Math.sqrt((nx - x) ** 2 + (ny - y) ** 2);
    x = nx; y = ny;
  }
  return s;
}

/** Rândurile, cum vin unul după altul (bucățile aceluiași rând, una lângă alta, strânse într-una). */
const randuri = (b: readonly { rand: string }[]): string[] => b.map((x) => x.rand).filter((r, i, a) => i === 0 || a[i - 1] !== r);

function document(samanta: number, oFreza = false): { readonly doc: Document; readonly fixe: ReadonlySet<string> } {
  const r = aleator(samanta);
  const d = documentNou({ latime: 600, inaltime: 400, grosime: 18 });
  const celule: [number, number][] = [];
  for (let j = 0; j < 10; j++) for (let i = 0; i < 15; i++) celule.push([i, j]);
  for (let i = celule.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [celule[i], celule[j]] = [celule[j] as [number, number], celule[i] as [number, number]]; }
  const feluri: Fel[] = ['gauri', 'cercuri-interior', 'dreptunghiuri', 'linii', 'linii-scurt', 'despartiri'];
  const piese: Document['piese'][number][] = [];
  const fixe = new Set<string>();
  let c = 0;
  const n = 2 + Math.floor(r() * 4);
  for (let k = 0; k < n; k++) {
    const fel = feluri[Math.floor(r() * feluri.length)] as Fel;
    const cate = 2 + Math.floor(r() * 9);
    const scula: Operatie['scula'] = { numar: 1 + Math.floor(r() * 2), nume: 'freza plata', diametru: r() < 0.5 ? 6 : 3 };
    // Același T, același diametru (altfel lucrarea refuză documentul): T1 Ø6, T2 Ø3.
    const sc = oFreza ? { numar: 1, nume: 'freza plata', diametru: 6 } : { ...scula, diametru: scula.numar === 1 ? 6 : 3 };
    const p = piesa(`p${k}`, fel, celule.slice(c, c + cate), r, sc);
    c += cate;
    piese.push(p);
    if (fel === 'linii-scurt' || fel === 'despartiri') fixe.add(`p${k}|p${k}/p${k}-op`);
  }
  const foaie = d.foi[0];
  if (!foaie) throw new Error('fără foaie');
  return { doc: { ...d, piese, foi: [{ ...foaie, instante: piese.map((p) => ({ id: p.id, piesa: p.id, x: 0, y: 0, rotire: 0 })) }] }, fixe };
}

test('pe proprietăți (300 de documente): aceleași bucăți, reordonate doar în rândul lor; rândurile fixe, neatinse; rapidele nu cresc', () => {
  let schimbate = 0, inainte = 0, dupa = 0;
  for (let caz = 0; caz < 300; caz++) {
    const { doc, fixe } = document(5000 + caz);
    const a = programDinDocument(doc, REGIM_IMPLICIT);
    const b = programDinDocument(doc, { ...REGIM_IMPLICIT, drumScurt: true });
    assert.ok(a.ok, `cazul ${caz}: ${a.ok ? '' : a.motiv}`);
    assert.ok(b.ok, `cazul ${caz}: ${b.ok ? '' : b.motiv}`);
    // Oprit e ca lipsa lui: programul de azi.
    const c = programDinDocument(doc, { ...REGIM_IMPLICIT, drumScurt: false });
    assert.ok(c.ok);
    assert.deepEqual(c.program, a.program, `cazul ${caz}: oprit nu e programul de azi`);
    const ba = bucati(a.program.miscari), bb = bucati(b.program.miscari);
    assert.deepEqual(randuri(bb), randuri(ba), `cazul ${caz}: ordinea rândurilor`);
    // În fiecare rând, aceleași bucăți (aceleași mișcări, octet cu octet), doar în altă ordine.
    let i = 0;
    while (i < ba.length) {
      let j = i;
      while (j < ba.length && (ba[j] as { rand: string }).rand === (ba[i] as { rand: string }).rand) j++;
      const ra = ba.slice(i, j).map((x) => x.text), rb = bb.slice(i, j).map((x) => x.text);
      assert.deepEqual([...rb].sort(), [...ra].sort(), `cazul ${caz}: rândul ${(ba[i] as { rand: string }).rand}`);
      if (fixe.has((ba[i] as { rand: string }).rand)) assert.deepEqual(rb, ra, `cazul ${caz}: rândul fix ${(ba[i] as { rand: string }).rand} s-a reordonat`);
      // După o schimbare de freză (sau la începutul programului) locul frezei nu se știe: prima piesă a rândului rămâne prima.
      if (i === 0 || (ba[i - 1] as { rand: string }).rand.startsWith('scula|')) assert.equal(rb[0], ra[0], `cazul ${caz}: prima piesă după schimbare`);
      if (rb.some((x, k) => x !== ra[k])) schimbate++;
      i = j;
    }
    const la = rapideXY(a.program.miscari), lb = rapideXY(b.program.miscari);
    assert.ok(lb <= la + 1e-6, `cazul ${caz}: rapidele cresc (${la} → ${lb})`);
    inainte += la; dupa += lb;
  }
  assert.ok(schimbate > 100, `prea puține rânduri reordonate (${schimbate}): proba n-ar vedea nimic`);
  assert.ok(dupa < 0.8 * inainte, `rapidele, în total: ${inainte.toFixed(1)} → ${dupa.toFixed(1)}`);
});

test('grila de 20 de găuri din audit, pe programul scris: aceleași linii de tăiere, rapidele de la ~2 m la sub 1,1 m', () => {
  const r = aleator(20);
  const celule: [number, number][] = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) celule.push([i, j]);
  for (let i = celule.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [celule[i], celule[j]] = [celule[j] as [number, number], celule[i] as [number, number]]; }
  // Celulele de 40 mm, cu pasul de 50 mm al grilei auditului: o grilă de 5 × 4 la 50 mm.
  const p = piesa('g', 'gauri', celule.map(([i, j]) => [i * 1.25, j * 1.25] as const), r, { numar: 1, nume: 'freza plata', diametru: 6 });
  const d = documentNou({ latime: 300, inaltime: 250, grosime: 18 });
  const foaie = d.foi[0];
  if (!foaie) throw new Error('fără foaie');
  const doc: Document = { ...d, piese: [p], foi: [{ ...foaie, instante: [{ id: 'g', piesa: 'g', x: 0, y: 0, rotire: 0 }] }] };
  const a = programDinDocument(doc, REGIM_IMPLICIT), b = programDinDocument(doc, { ...REGIM_IMPLICIT, drumScurt: true });
  assert.ok(a.ok && b.ok);
  const scrie = (pr: typeof a.program): string[] => {
    const x = posteaza(pr, { foaie: { latime: 300, inaltime: 250, grosime: 18 }, origine: 'stanga-jos', z0: 'sus' }, GRBL_11, { asteptareAx: 3 });
    assert.ok(x.ok);
    return new TextDecoder().decode(x.octeti).split('\n');
  };
  const la = scrie(a.program), lb = scrie(b.program);
  // Aceleași linii (aceleași coborâri, aceleași cicluri), doar în altă ordine.
  assert.deepEqual([...lb].sort(), [...la].sort());
  const ra = rapideXY(a.program.miscari), rb = rapideXY(b.program.miscari);
  assert.ok(ra > 1800, `în ordinea fișierului: ${ra}`);
  // De la XY0 la prima gaură (~70 mm), apoi 19 pași de 50 mm: 950 mm.
  assert.ok(rb < 1100, `pe drumul cel mai scurt: ${rb}`);
});

test('poarta (cu regiunea) pe programele cu drumul cel mai scurt: aceleași verdicte ca în ordinea desenului (40 de documente, o freză)', async () => {
  let judecate = 0, reordonate = 0, martori = 0;
  for (let caz = 0; caz < 40; caz++) {
    const { doc } = document(9000 + caz, true);
    const st = doc.foi[0]!.stoc;
    const ops = doc.piese.flatMap((x) => x.operatii);
    const ctx: ContextPoarta = {
      foaie: { latime: st.latime, inaltime: st.inaltime, grosime: st.grosime }, origine: 'stanga-jos', z0: 'sus', diametruScula: 6,
      pas: Math.max(...ops.map((o) => o.pas)), supracursa: 0, asteptareAx: 3, regiune: regiuneDinDocument(doc as unknown as DocV47O), avansPlonjare: 300,
    };
    const verdict = (t: string, c: ContextPoarta = ctx): string[] => poarta(t, c).map((i) => `[${i.invarianta}] ${i.mesaj.replace(/linia \d+/g, 'linia')}`).sort();
    const a = await calculeazaExport(doc, { origine: 'stanga-jos', z0: 'sus' });
    const b = await calculeazaExport(doc, { origine: 'stanga-jos', z0: 'sus', drumScurt: true });
    assert.ok(a.ok && b.ok, `cazul ${caz}: ${a.ok ? '' : a.motiv} ${b.ok ? '' : b.motiv}`);
    assert.equal(b.fisiere.length, 1);
    const ta = textProgram(a.fisiere[0]!), tb = textProgram(b.fisiere[0]!);
    // Cu S1, ordinea nodurilor unei operații nu mai e cea de la §8 (ADR 0297): poarta o primește cu `drumScurt`, iar fără el
    // spune ordinea (martorul: poarta vede reordonarea).
    assert.deepEqual(verdict(tb, { ...ctx, drumScurt: true }), verdict(ta), `cazul ${caz}`);
    assert.deepEqual(verdict(ta, { ...ctx, drumScurt: true }), verdict(ta), `cazul ${caz}: drumScurt schimbă verdictul ordinii desenului`);
    if (ta !== tb) {
      reordonate++;
      if (verdict(tb).some((v) => v.startsWith('[14] ordinea (§8)'))) martori++;
    }
    judecate++;
  }
  assert.equal(judecate, 40);
  assert.ok(reordonate >= 20, `doar ${reordonate} programe reordonate`);
  // Poarta vede ordinea doar pe foile cu căi deschise (ADR 0037 §8); acolo, programul reordonat fără `drumScurt` e prins.
  assert.ok(martori >= 6, `doar ${martori} reordonări văzute de poarta fără drumScurt`);
});
