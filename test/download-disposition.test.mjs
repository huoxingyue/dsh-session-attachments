// Regression for the marketplace review: files that are not previewed must leave
// the app as downloads. The header must stay a valid `attachment` value and keep
// the original, possibly non-ASCII, file name.
import assert from 'node:assert/strict'
import { internal } from '../index.js'

const { contentDisposition } = internal
assert.equal(typeof contentDisposition, 'function', 'index.js must expose contentDisposition')

const plain = contentDisposition('page.html')
assert.ok(plain.startsWith('attachment; filename="page.html"'), plain)
assert.ok(plain.includes("filename*=UTF-8''page.html"), plain)

const chinese = contentDisposition('季度报告 v2.pdf')
assert.ok(chinese.includes('filename="'), chinese)
assert.ok(chinese.includes("filename*=UTF-8''%E5%AD%A3%E5%BA%A6%E6%8A%A5%E5%91%8A%20v2.pdf"), chinese)

// Quotes and backslashes in a name must not break out of the quoted fallback.
const quoted = contentDisposition('a"b\\c.html')
const fallback = quoted.slice('attachment; filename="'.length, quoted.indexOf('"; filename*='))
assert.ok(!/["\\]/.test(fallback), `fallback leaked a quote: ${fallback}`)

console.log('PASS: download responses carry an attachment header with the original file name')
