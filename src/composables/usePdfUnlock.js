import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { PDFDocument } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

const MAX_CANVAS_PIXELS = 16_000_000

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Failed to render unlocked page.'))),
      type,
      quality,
    )
  })
}

async function renderPagePreview(pdfDoc, pageNumber, targetWidth = 720) {
  const page = await pdfDoc.getPage(pageNumber)
  const base = page.getViewport({ scale: 1 })
  const scale = Math.min(2.5, targetWidth / base.width)
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Your browser does not support canvas rendering.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvasContext: ctx, viewport }).promise
  const blob = await canvasToBlob(canvas, 'image/jpeg', 0.85)
  canvas.width = 0
  canvas.height = 0
  page.cleanup()
  return URL.createObjectURL(blob)
}

export function usePdfUnlock() {
  async function inspectPdf(file) {
    const buffer = await readFileAsArrayBuffer(file)
    const data = new Uint8Array(buffer)

    try {
      const pdfDoc = await pdfjsLib.getDocument({ data: data.slice() }).promise
      try {
        const preview = await renderPagePreview(pdfDoc, 1)
        const pageCount = pdfDoc.numPages

        let ownerLocked = false
        try {
          await PDFDocument.load(data.slice())
        } catch (caught) {
          if (/encrypted|password/i.test(caught?.message || '')) ownerLocked = true
        }

        return {
          status: ownerLocked ? 'owner-locked' : 'unlocked',
          pageCount,
          preview,
        }
      } finally {
        await pdfDoc.loadingTask.destroy()
      }
    } catch (caught) {
      if (caught?.name === 'PasswordException' || /password/i.test(caught?.message || '')) {
        return { status: 'needs-password', pageCount: 0, preview: '' }
      }
      throw caught
    }
  }

  async function verifyPassword(file, password) {
    const data = new Uint8Array(await readFileAsArrayBuffer(file))
    try {
      const pdfDoc = await pdfjsLib.getDocument({ data, password }).promise
      try {
        const preview = await renderPagePreview(pdfDoc, 1)
        return { pageCount: pdfDoc.numPages, preview }
      } finally {
        await pdfDoc.loadingTask.destroy()
      }
    } catch (caught) {
      if (caught?.name === 'PasswordException' || /password/i.test(caught?.message || '')) {
        throw new Error('Incorrect password. Please check and try again.', { cause: caught })
      }
      throw caught
    }
  }

  async function unlockPdf(file, { password = '', status = 'needs-password', dpi = 200 }, onProgress) {
    const data = new Uint8Array(await readFileAsArrayBuffer(file))

    if (status === 'owner-locked' || status === 'unlocked') {
      const source = await PDFDocument.load(data, { ignoreEncryption: true })
      const output = await PDFDocument.create()
      const pages = await output.copyPages(source, source.getPageIndices())
      pages.forEach((page, index) => {
        output.addPage(page)
        onProgress?.(((index + 1) / pages.length) * 100)
      })
      return {
        blob: new Blob([await output.save({ useObjectStreams: true })], {
          type: 'application/pdf',
        }),
        method: 'lossless',
      }
    }

    const pdfDoc = await pdfjsLib.getDocument({ data, password }).promise
    const output = await PDFDocument.create()
    const canvas = document.createElement('canvas')

    try {
      for (let pageNumber = 1; pageNumber <= pdfDoc.numPages; pageNumber += 1) {
        const page = await pdfDoc.getPage(pageNumber)
        const base = page.getViewport({ scale: 1 })
        const maxScale = Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height))
        const viewport = page.getViewport({ scale: Math.min(dpi / 72, maxScale) })
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        const ctx = canvas.getContext('2d', { alpha: false })
        if (!ctx) throw new Error('Your browser does not support canvas rendering.')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        await page.render({ canvasContext: ctx, viewport }).promise
        const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92)
        const image = await output.embedJpg(new Uint8Array(await jpegBlob.arrayBuffer()))
        output
          .addPage([base.width, base.height])
          .drawImage(image, { x: 0, y: 0, width: base.width, height: base.height })

        page.cleanup()
        onProgress?.((pageNumber / pdfDoc.numPages) * 100)
      }
    } finally {
      canvas.width = 0
      canvas.height = 0
      await pdfDoc.loadingTask.destroy()
    }

    return {
      blob: new Blob([await output.save({ useObjectStreams: true })], { type: 'application/pdf' }),
      method: 'decrypted-render',
    }
  }

  return { inspectPdf, verifyPassword, unlockPdf }
}
