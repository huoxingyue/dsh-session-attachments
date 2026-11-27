# dsh-session-attachments

A [DeepSeek Harness](https://github.com/deepseek-ai) plugin that lists the images and files you uploaded, per session and across sessions, and opens them in the built-in previewer.

- **Right panel → Attachments**: this session's uploads (image grid + file list, with the turn number).
- **Left sidebar → Attachments**: every session's uploads, with search, type filter, sorting and "go to session".

## Install

In DSH open **Plugins → Add from folder** and pick this directory, or install the npm package `dsh-session-attachments`.

## How it works

- The Host half reads session logs under `~/.dsh/sessions` (multi-frame zstd JSONL) and collects `image` / `file` blocks from `user/message` events.
- Bytes come from the local attachment store under `~/.dsh/attachments/v1`.
- Opening an attachment clones it into `<workspace>/.attachments/<session>/<sha8>/<name>` (APFS clone, else a plain copy), then opens that path in the right panel, because DSH's previewer only reads workspace files.

Routes (same-origin, served by DSH's connection layer): `GET api/session-attachments.list`, `GET api/session-attachments.raw`, `POST api/session-attachments.open`.

## License

MIT
