import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { usePdfCompare } from '@/composables/usePdfCompare'
import { getPdfErrorMessage, validatePdfFile } from '@/utils/file'

export const useCompareStore = defineStore('compare', () => {
  const fileA = ref(null)
  const fileB = ref(null)
  const pageCountA = ref(0)
  const pageCountB = ref(0)
  const currentPage = ref(1)
  const mode = ref('side-by-side')
  const imageA = ref('')
  const imageB = ref('')
  const diffUrl = ref('')
  const diffPercent = ref(0)
  const regionCount = ref(0)
  const textDiff = ref([])
  const addedCount = ref(0)
  const removedCount = ref(0)
  const isLoading = ref(false)
  const isComparing = ref(false)
  const error = ref('')

  const { openCompareDocument, comparePage } = usePdfCompare()
  let docA = null
  let docB = null
  let compareRequest = 0

  const hasBothFiles = computed(() => Boolean(fileA.value && fileB.value))
  const maxPages = computed(() => Math.max(pageCountA.value, pageCountB.value))

  function revoke(url) {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
  }

  function clearPageImages() {
    revoke(imageA.value)
    revoke(imageB.value)
    revoke(diffUrl.value)
    imageA.value = ''
    imageB.value = ''
    diffUrl.value = ''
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
        revoke(result.imageA)
        revoke(result.imageB)
        revoke(result.diffUrl)
        return
      }
      clearPageImages()
      imageA.value = result.imageA
      imageB.value = result.imageB
      diffUrl.value = result.diffUrl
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

  async function goToPage(pageNumber) {
    if (!maxPages.value || isComparing.value) return
    const target = Math.min(maxPages.value, Math.max(1, pageNumber))
    if (target === currentPage.value) return
    await runCompare(target)
  }

  async function reset() {
    compareRequest += 1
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
    diffUrl,
    diffPercent,
    regionCount,
    textDiff,
    addedCount,
    removedCount,
    isLoading,
    isComparing,
    error,
    hasBothFiles,
    maxPages,
    setFile,
    swapFiles,
    goToPage,
    reset,
  }
})
