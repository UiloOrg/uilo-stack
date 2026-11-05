import config from '@uilo/lint-config/stylelint';

export default { ...config, ignoreFiles: [...config.ignoreFiles, 'packages/**', 'docs/**'] };
