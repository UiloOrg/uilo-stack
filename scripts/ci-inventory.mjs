import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};

const readModulePaths = (dir) => {
  const file = path.join(dir, '.gitmodules');
  if (!fs.existsSync(file)) return [];
  try {
    const output = execFileSync('git', ['config', '--file', file, '--get-regexp', 'path'], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
    if (!output) return [];
    return output
      .split('\n')
      .map((line) => line.split(' ').slice(1).join(' '))
      .filter(Boolean);
  } catch {
    return [];
  }
};

const workflowStatusOf = (dir, pkg, workflow) => {
  if (!workflow) {
    return pkg?.scripts?.ci || fs.existsSync(path.join(dir, 'Cargo.toml')) ? 'missing' : 'none';
  }
  return workflow.includes('UILO_SUBPACKAGE_CI') ? 'gated' : 'active';
};

const lockfileOf = (dir, pkg) => {
  if (!pkg?.name) return 'n/a';
  const file = path.join(dir, 'pnpm-lock.yaml');
  if (!fs.existsSync(file)) return 'missing';
  return fs.readFileSync(file, 'utf8').includes('127.0.0.1:4873') ? 'loopback' : 'ok';
};

const prePushOf = (dir, pkg) => {
  const hooks = pkg?.['simple-git-hooks'] ?? {};
  if (hooks['pre-push']) return hooks['pre-push'];
  if (fs.existsSync(path.join(dir, 'scripts', 'pre-push.sh'))) return 'scripts/pre-push.sh';
  if (fs.existsSync(path.join(dir, '.githooks', 'pre-push'))) return '.githooks/pre-push';
  return null;
};

const scanRepo = (dir, rel) => {
  const pkg = readJson(path.join(dir, 'package.json'));
  const workflowFile = path.join(dir, '.github/workflows/ci.yml');
  const workflow = fs.existsSync(workflowFile) ? fs.readFileSync(workflowFile, 'utf8') : null;
  return {
    path: rel,
    name: pkg?.name ?? null,
    private: pkg?.private === true,
    repository: pkg?.repository ?? null,
    publishConfig: pkg?.publishConfig ?? null,
    hasCiScript: Boolean(pkg?.scripts?.ci),
    workflowStatus: workflowStatusOf(dir, pkg, workflow),
    prePush: prePushOf(dir, pkg),
    prepare: pkg?.scripts?.prepare ?? null,
    hasNvmrc: fs.existsSync(path.join(dir, '.nvmrc')),
    packageManager: pkg?.packageManager ?? null,
    hasEngines: Boolean(pkg?.engines),
    lockfile: lockfileOf(dir, pkg),
    prepublishOnly: pkg?.scripts?.prepublishOnly ?? null,
    prepack: pkg?.scripts?.prepack ?? null,
    hasChangelogScript: Boolean(pkg?.scripts?.changelog),
    hasChangelog: Boolean(pkg?.scripts?.changelog) || fs.existsSync(path.join(dir, 'CHANGELOG.md')),
    files: pkg?.files ?? null,
  };
};

const scanRules = (dir, rel) => {
  const workflowDir = path.join(dir, '.github/workflows');
  const workflows = fs.existsSync(workflowDir) ? fs.readdirSync(workflowDir) : [];
  return {
    path: rel,
    hasRulesCi: workflows.some((name) =>
      fs.readFileSync(path.join(workflowDir, name), 'utf8').includes('rules-ci'),
    ),
    hasPackageJson: fs.existsSync(path.join(dir, 'package.json')),
    hasLockfile: fs.existsSync(path.join(dir, 'pnpm-lock.yaml')),
  };
};

const packages = [];
const rules = [];
const rulesRoots = ['docs/agents', 'docs/agents.custom'];
const visitRules = (dir, rel) => {
  if (!fs.existsSync(dir)) return;
  rules.push(scanRules(dir, rel));
  for (const sub of readModulePaths(dir)) {
    if (sub.startsWith('docs/')) continue;
    visitRules(path.join(dir, sub), `${rel}/${sub}`);
  }
};
const visit = (base, prefix) => {
  for (const sub of readModulePaths(base)) {
    if (sub.startsWith('docs/')) continue;
    const dir = path.join(base, sub);
    const rel = prefix ? `${prefix}/${sub}` : sub;
    if (!fs.existsSync(dir)) continue;
    if (
      fs.existsSync(path.join(dir, 'package.json')) ||
      fs.existsSync(path.join(dir, 'Cargo.toml'))
    ) {
      packages.push(scanRepo(dir, rel));
    }
    visit(dir, rel);
  }
};

visit(root, '');
for (const ruleRoot of rulesRoots) visitRules(path.join(root, ruleRoot), ruleRoot);

const pathsWhere = (predicate) => packages.filter(predicate).map((item) => item.path);
const publishable = packages.filter((item) => item.name && !item.private);
const byStatus = packages.reduce((acc, item) => {
  acc[item.workflowStatus] = (acc[item.workflowStatus] ?? 0) + 1;
  return acc;
}, {});
const summary = {
  packages: packages.length,
  publishablePackages: publishable.length,
  workflowStatus: byStatus,
  missingWorkflow: pathsWhere(
    (item) => item.workflowStatus === 'missing' || item.workflowStatus === 'none',
  ),
  gatedWorkflow: pathsWhere((item) => item.workflowStatus === 'gated'),
  missingPrePush: pathsWhere((item) => !item.prePush),
  loopbackLockfiles: pathsWhere((item) => item.lockfile === 'loopback'),
  missingLockfiles: pathsWhere((item) => item.lockfile === 'missing'),
  missingNvmrc: pathsWhere((item) => item.name && !item.hasNvmrc),
  missingPackageManager: pathsWhere((item) => item.name && !item.packageManager),
  missingEngines: pathsWhere((item) => item.name && !item.hasEngines),
  publishHygiene: {
    prepublishOnly: pathsWhere((item) => item.name && item.prepublishOnly),
    prepack: pathsWhere((item) => item.name && item.prepack),
    missingChangelog: pathsWhere((item) => item.name && !item.private && !item.hasChangelog),
    prepublishGuardMissing: pathsWhere(
      (item) =>
        item.name &&
        !item.private &&
        item.prepublishOnly &&
        item.prepublishOnly !== 'uilo-release prepublish-guard',
    ),
    missingFiles: pathsWhere((item) => item.name && !item.private && !item.files),
  },
  rules: {
    total: rules.length,
    withoutRulesCi: rules.filter((item) => !item.hasRulesCi).map((item) => item.path),
  },
};

console.log(JSON.stringify({ summary, packages, rules }, null, 2));
