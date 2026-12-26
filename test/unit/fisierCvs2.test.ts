import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { citesteZip } from '../../src/extensii/zip.ts';
import { scrieZip } from '../../src/io/scrieZip.ts';
import {
  caleResursa, citesteCvs2, felFisier, FORMAT_CVS2, LIMITE_CVS2, numeDinFisier, numeFisier, scrieCvs2, VERSIUNE_CVS2, type CerereCvs2, type ResursaCvs2,
} from '../../src/app/fisierCvs2.ts';
import { TRIUNGHIURI_MAXIME } from '../../src/model3d/retea.ts';

/**
 * Fișierul `.cvs2` (ADR 0370 §3, felia 15.C↑b-1), partea pură: arhiva (manifestul, documentul, miniatura, resursele sub
 * amprenta lor), scrisă cu aceiași octeți din aceleași intrări, și cititorul ei, cu refuzurile lui. Ușa documentului și
 * bazele din browser sunt ale apelantului: aici documentul e un text, iar resursele sunt octeți cu amprenta lor.
 */

const enc = new TextEncoder(), dec = new TextDecoder();
const sha = (o: Uint8Array | string): string => createHash('sha256').update(o).digest('hex');
const sha256 = async (o: Uint8Array): Promise<string> => sha(o);

const DOCUMENT = '{"foi":[{"inaltime":200,"latime":300}],"piese":[],"schema":33}';
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5]);
const DALA = new Uint8Array([0x43, 0x56, 0x52, 0x31, 9, 8, 7]);
const HARTA_TEXT = `{"dale":["${sha(DALA)}",null],"latime":2}`;
const HARTA = enc.encode(HARTA_TEXT);
const MINIATURA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><path d="M0 0h3v2h-3z"/></svg>';

const imagine: ResursaCvs2 = { fel: 'imagine', amprenta: sha(PNG), octeti: PNG, tip: 'image/png', latimePx: 640, inaltimePx: 480 };
const harta: ResursaCvs2 = { fel: 'harta', amprenta: sha(HARTA), octeti: HARTA };
const dala: ResursaCvs2 = { fel: 'dala', amprenta: sha(DALA), octeti: DALA };

const cerere = (peste: Partial<CerereCvs2> = {}): CerereCvs2 => ({
  nume: 'Raft de cărți', data: '2026-11-29T18:30:00.000Z', aplicatie: 'abc1234', schema: 33, document: DOCUMENT,
  resurse: [imagine, harta, dala], miniatura: MINIATURA, faraResurse: false, ...peste,
});

function scris(c: CerereCvs2): Uint8Array<ArrayBuffer> {
  const r = scrieCvs2(c);
  if (!r.ok) throw new Error(`arhiva nu s-a scris: ${r.motiv}`);
  return r.octeti;
}
const intrari = async (o: Uint8Array) => {
  const r = await citesteZip(o, LIMITE_CVS2);
  if (!r.ok) throw new Error(`arhiva nu se citește: ${r.motiv}`);
  return r.intrari;
};
/** Arhiva cu intrările date, în locul celor scrise de aplicație (pentru refuzuri). */
function arhiva(parti: readonly (readonly [string, Uint8Array | string])[]): Uint8Array<ArrayBuffer> {
  const r = scrieZip(parti.map(([nume, o]) => ({ nume, octeti: typeof o === 'string' ? enc.encode(o) : o })));
  if (!r.ok) throw new Error(r.motiv);
  return r.octeti;
}
const manifest = (peste: Record<string, unknown> = {}): string => JSON.stringify({
  format: FORMAT_CVS2, versiune: 1, aplicatie: 'abc1234', schema: 33, nume: 'Raft', data: '2026-11-29T18:30:00.000Z', faraResurse: false, resurse: [], ...peste,
});

test('formatul: numele, versiunea 1 și calea fiecărei resurse, sub amprenta ei', () => {
  assert.equal(FORMAT_CVS2, 'cncvs2-proiect');
  assert.equal(VERSIUNE_CVS2, 1);
  const a = 'a'.repeat(64);
  assert.equal(caleResursa('imagine', a), `resurse/imagini/${a}`);
  assert.equal(caleResursa('harta', a), `resurse/relief/harti/${a}.json`);
  assert.equal(caleResursa('dala', a), `resurse/relief/dale/${a}`);
});

test('arhiva scrisă: manifestul, documentul (aceiași octeți), miniatura, apoi resursele în ordinea căilor', async () => {
  const e = await intrari(scris(cerere()));
  assert.deepEqual(e.map((x) => x.nume), [
    'cvs2.json', 'document.json', 'miniatura.svg',
    caleResursa('imagine', sha(PNG)), caleResursa('dala', sha(DALA)), caleResursa('harta', sha(HARTA)),
  ]);
  assert.equal(dec.decode(e[1]?.octeti), DOCUMENT);
  assert.equal(dec.decode(e[2]?.octeti), MINIATURA);
  assert.deepEqual([...(e[3]?.octeti ?? [])], [...PNG]);
  assert.deepEqual(JSON.parse(dec.decode(e[0]?.octeti)), {
    format: 'cncvs2-proiect', versiune: 1, aplicatie: 'abc1234', schema: 33, nume: 'Raft de cărți', data: '2026-11-29T18:30:00.000Z', faraResurse: false,
    resurse: [
      { cale: caleResursa('imagine', sha(PNG)), fel: 'imagine', amprenta: sha(PNG), marime: 9, tip: 'image/png', latimePx: 640, inaltimePx: 480 },
      { cale: caleResursa('dala', sha(DALA)), fel: 'dala', amprenta: sha(DALA), marime: 7 },
      { cale: caleResursa('harta', sha(HARTA)), fel: 'harta', amprenta: sha(HARTA), marime: HARTA.length },
    ],
  });
});

test('aceleași intrări dau aceiași octeți: ordinea resurselor nu contează, iar aceeași resursă dată de două ori intră o dată', () => {
  const a = scris(cerere());
  assert.deepEqual(scris(cerere()), a);
  assert.deepEqual(scris(cerere({ resurse: [dala, imagine, harta, dala, imagine] })), a);
  assert.notDeepEqual(scris(cerere({ nume: 'Altul' })), a);
});

test('dus-întors: documentul, resursele cu octeții și datele lor, miniatura și manifestul vin înapoi; nimic nu lipsește', async () => {
  const r = await citesteCvs2(scris(cerere()), sha256);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.document, DOCUMENT);
  assert.equal(r.miniatura, MINIATURA);
  assert.deepEqual([r.manifest.nume, r.manifest.schema, r.manifest.aplicatie, r.manifest.data, r.manifest.faraResurse], ['Raft de cărți', 33, 'abc1234', '2026-11-29T18:30:00.000Z', false]);
  assert.deepEqual(r.lipsa, []);
  const dupa = (fel: string) => r.resurse.find((x) => x.fel === fel);
  assert.deepEqual({ ...dupa('imagine'), octeti: [...(dupa('imagine')?.octeti ?? [])] }, { ...imagine, octeti: [...PNG] });
  assert.equal(dec.decode(dupa('harta')?.octeti), HARTA_TEXT);
  assert.deepEqual([...(dupa('dala')?.octeti ?? [])], [...DALA]);
  assert.equal(r.resurse.length, 3);
});

test('„Fără imagini, reliefuri și modele 3D”: arhiva n-are resurse, manifestul o spune, iar fișierul se deschide', async () => {
  const o = scris(cerere({ faraResurse: true }));
  assert.deepEqual((await intrari(o)).map((x) => x.nume), ['cvs2.json', 'document.json', 'miniatura.svg']);
  const r = await citesteCvs2(o, sha256);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.manifest.faraResurse, true);
  assert.deepEqual([r.resurse, r.lipsa], [[], []]);
  assert.equal(r.document, DOCUMENT);
  assert.ok(o.length < scris(cerere()).length);
});

test('fără miniatură: arhiva n-o are, iar cititorul întoarce null', async () => {
  const o = scris(cerere({ miniatura: null, resurse: [] }));
  assert.deepEqual((await intrari(o)).map((x) => x.nume), ['cvs2.json', 'document.json']);
  const r = await citesteCvs2(o, sha256);
  assert.equal(r.ok && r.miniatura, null);
});

test('scrierea refuză o resursă cu amprenta stricată sau o imagine fără mărime', () => {
  assert.deepEqual(scrieCvs2(cerere({ resurse: [{ ...dala, amprenta: 'abc' }] })), { ok: false, motiv: 'resursa' });
  assert.deepEqual(scrieCvs2(cerere({ resurse: [{ ...dala, amprenta: `${'A'.repeat(63)}/` }] })), { ok: false, motiv: 'resursa' });
  assert.deepEqual(scrieCvs2(cerere({ resurse: [{ ...imagine, latimePx: 0 } as ResursaCvs2] })), { ok: false, motiv: 'resursa' });
  assert.deepEqual(scrieCvs2(cerere({ resurse: [{ ...imagine, tip: '' } as ResursaCvs2] })), { ok: false, motiv: 'resursa' });
});

test('refuzurile cititorului: nu e o arhivă, lipsește manifestul, manifestul e stricat, formatul e mai nou, lipsește documentul', async () => {
  const motiv = async (o: Uint8Array) => {
    const r = await citesteCvs2(o, sha256);
    return r.ok ? 'ok' : r.motiv;
  };
  assert.equal(await motiv(enc.encode('{"schema":33}')), 'nu-e-arhiva');
  assert.equal(await motiv(new Uint8Array(0)), 'nu-e-arhiva');
  assert.equal(await motiv(arhiva([['document.json', DOCUMENT]])), 'fara-manifest');
  assert.equal(await motiv(arhiva([['cvs2.json', '{'], ['document.json', DOCUMENT]])), 'manifest');
  assert.equal(await motiv(arhiva([['cvs2.json', manifest({ format: 'altceva' })], ['document.json', DOCUMENT]])), 'manifest');
  assert.equal(await motiv(arhiva([['cvs2.json', manifest({ versiune: 0 })], ['document.json', DOCUMENT]])), 'manifest');
  assert.equal(await motiv(arhiva([['cvs2.json', manifest({ versiune: 1.5 })], ['document.json', DOCUMENT]])), 'manifest');
  assert.equal(await motiv(arhiva([['cvs2.json', manifest({ nume: 7 })], ['document.json', DOCUMENT]])), 'manifest');
  assert.equal(await motiv(arhiva([['cvs2.json', manifest({ resurse: 'x' })], ['document.json', DOCUMENT]])), 'manifest');
  assert.equal(await motiv(arhiva([['cvs2.json', manifest({ versiune: 2 })], ['document.json', DOCUMENT]])), 'mai-nou');
  assert.equal(await motiv(arhiva([['cvs2.json', manifest()]])), 'fara-document');
  assert.equal(await motiv(arhiva([['cvs2.json', manifest()], ['document.json', DOCUMENT]])), 'ok');
  // Un manifest mai nou e spus cu versiunea lui.
  const nou = await citesteCvs2(arhiva([['cvs2.json', manifest({ versiune: 3 })], ['document.json', DOCUMENT]]), sha256);
  assert.deepEqual(nou, { ok: false, motiv: 'mai-nou', detaliu: '3' });
});

test('o resursă cu alți octeți decât amprenta ei oprește deschiderea, cu calea ei; una care lipsește din arhivă, nu', async () => {
  const cale = caleResursa('dala', sha(DALA));
  const rand = { cale, fel: 'dala', amprenta: sha(DALA), marime: DALA.length };
  const stricata = await citesteCvs2(arhiva([['cvs2.json', manifest({ resurse: [rand] })], ['document.json', DOCUMENT], [cale, new Uint8Array([0x43, 0x56, 0x52, 0x31, 9, 8, 6])]]), sha256);
  assert.deepEqual(stricata, { ok: false, motiv: 'amprenta', detaliu: cale });
  // Altă mărime decât cea din manifest: tot „amprenta”.
  const scurta = await citesteCvs2(arhiva([['cvs2.json', manifest({ resurse: [{ ...rand, marime: 8 }] })], ['document.json', DOCUMENT], [cale, DALA]]), sha256);
  assert.deepEqual(scurta, { ok: false, motiv: 'amprenta', detaliu: cale });
  const lipsa = await citesteCvs2(arhiva([['cvs2.json', manifest({ resurse: [rand] })], ['document.json', DOCUMENT]]), sha256);
  assert.equal(lipsa.ok, true);
  if (lipsa.ok) assert.deepEqual([lipsa.resurse, lipsa.lipsa], [[], [cale]]);
});

test('manifestul nu poate trimite în afara dosarului resurselor: calea e cea a felului și a amprentei', async () => {
  const a = sha(DALA);
  for (const rau of [
    { cale: '../document.json', fel: 'dala', amprenta: a, marime: 7 },
    { cale: caleResursa('imagine', a), fel: 'dala', amprenta: a, marime: 7 },
    { cale: caleResursa('dala', a), fel: 'altceva', amprenta: a, marime: 7 },
    // Un fel necunoscut, cu calea pe care caleResursa i-o dă (cea a modelelor): refuzat după fel, nu după cale (otrava C13
    // din 15.C-b1.py, scăpată în 3.Bs).
    { cale: `resurse/modele/${a}.cvm`, fel: 'altceva', amprenta: a, marime: 7 },
    { cale: caleResursa('dala', 'abc'), fel: 'dala', amprenta: 'abc', marime: 7 },
    { cale: caleResursa('dala', a), fel: 'dala', amprenta: a, marime: -1 },
    { cale: caleResursa('imagine', a), fel: 'imagine', amprenta: a, marime: 7 },
    { cale: caleResursa('imagine', a), fel: 'imagine', amprenta: a, marime: 7, tip: 'image/png', latimePx: 0, inaltimePx: 4 },
  ]) {
    const r = await citesteCvs2(arhiva([['cvs2.json', manifest({ resurse: [rau] })], ['document.json', DOCUMENT]]), sha256);
    assert.deepEqual(r, { ok: false, motiv: 'manifest' }, JSON.stringify(rau));
  }
});

test('un fișier peste limite e refuzat ca prea mare, înaintea oricărei amprente', async () => {
  let amprente = 0;
  const numara = async (o: Uint8Array): Promise<string> => { amprente += 1; return sha(o); };
  const o = scris(cerere());
  assert.deepEqual(await citesteCvs2(o, numara, { fisiere: 2, octetiFisier: 1e6, octetiTotal: 1e6 }), { ok: false, motiv: 'prea-mare' });
  assert.deepEqual(await citesteCvs2(o, numara, { fisiere: 100, octetiFisier: 10, octetiTotal: 1e6 }), { ok: false, motiv: 'prea-mare' });
  assert.equal(amprente, 0);
  assert.equal((await citesteCvs2(o, numara)).ok, true);
  assert.equal(amprente, 3);
});

test('numele fișierului: numele proiectului, cu diacriticele lui; semnele oprite de sistemul de fișiere devin liniuțe', () => {
  assert.equal(numeFisier('Proiect 1'), 'Proiect 1.cvs2');
  assert.equal(numeFisier('Raft de cărți'), 'Raft de cărți.cvs2');
  assert.equal(numeFisier('a/b\\c:d*e?f"g<h>i|j'), 'a-b-c-d-e-f-g-h-i-j.cvs2');
  assert.equal(numeFisier('tab\there'), 'tab-here.cvs2');
  assert.equal(numeFisier('  Masă.  '), 'Masă.cvs2');
  assert.equal(numeFisier('...'), 'proiect.cvs2');
  assert.equal(numeFisier(''), 'proiect.cvs2');
});

test('felul unui fișier deschis, după primii octeți: arhiva proiectului, documentul comprimat (gzip) sau textul documentului', () => {
  assert.equal(felFisier(scris(cerere())), 'cvs2');
  assert.equal(felFisier(new Uint8Array([0x1f, 0x8b, 8, 0, 0])), 'gzip');
  assert.equal(felFisier(enc.encode(DOCUMENT)), 'text');
  assert.equal(felFisier(enc.encode('  \n{"schema":33}')), 'text');
  assert.equal(felFisier(new Uint8Array(0)), 'text');
  assert.equal(felFisier(new Uint8Array([0x50, 0x4b])), 'text');
});

test('numele proiectului adus dintr-un document simplu: numele fișierului, fără extensiile lui', () => {
  assert.equal(numeDinFisier('raft.json'), 'raft');
  assert.equal(numeDinFisier('proiect.json.gz'), 'proiect');
  assert.equal(numeDinFisier('Masă de lucru.JSON.GZ'), 'Masă de lucru');
  assert.equal(numeDinFisier('desen.gz'), 'desen');
  assert.equal(numeDinFisier('fara-extensie'), 'fara-extensie');
  assert.equal(numeDinFisier('v1.2.json'), 'v1.2');
  assert.equal(numeDinFisier('.json'), '');
});


test('rețeaua unui model 3D (felia 20.1↑c-6): stă sub `resurse/modele/<amprenta>.cvm`, cu octeții canonici, și vine înapoi', async () => {
  const RETEA = new Uint8Array([0x43, 0x56, 0x4d, 0x31, 0, 0, 0, 0]);
  const model: ResursaCvs2 = { fel: 'model', amprenta: sha(RETEA), octeti: RETEA };
  assert.equal(caleResursa('model', sha(RETEA)), `resurse/modele/${sha(RETEA)}.cvm`);
  const r = await citesteCvs2(scris(cerere({ resurse: [imagine, harta, dala, model] })), sha256);
  assert.ok(r.ok);
  if (!r.ok) return;
  const m = r.resurse.find((x) => x.fel === 'model');
  assert.deepEqual([m?.amprenta, [...(m?.octeti ?? [])]], [sha(RETEA), [...RETEA]]);
  assert.deepEqual(r.manifest.resurse.find((x) => x.fel === 'model'), { cale: caleResursa('model', sha(RETEA)), fel: 'model', amprenta: sha(RETEA), marime: 8 });
  // „Fără imagini, reliefuri și modele 3D” lasă afară și rețelele.
  const fara = await citesteCvs2(scris(cerere({ resurse: [model], faraResurse: true })), sha256);
  assert.ok(fara.ok && fara.resurse.length === 0 && fara.manifest.resurse.length === 0);
});

test('limitele sunt ale cititorului și ale scriitorului: cel mai mare model 3D pe care aplicația îl importă încape în fișier', () => {
  assert.ok(LIMITE_CVS2.octetiFisier >= 8 + 36 * TRIUNGHIURI_MAXIME, `o intrare de ${8 + 36 * TRIUNGHIURI_MAXIME} octeți nu încape în ${LIMITE_CVS2.octetiFisier}`);
});

test('scrierea refuză („prea-mare”) exact ce cititorul n-ar primi: o intrare, toate la un loc, numărul intrărilor', async () => {
  const c = cerere();
  const o = scris(c);
  const i = await intrari(o);
  const marimi = i.map((x) => x.octeti.length);
  const exact = { fisiere: i.length, octetiFisier: Math.max(...marimi), octetiTotal: marimi.reduce((a, b) => a + b, 0) };
  assert.ok(scrieCvs2(c, exact).ok);
  assert.ok((await citesteCvs2(o, sha256, exact)).ok);
  for (const [nume, limite] of [
    ['intrările', { ...exact, fisiere: exact.fisiere - 1 }],
    ['o intrare', { ...exact, octetiFisier: exact.octetiFisier - 1 }],
    ['totalul', { ...exact, octetiTotal: exact.octetiTotal - 1 }],
  ] as const) {
    assert.deepEqual(scrieCvs2(c, limite), { ok: false, motiv: 'prea-mare' }, nume);
    assert.deepEqual(await citesteCvs2(o, sha256, limite), { ok: false, motiv: 'prea-mare' }, `cititorul: ${nume}`);
  }
});
