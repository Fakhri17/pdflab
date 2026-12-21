import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfCrop } from '@/composables/usePdfCrop'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'
import { MM_TO_PT } from '@/utils/pageGeometry'
import { selectedPageList } from '@/utils/pageRange'

const WHITE_THRESHOLD = 246
const AUTO_CROP_PAD_MM = 2

async function detectContentBox(imageUrl) {
  const image = new Image()
  image.src = imageUrl
  await image.decode()

  const width = image.naturalWidth
  const height = image.naturalHeight
  if (!width || !height) return null

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(image, 0, 0)
  const { data } = ctx.getImageData(0, 0, width, height)
  canvas.width = 0
  canvas.height = 0

  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1

  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const idx = (y * width + x) * 4
      if (data[idx + 3] < 16) continue
      if (
        data[idx] < WHITE_THRESHOLD ||
        data[idx + 1] < WHITE_THRESHOLD ||
        data[idx + 2] < WHITE_THRESHOLD
      ) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }

  if (maxX < minX || maxY < minY) return null
  return {
    top: minY / height,
    bottom: (height - 1 - maxY) / height,
    left: minX / width,
    right: (width - 1 - maxX) / width,
  }
}

export const useCropStore = defineStore('crop', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const currentPage = ref(1)
  const preview = ref('')
  const pageSize = ref({ width: 0, height: 0 })
  const margins = reactive({ top: 10, right: 10, bottom: 10, left: 10 })
  const pages = ref('')
  const isLoading = ref(false)
  const isRendering = ref(false)
  const isAutoCropping = ref(false)
  const isProcessing = ref(false)
  const error = ref('')
  const { openPdf, renderLoadedPage } = usePdfRender()
  const { cropPdf } = usePdfCrop()
  let activePdf = null
  let fileLoadRequest = 0
  let renderRequest = 0

  const hasFile = computed(() => Boolean(file.value))
  const selectedPages = computed(() => selectedPageList(pages.value, pageCount.value))
  const marginPercent = computed(() => {
    const { width, height } = pageSize.value
    const percent = (mm, size) =>
      size ? Math.min(100, Math.max(0, ((Number(mm) || 0) * MM_TO_PT * 100) / size)) : 0
    return {
      top: percent(margins.top, height),
      bottom: percent(margins.bottom, height),
      left: percent(margins.left, width),
      right: percent(margins.right, width),
    }
  })
  const isTooLarge = computed(
    () =>
      marginPercent.value.top + marginPercent.value.bottom >= 95 ||
      marginPercent.value.left + marginPercent.value.right >= 95,
  )
  const canProcess = computed(
    () =>
      hasFile.value &&
      !isLoading.value &&
      !isProcessing.value &&
      selectedPages.value.length > 0 &&
      !isTooLarge.value,
  )

  function setPreview(url) {
    if (preview.value.startsWith('blob:')) URL.revokeObjectURL(preview.value)
    preview.value = url
  }

  async function destroyActivePdf() {
    const doc = activePdf
    activePdf = null
    if (doc) await doc.loadingTask.destroy().catch(() => undefined)
  }

  async function showPage(pageNumber) {
    if (!activePdf) return
    const request = ++renderRequest
    isRendering.value = true
    try {
      const result = await renderLoadedPage(activePdf, pageNumber, 720)
      if (request !== renderRequest) {
        URL.revokeObjectURL(result.image)
        return
      }
      setPreview(result.image)
      pageCount.value = result.pageCount
      pageSize.value = { width: result.baseWidth, height: result.baseHeight }
      currentPage.value = pageNumber
    } finally {
      if (request === renderRequest) isRendering.value = false
    }
  }

  async function addFile(fileList) {
    const candidate = [...(fileList || [])][0]
    if (!candidate) return
    const invalid = validatePdfFile(candidate)
    if (invalid) {
      error.value = invalid
      return
    }
    reset()
    file.value = candidate
    isLoading.value = true
    const loadId = ++fileLoadRequest
    try {
      const opened = await openPdf(candidate)
      if (loadId !== fileLoadRequest) {
        await opened.loadingTask.destroy()
        return
      }
      activePdf = opened
      await showPage(1)
    } catch (caught) {
      if (loadId === fileLoadRequest) {
        reset()
        error.value = getPdfErrorMessage(caught)
      }
    } finally {
      if (loadId === fileLoadRequest) isLoading.value = false
    }
  }

  async function goToPage(pageNumber) {
    if (!pageCount.value || isRendering.value) return
    const target = Math.min(pageCount.value, Math.max(1, pageNumber))
    if (target === currentPage.value) return
    try {
      await showPage(target)
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    }
  }

  function setAllMargins(mm) {
    Object.assign(margins, { top: mm, right: mm, bottom: mm, left: mm })
  }

  function setMarginFromFraction(side, fraction) {
    const sizePt = side === 'top' || side === 'bottom' ? pageSize.value.height : pageSize.value.width
    if (!sizePt) return
    const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[side]
    const oppositePt = (Number(margins[opposite]) || 0) * MM_TO_PT
    const maxPt = Math.max(0, sizePt - oppositePt - 36)
    const targetPt = Math.min(maxPt, Math.max(0, fraction * sizePt))
    margins[side] = Math.round((targetPt / MM_TO_PT) * 10) / 10
  }

  async function autoCropWhitespace() {
    if (!preview.value || isAutoCropping.value) return
    isAutoCropping.value = true
    error.value = ''
    try {
      const box = await detectContentBox(preview.value)
      if (!box) {
        error.value = 'This page appears blank — no content borders were found to auto-crop.'
        return
      }
      const { width, height } = pageSize.value
      const toMm = (fraction, sizePt) =>
        Math.max(0, Math.round((fraction * sizePt) / MM_TO_PT - AUTO_CROP_PAD_MM))
      margins.top = toMm(box.top, height)
      margins.bottom = toMm(box.bottom, height)
      margins.left = toMm(box.left, width)
      margins.right = toMm(box.right, width)
    } catch {
      error.value = 'Could not analyze page margins automatically.'
    } finally {
      isAutoCropping.value = false
    }
  }

  async function process() {
    if (!canProcess.value) return
    error.value = ''
    isProcessing.value = true
    try {
      const blob = await cropPdf(file.value, { margins: { ...margins }, pages: pages.value })
      const filename = `${baseFileName(file.value)}-cropped.pdf`
      saveAs(blob, filename)
      useHandoffStore().setOutput(blob, filename, 'crop')
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    fileLoadRequest += 1
    renderRequest += 1
    destroyActivePdf()
    setPreview('')
    file.value = null
    pageCount.value = 0
    currentPage.value = 1
    pageSize.value = { width: 0, height: 0 }
    setAllMargins(10)
    pages.value = ''
    isLoading.value = false
    isRendering.value = false
    isAutoCropping.value = false
    isProcessing.value = false
    error.value = ''
  }

  return {
    file,
    pageCount,
    currentPage,
    preview,
    pageSize,
    margins,
    pages,
    isLoading,
    isRendering,
    isAutoCropping,
    isProcessing,
    error,
    hasFile,
    selectedPages,
    marginPercent,
    isTooLarge,
    canProcess,
    addFile,
    goToPage,
    setAllMargins,
    setMarginFromFraction,
    autoCropWhitespace,
    process,
    reset,
  }
})
