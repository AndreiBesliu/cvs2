import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Semnătura webhook-ului Stripe (ADR 0400 §B 5): antetul `Stripe-Signature` are `t=<secunde>` și unul sau mai multe
 * `v1=<hex>`; semnătura e HMAC-SHA256 cu secretul endpoint-ului (`whsec_…`) peste `<t>.<corpul brut, neschimbat>`. Doar
 * schema `v1` se ia în seamă (`v0` și altele se ignoră, ca să nu se poată coborî la o schemă mai slabă). Fără pachetul
 * `stripe`: rețeta e cea documentată de Stripe, iar proba are o valoare calculată separat.
 */

/** Cât poate fi semnătura de veche (sau din viitor): ca bibliotecile Stripe, 5 minute, contra unei reluări. */
export const TOLERANTA_SEMNATURA_S = 300;

export type MotivSemnatura = 'antet' | 'fara-semnatura' | 'semnatura' | 'timp' | 'secret';

export function verificaSemnatura(
  corp: string | Buffer, antet: string | undefined, secret: string, acumMs: number,
): { readonly ok: true } | { readonly ok: false; readonly motiv: MotivSemnatura } {
  if (secret === '') return { ok: false, motiv: 'secret' };
  if (typeof antet !== 'string' || antet === '') return { ok: false, motiv: 'antet' };
  let t: string | null = null;
  const v1: string[] = [];
  for (const parte of antet.split(',')) {
    const i = parte.indexOf('=');
    if (i <= 0) continue;
    const cheie = parte.slice(0, i).trim();
    const val = parte.slice(i + 1).trim();
    if (cheie === 't') t = val;
    else if (cheie === 'v1') v1.push(val);
  }
  if (t === null || !/^\d{1,12}$/.test(t)) return { ok: false, motiv: 'antet' };
  if (v1.length === 0) return { ok: false, motiv: 'fara-semnatura' };
  const asteptat = createHmac('sha256', secret).update(`${t}.`, 'utf8').update(corp).digest();
  const bun = v1.some((s) => /^[0-9a-f]{64}$/i.test(s) && timingSafeEqual(Buffer.from(s, 'hex'), asteptat));
  if (!bun) return { ok: false, motiv: 'semnatura' };
  if (Math.abs(acumMs / 1000 - Number(t)) > TOLERANTA_SEMNATURA_S) return { ok: false, motiv: 'timp' };
  return { ok: true };
}
