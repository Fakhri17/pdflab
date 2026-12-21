import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfMerge } from '@/composables/usePdfMerge'
import { usePdfRender } from '@/composables/usePdfRender'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { createId } from '@/utils/format'
import { LARGE_FILE_SIZE, MAX_FILE_SIZE } from '@/utils/file'

export const useMergeStore = defineStore('merge', () => {
  const files = ref([])
  const isProcessing = ref(false)
  const processProgress = ref(0)
  const error = ref('')
  const outputName = ref('merged-document.pdf')
  const { renderPdf } = usePdfRender()
  const { mergePdfs } = usePdfMerge()

  const hasFiles = computed(() => files.value.length > 0)
  const readyFiles = computed(() => files.value.filter((file) => file.status === 'ready'))
  const totalPages = computed(() =>
    readyFiles.value.reduce((total, file) => total + file.pageCount, 0),
  )
  const canMerge = computed(
    () => readyFiles.value.length >= 2 && readyFiles.value.length === files.value.length,
  )

  function getPdfErrorMessage(caught) {
    const message = caught?.message || ''
    if (/worker/i.test(message)) return 'PDF renderer failed to load. Refresh the page and try again.'
    if (/password|encrypted/i.test(message))
      return 'This PDF is password-protected and cannot be processed.'
    if (/invalid|corrupt|format/i.test(message))
      return 'The PDF file is corrupt or its format is not valid.'
    return 'Could not read the file. Make sure the PDF is not corrupt or password-protected.'
  }

  async function addFiles(fileList) {
    error.value = ''
    const incoming = [...(fileList || [])]
    const invalid = incoming.find(
      (file) => file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf'),
    )
    const oversized = incoming.find((file) => file.size > MAX_FILE_SIZE)
    if (invalid)
      error.value = `${invalid.name} is not a PDF. Only .pdf files are supported.`
    else if (oversized) error.value = `${oversized.name} exceeds the 20 MB size limit.`

    for (const file of incoming.filter(
      (item) =>
        (item.type === 'application/pdf' || item.name.toLowerCase().endsWith('.pdf')) &&
        item.size <= MAX_FILE_SIZE,
    )) {
      const entry = reactive({
        id: createId(),
        file,
        name: file.name,
        size: file.size,
        status: 'loading',
        progress: 0,
        pageCount: 0,
        thumbnail: '',
        label: 'Reading file...',
        error: '',
        rotation: 0,
        warning:
          file.size > LARGE_FILE_SIZE
            ? 'Large file. Preview and merge may take longer.'
            : '',
      })
      files.value.push(entry)
      try {
        const result = await renderPdf(
          file,
          (current, total) => {
            entry.progress = (current / total) * 100
            entry.label = `Merender preview... ${Math.round(entry.progress)}%`
          },
          (phase, pageCount) => {
            if (phase === 'reading') entry.label = 'Reading file...'
            if (phase === 'parsing') entry.label = 'Loading document...'
            if (phase === 'rendering') entry.pageCount = pageCount
          },
        )
        entry.pageCount = result.pageCount
        entry.thumbnail = result.pages[0]?.image || ''
        entry.status = 'ready'
        entry.progress = 100
      } catch (caught) {
        entry.status = 'error'
        entry.error = getPdfErrorMessage(caught)
        error.value = `${entry.name}: ${entry.error}`
      }
    }
  }

  function rotateFile(id) {
    const entry = files.value.find((file) => file.id === id)
    if (entry) entry.rotation = (entry.rotation + 90) % 360
  }

  function removeFile(id) {
    const entry = files.value.find((file) => file.id === id)
    if (entry?.thumbnail?.startsWith('blob:')) URL.revokeObjectURL(entry.thumbnail)
    files.value = files.value.filter((file) => file.id !== id)
  }

  function setOutputName(value) {
    const normalized = String(value || '')
      .trim()
      .replace(/\.pdf$/i, '')
    outputName.value = `${normalized || 'merged-document'}.pdf`
  }

  async function processMerge() {
    if (!canMerge.value || isProcessing.value) return
    error.value = ''
    isProcessing.value = true
    processProgress.value = 0
    try {
      const blob = await mergePdfs(files.value, (progress) => {
        processProgress.value = progress
      })
      saveAs(blob, outputName.value)
      useHandoffStore().setOutput(blob, outputName.value, 'merge')
      processProgress.value = 100
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    files.value.forEach((entry) => {
      if (entry.thumbnail?.startsWith('blob:')) URL.revokeObjectURL(entry.thumbnail)
    })
    files.value = []
    error.value = ''
    isProcessing.value = false
    processProgress.value = 0
    outputName.value = 'merged-document.pdf'
  }

  return {
    files,
    hasFiles,
    readyFiles,
    totalPages,
    canMerge,
    error,
    isProcessing,
    processProgress,
    outputName,
    addFiles,
    removeFile,
    rotateFile,
    setOutputName,
    processMerge,
    reset,
  }
})
