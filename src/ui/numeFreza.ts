/*
 * Numele implicit al unei freze, la afișare (audit, felia 28.9↑h-2, M9; decizia 5a): aplicația îl scrie în document și în
 * antetul G-code ca ASCII („freza plata”, `src/model/rol.ts`, `src/app/valoriOperatii.ts`), iar pe ecran și pe fișa de lucru se
 * arată în limba omului, cu diacritice. Un nume dat de om (din „Frezele mele”) rămâne cum e.
 */
import { limba, t } from '../i18n/t.ts';

const FIXE = { plata: 'export.freza.nume.plata', dreapta: 'export.freza.nume.dreapta', bila: 'export.freza.nume.bila', profilata: 'export.freza.nume.profilata' } as const;
const NUMAR = '(\\d+(?:\\.\\d+)?)';
const V = new RegExp(`^freza V${NUMAR}(?: varf ${NUMAR})?$`);
const TOROIDALA = new RegExp(`^freza toroidala r${NUMAR}$`);

export function numeFrezaAfisat(nume: string): string {
  const fix = /^freza (plata|dreapta|bila|profilata)$/.exec(nume);
  if (fix) return t(FIXE[fix[1] as keyof typeof FIXE]);
  const n = (s: string): string => (limba() === 'ro' ? s.replace('.', ',') : s);
  const v = V.exec(nume);
  if (v) return v[2] === undefined ? t('export.freza.nume.v', { unghi: n(v[1]!) }) : t('export.freza.nume.v.varf', { unghi: n(v[1]!), varf: n(v[2]) });
  const r = TOROIDALA.exec(nume);
  return r ? t('export.freza.nume.toroidala', { raza: n(r[1]!) }) : nume;
}
