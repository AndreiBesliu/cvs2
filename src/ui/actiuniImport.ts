import type { Actiune } from './actiuni.ts';
import type { ContextImport, FisierImport, ImagineDeImport, PrevizualizareImport } from './actiuniImportTipuri.ts';
import type { OptiuniPrevizualizare } from './actiuniImportCalcul.ts';

export * from './actiuniImportTipuri.ts';

const calcul = () => import('./actiuniImportCalcul.ts');

/**
 * Ușile (SVG: parserul, geometria; DXF și PDF: cititoarele; imbricarea cu indexul) se încarcă la primul import: nu intră
 * în pachetul de pornire. Dacă nu se pot aduce (o publicare nouă a schimbat fișierele, rețeaua), refuzul spune asta, nu
 * „fișierul nu e un SVG” (recenzia 2.7c).
 */
async function previzualizeaza(f: FisierImport, o: OptiuniPrevizualizare): Promise<PrevizualizareImport> {
  let modul: Awaited<ReturnType<typeof calcul>>;
  try {
    modul = await calcul();
  } catch {
    return { ok: false, cod: 'neincarcat' };
  }
  return modul.previzualizare(f, o);
}

/**
 * Imaginea pentru foaie (ADR 0272), din ușa adusă la cerere, cu alegerile ferestrei; null dacă imaginea nu se poate citi
 * ori ușa nu se poate aduce.
 */
export async function pregatesteImagineaFoii(f: FisierImport, o: Pick<OptiuniPrevizualizare, 'trasare' | 'pagina' | 'semnal'>): Promise<ImagineDeImport | null> {
  let modul: Awaited<ReturnType<typeof calcul>>;
  try {
    modul = await calcul();
  } catch {
    return null;
  }
  return modul.imagineaPentruFoaie(f, o);
}

/** Ușa, adusă în fundal după pornire (ca dialogurile): prima previzualizare nu așteaptă rețeaua. */
export function preincarcaImport(): void {
  void calcul().catch(() => undefined);
}

export const ACTIUNI_IMPORT: readonly Actiune<ContextImport>[] = [
  {
    id: 'import.svg',
    eticheta: 'actiune.importa-svg',
    capabilitate: 'desen',
    activa: (ctx) => (ctx.doarCitire() ? 'motiv.doar-citire' : true),
    ruleaza: (ctx) => {
      const f = ctx.fisier();
      if (!f) return;
      const unitate = ctx.unitate?.();
      const pagina = ctx.pagina?.();
      const imaginePdf = ctx.imaginePdf?.() === true, leaga = ctx.leaga?.() === true;
      const o = {
        pxPeTol: ctx.pxPeTol(), limba: ctx.limba(), unitateWmf: ctx.unitateWmf?.(), trasare: ctx.trasare?.(), semnal: ctx.semnal,
        ...(unitate ? { unitate } : {}), ...(pagina ? { pagina } : {}), ...(imaginePdf ? { imaginePdf } : {}), ...(leaga ? { leaga } : {}),
      };
      void previzualizeaza(f, o).then(ctx.rezultat, (e: unknown) => {
        ctx.jurnal?.(e);
        ctx.rezultat({ ok: false, cod: 'parsare', detaliu: e instanceof Error ? e.message : String(e) });
      });
    },
  },
];
