import { computed, reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfWatermark } from '@/composables/usePdfWatermark'
import { useHandoffStore } from '@/stores/useHandoffStore'
import {
  LARGE_FILE_SIZE,
  MAX_FILE_SIZE,
  getPdfErrorMessage,
  readFileAsArrayBuffer,
} from '@/utils/file'

export const useWatermarkStore = defineStore('watermark', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const currentPage = ref(1)
  const preview = ref(null)
  const basePreview = ref(null)
  const previewError = ref('')
  const imageFile = ref(null)
  const imagePreview = ref('')
  const isLoading = ref(false)
  const isRenderingPreview = ref(false)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const warning = ref('')
  const options = reactive({
    type: 'text',
    text: 'CONFIDENTIAL',
    fontSize: 48,
    fontFamily: 'Helvetica',
    fontStyle: 'normal',
    characterSpacing: 0,
    color: '#64748b',
    opacity: 25,
    rotation: 45,
    imageScale: 35,
    imageRotation: 0,
    position: 'center',
    tile: false,
    tileSpacing: 72,
    pages: '',
  })
  const { renderPage } = usePdfRender()
  const { watermarkPdf, watermarkPreviewPage } = usePdfWatermark()
  let cachedBytes = null
  let previewTimer = null
  let previewRequest = 0

  const hasFile = computed(() => Boolean(file.value))
  const canProcess = computed(
    () =>
      hasFile.value &&
      !isLoading.value &&
      !isProcessing.value &&
      (options.type === 'text' ? Boolean(options.text.trim()) : Boolean(imageFile.value)),
  )

  function clearUrl(url) {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
  }

  async function addFile(fileList) {
    const candidate = [...(fileList || [])][0]
    if (!candidate) return
    error.value = ''
    if (!candidate.name.toLowerCase().endsWith('.pdf') && candidate.type !== 'application/pdf') {
      error.value = 'The selected file is not a PDF.'
      return
    }
    if (candidate.size > MAX_FILE_SIZE) {
      error.value = 'The PDF exceeds the 20 MB size limit.'
      return
    }
    reset()
    file.value = candidate
    isLoading.value = true
    warning.value = candidate.size > LARGE_FILE_SIZE ? 'Large files may take longer.' : ''
    try {
      const [buffer, result] = await Promise.all([
        readFileAsArrayBuffer(candidate),
        renderPage(candidate, 1, 720),
      ])
      cachedBytes = new Uint8Array(buffer)
      pageCount.value = result.pageCount
      currentPage.value = 1
      basePreview.value = result.image
      preview.value = basePreview.value
      previewError.value = ''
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
    if (options.type === 'text' && !options.text.trim()) return
    if (options.type === 'image' && !imageFile.value) return

    const request = ++previewRequest
    isRenderingPreview.value = true
    try {
      const blob = await watermarkPreviewPage(cachedBytes, currentPage.value, pageCount.value, {
        ...options,
        imageFile: imageFile.value,
      })
      const result = await renderPage(blob, 1, 720)
      if (request !== previewRequest) {
        clearUrl(result.image)
        return
      }
      if (preview.value !== basePreview.value) clearUrl(preview.value)
      preview.value = result.image
      previewError.value = ''
    } catch (caught) {
      if (request === previewRequest) previewError.value = getPdfErrorMessage(caught)
    } finally {
      if (request === previewRequest) isRenderingPreview.value = false
    }
  }

  function schedulePreview(delay = 140) {
    if (previewTimer) window.clearTimeout(previewTimer)
    previewTimer = window.setTimeout(() => {
      refreshPreview()
    }, delay)
  }

  function goToPage(pageNumber) {
    if (!pageCount.value) return
    const target = Math.min(pageCount.value, Math.max(1, pageNumber))
    if (target === currentPage.value) return
    currentPage.value = target
    schedulePreview(0)
  }

  watch(options, () => schedulePreview(140), { deep: true })

  function addImage(fileList) {
    const candidate = [...(fileList || [])][0]
    if (!candidate) return
    const isImage =
      /^image\/(png|jpeg|jpg)$/.test(candidate.type) || /\.(png|jpe?g)$/i.test(candidate.name)
    if (!isImage) {
      error.value = 'Image format not supported. Use PNG or JPG.'
      return
    }
    clearUrl(imagePreview.value)
    imageFile.value = candidate
    imagePreview.value = URL.createObjectURL(candidate)
    error.value = ''
    schedulePreview(0)
  }

  async function process() {
    if (!canProcess.value) {
      error.value =
        options.type === 'text'
          ? 'Enter the watermark text first.'
          : 'Choose a watermark image first.'
      return
    }
    error.value = ''
    isProcessing.value = true
    progress.value = 0
    try {
      const blob = await watermarkPdf(
        file.value,
        { ...options, imageFile: imageFile.value },
        (value) => {
          progress.value = value
        },
      )
      const filename = `${file.value.name.replace(/\.pdf$/i, '')}-watermarked.pdf`
      saveAs(blob, filename)
      useHandoffStore().setOutput(blob, filename, 'watermark')
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    if (previewTimer) window.clearTimeout(previewTimer)
    previewRequest += 1
    if (preview.value !== basePreview.value) clearUrl(preview.value)
    clearUrl(basePreview.value)
    clearUrl(imagePreview.value)
    cachedBytes = null
    file.value = null
    pageCount.value = 0
    currentPage.value = 1
    preview.value = null
    basePreview.value = null
    previewError.value = ''
    imageFile.value = null
    imagePreview.value = ''
    isLoading.value = false
    isRenderingPreview.value = false
    isProcessing.value = false
    progress.value = 0
    error.value = ''
    warning.value = ''
  }

  return {
    file,
    pageCount,
    currentPage,
    preview,
    basePreview,
    previewError,
    imageFile,
    imagePreview,
    isLoading,
    isRenderingPreview,
    isProcessing,
    progress,
    error,
    warning,
    options,
    hasFile,
    canProcess,
    addFile,
    goToPage,
    addImage,
    process,
    reset,
  }
})
