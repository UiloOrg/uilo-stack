# @uilo/test-utils

Uilo 各子仓共享的测试工具库：隔离目录、条件等待、重试、脱敏、截图高亮与 HTML 报告。所有子仓只维护一份实现，第三方项目可直接复用。

## 安装

```bash
pnpm add -D @uilo/test-utils
```

Playwright 相关能力需要 `@playwright/test`（可选 peer，`>=1.49.0`）：

```bash
pnpm add -D @playwright/test
```

## 核心 API

```ts
import { createTempDir, removeTempDir, retry, waitFor, maskEmail, redact } from '@uilo/test-utils';
```

| API                               | 用途                                                   |
| --------------------------------- | ------------------------------------------------------ |
| `withTempDir(fn, options?)`       | 创建独立临时目录，任务结束（含异常）自动清理           |
| `createTempDir` / `removeTempDir` | 手动管理临时目录                                       |
| `waitFor(probe, options?)`        | 条件轮询，命中即返回；支持超时、间隔与 `AbortSignal`   |
| `retry(task, options?)`           | 指数退避重试，支持次数、`shouldRetry` 与 `AbortSignal` |
| `maskEmail(value)`                | 邮箱掩码（`al***@example.com`）                        |
| `redact(value)`                   | 递归脱敏敏感键（password/token/secret 等）与邮箱       |

所有等待都使用条件轮询，不提供固定 `sleep`。

## Playwright

```ts
import { captureStep, highlight, shotCss } from '@uilo/test-utils/playwright';

test('登录', async ({ page }, testInfo) => {
  await page.goto('/login');
  await captureStep(page, testInfo, '01-entry', { selector: '#login-form' });
  await page.fill('#email', 'test@example.com');
  await captureStep(page, testInfo, '02-process', { selector: '#submit', kind: 'focus' });
  await expect(page.getByRole('heading', { name: '工作台' })).toBeVisible();
  await captureStep(page, testInfo, '03-result', { selector: 'main' });
});
```

- 高亮色固定：焦点 `#4F7CFF`、before `#F43F5E`、after `#22C55E`；2px outline + 3px offset + 6px halo。
- 高亮样式只在截图时注入，不进入产品 CSS。
- `captureStep` 会等待目标可见、截图、断言文件非空并附加到 `testInfo`；目标不可见直接报错。

### HTML 报告

```ts
// playwright.config.ts
export default defineConfig({
  reporter: [
    ['list'],
    ['@uilo/test-utils/reporter', { outputDir: 'tests/e2e/artifacts/report', runId: 'local' }],
  ],
});
```

报告输出 `index.html`（结论、用例状态、失败错误、截图、环境）与 `report.json`（可复核依据）；截图内嵌为 base64，单文件离线可打开。

## 第三方使用

- 无内部私有依赖；核心入口只依赖 Node 内置模块。
- Playwright 能力是独立子路径与可选 peer，按需安装。
- 语义化版本；破坏性 API 变更只在大版本发生。
- 许可证：MIT。

## 约束

- 子仓测试不得复制临时目录、等待/重试、截图高亮与报告逻辑，统一依赖本包。
- 新增能力先补本包测试，再在子仓接入。
- 截图与报告路径、命名、视口遵循 `docs/agents/测试环境与纪律.md`。
