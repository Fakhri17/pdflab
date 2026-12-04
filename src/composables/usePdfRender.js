import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { readFileAsArrayBuffer } from '@/utils/file'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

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

export function usePdfRender() {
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
    const data = new Uint8Array(await readFileAsArrayBuffer(file))

    onPhase?.('parsing')
    const pdf = await pdfjsLib.getDocument({ data }).promise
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

        const page = await pdf.getPage(pageNumber)
        const baseViewport = page.getViewport({ scale: 1 })
        const scale = Math.min(2.5, previewWidth / baseViewport.width)
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')
        if (!context) throw new Error('Your browser does not support canvas rendering.')
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5)

        canvas.width = Math.ceil(viewport.width * pixelRatio)
        canvas.height = Math.ceil(viewport.height * pixelRatio)
        canvas.style.width = `${viewport.width}px`
        canvas.style.height = `${viewport.height}px`
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

        await page.render({ canvasContext: context, viewport }).promise
        const renderedPage = {
          number: pageNumber,
          image: await canvasToBlobUrl(canvas),
          width: viewport.width,
          height: viewport.height,
          baseWidth: baseViewport.width,
          baseHeight: baseViewport.height,
        }
        canvas.width = 0
        canvas.height = 0
        pages[pageNumber - 1] = renderedPage
        completedPages += 1
        onPage?.(renderedPage)
        onProgress?.(completedPages, pagesToRender)
        page.cleanup()
      }
    }

    const renderConcurrency = Math.min(3, pagesToRender)
    await Promise.all(Array.from({ length: renderConcurrency }, () => renderNextPage()))

    return { pageCount: pdf.numPages, pages }
  }

  async function renderPage(file, pageNumber, previewWidth = 900) {
    if (!file || file.size === 0) throw new Error('The PDF file is empty or cannot be read.')
    const data = new Uint8Array(await readFileAsArrayBuffer(file))
    const pdf = await pdfjsLib.getDocument({ data }).promise
    const safePageNumber = Math.min(pdf.numPages, Math.max(1, pageNumber))
    const page = await pdf.getPage(safePageNumber)
    const baseViewport = page.getViewport({ scale: 1 })
    const scale = Math.min(3, previewWidth / baseViewport.width)
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Your browser does not support canvas rendering.')
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.ceil(viewport.width * pixelRatio)
    canvas.height = Math.ceil(viewport.height * pixelRatio)
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    await page.render({ canvasContext: context, viewport }).promise
    const image = await canvasToBlobUrl(canvas)
    canvas.width = 0
    canvas.height = 0
    page.cleanup()
    return {
      image,
      pageCount: pdf.numPages,
      width: viewport.width,
      height: viewport.height,
      baseWidth: baseViewport.width,
      baseHeight: baseViewport.height,
    }
  }

  return { renderPdf, renderPage }
}
