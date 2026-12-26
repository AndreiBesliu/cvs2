import type { Actiune } from './actiuni.ts';
import type { ContextExport, ParametriExport, RezultatExport } from './actiuniExportTipuri.ts';
import type { Document } from '../model/document.ts';
import { elementeFoaie, taieturiFoaie } from '../model/lume.ts';

export type { ContextExport, ParametriExport, RezultatExport } from './actiuniExportTipuri.ts';

/**
 * Calculul exportului se încarcă la cerere, la primul export: altfel ar intra în pachetul de pornire, plătit de fiecare
 * deschidere a aplicației. CAM-ul și postul rulează în workerul CAM (ADR 0109), nu pe firul principal.
 */
async function exportaDocument(doc: Document, p: ParametriExport, semnal: AbortSignal | undefined, toate: Document | undefined): Promise<RezultatExport> {
  const { calculeazaExport } = await import('./actiuniExportCalcul.ts');
  return calculeazaExport(doc, p, semnal, toate);
}

/**
 * O operație a reliefului pe foaie (finisarea, ADR 0312; degroșarea, ADR 0313): e o operație de tăiere, deși nu e o tăietură
 * pe contur. Fără `finisariFoaie` (`model/finisare.ts`), ca verdictul să nu aducă în pornire codul finisării.
 */
const areFinisare = (doc: Document, k = 0): boolean => {
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  return (doc.foi[k]?.instante ?? []).some((i) => piese.get(i.piesa)?.operatii.some((o) => o.tip === 'finisare' || o.tip === 'degrosare') === true);
};

/** Foaia `k` a documentului `doc` are ce tăia: forme și măcar o operație (o tăietură sau o finisare). */
const deTaiat = (doc: Document, k: number): boolean => elementeFoaie(doc, k).length > 0 && (taieturiFoaie(doc, k).length > 0 || areFinisare(doc, k));

/**
 * Altă foaie a proiectului îndeplinește `cere` (felia 28.9↑g-2, M2): fereastra se deschide și de pe o foaie activă goală, pe
 * „Toate foile”. Se caută doar când foaia activă nu e de ajuns, deci nu costă nimic în rest.
 */
const altaFoaie = (ctx: ContextExport, cere: (doc: Document, k: number) => boolean): boolean => {
  const toate = ctx.toate?.();
  return toate !== undefined && toate.foi.length > 1 && toate.foi.some((_, k) => cere(toate, k));
};

/** Ce cere un program: forme pe foaie și măcar o operație (o tăietură sau o finisare), aici sau pe altă foaie; altfel motivul. */
const deExportat = (ctx: ContextExport): true | 'motiv.nimic-de-exportat' | 'motiv.nicio-operatie' => {
  const doc = ctx.document();
  if (deTaiat(doc, 0) || altaFoaie(ctx, deTaiat)) return true;
  return elementeFoaie(doc, 0).length === 0 ? 'motiv.nimic-de-exportat' : 'motiv.nicio-operatie';
};

/** Ce cere fereastra exportului (ADR 0294): forme pe foaie (sau pe altă foaie, pentru „Toate foile”); vectorii nu cer o operație. */
const deDeschis = (ctx: ContextExport): true | 'motiv.nimic-de-exportat' => (
  elementeFoaie(ctx.document(), 0).length > 0 || altaFoaie(ctx, (d, k) => elementeFoaie(d, k).length > 0) ? true : 'motiv.nimic-de-exportat');

export const ACTIUNI_EXPORT: readonly Actiune<ContextExport>[] = [
  // „Exportă” (ADR 0294): butonul din bară, din paletă și al tastei deschide fereastra exportului, cu formatul ales ultima
  // oară (G-code, DXF, SVG, PDF, EPS). Id-ul rămâne cel de până acum. Dreptul e al vectorilor, pe care îl are orice plan;
  // G-code-ul își cere dreptul lui în fereastră (`export.program`). Fereastra o deschide aplicația.
  { id: 'export.gcode', eticheta: 'actiune.exporta', capabilitate: 'export-vectori', activa: deDeschis, ruleaza: () => undefined },
  // Programul G-code (ADR 0025): Exportă-ul ferestrei, cu G-code ales; din paletă („Exportă G-code”), fereastra pe G-code.
  {
    id: 'export.program',
    eticheta: 'actiune.exporta-gcode',
    capabilitate: 'export-gcode',
    activa: deExportat,
    ruleaza: (ctx) => {
      void exportaDocument(ctx.document(), ctx.parametri(), ctx.semnal?.(), ctx.toate?.()).then(ctx.rezultat, (e: unknown) => {
        // Un worker căzut (nu o anulare și nu un refuz) e o defecțiune: ajunge și în jurnal. Numele, nu clasa: clasa ar
        // aduce bazinul în pachetul de pornire.
        if (e instanceof Error && e.name === 'LucratorCazut') reportError(e);
        ctx.rezultat({ ok: false, motiv: e instanceof Error ? e.message : String(e) });
      });
    },
  },
  // Raportul foilor și lista de tăiere (ADR 0210 §6, felia 11.6↑): fereastra lui o deschide aplicația, ca pe a exportului.
  { id: 'export.raport', eticheta: 'actiune.raport-foi', capabilitate: 'desen', activa: () => true, ruleaza: () => undefined },
  // „Trimite la mașină” (ADR 0250, felia 28.1↑d): fereastra exportului, cu butonul ei; după un export pe care senderul îl
  // vorbește, programul intră în fereastra Mașina, fără să pornească (ca „Deschide în Mașina”, ADR 0132 §7). Fereastra o
  // deschide aplicația, ca pe a exportului.
  { id: 'export.trimite', eticheta: 'actiune.trimite-masina', capabilitate: 'export-gcode', activa: deExportat, ruleaza: () => undefined },
];
