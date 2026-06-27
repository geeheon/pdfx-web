// Browser export: build bytes with the shared pdfx/pdf-lib logic, then trigger a
// download. No server, no upload — everything stays on the user's device.
import { zipSync } from 'fflate'
import { buildPdf, buildPdfx } from './pdfx/format'
import { toExportPage } from './pdfx/source'
import type { DocEntry } from './types'

const ILLEGAL_FILENAME_CHARS = /[\\/:*?"<>|]/g

function download(bytes: Uint8Array, filename: string, mime: string): void {
  const blob = new Blob([bytes as BlobPart], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Revoke after a tick so the download has a chance to start.
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

function safeBase(title: string, fallback: string): string {
  const cleaned = title.replace(ILLEGAL_FILENAME_CHARS, '-').trim()
  return cleaned || fallback
}

export async function exportPdfx(docs: DocEntry[], title: string): Promise<string> {
  const base = safeBase(title, 'collection')
  const bytes = await buildPdfx(
    docs.map((doc) => ({ name: doc.name, pages: doc.pages.map(toExportPage) })),
    base
  )
  const filename = `${base}.pdfx`
  download(bytes, filename, 'application/pdf')
  return filename
}

export async function exportMergedPdf(docs: DocEntry[], title: string): Promise<string> {
  const base = safeBase(title, 'merged')
  const pages = docs.flatMap((doc) => doc.pages.map(toExportPage))
  const bytes = await buildPdf(pages)
  const filename = `${base}.pdf`
  download(bytes, filename, 'application/pdf')
  return filename
}

export async function exportZip(docs: DocEntry[], title: string): Promise<string> {
  const entries: Record<string, Uint8Array> = {}
  const used = new Set<string>()
  for (const doc of docs) {
    const safeName = safeBase(doc.name, 'Untitled')
    let filename = `${safeName}.pdf`
    for (let n = 2; used.has(filename); n++) filename = `${safeName} (${n}).pdf`
    used.add(filename)
    entries[filename] = await buildPdf(doc.pages.map(toExportPage))
  }
  const filename = `${safeBase(title, 'collection')}.zip`
  download(zipSync(entries), filename, 'application/zip')
  return filename
}
