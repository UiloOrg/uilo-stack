---
name: record-test-readiness
description: 记录：查看发布前测试就绪度、未接入场景与证据缺口时使用（非规范，执行前核实）。
metadata:
  relatedRules: 'testing/pre-release'
  updated: '2027-01-01'
  source: '各包 release.yml / package-release.yml 与测试脚本'
  verify: 'pnpm run ci（根）或各包 pnpm test / test:e2e / test:docs'
---

# 发布前测试就绪度（记录）

- 记录时间：2026-12-29。
- 来源：`docs/agents.custom/testing/pre-release.md` 场景表与门禁说明；本文件不构成规则。
- 自动门禁已接入：Launcher 安装、resources 整包更新、asar 增量补丁、更新回滚、isolated 启动、登录会话、地区/语言、Hub 发布，以及 manifest 签名与故障注入。
- 尚未接入/人工占位：注册/找回/2FA、审核/协议/配额、遥测同意/删除（部分）、单实例/深链/通知、Launcher UI、启动器自身更新、客户端标识、备份恢复；执行前请以规则与各包发布工作流现状复核。
- 已知门禁缺口：原根 `release-gate.mjs` 已按新 CI 方案移除；发布门禁改由各包/应用自身 `pnpm run ci` 与 `release.yml`（`release-confirm` 环境审批）承担。Launcher 生产安装包/签名/公证/商店分发与 Hub 生产部署仍缺现状脚本，发布前必须按人工清单核验并留证。
