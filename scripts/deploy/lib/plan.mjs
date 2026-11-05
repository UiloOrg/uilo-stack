export function planSync(local, remote, options = {}) {
  const localFiles = local?.files ?? {};
  const remoteFiles = remote?.files ?? {};
  const upload = [];
  const skip = [];
  let bytes = 0;
  let totalBytes = 0;

  for (const [path, meta] of Object.entries(localFiles)) {
    totalBytes += meta.size;
    const before = remoteFiles[path];
    if (before && before.size === meta.size && before.sha256 === meta.sha256) {
      skip.push(path);
      continue;
    }
    upload.push({ path, size: meta.size, sha256: meta.sha256 });
    bytes += meta.size;
  }

  const remove =
    options.remove === false
      ? []
      : Object.keys(remoteFiles).filter((path) => !(path in localFiles));
  const savedRatio = totalBytes === 0 ? 0 : 1 - bytes / totalBytes;

  return {
    upload,
    skip,
    remove,
    bytes,
    totalBytes,
    savedRatio,
    changedRatio: totalBytes === 0 ? 0 : bytes / totalBytes,
  };
}

export function formatPlan(plan) {
  return `上传 ${plan.upload.length} 个（${formatBytes(plan.bytes)}），跳过 ${plan.skip.length} 个，删除 ${plan.remove.length} 个；预计节省 ${(plan.savedRatio * 100).toFixed(1)}%。`;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
