import { PDFDocument, PDFName } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

export const METADATA_FIELDS = {
  title: { label: 'Judul', key: 'Title' },
  author: { label: 'Penulis', key: 'Author' },
  subject: { label: 'Subjek', key: 'Subject' },
  keywords: { label: 'Kata kunci', key: 'Keywords' },
  creator: { label: 'Dibuat dengan', key: 'Creator' },
  producer: { label: 'Producer', key: 'Producer' },
}

async function loadPdf(file) {
  if (!file) throw new Error('Belum ada file PDF.')
  return PDFDocument.load(await readFileAsArrayBuffer(file), { updateMetadata: false })
}

export function usePdfMetadata() {
  async function readMetadata(file) {
    const pdf = await loadPdf(file)
    return {
      pageCount: pdf.getPageCount(),
      fields: {
        title: pdf.getTitle() || '',
        author: pdf.getAuthor() || '',
        subject: pdf.getSubject() || '',
        keywords: pdf.getKeywords() || '',
        creator: pdf.getCreator() || '',
        producer: pdf.getProducer() || '',
      },
      createdAt: pdf.getCreationDate() || null,
      modifiedAt: pdf.getModificationDate() || null,
    }
  }

  async function writeMetadata(file, fields, { removeDates = false } = {}) {
    const pdf = await loadPdf(file)
    const setters = {
      title: (value) => pdf.setTitle(value),
      author: (value) => pdf.setAuthor(value),
      subject: (value) => pdf.setSubject(value),
      keywords: (value) =>
        pdf.setKeywords(
          value
            .split(',')
            .map((word) => word.trim())
            .filter(Boolean),
        ),
      creator: (value) => pdf.setCreator(value),
      producer: (value) => pdf.setProducer(value),
    }
    // pdf-lib has no public API to delete Info entries; getInfoDict is internal but stable in 1.17.
    const info = pdf.getInfoDict()

    for (const [field, { key }] of Object.entries(METADATA_FIELDS)) {
      const value = String(fields[field] || '').trim()
      if (value) setters[field](value)
      else info.delete(PDFName.of(key))
    }
    if (removeDates) {
      info.delete(PDFName.of('CreationDate'))
      info.delete(PDFName.of('ModDate'))
    }
    // The XMP stream duplicates the Info values; drop it so viewers can't show stale data.
    pdf.catalog.delete(PDFName.of('Metadata'))

    return new Blob([await pdf.save()], { type: 'application/pdf' })
  }

  return { readMetadata, writeMetadata }
}
