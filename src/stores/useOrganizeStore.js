import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfOrganize } from '@/composables/usePdfOrganize'
import { usePdfRender } from '@/composables/usePdfRender'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { createId } from '@/utils/format'
import { LARGE_FILE_SIZE, MAX_FILE_SIZE } from '@/utils/file'

const MAX_PAGE_COUNT = 200

export const useOrganizeStore = defineStore('organize', () => {
  const file = ref(null)
  const pages = ref([])
  const originalPages = ref([])
  const lastSavedSignature = ref('')
  const isLoading = ref(false)
  const isProcessing = ref(false)
  const processProgress = ref(0)
  const renderProgress = ref(0)
  const warning = ref('')
  const error = ref('')
  const outputName = ref('organized-document.pdf')
  const { renderPdf } = usePdfRender()
  const { organizePdf } = usePdfOrganize()

  const hasFile = computed(() => Boolean(file.value))
  const activePages = computed(() => pages.value.filter((page) => !page.deleted))
  const deletedPages = computed(() => pages.value.filter((page) => page.deleted))
  const pageCount = computed(() => pages.value.length)
  const activePageCount = computed(() => activePages.value.length)
  const canProcess = computed(() => activePageCount.value > 0 && !isLoading.value)
  const hasChanges = computed(() =>
    pages.value.some(
      (page, index) =>
        page.deleted || page.rotation !== 0 || page.id !== originalPages.value[index]?.id,
    ),
  )
  const currentSignature = computed(() =>
    pages.value.map((page) => `${page.id}:${page.rotation}:${page.deleted}`).join('|'),
  )
  const hasUnsavedChanges = computed(
    () => Boolean(pages.value.length) && currentSignature.value !== lastSavedSignature.value,
  )

  function getPdfErrorMessage(caught) {
    const message = caught?.message || ''
    if (/password|encrypted/i.test(message))
      return 'This PDF is password-protected and cannot be processed.'
    if (/invalid|corrupt|format|xref/i.test(message))
      return 'The PDF file is corrupt or its format is not valid.'
    if (/worker/i.test(message)) return 'PDF renderer failed to load. Refresh the page and try again.'
    return 'Could not read the file. Make sure the PDF is not corrupt or password-protected.'
  }

  function clearPreviewUrls(entries) {
    entries.forEach((page) => {
      if (page.image?.startsWith('blob:')) URL.revokeObjectURL(page.image)
    })
  }

  async function addFile(fileList) {
    error.value = ''
    const candidate = [...(fileList || [])][0]
    if (!candidate) return
    if (!candidate.name.toLowerCase().endsWith('.pdf')) {
      error.value = `${candidate.name} is not a PDF. Only .pdf files are supported.`
      return
    }
    if (candidate.size > MAX_FILE_SIZE) {
      error.value = `${candidate.name} exceeds the 20 MB size limit.`
      return
    }

    reset()
    file.value = candidate
    isLoading.value = true
    renderProgress.value = 0
    warning.value =
      candidate.size > LARGE_FILE_SIZE
        ? 'Large file. Preview and final processing may take longer.'
        : ''
    const entry = reactive({
      name: candidate.name,
      size: candidate.size,
      status: 'loading',
      progress: 0,
      warning:
        candidate.size > LARGE_FILE_SIZE
          ? 'Large file. Preview and final processing may take longer.'
          : '',
    })

    try {
      const result = await renderPdf(
        candidate,
        (current, total) => {
          entry.progress = (current / total) * 100
          renderProgress.value = entry.progress
        },
        (phase, count) => {
          if (phase === 'parsing' && count > MAX_PAGE_COUNT) {
            throw new Error(`This PDF has too many pages. The maximum is ${MAX_PAGE_COUNT} pages.`)
          }
        },
      )
      pages.value = result.pages.map((page) => ({
        id: createId(),
        number: page.number,
        image: page.image,
        rotation: 0,
        deleted: false,
      }))
      originalPages.value = pages.value.map((page) => ({ id: page.id }))
      lastSavedSignature.value = currentSignature.value
      entry.status = 'ready'
      entry.progress = 100
      outputName.value = `${candidate.name.replace(/\.pdf$/i, '')}-organized.pdf`
    } catch (caught) {
      clearPreviewUrls(pages.value)
      pages.value = []
      file.value = null
      error.value = caught?.message?.includes('terlalu banyak')
        ? caught.message
        : getPdfErrorMessage(caught)
    } finally {
      isLoading.value = false
    }
  }

  function rotatePage(id) {
    const page = pages.value.find((item) => item.id === id)
    if (page) page.rotation = (page.rotation + 90) % 360
  }

  function rotateAll() {
    pages.value.forEach((page) => {
      page.rotation = (page.rotation + 90) % 360
    })
  }

  function toggleDeleted(id) {
    const page = pages.value.find((item) => item.id === id)
    if (page) page.deleted = !page.deleted
  }

  function resetChanges() {
    pages.value.forEach((page) => {
      page.rotation = 0
      page.deleted = false
    })
    pages.value.sort((first, second) => first.number - second.number)
    error.value = ''
  }

  function setOutputName(value) {
    const normalized = String(value || '')
      .trim()
      .replace(/\.pdf$/i, '')
    outputName.value = `${normalized || 'organized-document'}.pdf`
  }

  async function processOrganize() {
    if (!canProcess.value || isProcessing.value) return
    error.value = ''
    isProcessing.value = true
    processProgress.value = 0
    try {
      const blob = await organizePdf(file.value, pages.value, (progress) => {
        processProgress.value = progress
      })
      saveAs(blob, outputName.value)
      lastSavedSignature.value = currentSignature.value
      useHandoffStore().setOutput(blob, outputName.value, 'organize')
      processProgress.value = 100
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    clearPreviewUrls(pages.value)
    file.value = null
    pages.value = []
    originalPages.value = []
    lastSavedSignature.value = ''
    error.value = ''
    isLoading.value = false
    isProcessing.value = false
    processProgress.value = 0
    renderProgress.value = 0
    warning.value = ''
    outputName.value = 'organized-document.pdf'
  }

  return {
    file,
    pages,
    hasFile,
    activePages,
    deletedPages,
    pageCount,
    activePageCount,
    canProcess,
    hasChanges,
    hasUnsavedChanges,
    isLoading,
    isProcessing,
    processProgress,
    renderProgress,
    warning,
    error,
    outputName,
    addFile,
    rotatePage,
    rotateAll,
    toggleDeleted,
    resetChanges,
    setOutputName,
    processOrganize,
    reset,
  }
})
