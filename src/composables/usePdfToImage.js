import { loadPdfDocument } from '@/utils/pdfjs'

const MAX_CANVAS_PIXELS = 16_000_000
const MIME_BY_FORMAT = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Failed to render the page image.'))),
      type,
      quality,
    )
  })
}

export function usePdfToImage() {
  async function convertPdfToImages(file, { format, dpi, quality = 92, pages }, onProgress) {
    const pdf = await loadPdfDocument(file)
    const type = MIME_BY_FORMAT[format] || 'image/jpeg'
    const normalizedQuality = Math.min(1, Math.max(0.1, Number(quality) / 100 || 0.92))
    const results = []
    try {
      for (const [index, pageNumber] of pages.entries()) {
        const page = await pdf.getPage(pageNumber)
        const base = page.getViewport({ scale: 1 })
        const maxScale = Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height))
        const viewport = page.getViewport({ scale: Math.min(dpi / 72, maxScale) })
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')
        if (!context) throw new Error('Your browser does not support canvas rendering.')
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        await page.render({ canvasContext: context, viewport }).promise
        results.push({
          pageNumber,
          blob: await canvasToBlob(
            canvas,
            type,
            format === 'png' ? undefined : normalizedQuality,
          ),
        })
        canvas.width = 0
        canvas.height = 0
        page.cleanup()
        onProgress?.(((index + 1) / pages.length) * 100)
      }
    } finally {
      await pdf.loadingTask.destroy()
    }
    return results
  }

  return { convertPdfToImages }
}
