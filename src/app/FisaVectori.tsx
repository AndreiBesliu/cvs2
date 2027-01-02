/**
 * Exportul vectorilor, în fereastra exportului (ADR 0294, felia 28.8↑v; până acum panoul „Exportă vectori” din bară, ADR 0088,
 * 0089): cu un format de vectori ales sus (DXF R2007, SVG, PDF cu straturi, EPS), nota lui, conturul foii la cerere, cotele
 * (pe o foaie cu cote, ADR 0330 §7), Exportă și ce s-a descărcat (câte entități, pe câte straturi). Scriitorii, setările
 * cotelor și fontul cifrelor vin la primul Exportă: nu stau nici în pornire, nici în bucata ferestrei. Fișierul e al foii
 * active, aceiași octeți ca panoul de până acum.
 * Notele operațiilor și găurile numărate (ADR 0332, felia 10.4↑z-6): bifa „Cu notele operațiilor (N)”, doar când foaia are
 * operații sau găuri, cu implicitul din Setări › Cotele › Exportul (oprită); numărarea vine la cerere, cu modelul notelor.
 */
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { limba, t } from '../i18n/t.ts';
import type { Document } from '../model/document.ts';
import { elementeFoaie } from '../model/lume.ts';
import type { FormatVectori } from '../ui/formatExport.ts';

type ModulVectori = typeof import('../io/exportVectori.ts');

/** Descarcă textul unui fișier: aceleași caractere, fără nicio prelucrare. */
function descarcaText(text: string, nume: string, tip: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: tip }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nume;
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); }, 10_000);
}

export function FisaVectori({ doc, indexFoaie, format, onInchide, onSetari }: {
  /** Documentul întreg (numele fișierului poartă numărul foii). */
  readonly doc: Document;
  readonly indexFoaie: number;
  readonly format: Exclude<FormatVectori, 'laser'>;
  readonly onInchide: () => void;
  readonly onSetari?: () => void;
}): ReactElement {
  const [cuFoaia, setCuFoaia] = useState(false);
  const [stare, setStare] = useState<string | null>(null);
  // Alt format: ce s-a descărcat pe cel de dinainte nu mai e al lui.
  useEffect(() => { setStare(null); }, [format]);
  const nCote = doc.foi[indexFoaie]?.cote?.length ?? 0;
  // Foaia activă fără nicio formă (felia 28.9↑g-5): „Exportă” se deschide și de aici, pentru „Toate foile”, dar vectorii sunt ai foii
  // active, deci fișierul ar ieși gol (doar chenarul foii, cu bifa lui): fereastra o spune și nu-l scrie.
  const goala = useMemo(() => elementeFoaie(doc, indexFoaie).length === 0, [doc, indexFoaie]);
  // Bifa cotelor: null până vin setările (implicitul ei); stratul și felul cotelor (în DXF, al cifrelor), pentru fraza de sub ea.
  const [cuCote, setCuCote] = useState<boolean | null>(null);
  const [felCote, setFelCote] = useState<{ readonly strat: string; readonly dxf: 'dimension' | 'linii'; readonly cifre: 'trasaturi' | 'text' } | null>(null);
  useEffect(() => {
    if (nCote === 0) return;
    let viu = true;
    import('./setariCote.ts').then((m) => {
      if (!viu) return;
      const s = m.setariCote().export;
      setCuCote((x) => x ?? s.cuCote);
      setFelCote({ strat: s.strat, dxf: s.dxf, cifre: s.cifre });
    }, () => { /* Fără setări: bifa rămâne oprită. */ });
    return () => { viu = false; };
  }, [nCote]);
  // Notele foii (piesele cu operații și grupurile de găuri): numărate la cerere; bifa, null până vin setările.
  const [nNote, setNNote] = useState(0);
  const [cuNote, setCuNote] = useState<boolean | null>(null);
  useEffect(() => {
    let viu = true;
    import('./textNote.ts').then((tn) => { if (viu) setNNote(tn.numarNote(doc, indexFoaie)); }, () => { /* Fără modelul notelor: nicio bifă. */ });
    return () => { viu = false; };
  }, [doc, indexFoaie]);
  useEffect(() => {
    if (nNote === 0) return;
    let viu = true;
    import('./setariCote.ts').then((m) => { if (viu) setCuNote((x) => x ?? m.setariCote().export.cuNote); }, () => { /* Oprită. */ });
    return () => { viu = false; };
  }, [nNote]);
  const exporta = (): void => {
    const cote = nCote > 0 && cuCote === true;
    const cuN = nNote > 0 && cuNote === true;
    // Notele, cu textele scrise în limba de acum, la înălțimea cifrelor cotelor, pe stratul lor; ca trăsături (felia
    // 10.4↑z-8), cu fontul cu o singură linie al cifrelor.
    const noteCerute = cuN
      ? Promise.all([import('./setariCote.ts'), import('./textNote.ts')])
        .then(async ([sc, tn]) => {
          const s = sc.setariCote(), st = sc.stilCote(s);
          const note = tn.noteFoii(doc, indexFoaie, sc.formatCote(s, limba() === 'ro'), s.raza.prefixD);
          const baza = { note, inaltime: st.inaltime, strat: { nume: s.export.strat, culoare: s.export.culoare, grosime: s.export.grosime } };
          if (s.export.note === 'text') return baza;
          const tx = await import('../text/calcul.ts');
          const f = await tx.incarcaFont(tx.FONT_COTE);
          if (!f.ok) return 'font' as const;
          return { ...baza, trasaturi: tx.cifreDinFont(f.font) };
        })
      : Promise.resolve(undefined);
    const vectori = import('../io/exportVectori.ts');
    // Cifrele ca trăsături cer fontul cu o singură linie; ca text, nu.
    const cerute = cote
      ? import('./setariCote.ts').then(async (sc) => {
        const s = sc.setariCote();
        const baza = {
          stil: sc.stilCote(s), format: sc.formatCote(s, limba() === 'ro'), strat: { nume: s.export.strat, culoare: s.export.culoare, grosime: s.export.grosime },
          dxf: s.export.dxf, ca: s.export.cifre,
        };
        if (s.export.cifre === 'text') return baza;
        const tx = await import('../text/calcul.ts');
        const f = await tx.incarcaFont(tx.FONT_COTE);
        if (!f.ok) return 'font' as const;
        return { ...baza, cifre: tx.cifreDinFont(f.font) };
      })
      : Promise.resolve(undefined);
    Promise.all([vectori, cerute, noteCerute]).then(([m, c, nc]: [ModulVectori, Awaited<typeof cerute>, Awaited<typeof noteCerute>]) => {
      if (c === 'font' || nc === 'font') { setStare(t('export.vectori.cote.font')); return; }
      const f = m.exportaVectori(doc, indexFoaie, format, cuFoaia, c, nc);
      if (f.entitati === 0) { setStare(t('export.vectori.gol')); return; }
      descarcaText(f.text, f.nume, f.tip);
      const gata = c
        ? t('export.vectori.cote.gata', { nume: f.nume, n: String(f.entitati), s: String(f.straturi), c: String(f.cote) })
        : t('export.vectori.gata', { nume: f.nume, n: String(f.entitati), s: String(f.straturi) });
      const lipsa = c?.ca === 'text' || (!c && nc && !('trasaturi' in nc)) ? 'export.vectori.cote.lipsa.text' : 'export.vectori.cote.lipsa';
      setStare(f.lipsa.length > 0 ? `${gata} ${t(lipsa, { semne: f.lipsa.join(' ') })}` : gata);
    }, () => { setStare(t('export.vectori.neincarcat')); });
  };
  return (
    <>
      <div className="dx-vectori" data-fisa-vectori={format}>
        {goala ? <p role="status" className="avertisment" data-testid="vectori-foaia-goala">{t('export.vectori.foaia-goala')}</p> : null}
        <p className="nota">{t('export.vectori.nota')}</p>
        {format === 'dxf' ? <p className="nota" data-testid="nota-dxf">{t('export.vectori.nota-dxf')}</p> : null}
        {format === 'pdf' || format === 'eps' ? <p className="nota" data-testid="nota-curbe">{t(`export.vectori.nota-${format}`)}</p> : null}
        <label className="dx-bifa">
          <input type="checkbox" checked={cuFoaia} data-vectori="foaia" onChange={(e) => { setCuFoaia(e.target.checked); setStare(null); }} />
          <span>{t('export.vectori.foaia')}</span>
        </label>
        {nCote > 0 ? (
          <>
            <label className="dx-bifa">
              <input type="checkbox" checked={cuCote === true} data-vectori="cote" aria-describedby="nota-vectori-cote"
                onChange={(e) => { setCuCote(e.target.checked); setStare(null); }} />
              <span>{t('export.vectori.cote', { n: String(nCote) })}</span>
            </label>
            {cuCote === true && felCote !== null ? (
              <p className="nota" id="nota-vectori-cote" data-testid="nota-vectori-cote">
                {t('export.vectori.cote.nota', { strat: felCote.strat, cifre: t(`export.vectori.cote.nota.${felCote.cifre}`) })}
                {format === 'dxf' ? ` ${t(`export.vectori.cote.nota.${felCote.dxf}`)}` : null}
                {onSetari ? <> <button type="button" className="legatura" data-vectori="setari" onClick={onSetari}>{t('export.vectori.cote.setari')}</button></> : null}
              </p>
            ) : null}
          </>
        ) : null}
        {nNote > 0 ? (
          <label className="dx-bifa">
            <input type="checkbox" checked={cuNote === true} data-vectori="note" onChange={(e) => { setCuNote(e.target.checked); setStare(null); }} />
            <span>{t('export.vectori.note', { n: String(nNote) })}</span>
          </label>
        ) : null}
      </div>
      <div className="dx-jos">
        {stare ? <p role="status" className="nota" data-testid="stare-vectori">{stare}</p> : null}
        <div className="butoane">
          <button type="button" data-vectori="exporta" disabled={goala} onClick={exporta}>{t('export.vectori.exporta')}</button>
          <button type="button" data-vectori="inchide" onClick={onInchide}>{t('export.inchide')}</button>
        </div>
      </div>
    </>
  );
}
