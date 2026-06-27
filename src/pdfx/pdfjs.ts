// Configure the pdf.js worker once for the whole app. Vite resolves the `?url`
// import to a hashed asset URL that works under any base path on GitHub Pages.
import { GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

export { getDocument } from 'pdfjs-dist'
export type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
