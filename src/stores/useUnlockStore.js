import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfUnlock } from '@/composables/usePdfUnlock'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { baseFileName, validatePdfFile } from '@/utils/file'

export const useUnlockStore = defineStore('unlock', () => {
  const file = ref(null)
  const status = ref('')
  const password = ref('')
  const verified = ref(false)
  const dpi = ref(200)
  const pageCount = ref(0)
  const preview = ref('')
  const isLoading = ref(false)
  const isVerifying = ref(false)
  const isProcessing = ref(false)
  const progress = ref(0)
  const error = ref('')
  const { inspectPdf, verifyPassword, unlockPdf } = usePdfUnlock()

  const hasFile = computed(() => Boolean(file.value))
  const canProcess = computed(
    () =>
      hasFile.value &&
      !isLoading.value &&
      !isVerifying.value &&
      !isProcessing.value &&
      (status.value !== 'needs-password' || verified.value),
  )

  function setPreview(url) {
    if (preview.value.startsWith('blob:')) URL.revokeObjectURL(preview.value)
    preview.value = url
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
    try {
      const info = await inspectPdf(candidate)
      status.value = info.status
      pageCount.value = info.pageCount
      setPreview(info.preview)
      verified.value = info.status !== 'needs-password'
    } catch (caught) {
      reset()
      error.value = caught?.message || 'Could not inspect this PDF file.'
    } finally {
      isLoading.value = false
    }
  }

  async function submitPassword() {
    if (!file.value || !password.value || isVerifying.value) return
    error.value = ''
    isVerifying.value = true
    try {
      const result = await verifyPassword(file.value, password.value)
      pageCount.value = result.pageCount
      setPreview(result.preview)
      verified.value = true
    } catch (caught) {
      verified.value = false
      error.value = caught?.message || 'Incorrect password.'
    } finally {
      isVerifying.value = false
    }
  }

  async function process() {
    if (!canProcess.value) return
    error.value = ''
    isProcessing.value = true
    progress.value = 0
    try {
      const { blob } = await unlockPdf(
        file.value,
        { password: password.value, status: status.value, dpi: dpi.value },
        (value) => {
          progress.value = value
        },
      )
      const filename = `${baseFileName(file.value)}-unlocked.pdf`
      saveAs(blob, filename)
      useHandoffStore().setOutput(blob, filename, 'unlock')
    } catch (caught) {
      error.value = caught?.message || 'Could not unlock this PDF.'
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    setPreview('')
    file.value = null
    status.value = ''
    password.value = ''
    verified.value = false
    dpi.value = 200
    pageCount.value = 0
    isLoading.value = false
    isVerifying.value = false
    isProcessing.value = false
    progress.value = 0
    error.value = ''
  }

  return {
    file,
    status,
    password,
    verified,
    dpi,
    pageCount,
    preview,
    isLoading,
    isVerifying,
    isProcessing,
    progress,
    error,
    hasFile,
    canProcess,
    addFile,
    submitPassword,
    process,
    reset,
  }
})
