import { computed, reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfPageNumbers } from '@/composables/usePdfPageNumbers'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'
import { selectedPageList } from '@/utils/pageRange'

export const usePageNumbersStore = defineStore('page-numbers', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const preview = ref('')
  const previewPage = ref(1)
  const previewError = ref('')
  const isLoading = ref(false)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const options = reactive({
    position: 'bottom-center',
    format: 'plain',
    start: 1,
    fontSize: 11,
    pages: '',
  })
  const { renderPage } = usePdfRender()
  const { addPageNumbers } = usePdfPageNumbers()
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
      const result = await renderPage(candidate, 1, 720)
      pageCount.value = result.pageCount
      setPreview(result.image)
    } catch (caught) {
      reset()
      error.value = getPdfErrorMessage(caught)
      return
    } finally {
      isLoading.value = false
    }
    schedulePreview()
  }

  async function refreshPreview() {
    if (!file.value || isLoading.value || isProcessing.value || !selectedPages.value.length) return
    const request = ++previewRequest
    try {
      const { blob, firstPage } = await addPageNumbers(file.value, options)
      const result = await renderPage(blob, firstPage, 720)
      if (request !== previewRequest) {
        URL.revokeObjectURL(result.image)
        return
      }
      setPreview(result.image)
      previewPage.value = firstPage
      previewError.value = ''
    } catch (caught) {
      if (request === previewRequest) previewError.value = getPdfErrorMessage(caught)
    }
  }

  function schedulePreview() {
    if (previewTimer) window.clearTimeout(previewTimer)
    previewTimer = window.setTimeout(refreshPreview, 200)
  }

  watch(options, schedulePreview, { deep: true })

  async function process() {
    if (!canProcess.value) {
      error.value = 'Rentang halaman tidak valid.'
      return
    }
    error.value = ''
    isProcessing.value = true
    progress.value = 0
    try {
      const { blob } = await addPageNumbers(file.value, options, (value) => {
        progress.value = value
      })
      saveAs(blob, `${baseFileName(file.value)}-numbered.pdf`)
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
    file.value = null
    pageCount.value = 0
    previewPage.value = 1
    previewError.value = ''
    isLoading.value = false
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
    isProcessing,
    progress,
    error,
    options,
    hasFile,
    selectedPages,
    canProcess,
    addFile,
    process,
    reset,
  }
})
