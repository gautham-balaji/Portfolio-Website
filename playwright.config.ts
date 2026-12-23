import { defineConfig, devices } from '@playwright/test';

/** Browser tests, at a laptop and a phone size. */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',

  // All workers share one `astro dev`, so give slow updates some room.
  expect: { timeout: 10_000 },

  // More than three workers starve that one server and tests fail at random.
  workers: process.env.CI ? 2 : 3,

  use: {
    baseURL: 'http://localhost:4321',
    trace: 'on-first-retry',
    // The particle stage needs WebGL. Without a graphics card, draw it in software.
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },

  // No `webServer` block on purpose.
  //
  // Astro 7 daemonises `astro dev` when stdout is not a TTY: the foreground
  // process exits 0 while the server keeps running. Playwright reads that exit
  // as a crashed web server, so it cannot manage the lifecycle itself.
  //
  // The server is started and stopped by the `pretest:e2e` / `posttest:e2e`
  // npm lifecycle scripts instead. Run the suite with `npm run test:e2e`.
  //
  // `astro preview` is not used either: @astrojs/vercel ships no preview
  // server, so exercising the real production output would need `vercel dev`
  // and the Vercel CLI. `npm run build` stays a separate quality gate.

  projects: [
    {
      name: 'desktop-1440',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile-390',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
  ],
});
