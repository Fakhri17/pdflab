import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfCompare } from '@/composables/usePdfCompare'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'

export const useCompareStore = defineStore('compare', () => {
  const fileA = ref(null)
  const fileB = ref(null)
  const pageCountA = ref(0)
  const pageCountB = ref(0)
  const currentPage = ref(1)
  const mode = ref('side-by-side')
  const imageA = ref('')
  const imageB = ref('')
  const alignedImageA = ref('')
  const alignedImageB = ref('')
  const sizeMismatch = ref(false)
  const diffUrl = ref('')
  const diffBlob = ref(null)
  const diffPercent = ref(0)
  const regionCount = ref(0)
  const textDiff = ref([])
  const addedCount = ref(0)
  const removedCount = ref(0)
  const changedPages = ref([])
  const hasScanned = ref(false)
  const isScanning = ref(false)
  const scanProgress = ref(0)
  const copiedDiff = ref(false)
  const isLoading = ref(false)
  const isComparing = ref(false)
  const error = ref('')

  const { openCompareDocument, comparePage, scanDocumentChanges } = usePdfCompare()
  let docA = null
  let docB = null
  let compareRequest = 0
  let scanRequest = 0
  let copiedTimer = null

  const hasBothFiles = computed(() => Boolean(fileA.value && fileB.value))
  const maxPages = computed(() => Math.max(pageCountA.value, pageCountB.value))
  const nextChangedPage = computed(
    () => changedPages.value.find((page) => page > currentPage.value) ?? null,
  )
  const prevChangedPage = computed(() => {
    for (let i = changedPages.value.length - 1; i >= 0; i -= 1) {
      if (changedPages.value[i] < currentPage.value) return changedPages.value[i]
    }
    return null
  })

  function revoke(url) {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
  }

  function clearPageImages() {
    if (alignedImageA.value && alignedImageA.value !== imageA.value) revoke(alignedImageA.value)
    if (alignedImageB.value && alignedImageB.value !== imageB.value) revoke(alignedImageB.value)
    revoke(imageA.value)
    revoke(imageB.value)
    revoke(diffUrl.value)
    imageA.value = ''
    imageB.value = ''
    alignedImageA.value = ''
    alignedImageB.value = ''
    sizeMismatch.value = false
    diffUrl.value = ''
    diffBlob.value = null
  }

  function resetScan() {
    scanRequest += 1
    changedPages.value = []
    hasScanned.value = false
    isScanning.value = false
    scanProgress.value = 0
  }

  async function destroyDoc(doc) {
    if (doc) {
      try {
        await doc.loadingTask.destroy()
      } catch {
        // Ignore teardown errors on already-closed workers.
      }
    }
  }

  async function runCompare(pageNumber = 1) {
    if (!docA || !docB) return
    const target = Math.min(maxPages.value || 1, Math.max(1, pageNumber))
    const request = ++compareRequest
    isComparing.value = true
    error.value = ''
    try {
      const result = await comparePage(docA, docB, target)
      if (request !== compareRequest) {
        if (result.alignedImageA && result.alignedImageA !== result.imageA) {
          revoke(result.alignedImageA)
        }
        if (result.alignedImageB && result.alignedImageB !== result.imageB) {
          revoke(result.alignedImageB)
        }
        revoke(result.imageA)
        revoke(result.imageB)
        revoke(result.diffUrl)
        return
      }
      clearPageImages()
      imageA.value = result.imageA
      imageB.value = result.imageB
      alignedImageA.value = result.alignedImageA
      alignedImageB.value = result.alignedImageB
      sizeMismatch.value = result.sizeMismatch
      diffUrl.value = result.diffUrl
      diffBlob.value = result.diffBlob
      diffPercent.value = result.diffPercent
      regionCount.value = result.regionCount
      textDiff.value = result.textDiff
      addedCount.value = result.addedCount
      removedCount.value = result.removedCount
      currentPage.value = target
    } catch (caught) {
      if (request === compareRequest) error.value = getPdfErrorMessage(caught)
    } finally {
      if (request === compareRequest) isComparing.value = false
    }
  }

  async function setFile(slot, fileList) {
    const candidate = [...(fileList || [])][0]
    if (!candidate) return
    const invalid = validatePdfFile(candidate)
    if (invalid) {
      error.value = invalid
      return
    }
    error.value = ''
    isLoading.value = true
    try {
      const opened = await openCompareDocument(candidate)
      if (slot === 'A') {
        await destroyDoc(docA)
        docA = opened
        fileA.value = candidate
        pageCountA.value = opened.numPages
      } else {
        await destroyDoc(docB)
        docB = opened
        fileB.value = candidate
        pageCountB.value = opened.numPages
      }
      if (docA && docB) {
        resetScan()
        currentPage.value = 1
        await runCompare(1)
      }
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isLoading.value = false
    }
  }

  async function swapFiles() {
    if (!docA || !docB) return
    resetScan()
    const prevDocA = docA
    docA = docB
    docB = prevDocA
    const prevFileA = fileA.value
    fileA.value = fileB.value
    fileB.value = prevFileA
    const prevCountA = pageCountA.value
    pageCountA.value = pageCountB.value
    pageCountB.value = prevCountA
    await runCompare(currentPage.value)
  }

  async function scanAllPages() {
    if (!docA || !docB || isScanning.value) return
    const request = ++scanRequest
    changedPages.value = []
    hasScanned.value = false
    isScanning.value = true
    scanProgress.value = 0
    error.value = ''
    try {
      await scanDocumentChanges(
        docA,
        docB,
        ({ page, total, changed }) => {
          if (request !== scanRequest) return
          if (changed) changedPages.value.push(page)
          scanProgress.value = Math.round((page / total) * 100)
        },
        () => request !== scanRequest,
      )
      if (request === scanRequest) hasScanned.value = true
    } catch (caught) {
      if (request === scanRequest) error.value = getPdfErrorMessage(caught)
    } finally {
      if (request === scanRequest) isScanning.value = false
    }
  }

  function formatTextDiffReport() {
    const header = [
      `--- A: ${fileA.value?.name || 'original.pdf'} (Page ${currentPage.value})`,
      `+++ B: ${fileB.value?.name || 'revised.pdf'} (Page ${currentPage.value})`,
      `@@ +${addedCount.value} / -${removedCount.value} lines @@`,
      '',
    ]
    const body = textDiff.value.map((row) => {
      const prefix = row.type === 'removed' ? '-' : row.type === 'added' ? '+' : ' '
      return `${prefix} ${row.line}`
    })
    return [...header, ...body].join('\n')
  }

  function downloadVisualDiff() {
    if (!diffBlob.value) return
    const nameA = baseFileName(fileA.value)
    const nameB = baseFileName(fileB.value)
    saveAs(diffBlob.value, `${nameA}-vs-${nameB}-p${currentPage.value}-diff.png`)
  }

  function downloadTextDiff() {
    if (!textDiff.value.length) return
    const nameA = baseFileName(fileA.value)
    const nameB = baseFileName(fileB.value)
    const blob = new Blob([formatTextDiffReport()], { type: 'text/plain;charset=utf-8' })
    saveAs(blob, `${nameA}-vs-${nameB}-p${currentPage.value}-diff.txt`)
  }

  async function copyTextDiff() {
    if (!textDiff.value.length) return
    try {
      await navigator.clipboard.writeText(formatTextDiffReport())
      copiedDiff.value = true
      if (copiedTimer) window.clearTimeout(copiedTimer)
      copiedTimer = window.setTimeout(() => {
        copiedDiff.value = false
      }, 2000)
    } catch {
      error.value = 'Could not copy the text diff to clipboard.'
    }
  }

  async function goToPage(pageNumber) {
    if (!maxPages.value || isComparing.value) return
    const target = Math.min(maxPages.value, Math.max(1, pageNumber))
    if (target === currentPage.value) return
    await runCompare(target)
  }

  async function reset() {
    if (copiedTimer) window.clearTimeout(copiedTimer)
    compareRequest += 1
    resetScan()
    clearPageImages()
    const oldA = docA
    const oldB = docB
    docA = null
    docB = null
    fileA.value = null
    fileB.value = null
    pageCountA.value = 0
    pageCountB.value = 0
    currentPage.value = 1
    mode.value = 'side-by-side'
    diffPercent.value = 0
    regionCount.value = 0
    textDiff.value = []
    addedCount.value = 0
    removedCount.value = 0
    copiedDiff.value = false
    isLoading.value = false
    isComparing.value = false
    error.value = ''
    await Promise.all([destroyDoc(oldA), destroyDoc(oldB)])
  }

  return {
    fileA,
    fileB,
    pageCountA,
    pageCountB,
    currentPage,
    mode,
    imageA,
    imageB,
    alignedImageA,
    alignedImageB,
    sizeMismatch,
    diffUrl,
    diffBlob,
    diffPercent,
    regionCount,
    textDiff,
    addedCount,
    removedCount,
    changedPages,
    hasScanned,
    isScanning,
    scanProgress,
    copiedDiff,
    isLoading,
    isComparing,
    error,
    hasBothFiles,
    maxPages,
    nextChangedPage,
    prevChangedPage,
    setFile,
    swapFiles,
    goToPage,
    scanAllPages,
    downloadVisualDiff,
    downloadTextDiff,
    copyTextDiff,
    reset,
  }
})
