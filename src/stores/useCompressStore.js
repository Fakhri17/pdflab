import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import JSZip from 'jszip'
import { usePdfCompress } from '@/composables/usePdfCompress'
import { createId } from '@/utils/format'

export const COMPRESS_LEVELS = {
  low: {
    label: 'Low',
    description: 'Kualitas tinggi · penurunan minimal',
    detail: 'Gambar maks 2400 px · JPEG 85%',
    settings: { quality: 0.85, maxImageSize: 2400, rasterScale: 2, rasterize: false },
  },
  medium: {
    label: 'Medium',
    description: 'Seimbang antara kualitas dan ukuran',
    detail: 'Gambar maks 1600 px · JPEG 70%',
    settings: { quality: 0.7, maxImageSize: 1600, rasterScale: 1.5, rasterize: false },
  },
  high: {
    label: 'High',
    description: 'Ukuran paling kecil',
    detail: 'Gambar maks 1100 px · JPEG 50% · halaman bisa dirender jadi gambar',
    settings: { quality: 0.5, maxImageSize: 1100, rasterScale: 1.25, rasterize: true },
  },
}

export const useCompressStore = defineStore('compress', () => {
  const files = ref([])
  const level = ref('medium')
  const isProcessing = ref(false)
  const processProgress = ref(0)
  const currentFileName = ref('')
  const error = ref('')
  const { compressPdf } = usePdfCompress()

  const hasFiles = computed(() => files.value.length > 0)
  const readyFiles = computed(() => files.value.filter((entry) => entry.status === 'ready'))
  const pendingFiles = computed(() =>
    files.value.filter((entry) => entry.status === 'queued' || entry.processedLevel !== level.value),
  )
  const canCompress = computed(() => pendingFiles.value.length > 0 && !isProcessing.value)
  const isRecompress = computed(() => pendingFiles.value.some((entry) => entry.processedLevel))
  const completedFiles = computed(() => files.value.filter((entry) => entry.status === 'done'))
  const summary = computed(() => {
    const originalSize = completedFiles.value.reduce((total, entry) => total + entry.size, 0)
    const resultSize = completedFiles.value.reduce((total, entry) => total + entry.result.size, 0)
    const saved = originalSize - resultSize
    return {
      originalSize,
      resultSize,
      saved,
      percent: originalSize ? Math.round((saved / originalSize) * 100) : 0,
    }
  })

  function addFiles(fileList) {
    error.value = ''
    const incoming = [...(fileList || [])]
    const invalid = incoming.find(
      (file) => file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf'),
    )
    if (invalid) error.value = `${invalid.name} bukan file PDF. Hanya file .pdf yang dapat diproses.`

    incoming
      .filter(
        (file) =>
          (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) && file.size > 0,
      )
      .forEach((file) => {
        files.value.push(
          reactive({
            id: createId(),
            file,
            name: file.name,
            size: file.size,
            status: 'queued',
            progress: 0,
            stage: null,
            processedLevel: null,
            result: null,
            error: '',
            warning: file.size > 50 * 1024 * 1024 ? 'File di atas 50 MB dapat membutuhkan waktu dan memori lebih besar.' : '',
          }),
        )
      })
  }

  function removeFile(id) {
    files.value = files.value.filter((entry) => entry.id !== id)
  }

  function getErrorMessage(caught) {
    const message = caught?.message || ''
    if (/password|encrypted/i.test(message)) return 'PDF diproteksi password dan tidak dapat diproses.'
    if (/invalid|corrupt|format|PDF/i.test(message)) return 'File PDF corrupt atau formatnya tidak valid.'
    return 'File tidak dapat dikompres. Pastikan PDF tidak corrupt atau diproteksi password.'
  }

  async function processCompress() {
    if (!canCompress.value || isProcessing.value) return
    error.value = ''
    isProcessing.value = true
    processProgress.value = 0

    try {
      const currentLevel = level.value
      const { settings } = COMPRESS_LEVELS[currentLevel]
      const targets = [...pendingFiles.value]
      for (const [index, entry] of targets.entries()) {
        currentFileName.value = entry.name
        entry.status = 'processing'
        entry.progress = 0
        entry.result = null
        entry.error = ''
        try {
          const result = await compressPdf(entry.file, settings, (done, total, stage) => {
            entry.progress = (done / total) * 100
            entry.stage = stage
            processProgress.value = ((index + done / total) / targets.length) * 100
          })
          entry.result = { ...result, size: result.blob.size, level: currentLevel }
          entry.status = 'done'
          entry.progress = 100
        } catch (caught) {
          entry.status = 'error'
          entry.error = getErrorMessage(caught)
          error.value = `${entry.name}: ${entry.error}`
        } finally {
          entry.stage = null
          entry.processedLevel = currentLevel
        }
      }
      processProgress.value = 100
    } finally {
      currentFileName.value = ''
      isProcessing.value = false
    }
  }

  function downloadResult(entry) {
    if (entry?.result?.blob) saveAs(entry.result.blob, `compressed-${entry.name}`)
  }

  async function downloadAll() {
    if (!completedFiles.value.length) return
    if (completedFiles.value.length === 1) {
      downloadResult(completedFiles.value[0])
      return
    }
    const zip = new JSZip()
    completedFiles.value.forEach((entry) => zip.file(`compressed-${entry.name}`, entry.result.blob))
    const blob = await zip.generateAsync({ type: 'blob' })
    saveAs(blob, 'compressed-pdfs.zip')
  }

  function reset() {
    files.value = []
    level.value = 'medium'
    isProcessing.value = false
    processProgress.value = 0
    currentFileName.value = ''
    error.value = ''
  }

  return {
    files,
    level,
    isProcessing,
    processProgress,
    currentFileName,
    error,
    hasFiles,
    readyFiles,
    completedFiles,
    pendingFiles,
    canCompress,
    isRecompress,
    summary,
    addFiles,
    removeFile,
    processCompress,
    downloadResult,
    downloadAll,
    reset,
  }
})
