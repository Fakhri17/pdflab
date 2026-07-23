import { degrees, PDFDocument } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

export function usePdfMerge() {
  async function mergePdfs(files, onProgress) {
    if (!files?.length) throw new Error('Belum ada file PDF untuk digabungkan.')

    const output = await PDFDocument.create()
    for (const [index, file] of files.entries()) {
      const sourceFile = file.file || file
      const rotation = file.rotation || 0
      const source = await PDFDocument.load(await readFileAsArrayBuffer(sourceFile))
      const pages = await output.copyPages(source, source.getPageIndices())
      pages.forEach((page) => {
        if (rotation) page.setRotation(degrees((page.getRotation().angle + rotation) % 360))
        output.addPage(page)
      })
      onProgress?.(((index + 1) / files.length) * 100)
    }

    return new Blob([await output.save({ useObjectStreams: false })], { type: 'application/pdf' })
  }

  return { mergePdfs }
}
