import * as v from 'valibot';
import { compune, esteSimilitudine, IDENTITATE } from '../geom/matrice.ts';
import {
  areArce, CELULA_RELIEF_MAXIMA, CELULA_RELIEF_MINIMA, instantaPreaDeparte, LATURA_RELIEF_MAXIMA, MODURI_RELIEF, MODURI_URECHI, noduriPiesa, numara,
  ADAOS_MAXIM, FETE_MODEL, NODURI_ZONA_MAXIM, INVERSARI_MAXIME, TRIUNGHIURI_MODEL_MAXIM, UNGHI_MODEL_MAXIM, UNITATI_MODEL, JOC_INCRUCISARI_MAXIM, plafonDepasit, PLAFON, PLAN_ZERO_MAXIM, PUNCTE_SECTIUNE_MAXIME, RETRAGERE_COMPLETA_MAXIMA, STRATURI_RELIEF_MAXIM, UNGHI_COBORARE_MAXIM, UNGHI_TEXTURA_MAXIM, UNGHI_V_MAXIM, UNGHI_V_MINIM, VERSIUNE_SCHEMA,
  type Document, type Nod, type Piesa,
} from './document.ts';

/**
 * Schemele documentului v11 (T16, ADR 0016): ușa (`incarcare.ts`) și marginile unei operații scrise din interfață
 * (`operatieInMargini`, la Exportă). Stau într-un modul al lor, nu în `document.ts`: tipurile, plafoanele și numărătoarea
 * le folosește pachetul de pornire, schemele (cu valibot) doar ușa și fereastra exportului, care vin la cerere (loc în
 * pachetul de pornire, 17.10). Contractul e cel din `document.ts` și din ADR-uri; textul schemelor e mutat neschimbat.
 */

const finit = v.pipe(v.number(), v.finite());
const pozitiv = (max: number) => v.pipe(v.number(), v.finite(), v.gtValue(0), v.maxValue(max));
const intre0 = (max: number) => v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(max));
const Id = v.pipe(v.string(), v.minLength(1), v.maxLength(PLAFON.idLungime), v.regex(/^[A-Za-z0-9_-]+$/));
const Nume = v.optional(v.pipe(v.string(), v.maxLength(PLAFON.numeLungime)));

const SchemaMatrice = v.looseObject({ a: finit, b: finit, c: finit, d: finit, e: finit, f: finit });
const coordonata = v.pipe(v.number(), v.finite(), v.minValue(-PLAFON.translatie), v.maxValue(PLAFON.translatie));
const SchemaPunct = v.looseObject({ x: coordonata, y: coordonata });
const SchemaSegment = v.variant('tip', [
  v.looseObject({ tip: v.literal('L') }),
  v.looseObject({ tip: v.literal('A'), bulge: v.pipe(v.number(), v.finite(), v.check((b) => b !== 0, 'un arc cu bulge 0 n-are cerc')) }),
  v.looseObject({ tip: v.literal('C'), c1: SchemaPunct, c2: SchemaPunct }),
]);
type PunctXY = { readonly x: number; readonly y: number };

/**
 * Fiecare arc REAL al căii trece de `bun`, cu capetele lui: o cale închisă are n segmente, una deschisă n − 1 (ADR 0037 §2).
 * Pe o cale deschisă, ultimul vârf n-are segment: vecinul luat cu `(i + 1) % n` ar închide calea.
 */
function arceleReale(
  f: { readonly inchis: boolean; readonly varfuri: ReadonlyArray<{ readonly p: PunctXY; readonly s: { readonly tip: string; readonly bulge?: number } }> },
  bun: (a: PunctXY, b: PunctXY, bulge: number) => boolean,
): boolean {
  const n = f.varfuri.length;
  for (let i = 0; i < (f.inchis ? n : n - 1); i++) {
    const x = f.varfuri[i], urm = f.varfuri[(i + 1) % n];
    if (x && urm && x.s.tip === 'A' && !bun(x.p, urm.p, x.s.bulge ?? 0)) return false;
  }
  return true;
}

/**
 * Calea (ADR 0034, ADR 0037 §2): închisă sau deschisă. Un arc trebuie să aibă capetele în puncte diferite, altfel n-are
 * cerc; verificările arcului se fac doar pe segmentele reale. Pe o cale deschisă, segmentul ultimului vârf e `L`: un
 * segment ignorat ar fi o dată ascunsă, pe care o versiune viitoare sau o închidere ar face-o reală fără ca cineva s-o vadă.
 */
const SchemaCale = v.pipe(
  v.looseObject({
    tip: v.literal('cale'),
    inchis: v.boolean(),
    varfuri: v.pipe(
      v.array(v.looseObject({ p: SchemaPunct, s: SchemaSegment })),
      v.minLength(2, 'o cale are cel puțin 2 vârfuri'),
      v.maxLength(PLAFON.varfuriCale, `o cale are cel mult ${PLAFON.varfuriCale} de vârfuri`),
    ),
  }),
  v.check((f) => f.inchis || f.varfuri[f.varfuri.length - 1]?.s.tip === 'L',
    'ultimul vârf al unei căi deschise are un segment care nu e „L” (segmentul lui nu există)'),
  v.check((f) => arceleReale(f, (a, b) => a.x !== b.x || a.y !== b.y), 'un arc al căii are capetele în același punct: n-are cerc'),
  // Raza arcului, (c / 4)·(b + 1/b), cel mult a cercului (recenzia 2.7b): un bulge aproape de 0 dă un cerc cât un continent,
  // unul uriaș depășește double-ul (NaN), iar pânza lucrează în float32. Scrisă ca `<=`, ca NaN și Infinity să cadă.
  v.check((f) => arceleReale(f, (a, b, bulge) => {
    const k = Math.abs(bulge);
    return (Math.hypot(b.x - a.x, b.y - a.y) / 4) * (k + 1 / k) <= PLAFON.latura;
  }), `un arc al căii are raza peste ${PLAFON.latura} mm`),
);
/**
 * Relieful (ADR 0310 §1, ADR 0311 §1, documentul v28): grila nx × ny (cel mult 8192 pe latură), celula pătrată în
 * [0,001, 100] mm, latura în mm cel mult cât a documentului; 1–32 de straturi, cu id-uri unice în relief, modul unul din cele
 * șase, ochiul și amprenta hărții dalelor (64 de cifre hexazecimale mici). Octeții dalelor stau în afara documentului.
 */
const latRelief = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(LATURA_RELIEF_MAXIMA));
/**
 * Rețeta unui strat din formă (ADR 0325 §1, felia 19.1↑c): contururile închise (fiecare cu cel puțin 2 vârfuri, arcele reale,
 * cu raza în plafon, ca la o cale), cel mult `contururiReteta`, cu cel mult `varfuriReteta` de vârfuri cu totul; celula
 * măsurării, ca a unui relief; profilul cu valorile lui (ca în `motivForma`, `src/relief/forme.ts`): înălțimea finită, unghiul în
 * (0°, 90°), raza pozitivă; startul și limita finite, scara pozitivă.
 */
const SchemaConturReteta = v.pipe(
  v.looseObject({ varfuri: v.pipe(v.array(v.looseObject({ p: SchemaPunct, s: SchemaSegment })), v.minLength(2, 'un contur al rețetei are cel puțin 2 vârfuri')) }),
  v.check((c) => arceleReale({ inchis: true, varfuri: c.varfuri }, (a, b) => a.x !== b.x || a.y !== b.y), 'un arc al rețetei are capetele în același punct: n-are cerc'),
  v.check((c) => arceleReale({ inchis: true, varfuri: c.varfuri }, (a, b, bulge) => {
    const k = Math.abs(bulge);
    return (Math.hypot(b.x - a.x, b.y - a.y) / 4) * (k + 1 / k) <= PLAFON.latura;
  }), `un arc al rețetei are raza peste ${PLAFON.latura} mm`),
);
const SchemaProfilStrat = v.variant('fel', [
  v.looseObject({ fel: v.literal('plan'), inaltime: finit }),
  v.looseObject({ fel: v.literal('unghi'), unghi: v.pipe(v.number(), v.finite(), v.gtValue(0), v.ltValue(90)) }),
  v.looseObject({ fel: v.literal('rotunjit'), raza: v.pipe(v.number(), v.finite(), v.gtValue(0)), inaltime: finit }),
  v.looseObject({ fel: v.literal('cupola'), inaltime: finit }),
]);
const SchemaReteta = v.pipe(
  v.looseObject({
    tip: v.literal('forma'),
    celula: v.pipe(v.number(), v.finite(), v.minValue(CELULA_RELIEF_MINIMA), v.maxValue(CELULA_RELIEF_MAXIMA)),
    contururi: v.pipe(
      v.array(SchemaConturReteta),
      v.minLength(1, 'o rețetă are cel puțin un contur'),
      v.maxLength(PLAFON.contururiReteta, `o rețetă are cel mult ${PLAFON.contururiReteta} de contururi`),
    ),
    profil: SchemaProfilStrat,
    start: finit,
    scara: v.pipe(v.number(), v.finite(), v.gtValue(0)),
    limita: v.optional(finit),
  }),
  v.check((r) => r.contururi.reduce((n, c) => n + c.varfuri.length, 0) <= PLAFON.varfuriReteta, `o rețetă are cel mult ${PLAFON.varfuriReteta} de vârfuri`),
);
/** ADR 0394 §2 (v43): felia unui relief sau a unui model, 0 ≤ jos < sus ≤ latura. */
const SchemaFelie = v.pipe(
  v.looseObject({ jos: intre0(PLAFON.latura), sus: pozitiv(PLAFON.latura) }),
  v.check((f) => f.jos < f.sus, 'felia are jos peste sus (sau egal)'),
);
const SchemaStratRelief = v.looseObject({
  id: Id, nume: Nume, mod: v.picklist(MODURI_RELIEF), vizibil: v.boolean(), dale: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
  reteta: v.optional(SchemaReteta),
  conservativ: v.optional(v.literal(true)),
});
const SchemaRelief = v.pipe(
  v.looseObject({
    tip: v.literal('relief'),
    nx: latRelief,
    ny: latRelief,
    celula: v.pipe(v.number(), v.finite(), v.minValue(CELULA_RELIEF_MINIMA), v.maxValue(CELULA_RELIEF_MAXIMA)),
    straturi: v.pipe(
      v.array(SchemaStratRelief),
      v.minLength(1, 'un relief are cel puțin un strat'),
      v.maxLength(STRATURI_RELIEF_MAXIM, `un relief are cel mult ${STRATURI_RELIEF_MAXIM} de straturi`),
    ),
    felie: v.optional(SchemaFelie),
  }),
  v.check((f) => f.nx * f.celula <= PLAFON.latura && f.ny * f.celula <= PLAFON.latura, `relieful trece de ${PLAFON.latura} mm pe o latură`),
  v.check((f) => new Set(f.straturi.map((s) => s.id)).size === f.straturi.length, 'două straturi ale reliefului au același id'),
);
/**
 * Modelul 3D (ADR 0350 §1, ADR 0351, documentul v38): amprenta rețelei, numele fișierului, triunghiurile (1 … 5 000 000), cutia
 * rețelei (finită, min ≤ max), așezarea (unitatea, fața, tura, unghiurile cel mult 36 000°, oglindirea, scara pozitivă),
 * celula ca a unui relief și mărimea rețelei așezate (0 … latura documentului), cu grila în plafonul reliefului.
 */
const Tripla = v.tuple([finit, finit, finit]);
const unghiModel = v.pipe(v.number(), v.finite(), v.minValue(-UNGHI_MODEL_MAXIM), v.maxValue(UNGHI_MODEL_MAXIM));
const SchemaModel = v.pipe(
  v.looseObject({
    tip: v.literal('model'),
    retea: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
    fisier: v.pipe(v.string(), v.minLength(1), v.maxLength(PLAFON.numeLungime)),
    triunghiuri: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(TRIUNGHIURI_MODEL_MAXIM)),
    cutie: v.looseObject({ min: Tripla, max: Tripla }),
    asezare: v.looseObject({
      unitate: v.optional(v.picklist(UNITATI_MODEL)),
      fata: v.optional(v.picklist(FETE_MODEL)),
      tura: v.optional(v.picklist([0, 1, 2, 3] as const)),
      unghiuri: v.optional(v.tuple([unghiModel, unghiModel, unghiModel])),
      oglX: v.optional(v.boolean()),
      oglY: v.optional(v.boolean()),
      scara: v.optional(v.tuple([pozitiv(PLAFON.scara), pozitiv(PLAFON.scara), pozitiv(PLAFON.scara)])),
    }),
    celula: v.pipe(v.number(), v.finite(), v.minValue(CELULA_RELIEF_MINIMA), v.maxValue(CELULA_RELIEF_MAXIMA)),
    marime: v.tuple([intre0(PLAFON.latura), intre0(PLAFON.latura), intre0(PLAFON.latura)]),
    felie: v.optional(SchemaFelie),
  }),
  v.check((f) => [0, 1, 2].every((k) => f.cutie.min[k]! <= f.cutie.max[k]!), 'cutia modelului are un colț de jos peste cel de sus'),
  v.check((f) => Math.ceil(f.marime[0] / f.celula) <= LATURA_RELIEF_MAXIMA && Math.ceil(f.marime[1] / f.celula) <= LATURA_RELIEF_MAXIMA, `grila modelului trece de ${LATURA_RELIEF_MAXIMA} de celule pe o latură`),
);
const SchemaForma = v.variant('tip', [
  v.pipe(
    v.looseObject({
      tip: v.literal('dreptunghi'),
      latime: pozitiv(PLAFON.latura),
      inaltime: pozitiv(PLAFON.latura),
      razaColt: v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(PLAFON.latura)),
    }),
    v.check((f) => 2 * f.razaColt <= Math.min(f.latime, f.inaltime), 'raza colțului trece de jumătate din latura mai mică'),
  ),
  v.looseObject({ tip: v.literal('cerc'), raza: pozitiv(PLAFON.latura) }),
  SchemaCale,
  SchemaRelief,
  SchemaModel,
]);

const SchemaElement = v.looseObject({ tip: v.literal('element'), id: Id, nume: Nume, forma: SchemaForma, matrice: SchemaMatrice });
// Arborele e recursiv; ușa mărginește imbricarea întregului JSON (200 de niveluri) înainte de schemă (`incarcare.ts`),
// ca un document de 100 000 de niveluri să nu umple stiva parserului. Adâncimea arborelui și nodurile le judecă apoi
// `problemaDeAnsamblu`, iterativ.
const SchemaNod: v.GenericSchema<unknown, Nod> = v.variant('tip', [
  SchemaElement,
  v.looseObject({
    tip: v.literal('grup'),
    id: Id,
    nume: Nume,
    matrice: SchemaMatrice,
    copii: v.array(v.lazy(() => SchemaNod)),
  }),
]) as v.GenericSchema<unknown, Nod>;

const SchemaScula = v.pipe(v.looseObject({
  numar: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(PLAFON.numarScula)),
  nume: v.pipe(v.string(), v.maxLength(PLAFON.numeLungime)),
  diametru: pozitiv(PLAFON.diametruScula),
  // ADR 0090: forma frezei (v14); lipsă = plată. ADR 0092: vârful plat (v16); sub diametru o judecă lucrarea. ADR 0312 §1
  // (v29): și bila, pe orice freză la ușă; unde se poate folosi o judecă lucrarea (`motivFormaPeOperatie`).
  forma: v.optional(v.variant('tip', [
    v.looseObject({
      tip: v.literal('v'), unghi: v.pipe(v.number(), v.finite(), v.minValue(UNGHI_V_MINIM), v.maxValue(UNGHI_V_MAXIM)),
      varf: v.optional(pozitiv(PLAFON.diametruScula)),
    }),
    v.looseObject({ tip: v.literal('bila') }),
    // ADR 0303 §1 (v31): toroidala, cu raza colțului; sub jumătatea diametrului o judecă scula (mai jos).
    v.looseObject({ tip: v.literal('toroidala'), raza: pozitiv(PLAFON.diametruScula) }),
    // ADR 0304 §1 (v32): profilul desenat, punctele [r, h]; linia frântă și capătul la rază le judecă scula (mai jos).
    v.looseObject({
      tip: v.literal('profil'),
      puncte: v.pipe(v.array(v.strictTuple([intre0(PLAFON.diametruScula), intre0(PLAFON.adancimeOperatie)])), v.minLength(2), v.maxLength(PLAFON.puncteProfil)),
    }),
  ])),
  // ADR 0300 §5 (v27): originea copiei din bibliotecă, valorile de lucru și lungimea tăișului; adâncimea peste tăiș o refuză
  // lucrarea.
  biblioteca: v.optional(v.looseObject({
    id: Id, rev: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(PLAFON.revFreza)),
  })),
  regim: v.optional(v.looseObject({
    turatie: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(PLAFON.regimFreza)),
    avans: pozitiv(PLAFON.regimFreza),
    plonjare: pozitiv(PLAFON.regimFreza),
  })),
  tais: v.optional(pozitiv(PLAFON.adancimeOperatie)),
  // ADR 0392 §1 (v42): lungimea liberă (cât iese din mandrină) și diametrul cozii, pentru coliziunea cu mandrina; atingerea o
  // judecă exportul.
  lungimeLibera: v.optional(pozitiv(PLAFON.adancimeOperatie)),
  coada: v.optional(pozitiv(PLAFON.diametruScula)),
}),
// ADR 0303 §1: raza colțului toroidalei e sub jumătatea diametrului (o singură scriere: cât jumătatea lui e o bilă).
v.forward(v.check((s) => s.forma?.tip !== 'toroidala' || s.forma.raza < s.diametru / 2,
  'raza colțului toroidalei trebuie să fie sub jumătatea diametrului (o freză cu raza cât jumătatea lui se scrie ca bilă)'), ['forma', 'raza']),
// ADR 0304 §1: profilul desenat pleacă din (0, 0), cu r strict crescător și h nedescrescător, și se termină la rază (1e-9).
v.forward(v.check((s) => s.forma?.tip !== 'profil' || profilBun(s.forma.puncte, s.diametru),
  'profilul frezei pleacă din (0, 0), cu r strict crescător și h nedescrescător, până la raza ei'), ['forma', 'puncte']));

function profilBun(P: ReadonlyArray<readonly [number, number]>, diametru: number): boolean {
  if (P[0]![0] !== 0 || P[0]![1] !== 0 || Math.abs(P[P.length - 1]![0] - diametru / 2) > 1e-9) return false;
  for (let i = 1; i < P.length; i++) if (!(P[i]![0] > P[i - 1]![0] && P[i]![1] >= P[i - 1]![1])) return false;
  return true;
}

// ADR 0093: frezele de rest (v17), o listă nevidă; potrivirea (mai mică decât freza dinainte, plată, pasul cel mult raza ei) e
// a lucrării.
const SchemaRest = v.pipe(
  v.array(v.looseObject({ scula: SchemaScula, pasLateral: pozitiv(PLAFON.diametruScula / 2) })),
  v.minLength(1), v.maxLength(PLAFON.freziRest),
);

// Urechile (ADR 0028), și punțile dopului decupat din bandă (ADR 0172, v22): câte pe buclă, lățimea, grosimea de la fund.
const SchemaUrechi = v.looseObject({
  numar: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(PLAFON.urechi)),
  latime: pozitiv(PLAFON.latura),
  grosime: pozitiv(PLAFON.grosime),
});

// ADR 0211 (v26): urechile unei operații, cu modul locurilor. Punctele alese (`locuri`) le judecă `problemaUrechi`, pe
// documentul brut: un id de element poate fi `__proto__`, `constructor` sau `prototype` (ADR 0024 §9), iar ieșirea
// validatorului nu are asemenea chei.
const SchemaUrechiOperatie = v.looseObject({
  ...SchemaUrechi.entries,
  mod: v.optional(v.picklist(MODURI_URECHI)),
  locuri: v.optional(v.looseObject({})),
});

/** Zona unei finisări sau degroșări (ADR 0350, „Forma în document (20.1↑f-3)”), cu valorile cerute de felul ei. */
const SchemaZona = v.pipe(
  v.looseObject({
    fel: v.picklist(['dreptunghi', 'vectori', 'contur']),
    x: v.optional(v.pipe(v.number(), v.finite(), v.minValue(-PLAFON.latura), v.maxValue(PLAFON.latura))),
    y: v.optional(v.pipe(v.number(), v.finite(), v.minValue(-PLAFON.latura), v.maxValue(PLAFON.latura))),
    w: v.optional(pozitiv(PLAFON.latura)),
    h: v.optional(pozitiv(PLAFON.latura)),
    unghi: v.optional(v.pipe(v.number(), v.finite(), v.minValue(0), v.ltValue(360))),
    noduri: v.optional(v.pipe(v.array(Id), v.minLength(1), v.maxLength(NODURI_ZONA_MAXIM))),
    distanta: v.optional(v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(PLAFON.adancimeOperatie))),
    margine: v.optional(v.picklist(['centru', 'trece'])),
    inJur: v.optional(v.picklist(['nivel', 'fata'])),
    nivel: v.optional(pozitiv(PLAFON.adancimeOperatie)),
  }),
  v.check((z) => z.fel !== 'dreptunghi' || (z.x !== undefined && z.y !== undefined && z.w !== undefined && z.h !== undefined),
    'zona-dreptunghi cere x, y, w și h'),
  v.check((z) => z.fel !== 'vectori' || z.noduri !== undefined, 'zona-vectori cere nodurile'),
  v.check((z) => z.fel !== 'contur' || z.distanta !== undefined, 'zona-contur cere distanța'),
  v.check((z) => (z.inJur === 'nivel') === (z.nivel !== undefined), 'nivelul zonei vine doar cu inJur: nivel, și invers'),
);

const SchemaOperatieCampuri = v.looseObject({
  id: Id,
  tip: v.picklist(['profil', 'buzunar', 'gaurire', 'vcarve', 'finisare', 'degrosare', 'tesire', 'textura']),
  noduri: v.pipe(v.array(Id), v.minLength(1), v.maxLength(PLAFON.noduriOperatie)),
  scula: SchemaScula,
  latura: v.picklist(['exterior', 'interior', 'pe-linie', 'stanga', 'dreapta']),
  sens: v.picklist(['urcare', 'opozitie']),
  adancime: pozitiv(PLAFON.adancimeOperatie),
  pas: pozitiv(PLAFON.adancimeOperatie),
  urechi: v.nullable(SchemaUrechiOperatie),
  rampa: v.nullable(v.looseObject({ lungime: pozitiv(PLAFON.latura) })),
  intrari: v.nullable(v.looseObject({ raza: pozitiv(PLAFON.latura) })),
  colturi: v.nullable(v.looseObject({ tip: v.picklist(['dog-bone', 't-bone']) })),
  despartire: v.optional(v.boolean()),
  // ADR 0306 §5 (v33): decalarea marginii profilate, în mm, cu semn; potrivirea ei cu freza și cu silueta e a lucrării.
  decalare: v.optional(v.pipe(finit, v.minValue(-PLAFON.diametruScula / 2), v.maxValue(PLAFON.diametruScula / 2))),
  // ADR 0306 §1 (v34): capetele canelurii; potrivirea lor cu operația și cu calea (pe linie, deschisă, rampele care încap) e a
  // lucrării, nu a ușii.
  canelura: v.optional(v.looseObject({
    capete: v.picklist(['drept', 'inceput', 'sfarsit', 'amandoua', 'fus']),
    lungimeRampa: v.optional(pozitiv(PLAFON.latura)),
    forma: v.optional(v.picklist(['liniar', 'lin'])),
  })),
  // ADR 0306 §2 (v35): încrucișările împletite; potrivirea lor cu operația (profilul pe linie, fără rampa intrării și fără
  // despărțirea foii) și refuzurile geometrice (unghiul, încrucișarea triplă, capetele) sunt ale lucrării.
  incrucisari: v.optional(v.looseObject({
    joc: v.pipe(finit, v.minValue(0), v.maxValue(JOC_INCRUCISARI_MAXIM)),
    lungimeRampa: pozitiv(PLAFON.latura),
    forma: v.optional(v.picklist(['liniar', 'lin'])),
    inversate: v.optional(v.pipe(v.array(v.looseObject({ x: finit, y: finit })), v.maxLength(INVERSARI_MAXIME))),
  })),
  // ADR 0306 §3 (v36): teșirea cu profil; forma secțiunii se judecă oriunde apare, potrivirea cu desenul e a lucrării.
  tesire: v.optional(v.looseObject({
    sectiune: v.variant('fel', [
      v.looseObject({ fel: v.literal('v'), unghi: v.pipe(finit, v.gtValue(0), v.ltValue(180)) }),
      v.looseObject({ fel: v.literal('rotund'), raza: pozitiv(PLAFON.latura), spre: v.picklist(['convex', 'concav']) }),
      v.looseObject({
        fel: v.literal('puncte'),
        puncte: v.pipe(
          v.array(v.strictTuple([finit, finit])), v.minLength(2), v.maxLength(PUNCTE_SECTIUNE_MAXIME),
          v.check((p) => p[0]?.[0] === 0 && p[0]?.[1] === 0, 'secțiunea pleacă din [0, 0]: de pe contur, de la față'),
          v.check((p) => p.every((q, k) => k === 0 || (q[0] >= p[k - 1]![0] && q[1] >= p[k - 1]![1])), 'pe secțiune, d și z nu scad'),
        ),
      }),
    ]),
  })),
  // ADR 0306 §4 (v39): perna (Raised Round); potrivirea cu operația (doar pe o teșire) și marginea față de freză sunt ale
  // lucrării.
  perna: v.optional(v.looseObject({
    sens: v.picklist(['ridicat', 'adancit']),
    inaltime: v.picklist(['latime', 'distanta']),
    margine: v.optional(pozitiv(PLAFON.latura)),
  })),
  // ADR 0307 (v41): textura din freză; marginile fiecărei valori aici, potrivirea lor între ele și cu freza e a lucrării.
  textura: v.optional(v.looseObject({
    unghi: v.pipe(finit, v.minValue(-UNGHI_TEXTURA_MAXIM), v.maxValue(UNGHI_TEXTURA_MAXIM)),
    lungimeMin: pozitiv(PLAFON.latura),
    lungimeMax: pozitiv(PLAFON.latura),
    suprapunere: v.pipe(finit, v.minValue(0), v.maxValue(PLAFON.latura)),
    adancimeMin: pozitiv(PLAFON.grosime),
    samanta: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(2 ** 32 - 1)),
    forma: v.picklist(['arc', 'v']),
    margine: v.picklist(['inauntru', 'centru']),
  })),
  // ADR 0069 §1: pasul lateral al buzunarului; potrivirea lui cu freza și cu felul operației e a lucrării, nu a ușii (ca la
  // latura unei căi deschise, ADR 0037 §2).
  pasLateral: v.optional(pozitiv(PLAFON.diametruScula / 2)),
  // ADR 0076: coborârea în buzunar (v12); potrivirea ei (unghiul prea mic, elicea care nu încape) e a lucrării.
  coborare: v.optional(v.variant('fel', [
    v.looseObject({ fel: v.literal('plonjare') }),
    v.looseObject({ fel: v.literal('rampa'), unghi: pozitiv(UNGHI_COBORARE_MAXIM) }),
    v.looseObject({ fel: v.literal('zigzag'), unghi: pozitiv(UNGHI_COBORARE_MAXIM), lungime: pozitiv(PLAFON.latura) }),
    v.looseObject({ fel: v.literal('elice'), unghi: pozitiv(UNGHI_COBORARE_MAXIM), raza: pozitiv(PLAFON.diametruScula) }),
  ])),
  // ADR 0087: retragerea completă a găuririi (v13), un întreg; pe alt fel de operație nu schimbă nimic (o judecă lucrarea).
  retragereCompleta: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(RETRAGERE_COMPLETA_MAXIMA))),
  // ADR 0091: freza dreaptă a fundului plat (v15); potrivirea (doar pe V-carve, plată, pasul cel mult raza ei, alt număr
  // decât V-ul) e a lucrării.
  fundPlat: v.optional(v.looseObject({ scula: SchemaScula, pasLateral: pozitiv(PLAFON.diametruScula / 2), rest: v.optional(SchemaRest) })),
  // ADR 0092: direcția tăieturii pe linie (v16); pe altă latură o refuză lucrarea.
  directie: v.optional(v.picklist(['invers', 'scurt'])),
  // ADR 0093: frezele de rest ale buzunarului (v17); pe alt fel le refuză lucrarea.
  rest: v.optional(SchemaRest),
  // ADR 0094: strategia buzunarului (v18): liniile paralele la unghiul dat, în [0, 180); pe alt fel o refuză lucrarea.
  strategie: v.optional(v.looseObject({ fel: v.literal('paralel'), unghi: v.pipe(v.number(), v.finite(), v.minValue(0), v.ltValue(180)) })),
  // ADR 0133: locul în ordinea de mână (v19); rangurile egale sau lipsă le ordonează lucrarea (ordinea automată între ele).
  rang: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(PLAFON.operatii))),
  // ADR 0170 §1: incrustația (v20), pe orice fel la ușă; potrivirea (doar pe V-carve, freza ascuțită, conul, jocul față de
  // adâncime, felul lemnului din jurul dopului) e a lucrării, ca la celelalte câmpuri ale operației. ADR 0171 §1 (v21): și cu
  // pereți drepți (`fel: 'drept'`), tot pe orice fel la ușă (pe buzunar o cere lucrarea). ADR 0172 (v22): banda dopului în V,
  // un obiect deschis; potrivirea ei (lățimea cea mai mică, placa față de dop și de punți, freza plată) e a lucrării.
  incrustatie: v.optional(v.variant('fel', [
    v.looseObject({
      fel: v.literal('v'),
      joc: pozitiv(PLAFON.adancimeOperatie),
      fierastrau: pozitiv(PLAFON.adancimeOperatie),
      margine: v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(PLAFON.latura)),
      jurDop: v.picklist(['fata', 'banda']),
      banda: v.optional(v.looseObject({
        latime: v.optional(pozitiv(PLAFON.latura)),
        decupare: v.boolean(),
        grosimePlaca: pozitiv(PLAFON.adancimeOperatie),
        freza: v.optional(SchemaScula),
        punti: SchemaUrechi,
      })),
    }),
    v.looseObject({
      fel: v.literal('drept'),
      jocLateral: pozitiv(PLAFON.adancimeOperatie),
      dop: v.picklist(['ridicat', 'decupat']),
      // ADR 0175 (v25): și „pe umăr” (dopul în trepte).
      sprijin: v.picklist(['fund', 'fata', 'umar']),
      joc: pozitiv(PLAFON.adancimeOperatie),
      fierastrau: pozitiv(PLAFON.adancimeOperatie),
      margine: v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(PLAFON.latura)),
      frezeDop: v.optional(SchemaRest),
      // ADR 0174 (v24): punțile dopului decupat, ca urechile; potrivirea (pe buclă, față de placă) e a lucrării.
      punti: v.optional(SchemaUrechi),
      // ADR 0175 (v25): locașul prin foaie și umărul treptei; geometria (d față de adâncime, deschiderea) e a lucrării.
      locas: v.optional(v.picklist(['buzunar', 'gaura'])),
      treapta: v.optional(v.looseObject({
        adancime: pozitiv(PLAFON.adancimeOperatie), latime: pozitiv(PLAFON.latura), spre: v.optional(v.picklist(['interior', 'exterior'])),
      })),
    }),
  ])),
  // ADR 0312 §2 (v29): finisarea reliefului; forma se judecă oriunde apare, pe alt fel îl refuză lucrarea.
  finisare: v.optional(v.looseObject({
    unghi: v.pipe(v.number(), v.finite(), v.minValue(0), v.ltValue(180)),
    nealiniat: v.optional(v.literal(true)),
    margine: v.optional(v.literal('trece')),
    planZero: v.optional(v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(PLAN_ZERO_MAXIM))),
    // Felia 19.1↑l (v45, ADR 0327): podeaua la planul zero.
    podea: v.optional(v.literal('plan-zero')),
  })),
  // ADR 0313 §2 (v30): degroșarea reliefului; forma se judecă oriunde apare, pe alt fel îl refuză lucrarea.
  degrosare: v.optional(v.looseObject({
    adaos: v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(ADAOS_MAXIM)),
    unghi: v.pipe(v.number(), v.finite(), v.minValue(0), v.ltValue(180)),
    margine: v.optional(v.literal('trece')),
    planZero: v.optional(v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(PLAN_ZERO_MAXIM))),
    // Felia 19.1↑l (v45, ADR 0327): podeaua la planul zero.
    podea: v.optional(v.literal('plan-zero')),
  })),
  // ADR 0350, „Forma în document (20.1↑f-3)”: zona finisării sau degroșării; forma se judecă oriunde apare, pe alt fel o
  // refuză lucrarea. Valorile cerute de fiecare fel, mai jos (`SchemaZona`).
  zona: v.optional(v.lazy(() => SchemaZona)),
});
/**
 * ADR 0312 §2: pe o finisare, `finisare` și `pasLateral` sunt cerute; ADR 0313 §2: pe o degroșare, `degrosare` și
 * `pasLateral` (restul felurilor nu le cer).
 */
const SchemaOperatie = v.pipe(
  SchemaOperatieCampuri,
  v.forward(v.check((o) => o.tip !== 'finisare' || o.finisare !== undefined, 'e cerut pe o finisare'), ['finisare']),
  v.forward(v.check((o) => o.tip !== 'finisare' || o.pasLateral !== undefined, 'e cerut pe o finisare'), ['pasLateral']),
  v.forward(v.check((o) => o.tip !== 'degrosare' || o.degrosare !== undefined, 'e cerut pe o degroșare'), ['degrosare']),
  v.forward(v.check((o) => o.tip !== 'degrosare' || o.pasLateral !== undefined, 'e cerut pe o degroșare'), ['pasLateral']),
  v.forward(v.check((o) => o.tip !== 'tesire' || o.tesire !== undefined, 'e cerut pe o teșire'), ['tesire']),
  v.forward(v.check((o) => o.tip !== 'tesire' || o.pasLateral !== undefined, 'e cerut pe o teșire'), ['pasLateral']),
  v.forward(v.check((o) => o.tip !== 'textura' || o.textura !== undefined, 'e cerut pe o textură'), ['textura']),
  v.forward(v.check((o) => o.tip !== 'textura' || o.pasLateral !== undefined, 'e cerut pe o textură'), ['pasLateral']),
);
/** `inaltimeImprimanta` (ADR 0191, 3.6l): opțională, fără schemă nouă (nu schimbă tăierea), ca ghidajele foii. */
const SchemaPiesa = v.looseObject({
  id: Id, nume: Nume, radacina: SchemaNod, operatii: v.array(SchemaOperatie), inaltimeImprimanta: v.optional(pozitiv(PLAFON.grosime)),
});
/** Literele unei plăcuțe (ADR 0210 §7; v23): forma; potrivirea cu piesa și cu valorile o judecă documentul întreg. */
/** Un dicționar (ADR 0024): un obiect, nu o listă; `v.record` singur primește și `[]` (îl copiază într-un obiect), deci întâi forma. */
const dictionar = <T extends v.GenericSchema>(s: T) =>
  v.pipe(v.custom<unknown>((x) => typeof x === 'object' && x !== null && !Array.isArray(x), 'un dicționar, nu o listă'), s);
export const SchemaTextePlacuta = v.looseObject({ continut: v.string(), copii: v.array(SchemaNod), operatii: dictionar(v.record(Id, v.array(Id))) });
const SchemaInstanta = v.looseObject({
  id: Id,
  piesa: Id,
  x: finit,
  y: finit,
  rotire: v.pipe(v.number(), v.finite(), v.minValue(0), v.ltValue(360)),
  campuri: v.optional(dictionar(v.pipe(
    v.record(v.pipe(v.string(), v.maxLength(PLAFON.campCheie)), v.pipe(v.string(), v.maxLength(PLAFON.campLungime))),
    v.check((c) => Object.keys(c).length <= PLAFON.campuri, `cel mult ${PLAFON.campuri} de câmpuri pe instanță`),
  ))),
  texte: v.optional(dictionar(v.record(Id, SchemaTextePlacuta))),
});
/** Ghidajele foii (ADR 0050): opționale, fără schemă nouă (nu schimbă tăierea); plafonul și poziția, ca la instanțe. */
const SchemaGhidaj = v.looseObject({ id: Id, axa: v.picklist(['x', 'y']), poz: coordonata });
/**
 * Imaginile foii (ADR 0272): opționale, fără schemă nouă (nu schimbă tăierea). Amprenta SHA-256 a octeților (păstrați în
 * afara documentului), centrul în plafonul pozițiilor, mărimea în cel al laturii, rotirea ca la instanțe, opacitatea în
 * (0, 1].
 */
const SchemaImagineFoaie = v.looseObject({
  id: Id,
  sursa: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
  nume: Nume,
  x: coordonata,
  y: coordonata,
  latime: pozitiv(PLAFON.latura),
  inaltime: pozitiv(PLAFON.latura),
  rotire: v.pipe(v.number(), v.finite(), v.minValue(0), v.ltValue(360)),
  opacitate: v.pipe(v.number(), v.finite(), v.gtValue(0), v.maxValue(1)),
  vizibila: v.boolean(),
  fixata: v.boolean(),
});
const SchemaFoaie = v.looseObject({
  id: Id,
  nume: Nume,
  // `material` (ADR 0210 §1) nu e judecat aici: în documentele de până la el era un câmp necunoscut al foii, cu orice valoare
  // (oracolul documentului îl generează așa), iar un document valid ieri rămâne valid. Aplicația îl citește doar când e text
  // (`materialFoaie`) și scrie doar text de cel mult 200 de caractere; altceva rămâne neatins.
  stoc: v.looseObject({ latime: pozitiv(PLAFON.latura), inaltime: pozitiv(PLAFON.latura), grosime: pozitiv(PLAFON.grosime) }),
  instante: v.array(SchemaInstanta),
  ghidaje: v.optional(v.pipe(v.array(SchemaGhidaj), v.maxLength(PLAFON.ghidaje, `cel mult ${PLAFON.ghidaje} de ghidaje pe foaie`))),
  imagini: v.optional(v.pipe(v.array(SchemaImagineFoaie), v.maxLength(PLAFON.imagini, `cel mult ${PLAFON.imagini} de imagini pe foaie`))),
});

/**
 * Matricea compusă a fiecărui nod față de rădăcina piesei rămâne finită și mărginită: un lanț de 32 de scalări mari ar
 * da altfel Infinity sau NaN în lume (pe pânză și în CAM). Compunerea e cea din `lume.ts`, de sus în jos.
 */
export function matriciInMargini(p: Piesa): string | null {
  const stiva = [{ nod: p.radacina, m: IDENTITATE }];
  while (stiva.length > 0) {
    const x = stiva.pop();
    if (!x) break;
    const m = compune(x.m, x.nod.matrice);
    const { a, b, c, d, e, f } = m;
    if (![a, b, c, d, e, f].every(Number.isFinite)) return `piesa ${p.id}: matricea compusă a nodului ${x.nod.id} nu e finită`;
    if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) > PLAFON.scara) return `piesa ${p.id}: nodul ${x.nod.id} e scalat peste ${PLAFON.scara}`;
    if (Math.max(Math.abs(e), Math.abs(f)) > PLAFON.translatie) return `piesa ${p.id}: nodul ${x.nod.id} stă la peste ${PLAFON.translatie} mm`;
    // Arcele trec exact doar prin similitudini (ADR 0002): sub o matrice neuniformă, cercul ar fi o elipsă, pe care
    // pânza și CAM-ul nu o desenează încă. Instanța adaugă doar o rotire, deci decide matricea din piesă.
    if (x.nod.tip === 'element' && areArce(x.nod.forma) && !esteSimilitudine(m)) {
      return `piesa ${p.id}: ${x.nod.id} are arce sub o matrice neuniformă (elipsele vin mai târziu)`;
    }
    // Celula reliefului rămâne pătrată (ADR 0310 §1): matricea lui compusă e o similitudine. La fel a modelului 3D (ADR 0350 §1).
    if (x.nod.tip === 'element' && x.nod.forma.tip === 'relief' && !esteSimilitudine(m)) {
      return `piesa ${p.id}: relieful ${x.nod.id} stă sub o matrice care nu e o similitudine (celula trebuie să rămână pătrată)`;
    }
    if (x.nod.tip === 'element' && x.nod.forma.tip === 'model' && !esteSimilitudine(m)) {
      return `piesa ${p.id}: modelul ${x.nod.id} stă sub o matrice care nu e o similitudine (celula trebuie să rămână pătrată)`;
    }
    if (x.nod.tip === 'grup') for (const copil of x.nod.copii) stiva.push({ nod: copil, m });
  }
  return null;
}

/**
 * Problema operațiilor unei piese (ADR 0025), sau null: id-uri unice în piesă, noduri distincte, toate elemente ale ei; o
 * finisare (ADR 0312 §2) și o degroșare (ADR 0313 §2) referă doar reliefuri și modele 3D, o operație de alt fel niciunul (ADR
 * 0310 §1: ea taie contururi), afară de decuparea 3D (v48, ADR 0352): un profil pe dinafară.
 */
function problemaOperatii(p: Piesa, elemente: ReadonlySet<string>, reliefuri: ReadonlySet<string> = new Set(), modele: ReadonlySet<string> = new Set()): string | null {
  const ids = new Set<string>();
  for (const o of p.operatii) {
    if (ids.has(o.id)) return `piesa ${p.id} are două operații cu id-ul ${o.id}`;
    ids.add(o.id);
    if (new Set(o.noduri).size !== o.noduri.length) return `operația ${o.id} din piesa ${p.id} referă un nod de două ori`;
    const lipsa = o.noduri.find((n) => !elemente.has(n));
    if (lipsa !== undefined) return `operația ${o.id} din piesa ${p.id} referă ${lipsa}, care nu e un element al piesei`;
    if (o.tip === 'finisare' || o.tip === 'degrosare') {
      // Pe reliefuri și, din v40 (ADR 0350 §4, felia 20.1↑d), pe modele 3D.
      const felul = o.tip === 'finisare' ? 'finisarea' : 'degroșarea';
      const contur = o.noduri.find((n) => !reliefuri.has(n) && !modele.has(n));
      if (contur !== undefined) return `${felul} ${o.id} din piesa ${p.id} referă ${contur}, care nu e un relief sau un model 3D: ${felul} lucrează doar pe reliefuri și pe modele`;
      continue;
    }
    // Modelul 3D (ADR 0350 §4) și relieful (ADR 0310 §1): pe lângă finisare și degroșare, din v48 (ADR 0352, felia 20.2↑a)
    // doar decuparea 3D, un profil pe dinafară (conturul e silueta lor văzută de sus, socotită de lucrare).
    if (o.tip === 'profil' && o.latura === 'exterior') continue;
    const model = o.noduri.find((n) => modele.has(n));
    if (model !== undefined) return `operația ${o.id} din piesa ${p.id} referă modelul 3D ${model}: doar finisarea, degroșarea și profilul pe dinafară taie un model`;
    const relief = o.noduri.find((n) => reliefuri.has(n));
    if (relief !== undefined) return `operația ${o.id} din piesa ${p.id} referă relieful ${relief}: doar finisarea, degroșarea și profilul pe dinafară taie un relief`;
  }
  return null;
}

/**
 * Judecata literelor plăcuțelor (v23, ADR 0210 §7) stă în `judecataTexte.ts`, adus doar pentru un document cu plăcuțe
 * (ușa de la pornire îl cere înaintea primei randări, ca migrările pentru unul vechi, ADR 0070) și mereu de ușa întreagă
 * (`incarcare.ts`) și de acțiunile care fac litere. Se înregistrează aici când vine; fără el, un document cu plăcuțe nu trece.
 */
let judecataTexte: ((d: Document) => string | null) | null = null;

export function inregistreazaJudecataTexte(judeca: (d: Document) => string | null): void {
  judecataTexte = judeca;
}

/**
 * Judecata cotelor foilor (ADR 0330 §2) stă în `judecataCote.ts`, adusă la fel ca a plăcuțelor: doar pentru un document cu cote
 * la pornire, mereu în ușa întreagă și cu modulul cotelor. Se înregistrează aici când vine; fără ea, un document cu cote nu trece.
 */
let judecataCote: ((d: Document) => string | null) | null = null;

export function inregistreazaJudecataCote(judeca: (d: Document) => string | null): void {
  judecataCote = judeca;
}

/** Ce cere contractul peste forma fiecărui câmp: unicitatea, referințele și plafoanele de ansamblu. */
function problemaDeAnsamblu(d: Document): string | null {
  const piese = new Set<string>();
  for (const p of d.piese) {
    if (piese.has(p.id)) return `două piese au id-ul ${p.id}`;
    const ids = new Set<string>();
    const idsElemente = new Set<string>();
    const reliefuri = new Set<string>();
    const modele = new Set<string>();
    for (const { nod, adancime } of noduriPiesa(p.radacina)) {
      if (adancime > PLAFON.adancime) return `piesa ${p.id} trece de ${PLAFON.adancime} de niveluri`;
      if (ids.has(nod.id)) return `piesa ${p.id} are două noduri cu id-ul ${nod.id}`;
      ids.add(nod.id);
      if (nod.tip === 'element') idsElemente.add(nod.id);
      if (nod.tip === 'element' && nod.forma.tip === 'relief') reliefuri.add(nod.id);
      if (nod.tip === 'element' && nod.forma.tip === 'model') modele.add(nod.id);
    }
    piese.add(p.id);
    const op = problemaOperatii(p, idsElemente, reliefuri, modele);
    if (op) return op;
  }
  const foi = new Set<string>();
  const instante = new Set<string>();
  for (const f of d.foi) {
    if (foi.has(f.id)) return `două foi au id-ul ${f.id}`;
    foi.add(f.id);
    const ghidaje = new Set<string>();
    for (const g of f.ghidaje ?? []) {
      if (ghidaje.has(g.id)) return `două ghidaje ale foii ${f.id} au id-ul ${g.id}`;
      ghidaje.add(g.id);
    }
    const imagini = new Set<string>();
    for (const im of f.imagini ?? []) {
      if (imagini.has(im.id)) return `două imagini ale foii ${f.id} au id-ul ${im.id}`;
      imagini.add(im.id);
    }
    for (const i of f.instante) {
      if (instante.has(i.id)) return `două instanțe au id-ul ${i.id}`;
      instante.add(i.id);
      if (!piese.has(i.piesa)) return `instanța ${i.id} trimite la piesa lipsă ${i.piesa}`;
      if (instantaPreaDeparte(i.x, i.y)) return `instanța ${i.id} stă la peste ${PLAFON.translatie} mm`;
    }
  }
  // Id-urile și referințele sunt în regulă, deci numărătoarea e cea a documentului: aceeași pe care o folosesc acțiunile.
  const plafon = plafonDepasit(numara(d));
  if (plafon) return plafon;
  for (const p of d.piese) {
    const m = matriciInMargini(p);
    if (m) return m;
  }
  return null;
}

/**
 * Literele plăcuțelor (v23), judecate de ușă după schemă (după plafoane: o plăcuță uriașă nu se judecă literă cu literă), pe
 * documentul BRUT, cel pe care îl întoarce: cheile `__proto__`, `constructor` și `prototype` sunt date (ADR 0024 §9), iar
 * ieșirea validatorului nu le are (o plăcuță cu o asemenea cheie n-ar fi fost judecată). Null: n-are plăcuțe, sau trec.
 */
export function problemaTexte(d: Document): string | null {
  if (!d.foi.some((f) => f.instante.some((i) => i.texte !== undefined))) return null;
  return judecataTexte ? judecataTexte(d) : 'documentul are plăcuțe cu litere, iar judecata lor nu e încărcată';
}

/**
 * Cotele foilor (ADR 0330), judecate de ușă după schemă, pe documentul BRUT (ca literele plăcuțelor): fără schemă nouă, o
 * cotă nu schimbă ce se taie. Null: nicio foaie n-are cote (câmpul lipsă sau lista goală), sau trec.
 */
export function problemaCote(d: Document): string | null {
  if (!d.foi.some((f) => Object.hasOwn(f, 'cote') && !(Array.isArray(f['cote']) && f['cote'].length === 0))) return null;
  return judecataCote ? judecataCote(d) : 'documentul are cote, iar judecata lor nu e încărcată';
}

/**
 * Locurile alese ale urechilor (v26, ADR 0211), judecate de ușă după schemă, pe documentul BRUT (ca literele plăcuțelor): doar
 * cu modul „alese”, pe elemente ale operației, cel mult `PLAFON.urechi` pe element, fiecare un punct cu x și y finite, în
 * ±`PLAFON.translatie` (ca vârfurile căilor).
 * Null: niciun loc ales, sau trec.
 */
export function problemaUrechi(d: Document): string | null {
  for (const [i, p] of d.piese.entries()) {
    for (const [j, o] of p.operatii.entries()) {
      const u: unknown = o.urechi;
      if (typeof u !== 'object' || u === null || !Object.hasOwn(u, 'locuri')) continue;
      const cale = `piese.${i}.operatii.${j}.urechi.locuri`;
      const urechi = u as Record<string, unknown>;
      if (urechi['mod'] !== 'alese') return `${cale}: locurile alese ale urechilor cer modul „alese” (operația ${o.id} din piesa ${p.id})`;
      const locuri = urechi['locuri'];
      if (typeof locuri !== 'object' || locuri === null || Array.isArray(locuri)) return `${cale} nu e un obiect`;
      const noduri = new Set(o.noduri);
      for (const k of Object.keys(locuri)) {
        if (!noduri.has(k)) return `${cale}.${k}: ${k} nu e un element al operației ${o.id} (din piesa ${p.id})`;
        const lista: unknown = (locuri as Record<string, unknown>)[k];
        if (!Array.isArray(lista)) return `${cale}.${k} nu e o listă`;
        if (lista.length > PLAFON.urechi) return `${cale}.${k}: peste ${PLAFON.urechi} de urechi alese pe un element`;
        for (const [n, q] of (lista as unknown[]).entries()) {
          const x = typeof q === 'object' && q !== null && !Array.isArray(q) ? (q as Record<string, unknown>)['x'] : undefined;
          const y = typeof q === 'object' && q !== null && !Array.isArray(q) ? (q as Record<string, unknown>)['y'] : undefined;
          if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return `${cale}.${k}.${n} nu e un punct cu x și y finite`;
          if (Math.abs(x) > PLAFON.translatie || Math.abs(y) > PLAFON.translatie) return `${cale}.${k}.${n} iese din ±${PLAFON.translatie} mm`;
        }
      }
    }
  }
  return null;
}

export const SchemaDocument: v.GenericSchema<unknown, Document> = v.pipe(
  v.looseObject({
    schema: v.literal(VERSIUNE_SCHEMA),
    // Cel mult 2⁵², ca reviziile următoare (rev + 1 la fiecare comandă) să rămână întregi siguri (ADR 0155).
    rev: v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(2 ** 52)),
    piese: v.array(SchemaPiesa),
    foi: v.pipe(v.array(SchemaFoaie), v.minLength(1, 'documentul are cel puțin o foaie'), v.maxLength(PLAFON.foi)),
  }),
  v.rawCheck(({ dataset, addIssue }) => {
    if (!dataset.typed) return;
    const p = problemaDeAnsamblu(dataset.value as Document);
    if (p) addIssue({ message: p });
  }),
) as v.GenericSchema<unknown, Document>;

/**
 * O operație care trece de schema curentă: forma și marginile valorilor (adâncimea, pasul, scula). Referințele și unicitatea
 * le judecă documentul întreg, la ușă. O scriere din interfață o cere înainte, ca proiectul salvat să se poată redeschide.
 */
export function operatieInMargini(o: unknown): boolean {
  return v.safeParse(SchemaOperatie, o).success;
}
