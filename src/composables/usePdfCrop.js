import { PDFDocument } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'
import { MM_TO_PT, getPageView, toUserMargins } from '@/utils/pageGeometry'
import { selectedPageList } from '@/utils/pageRange'

const MIN_SIZE = 36

export function usePdfCrop() {
  async function cropPdf(file, { margins, pages: pageRange }) {
    if (!file) throw new Error('Belum ada file PDF.')
    const pdf = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const pages = pdf.getPages()
    const selected = selectedPageList(pageRange, pages.length)
    if (!selected.length) throw new Error('Rentang halaman tidak valid.')

    const visible = Object.fromEntries(
      Object.entries(margins).map(([side, mm]) => [side, Math.max(0, Number(mm) || 0) * MM_TO_PT]),
    )

    for (const pageNumber of selected) {
      const page = pages[pageNumber - 1]
      const { box, rotation } = getPageView(page)
      const m = toUserMargins(rotation, visible)
      const width = box.width - m.left - m.right
      const height = box.height - m.top - m.bottom
      if (width < MIN_SIZE || height < MIN_SIZE) {
        throw new Error(`Margin terlalu besar untuk halaman ${pageNumber}.`)
      }
      page.setCropBox(box.x + m.left, box.y + m.bottom, width, height)
    }

    return new Blob([await pdf.save()], { type: 'application/pdf' })
  }

  return { cropPdf }
}
