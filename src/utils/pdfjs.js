import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { readFileAsArrayBuffer } from '@/utils/file'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export async function loadPdfDocument(file) {
  if (!file || file.size === 0) throw new Error('File PDF kosong atau tidak dapat dibaca.')
  const data = new Uint8Array(await readFileAsArrayBuffer(file))
  return pdfjsLib.getDocument({ data }).promise
}
