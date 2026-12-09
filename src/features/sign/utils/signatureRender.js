export const SIGNATURE_FONTS = [
  { key: 'script', label: 'Script', css: 'italic 64px "Brush Script MT", "Segoe Script", "Apple Chancery", Georgia, cursive' },
  { key: 'serif', label: 'Serif', css: 'italic 60px "Instrument Serif", Georgia, serif' },
  { key: 'sans', label: 'Sans', css: '500 52px "IBM Plex Sans", system-ui, sans-serif' },
  { key: 'mono', label: 'Mono', css: '500 46px "IBM Plex Mono", monospace' },
]

export async function renderTextSignature(text, { fontKey = 'script', color = '#161513' } = {}) {
  const value = String(text || '').trim()
  if (!value) return null

  const fontSpec = SIGNATURE_FONTS.find((item) => item.key === fontKey)?.css || SIGNATURE_FONTS[0].css
  const measureCanvas = document.createElement('canvas')
  const measureCtx = measureCanvas.getContext('2d')
  if (!measureCtx) return null
  measureCtx.font = fontSpec
  const metrics = measureCtx.measureText(value)

  const padX = 24
  const padY = 20
  const ascent = Math.ceil(metrics.actualBoundingBoxAscent || 52)
  const descent = Math.ceil(metrics.actualBoundingBoxDescent || 18)
  const width = Math.max(80, Math.ceil(metrics.width) + padX * 2)
  const height = Math.max(48, ascent + descent + padY * 2)

  const scale = 2
  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.scale(scale, scale)
  ctx.font = fontSpec
  ctx.fillStyle = color
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(value, padX, padY + ascent)

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  canvas.width = 0
  canvas.height = 0
  if (!blob) return null

  return { blob, type: 'png', width, height }
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error || new Error('Failed to save signature.'))
    reader.readAsDataURL(blob)
  })
}

export async function dataUrlToBlob(dataUrl) {
  const response = await fetch(dataUrl)
  return response.blob()
}
