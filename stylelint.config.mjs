import config from '@uilo/config/lint/stylelint';

export default { ...config, ignoreFiles: [...config.ignoreFiles, 'packages/**', 'docs/**'] };
