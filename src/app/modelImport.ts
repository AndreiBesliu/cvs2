/**
 * Modelul 3D ca import (ADR 0350 §1, §8, felia 20.1↑c): ce a citit fereastra „Model 3D” (amprenta rețelei, păstrată în baza
 * modelelor înaintea importului, numele, triunghiurile, cutia rețelei în unitățile fișierului, așezarea și celula câmpului).
 * Piesa (forma `model` a documentului) se face din el.
 */
import type { Asezare3D } from '../model3d/asezare.ts';

export type ModelDeImportat = {
  readonly retea: string;
  readonly nume: string;
  readonly triunghiuri: number;
  readonly cutie: { readonly min: readonly [number, number, number]; readonly max: readonly [number, number, number] };
  readonly asezare: Asezare3D;
  readonly celula: number;
  /** Mărimea rețelei așezate, în mm (cutia ei, cu colțul de jos în 0). */
  readonly marime: readonly [number, number, number];
};
