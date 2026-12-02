# Session attachments dsh-session-attachments

[简体中文](README.md) | English

Find every screenshot and file you have sent in DeepSeek Harness, in one click.

## Sound familiar?

- You sent the AI a screenshot last week and want to look at it again, but the only way is scrolling up through old chats.
- You uploaded a dozen images in one session and want to check which ones.
- You remember sending a file, but not which session it was in.
- The image in the message is too small to read.

## What you get

| You want to | Do this |
|---|---|
| Find an image or file you sent before | Click **Attachments** in the left sidebar, browse by date or search |
| See what this session has | Open **Attachments** in the session's right panel |
| See an image in detail | Click it to open it full size |
| Go back to where you sent it | Click **Go to session**; a note tells you which turn it is in |

No setup. Install, reload the page, and it works.

## How to use it

### 1. Find past attachments: the Attachments page

1. In the left sidebar of the main window, click **Attachments** (below Artifacts).
2. Attachments from every session are listed by day, newest first.
3. To find one fast, type a file name or session title in the search box, or click **Images** or **Documents** to see one type.
4. Each row has two buttons on the right:
   - **Preview** opens the session and shows the file in the right panel.
   - **Go to session** opens the session, and a note at the bottom tells you which turn the file is in. Use the session's turn navigator to get there.

### 2. See this session's attachments: the Attachments tab

1. Open a session and expand the right panel.
2. Click **+** to open a new tab, then choose **Attachments**.
3. Images are shown as thumbnails on top, files as a list below, each marked with its turn.
4. Click any item to open it in the right panel.

## Install

1. In the left sidebar, click **Plugins**, then **Install a third-party plugin**.
2. Paste `dsh-session-attachments` into **Package name or address**, or the full URL `https://github.com/huoxingyue/dsh-session-attachments`
3. Confirm, then reload the page (`Cmd + R`).

Requires DeepSeek Harness 0.2.2 or later.

## FAQ

### 1. Does it upload my files anywhere?

No. The plugin runs only on your computer. It does not go online and does not send your attachments to the AI.

### 2. Does it use extra disk space?

Barely, on a Mac.

When you preview a file, the plugin puts it in a `.attachments` folder in the current workspace. On a Mac this does not copy the file's contents, so it takes almost no space. On other systems it makes a copy.

### 3. Why doesn't Go to session stop right at the image?

DSH does not yet let plugins control where a session scrolls. So the plugin tells you the turn number, and one click on the turn navigator takes you there.

### 4. Are files the AI created listed?

No. Only images and files you uploaded yourself.

### 5. What about sessions I deleted?

Their attachments are still listed, but you cannot preview them or go back to the session.

### 6. Why do HTML and SVG files download instead of opening?

Both formats can carry scripts, and rendering them inside the app would let someone else's code run with your app's privileges. Only passive media — images, audio, video, PDF and plain text — is previewed; everything else is downloaded.

### 7. How do I uninstall it?

Left sidebar: **Plugins** → **Installed** → **Session attachments** → **Uninstall**.

Your uploaded attachments are not affected. The `.attachments` folders in your workspaces stay; delete them by hand if you don't need them.

## Feedback

Found a problem or have an idea? Open an [issue](https://github.com/huoxingyue/dsh-session-attachments/issues). Release notes are in the [CHANGELOG](CHANGELOG.md).

## License

[MIT](LICENSE) © 2026 huoxingyue. A personal project, not affiliated with DeepSeek.
