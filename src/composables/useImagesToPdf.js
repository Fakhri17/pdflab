import { degrees, PDFDocument, PageSizes } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

const A4_WIDTH = PageSizes.A4[0]
const A4_HEIGHT = PageSizes.A4[1]

function getPageSize(width, height, orientation) {
  if (orientation === 'landscape') return [A4_HEIGHT, A4_WIDTH]
  if (orientation === 'portrait') return [A4_WIDTH, A4_HEIGHT]
  return width > height ? [A4_HEIGHT, A4_WIDTH] : [A4_WIDTH, A4_HEIGHT]
}

function getRotatedDimensions(width, height, rotation) {
  return rotation % 180 === 0 ? { width, height } : { width: height, height: width }
}

function getDrawPosition(pageWidth, pageHeight, width, height, rotation) {
  const centerX = pageWidth / 2
  const centerY = pageHeight / 2
  if (rotation === 90) return { x: centerX + height / 2, y: centerY - width / 2 }
  if (rotation === 180) return { x: centerX + width / 2, y: centerY + height / 2 }
  if (rotation === 270) return { x: centerX - height / 2, y: centerY + width / 2 }
  return { x: centerX - width / 2, y: centerY - height / 2 }
}

export function useImagesToPdf() {
  async function getImageDimensions(file) {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file)
      const dimensions = { width: bitmap.width, height: bitmap.height }
      bitmap.close()
      return dimensions
    }

    const source = URL.createObjectURL(file)
    try {
      const image = new Image()
      image.src = source
      await image.decode()
      return { width: image.naturalWidth, height: image.naturalHeight }
    } finally {
      URL.revokeObjectURL(source)
    }
  }

  async function createPdf(images, options, onProgress) {
    if (!images?.length) throw new Error('Belum ada gambar untuk dikonversi.')

    const output = await PDFDocument.create()
    const margin = 36

    for (const [index, image] of images.entries()) {
      const bytes = await readFileAsArrayBuffer(image.file)
      const embedded =
        image.mime === 'image/png' ? await output.embedPng(bytes) : await output.embedJpg(bytes)
      const width = image.width || embedded.width
      const height = image.height || embedded.height
      const rotation = image.rotation || 0
      const rotated = getRotatedDimensions(width, height, rotation)

      if (options.pageSize === 'fit') {
        const page = output.addPage([rotated.width, rotated.height])
        const position = getDrawPosition(rotated.width, rotated.height, width, height, rotation)
        page.drawImage(embedded, {
          ...position,
          width,
          height,
          rotate: { angle: rotation, type: 'degrees' },
        })
      } else {
        const [pageWidth, pageHeight] = getPageSize(
          rotated.width,
          rotated.height,
          options.orientation,
        )
        const availableWidth = pageWidth - margin * 2
        const availableHeight = pageHeight - margin * 2
        const scale = Math.min(availableWidth / rotated.width, availableHeight / rotated.height)
        const drawnWidth = width * scale
        const drawnHeight = height * scale
        const page = output.addPage([pageWidth, pageHeight])
        const position = getDrawPosition(pageWidth, pageHeight, drawnWidth, drawnHeight, rotation)
        page.drawImage(embedded, {
          ...position,
          width: drawnWidth,
          height: drawnHeight,
          rotate: degrees(rotation),
        })
      }

      onProgress?.(((index + 1) / images.length) * 100)
    }

    return new Blob([await output.save({ useObjectStreams: false })], { type: 'application/pdf' })
  }

  return { getImageDimensions, createPdf }
}
