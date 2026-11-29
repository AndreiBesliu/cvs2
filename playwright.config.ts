import { defineConfig } from '@playwright/test';

/**
 * E2e-ul rulează pe `dist/`, servit de `vite preview`, în Edge (Chromium-ul Playwright nu pornește pe mașina owner-ului).
 *
 * Workerul PWA (ADR 0045 §9) e BLOCAT în suita obișnuită (`serviceWorkers: 'block'`): o pagină controlată de el nu mai
 * trece prin `page.route` (bucățile oprite sau întârziate de probe ar veni din precache), iar o reîncărcare ar servi
 * build-ul din cache. Probele lui sunt în proiectul `edge-pwa`, cu workerul permis, fiecare pe serverul ei (o copie a
 * `dist/` pe un port liber, `test/e2e/server-pwa.ts`), deci nu ating `vite preview` de pe 4173.
 *
 * Probele cu praguri de timp (`*.viteza.spec.ts`: cât ține deschiderea unei ferestre, o tastă) au proiectul lor,
 * `edge-timp`, și se măsoară singure: `npm run e2e` le rulează după celelalte, pe un singur lucrător. Rulate în paralel
 * cu probele grele (bazinele de workere ale CAM-ului, simulării, reliefului, modelelor), pe cele 4 nuclee ale runner-ului,
 * timpul lor creștea de câteva ori (29.11: o tastă de 8 ms a ieșit 35 ms pe `main`, la pragul de 30, cu aplicația
 * neschimbată). O probă nouă cu prag de timp se numește `<ce>.viteza.spec.ts`.
 *
 * În CI, o probă căzută își lasă urma (DOM-ul, rețeaua, consola pas cu pas) și captura în `test-results/`, pe care rularea
 * de noapte le păstrează (13.A↑c): unele cad doar pe Linux și nu se pot reproduce aici.
 */
export default defineConfig({
  testDir: 'test/e2e',
  timeout: 30_000,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', ...(process.env['CI'] ? { trace: 'retain-on-failure', screenshot: 'only-on-failure' } as const : {}) },
  projects: [
    { name: 'edge', testIgnore: /(?:pwa|\.viteza)\.spec\.ts$/, use: { channel: 'msedge', serviceWorkers: 'block' } },
    { name: 'edge-pwa', testMatch: /pwa\.spec\.ts$/, timeout: 60_000, use: { channel: 'msedge', serviceWorkers: 'allow' } },
    { name: 'edge-timp', testMatch: /\.viteza\.spec\.ts$/, use: { channel: 'msedge', serviceWorkers: 'block' } },
  ],
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
