/**
 * O valoare care se schimbă des (cursorul la fiecare mișcare a mausului, zoomul la fiecare pas al rotiței): doar cipul
 * care o arată se redesenează, nu toată carcasa.
 */
export type Semnal<T> = {
  readonly citeste: () => T;
  readonly scrie: (v: T) => void;
  readonly asculta: (a: () => void) => () => void;
};

export function semnal<T>(initial: T): Semnal<T> {
  let valoare = initial;
  const ascultatori = new Set<() => void>();
  return {
    citeste: () => valoare,
    scrie: (v) => {
      if (Object.is(v, valoare)) return;
      valoare = v;
      for (const a of ascultatori) a();
    },
    asculta: (a) => {
      ascultatori.add(a);
      return () => { ascultatori.delete(a); };
    },
  };
}
