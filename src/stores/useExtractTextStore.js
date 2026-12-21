import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfText } from '@/composables/usePdfText'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'
import { selectedPageList } from '@/utils/pageRange'

export const useExtractTextStore = defineStore('extract-text', () => {
  const file = ref(null)
  const pages = ref([])
  const pageRange = ref('')
  const showPageBreaks = ref(true)
  const format = ref('txt')
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const copied = ref(false)
  const { extractText } = usePdfText()
  let copiedTimer = null

  const hasFile = computed(() => Boolean(file.value))
  const hasText = computed(() => pages.value.some(Boolean))
  const selectedPages = computed(() => selectedPageList(pageRange.value, pages.value.length))
  const filteredEntries = computed(() =>
    selectedPages.value.map((pageNumber) => ({
      page: pageNumber,
      text: pages.value[pageNumber - 1] || '',
    })),
  )
  const outputText = computed(() => {
    const entries = filteredEntries.value
    if (format.value === 'json') {
      return JSON.stringify(
        {
          file: file.value?.name || 'document.pdf',
          totalPages: pages.value.length,
          exportedPages: entries.length,
          pages: entries,
        },
        null,
        2,
      )
    }
    if (format.value === 'md') {
      return showPageBreaks.value
        ? entries.map((entry) => `## Page ${entry.page}\n\n${entry.text}`).join('\n\n')
        : entries
            .map((entry) => entry.text)
            .filter(Boolean)
            .join('\n\n')
    }
    return showPageBreaks.value
      ? entries.map((entry) => `--- Page ${entry.page} ---\n${entry.text}`).join('\n\n')
      : entries
          .map((entry) => entry.text)
          .filter(Boolean)
          .join('\n\n')
  })
  const wordCount = computed(() =>
    filteredEntries.value
      .map((entry) => entry.text)
      .join(' ')
      .split(/\s+/)
      .filter(Boolean).length,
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
    const mimeByFormat = {
      txt: 'text/plain;charset=utf-8',
      md: 'text/markdown;charset=utf-8',
      json: 'application/json;charset=utf-8',
    }
    const blob = new Blob([outputText.value], {
      type: mimeByFormat[format.value] || mimeByFormat.txt,
    })
    saveAs(blob, `${baseFileName(file.value)}.${format.value}`)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(outputText.value)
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
    pageRange.value = ''
    format.value = 'txt'
    isProcessing.value = false
    progress.value = 0
    error.value = ''
    copied.value = false
  }

  return {
    file,
    pages,
    pageRange,
    showPageBreaks,
    format,
    isProcessing,
    progress,
    error,
    copied,
    hasFile,
    hasText,
    selectedPages,
    outputText,
    wordCount,
    addFile,
    download,
    copy,
    reset,
  }
})
