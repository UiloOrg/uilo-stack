#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

const leafRepos = [
  'packages/runtime/launcher',
  'packages/platform/sdk',
  'packages/platform/bridge',
  'packages/platform/tracker',
  'packages/platform/shared',
  'packages/hub/server',
  'packages/hub/admin',
  'packages/kit/packages/core',
  'packages/kit/packages/icons',
  'packages/kit/packages/business',
  'packages/kit/packages/utils',
  'packages/cli/packages/create',
  'packages/cli/packages/dev',
  'packages/cli/packages/build',
  'packages/cli/packages/validate',
  'packages/cli/packages/publish',
];

const aggregateRepos = ['packages/kit', 'packages/cli'];

const devDependencies = {
  '@uilo/lint-config': 'workspace:*',
  eslint: '^9.17.0',
  'lint-staged': '^15.2.11',
  prettier: '^3.4.2',
  'simple-git-hooks': '^2.11.1',
};

const scripts = {
  lint: 'eslint .',
  'lint:fix': 'eslint . --fix',
  format: 'prettier --write .',
  prepare: 'simple-git-hooks',
};

const styleScripts = {
  'lint:style': 'stylelint "**/*.{css,scss,less,vue}" --allow-empty-input',
  'lint:style:fix': 'stylelint "**/*.{css,scss,less,vue}" --fix --allow-empty-input',
};

const styleDevDependency = { stylelint: '^16.12.0' };

const stylelintIgnore = 'dist\nout\ncoverage\nnode_modules\n';

const STYLE_FILE = /\.(vue|css|scss|less)$/;
const IGNORED_DIRS = new Set(['node_modules', 'dist', 'out', 'coverage', '.git', '.turbo']);

const write = (file, content) => fs.writeFileSync(path.join(root, file), content);

const isStyleFile = (name) => STYLE_FILE.test(name);

const isIgnoredDir = (name) => IGNORED_DIRS.has(name);

const isPackagesDir = (start, full) => path.relative(start, full) === 'packages';

const hasStyleFiles = (repo, skipPackages = false) => {
  const start = path.join(root, repo);
  const stack = [start];

  while (stack.length > 0) {
    const dir = stack.pop();
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    if (entries.some((entry) => !entry.isDirectory() && isStyleFile(entry.name))) {
      return true;
    }

    for (const entry of entries) {
      if (!entry.isDirectory() || isIgnoredDir(entry.name)) {
        continue;
      }

      const full = path.join(dir, entry.name);
      if (!skipPackages || !isPackagesDir(start, full)) {
        stack.push(full);
      }
    }
  }

  return false;
};

const removeStylelintFiles = (repo) => {
  for (const file of ['stylelint.config.mjs', '.stylelintignore']) {
    const target = path.join(root, repo, file);
    if (fs.existsSync(target)) {
      fs.rmSync(target);
    }
  }
};

const writeStylelintFiles = (repo, aggregate) => {
  if (aggregate) {
    write(
      `${repo}/stylelint.config.mjs`,
      "import config from '@uilo/lint-config/stylelint';\n\nexport default { ...config, ignoreFiles: [...config.ignoreFiles, 'packages/**'] };\n",
    );
    write(`${repo}/.stylelintignore`, `${stylelintIgnore}packages/\n`);
    return;
  }

  write(`${repo}/stylelint.config.mjs`, "export { default } from '@uilo/lint-config/stylelint';\n");
  write(`${repo}/.stylelintignore`, stylelintIgnore);
};

const applyStylePackage = (pkg, withStylelint) => {
  if (!withStylelint) {
    delete pkg.scripts['lint:style'];
    delete pkg.scripts['lint:style:fix'];
    delete pkg.devDependencies.stylelint;
    return;
  }

  pkg.scripts = { ...pkg.scripts, ...styleScripts };
  pkg.devDependencies = { ...pkg.devDependencies, ...styleDevDependency };
};

const updatePackage = (repo, withStylelint) => {
  const file = path.join(root, repo, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));

  pkg.scripts = { ...pkg.scripts, ...scripts };
  pkg.devDependencies = { ...pkg.devDependencies, ...devDependencies };
  applyStylePackage(pkg, withStylelint);
  pkg['simple-git-hooks'] = { 'pre-commit': 'pnpm exec lint-staged' };
  fs.writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
};

const applyRepoConfig = (repo) => {
  const withStylelint = hasStyleFiles(repo);

  write(`${repo}/eslint.config.mjs`, "export { default } from '@uilo/lint-config/eslint';\n");
  write(
    `${repo}/lint-staged.config.mjs`,
    "export { default } from '@uilo/lint-config/lint-staged';\n",
  );

  if (withStylelint) {
    writeStylelintFiles(repo, false);
  } else {
    removeStylelintFiles(repo);
  }

  updatePackage(repo, withStylelint);
  return withStylelint;
};

const applyAggregateConfig = (repo) => {
  const withStylelint = hasStyleFiles(repo, true);

  write(
    `${repo}/eslint.config.mjs`,
    "import config from '@uilo/lint-config/eslint';\n\nexport default [...config, { ignores: ['packages/**'] }];\n",
  );
  write(
    `${repo}/lint-staged.config.mjs`,
    "export { default } from '@uilo/lint-config/lint-staged';\n",
  );

  if (withStylelint) {
    writeStylelintFiles(repo, true);
  } else {
    removeStylelintFiles(repo);
  }

  updatePackage(repo, withStylelint);
  return withStylelint;
};

const configureRoot = () => {
  write(
    'eslint.config.mjs',
    "import config from '@uilo/lint-config/eslint';\n\nexport default [...config, { ignores: ['packages/**', 'docs/**'] }];\n",
  );
  write('lint-staged.config.mjs', "export { default } from '@uilo/lint-config/lint-staged';\n");
  write(
    'stylelint.config.mjs',
    "import config from '@uilo/lint-config/stylelint';\n\nexport default { ...config, ignoreFiles: [...config.ignoreFiles, 'packages/**', 'docs/**'] };\n",
  );

  const rootPkgFile = path.join(root, 'package.json');
  const rootPkg = JSON.parse(fs.readFileSync(rootPkgFile, 'utf8'));
  rootPkg.scripts = {
    ...rootPkg.scripts,
    'lint:root': 'eslint scripts tests',
    'lint:fix': 'turbo run lint:fix',
    'lint:style': 'turbo run lint:style',
    'lint:style:fix': 'turbo run lint:style:fix',
    format: 'prettier --write .',
    'format:check': 'prettier --check .',
    prepare: 'simple-git-hooks',
  };
  rootPkg.devDependencies = {
    ...rootPkg.devDependencies,
    ...devDependencies,
    ...styleDevDependency,
  };
  rootPkg['simple-git-hooks'] = { 'pre-commit': 'pnpm exec lint-staged' };
  fs.writeFileSync(rootPkgFile, `${JSON.stringify(rootPkg, null, 2)}\n`);

  write(
    '.prettierrc.json',
    `${JSON.stringify(
      {
        semi: true,
        singleQuote: true,
        printWidth: 100,
        trailingComma: 'all',
        arrowParens: 'always',
      },
      null,
      2,
    )}\n`,
  );
  write('.prettierignore', 'node_modules\ndist\nout\ncoverage\npnpm-lock.yaml\npackages\n');
};

const leafStyleRepos = leafRepos.filter((repo) => applyRepoConfig(repo));
const aggregateStyleRepos = aggregateRepos.filter((repo) => applyAggregateConfig(repo));
configureRoot();

console.log(
  `已配置 ${leafRepos.length + aggregateRepos.length} 个子仓与根仓库；启用 stylelint：${[
    ...leafStyleRepos,
    ...aggregateStyleRepos,
  ].join(', ')}。`,
);
