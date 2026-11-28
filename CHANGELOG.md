# Changelog

本文件记录每个版本的变化。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [0.1.0] - 2026-11-28

首个公开版本。

### 新增

- 右侧面板「附件」页：列出当前会话上传的图片（网格）和文件（列表），标出大小、时间、第几轮。
- 左侧栏「附件库」：按天分组列出所有会话的附件，支持搜索、类型筛选、排序。
- 预览：把附件克隆进工作区 `.attachments/`，用 DSH 自带预览器打开；macOS APFS 上不额外占空间。
- 「跳回原会话」：打开原会话，并在底部提示附件在第几轮。
- 插件出错时显示错误信息，不再整页空白。
- 中文、英文界面。

[0.1.0]: https://github.com/huoxingyue/dsh-session-attachments/releases/tag/v0.1.0
