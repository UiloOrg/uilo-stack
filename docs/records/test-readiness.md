---
name: record-test-readiness
description: 记录：查看发布前测试就绪度、未接入场景与证据缺口时使用（非规范，执行前核实）。
metadata:
  relatedRules: 'testing/pre-release'
  updated: '2026-12-29'
  source: 'scripts/release-gate.mjs'
  verify: 'node scripts/release-gate.mjs'
---

# 发布前测试就绪度（记录）

- 记录时间：2026-12-29。
- 来源：`docs/agents.custom/testing/pre-release.md` 场景表与门禁说明；本文件不构成规则。
- 自动门禁已接入：Launcher 安装、resources 整包更新、asar 增量补丁、更新回滚、isolated 启动、登录会话、地区/语言、Hub 发布，以及 manifest 签名与故障注入。
- 尚未接入/人工占位：注册/找回/2FA、审核/协议/配额、遥测同意/删除（部分）、单实例/深链/通知、Launcher UI、启动器自身更新、客户端标识、备份恢复；执行前请以规则与 `scripts/release-gate.mjs` 现状复核。
- 已知门禁缺口：`release-gate.mjs` 的 install / isolated-start 场景曾调用不存在的根 `scripts/run-e2e.mjs`；修复为 launcher 过滤命令前，该门禁结果不足以作为发布证据。
