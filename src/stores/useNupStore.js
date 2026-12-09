import { computed, reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfNup } from '@/composables/usePdfNup'
import { usePdfRender } from '@/composables/usePdfRender'
import { useHandoffStore } from '@/stores/useHandoffStore'
import {
  baseFileName,
  getPdfErrorMessage,
  readFileAsArrayBuffer,
  validatePdfFile,
} from '@/utils/file'

export const useNupStore = defineStore('nup', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const currentSheet = ref(1)
  const preview = ref('')
  const previewError = ref('')
  const isLoading = ref(false)
  const isRenderingPreview = ref(false)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const options = reactive({
    pagesPerSheet: 2,
    size: 'a4',
    orientation: 'landscape',
    marginMm: 10,
    gapMm: 6,
    border: true,
    order: 'row',
  })

  const { nupPdf, previewNupSheet } = usePdfNup()
  const { renderPage } = usePdfRender()
  let cachedBytes = null
  let previewTimer = null
  let previewRequest = 0

  const hasFile = computed(() => Boolean(file.value))
  const sheetCount = computed(() =>
    pageCount.value ? Math.ceil(pageCount.value / options.pagesPerSheet) : 0,
  )
  const canProcess = computed(() => hasFile.value && !isLoading.value && !isProcessing.value)

  function setPreview(url) {
    if (preview.value.startsWith('blob:')) URL.revokeObjectURL(preview.value)
    preview.value = url
  }

  async function refreshPreview() {
    if (!cachedBytes || isLoading.value || isProcessing.value) return
    const safeSheet = Math.min(sheetCount.value || 1, Math.max(1, currentSheet.value))
    currentSheet.value = safeSheet
    const request = ++previewRequest
    isRenderingPreview.value = true
    try {
      const blob = await previewNupSheet(cachedBytes, safeSheet - 1, { ...options })
      const result = await renderPage(blob, 1, 820)
      if (request !== previewRequest) {
        URL.revokeObjectURL(result.image)
        return
      }
      setPreview(result.image)
      previewError.value = ''
    } catch (caught) {
      if (request === previewRequest) previewError.value = getPdfErrorMessage(caught)
    } finally {
      if (request === previewRequest) isRenderingPreview.value = false
    }
  }

  function schedulePreview(delay = 160) {
    if (previewTimer) window.clearTimeout(previewTimer)
    previewTimer = window.setTimeout(refreshPreview, delay)
  }

  watch(options, () => schedulePreview(160), { deep: true })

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
    try {
      const [buffer, firstPage] = await Promise.all([
        readFileAsArrayBuffer(candidate),
        renderPage(candidate, 1, 240),
      ])
      URL.revokeObjectURL(firstPage.image)
      cachedBytes = new Uint8Array(buffer)
      pageCount.value = firstPage.pageCount
      currentSheet.value = 1
    } catch (caught) {
      reset()
      error.value = getPdfErrorMessage(caught)
      return
    } finally {
      isLoading.value = false
    }
    await refreshPreview()
  }

  function goToSheet(sheetNumber) {
    if (!sheetCount.value) return
    const target = Math.min(sheetCount.value, Math.max(1, sheetNumber))
    if (target === currentSheet.value) return
    currentSheet.value = target
    schedulePreview(0)
  }

  async function process() {
    if (!canProcess.value) return
    error.value = ''
    isProcessing.value = true
    progress.value = 0
    try {
      const blob = await nupPdf(file.value, { ...options }, (value) => {
        progress.value = value
      })
      const filename = `${baseFileName(file.value)}-${options.pagesPerSheet}up.pdf`
      saveAs(blob, filename)
      useHandoffStore().setOutput(blob, filename, 'nup')
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    if (previewTimer) window.clearTimeout(previewTimer)
    previewRequest += 1
    setPreview('')
    cachedBytes = null
    file.value = null
    pageCount.value = 0
    currentSheet.value = 1
    previewError.value = ''
    isLoading.value = false
    isRenderingPreview.value = false
    isProcessing.value = false
    progress.value = 0
    error.value = ''
  }

  return {
    file,
    pageCount,
    sheetCount,
    currentSheet,
    preview,
    previewError,
    isLoading,
    isRenderingPreview,
    isProcessing,
    progress,
    error,
    options,
    hasFile,
    canProcess,
    addFile,
    goToSheet,
    process,
    reset,
  }
})
