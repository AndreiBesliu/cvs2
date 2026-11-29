/**
 * Felia 15.C↑a-5 (ADR 0370 §1, §6): miniatura și foaia pe scurt de pe cartonașul unui proiect, pe hârtie. Miniatura e
 * desenul foii active (ca în raportul foilor), cât foaia; un relief apare ca chenarul lui; un desen prea mare pentru o
 * miniatură se arată pe cutii, iar peste și atât, doar foaia.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSIUNE_SCHEMA, type Document, type FormaDoc, type VarfDoc } from '../../src/model/document.ts';
import { foaiePeScurt, miniatura } from '../../src/app/miniatura.ts';
import { MINIATURA_MAXIMA, esteProiectListat } from '../../src/app/proiecteLista.ts';
import { docDin, ID, type FormaSimpla } from './ajutor-document.ts';

const STOC = { latime: 300, inaltime: 200, grosime: 18 };
const cerc = (id: string, x: number, y: number, raza = 10): FormaSimpla => ({ id, forma: { tip: 'cerc', raza }, matrice: { ...ID, e: x, f: y } });
const dr = (id: string, x: number, y: number, latime: number, inaltime: number): FormaSimpla =>
  ({ id, forma: { tip: 'dreptunghi', latime, inaltime, razaColt: 0 }, matrice: { ...ID, e: x, f: y } });
/** Un poligon cu multe laturi (un contur lung), cu centrul în (x, y). */
function poligon(id: string, x: number, y: number, raza: number, laturi: number): FormaSimpla {
  const varfuri: VarfDoc[] = Array.from({ length: laturi }, (_, k) => {
    const u = (2 * Math.PI * k) / laturi;
    return { p: { x: raza * Math.cos(u), y: raza * Math.sin(u) }, s: { tip: 'L' } };
  });
  return { id, forma: { tip: 'cale', inchis: true, varfuri }, matrice: { ...ID, e: x, f: y } };
}
const cate = (text: string, ce: string): number => text.split(ce).length - 1;

test('foaia pe scurt: id-ul, numele scris, locul în listă, mărimea, piesele de pe ea și foile proiectului', () => {
  const d = docDin(STOC, cerc('e1', 50, 50), dr('e2', 100, 100, 40, 20));
  assert.deepEqual(foaiePeScurt(d, 0), { id: 'f1', index: 0, latime: 300, inaltime: 200, grosime: 18, piese: 2, foi: 1 });
  const cuDoua: Document = { ...d, foi: [d.foi[0]!, { id: 'f2', nume: 'Capac', stoc: { latime: 600, inaltime: 400, grosime: 10 }, instante: [] }] };
  assert.deepEqual(foaiePeScurt(cuDoua, 1), { id: 'f2', nume: 'Capac', index: 1, latime: 600, inaltime: 400, grosime: 10, piese: 0, foi: 2 });
  assert.deepEqual(foaiePeScurt(cuDoua, 0), { id: 'f1', index: 0, latime: 300, inaltime: 200, grosime: 18, piese: 2, foi: 2 });
  // Un nume doar din spații nu e un nume scris: foaia rămâne cu cel din id.
  const cuSpatii: Document = { ...d, foi: [{ ...d.foi[0]!, nume: '  ' }] };
  assert.deepEqual(foaiePeScurt(cuSpatii, 0), { id: 'f1', index: 0, latime: 300, inaltime: 200, grosime: 18, piese: 2, foi: 1 });
  assert.equal(foaiePeScurt(d, 1), null, 'foaia nu există');
  assert.equal(foaiePeScurt(d, -1), null);
});

test('miniatura e desenul foii: pagina cât foaia, conturul ei, formele la locul lor, linia groasă cât a 150-a parte din latura mare', () => {
  const svg = miniatura(docDin(STOC, cerc('e1', 50, 50), dr('e2', 100, 100, 40, 20)), 0);
  assert.ok(svg !== null);
  assert.match(svg, /viewBox="0 0 300 200"/);
  // Y-ul desenului e în sus, al SVG-ului în jos: cercul de la y = 50 stă la 200 − 50. Un contur închis se întoarce în
  // primul lui punct înainte de „Z”.
  assert.match(svg, /<circle cx="50" cy="150" r="10"\/>/);
  assert.match(svg, /<path d="M100 100L140 100L140 80L100 80L100 100Z"\/>/);
  assert.match(svg, /<path d="M0 200L300 200L300 0L0 0L0 200Z"\/>/, 'conturul foii');
  assert.equal(cate(svg, '<path'), 2);
  assert.match(svg, /stroke-width="2"/);
  assert.equal(cate(svg, 'stroke-width="2"'), cate(svg, '<g '), 'toate straturile au grosimea miniaturii');
  assert.equal(miniatura(docDin(STOC), 1), null, 'foaia nu există');
});

test('miniatura e a foii cerute: formele altei foi nu apar', () => {
  const d = docDin(STOC, cerc('e1', 50, 50));
  const cuDoua: Document = { ...d, foi: [d.foi[0]!, { id: 'f2', stoc: { latime: 600, inaltime: 400, grosime: 10 }, instante: [] }] };
  const a_doua = miniatura(cuDoua, 1);
  assert.ok(a_doua !== null);
  assert.match(a_doua, /viewBox="0 0 600 400"/);
  assert.equal(cate(a_doua, '<circle'), 0);
  assert.match(a_doua, /stroke-width="4"/);
});

test('un relief nu e un vector, dar pe foaie se vede: apare ca chenarul lui', () => {
  const forma: FormaDoc = { tip: 'relief', nx: 100, ny: 50, celula: 1, straturi: [] };
  const d: Document = {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'r1', radacina: { tip: 'element', id: 'r1', forma, matrice: ID }, operatii: [] }],
    foi: [{ id: 'f1', stoc: STOC, instante: [{ id: 'r1', piesa: 'r1', x: 20, y: 30, rotire: 0 }] }],
  };
  const svg = miniatura(d, 0);
  assert.ok(svg !== null);
  // Grila de 100 × 50 mm, cu colțul stânga-jos la (20, 30).
  assert.match(svg, /<path d="M20 170L120 170L120 120L20 120L20 170Z"\/>/);
  assert.equal(cate(svg, '<path'), 2);
});

test('un desen prea mare pentru o miniatură se arată pe cutii, câte una de formă; peste și atât, doar foaia', () => {
  const forme = Array.from({ length: 12 }, (_, k) => poligon(`e${k}`, 20 + k * 20, 100, 8, 88));
  const d = docDin(STOC, ...forme);
  const intreg = miniatura(d, 0);
  assert.ok(intreg !== null);
  assert.equal(cate(intreg, '<path'), 13);
  assert.ok(intreg.length <= MINIATURA_MAXIMA, 'desenul de probă încape întreg în miniatura obișnuită');
  // Cu un plafon sub desenul întreg: cutiile formelor, exacte.
  const peCutii = miniatura(d, 0, intreg.length - 1);
  assert.ok(peCutii !== null);
  assert.ok(peCutii.length < intreg.length);
  assert.equal(cate(peCutii, '<path'), 13);
  assert.match(peCutii, /<path d="M12 108L28 108L28 92L12 92L12 108Z"\/>/, 'cutia primului poligon: centrul (20, 100), raza 8');
  assert.match(peCutii, /viewBox="0 0 300 200"/);
  // Exact la plafon, desenul întreg rămâne.
  assert.equal(miniatura(d, 0, intreg.length), intreg);
  assert.equal(miniatura(d, 0, peCutii.length), peCutii);
  // Sub plafonul cutiilor: doar foaia. Foaia singură se întoarce oricât de mic ar fi plafonul.
  const doarFoaia = miniatura(d, 0, peCutii.length - 1);
  assert.ok(doarFoaia !== null);
  assert.equal(cate(doarFoaia, '<path'), 1);
  assert.match(doarFoaia, /<path d="M0 200L300 200L300 0L0 0L0 200Z"\/>/);
  assert.equal(miniatura(d, 0, 10), doarFoaia);
});

test('înregistrarea unui proiect poate purta foaia pe scurt și miniatura; forme greșite nu sunt o înregistrare', () => {
  const baza = { id: 'proiect', nume: 'Raft', creat: 1, schimbat: 2 };
  const foaie = { id: 'f1', index: 0, latime: 300, inaltime: 200, grosime: 18, piese: 2, foi: 1 };
  assert.equal(esteProiectListat({ ...baza, foaie, miniatura: '<svg/>' }), true);
  assert.equal(esteProiectListat({ ...baza, foaie: { ...foaie, nume: 'Capac' } }), true);
  assert.equal(esteProiectListat({ ...baza, miniatura: '<svg/>' }), true);
  assert.equal(esteProiectListat({ ...baza, foaie: { ...foaie, piese: 0, index: 3, foi: 4 } }), true, 'o foaie goală, a patra din patru');
  for (const rea of [null, 'f1', { ...foaie, latime: '300' }, { ...foaie, piese: -1 }, { ...foaie, piese: 1.5 }, { ...foaie, foi: 0 }, { ...foaie, index: -1 },
    { ...foaie, id: 7 }, { ...foaie, nume: 7 }, { ...foaie, grosime: Number.NaN }, { ...foaie, inaltime: 0 }]) {
    assert.equal(esteProiectListat({ ...baza, foaie: rea }), false, JSON.stringify(rea));
  }
  for (const rea of [null, 7, '', 'x'.repeat(MINIATURA_MAXIMA + 1)]) {
    assert.equal(esteProiectListat({ ...baza, miniatura: rea }), false, String(rea).slice(0, 20));
  }
  assert.equal(esteProiectListat({ ...baza, miniatura: 'x'.repeat(MINIATURA_MAXIMA) }), true, 'exact la plafon');
});
