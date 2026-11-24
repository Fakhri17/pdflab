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
  const preview = ref('')
  const isLoading = ref(false)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const options = reactive({ format: 'jpg', dpi: 150, pages: '' })
  const { renderPage } = usePdfRender()
  const { convertPdfToImages } = usePdfToImage()

  const hasFile = computed(() => Boolean(file.value))
  const selectedPages = computed(() => selectedPageList(options.pages, pageCount.value))
  const canProcess = computed(
    () => hasFile.value && !isLoading.value && !isProcessing.value && selectedPages.value.length > 0,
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
    isLoading.value = true
    try {
      const result = await renderPage(candidate, 1, 480)
      preview.value = result.image
      pageCount.value = result.pageCount
    } catch (caught) {
      reset()
      error.value = getPdfErrorMessage(caught)
    } finally {
      isLoading.value = false
    }
  }

  async function process() {
    if (!canProcess.value) {
      error.value = 'Rentang halaman tidak valid.'
      return
    }
    error.value = ''
    isProcessing.value = true
    progress.value = 0
    try {
      const extension = options.format === 'png' ? 'png' : 'jpg'
      const name = baseFileName(file.value)
      const images = await convertPdfToImages(
        file.value,
        { format: options.format, dpi: options.dpi, pages: selectedPages.value },
        (value) => {
          progress.value = value * 0.9
        },
      )
      if (images.length === 1) {
        saveAs(images[0].blob, `${name}-${images[0].pageNumber}.${extension}`)
      } else {
        const zip = new JSZip()
        images.forEach(({ pageNumber, blob }) => zip.file(`${name}-${pageNumber}.${extension}`, blob))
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
    if (preview.value.startsWith('blob:')) URL.revokeObjectURL(preview.value)
    file.value = null
    pageCount.value = 0
    preview.value = ''
    isLoading.value = false
    isProcessing.value = false
    progress.value = 0
    error.value = ''
  }

  return {
    file,
    pageCount,
    preview,
    isLoading,
    isProcessing,
    progress,
    error,
    options,
    hasFile,
    selectedPages,
    canProcess,
    addFile,
    process,
    reset,
  }
})
