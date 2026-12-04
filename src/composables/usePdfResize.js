import { PDFDocument, degrees } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'
import { MM_TO_PT, getPageView } from '@/utils/pageGeometry'

export const PAPER_SIZES = {
  a4: { label: 'A4', width: 595.28, height: 841.89 },
  a5: { label: 'A5', width: 419.53, height: 595.28 },
  letter: { label: 'Letter', width: 612, height: 792 },
  legal: { label: 'Legal', width: 612, height: 1008 },
}

export function getTargetSize(sizeKey, orientation, sourceWidth, sourceHeight) {
  const paper = PAPER_SIZES[sizeKey] || PAPER_SIZES.a4
  const landscape =
    orientation === 'landscape' || (orientation === 'auto' && sourceWidth > sourceHeight)
  return landscape
    ? { width: paper.height, height: paper.width }
    : { width: paper.width, height: paper.height }
}

// Embedded pages ignore /Rotate, so the original rotation is re-applied while drawing.
function anchorFor(rotation, ox, oy, boxWidth, boxHeight, scale) {
  if (rotation === 90) return { x: ox, y: oy + boxWidth * scale, rotate: -90 }
  if (rotation === 180) return { x: ox + boxWidth * scale, y: oy + boxHeight * scale, rotate: -180 }
  if (rotation === 270) return { x: ox + boxHeight * scale, y: oy, rotate: 90 }
  return { x: ox, y: oy, rotate: 0 }
}

export function usePdfResize() {
  async function resizePdf(file, { size, orientation, margin }, onProgress) {
    if (!file) throw new Error('No PDF file selected.')
    const source = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const output = await PDFDocument.create()
    const sourcePages = source.getPages()
    const gap = Math.max(0, Number(margin) || 0) * MM_TO_PT

    for (const [index, sourcePage] of sourcePages.entries()) {
      const view = getPageView(sourcePage)
      const { box } = view
      const embedded = await output.embedPage(sourcePage, {
        left: box.x,
        bottom: box.y,
        right: box.x + box.width,
        top: box.y + box.height,
      })
      const target = getTargetSize(size, orientation, view.width, view.height)
      const usableWidth = target.width - gap * 2
      const usableHeight = target.height - gap * 2
      if (usableWidth <= 0 || usableHeight <= 0) throw new Error('Margin is too large.')

      const scale = Math.min(usableWidth / view.width, usableHeight / view.height)
      const ox = (target.width - view.width * scale) / 2
      const oy = (target.height - view.height * scale) / 2
      const anchor = anchorFor(view.rotation, ox, oy, box.width, box.height, scale)

      output.addPage([target.width, target.height]).drawPage(embedded, {
        x: anchor.x,
        y: anchor.y,
        xScale: scale,
        yScale: scale,
        rotate: degrees(anchor.rotate),
      })
      onProgress?.(((index + 1) / sourcePages.length) * 100)
    }

    return new Blob([await output.save()], { type: 'application/pdf' })
  }

  return { resizePdf }
}
