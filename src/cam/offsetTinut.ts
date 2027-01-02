import type { Contur } from '../geom/contur.ts';
import { offsetRegiune } from '../geom/offset.ts';

/**
 * Regiunea decalată a unui buzunar, ținută cât trăiesc insulele lui (felia 3.Bt-12): inelele o socotesc la R (prima lor regiune),
 * iar căutarea canalelor cât freza (`canaleCatFreza`) și zona frezei dinainte a celei de rest (`offsetDepartat`) au nevoie de
 * aceeași regiune; pe o grilă mare de insule, offsetul e cea mai scumpă parte a lucrării. Cheia: insulele (lista însăși, aceeași
 * în toată lucrarea unei regiuni), conturul și distanța; conturul și insulele nu se schimbă (`readonly`), deci regiunea e aceeași.
 */
const tinute = new WeakMap<readonly Contur[], WeakMap<Contur, Map<number, ReturnType<typeof offsetRegiune>>>>();

/** `offsetRegiune(contur, insule, d)`, socotită o singură dată pentru aceleași contur, insule (aceeași listă) și d. */
export function offsetRegiuneTinut(contur: Contur, insule: readonly Contur[], d: number): ReturnType<typeof offsetRegiune> {
  let peInsule = tinute.get(insule);
  if (!peInsule) { peInsule = new WeakMap(); tinute.set(insule, peInsule); }
  let peContur = peInsule.get(contur);
  if (!peContur) { peContur = new Map(); peInsule.set(contur, peContur); }
  const o = peContur.get(d);
  if (o) return o;
  const nou = offsetRegiune(contur, insule, d);
  peContur.set(d, nou);
  return nou;
}
