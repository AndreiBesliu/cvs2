import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { citesteZip } from '../../src/extensii/zip.ts';
import { citesteCvs2, scrieCvs2, type ResursaCvs2 } from '../../src/app/fisierCvs2.ts';
import {
  Asamblare, base64, dinBase64, planDescarca, planTrimite, aduLipsurile, stareInCont, zileRamaseCont, type LegaturaCont,
} from '../../src/app/proiectContCalcul.ts';
import { esteProiectListat } from '../../src/app/proiecteLista.ts';
import {
  CERERE_OCTETI, marimeParte, PARTE_OCTETI, PARTI_CERUTE, ZILE_COS_CONT, type FisierProiect, type ParteTrimisa, type ProiectInCont,
} from '../../shared/proiecteCont.ts';

/**
 * Proiectele în cont, partea pură a ferestrei (ADR 0371 §1–§3, felia 15.C↑e-3): scheletul versiunii (arhiva `.cvs2` care
 * numește resursele, fără octeții lor), base64-ul părților, loturile urcării (cel mult `CERERE_OCTETI` pe cerere) și ale
 * coborârii (cel mult `PARTI_CERUTE`), asamblarea fișierelor din părți, starea proiectului de aici față de cel din cont și
 * legătura cu el, ținută în lista proiectelor.
 */

const enc = new TextEncoder();
const sha = (o: Uint8Array | string): string => createHash('sha256').update(o).digest('hex');
const sha256 = async (o: Uint8Array): Promise<string> => sha(o);

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5]);
const DALA = new Uint8Array([0x43, 0x56, 0x52, 0x31, 9, 8, 7]);
const HARTA = enc.encode(`{"dale":["${sha(DALA)}",null],"latime":2}`);
const resurse: ResursaCvs2[] = [
  { fel: 'imagine', amprenta: sha(PNG), octeti: PNG, tip: 'image/png', latimePx: 640, inaltimePx: 480 },
  { fel: 'harta', amprenta: sha(HARTA), octeti: HARTA },
  { fel: 'dala', amprenta: sha(DALA), octeti: DALA },
];
const baza = {
  nume: 'Raft', data: '2026-12-12T22:00:00.000Z', aplicatie: 'abc1234', schema: 42,
  document: '{"foi":[],"piese":[],"schema":42}', resurse, miniatura: '<svg xmlns="http://www.w3.org/2000/svg"/>', faraResurse: false,
};

test('scheletul: manifestul numește resursele, arhiva ține doar manifestul, documentul și miniatura; citit, resursele lipsesc toate', async () => {
  const s = scrieCvs2({ ...baza, resurseAfara: true });
  assert.ok(s.ok);
  const zip = await citesteZip(s.octeti, { fisiere: 10, octetiFisier: 1 << 20, octetiTotal: 1 << 22 });
  assert.ok(zip.ok);
  assert.deepEqual(zip.intrari.map((x) => x.nume), ['cvs2.json', 'document.json', 'miniatura.svg']);
  const c = await citesteCvs2(s.octeti, sha256);
  assert.ok(c.ok);
  assert.equal(c.manifest.faraResurse, false);
  // Rândurile, câte unul pe resursă, în ordinea căilor, cu mărimea octeților care nu sunt în arhivă.
  const cai = c.manifest.resurse.map((r) => r.cale);
  assert.deepEqual(cai, [...cai].sort());
  assert.deepEqual(new Map(c.manifest.resurse.map((r) => [r.amprenta, [r.fel, r.marime]])), new Map(resurse.map((r) => [r.amprenta, [r.fel, r.octeti.length]])));
  assert.equal(c.manifest.resurse.find((r) => r.fel === 'imagine')?.latimePx, 640);
  assert.deepEqual(c.resurse, []);
  assert.deepEqual([...c.lipsa].sort(), c.manifest.resurse.map((r) => r.cale).sort());
  // Fără resurse afară, aceeași cerere dă arhiva întreagă: scheletul e chiar ea, fără octeții resurselor.
  const cu = scrieCvs2(baza);
  assert.ok(cu.ok);
  assert.ok(s.octeti.length < cu.octeti.length);
  // Același schelet din aceleași intrări: aceiași octeți (amprenta lui e cheia din cont).
  const din = scrieCvs2({ ...baza, resurseAfara: true });
  assert.ok(din.ok);
  assert.equal(sha(din.octeti), sha(s.octeti));
});

test('base64: aceleași caractere ca Node, pe lungimi 0…20 și pe 3 MB; înapoi aceiași octeți; lungimea 4·⌈n/3⌉', () => {
  for (let n = 0; n <= 20; n += 1) {
    const o = randomBytes(n);
    const s = base64(o);
    assert.equal(s, o.toString('base64'));
    assert.equal(s.length, 4 * Math.ceil(n / 3));
    assert.deepEqual(Buffer.from(dinBase64(s)), o);
  }
  const mare = randomBytes(3 * 1024 * 1024 + 1);
  assert.equal(base64(mare), mare.toString('base64'));
  assert.deepEqual(Buffer.from(dinBase64(mare.toString('base64'))), mare);
});

test('planTrimite: fiecare parte o dată, în ordine; un lot nu trece de buget și nu e gol; un fișier mare se împarte în părți de 4 MiB', () => {
  const a = 'a'.repeat(64), b = 'b'.repeat(64), c = 'c'.repeat(64), d = 'd'.repeat(64);
  const lipsa: FisierProiect[] = [
    { sha256: a, marime: 2 * PARTE_OCTETI + 5 }, { sha256: b, marime: 10 }, { sha256: c, marime: PARTE_OCTETI }, { sha256: d, marime: 3_000_000 },
  ];
  const loturi = planTrimite(lipsa);
  assert.deepEqual(loturi.map((l) => l.map((p) => `${p.sha256[0]}${p.n}`)), [['a0'], ['a1', 'a2', 'b0'], ['c0'], ['d0']]);
  for (const l of loturi) {
    assert.ok(l.length > 0);
    assert.ok(l.reduce((s, p) => s + marimeParte(p.marime, p.n), 0) <= CERERE_OCTETI);
  }
  // Un buget mai mic decât o parte întreagă tot trimite câte o parte pe cerere (serverul primește o parte de 4 MiB).
  assert.deepEqual(planTrimite([{ sha256: a, marime: PARTE_OCTETI }], 1).map((l) => l.length), [1]);
  assert.deepEqual(planTrimite([]), []);
});

test('planDescarca: toate părțile, în ordine, în loturi de cel mult PARTI_CERUTE', () => {
  const mare: FisierProiect = { sha256: 'e'.repeat(64), marime: 1500 * PARTE_OCTETI };
  const mic: FisierProiect = { sha256: 'f'.repeat(64), marime: 3 };
  const loturi = planDescarca([mare, mic]);
  assert.deepEqual(loturi.map((l) => l.length), [PARTI_CERUTE, 501]);
  assert.deepEqual(loturi[1]?.at(-1), { sha256: mic.sha256, n: 0 });
  assert.deepEqual(loturi.flat().filter((p) => p.sha256 === mare.sha256).map((p) => p.n), Array.from({ length: 1500 }, (_, i) => i));
});

test('Asamblare: părțile, în orice ordine, refac fișierele; ce lipsește se cere din nou; o parte străină sau de altă mărime e refuzată', () => {
  const unu = randomBytes(PARTE_OCTETI + 7), doi = randomBytes(5);
  const f1: FisierProiect = { sha256: sha(unu), marime: unu.length }, f2: FisierProiect = { sha256: sha(doi), marime: doi.length };
  const parte = (o: Uint8Array, f: FisierProiect, n: number): ParteTrimisa => ({
    sha256: f.sha256, marime: f.marime, n, date: base64(o.subarray(n * PARTE_OCTETI, n * PARTE_OCTETI + marimeParte(f.marime, n))),
  });
  const a = new Asamblare([f1, f2]);
  assert.deepEqual(a.ramase(), [{ sha256: f1.sha256, n: 0 }, { sha256: f1.sha256, n: 1 }, { sha256: f2.sha256, n: 0 }]);
  assert.equal(a.primeste(parte(unu, f1, 1)), true);
  assert.equal(a.fisier(f1.sha256), null);
  assert.deepEqual(a.ramase(), [{ sha256: f1.sha256, n: 0 }, { sha256: f2.sha256, n: 0 }]);
  assert.equal(a.primeste(parte(doi, f2, 0)), true);
  assert.equal(a.primeste(parte(unu, f1, 0)), true);
  assert.deepEqual(a.ramase(), []);
  assert.deepEqual(Buffer.from(a.fisier(f1.sha256) ?? []), unu);
  assert.deepEqual(Buffer.from(a.fisier(f2.sha256) ?? []), doi);
  // Străină: alt fișier, o parte în afara lui, altă mărime a fișierului, octeți de altă lungime.
  const b = new Asamblare([f2]);
  assert.equal(b.primeste(parte(unu, f1, 0)), false);
  assert.equal(b.primeste({ ...parte(doi, f2, 0), n: 1 }), false);
  assert.equal(b.primeste({ ...parte(doi, f2, 0), marime: 6 }), false);
  assert.equal(b.primeste({ ...parte(doi, f2, 0), date: base64(new Uint8Array(4)) }), false);
  assert.deepEqual(b.ramase(), [{ sha256: f2.sha256, n: 0 }]);
});

const inCont = (versiune: number, stersLa: number | null = null): ProiectInCont => ({ id: 'P1', nume: 'Raft', versiune, versiuni: [], stersLa });

test('stareInCont: nelegat, alt cont, lipsă, în coș, la zi, aici mai nou, în cont mai nou, amândouă', () => {
  const leg: LegaturaCont = { uid: 'u1', id: 'P1', versiune: 3, rev: 10 };
  assert.equal(stareInCont(undefined, 'u1', 10, inCont(3)), 'nelegat');
  assert.equal(stareInCont(leg, 'u2', 10, inCont(3)), 'alt-cont');
  assert.equal(stareInCont(leg, 'u1', 10, undefined), 'lipsa');
  assert.equal(stareInCont(leg, 'u1', 10, inCont(3, 1)), 'in-cos');
  assert.equal(stareInCont(leg, 'u1', 10, inCont(3)), 'la-zi');
  assert.equal(stareInCont(leg, 'u1', null, inCont(3)), 'la-zi');
  assert.equal(stareInCont(leg, 'u1', 12, inCont(3)), 'aici-mai-nou');
  assert.equal(stareInCont(leg, 'u1', 10, inCont(4)), 'cont-mai-nou');
  assert.equal(stareInCont(leg, 'u1', 12, inCont(4)), 'ambele');
});

test('legătura cu contul în listă: forma bună trece; una stricată face înregistrarea străină (lista o reface din chei)', () => {
  const p = { id: 'p0123456789ab', nume: 'Raft', creat: 1, schimbat: 2 };
  assert.equal(esteProiectListat({ ...p, cont: { uid: 'u1', id: 'P1', versiune: 3, rev: 10 } }), true);
  assert.equal(esteProiectListat(p), true);
  for (const cont of [
    null, 'P1', { uid: '', id: 'P1', versiune: 3, rev: 10 }, { uid: 'u1', id: '__x__', versiune: 3, rev: 10 },
    { uid: 'u1', id: 'P1', versiune: 0, rev: 10 }, { uid: 'u1', id: 'P1', versiune: 1.5, rev: 10 }, { uid: 'u1', id: 'P1', versiune: 3, rev: -1 },
    { uid: 'u'.repeat(129), id: 'P1', versiune: 3, rev: 10 }, { id: 'P1', versiune: 3, rev: 10 },
  ]) assert.equal(esteProiectListat({ ...p, cont }), false, JSON.stringify(cont));
});

test('zileRamaseCont: zilele întregi cât un proiect din coșul contului se mai poate readuce, rotunjite în sus, cel puțin 0', () => {
  const ZI = 24 * 60 * 60 * 1000, sters = Date.UTC(2026, 11, 13, 1, 0, 0);
  assert.equal(zileRamaseCont(sters, sters), ZILE_COS_CONT);
  assert.equal(zileRamaseCont(sters, sters + 1), ZILE_COS_CONT);
  assert.equal(zileRamaseCont(sters, sters + ZI), ZILE_COS_CONT - 1);
  assert.equal(zileRamaseCont(sters, sters + 29.5 * ZI), 1);
  assert.equal(zileRamaseCont(sters, sters + ZILE_COS_CONT * ZI), 0);
  assert.equal(zileRamaseCont(sters, sters + 40 * ZI), 0);
});

test('din cont se aduc doar resursele chiar lipsă; o hartă lipsă își aduce doar dalele ei (felia 3.Bv-3, 3.Bv-4)', async () => {
  const rand = (fel: 'imagine' | 'harta' | 'dala' | 'model', a: string) => ({ fel, amprenta: a, marime: 1, cale: a });
  const randuri = [rand('imagine', 'i1'), rand('imagine', 'i2'), rand('harta', 'h1'), rand('harta', 'h2'), rand('dala', 'd1'), rand('dala', 'd2'), rand('dala', 'd3'), rand('model', 'm1')];
  const aduceri: string[][] = [];
  const adu = async (r: readonly { readonly fel: string; readonly amprenta: string }[]) => {
    aduceri.push(r.map((x) => x.amprenta));
    return r.map((x) => ({ fel: x.fel as 'harta', amprenta: x.amprenta, octeti: new TextEncoder().encode(x.amprenta === 'h1' ? 'd2,d3' : '') }));
  };
  const dale = (text: string): string[] => (text ? text.split(',') : []);
  const lipsa = async (lipsesc: string): Promise<string[]> => {
    aduceri.length = 0;
    return (await aduLipsurile(randuri, lipsesc, adu, dale)).map((r) => r.amprenta);
  };
  assert.deepEqual(await lipsa('i2'), ['i2']);
  assert.deepEqual(await lipsa('d2,m1'), ['d2', 'm1']);
  // Harta lipsă: întâi ea, apoi doar dala pe care textul ei o numește (nu și d1, a hărții h2 din browser).
  assert.deepEqual(await lipsa('h1'), ['h1', 'd2', 'd3']);
  assert.deepEqual(aduceri, [['h1'], ['d2', 'd3']]);
  assert.deepEqual(await lipsa(''), []);
});
