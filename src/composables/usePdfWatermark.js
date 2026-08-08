import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

function parseColor(hex) {
  const normalized = String(hex || '#334155').replace('#', '')
  const value =
    normalized.length === 3
      ? normalized
          .split('')
          .map((part) => part + part)
          .join('')
      : normalized.padEnd(6, '0').slice(0, 6)
  return rgb(
    Number.parseInt(value.slice(0, 2), 16) / 255,
    Number.parseInt(value.slice(2, 4), 16) / 255,
    Number.parseInt(value.slice(4, 6), 16) / 255,
  )
}

function parsePageRange(value, pageCount) {
  if (!value?.trim()) return new Set(Array.from({ length: pageCount }, (_, index) => index + 1))
  const selected = new Set()
  for (const part of value.split(',')) {
    const [startText, endText] = part.trim().split('-').map(Number)
    if (!Number.isFinite(startText)) continue
    const start = Math.max(1, Math.min(pageCount, startText))
    const end = Number.isFinite(endText) ? Math.max(start, Math.min(pageCount, endText)) : start
    for (let page = start; page <= end; page += 1) selected.add(page)
  }
  return selected
}

function getAnchorPosition(position, pageWidth, pageHeight, itemWidth, itemHeight) {
  const margin = Math.min(pageWidth, pageHeight) * 0.08
  const horizontal = position.includes('left')
    ? margin
    : position.includes('right')
      ? pageWidth - itemWidth - margin
      : (pageWidth - itemWidth) / 2
  const vertical = position.includes('top')
    ? pageHeight - itemHeight - margin
    : position.includes('bottom')
      ? margin
      : (pageHeight - itemHeight) / 2
  return { x: horizontal, y: vertical }
}

export function usePdfWatermark() {
  async function watermarkPdf(file, options, onProgress) {
    if (!file) throw new Error('Belum ada file PDF.')
    const source = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const output = await PDFDocument.create()
    const pages = await output.copyPages(source, source.getPageIndices())
    const selectedPages = parsePageRange(options.pages, pages.length)
    const fontNames = {
      Helvetica: {
        normal: StandardFonts.Helvetica,
        bold: StandardFonts.HelveticaBold,
        italic: StandardFonts.HelveticaOblique,
      },
      'Times Roman': {
        normal: StandardFonts.TimesRoman,
        bold: StandardFonts.TimesRomanBold,
        italic: StandardFonts.TimesRomanItalic,
      },
      Courier: {
        normal: StandardFonts.Courier,
        bold: StandardFonts.CourierBold,
        italic: StandardFonts.CourierOblique,
      },
    }
    const fontName = fontNames[options.fontFamily]?.[options.fontStyle] || StandardFonts.Helvetica
    const font = options.type === 'text' ? await output.embedFont(fontName) : null
    let image = null

    if (options.type === 'image') {
      if (!options.imageFile) throw new Error('Pilih gambar watermark terlebih dahulu.')
      const imageBytes = await readFileAsArrayBuffer(options.imageFile)
      image =
        options.imageFile.type === 'image/png' || /\.png$/i.test(options.imageFile.name)
          ? await output.embedPng(imageBytes)
          : await output.embedJpg(imageBytes)
    }

    pages.forEach((page, index) => {
      const pageNumber = index + 1
      if (selectedPages.has(pageNumber)) {
        const width = page.getWidth()
        const height = page.getHeight()
        const opacity = Math.max(0, Math.min(1, Number(options.opacity) / 100))

        if (options.type === 'text') {
          const size = Math.max(6, Number(options.fontSize) || 48)
          const textWidth = font.widthOfTextAtSize(options.text, size)
          const textHeight = size
          const draw = (x, y) =>
            page.drawText(options.text, {
              x,
              y,
              size,
              font,
              color: parseColor(options.color),
              opacity,
              characterSpacing: Number(options.characterSpacing) || 0,
              rotate: degrees(Number(options.rotation) || 0),
            })
          if (options.tile) {
            const gap = Math.max(0, Number(options.tileSpacing) || 48)
            const stepX = Math.max(textWidth + gap, size * 2)
            const stepY = Math.max(size * 2 + gap, size * 2)
            for (let y = -size; y < height + size; y += stepY) {
              for (let x = -textWidth; x < width + textWidth; x += stepX) draw(x, y)
            }
          } else {
            const point = getAnchorPosition(options.position, width, height, textWidth, textHeight)
            draw(point.x, point.y)
          }
        } else {
          const scale = Math.max(5, Math.min(100, Number(options.imageScale) || 35)) / 100
          const imageWidth = width * scale
          const imageHeight = (imageWidth * image.height) / image.width
          const point = getAnchorPosition(options.position, width, height, imageWidth, imageHeight)
          page.drawImage(image, {
            x: point.x,
            y: point.y,
            width: imageWidth,
            height: imageHeight,
            opacity,
            rotate: degrees(Number(options.imageRotation) || 0),
          })
        }
      }
      onProgress?.(((index + 1) / pages.length) * 100)
    })

    pages.forEach((page) => output.addPage(page))
    return new Blob([await output.save()], { type: 'application/pdf' })
  }

  return { watermarkPdf }
}
