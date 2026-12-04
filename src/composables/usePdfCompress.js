import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import {
  PDFArray,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFStream,
  decodePDFRawStream,
} from 'pdf-lib'
import { readFileAsArrayBuffer } from '@/utils/file'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

const MIN_IMAGE_BYTES = 10 * 1024
const MIN_DEFLATE_BYTES = 512
const SKIPPED_STREAM_TYPES = ['XRef', 'ObjStm', 'Metadata']

const name = (value) => PDFName.of(value)

function canvasToJpeg(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Failed to compress the image.'))),
      'image/jpeg',
      quality,
    )
  })
}

function getColorComponents(dict) {
  const colorSpace = dict.lookup(name('ColorSpace'))
  if (colorSpace === name('DeviceRGB')) return 3
  if (colorSpace === name('DeviceGray')) return 1
  if (colorSpace instanceof PDFArray && colorSpace.lookup(0) === name('ICCBased')) {
    const profile = colorSpace.lookup(1)
    const components = profile instanceof PDFStream ? profile.dict.lookup(name('N')) : null
    if (components instanceof PDFNumber && [1, 3].includes(components.asNumber())) return components.asNumber()
  }
  return 0
}

function getFilters(dict) {
  const filter = dict.lookup(name('Filter'))
  if (!filter) return []
  if (filter instanceof PDFName) return [filter]
  if (filter instanceof PDFArray) return filter.asArray().map((_, index) => filter.lookup(index))
  return null
}

function removePngPredictor(data, columns, colors) {
  const rowLength = columns * colors
  const rows = Math.floor(data.length / (rowLength + 1))
  const output = new Uint8Array(rows * rowLength)

  for (let row = 0; row < rows; row += 1) {
    const filterType = data[row * (rowLength + 1)]
    const input = row * (rowLength + 1) + 1
    const start = row * rowLength
    for (let i = 0; i < rowLength; i += 1) {
      const left = i >= colors ? output[start + i - colors] : 0
      const up = row > 0 ? output[start + i - rowLength] : 0
      const upLeft = row > 0 && i >= colors ? output[start + i - rowLength - colors] : 0
      let predicted = 0
      if (filterType === 1) predicted = left
      else if (filterType === 2) predicted = up
      else if (filterType === 3) predicted = (left + up) >> 1
      else if (filterType === 4) {
        const estimate = left + up - upLeft
        const distLeft = Math.abs(estimate - left)
        const distUp = Math.abs(estimate - up)
        const distUpLeft = Math.abs(estimate - upLeft)
        predicted = distLeft <= distUp && distLeft <= distUpLeft ? left : distUp <= distUpLeft ? up : upLeft
      }
      output[start + i] = (data[input + i] + predicted) & 0xff
    }
  }
  return output
}

function decodeRawPixels(stream, width, height, components) {
  let data = decodePDFRawStream(stream).decode()
  const params = stream.dict.lookup(name('DecodeParms'))
  if (params instanceof PDFArray) return null
  const predictor = params?.lookup(name('Predictor'))?.asNumber?.() ?? 1
  if (predictor >= 10) data = removePngPredictor(data, width, components)
  else if (predictor !== 1) return null

  const pixelCount = width * height
  if (data.length < pixelCount * components) return null

  const rgba = new Uint8ClampedArray(pixelCount * 4)
  for (let i = 0; i < pixelCount; i += 1) {
    const source = i * components
    rgba[i * 4] = data[source]
    rgba[i * 4 + 1] = data[source + (components === 3 ? 1 : 0)]
    rgba[i * 4 + 2] = data[source + (components === 3 ? 2 : 0)]
    rgba[i * 4 + 3] = 255
  }
  return new ImageData(rgba, width, height)
}

async function decodeImage(stream, width, height, components, target) {
  const filters = getFilters(stream.dict)
  if (!filters) return null
  const resize = { resizeWidth: target.width, resizeHeight: target.height, resizeQuality: 'high', colorSpaceConversion: 'none' }

  if (filters.length === 1 && filters[0] === name('DCTDecode')) {
    if (stream.dict.has(name('DecodeParms'))) return null
    return createImageBitmap(new Blob([stream.contents], { type: 'image/jpeg' }), resize)
  }
  if (filters.includes(name('DCTDecode')) || filters.includes(name('JPXDecode'))) return null

  const imageData = decodeRawPixels(stream, width, height, components)
  return imageData ? createImageBitmap(imageData, resize) : null
}

async function recompressImage(context, ref, stream, settings, canvas) {
  const { dict } = stream
  if (stream.contents.length < MIN_IMAGE_BYTES) return
  if (dict.lookup(name('ImageMask'))?.asBoolean?.()) return
  if (dict.has(name('Decode')) || dict.lookup(name('Mask')) instanceof PDFArray) return
  if (dict.lookup(name('BitsPerComponent'))?.asNumber?.() !== 8) return

  const components = getColorComponents(dict)
  if (!components) return

  const width = dict.lookup(name('Width'))?.asNumber?.()
  const height = dict.lookup(name('Height'))?.asNumber?.()
  if (!width || !height) return

  const scale = Math.min(1, settings.maxImageSize / Math.max(width, height))
  const target = { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }

  const bitmap = await decodeImage(stream, width, height, components, target)
  if (!bitmap) return

  canvas.width = target.width
  canvas.height = target.height
  const ctx = canvas.getContext('2d', { alpha: false })
  ctx.drawImage(bitmap, 0, 0, target.width, target.height)
  bitmap.close()

  const jpeg = new Uint8Array(await (await canvasToJpeg(canvas, settings.quality)).arrayBuffer())
  if (jpeg.length >= stream.contents.length * 0.95) return false

  const newDict = dict.clone(context)
  newDict.set(name('Filter'), name('DCTDecode'))
  newDict.set(name('Width'), PDFNumber.of(target.width))
  newDict.set(name('Height'), PDFNumber.of(target.height))
  newDict.set(name('BitsPerComponent'), PDFNumber.of(8))
  newDict.delete(name('DecodeParms'))
  if (components === 1) newDict.set(name('ColorSpace'), name('DeviceRGB'))
  context.assign(ref, PDFRawStream.of(newDict, jpeg))
  return true
}

function deflateUncompressedStreams(context) {
  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream) || object.dict.has(name('Filter'))) continue
    if (object.contents.length < MIN_DEFLATE_BYTES) continue
    const type = object.dict.lookup(name('Type'))
    if (type instanceof PDFName && SKIPPED_STREAM_TYPES.includes(type.decodeText())) continue

    const dict = object.dict.clone(context)
    const compressed = context.flateStream(object.contents, {})
    if (compressed.contents.length >= object.contents.length) continue
    dict.set(name('Filter'), name('FlateDecode'))
    context.assign(ref, PDFRawStream.of(dict, compressed.contents))
  }
}

function collectImages(context) {
  const masks = new Set()
  const images = []
  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream) || object.dict.lookup(name('Subtype')) !== name('Image')) continue
    images.push([ref, object])
    for (const key of ['SMask', 'Mask']) {
      const mask = object.dict.get(name(key))
      if (mask instanceof PDFRef) masks.add(mask.tag)
    }
  }
  return images.filter(([ref]) => !masks.has(ref.tag))
}

async function optimizePdf(data, settings, onStep) {
  const doc = await PDFDocument.load(data, { updateMetadata: false })
  const { context } = doc
  const images = collectImages(context)
  const canvas = document.createElement('canvas')
  let compressedImages = 0

  for (let index = 0; index < images.length; index += 1) {
    const [ref, stream] = images[index]
    try {
      if (await recompressImage(context, ref, stream, settings, canvas)) compressedImages += 1
    } catch {
      // Unsupported or malformed image streams are kept as-is.
    }
    onStep(index + 1, images.length)
  }
  canvas.width = 0
  canvas.height = 0

  deflateUncompressedStreams(context)
  return {
    bytes: await doc.save({ useObjectStreams: true }),
    pageCount: doc.getPageCount(),
    imagesTotal: images.length,
    imagesCompressed: compressedImages,
  }
}

async function rasterizePdf(data, settings, onStep) {
  const pdf = await pdfjsLib.getDocument({ data }).promise
  const output = await PDFDocument.create()
  const canvas = document.createElement('canvas')

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const baseViewport = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: settings.rasterScale })
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      const context = canvas.getContext('2d', { alpha: false })
      if (!context) throw new Error('Your browser does not support canvas rendering.')
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)

      await page.render({ canvasContext: context, viewport }).promise
      const jpeg = await canvasToJpeg(canvas, settings.quality)
      const image = await output.embedJpg(new Uint8Array(await jpeg.arrayBuffer()))
      output
        .addPage([baseViewport.width, baseViewport.height])
        .drawImage(image, { x: 0, y: 0, width: baseViewport.width, height: baseViewport.height })

      page.cleanup()
      onStep(pageNumber, pdf.numPages)
    }
  } finally {
    canvas.width = 0
    canvas.height = 0
    await pdf.destroy()
  }

  return { bytes: await output.save({ useObjectStreams: true }), pageCount: pdf.numPages }
}

export function usePdfCompress() {
  async function compressPdf(file, settings, onProgress) {
    if (!file || file.size === 0) throw new Error('The PDF file is empty or cannot be read.')

    const original = new Uint8Array(await readFileAsArrayBuffer(file))
    const phases = settings.rasterize ? 2 : 1
    const report = (phase, stage) => (done, total) =>
      onProgress?.(phase + (total ? done / total : 1), phases, { stage, done, total })

    const optimized = await optimizePdf(original, settings, report(0, 'images')).catch(() => null)
    let rasterized = null
    if (settings.rasterize || !optimized) {
      rasterized = await rasterizePdf(original.slice(), settings, report(phases - 1, 'render')).catch(
        (caught) => {
          if (!optimized) throw caught
          return null
        },
      )
    }

    const candidates = [
      optimized && { ...optimized, method: 'optimized' },
      rasterized && { ...rasterized, method: 'rasterized' },
    ].filter(Boolean)
    const best = candidates.reduce((winner, candidate) =>
      candidate.bytes.length < winner.bytes.length ? candidate : winner,
    )
    const keepOriginal = best.bytes.length >= original.length

    return {
      blob: new Blob([keepOriginal ? original : best.bytes], { type: 'application/pdf' }),
      method: keepOriginal ? 'original' : best.method,
      pageCount: best.pageCount,
      imagesTotal: optimized?.imagesTotal ?? 0,
      imagesCompressed: best.method === 'optimized' && !keepOriginal ? optimized.imagesCompressed : 0,
    }
  }

  return { compressPdf }
}
