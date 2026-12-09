import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfSplit } from '@/composables/usePdfSplit'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { createId } from '@/utils/format'
import { LARGE_FILE_SIZE, MAX_FILE_SIZE } from '@/utils/file'

export const useSplitStore = defineStore('split', () => {
  const files = ref([])
  const orderedPages = ref([])
  const combinedSplitPoints = ref([])
  const isProcessing = ref(false)
  const processProgress = ref(0)
  const error = ref('')
  const splitEveryEnabled = ref(false)
  const splitEveryCount = ref(1)
  const { renderPdf } = usePdfRender()
  const { splitPdfAt, mergePdfs } = usePdfSplit()

  function createPreviewPage(page, fileEntry) {
    return {
      ...page,
      id: createId(),
      file: fileEntry.file,
      fileId: fileEntry.id,
      fileName: fileEntry.name,
      fileIndex: files.value.indexOf(fileEntry),
      zoom: 1,
      rotation: 0,
    }
  }

  const hasFiles = computed(() => files.value.length > 0)
  const readyFiles = computed(() => files.value.filter((item) => item.status === 'ready'))
  const outputCount = computed(() =>
    readyFiles.value.length === files.value.length && orderedPages.value.length
      ? combinedSplitPoints.value.length + 1
      : 0,
  )

  async function addFiles(fileList) {
    error.value = ''
    const incoming = [...fileList]
    const invalid = incoming.find(
      (file) => file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf'),
    )
    const oversized = incoming.find((file) => file.size > MAX_FILE_SIZE)
    if (invalid) {
      error.value = `${invalid.name} is not a PDF. Only .pdf files are supported.`
    } else if (oversized) {
      error.value = `${oversized.name} exceeds the 20 MB size limit.`
    }

    for (const file of incoming.filter(
      (item) =>
        (item.type === 'application/pdf' || item.name.toLowerCase().endsWith('.pdf')) &&
        item.size <= MAX_FILE_SIZE,
    )) {
      const item = {
        id: createId(),
        file,
        name: file.name,
        size: file.size,
        status: 'loading',
        progress: 0,
        pageCount: 0,
        pages: [],
        rangeText: '',
        splitPoints: [],
        error: '',
        warning:
          file.size > LARGE_FILE_SIZE
            ? 'Large file. Preview and export may take longer.'
            : '',
        label: 'Reading file...',
      }
      files.value.push(item)
      const fileEntry = files.value[files.value.length - 1]
      try {
        const result = await renderPdf(
          file,
          (current, total) => {
            fileEntry.progress = (current / total) * 100
            fileEntry.label = `Rendering pages... ${Math.round(fileEntry.progress)}%`
          },
          (phase, pageCount) => {
            if (phase === 'reading') fileEntry.label = 'Reading file...'
            else if (phase === 'parsing') fileEntry.label = 'Loading document...'
            else if (phase === 'rendering') {
              fileEntry.pageCount = pageCount
              fileEntry.rangeText = `1-${pageCount}`
              fileEntry.label = 'Rendering pages... 0%'
            }
          },
          (page) => {
            fileEntry.pages.push(page)
            fileEntry.pages.sort((first, second) => first.number - second.number)
            orderedPages.value.push(createPreviewPage(page, fileEntry))
          },
        )
        fileEntry.pageCount = result.pageCount
        fileEntry.pages = result.pages
        orderedPages.value = [
          ...orderedPages.value.filter((page) => page.fileId !== fileEntry.id),
          ...result.pages.map((page) => createPreviewPage(page, fileEntry)),
        ]
        fileEntry.rangeText = `1-${result.pageCount}`
        fileEntry.splitPoints = []
        fileEntry.status = 'ready'
      } catch (caught) {
        fileEntry.status = 'error'
        fileEntry.progress = 0
        fileEntry.error = getPdfErrorMessage(caught)
        error.value = fileEntry.error
      }
    }

    if (files.value.length && files.value.every((file) => file.status === 'ready')) {
      combinedSplitPoints.value = splitEveryEnabled.value
        ? createSplitPoints(orderedPages.value.length)
        : []
    }
  }

  function getPdfErrorMessage(caught) {
    const message = caught?.message || ''
    if (/worker/i.test(message)) return 'PDF renderer failed to load. Refresh the page and try again.'
    if (/timed out|failed to read|was cancelled/i.test(message)) return message
    if (/password|encrypted/i.test(message))
      return 'This PDF is password-protected and cannot be previewed.'
    if (/invalid|corrupt|format/i.test(message))
      return 'The PDF file is corrupt or its format is not valid.'
    return 'Could not read the file. Make sure the PDF is not corrupt or password-protected.'
  }

  function createSplitPoints(pageCount) {
    const interval = splitEveryEnabled.value ? splitEveryCount.value : 1
    return Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => index + 1).filter(
      (page) => page % interval === 0,
    )
  }

  function updateRange(id, value) {
    const item = files.value.find((file) => file.id === id)
    if (item) item.rangeText = value
  }

  function toggleSplitPoint(id, pageNumber) {
    const item = files.value.find((file) => file.id === id)
    if (!item || pageNumber >= item.pageCount) return

    if (item.splitPoints.includes(pageNumber)) {
      item.splitPoints = item.splitPoints.filter((point) => point !== pageNumber)
    } else {
      item.splitPoints = [...item.splitPoints, pageNumber].sort((first, second) => first - second)
    }
    splitEveryEnabled.value = false
  }

  function toggleCombinedSplitPoint(pagePosition) {
    if (pagePosition < 1 || pagePosition >= orderedPages.value.length) return
    if (combinedSplitPoints.value.includes(pagePosition)) {
      combinedSplitPoints.value = combinedSplitPoints.value.filter(
        (point) => point !== pagePosition,
      )
    } else {
      combinedSplitPoints.value = [...combinedSplitPoints.value, pagePosition].sort(
        (first, second) => first - second,
      )
    }
    splitEveryEnabled.value = false
  }

  function applySplitEvery() {
    if (!splitEveryEnabled.value) return
    combinedSplitPoints.value = createSplitPoints(orderedPages.value.length)
  }

  function setSplitEveryEnabled(value) {
    splitEveryEnabled.value = value
    if (value) applySplitEvery()
    else combinedSplitPoints.value = []
  }

  function setSplitEveryCount(value) {
    splitEveryCount.value = Math.max(1, Math.floor(Number(value) || 1))
    applySplitEvery()
  }

  function revokePreviewUrl(url) {
    if (url && typeof url === 'string' && url.startsWith('blob:')) URL.revokeObjectURL(url)
  }

  function removeFile(id) {
    const removedPages = orderedPages.value.filter((page) => page.fileId === id)
    removedPages.forEach((page) => revokePreviewUrl(page.image))
    files.value = files.value.filter((file) => file.id !== id)
    orderedPages.value = orderedPages.value.filter((page) => page.fileId !== id)
    combinedSplitPoints.value = combinedSplitPoints.value
      .filter((point) => point < orderedPages.value.length)
      .map((point) => point)
    if (!files.value.length) {
      combinedSplitPoints.value = []
      error.value = ''
    }
  }

  function findPageIndex(id) {
    return orderedPages.value.findIndex((page) => page.id === id)
  }

  function zoomPage(id) {
    const page = orderedPages.value.find((item) => item.id === id)
    if (!page) return
    page.zoom = page.zoom >= 1.5 ? 1 : Number((page.zoom + 0.15).toFixed(2))
  }

  function rotatePage(id) {
    const page = orderedPages.value.find((item) => item.id === id)
    if (page) page.rotation = ((page.rotation || 0) + 90) % 360
  }

  function duplicatePage(id) {
    const index = findPageIndex(id)
    if (index < 0) return
    const page = orderedPages.value[index]
    orderedPages.value.splice(index + 1, 0, { ...page, id: createId() })
    combinedSplitPoints.value = combinedSplitPoints.value.map((point) =>
      point > index + 1 ? point + 1 : point,
    )
    const file = files.value.find((item) => item.id === page.fileId)
    if (file) {
      file.pageCount += 1
      file.splitPoints = file.splitPoints.map((point) => (point > index + 1 ? point + 1 : point))
    }
  }

  function removePage(id) {
    const index = findPageIndex(id)
    if (index < 0) return
    const [page] = orderedPages.value.splice(index, 1)
    if (!orderedPages.value.some((item) => item.image === page.image)) {
      revokePreviewUrl(page.image)
    }
    combinedSplitPoints.value = combinedSplitPoints.value
      .filter((point) => point !== index + 1)
      .map((point) => (point > index + 1 ? point - 1 : point))
    const file = files.value.find((item) => item.id === page.fileId)
    if (file) {
      file.pageCount = Math.max(0, file.pageCount - 1)
      file.splitPoints = file.splitPoints
        .filter((point) => point !== index + 1)
        .map((point) => (point > index + 1 ? point - 1 : point))
    }
  }

  async function processSplit() {
    if (!readyFiles.value.length || !orderedPages.value.length || isProcessing.value) return
    error.value = ''
    isProcessing.value = true
    processProgress.value = 0
    const outputs = []

    try {
      if (files.value.length > 1) {
        const mergedBlob = await mergePdfs(orderedPages.value)
        const parts = await splitPdfAt(mergedBlob, combinedSplitPoints.value)
        const firstName = files.value[0].name.replace(/\.pdf$/i, '')
        parts.forEach((part, partIndex) => {
          outputs.push({
            name:
              parts.length === 1
                ? `${firstName}-merged.pdf`
                : `${firstName}-merged-part-${partIndex + 1}.pdf`,
            blob: part.blob,
          })
        })
        processProgress.value = 100
      } else {
        const item = readyFiles.value[0]
        const name = item.name.replace(/\.pdf$/i, '')
        const pageOrder = orderedPages.value
          .filter((page) => page.fileId === item.id)
          .map((page) => ({ number: page.number, rotation: page.rotation || 0 }))
        const parts = await splitPdfAt(item.file, combinedSplitPoints.value, pageOrder)
        parts.forEach((part, partIndex) => {
          outputs.push({
            name: parts.length === 1 ? `${name}-split.pdf` : `${name}-part-${partIndex + 1}.pdf`,
            blob: part.blob,
          })
        })
        processProgress.value = 100
      }

      if (outputs.length === 1) {
        saveAs(outputs[0].blob, outputs[0].name)
        useHandoffStore().setOutput(outputs[0].blob, outputs[0].name, 'split')
      } else {
        const zip = new JSZip()
        outputs.forEach((output) => zip.file(output.name, output.blob))
        saveAs(await zip.generateAsync({ type: 'blob' }), 'pdflab-split-files.zip')
      }
    } catch (caught) {
      error.value = caught?.message || 'Split failed. Double-check the page range.'
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    new Set(orderedPages.value.map((page) => page.image)).forEach(revokePreviewUrl)
    files.value = []
    orderedPages.value = []
    combinedSplitPoints.value = []
    error.value = ''
    isProcessing.value = false
    processProgress.value = 0
    splitEveryEnabled.value = false
    splitEveryCount.value = 1
  }

  return {
    files,
    orderedPages,
    combinedSplitPoints,
    hasFiles,
    error,
    isProcessing,
    processProgress,
    splitEveryEnabled,
    splitEveryCount,
    outputCount,
    addFiles,
    updateRange,
    toggleSplitPoint,
    toggleCombinedSplitPoint,
    setSplitEveryEnabled,
    setSplitEveryCount,
    removeFile,
    zoomPage,
    rotatePage,
    duplicatePage,
    removePage,
    processSplit,
    reset,
  }
})
