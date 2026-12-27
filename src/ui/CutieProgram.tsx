import type { ReactNode } from 'react';
import '../i18n/export.ts';
import { t } from '../i18n/t.ts';
import type { Limba } from '../i18n/tipuri.ts';
import { cursaDepasita, cursaDin, type Cutie } from './actiuniExportTipuri.ts';
import { textNumar } from './numar.ts';

/** O cutie de arătat: a foii (sau a unei foi din „Toate foile”), a unui fișier sau a unui dop; `cheie` o leagă de probe. */
export type IntrareCutie = { readonly cheie: string; readonly eticheta: string; readonly cutie: Cutie; readonly judecata: boolean };

const AXE = ['X', 'Y', 'Z'] as const;

/**
 * „Unde ajunge freza” (ADR 0297, S2; felia 28.9↑s-2): cutia programului scris, pe X, Y și Z, în unitățile fișierului, cu
 * întinderea; cu `$$` lipit (sau citit de la mașină), întinderea care trece de cursa mașinii ($130–$132) e un avertisment.
 * Doar o măsură: exportul nu se oprește.
 */
export function CutieProgram({ intrari, setari, limba }: { readonly intrari: readonly IntrareCutie[]; readonly setari: string; readonly limba: Limba }): ReactNode {
  if (intrari.length === 0) return null;
  const virgula = limba === 'ro';
  const cursa = cursaDin(setari);
  const fara = cursa.X === undefined && cursa.Y === undefined && cursa.Z === undefined;
  const depasiri = intrari.filter((x) => x.judecata).flatMap((x) => cursaDepasita(x.cutie, cursa).map((d) => ({ ...d, x })));
  const numar = (mm: number, inch: boolean): string => textNumar(Math.round((inch ? mm / 25.4 : mm) * (inch ? 10000 : 100)) / (inch ? 10000 : 100), virgula);
  return (
    <div className="dx-rez" data-rezultat="cutie">
      <h4>{t('export.rezultat.cutie')}</h4>
      <p className="nota">{t('export.cutie.ce')}</p>
      {intrari.map((x) => {
        const u = x.cutie.inch ? 'in' : 'mm';
        return (
          <table key={x.cheie} className="dx-cutie" data-cutie={x.cheie}>
            <caption>{x.eticheta}</caption>
            <thead>
              <tr><th scope="col">{t('export.cutie.axa')}</th><th scope="col">{t('export.cutie.de-la')}</th><th scope="col">{t('export.cutie.pana-la')}</th><th scope="col">{t('export.cutie.intindere')}</th></tr>
            </thead>
            <tbody>
              {AXE.map((a, k) => {
                const lo = x.cutie.min[k] ?? 0, hi = x.cutie.max[k] ?? 0;
                return (
                  <tr key={a} data-axa={a}>
                    <th scope="row">{a}</th>
                    <td data-min="">{`${numar(lo, x.cutie.inch)} ${u}`}</td>
                    <td data-max="">{`${numar(hi, x.cutie.inch)} ${u}`}</td>
                    <td data-intindere="">{`${numar(hi - lo, x.cutie.inch)} ${u}`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        );
      })}
      {depasiri.length > 0 && (
        <ul className="avertisment" data-avertisment="cursa">
          {depasiri.map((d) => (
            <li key={`${d.x.cheie}|${d.axa}`} data-cursa={d.axa}>
              {t('export.cutie.cursa', {
                intindere: textNumar(Math.round(d.intindere * 100) / 100, virgula), axa: d.axa, cursa: textNumar(d.cursa, virgula),
                setare: String(130 + AXE.indexOf(d.axa)), unde: intrari.filter((y) => y.judecata).length > 1 ? t('export.cutie.cursa.unde', { unde: d.x.eticheta }) : '',
              })}
            </li>
          ))}
        </ul>
      )}
      {fara && <p className="nota" data-nota="fara-cursa">{t('export.cutie.fara-cursa')}</p>}
    </div>
  );
}
