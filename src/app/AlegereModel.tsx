import { t } from '../i18n/t.ts';

/**
 * Ce se face dintr-un model 3D adus cu „Importă…” (ADR 0342, felia 3.Ct, răspunsul 1c): vectori în foaie (treptele, umbra,
 * secțiunea) sau modelul 3D (forma `model`, ADR 0350). Implicit: vectori pentru o piesă trimisă din Easy 3Draw (`.cvd`),
 * modelul pentru un STL.
 */
export type CeModel = 'vectori' | 'model';

/** Alegerea de sus a ferestrei unui model, ca „Vectori / Relief / Litofanie” la imagini (ADR 0310 §7). */
export function AlegereModel({ ales, onAlege, dezactivat = false }: {
  readonly ales: CeModel; readonly onAlege: (r: CeModel) => void; readonly dezactivat?: boolean;
}) {
  return (
    <div className="segmentat" role="radiogroup" aria-label={t('import.model.ce')} data-testid="import-model-ce">
      {(['vectori', 'model'] as const).map((r) => (
        <label key={r}>
          <input type="radio" name="import-model-ce" value={r} checked={ales === r} disabled={dezactivat} data-camp={`import-model-ce-${r}`}
            onChange={() => { onAlege(r); }} />
          {t(`import.model.ce.${r}`)}
        </label>
      ))}
    </div>
  );
}
