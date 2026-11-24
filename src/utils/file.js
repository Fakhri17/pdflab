const FILE_READ_TIMEOUT = 30_000
export const MAX_FILE_SIZE = 20 * 1024 * 1024
export const LARGE_FILE_SIZE = 10 * 1024 * 1024

export function readFileAsArrayBuffer(file) {
  if (!(file instanceof Blob)) return Promise.reject(new Error('File PDF tidak valid.'))

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    let timedOut = false

    const timeout = window.setTimeout(() => {
      timedOut = true
      reader.abort()
      reject(new Error('Waktu membaca file PDF habis. Silakan pilih ulang file.'))
    }, FILE_READ_TIMEOUT)

    reader.onload = () => {
      window.clearTimeout(timeout)
      if (reader.result instanceof ArrayBuffer) resolve(reader.result)
      else reject(new Error('File PDF gagal dibaca.'))
    }
    reader.onerror = () => {
      window.clearTimeout(timeout)
      reject(reader.error || new Error('File PDF gagal dibaca.'))
    }
    reader.onabort = () => {
      window.clearTimeout(timeout)
      if (!timedOut) reject(new Error('Pembacaan file PDF dibatalkan.'))
    }

    reader.readAsArrayBuffer(file)
  })
}

export function isPdfFile(file) {
  return file?.type === 'application/pdf' || /\.pdf$/i.test(file?.name || '')
}

export function validatePdfFile(file) {
  if (!isPdfFile(file)) return 'File yang dipilih bukan PDF.'
  if (file.size > MAX_FILE_SIZE) return `${file.name} melebihi batas ukuran maksimal 20 MB.`
  return ''
}

export function getPdfErrorMessage(caught) {
  const message = caught?.message || ''
  if (/password|encrypted/i.test(message)) return 'PDF ini diproteksi password dan tidak dapat diproses.'
  if (/invalid|corrupt|format|xref/i.test(message)) return 'File PDF corrupt atau formatnya tidak valid.'
  return message || 'File tidak dapat diproses. Pastikan format file benar.'
}

export function baseFileName(file) {
  return (file?.name || 'document').replace(/\.pdf$/i, '')
}
