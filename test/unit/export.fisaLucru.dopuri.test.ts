/**
 * Fișa de lucru a dopurilor (ADR 0293, felia 28.8↑z): fiecare dop al unei incrustații are pagina lui, după pagina foii, cu
 * semifabricatul lui, Z0 pe fața lui, fișierele lui cu amprentele lor și frezele lui cu timpii din rezumatul programului lui.
 * Rezumatul dopului îl socotește workerul CAM, pe octeții programului dopului, ca pe al foii; programul nu se schimbă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import './limbi.ts';
import { citesteZip } from '../../src/extensii/zip.ts';
import type { Document } from '../../src/model/document.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { paginiDopuri, paginiFisa, type DateOperatieFisa } from '../../src/ui/fisaLucru.ts';
import { CAZURI_INCRUSTATIE } from '../oracles/incrustatie.cazuri.ts';
import { documentCaz } from './ajutor-incrustatie.ts';

const LIMITE = { fisiere: 100, octetiFisier: 50_000_000, octetiTotal: 200_000_000 };

/** Incrustația din ADR (dreptunghiul 12 × 6): dopul cu freza dreaptă (T1) și V60 (T2). */
function docIncrustatie(): Document {
  const d = incarca(documentCaz(CAZURI_INCRUSTATIE[0]!));
  assert.ok(d.ok);
  return d.ok ? d.doc : (undefined as never);
}

/** Numerele sculelor dintr-un program scris (T<n> la schimbare sau în antet). */
const sculeText = (text: string): number[] => [...new Set([...text.matchAll(/\bT(\d+)\b/g)].map((m) => Number(m[1])))].sort((a, b) => a - b);

test('rezumatul fiecărui dop: frezele programului lui, timpul pe operație și restul, adunate la total', async () => {
  const r = await calculeazaExport(docIncrustatie(), { origine: 'stanga-jos', z0: 'sus' });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  assert.equal(r.dopuri.length, 1);
  const dop = r.dopuri[0]!;
  const z = dop.rezumat;
  assert.ok(z.ok, z.ok ? '' : z.motiv);
  if (!z.ok) return;
  assert.deepEqual(z.peScula.map((s) => s.numar).sort((a, b) => a - b), sculeText(textProgram(dop.program)));
  assert.ok(z.total.secunde > 0);
  const suma = z.peOperatie.reduce((s, o) => s + o.secunde, 0) + z.restul.secunde;
  assert.ok(Math.abs(suma - z.total.secunde) < 1e-6, `${suma} față de ${z.total.secunde}`);
  // Dopul e al operației incrustației: o singură cheie, a rândului ei din fereastră.
  assert.deepEqual(z.peOperatie.map((o) => o.operatie), ['p/inc']);
  // Timpul foii rămâne al foii: rezumatul ei nu are timpul dopului în el.
  assert.ok(r.rezumat.ok && Math.abs(r.rezumat.total.secunde - z.total.secunde) > 1e-6);
});

test('cu un fișier pe freză, rezumatul dopului unește fișierele lui, câte unul pe freză', async () => {
  const r = await calculeazaExport(docIncrustatie(), { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  const dop = r.dopuri[0]!;
  assert.equal(dop.fisiere.length, 2);
  assert.ok(dop.rezumat.ok);
  if (!dop.rezumat.ok) return;
  assert.deepEqual(dop.rezumat.peScula.map((s) => s.numar).sort((a, b) => a - b), dop.fisiere.map((f) => f.scula?.numar ?? -1).sort((a, b) => a - b));
  // Fiecare freză își are timpul din fișierul ei (nu doar prima, cu celelalte la zero).
  assert.ok(dop.rezumat.peScula.every((s) => s.secunde > 0), JSON.stringify(dop.rezumat.peScula.map((s) => [s.numar, s.secunde])));
});

test('„Toate foile”: dopurile fiecărei foi, cu fișierele lor din arhivă, amprentele lor și rezumatul lor', async () => {
  const d0 = docIncrustatie();
  const f1 = d0.foi[0]!;
  // Foaia 1, cu incrustația; foaia 2, goală pe aceeași foaie de material: n-are nimic de tăiat și nu intră în arhivă.
  const d: Document = { ...d0, foi: [f1, { ...f1, id: 'f2', instante: [] }] };
  const r = await calculeazaExport(doarFoaia(d, f1.id), { origine: 'stanga-jos', z0: 'sus', toateFoile: true }, undefined, d);
  assert.ok(r.ok && r.foi, r.ok ? '' : r.motiv);
  if (!r.ok || !r.foi) return;
  const singur = await calculeazaExport(doarFoaia(d, f1.id), { origine: 'stanga-jos', z0: 'sus' });
  assert.ok(singur.ok);
  if (!singur.ok) return;
  const [foaia] = r.foi.foi;
  assert.ok(foaia);
  assert.equal(foaia.dopuri.length, 1);
  const dop = foaia.dopuri[0]!;
  // Numele dopului din arhivă, printre fișierele foii, și amprenta lui, a octeților din arhivă.
  const citit = await citesteZip(r.fisiere[0]!.octeti, LIMITE);
  assert.ok(citit.ok);
  const din = new Map(citit.intrari.map((x) => [x.nume, createHash('sha256').update(x.octeti).digest('hex')]));
  assert.equal(dop.fisiere.length, 1);
  assert.ok(foaia.fisiere.includes(dop.fisiere[0]!));
  assert.match(dop.fisiere[0]!, /dop-1/);
  assert.deepEqual(dop.amprente, dop.fisiere.map((n) => din.get(n)));
  // Rezumatul și semifabricatul: ale dopului exportat cu foaia singură.
  assert.deepEqual(dop.rezumat, singur.dopuri[0]!.rezumat);
  assert.deepEqual(dop.semifabricat, singur.dopuri[0]!.semifabricat);
});

const timp = (secunde: number) => ({ secunde, pauze: 0, taiere: 0, rapide: 0 });
const rezumatDop = {
  ok: true as const, total: timp(65), peOperatie: [{ operatie: 'p/inc', ...timp(60) }], restul: timp(5),
  peScula: [{ numar: 1, nume: 'freza dreapta', diametru: 6, ...timp(20) }, { numar: 2, nume: 'freza V60', diametru: 6, ...timp(45) }],
  opriri: 1, masina: { nume: 'GRBL', sursa: 'implicit' as const, vitezaMaxima: [5000, 5000, 1000] as const, acceleratie: [500, 500, 100] as const },
  liniiLimitate: 0,
};
const operatii = new Map<string, DateOperatieFisa>([['p/inc', { nume: 'dreptunghi 12,00 × 6,00', freza: 'T2 Ø6', adancime: 3 }]]);

test('pagina unui dop: numărul, incrustația, semifabricatul, fișierele cu amprentele, frezele și timpul lui, fără operații', () => {
  const [p] = paginiDopuri({
    operatii,
    dopuri: [{ semifabricat: { latime: 22, inaltime: 16, grosimeMinima: 5.5 }, rezumat: rezumatDop, fisiere: [{ nume: 'cncvs2-stanga-jos-dop-1.nc', sha256: 'c'.repeat(64) }] }],
  });
  assert.ok(p);
  assert.deepEqual(p.dop, { numar: 1, pentru: 'dreptunghi 12,00 × 6,00', semifabricat: { latime: 22, inaltime: 16, grosimeMinima: 5.5 } });
  assert.deepEqual(p.fisiere, [{ nume: 'cncvs2-stanga-jos-dop-1.nc', amprenta: 'cccccccccccc' }]);
  assert.deepEqual(p.fisa?.scule.map((s) => [s.numar, s.secunde]), [[1, 20], [2, 45]]);
  // O singură operație, a incrustației: frezele ei sunt ale foii, deci pagina dopului n-o mai pune (doar frezele lui).
  assert.deepEqual(p.fisa?.operatii, []);
  assert.equal(p.fisa?.total, 65);
  assert.equal(p.fisa?.opriri, 1);
});

test('„Toate foile”: după pagina fiecărei foi, paginile dopurilor ei; fișierele dopurilor nu mai stau pe pagina foii', () => {
  const pagini = paginiFisa({
    operatii,
    foi: {
      arhiva: 'a.zip',
      foi: [{
        id: 'f1', nume: 'Foaia 1', identice: [], fisiere: ['F1.nc', 'F1-dop-1.nc'], amprente: ['1'.repeat(64), '2'.repeat(64)], rezumat: rezumatDop,
        dopuri: [{ semifabricat: { latime: 22, inaltime: 16, grosimeMinima: 5.5 }, rezumat: rezumatDop, fisiere: ['F1-dop-1.nc'], amprente: ['2'.repeat(64)] }],
      }],
    },
  });
  assert.equal(pagini.length, 2);
  assert.deepEqual(pagini.map((p) => p.dop?.numar ?? null), [null, 1]);
  assert.deepEqual(pagini[0]!.fisiere.map((f) => f.nume), ['F1.nc']);
  assert.deepEqual(pagini[1]!.fisiere, [{ nume: 'F1-dop-1.nc', amprenta: '222222222222' }]);
  assert.deepEqual([pagini[1]!.numeFoaie, pagini[1]!.arhiva], ['Foaia 1', 'a.zip']);
});
