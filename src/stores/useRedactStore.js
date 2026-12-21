import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfRedact } from '@/composables/usePdfRedact'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'
import { createId } from '@/utils/format'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export const useRedactStore = defineStore('redact', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const currentPage = ref(1)
  const pageImage = ref('')
  const annotations = ref([])
  const selectedId = ref(null)
  const isLoading = ref(false)
  const isRendering = ref(false)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const { renderPage } = usePdfRender()
  const { applyAnnotations } = usePdfRedact()
  let renderRequest = 0

  const hasFile = computed(() => Boolean(file.value))
  const pageAnnotations = computed(() =>
    annotations.value.filter((item) => item.page === currentPage.value),
  )
  const redactedPageCount = computed(
    () => new Set(annotations.value.filter((item) => item.type === 'redact').map((i) => i.page)).size,
  )
  const canProcess = computed(
    () => hasFile.value && annotations.value.length > 0 && !isProcessing.value,
  )

  function setPageImage(url) {
    if (pageImage.value.startsWith('blob:')) URL.revokeObjectURL(pageImage.value)
    pageImage.value = url
  }

  async function showPage(pageNumber) {
    const request = ++renderRequest
    isRendering.value = true
    try {
      const result = await renderPage(file.value, pageNumber, 920)
      if (request !== renderRequest) {
        URL.revokeObjectURL(result.image)
        return
      }
      setPageImage(result.image)
      pageCount.value = result.pageCount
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
    try {
      await showPage(1)
    } catch (caught) {
      reset()
      error.value = getPdfErrorMessage(caught)
    } finally {
      isLoading.value = false
    }
  }

  async function goToPage(pageNumber) {
    if (!pageCount.value || isRendering.value) return
    const target = clamp(pageNumber, 1, pageCount.value)
    if (target === currentPage.value) return
    selectedId.value = null
    try {
      await showPage(target)
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    }
  }

  function addAnnotation(item) {
    const entry = {
      id: createId(),
      page: currentPage.value,
      ...item,
    }
    annotations.value.push(entry)
    selectedId.value = entry.id
    error.value = ''
    return entry
  }

  function moveAnnotation(id, x, y) {
    const entry = annotations.value.find((item) => item.id === id)
    if (!entry) return
    const width = entry.width || 0
    const height = entry.height || 0
    entry.x = clamp(x, 0, Math.max(0, 1 - width))
    entry.y = clamp(y, 0, Math.max(0, 1 - height))
  }

  function removeAnnotation(id) {
    annotations.value = annotations.value.filter((item) => item.id !== id)
    if (selectedId.value === id) selectedId.value = null
  }

  function clearPage() {
    annotations.value = annotations.value.filter((item) => item.page !== currentPage.value)
    selectedId.value = null
  }

  async function process() {
    if (!canProcess.value) return
    error.value = ''
    isProcessing.value = true
    progress.value = 0
    try {
      const blob = await applyAnnotations(file.value, annotations.value, (value) => {
        progress.value = value
      })
      const suffix = redactedPageCount.value > 0 ? 'redacted' : 'annotated'
      const filename = `${baseFileName(file.value)}-${suffix}.pdf`
      saveAs(blob, filename)
      useHandoffStore().setOutput(blob, filename, 'redact')
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    renderRequest += 1
    setPageImage('')
    file.value = null
    pageCount.value = 0
    currentPage.value = 1
    annotations.value = []
    selectedId.value = null
    isLoading.value = false
    isRendering.value = false
    isProcessing.value = false
    progress.value = 0
    error.value = ''
  }

  return {
    file,
    pageCount,
    currentPage,
    pageImage,
    annotations,
    pageAnnotations,
    selectedId,
    redactedPageCount,
    isLoading,
    isRendering,
    isProcessing,
    progress,
    error,
    hasFile,
    canProcess,
    addFile,
    goToPage,
    addAnnotation,
    moveAnnotation,
    removeAnnotation,
    clearPage,
    process,
    reset,
  }
})
