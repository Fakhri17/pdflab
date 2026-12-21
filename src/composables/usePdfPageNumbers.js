import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'
import { getPageView, toUserSpace } from '@/utils/pageGeometry'
import { selectedPageList } from '@/utils/pageRange'

export const NUMBER_FORMATS = {
  plain: { label: '1', template: '{n}' },
  page: { label: 'Page 1', template: 'Page {n}' },
  ofTotal: { label: '1 / 10', template: '{n} / {total}' },
  pageOfTotal: { label: 'Page 1 of 10', template: 'Page {n} of {total}' },
  romanLower: { label: 'i, ii, iii', roman: 'lower' },
  romanUpper: { label: 'I, II, III', roman: 'upper' },
  custom: { label: 'Custom template', custom: true },
}

export const NUMBER_FONTS = {
  Helvetica: StandardFonts.Helvetica,
  'Times Roman': StandardFonts.TimesRoman,
  Courier: StandardFonts.Courier,
}

function toRoman(num) {
  const n = Math.max(1, Math.min(3999, Math.floor(num)))
  const pairs = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ]
  let remaining = n
  let out = ''
  for (const [value, numeral] of pairs) {
    while (remaining >= value) {
      out += numeral
      remaining -= value
    }
  }
  return out
}

function parseColor(hex) {
  const normalized = String(hex || '#1a1a1a').replace('#', '')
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

function formatLabel(options, number, total) {
  const preset = NUMBER_FORMATS[options.format] || NUMBER_FORMATS.plain
  if (preset.roman === 'lower') return toRoman(number).toLowerCase()
  if (preset.roman === 'upper') return toRoman(number)
  const template = preset.custom ? options.customTemplate || '{n}' : preset.template
  return template.replace(/\{n\}/g, String(number)).replace(/\{total\}/g, String(total))
}

function drawLabel(page, text, font, { size, position, margin, color }) {
  const view = getPageView(page)
  const textWidth = font.widthOfTextAtSize(text, size)
  const vx = position.endsWith('left')
    ? margin
    : position.endsWith('right')
      ? view.width - margin - textWidth
      : (view.width - textWidth) / 2
  const vy = position.startsWith('top') ? view.height - margin - size : margin
  const { x, y } = toUserSpace(view, vx, vy)

  page.drawText(text, {
    x,
    y,
    size,
    font,
    color: parseColor(color),
    rotate: degrees(view.rotation),
  })
}

export function usePdfPageNumbers() {
  async function addPageNumbers(file, options, onProgress) {
    if (!file) throw new Error('No PDF file selected.')
    const pdf = await PDFDocument.load(await readFileAsArrayBuffer(file))
    const pages = pdf.getPages()
    const selected = selectedPageList(options.pages, pages.length)
    if (!selected.length) throw new Error('Page range is not valid.')

    const fontName = NUMBER_FONTS[options.fontFamily] || StandardFonts.Helvetica
    const font = await pdf.embedFont(fontName)
    const start = Math.max(1, Math.floor(Number(options.start) || 1))
    const size = Math.max(6, Math.min(48, Number(options.fontSize) || 11))
    const margin = Math.max(8, Math.min(96, Number(options.margin) || 28))
    const total = start + selected.length - 1

    selected.forEach((pageNumber, index) => {
      const label = formatLabel(options, start + index, total)
      drawLabel(pages[pageNumber - 1], label, font, {
        size,
        position: options.position,
        margin,
        color: options.color,
      })
      onProgress?.(((index + 1) / selected.length) * 100)
    })

    return {
      blob: new Blob([await pdf.save()], { type: 'application/pdf' }),
      firstPage: selected[0],
    }
  }

  async function previewPageNumber(sourceBytes, targetPage, totalPages, options) {
    const source = await PDFDocument.load(sourceBytes)
    const count = totalPages || source.getPageCount()
    const safePage = Math.min(count, Math.max(1, targetPage))
    const selected = selectedPageList(options.pages, count)
    const output = await PDFDocument.create()
    const [page] = await output.copyPages(source, [safePage - 1])

    const selectedIndex = selected.indexOf(safePage)
    if (selectedIndex !== -1) {
      const fontName = NUMBER_FONTS[options.fontFamily] || StandardFonts.Helvetica
      const font = await output.embedFont(fontName)
      const start = Math.max(1, Math.floor(Number(options.start) || 1))
      const size = Math.max(6, Math.min(48, Number(options.fontSize) || 11))
      const margin = Math.max(8, Math.min(96, Number(options.margin) || 28))
      const total = start + selected.length - 1
      const label = formatLabel(options, start + selectedIndex, total)
      drawLabel(page, label, font, {
        size,
        position: options.position,
        margin,
        color: options.color,
      })
    }

    output.addPage(page)
    return new Blob([await output.save()], { type: 'application/pdf' })
  }

  return { addPageNumbers, previewPageNumber }
}
