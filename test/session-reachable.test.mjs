// Read-only regression for the "Session unavailable" dead end in the attachments
// library: the plugin judges a session unreachable from the client's list snapshot,
// and that snapshot can drop a durable session while its log is still on disk.
// Uses the installed SessionManager and the plugin's own sessionReachable.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import vm from 'node:vm'

const PKG = '/Applications/DeepSeek Harness.app/Contents/Resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-api-session-controller/src/client/'
const EXTRACTED = '/tmp/dsh-src/dsh-api-session-controller/lib/types/client/'
const CLIENT = new URL('../client.js', import.meta.url)

class Notifier {
  constructor(build) { this.build = build }
  markDirty() { this.dirty = true }
  ensureFresh() { if (this.dirty) { this.dirty = false; this.build() } }
  subscribe() { return () => {} }
}
const context = vm.createContext({
  Notifier, Map, Set, Promise, AbortController, Date,
  SessionSeq: n => n,
  flattenLineage: rows => rows.map(row => ({ ...row, depth: 0 })),
  isRemoteFailure: () => false,
  assertNever: value => { throw new Error('Unexpected ' + value) },
})
// Sources live inside the .app (asar) or an extracted copy under /tmp; skip when
// neither is readable instead of failing a machine-dependent test.
const readIf = (path) => { try { return fs.readFileSync(path, 'utf8') } catch { return null } }
const root = [PKG, EXTRACTED].find((dir) => readIf(dir + 'ordered-baseline.ts') || readIf(dir + 'ordered-baseline.js'))
if (!root) {
  console.log('SKIP: DSH session-controller sources not readable; run inside the app or after extracting the asar')
  process.exit(0)
}
const ext = readIf(root + 'ordered-baseline.ts') ? '.ts' : '.js'
const load = (rel) => {
  const code = readIf(root + rel.replace(/\.ts$/, ext))
  assert.ok(code, `missing source: ${rel}`)
  const js = ext === '.ts' ? stripTypeScriptTypes(code, { mode: 'transform' }) : code
  return js.replace(/^import\s[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '').replace(/^export\s/gm, '')
}
vm.runInContext(load('ordered-baseline.ts'), context)
vm.runInContext(load('sessions/manager.ts') + '\nthis.Manager = SessionManager;', context)

const clientSource = fs.readFileSync(CLIENT, 'utf8')
function extract(name) {
  const start = clientSource.indexOf(`function ${name}(`)
  assert.notEqual(start, -1, `client.js must define ${name}`)
  const end = clientSource.indexOf('\n    }', start)
  return clientSource.slice(start, end + 6)
}
const sessionReachable = new Function(`${extract('listedSessions')}\n${extract('sessionReachable')}\nreturn sessionReachable`)()

const oldId = 'session-db74446a-0341-4865-a2e9-f7e2fe482776'
const currentId = 'session-1a14fc1d-e823-4689-8b88-12536dffdee3'
const row = (sessionId, updatedAt) => ({
  sessionId, cwd: '/Users/v_zhangyue65/Documents/deepseek-harness/default-workspace/插件开发',
  blank: false, running: false, agentAvailable: false, updatedAt,
})
// Old session's last turn ended 05:25:19Z; the current session row is newer and sits above it.
let items = [row(currentId, 1764482760000), row(oldId, 1764482719000)]
const manager = new context.Manager({ session: { list: async () => ({ ok: true, value: { items } }) } })
const tick = () => new Promise(resolve => setTimeout(resolve, 10))
const visible = (id) => sessionReachable(id, manager.getListSnapshot(), { archivedSessionIds: [] })

await manager.refreshList()
assert.equal(visible(oldId), true, 'old session is reachable while listed')

// The Host detaches the live session from memory and the client drops its row.
manager.handleSessionRemoved(oldId)
assert.equal(visible(oldId), false, 'row gone from the list snapshot')
assert.equal(manager.getListSnapshot().items.map(item => '' + item.sessionId).join(), currentId)

// Nothing the user can click restores the snapshot; only a new Host generation does.
await tick()
assert.equal(visible(oldId), false)
manager.handleConnected()
await tick()
assert.equal(visible(oldId), true, 'handleConnected restores the row and the plugin go-to works again')
console.log('PASS: plugin marks the durable session unavailable until the list generation refreshes')
