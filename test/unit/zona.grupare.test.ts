/**
 * Zona finisării și degroșării la grupare și degrupare (recenzia lui 20.1↑f, 14.12): dreptunghiul zonei stă în sistemul
 * piesei (după matricea rădăcinii), iar zona „vectori” pe nodurile piesei. Gruparea pune rădăcina veche sub un grup nou și
 * redenumește nodurile care se ciocnesc; degruparea scoate un copil ca rădăcină. Zona trebuie să rămână pe loc, în lume.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compune, rotatie } from '../../src/geom/matrice.ts';
import { documentNou, operatieImplicita, type Document, type FormaDoc, type Instanta, type Matrice, type Operatie, type Piesa, type ZonaOperatie } from '../../src/model/document.ts';
import { degrosariFoaie, finisariFoaie } from '../../src/model/finisare.ts';
import { executa, istoricNou } from '../../src/model/jurnal.ts';
import { zonaOperatiei } from '../../src/cam/zonaOperatie.ts';
import { comandaDegrupare, comandaGrupare } from '../../src/ui/actiuniDocumentCalcul.ts';

const ID: Matrice = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const STOC = { latime: 300, inaltime: 200, grosime: 18 };
const relief: FormaDoc = { tip: 'relief', nx: 20, ny: 20, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: 'c'.repeat(64) }] };
const dr = (l: number, h: number): FormaDoc => ({ tip: 'dreptunghi', latime: l, inaltime: h, razaColt: 0 });

function op(id: string, tip: 'finisare' | 'degrosare', zona: ZonaOperatie): Operatie {
  const b = operatieImplicita('r', dr(10, 10));
  return { ...b, id, tip, noduri: ['r'], latura: 'pe-linie', pasLateral: 1, ...(tip === 'finisare' ? { finisare: { unghi: 0 } } : { degrosare: { adaos: 0.5, unghi: 0 } }), zona } as Operatie;
}

/** A: rădăcina un grup rotit cu 90° și mutat, cu relieful `r` și dreptunghiul `v`; zona dreptunghi pe finisare, `v` pe degroșare. */
function piesaA(radacina: Matrice): Piesa {
  return {
    id: 'pa', radacina: { tip: 'grup', id: 'g', matrice: radacina, copii: [
      { tip: 'element', id: 'r', forma: relief, matrice: ID },
      { tip: 'element', id: 'v', forma: dr(6, 4), matrice: { ...ID, e: 1, f: 2 } },
    ] },
    operatii: [op('fin', 'finisare', { fel: 'dreptunghi', x: 2, y: 2, w: 4, h: 4 }), op('deg', 'degrosare', { fel: 'vectori', noduri: ['v'] })],
  };
}
/** B, întâi pe foaie: nodurile ei se numesc `v` și `r`, deci ale lui A se redenumesc la grupare. */
const piesaB: Piesa = {
  id: 'pb', radacina: { tip: 'grup', id: 'h', matrice: ID, copii: [
    { tip: 'element', id: 'v', forma: { tip: 'cerc', raza: 5 }, matrice: { ...ID, e: 100, f: 100 } },
    { tip: 'element', id: 'r', forma: dr(3, 3), matrice: { ...ID, e: 120, f: 100 } },
  ] },
  operatii: [],
};

function doc(rad: Matrice, ia: Partial<Instanta> = {}): Document {
  const d = documentNou(STOC);
  return {
    ...d, piese: [piesaB, piesaA(rad)],
    foi: [{ ...d.foi[0]!, instante: [{ id: 'ib', piesa: 'pb', x: 0, y: 0, rotire: 0 }, { id: 'ia', piesa: 'pa', x: 40, y: 40, rotire: 0, ...ia }] }],
  };
}

/** Inelele zonei fiecărei finisări și degroșări a foii, în lume, rotunjite. */
function zoneLume(d: Document): string[] {
  return [...finisariFoaie(d), ...degrosariFoaie(d)].map((f) => {
    const z = zonaOperatiei(f, []);
    assert.ok(z.ok, JSON.stringify(z));
    // Același poligon, oricare ar fi vârful de pornire și sensul (o oglindire le schimbă): colțurile ca mulțime.
    return JSON.stringify(z.zona?.inele.map((I) => {
      const p: string[] = [];
      for (let k = 0; k < I.length; k += 2) p.push(`${Math.round(I[k]! * 1e6) / 1e6},${Math.round(I[k + 1]! * 1e6) / 1e6}`);
      return p.sort();
    }));
  }).sort();
}

const RAD = compune({ ...ID, e: 5, f: -3 }, rotatie(90));

for (const [nume, rad, ia] of [
  ['rădăcina rotită și mutată, aceeași rotire a instanțelor', RAD, {}],
  ['rădăcina rotită, instanța rotită (alt loc decât B)', RAD, { rotire: 30 }],
  ['rădăcina oglindită', compune({ ...ID, e: 7 }, { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 }), {}],
] as const) {
  test(`gruparea ține zona pe loc: ${nume}`, () => {
    const d = doc(rad, ia), inainte = zoneLume(d);
    const r = comandaGrupare(d, ['ib', 'ia']);
    assert.ok(r.ok, JSON.stringify(r));
    const dupa = executa(istoricNou(d), r.comanda).doc;
    assert.deepEqual(zoneLume(dupa), inainte);
  });
}

test('degruparea ține dreptunghiul pe loc; zona „vectori” pe alt copil oprește degruparea, cu motiv', () => {
  // Doar dreptunghiul: relieful și `v` se despart, iar finisarea rămâne cu relieful.
  const d0 = doc(RAD);
  const faraVectori: Document = { ...d0, piese: d0.piese.map((p) => p.id === 'pa' ? { ...p, operatii: p.operatii.filter((o) => o.id === 'fin'), radacina: { ...p.radacina, copii: (p.radacina as { copii: Piesa['radacina'][] }).copii.map((c, k) => k === 0 ? { ...c, matrice: compune({ ...ID, e: 3, f: 1 }, rotatie(15)) } : c) } as Piesa['radacina'] } : p) };
  const inainte = zoneLume(faraVectori);
  const r = comandaDegrupare(faraVectori, ['ia']);
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual(zoneLume(executa(istoricNou(faraVectori), r.comanda).doc), inainte);
  // Cu zona pe `v`, care pleacă în altă piesă: refuzul.
  const cu = comandaDegrupare(d0, ['ia']);
  assert.ok(!cu.ok && cu.motiv === 'motiv.degrupare-zona', JSON.stringify(cu));
});

test('dreptunghiul prin matrice: rotit și oglindit rămâne dreptunghi pe loc; întins inegal sub un unghi, null', async () => {
  const { zonaPrin } = await import('../../src/model/zonaMutata.ts');
  const z: ZonaOperatie = { fel: 'dreptunghi', x: 1, y: 2, w: 4, h: 3, unghi: 30 };
  const colturi = (q: ZonaOperatie, m: Matrice = ID): string[] => {
    const u = ((q.unghi ?? 0) * Math.PI) / 180, c = Math.cos(u), s = Math.sin(u);
    return [[0, 0], [q.w!, 0], [q.w!, q.h!], [0, q.h!]].map(([a, b]) => {
      const x = q.x! + c * a! - s * b!, y = q.y! + s * a! + c * b!;
      return `${Math.round((m.a * x + m.c * y + m.e) * 1e6) / 1e6},${Math.round((m.b * x + m.d * y + m.f) * 1e6) / 1e6}`;
    }).sort();
  };
  for (const m of [compune({ ...ID, e: 3, f: -2 }, rotatie(77)), { a: -1, b: 0, c: 0, d: 1, e: 4, f: 0 }, { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }]) {
    const n = zonaPrin(z, m)!;
    assert.ok(n && n.unghi === undefined || (n.unghi! >= 0 && n.unghi! < 360));
    assert.deepEqual(colturi(n), colturi(z, m));
  }
  assert.equal(zonaPrin(z, { a: 2, b: 0, c: 0, d: 1, e: 0, f: 0 }), null);
  assert.deepEqual(zonaPrin({ fel: 'vectori', noduri: ['v'] }, { a: 2, b: 0, c: 0, d: 1, e: 0, f: 0 }), { fel: 'vectori', noduri: ['v'] });
});

test('degruparea: dreptunghiul care n-ar mai fi dreptunghi după copil are motivul lui', async () => {
  const { partiDegrupare } = await import('../../src/model/degrupare.ts');
  // Un subgrup întins inegal sub un unghi, cu relieful înăuntru (pe funcție: ușa documentului l-ar refuza mai devreme).
  // Rotit, apoi întins pe x: inversa întinde dreptunghiul zonei pe o axă oblică față de laturile lui.
  const strâmb: Matrice = compune(rotatie(30), { a: 2, b: 0, c: 0, d: 1, e: 0, f: 0 });
  const p = piesaA(ID);
  const radacina = p.radacina as { copii: Piesa['radacina'][] };
  const sub = { tip: 'grup', id: 's', matrice: strâmb, copii: [radacina.copii[0]!] } as Piesa['radacina'];
  const strambA: Piesa = { ...p, radacina: { ...p.radacina, copii: [sub, radacina.copii[1]!] } as Piesa['radacina'], operatii: p.operatii.filter((o) => o.id === 'fin') };
  assert.equal(partiDegrupare(strambA), 'zona-forma');
  // Aceeași piesă cu subgrupul doar rotit: se degrupează.
  const rotitA: Piesa = { ...strambA, radacina: { ...strambA.radacina, copii: [{ ...sub, matrice: rotatie(30) }, radacina.copii[1]!] } as Piesa['radacina'] };
  assert.ok(Array.isArray(partiDegrupare(rotitA)));
});
