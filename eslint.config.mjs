import config from '@uilo/lint-config/eslint';

export default [...config, { ignores: ['packages/**', 'docs/**'] }];
