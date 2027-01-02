/**
 * Felia 28.9↑h-6 (mărunțișurile recenziei lui 28.9↑h): refuzurile „Toate foile” în limba ferestrei; timpul de lângă traseu
 * urmează `$$`-ul din „Mașina mea” (întâi „se calculează”, apoi timpul nou) și tace după oprire; traseul peste buget se spune
 * rărit și când nimic nu se mai poate rări.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { adaugaMesaje, schimbaLimba } from '../../src/i18n/t.ts';
import { enExport } from '../../src/i18n/export.en.ts';
import { roExport } from '../../src/i18n/export.ro.ts';
import { documentNou, type Document } from '../../src/model/document.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { MANDRINA_IMPLICITA, masinaColiziune } from '../../src/model/mandrina.ts';
import { programFoii } from '../../src/jobs/calculCam.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { pregatesteTraseu } from '../../src/app/traseuDesen.ts';
import { schimbaMasinaMea } from '../../src/app/masinaMea.ts';
import { calculeazaExport, urmaresteTimpTraseu } from '../../src/ui/actiuniExportCalcul.ts';
import { numarUrechiScris } from '../../src/ui/exportRand.ts';
import { docDin, ID } from './ajutor-document.ts';

adaugaMesaje({ ro: roExport, en: enExport });

function douaFoi(x: number): Document {
  const d = docDin({ latime: 300, inaltime: 200, grosime: 18 },
    { id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 20, f: 20 } },
    { id: 'c', forma: { tip: 'cerc', raza: 20 }, matrice: { ...ID, e: x, f: 100 } });
  const [r, c] = d.foi[0]!.instante;
  const nou = documentNou(d.foi[0]!.stoc).foi[0]!;
  return { ...d, foi: [{ ...nou, id: 'f1', instante: [r!] }, { ...nou, id: 'f2', nume: 'Raft 1.2', instante: [c!] }] };
}
const P = { origine: 'stanga-jos', z0: 'sus', toateFoile: true } as const;

test('refuzurile „Toate foile” în engleză: ieșirea din foaie, mandrina, nimic de tăiat; numele foii rămâne', async () => {
  schimbaLimba('en');
  try {
    const iese = douaFoi(5);
    const a = await calculeazaExport(doarFoaia(iese, 'f1'), P, undefined, iese);
    assert.equal(!a.ok && a.motiv, 'Raft 1.2: the cutter goes off the sheet; export the sheet on its own, with its confirmation');
    const d = douaFoi(150);
    const scurta: Document = { ...d, piese: d.piese.map((p) => (p.id === 'c' ? { ...p, operatii: p.operatii.map((o) => ({ ...o, scula: { ...o.scula, lungimeLibera: 5 } })) } : p)) };
    const b = await calculeazaExport(doarFoaia(scurta, 'f1'), { ...P, masina: masinaColiziune(MANDRINA_IMPLICITA) }, undefined, scurta);
    assert.equal(!b.ok && b.motiv, 'Raft 1.2: the shank, the collet or the spindle would touch the wood; export the sheet on its own, to see where');
    const goale: Document = { ...d, foi: d.foi.map((f) => ({ ...f, instante: [] })) };
    const c = await calculeazaExport(doarFoaia(goale, 'f1'), P, undefined, goale);
    assert.equal(!c.ok && c.motiv, 'no sheet has anything to cut');
  } finally {
    schimbaLimba('ro');
  }
});

test('timpul de lângă traseu: `$$` nou → „se calculează”, apoi timpul lui; după oprire, nimic', async () => {
  const doc = douaFoi(150);
  const r = programFoii(doarFoaia(doc, 'f1'), undefined, 0, false, {});
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  const pus: Array<{ readonly secunde: number } | null> = [];
  let asteapta: () => void = () => {};
  const vine = (): Promise<void> => new Promise((ok) => { asteapta = ok; });
  const erori: unknown[] = [];
  let prima = vine();
  const stop = urmaresteTimpTraseu(r.program, { latime: 300, inaltime: 200, grosime: 18 }, (v) => {
    pus.push(v === null ? null : { secunde: v.r.ok ? v.r.total.secunde : Number.NaN });
    if (v !== null) asteapta();
  }, (e) => { erori.push(e); });
  await prima;
  prima = vine();
  schimbaMasinaMea({ setari: '$110=5000\n$111=5000\n$112=1000\n$120=500\n$121=500\n$122=200' });
  assert.equal(pus.at(-1), null, 'timpul vechi pleacă până vine cel nou');
  await prima;
  assert.equal(pus.length, 3);
  assert.ok((pus[2]?.secunde ?? 0) < (pus[0]?.secunde ?? 0), 'mașina rapidă dă alt timp');
  stop();
  schimbaMasinaMea({ setari: '$110=4000\n$111=4000\n$112=900\n$120=400\n$121=400\n$122=100' });
  await new Promise((ok) => setTimeout(ok, 500));
  assert.equal(pus.length, 3, 'oprit: nici „se calculează”, nici alt timp');
  assert.deepEqual(erori, []);
});

test('traseul peste buget, cu linii care nu se mai pot rări: tot „rărit”', () => {
  const miscari: Miscare[] = [
    { tip: 'rapida', la: { X: 0, Y: 0, Z: 5 } },
    { tip: 'taiere', la: { Z: -1 }, avans: 100 },
    ...Array.from({ length: 20 }, (_, i): Miscare => ({ tip: 'taiere', la: { X: i + 1, Y: (i % 2) * 5 }, avans: 500 })),
  ];
  assert.equal(pregatesteTraseu(miscari, 0, 3).rarit, true);
  assert.equal(pregatesteTraseu(miscari, 0, 100_000).rarit, false);
});

test('numărul urechilor cu locuri alese: cel scris, cât se citește; altfel al documentului, ori 4', () => {
  assert.equal(numarUrechiScris('3', 2), 3);
  for (const rau of ['', '0', '2,5', '1000', 'x']) assert.equal(numarUrechiScris(rau, 2), 2, rau);
  assert.equal(numarUrechiScris('', undefined), 4);
});
