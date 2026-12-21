import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfSign } from '@/composables/usePdfSign'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { blobToDataUrl, dataUrlToBlob } from '@/features/sign/utils/signatureRender'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'
import { createId } from '@/utils/format'
import { selectedPageList } from '@/utils/pageRange'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const MIN_WIDTH = 0.04
const SAVED_SIGNATURES_KEY = 'pdflab:saved-signatures'
const MAX_SAVED_SIGNATURES = 6

function loadSavedSignatures() {
  try {
    const raw = window.localStorage.getItem(SAVED_SIGNATURES_KEY)
    const parsed = JSON.parse(raw || '[]')
    return Array.isArray(parsed)
      ? parsed.filter((item) => item?.id && item?.dataUrl && item?.width && item?.height)
      : []
  } catch {
    return []
  }
}

function persistSavedSignatures(items) {
  try {
    window.localStorage.setItem(SAVED_SIGNATURES_KEY, JSON.stringify(items))
  } catch {
    // Ignore storage quota errors in private browsing modes.
  }
}

export const useSignStore = defineStore('sign', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const currentPage = ref(1)
  const pageImage = ref('')
  const pageSize = ref({ width: 1, height: 1 })
  const lastSignature = ref(null)
  const savedSignatures = ref(loadSavedSignatures())
  const placements = ref([])
  const selectedId = ref(null)
  const hasUnsavedChanges = ref(false)
  const isLoading = ref(false)
  const isRendering = ref(false)
  const isProcessing = ref(false)
  const error = ref('')
  const { openPdf, renderLoadedPage } = usePdfRender()
  const { signPdf } = usePdfSign()
  const imageUrls = new Set()
  let activePdf = null
  let fileLoadRequest = 0
  let renderRequest = 0

  const hasFile = computed(() => Boolean(file.value))
  const pagePlacements = computed(() =>
    placements.value.filter((placement) => placement.page === currentPage.value),
  )
  const selected = computed(() => placements.value.find((item) => item.id === selectedId.value))
  const canProcess = computed(
    () => hasFile.value && placements.value.length > 0 && !isProcessing.value,
  )

  function revoke(url) {
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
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
      const result = await renderLoadedPage(activePdf, pageNumber, 900)
      if (request !== renderRequest) {
        revoke(result.image)
        return
      }
      revoke(pageImage.value)
      pageImage.value = result.image
      pageSize.value = { width: result.width, height: result.height }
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
    const target = clamp(pageNumber, 1, pageCount.value)
    if (target === currentPage.value || isRendering.value) return
    selectedId.value = null
    try {
      await showPage(target)
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    }
  }

  function createImage({ blob, type, width, height }) {
    const url = URL.createObjectURL(blob)
    imageUrls.add(url)
    return { blob, type, width, height, url }
  }

  function heightFraction(placement, width) {
    const { width: pageWidth, height: pageHeight } = pageSize.value
    return (width * placement.image.height * pageWidth) / (placement.image.width * pageHeight)
  }

  function updatePlacement(id, patch) {
    const placement = placements.value.find((item) => item.id === id)
    if (!placement) return
    if ('width' in patch) {
      const maxWidth = Math.min(1 - placement.x, (1 - placement.y) / heightFraction(placement, 1))
      placement.width = clamp(patch.width, MIN_WIDTH, Math.max(MIN_WIDTH, maxWidth))
    }
    placement.x = clamp(patch.x ?? placement.x, 0, Math.max(0, 1 - placement.width))
    placement.y = clamp(
      patch.y ?? placement.y,
      0,
      Math.max(0, 1 - heightFraction(placement, placement.width)),
    )
    hasUnsavedChanges.value = true
  }

  function place(image, rect) {
    const placement = {
      id: createId(),
      page: currentPage.value,
      image,
      x: rect?.x ?? 0.35,
      y: rect?.y ?? 0.4,
      width: rect?.width ?? 0.3,
    }
    placements.value.push(placement)
    if (!rect) updatePlacement(placement.id, { width: placement.width })
    selectedId.value = placement.id
    lastSignature.value = image
    hasUnsavedChanges.value = true
    error.value = ''
  }

  function addSignature(source, rect) {
    place(createImage(source), rect)
  }

  function placeLastSignature() {
    if (lastSignature.value) place(lastSignature.value)
  }

  async function saveSelectedSignature() {
    const item = selected.value?.image
    if (!item?.blob) return
    try {
      const dataUrl = await blobToDataUrl(item.blob)
      if (savedSignatures.value.some((saved) => saved.dataUrl === dataUrl)) return
      const next = [
        {
          id: createId(),
          dataUrl,
          type: item.type,
          width: item.width,
          height: item.height,
        },
        ...savedSignatures.value,
      ].slice(0, MAX_SAVED_SIGNATURES)
      savedSignatures.value = next
      persistSavedSignatures(next)
    } catch {
      error.value = 'Could not save signature locally.'
    }
  }

  async function placeSavedSignature(saved) {
    try {
      const blob = await dataUrlToBlob(saved.dataUrl)
      addSignature({ blob, type: saved.type || 'png', width: saved.width, height: saved.height })
    } catch {
      error.value = 'Could not load saved signature.'
    }
  }

  function removeSavedSignature(id) {
    savedSignatures.value = savedSignatures.value.filter((item) => item.id !== id)
    persistSavedSignatures(savedSignatures.value)
  }

  function applySelectedToPages(pageRange) {
    const source = selected.value
    if (!source || pageCount.value <= 1) return 0
    const targets = selectedPageList(pageRange, pageCount.value)
    if (!targets.length) {
      error.value = 'Page range is not valid.'
      return 0
    }
    error.value = ''
    let added = 0
    for (const page of targets) {
      if (page === source.page) continue
      placements.value.push({
        id: createId(),
        page,
        image: source.image,
        x: source.x,
        y: source.y,
        width: source.width,
      })
      added += 1
    }
    if (added > 0) hasUnsavedChanges.value = true
    return added
  }

  function removePlacement(id) {
    placements.value = placements.value.filter((item) => item.id !== id)
    if (selectedId.value === id) selectedId.value = null
    hasUnsavedChanges.value = placements.value.length > 0
  }

  async function process() {
    if (!canProcess.value) return
    error.value = ''
    isProcessing.value = true
    try {
      const blob = await signPdf(file.value, placements.value)
      const filename = `${baseFileName(file.value)}-signed.pdf`
      saveAs(blob, filename)
      hasUnsavedChanges.value = false
      useHandoffStore().setOutput(blob, filename, 'sign')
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
    revoke(pageImage.value)
    imageUrls.forEach(revoke)
    imageUrls.clear()
    file.value = null
    pageCount.value = 0
    currentPage.value = 1
    pageImage.value = ''
    pageSize.value = { width: 1, height: 1 }
    lastSignature.value = null
    placements.value = []
    selectedId.value = null
    hasUnsavedChanges.value = false
    isLoading.value = false
    isRendering.value = false
    isProcessing.value = false
    error.value = ''
  }

  return {
    file,
    pageCount,
    currentPage,
    pageImage,
    lastSignature,
    savedSignatures,
    placements,
    pagePlacements,
    selectedId,
    selected,
    hasUnsavedChanges,
    isLoading,
    isRendering,
    isProcessing,
    error,
    hasFile,
    canProcess,
    addFile,
    goToPage,
    addSignature,
    placeLastSignature,
    saveSelectedSignature,
    placeSavedSignature,
    removeSavedSignature,
    applySelectedToPages,
    updatePlacement,
    removePlacement,
    process,
    reset,
  }
})
