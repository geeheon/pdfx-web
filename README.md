# PDFx (web)

**One file. Many documents. Still a PDF — now in your browser.**

A browser port of [PDFx](https://github.com/AlexandrosGounis/pdfx) by Alex Gounis.
Bundle many PDFs into a single `.pdfx` file that still opens as a normal PDF
anywhere, then split it back apart. No install, no account.

**Everything runs client-side — your files never leave your device.** There is no
server and no upload, which makes it safe for confidential documents.

## What you can do

- **Drop or browse** `.pdf` and `.pdfx` files.
- Each document shows as a horizontal strip of page thumbnails; documents stack
  vertically. **Rename**, **reorder** (drag or arrows), and **remove** documents
  or individual pages.
- **Export .pdfx** — bundles everything into one file. It is a fully valid PDF
  (opens in any viewer showing all pages in order) and carries a small embedded
  JSON manifest so PDFx-aware tools can split it back into the originals.
- **Export PDF** — a plain merged PDF.
- **Export .zip** — each document as its own PDF.

Files made here are interoperable with the [PDFx desktop app](https://github.com/AlexandrosGounis/pdfx):
the `.pdfx` format code is reused verbatim. See its
[SPEC](https://github.com/AlexandrosGounis/pdfx/blob/main/SPEC.md) — the entire
trick is one embedded JSON manifest.

## Differences from the desktop app

This is a focused port of the core bundle/split workflow. The desktop app's
markup/annotation feature (which relies on Electron's `printToPDF`) and image
import are not included.

## Develop

Built with Vite + TypeScript. PDF rendering by
[pdf.js](https://mozilla.github.io/pdf.js/), assembly by
[pdf-lib](https://pdf-lib.js.org/).

```bash
npm install
npm run dev      # local dev server
npm run build    # production build to dist/
```

## License

MIT — see [LICENSE](LICENSE). Original PDFx © Alex Gounis.
