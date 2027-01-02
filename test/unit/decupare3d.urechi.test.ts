/**
 * Urechile decupării 3D (felia 20.2↑a-3, ADR 0352 §3): puse „unde ține” (ADR 0211, b), pe fundul foii tăiate fără ele, deci
 * fiecare ureche ține piesa de lemnul legat de marginea plăcii. Programul exportat e judecat de oracolul decupării
 * (`test/oracles/decupare3d.ts`): o ureche e o punte între piesă și placa legată de marginea ferestrei (o insulă rămasă într-o
 * cavitate nu e placă), cu o arie minimă la grosimea plină. Formele recenziilor lui 20.2↑a-2: U-uri cu fanta îngustă (6,75–7,5
 * mm, unde axele celor două treceri ajung la sub 1 mm), C, C-inele cu gura de 7–11 mm (sub 4R, lemnul din cavitate e desprins
 * de placă), o furcă, un pieptene, L-ul; 2, 3, 4, 5 și 6 urechi; rotite și oglindite. Unde lemnul de care să țină nu ajunge,
 * mai puține urechi, cu avertismentul spus. Modurile pe laturi și alese pe desen se refuză pe decupare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { cutieO } from '../oracles/model3d.ts';
import { AmprentaD, judecaDecuparea, type CazDecupareD } from '../oracles/decupare3d.ts';
import {
  cazul, decupare, doc, exporta, formaModel, FORME, GROSIME_URECHE, inel, resurse, toateUrechile, type Cutii,
} from './ajutor-decupare3d-urechi.ts';

for (const nume of ['U', 'U675', 'U7', 'U75', 'C']) {
  for (const numar of [4, 5]) {
    for (const [rotire, oglinda] of [[0, false], [17, false], [33, true]] as const) {
      test(`${nume}, ${numar} urechi (rotit cu ${rotire}°${oglinda ? ', oglindit' : ''}): fiecare ține piesa de placă`, async () => {
        await toateUrechile(FORME[nume]!, numar, rotire, oglinda);
      });
    }
  }
}

for (const [numar, rotire, oglinda] of [[2, 0, false], [3, 45, false], [6, 17, true]] as const) {
  test(`L, ${numar} urechi (rotit cu ${rotire}°${oglinda ? ', oglindit' : ''}): fiecare ține piesa de placă`, async () => {
    await toateUrechile(FORME['L']!, numar, rotire, oglinda);
  });
}

for (const [rotire, oglinda] of [[0, false], [0, true]] as const) {
  test(`pieptenele cu trei fante, 6 urechi${oglinda ? ', oglindit' : ''}: niciuna în fante`, async () => {
    await toateUrechile(FORME['Pieptene']!, 6, rotire, oglinda);
  });
}

test('furca rotită cu 80°, 3 urechi: fiecare ține piesa de placă', async () => {
  await toateUrechile(FORME['Furca']!, 3, 80, false);
});

// C-inelele: sub gura de 4R = 12 mm, cele două treceri din gură scot lemnul dintre ele, deci lemnul din cavitate e o insulă.
for (const w of [7, 10, 11]) {
  for (const rotire of [0, 17, 45]) {
    test(`C-inel cu gura de ${w} mm, 2 urechi (rotit cu ${rotire}°): niciuna pe insula din cavitate`, async () => {
      await toateUrechile(inel(w), 2, rotire, false);
    });
  }
}

test('cu intrări, urechile tot unde țin (U-ul, 4 urechi)', async () => {
  await toateUrechile(FORME['U']!, 4, 0, false, { intrari: { raza: 3 } });
  await toateUrechile(FORME['U7']!, 4, 17, false, { intrari: { raza: 3 } });
});

test('unde nu mai încap, mai puține urechi, cu avertismentul spus; fiecare pusă ține piesa', async () => {
  // Un pătrat de 10 × 10: perimetrul drumului (~59 mm) primește cel mult 6 urechi de 8 mm (golul pe buclă ≥ W / 0,9); cerute 12.
  const patrat: Cutii = [[0, 0, 10, 10]];
  const ies = await exporta(patrat, decupare({ urechi: { numar: 12, latime: 8, grosime: GROSIME_URECHE } }), 0, false);
  const av = ies.avertismente.filter((a) => /mai puține urechi/.test(a));
  assert.equal(av.length, 1, JSON.stringify(ies.avertismente));
  // Motivul adevărat (felia 20.2↑a-4): pe buclă nu încap mai multe, nu lemnul.
  const k = Number(/: (\d+) din 12 \(nu încap mai multe\)$/.exec(av[0]!)?.[1] ?? NaN);
  assert.ok(k >= 1 && k < 12, av[0] ?? '');
  assert.match(av[0]!, /fiindcă pe bucla lor nu încap mai multe/);
  assert.doesNotMatch(av[0]!, /lemn gros/);
  const j = judecaDecuparea(ies.text, cazul(patrat, 0, false, k));
  assert.deepEqual(j.incalcari.slice(0, 4), [], JSON.stringify(j.masuri));
  assert.equal(j.masuri.urechi, k);
  assert.equal(ies.desprinse, 0);
});

test('unde lemnul nu ajunge (două piese la 8 mm: drumurile lor scot tot lemnul dintre ele), mai puține urechi, spuse; fiecare ține', async () => {
  const patrat: Cutii = [[0, 0, 10, 10]];
  const T = Float32Array.from(patrat.flatMap(([a, b, c, e]) => cutieO(a, b, 0, c, e, 10)));
  const d = doc(await formaModel(T), decupare({ urechi: { numar: 6, latime: 8, grosime: GROSIME_URECHE } }), 0, false, [[78, 60]]);
  const e = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' }, await resurse(d, T));
  if (!e.ok) assert.fail(e.motiv);
  const av = (e.avertismente ?? []).filter((a) => /mai puține urechi/.test(a));
  assert.equal(av.length, 1, JSON.stringify(e.avertismente));
  const cate = [...av[0]!.matchAll(/: (\d+) din 6/g)].map((m) => Number(m[1]));
  // Motivul adevărat (felia 20.2↑a-4): lemnul gros legat de placă lipsește între piese, nu locul pe buclă.
  assert.match(av[0]!, /nu e destul lemn gros cât freza, legat de placă/);
  assert.doesNotMatch(av[0]!, /nu încap/);
  assert.equal(cate.length, 2, av[0] ?? '');
  assert.ok(cate.every((k) => k >= 1 && k < 6), av[0] ?? '');
  // Ambele piese, judecate împreună: urechile puse sunt punți, iar exportul nu spune nicio piesă desprinsă.
  const caz = cazul(patrat, 0, false, cate[0]! + cate[1]!);
  const doua: CazDecupareD = {
    ...caz,
    amprenta: new AmprentaD([
      [{ x: 60, y: 60 }, { x: 70, y: 60 }, { x: 70, y: 70 }, { x: 60, y: 70 }],
      [{ x: 78, y: 60 }, { x: 88, y: 60 }, { x: 88, y: 70 }, { x: 78, y: 70 }],
    ]),
    fereastra: { x0: 46, y0: 46, x1: 102, y1: 84 },
  };
  const j = judecaDecuparea(textProgram(e.program), doua);
  assert.deepEqual(j.incalcari.slice(0, 4), [], JSON.stringify(j.masuri));
  assert.equal(j.masuri.urechi, cate[0]! + cate[1]!);
  assert.equal(e.desprinse.length, 0);
});

test('pe decupare, urechile pe laturi și cele alese pe desen se refuză, cu motivul', async () => {
  const T = Float32Array.from(FORME['U']!.flatMap(([a, b, c, e]) => cutieO(a, b, 0, c, e, 10)));
  const f = await formaModel(T);
  for (const mod of ['lungi', 'scurte', 'mijloc', 'alese'] as const) {
    const d = doc(f, decupare({ urechi: { numar: 4, latime: 8, grosime: GROSIME_URECHE, mod, ...(mod === 'alese' ? { locuri: {} } : {}) } }), 0, false);
    const e = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' }, await resurse(d, T));
    assert.ok(!e.ok, mod);
    assert.match(e.motiv, mod === 'alese' ? /nu se aleg pe desen/ : /pe laturi/, `${mod}: ${e.motiv}`);
  }
});
