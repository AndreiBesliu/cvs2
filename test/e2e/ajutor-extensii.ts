import { expect, type Page } from '@playwright/test';

/**
 * Un clic adevărat pe un buton din cadrul extensiei, chiar după ce fereastra ei reapare (fila, după altă fereastră). Cadrul e
 * alt proces: în CI (Linux), un clic dat la ~60 ms după ce fereastra a reapărut n-a ajuns la buton (nicio cerere, nicio eroare;
 * urma rulării 42395280530, 07.11), deși verificările lui Playwright, făcute în cadru, treceau; pe Windows nu s-a pierdut
 * niciunul din 480. Se repetă doar clicul care n-a ajuns la buton (semnul îl pune clicul, o singură dată), deci butonul nu
 * lucrează de două ori; un cadru în care niciun clic nu ajunge pică tot. Butonul trebuie să rămână același element după clic
 * (un buton redesenat pierde semnul și ar primi al doilea clic).
 *
 * Cauza, văzută pe 07.12 (3.Cu-4): până se desenează din nou cadrul reapărut, Chrome dă clicul paginii cvs2, pe elementul
 * `iframe`, nu cadrului; un clic dat imediat după fila se pierde așa în 79 din 80 de cazuri. `reapare`, dacă e dat, e gestul
 * care aduce fereastra înapoi: semnul se pune înaintea lui, cât cadrul e ascuns, deci proba poate forța ordinea rea (un clic
 * chiar după fila) fără ca un clic ajuns să mai primească unul.
 *
 * Folosit la orice clic în cadru care urmează imediat după `[data-extensii="fila"]` (a doua cădere, pe 07.11, a fost
 * `extensii.spec.ts`, la „eroare”, în rularea 42413819492; a treia, pe 07.12, `imprimanta.easy3draw.spec.ts:83`, care nu-l
 * folosea).
 */
export async function clicDupaReaparitie(page: Page, selector: string, reapare?: () => Promise<void>): Promise<void> {
  const b = page.frameLocator('iframe.cadru-extensie').locator(selector);
  await b.evaluate((e) => {
    e.removeAttribute('data-clic-primit');
    e.addEventListener('click', () => { e.setAttribute('data-clic-primit', ''); }, { once: true });
  });
  if (reapare) await reapare();
  await expect(async () => {
    if (await b.getAttribute('data-clic-primit') === null) await b.click({ timeout: 5000 });
    await expect(b).toHaveAttribute('data-clic-primit', '', { timeout: 2000 });
  }).toPass({ timeout: 15_000 });
}

/**
 * Un clic adevărat pe un buton din cadrul extensiei care își închide cadrul (`host.inchide()`). Se așteaptă urmarea clicului,
 * cadrul scos din pagină, nu întoarcerea lui: cadrul e alt proces, iar clicul îl trimite sesiunea paginii, deci când cadrul
 * dispare înainte să-și confirme evenimentul, `click()` nu se mai întoarce, deși fereastra s-a închis (30 s, apoi proba cade).
 * Văzut în CI pe 18.11 (`extensii.spec.ts`) și de două ori pe 23.11 (`extensii.lucru.spec.ts`); reprodus pe 23.11 cu proba
 * repetată de 200 de ori pe zece lucrători: 3 clicuri neîntoarse.
 *
 * Un clic care cade cu adevărat (butonul lipsește, e acoperit) își spune eroarea: cadrul e încă acolo. Un cadru care nu se
 * închide pică la așteptarea lui (25 s, cu clicul repetat).
 */
export async function clicCareInchideCadrul(page: Page, selector: string): Promise<void> {
  const cadre = page.locator('iframe.cadru-extensie');
  // Clicul se repetă cât cadrul e încă acolo: dat imediat după ce cadrul apare, poate să nu ajungă la buton (cursa din
  // `clicDupaReaparitie`; văzut pe 24.11 în completul de pe `main`, `extensii.spec.ts:135`: cadrul a rămas deschis 15 s). Un
  // clic ajuns închide cadrul o singură dată, deci al doilea nu mai are pe ce să cadă.
  let eroare: unknown;
  await expect(async () => {
    if (await cadre.count() === 0) return;
    const inchis = expect(cadre).toHaveCount(0, { timeout: 4000 });
    const clic = page.frameLocator('iframe.cadru-extensie').locator(selector).click({ timeout: 4000 })
      .catch((e: unknown) => { eroare = e; });
    // cea care pierde întrecerea poate cădea mai târziu: fără respingeri neprinse
    inchis.catch(() => { /* judecată mai jos */ });
    await Promise.race([clic, inchis.catch(() => { /* idem */ })]);
    await expect(cadre).toHaveCount(0, { timeout: 4000 });
  }).toPass({ timeout: 25_000 }).catch((e: unknown) => {
    // Un clic care cade cu adevărat (butonul lipsește, e acoperit) își spune eroarea, nu doar „cadrul e încă acolo”.
    throw eroare instanceof Error ? new Error(`${eroare.message}\n(cadrul nu s-a închis: ${e instanceof Error ? e.message.split('\n')[0] : String(e)})`) : e;
  });
}

/**
 * Un clic adevărat pe un buton din cadrul extensiei care își reface cadrul pe loc (`host.reporneste()`): aceeași cursă ca la
 * `clicCareInchideCadrul`. Cadrul vechi dispare înainte să-și confirme evenimentul, iar `click()` nu se mai întoarce, deși
 * repornirea s-a făcut (30 s, apoi proba cade). Văzut în CI pe 24.11 (`extensii.lucru.spec.ts:228`, rularea 45404468217) și
 * reprodus în aceeași zi cu proba repetată de 120 de ori pe zece lucrători: 6 clicuri neîntoarse, la cele două clicuri care
 * repornesc pe loc. Se așteaptă urmarea clicului (`urmare`: ce se vede în cadrul nou), nu întoarcerea lui.
 *
 * Un clic care cade cu adevărat (butonul lipsește, e acoperit) își spune eroarea dacă urmarea nu vine; o repornire care nu
 * are loc pică la așteptarea urmării.
 */
export async function clicCareRefaceCadrul(page: Page, selector: string, urmare: () => Promise<void>): Promise<void> {
  const venita = urmare();
  // cea care pierde întrecerea poate cădea mai târziu (pagina închisă la capătul probei): fără respingeri neprinse
  venita.catch(() => { /* judecată mai jos, la `await venita` */ });
  const clic = page.frameLocator('iframe.cadru-extensie').locator(selector).click()
    .catch(async (e: unknown) => { try { await venita; } catch { throw e; } });
  clic.catch(() => { /* judecată în întrecere */ });
  await Promise.race([clic, venita]);
  await venita;
}
