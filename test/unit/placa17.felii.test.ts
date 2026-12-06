/**
 * A doua bucată a laserului din placa 17 (`docs/etape/placa-17.md`, felia 17.D↑d-3, ADR 0390 §5): fișierele de aur
 * `placa-17-felii.svg` (LightBurn) și `placa-17-felii.dxf` (RDWorks) sunt exportul aplicației de acum, octet cu octet, iar fișa
 * le poartă amprentele. Fișierele se citesc aici cu un cititor al probei, față de valorile pe hârtie ale fișei: pâlnia conică
 * (centrul în (30, 30), raza 15, adâncă de 1,5), feliată cu pasul 0,25 în șase discuri cu razele 15 · (1 − (k − ½) / 6), pe
 * straturile `FELIA-01`…`FELIA-06`, înaintea pătratului decupat de la (5, 5) la (55, 55), pe Tăiere, ultimul (ADR 0390 §4).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { FISIERE_FELII, fisiereFelii17 } from '../placi/placa-17/felii.ts';

const dosar = new URL('../placi/placa-17/', import.meta.url);
const aur = (nume: string): string => readFileSync(new URL(nume, dosar), 'utf8');
const sha = (t: string): string => createHash('sha256').update(t).digest('hex');
const FISA = readFileSync(new URL('../../docs/etape/placa-17.md', import.meta.url), 'utf8');

/** Pe hârtie (fișa): bucata 60 × 60; pâlnia, centrul (30, 30), raza 15, adâncimea 1,5; pasul 0,25; pătratul 5…55. */
const H = 60, CX = 30, CY = 30, R = 15, A = 1.5, PAS = 0.25;
/** Vârful stă pe latura dintre două centre, la interpolarea liniară a pragului: cât se abate de cerc (măsurat: 0,005 la felia 6). */
const TOL = 0.01;
const RAZE = [1, 2, 3, 4, 5, 6].map((k) => R * (1 - ((k - 0.5) * PAS) / A));
const FELII = RAZE.map((_, i) => `FELIA-0${i + 1}`);

test('pe hârtie: șase felii, cu diametrele 27,5, 22,5, 17,5, 12,5, 7,5 și 2,5', () => {
  assert.deepEqual(RAZE.map((r) => Math.round(2 * r * 1e9) / 1e9), [27.5, 22.5, 17.5, 12.5, 7.5, 2.5]);
});

test('fișierele de aur sunt exportul de acum, octet cu octet, iar fișa le poartă amprentele', async () => {
  const acum = await fisiereFelii17();
  assert.deepEqual(acum.map((f) => f.nume), FISIERE_FELII.map((f) => f.nume));
  for (const f of acum) {
    assert.equal(f.text, aur(f.nume), `${f.nume}: exportul s-a schimbat (rulează node test/placi/placa-17/felii.ts și schimbă fișa)`);
    assert.ok(FISA.includes(sha(f.text)), `${f.nume}: amprenta ${sha(f.text)} nu e în fișă`);
    assert.equal(f.straturi, 7);
  }
});

/** Punctele unei căi SVG din linii (M, L, Z), cu Y întors pe bucată. */
function puncte(d: string): [number, number][] {
  assert.match(d, /^[MLZ0-9.\- ]+$/, 'o cale cu altceva decât linii');
  const v = [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  const p: [number, number][] = [];
  for (let i = 0; i + 1 < v.length; i += 2) p.push([v[i]!, H - v[i + 1]!]);
  return p;
}

function judecaFelia(nume: string, pts: readonly (readonly [number, number])[]): void {
  const k = FELII.indexOf(nume);
  for (const [x, y] of pts) {
    const r = Math.hypot(x - CX, y - CY);
    assert.ok(Math.abs(r - RAZE[k]!) <= TOL, `${nume}: un vârf la ${r.toFixed(3)} de centru, pe hârtie ${RAZE[k]}`);
  }
}

test('SVG-ul (LightBurn): feliile, cu culori ale lor, apoi pătratul tăiat, ultimul; fiecare felie, un cerc la raza de pe hârtie', () => {
  const t = aur('placa-17-felii.svg');
  const g = [...t.matchAll(/<g id="([^"]+)"[^>]*\sstroke="([^"]+)"[^>]*>([\s\S]*?)<\/g>/g)];
  assert.deepEqual(g.map((m) => m[1]), [...FELII, 'TAIERE'], 'feliile înaintea tăierii');
  const culori = g.slice(0, 6).map((m) => m[2]!.toLowerCase());
  assert.equal(new Set(culori).size, 6, 'culorile feliilor, diferite');
  for (const c of culori) assert.ok(!['#ff0000', '#0000ff', '#000000'].includes(c), `${c}: o culoare a celor trei straturi`);
  for (const m of g.slice(0, 6)) {
    const cai = [...m[3]!.matchAll(/ d="([^"]+)"/g)].map((x) => puncte(x[1]!));
    assert.equal(cai.length, 1, `${m[1]}: un singur contur`);
    judecaFelia(m[1]!, cai[0]!);
  }
  const taiere = [...g[6]![3]!.matchAll(/ d="([^"]+)"/g)].map((x) => puncte(x[1]!));
  assert.equal(taiere.length, 1);
  const xs = taiere[0]!.map((p) => p[0]), ys = taiere[0]!.map((p) => p[1]);
  assert.deepEqual([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], [5, 5, 55, 55]);
});

test('DXF-ul (RDWorks): aceleași straturi, în aceeași ordine a entităților, cu culoarea exactă; conturul tăiat ultimul', () => {
  const t = aur('placa-17-felii.dxf');
  // Entitățile, pe bucăți: de la fiecare `LWPOLYLINE` până la următoarea (ultima, până la capătul secțiunii).
  const ent = t.split(/\n *0\nLWPOLYLINE\n/).slice(1).map((b) => {
    const bucata = b.split(/\n *0\nENDSEC\n/)[0]!;
    const strat = /\n *8\n([^\n]+)\n/.exec(bucata)?.[1];
    const v = [...bucata.matchAll(/\n *10\n(-?[\d.]+)\n *20\n(-?[\d.]+)/g)].map((x) => [Number(x[1]), Number(x[2])] as const);
    return { strat, v };
  });
  assert.deepEqual(ent.map((e) => e.strat), [...FELII, 'TAIERE']);
  for (const e of ent.slice(0, 6)) {
    assert.ok(e.v.length >= 8, `${e.strat}: ${e.v.length} vârfuri`);
    judecaFelia(e.strat!, e.v);
  }
  for (const n of FELII) assert.match(t, new RegExp(`\\n *2\\n${n}\\n *70\\n0\\n *62\\n\\d+\\n *420\\n\\d+\\n`), `${n}: în tabelul straturilor, cu 420`);
});
