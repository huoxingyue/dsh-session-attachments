# Session attachments

Collects the images and files you uploaded in conversations so you can find and preview them again.

## Two places

- **Attachments tab in the right panel**: the current session only. Images on top as thumbnails, files below as a list, each marked with the turn it was sent in.
- **Attachments page in the left sidebar**: every session. Search, filter by type, sort by time, session or size, and jump back to the session.

## What opening does

The built-in previewer only opens files inside the workspace, so opening an attachment places it at `.attachments/<session>/` in that session's workspace:

- On APFS it is a copy-on-write clone and takes no extra disk space.
- Without clone support it falls back to a plain copy.

Add `.attachments/` to the workspace `.gitignore` if you keep the workspace in Git.

## What it does not do

- It never deletes or changes the stored attachments.
- It lists only what users uploaded, not files the agent produced.
