import { PDFDocument } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

export function usePdfMerge() {
  async function mergePdfs(files, onProgress) {
    if (!files?.length) throw new Error('Belum ada file PDF untuk digabungkan.')

    const output = await PDFDocument.create()
    for (const [index, file] of files.entries()) {
      const source = await PDFDocument.load(await readFileAsArrayBuffer(file))
      const pages = await output.copyPages(source, source.getPageIndices())
      pages.forEach((page) => output.addPage(page))
      onProgress?.(((index + 1) / files.length) * 100)
    }

    return new Blob([await output.save({ useObjectStreams: false })], { type: 'application/pdf' })
  }

  return { mergePdfs }
}
