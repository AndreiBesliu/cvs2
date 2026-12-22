import { useEffect, useState } from 'react';

/**
 * Locul unei unelte în grila proprietăților din Clasic (feliile 28.2↑-34 și -35): elementul `id`, pus de panoul Proprietăți,
 * doar cât aranjamentul are locul barei de context (pe telefon, Clasicul e Insulele, deci n-are). Panoul vine la cerere și se
 * reface, deci locul se caută cât unealta e deschisă; fără el, unealta rămâne cum e în Insule.
 */
export function useLocClasic(id: string): HTMLElement | null {
  const [loc, setLoc] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const cauta = (): void => {
      const gasit = document.getElementById('loc-context') ? document.getElementById(id) : null;
      setLoc((v) => (v === gasit ? v : gasit));
    };
    cauta();
    const o = new MutationObserver(cauta);
    o.observe(document.body, { childList: true, subtree: true });
    return () => { o.disconnect(); };
  }, [id]);
  return loc;
}
