import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { getTargetSize, usePdfResize } from '@/composables/usePdfResize'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'
import { MM_TO_PT } from '@/utils/pageGeometry'

export const useResizeStore = defineStore('resize', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const preview = ref('')
  const pageSize = ref({ width: 0, height: 0 })
  const options = reactive({ size: 'a4', orientation: 'auto', margin: 0 })
  const isLoading = ref(false)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const { renderPage } = usePdfRender()
  const { resizePdf } = usePdfResize()

  const hasFile = computed(() => Boolean(file.value))
  const target = computed(() =>
    getTargetSize(options.size, options.orientation, pageSize.value.width, pageSize.value.height),
  )
  const marginPercent = computed(() =>
    target.value.width ? ((Number(options.margin) || 0) * MM_TO_PT * 100) / target.value.width : 0,
  )
  const canProcess = computed(
    () => hasFile.value && !isLoading.value && !isProcessing.value && marginPercent.value < 45,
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

  async function process() {
    if (!canProcess.value) return
    error.value = ''
    isProcessing.value = true
    progress.value = 0
    try {
      const blob = await resizePdf(file.value, { ...options }, (value) => {
        progress.value = value
      })
      const filename = `${baseFileName(file.value)}-${options.size}.pdf`
      saveAs(blob, filename)
      useHandoffStore().setOutput(blob, filename, 'resize')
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
    isLoading.value = false
    isProcessing.value = false
    progress.value = 0
    error.value = ''
  }

  return {
    file,
    pageCount,
    preview,
    options,
    isLoading,
    isProcessing,
    progress,
    error,
    hasFile,
    target,
    marginPercent,
    canProcess,
    addFile,
    process,
    reset,
  }
})
