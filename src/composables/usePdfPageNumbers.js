import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'
import { selectedPageList } from '@/utils/pageRange'

export const NUMBER_FORMATS = {
  plain: { label: '1', template: '{n}' },
  page: { label: 'Halaman 1', template: 'Halaman {n}' },
  ofTotal: { label: '1 / 10', template: '{n} / {total}' },
  pageOfTotal: { label: 'Halaman 1 dari 10', template: 'Halaman {n} dari {total}' },
}

const MARGIN = 28

function formatLabel(format, number, total) {
  return (NUMBER_FORMATS[format] || NUMBER_FORMATS.plain).template
    .replace('{n}', number)
    .replace('{total}', total)
}

// Position is computed in the page's displayed orientation, then mapped back into
// the unrotated PDF coordinate space so numbers stay upright on rotated pages.
function drawLabel(page, text, font, size, position) {
  const box = page.getCropBox()
  const rotation = (((page.getRotation().angle || 0) % 360) + 360) % 360
  const sideways = rotation === 90 || rotation === 270
  const viewWidth = sideways ? box.height : box.width
  const viewHeight = sideways ? box.width : box.height
  const textWidth = font.widthOfTextAtSize(text, size)

  const vx = position.endsWith('left')
    ? MARGIN
    : position.endsWith('right')
      ? viewWidth - MARGIN - textWidth
      : (viewWidth - textWidth) / 2
  const vy = position.startsWith('top') ? viewHeight - MARGIN - size : MARGIN

  const mapped = {
    0: { x: vx, y: vy },
    90: { x: box.width - vy, y: vx },
    180: { x: box.width - vx, y: box.height - vy },
    270: { x: vy, y: box.height - vx },
  }[rotation] || { x: vx, y: vy }

  page.drawText(text, {
    x: box.x + mapped.x,
    y: box.y + mapped.y,
    size,
    font,
    color: rgb(0.1, 0.1, 0.1),
    rotate: degrees(rotation),
  })
}

export function usePdfPageNumbers() {
  async function addPageNumbers(file, options, onProgress) {
    if (!file) throw new Error('Belum ada file PDF.')
    const pdf = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const pages = pdf.getPages()
    const selected = selectedPageList(options.pages, pages.length)
    if (!selected.length) throw new Error('Rentang halaman tidak valid.')

    const font = await pdf.embedFont(StandardFonts.Helvetica)
    const start = Math.max(1, Math.floor(Number(options.start) || 1))
    const size = Math.max(6, Math.min(48, Number(options.fontSize) || 11))
    const total = start + selected.length - 1

    selected.forEach((pageNumber, index) => {
      const label = formatLabel(options.format, start + index, total)
      drawLabel(pages[pageNumber - 1], label, font, size, options.position)
      onProgress?.(((index + 1) / selected.length) * 100)
    })

    return {
      blob: new Blob([await pdf.save()], { type: 'application/pdf' }),
      firstPage: selected[0],
    }
  }

  return { addPageNumbers }
}
