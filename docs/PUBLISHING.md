# 维护者：发布清单

这份文件给维护者自己看，不发给插件用户，所以不写进 npm 包里。

## 一、发到 npm 前检查

```sh
npm pack --dry-run   # 看清单：应该 11 个文件、约 19 kB
npm whoami           # 应该打印 huoxingyue
```

清单里必须有 `package.json`、`index.js`、`client.js`、`cordis.patch.yml`、`locale/*.json`、`icon.svg`。少了 `cordis.patch.yml` 或 `dsh.bundle` 字段，插件就装不上。

## 二、发布

```sh
# 首次：登录（会打开浏览器授权）
npm login

# 发布（名字不带 @ 作用域，默认就是公开）
npm publish
```

`version` 每次发布必须比上一次大。改版本号 → 提交 → 再发。

## 三、发完之后做什么

| 动作 | 地址 |
|---|---|
| 确认包页面 | `https://www.npmjs.com/package/dsh-session-attachments` |
| 打 tag 并推 GitHub | `git tag v0.1.0 && git push origin v0.1.0`（本机没凭据时用 GitHub Desktop 推） |
| 建 Release | 仓库 Releases → Draft a new release，说明抄 CHANGELOG |
| 提交到插件广场 | 见下 |

## 四、两个广场的收录方式

| 广场 | 方式 | 拿到什么 |
|---|---|---|
| Awesome DSH Plugin | 提 PR，加 `data/plugins/huoxingyue__dsh-session-attachments.yml` | 进列表，无徽章 |
| Open Plugin Market（dshopen.org） | 提 Issue，需公开源码 + npm 包 | 星数、下载量徽章 |

## 五、下载量徽章什么时候出现

dshopen 从 npm 下载统计里算，发布后第二天到一周内才会有数字，不会立刻显示。

## 六、常见卡点

| 现象 | 原因 |
|---|---|
| `EOTP` | 账号开了两步验证，发布时要输入一次性验证码 |
| `403 You do not have permission` | 包名已被别人占用 |
| `EPUBLISHCONFLICT` | 同一个版本号发过第二次，改版本号 |
| `EBADENGINE` | 使用者的 Node 太旧，只是警告，不影响安装 |
