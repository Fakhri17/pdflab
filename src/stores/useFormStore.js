import { computed, reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { saveAs } from 'file-saver'
import { usePdfForm } from '@/composables/usePdfForm'
import { usePdfRender } from '@/composables/usePdfRender'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { baseFileName, getPdfErrorMessage, validatePdfFile } from '@/utils/file'

export const useFormStore = defineStore('form', () => {
  const file = ref(null)
  const fields = ref([])
  const values = reactive({})
  const savedValuesSnapshot = ref('')
  const flatten = ref(true)
  const pageCount = ref(0)
  const currentPage = ref(1)
  const preview = ref('')
  const isLoading = ref(false)
  const isRenderingPreview = ref(false)
  const isProcessing = ref(false)
  const error = ref('')
  const previewError = ref('')
  const { readForm, fillForm } = usePdfForm()
  const { renderPage } = usePdfRender()
  let previewTimer = null
  let previewRequest = 0

  const hasFile = computed(() => Boolean(file.value))
  const hasFields = computed(() => fields.value.length > 0)
  const hasUnsavedChanges = computed(
    () => hasFields.value && JSON.stringify(values) !== savedValuesSnapshot.value,
  )

  function setPreview(url) {
    if (preview.value.startsWith('blob:')) URL.revokeObjectURL(preview.value)
    preview.value = url
  }

  function clearValues() {
    Object.keys(values).forEach((key) => delete values[key])
  }

  async function renderCurrentPreview() {
    if (!file.value || isLoading.value) return
    const request = ++previewRequest
    isRenderingPreview.value = true
    try {
      const source = hasFields.value
        ? await fillForm(file.value, { ...values }, { flatten: true })
        : file.value
      const result = await renderPage(source, currentPage.value, 820)
      if (request !== previewRequest) {
        URL.revokeObjectURL(result.image)
        return
      }
      setPreview(result.image)
      pageCount.value = result.pageCount
      previewError.value = ''
    } catch (caught) {
      if (request === previewRequest) previewError.value = getPdfErrorMessage(caught)
    } finally {
      if (request === previewRequest) isRenderingPreview.value = false
    }
  }

  function schedulePreview(delay = 320) {
    if (previewTimer) window.clearTimeout(previewTimer)
    previewTimer = window.setTimeout(renderCurrentPreview, delay)
  }

  watch(values, () => schedulePreview(320), { deep: true })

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
      const [formFields, initialPreview] = await Promise.all([
        readForm(candidate),
        renderPage(candidate, 1, 820),
      ])
      fields.value = formFields
      formFields.forEach((field) => {
        if (field.type === 'list') {
          values[field.name] = field.multiple ? [...field.value] : field.value[0] || ''
        } else {
          values[field.name] = field.value
        }
      })
      pageCount.value = initialPreview.pageCount
      currentPage.value = 1
      savedValuesSnapshot.value = JSON.stringify(values)
      setPreview(initialPreview.image)
    } catch (caught) {
      reset()
      error.value = getPdfErrorMessage(caught)
    } finally {
      isLoading.value = false
    }
  }

  function goToPage(pageNumber) {
    if (!pageCount.value) return
    const target = Math.min(pageCount.value, Math.max(1, pageNumber))
    if (target === currentPage.value) return
    currentPage.value = target
    schedulePreview(0)
  }

  async function process() {
    if (!hasFields.value || isProcessing.value) return
    error.value = ''
    isProcessing.value = true
    try {
      const blob = await fillForm(file.value, { ...values }, { flatten: flatten.value })
      const filename = `${baseFileName(file.value)}-filled.pdf`
      saveAs(blob, filename)
      savedValuesSnapshot.value = JSON.stringify(values)
      useHandoffStore().setOutput(blob, filename, 'forms')
    } catch (caught) {
      error.value = getPdfErrorMessage(caught)
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    if (previewTimer) window.clearTimeout(previewTimer)
    previewRequest += 1
    setPreview('')
    file.value = null
    fields.value = []
    clearValues()
    savedValuesSnapshot.value = ''
    flatten.value = true
    pageCount.value = 0
    currentPage.value = 1
    isLoading.value = false
    isRenderingPreview.value = false
    isProcessing.value = false
    error.value = ''
    previewError.value = ''
  }

  return {
    file,
    fields,
    values,
    flatten,
    pageCount,
    currentPage,
    preview,
    isLoading,
    isRenderingPreview,
    isProcessing,
    error,
    previewError,
    hasFile,
    hasFields,
    hasUnsavedChanges,
    addFile,
    goToPage,
    process,
    reset,
  }
})
