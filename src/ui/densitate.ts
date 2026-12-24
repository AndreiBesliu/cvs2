/**
 * Densitatea de pixeli (felia 28.1↑v): mutată pe un monitor cu altă densitate, fereastra își păstrează mărimea în pagină,
 * deci observatorul de mărime al pânzei tace, iar unele browsere nu trimit nici `resize`. Interogarea densității de acum se
 * schimbă o singură dată; la schimbare se pune alta, pe densitatea nouă, și se trimite `resize`, pe care pânza îl ascultă.
 * Stă în modulul editării, adus după prima randare, ca pornirea să nu crească.
 */
let instalat = false;

export function urmaresteDensitatea(): void {
  if (instalat || typeof matchMedia !== 'function') return;
  instalat = true;
  let mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
  const laSchimbare = (): void => {
    mq.removeEventListener('change', laSchimbare);
    mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    mq.addEventListener('change', laSchimbare);
    window.dispatchEvent(new Event('resize'));
  };
  mq.addEventListener('change', laSchimbare);
}
