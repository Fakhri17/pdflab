import { degrees, PDFDocument } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

/**
 * PDF transformation logic for the Organize tool. Page entries are kept
 * independent from the UI and only contain the source page number, order,
 * deletion state, and an additional clockwise rotation.
 */
export function usePdfOrganize() {
  async function organizePdf(file, pageEntries, onProgress) {
    if (!file) throw new Error('Belum ada file PDF untuk diatur.')

    const source = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const activeEntries = pageEntries.filter((entry) => !entry.deleted)
    if (!activeEntries.length)
      throw new Error('Pertahankan setidaknya satu halaman untuk disimpan.')

    const output = await PDFDocument.create()
    const copiedPages = await output.copyPages(
      source,
      activeEntries.map((entry) => entry.number - 1),
    )

    copiedPages.forEach((page, index) => {
      const entry = activeEntries[index]
      const originalRotation = source.getPage(entry.number - 1).getRotation().angle || 0
      const rotation = (originalRotation + entry.rotation) % 360
      page.setRotation(degrees(rotation))
      output.addPage(page)
      onProgress?.(((index + 1) / activeEntries.length) * 100)
    })

    const bytes = await output.save({ useObjectStreams: false })
    return new Blob([bytes], { type: 'application/pdf' })
  }

  return { organizePdf }
}
