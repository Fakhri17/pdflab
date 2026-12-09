import { loadPdfDocument } from '@/utils/pdfjs'

const DIFF_THRESHOLD = 28
const MAX_LCS_LINES = 500
const GRID_CELL = 14

function canvasToBlobUrl(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('Failed to render diff.'))),
      'image/png',
    )
  })
}

async function renderPageToCanvas(pdfDoc, pageNumber, targetWidth = 920) {
  if (!pdfDoc || pageNumber < 1 || pageNumber > pdfDoc.numPages) return null
  const page = await pdfDoc.getPage(pageNumber)
  const base = page.getViewport({ scale: 1 })
  const scale = Math.min(2, targetWidth / base.width)
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  if (!ctx) throw new Error('Your browser does not support canvas rendering.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvasContext: ctx, viewport }).promise
  page.cleanup()
  return canvas
}

async function extractPageLines(pdfDoc, pageNumber) {
  if (!pdfDoc || pageNumber < 1 || pageNumber > pdfDoc.numPages) return []
  const page = await pdfDoc.getPage(pageNumber)
  const content = await page.getTextContent()
  const raw = content.items
    .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : ''))
    .join('')
  page.cleanup()
  return raw
    .replace(/[ \t]+\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line, index, arr) => line !== '' || (index > 0 && arr[index - 1] !== ''))
}

function findDiffRegions(cellMask, cols, rows, width, height) {
  const visited = new Uint8Array(cols * rows)
  const regions = []

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const startIndex = row * cols + col
      if (!cellMask[startIndex] || visited[startIndex]) continue

      const queue = [startIndex]
      visited[startIndex] = 1
      let minCol = col
      let maxCol = col
      let minRow = row
      let maxRow = row
      let kindMask = 0

      while (queue.length) {
        const current = queue.pop()
        const r = Math.floor(current / cols)
        const c = current % cols
        kindMask |= cellMask[current]

        if (c < minCol) minCol = c
        if (c > maxCol) maxCol = c
        if (r < minRow) minRow = r
        if (r > maxRow) maxRow = r

        for (let dr = -1; dr <= 1; dr += 1) {
          for (let dc = -1; dc <= 1; dc += 1) {
            if (!dr && !dc) continue
            const nr = r + dr
            const nc = c + dc
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue
            const nIdx = nr * cols + nc
            if (cellMask[nIdx] && !visited[nIdx]) {
              visited[nIdx] = 1
              queue.push(nIdx)
            }
          }
        }
      }

      const pad = 4
      const x = Math.max(0, minCol * GRID_CELL - pad)
      const y = Math.max(0, minRow * GRID_CELL - pad)
      const x2 = Math.min(width, (maxCol + 1) * GRID_CELL + pad)
      const y2 = Math.min(height, (maxRow + 1) * GRID_CELL + pad)
      regions.push({
        x,
        y,
        width: x2 - x,
        height: y2 - y,
        kind: kindMask === 2 ? 'added' : kindMask === 1 ? 'removed' : 'changed',
      })
    }
  }

  return regions
}

async function buildVisualDiff(canvasA, canvasB) {
  const width = Math.max(canvasA?.width || 0, canvasB?.width || 0)
  const height = Math.max(canvasA?.height || 0, canvasB?.height || 0)
  if (!width || !height) return { diffUrl: '', diffPercent: 0, regionCount: 0 }

  const readPixels = (source) => {
    const buffer = document.createElement('canvas')
    buffer.width = width
    buffer.height = height
    const ctx = buffer.getContext('2d', { alpha: false, willReadFrequently: true })
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    if (source) ctx.drawImage(source, 0, 0)
    const pixels = ctx.getImageData(0, 0, width, height).data
    buffer.width = 0
    buffer.height = 0
    return pixels
  }

  const dataA = readPixels(canvasA)
  const dataB = readPixels(canvasB)
  const outCanvas = document.createElement('canvas')
  outCanvas.width = width
  outCanvas.height = height
  const outCtx = outCanvas.getContext('2d', { alpha: false })
  const outImage = outCtx.createImageData(width, height)
  const out = outImage.data

  const cols = Math.ceil(width / GRID_CELL)
  const rows = Math.ceil(height / GRID_CELL)
  const cellMask = new Uint8Array(cols * rows)

  const totalPixels = width * height
  let changedPixels = 0

  for (let y = 0; y < height; y += 1) {
    const gridRow = Math.floor(y / GRID_CELL) * cols
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4
      const dr = Math.abs(dataA[idx] - dataB[idx])
      const dg = Math.abs(dataA[idx + 1] - dataB[idx + 1])
      const db = Math.abs(dataA[idx + 2] - dataB[idx + 2])

      if (dr > DIFF_THRESHOLD || dg > DIFF_THRESHOLD || db > DIFF_THRESHOLD) {
        changedPixels += 1
        const lumA = dataA[idx] + dataA[idx + 1] + dataA[idx + 2]
        const lumB = dataB[idx] + dataB[idx + 1] + dataB[idx + 2]
        const cellIndex = gridRow + Math.floor(x / GRID_CELL)

        if (lumA < lumB) {
          cellMask[cellIndex] |= 1
          out[idx] = 210
          out[idx + 1] = 46
          out[idx + 2] = 24
        } else {
          cellMask[cellIndex] |= 2
          out[idx] = 16
          out[idx + 1] = 132
          out[idx + 2] = 74
        }
        out[idx + 3] = 255
      } else {
        const gray = Math.round(dataB[idx] * 0.3 + dataB[idx + 1] * 0.59 + dataB[idx + 2] * 0.11)
        const readable = Math.min(255, Math.round(255 - (255 - gray) * 0.72))
        out[idx] = readable
        out[idx + 1] = readable
        out[idx + 2] = readable
        out[idx + 3] = 255
      }
    }
  }

  outCtx.putImageData(outImage, 0, 0)

  const regions = findDiffRegions(cellMask, cols, rows, width, height)
  for (const region of regions) {
    const isAddedOnly = region.kind === 'added'
    const isRemovedOnly = region.kind === 'removed'
    outCtx.fillStyle = isAddedOnly
      ? 'rgba(16, 132, 74, 0.14)'
      : isRemovedOnly
        ? 'rgba(210, 46, 24, 0.14)'
        : 'rgba(234, 179, 8, 0.18)'
    outCtx.strokeStyle = isAddedOnly ? '#10844a' : isRemovedOnly ? '#d22e18' : '#d97706'
    outCtx.lineWidth = 2
    outCtx.fillRect(region.x, region.y, region.width, region.height)
    outCtx.strokeRect(region.x, region.y, region.width, region.height)
  }

  const diffUrl = await canvasToBlobUrl(outCanvas)
  outCanvas.width = 0
  outCanvas.height = 0

  return {
    diffUrl,
    diffPercent: Math.round((changedPixels / totalPixels) * 10000) / 100,
    regionCount: regions.length,
  }
}

export function diffLines(linesA, linesB) {
  if (linesA.length > MAX_LCS_LINES || linesB.length > MAX_LCS_LINES) {
    const result = []
    const maxLen = Math.max(linesA.length, linesB.length)
    for (let i = 0; i < maxLen; i += 1) {
      if (linesA[i] === linesB[i]) {
        result.push({ type: 'same', line: linesA[i] })
      } else {
        if (i < linesA.length) result.push({ type: 'removed', line: linesA[i] })
        if (i < linesB.length) result.push({ type: 'added', line: linesB[i] })
      }
    }
    return result
  }

  const m = linesA.length
  const n = linesB.length
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1))

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (linesA[i] === linesB[j]) dp[i][j] = dp[i + 1][j + 1] + 1
      else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1]
    }
  }

  const result = []
  let i = 0
  let j = 0
  while (i < m && j < n) {
    if (linesA[i] === linesB[j]) {
      result.push({ type: 'same', line: linesA[i] })
      i += 1
      j += 1
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'removed', line: linesA[i] })
      i += 1
    } else {
      result.push({ type: 'added', line: linesB[j] })
      j += 1
    }
  }
  while (i < m) {
    result.push({ type: 'removed', line: linesA[i] })
    i += 1
  }
  while (j < n) {
    result.push({ type: 'added', line: linesB[j] })
    j += 1
  }
  return result
}

export function usePdfCompare() {
  async function openCompareDocument(file) {
    return loadPdfDocument(file)
  }

  async function comparePage(docA, docB, pageNumber) {
    const [canvasA, canvasB, linesA, linesB] = await Promise.all([
      renderPageToCanvas(docA, pageNumber),
      renderPageToCanvas(docB, pageNumber),
      extractPageLines(docA, pageNumber),
      extractPageLines(docB, pageNumber),
    ])

    const [imageA, imageB, visual] = await Promise.all([
      canvasA ? canvasToBlobUrl(canvasA) : '',
      canvasB ? canvasToBlobUrl(canvasB) : '',
      buildVisualDiff(canvasA, canvasB),
    ])

    if (canvasA) {
      canvasA.width = 0
      canvasA.height = 0
    }
    if (canvasB) {
      canvasB.width = 0
      canvasB.height = 0
    }

    const textDiff = diffLines(linesA, linesB)
    const addedCount = textDiff.filter((item) => item.type === 'added').length
    const removedCount = textDiff.filter((item) => item.type === 'removed').length

    return {
      imageA,
      imageB,
      diffUrl: visual.diffUrl,
      diffPercent: visual.diffPercent,
      regionCount: visual.regionCount,
      textDiff,
      addedCount,
      removedCount,
    }
  }

  return { openCompareDocument, comparePage }
}
