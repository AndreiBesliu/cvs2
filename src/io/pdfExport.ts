/**
 * Scriitorul PDF al exportului 2D (ADR 0089): PDF 1.5, o pagină cât cutia foii (foaia, lărgită doar cât iese o formă), cu
 * originea foii în originea paginii. Conținutul e în mm: matricea `cm` scalează cu 72 / 25,4 (toate cifrele), deci
 * coordonatele scrise sunt cele ale foii. Fiecare strat e un strat PDF (OCG, „Optional Content Group”), vizibil, cu numele
 * lui, iar căile lui stau între `/OC /OCn BDC` și `EMC`. Stratul cotelor (ADR 0330 §7) are numele, culoarea și grosimea din
 * setări; capetele pline se umplu (`f`), iar punctele sunt discuri (calea trasă cu lățimea lor). Fișierul e numai ASCII, necomprimat: offseturile din tabela xref
 * sunt lungimile textului.
 * Cifrele scrise ca text (felia 10.4↑c-2): Helvetica, una din cele 14 fonturi standard (fără font în fișier, codarea WinAnsi),
 * cât majuscula / 0,718, cu baza centrată pe mijlocul bazei cifrei (lățimea din AFM, `helvetica.ts`), rotită cu unghiul ei.
 * Fontul se scrie doar când există text: fără el, fișierul e cel de dinainte. Felia 10.4↑z-7: cu ă, ș, ț într-un text, codarea
 * fontului e WinAnsi cu `/Differences` pe codurile 128–133 (glifele Helveticii standard); fără ele, ca înainte.
 */
import { cuRomanesti, inHelvetica, marimeHelvetica, ROMANESTI, sirLiteral } from './helvetica.ts';
import { CULORI_SVG, nr, subcai } from './svgExport.ts';
import { drumEntitate, rgb, type Comanda } from './drumuri.ts';
import { peGrupeUmplere, straturiScrise, type Entitate, type StratLaser, type StratScris, type VectoriFoaie } from './vectori.ts';

/** WinAnsi cu literele românești pe codurile lor (felia 10.4↑z-7). */
const CODARE_ROMANA = `<< /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [${ROMANESTI[0]![0]} ${ROMANESTI.map(([, g]) => `/${g}`).join(' ')}] >>`;

/** Punctele tipografice într-un mm. */
export const PT_PE_MM = 72 / 25.4;

function cale(d: readonly Comanda[]): string {
  return d.map((c) => (c.op === 'h' ? 'h'
    : c.op === 'c' ? `${nr(c.x1)} ${nr(c.y1)} ${nr(c.x2)} ${nr(c.y2)} ${nr(c.x)} ${nr(c.y)} c`
      : `${nr(c.x)} ${nr(c.y)} ${c.op}`)).join('\n');
}

/** Cifra ca text: fontul F1, matricea textului (rotirea și colțul din stânga al bazei), șirul. */
function textPdf(e: Extract<Entitate, { fel: 'text' }>): string {
  const t = inHelvetica(e.text), m = marimeHelvetica(e.inaltime), w = (t.latime / 1000) * m;
  const r = (e.unghi * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return `BT /F1 ${nr(m)} Tf ${nr(c)} ${nr(s)} ${nr(-s)} ${nr(c)} ${nr(e.p.x - (c * w) / 2)} ${nr(e.p.y - (s * w) / 2)} Tm (${sirLiteral(t.coduri)}) Tj ET`;
}

const laser = (s: string): s is StratLaser => s === 'GRAVARE' || s === 'MARCARE' || s === 'TAIERE';

/**
 * O sub-cale a gravării din bucățile ei (`subcai`): prima cu „m”, celelalte fără (încep unde s-a oprit cea dinainte); închisă,
 * cu un singur „h” la capăt.
 */
function subcalePdf(g: readonly Exclude<Entitate, { fel: 'text' | 'plin' }>[], inchisa: boolean): Comanda[] {
  const d = g.flatMap((e, k) => {
    const c = drumEntitate(e).filter((x) => x.op !== 'h');
    return k === 0 ? c : c.slice(1);
  });
  return inchisa ? [...d, { op: 'h' }] : d;
}

export function scriePdf(v: VectoriFoaie): string {
  const folosite = straturiScrise(v);
  const continut: string[] = [`${PT_PE_MM} 0 0 ${PT_PE_MM} 0 0 cm`, '0.1 w 1 J 1 j'];
  // Numele grupului opțional al unui strat: al cotelor, al profilului laserului, al feliei pe Z (ADR 0390 §5) sau stratul.
  const numeStrat = ({ strat: s, felie }: StratScris): string => (felie !== undefined ? v.felii?.[felie - 1]?.nume ?? s
    : s === 'COTE' ? v.stratCote?.nume ?? s : laser(s) && v.stilLaser ? v.stilLaser.nume[s] : s);
  folosite.forEach(({ strat: s, felie, entitati: din }, i) => {
    const cote = s === 'COTE' ? v.stratCote : undefined;
    // Straturile laserului, cu culoarea și grosimea profilului programului (ADR 0391 §4); o felie, cu culoarea ei.
    const stil = laser(s) ? v.stilLaser : undefined;
    const fz = felie !== undefined ? v.felii?.[felie - 1] : undefined;
    const culoare = rgb(fz?.culoare ?? cote?.culoare ?? (stil ? stil.culori[s as StratLaser] : CULORI_SVG[s]));
    continut.push(`/OC /OC${i} BDC`, `${culoare} RG`);
    if (cote) continut.push('q', `${culoare} rg`, `${nr(cote.grosime)} w`);
    if (stil) {
      continut.push('q', `${nr(stil.grosime)} w`);
      if (s === 'GRAVARE' && stil.gravareUmpluta) {
        // Gravarea umplută (ADR 0391 §5): contururile închise ale fiecărei operații (cu insulele ei) într-o umplere par-impar;
        // două operații suprapuse nu se anulează. O cale deschisă rămâne linie.
        continut.push(`${culoare} rg`);
        for (const grupa of peGrupeUmplere(v, din)) {
          const { inchise, deschise } = subcai(grupa);
          if (inchise.length > 0) continut.push(...inchise.map((g) => cale(subcalePdf(g, true))), 'f*');
          for (const g of deschise) continut.push(cale(subcalePdf(g, false)), 'S');
        }
        continut.push('Q', 'EMC');
        return;
      }
    }
    for (const e of din) {
      if (e.fel === 'text') continut.push(textPdf(e));
      else if (e.fel === 'plin') continut.push(cale(drumEntitate(e)), 'f');
      else if (e.fel === 'polilinie' && e.latime) continut.push('q', `${nr(e.latime)} w`, cale(drumEntitate(e)), 'S', 'Q');
      else continut.push(cale(drumEntitate(e)), 'S');
    }
    if (cote || stil) continut.push('Q');
    continut.push('EMC');
  });
  const flux = `${continut.join('\n')}\n`;
  const ocg = folosite.map((_, i) => `${5 + i} 0 R`).join(' ');
  const cuText = v.entitati.some((e) => e.fel === 'text');
  const romane = v.entitati.some((e) => e.fel === 'text' && cuRomanesti(inHelvetica(e.text).coduri));
  const font = cuText ? ` /Font << /F1 ${5 + folosite.length} 0 R >>` : '';
  const c = v.cutie, box = [c.minX, c.minY, c.maxX, c.maxY].map((x) => nr(x * PT_PE_MM)).join(' ');
  const obiecte = [
    `<< /Type /Catalog /Pages 2 0 R /OCProperties << /OCGs [${ocg}] /D << /Order [${ocg}] /ON [${ocg}] /OFF [] >> >> >>`,
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [${box}] /Resources << /Properties << ${folosite.map((_, i) => `/OC${i} ${5 + i} 0 R`).join(' ')} >>${font} >> /Contents 4 0 R >>`,
    `<< /Length ${flux.length} >>\nstream\n${flux}endstream`,
    ...folosite.map((x) => `<< /Type /OCG /Name (${numeStrat(x)}) >>`),
    ...(cuText ? [`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding ${romane ? CODARE_ROMANA : '/WinAnsiEncoding'} >>`] : []),
  ];
  let text = '%PDF-1.5\n';
  const offseturi: number[] = [];
  obiecte.forEach((o, i) => {
    offseturi.push(text.length);
    text += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = text.length;
  text += `xref\n0 ${obiecte.length + 1}\n0000000000 65535 f \n`;
  for (const o of offseturi) text += `${String(o).padStart(10, '0')} 00000 n \n`;
  text += `trailer\n<< /Size ${obiecte.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return text;
}
