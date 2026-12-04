import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfText } from '@/composables/usePdfText'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'

export const useExtractTextStore = defineStore('extract-text', () => {
  const file = ref(null)
  const pages = ref([])
  const showPageBreaks = ref(true)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const copied = ref(false)
  const { extractText } = usePdfText()
  let copiedTimer = null

  const hasFile = computed(() => Boolean(file.value))
  const hasText = computed(() => pages.value.some(Boolean))
  const text = computed(() =>
    showPageBreaks.value
      ? pages.value.map((page, index) => `--- Page ${index + 1} ---\n${page}`).join('\n\n')
      : pages.value.filter(Boolean).join('\n\n'),
  )
  const wordCount = computed(() => text.value.split(/\s+/).filter(Boolean).length)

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
    isProcessing.value = true
    try {
      pages.value = await extractText(candidate, (value) => {
        progress.value = value
      })
    } catch (caught) {
      reset()
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function download() {
    const blob = new Blob([text.value], { type: 'text/plain;charset=utf-8' })
    saveAs(blob, `${baseFileName(file.value)}.txt`)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text.value)
      copied.value = true
      if (copiedTimer) window.clearTimeout(copiedTimer)
      copiedTimer = window.setTimeout(() => {
        copied.value = false
      }, 2000)
    } catch {
      error.value = 'Could not copy the text. Try copying it manually from the text box.'
    }
  }

  function reset() {
    if (copiedTimer) window.clearTimeout(copiedTimer)
    file.value = null
    pages.value = []
    isProcessing.value = false
    progress.value = 0
    error.value = ''
    copied.value = false
  }

  return {
    file,
    pages,
    showPageBreaks,
    isProcessing,
    progress,
    error,
    copied,
    hasFile,
    hasText,
    text,
    wordCount,
    addFile,
    download,
    copy,
    reset,
  }
})
