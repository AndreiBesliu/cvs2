/**
 * Desenul unei foi în raportul foilor (ADR 0210 §6), cu cotele ei la cerere (ADR 0330 §7, felia 10.4↑d-3): SVG-ul exportului
 * de vectori, cu foaia, liniile la a 150-a parte din latura mare a foii, cât să se vadă în previzualizare. Fără cote cerute
 * (sau pe o foaie fără cote), desenul de până acum, octet cu octet. Cu ele, stratul COTE (culoarea din setări, liniile la
 * jumătate din ale pieselor), cu cifrele mărite cât să se citească pe desen: cel puțin a 60-a parte din latura mare, cu
 * capetele, golul și depășirea crescute la fel (linia cotei rămâne unde a pus-o omul); pagina se lărgește cât ies cotele din
 * foaie, ca să nu se taie. Pur; vine la cerere, doar când raportul cere cotele.
 *
 * Notele operațiilor și găurile numărate (ADR 0332, răspunsul 3a; felia 10.4↑z-5), la bifa lor: textele vin gata scrise
 * (limba e a aplicației), pe stratul cotelor, la înălțimea cifrelor raportului. Nota stă deasupra piesei, centrată; textul
 * găurilor pleacă din cercul ales cu o săgeată la 45° și un umăr, ca pe pânză.
 */
import { cutieContur, CUTIE_GOALA, uneste, type Cutie } from '../geom/cutie.ts';
import type { Punct } from '../geom/conturBaza.ts';
import { transformaContur, translatie } from '../geom/matrice.ts';
import type { StilCota } from '../model/desenCota.ts';
import type { Document } from '../model/document.ts';
import { entitatiCote, type CifreAsezate, type OptiuniCote } from './coteExport.ts';
import { inHelvetica, marimeHelvetica } from './helvetica.ts';
import { scrieSvg } from './svgExport.ts';
import { bucatiContur, vectoriFoaie, type Entitate, type VectoriFoaie } from './vectori.ts';

/** Cifrele cotelor pe desenul raportului: cel puțin a atâta parte din latura mare a foii. */
export const PARTE_CIFRE_RAPORT = 60;
/** Liniile foii și ale pieselor pe desenul raportului: a atâta parte din latura mare (ale cotelor, jumătate). */
export const PARTE_LINII_RAPORT = 150;

/** Latura mare a foii, după care se măsoară desenul ei în raport. */
export const laturaRaport = (doc: Document, k: number): number => {
  const s = doc.foi[k]?.stoc;
  return s ? Math.max(s.latime, s.inaltime) : 0;
};

/** Pură: stilul cotelor pe desenul raportului; pe o foaie la care cifrele se citesc deja, exact cel dat. */
export function stilRaport(stil: StilCota, latura: number): StilCota {
  const m = latura / PARTE_CIFRE_RAPORT / stil.inaltime;
  return m <= 1 ? stil : { ...stil, inaltime: stil.inaltime * m, capat: stil.capat * m, gol: stil.gol * m, depasire: stil.depasire * m };
}

/** Cotele cerute de raport: desenul și scrierea cifrelor (din setări), fontul cifrelor și culoarea stratului. */
export type CoteRaport = OptiuniCote & { readonly culoare: string };

/** O notă de pe desenul raportului, cu textul gata scris: deasupra unei piese, sau la cercul ales al unui grup de găuri. */
export type NotaRaport =
  | { readonly fel: 'nota'; readonly cutie: Cutie; readonly text: string }
  | { readonly fel: 'gauri'; readonly centru: Punct; readonly raza: number; readonly text: string };

/** Notele cerute de raport: lista foii, stilul cifrelor (din setări) și culoarea stratului. */
export type NoteRaport = { readonly note: readonly NotaRaport[]; readonly stil: StilCota; readonly culoare: string };

/** Așezarea notelor ca trăsături (felia 10.4↑z-8): textul centrat pe x = 0, cu linia de bază pe y = 0 (ca `cifreDinFont`). */
export type NoteTrasaturi = (text: string, inaltime: number) => CifreAsezate;

/**
 * Pură: entitățile notelor, pe stratul cotelor, la înălțimea `h` (mm), și cutia lor (null: nicio notă). Fără `trasaturi`,
 * textul e o entitate `text` (MTEXT, `<text>`, Helvetica), cu lățimea din Helvetica; cu ele (felia 10.4↑z-8), trăsăturile
 * fontului cu o singură linie, puse în același loc, cu lățimea lor, și semnele pe care fontul nu le are, în `lipsa`.
 */
export function entitatiNote(
  note: readonly NotaRaport[], h: number, trasaturi?: NoteTrasaturi,
): { readonly entitati: Entitate[]; readonly cutie: Cutie | null; readonly lipsa: readonly string[] } {
  const entitati: Entitate[] = [];
  const lipsa = new Set<string>();
  let cutie: Cutie | null = null;
  const adauga = (c: Cutie): void => { cutie = cutie ? uneste(cutie, c) : c; };
  // Textul unei note: lățimea lui și cum se pune, cu mijlocul bazei în `p`.
  const scris = (text: string, element: string): { readonly w: number; readonly pune: (p: Punct) => void } => {
    if (!trasaturi) {
      return {
        w: (inHelvetica(text).latime / 1000) * marimeHelvetica(h),
        pune: (p) => { entitati.push({ fel: 'text', strat: 'COTE', element, text, p, unghi: 0, inaltime: h }); },
      };
    }
    const t = trasaturi(text, h);
    for (const x of t.lipsa) lipsa.add(x);
    let c = CUTIE_GOALA;
    for (const k of t.contururi) c = uneste(c, cutieContur(k));
    const w = t.contururi.length > 0 ? 2 * Math.max(Math.abs(c.minX), Math.abs(c.maxX)) : 0;
    return {
      w,
      pune: (p) => {
        for (const k of t.contururi) {
          entitati.push(...bucatiContur(transformaContur(k, translatie(p.x, p.y)), 'COTE', element));
        }
      },
    };
  };
  note.forEach((n, k) => {
    const element = `nota-${k}`, s = scris(n.text, element), w = s.w;
    if (n.fel === 'nota') {
      const p = { x: (n.cutie.minX + n.cutie.maxX) / 2, y: n.cutie.maxY + h * 0.6 };
      s.pune(p);
      adauga({ minX: p.x - w / 2, minY: p.y, maxX: p.x + w / 2, maxY: p.y + h });
      return;
    }
    const u = Math.SQRT1_2, c = n.centru;
    const a = { x: c.x + n.raza * u, y: c.y + n.raza * u }, b = { x: c.x + (n.raza + h) * u, y: c.y + (n.raza + h) * u };
    const umar = { x: b.x + h * 0.5, y: b.y };
    entitati.push({ fel: 'polilinie', strat: 'COTE', element, inchis: false, varfuri: [a, b, umar].map((q) => ({ ...q, bulge: 0 })) });
    const p = { x: b.x + h * 0.7 + w / 2, y: b.y - h * 0.35 };
    s.pune(p);
    adauga({ minX: a.x, minY: Math.min(a.y, p.y), maxX: p.x + w / 2, maxY: Math.max(b.y, p.y + h) });
  });
  return { entitati, cutie, lipsa: [...lipsa] };
}

/**
 * Pură: SVG-ul foii `k` pentru raport, cu cotele ei și cu notele, dacă sunt cerute. Fără nimic cerut (sau nimic de pus),
 * desenul de până acum, octet cu octet.
 */
export function svgFoaieRaport(doc: Document, k: number, cote?: CoteRaport, note?: NoteRaport): string {
  const latura = laturaRaport(doc, k);
  const v: VectoriFoaie = vectoriFoaie(doc, k, true);
  const ec = cote ? entitatiCote(doc, k, { ...cote, stil: stilRaport(cote.stil, latura) }) : null;
  const en = note && note.note.length > 0 ? entitatiNote(note.note, stilRaport(note.stil, latura).inaltime) : null;
  const cutii = [ec?.cutie, en?.cutie].filter((c): c is Cutie => !!c);
  if (cutii.length === 0) return scrieSvg(v, latura / PARTE_LINII_RAPORT);
  const extra = cutii.reduce((a, c) => uneste(a, c));
  const culoare = ec?.cutie && cote ? cote.culoare : note!.culoare;
  const cuCote: VectoriFoaie = {
    ...v, entitati: [...v.entitati, ...(ec?.cutie ? ec.entitati : []), ...(en?.entitati ?? [])], cutie: uneste(v.cutie, extra),
    stratCote: { nume: 'COTE', culoare, grosime: latura / (2 * PARTE_LINII_RAPORT) },
  };
  return scrieSvg(cuCote, latura / PARTE_LINII_RAPORT, uneste({ minX: 0, minY: 0, maxX: v.latime, maxY: v.inaltime }, extra));
}
