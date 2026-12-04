import { computed, reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfWatermark } from '@/composables/usePdfWatermark'
import { LARGE_FILE_SIZE, MAX_FILE_SIZE } from '@/utils/file'

export const useWatermarkStore = defineStore('watermark', () => {
  const file = ref(null)
  const preview = ref(null)
  const basePreview = ref(null)
  const previewError = ref('')
  const imageFile = ref(null)
  const imagePreview = ref('')
  const previewInfo = ref({ width: 0, height: 0, baseWidth: 612, baseHeight: 792 })
  const isLoading = ref(false)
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
  const { renderPdf } = usePdfRender()
  const { watermarkPdf } = usePdfWatermark()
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

  function pdfError(caught) {
    if (/password|encrypted/i.test(caught?.message || ''))
      return 'This PDF is password-protected and cannot be processed.'
    if (/invalid|corrupt|format|xref/i.test(caught?.message || ''))
      return 'The PDF file is corrupt or its format is not valid.'
    return caught?.message || 'Could not process the file. Make sure the file format is correct.'
  }

  async function addFile(fileList) {
    const candidate = [...(fileList || [])][0]
    if (!candidate) return
    error.value = ''
    if (!candidate.name.toLowerCase().endsWith('.pdf')) {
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
    warning.value =
      candidate.size > LARGE_FILE_SIZE ? 'Large files may take longer.' : ''
    try {
      const result = await renderPdf(candidate, undefined, undefined, undefined, 1, 720)
      basePreview.value = result.pages[0]?.image || null
      preview.value = basePreview.value
      previewError.value = ''
      if (result.pages[0]) previewInfo.value = result.pages[0]
      schedulePreview()
    } catch (caught) {
      reset()
      error.value = pdfError(caught)
    } finally {
      isLoading.value = false
      if (preview.value) schedulePreview()
    }
  }

  async function refreshPreview() {
    if (!file.value || isLoading.value || isProcessing.value) return
    const request = ++previewRequest
    try {
      const blob = await watermarkPdf(file.value, { ...options, imageFile: imageFile.value })
      const result = await renderPdf(blob, undefined, undefined, undefined, 1, 720)
      if (request !== previewRequest || !result.pages[0]) return
      clearUrl(preview.value)
      preview.value = result.pages[0].image
      previewInfo.value = result.pages[0]
      previewError.value = ''
    } catch (caught) {
      previewError.value = pdfError(caught)
    }
  }

  function schedulePreview() {
    if (previewTimer) window.clearTimeout(previewTimer)
    previewTimer = window.setTimeout(() => {
      refreshPreview()
    }, 140)
  }

  watch(options, schedulePreview, { deep: true })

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
    schedulePreview()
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
      const baseName = file.value.name.replace(/\.pdf$/i, '')
      saveAs(blob, `${baseName}-watermarked.pdf`)
    } catch (caught) {
      error.value = pdfError(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    if (previewTimer) window.clearTimeout(previewTimer)
    previewRequest += 1
    clearUrl(preview.value)
    clearUrl(basePreview.value)
    clearUrl(imagePreview.value)
    file.value = null
    preview.value = null
    basePreview.value = null
    previewError.value = ''
    previewInfo.value = { width: 0, height: 0, baseWidth: 612, baseHeight: 792 }
    imageFile.value = null
    imagePreview.value = ''
    isLoading.value = false
    isProcessing.value = false
    progress.value = 0
    error.value = ''
    warning.value = ''
  }

  return {
    file,
    preview,
    basePreview,
    previewInfo,
    previewError,
    imageFile,
    imagePreview,
    isLoading,
    isProcessing,
    progress,
    error,
    warning,
    options,
    hasFile,
    canProcess,
    addFile,
    addImage,
    process,
    reset,
  }
})
