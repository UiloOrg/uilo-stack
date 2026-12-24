#!/usr/bin/env node
// 将 record-session.cjs 生成的有时间戳 JPEG 帧编码为 1440×896/30fps H.264 原始视频。
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.resolve(process.argv[2] || '');
const output = path.resolve(process.argv[3] || path.join(dir, 'raw.mp4'));
const manifestFile = path.join(dir, 'manifest.json');
if (!fs.existsSync(manifestFile)) throw new Error('缺少 manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
const lines = [];
for (let i = 0; i < manifest.frames.length; i++) {
  const frame = manifest.frames[i];
  const next = manifest.frames[i + 1]?.ts ?? manifest.duration;
  const delta = Math.max(0.001, next - frame.ts);
  lines.push(`file '${path.join(dir, 'frames', frame.file)}'\nduration ${delta.toFixed(4)}`);
}
lines.push(`file '${path.join(dir, 'frames', manifest.frames.at(-1).file)}'`);
const listFile = path.join(dir, 'concat.txt');
fs.writeFileSync(listFile, `${lines.join('\n')}\n`);
const result = spawnSync('/opt/homebrew/bin/ffmpeg', [
  '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile,
  '-vf', 'fps=30,format=yuv420p', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-movflags', '+faststart', output,
], { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
if (result.status !== 0) throw new Error(result.stderr);
const probe = spawnSync('/opt/homebrew/bin/ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size', '-of', 'default=noprint_wrappers=1', output], { encoding: 'utf8' });
console.log(probe.stdout.trim());
console.log(output);
