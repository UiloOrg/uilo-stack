import config from '@uilo/config/lint/eslint';

export default [
  ...config,
  { ignores: ['packages/**', 'docs/**', 'tests/artifacts/**'] },
  {
    files: ['tests/**/*.mjs', 'scripts/**/*.mjs'],
    rules: {
      'no-console': 'off',
      'max-lines-per-function': 'off',
      'max-statements': 'off',
      'max-depth': 'off',
      'sonarjs/no-duplicate-string': 'off',
    },
  },
];
