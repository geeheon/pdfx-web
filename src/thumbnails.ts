// Renders page thumbnails with pdf.js, with a small concurrency limit and a
// per-page cache so re-rendering the document list is cheap.
import type { PageEntry } from './types'

const THUMB_HEIGHT = 150
const MAX_CONCURRENT = 3

const cache = new Map<string, string>()
const inflight = new Map<string, Promise<string>>()
let active = 0
const queue: Array<() => void> = []

function pump(): void {
  while (active < MAX_CONCURRENT && queue.length > 0) {
    const job = queue.shift()!
    job()
  }
}

async function render(page: PageEntry): Promise<string> {
  const pdfPage = await page.source.pdf.getPage(page.pageIndex + 1)
  const base = pdfPage.getViewport({ scale: 1 })
  const scale = THUMB_HEIGHT / base.height
  const viewport = pdfPage.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(viewport.width))
  canvas.height = Math.max(1, Math.ceil(viewport.height))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no 2d context')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await pdfPage.render({ canvasContext: ctx, viewport, canvas }).promise
  return canvas.toDataURL('image/png')
}

export function thumbnail(page: PageEntry): Promise<string> {
  const cached = cache.get(page.id)
  if (cached) return Promise.resolve(cached)

  const existing = inflight.get(page.id)
  if (existing) return existing

  const promise = new Promise<string>((resolve, reject) => {
    queue.push(() => {
      active++
      render(page)
        .then((url) => {
          cache.set(page.id, url)
          resolve(url)
        })
        .catch(reject)
        .finally(() => {
          active--
          inflight.delete(page.id)
          pump()
        })
    })
    pump()
  })
  inflight.set(page.id, promise)
  return promise
}

export function aspectRatio(page: PageEntry): number {
  return page.width / page.height
}
