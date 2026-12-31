// 旗舰实测 harness：同一模型、同一批任务，分别给「500 行单文件 AGENTS.md」与
// 「uilo-agents-md 生成的三层入口」执行；支持模型用 READ <path> 读取规则文档。
// 运行：node docs/marketing/experiments/rule-compliance/harness.mjs --runs=5
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  mkdirSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { originalFiles, tasks } from './tasks.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../../..');
const CLI = join(ROOT, 'packages/cli/packages/agents-md/src/cli.mjs');
const THREE_SRC = join(HERE, 'rules/three-tier');
const SINGLE_SRC = join(HERE, 'rules/single');

const arg = (name, fallback) => {
  const hit = process.argv.find((item) => item.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const RUNS = Number(arg('runs', '5'));
const MODEL = arg('model', 'deepseek-ai/DeepSeek-V4.1-Flash');
const TEMPERATURE = Number(arg('temperature', '0.7'));
const MAX_TOKENS = Number(arg('max-tokens', '4096'));
const OUT = resolve(HERE, arg('out', 'results/raw.json'));
const TASK_FILTER = arg('tasks', '') ? arg('tasks', '').split(',') : null;
const VARIANT_FILTER = arg('variants', '') ? arg('variants', '').split(',') : null;
const MAX_ROUNDS = 7;
const BASE_SEED = Number(arg('seed', '20261230'));
const THINKING = arg('thinking', 'on') !== 'off';

const apiKey = execFileSync(
  'security',
  ['find-generic-password', '-s', 'uilo-siliconflow', '-a', 'apikey', '-w'],
  { encoding: 'utf8', timeout: 10000 },
).trim();

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const callModel = async (messages, seed) => {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await fetch('https://api.siliconflow.cn/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: MODEL,
          messages,
          temperature: TEMPERATURE,
          max_tokens: MAX_TOKENS,
          seed,
          enable_thinking: THINKING,
        }),
        signal: AbortSignal.timeout(120000),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 240)}`);
      const data = JSON.parse(text);
      const content = data.choices?.[0]?.message?.content ?? '';
      return { content, usage: data.usage ?? {}, finishReason: data.choices?.[0]?.finish_reason };
    } catch (error) {
      lastError = error;
      if (attempt < 2) await sleep(2000 * (attempt + 1));
    }
  }
  throw lastError;
};

const buildThreeTier = () => {
  const work = mkdtempSync(join(tmpdir(), 'uilo-rules-exp-'));
  const dir = join(work, 'workspace');
  cpSync(THREE_SRC, dir, { recursive: true });
  execFileSync(process.execPath, [CLI, 'build', '--root', dir], { timeout: 60000 });
  return { work, dir, agents: readFileSync(join(dir, 'AGENTS.md'), 'utf8') };
};

const prepareWorkspace = (baseDir, taskId, workRoot) => {
  const dir = join(workRoot, taskId);
  cpSync(baseDir, dir, { recursive: true });
  for (const [rel, content] of Object.entries(originalFiles[taskId])) {
    const target = join(dir, rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content, 'utf8');
  }
  return dir;
};

const singleAgents = readFileSync(join(SINGLE_SRC, 'AGENTS.md'), 'utf8');

const TOOL_HINT = `

---

## 可用工具

如需继续读取规则文档，请在回复中单独输出一行 \`READ <路径>\`（使用入口中的绝对路径，或相对仓库根目录的路径）。工具会返回文件内容；读取完成后，再输出最终文件块。`;

const resolveReadPath = (root, rawPath) => {
  const cleaned = rawPath
    .trim()
    .replace(/^[`'"]|[`'"]$/g, '')
    .replace(/[),.;。；，]+$/g, '');
  if (!cleaned) return null;
  const target = isAbsolute(cleaned) ? resolve(cleaned) : resolve(root, cleaned);
  const rel = relative(root, target);
  if (rel.startsWith('..') || isAbsolute(rel)) return null;
  if (!existsSync(target)) return { target, missing: true };
  return { target, missing: false };
};

const runOne = async ({ taskId, variant, run, entryContent, sandboxRoot }) => {
  const task = tasks.find((item) => item.id === taskId);
  const seed = BASE_SEED + run * 7919 + (variant === 'single' ? 0 : 104729);
  const messages = [
    { role: 'system', content: entryContent + TOOL_HINT },
    { role: 'user', content: task.prompt },
  ];
  const usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0, reasoning_tokens: 0 };
  const reads = [];
  const rounds = [];
  let final = '';
  let finishReason = null;

  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const started = Date.now();
    const {
      content,
      usage: callUsage,
      finishReason: reason,
    } = await callModel(messages, seed + round);
    finishReason = reason;
    usage.prompt_tokens += callUsage.prompt_tokens ?? 0;
    usage.completion_tokens += callUsage.completion_tokens ?? 0;
    usage.total_tokens += callUsage.total_tokens ?? 0;
    usage.reasoning_tokens += callUsage.completion_tokens_details?.reasoning_tokens ?? 0;

    const readLines = [...content.matchAll(/^\s*READ\s+(.+?)\s*$/gm)].map((m) => m[1]);
    const hasFileBlock = /<<<FILE:/.test(content);
    rounds.push({
      round,
      ms: Date.now() - started,
      chars: content.length,
      readCount: readLines.length,
      finishReason: reason,
      promptTokens: callUsage.prompt_tokens ?? 0,
      completionTokens: callUsage.completion_tokens ?? 0,
      reasoningTokens: callUsage.completion_tokens_details?.reasoning_tokens ?? 0,
    });

    if (readLines.length > 0 && !hasFileBlock && round < MAX_ROUNDS - 1) {
      const results = [];
      for (const rawPath of readLines.slice(0, 4)) {
        const resolved = resolveReadPath(sandboxRoot, rawPath);
        if (!resolved) {
          results.push(`无法读取（越界或非法路径）：${rawPath.trim()}`);
          continue;
        }
        if (resolved.missing) {
          results.push(`文件不存在：${rawPath.trim()}`);
          continue;
        }
        const text = readFileSync(resolved.target, 'utf8');
        const shownPath = relative(sandboxRoot, resolved.target) || rawPath.trim();
        reads.push({ path: shownPath, bytes: Buffer.byteLength(text, 'utf8') });
        results.push(`=== FILE ${shownPath} ===\n${text}`);
      }
      messages.push({ role: 'assistant', content });
      messages.push({
        role: 'user',
        content: `工具返回：\n\n${results.join('\n\n')}\n\n如果已获得足够规则，请立即按交付格式输出最终文件块，不要继续读取无关文档。`,
      });
      continue;
    }

    final = content;
    break;
  }

  return {
    task: taskId,
    variant,
    run,
    seed,
    model: MODEL,
    rounds,
    reads,
    usage,
    finishReason,
    final,
  };
};

const main = async () => {
  const three = buildThreeTier();
  const workspaces = mkdtempSync(join(tmpdir(), 'uilo-rules-ws-'));
  const variants = {
    single: { entry: singleAgents, root: SINGLE_SRC },
    'three-tier': { entry: three.agents, root: three.dir },
    'docs-only': {
      entry: readFileSync(join(THREE_SRC, 'AGENTS.project.md'), 'utf8'),
      root: THREE_SRC,
    },
  };
  const selectedTasks = tasks.filter((t) => !TASK_FILTER || TASK_FILTER.includes(t.id));
  const selectedVariants = Object.keys(variants).filter(
    (v) => !VARIANT_FILTER || VARIANT_FILTER.includes(v),
  );
  const results = [];
  const startedAt = new Date().toISOString();
  try {
    for (const task of selectedTasks) {
      for (const variant of selectedVariants) {
        for (let run = 0; run < RUNS; run += 1) {
          const runKey = `${task.id}-${variant}-${run}`;
          const sandboxRoot = prepareWorkspace(
            variants[variant].root,
            task.id,
            join(workspaces, runKey),
          );
          const result = await runOne({
            taskId: task.id,
            variant,
            run,
            entryContent: variants[variant].entry,
            sandboxRoot,
          });
          result.entryBytes = Buffer.byteLength(variants[variant].entry, 'utf8');
          results.push(result);
          console.error(
            `[${task.id}] ${variant} #${run + 1}/${RUNS} rounds=${result.rounds.length} reads=${result.reads.length} tokens=${result.usage.total_tokens} chars=${result.final.length}`,
          );
          mkdirSync(dirname(OUT), { recursive: true });
          writeFileSync(
            OUT,
            JSON.stringify(
              {
                meta: {
                  model: MODEL,
                  thinking: THINKING,
                  temperature: TEMPERATURE,
                  maxTokens: MAX_TOKENS,
                  runs: RUNS,
                  startedAt,
                  singleBytes: Buffer.byteLength(singleAgents, 'utf8'),
                  singleLines: singleAgents.split('\n').length,
                  threeTierEntryBytes: Buffer.byteLength(three.agents, 'utf8'),
                },
                results,
              },
              null,
              2,
            ),
            'utf8',
          );
        }
      }
    }
  } finally {
    rmSync(three.work, { recursive: true, force: true });
    rmSync(workspaces, { recursive: true, force: true });
  }
  console.error(`saved ${results.length} runs to ${OUT}`);
};

await main();
