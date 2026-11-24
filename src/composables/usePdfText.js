import { loadPdfDocument } from '@/utils/pdfjs'

export function usePdfText() {
  async function extractText(file, onProgress) {
    const pdf = await loadPdfDocument(file)
    const pages = []
    try {
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber)
        const content = await page.getTextContent()
        const text = content.items
          .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : ''))
          .join('')
        pages.push(text.replace(/[ \t]+\n/g, '\n').trim())
        page.cleanup()
        onProgress?.((pageNumber / pdf.numPages) * 100)
      }
    } finally {
      await pdf.loadingTask.destroy()
    }
    return pages
  }

  return { extractText }
}
