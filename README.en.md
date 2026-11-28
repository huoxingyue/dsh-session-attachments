<h1 align="center">Session attachments · dsh-session-attachments</h1>

<p align="center">Find and preview every image and file you uploaded in DeepSeek Harness, in one place</p>

<p align="center">
  <img src="https://img.shields.io/badge/DSH-%E2%89%A50.2.2-3964FE?style=flat-square" alt="DSH 0.2.2+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT"></a>
</p>

<p align="center"><a href="README.md">简体中文</a> | <b>English</b></p>

DSH keeps every screenshot and file you upload, but nothing in the app lists them. Finding an image you sent a few days ago means scrolling through old chats.

This plugin adds two entry points:

| Entry | Where | Shows |
|---|---|---|
| **Attachments** page | Left sidebar of the main window | Uploads from every session |
| **Attachments** tab | Right panel inside a session | Uploads from the current session |

## Highlights

- **No more scrolling**: uploads from all sessions, grouped by day. Search by file name or session title.
- **Know where it came from**: each item shows its session and turn, with one click back to the session.
- **See it full size**: opens in the DSH built-in previewer, nothing else to install.
- **No extra disk space**: on macOS, previews use APFS clones instead of copies.
- **Stays on your machine**: no network, no model calls, no changes to your attachments or session history.
- **Works out of the box**: no settings, no build step, Chinese and English UI.

## Install

Requires DeepSeek Harness 0.2.2 or later (tested on 0.2.2-rc.5).

```text
Left sidebar: Plugins → Install a third-party plugin → Add plugin
└─ Package name or address:
   https://github.com/huoxingyue/dsh-session-attachments
```

Reload the page (`Cmd + R`) after installing.

<details>
<summary>Other ways to install</summary>

In the same **Add plugin** dialog you can also enter:

- the npm package name `dsh-session-attachments` (once published)
- the full path of a local clone of this repository (for development)

</details>

## Usage

### 1. Attachments page: left sidebar of the main window

```text
Left sidebar (next to Plugins and Artifacts) → Attachments
├─ Search box: file name or session title
├─ Type: All / Images / Documents / Other
├─ Sort: Most recent / By session / By size
└─ Row actions
   ├─ Preview: switch to the session and open the file in the right panel
   └─ Go to session: open the session, with a note on which turn the file is in
```

### 2. Attachments tab: right panel inside a session

```text
Open a session → expand the right panel → New tab (+)
└─ On the Start page, choose Attachments
   ├─ Images on top, as a thumbnail grid
   ├─ Files below, as a list
   └─ Click any item to preview it in the right panel
```

## Privacy and data

The plugin only touches these local locations:

| Access | Location | Purpose |
|---|---|---|
| Read | `~/.dsh/sessions/` | Find your uploads in session history |
| Read | `~/.dsh/attachments/v1/` | Read attachment content for thumbnails |
| Write | `.attachments/` in the workspace | Place a clone for preview, since the DSH previewer only opens workspace files |

To keep `.attachments/` out of Git, add `.attachments/` to the workspace `.gitignore`.

## Known limitations

- Lists only files you uploaded, not files the agent produced.
- **Go to session** opens the session and shows the turn number, but cannot scroll to the image. DSH does not expose a "go to turn" API to plugins yet.
- Outside macOS APFS volumes, previewing copies the file.
- Attachments from archived or deleted sessions are still listed, but cannot be previewed or opened in their session.

## Uninstall

```text
Left sidebar: Plugins → Installed → Session attachments → Uninstall
```

Your original attachments are untouched. The `.attachments/` folders in your workspaces are not removed automatically; delete them by hand if you no longer need them.

## Feedback

Report bugs and ideas in [Issues](https://github.com/huoxingyue/dsh-session-attachments/issues), with your DSH version and the steps you took. Release notes are in the [CHANGELOG](CHANGELOG.md).

## License

[MIT](LICENSE) © 2026 huoxingyue. This is a community plugin and is not affiliated with DeepSeek.
