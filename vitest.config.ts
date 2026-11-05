import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/**/tests/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', 'packages/hub/server/**'],
    environment: 'node',
    passWithNoTests: true,
  },
});
