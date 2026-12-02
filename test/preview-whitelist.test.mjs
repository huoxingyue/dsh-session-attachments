// Regression for the marketplace review: only passive media may reach DSH's
// previewer. HTML, SVG and scripts are active content — rendered from the app
// origin they would run with the app's privileges — so they are downloaded.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')

let spec
const React = {
  Component: class {},
  createElement: () => null,
  useState: (v) => [v, () => {}],
  useEffect: () => {},
  useMemo: (fn) => fn(),
  useCallback: (fn) => fn,
  useSyncExternalStore: (subscribe, getSnapshot) => getSnapshot(),
}

const sandbox = {
  window: { __ModuleLoader__: { load: (value) => { spec = value } } },
  document: {
    visibilityState: 'visible',
    createElement: () => ({ dataset: {}, remove() {}, style: {}, click() {} }),
    head: { appendChild() {} },
    body: { appendChild() {} },
  },
  navigator: { language: 'zh-CN' },
  URLSearchParams,
  setInterval: () => 0,
  clearInterval: () => {},
  setTimeout,
  clearTimeout,
  console,
}
sandbox.globalThis = sandbox
vm.createContext(sandbox)
vm.runInContext(source, sandbox)

assert.equal(spec.id, 'dsh-session-attachments', 'client.js must register the plugin module')
const plugin = spec.factory((id) => {
  if (id === 'react') return React
  throw new Error(`unexpected require: ${id}`)
})
const { isPreviewSafe } = plugin.internals
assert.equal(typeof isPreviewSafe, 'function', 'client.js must expose isPreviewSafe for review')

const cases = [
  ['screenshot.png', 'image/png', true],
  ['photo.JPG', 'image/jpeg', true],
  ['clip.mp4', 'video/mp4', true],
  ['voice.mp3', 'audio/mpeg', true],
  ['report.pdf', 'application/pdf', true],
  ['notes.md', 'text/markdown', true],
  ['data.json', 'application/json', true],
  ['page.html', 'text/html', false],
  ['page.htm', 'application/octet-stream', false],
  ['logo.svg', 'image/svg+xml', false],
  ['logo.svg', 'application/octet-stream', false],
  ['app.js', 'text/javascript', false],
  ['feed.xml', 'application/xml', false],
  ['archive.zip', 'application/zip', false],
  ['Makefile', 'application/octet-stream', false],
]

for (const [name, mediaType, expected] of cases) {
  assert.equal(isPreviewSafe({ name, mediaType }), expected, `${name} (${mediaType}) preview=${expected}`)
}

console.log('PASS: only passive media is previewable; HTML, SVG and scripts are downloaded')
