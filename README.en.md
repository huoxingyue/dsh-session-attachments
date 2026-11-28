# Session attachments · dsh-session-attachments

[中文](README.md) | English

A [DeepSeek Harness](https://github.com/deepseek-ai) (DSH) plugin that lists the images and files you uploaded in your conversations, so you can find them, preview them, and go back to the session they came from.

<!-- Screenshot pending: docs/screenshots/library.png -->
![Attachments library](docs/screenshots/library.png)

## Why

DSH keeps your uploads, but nothing lists them.

| You want to | Without the plugin | With the plugin |
|---|---|---|
| Find a screenshot you sent days ago | Scroll old chats, or dig through unnamed files in `~/.dsh/attachments` | The **Attachments** page lists them by day, with search |
| See what you uploaded in this session | Scroll the whole conversation | The **Attachments** tab shows them on one screen |
| Look at an image at full size | Only the thumbnail in the message | Open it in the built-in previewer |
| Know which session an image came from | Remember it yourself | Every item shows its session and turn |

## Features

### Right panel: Attachments tab (this session)

- Images on top as a thumbnail grid, files below as a list.
- Each item shows its size, upload time, and turn.
- Click one to open it in the built-in previewer.

### Left sidebar: Attachments page (every session)

- A table grouped by day: file name, session, upload time, size.
- Search by file name or session title.
- Filter by type: All / Images / Documents / Other.
- Sort by most recent, by session, or by size.
- **Preview** switches to that session and opens the file in the right panel.
- **Go to session** opens the session and shows which turn the file is in.

### Preview without using extra disk space

The DSH previewer only opens files inside the workspace. When you open an attachment, the plugin places it under `.attachments/` in the workspace:

- On macOS APFS volumes it makes a clone (copy-on-write), which uses no extra space.
- Elsewhere it falls back to a plain copy.

## When to use it

- You often paste screenshots, mockups, or error images into chats and need them later.
- One session has many uploads and you want to check what is there.
- You work across several workspaces and sessions and want one place for every attachment.
- You want to inspect an image at full size instead of the message thumbnail.

## Install

### Requirements

| Item | Requirement |
|---|---|
| DeepSeek Harness | 0.2.2 or later (tested on 0.2.2-rc.5) |
| OS | macOS for clone previews; other systems work and copy files on preview |

### From GitHub

```text
DSH left sidebar: Plugins
└─ Install a third-party plugin
   └─ Add plugin → Package name or address:
      https://github.com/huoxingyue/dsh-session-attachments
```

Reload the page (`Cmd + R`) after installing.

### From npm (once published)

Enter the package name in the same **Add plugin** dialog:

```text
dsh-session-attachments
```

### From a local directory (development)

```bash
git clone https://github.com/huoxingyue/dsh-session-attachments.git
```

Enter the full path of the cloned directory in **Add plugin**. Reload the page after editing the code.

## Usage

### This session's attachments

```text
Right panel → new tab → Attachments
└─ Click any image or file → it opens in the right panel
```

<!-- Screenshot pending: docs/screenshots/session-tab.png -->
![Attachments tab](docs/screenshots/session-tab.png)

### Find an attachment in the library

```text
Left sidebar: Attachments
├─ Search box: file name or session title
├─ Type buttons: All / Images / Documents / Other
├─ Sort menu (top right)
└─ Row actions:
   ├─ Eye icon "Preview" → switch to the session and open the file
   └─ Arrow icon "Go to session" → open the session
```

<!-- Screenshot pending: docs/screenshots/preview.png -->
![Previewing an attachment](docs/screenshots/preview.png)

### Go back to the session

After **Go to session**, a notice at the bottom says which turn the file is in. Use the chat's turn navigator to jump there. The notice closes after 8 seconds, or click × to close it.

<!-- Screenshot pending: docs/screenshots/jump-notice.png -->
![Notice after going to the session](docs/screenshots/jump-notice.png)

## Privacy and data

The plugin only reads files on your machine. It does not go online, call a model, or send data anywhere.

| Access | Location | Purpose |
|---|---|---|
| Read | Session logs under `~/.dsh/sessions/` | Find images and files in each user message |
| Read | `~/.dsh/attachments/v1/` | Read attachment content for thumbnails |
| Write | `.attachments/<session>/` in the current workspace | Place a clone (or copy) when you preview |

It never deletes or changes your original attachments or session history.

To keep `.attachments/` out of Git, add this line to the workspace `.gitignore`:

```text
.attachments/
```

## Known limitations

- Only lists files you uploaded, not files the agent produced.
- **Go to session** opens the session but cannot scroll to the image. DSH does not expose a "go to turn" API to plugins yet, so the plugin shows the turn number instead.
- Preview uses the DSH previewer, so it supports the formats that previewer supports.
- Outside macOS APFS volumes, previewing copies the file and uses that much disk space.
- Attachments from archived or deleted sessions are still listed, but **Preview** and **Go to session** are disabled.

## Uninstall

```text
DSH left sidebar: Plugins → Installed → Session attachments → Uninstall
```

The Attachments tab and page go away. Your original attachments are untouched. The `.attachments/` folders in your workspaces are not removed automatically; delete them by hand if you no longer need them.

## How it works (for developers)

```text
dsh-session-attachments
├─ index.js     Host side (Node): reads session logs and the attachment store, serves 3 routes
├─ client.js    Client side (web): Attachments tab, Attachments page, jump notice
├─ locale/      Plugin name and description (zh / en)
└─ docs/        Screenshots
```

| Route | Purpose |
|---|---|
| `GET api/session-attachments.list` | List attachments; `?session=` limits it to one session |
| `GET api/session-attachments.raw` | Return an attachment's bytes (for thumbnails) |
| `POST api/session-attachments.open` | Clone the attachment into the workspace and return the preview path |

- Session logs are multi-frame zstd-compressed JSONL. The plugin decompresses frame by frame and only parses a few event types such as `user/message`.
- Results are cached by file size and modification time, so unchanged logs are not parsed again.
- Routes go through DSH's own connection layer, on the same origin as the DSH page, and use DSH's authentication.

## Feedback and contributing

- Bugs and ideas: [GitHub Issues](https://github.com/huoxingyue/dsh-session-attachments/issues)
- Release notes: [CHANGELOG.md](CHANGELOG.md)

## License

[MIT](LICENSE)

This is a community plugin and is not affiliated with DeepSeek.
