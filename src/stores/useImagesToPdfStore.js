import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { useImagesToPdf } from '@/composables/useImagesToPdf'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { createId } from '@/utils/format'
import { MAX_FILE_SIZE } from '@/utils/file'

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif']
const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.avif']

function isSupportedImage(file) {
  const name = file.name.toLowerCase()
  return (
    IMAGE_TYPES.includes(file.type) ||
    IMAGE_EXTENSIONS.some((extension) => name.endsWith(extension))
  )
}

function detectMime(file) {
  const name = file.name.toLowerCase()
  if (file.type === 'image/png' || name.endsWith('.png')) return 'image/png'
  if (file.type === 'image/jpeg' || name.endsWith('.jpg') || name.endsWith('.jpeg')) {
    return 'image/jpeg'
  }
  if (file.type === 'image/webp' || name.endsWith('.webp')) return 'image/webp'
  return 'image/avif'
}

export const useImagesToPdfStore = defineStore('imagesToPdf', () => {
  const files = ref([])
  const pageSize = ref('fit')
  const orientation = ref('auto')
  const marginMm = ref(12)
  const isProcessing = ref(false)
  const processProgress = ref(0)
  const error = ref('')
  const outputName = ref('images-to-pdf.pdf')
  const { getImageDimensions, createPdf } = useImagesToPdf()

  const hasFiles = computed(() => files.value.length > 0)
  const readyFiles = computed(() => files.value.filter((file) => file.status === 'ready'))
  const hasLoadingFiles = computed(() => files.value.some((file) => file.status === 'loading'))
  const canGenerate = computed(() => readyFiles.value.length > 0 && !hasLoadingFiles.value)

  async function addFiles(fileList) {
    error.value = ''
    const incoming = [...(fileList || [])]
    const invalid = incoming.find((file) => !isSupportedImage(file))
    const oversized = incoming.find((file) => file.size > MAX_FILE_SIZE)
    if (invalid) {
      error.value = `${invalid.name} is not a supported image. Use PNG, JPG, WebP, or AVIF.`
    } else if (oversized) {
      error.value = `${oversized.name} exceeds the 20 MB size limit.`
    }

    for (const file of incoming.filter(
      (item) => isSupportedImage(item) && item.size <= MAX_FILE_SIZE,
    )) {
      const entry = reactive({
        id: createId(),
        file,
        name: file.name,
        size: file.size,
        mime: detectMime(file),
        thumbnail: URL.createObjectURL(file),
        width: 0,
        height: 0,
        rotation: 0,
        status: 'loading',
        error: '',
      })
      files.value.push(entry)
      try {
        const dimensions = await getImageDimensions(file)
        entry.width = dimensions.width
        entry.height = dimensions.height
        entry.status = 'ready'
      } catch {
        entry.status = 'error'
        entry.error = 'Could not read the image, or the file is damaged.'
        error.value = `${entry.name}: ${entry.error}`
      }
    }
  }

  function rotateFile(id) {
    const entry = files.value.find((file) => file.id === id)
    if (entry) entry.rotation = (entry.rotation + 90) % 360
  }

  function rotateAll() {
    files.value.forEach((entry) => {
      entry.rotation = (entry.rotation + 90) % 360
    })
  }

  function removeFile(id) {
    const entry = files.value.find((file) => file.id === id)
    if (entry?.thumbnail) URL.revokeObjectURL(entry.thumbnail)
    files.value = files.value.filter((file) => file.id !== id)
  }

  function setOutputName(value) {
    const normalized = String(value || '')
      .trim()
      .replace(/\.pdf$/i, '')
    outputName.value = `${normalized || 'images-to-pdf'}.pdf`
  }

  async function generatePdf() {
    if (!canGenerate.value || isProcessing.value) return
    error.value = ''
    isProcessing.value = true
    processProgress.value = 0
    try {
      const blob = await createPdf(
        readyFiles.value,
        { pageSize: pageSize.value, orientation: orientation.value, marginMm: marginMm.value },
        (progress) => {
          processProgress.value = progress
        },
      )
      saveAs(blob, outputName.value)
      useHandoffStore().setOutput(blob, outputName.value, 'images-to-pdf')
    } catch {
      error.value = 'Could not create the PDF. Make sure all images are valid and try again.'
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    files.value.forEach((entry) => URL.revokeObjectURL(entry.thumbnail))
    files.value = []
    error.value = ''
    isProcessing.value = false
    processProgress.value = 0
    outputName.value = 'images-to-pdf.pdf'
    pageSize.value = 'fit'
    orientation.value = 'auto'
    marginMm.value = 12
  }

  return {
    files,
    pageSize,
    orientation,
    marginMm,
    hasFiles,
    readyFiles,
    hasLoadingFiles,
    canGenerate,
    isProcessing,
    processProgress,
    error,
    outputName,
    addFiles,
    rotateFile,
    rotateAll,
    removeFile,
    setOutputName,
    generatePdf,
    reset,
  }
})
