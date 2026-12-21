import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { isPdfFile } from '@/utils/file'

export const useHandoffStore = defineStore('handoff', () => {
  const lastOutput = ref(null)
  const pendingFile = ref(null)
  const lastAttemptedPdf = ref(null)

  const hasOutput = computed(() => Boolean(lastOutput.value?.file))

  function toPdfFile(blob, filename) {
    const safeName = /\.pdf$/i.test(filename || '') ? filename : `${filename || 'document'}.pdf`
    return blob instanceof File ? blob : new File([blob], safeName, { type: 'application/pdf' })
  }

  function setLastAttemptedPdf(file) {
    lastAttemptedPdf.value = file && isPdfFile(file) ? file : null
  }

  function setOutput(blob, filename, sourceTool) {
    if (!blob) return
    const file = toPdfFile(blob, filename)
    lastOutput.value = { file, filename: file.name, sourceTool }
  }

  function sendTo(targetPath, router, customFile = null) {
    const file = customFile || lastOutput.value?.file
    if (!file) return
    pendingFile.value = file
    lastOutput.value = null
    router.push(targetPath)
  }

  function consumePending() {
    const file = pendingFile.value
    pendingFile.value = null
    return file
  }

  function clearOutput() {
    lastOutput.value = null
  }

  return {
    lastOutput,
    pendingFile,
    lastAttemptedPdf,
    hasOutput,
    setLastAttemptedPdf,
    setOutput,
    sendTo,
    consumePending,
    clearOutput,
  }
})
