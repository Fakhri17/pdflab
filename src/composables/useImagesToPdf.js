import { degrees, PDFDocument, PageSizes } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'
import { MM_TO_PT } from '@/utils/pageGeometry'

export const IMAGE_PAGE_SIZES = {
  fit: { label: 'Fit to image' },
  a4: { label: 'A4', size: PageSizes.A4 },
  a5: { label: 'A5', size: PageSizes.A5 },
  letter: { label: 'Letter', size: PageSizes.Letter },
  legal: { label: 'Legal', size: PageSizes.Legal },
}

function getPageSize(sizeKey, width, height, orientation) {
  const [paperWidth, paperHeight] = IMAGE_PAGE_SIZES[sizeKey]?.size || PageSizes.A4
  if (orientation === 'landscape') return [paperHeight, paperWidth]
  if (orientation === 'portrait') return [paperWidth, paperHeight]
  return width > height ? [paperHeight, paperWidth] : [paperWidth, paperHeight]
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

async function convertImageToPngBytes(file) {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    throw new Error('Your browser does not support canvas conversion.')
  }
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Could not convert image.'))),
      'image/png',
    )
  })
  canvas.width = 0
  canvas.height = 0
  return blob.arrayBuffer()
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
    if (!images?.length) throw new Error('No images to convert yet.')

    const output = await PDFDocument.create()
    const margin = Math.max(0, Number(options.marginMm ?? 12) || 0) * MM_TO_PT

    for (const [index, image] of images.entries()) {
      let embedded
      if (image.mime === 'image/png') {
        embedded = await output.embedPng(await readFileAsArrayBuffer(image.file))
      } else if (image.mime === 'image/jpeg') {
        embedded = await output.embedJpg(await readFileAsArrayBuffer(image.file))
      } else {
        embedded = await output.embedPng(await convertImageToPngBytes(image.file))
      }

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
          rotate: degrees(rotation),
        })
      } else {
        const [pageWidth, pageHeight] = getPageSize(
          options.pageSize,
          rotated.width,
          rotated.height,
          options.orientation,
        )
        const availableWidth = Math.max(10, pageWidth - margin * 2)
        const availableHeight = Math.max(10, pageHeight - margin * 2)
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
