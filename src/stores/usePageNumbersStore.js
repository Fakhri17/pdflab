import { computed, reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfPageNumbers } from '@/composables/usePdfPageNumbers'
import { useHandoffStore } from '@/stores/useHandoffStore'
import {
  baseFileName,
  getPdfErrorMessage,
  readFileAsArrayBuffer,
  validatePdfFile,
} from '@/utils/file'
import { selectedPageList } from '@/utils/pageRange'

export const usePageNumbersStore = defineStore('page-numbers', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const preview = ref('')
  const previewPage = ref(1)
  const previewError = ref('')
  const isLoading = ref(false)
  const isRenderingPreview = ref(false)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const options = reactive({
    position: 'bottom-center',
    format: 'plain',
    customTemplate: '— {n} —',
    fontFamily: 'Helvetica',
    color: '#1a1a1a',
    margin: 28,
    start: 1,
    fontSize: 11,
    pages: '',
  })
  const { renderPage } = usePdfRender()
  const { addPageNumbers, previewPageNumber } = usePdfPageNumbers()
  let cachedBytes = null
  let previewTimer = null
  let previewRequest = 0

  const hasFile = computed(() => Boolean(file.value))
  const selectedPages = computed(() => selectedPageList(options.pages, pageCount.value))
  const canProcess = computed(
    () => hasFile.value && !isLoading.value && !isProcessing.value && selectedPages.value.length > 0,
  )

  function setPreview(image) {
    if (preview.value.startsWith('blob:')) URL.revokeObjectURL(preview.value)
    preview.value = image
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
    try {
      const [buffer, result] = await Promise.all([
        readFileAsArrayBuffer(candidate),
        renderPage(candidate, 1, 720),
      ])
      cachedBytes = new Uint8Array(buffer)
      pageCount.value = result.pageCount
      previewPage.value = 1
      setPreview(result.image)
    } catch (caught) {
      reset()
      error.value = getPdfErrorMessage(caught)
      return
    } finally {
      isLoading.value = false
    }
    schedulePreview(0)
  }

  async function refreshPreview() {
    if (!cachedBytes || isLoading.value || isProcessing.value) return
    const request = ++previewRequest
    isRenderingPreview.value = true
    try {
      const blob = await previewPageNumber(cachedBytes, previewPage.value, pageCount.value, options)
      const result = await renderPage(blob, 1, 720)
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

  function goToPage(pageNumber) {
    if (!pageCount.value) return
    const target = Math.min(pageCount.value, Math.max(1, pageNumber))
    if (target === previewPage.value) return
    previewPage.value = target
    schedulePreview(0)
  }

  watch(options, () => schedulePreview(160), { deep: true })

  async function process() {
    if (!canProcess.value) {
      error.value = 'Page range is not valid.'
      return
    }
    error.value = ''
    isProcessing.value = true
    progress.value = 0
    try {
      const { blob } = await addPageNumbers(file.value, options, (value) => {
        progress.value = value
      })
      const filename = `${baseFileName(file.value)}-numbered.pdf`
      saveAs(blob, filename)
      useHandoffStore().setOutput(blob, filename, 'page-numbers')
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
    previewPage.value = 1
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
    preview,
    previewPage,
    previewError,
    isLoading,
    isRenderingPreview,
    isProcessing,
    progress,
    error,
    options,
    hasFile,
    selectedPages,
    canProcess,
    addFile,
    goToPage,
    process,
    reset,
  }
})
