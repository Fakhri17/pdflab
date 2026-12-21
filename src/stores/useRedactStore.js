import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfRedact } from '@/composables/usePdfRedact'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'
import { createId } from '@/utils/format'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const MIN_BOX = 0.01
const MAX_HISTORY = 50

export const useRedactStore = defineStore('redact', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const currentPage = ref(1)
  const pageImage = ref('')
  const pageBaseSize = ref({ width: 0, height: 0 })
  const annotations = ref([])
  const undoStack = ref([])
  const redoStack = ref([])
  const selectedId = ref(null)
  const hasUnsavedChanges = ref(false)
  const isLoading = ref(false)
  const isRendering = ref(false)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const { openPdf, renderLoadedPage } = usePdfRender()
  const { applyAnnotations } = usePdfRedact()
  let activePdf = null
  let fileLoadRequest = 0
  let renderRequest = 0

  const hasFile = computed(() => Boolean(file.value))
  const pageAnnotations = computed(() =>
    annotations.value.filter((item) => item.page === currentPage.value),
  )
  const redactedPageCount = computed(
    () => new Set(annotations.value.filter((item) => item.type === 'redact').map((i) => i.page)).size,
  )
  const canUndo = computed(() => undoStack.value.length > 0)
  const canRedo = computed(() => redoStack.value.length > 0)
  const canProcess = computed(
    () => hasFile.value && annotations.value.length > 0 && !isProcessing.value,
  )

  function snapshot() {
    return annotations.value.map((item) => ({ ...item }))
  }

  function commitHistory() {
    undoStack.value.push(snapshot())
    if (undoStack.value.length > MAX_HISTORY) undoStack.value.shift()
    redoStack.value = []
  }

  function undo() {
    if (!undoStack.value.length) return
    redoStack.value.push(snapshot())
    annotations.value = undoStack.value.pop()
    hasUnsavedChanges.value = annotations.value.length > 0
    if (selectedId.value && !annotations.value.some((item) => item.id === selectedId.value)) {
      selectedId.value = null
    }
  }

  function redo() {
    if (!redoStack.value.length) return
    undoStack.value.push(snapshot())
    annotations.value = redoStack.value.pop()
    hasUnsavedChanges.value = annotations.value.length > 0
    if (selectedId.value && !annotations.value.some((item) => item.id === selectedId.value)) {
      selectedId.value = null
    }
  }

  function setPageImage(url) {
    if (pageImage.value.startsWith('blob:')) URL.revokeObjectURL(pageImage.value)
    pageImage.value = url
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
      const result = await renderLoadedPage(activePdf, pageNumber, 920)
      if (request !== renderRequest) {
        URL.revokeObjectURL(result.image)
        return
      }
      setPageImage(result.image)
      pageBaseSize.value = { width: result.baseWidth, height: result.baseHeight }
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
    commitHistory()
    const entry = {
      id: createId(),
      page: currentPage.value,
      ...item,
    }
    annotations.value.push(entry)
    selectedId.value = entry.id
    hasUnsavedChanges.value = true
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
    hasUnsavedChanges.value = true
  }

  function resizeAnnotation(id, box) {
    const entry = annotations.value.find((item) => item.id === id)
    if (!entry || entry.type === 'text') return
    const left = clamp(box.x, 0, 1 - MIN_BOX)
    const top = clamp(box.y, 0, 1 - MIN_BOX)
    const right = clamp(box.x + box.width, left + MIN_BOX, 1)
    const bottom = clamp(box.y + box.height, top + MIN_BOX, 1)
    entry.x = left
    entry.y = top
    entry.width = right - left
    entry.height = bottom - top
    hasUnsavedChanges.value = true
  }

  function removeAnnotation(id) {
    if (!annotations.value.some((item) => item.id === id)) return
    commitHistory()
    annotations.value = annotations.value.filter((item) => item.id !== id)
    if (selectedId.value === id) selectedId.value = null
    hasUnsavedChanges.value = annotations.value.length > 0
  }

  function clearPage() {
    if (!pageAnnotations.value.length) return
    commitHistory()
    annotations.value = annotations.value.filter((item) => item.page !== currentPage.value)
    selectedId.value = null
    hasUnsavedChanges.value = annotations.value.length > 0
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
      hasUnsavedChanges.value = false
      useHandoffStore().setOutput(blob, filename, 'redact')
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
    setPageImage('')
    file.value = null
    pageCount.value = 0
    currentPage.value = 1
    pageBaseSize.value = { width: 0, height: 0 }
    annotations.value = []
    undoStack.value = []
    redoStack.value = []
    selectedId.value = null
    hasUnsavedChanges.value = false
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
    pageBaseSize,
    annotations,
    pageAnnotations,
    selectedId,
    redactedPageCount,
    hasUnsavedChanges,
    isLoading,
    isRendering,
    isProcessing,
    progress,
    error,
    hasFile,
    canUndo,
    canRedo,
    canProcess,
    addFile,
    goToPage,
    commitHistory,
    undo,
    redo,
    addAnnotation,
    moveAnnotation,
    resizeAnnotation,
    removeAnnotation,
    clearPage,
    process,
    reset,
  }
})
