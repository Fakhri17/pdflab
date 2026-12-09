import { loadPdfDocument } from '@/utils/pdfjs'

function canvasToBlobUrl(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to render the page preview.'))
          return
        }
        resolve(URL.createObjectURL(blob))
      },
      'image/jpeg',
      0.78,
    )
  })
}

async function renderDocumentPage(pdf, pageNumber, previewWidth = 900, maxScale = 3, maxDpr = 2) {
  const safePageNumber = Math.min(pdf.numPages, Math.max(1, pageNumber))
  const page = await pdf.getPage(safePageNumber)
  const canvas = document.createElement('canvas')
  try {
    const baseViewport = page.getViewport({ scale: 1 })
    const scale = Math.min(maxScale, previewWidth / baseViewport.width)
    const viewport = page.getViewport({ scale })
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Your browser does not support canvas rendering.')
    const pixelRatio = Math.min(window.devicePixelRatio || 1, maxDpr)

    canvas.width = Math.ceil(viewport.width * pixelRatio)
    canvas.height = Math.ceil(viewport.height * pixelRatio)
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

    await page.render({ canvasContext: context, viewport }).promise
    const image = await canvasToBlobUrl(canvas)

    return {
      number: safePageNumber,
      image,
      pageCount: pdf.numPages,
      width: viewport.width,
      height: viewport.height,
      baseWidth: baseViewport.width,
      baseHeight: baseViewport.height,
    }
  } finally {
    canvas.width = 0
    canvas.height = 0
    page.cleanup()
  }
}

export function usePdfRender() {
  async function openPdf(file) {
    return loadPdfDocument(file)
  }

  async function renderLoadedPage(pdf, pageNumber, previewWidth = 900) {
    return renderDocumentPage(pdf, pageNumber, previewWidth, 3, 2)
  }

  async function renderPdf(
    file,
    onProgress,
    onPhase,
    onPage,
    pageLimit = Infinity,
    previewWidth = 180,
  ) {
    if (!file || file.size === 0) throw new Error('The PDF file is empty or cannot be read.')

    onPhase?.('reading')
    onPhase?.('parsing')
    const pdf = await loadPdfDocument(file)

    try {
      const pages = Array.from({ length: Math.min(pdf.numPages, pageLimit) })
      const pagesToRender = pages.length
      let nextPageNumber = 1
      let completedPages = 0
      onPhase?.('rendering', pagesToRender)
      onProgress?.(0, pagesToRender)

      async function renderNextPage() {
        while (nextPageNumber <= pagesToRender) {
          const pageNumber = nextPageNumber
          nextPageNumber += 1

          const renderedPage = await renderDocumentPage(pdf, pageNumber, previewWidth, 2.5, 1.5)
          pages[pageNumber - 1] = renderedPage
          completedPages += 1
          onPage?.(renderedPage)
          onProgress?.(completedPages, pagesToRender)
        }
      }

      const renderConcurrency = Math.min(3, pagesToRender)
      await Promise.all(Array.from({ length: renderConcurrency }, () => renderNextPage()))

      return { pageCount: pdf.numPages, pages }
    } finally {
      await pdf.loadingTask.destroy()
    }
  }

  async function renderPage(file, pageNumber, previewWidth = 900) {
    const pdf = await loadPdfDocument(file)
    try {
      return await renderDocumentPage(pdf, pageNumber, previewWidth, 3, 2)
    } finally {
      await pdf.loadingTask.destroy()
    }
  }

  return { openPdf, renderLoadedPage, renderPdf, renderPage }
}
