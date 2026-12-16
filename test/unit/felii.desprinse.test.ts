/**
 * Proba urechilor la export (ADR 0210, felia 11.3↑c) pe o felie (ADR 0394, feliile 21.C↑k și 21.C↑l; linia 3D). O singură felie
 * de 10: o cupolă de rază 10 și, în jurul ei, un inel plat (înalt de 1,5) de la raza `rInel` la 50, ca în probele urechilor
 * feliei (`felii.urechi.test.ts`), pe inelele măsurate în ADR 0394 (22, 26, 27, 32) și pe unul departe de urechi (40).
 *
 * - **21.C↑k:** golul inelului se tăia prin foaie pe dinăuntru, fără urechi: tot ce era în el cădea, deci și cupola, ale cărei
 *   urechi o țineau doar de lemnul din gol. Martorul de aici (`faraUrechiPeGol`) îl reface: exportul o spune (`desprinse`).
 * - **21.C↑l** (întrebarea 8, b, „Urechi pe orice gol”): golul primește urechi, în dreptul urechilor cupolei, deci cupola ține
 *   de inel, iar inelul de foaie. Judecat de două ori: de proba urechilor a aplicației (`desprinse`, nimic) și de simulatorul
 *   independent din oracole (`test/oracles/simulare.ts`), pe fișierele exportate: lemnul rămas la fundul foii (orice celulă pe
 *   care nicio sculă n-a coborât până la fund), umplut din marginea ferestrei pe 4 vecini, ajunge la centrul cupolei.
 *
 * Martorul fără inel: cupola ține de foaie prin urechile ei, nimic desprins.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { executa, istoricNou } from '../../src/model/jurnal.ts';
import { comenziFelii } from '../../src/cam/feliiPiese.ts';
import { partiCuUrechi, type ParteCuUrechi } from '../../src/cam/partiUrechi.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import type { ParteDesprinsa } from '../../src/jobs/protocolCam.ts';
import type { Document } from '../../src/model/document.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const CM = 0.5;
const R_EXT = 50;
const PLATA_10 = { numar: 1, nume: 'plata 10', diametru: 10 };
const BILA_6 = { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } };
const OPERATII = [
  {
    id: 'deg', tip: 'degrosare', noduri: ['m'], scula: PLATA_10, latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 2.4,
    degrosare: { adaos: 0.5, unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
  },
  {
    id: 'fin', tip: 'finisare', noduri: ['m'], scula: BILA_6, latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 1.5,
    finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
  },
];

/** Sculele fișierelor, după numărul din antet (`(scula T1 …)`), pentru simulatorul independent. */
const SCULE_ORACOL: Record<string, SculaOracol> = { 1: { tip: 'plata', diametru: 10 }, 2: { tip: 'bila', diametru: 6 } };

type Felia = {
  parti: ParteCuUrechi[]; desprinse: readonly ParteDesprinsa[]; X: number; Y: number; texte: string[]; grosime: number; doc: Document;
};

/**
 * Felia cupolei cu inelul de la `rInel` (fără inel, cu `null`), pe foaia f1 (300 × 200 × 10) la (40, 40): părțile tăiate prin
 * foaie de un profil exterior cu urechi, piesele desprinse spuse de export, centrul cupolei în lume, fișierele exportate și
 * grosimea feliei. `schimba`, dacă e dat, schimbă documentul feliei înaintea exportului (martorul fără urechi pe gol).
 */
async function felia(rInel: number | null, schimba?: (d: Document) => Document): Promise<Felia> {
  const n = 2 * Math.round(R_EXT + 2) / CM, c = n * CM / 2, v = new Float64Array(n * n).fill(NaN);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const r = Math.hypot((i + 0.5) * CM - c, (j + 0.5) * CM - c);
      if (r <= 10) v[j * n + i] = 10 * Math.sqrt(1 - (r / 10) ** 2);
      else if (rInel !== null && r >= rInel && r <= R_EXT) v[j * n + i] = 1.5;
    }
  }
  const st = await stratDinGrila(v, n, n);
  const forma = { tip: 'relief', nx: n, ny: n, celula: CM, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: st.amprenta }] };
  const r = incarca({
    schema: 47, rev: 0,
    piese: [{
      id: 'p', nume: 'Relief', operatii: OPERATII,
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma, matrice: { ...I } }] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 10 }, material: 'MDF', instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  const f = comenziFelii(r.doc, 'f1', 'i', 'm', { nx: n, ny: n, celula: CM, z: v }, { cerere: { fel: 'grosime', grosime: 10 } });
  if (!f.ok) assert.fail(f.motiv);
  assert.equal(f.felii.length, 1);
  const df0 = doarFoaia(executa(istoricNou(r.doc), f.comanda).doc, f.foi[0]!);
  const df = schimba ? schimba(df0) : df0;
  const rs = { [st.amprenta]: { text: st.text, octeti: Object.fromEntries(st.octeti) } };
  const e = await calculeazaExportul(df, { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' }, rs);
  if (!e.ok) assert.fail(e.motiv);
  return {
    parti: partiCuUrechi(df), desprinse: e.desprinse, X: 40 + c, Y: 40 + c, texte: e.fisiere.map(textProgram), grosime: f.felii[0]!.grosime, doc: df,
  };
}

/** Martorul 21.C↑k: golurile (profilele pe dinăuntru) fără urechi, ca înaintea lui 21.C↑l. */
const faraUrechiPeGol = (d: Document): Document => ({
  ...d, piese: d.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => (o.tip === 'profil' && o.latura === 'interior' ? { ...o, urechi: null } : o)) })),
});

/** Latura ferestrei simulate în jurul centrului (mm): dincolo de drumul conturului de afară (50 + 10), deci foaia întreagă. */
const FEREASTRA = 66;

/**
 * Judecata independentă (oracolul simulării, fără `src/sim`): fiecare fișier simulat cu scula lui pe o fereastră de 2 · 66 în
 * jurul centrului, la celula de 0,5 (eșantionarea la 1/4 din celulă), lemnul = minimul fișierelor. O celulă e lemn la fund dacă
 * nicio sculă n-a coborât la mai puțin de `peste` (implicit 0,05) de fundul feliei. Umplerea pe 4 vecini pornește din marginea
 * ferestrei (foaia din jurul conturului de afară) și spune, pentru fiecare punct cerut, dacă ajunge la el.
 */
function tineDeFoaie(o: Felia, puncte: readonly (readonly [number, number])[], peste = 0.05): boolean[] {
  const g: GrilaOracol = { x0: o.X - FEREASTRA, y0: o.Y - FEREASTRA, latime: 2 * FEREASTRA, inaltime: 2 * FEREASTRA, celula: 0.5 };
  let z: Float64Array | null = null, nx = 0, ny = 0;
  for (const t of o.texte) {
    const m = /\(scula T(\d+) /.exec(t);
    const s = m ? SCULE_ORACOL[m[1]!] : undefined;
    if (!s) assert.fail(`fișierul n-are o sculă cunoscută în antet: ${t.slice(0, 200)}`);
    const r = judeca(t, g, s, { div: 4 });
    nx = r.nx; ny = r.ny;
    z = z ? z.map((v, i) => Math.min(v, r.z[i]!)) : r.z;
  }
  if (!z) assert.fail('niciun fișier');
  const fund = -o.grosime + peste;
  const lemn = (i: number): boolean => z![i]! > fund;
  const vazut = new Uint8Array(nx * ny), coada: number[] = [];
  const pune = (i: number): void => { if (!vazut[i] && lemn(i)) { vazut[i] = 1; coada.push(i); } };
  for (let i = 0; i < nx; i++) { pune(i); pune((ny - 1) * nx + i); }
  for (let j = 0; j < ny; j++) { pune(j * nx); pune(j * nx + nx - 1); }
  while (coada.length > 0) {
    const i = coada.pop()!, x = i % nx, y = (i - x) / nx;
    if (x > 0) pune(i - 1);
    if (x < nx - 1) pune(i + 1);
    if (y > 0) pune(i - nx);
    if (y < ny - 1) pune(i + nx);
  }
  return puncte.map(([px, py]) => {
    const i = Math.floor((px - g.x0) / g.celula), j = Math.floor((py - g.y0) / g.celula);
    return vazut[j * nx + i] === 1;
  });
}

/** Cea mai mare distanță de la (X, Y) la un vârf al poligonului părții. */
const razaParte = (p: ParteCuUrechi, X: number, Y: number): number => {
  let m = 0;
  for (let k = 0; k + 1 < p.poligon.length; k += 2) m = Math.max(m, Math.hypot(p.poligon[k]! - X, p.poligon[k + 1]! - Y));
  return m;
};

for (const rInel of [22, 26, 27, 32, 40]) {
  test(`21.C↑l: cu inelul de la ${rInel}, golul are urechi în dreptul cupolei: nimic nu cade, judecat și de simulatorul independent`, async () => {
    const o = await felia(rInel);
    // Două părți tăiate prin foaie de profilul exterior cu urechi: conturul cupolei, în golul inelului, și conturul de afară
    // al inelului. Cupola e cea din gol (toate vârfurile sub raza inelului); inelul, cealaltă.
    assert.equal(o.parti.length, 2, JSON.stringify(o.parti.map((p) => p.element)));
    const cupola = o.parti.filter((p) => razaParte(p, o.X, o.Y) < rInel);
    assert.equal(cupola.length, 1, `părțile din golul inelului: ${o.parti.map((p) => razaParte(p, o.X, o.Y).toFixed(2)).join(', ')}`);
    assert.deepEqual(o.desprinse, []);
    // Golul are urechi la locuri alese, cât cele ale conturului de afară.
    const gol = o.doc.piese[0]!.operatii.find((x) => x.tip === 'profil' && x.latura === 'interior');
    assert.ok(gol && gol.urechi && gol.urechi.mod === 'alese', JSON.stringify(gol?.urechi));
    // Independent: centrul cupolei și un punct pe inel țin de foaie.
    assert.deepEqual(tineDeFoaie(o, [[o.X, o.Y], [o.X + (rInel + R_EXT) / 2, o.Y]]), [true, true]);
    // Și nu doar prin pielea de la fund: degroșarea și finisarea ocolesc urechile golului (cum le ocolesc pe ale conturului de
    // afară și ale cupolei), deci drumul de la foaie la cupolă are peste tot cel puțin grosimea inelului (1,5), cu 0,1 marjă.
    assert.deepEqual(tineDeFoaie(o, [[o.X, o.Y]], 1.4), [true]);
  });
}

for (const rInel of [22, 32, 40]) {
  test(`21.C↑k, martorul: cu inelul de la ${rInel}, golul fără urechi cade prin foaie cu tot cu cupola, iar ambele judecăți o spun`, async () => {
    const o = await felia(rInel, faraUrechiPeGol);
    const cupola = o.parti.filter((p) => razaParte(p, o.X, o.Y) < rInel);
    assert.equal(cupola.length, 1);
    assert.deepEqual(o.desprinse.map((d) => d.element), [cupola[0]!.element]);
    assert.ok(Math.abs(o.desprinse[0]!.x - o.X) < 0.01 && Math.abs(o.desprinse[0]!.y - o.Y) < 0.01, JSON.stringify(o.desprinse[0]));
    // Simulatorul independent: cupola nu mai ține de foaie; inelul, da (urechile conturului de afară).
    assert.deepEqual(tineDeFoaie(o, [[o.X, o.Y], [o.X + (rInel + R_EXT) / 2, o.Y]]), [false, true]);
  });
}

test('21.C↑k: martorul fără inel: cupola ține de foaie prin urechile ei, nimic desprins', async () => {
  const o = await felia(null);
  assert.equal(o.parti.length, 1);
  assert.ok(razaParte(o.parti[0]!, o.X, o.Y) < 22);
  assert.deepEqual(o.desprinse, []);
  assert.deepEqual(tineDeFoaie(o, [[o.X, o.Y]]), [true]);
});
