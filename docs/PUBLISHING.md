# 维护者：发布清单

这份文件给维护者自己看，不发给插件用户，所以不写进 npm 包里。

## 一、发到 npm 前检查

```sh
npm pack --dry-run   # 看清单：应该 11 个文件、约 19 kB
npm whoami           # 应该打印 huoxingyue
```

清单里必须有 `package.json`、`index.js`、`client.js`、`cordis.patch.yml`、`locale/*.json`、`icon.svg`。少了 `cordis.patch.yml` 或 `dsh.bundle` 字段，插件就装不上。

## 二、发布

只 `npm login` 是不够的：网页登录拿到的是会话 token，直接 `npm publish` 会报
`403 ... Two-factor authentication or granular access token with bypass 2fa enabled is required`。

正确做法是建一个 granular access token：

```text
https://www.npmjs.com/settings/<用户名>/tokens/granular-access-tokens/new
  ├─ Permissions：Read and write (publish and stage)
  ├─ Packages：All packages（未上架的包无法单独勾选）
  ├─ 勾选 Bypass two-factor authentication（账号没开 2FA 时这条是必须的）
  └─ Expiration：7 days
```

拿到 token 后直接喂给命令，不要写进文件、不要打印：

```sh
TOKEN="$(pbpaste)"   # 页面上点 Copy，token 走剪贴板
npm publish --access public --cache /tmp/npm-cache --//registry.npmjs.org/:_authToken="$TOKEN"
```

发完立刻在 Tokens 页面删掉这个 token。

`version` 每次发布必须比上一次大。改版本号 → 提交 → 再发。

## 二·五、发布后不是立刻能装

npm 现在会自动审核新版本，中间会挂一个占位版本：

```text
刚 publish  →  包页面显示 0.0.0-stage（临时占位）
            →  Versions 标签里 0.1.0 状态 Validating
            →  审核通过后自动变成可安装（实测约 5 分钟）
```

审核期间 `npm i <包名>` 会装到占位版本，别慌，等状态变成 Published 再验证。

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
| `403 ... 2FA or granular access token with bypass 2fa` | 用的是网页登录 token；改建 granular token 并勾 Bypass 2FA |
| `EPERM ... ~/.npm/_cacache` | `~/.npm` 缓存目录不可写；加 `--cache /tmp/npm-cache` |
| 包页面显示 `0.0.0-stage` | 正常，npm 自动审核期间的占位版本，等几分钟 |
| `EOTP` | 账号开了两步验证，发布时要输入一次性验证码 |
| `403 You do not have permission` | 包名已被别人占用 |
| `EPUBLISHCONFLICT` | 同一个版本号发过第二次，改版本号 |
| `EBADENGINE` | 使用者的 Node 太旧，只是警告，不影响安装 |
