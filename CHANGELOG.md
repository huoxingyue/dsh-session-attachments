# Changelog

本文件记录每个版本的变化。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [0.1.1] - 2026-12-02

### 安全

- 只把被动内容（图片、音视频、PDF、纯文本）交给 DSH 预览器；HTML、SVG、脚本等主动内容不再在应用内渲染，改为经 `.download` 接口以附件形式下载，文件名保留原样。
- 下载响应固定 `application/octet-stream` 并带 `X-Content-Type-Options: nosniff`，避免浏览器按内容嗅探成可执行页面。

### 修复

- 附件库判断会话是否可跳转时的兜底：会话列表快照缺少 `ids` 字段时改用 `items` 推导，避免整库被误判、跳转按钮全部停用。
- 「会话已不可用」提示补充刷新指引；已归档会话不再误报为不可用（列表为空时放行）。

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
