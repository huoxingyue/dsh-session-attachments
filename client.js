// dsh-session-attachments: Client half. A right-panel tab lists this session's
// uploads; a left-sidebar page lists uploads across every session.
window.__ModuleLoader__.load({
  id: 'dsh-session-attachments',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useCallback, useSyncExternalStore } = React

    const PLUGIN = 'dsh-session-attachments'
    const NS = 'dsh-session-attachments'
    const KIND = 'session-attachments'
    const PANEL_ID = 'session-attachments.library'
    const LIST = 'api/session-attachments.list'
    const RAW = 'api/session-attachments.raw'
    const OPEN = 'api/session-attachments.open'
    const DOWNLOAD = 'api/session-attachments.download'
    const POLL_MS = 5000

    const zh = {
      'tab.title': '附件',
      'guide.title': '附件',
      'guide.description': '本会话上传过的图片和文件',
      'panel': '附件库',
      'library.title': '附件库',
      'images': '图片',
      'files': '文件',
      'empty': '这个会话还没有上传过附件',
      'empty.hint': '在输入框里粘贴或拖入文件，就会出现在这里',
      'library.empty': '还没有任何会话上传过附件',
      'library.none': '没有符合条件的附件',
      'loading': '正在读取…',
      'error': '读取失败：{message}',
      'turn': '第 {n} 轮',
      'gone': '原文件已不在',
      'preview': '预览',
      'download': '下载',
      'goto': '跳回原会话',
      'refresh': '刷新',
      'search': '搜索文件名或会话',
      'filter.all': '全部',
      'filter.image': '图片',
      'filter.doc': '文档',
      'filter.other': '其他',
      'sort.time': '最近上传',
      'sort.session': '按会话',
      'sort.size': '按大小',
      'col.name': '文件名',
      'col.session': '所在会话',
      'col.time': '上传时间',
      'col.size': '大小',
      'col.actions': '操作',
      'today': '今天',
      'yesterday': '昨天',
      'untitled': '未命名会话',
      'session.gone': '会话已不可用',
      'session.gone.hint': '会话已不可用，刷新页面可恢复',
      'open.failed': '打开失败：{message}',
      'open.unsafe': '{name} 可以在应用外打开，已改为下载',
      'footer': '点开时附件以克隆方式放到工作区 .attachments/ 下，不额外占用磁盘',
      'count': '{n} 个',
      'jump.notice': '已打开「{title}」，这张图在第 {n} 轮',
      'jump.hint': '点会话右侧的轮次导航即可跳过去',
      'close': '关闭',
    }
    const en = {
      'tab.title': 'Attachments',
      'guide.title': 'Attachments',
      'guide.description': 'Images and files uploaded in this session',
      'panel': 'Attachments',
      'library.title': 'Attachments',
      'images': 'Images',
      'files': 'Files',
      'empty': 'No attachments in this session yet',
      'empty.hint': 'Paste or drop a file into the composer and it shows up here',
      'library.empty': 'No session has attachments yet',
      'library.none': 'No attachments match',
      'loading': 'Loading…',
      'error': 'Could not load: {message}',
      'turn': 'Turn {n}',
      'gone': 'The stored file is gone',
      'preview': 'Preview',
      'download': 'Download',
      'goto': 'Go to session',
      'refresh': 'Refresh',
      'search': 'Search file or session',
      'filter.all': 'All',
      'filter.image': 'Images',
      'filter.doc': 'Documents',
      'filter.other': 'Other',
      'sort.time': 'Newest',
      'sort.session': 'By session',
      'sort.size': 'By size',
      'col.name': 'Name',
      'col.session': 'Session',
      'col.time': 'Uploaded',
      'col.size': 'Size',
      'col.actions': 'Actions',
      'today': 'Today',
      'yesterday': 'Yesterday',
      'untitled': 'Untitled session',
      'session.gone': 'Session unavailable',
      'session.gone.hint': 'Session unavailable — refresh the page to restore it',
      'open.failed': 'Could not open: {message}',
      'open.unsafe': '{name} is active content, so it was downloaded instead',
      'footer': 'Opening clones the attachment into .attachments/ in the workspace without using extra disk space',
      'count': '{n}',
      'jump.notice': 'Opened “{title}”. This file is in turn {n}',
      'jump.hint': 'Use the turn navigator on the right of the chat to jump there',
      'close': 'Close',
    }

    const DOC_EXT = /\.(pdf|docx?|xlsx?|pptx?|csv|tsv|txt|md|json|html?|rtf|pages|numbers|key)$/i

    function category(item) {
      if (item.kind === 'image' || /^image\//.test(item.mediaType || '')) return 'image'
      return DOC_EXT.test(item.name) ? 'doc' : 'other'
    }

    function formatSize(bytes) {
      if (!bytes) return '—'
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`
    }

    const pad = (n) => String(n).padStart(2, '0')
    const clock = (time) => { const d = new Date(time); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
    const dayKey = (time) => { const d = new Date(time); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }

    function dayLabel(time, t) {
      const key = dayKey(time)
      const now = Date.now()
      if (key === dayKey(now)) return t('today')
      if (key === dayKey(now - 86400000)) return t('yesterday')
      const d = new Date(time)
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    }

    const rawUrl = (sessionId, key) => `${RAW}?${new URLSearchParams({ session: sessionId, key })}`

    /** Session-scoped file address, as DSH's own file tree builds it. */
    function fileAddress(sessionId, path) {
      const enc = (s) => encodeURIComponent(s).replace(/%3A/gi, ':')
      const rel = path.replace(/^\.\//, '')
      return `dsh-resource://file/session/${enc(sessionId)}/${rel.split('/').map(enc).join('/')}`
    }

    async function getJson(url, init) {
      const response = await fetch(url, { cache: 'no-store', ...init })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error || `HTTP ${response.status}`)
      return body
    }

    /** Ask the Host to clone the attachment into the workspace; resolve to the file address. */
    async function cloneAddress(sessionId, key) {
      const body = await getJson(`${OPEN}?${new URLSearchParams({ session: sessionId, key })}`, { method: 'POST' })
      return fileAddress(sessionId, body.path)
    }

    // HTML, SVG and other active content must not be rendered from the app origin:
    // a preview runs its scripts with the app's own privileges. Those files are
    // downloaded instead; only passive media is handed to the previewer.
    const PREVIEWABLE = new Set([
      'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif', 'ico', 'apng',
      'mp4', 'webm', 'mov', 'm4v', 'mp3', 'wav', 'm4a', 'ogg', 'oga', 'flac',
      'pdf', 'txt', 'md', 'markdown', 'log', 'csv', 'tsv', 'json', 'yaml', 'yml',
    ])

    function isPreviewSafe(item) {
      const type = String(item?.mediaType || '').toLowerCase()
      if (type === 'image/svg+xml') return false
      if (type.startsWith('image/') || type.startsWith('video/') || type.startsWith('audio/')) return true
      const name = String(item?.name || '')
      const dot = name.lastIndexOf('.')
      if (dot < 0) return false
      return PREVIEWABLE.has(name.slice(dot + 1).toLowerCase())
    }

    /** Save the original bytes through the Host instead of rendering them here. */
    function downloadItem(sessionId, item) {
      const query = new URLSearchParams({ session: item.sessionId || sessionId || '', key: item.key })
      const anchor = document.createElement('a')
      anchor.href = `${DOWNLOAD}?${query}`
      anchor.download = item.name || 'attachment'
      anchor.rel = 'noopener'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
    }

    function useList(sessionId, poll) {
      const [state, setState] = useState({ status: 'loading', data: null, error: '' })
      const load = useCallback(() => {
        const query = sessionId ? `?${new URLSearchParams({ session: sessionId })}` : ''
        getJson(LIST + query)
          .then((data) => setState({ status: 'ready', data, error: '' }))
          .catch((error) => setState((s) => ({ status: s.data ? 'ready' : 'error', data: s.data, error: error.message })))
      }, [sessionId])
      useEffect(() => {
        setState({ status: 'loading', data: null, error: '' })
        load()
        if (!poll) return undefined
        const timer = setInterval(() => { if (document.visibilityState === 'visible') load() }, POLL_MS)
        return () => clearInterval(timer)
      }, [load, poll])
      return [state, load]
    }
    const ICONS = {
      image: 'M4 4.5A1.5 1.5 0 0 1 5.5 3h9A1.5 1.5 0 0 1 16 4.5v11a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 15.5v-11ZM4 13l3.5-3.5 3 3 2-2L16 14M12.5 7.5h.01',
      doc: 'M6 2.75h5.2l3.8 3.8v9.2A1.5 1.5 0 0 1 13.5 17.25h-7.5A1.5 1.5 0 0 1 4.5 15.75v-11.5A1.5 1.5 0 0 1 6 2.75ZM11 3v3.75h3.75M7.5 10.5h5M7.5 13.5h3.5',
      other: 'M6 2.75h5.2l3.8 3.8v9.2A1.5 1.5 0 0 1 13.5 17.25h-7.5A1.5 1.5 0 0 1 4.5 15.75v-11.5A1.5 1.5 0 0 1 6 2.75ZM11 3v3.75h3.75',
      clip: 'M15.5 9.5l-5.8 5.8a3.5 3.5 0 0 1-5-5l6.4-6.4a2.3 2.3 0 0 1 3.3 3.3l-6.3 6.3a1.1 1.1 0 0 1-1.6-1.6l5.6-5.6',
      search: 'M9 15.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM17.5 17.5l-3.9-3.9',
      refresh: 'M16 10a6 6 0 1 1-1.8-4.3M16 3.5v3h-3',
      eye: 'M2.5 10s2.7-5.5 7.5-5.5 7.5 5.5 7.5 5.5-2.7 5.5-7.5 5.5S2.5 10 2.5 10ZM10 12.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z',
      jump: 'M11 3.5h5.5V9M16.5 3.5 9 11M14 12v3.5a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H8',
      close: 'M5.5 5.5l9 9M14.5 5.5l-9 9',
      download: 'M10 3v9.5M6 9l4 4 4-4M4 16.5h12',
    }

    function Icon({ name, size = 16 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true, className: 'dsa-icon' },
        h('path', { d: ICONS[name], stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }
    const ClipIcon = ({ size = 16 }) => h(Icon, { name: 'clip', size })

    function ToolButton({ icon, label, onClick, disabled }) {
      return h('button', { type: 'button', className: 'dsa-tool', title: label, 'aria-label': label, onClick, disabled }, h(Icon, { name: icon }))
    }

    const CSS = `
.dsa-tab{height:100%;min-height:0;display:flex;flex-direction:column;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-size:13px;line-height:1.5}
.dsa-tab-scroll{flex:1;min-height:0;overflow:auto;padding:4px 12px 16px}
.dsa-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px 4px}
.dsa-head-title{font-size:12px;color:var(--dsw-alias-label-tertiary)}
.dsa-section{margin-top:12px}
.dsa-section-title{display:flex;align-items:center;gap:6px;margin:0 0 8px;font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.dsa-section-title span{color:var(--dsw-alias-label-tertiary);font-weight:400}
.dsa-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}
.dsa-thumb{position:relative;aspect-ratio:1;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;overflow:hidden;background:var(--dsw-alias-bg-skeleton,transparent);cursor:pointer;padding:0}
.dsa-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.dsa-thumb:hover{border-color:var(--dsw-alias-state-business-primary)}
.dsa-thumb-turn{position:absolute;left:4px;bottom:4px;padding:0 5px;border-radius:4px;background:rgba(0,0,0,.55);color:#fff;font-size:11px;line-height:18px}
.dsa-row{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:8px;cursor:pointer;min-width:0}
.dsa-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsa-row[data-gone=true]{opacity:.5;cursor:default}
.dsa-file-icon{flex:none;width:32px;height:32px;border-radius:6px;display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.dsa-row-main{flex:1;min-width:0}
.dsa-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}
.dsa-meta{font-size:12px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsa-tool{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:6px;background:none;color:var(--dsw-alias-label-secondary);cursor:pointer}
.dsa-tool:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsa-tool:disabled{opacity:.4;cursor:default}
.dsa-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:48px 16px;text-align:center;color:var(--dsw-alias-label-tertiary)}
.dsa-empty strong{font-weight:500;color:var(--dsw-alias-label-secondary)}
.dsa-error{margin:8px 12px;padding:8px 10px;border-radius:8px;color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-interactive-bg-hover);font-size:12px}
.dsa-footer{padding:8px 12px;border-top:.5px solid var(--dsw-alias-border-l2);font-size:11px;color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary))}
.dsa-icon{display:block;flex:none}
.dsa-crash{padding:24px;color:var(--dsw-alias-label-primary);font-size:13px}.dsa-crash pre{white-space:pre-wrap;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dsa-page{width:100%;height:100%;min-height:0;display:flex;flex-direction:column;overflow:hidden;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-size:14px;line-height:1.6}
.dsa-page-scroll{flex:1;min-height:0;overflow:auto;scrollbar-gutter:stable}
.dsa-page-content{max-width:1120px;margin:0 auto;padding:0 clamp(24px,4vw,48px) 56px}
.dsa-page-heading{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 16px;padding-top:28px;margin-bottom:16px}
[data-platform=darwin] .dsa-page-heading{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px))}
.dsa-page-heading h1{margin:0;font-size:20px;font-weight:500;line-height:28px}
.dsa-tools{display:flex;align-items:center;gap:8px;margin-left:auto}
.dsa-search{display:flex;align-items:center;gap:6px;width:min(260px,50vw);height:32px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;color:var(--dsw-alias-label-tertiary)}
.dsa-search:focus-within{border-color:var(--dsw-alias-state-business-primary)}
.dsa-search input{flex:1;min-width:0;height:100%;border:0;padding:0;background:none;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.dsa-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.dsa-chips{display:flex;gap:6px}
.dsa-chip{height:28px;padding:0 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:14px;background:none;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;cursor:pointer}
.dsa-chip[aria-pressed=true]{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary)}
.dsa-select{height:28px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px}
.dsa-table{width:100%;border-collapse:collapse;table-layout:fixed}
.dsa-table th{text-align:left;font-size:12px;font-weight:400;color:var(--dsw-alias-label-tertiary);padding:6px 8px;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.dsa-table td{padding:6px 8px;border-bottom:.5px solid var(--dsw-alias-border-l1,var(--dsw-alias-border-l2));font-size:13px;vertical-align:middle;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsa-table tbody tr:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsa-day td{padding-top:18px;font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary);border-bottom:0}
.dsa-day:hover{background:none!important}
.dsa-cell-name{display:flex;align-items:center;gap:10px;min-width:0}
.dsa-mini{flex:none;width:32px;height:32px;border-radius:6px;object-fit:cover;border:.5px solid var(--dsw-alias-border-l2)}
.dsa-link{border:0;padding:0;background:none;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsa-link:hover:not(:disabled){color:var(--dsw-alias-state-business-primary)}
.dsa-link:disabled{cursor:default;color:var(--dsw-alias-label-tertiary)}
.dsa-actions{display:flex;gap:2px}
@keyframes dsa-in{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}
.dsa-notice{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:1000;display:flex;align-items:flex-start;gap:10px;max-width:min(480px,calc(100vw - 32px));padding:10px 12px 10px 14px;border-radius:10px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);border:.5px solid var(--dsw-alias-border-l2);box-shadow:0 6px 24px rgba(0,0,0,.14);font-size:13px;line-height:20px;animation:dsa-in .18s ease-out}
.dsa-notice-main{min-width:0}
.dsa-notice-main strong{display:block;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsa-notice-main span{color:var(--dsw-alias-label-secondary);font-size:12px}
.dsa-notice .dsa-tool{flex:none;width:24px;height:24px}
.dsa-toast{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);padding:8px 14px;border-radius:8px;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);font-size:13px}
`
    /** Use the slot's bound translator when given; fall back to our own tables. */
    function translator(t) {
      return (key, vars) => {
        let text = typeof t === 'function' ? t(key, vars) : undefined
        if (typeof text !== 'string' || text === key) text = (navigator.language || '').startsWith('zh') ? zh[key] ?? key : en[key] ?? key
        if (vars) text = text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m))
        return text
      }
    }

    // ---------- Right-panel tab: this session ----------

    function AttachmentsTab(props) {
      const t = translator(props.t)
      const sessionId = props.sessionId
      const info = typeof props.useTabInfo === 'function' ? props.useTabInfo() : null
      const [state, reload] = useList(sessionId, true)
      const [error, setError] = useState('')
      const items = state.data?.items ?? []
      const images = items.filter((i) => category(i) === 'image')
      const files = items.filter((i) => category(i) !== 'image')

      const open = useCallback(async (item) => {
        if (!item.available) return
        setError('')
        if (!isPreviewSafe(item)) { downloadItem(sessionId, item); return }
        try {
          const address = await cloneAddress(sessionId, item.key)
          const tab = info?.tab
          const panel = info?.panel
          if (tab?.actions?.openResource) {
            if (panel?.isFloating || panel?.id === undefined) tab.actions.openResource(address)
            else tab.actions.openResource(address, { paneId: panel.id })
          }
        } catch (e) {
          setError(t('open.failed', { message: e.message }))
        }
      }, [sessionId, info])

      let body
      if (state.status === 'loading') body = h('div', { className: 'dsa-empty' }, t('loading'))
      else if (state.status === 'error') body = h('div', { className: 'dsa-error' }, t('error', { message: state.error }))
      else if (items.length === 0) {
        body = h('div', { className: 'dsa-empty' }, h(Icon, { name: 'clip', size: 28 }), h('strong', null, t('empty')), h('div', null, t('empty.hint')))
      } else {
        body = h(React.Fragment, null,
          images.length > 0 && h('section', { className: 'dsa-section' },
            h('h3', { className: 'dsa-section-title' }, t('images'), h('span', null, images.length)),
            h('div', { className: 'dsa-grid' }, images.map((item) => h('button', {
              key: item.key, type: 'button', className: 'dsa-thumb', title: `${item.name} · ${formatSize(item.bytes)} · ${clock(item.time)}`,
              onClick: () => open(item), disabled: !item.available,
            },
            item.available ? h('img', { src: rawUrl(sessionId, item.key), alt: item.name, loading: 'lazy' }) : h('div', { className: 'dsa-empty' }, t('gone')),
            h('span', { className: 'dsa-thumb-turn' }, t('turn', { n: item.turn || 1 }))))),
          ),
          files.length > 0 && h('section', { className: 'dsa-section' },
            h('h3', { className: 'dsa-section-title' }, t('files'), h('span', null, files.length)),
            files.map((item) => h('div', {
              key: item.key, className: 'dsa-row', 'data-gone': !item.available, role: 'button', tabIndex: 0,
              onClick: () => open(item), onKeyDown: (e) => { if (e.key === 'Enter') open(item) },
              title: item.available ? item.name : t('gone'),
            },
            h('div', { className: 'dsa-file-icon' }, h(Icon, { name: category(item) === 'doc' ? 'doc' : 'other', size: 18 })),
            h('div', { className: 'dsa-row-main' },
              h('div', { className: 'dsa-name' }, item.name),
              h('div', { className: 'dsa-meta' }, `${formatSize(item.bytes)} · ${clock(item.time)} · ${t('turn', { n: item.turn || 1 })}`)),
            ))),
        )
      }

      return h('div', { className: 'dsa-tab', 'data-testid': 'session-attachments-tab' },
        h('div', { className: 'dsa-head' },
          h('span', { className: 'dsa-head-title' }, items.length ? t('count', { n: items.length }) : ''),
          h(ToolButton, { icon: 'refresh', label: t('refresh'), onClick: reload })),
        error && h('div', { className: 'dsa-error' }, error),
        h('div', { className: 'dsa-tab-scroll' }, body),
        items.length > 0 && h('div', { className: 'dsa-footer' }, t('footer')))
    }
    // ---------- Left-sidebar page: every session ----------

    function listedSessions(sessions) {
      if (Array.isArray(sessions?.ids)) return sessions.ids
      return (sessions?.items ?? []).map((item) => item.sessionId)
    }

    function sessionReachable(id, sessions, workspaces) {
      const listed = listedSessions(sessions)
      if (listed.length === 0) return true
      if (workspaces?.archivedSessionIds?.includes(id)) return false
      return listed.includes(id)
    }

    function LibraryPage(props) {
      const t = translator(props.t)
      // Fall back when the slot did not pass the injected props, so the page still renders.
      const sessionsStore = storeOf(props.sessionsStore)
      const workspacesStore = storeOf(props.workspacesStore)
      const goToSession = props.goToSession ?? (() => {})
      const previewIn = props.previewIn ?? (() => {})
      const sessions = useSyncExternalStore(sessionsStore.subscribe, sessionsStore.getSnapshot)
      const workspaces = useSyncExternalStore(workspacesStore.subscribe, workspacesStore.getSnapshot)
      const [state, reload] = useList('', false)
      const [query, setQuery] = useState('')
      const [filter, setFilter] = useState('all')
      const [sort, setSort] = useState('time')
      const [toast, setToast] = useState('')

      useEffect(() => {
        if (!toast) return undefined
        const timer = setTimeout(() => setToast(''), 3000)
        return () => clearTimeout(timer)
      }, [toast])

      const titles = useMemo(() => {
        const map = new Map()
        for (const s of state.data?.sessions ?? []) map.set(s.id, s.title || t('untitled'))
        return map
      }, [state.data])

      const rows = useMemo(() => {
        const q = query.trim().toLowerCase()
        let list = (state.data?.items ?? []).filter((item) => {
          if (filter !== 'all' && category(item) !== filter) return false
          if (!q) return true
          return item.name.toLowerCase().includes(q) || (titles.get(item.sessionId) ?? '').toLowerCase().includes(q)
        })
        if (sort === 'size') list = [...list].sort((a, b) => b.bytes - a.bytes)
        else if (sort === 'session') list = [...list].sort((a, b) => (titles.get(a.sessionId) ?? '').localeCompare(titles.get(b.sessionId) ?? '') || b.time - a.time)
        return list
      }, [state.data, query, filter, sort, titles])

      const go = (item) => {
        if (!sessionReachable(item.sessionId, sessions, workspaces)) return setToast(t('session.gone.hint'))
        goToSession(item.sessionId, { turn: item.turn || 1, title: titles.get(item.sessionId) ?? t('untitled') })
      }
      const preview = async (item) => {
        if (!item.available) return
        if (!sessionReachable(item.sessionId, sessions, workspaces)) return setToast(t('session.gone.hint'))
        if (!isPreviewSafe(item)) { downloadItem(item.sessionId, item); return setToast(t('open.unsafe', { name: item.name })) }
        try {
          const address = await cloneAddress(item.sessionId, item.key)
          previewIn(item.sessionId, address)
        } catch (e) {
          setToast(t('open.failed', { message: e.message }))
        }
      }

      const tableRows = []
      let lastGroup = ''
      for (const item of rows) {
        const group = sort === 'time' ? dayLabel(item.time, t) : sort === 'session' ? (titles.get(item.sessionId) ?? '') : ''
        if (group && group !== lastGroup) {
          tableRows.push(h('tr', { key: `g:${group}:${item.key}`, className: 'dsa-day' }, h('td', { colSpan: 5 }, group)))
          lastGroup = group
        }
        const reachable = sessionReachable(item.sessionId, sessions, workspaces)
        tableRows.push(h('tr', { key: `${item.sessionId}:${item.key}`, onDoubleClick: () => preview(item) },
          h('td', null, h('div', { className: 'dsa-cell-name' },
            category(item) === 'image' && item.available
              ? h('img', { className: 'dsa-mini', src: rawUrl(item.sessionId, item.key), alt: '', loading: 'lazy' })
              : h('div', { className: 'dsa-file-icon' }, h(Icon, { name: category(item) === 'image' ? 'image' : category(item) === 'doc' ? 'doc' : 'other', size: 18 })),
            h('span', { className: 'dsa-name', title: item.available ? item.name : t('gone') }, item.name))),
          h('td', null, h('button', { type: 'button', className: 'dsa-link', disabled: !reachable, title: reachable ? t('goto') : t('session.gone.hint'), onClick: () => go(item) }, titles.get(item.sessionId) ?? t('untitled'))),
          h('td', null, `${dayKey(item.time).slice(5)} ${clock(item.time)}`),
          h('td', null, formatSize(item.bytes)),
          h('td', null, h('div', { className: 'dsa-actions' },
            h(ToolButton, {
              icon: isPreviewSafe(item) ? 'eye' : 'download',
              label: isPreviewSafe(item) ? t('preview') : t('download'),
              onClick: () => preview(item),
              disabled: !item.available || !reachable,
            }),
            h(ToolButton, { icon: 'jump', label: t('goto'), onClick: () => go(item), disabled: !reachable })))))
      }

      let body
      if (state.status === 'loading') body = h('div', { className: 'dsa-empty' }, t('loading'))
      else if (state.status === 'error') body = h('div', { className: 'dsa-error' }, t('error', { message: state.error }))
      else if ((state.data?.items ?? []).length === 0) body = h('div', { className: 'dsa-empty' }, h(Icon, { name: 'clip', size: 28 }), h('strong', null, t('library.empty')))
      else if (rows.length === 0) body = h('div', { className: 'dsa-empty' }, t('library.none'))
      else {
        body = h('table', { className: 'dsa-table' },
          h('colgroup', null, h('col', null), h('col', { style: { width: '28%' } }), h('col', { style: { width: '120px' } }), h('col', { style: { width: '84px' } }), h('col', { style: { width: '72px' } })),
          h('thead', null, h('tr', null, ['col.name', 'col.session', 'col.time', 'col.size', 'col.actions'].map((k) => h('th', { key: k }, t(k))))),
          h('tbody', null, tableRows))
      }

      return h('section', { className: 'dsa-page', 'aria-label': t('library.title'), 'data-testid': 'session-attachments-library', style: { position: 'relative' } },
        h('div', { className: 'dsa-page-scroll' }, h('div', { className: 'dsa-page-content' },
          h('div', { className: 'dsa-page-heading' },
            h('h1', null, t('library.title')),
            h('div', { className: 'dsa-tools' },
              h('label', { className: 'dsa-search' }, h(Icon, { name: 'search', size: 14 }),
                h('input', { value: query, placeholder: t('search'), 'aria-label': t('search'), onChange: (e) => setQuery(e.target.value) })),
              h(ToolButton, { icon: 'refresh', label: t('refresh'), onClick: reload }))),
          h('div', { className: 'dsa-bar' },
            h('div', { className: 'dsa-chips' }, ['all', 'image', 'doc', 'other'].map((k) => h('button', {
              key: k, type: 'button', className: 'dsa-chip', 'aria-pressed': filter === k, onClick: () => setFilter(k),
            }, t(`filter.${k}`)))),
            h('select', { className: 'dsa-select', value: sort, 'aria-label': t('sort.time'), onChange: (e) => setSort(e.target.value) },
              ['time', 'session', 'size'].map((k) => h('option', { key: k, value: k }, t(`sort.${k}`))))),
          body)),
        toast && h('div', { className: 'dsa-toast', role: 'status' }, toast))
    }

    // ---------- Jump notice: survives the switch from the library to the session ----------

    function createNoticeStore() {
      let value = null
      const listeners = new Set()
      return {
        getSnapshot: () => value,
        subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
        set: (next) => { value = next; for (const listener of listeners) listener() },
      }
    }

    function JumpNotice(props) {
      const t = translator(props.t)
      const store = props.noticeStore ?? EMPTY
      const notice = useSyncExternalStore(store.subscribe, store.getSnapshot)
      useEffect(() => {
        if (!notice) return undefined
        const timer = setTimeout(() => store.set?.(null), 8000)
        return () => clearTimeout(timer)
      }, [notice])
      if (!notice) return null
      return h('div', { key: notice.seq, className: 'dsa-notice', role: 'status' },
        h(Icon, { name: 'clip', size: 16 }),
        h('div', { className: 'dsa-notice-main' },
          h('strong', null, t('jump.notice', { title: notice.title, n: notice.turn })),
          h('span', null, t('jump.hint'))),
        h(ToolButton, { icon: 'close', label: t('close'), onClick: () => store.set?.(null) }))
    }

    // Show a crash inside the plugin instead of a blank page.
    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null } }
      static getDerivedStateFromError(error) { return { error } }
      componentDidCatch(error, info) { console.error(`[${PLUGIN}]`, error, info?.componentStack) }
      render() {
        const { error } = this.state
        if (!error) return this.props.children
        return h('div', { className: 'dsa-crash', role: 'alert' },
          h('strong', null, `${PLUGIN} 出错 / crashed`),
          h('pre', null, String(error?.stack || error?.message || error).split('\n').slice(0, 8).join('\n')))
      }
    }
    const guarded = (Comp) => function Guarded(props) { return h(Boundary, null, h(Comp, props)) }

    // ---------- Registration ----------

    const EMPTY = { getSnapshot: () => undefined, subscribe: () => () => {} }
    // Bind the methods: useSyncExternalStore calls them detached from their object.
    const storeOf = (value) => (typeof value?.getSnapshot === 'function' && typeof value?.subscribe === 'function'
      ? { getSnapshot: () => value.getSnapshot(), subscribe: (listener) => value.subscribe(listener) }
      : EMPTY)

    return {
      inject: ['slots', 'locale'],
      // Exposed for the tests: which items may be rendered by the previewer.
      internals: { isPreviewSafe, PREVIEWABLE },
      apply(ctx) {
        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = PLUGIN
          tag.textContent = CSS
          document.head.appendChild(tag)
          return () => tag.remove()
        }, `${PLUGIN}: styles`)
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), `${PLUGIN}: dictionaries`)
        const bound = ctx.locale.bind?.(NS)
        const t = translator(bound)

        const tabs = ctx.get('sidebarRightTabs')
        if (tabs?.register) {
          ctx.effect(() => tabs.register({
            id: PLUGIN,
            kind: KIND,
            keepMounted: false,
            title: () => t('tab.title'),
            guide: [{ id: 'session', order: 40, title: () => t('guide.title'), description: () => t('guide.description'), icon: ClipIcon }],
          }), `${PLUGIN}: tab type`)
          ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register(
            { name: 'sidebar.right.pane.tab', key: PLUGIN, locale: NS }, guarded(AttachmentsTab)))
        }

        const previewIn = (sessionId, address) => {
          const sidebar = ctx.get('sidebarRight')
          if (typeof sidebar?.openResourceIn === 'function') sidebar.openResourceIn(sessionId, address)
        }
        const notices = createNoticeStore()
        let noticeSeq = 0
        const goToSession = (sessionId, hint) => {
          ctx.get('uiWorkspace')?.openSession?.(sessionId)
          if (hint) notices.set({ ...hint, sessionId, seq: ++noticeSeq })
        }
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: `${PLUGIN}.notice`, locale: NS,
          inject: () => ({ noticeStore: notices }),
        }, guarded(JumpNotice)))

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
          inject: () => ({
            sessionsStore: storeOf(ctx.get('sessions')?.list),
            workspacesStore: storeOf(ctx.get('workspaces')?.list),
            goToSession,
            previewIn: (sessionId, address) => { goToSession(sessionId); previewIn(sessionId, address) },
          }),
        }, guarded(LibraryPage)))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 25, locale: NS, label: () => t('panel'),
        }, ClipIcon))
      },
    }
  },
})
