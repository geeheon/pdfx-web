import './style.css'
import { importIntoDocs } from './pdfx/source'
import { thumbnail, aspectRatio } from './thumbnails'
import { exportPdfx, exportMergedPdf, exportZip } from './export'
import type { DocEntry } from './types'

interface State {
  title: string
  docs: DocEntry[]
  busy: boolean
}

const state: State = { title: '', docs: [], busy: false }
const app = document.querySelector<HTMLDivElement>('#app')!

// ---------------------------------------------------------------------------
// State operations
// ---------------------------------------------------------------------------

function isPdfLike(name: string, type: string): boolean {
  return /\.(pdf|pdfx)$/i.test(name) || type === 'application/pdf'
}

async function addFiles(files: File[]): Promise<void> {
  const accepted = files.filter((f) => isPdfLike(f.name, f.type))
  const skipped = files.length - accepted.length
  if (accepted.length === 0) {
    flash(skipped > 0 ? 'Only PDF and .pdfx files are supported' : 'No files to add')
    return
  }
  setBusy(true)
  try {
    for (const file of accepted) {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer())
        const docs = await importIntoDocs(file.name, bytes)
        state.docs.push(...docs)
      } catch (error) {
        console.error('Failed to import', file.name, error)
        flash(`Could not read ${file.name}`)
      }
    }
    render()
    const n = accepted.length
    flash(
      `Added ${n} file${n === 1 ? '' : 's'}` + (skipped > 0 ? ` (${skipped} skipped)` : '')
    )
  } finally {
    setBusy(false)
  }
}

function removeDoc(id: string): void {
  state.docs = state.docs.filter((d) => d.id !== id)
  render()
}

function moveDoc(id: string, dir: -1 | 1): void {
  const i = state.docs.findIndex((d) => d.id === id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= state.docs.length) return
  ;[state.docs[i], state.docs[j]] = [state.docs[j], state.docs[i]]
  render()
}

function reorderDoc(fromId: string, toId: string): void {
  if (fromId === toId) return
  const from = state.docs.findIndex((d) => d.id === fromId)
  const to = state.docs.findIndex((d) => d.id === toId)
  if (from < 0 || to < 0) return
  const [moved] = state.docs.splice(from, 1)
  state.docs.splice(to, 0, moved)
  render()
}

function removePage(docId: string, pageId: string): void {
  const doc = state.docs.find((d) => d.id === docId)
  if (!doc) return
  doc.pages = doc.pages.filter((p) => p.id !== pageId)
  if (doc.pages.length === 0) {
    state.docs = state.docs.filter((d) => d.id !== docId)
  }
  render()
}

function setBusy(busy: boolean): void {
  state.busy = busy
  document.body.classList.toggle('busy', busy)
}

let flashTimer: number | undefined
function flash(message: string): void {
  let toast = document.querySelector<HTMLDivElement>('.toast')
  if (!toast) {
    toast = document.createElement('div')
    toast.className = 'toast'
    document.body.appendChild(toast)
  }
  toast.textContent = message
  toast.classList.add('show')
  window.clearTimeout(flashTimer)
  flashTimer = window.setTimeout(() => toast?.classList.remove('show'), 2600)
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text != null) node.textContent = text
  return node
}

function totalPages(): number {
  return state.docs.reduce((sum, d) => sum + d.pages.length, 0)
}

function buildHeader(): HTMLElement {
  const header = el('header', 'topbar')

  const brand = el('div', 'brand')
  brand.innerHTML = '<span class="brand-mark">PDF</span><span class="brand-x">x</span>'
  header.appendChild(brand)

  const titleInput = el('input', 'title-input')
  titleInput.type = 'text'
  titleInput.placeholder = 'Untitled collection'
  titleInput.value = state.title
  titleInput.addEventListener('input', () => {
    state.title = titleInput.value
  })
  header.appendChild(titleInput)

  const actions = el('div', 'actions')

  const openBtn = el('button', 'btn', 'Open')
  openBtn.addEventListener('click', pickFiles)
  actions.appendChild(openBtn)

  const hasDocs = state.docs.length > 0
  const pdfxBtn = el('button', 'btn btn-primary', 'Export .pdfx')
  pdfxBtn.disabled = !hasDocs
  pdfxBtn.addEventListener('click', () => runExport(() => exportPdfx(state.docs, state.title)))
  actions.appendChild(pdfxBtn)

  const pdfBtn = el('button', 'btn', 'Export PDF')
  pdfBtn.disabled = !hasDocs
  pdfBtn.addEventListener('click', () => runExport(() => exportMergedPdf(state.docs, state.title)))
  actions.appendChild(pdfBtn)

  const zipBtn = el('button', 'btn', 'Export .zip')
  zipBtn.disabled = !hasDocs
  zipBtn.addEventListener('click', () => runExport(() => exportZip(state.docs, state.title)))
  actions.appendChild(zipBtn)

  header.appendChild(actions)
  return header
}

async function runExport(fn: () => Promise<string>): Promise<void> {
  if (state.docs.length === 0) return
  setBusy(true)
  try {
    const filename = await fn()
    flash(`Downloaded ${filename}`)
  } catch (error) {
    console.error('Export failed', error)
    flash('Export failed')
  } finally {
    setBusy(false)
  }
}

function buildEmptyState(): HTMLElement {
  const wrap = el('div', 'empty')
  const box = el('div', 'dropzone')
  box.innerHTML = `
    <div class="drop-arrow">&#8595;</div>
    <div class="drop-title">Drop PDFs here</div>
    <div class="drop-sub">or</div>
  `
  const browse = el('button', 'btn btn-primary', 'Browse files')
  browse.addEventListener('click', pickFiles)
  box.appendChild(browse)
  const note = el(
    'p',
    'privacy',
    'Everything runs in your browser. Your files never leave this device.'
  )
  wrap.appendChild(box)
  wrap.appendChild(note)
  return wrap
}

function buildPageThumb(docId: string, page: DocEntry['pages'][number]): HTMLElement {
  const cell = el('div', 'page')
  cell.style.aspectRatio = String(aspectRatio(page))
  const img = el('img', 'page-img')
  img.alt = `Page ${page.pageIndex + 1}`
  img.loading = 'lazy'
  thumbnail(page)
    .then((url) => {
      img.src = url
      cell.classList.add('loaded')
    })
    .catch(() => cell.classList.add('failed'))
  cell.appendChild(img)

  const del = el('button', 'page-del', '×')
  del.title = 'Remove this page'
  del.addEventListener('click', () => removePage(docId, page.id))
  cell.appendChild(del)
  return cell
}

function buildDocCard(doc: DocEntry, index: number): HTMLElement {
  const card = el('section', 'doc')
  card.dataset.id = doc.id
  card.draggable = true

  card.addEventListener('dragstart', (e) => {
    card.classList.add('dragging')
    e.dataTransfer?.setData('application/x-pdfx-doc', doc.id)
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
  })
  card.addEventListener('dragend', () => card.classList.remove('dragging'))
  card.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types.includes('application/x-pdfx-doc')) {
      e.preventDefault()
      card.classList.add('drag-over')
    }
  })
  card.addEventListener('dragleave', () => card.classList.remove('drag-over'))
  card.addEventListener('drop', (e) => {
    const fromId = e.dataTransfer?.getData('application/x-pdfx-doc')
    card.classList.remove('drag-over')
    if (fromId) {
      e.preventDefault()
      e.stopPropagation()
      reorderDoc(fromId, doc.id)
    }
  })

  const head = el('div', 'doc-head')

  const handle = el('span', 'handle', '⋮⋮')
  handle.title = 'Drag to reorder'
  head.appendChild(handle)

  const nameInput = el('input', 'doc-name')
  nameInput.type = 'text'
  nameInput.value = doc.name
  nameInput.placeholder = 'Document name'
  nameInput.addEventListener('input', () => {
    doc.name = nameInput.value
  })
  head.appendChild(nameInput)

  const count = el('span', 'doc-count', `${doc.pages.length} page${doc.pages.length === 1 ? '' : 's'}`)
  head.appendChild(count)

  const up = el('button', 'icon-btn', '↑')
  up.title = 'Move up'
  up.disabled = index === 0
  up.addEventListener('click', () => moveDoc(doc.id, -1))
  head.appendChild(up)

  const down = el('button', 'icon-btn', '↓')
  down.title = 'Move down'
  down.disabled = index === state.docs.length - 1
  down.addEventListener('click', () => moveDoc(doc.id, 1))
  head.appendChild(down)

  const remove = el('button', 'icon-btn icon-danger', '×')
  remove.title = 'Remove document'
  remove.addEventListener('click', () => removeDoc(doc.id))
  head.appendChild(remove)

  card.appendChild(head)

  const strip = el('div', 'strip')
  for (const page of doc.pages) strip.appendChild(buildPageThumb(doc.id, page))
  card.appendChild(strip)

  return card
}

function render(): void {
  app.innerHTML = ''
  app.appendChild(buildHeader())

  const main = el('main', 'content')
  if (state.docs.length === 0) {
    main.appendChild(buildEmptyState())
  } else {
    const meta = el('div', 'collection-meta')
    meta.textContent = `${state.docs.length} document${state.docs.length === 1 ? '' : 's'} · ${totalPages()} page${totalPages() === 1 ? '' : 's'}`
    main.appendChild(meta)

    const list = el('div', 'doc-list')
    state.docs.forEach((doc, i) => list.appendChild(buildDocCard(doc, i)))
    main.appendChild(list)

    const footer = el('p', 'privacy footer-note',
      'Files never leave your browser. “Export .pdfx” bundles everything into a single file that still opens as a normal PDF anywhere.')
    main.appendChild(footer)
  }
  app.appendChild(main)
}

// ---------------------------------------------------------------------------
// File input + window-level drag/drop
// ---------------------------------------------------------------------------

function pickFiles(): void {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.pdf,.pdfx,application/pdf'
  input.multiple = true
  input.addEventListener('change', () => {
    if (input.files) void addFiles(Array.from(input.files))
  })
  input.click()
}

function setupGlobalDrop(): void {
  let depth = 0
  const overlay = el('div', 'drop-overlay')
  overlay.innerHTML = '<div class="drop-overlay-inner">Drop to add PDFs</div>'
  document.body.appendChild(overlay)

  window.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return
    depth++
    document.body.classList.add('dropping')
  })
  window.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types.includes('Files')) e.preventDefault()
  })
  window.addEventListener('dragleave', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return
    depth = Math.max(0, depth - 1)
    if (depth === 0) document.body.classList.remove('dropping')
  })
  window.addEventListener('drop', (e) => {
    depth = 0
    document.body.classList.remove('dropping')
    if (!e.dataTransfer?.files?.length) return
    e.preventDefault()
    void addFiles(Array.from(e.dataTransfer.files))
  })
}

render()
setupGlobalDrop()
