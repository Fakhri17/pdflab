import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import JSZip from 'jszip'
import { usePdfRender } from '@/composables/usePdfRender'
import { usePdfToImage } from '@/composables/usePdfToImage'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'
import { selectedPageList } from '@/utils/pageRange'

export const usePdfToImageStore = defineStore('pdf-to-image', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const currentPage = ref(1)
  const preview = ref('')
  const isLoading = ref(false)
  const isRendering = ref(false)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const options = reactive({ format: 'jpg', dpi: 150, quality: 92, pages: '' })
  const { openPdf, renderLoadedPage } = usePdfRender()
  const { convertPdfToImages } = usePdfToImage()
  let activePdf = null
  let fileLoadRequest = 0
  let renderRequest = 0

  const hasFile = computed(() => Boolean(file.value))
  const selectedPages = computed(() => selectedPageList(options.pages, pageCount.value))
  const canProcess = computed(
    () => hasFile.value && !isLoading.value && !isProcessing.value && selectedPages.value.length > 0,
  )

  function setPreview(url) {
    if (preview.value.startsWith('blob:')) URL.revokeObjectURL(preview.value)
    preview.value = url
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
      const result = await renderLoadedPage(activePdf, pageNumber, 600)
      if (request !== renderRequest) {
        URL.revokeObjectURL(result.image)
        return
      }
      setPreview(result.image)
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
    const target = Math.min(pageCount.value, Math.max(1, pageNumber))
    if (target === currentPage.value) return
    try {
      await showPage(target)
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    }
  }

  async function process() {
    if (!canProcess.value) {
      error.value = 'Page range is not valid.'
      return
    }
    error.value = ''
    isProcessing.value = true
    progress.value = 0
    try {
      const extension =
        options.format === 'png' ? 'png' : options.format === 'webp' ? 'webp' : 'jpg'
      const name = baseFileName(file.value)
      const images = await convertPdfToImages(
        file.value,
        {
          format: options.format,
          dpi: options.dpi,
          quality: options.quality,
          pages: selectedPages.value,
        },
        (value) => {
          progress.value = value * 0.9
        },
      )
      if (images.length === 1) {
        saveAs(images[0].blob, `${name}-${images[0].pageNumber}.${extension}`)
      } else {
        const zip = new JSZip()
        images.forEach(({ pageNumber, blob }) =>
          zip.file(`${name}-${pageNumber}.${extension}`, blob),
        )
        saveAs(await zip.generateAsync({ type: 'blob' }), `${name}-images.zip`)
      }
      progress.value = 100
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
    setPreview('')
    file.value = null
    pageCount.value = 0
    currentPage.value = 1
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
    preview,
    isLoading,
    isRendering,
    isProcessing,
    progress,
    error,
    options,
    hasFile,
    selectedPages,
    canProcess,
    addFile,
    goToPage,
    process,
    reset,
  }
})
