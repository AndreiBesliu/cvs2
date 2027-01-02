import { cuTextInAnvelopa } from '../model/anvelopaText.ts';
import { CUTIE_GOALA, uneste, type Cutie } from '../geom/cutie.ts';
import { IDENTITATE, rotatie } from '../geom/matrice.ts';
// Doar tipul: piesa importului o face modulul previzualizării, adus la cerere (`ImportPregatit.piesa`, felia 2.3c-3).
import type { ImportPregatit } from '../io/piesa.ts';
import { instantaPreaDeparte, noduriPiesa, numara, operatieImplicita, PLAFON, plafonDepasit, type Cota, type Document, type Foaie, type FormaDoc, type Ghidaj, type ImagineFoaie, type Instanta, type Nod, type Numaratoare, type Operatie, type Piesa, type Stoc, type TextePlacuta, VERSIUNE_SCHEMA } from '../model/document.ts';
import type { Actiune, RezultatActiune } from './actiuni.ts';
import { is } from 'valibot';
import { operatieInMargini, problemaCote, SchemaDocument } from '../model/schemaDocument.ts';
import { adancimeDeschise } from '../io/adancime.ts';
import { operatiiPlacutei } from '../io/placuteOperatii.ts';
import type { RezultatPlacuta } from '../text/placute.ts';
import { cutieElement } from '../model/forme.ts';
import { jsonCanonic } from '../model/jsonCanonic.ts';
import { executa, type Comanda, type Degrupata, type Istoric } from '../model/jurnal.ts';
import '../model/jurnalDegrupare.ts';
import { comenziLipire, fragmentDin, plicDin } from '../model/clipboard.ts';
import { incarcaCurent } from '../model/usaCurenta.ts';
import { citestePlic, MARCAJ, marcheazaSistemul, scriePlic } from '../app/clipboardTinut.ts';
import { cuRangulPiesei } from '../model/ordine.ts';
import { operatiiPentruRol, type Rol } from '../model/rol.ts';
import { operatiiPentruRolPersonal, rolNumerotat, type RolPersonal } from '../model/rolPersonal.ts';
import { partiDegrupare } from '../model/degrupare.ts';
import { grupDin, type ParteGrupata } from '../model/grupare.ts';
import { comenziGrupuriPanouri } from '../model/grupuriPanouri.ts';
import { comenziTaiePiesa, desprindeSiConverteste, desprindeSiTaie, desprinse } from '../model/taiereSurori.ts';
import { placutaCoapta } from '../model/placute.ts';
import { blocText } from '../model/blocText.ts';
// Judecata literelor plăcuțelor (v23) se înregistrează în ușă la import: acțiunile o cer pe documentul de după.
import { judecaTexte } from '../model/judecataTexte.ts';
import { transforma } from '../model/transformare.ts';
import { elementeFoaie, elementeInstanta } from '../model/lume.ts';
import { copiiRetea, instantaCopiei, motivRetea, type Retea } from '../model/retea.ts';
import { copiiPeCurba } from '../model/curba.ts';
import { t, type CheieSimpla } from '../i18n/t.ts';
// Motivele planșelor (ADR 0210) stau în mesajele editorului, nu în pachetul de pornire: le dă doar calculul acesta, deci el
// și le cere la evaluare. Ferestrele care îl aduc (editorul, panoul, exportul, importul, așezarea) așteaptă mesajele cerute
// înainte de randare (`cuMesaje`), deci un motiv nu se arată niciodată fără textul lui.
import '../i18n/editare.ts';
import { indexFoaieActiva } from '../model/foi.ts';
import { comenziCoteMutate } from '../model/coteMutate.ts';
import { comandaCoteCopiate } from '../model/coteCopiate.ts';
import { comandaEticheta, comandaFoaieNoua, comandaMutaFoaie, comandaStergeFoaie, comenziMutaPeFoaie, idFoaieNoua } from '../model/foiComenzi.ts';
import {
  comandaDuplicareLegata, comenziCopii, comenziDesprinde, folosiri as folosiriPieselor, INCA_MAXIM, instantePiesei, planCopii,
} from '../model/pieseLegate.ts';
import { aplica } from '../geom/matrice.ts';
import { comenziAsezare, distantaPropusa, planAsezare, type OptiuniAsezare } from '../model/asezare.ts';
import { coteCopiate } from '../model/cote.ts';
import { optiuniTinute } from '../app/asezareTinuta.ts';
import { comenziGhilotina, planGhilotina, type MotivGhilotina } from '../model/ghilotina.ts';
import { alegereTinuta, type AlegereGrupare } from './grupareSurori.ts';
import {
  alesePreaDeparte, copieArbore, foaieCtx, foaieCurenta, idImagineNoua, idNou, incape, inregistreazaCalcul, pas, scrie,
  sculaFoii,
  type CalculDocument, type CerereText, type ContextDocument, type ConversieCalculata, type FormaNoua, type ReparatieCalculata,
  type TaiereCalculata,
} from './actiuniDocument.ts';

/*
 * Folosite doar de calculul de aici (Ctrl+D, lipirea, duplicarea foii, importul): stau aici, nu în registrul din pornire
 * (`actiuniDocument.ts`), mutate neschimbate (felia 28.9↑g-4).
 */

/** Copia făcută cu Ctrl+D stă la 20 mm la dreapta și 20 mm mai jos (ADR 0024, ca în prototip). */
export const DECALAJ_COPIE = { dx: 20, dy: -20 } as const;

/** Cât adaugă o copie separată a fiecărei instanțe alese: piesa ei întreagă, cu operațiile ei, și o instanță. */
export function cresteCopia(doc: Document, selectie: readonly string[], idFoaie: string | undefined): Numaratoare {
  const alese = new Set(selectie);
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const plus = { noduri: 0, instante: 0, elementeLume: 0, operatii: 0, taieturi: 0, varfuri: 0, varfuriLume: 0 };
  for (const i of foaieCurenta(doc, idFoaie).instante) {
    const p = alese.has(i.id) ? piese.get(i.piesa) : undefined;
    if (!p) continue;
    const noduri = noduriPiesa(p.radacina);
    plus.noduri += noduri.length;
    plus.instante += 1;
    plus.elementeLume += noduri.filter((x) => x.nod.tip === 'element').length;
    plus.operatii += p.operatii.length;
    plus.taieturi += p.operatii.reduce((s, o) => s + o.noduri.length, 0);
    // Vârfurile căilor (ADR 0034): copia are piesa ei, deci le adaugă și în piese, și în lume.
    const varfuri = noduri.reduce((s, x) => s + (x.nod.tip === 'element' && x.nod.forma.tip === 'cale' ? x.nod.forma.varfuri.length : 0), 0);
    plus.varfuri += varfuri;
    plus.varfuriLume += varfuri;
  }
  return plus;
}

export function istoricDin(doc: Document): Istoric {
  return { doc, trecut: [], viitor: [] };
}

/**
 * Calculul acțiunilor documentului pornite doar de ferestre și de panou (`actiuniDocument.ts`, `laCerere`): importul
 * (ADR 0035 §8), operațiile din dialogul de export (ADR 0025), poziția, rotirea și foaia din panou (ADR 0038 §4). Nu stă în
 * pachetul de pornire: îl importă static ferestrele care dau aceste acțiuni (`ExportConectat`, `ImportConectat`,
 * `PanouProprietati`), iar modulul se înregistrează în registrul documentului la evaluare (starea lui globală, ca
 * dicționarele de mesaje). `activa` repetă gărzile ieftine din registru, apoi judecă; textul lor e cel de dinainte de mutare.
 */

/**
 * Comanda unui import (ADR 0035 §8): piesa și instanța ei, într-un singur pas; cu piesele aduse împreună (culorile unei
 * imagini, ADR 0221 §6), toate în același pas, fiecare la locul ei din pagină (lăsate pe planșă, centrul cutiei lor comune
 * cade în punctul lăsat). Documentul de după trebuie să treacă de plafoane și de ușa documentului întreagă: ce intră prin
 * import se și redeschide. Ținută pe (document, import): `activa` și `ruleaza` cer aceeași judecată. Piesa o face
 * constructorul adus cu importul, cu freza și grosimea foii curente (adâncimea căilor deschise, ADR 0037 §11). Cu imaginea
 * păstrată pe foaie (ADR 0272), ea vine în același pas, mutată cu desenul (exact sub vectorii ei), cu primul id liber.
 */
type ComandaImport =
  | { readonly ok: true; readonly comanda: Comanda; readonly ids: readonly string[] }
  | { readonly ok: false; readonly motiv: 'motiv.plafon' | 'motiv.import-refuzat' };
type Loc = { readonly x: number; readonly y: number } | null;
let ultimulImport: {
  doc: Document; pregatit: ImportPregatit; la: Loc; foaie: string | undefined; imagine: ImagineFoaie | null; rez: ComandaImport;
} | null = null;
function comandaImport(doc: Document, pregatit: ImportPregatit, la: Loc, idFoaie: string | undefined, imagine: ImagineFoaie | null = null): ComandaImport {
  const acelasiLoc = (a: Loc, b: Loc): boolean => (a === null || b === null ? a === b : a.x === b.x && a.y === b.y);
  if (ultimulImport && ultimulImport.doc === doc && ultimulImport.pregatit === pregatit && acelasiLoc(ultimulImport.la, la)
    && ultimulImport.foaie === idFoaie && ultimulImport.imagine === imagine) return ultimulImport.rez;
  const scula = sculaFoii(doc, idFoaie);
  const foaie = foaieCurenta(doc, idFoaie);
  const ocupate = new Set<string>();
  const puse = [pregatit, ...(pregatit.impreuna ?? [])].map((p) => {
    const id = idNou(doc, ocupate);
    ocupate.add(id);
    return { id, p, pus: p.piesa(id, { ...(scula ? { scula } : {}), grosime: foaie.stoc.grosime }) };
  });
  // Lăsat pe planșă: centrul cutiei desenelor în punctul lăsat; altfel, locul din pagina fișierului.
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const { pus } of puse) { x0 = Math.min(x0, pus.x); y0 = Math.min(y0, pus.y); x1 = Math.max(x1, pus.x + pus.latime); y1 = Math.max(y1, pus.y + pus.inaltime); }
  const dx = la ? la.x - (x0 + x1) / 2 : 0, dy = la ? la.y - (y0 + y1) / 2 : 0;
  // Trasat din imaginea de pe foaie (ADR 0272 §7): pagina, rotită și pusă peste imagine; punctul lăsat nu contează.
  const pe = pregatit.peImagine;
  const loc = (x: number, y: number): { readonly x: number; readonly y: number; readonly rotire: number } => {
    if (!pe) return { x: x + dx, y: y + dy, rotire: 0 };
    const q = aplica(rotatie(pe.rotire), { x: x - pe.cx, y: y - pe.cy });
    return { x: pe.x + q.x, y: pe.y + q.y, rotire: pe.rotire };
  };
  let varfuri = 0, elemente = 0, operatii = 0;
  for (const { p, pus } of puse) { varfuri += p.cai.reduce((s, c) => s + c.varfuri.length, 0); elemente += p.cai.length; operatii += pus.piesa.operatii.length; }
  let rez: ComandaImport;
  if (!incape(doc, { noduri: elemente + puse.length, instante: puse.length, elementeLume: elemente, operatii, taieturi: elemente, varfuri, varfuriLume: varfuri })) {
    rez = { ok: false, motiv: 'motiv.plafon' };
  } else {
    const comenzi = puse.map(({ id, pus }, i): Comanda => ({
      tip: 'adauga', foaie: foaie.id, instanta: { id, piesa: id, ...loc(pus.x, pus.y) }, pozitie: foaie.instante.length + i,
      piesa: { piesa: pus.piesa, pozitie: doc.piese.length + i },
    }));
    if (imagine) {
      const vechi = foaie.imagini ?? [];
      comenzi.push({ tip: 'inlocuieste-imagini', foaie: foaie.id, vechi, nou: [...vechi, { ...imagine, id: idImagineNoua(vechi), x: imagine.x + dx, y: imagine.y + dy }] });
    }
    const comanda = pas(comenzi) as Comanda;
    rez = pregatit.treceDeUsa(executa(istoricDin(doc), comanda).doc) ? { ok: true, comanda, ids: puse.map((q) => q.id) } : { ok: false, motiv: 'motiv.import-refuzat' };
  }
  ultimulImport = { doc, pregatit, la, foaie: idFoaie, imagine, rez };
  return rez;
}

/**
 * Dialogul schimbă doar valorile operațiilor existente: aceleași operații, în aceeași ordine, pe aceleași noduri. Așa
 * referințele, unicitatea și plafoanele rămân cum le-a lăsat ușa; valorile noi trebuie doar să fie în marginile schemei.
 * Felul operației e o valoare (ADR 0069 §7): un profil devine buzunar și invers, cu ce cere schema pe fiecare.
 */
function operatiiAcceptate(doc: Document, noi: ReadonlyMap<string, readonly Operatie[]>): boolean {
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  for (const [id, operatii] of noi) {
    const vechi = piese.get(id)?.operatii;
    if (!vechi || vechi.length !== operatii.length) return false;
    for (const [k, o] of operatii.entries()) {
      const v = vechi[k];
      if (!v || o.id !== v.id || o.noduri.length !== v.noduri.length || o.noduri.some((n, j) => n !== v.noduri[j])) return false;
      if (!operatieInMargini(o)) return false;
    }
  }
  return true;
}

/** Cutia elementelor instanțelor alese, în lume (mm ai foii), sau null fără niciun element. */
function cutieAlese(doc: Document, alese: ReadonlySet<string>, indexFoaie: number): Cutie | null {
  let k: Cutie | null = null;
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (!alese.has(e.instanta)) continue;
    const c = cutieElement(e);
    k = k ? uneste(k, c) : c;
  }
  return k;
}

/** Sub atât (mm), o deplasare nu e o mutare: de șase ordine sub rezoluția postului, doar zgomotul aritmeticii (ADR 0038 §5). */
const PRAG_MUTARE = 1e-9;

/**
 * Deplasarea care duce colțul stânga-jos al cutiei selecției în poziția cerută (doar pe axele scrise), sau motivul.
 * Colțul e derivat din geometrie (`x + t`), deci poate ateriza la câțiva ulp de valoarea scrisă (3,577 → 3,576999999999998;
 * la o formă rotită, valoarea exactă adesea nici nu există); panoul îl arată rotunjit (`valoareDerivata`), iar o deplasare
 * sub `PRAG_MUTARE` e zero: reconfirmarea aceleiași valori nu e o comandă (recenzia 2.8e, F2).
 */
function deplasarePozitie(ctx: ContextDocument): { readonly dx: number; readonly dy: number } | 'motiv.valoare-invalida' | 'motiv.nicio-selectie' {
  const p = ctx.pozitieNoua?.() ?? {};
  if ((p.x !== undefined && !Number.isFinite(p.x)) || (p.y !== undefined && !Number.isFinite(p.y))) return 'motiv.valoare-invalida';
  const doc = ctx.istoric().doc;
  const k = cutieAlese(doc, new Set(ctx.selectie()), indexFoaieActiva(doc, ctx.foaie?.()));
  if (!k) return 'motiv.nicio-selectie';
  const prag = (d: number): number => (Math.abs(d) < PRAG_MUTARE ? 0 : d);
  return { dx: prag(p.x === undefined ? 0 : p.x - k.minX), dy: prag(p.y === undefined ? 0 : p.y - k.minY) };
}

/** Unghiul în [0, 360): un unghi deja acolo rămâne exact cum e (ca la `rotatie`); 360 − ε rotunjit la 360 devine 0. */
export function rotireNormalizata(r: number): number {
  if (r >= 0 && r < 360) return r === 0 ? 0 : r;
  const n = ((r % 360) + 360) % 360;
  return n >= 360 || n === 0 ? 0 : n;
}

/**
 * Instanța rotită la `rotire`, cu centrul cutiei piesei ținut pe loc (ADR 0038 §4): cu matricea T(x, y)·R(r), centrul c
 * al piesei ajunge în R(r)·c + (x, y), deci originea nouă e (x, y) + R(r₀)·c − R(r₁)·c.
 */
function instantaRotita(doc: Document, i: Instanta, rotire: number): Instanta {
  const p = doc.piese.find((x) => x.id === i.piesa);
  let k: Cutie | null = null;
  for (const e of p ? elementeInstanta(p.radacina, i, IDENTITATE) : []) {
    const c = cutieElement(e);
    k = k ? uneste(k, c) : c;
  }
  if (!k) return { ...i, rotire };
  const cx = (k.minX + k.maxX) / 2, cy = (k.minY + k.maxY) / 2;
  const r0 = rotatie(i.rotire), r1 = rotatie(rotire);
  return {
    ...i,
    x: i.x + (r0.a * cx + r0.c * cy) - (r1.a * cx + r1.c * cy),
    y: i.y + (r0.b * cx + r0.d * cy) - (r1.b * cx + r1.d * cy),
    rotire,
  };
}

/** Materialul nou al foii, cu mărimile nescrise păstrate, sau motivul: în plafoanele schemei (ADR 0024), strict pozitive. */
function stocCerut(ctx: ContextDocument): Stoc | 'motiv.foaie-invalida' {
  const vechi = foaieCtx(ctx).stoc;
  const n = ctx.stocNou?.() ?? {};
  const bun = (x: number | undefined, max: number): boolean => x === undefined || (Number.isFinite(x) && x > 0 && x <= max);
  if (!bun(n.latime, PLAFON.latura) || !bun(n.inaltime, PLAFON.latura) || !bun(n.grosime, PLAFON.grosime)) return 'motiv.foaie-invalida';
  return { ...vechi, latime: n.latime ?? vechi.latime, inaltime: n.inaltime ?? vechi.inaltime, grosime: n.grosime ?? vechi.grosime };
}

/**
 * Copierea în rețea (ADR 0061): copiile selecției, fiecare cu piesa ei (independente, ca la Duplică), sau motivul pentru care
 * nu se poate. Verdictul e comun acțiunii și panoului din extensia barei (care îl arată sub câmpuri).
 */
function copiiPentru(doc: Document, selectie: readonly string[], r: Retea, idFoaie: string | undefined): { readonly copii: ReturnType<typeof copiiRetea>; readonly instante: Instanta[] } {
  const k = indexFoaieActiva(doc, idFoaie);
  // Pe curbă (ADR 0066): locurile vin din curbă, iar curba nu se copiază.
  if (r.fel === 'curba') {
    const c = copiiPeCurba(doc, k, selectie, r);
    return typeof c === 'string' ? { copii: [], instante: [] } : c;
  }
  const alese = new Set(selectie);
  const cutii = elementeFoaie(doc, k).filter((e) => alese.has(e.instanta)).map((e) => cutieElement(e));
  const cutie = cutii.reduce(uneste, CUTIE_GOALA);
  return { copii: cutii.length > 0 ? copiiRetea(cutie, r) : [], instante: foaieCurenta(doc, idFoaie).instante.filter((i) => alese.has(i.id)) };
}

export function motivCopiereRetea(doc: Document, selectie: readonly string[], r: Retea, doarCitire: boolean, idFoaie?: string): CheieSimpla | null {
  if (selectie.length === 0 || !foaieCurenta(doc, idFoaie).instante.some((i) => selectie.includes(i.id))) return 'motiv.nicio-selectie';
  if (doarCitire) return 'motiv.doar-citire';
  if (motivRetea(r)) return 'motiv.nimic-ales';
  const { copii, instante } = copiiPentru(doc, selectie, r, idFoaie);
  if (copii.length === 0) return 'motiv.nicio-selectie';
  const una = cresteCopia(doc, selectie, idFoaie);
  const toate = Object.fromEntries(Object.entries(una).map(([k, v]) => [k, v * copii.length])) as typeof una;
  if (!incape(doc, toate)) return 'motiv.plafon';
  for (const k of copii) for (const i of instante) {
    const p = instantaCopiei(i, k);
    if (instantaPreaDeparte(p.x, p.y)) return 'motiv.prea-departe';
  }
  return null;
}

/**
 * Comanda unui text (ADR 0105 §5): o piesă nouă cu instanța ei în ancoră, sau piesa editată în locul celei vechi (același
 * id, aceeași instanță), într-un singur pas. Se editează doar un bloc de text valid (contururile neschimbate de altceva), al
 * unei piese folosite de o singură instanță. Documentul de după trece de ușa întreagă. Ținută pe (document, cerere).
 */
type ComandaText = { readonly ok: true; readonly comanda: Comanda; readonly id: string } | { readonly ok: false; readonly motiv: CheieSimpla };
const MOTIV_TEXT = { gol: 'motiv.text-gol', includeri: 'motiv.text-includeri', plafon: 'motiv.plafon' } as const;
/** Refuzurile ghilotinei (ADR 0308 §2), cu textele lor din mesajele editării. */
const MOTIV_GHILOTINA: Readonly<Record<MotivGhilotina, CheieSimpla>> = {
  nimic: 'motiv.nicio-selectie', forma: 'motiv.ghilotina-forma', freze: 'motiv.ghilotina-freze', adancime: 'motiv.ghilotina-adancime',
  urechi: 'motiv.ghilotina-urechi', legata: 'motiv.ghilotina-legata', distanta: 'motiv.ghilotina-distanta', ghilotina: 'motiv.ghilotina-drepte',
};
/** De ce o plăcuță nu se poate reface cu textul nou al șablonului (ADR 0210 §4). */
const MOTIV_PLACUTA = {
  font: 'editare.text.placute.font', aldin: 'editare.text.placute.aldin', caseta: 'editare.text.placute.caseta',
  curba: 'editare.text.placute.curba', anvelopa: 'editare.text.placute.anvelopa', includeri: 'editare.text.placute.includeri',
} as const;

/**
 * Motivul unui document de după refuzat de ușă: de schemele lui (cel dat), sau de judecata literelor plăcuțelor (ADR 0210
 * §7: o schimbare a șablonului care le-ar strica, `judecataTexte.ts`), pe documentul brut, ca ușa. Null: documentul trece.
 */
export function motivDupa(dupa: Document, altfel: CheieSimpla): CheieSimpla | null {
  const brut = JSON.parse(JSON.stringify(dupa)) as Document;
  if (!is(SchemaDocument, brut)) return altfel;
  return judecaTexte(brut) === null ? null : 'motiv.placute';
}

/**
 * Plăcuțele piesei `nou` (pe toate foile) cu operațiile ei noi mutate pe literele lor (ADR 0210 §4, `operatiiPlacutei`): o
 * comandă pe plăcuța care se schimbă. Null: imbricarea literelor unei plăcuțe trece de plafonul ei.
 */
function placuteCuOperatiile(doc: Document, nou: Piesa): Comanda[] | null {
  const comenzi: Comanda[] = [];
  for (const x of instantePiesei(doc, nou.id)) {
    const texte = x.instanta.texte;
    const f = doc.foi[x.foaie];
    if (!texte || !f) continue;
    const noi: Record<string, TextePlacuta> = {};
    for (const [g, t] of Object.entries(texte)) {
      const operatii = operatiiPlacutei(nou, g, t.copii);
      if (!operatii) return null;
      noi[g] = { ...t, operatii };
    }
    if (jsonCanonic(noi) !== jsonCanonic(texte)) comenzi.push({ tip: 'inlocuieste-instanta', foaie: f.id, vechi: x.instanta, nou: { ...x.instanta, texte: noi } });
  }
  return comenzi;
}

/**
 * Piesa `vechi` înlocuită de `nou`, cu literele fiecărei plăcuțe a ei refăcute din piesa nouă (ADR 0210 §4), pe orice foaie,
 * în același pas; motivul, dacă o plăcuță nu se poate reface (sau lipsesc literele noi: `motiv.placute`).
 */
function cuPlacuteleRefacute(
  doc: Document, vechi: Piesa, nou: Piesa, texte: ((nou: Piesa, valori: Readonly<Record<string, string>>) => RezultatPlacuta) | undefined,
): Comanda[] | CheieSimpla {
  const comenzi: Comanda[] = [{ tip: 'inlocuieste-piesa', vechi, nou }];
  for (const x of instantePiesei(doc, vechi.id)) {
    if (!x.instanta.texte) continue;
    if (!texte) return 'motiv.placute';
    const t = texte(nou, x.instanta.campuri ?? {});
    if (!t.ok) return MOTIV_PLACUTA[t.motiv];
    const f = doc.foi[x.foaie];
    if (f) comenzi.push({ tip: 'inlocuieste-instanta', foaie: f.id, vechi: x.instanta, nou: cuValorile(x.instanta, t.campuri, t.texte) });
  }
  return comenzi;
}

/** Instanța cu valorile și literele noi ale unei plăcuțe; fără litere (piesa nu mai e un șablon), doar cu valorile. */
function cuValorile(i: Instanta, campuri: Readonly<Record<string, string>>, texte: Readonly<Record<string, TextePlacuta>> | undefined): Instanta {
  const { texte: _texte, campuri: _campuri, ...rest } = i;
  return { ...rest, ...(Object.keys(campuri).length > 0 ? { campuri: { ...campuri } } : {}), ...(texte ? { texte: structuredClone(texte) } : {}) };
}
let ultimulText: { doc: Document; cerere: CerereText; foaie: string | undefined; rez: ComandaText } | null = null;
export function comandaText(doc: Document, cerere: CerereText, idFoaie?: string): ComandaText {
  if (ultimulText && ultimulText.doc === doc && ultimulText.cerere === cerere && ultimulText.foaie === idFoaie) return ultimulText.rez;
  const rez = judecaTextul(doc, cerere, idFoaie);
  ultimulText = { doc, cerere, foaie: idFoaie, rez };
  return rez;
}

function judecaTextul(doc: Document, c: CerereText, idFoaie: string | undefined): ComandaText {
  const foaie = foaieCurenta(doc, idFoaie);
  let comanda: Comanda;
  let id: string;
  if (c.fel === 'nou') {
    if (instantaPreaDeparte(c.loc.x, c.loc.y)) return { ok: false, motiv: 'motiv.prea-departe' };
    id = idNou(doc);
    const r = c.piesa(id, sculaFoii(doc, idFoaie), foaie.stoc.grosime);
    if (!r.ok) return { ok: false, motiv: MOTIV_TEXT[r.motiv] };
    comanda = {
      tip: 'adauga', foaie: foaie.id, instanta: { id, piesa: id, x: c.loc.x, y: c.loc.y, rotire: 0 }, pozitie: foaie.instante.length,
      piesa: { piesa: r.piesa, pozitie: doc.piese.length },
    };
  } else if (c.fel === 'sablon') {
    // Textul șablonului schimbat din fereastra CSV: piesa nouă e făcută pe cea de acum; plăcuțele ei se refac în același pas.
    const inst = foaie.instante.find((i) => i.id === c.instanta);
    const vechi = inst ? doc.piese.find((x) => x.id === inst.piesa) : undefined;
    if (!inst || !vechi) return { ok: false, motiv: 'motiv.nimic-ales' };
    if (vechi !== c.piesa || c.nou.id !== vechi.id) return { ok: false, motiv: 'motiv.placute' };
    id = inst.id;
    const comenzi = cuPlacuteleRefacute(doc, vechi, c.nou, c.texte);
    if (typeof comenzi === 'string') return { ok: false, motiv: comenzi };
    comanda = comenzi.length === 1 ? comenzi[0]! : { tip: 'lot', comenzi };
  } else if (c.fel === 'placute') {
    // Plăcuțele din CSV: primul rând pe instanța aleasă, restul instanțe noi ale piesei la capătul foii; apoi toate așezate pe
    // foi (ADR 0210 §3), cu vărsarea pe foile următoare goale și pe foi noi, într-un singur pas.
    const inst = foaie.instante.find((i) => i.id === c.instanta);
    const p = inst ? doc.piese.find((x) => x.id === inst.piesa) : undefined;
    const [primul, ...rest] = c.randuri;
    if (!inst || !p || !primul) return { ok: false, motiv: 'motiv.nimic-ales' };
    if (p !== c.piesa) return { ok: false, motiv: 'motiv.placute' };
    if ((folosiriPieselor(doc).get(p.id) ?? 0) + rest.length > INCA_MAXIM) return { ok: false, motiv: 'motiv.inca-total' };
    const comenzi: Comanda[] = [{ tip: 'inlocuieste-instanta', foaie: foaie.id, vechi: inst, nou: cuValorile(inst, primul.campuri, primul.texte) }];
    const { campuri: _campuri, texte: _texte, ...baza } = inst;
    const ocupate = new Set<string>();
    const ids = [inst.id];
    for (const [k, r] of rest.entries()) {
      const nid = idNou(doc, ocupate);
      ocupate.add(nid);
      ids.push(nid);
      comenzi.push({ tip: 'adauga', foaie: foaie.id, instanta: cuValorile({ ...structuredClone(baza), id: nid }, r.campuri, r.texte), pozitie: foaie.instante.length + k });
    }
    const intermediar = executa(istoricDin(doc), { tip: 'lot', comenzi }).doc;
    const plan = planAsezare(intermediar, ids, foaie.id, c.asezare);
    if (!plan.ok) return { ok: false, motiv: plan.motiv === 'distanta' ? 'motiv.aseaza-distanta' : plan.motiv === 'valori' ? 'motiv.aseaza-valori' : 'motiv.nimic-ales' };
    if (doc.foi.length + plan.foiNoi > PLAFON.foi) return { ok: false, motiv: 'motiv.plafon' };
    comenzi.push(...comenziAsezare(intermediar, foaie.id, plan));
    id = inst.id;
    comanda = { tip: 'lot', comenzi };
  } else if (c.fel === 'placuta') {
    // Valorile unei plăcuțe (ADR 0210 §4): literele făcute pe piesa de acum; una schimbată între timp le-ar face greșite.
    const inst = foaie.instante.find((i) => i.id === c.instanta);
    const p = inst ? doc.piese.find((x) => x.id === inst.piesa) : undefined;
    if (!inst || !p) return { ok: false, motiv: 'motiv.nimic-ales' };
    if (p !== c.piesa) return { ok: false, motiv: 'motiv.placute' };
    const nou = cuValorile(inst, c.campuri, c.texte);
    if (jsonCanonic(nou) === jsonCanonic(inst)) return { ok: false, motiv: 'motiv.nimic-ales' };
    id = inst.id;
    comanda = { tip: 'inlocuieste-instanta', foaie: foaie.id, vechi: inst, nou };
  } else {
    const inst = foaie.instante.find((i) => i.id === c.instanta);
    const vechi = inst ? doc.piese.find((p) => p.id === inst.piesa) : undefined;
    if (!inst || !vechi) return { ok: false, motiv: 'motiv.nimic-ales' };
    // Textul editat: piesa întreagă, sau grupul unui text dintr-un șablon cu ramă (ADR 0210 §4); unul devenit vectori, refuz.
    const g = c.grup === undefined ? vechi.radacina : noduriPiesa(vechi.radacina).find((x) => x.nod.id === c.grup)?.nod;
    if (!g || !blocText(g)) return { ok: false, motiv: 'motiv.text-vectori' };
    const r = c.piesa(vechi, foaie.stoc.grosime);
    if (!r.ok) return { ok: false, motiv: MOTIV_TEXT[r.motiv] };
    id = inst.id;
    const comenzi = cuPlacuteleRefacute(doc, vechi, r.piesa, c.texte);
    if (typeof comenzi === 'string') return { ok: false, motiv: comenzi };
    comanda = comenzi.length === 1 ? comenzi[0]! : { tip: 'lot', comenzi };
  }
  const dupa = executa(istoricDin(doc), comanda).doc;
  const motiv = motivDupa(dupa, 'motiv.plafon');
  return motiv === null ? { ok: true, comanda, id } : { ok: false, motiv };
}

/**
 * Clipboardul (ADR 0254 §3, felia 28.2↑-1): Copiază ține fragmentul pieselor alese (`clipboardTinut.ts`) și pune marcajul în
 * clipboardul sistemului (din Ctrl+C, evenimentul `copy` îl pune după ce acțiunea a reușit, cu același text). Dacă browserul
 * nu ține plicul (stocarea plină sau oprită), refuzul, fără marcaj (felia 28.2↑-8).
 */
function copiaza(ctx: ContextDocument): RezultatActiune {
  const doc = ctx.istoric().doc;
  const plic = fragmentDin(doc, foaieCtx(ctx, doc).id, new Set(ctx.selectie()));
  if (!plic) return { ok: false, motiv: 'motiv.nicio-selectie' };
  if (!scriePlic(JSON.stringify(plic))) return { ok: false, motiv: 'motiv.clipboard-netinut' };
  marcheazaSistemul(`${MARCAJ}${t('clipboard.piese', { n: plic.piese })}`);
  return { ok: true };
}

/**
 * Ce s-ar lipi pe foaia activă: comanda, într-un pas, cu id-urile noi, sau motivul. Fragmentul trece prin ușa documentului
 * curent; unul de altă versiune (copiat înaintea unei actualizări) se refuză, cu motivul lui: se copiază din nou.
 */
function lipire(ctx: ContextDocument, peLoc: boolean): { readonly ok: true; readonly comanda: Comanda; readonly ids: readonly string[] } | { readonly ok: false; readonly motiv: CheieSimpla } {
  const plic = plicDin(citestePlic());
  if (!plic) return { ok: false, motiv: 'motiv.clipboard-gol' };
  let brut: unknown;
  try {
    brut = JSON.parse(plic.fragment);
  } catch {
    return { ok: false, motiv: 'motiv.clipboard-stricat' };
  }
  // Un plic dintr-o versiune mai nouă a aplicației (altă filă, deja actualizată): reîncărcarea o aduce și aici.
  const schema = typeof brut === 'object' && brut !== null ? (brut as { readonly schema?: unknown }).schema : undefined;
  if (typeof schema === 'number' && Number.isInteger(schema) && schema > VERSIUNE_SCHEMA) return { ok: false, motiv: 'motiv.clipboard-mai-noua' };
  const r = incarcaCurent(brut);
  if (r === null) return { ok: false, motiv: 'motiv.clipboard-versiune' };
  if (!r.ok) return { ok: false, motiv: 'motiv.clipboard-stricat' };
  const doc = ctx.istoric().doc;
  const { comenzi, ids } = comenziLipire(doc, foaieCtx(ctx, doc).id, r.doc, peLoc ? { dx: 0, dy: 0 } : DECALAJ_COPIE);
  const comanda = pas(comenzi);
  if (!comanda) return { ok: false, motiv: 'motiv.clipboard-gol' };
  const motiv = motivDupa(executa(istoricDin(doc), comanda).doc, 'motiv.plafon');
  return motiv === null ? { ok: true, comanda, ids } : { ok: false, motiv };
}

function lipesteCu(peLoc: boolean): CalculDocument[string] {
  return {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = lipire(ctx, peLoc);
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const r = lipire(ctx, peLoc);
      if (!r.ok) return;
      ctx.scrie(executa(ctx.istoric(), r.comanda));
      ctx.selecteaza([...r.ids]);
    },
  };
}

/**
 * Comenzile care șterg instanțele `ids` ale foii curente, fiecare calculată pe documentul de după cele dinainte (pozițiile și
 * „ultima instanță” a piesei sunt cele reale; o piesă folosită și de alte instanțe rămâne); anularea lotului le pune la loc
 * în ordine inversă.
 */
export function comenziStergere(start: Document, ids: ReadonlySet<string>, idFoaie: string | undefined): { readonly comenzi: Comanda[]; readonly doc: Document } {
  const comenzi: Comanda[] = [];
  let doc = start;
  for (const instanta of foaieCurenta(start, idFoaie).instante.filter((i) => ids.has(i.id))) {
    const foaie = foaieCurenta(doc, idFoaie);
    const pozitie = foaie.instante.findIndex((i) => i.id === instanta.id);
    const altele = doc.foi.some((f) => f.instante.some((i) => i.piesa === instanta.piesa && i.id !== instanta.id));
    const pozPiesa = doc.piese.findIndex((p) => p.id === instanta.piesa);
    const piesa = doc.piese[pozPiesa];
    const c: Comanda = { tip: 'sterge', foaie: foaie.id, instanta, pozitie, ...(altele || !piesa ? {} : { piesa: { piesa, pozitie: pozPiesa } }) };
    doc = executa(istoricDin(doc), c).doc;
    comenzi.push(c);
  }
  return { comenzi, doc };
}

/**
 * Cotele pleacă odată cu vectorul lor (ADR 0330, cererea owner-ului din 30.11.2026): comanda care scoate din foaia curentă
 * cotele cu vreun capăt pus pe o instanță din `ids` (și pe cele dezlegate între timp de ea: legătura lor o numește încă), sau
 * nimic. Doar pentru „Șterge”: o formă înlocuită (boolean, tăiere, reparație) își lasă cotele dezlegate, ca până acum.
 */
export function comandaCoteSterse(doc: Document, ids: ReadonlySet<string>, idFoaie: string | undefined): Comanda | null {
  const foaie = foaieCurenta(doc, idFoaie);
  const cote = foaie.cote;
  if (!cote || cote.length === 0) return null;
  const nou = cote.filter((c) => !c.puncte?.some((p) => p.legatura && ids.has(p.legatura.instanta)));
  return nou.length < cote.length ? { tip: 'inlocuieste-cote', foaie: foaie.id, vechi: cote, nou } : null;
}

/** Șterge instanțele alese, cu cotele lor, într-un singur pas de anulare (Șterge, Decupează). */
function stergeAlese(ctx: ContextDocument): void {
  const h = ctx.istoric();
  const ids = new Set(ctx.selectie());
  const comenzi = comenziStergere(h.doc, ids, ctx.foaie?.()).comenzi;
  // Cotele formelor șterse pleacă în același pas (felia 10.4↑m): anularea le întoarce odată cu formele.
  const cote = comenzi.length > 0 ? comandaCoteSterse(h.doc, ids, ctx.foaie?.()) : null;
  const c = pas(cote ? [...comenzi, cote] : comenzi);
  if (c) ctx.scrie(executa(h, c));
  ctx.selecteaza([]);
}

/** Calculul acțiunilor documentului aduse la cerere, după id; `inregistreazaCalcul` îl leagă de registrul documentului. */
export const CALCUL_DOCUMENT: CalculDocument = {
  // Ctrl+D (ADR 0024, alegerea 2): o copie SEPARATĂ, adică o piesă nouă cu același arbore, plus instanța ei, imediat după
  // original și decalată, cu cotele piesei (ADR 0333 §3, felia 10.4↑z-15). Copiile legate le face doar «Încă…» (etapa 11).
  'document.duplica-selectia': {
    activa: (ctx) => {
      if (ctx.selectie().length === 0) return 'motiv.nicio-selectie';
      const s = scrie(ctx);
      if (s !== true) return s;
      if (!incape(ctx.istoric().doc, cresteCopia(ctx.istoric().doc, ctx.selectie(), ctx.foaie?.()))) return 'motiv.plafon';
      return alesePreaDeparte(ctx, DECALAJ_COPIE.dx, DECALAJ_COPIE.dy) ? 'motiv.prea-departe' : true;
    },
    ruleaza: (ctx) => {
      let h = ctx.istoric();
      const alese = new Set(ctx.selectie());
      const noi: string[] = [];
      const copii = new Map<string, string>();
      const comenzi: Comanda[] = [];
      // Fiecare copie se aplică pe loc (într-un singur lot): pozițiile următoarelor țin cont de ea.
      let doc = h.doc;
      const idFoaie = foaieCtx(ctx, h.doc).id;
      for (const original of foaieCtx(ctx, h.doc).instante.filter((i) => alese.has(i.id))) {
        const piesaVeche = doc.piese.find((p) => p.id === original.piesa);
        if (!piesaVeche) continue;
        const id = idNou(doc);
        const { radacina, ...restPiesa } = piesaVeche;
        const piesa: Piesa = { ...structuredClone(restPiesa), radacina: copieArbore(radacina), id };
        const foaie = foaieCtx(ctx, doc);
        const c: Comanda = {
          tip: 'adauga',
          foaie: foaie.id,
          instanta: { ...structuredClone(original), id, piesa: id, x: original.x + DECALAJ_COPIE.dx, y: original.y + DECALAJ_COPIE.dy },
          pozitie: foaie.instante.findIndex((i) => i.id === original.id) + 1,
          piesa: { piesa, pozitie: doc.piese.findIndex((p) => p.id === piesaVeche.id) + 1 },
        };
        doc = executa(istoricDin(doc), c).doc;
        comenzi.push(c);
        noi.push(id);
        copii.set(original.id, id);
      }
      const cote = comandaCoteCopiate(doc, idFoaie, copii, DECALAJ_COPIE.dx, DECALAJ_COPIE.dy);
      if (cote) comenzi.push(cote);
      const c = pas(comenzi);
      if (!c) return;
      h = executa(h, c);
      ctx.scrie(h);
      ctx.selecteaza(noi);
    },
  },
  // Clipboardul (ADR 0254 §3): Copiază și Decupează țin piesele alese; Decupează le și șterge, într-un singur pas de anulare.
  'document.copiaza': {
    activa: (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie' : true),
    ruleaza: (ctx) => copiaza(ctx),
  },
  'document.sterge-selectia': { activa: () => true, ruleaza: stergeAlese },
  'document.decupeaza': {
    activa: (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie' : scrie(ctx)),
    ruleaza: (ctx) => {
      const r = copiaza(ctx);
      if (!r.ok) return r;
      stergeAlese(ctx);
      return r;
    },
  },
  'document.lipeste': lipesteCu(false),
  'document.lipeste-pe-loc': lipesteCu(true),
  'document.importa': {
    activa: (ctx) => {
      if (!ctx.importNou) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaImport(ctx.istoric().doc, ctx.importNou(), ctx.locImport?.() ?? null, ctx.foaie?.(), ctx.imagineImport?.() ?? null);
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      if (!ctx.importNou) return;
      const h = ctx.istoric();
      const r = comandaImport(h.doc, ctx.importNou(), ctx.locImport?.() ?? null, ctx.foaie?.(), ctx.imagineImport?.() ?? null);
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza([...r.ids]);
    },
  },
  'document.aplica-operatii': {
    activa: (ctx) => {
      if (!ctx.operatiiNoi) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      return operatiiAcceptate(ctx.istoric().doc, ctx.operatiiNoi()) ? true : 'motiv.operatie-invalida';
    },
    ruleaza: (ctx) => {
      const noi = ctx.operatiiNoi?.();
      if (!noi || !operatiiAcceptate(ctx.istoric().doc, noi)) return;
      const h = ctx.istoric();
      const comenzi: Comanda[] = [];
      for (const vechi of h.doc.piese) {
        const operatii = noi.get(vechi.id);
        // Canonic, nu după ordinea cheilor: un document redeschis are cheile sortate (`jsonCanonic` la salvare).
        if (!operatii || jsonCanonic(operatii) === jsonCanonic(vechi.operatii)) continue;
        comenzi.push({ tip: 'inlocuieste-piesa', vechi, nou: { ...vechi, operatii: operatii.map((o) => structuredClone(o)) } });
      }
      const c = pas(comenzi);
      if (c) ctx.scrie(executa(h, c));
    },
  },
  // Panoul (ADR 0112): rolul de tăiere al pieselor alese, cu motivul unui refuz (rolul care nu se potrivește uneia dintre ele).
  'document.rol': {
    activa: (ctx) => {
      if (ctx.selectie().length === 0) return 'motiv.nicio-selectie';
      if (!ctx.rolNou) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaRol(ctx.istoric(), ctx.selectie(), ctx.rolNou(), ctx.foaie?.());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      if (!ctx.rolNou) return;
      const h = ctx.istoric();
      const r = comandaRol(h, ctx.selectie(), ctx.rolNou(), ctx.foaie?.());
      if (r.ok) ctx.scrie(executa(h, r.comanda));
    },
  },
  'document.pozitioneaza': {
    activa: (ctx) => {
      if (ctx.selectie().length === 0) return 'motiv.nicio-selectie';
      if (!ctx.pozitieNoua) return 'motiv.nicio-deplasare';
      const s = scrie(ctx);
      if (s !== true) return s;
      const d = deplasarePozitie(ctx);
      if (typeof d === 'string') return d;
      return alesePreaDeparte(ctx, d.dx, d.dy) ? 'motiv.prea-departe' : true;
    },
    ruleaza: (ctx) => {
      const d = deplasarePozitie(ctx);
      if (typeof d === 'string' || (d.dx === 0 && d.dy === 0) || alesePreaDeparte(ctx, d.dx, d.dy)) return;
      const h = ctx.istoric();
      const foaie = foaieCtx(ctx, h.doc);
      const alese = new Set(ctx.selectie());
      const c = pas(foaie.instante
        .filter((i) => alese.has(i.id))
        .map((vechi): Comanda => ({ tip: 'inlocuieste-instanta', foaie: foaie.id, vechi, nou: { ...vechi, x: vechi.x + d.dx, y: vechi.y + d.dy } })));
      if (c) ctx.scrie(executa(h, c));
    },
  },
  'document.roteste': {
    activa: (ctx) => {
      if (ctx.selectie().length === 0) return 'motiv.nicio-selectie';
      if (ctx.selectie().length > 1) return 'motiv.o-singura-selectie';
      if (!ctx.rotireNoua) return 'motiv.nicio-deplasare';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = ctx.rotireNoua();
      if (!Number.isFinite(r)) return 'motiv.valoare-invalida';
      const doc = ctx.istoric().doc;
      const i = foaieCtx(ctx, doc).instante.find((x) => x.id === ctx.selectie()[0]);
      if (!i) return 'motiv.nicio-selectie';
      const nou = instantaRotita(doc, i, rotireNormalizata(r));
      return instantaPreaDeparte(nou.x, nou.y) ? 'motiv.prea-departe' : true;
    },
    ruleaza: (ctx) => {
      const r = ctx.rotireNoua?.();
      const h = ctx.istoric();
      const foaie = foaieCtx(ctx, h.doc);
      const vechi = ctx.selectie().length === 1 ? foaie.instante.find((x) => x.id === ctx.selectie()[0]) : undefined;
      if (r === undefined || !Number.isFinite(r) || !vechi) return;
      const rotire = rotireNormalizata(r);
      if (rotire === vechi.rotire) return;
      const nou = instantaRotita(h.doc, vechi, rotire);
      if (instantaPreaDeparte(nou.x, nou.y)) return;
      ctx.scrie(executa(h, { tip: 'inlocuieste-instanta', foaie: foaie.id, vechi, nou }));
    },
  },
  'foaie.stoc': {
    activa: (ctx) => {
      if (!ctx.stocNou) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const k = stocCerut(ctx);
      return typeof k === 'string' ? k : true;
    },
    ruleaza: (ctx) => {
      const nou = stocCerut(ctx);
      const h = ctx.istoric();
      const foaie = foaieCtx(ctx, h.doc);
      if (typeof nou === 'string' || jsonCanonic(nou) === jsonCanonic(foaie.stoc)) return;
      ctx.scrie(executa(h, { tip: 'inlocuieste-stoc', foaie: foaie.id, vechi: foaie.stoc, nou }));
    },
  },
  // Ghidajele foii (ADR 0050 §1): lista întreagă, judecată ca la ușă (plafonul, id-urile, poziția), ca proiectul să se
  // redeschidă; aceeași listă nu e o comandă.
  'foaie.ghidaje': {
    activa: (ctx) => {
      const g = ctx.ghidajeNoi?.();
      if (!g) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      return ghidajeBune(g) ? true : 'motiv.prea-departe';
    },
    ruleaza: (ctx) => {
      const nou = ctx.ghidajeNoi?.();
      const h = ctx.istoric();
      const foaie = foaieCtx(ctx, h.doc);
      const vechi = foaie.ghidaje ?? [];
      if (!nou || !ghidajeBune(nou) || jsonCanonic(nou) === jsonCanonic(vechi)) return;
      ctx.scrie(executa(h, { tip: 'inlocuieste-ghidaje', foaie: foaie.id, vechi, nou: nou.map((g) => ({ ...g })) }));
    },
  },
  // Cotele foii (ADR 0330): lista întreagă, judecată ca la ușă (judecata vine cu unealta Cote); aceeași listă nu e o comandă.
  'foaie.cote': {
    activa: (ctx) => {
      const c = ctx.coteNoi?.();
      if (!c) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      return coteBune(ctx.istoric().doc, foaieCtx(ctx, ctx.istoric().doc).id, c) ? true : 'motiv.plafon';
    },
    ruleaza: (ctx) => {
      const nou = ctx.coteNoi?.();
      const h = ctx.istoric();
      const foaie = foaieCtx(ctx, h.doc);
      const vechi = foaie.cote ?? [];
      if (!nou || !coteBune(h.doc, foaie.id, nou) || jsonCanonic(nou) === jsonCanonic(vechi)) return;
      ctx.scrie(executa(h, { tip: 'inlocuieste-cote', foaie: foaie.id, vechi, nou: nou.map((c) => structuredClone(c)) }));
    },
  },
  // „Fă desen din cotă” (ADR 0330 §8, felia 10.4↑d-2): o piesă nouă, fără operații, și, la cerere, cota scoasă, un pas.
  'foaie.desen-din-cota': {
    activa: (ctx) => {
      const d = ctx.desenCota?.();
      if (!d) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaDesenCota(ctx.istoric().doc, d.forme, d.cote, ctx.foaie?.());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const d = ctx.desenCota?.();
      if (!d) return;
      const h = ctx.istoric();
      const r = comandaDesenCota(h.doc, d.forme, d.cote, ctx.foaie?.());
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza([r.id]);
    },
  },
  // „Contur din relief” (ADR 0328, felia 19.1↑m-2): contururile reliefului ca o piesă nouă, fără operații, aleasă, un pas.
  'foaie.contur-relief': {
    activa: (ctx) => {
      const forme = ctx.formeNoi?.();
      if (!forme) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaDesenCota(ctx.istoric().doc, forme, null, ctx.foaie?.());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const forme = ctx.formeNoi?.();
      if (!forme) return;
      const h = ctx.istoric();
      const r = comandaDesenCota(h.doc, forme, null, ctx.foaie?.());
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza([r.id]);
    },
  },  // Chenarul vectorial (ADR 0187 §6, felia 10.8↑b): aceeași piesă nouă, grupată, din formele workerului.
  'foaie.chenar': {
    activa: (ctx) => {
      const forme = ctx.formeNoi?.();
      if (!forme) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaDesenCota(ctx.istoric().doc, forme, null, ctx.foaie?.());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const forme = ctx.formeNoi?.();
      if (!forme) return;
      const h = ctx.istoric();
      const r = comandaDesenCota(h.doc, forme, null, ctx.foaie?.());
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza([r.id]);
    },
  },
  // Guilloche-ul (ADR 0188 §5, felia 10.9↑c): la fel, o piesă nouă, grupată, din formele workerului.
  'foaie.guilloche': {
    activa: (ctx) => {
      const forme = ctx.formeNoi?.();
      if (!forme) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaDesenCota(ctx.istoric().doc, forme, null, ctx.foaie?.());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const forme = ctx.formeNoi?.();
      if (!forme) return;
      const h = ctx.istoric();
      const r = comandaDesenCota(h.doc, forme, null, ctx.foaie?.());
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza([r.id]);
    },
  },
  // Imaginile foii (ADR 0272): lista întreagă, judecată ca la ușă; aceeași listă nu e o comandă.
  'foaie.imagini': {
    activa: (ctx) => {
      const im = ctx.imaginiNoi?.();
      if (!im) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      return imaginiBune(im) ? true : 'motiv.prea-departe';
    },
    ruleaza: (ctx) => {
      const nou = ctx.imaginiNoi?.();
      const h = ctx.istoric();
      const foaie = foaieCtx(ctx, h.doc);
      const vechi = foaie.imagini ?? [];
      if (!nou || !imaginiBune(nou) || jsonCanonic(nou) === jsonCanonic(vechi)) return;
      ctx.scrie(executa(h, { tip: 'inlocuieste-imagini', foaie: foaie.id, vechi, nou: nou.map((x) => ({ ...x })) }));
    },
  },
  // Mânerele selecției (ADR 0052): instanțele alese rotite sau scalate (cu piesele lor), într-un singur pas; refuzul are motivul
  // lui în bara editării (dicționarul ei), aici unul singur.
  // Copierea în rețea (ADR 0061): un singur pas pentru toate copiile; alese rămân originalele și copiile.
  'document.copiaza-in-retea': {
    activa: (ctx) => {
      const r = ctx.retea?.();
      if (!r) return 'motiv.nimic-ales';
      return motivCopiereRetea(ctx.istoric().doc, ctx.selectie(), r, ctx.doarCitire?.() === true, ctx.foaie?.()) ?? true;
    },
    ruleaza: (ctx) => {
      const r = ctx.retea?.();
      if (!r) return;
      const h = ctx.istoric();
      const { copii, instante } = copiiPentru(h.doc, ctx.selectie(), r, ctx.foaie?.());
      const comenzi: Comanda[] = [];
      const noi: string[] = [];
      let doc = h.doc;
      for (const k of copii) {
        for (const original of instante) {
          const piesaVeche = doc.piese.find((p) => p.id === original.piesa);
          if (!piesaVeche) continue;
          const id = idNou(doc);
          const { radacina, ...restPiesa } = piesaVeche;
          const foaie = foaieCtx(ctx, doc);
          const c: Comanda = {
            tip: 'adauga', foaie: foaie.id,
            instanta: { ...structuredClone(original), ...instantaCopiei(original, k), id, piesa: id },
            pozitie: foaie.instante.length,
            piesa: { piesa: { ...structuredClone(restPiesa), radacina: copieArbore(radacina), id }, pozitie: doc.piese.length },
          };
          doc = executa(istoricDin(doc), c).doc;
          comenzi.push(c);
          noi.push(id);
        }
      }
      const c = pas(comenzi);
      if (!c) return;
      ctx.scrie(executa(h, c));
      ctx.selecteaza([...instante.map((i) => i.id), ...noi]);
    },
  },
  'document.transforma': {
    activa: (ctx) => {
      const t = ctx.transformare?.();
      if (!t) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      if (ctx.selectie().length === 0) return 'motiv.nicio-selectie';
      const c = comenziTransformare(ctx);
      return typeof c === 'string' ? c : true;
    },
    ruleaza: (ctx) => {
      const c = comenziTransformare(ctx);
      const p = typeof c === 'string' ? null : pas(c);
      if (p) ctx.scrie(executa(ctx.istoric(), p));
    },
  },
  // Panoul (ADR 0053): forma singurei instanțe alese, editată după plasare. Piesa trebuie să fie doar a ei și un singur
  // element; documentul de după trece de schemele documentului (laturile, raza colțurilor, razele). Motivul refuzului e al
  // panoului (dicționarul lui e adus cu el): acțiunea vine doar de acolo, cu forma nouă.
  'document.forma': {
    activa: (ctx) => {
      if (!ctx.formaEditata) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      if (ctx.selectie().length === 0) return 'motiv.nicio-selectie';
      if (ctx.selectie().length > 1 && !ctx.instantaEditata) return 'motiv.o-singura-selectie';
      const r = comandaForma(ctx);
      return r === null ? 'prop.forma.refuzata' : 'motiv' in r ? r.motiv : true;
    },
    ruleaza: (ctx) => {
      const r = comandaForma(ctx);
      const c = r && 'comanda' in r ? r.comanda : null;
      if (c) ctx.scrie(executa(ctx.istoric(), c));
    },
  },
  // Textul (ADR 0105 §5): un text nou sau unul editat, într-un pas; ales rămâne textul.
  'document.text': {
    activa: (ctx) => {
      if (!ctx.textNou) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaText(ctx.istoric().doc, ctx.textNou(), ctx.foaie?.());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      if (!ctx.textNou) return;
      const h = ctx.istoric();
      const r = comandaText(h.doc, ctx.textNou(), ctx.foaie?.());
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza([r.id]);
    },
  },
  // Degruparea (ADR 0103): instanțele alese ale pieselor-grup devin părțile lor, într-un pas; alese rămân părțile.
  'document.degrupeaza': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaDegrupare(ctx.istoric().doc, ctx.selectie(), ctx.foaie?.());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      const r = comandaDegrupare(h.doc, ctx.selectie(), ctx.foaie?.());
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza(r.ids);
    },
  },
  // Gruparea (ADR 0130): instanțele alese devin o piesă, cu un grup pe rădăcină, într-un pas; aleasă rămâne instanța grupului.
  'document.grupeaza': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaGrupare(ctx.istoric().doc, ctx.selectie(), ctx.foaie?.(), ctx.grupareSurori?.() ?? alegereTinuta());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      const r = comandaGrupare(h.doc, ctx.selectie(), ctx.foaie?.(), ctx.grupareSurori?.() ?? alegereTinuta());
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza([r.id]);
    },
  },
  // Verificarea vectorilor (ADR 0124 §10): reparația calculată de worker pe documentul de atunci, într-un pas; alese rămân
  // instanțele care n-au fost șterse.
  'document.repara': {
    activa: (ctx) => {
      if (!ctx.reparatie) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaReparatie(ctx.istoric(), ctx.reparatie(), ctx.foaie?.());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      if (!ctx.reparatie) return;
      const h = ctx.istoric();
      const rep = ctx.reparatie();
      const r = comandaReparatie(h, rep, ctx.foaie?.());
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      const sterse = new Set(rep.sterse);
      const sel = ctx.selectie();
      if (sel.some((id) => sterse.has(id))) ctx.selecteaza(sel.filter((id) => !sterse.has(id)));
    },
  },
  // „Taie în felii…” (ADR 0394 §3, felia 21.C↑c-2): comanda feliilor, pe documentul de la clic; foaia primei felii devine activă,
  // cu felia aleasă.
  'document.taie-felii': {
    activa: (ctx) => {
      if (!ctx.feliere) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      return ctx.feliere().doc === ctx.istoric().doc ? true : 'editare.felii.motiv.veche';
    },
    ruleaza: (ctx) => {
      if (!ctx.feliere) return;
      const h = ctx.istoric(), f = ctx.feliere();
      if (f.doc !== h.doc) return;
      ctx.scrie(executa(h, f.comanda));
      ctx.activeazaFoaie?.(f.foaie);
      ctx.selecteaza([f.instanta]);
    },
  },
  // Ghilotina (ADR 0308 §2, felia 17.B↑b): dreptunghiurile alese ale foii de lucru își pierd profilul exterior, iar liniile comune
  // vin ca o piesă nouă, cu despărțirile; un pas. Aleasă rămâne piesa liniilor.
  'document.ghilotina': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      const doc = ctx.istoric().doc;
      const p = planGhilotina(doc, ctx.selectie(), foaieCurenta(doc, ctx.foaie?.()).id);
      return p.ok ? true : MOTIV_GHILOTINA[p.motiv];
    },
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      const idFoaie = foaieCurenta(h.doc, ctx.foaie?.()).id;
      const p = planGhilotina(h.doc, ctx.selectie(), idFoaie);
      if (!p.ok) return;
      const { comenzi, id } = comenziGhilotina(h.doc, idFoaie, p);
      ctx.scrie(executa(h, { tip: 'lot', comenzi }));
      ctx.selecteaza([id]);
    },
  },
  // Tăierea cu o linie dreaptă (ADR 0180, felia 10.3↑): calculată de worker pe documentul de atunci, într-un pas (comanda
  // degrupării); alese rămân părțile noi.
  'document.converteste': {
    activa: (ctx) => {
      if (!ctx.conversie) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaConversie(ctx.istoric(), ctx.conversie());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      if (!ctx.conversie) return;
      const h = ctx.istoric();
      const r = comandaConversie(h, ctx.conversie());
      if (r.ok) ctx.scrie(executa(h, r.comanda));
    },
  },
  'document.taie': {
    activa: (ctx) => {
      if (!ctx.taiere) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaTaiere(ctx.istoric(), ctx.taiere(), ctx.foaie?.());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      if (!ctx.taiere) return;
      const h = ctx.istoric();
      const t = ctx.taiere();
      const r = comandaTaiere(h, t, ctx.foaie?.());
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza(r.ids ?? t.ids);
    },
  },
  // Uneltele de desen (ADR 0051): forma trasă, ca piesă nouă cu instanța ei, aleasă după desen.
  'document.deseneaza': {
    activa: (ctx) => {
      const f = ctx.formaNoua?.();
      if (!f) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaDesen(ctx.istoric().doc, f, ctx.sterge?.(), ctx.foaie?.());
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const f = ctx.formaNoua?.();
      if (!f) return;
      const h = ctx.istoric();
      const r = comandaDesen(h.doc, f, ctx.sterge?.(), ctx.foaie?.());
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza(r.ids);
    },
  },
  // Alinierea, distribuirea și săgețile (ADR 0050 §3): fiecare instanță cu deplasarea ei, într-un singur pas de anulare.
  'document.muta-instantele': {
    activa: (ctx) => {
      const d = ctx.deplasari?.();
      if (!d) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const c = comenziDeplasare(ctx.istoric().doc, d, ctx.foaie?.());
      return typeof c === 'string' ? c : true;
    },
    ruleaza: (ctx) => {
      const d = ctx.deplasari?.();
      if (!d) return;
      const h = ctx.istoric();
      const c = comenziDeplasare(h.doc, d, ctx.foaie?.());
      if (typeof c === 'string') return;
      const p = pas(c);
      if (p) ctx.scrie(executa(h, p));
    },
  },
  // Foile proiectului (ADR 0210 §1, felia 11.1↑). O foaie nouă vine după cea aleasă (sau activă), ca ea, și devine activă.
  'foaie.adauga': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      return ctx.istoric().doc.foi.length >= PLAFON.foi ? 'motiv.plafon' : true;
    },
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      if (h.doc.foi.length >= PLAFON.foi) return;
      const { comanda, id } = comandaFoaieNoua(h.doc, foaieDeLucru(ctx));
      ctx.scrie(executa(h, comanda));
      ctx.selecteaza([]);
      ctx.activeazaFoaie?.(id);
    },
  },
  // Copia foii: piese separate (ca Ctrl+D), la aceleași locuri, pe o foaie nouă după ea, care devine activă.
  'foaie.duplica': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaDuplicare(ctx.istoric().doc, foaieDeLucru(ctx));
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      const r = comandaDuplicare(h.doc, foaieDeLucru(ctx));
      if (!r.ok) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza([]);
      ctx.activeazaFoaie?.(r.id);
    },
  },
  // Ștergerea foii, cu piesele care stau doar pe ea; documentul păstrează cel puțin o foaie. Ștearsă cea activă, devine activă
  // vecina de dinainte (sau următoarea, dacă era prima).
  'foaie.sterge': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      return comandaStergeFoaie(ctx.istoric().doc, foaieDeLucru(ctx)) ? true : 'motiv.ultima-foaie';
    },
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      const id = foaieDeLucru(ctx);
      const c = comandaStergeFoaie(h.doc, id);
      if (!c) return;
      const k = h.doc.foi.findIndex((f) => f.id === id);
      const activa = foaieCtx(ctx, h.doc).id;
      ctx.scrie(executa(h, c));
      if (activa !== id) return;
      ctx.selecteaza([]);
      const vecina = h.doc.foi[k - 1] ?? h.doc.foi[k + 1];
      if (vecina) ctx.activeazaFoaie?.(vecina.id);
    },
  },
  'foaie.muta-sus': mutaFoaia(-1),
  'foaie.muta-jos': mutaFoaia(1),
  // Numele sau materialul foii, din panou: un text gol scoate eticheta.
  'foaie.eticheta': {
    activa: (ctx) => {
      if (!ctx.etichetaNoua) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      return ctx.etichetaNoua().valoare.trim().length > PLAFON.numeLungime ? 'motiv.eticheta-lunga' : true;
    },
    ruleaza: (ctx) => {
      const e = ctx.etichetaNoua?.();
      if (!e || e.valoare.trim().length > PLAFON.numeLungime) return;
      const h = ctx.istoric();
      const c = comandaEticheta(h.doc, foaieDeLucru(ctx), e.camp, e.valoare);
      if (c) ctx.scrie(executa(h, c));
    },
  },
  // Mutarea selecției pe altă foaie (ADR 0210 §1): fiecare piesă își păstrează locul; pe o foaie nouă (null), făcută după cea
  // activă. Foaia activă rămâne, iar selecția se golește: piesele au plecat de pe ea. Un singur pas de anulare.
  'selectie.muta-pe-foaie': {
    activa: (ctx) => {
      if (ctx.selectie().length === 0) return 'motiv.nicio-selectie';
      if (!ctx.foaieTinta) return 'motiv.nimic-ales';
      const s = scrie(ctx);
      if (s !== true) return s;
      const doc = ctx.istoric().doc;
      const tinta = ctx.foaieTinta();
      if (tinta === null) return doc.foi.length >= PLAFON.foi ? 'motiv.plafon' : true;
      return tinta === foaieCtx(ctx, doc).id || !doc.foi.some((f) => f.id === tinta) ? 'motiv.aceeasi-foaie' : true;
    },
    ruleaza: (ctx) => {
      const tinta = ctx.foaieTinta?.();
      if (tinta === undefined) return;
      const h = ctx.istoric();
      const din = foaieCtx(ctx, h.doc).id;
      const comenzi: Comanda[] = [];
      let doc = h.doc;
      let spre = tinta;
      if (spre === null) {
        if (doc.foi.length >= PLAFON.foi) return;
        const noua = comandaFoaieNoua(doc, din);
        comenzi.push(noua.comanda);
        doc = executa(istoricDin(doc), noua.comanda).doc;
        spre = noua.id;
      }
      const ids = new Set(ctx.selectie());
      // Cotele piesei pleacă cu ea (ADR 0333 §4): cele cu toate capetele pe instanțele mutate.
      const mutari = [...comenziMutaPeFoaie(doc, ids, din, spre), ...comenziCoteMutate(doc, ids, din, spre)];
      const c = mutari.length === 0 ? null : pas([...comenzi, ...mutari]);
      if (!c) return;
      ctx.scrie(executa(h, c));
      ctx.selecteaza([]);
    },
  },
  // Piesele puse de mai multe ori (ADR 0210 §2, felia 11.2↑). «Încă…» și «+1» pun instanțe legate ale piesei alese, pe rânduri
  // după ea (cu foile noi, ca foaia ei); selecția rămâne. Un pas de anulare.
  'piesa.inca': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaInca(ctx);
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const r = comandaInca(ctx);
      if (r.ok) ctx.scrie(executa(ctx.istoric(), r.comanda));
    },
  },
  'piesa.plus-unu': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaPlusUnu(ctx);
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const r = comandaPlusUnu(ctx);
      if (r.ok) ctx.scrie(executa(ctx.istoric(), r.comanda));
    },
  },
  // «Desprinde»: fiecare instanță aleasă cu surori primește o piesă a ei, în același loc; selecția rămâne.
  'piesa.desprinde': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      return comenziDesprinde(ctx.istoric().doc, new Set(ctx.selectie()), foaieCtx(ctx).id).length > 0 ? true : 'motiv.fara-surori';
    },
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      const c = pas(comenziDesprinde(h.doc, new Set(ctx.selectie()), foaieCtx(ctx, h.doc).id));
      if (c) ctx.scrie(executa(h, c));
    },
  },
  // „Așază pe foi” (ADR 0210 §3): instanțele alese (sau toate) ale foii de lucru, din colț, rând cu rând, cu vărsarea pe
  // foaia următoare goală și pe foi noi; un pas. Selecția rămâne, cu instanțele care au rămas pe foaie.
  'foaie.aseaza': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaAsezare(ctx);
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      const r = comandaAsezare(ctx);
      if (!r.ok) return;
      const dupa = executa(h, r.comanda);
      ctx.scrie(dupa);
      const ramase = new Set(foaieCtx(ctx, dupa.doc).instante.map((i) => i.id));
      ctx.selecteaza(ctx.selectie().filter((id) => ramase.has(id)));
    },
  },
  // „Mută și așază la capăt”: selecția pleacă pe foaia țintă (sau pe una nouă, ca foaia activă) și se așază după piesele ei,
  // cu alegerile ultimei așezări; foaia activă rămâne, iar selecția se golește (ca la „Mută pe”).
  'selectie.muta-si-aseaza': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      const r = comandaMutaSiAseaza(ctx);
      return r.ok ? true : r.motiv;
    },
    ruleaza: (ctx) => {
      const r = comandaMutaSiAseaza(ctx);
      if (!r.ok) return;
      ctx.scrie(executa(ctx.istoric(), r.comanda));
      ctx.selecteaza([]);
    },
  },
  // „Duplică foaia cu aceleași piese”: instanțe legate, la aceleași locuri, pe o foaie nouă după ea, care devine activă.
  'foaie.duplica-legat': {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      const doc = ctx.istoric().doc;
      const r = comandaDuplicareLegata(doc, foaieDeLucru(ctx));
      if (!r) return 'motiv.nimic-ales';
      if (doc.foi.length >= PLAFON.foi) return 'motiv.plafon';
      const dupa = executa(istoricDin(doc), r.comanda).doc;
      return plafonDepasit(numara(dupa)) ? 'motiv.plafon' : true;
    },
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      const r = comandaDuplicareLegata(h.doc, foaieDeLucru(ctx));
      if (!r) return;
      ctx.scrie(executa(h, r.comanda));
      ctx.selecteaza([]);
      ctx.activeazaFoaie?.(r.id);
    },
  },
};

/** Foaia unei acțiuni a listei foilor: cea din meniul ei, altfel cea activă. */
function foaieDeLucru(ctx: ContextDocument): string {
  return ctx.foaieAleasa?.() ?? foaieCtx(ctx).id;
}

/** Foaia mutată cu un loc în listă (ordinea fișierelor la export); la capăt, motivul. */
function mutaFoaia(directie: -1 | 1): Pick<Actiune<ContextDocument>, 'activa' | 'ruleaza'> {
  return {
    activa: (ctx) => {
      const s = scrie(ctx);
      if (s !== true) return s;
      return comandaMutaFoaie(ctx.istoric().doc, foaieDeLucru(ctx), directie) ? true : 'motiv.foaie-capat';
    },
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      const c = comandaMutaFoaie(h.doc, foaieDeLucru(ctx), directie);
      if (c) ctx.scrie(executa(h, c));
    },
  };
}

/**
 * Lista de cote a foii `idFoaie` trece de ușă (ADR 0330 §2): judecata cotelor, pe documentul cu ea (fără judecata adusă,
 * `problemaCote` refuză, deci nimic nu se scrie pe nejudecate).
 */
function coteBune(doc: Document, idFoaie: string, cote: readonly Cota[]): boolean {
  const foi = doc.foi.map((f) => (f.id === idFoaie ? { ...f, cote: [...cote] } : f));
  return problemaCote({ ...doc, foi }) === null;
}

/**
 * Copia foii `id` („Duplică foaia”, ADR 0210 §1): o foaie nouă după ea, cu aceeași mărime, același material și aceleași
 * ghidaje, fără numele ei (copia se numește după id-ul ei); pe ea, copii separate ale instanțelor, ca la Ctrl+D (o piesă nouă cu
 * copia arborelui și a operațiilor, la același loc, cu aceleași câmpuri), în ordinea foii, cu piesele noi la capătul listei.
 * Refuzată la plafoane și de schemele documentului.
 */
function comandaDuplicare(doc: Document, id: string): { readonly ok: true; readonly comanda: Comanda; readonly id: string } | { readonly ok: false; readonly motiv: CheieSimpla } {
  const k = doc.foi.findIndex((f) => f.id === id);
  const sursa = doc.foi[k];
  if (!sursa) return { ok: false, motiv: 'motiv.nimic-ales' };
  if (doc.foi.length >= PLAFON.foi || !incape(doc, cresteCopia(doc, sursa.instante.map((i) => i.id), id))) return { ok: false, motiv: 'motiv.plafon' };
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const ocupate = new Set<string>();
  const noi: Array<{ readonly piesa: Piesa; readonly pozitie: number }> = [];
  const instante: Instanta[] = [];
  const perechi: Array<[string, string]> = [];
  for (const original of sursa.instante) {
    const vechi = piese.get(original.piesa);
    if (!vechi) continue;
    const nid = idNou(doc, ocupate);
    ocupate.add(nid);
    perechi.push([original.id, nid]);
    const { radacina, ...rest } = vechi;
    noi.push({ piesa: { ...structuredClone(rest), radacina: copieArbore(radacina), id: nid }, pozitie: doc.piese.length + noi.length });
    instante.push({ ...structuredClone(original), id: nid, piesa: nid });
  }
  const { instante: _instante, nume: _nume, cote, ...restFoaie } = sursa;
  const idCopie = idFoaieNoua(doc);
  // Cotele foii (ADR 0330 §3) trec pe instanțele copiei (o instanță fără piesă nu se copiază: capetele ei rămân dezlegate).
  const harta = new Map(perechi);
  const foaie: Foaie = { ...structuredClone(restFoaie), id: idCopie, instante, ...(cote ? { cote: coteCopiate(cote, harta) } : {}) };
  const comanda: Comanda = { tip: 'adauga-foaie', foaie, pozitie: k + 1, piese: noi };
  const dupa = executa(istoricDin(doc), comanda).doc;
  return is(SchemaDocument, JSON.parse(JSON.stringify(dupa))) ? { ok: true, comanda, id: idCopie } : { ok: false, motiv: 'motiv.plafon' };
}

/**
 * Comanda formelor desenate (ADR 0051; mai multe deodată, ADR 0064): fiecare formă e o piesă nouă, cu operația implicită (a
 * dreptunghiului pentru formele închise, a liniilor deschise din import pentru linie: pe linie, `adancimeDeschise`, o
 * trecere), și instanța ei; mai multe intră într-un singur pas. Documentul de după trebuie să treacă de plafoane și de ușa
 * întreagă: ce se desenează se și redeschide. Ținută pe (document, forme).
 */
type ComandaDesen =
  | { readonly ok: true; readonly comanda: Comanda; readonly ids: readonly string[] }
  | { readonly ok: false; readonly motiv: 'motiv.nimic-ales' | 'motiv.plafon' | 'motiv.import-refuzat' };
let ultimulDesen: { doc: Document; f: FormaNoua | readonly FormaNoua[]; sterge: readonly string[] | undefined; foaie: string | undefined; rez: ComandaDesen } | null = null;
function comandaDesen(doc: Document, f: FormaNoua | readonly FormaNoua[], sterge: readonly string[] | undefined, idFoaie: string | undefined): ComandaDesen {
  if (ultimulDesen && ultimulDesen.doc === doc && ultimulDesen.f === f && ultimulDesen.sterge === sterge && ultimulDesen.foaie === idFoaie) return ultimulDesen.rez;
  const forme: readonly FormaNoua[] = 'forma' in f ? [f] : f;
  const varfuriForma = (x: FormaDoc): number => (x.tip === 'cale' ? x.varfuri.length : 0);
  const varfuri = forme.reduce((n, x) => n + varfuriForma(x.forma) + (x.gauri ?? []).reduce((m, g) => m + varfuriForma(g), 0), 0);
  const elemente = forme.reduce((n, x) => n + 1 + (x.gauri?.length ?? 0), 0);
  const grupuri = forme.filter((x) => (x.gauri?.length ?? 0) > 0).length;
  const k = forme.length;
  let rez: ComandaDesen;
  if (k === 0) rez = { ok: false, motiv: 'motiv.nimic-ales' };
  else if (!incape(doc, { noduri: elemente + grupuri, instante: k, elementeLume: elemente, operatii: k + grupuri, taieturi: elemente, varfuri, varfuriLume: varfuri })) {
    rez = { ok: false, motiv: 'motiv.plafon' };
  } else {
    const scula = sculaFoii(doc, idFoaie);
    // Întâi ștergerile (booleanul înlocuiește formele alese), apoi formele noi, cu id-uri care nu le refolosesc pe cele șterse.
    const sterse = new Set(sterge ?? []);
    const st = comenziStergere(doc, sterse, idFoaie);
    const comenzi: Comanda[] = [...st.comenzi];
    const ids: string[] = [];
    let dupa = st.doc;
    const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    for (const x of forme) {
      const id = idNou(dupa, sterse);
      const foaie = foaieCurenta(dupa, idFoaie);
      const baza = scula ? operatieImplicita(id, x.forma, scula) : operatieImplicita(id, x.forma);
      const deschisa = x.forma.tip === 'cale' && !x.forma.inchis;
      const adancime = adancimeDeschise(foaie.stoc.grosime);
      const operatie: Operatie = deschisa ? { ...baza, latura: 'pe-linie', adancime, pas: adancime } : baza;
      // Cu găuri: un grup, ca la import (conturul `c1` tăiat pe exterior, găurile `c2`… pe interior).
      const gauri = x.gauri ?? [];
      const piesa: Piesa = gauri.length === 0
        ? { id, radacina: { tip: 'element', id, forma: x.forma, matrice: ID }, operatii: [operatie] }
        : {
          id,
          radacina: { tip: 'grup', id: 'g', matrice: ID, copii: [x.forma, ...gauri].map((forma, j) => ({ tip: 'element' as const, id: `c${j + 1}`, forma, matrice: ID })) },
          operatii: [
            { ...baza, id: 'exterior', noduri: ['c1'], latura: 'exterior' },
            { ...baza, id: 'interior', noduri: gauri.map((_, j) => `c${j + 2}`), latura: 'interior' },
          ],
        };
      const comanda: Comanda = {
        tip: 'adauga', foaie: foaie.id, instanta: { id, piesa: id, x: x.x, y: x.y, rotire: 0 }, pozitie: foaie.instante.length,
        piesa: { piesa, pozitie: dupa.piese.length },
      };
      dupa = executa(istoricDin(dupa), comanda).doc;
      comenzi.push(comanda);
      ids.push(id);
    }
    const comanda = pas(comenzi);
    // Schemele documentului (cu judecata de ansamblu), nu ușa întreagă: ușa ar lipi schemele de ea într-o singură bucată la
    // cerere (probele „schemele care nu vin” le cer separate), iar migrările și arcele în lume nu privesc o formă nouă.
    rez = comanda && is(SchemaDocument, JSON.parse(JSON.stringify(dupa))) ? { ok: true, comanda, ids } : { ok: false, motiv: 'motiv.import-refuzat' };
  }
  ultimulDesen = { doc, f, sterge, foaie: idFoaie, rez };
  return rez;
}

/**
 * „Fă desen din cotă” (ADR 0330 §8, felia 10.4↑d-2): o piesă nouă din formele desenului unei cote (în mm ai foii), cu
 * instanța ei în colțul foii, nerotită, deci formele stau exact unde era cota; fără operații: nu se taie până nu primește un
 * rol. Cu `cote` (lista foii fără cota făcută desen, la „Șterge cota”), și cota pleacă, în același pas de anulare. Refuzată:
 * nicio formă, plafoanele, documentul de după peste schemele documentului.
 */
export type ComandaDesenCota = { readonly ok: true; readonly comanda: Comanda; readonly id: string } | { readonly ok: false; readonly motiv: CheieSimpla };
export function comandaDesenCota(doc: Document, forme: readonly FormaDoc[], cote: readonly Cota[] | null, idFoaie?: string): ComandaDesenCota {
  if (forme.length === 0) return { ok: false, motiv: 'motiv.nimic-ales' };
  const varfuri = forme.reduce((n, f) => n + (f.tip === 'cale' ? f.varfuri.length : 0), 0);
  const grup = forme.length > 1 ? 1 : 0;
  if (!incape(doc, { noduri: forme.length + grup, instante: 1, elementeLume: forme.length, operatii: 0, taieturi: 0, varfuri, varfuriLume: varfuri })) {
    return { ok: false, motiv: 'motiv.plafon' };
  }
  const foaie = foaieCurenta(doc, idFoaie);
  const id = idNou(doc);
  const radacina: Nod = forme.length === 1
    ? { tip: 'element', id, forma: structuredClone(forme[0]!), matrice: { ...IDENTITATE } }
    : { tip: 'grup', id: 'g', matrice: { ...IDENTITATE }, copii: forme.map((forma, j) => ({ tip: 'element' as const, id: `e${j + 1}`, forma: structuredClone(forma), matrice: { ...IDENTITATE } })) };
  const comenzi: Comanda[] = [{
    tip: 'adauga', foaie: foaie.id, instanta: { id, piesa: id, x: 0, y: 0, rotire: 0 }, pozitie: foaie.instante.length,
    piesa: { piesa: { id, radacina, operatii: [] }, pozitie: doc.piese.length },
  }];
  if (cote) comenzi.push({ tip: 'inlocuieste-cote', foaie: foaie.id, vechi: foaie.cote ?? [], nou: cote.map((c) => structuredClone(c)) });
  const comanda = pas(comenzi);
  if (!comanda) return { ok: false, motiv: 'motiv.nimic-ales' };
  const dupa = executa(istoricDin(doc), comanda).doc;
  return is(SchemaDocument, JSON.parse(JSON.stringify(dupa))) ? { ok: true, comanda, id } : { ok: false, motiv: 'motiv.import-refuzat' };
}

/**
 * Comanda degrupării (ADR 0103): pe foaia de lucru, fiecare instanță aleasă a unei piese-grup își lasă locul părților
 * (`partiDegrupare`), fiecare cu piesa ei, id-uri noi și o copie a instanței vechi (locul, rotirea, câmpurile). Instanțele
 * care n-au ce desface rămân și rămân alese. Refuzată, cu motiv: un V-carve pe contururi din părți diferite, o piesă
 * folosită și de alte instanțe, nimic de desfăcut, documentul de după peste schemele documentului (plafoanele). Ținută pe
 * (document, selecție): `activa` și `ruleaza` cer aceeași judecată.
 */
type ComandaDegrupare = { readonly ok: true; readonly comanda: Comanda; readonly ids: readonly string[] } | { readonly ok: false; readonly motiv: CheieSimpla };
let ultimaDegrupare: { readonly doc: Document; readonly selectie: readonly string[]; readonly foaie: string | undefined; readonly rez: ComandaDegrupare } | null = null;
export function comandaDegrupare(doc: Document, selectie: readonly string[], idFoaie?: string): ComandaDegrupare {
  if (ultimaDegrupare && ultimaDegrupare.doc === doc && ultimaDegrupare.selectie === selectie && ultimaDegrupare.foaie === idFoaie) return ultimaDegrupare.rez;
  const rez = judecaDegruparea(doc, selectie, idFoaie);
  ultimaDegrupare = { doc, selectie, foaie: idFoaie, rez };
  return rez;
}

function judecaDegruparea(doc: Document, selectie: readonly string[], idFoaie: string | undefined): ComandaDegrupare {
  const foaie = foaieCurenta(doc, idFoaie);
  const alese = new Set(selectie);
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const folosiri = new Map<string, number>();
  // Id-urile noi ca `idNou` (`e<n>`), fără să recitească documentul la fiecare parte.
  const ocupate = new Set(piese.keys());
  for (const f of doc.foi) {
    for (const i of f.instante) {
      folosiri.set(i.piesa, (folosiri.get(i.piesa) ?? 0) + 1);
      ocupate.add(i.id);
    }
  }
  let n = doc.piese.length + 1;
  const idLiber = (): string => {
    while (ocupate.has(`e${n}`)) n++;
    const id = `e${n}`;
    ocupate.add(id);
    return id;
  };
  const degrupate: Degrupata[] = [];
  const ids: string[] = [];
  for (const i of foaie.instante) {
    if (!alese.has(i.id)) continue;
    const p = piese.get(i.piesa);
    // O plăcuță (ADR 0210 §4) se desface cu literele ei: întâi coaptă în piesa ei (anularea pune la loc plăcuța).
    const coapta = p && i.texte ? placutaCoapta(p, i, p.id) : null;
    const parti = p ? partiDegrupare(coapta?.piesa ?? p) : 'o-singura-forma';
    if (!p || parti === 'o-singura-forma') {
      ids.push(i.id);
      continue;
    }
    if (parti === 'vcarve') return { ok: false, motiv: 'motiv.degrupare-vcarve' };
    if (parti === 'zona') return { ok: false, motiv: 'motiv.degrupare-zona' };
    if (parti === 'zona-forma') return { ok: false, motiv: 'motiv.degrupare-zona-forma' };
    if ((folosiri.get(p.id) ?? 0) > 1) return { ok: false, motiv: 'motiv.degrupare-impartita' };
    const { radacina: _radacina, operatii: _operatii, ...rest } = p;
    degrupate.push({
      instanta: i,
      piesa: p,
      parti: parti.map((x) => {
        const id = idLiber();
        ids.push(id);
        return {
          instanta: { ...structuredClone(coapta?.instanta ?? i), id, piesa: id },
          piesa: { ...structuredClone(rest), id, radacina: copieArbore(x.radacina), operatii: structuredClone([...x.operatii]) },
        };
      }),
    });
  }
  if (degrupate.length === 0) return { ok: false, motiv: 'motiv.nimic-de-degrupat' };
  const comanda: Comanda = { tip: 'degrupeaza', foaie: foaie.id, degrupate };
  const dupa = executa(istoricDin(doc), comanda).doc;
  const motiv = motivDupa(dupa, 'motiv.plafon');
  return motiv === null ? { ok: true, comanda, ids } : { ok: false, motiv };
}

/**
 * Comanda unei reparații a verificării vectorilor (ADR 0124 §10): piesele înlocuite, apoi instanțele șterse (`comenziStergere`,
 * pe documentul de după înlocuiri), într-un singur pas. Refuzată, cu motiv: documentul nu mai e cel pe care s-a calculat
 * reparația (o schimbare între timp), nimic de schimbat, documentul de după peste plafoane sau refuzat de schemele lui.
 * Ținută pe (document, reparație): `activa` și `ruleaza` cer aceeași judecată.
 */
type ComandaReparatie = { readonly ok: true; readonly comanda: Comanda } | { readonly ok: false; readonly motiv: CheieSimpla };
let ultimaReparatie: { readonly doc: Document; readonly r: ReparatieCalculata; readonly foaie: string | undefined; readonly rez: ComandaReparatie } | null = null;
export function comandaReparatie(h: Istoric, r: ReparatieCalculata, idFoaie?: string): ComandaReparatie {
  if (ultimaReparatie && ultimaReparatie.doc === h.doc && ultimaReparatie.r === r && ultimaReparatie.foaie === idFoaie) return ultimaReparatie.rez;
  const rez = judecaReparatia(h, r, idFoaie);
  ultimaReparatie = { doc: h.doc, r, foaie: idFoaie, rez };
  return rez;
}

function judecaReparatia(h: Istoric, r: ReparatieCalculata, idFoaie: string | undefined): ComandaReparatie {
  if (r.doc !== h.doc) return { ok: false, motiv: 'editare.verificare.motiv.veche' };
  const comenzi: Comanda[] = [];
  let doc = h.doc;
  for (const nou of r.piese) {
    const vechi = doc.piese.find((p) => p.id === nou.id);
    if (!vechi) return { ok: false, motiv: 'editare.verificare.motiv.veche' };
    const c: Comanda = { tip: 'inlocuieste-piesa', vechi, nou };
    doc = executa(istoricDin(doc), c).doc;
    comenzi.push(c);
  }
  comenzi.push(...comenziStergere(doc, new Set(r.sterse), idFoaie).comenzi);
  const comanda = pas(comenzi);
  if (!comanda) return { ok: false, motiv: 'motiv.nimic-ales' };
  const dupa = executa(h, comanda).doc;
  if (plafonDepasit(numara(dupa))) return { ok: false, motiv: 'motiv.plafon' };
  const motiv = motivDupa(dupa, 'editare.verificare.motiv.schema');
  return motiv === null ? { ok: true, comanda } : { ok: false, motiv };
}

/**
 * Comanda unei tăieri (ADR 0180, felia 10.3↑): instanțele tăiate, fiecare înlocuită de părțile ei (comanda `degrupeaza`, ADR
 * 0103 §5), într-un singur pas. Refuzată, cu motiv: documentul nu mai e cel pe care s-a calculat tăierea, nimic de tăiat,
 * documentul de după peste plafoane sau refuzat de schemele lui. Ținută pe (document, tăiere), ca reparația.
 */
type ComandaTaiere = { readonly ok: true; readonly comanda: Comanda; readonly ids?: readonly string[] } | { readonly ok: false; readonly motiv: CheieSimpla };
let ultimaTaiere: { readonly doc: Document; readonly t: TaiereCalculata; readonly foaie: string | undefined; readonly rez: ComandaTaiere } | null = null;
/**
 * Documentul de calcul pentru «Desprinde și taie» / «Desprinde și convertește» (felia 10.3↑m): instanțele `ids` ale foii,
 * desprinse. Stă aici, cu acțiunile, ca desprinderea (și plăcuțele ei) să nu iasă din bucata lor (`actiuniExportCalcul.ts` o
 * aduce la cerere).
 */
export function documentDesprins(doc: Document, idFoaie: string, ids: readonly string[]): Document {
  return desprinse(doc, idFoaie, ids);
}

export function comandaTaiere(h: Istoric, t: TaiereCalculata, idFoaie?: string): ComandaTaiere {
  if (ultimaTaiere && ultimaTaiere.doc === h.doc && ultimaTaiere.t === t && ultimaTaiere.foaie === idFoaie) return ultimaTaiere.rez;
  const rez = judecaTaierea(h, t, idFoaie);
  ultimaTaiere = { doc: h.doc, t, foaie: idFoaie, rez };
  return rez;
}

/**
 * Comanda unei conversii (ADR 0180, felia 10.3↑d): fiecare piesă schimbată pusă în locul ei (`inlocuieste-piesa`), într-un
 * singur pas. Refuzată, cu motiv: documentul nu mai e cel pe care s-a calculat, nimic de convertit, documentul de după peste
 * plafoane sau refuzat de schemele lui. Ținută pe (document, conversie).
 */
let ultimaConversie: { readonly doc: Document; readonly c: ConversieCalculata; readonly rez: ComandaTaiere } | null = null;
function comandaConversie(h: Istoric, c: ConversieCalculata): ComandaTaiere {
  if (ultimaConversie && ultimaConversie.doc === h.doc && ultimaConversie.c === c) return ultimaConversie.rez;
  const rez = judecaConversia(h, c);
  ultimaConversie = { doc: h.doc, c, rez };
  return rez;
}

function judecaConversia(h: Istoric, c: ConversieCalculata): ComandaTaiere {
  if (c.doc !== h.doc) return { ok: false, motiv: 'editare.conversie.motiv.veche' };
  if (c.piese.length === 0) return { ok: false, motiv: 'motiv.nimic-ales' };
  // «Desprinde și convertește» (felia 10.3↑m): întâi se desprind instanțele ale căror piese s-au schimbat, apoi piesele lor.
  const comenzi: Comanda[] = [];
  let baza = h.doc;
  let piese = c.piese;
  if (c.surori?.mod === 'desprinde') {
    let x: ReturnType<typeof desprindeSiConverteste>;
    try {
      x = desprindeSiConverteste(h.doc, c.surori.desprins, c.surori.foaie, c.surori.alese, c.piese);
    } catch {
      return { ok: false, motiv: 'editare.conversie.motiv.veche' };
    }
    comenzi.push(...x.comenzi);
    baza = x.doc;
    piese = x.piese;
  }
  // Un text ales singur în anvelopă rămâne text (ADR 0184, felia 10.6↑b): blocul lui, cu anvelopa și amprenta nouă.
  if (c.anvelopa) piese = cuTextInAnvelopa(baza, c.anvelopa, piese, c.anvelopa.foaie);
  const vechi = new Map(baza.piese.map((p) => [p.id, p]));
  for (const p of piese) {
    const v = vechi.get(p.id);
    if (!v) return { ok: false, motiv: 'editare.conversie.motiv.veche' };
    comenzi.push({ tip: 'inlocuieste-piesa', vechi: v, nou: p });
  }
  const comanda: Comanda = comenzi.length === 1 ? (comenzi[0] as Comanda) : { tip: 'lot', comenzi };
  let dupa: Document;
  try {
    dupa = executa(h, comanda).doc;
  } catch {
    return { ok: false, motiv: 'editare.conversie.motiv.veche' };
  }
  if (plafonDepasit(numara(dupa))) return { ok: false, motiv: 'motiv.plafon' };
  // Ușa întreagă, pe documentul brut (și literele plăcuțelor, ADR 0210 §7): o conversie pe un șablon le-ar strica.
  const motiv = motivDupa(dupa, 'editare.conversie.motiv.schema');
  return motiv === null ? { ok: true, comanda } : { ok: false, motiv };
}

function judecaTaierea(h: Istoric, t: TaiereCalculata, idFoaie: string | undefined): ComandaTaiere {
  if (t.doc !== h.doc) return { ok: false, motiv: 'editare.taiere.motiv.veche' };
  const sterse = t.sterse ?? [];
  let grupuri = t.grupuri ?? [];
  if (t.degrupate.length === 0 && sterse.length === 0 && grupuri.length === 0) return { ok: false, motiv: 'motiv.nimic-ales' };
  // Decuparea: întâi ștergerile (fiecare pe documentul de după cele dinainte), apoi degruparea; panourile (ADR 0181 §7), apoi
  // gruparea lor, pe documentul de după degrupare (cu alegerea de după: grupurile în locul bucăților); un singur pas de anulare.
  const comenzi: Comanda[] = [];
  try {
    if (sterse.length > 0) comenzi.push(...comenziStergere(h.doc, new Set(sterse), idFoaie).comenzi);
  } catch {
    return { ok: false, motiv: 'editare.taiere.motiv.veche' };
  }
  const foaie = foaieCurenta(h.doc, idFoaie).id;
  // O piesă pusă de mai multe ori (felia 10.3↑m): «Desprinde și taie» desprinde întâi instanțele tăiate (degruparea arată apoi
  // spre piesele lor); «Taie piesa» pune bucățile în locul fiecărei instanțe a piesei, de pe orice foaie.
  let degrupate = t.degrupate;
  try {
    const baza = comenzi.length === 0 ? h.doc : executa(h, { tip: 'lot', comenzi }).doc;
    if (t.surori?.mod === 'desprinde' && t.surori.ids.length > 0) {
      const x = desprindeSiTaie(baza, foaie, t.surori.ids, degrupate);
      comenzi.push(...x.comenzi);
      degrupate = x.degrupate;
    }
    if (t.surori?.mod === 'piesa') comenzi.push(...comenziTaiePiesa(baza, foaie, degrupate));
    else if (degrupate.length > 0) comenzi.push({ tip: 'degrupeaza', foaie, degrupate });
  } catch {
    return { ok: false, motiv: 'editare.taiere.motiv.veche' };
  }
  // Numerele panourilor (felia 10.3↑n): piesele cifrelor, cu id-uri noi (ocolesc și documentul de dinainte: un id eliberat de
  // tăiere nu ajunge pe o cifră), la capătul foii, apoi în grupul panoului (un panou dintr-o singură bucată devine grup).
  if (t.numere && t.numere.length > 0) {
    let d: Document;
    try {
      d = comenzi.length === 0 ? h.doc : executa(h, { tip: 'lot', comenzi }).doc;
    } catch {
      return { ok: false, motiv: 'editare.taiere.motiv.veche' };
    }
    const ocupate = new Set<string>([...h.doc.piese.map((p) => p.id), ...h.doc.foi.flatMap((f) => f.instante.map((i) => i.id))]);
    let poz = d.foi.find((f) => f.id === foaie)?.instante.length ?? 0, pozPiesa = d.piese.length;
    const lista = grupuri.map((g) => ({ nume: g.nume, ids: [...g.ids] }));
    for (const n of t.numere) {
      const id = idNou(d, ocupate);
      ocupate.add(id);
      comenzi.push({ tip: 'adauga', foaie, instanta: { id, piesa: id, x: n.x, y: n.y, rotire: 0 }, pozitie: poz++, piesa: { piesa: { ...n.piesa, id }, pozitie: pozPiesa++ } });
      const g = lista.find((x) => x.nume === n.nume);
      if (g) g.ids.push(id);
      else lista.push({ nume: n.nume, ids: [...n.ids, id] });
    }
    grupuri = lista;
  }
  let ids: readonly string[] | undefined;
  if (grupuri.length > 0) {
    let g: ReturnType<typeof comenziGrupuriPanouri>;
    try {
      g = comenziGrupuriPanouri(comenzi.length === 0 ? h.doc : executa(h, { tip: 'lot', comenzi }).doc, foaie, grupuri, t.ids, h.doc);
    } catch {
      g = null;
    }
    if (!g) return { ok: false, motiv: 'editare.taiere.motiv.veche' };
    comenzi.push(...g.comenzi);
    ids = g.ids;
  }
  const comanda: Comanda = comenzi.length === 1 ? (comenzi[0] as Comanda) : { tip: 'lot', comenzi };
  let dupa: Document;
  try {
    dupa = executa(h, comanda).doc;
  } catch {
    return { ok: false, motiv: 'editare.taiere.motiv.veche' };
  }
  if (plafonDepasit(numara(dupa))) return { ok: false, motiv: 'motiv.plafon' };
  const motiv = motivDupa(dupa, 'editare.taiere.motiv.schema');
  if (motiv !== null) return { ok: false, motiv };
  return ids ? { ok: true, comanda, ids } : { ok: true, comanda };
}

/**
 * Comanda grupării (ADR 0130): pe foaia de lucru, instanțele alese, în ordinea foii, devin o instanță cu o piesă nouă
 * (`grupDin`), în locul primei. E comanda `regrupeaza` a degrupării, cu locurile părților în cele două liste, ca anularea
 * să le pună exact unde erau. Refuzată, cu motiv: mai puțin de două forme alese, o piesă folosită și de alte instanțe (sau
 * aleasă de două ori), V-carve-uri cu aceleași valori în părți diferite, documentul de după peste schemele documentului
 * (plafoanele, nivelurile arborelui). Ținută pe (document, selecție), ca degruparea.
 */
type ComandaGrupare = { readonly ok: true; readonly comanda: Comanda; readonly id: string } | { readonly ok: false; readonly motiv: CheieSimpla };
let ultimaGrupare: {
  readonly doc: Document; readonly selectie: readonly string[]; readonly foaie: string | undefined; readonly alegere: AlegereGrupare | null;
  readonly rez: ComandaGrupare;
} | null = null;
export function comandaGrupare(doc: Document, selectie: readonly string[], idFoaie?: string, alegere: AlegereGrupare | null = null): ComandaGrupare {
  if (ultimaGrupare && ultimaGrupare.doc === doc && ultimaGrupare.selectie === selectie && ultimaGrupare.foaie === idFoaie
    && ultimaGrupare.alegere === alegere) return ultimaGrupare.rez;
  const rez = judecaGruparea(doc, selectie, idFoaie, alegere);
  ultimaGrupare = { doc, selectie, foaie: idFoaie, alegere, rez };
  return rez;
}

function judecaGruparea(doc: Document, selectie: readonly string[], idFoaie: string | undefined, alegere: AlegereGrupare | null): ComandaGrupare {
  const foaie = foaieCurenta(doc, idFoaie);
  const alese = new Set(selectie);
  const piese = new Map(doc.piese.map((p, k) => [p.id, { p, k }]));
  const parti: ParteGrupata[] = [];
  const locuri = { instante: [] as number[], piese: [] as number[] };
  for (const [k, i] of foaie.instante.entries()) {
    const x = alese.has(i.id) ? piese.get(i.piesa) : undefined;
    if (!x) continue;
    parti.push({ instanta: i, piesa: x.p });
    locuri.instante.push(k);
    locuri.piese.push(x.k);
  }
  if (parti.length < 2) return { ok: false, motiv: 'motiv.grupare-doua' };
  const folosiri = new Map<string, number>();
  for (const f of doc.foi) for (const i of f.instante) folosiri.set(i.piesa, (folosiri.get(i.piesa) ?? 0) + 1);
  // O piesă pusă de mai multe ori (ADR 0210 §2): fără alegere, întrebarea; «Doar aceasta» o desprinde întâi, «În toate» pune
  // celelalte forme în piesa ei.
  const cuSurori = parti.filter((x) => (folosiri.get(x.piesa.id) ?? 0) > 1);
  if (cuSurori.length > 0) {
    if (alegere === null) return { ok: false, motiv: 'motiv.grupare-intrebare' };
    return alegere === 'doar' ? grupareDesprinsa(doc, selectie, foaie.id, cuSurori) : gruparePiesa(doc, foaie.id, parti, cuSurori);
  }
  const id = idNou(doc);
  // O plăcuță (ADR 0210 §4) intră în grup cu literele ei (coaptă); comanda ține părțile de dinainte, pentru anulare.
  const g = grupDin(parti.map((x) => (x.instanta.texte ? placutaCoapta(x.piesa, x.instanta, x.piesa.id) : x)), id);
  if (g === 'vcarve') return { ok: false, motiv: 'motiv.grupare-vcarve' };
  if (g === 'zona') return { ok: false, motiv: 'motiv.grupare-zona' };
  if (g === 'doua') return { ok: false, motiv: 'motiv.grupare-doua' };
  const comanda: Comanda = { tip: 'regrupeaza', foaie: foaie.id, degrupate: [{ ...g, parti, locuri }] };
  const dupa = executa(istoricDin(doc), comanda).doc;
  const motiv = motivDupa(dupa, 'motiv.plafon');
  return motiv === null ? { ok: true, comanda, id } : { ok: false, motiv };
}

/** «Doar aceasta»: piesele alese cu surori se desprind întâi (fiecare cu piesa ei), apoi gruparea obișnuită, în același pas. */
function grupareDesprinsa(doc: Document, selectie: readonly string[], idFoaie: string, cuSurori: readonly ParteGrupata[]): ComandaGrupare {
  const desprinde = comenziDesprinde(doc, new Set(cuSurori.map((x) => x.instanta.id)), idFoaie);
  const p = pas(desprinde);
  if (!p) return { ok: false, motiv: 'motiv.grupare-doua' };
  const r = judecaGruparea(executa(istoricDin(doc), p).doc, selectie, idFoaie, null);
  return r.ok ? { ok: true, comanda: { tip: 'lot', comenzi: [...desprinde, r.comanda] }, id: r.id } : r;
}

/**
 * «În toate cele N»: celelalte forme alese intră în piesa care are surori (una singură), la locul lor față de instanța ei,
 * deci apar pe fiecare instanță a piesei, în același loc. Instanța ei rămâne unde e; celelalte pleacă, cu piesele lor.
 */
function gruparePiesa(doc: Document, idFoaie: string, parti: readonly ParteGrupata[], cuSurori: readonly ParteGrupata[]): ComandaGrupare {
  const [gazda] = cuSurori;
  if (!gazda || cuSurori.length !== 1) return { ok: false, motiv: 'motiv.grupare-toate-una' };
  // Fiecare parte, văzută din instanța gazdei: locul ei rotit înapoi cu rotirea gazdei, rotirea ei minus a gazdei.
  const g = gazda.instanta;
  const fata = rotatie(-g.rotire);
  const relativa = (i: Instanta): Instanta => {
    const p = aplica(fata, { x: i.x - g.x, y: i.y - g.y });
    return { ...i, x: p.x, y: p.y, rotire: (((i.rotire - g.rotire) % 360) + 360) % 360 };
  };
  const altele = parti.filter((x) => x !== gazda);
  const grup = grupDin([{ instanta: { ...g, x: 0, y: 0, rotire: 0 }, piesa: gazda.piesa }, ...altele.map((x) => ({ instanta: relativa(x.instanta), piesa: x.piesa }))], gazda.piesa.id);
  if (grup === 'vcarve') return { ok: false, motiv: 'motiv.grupare-vcarve' };
  if (grup === 'zona') return { ok: false, motiv: 'motiv.grupare-zona' };
  if (grup === 'doua') return { ok: false, motiv: 'motiv.grupare-doua' };
  const nou: Piesa = { ...gazda.piesa, radacina: grup.piesa.radacina, operatii: grup.piesa.operatii };
  const inlocuire: Comanda = { tip: 'inlocuieste-piesa', vechi: gazda.piesa, nou };
  const dupaInlocuire = executa(istoricDin(doc), inlocuire).doc;
  const stergere = comenziStergere(dupaInlocuire, new Set(altele.map((x) => x.instanta.id)), idFoaie);
  const comanda: Comanda = { tip: 'lot', comenzi: [inlocuire, ...stergere.comenzi] };
  const motiv = plafonDepasit(numara(stergere.doc)) ? 'motiv.plafon' : motivDupa(stergere.doc, 'motiv.plafon');
  return motiv === null ? { ok: true, comanda, id: g.id } : { ok: false, motiv };
}

/** Așezarea pe foi (ADR 0210 §3), ținută pe cerere: `activa` și `ruleaza` (și dialogul, la fiecare tastă) o calculează o dată. */
let ultimaAsezare: { readonly cheie: string; readonly doc: Document; readonly rez: ComandaCopii } | null = null;

/**
 * Comanda unei așezări: planul instanțelor `ids` ale foii `din` pe foaia `spre` (cu o foaie nouă întâi, când `noua` o dă),
 * ca un pas; refuzul, cu motivul lui: nimic, valori greșite, distanța sub freză, toate prea mari, nimic de schimbat, plafonul.
 */
function comandaPlan(doc: Document, ids: readonly string[], din: string, optiuni: OptiuniAsezare, spre: string | null): ComandaCopii {
  const cheie = JSON.stringify([ids, din, optiuni, spre]);
  if (ultimaAsezare && ultimaAsezare.doc === doc && ultimaAsezare.cheie === cheie) return ultimaAsezare.rez;
  const rez = ((): ComandaCopii => {
    // Pe o foaie nouă: întâi foaia (ca foaia activă, după ea), apoi așezarea pe ea, în documentul de după.
    const noua = spre === null ? comandaFoaieNoua(doc, din) : null;
    if (noua && doc.foi.length >= PLAFON.foi) return { ok: false, motiv: 'motiv.plafon' };
    const baza = noua ? executa(istoricDin(doc), noua.comanda).doc : doc;
    const p = planAsezare(baza, ids, din, optiuni, noua ? noua.id : spre ?? din);
    if (!p.ok) return { ok: false, motiv: p.motiv === 'distanta' ? 'motiv.aseaza-distanta' : p.motiv === 'valori' ? 'motiv.aseaza-valori' : 'motiv.nimic-ales' };
    if (p.locuri.length === 0) return { ok: false, motiv: 'motiv.aseaza-prea-mari' };
    const comenzi = [...(noua ? [noua.comanda] : []), ...comenziAsezare(baza, din, p)];
    const comanda = noua || comenzi.length > 0 ? pas(comenzi) : null;
    if (!comanda) return { ok: false, motiv: 'motiv.aseaza-nimic' };
    if (doc.foi.length + p.foiNoi + (noua ? 1 : 0) > PLAFON.foi) return { ok: false, motiv: 'motiv.plafon' };
    const dupa = executa(istoricDin(doc), comanda).doc;
    return plafonDepasit(numara(dupa)) || !is(SchemaDocument, JSON.parse(JSON.stringify(dupa))) ? { ok: false, motiv: 'motiv.plafon' } : { ok: true, comanda };
  })();
  ultimaAsezare = { cheie, doc, rez };
  return rez;
}

/** „Așază pe foi”: instanțele cerute de dialog, pe foaia de lucru. */
function comandaAsezare(ctx: ContextDocument): ComandaCopii {
  const c = ctx.asezare?.();
  if (!c) return { ok: false, motiv: 'motiv.nimic-ales' };
  const doc = ctx.istoric().doc;
  const din = foaieCtx(ctx, doc).id;
  return comandaPlan(doc, c.ids, din, c.optiuni, din);
}

/**
 * „Mută și așază la capăt”: selecția, pe foaia țintă (null: una nouă), cu alegerile date sau cu cele ținute; omul n-a scris
 * aici nicio distanță, deci cea ținută urcă, dacă e nevoie, până la freza profilului exterior (regula, nu un refuz), iar cu
 * urechi până la distanța propusă pentru ele (felia 11.3↑b).
 */
function comandaMutaSiAseaza(ctx: ContextDocument): ComandaCopii {
  const tinta = ctx.foaieTinta?.();
  if (tinta === undefined) return { ok: false, motiv: 'motiv.nimic-ales' };
  const doc = ctx.istoric().doc;
  const din = foaieCtx(ctx, doc).id;
  if (tinta !== null && (tinta === din || !doc.foi.some((f) => f.id === tinta))) return { ok: false, motiv: 'motiv.aceeasi-foaie' };
  const o = ctx.asezare?.().optiuni ?? optiuniTinute();
  const d = distantaPropusa(doc, ctx.selectie(), din);
  return comandaPlan(doc, ctx.selectie(), din, { ...o, distantaX: Math.max(o.distantaX, d), distantaY: Math.max(o.distantaY, d) }, tinta);
}

/** Copiile legate (ADR 0210 §2), ținute pe (document, instanță, câte): `activa` și `ruleaza` le calculează o dată. */
type ComandaCopii = { readonly ok: true; readonly comanda: Comanda } | { readonly ok: false; readonly motiv: CheieSimpla };
let ultimeleCopii: { readonly doc: Document; readonly id: string; readonly cate: number; readonly rez: ComandaCopii } | null = null;
function copiiDupa(doc: Document, id: string, cate: number): ComandaCopii {
  if (ultimeleCopii && ultimeleCopii.doc === doc && ultimeleCopii.id === id && ultimeleCopii.cate === cate) return ultimeleCopii.rez;
  const plan = planCopii(doc, id, cate);
  let rez: ComandaCopii;
  if (!plan.ok) rez = { ok: false, motiv: plan.motiv === 'prea-mare' ? 'motiv.inca-prea-mare' : 'motiv.nimic-ales' };
  else {
    const comanda = pas(comenziCopii(doc, id, plan).comenzi);
    const dupa = comanda ? executa(istoricDin(doc), comanda).doc : null;
    rez = !comanda || !dupa ? { ok: false, motiv: 'motiv.nimic-ales' }
      : plafonDepasit(numara(dupa)) || !is(SchemaDocument, JSON.parse(JSON.stringify(dupa))) ? { ok: false, motiv: 'motiv.plafon' } : { ok: true, comanda };
  }
  ultimeleCopii = { doc, id, cate, rez };
  return rez;
}

/** Singura instanță aleasă de pe foaia de lucru, sau null. */
function singuraAleasa(ctx: ContextDocument, doc: Document): Instanta | null {
  const [id] = ctx.selectie();
  return ctx.selectie().length === 1 && id ? foaieCtx(ctx, doc).instante.find((i) => i.id === id) ?? null : null;
}

/** «Încă…»: instanțe noi ale piesei alese, până la totalul cerut (mai mare decât acum, cel mult `INCA_MAXIM`), după ea. */
function comandaInca(ctx: ContextDocument): ComandaCopii {
  const doc = ctx.istoric().doc;
  const i = singuraAleasa(ctx, doc);
  const total = ctx.cateInTotal?.();
  if (!i || total === undefined) return { ok: false, motiv: 'motiv.nimic-ales' };
  const n = folosiriPieselor(doc).get(i.piesa) ?? 0;
  if (!Number.isInteger(total) || total <= n || total > INCA_MAXIM) return { ok: false, motiv: 'motiv.inca-total' };
  return copiiDupa(doc, i.id, total - n);
}

/** «+1»: încă o instanță a piesei alese, după ultima ei (în ordinea proiectului). */
function comandaPlusUnu(ctx: ContextDocument): ComandaCopii {
  const doc = ctx.istoric().doc;
  const i = singuraAleasa(ctx, doc);
  const ultima = i ? instantePiesei(doc, i.piesa).at(-1) : undefined;
  if (!i || !ultima) return { ok: false, motiv: 'motiv.nimic-ales' };
  if ((folosiriPieselor(doc).get(i.piesa) ?? 0) >= INCA_MAXIM) return { ok: false, motiv: 'motiv.inca-total' };
  return copiiDupa(doc, ultima.instanta.id, 1);
}

/**
 * Pură: de ce formele noi nu s-ar putea adăuga acum (același verdict ca acțiunea `document.deseneaza`: doar citire, nimic,
 * plafonul documentului, schema), sau null. Panoul offsetului (ADR 0064) îl arată înainte de Aplică; booleanul (ADR 0067),
 * cu instanțele pe care le înlocuiește.
 */
export function motivDesen(doc: Document, forme: readonly FormaNoua[], doarCitire: boolean, sterge?: readonly string[], idFoaie?: string): CheieSimpla | null {
  if (doarCitire) return 'motiv.doar-citire';
  const r = comandaDesen(doc, forme, sterge, idFoaie);
  return r.ok ? null : r.motiv;
}

/** Comenzile unei transformări (instanțele și piesele schimbate), sau null dacă ar ieși inexactă sau n-ar trece de schemă. */
function comenziTransformare(ctx: ContextDocument): Comanda[] | CheieSimpla {
  const t = ctx.transformare?.();
  if (!t) return 'motiv.transformare-inexacta';
  const h = ctx.istoric();
  const r = transforma(h.doc, indexFoaieActiva(h.doc, ctx.foaie?.()), ctx.selectie(), t);
  if (!r.ok) return 'motiv.transformare-inexacta';
  const foaie = foaieCtx(ctx, h.doc);
  const vechi = new Map(foaie.instante.map((i) => [i.id, i]));
  const vechiPiese = new Map(h.doc.piese.map((p) => [p.id, p]));
  const comenzi: Comanda[] = [];
  for (const p of r.piese) {
    const v = vechiPiese.get(p.id);
    if (v) comenzi.push({ tip: 'inlocuieste-piesa', vechi: v, nou: p });
  }
  for (const i of r.instante) {
    const v = vechi.get(i.id);
    if (!v || instantaPreaDeparte(i.x, i.y)) return 'motiv.transformare-inexacta';
    comenzi.push({ tip: 'inlocuieste-instanta', foaie: foaie.id, vechi: v, nou: i });
  }
  // Plăcuțele neselectate ale pieselor scalate (ADR 0210 §4): literele lor, scalate odată cu piesa.
  for (const x of r.placute ?? []) comenzi.push({ tip: 'inlocuieste-instanta', foaie: x.foaie, vechi: x.vechi, nou: x.nou });
  const p = pas(comenzi);
  if (!p) return [];
  return motivDupa(executa(h, p).doc, 'motiv.transformare-inexacta') ?? comenzi;
}

/**
 * Comanda formei editate din panou (ADR 0053) și a nodurilor (ADR 0068): piesa singurei instanțe alese, cu forma nouă;
 * `comanda: null` când forma e aceeași; null când nu se poate (elementul cerut lipsește, documentul de după refuzat de schemă).
 * O piesă pusă de mai multe ori se schimbă pentru toate instanțele ei (ADR 0210 §2).
 */
function comandaForma(ctx: ContextDocument): { readonly comanda: Comanda | null } | { readonly motiv: CheieSimpla } | null {
  const f = ctx.formaEditata?.();
  const h = ctx.istoric();
  const alese = ctx.selectie();
  // Instanța: cea dată (stratul din formă, ADR 0325), dacă e printre cele alese; altfel singura aleasă.
  const tinta = ctx.instantaEditata ? ctx.instantaEditata() : alese.length === 1 ? alese[0] : undefined;
  if (!f || tinta === undefined || !alese.includes(tinta)) return null;
  const i = foaieCtx(ctx, h.doc).instante.find((x) => x.id === tinta);
  const vechi = i ? h.doc.piese.find((p) => p.id === i.piesa) : undefined;
  if (!vechi) return null;
  // Elementul cerut (ADR 0068): rădăcina, dacă e element (fără `nodEditat` sau cu id-ul ei), altfel elementul cu id-ul dat din grup.
  const id = ctx.nodEditat?.();
  let gasit = false;
  const inlocuieste = (n: Nod): Nod => {
    if (n.tip === 'element') {
      if (id !== undefined && n.id !== id) return n;
      gasit = true;
      return { ...n, forma: f };
    }
    return id === undefined ? n : { ...n, copii: n.copii.map(inlocuieste) };
  };
  const radacina = inlocuieste(vechi.radacina);
  if (!gasit) return null;
  const nou = { ...vechi, radacina };
  if (jsonCanonic(nou) === jsonCanonic(vechi)) return { comanda: null };
  const comanda: Comanda = { tip: 'inlocuieste-piesa', vechi, nou };
  // Literele unui șablon de plăcuțe (ADR 0210 §4) nu se editează ca noduri: plăcuțele lor ar rămâne cu textul vechi.
  const motiv = motivDupa(executa(h, comanda).doc, 'prop.forma.refuzata');
  return motiv === null ? { comanda } : motiv === 'motiv.placute' ? { motiv } : null;
}

/**
 * Comanda rolului de tăiere (ADR 0112): operațiile fiecărei piese a instanțelor alese, înlocuite cu ale rolului, într-un pas;
 * o piesă care are deja exact operațiile lui nu se atinge. Un rol personalizat (ADR 0114 §4, §5) își numerotează frezele o
 * dată, față de restul proiectului, ca toate piesele să primească aceleași numere. Motivul: rolul nu se potrivește uneia
 * dintre piese, nimic de schimbat, sau documentul de după refuzat de schemă (plafoanele).
 */
function comandaRol(h: Istoric, alese: readonly string[], rol: Rol | RolPersonal, idFoaie: string | undefined): { readonly ok: true; readonly comanda: Comanda } | { readonly ok: false; readonly motiv: CheieSimpla } {
  const piese = new Map(h.doc.piese.map((p) => [p.id, p]));
  const ale = new Set(alese);
  const lista: Piesa[] = [];
  for (const i of foaieCurenta(h.doc, idFoaie).instante) {
    const p = ale.has(i.id) ? piese.get(i.piesa) : undefined;
    if (p && !lista.includes(p)) lista.push(p);
  }
  const personal = typeof rol === 'string' ? null : rolNumerotat(h.doc, rol, new Set(lista.map((p) => p.id)));
  const comenzi: Comanda[] = [];
  for (const vechi of lista) {
    const ale = personal ? operatiiPentruRolPersonal(vechi, personal) : operatiiPentruRol(h.doc, vechi, rol as Rol);
    if (!ale) return { ok: false, motiv: 'motiv.rol-nepotrivit' };
    // Piesa își păstrează locul în ordinea de mână (ADR 0133 §4).
    const operatii = cuRangulPiesei(vechi.operatii, ale);
    if (jsonCanonic(operatii) === jsonCanonic(vechi.operatii)) continue;
    const nou = { ...vechi, operatii };
    comenzi.push({ tip: 'inlocuieste-piesa', vechi, nou });
    // Plăcuțele piesei (ADR 0210 §4): operațiile noi se mută și pe literele lor, în același pas.
    const placute = placuteCuOperatiile(h.doc, nou);
    if (!placute) return { ok: false, motiv: 'motiv.text-includeri' };
    comenzi.push(...placute);
  }
  if (lista.length === 0) return { ok: false, motiv: 'motiv.nicio-selectie' };
  const c = pas(comenzi);
  if (!c) return { ok: false, motiv: 'motiv.nimic-ales' };
  const motiv = motivDupa(executa(h, c).doc, 'motiv.plafon');
  return motiv === null ? { ok: true, comanda: c } : { ok: false, motiv };
}

/** Ghidajele unei liste trec de ușă: cel mult plafonul, id-uri bune și unice, axa x / y, poziția finită în plafon. */
function ghidajeBune(g: readonly Ghidaj[]): boolean {
  if (g.length > PLAFON.ghidaje) return false;
  const ids = new Set<string>();
  for (const x of g) {
    if (typeof x.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(x.id) || ids.has(x.id)) return false;
    ids.add(x.id);
    if ((x.axa !== 'x' && x.axa !== 'y') || !Number.isFinite(x.poz) || Math.abs(x.poz) > PLAFON.translatie) return false;
  }
  return true;
}

/**
 * Imaginile unei liste trec de ușă (ADR 0272): cel mult plafonul, id-uri bune și unice, amprenta SHA-256, centrul în plafon,
 * mărimea pozitivă în plafonul laturii, rotirea în [0, 360), opacitatea în (0, 1], numele de cel mult 200 de caractere.
 */
export function imaginiBune(im: readonly ImagineFoaie[]): boolean {
  if (im.length > PLAFON.imagini) return false;
  const ids = new Set<string>();
  // `Number.isFinite` refuză și ce nu e număr (un șir „5” ar trece de `> 0`): garda spune ce spune ușa, pe orice listă.
  const inPlafon = (v: unknown, m: number): boolean => Number.isFinite(v) && Math.abs(v as number) <= m;
  const intre = (v: unknown, min: number, max: number): boolean => Number.isFinite(v) && (v as number) > min && (v as number) <= max;
  for (const x of im) {
    if (typeof x.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(x.id) || ids.has(x.id)) return false;
    ids.add(x.id);
    if (typeof x.sursa !== 'string' || !/^[0-9a-f]{64}$/.test(x.sursa)) return false;
    if (x.nume !== undefined && (typeof x.nume !== 'string' || x.nume.length > PLAFON.numeLungime)) return false;
    if (!inPlafon(x.x, PLAFON.translatie) || !inPlafon(x.y, PLAFON.translatie)) return false;
    if (!intre(x.latime, 0, PLAFON.latura) || !intre(x.inaltime, 0, PLAFON.latura) || !intre(x.opacitate, 0, 1)) return false;
    if (!(Number.isFinite(x.rotire) && x.rotire >= 0 && x.rotire < 360)) return false;
    if (typeof x.vizibila !== 'boolean' || typeof x.fixata !== 'boolean') return false;
  }
  return true;
}

/**
 * Comenzile deplasărilor: doar instanțele foii curente, fiecare o singură dată, cu deplasarea finită și locul nou în
 * plafon; altfel motivul. Deplasările nule nu sunt comenzi.
 */
function comenziDeplasare(doc: Document, d: readonly { readonly id: string; readonly dx: number; readonly dy: number }[], idFoaie: string | undefined): Comanda[] | 'motiv.nimic-ales' | 'motiv.prea-departe' {
  const foaie = foaieCurenta(doc, idFoaie);
  const dupaId = new Map(foaie.instante.map((i) => [i.id, i]));
  const vazute = new Set<string>();
  const comenzi: Comanda[] = [];
  for (const { id, dx, dy } of d) {
    const vechi = dupaId.get(id);
    if (!vechi || vazute.has(id) || !Number.isFinite(dx) || !Number.isFinite(dy)) return 'motiv.nimic-ales';
    vazute.add(id);
    if (dx === 0 && dy === 0) continue;
    if (instantaPreaDeparte(vechi.x + dx, vechi.y + dy)) return 'motiv.prea-departe';
    comenzi.push({ tip: 'inlocuieste-instanta', foaie: foaie.id, vechi, nou: { ...vechi, x: vechi.x + dx, y: vechi.y + dy } });
  }
  return comenzi;
}

inregistreazaCalcul(CALCUL_DOCUMENT);
