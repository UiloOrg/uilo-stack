---
'@uilo/tracker': minor
---

实现可持久化的上报客户端：按 error/event 分组批量发送、Bearer token、连接失败与鉴权失败落盘 `pending-reports`、下次启动补发、20 文件上限、单条 12 MB 先丢截图再截断日志。
