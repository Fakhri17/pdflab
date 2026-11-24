import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfCrop } from '@/composables/usePdfCrop'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'
import { MM_TO_PT } from '@/utils/pageGeometry'
import { selectedPageList } from '@/utils/pageRange'

export const useCropStore = defineStore('crop', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const preview = ref('')
  const pageSize = ref({ width: 0, height: 0 })
  const margins = reactive({ top: 10, right: 10, bottom: 10, left: 10 })
  const pages = ref('')
  const isLoading = ref(false)
  const isProcessing = ref(false)
  const error = ref('')
  const { renderPage } = usePdfRender()
  const { cropPdf } = usePdfCrop()

  const hasFile = computed(() => Boolean(file.value))
  const selectedPages = computed(() => selectedPageList(pages.value, pageCount.value))
  const marginPercent = computed(() => {
    const { width, height } = pageSize.value
    const percent = (mm, size) => (size ? Math.min(100, ((Number(mm) || 0) * MM_TO_PT * 100) / size) : 0)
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
      preview.value = result.image
      pageCount.value = result.pageCount
      pageSize.value = { width: result.baseWidth, height: result.baseHeight }
    } catch (caught) {
      reset()
      error.value = getPdfErrorMessage(caught)
    } finally {
      isLoading.value = false
    }
  }

  function setAllMargins(mm) {
    Object.assign(margins, { top: mm, right: mm, bottom: mm, left: mm })
  }

  async function process() {
    if (!canProcess.value) return
    error.value = ''
    isProcessing.value = true
    try {
      const blob = await cropPdf(file.value, { margins: { ...margins }, pages: pages.value })
      saveAs(blob, `${baseFileName(file.value)}-cropped.pdf`)
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    if (preview.value.startsWith('blob:')) URL.revokeObjectURL(preview.value)
    file.value = null
    pageCount.value = 0
    preview.value = ''
    pageSize.value = { width: 0, height: 0 }
    setAllMargins(10)
    pages.value = ''
    isLoading.value = false
    isProcessing.value = false
    error.value = ''
  }

  return {
    file,
    pageCount,
    preview,
    margins,
    pages,
    isLoading,
    isProcessing,
    error,
    hasFile,
    selectedPages,
    marginPercent,
    isTooLarge,
    canProcess,
    addFile,
    setAllMargins,
    process,
    reset,
  }
})
