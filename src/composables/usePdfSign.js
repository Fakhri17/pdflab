import { PDFDocument, degrees } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'
import { getPageView, toUserSpace } from '@/utils/pageGeometry'

export function usePdfSign() {
  // Placement x/y/width are fractions of the page as the reader sees it, with y measured from the top.
  async function signPdf(file, placements) {
    if (!file) throw new Error('Belum ada file PDF.')
    if (!placements.length) throw new Error('Tambahkan tanda tangan di halaman terlebih dahulu.')

    const pdf = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const pages = pdf.getPages()
    const embedded = new Map()

    for (const placement of placements) {
      const page = pages[placement.page - 1]
      if (!page) continue
      const source = placement.image
      if (!embedded.has(source.blob)) {
        const bytes = await readFileAsArrayBuffer(source.blob)
        embedded.set(source.blob, source.type === 'jpg' ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes))
      }
      const image = embedded.get(source.blob)
      const view = getPageView(page)
      const width = placement.width * view.width
      const height = (width * image.height) / image.width
      const vx = placement.x * view.width
      const vy = view.height - placement.y * view.height - height
      const { x, y } = toUserSpace(view, vx, vy)
      page.drawImage(image, { x, y, width, height, rotate: degrees(view.rotation) })
    }

    return new Blob([await pdf.save()], { type: 'application/pdf' })
  }

  return { signPdf }
}
