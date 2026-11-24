import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'
import { getPageView, toUserSpace } from '@/utils/pageGeometry'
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

function drawLabel(page, text, font, size, position) {
  const view = getPageView(page)
  const textWidth = font.widthOfTextAtSize(text, size)
  const vx = position.endsWith('left')
    ? MARGIN
    : position.endsWith('right')
      ? view.width - MARGIN - textWidth
      : (view.width - textWidth) / 2
  const vy = position.startsWith('top') ? view.height - MARGIN - size : MARGIN
  const { x, y } = toUserSpace(view, vx, vy)

  page.drawText(text, {
    x,
    y,
    size,
    font,
    color: rgb(0.1, 0.1, 0.1),
    rotate: degrees(view.rotation),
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
