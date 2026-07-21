import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { readFileAsArrayBuffer } from '@/utils/file'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

function canvasToBlobUrl(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Preview halaman gagal dibuat.'))
        return
      }
      resolve(URL.createObjectURL(blob))
    }, 'image/jpeg', 0.78)
  })
}

export function usePdfRender() {
  async function renderPdf(file, onProgress, onPhase, onPage) {
    if (!file || file.size === 0) throw new Error('File PDF kosong atau tidak dapat dibaca.')

    onPhase?.('reading')
    const data = new Uint8Array(await readFileAsArrayBuffer(file))

    onPhase?.('parsing')
    const pdf = await pdfjsLib.getDocument({ data }).promise
    const pages = Array.from({ length: pdf.numPages })
    let nextPageNumber = 1
    let completedPages = 0
    onPhase?.('rendering', pdf.numPages)
    onProgress?.(0, pdf.numPages)

    async function renderNextPage() {
      while (nextPageNumber <= pdf.numPages) {
        const pageNumber = nextPageNumber
        nextPageNumber += 1

        const page = await pdf.getPage(pageNumber)
        const baseViewport = page.getViewport({ scale: 1 })
        const scale = Math.min(1.2, 180 / baseViewport.width)
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')
        if (!context) throw new Error('Browser tidak mendukung rendering canvas.')
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5)

        canvas.width = Math.ceil(viewport.width * pixelRatio)
        canvas.height = Math.ceil(viewport.height * pixelRatio)
        canvas.style.width = `${viewport.width}px`
        canvas.style.height = `${viewport.height}px`
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

        await page.render({ canvasContext: context, viewport }).promise
        const renderedPage = { number: pageNumber, image: await canvasToBlobUrl(canvas) }
        canvas.width = 0
        canvas.height = 0
        pages[pageNumber - 1] = renderedPage
        completedPages += 1
        onPage?.(renderedPage)
        onProgress?.(completedPages, pdf.numPages)
        page.cleanup()
      }
    }

    const renderConcurrency = Math.min(3, pdf.numPages)
    await Promise.all(Array.from({ length: renderConcurrency }, () => renderNextPage()))

    return { pageCount: pdf.numPages, pages }
  }

  return { renderPdf }
}
