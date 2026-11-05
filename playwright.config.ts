import { defineConfig } from '@playwright/test';

const runId = process.env.UILO_TEST_RUN_ID ?? process.env.UILO_E2E_RUN_ID ?? 'manual';
const artifacts = `tests/artifacts/${runId}`;

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: `${artifacts}/e2e`,
  timeout: 120_000,
  expect: { timeout: 10_000 },
  retries: 0,
  workers: 1,
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  },
  reporter: [['list'], ['@uilo/test-utils/reporter', { outputDir: `${artifacts}/report`, runId }]],
});
