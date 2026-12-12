/**
 * Găurirea cu burghiul (ADR 0309 §1, felia 17.C↑a): forma frezei rămâne cea din document, `{ tip: 'v', unghi }` (vârful
 * burghiului e un con), primită la găurire de la `UNGHI_BURGHIU_MINIM` (100°) în sus, doar în centru (cercul cât burghiul, ±
 * 0,02), cu ciocănirea de azi, mișcare cu mișcare; adâncimea e a vârfului. Pe hârtie și pe oracolul independent al simulării:
 * conul la fund, z(q) = −adâncime + q / tan(θ / 2), cilindrul cât cercul, nimic în afară. Burghiul din „Frezele mele” are CAM,
 * doar pe găurire.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOLERANTA_GAURA, traseuGaurire, type ParametriGaurire } from '../../src/cam/gaurire.ts';
import { programDinDocument } from '../../src/cam/job.ts';
import { frezePotrivite } from '../../src/model/alegereFreza.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { motivFormaPeOperatie, UNGHI_BURGHIU_MINIM } from '../../src/model/formaFrezei.ts';
import { areCam, sculaDinFreza, type FrezaSalvata } from '../../src/model/freza.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { UNGHI_BURGHIU_RAND } from '../../src/ui/exportRand.ts';
import { hartieRand } from '../../src/app/hartieExport.ts';
import { judeca } from '../oracles/simulare.ts';
import { textProgram } from '../../src/post/octeti.ts';

const P: ParametriGaurire = {
  centru: { x: 50, y: 40 }, diametru: 5, diametruScula: 5, adancime: 10, pas: 3, retragereCompleta: 1, trigonometric: true,
  avans: 1000, avansPlonjare: 300, zSigur: 5,
};

test('forma: la găurire, freza în V merge ca burghiu de la 100° în sus; mai ascuțită, refuzată ca până acum', () => {
  assert.equal(UNGHI_BURGHIU_MINIM, 100);
  // Fereastra exportului ține aceeași margine (interfața nu importă modelul).
  assert.equal(UNGHI_BURGHIU_RAND, UNGHI_BURGHIU_MINIM);
  for (const unghi of [100, 118, 135, 140]) assert.equal(motivFormaPeOperatie('gaurire', 'interior', { tip: 'v', unghi }), null, `${unghi}°`);
  for (const unghi of [30, 60, 90, 99.9]) assert.equal(motivFormaPeOperatie('gaurire', 'interior', { tip: 'v', unghi }), 'v-pe-linie', `${unghi}°`);
  // Pe o parte și în buzunar, burghiul rămâne refuzat (ADR 0092 §3): nu taie lateral.
  assert.equal(motivFormaPeOperatie('profil', 'exterior', { tip: 'v', unghi: 118 }), 'v-pe-linie');
  assert.equal(motivFormaPeOperatie('buzunar', 'interior', { tip: 'v', unghi: 118 }), 'v-pe-linie');
});

test('traseul: burghiul pe un cerc cât el dă ciocănirea frezei plate, mișcare cu mișcare; pe un cerc mai mare, refuzat cu motiv', () => {
  const plata = traseuGaurire(P), burghiu = traseuGaurire({ ...P, burghiu: true });
  assert.ok(plata.ok && burghiu.ok && burghiu.fel === 'ciocanire');
  if (!plata.ok || !burghiu.ok) return;
  assert.deepEqual(burghiu.miscari, plata.miscari);
  // Cercul cât burghiul, cu toleranța: Ø5,02 trece.
  assert.ok(traseuGaurire({ ...P, diametru: 5 + TOLERANTA_GAURA, burghiu: true }).ok);
  // Peste: freza plată ar merge în elice, burghiul nu taie lateral.
  const mare = traseuGaurire({ ...P, diametru: 5.03, burghiu: true });
  assert.equal(mare.ok, false);
  if (!mare.ok) assert.equal(mare.motiv, 'cercul de Ø5.03 e mai mare decât burghiul (Ø5): un burghiu găurește doar cercul cât el, în centru');
  assert.ok(traseuGaurire({ ...P, diametru: 5.03 }).ok);
});

// ── Lucrarea întreagă ────────────────────────────────────────────────────────────────────────────────────────────────

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BURGHIU = (unghi = 118, diametru = 5) => ({ numar: 4, nume: 'burghiu', diametru, forma: { tip: 'v', unghi } });
function doc(raza: number, scula: unknown, adancime = 10): unknown {
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'grup', id: 'r', matrice: { ...I }, copii: [{ tip: 'element', id: 'a', matrice: { ...I, e: 30, f: 30 }, forma: { tip: 'cerc', raza } }] },
      operatii: [{
        id: 'g', tip: 'gaurire', noduri: ['a'], scula, latura: 'interior', sens: 'urcare', adancime, pas: 3,
        urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}
const deschis = (d: unknown) => {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};

test('lucrarea: găurirea cu burghiul de 118° pe un cerc cât el (eticheta spune burghiul); V90 și cercul mai mare, refuzate cu motiv', () => {
  const r = programDinDocument(deschis(doc(2.5, BURGHIU())));
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  assert.deepEqual(r.program.miscari.flatMap((m) => (m.tip === 'eticheta' ? [m.text] : [])), ['i/a: cerc, găurire cu burghiul, 10 mm']);
  // Adâncimea e a vârfului: cel mai jos Z al programului e −10, ca la freza plată.
  const z = r.program.miscari.flatMap((m) => (m.tip === 'taiere' && m.la.Z !== undefined ? [m.la.Z] : []));
  assert.equal(Math.min(...z), -10);
  const v90 = programDinDocument(deschis(doc(2.5, BURGHIU(90))));
  assert.equal(v90.ok ? '' : v90.motiv, 'i/a: la o găurire, freza în V (T4) merge doar ca burghiu, cu vârful de cel puțin 100° (are 90°)');
  const mare = programDinDocument(deschis(doc(3, BURGHIU())));
  assert.equal(mare.ok ? '' : mare.motiv, 'i/a: cercul de Ø6 e mai mare decât burghiul (Ø5): un burghiu găurește doar cercul cât el, în centru');
});

test('oracolul simulării: gaura cu burghiul Ø5 de 118°, 10 mm la vârf: conul la fund pe hârtie, cilindrul cât cercul, nimic în afară', async () => {
  const r = await calculeazaExport(deschis(doc(2.5, BURGHIU())), { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  const celula = 0.05, latura = 9, R = 2.5, tg = Math.tan((118 / 2) * Math.PI / 180);
  const g = { x0: 30 - latura / 2, y0: 30 - latura / 2, latime: latura, inaltime: latura, celula };
  const o = judeca(textProgram(r.program), g, { tip: 'v', diametru: 5, unghi: 118 });
  let gresite = 0, prima = '', adanc = 0;
  for (let j = 0; j < o.ny; j++) {
    for (let i = 0; i < o.nx; i++) {
      const x = g.x0 + (i + 0.5) * celula, y = g.y0 + (j + 0.5) * celula, q = Math.hypot(x - 30, y - 30);
      // Pe hârtie: vârful la −10 în centru, conul z(q) = −10 + q / tan(59°) până la R; în afară, fața neatinsă.
      const asteptat = q <= R - TOLERANTA_GAURA ? -10 + q / tg : q >= R + TOLERANTA_GAURA ? 0 : null;
      if (asteptat === null) continue;
      const zc = o.z[j * o.nx + i] ?? Number.NaN;
      adanc = Math.min(adanc, zc);
      if (Math.abs(zc - asteptat) > 1e-3) {
        gresite++;
        if (!prima) prima = `(${x.toFixed(3)}, ${y.toFixed(3)}), la ${q.toFixed(3)} de centru: ${zc} în loc de ${asteptat}`;
      }
    }
  }
  assert.equal(gresite, 0, prima);
  // Cel mai adânc punct e lângă vârf (celula cea mai apropiată de centru e la 0,035 de el).
  assert.ok(adanc < -9.97 && adanc >= -10, `${adanc}`);
});

// ── Biblioteca ───────────────────────────────────────────────────────────────────────────────────────────────────────

const LUCRU = { turatie: 18000, avans: 1000, plonjare: 300, pasLateral: 40 };
const PLATA6: FrezaSalvata = { id: 'p6', rev: 1, schimbatLa: 1, nume: 'Plată Ø6', fel: 'plata', diametru: 6, numar: 2, pas: 3, ...LUCRU };
const B5: FrezaSalvata = { id: 'b5', rev: 1, schimbatLa: 1, nume: 'Burghiu Ø5', fel: 'burghiu', diametru: 5, unghi: 118, numar: 4, pas: 3, ...LUCRU };
const B90: FrezaSalvata = { ...B5, id: 'b90', nume: 'Burghiu de centruire', unghi: 90 };

test('biblioteca: burghiul are CAM; în proiect, forma V a vârfului; oferit doar pe găurire, de la 100°', () => {
  assert.equal(areCam('burghiu'), true);
  assert.deepEqual(sculaDinFreza(B5), { numar: 4, nume: 'Burghiu Ø5', diametru: 5, forma: { tip: 'v', unghi: 118 } });
  const op = (tip: 'gaurire' | 'profil' | 'buzunar', latura: 'interior' | 'exterior' | 'pe-linie') => ({ tip, latura });
  assert.deepEqual(frezePotrivite([PLATA6, B5, B90], [op('gaurire', 'interior')]).map((f) => f.id), ['p6', 'b5']);
  // Pe linie, lucrarea ar primi forma V (o gravură), dar un burghiu nu taie lateral: biblioteca nu-l oferă decât pe găurire.
  for (const o of [op('profil', 'exterior'), op('profil', 'pe-linie'), op('buzunar', 'interior')]) {
    assert.deepEqual(frezePotrivite([PLATA6, B5, B90], [o]).map((f) => f.id), ['p6'], o.tip);
  }
});

test('fereastra pe hârtie: cu burghiul, un cerc mai mare decât el e refuzat (nu în elice); cu freza plată, în elice', () => {
  const intrare = { tip: 'gaurire' as const, adancime: 10, pas: 3, incrustatie: 'fara' as const, grosime: 18, supracursa: 0, prinFoaie: false, diametruScula: 5, retragere: 1, diametre: [5, 6] };
  const cu = hartieRand({ ...intrare, forma: { tip: 'v', unghi: 118 } }), fara = hartieRand(intrare);
  assert.deepEqual(cu.gaurire?.cercuri.map((c) => c.fel), ['ciocanire', 'burghiu']);
  assert.deepEqual(fara.gaurire?.cercuri.map((c) => c.fel), ['ciocanire', 'elice']);
});
