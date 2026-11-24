import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfForm } from '@/composables/usePdfForm'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'

export const useFormStore = defineStore('form', () => {
  const file = ref(null)
  const fields = ref([])
  const values = reactive({})
  const flatten = ref(true)
  const isLoading = ref(false)
  const isProcessing = ref(false)
  const error = ref('')
  const { readForm, fillForm } = usePdfForm()

  const hasFile = computed(() => Boolean(file.value))
  const hasFields = computed(() => fields.value.length > 0)

  function clearValues() {
    Object.keys(values).forEach((key) => delete values[key])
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
      fields.value = await readForm(candidate)
      fields.value.forEach((field) => {
        if (field.type === 'list') {
          values[field.name] = field.multiple ? [...field.value] : field.value[0] || ''
        } else {
          values[field.name] = field.value
        }
      })
    } catch (caught) {
      reset()
      error.value = getPdfErrorMessage(caught)
    } finally {
      isLoading.value = false
    }
  }

  async function process() {
    if (!hasFields.value || isProcessing.value) return
    error.value = ''
    isProcessing.value = true
    try {
      const blob = await fillForm(file.value, { ...values }, { flatten: flatten.value })
      saveAs(blob, `${baseFileName(file.value)}-filled.pdf`)
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    file.value = null
    fields.value = []
    clearValues()
    flatten.value = true
    isLoading.value = false
    isProcessing.value = false
    error.value = ''
  }

  return {
    file,
    fields,
    values,
    flatten,
    isLoading,
    isProcessing,
    error,
    hasFile,
    hasFields,
    addFile,
    process,
    reset,
  }
})
