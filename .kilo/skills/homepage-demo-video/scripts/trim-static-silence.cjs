#!/usr/bin/env node
// 迭代裁剪：仅删除“音频静默且画面静止”的区间，保留语音和任何运动画面。
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const FFMPEG = process.env.FFMPEG || '/opt/homebrew/bin/ffmpeg';
const FFPROBE = process.env.FFPROBE || '/opt/homebrew/bin/ffprobe';
const inputDir = path.resolve(process.argv[2] || '');
const outputDir = path.resolve(process.argv[3] || '');
const maxPasses = Number(process.argv[4] || 3);
if (!inputDir || !outputDir) {
  console.error('用法: node trim-static-silence.cjs <inputDir> <outputDir> [maxPasses]');
  process.exit(2);
}
if (inputDir === outputDir) {
  console.error('inputDir 与 outputDir 必须不同');
  process.exit(2);
}
const files = fs.readdirSync(inputDir).filter((f) => f.endsWith('.mp4')).sort();
if (files.length === 0) throw new Error('未找到 mp4');
fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 300 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')}\n${r.stderr}`);
  return r.stdout;
};
const durationOf = (file) => Number(run(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).trim());
const STEP = 0.05;

function analyze(file, relative) {
  const total = durationOf(file);
  const pcm = spawnSync(FFMPEG, ['-v', 'error', '-i', file, '-vn', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], { maxBuffer: 300 * 1024 * 1024 }).stdout;
  const sr = 16000;
  const bins = Math.ceil(total / STEP);
  const energy = new Float64Array(bins);
  const count = new Int32Array(bins);
  for (let i = 0; i < pcm.length / 2; i++) {
    const b = Math.min(bins - 1, Math.floor((i / sr) / STEP));
    energy[b] += Math.pow(pcm.readInt16LE(i * 2) / 32768, 2);
    count[b]++;
  }
  const levels = Array.from(energy, (sum, i) => (count[i] ? Math.sqrt(sum / count[i]) : 0));
  const p20 = [...levels].sort((a, b) => a - b)[Math.floor(bins * 0.2)];
  const quietThreshold = Math.max(0.015, p20 * 1.5);
  const quiet = levels.map((v, i) => (count[i] ? v < quietThreshold : true));

  const width = 160;
  const height = 90;
  const fps = 10;
  const gray = spawnSync(FFMPEG, ['-v', 'error', '-i', file, '-vf', `fps=${fps},scale=${width}:${height},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 300 * 1024 * 1024 }).stdout;
  const frameSize = width * height;
  const frameCount = Math.floor(gray.length / frameSize);
  const stillBins = new Uint8Array(bins);
  for (let f = 1; f < frameCount; f++) {
    let diff = 0;
    const prev = (f - 1) * frameSize;
    const curr = f * frameSize;
    for (let i = 0; i < frameSize; i++) diff += Math.abs(gray[prev + i] - gray[curr + i]);
    if (diff / frameSize < 0.06) {
      const from = Math.floor((f / fps) / STEP);
      const to = Math.min(bins, Math.floor(((f + 1) / fps) / STEP));
      for (let i = from; i < to; i++) stillBins[i] = 1;
    }
  }

  const dead = [];
  let start = null;
  for (let i = 0; i <= bins; i++) {
    const isDead = i < bins && quiet[i] && stillBins[i];
    if (isDead && start === null) start = i;
    if (!isDead && start !== null) {
      const a = start * STEP;
      const b = i * STEP;
      if (b - a >= 0.58) dead.push([a, b]);
      start = null;
    }
  }
  const pad = 0.08;
  const rawCuts = [];
  for (const [a, b] of dead) {
    const cutStart = a + pad;
    const cutEnd = b - pad;
    if (cutEnd - cutStart >= 0.2) rawCuts.push([+cutStart.toFixed(2), +cutEnd.toFixed(2)]);
  }
  const cuts = [];
  for (const cut of rawCuts) {
    const last = cuts.at(-1);
    if (last && cut[0] - last[1] <= 0.28) last[1] = cut[1];
    else cuts.push([...cut]);
  }
  return { file: relative, total: +total.toFixed(3), cuts };
}

function encodeTrimmed(input, output, total, cuts) {
  const keeps = [];
  let cursor = 0;
  for (const [a, b] of cuts) {
    if (a > cursor + 0.01) keeps.push([cursor, a]);
    cursor = b;
  }
  if (cursor < total - 0.01) keeps.push([cursor, total]);
  if (keeps.length === 0) throw new Error(`裁剪后无剩余内容: ${input}`);
  const expr = keeps.map(([a, b]) => `between(t,${a.toFixed(4)},${b.toFixed(4)})`).join('+');
  run(FFMPEG, [
    '-y', '-loglevel', 'error', '-i', input,
    '-filter_complex', `[0:v]select='${expr}',setpts=N/FRAME_RATE/TB[v];[0:a]aselect='${expr}',asetpts=N/SR/TB[a]`,
    '-map', '[v]', '-map', '[a]', '-r', '30',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart',
    output,
  ]);
  return keeps.length;
}

let passInput = inputDir;
const reports = [];
for (let pass = 1; pass <= maxPasses; pass++) {
  const passOutput = path.join(outputDir, `.pass-${pass}`);
  fs.mkdirSync(passOutput, { recursive: true });
  const entries = [];
  let totalCuts = 0;
  for (const file of files) {
    const source = path.join(passInput, file);
    const target = path.join(passOutput, file);
    const plan = analyze(source, file);
    totalCuts += plan.cuts.length;
    if (plan.cuts.length === 0) fs.copyFileSync(source, target);
    else {
      const keeps = encodeTrimmed(source, target, plan.total, plan.cuts);
      entries.push({ file, cuts: plan.cuts, keeps, duration: durationOf(target) });
    }
    console.log(`pass ${pass} ${file}: cuts=${plan.cuts.length} duration=${durOr(target, plan.total)}`);
  }
  reports.push({ pass, totalCuts, entries });
  passInput = passOutput;
  if (totalCuts === 0) break;
}
for (const file of files) {
  const done = path.join(passInput, file);
  fs.copyFileSync(done, path.join(outputDir, file));
}
for (const name of fs.readdirSync(outputDir)) {
  if (name.startsWith('.pass-')) fs.rmSync(path.join(outputDir, name), { recursive: true, force: true });
}
fs.writeFileSync(path.join(outputDir, 'trim-report.json'), JSON.stringify(reports, null, 2));

function durOr(file, fallback) {
  try { return durationOf(file).toFixed(3); } catch { return fallback; }
}
