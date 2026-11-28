# 会话附件 · dsh-session-attachments

中文 | [English](README.en.md)

[DeepSeek Harness](https://github.com/deepseek-ai)（DSH）插件：把你在对话里上传过的图片和文件集中列出来，随时找到、点开预览、跳回原会话。

<!-- 截图待补：docs/screenshots/library.png（附件库总览） -->
![附件库](docs/screenshots/library.png)

## 一、为什么需要它

DSH 会保存你上传的附件，但没有地方把它们列出来。

| 你想做的事 | 没有插件时 | 装了插件后 |
|---|---|---|
| 找回前几天发过的一张截图 | 翻聊天记录，或去 `~/.dsh/attachments` 里找没有文件名的文件 | 左侧「附件库」按天列出，可搜索 |
| 看本会话传过哪些文件 | 往上滚动整段对话 | 右侧「附件」页一屏看完 |
| 放大看一张图 | 只能在消息里看缩略图 | 用 DSH 自带预览器打开 |
| 知道图是哪个会话发的 | 记不住 | 每条都标出会话和第几轮 |

## 二、功能

### 1. 右侧面板「附件」页：只看当前会话

- 图片在上，以缩略图网格显示；文件在下，以列表显示。
- 每项标出大小、上传时间、第几轮上传。
- 点一下，在右侧用 DSH 自带预览器打开。

### 2. 左侧栏「附件库」：看所有会话

- 按天分组的表格：文件名、所在会话、上传时间、大小。
- 搜索文件名或会话标题。
- 按类型筛选：全部 / 图片 / 文档 / 其他。
- 排序：最近上传 / 按会话 / 按大小。
- 「预览」：切到那个会话，并在右侧打开附件。
- 「跳回原会话」：打开那个会话，底部提示附件在第几轮。

### 3. 不额外占空间的预览

DSH 的预览器只能打开工作区里的文件。点开附件时，插件把它放进工作区的 `.attachments/` 目录：

- macOS 的 APFS 磁盘上用克隆（copy-on-write，写时复制），不额外占用磁盘。
- 不支持克隆的磁盘上才普通复制。

## 三、适用场景

- 经常往对话里贴截图、设计稿、报错图，事后要找回。
- 一个会话里传了很多文件，想快速核对传过哪些。
- 跨多个工作区、多个会话工作，想在一个地方看全部附件。
- 想把某张图放大看细节，而不是只看消息里的缩略图。

## 四、安装

### 1. 环境要求

| 项 | 要求 |
|---|---|
| DeepSeek Harness | 0.2.2 及以上（在 0.2.2-rc.5 上测试） |
| 系统 | macOS（克隆预览）；其他系统可用，预览时会复制文件 |

### 2. 从 GitHub 安装

```text
DSH 左侧栏「插件」
└─ 安装第三方插件
   └─ 添加插件 → 包名或地址 填入：
      https://github.com/huoxingyue/dsh-session-attachments
```

安装后刷新页面（`Cmd + R`）。

### 3. 从 npm 安装（发布到 npm 后可用）

在同一个「添加插件」对话框里填包名：

```text
dsh-session-attachments
```

### 4. 从本地目录安装（开发用）

```bash
git clone https://github.com/huoxingyue/dsh-session-attachments.git
```

在「添加插件」里填克隆下来的目录的完整路径。改代码后刷新页面即可生效。

## 五、使用说明

### 1. 看本会话的附件

```text
打开右侧面板 → 新建标签页 → 选「附件」
└─ 点任意图片或文件 → 在右侧预览
```

<!-- 截图待补：docs/screenshots/session-tab.png -->
![右侧附件页](docs/screenshots/session-tab.png)

### 2. 在附件库里找附件

```text
左侧栏「附件库」
├─ 顶部搜索框：按文件名或会话标题搜
├─ 类型按钮：全部 / 图片 / 文档 / 其他
├─ 右上下拉框：切换排序
└─ 每行右侧：
   ├─ 眼睛图标「预览」 → 切到原会话并在右侧打开
   └─ 箭头图标「跳回原会话」 → 打开原会话
```

<!-- 截图待补：docs/screenshots/preview.png -->
![预览附件](docs/screenshots/preview.png)

### 3. 跳回原会话

点「跳回原会话」后，底部会提示「这张图在第 N 轮」，用会话里的轮次导航就能跳到那一轮。提示 8 秒后自动消失，也可以点 × 关掉。

<!-- 截图待补：docs/screenshots/jump-notice.png -->
![跳回原会话后的提示](docs/screenshots/jump-notice.png)

## 六、隐私与数据

插件只在本机读文件，不联网，不调用模型，不往任何地方发送数据。

| 读或写 | 位置 | 用途 |
|---|---|---|
| 读 | `~/.dsh/sessions/` 下的会话日志 | 找出每条用户消息里的图片和文件 |
| 读 | `~/.dsh/attachments/v1/` | 读取附件内容，显示缩略图 |
| 写 | 当前工作区的 `.attachments/<会话>/` | 点开预览时放一份克隆（或副本） |

插件不删除、不修改原附件，也不改会话记录。

不想让 `.attachments/` 进 Git，在工作区的 `.gitignore` 里加一行：

```text
.attachments/
```

## 七、已知限制

- 只列用户上传的附件，不含 Agent 生成的文件。
- 「跳回原会话」只能打开会话，不能直接滚到那张图。DSH 目前没有给插件开放「跳到第几轮」的接口，所以改为提示轮次。
- 预览复用 DSH 自带预览器，它支持哪些格式，这里就能看哪些格式。
- 非 APFS 磁盘或非 macOS 系统上，预览时会复制一份文件，占用相应空间。
- 已归档或已删除的会话，附件仍会列出，但「预览」「跳回」按钮不可用。

## 八、卸载

```text
DSH 左侧栏「插件」→ 已安装 → 会话附件 → 卸载
```

卸载后右侧「附件」页和左侧「附件库」会消失。你的原附件不受影响。各工作区里的 `.attachments/` 目录不会自动删除，不需要时可以手动删掉。

## 九、工作原理（给开发者）

```text
dsh-session-attachments
├─ index.js     Host 端（Node）：读会话日志与附件存储，提供 3 个接口
├─ client.js    Client 端（网页）：右侧「附件」页、左侧「附件库」、跳回提示
├─ locale/      插件名称与说明（中 / 英）
└─ docs/        截图
```

| 接口 | 作用 |
|---|---|
| `GET api/session-attachments.list` | 列出附件；带 `?session=` 只列一个会话 |
| `GET api/session-attachments.raw` | 返回附件原始内容（缩略图用） |
| `POST api/session-attachments.open` | 把附件克隆进工作区，返回预览路径 |

- 会话日志是多帧 zstd 压缩的 JSONL，插件逐帧解压，只解析 `user/message` 等少数事件类型。
- 结果按文件大小和修改时间缓存，日志没变就不重复解析。
- 接口走 DSH 自带的连接层，和 DSH 页面同源，沿用 DSH 的登录校验。

## 十、反馈与贡献

- 问题和建议：[GitHub Issues](https://github.com/huoxingyue/dsh-session-attachments/issues)
- 更新记录：[CHANGELOG.md](CHANGELOG.md)

## 许可

[MIT](LICENSE)

本插件为社区作品，与 DeepSeek 官方无关。
