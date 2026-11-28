<h1 align="center">会话附件 · dsh-session-attachments</h1>

<p align="center">把你在 DeepSeek Harness 对话里上传过的图片和文件，集中到一处找回、预览</p>

<p align="center">
  <img src="https://img.shields.io/badge/DSH-%E2%89%A50.2.2-3964FE?style=flat-square" alt="DSH 0.2.2+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT"></a>
</p>

<p align="center"><b>简体中文</b> | <a href="README.en.md">English</a></p>

DSH 会保存你上传的每一张截图和每一个文件，但界面上没有地方把它们列出来。想找回几天前发过的一张图，只能翻聊天记录。

这个插件加了两个入口：

| 入口 | 在哪里 | 看什么 |
|---|---|---|
| 「附件库」 | 主界面左侧栏 | 所有会话上传过的附件 |
| 「附件」页 | 会话里的右侧面板 | 当前会话上传过的附件 |

## 亮点

- **不用翻聊天记录**：所有会话的附件按天排好，搜文件名或会话标题就能找到。
- **知道出处**：每个附件都标出来自哪个会话、第几轮，一键跳回原会话。
- **直接放大看**：点开就用 DSH 自带的预览器，不用另装查看工具。
- **不多占磁盘**：macOS 上预览用 APFS 克隆，不复制文件内容。
- **只在本机运行**：不联网，不调用模型，不改动原附件和会话记录。
- **装上就能用**：不用配置，也不用构建，中英文界面自动切换。

## 安装

需要 DeepSeek Harness 0.2.2 及以上（在 0.2.2-rc.5 上测试过）。

```text
左侧栏「插件」→ 安装第三方插件 → 添加插件
└─ 在「包名或地址」里填：
   https://github.com/huoxingyue/dsh-session-attachments
```

装好后刷新页面（`Cmd + R`）。

<details>
<summary>其他安装方式</summary>

在同一个「添加插件」对话框里，也可以填：

- npm 包名 `dsh-session-attachments`（发布到 npm 后可用）
- 本机目录的完整路径（先 `git clone` 本仓库，适合改代码）

</details>

## 使用

### 1. 附件库：在主界面左侧栏

```text
左侧栏（「插件」「作品」那一列）→ 附件库
├─ 搜索框：搜文件名或会话标题
├─ 类型：全部 / 图片 / 文档 / 其他
├─ 排序：最近上传 / 按会话 / 按大小
└─ 每一行右侧
   ├─ 预览：切到原会话，在右侧面板打开这个附件
   └─ 跳回原会话：打开原会话，底部提示附件在第几轮
```

### 2. 附件页：在会话的右侧面板

```text
打开一个会话 → 展开右侧面板 → 新标签页（+）
└─ 在「开始」页点「附件」
   ├─ 上面是图片，缩略图网格
   ├─ 下面是文件，列表
   └─ 点任意一项，在右侧面板里预览
```

## 隐私与数据

插件只读写本机的这几个位置：

| 读或写 | 位置 | 用途 |
|---|---|---|
| 读 | `~/.dsh/sessions/` | 从会话记录里找出你上传的附件 |
| 读 | `~/.dsh/attachments/v1/` | 读附件内容，显示缩略图 |
| 写 | 工作区里的 `.attachments/` | 预览时放一份克隆，DSH 预览器只能打开工作区里的文件 |

不想让 `.attachments/` 进 Git，在工作区的 `.gitignore` 里加一行 `.attachments/`。

## 已知限制

- 只列你上传的附件，不含 Agent 生成的文件。
- 「跳回原会话」只能打开会话并提示轮次，不能直接滚到那张图。DSH 目前没有给插件开放跳到指定轮次的接口。
- 不是 macOS APFS 磁盘时，预览会复制一份文件。
- 已归档或已删除的会话，附件仍会列出，但不能预览和跳回。

## 卸载

```text
左侧栏「插件」→ 已安装 → 会话附件 → 卸载
```

原附件不受影响。各工作区里的 `.attachments/` 目录不会自动删除，不需要可以手动删掉。

## 反馈

问题和建议请提 [Issue](https://github.com/huoxingyue/dsh-session-attachments/issues)，附上 DSH 版本和操作步骤。更新记录见 [CHANGELOG](CHANGELOG.md)。

## 许可

[MIT](LICENSE) © 2026 huoxingyue。本插件为社区作品，与 DeepSeek 官方无关。
