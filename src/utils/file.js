const FILE_READ_TIMEOUT = 30_000
export const MAX_FILE_SIZE = 20 * 1024 * 1024
export const LARGE_FILE_SIZE = 10 * 1024 * 1024

export function readFileAsArrayBuffer(file) {
  if (!(file instanceof Blob)) return Promise.reject(new Error('Not a valid PDF file.'))

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    let timedOut = false

    const timeout = window.setTimeout(() => {
      timedOut = true
      reader.abort()
      reject(new Error('Reading the PDF file timed out. Please choose the file again.'))
    }, FILE_READ_TIMEOUT)

    reader.onload = () => {
      window.clearTimeout(timeout)
      if (reader.result instanceof ArrayBuffer) resolve(reader.result)
      else reject(new Error('Failed to read the PDF file.'))
    }
    reader.onerror = () => {
      window.clearTimeout(timeout)
      reject(reader.error || new Error('Failed to read the PDF file.'))
    }
    reader.onabort = () => {
      window.clearTimeout(timeout)
      if (!timedOut) reject(new Error('Reading the PDF file was cancelled.'))
    }

    reader.readAsArrayBuffer(file)
  })
}

export function isPdfFile(file) {
  return file?.type === 'application/pdf' || /\.pdf$/i.test(file?.name || '')
}

export function validatePdfFile(file) {
  if (!isPdfFile(file)) return 'The selected file is not a PDF.'
  if (file.size > MAX_FILE_SIZE) return `${file.name} exceeds the 20 MB size limit.`
  return ''
}

export function isPasswordError(message) {
  return /password-protected|password required|encrypted/i.test(String(message || ''))
}

export function getPdfErrorMessage(caught) {
  const message = caught?.message || ''
  if (/password|encrypted/i.test(message)) return 'This PDF is password-protected and cannot be processed.'
  if (/invalid|corrupt|format|xref/i.test(message)) return 'The PDF file is corrupt or its format is not valid.'
  return message || 'Could not process the file. Make sure the file format is correct.'
}

export function baseFileName(file) {
  return (file?.name || 'document').replace(/\.pdf$/i, '')
}
