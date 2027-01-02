import type { CodRefuzRelief } from '../jobs/calculRelief.ts';
import type { CheieSimpla } from '../i18n/t.ts';

/** Textul fiecărui refuz al calculului reliefului (fereastra „Relief din imagine”). */
export const REFUZ: Readonly<Record<CodRefuzRelief, CheieSimpla>> = {
  'imagine-citire': 'import.relief.refuz.imagine-citire', tiff: 'import.relief.refuz.tiff', 'tiff-stricat': 'import.relief.refuz.tiff-stricat',
  'prea-mare': 'import.relief.refuz.prea-mare', 'png-canale': 'import.relief.refuz.png-canale', 'png-blocuri': 'import.relief.refuz.png-blocuri', 'png-intretesut': 'import.relief.refuz.png-intretesut', 'fisier-mare': 'import.relief.refuz.fisier-mare', celula: 'import.relief.refuz.celula',
  gol: 'import.relief.refuz.gol', 'dale-lipsa': 'import.relief.refuz.altul', harta: 'import.relief.refuz.altul',
  grosimi: 'import.litofanie.refuz.grosimi', forma: 'import.relief.refuz.altul', operatie: 'import.relief.refuz.altul',
  contur: 'import.relief.refuz.altul', plasa: 'import.relief.refuz.altul',
};
