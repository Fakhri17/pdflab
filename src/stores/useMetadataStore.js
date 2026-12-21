import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { METADATA_FIELDS, usePdfMetadata } from '@/composables/usePdfMetadata'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'

const emptyFields = () =>
  Object.fromEntries(Object.keys(METADATA_FIELDS).map((field) => [field, '']))

export const useMetadataStore = defineStore('metadata', () => {
  const file = ref(null)
  const pageCount = ref(0)
  const fields = reactive(emptyFields())
  const createdAt = ref(null)
  const modifiedAt = ref(null)
  const removeDates = ref(false)
  const isLoading = ref(false)
  const isProcessing = ref(false)
  const error = ref('')
  const { readMetadata, writeMetadata } = usePdfMetadata()

  const hasFile = computed(() => Boolean(file.value))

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
      const result = await readMetadata(candidate)
      Object.assign(fields, result.fields)
      pageCount.value = result.pageCount
      createdAt.value = result.createdAt
      modifiedAt.value = result.modifiedAt
    } catch (caught) {
      reset()
      error.value = getPdfErrorMessage(caught)
    } finally {
      isLoading.value = false
    }
  }

  function clearAll() {
    Object.assign(fields, emptyFields())
    removeDates.value = true
  }

  async function process() {
    if (!file.value || isProcessing.value) return
    error.value = ''
    isProcessing.value = true
    try {
      const blob = await writeMetadata(file.value, fields, { removeDates: removeDates.value })
      const filename = `${baseFileName(file.value)}-edited.pdf`
      saveAs(blob, filename)
      useHandoffStore().setOutput(blob, filename, 'metadata')
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    file.value = null
    pageCount.value = 0
    Object.assign(fields, emptyFields())
    createdAt.value = null
    modifiedAt.value = null
    removeDates.value = false
    isLoading.value = false
    isProcessing.value = false
    error.value = ''
  }

  return {
    file,
    pageCount,
    fields,
    createdAt,
    modifiedAt,
    removeDates,
    isLoading,
    isProcessing,
    error,
    hasFile,
    addFile,
    clearAll,
    process,
    reset,
  }
})
