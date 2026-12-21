import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'
import { getPageView, toUserSpace } from '@/utils/pageGeometry'
import { loadPdfDocument } from '@/utils/pdfjs'

const MAX_CANVAS_PIXELS = 16_000_000
const REDACT_DPI = 200

function parseHexToRgb(hex) {
  const normalized = String(hex || '#161513').replace('#', '')
  const value =
    normalized.length === 3
      ? normalized
          .split('')
          .map((part) => part + part)
          .join('')
      : normalized.padEnd(6, '0').slice(0, 6)
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  }
}

function hexToPdfRgb(hex) {
  const { r, g, b } = parseHexToRgb(hex)
  return rgb(r / 255, g / 255, b / 255)
}

function canvasToBytes(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)))
          : reject(new Error('Failed to render annotation image.')),
      type,
      quality,
    )
  })
}

async function renderTextToPng(text, fontSizePt, color) {
  const scale = 3
  const pxSize = fontSizePt * scale
  const fontSpec = `500 ${pxSize}px "IBM Plex Sans", Helvetica, Arial, sans-serif`
  const measureCanvas = document.createElement('canvas')
  const measureCtx = measureCanvas.getContext('2d')
  if (!measureCtx) throw new Error('Your browser does not support canvas rendering.')
  measureCtx.font = fontSpec
  const metrics = measureCtx.measureText(text)
  const widthPx = Math.max(1, Math.ceil(metrics.width + 4))
  const heightPx = Math.max(1, Math.ceil(pxSize * 1.35))

  const canvas = document.createElement('canvas')
  canvas.width = widthPx
  canvas.height = heightPx
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Your browser does not support canvas rendering.')
  ctx.font = fontSpec
  ctx.fillStyle = color
  ctx.textBaseline = 'top'
  ctx.fillText(text, 0, 0)

  const pngBytes = await canvasToBytes(canvas, 'image/png')
  canvas.width = 0
  canvas.height = 0
  measureCanvas.width = 0
  measureCanvas.height = 0
  return { pngBytes, widthPt: widthPx / scale, heightPt: heightPx / scale }
}

function canEncodeWinAnsi(font, text) {
  try {
    font.encodeText(text)
    return true
  } catch {
    return false
  }
}

async function renderRedactedPage(pdfJsDoc, output, pageNumber, items) {
  const page = await pdfJsDoc.getPage(pageNumber)
  const baseViewport = page.getViewport({ scale: 1 })
  const maxScale = Math.sqrt(MAX_CANVAS_PIXELS / (baseViewport.width * baseViewport.height))
  const scale = Math.min(REDACT_DPI / 72, maxScale)
  const viewport = page.getViewport({ scale })

  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Your browser does not support canvas rendering.')

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvasContext: ctx, viewport }).promise

  for (const item of items) {
    const x = item.x * canvas.width
    const y = item.y * canvas.height
    const w = (item.width || 0) * canvas.width
    const h = (item.height || 0) * canvas.height

    if (item.type === 'highlight') {
      const { r, g, b } = parseHexToRgb(item.color || '#fde047')
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.38)`
      ctx.fillRect(x, y, w, h)
    } else if (item.type === 'redact') {
      ctx.fillStyle = '#000000'
      ctx.fillRect(x, y, w, h)
    } else if (item.type === 'text' && item.text) {
      const clampedSize = Math.max(8, Math.min(48, Number(item.fontSize) || 14))
      const pxSize = clampedSize * scale
      ctx.font = `500 ${pxSize}px "IBM Plex Sans", Helvetica, Arial, sans-serif`
      ctx.fillStyle = item.color || '#161513'
      ctx.textBaseline = 'top'
      ctx.fillText(item.text, x, y)
    }
  }

  const jpegBytes = await canvasToBytes(canvas, 'image/jpeg', 0.92)
  canvas.width = 0
  canvas.height = 0
  page.cleanup()

  const embedded = await output.embedJpg(jpegBytes)
  output
    .addPage([baseViewport.width, baseViewport.height])
    .drawImage(embedded, { x: 0, y: 0, width: baseViewport.width, height: baseViewport.height })
}

async function drawVectorAnnotations(output, page, items, font) {
  const view = getPageView(page)

  for (const item of items) {
    if (item.type === 'highlight') {
      const width = item.width * view.width
      const height = item.height * view.height
      const vx = item.x * view.width
      const vy = view.height - item.y * view.height - height
      const { x, y } = toUserSpace(view, vx, vy)
      page.drawRectangle({
        x,
        y,
        width,
        height,
        color: hexToPdfRgb(item.color || '#fde047'),
        opacity: 0.35,
        rotate: degrees(view.rotation),
      })
    } else if (item.type === 'text' && item.text) {
      const size = Math.max(8, Math.min(48, Number(item.fontSize) || 14))
      const color = item.color || '#161513'
      if (canEncodeWinAnsi(font, item.text)) {
        const ascent = font.heightAtSize(size, { descender: false })
        const vx = item.x * view.width
        const vy = view.height - item.y * view.height - ascent
        const { x, y } = toUserSpace(view, vx, vy)
        page.drawText(item.text, {
          x,
          y,
          size,
          font,
          color: hexToPdfRgb(color),
          rotate: degrees(view.rotation),
        })
      } else {
        const { pngBytes, widthPt, heightPt } = await renderTextToPng(item.text, size, color)
        const embedded = await output.embedPng(pngBytes)
        const vx = item.x * view.width
        const vy = view.height - item.y * view.height - heightPt
        const { x, y } = toUserSpace(view, vx, vy)
        page.drawImage(embedded, {
          x,
          y,
          width: widthPt,
          height: heightPt,
          rotate: degrees(view.rotation),
        })
      }
    }
  }
}

export function usePdfRedact() {
  async function applyAnnotations(file, annotations, onProgress) {
    if (!file) throw new Error('No PDF file selected.')
    if (!annotations.length) throw new Error('Add at least one redaction or annotation first.')

    const sourceBytes = await readFileAsArrayBuffer(file)
    const source = await PDFDocument.load(sourceBytes)
    const output = await PDFDocument.create()
    const totalPages = source.getPageCount()

    const byPage = new Map()
    for (const item of annotations) {
      if (!byPage.has(item.page)) byPage.set(item.page, [])
      byPage.get(item.page).push(item)
    }

    const hasAnyRedaction = annotations.some((item) => item.type === 'redact')
    const pdfJsDoc = hasAnyRedaction ? await loadPdfDocument(file) : null
    const font = annotations.some((item) => item.type === 'text')
      ? await output.embedFont(StandardFonts.Helvetica)
      : null

    try {
      for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
        const items = byPage.get(pageNumber) || []
        const needsBurnIn = items.some((item) => item.type === 'redact')

        if (needsBurnIn && pdfJsDoc) {
          await renderRedactedPage(pdfJsDoc, output, pageNumber, items)
        } else {
          const [copied] = await output.copyPages(source, [pageNumber - 1])
          if (items.length) await drawVectorAnnotations(output, copied, items, font)
          output.addPage(copied)
        }
        onProgress?.((pageNumber / totalPages) * 100)
      }
    } finally {
      if (pdfJsDoc) await pdfJsDoc.loadingTask.destroy()
    }

    return new Blob([await output.save({ useObjectStreams: true })], { type: 'application/pdf' })
  }

  return { applyAnnotations }
}
