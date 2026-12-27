/**
 * Citirea unui fișier de import în workerul lui (ADR 0157, felia 3.Bx-6): doar cititorii, puri, cu rezultatul lor. Restul
 * (imbricarea, piesa, textele) rămâne pe firul principal, cu plafoanele lui.
 */
import { citesteDxf, type UnitateDxf } from '../io/dxf.ts';
import { citesteEps } from '../io/eps.ts';
import { citestePdf, imagineaPaginiiPdf } from '../io/pdf.ts';

export type CerereImport =
  | { readonly fel: 'pdf' | 'imagine-pdf'; readonly octeti: Uint8Array; readonly pagina?: number | undefined }
  | { readonly fel: 'eps'; readonly octeti: Uint8Array }
  | { readonly fel: 'dxf'; readonly octeti: Uint8Array; readonly unitate?: UnitateDxf | undefined };

export type RaspunsImport = {
  readonly pdf: Awaited<ReturnType<typeof citestePdf>>;
  readonly 'imagine-pdf': Awaited<ReturnType<typeof imagineaPaginiiPdf>>;
  readonly eps: ReturnType<typeof citesteEps>;
  readonly dxf: ReturnType<typeof citesteDxf>;
};

export async function raspundeImport(c: CerereImport): Promise<RaspunsImport[CerereImport['fel']]> {
  if (c.fel === 'eps') return citesteEps(c.octeti);
  if (c.fel === 'dxf') return citesteDxf(c.octeti, c.unitate ? { unitate: c.unitate } : {});
  const optiuni = c.pagina ? { pagina: c.pagina } : {};
  return c.fel === 'pdf' ? citestePdf(c.octeti, optiuni) : imagineaPaginiiPdf(c.octeti, optiuni);
}
