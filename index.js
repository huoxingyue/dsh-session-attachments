// dsh-session-attachments: Host half. It reads session logs to list what users
// uploaded, serves attachment bytes for thumbnails, and clones an attachment into
// the session's workspace so DSH's own previewer can open it.
import { constants, existsSync, mkdirSync, readdirSync, readFileSync, statSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'
import { basename, extname, join, relative, isAbsolute } from 'node:path'
import { zstdDecompressSync } from 'node:zlib'

export const name = 'dsh-session-attachments'

const PLUGIN = 'dsh-session-attachments'
const LIST_PATH = '/api/session-attachments.list'
const RAW_PATH = '/api/session-attachments.raw'
const OPEN_PATH = '/api/session-attachments.open'
const DOWNLOAD_PATH = '/api/session-attachments.download'
const CLONE_DIR = '.attachments'
const ZSTD_MAGIC = 0xfd2fb528
const SHA = /^[0-9a-f]{64}$/
const SESSION_ID = /^[A-Za-z0-9._-]{1,200}$/

const dshHome = () => process.env.DSH_HOME || join(homedir(), '.dsh')
const attachmentRoot = () => join(dshHome(), 'attachments', 'v1')
const sessionsRoot = () => join(dshHome(), 'sessions')

/** Split a multi-frame zstd log into frames (same layout DSH writes). */
function zstdFrames(buffer) {
  const frames = []
  let offset = 0
  while (offset + 4 <= buffer.length) {
    const start = offset
    if (buffer.readUInt32LE(offset) !== ZSTD_MAGIC) break
    offset += 4
    if (offset >= buffer.length) break
    const d = buffer.readUInt8(offset)
    offset += 1
    const flag = d >>> 6
    const single = (d & 0x20) !== 0
    const checksum = (d & 0x04) !== 0
    const dict = (d & 3) === 3 ? 4 : d & 3
    const size = flag === 0 ? (single ? 1 : 0) : 1 << flag
    offset += (single ? 0 : 1) + dict + size
    let complete = false
    while (offset + 3 <= buffer.length) {
      const header = buffer.readUIntLE(offset, 3)
      offset += 3
      const type = (header >>> 1) & 3
      offset += type === 1 ? 1 : header >>> 3
      if (offset > buffer.length) break
      if (header & 1) { complete = true; break }
    }
    if (!complete) break
    if (checksum) offset += 4
    if (offset > buffer.length) break
    frames.push(buffer.subarray(start, offset))
  }
  return frames
}

function readLog(file) {
  const raw = readFileSync(file)
  let text = ''
  for (const frame of zstdFrames(raw)) {
    try { text += zstdDecompressSync(frame).toString('utf8') } catch { break }
  }
  return text
}

const WANTED = /"type":\s*"(session|session\/title|turn\/start|user\/message)"/

/** Pull the session's header, title and uploaded attachments out of its log. */
function parseSession(file) {
  const out = { id: '', cwd: '', createdAt: 0, title: '', turns: 0, items: [] }
  let turn = 0
  for (const line of readLog(file).split('\n')) {
    if (!line || !WANTED.test(line.slice(0, 60))) continue
    let event
    try { event = JSON.parse(line) } catch { continue }
    const data = event.data ?? {}
    if (event.type === 'session') {
      out.id = event.id ?? ''
      out.cwd = event.cwd ?? ''
      out.createdAt = Date.parse(event.createdAt ?? '') || event.time || 0
    } else if (event.type === 'session/title') {
      if (typeof data.title === 'string') out.title = data.title
    } else if (event.type === 'turn/start') {
      turn = typeof data.turn === 'number' ? data.turn : turn + 1
      out.turns = Math.max(out.turns, turn)
    } else if (event.type === 'user/message' && Array.isArray(data.content)) {
      data.content.forEach((block, index) => {
        const a = block?.attachment
        if ((block?.type !== 'image' && block?.type !== 'file') || !a) return
        const sha = String(a.attachmentId ?? '').replace(/^sha256:/, '')
        if (!SHA.test(sha)) return
        out.items.push({
          key: `${event.seq}:${index}`,
          sha,
          kind: block.type,
          name: typeof a.name === 'string' && a.name ? basename(a.name) : (block.type === 'image' ? 'image' : 'file'),
          mediaType: a.mediaType ?? '',
          bytes: a.bytes ?? 0,
          width: a.width,
          height: a.height,
          time: event.time ?? 0,
          seq: event.seq ?? 0,
          turn,
        })
      })
    }
  }
  return out
}

const cache = new Map()

/** Every session log on disk, parsed (cached by size and mtime). */
function allSessions() {
  const root = sessionsRoot()
  const result = []
  const seen = new Set()
  let groups = []
  try { groups = readdirSync(root, { withFileTypes: true }) } catch { return result }
  for (const group of groups) {
    if (!group.isDirectory()) continue
    let dirs = []
    try { dirs = readdirSync(join(root, group.name), { withFileTypes: true }) } catch { continue }
    for (const dir of dirs) {
      if (!dir.isDirectory()) continue
      const file = join(root, group.name, dir.name, 'session.v4.jsonl.zstd')
      let stat
      try { stat = statSync(file) } catch { continue }
      seen.add(file)
      const hit = cache.get(file)
      if (hit && hit.size === stat.size && hit.mtimeMs === stat.mtimeMs) { result.push(hit.data); continue }
      let data
      try { data = parseSession(file) } catch { continue }
      if (!data.id) data.id = dir.name
      cache.set(file, { size: stat.size, mtimeMs: stat.mtimeMs, data })
      result.push(data)
    }
  }
  for (const key of cache.keys()) if (!seen.has(key)) cache.delete(key)
  return result
}
const EXT = {
  'image/webp': '.webp', 'image/png': '.png', 'image/jpeg': '.jpg', 'image/gif': '.gif',
  'image/svg+xml': '.svg', 'image/heic': '.heic', 'image/avif': '.avif', 'image/bmp': '.bmp',
}

/** Where the attachment store keeps these bytes. */
function storedPath(item) {
  const root = attachmentRoot()
  if (item.kind === 'image') return join(root, 'objects', item.sha.slice(0, 2), item.sha)
  const named = join(root, 'files', item.sha.slice(0, 2), item.sha, item.name)
  if (existsSync(named)) return named
  return join(root, 'file-objects', item.sha.slice(0, 2), item.sha)
}

/** The file name to show and clone under: images get the extension of their real bytes. */
function displayName(item) {
  if (item.kind !== 'image') return item.name
  const ext = EXT[item.mediaType]
  if (!ext) return item.name
  const current = extname(item.name).toLowerCase()
  if (current === ext || (ext === '.jpg' && current === '.jpeg')) return item.name
  const stem = current ? item.name.slice(0, -current.length) : item.name
  return stem + ext
}

/**
 * Clone the bytes (APFS copy-on-write via `cp -c` on macOS), falling back to a
 * plain copy only when cloning is unavailable. Node's COPYFILE_FICLONE_FORCE is
 * ENOSYS on macOS, so `cp -c` is the reliable way to get a real clone there.
 */
function placeFile(source, target) {
  if (process.platform === 'darwin') {
    try { execFileSync('/bin/cp', ['-c', source, target], { stdio: 'ignore' }); return 'clone' } catch {}
  } else {
    try { copyFileSync(source, target, constants.COPYFILE_FICLONE_FORCE); return 'clone' } catch {}
  }
  copyFileSync(source, target)
  return 'copy'
}

function publicItem(item) {
  return { ...item, name: displayName(item), available: existsSync(storedPath(item)) }
}

function sessionSummary(s) {
  return { id: s.id, cwd: s.cwd, title: s.title, createdAt: s.createdAt, turns: s.turns, count: s.items.length }
}

function findItem(sessionId, key) {
  const session = allSessions().find((s) => s.id === sessionId)
  const item = session?.items.find((i) => i.key === key)
  return session && item ? { session, item } : null
}

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

/**
 * Active content (HTML, SVG, scripts) must never be rendered from this origin, so
 * those files are served as downloads with a neutral content type.
 */
function contentDisposition(name) {
  const fallback = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_').slice(0, 150) || 'download'
  const encoded = encodeURIComponent(name).replace(/'/g, '%27')
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`
}

function registerRoutes(routes) {
  routes.register({
    path: LIST_PATH,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const sessionId = new URL(request.url).searchParams.get('session') ?? ''
      const sessions = allSessions()
      if (sessionId) {
        const session = sessions.find((s) => s.id === sessionId)
        if (!session) return json({ session: null, items: [] })
        return json({ session: sessionSummary(session), items: session.items.map(publicItem) })
      }
      const items = []
      for (const s of sessions) for (const item of s.items) items.push({ ...publicItem(item), sessionId: s.id })
      items.sort((a, b) => b.time - a.time)
      return json({ sessions: sessions.filter((s) => s.items.length > 0).map(sessionSummary), items })
    },
  })
  routes.register({
    path: RAW_PATH,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const params = new URL(request.url).searchParams
      const sessionId = params.get('session') ?? ''
      if (!SESSION_ID.test(sessionId)) return json({ error: 'bad session' }, 400)
      const found = findItem(sessionId, params.get('key') ?? '')
      if (!found) return json({ error: 'not found' }, 404)
      const path = storedPath(found.item)
      if (!existsSync(path)) return json({ error: 'gone' }, 404)
      const type = found.item.mediaType || 'application/octet-stream'
      return new Response(readFileSync(path), {
        headers: { 'content-type': type, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' },
      })
    },
  })
  routes.register({
    path: OPEN_PATH,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const params = new URL(request.url).searchParams
      const sessionId = params.get('session') ?? ''
      if (!SESSION_ID.test(sessionId)) return json({ error: 'bad session' }, 400)
      const found = findItem(sessionId, params.get('key') ?? '')
      if (!found) return json({ error: 'not found' }, 404)
      const { session, item } = found
      if (!session.cwd || !isAbsolute(session.cwd) || !existsSync(session.cwd)) return json({ error: 'workspace missing' }, 409)
      const source = storedPath(item)
      if (!existsSync(source)) return json({ error: 'gone' }, 404)
      const dir = join(session.cwd, CLONE_DIR, sessionId, item.sha.slice(0, 8))
      const target = join(dir, displayName(item))
      if (relative(session.cwd, target).startsWith('..')) return json({ error: 'bad name' }, 400)
      let how = 'existing'
      if (!existsSync(target)) {
        mkdirSync(dir, { recursive: true })
        how = placeFile(source, target)
      }
      return json({ path: target, relative: relative(session.cwd, target), how })
    },
  })
  routes.register({
    path: DOWNLOAD_PATH,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const params = new URL(request.url).searchParams
      const sessionId = params.get('session') ?? ''
      if (!SESSION_ID.test(sessionId)) return json({ error: 'bad session' }, 400)
      const found = findItem(sessionId, params.get('key') ?? '')
      if (!found) return json({ error: 'not found' }, 404)
      const path = storedPath(found.item)
      if (!existsSync(path)) return json({ error: 'gone' }, 404)
      return new Response(readFileSync(path), {
        headers: {
          'content-type': 'application/octet-stream',
          'content-disposition': contentDisposition(displayName(found.item)),
          'x-content-type-options': 'nosniff',
          'cache-control': 'no-store',
        },
      })
    },
  })
}

const ROUTES_RETRY_MS = 100
const ROUTES_TRIES = 100

/** Register the routes, retrying while an older copy of this plugin still holds them. */
function registerWhenFree(sub, warn) {
  let timer
  let gone = false
  sub.effect?.(() => () => { gone = true; clearTimeout(timer) }, `${PLUGIN}: routes`)
  const attempt = (left) => {
    if (gone) return
    const got = []
    try {
      registerRoutes({ register: (route) => { const undo = sub.connection.fetch.register(route); got.push(undo); return undo } })
      sub.effect?.(() => () => { for (const undo of got.reverse()) if (typeof undo === 'function') undo() }, `${PLUGIN}: route cleanup`)
    } catch (error) {
      for (const undo of got.reverse()) if (typeof undo === 'function') undo()
      const message = error?.message ?? String(error)
      if (left > 1 && /already registered/i.test(message)) timer = setTimeout(() => attempt(left - 1), ROUTES_RETRY_MS)
      else warn(`routes: ${message}`)
    }
  }
  attempt(ROUTES_TRIES)
}

export function apply(ctx) {
  ctx.inject?.(['connection'], (sub) => {
    registerWhenFree(sub, (message) => ctx.logger?.warn?.(`${PLUGIN}: ${message}`))
  })
}

// Exposed for the test script.
export const internal = { parseSession, allSessions, storedPath, displayName, zstdFrames, contentDisposition }
