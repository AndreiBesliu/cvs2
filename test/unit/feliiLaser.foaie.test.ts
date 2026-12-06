/**
 * Feliile pe Z ale foii (ADR 0390 §5, felia 17.D↑d-2): reliefurile și modelele 3D cu finisare sau degroșare, pe grila CAM-ului
 * (aceeași cu a finisării, `reliefElement.ts`), cu podeaua operației. Proba, pe documentul plăcii 18 (o calotă R15 înaltă de 8 și
 * o rampă, pe celule de 0,25, vârful calotei la fața plăcii): cu pasul 1, felia k are o gaură în jurul vârfului, la raza
 * ρ_k = √(R² − (h_k + R − H)²), unde h_k = max − (k − ½) e înălțimea pragului pe calotă (pe hârtie).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feliiLaserFoaie } from '../../src/cam/feliiLaser.ts';
import { reliefuriLaser } from '../../src/io/laser.ts';
import type { Document } from '../../src/model/document.ts';
import { CALOTA, documentPlaca18, RELIEF } from '../placi/placa-18/genereaza.ts';

test('placa 18, pasul 1: opt felii; felia k are gaura calotei la raza de pe hârtie (± o celulă)', async () => {
  const { doc, resurse } = await documentPlaca18();
  const r = feliiLaserFoaie(doc, resurse, 1);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  assert.equal(r.elemente.length, 1, 'un singur relief, o dată (finisarea și degroșarea lui)');
  const e = r.elemente[0]!;
  assert.equal(e.element, doc.foi[0]!.instante[0]!.id + '/r');
  // Vârful grilei: centrul de celulă cel mai apropiat de vârful calotei, la 0,125·√2 de el.
  const R = CALOTA.raza, H = CALOTA.inaltime, rho0 = 0.125 * Math.SQRT2;
  const max = Math.sqrt(R * R - rho0 * rho0) - (R - H);
  assert.equal(e.felii.length, Math.floor(max + 0.5));
  const cx = RELIEF.x + CALOTA.cx, cy = RELIEF.y + CALOTA.cy;
  for (const f of e.felii) {
    const hk = max - (f.k - 0.5);
    const rho = Math.sqrt(R * R - (hk + R - H) ** 2);
    const gaura = f.contururi.find((c) => c.varfuri.every((v) => Math.hypot(v.p.x - cx, v.p.y - cy) < R));
    assert.ok(gaura, `felia ${f.k}: fără gaura calotei`);
    for (const v of gaura.varfuri) {
      const d = Math.hypot(v.p.x - cx, v.p.y - cy);
      assert.ok(Math.abs(d - rho) <= RELIEF.celula, `felia ${f.k}: vârful la ${d.toFixed(3)}, raza pe hârtie ${rho.toFixed(3)}`);
    }
  }
});

test('un relief fără operație nu se feliază; cu dalele lipsă, refuzul spune elementul', async () => {
  const { doc, resurse } = await documentPlaca18();
  const fara: Document = { ...doc, piese: doc.piese.map((p) => ({ ...p, operatii: [] })) };
  assert.deepEqual(feliiLaserFoaie(fara, resurse, 1), { ok: true, elemente: [] });
  const lipsa = feliiLaserFoaie(doc, {}, 1);
  assert.equal(lipsa.ok, false);
  if (!lipsa.ok) assert.match(lipsa.motiv, /dalele reliefului nu sunt în acest browser/);
});

test('podeaua operației taie adâncimea: cu finisarea la 3 mm, cel mult trei felii', async () => {
  const { doc, resurse } = await documentPlaca18();
  const mic: Document = { ...doc, piese: doc.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ({ ...o, adancime: 3 })) })) };
  const r = feliiLaserFoaie(mic, resurse, 1);
  assert.ok(r.ok);
  assert.deepEqual(r.elemente[0]!.felii.map((f) => f.k), [1, 2, 3]);
  // Cu amândouă, podeaua e a finisării (ADR 0390 §5.2), nu a degroșării: finisarea la 3, degroșarea la 8, tot trei felii.
  const fin3: Document = { ...doc, piese: doc.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ({ ...o, adancime: o.tip === 'finisare' ? 3 : 8 })) })) };
  const r3 = feliiLaserFoaie(fin3, resurse, 1);
  assert.ok(r3.ok);
  assert.deepEqual(r3.elemente[0]!.felii.map((f) => f.k), [1, 2, 3]);
  // Doar cu degroșarea, podeaua ei.
  const deg3: Document = { ...doc, piese: doc.piese.map((p) => ({ ...p, operatii: p.operatii.filter((o) => o.tip === 'degrosare').map((o) => ({ ...o, adancime: 3 })) })) };
  const rd = feliiLaserFoaie(deg3, resurse, 1);
  assert.ok(rd.ok);
  assert.deepEqual(rd.elemente[0]!.felii.map((f) => f.k), [1, 2, 3]);
});

test('fereastra arată feliile doar pentru reliefurile și modelele cu finisare sau degroșare (reliefuriLaser)', async () => {
  const { doc } = await documentPlaca18();
  assert.equal(reliefuriLaser(doc, 0), 1, 'relieful plăcii, o dată, deși are și finisarea, și degroșarea');
  const fara: Document = { ...doc, piese: doc.piese.map((p) => ({ ...p, operatii: [] })) };
  assert.equal(reliefuriLaser(fara, 0), 0);
  const doarDeg: Document = { ...doc, piese: doc.piese.map((p) => ({ ...p, operatii: p.operatii.filter((o) => o.tip === 'degrosare') })) };
  assert.equal(reliefuriLaser(doarDeg, 0), 1, 'și doar cu degroșarea');
});

test('planul zero al operației mută adâncimea: cu el cu 1000 mm deasupra modelului, toată grila e la podea, în fiecare felie', async () => {
  const { doc, resurse } = await documentPlaca18();
  const sus: Document = {
    ...doc,
    piese: doc.piese.map((p) => ({
      ...p,
      operatii: p.operatii.map((o) => (o.tip === 'finisare' && o.finisare ? { ...o, finisare: { ...o.finisare, planZero: 1000 } }
        : o.tip === 'degrosare' && o.degrosare ? { ...o, degrosare: { ...o.degrosare, planZero: 1000 } } : o)),
    })),
  };
  const fin = doc.piese[0]!.operatii.find((o) => o.tip === 'finisare')!;
  const r = feliiLaserFoaie(sus, resurse, 1);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  const felii = r.elemente[0]!.felii;
  // Fiecare centru e la podea (adâncimea finisării), deci K = round(podea) felii, fiecare un singur contur, fără gaura calotei.
  assert.equal(felii.length, Math.floor(fin.adancime + 0.5));
  for (const f of felii) assert.equal(f.contururi.length, 1, `felia ${f.k}`);
});
