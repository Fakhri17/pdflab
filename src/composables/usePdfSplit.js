import { degrees, PDFDocument } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

export function parsePageRanges(input, pageCount) {
  const value = input.trim()
  if (!value) throw new Error('Masukkan range halaman terlebih dahulu.')

  const pages = new Set()
  for (const rawPart of value.split(',')) {
    const part = rawPart.trim()
    if (!part) continue
    const match = part.match(/^(\d+)\s*(?:-\s*(\d+))?$/)
    if (!match) throw new Error(`Format range “${part}” tidak valid.`)

    const start = Number(match[1])
    const end = Number(match[2] || match[1])
    if (start < 1 || end < start || end > pageCount) {
      throw new Error(`Range harus berada di antara 1 dan ${pageCount}.`)
    }
    for (let page = start; page <= end; page += 1) pages.add(page)
  }

  if (!pages.size) throw new Error('Masukkan setidaknya satu halaman.')
  return [...pages].sort((a, b) => a - b)
}

export function usePdfSplit() {
  async function createPdfPart(source, pageEntries) {
    const output = await PDFDocument.create()
    const entries = pageEntries.map((entry) =>
      typeof entry === 'number' ? { number: entry, rotation: 0 } : entry,
    )
    const copiedPages = await output.copyPages(
      source,
      entries.map((entry) => entry.number - 1),
    )
    copiedPages.forEach((page, index) => {
      if (entries[index].rotation) page.setRotation(degrees(entries[index].rotation))
      output.addPage(page)
    })
    const bytes = await output.save({ useObjectStreams: false })
    return new Blob([bytes], { type: 'application/pdf' })
  }

  async function splitPdf(file, rangeText) {
    const source = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const pageNumbers = parsePageRanges(rangeText, source.getPageCount())
    const blob = await createPdfPart(source, pageNumbers)
    return { blob, pageNumbers }
  }

  async function mergePdfs(orderedPages) {
    const output = await PDFDocument.create()
    const sources = new Map()

    for (const page of orderedPages) {
      let source = sources.get(page.fileId)
      if (!source) {
        source = await PDFDocument.load(await readFileAsArrayBuffer(page.file))
        sources.set(page.fileId, source)
      }
      const [copiedPage] = await output.copyPages(source, [page.number - 1])
      if (page.rotation) copiedPage.setRotation(degrees(page.rotation))
      output.addPage(copiedPage)
    }

    return new Blob([await output.save({ useObjectStreams: false })], { type: 'application/pdf' })
  }

  async function splitPdfAt(file, splitPoints = [], pageOrder = []) {
    const source = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const sourcePageCount = source.getPageCount()
    const hasValidPageOrder =
      pageOrder.length > 0 &&
      pageOrder.every(
        (page) =>
          page &&
          Number.isInteger(page.number) &&
          page.number > 0 &&
          page.number <= sourcePageCount,
      )
    const orderedPages = hasValidPageOrder
      ? pageOrder
      : Array.from({ length: sourcePageCount }, (_, index) => ({
          number: index + 1,
          rotation: 0,
        }))
    const pageCount = orderedPages.length
    const points = [...new Set(splitPoints)]
      .filter((point) => Number.isInteger(point) && point > 0 && point < pageCount)
      .sort((first, second) => first - second)
    const boundaries = [...points, pageCount]
    const parts = []
    let start = 1

    for (const end of boundaries) {
      const pageNumbers = orderedPages.slice(start - 1, end)
      parts.push({ blob: await createPdfPart(source, pageNumbers), start, end })
      start = end + 1
    }

    return parts
  }

  return { splitPdf, splitPdfAt, mergePdfs }
}
