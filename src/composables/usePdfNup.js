import { PDFDocument, degrees, rgb } from 'pdf-lib'
import { PAPER_SIZES } from '@/composables/usePdfResize'
import { readFileAsArrayBuffer } from '@/utils/file'
import { MM_TO_PT, getPageView } from '@/utils/pageGeometry'

export const NUP_OPTIONS = [
  { value: 2, label: '2-up', hint: '2 pages / sheet' },
  { value: 4, label: '4-up', hint: '4 pages / sheet' },
  { value: 6, label: '6-up', hint: '6 pages / sheet' },
]

function getGrid(pagesPerSheet, orientation) {
  const landscape = orientation === 'landscape'
  if (pagesPerSheet === 2) return landscape ? { cols: 2, rows: 1 } : { cols: 1, rows: 2 }
  if (pagesPerSheet === 6) return landscape ? { cols: 3, rows: 2 } : { cols: 2, rows: 3 }
  return { cols: 2, rows: 2 }
}

function getSheetDimensions(sizeKey, orientation) {
  const paper = PAPER_SIZES[sizeKey] || PAPER_SIZES.a4
  return orientation === 'landscape'
    ? { width: paper.height, height: paper.width }
    : { width: paper.width, height: paper.height }
}

function anchorFor(rotation, ox, oy, boxWidth, boxHeight, scale) {
  if (rotation === 90) return { x: ox, y: oy + boxWidth * scale, rotate: -90 }
  if (rotation === 180) return { x: ox + boxWidth * scale, y: oy + boxHeight * scale, rotate: -180 }
  if (rotation === 270) return { x: ox + boxHeight * scale, y: oy, rotate: 90 }
  return { x: ox, y: oy, rotate: 0 }
}

async function renderSheet(output, sourcePages, options) {
  const { pagesPerSheet, size, orientation, marginMm, gapMm, border, order } = options
  const sheet = getSheetDimensions(size, orientation)
  const { cols, rows } = getGrid(pagesPerSheet, orientation)
  const margin = Math.max(0, Number(marginMm) || 0) * MM_TO_PT
  const gap = Math.max(0, Number(gapMm) || 0) * MM_TO_PT

  const cellWidth = (sheet.width - margin * 2 - gap * (cols - 1)) / cols
  const cellHeight = (sheet.height - margin * 2 - gap * (rows - 1)) / rows
  if (cellWidth <= 10 || cellHeight <= 10) {
    throw new Error('Margin or gap is too large for this paper size.')
  }

  const page = output.addPage([sheet.width, sheet.height])

  for (let slot = 0; slot < sourcePages.length; slot += 1) {
    const sourcePage = sourcePages[slot]
    const col = order === 'column' ? Math.floor(slot / rows) : slot % cols
    const row = order === 'column' ? slot % rows : Math.floor(slot / cols)
    const cellX = margin + col * (cellWidth + gap)
    const cellY = sheet.height - margin - (row + 1) * cellHeight - row * gap

    const view = getPageView(sourcePage)
    const { box } = view
    const embedded = await output.embedPage(sourcePage, {
      left: box.x,
      bottom: box.y,
      right: box.x + box.width,
      top: box.y + box.height,
    })

    const scale = Math.min(cellWidth / view.width, cellHeight / view.height)
    const drawnWidth = view.width * scale
    const drawnHeight = view.height * scale
    const ox = cellX + (cellWidth - drawnWidth) / 2
    const oy = cellY + (cellHeight - drawnHeight) / 2
    const anchor = anchorFor(view.rotation, ox, oy, box.width, box.height, scale)

    page.drawPage(embedded, {
      x: anchor.x,
      y: anchor.y,
      xScale: scale,
      yScale: scale,
      rotate: degrees(anchor.rotate),
    })

    if (border) {
      page.drawRectangle({
        x: ox,
        y: oy,
        width: drawnWidth,
        height: drawnHeight,
        borderColor: rgb(0.75, 0.73, 0.68),
        borderWidth: 0.6,
      })
    }
  }
}

export function usePdfNup() {
  async function nupPdf(file, options, onProgress) {
    if (!file) throw new Error('No PDF file selected.')
    const source = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const sourcePages = source.getPages()
    const perSheet = Number(options.pagesPerSheet) || 2
    const sheetCount = Math.ceil(sourcePages.length / perSheet)
    const output = await PDFDocument.create()

    for (let sheetIndex = 0; sheetIndex < sheetCount; sheetIndex += 1) {
      const slice = sourcePages.slice(sheetIndex * perSheet, (sheetIndex + 1) * perSheet)
      await renderSheet(output, slice, options)
      onProgress?.(((sheetIndex + 1) / sheetCount) * 100)
    }

    return new Blob([await output.save()], { type: 'application/pdf' })
  }

  async function previewNupSheet(sourceBytes, sheetIndex, options) {
    const source = await PDFDocument.load(sourceBytes)
    const sourcePages = source.getPages()
    const perSheet = Number(options.pagesPerSheet) || 2
    const sheetCount = Math.max(1, Math.ceil(sourcePages.length / perSheet))
    const safeSheet = Math.min(sheetCount - 1, Math.max(0, sheetIndex))
    const slice = sourcePages.slice(safeSheet * perSheet, (safeSheet + 1) * perSheet)

    const output = await PDFDocument.create()
    await renderSheet(output, slice, options)
    return new Blob([await output.save()], { type: 'application/pdf' })
  }

  return { nupPdf, previewNupSheet }
}
