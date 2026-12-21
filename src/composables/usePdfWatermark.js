import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'
import { getPageView, toUserSpace } from '@/utils/pageGeometry'
import { parsePageRange } from '@/utils/pageRange'

const FONT_NAMES = {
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

async function prepareWatermarkAssets(output, options) {
  if (options.type === 'text') {
    const fontName = FONT_NAMES[options.fontFamily]?.[options.fontStyle] || StandardFonts.Helvetica
    return { font: await output.embedFont(fontName), image: null }
  }
  if (!options.imageFile) throw new Error('Choose a watermark image first.')
  const imageBytes = await readFileAsArrayBuffer(options.imageFile)
  const image =
    options.imageFile.type === 'image/png' || /\.png$/i.test(options.imageFile.name)
      ? await output.embedPng(imageBytes)
      : await output.embedJpg(imageBytes)
  return { font: null, image }
}

function drawWatermarkOnPage(page, options, { font, image }) {
  const view = getPageView(page)
  const opacity = Math.max(0, Math.min(1, Number(options.opacity) / 100))

  if (options.type === 'text') {
    const size = Math.max(6, Number(options.fontSize) || 48)
    const textWidth = font.widthOfTextAtSize(options.text, size)
    const textHeight = size
    const userRotation = Number(options.rotation) || 0
    const draw = (vx, vy) => {
      const { x, y } = toUserSpace(view, vx, vy)
      page.drawText(options.text, {
        x,
        y,
        size,
        font,
        color: parseColor(options.color),
        opacity,
        characterSpacing: Number(options.characterSpacing) || 0,
        rotate: degrees(view.rotation + userRotation),
      })
    }

    if (options.tile) {
      const gap = Math.max(0, Number(options.tileSpacing) || 48)
      const stepX = Math.max(textWidth + gap, size * 2)
      const stepY = Math.max(size * 2 + gap, size * 2)
      for (let vy = -size; vy < view.height + size; vy += stepY) {
        for (let vx = -textWidth; vx < view.width + textWidth; vx += stepX) draw(vx, vy)
      }
    } else {
      const point = getAnchorPosition(options.position, view.width, view.height, textWidth, textHeight)
      draw(point.x, point.y)
    }
    return
  }

  const scale = Math.max(5, Math.min(100, Number(options.imageScale) || 35)) / 100
  const imageWidth = view.width * scale
  const imageHeight = (imageWidth * image.height) / image.width
  const point = getAnchorPosition(options.position, view.width, view.height, imageWidth, imageHeight)
  const { x, y } = toUserSpace(view, point.x, point.y)
  page.drawImage(image, {
    x,
    y,
    width: imageWidth,
    height: imageHeight,
    opacity,
    rotate: degrees(view.rotation + (Number(options.imageRotation) || 0)),
  })
}

export function usePdfWatermark() {
  async function watermarkPdf(file, options, onProgress) {
    if (!file) throw new Error('No PDF file selected.')
    const source = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const output = await PDFDocument.create()
    const pages = await output.copyPages(source, source.getPageIndices())
    const selectedPages = parsePageRange(options.pages, pages.length)
    const assets = await prepareWatermarkAssets(output, options)

    pages.forEach((page, index) => {
      if (selectedPages.has(index + 1)) drawWatermarkOnPage(page, options, assets)
      onProgress?.(((index + 1) / pages.length) * 100)
    })

    pages.forEach((page) => output.addPage(page))
    return new Blob([await output.save()], { type: 'application/pdf' })
  }

  async function watermarkPreviewPage(sourceBytes, pageNumber, totalPages, options) {
    const source = await PDFDocument.load(sourceBytes)
    const count = totalPages || source.getPageCount()
    const safePage = Math.min(count, Math.max(1, pageNumber))
    const output = await PDFDocument.create()
    const [page] = await output.copyPages(source, [safePage - 1])
    const selectedPages = parsePageRange(options.pages, count)

    if (selectedPages.has(safePage)) {
      const assets = await prepareWatermarkAssets(output, options)
      drawWatermarkOnPage(page, options, assets)
    }
    output.addPage(page)
    return new Blob([await output.save()], { type: 'application/pdf' })
  }

  return { watermarkPdf, watermarkPreviewPage }
}
