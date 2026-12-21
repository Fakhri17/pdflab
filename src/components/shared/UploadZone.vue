<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { FileUp } from '@lucide/vue'
import { useHandoffStore } from '@/stores/useHandoffStore'
import { isPdfFile } from '@/utils/file'

const props = defineProps({
  multiple: { type: Boolean, default: true },
  accept: { type: String, default: 'application/pdf,.pdf' },
  dropLabel: { type: String, default: 'Drop PDF files here' },
  uploadLabel: { type: String, default: 'Choose PDF file' },
  hint: { type: String, default: 'Max 20 MB per file' },
  enablePaste: { type: Boolean, default: true },
})

const emit = defineEmits(['files'])
const handoff = useHandoffStore()
const input = ref(null)
const isDragging = ref(false)
const dragDepth = ref(0)

function matchesAccept(file) {
  const tokens = props.accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
  if (!tokens.length) return true
  const type = (file.type || '').toLowerCase()
  const name = (file.name || '').toLowerCase()
  return tokens.some((token) => {
    if (token.startsWith('.')) return name.endsWith(token)
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1))
    return type === token
  })
}

function emitFiles(fileList) {
  const files = Array.from(fileList || [])
  if (files.length) {
    const firstPdf = files.find((file) => isPdfFile(file))
    if (firstPdf) handoff.setLastAttemptedPdf(firstPdf)
    emit('files', props.multiple ? files : [files[0]])
  }
  if (input.value) input.value.value = ''
}

function openPicker() {
  input.value?.click()
}

function onDragEnter(event) {
  if (!Array.from(event.dataTransfer?.types || []).includes('Files')) return
  dragDepth.value += 1
  isDragging.value = true
}

function onDragLeave() {
  dragDepth.value = Math.max(0, dragDepth.value - 1)
  if (!dragDepth.value) isDragging.value = false
}

function onDrop(event) {
  dragDepth.value = 0
  isDragging.value = false
  emitFiles(event.dataTransfer?.files)
}

function handlePaste(event) {
  if (!props.enablePaste) return
  const target = event.target
  if (
    target &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
  ) {
    return
  }
  const pasted = Array.from(event.clipboardData?.files || []).filter(matchesAccept)
  if (!pasted.length) return
  event.preventDefault()
  emitFiles(pasted)
}

onMounted(() => window.addEventListener('paste', handlePaste))
onUnmounted(() => window.removeEventListener('paste', handlePaste))
</script>

<template>
  <div
    role="button"
    tabindex="0"
    :aria-label="props.uploadLabel"
    class="group relative cursor-pointer overflow-hidden rounded-md border border-dashed bg-sheet px-6 py-12 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:py-16"
    :class="isDragging ? 'border-accent bg-accent/5' : 'border-muted/50 hover:border-ink'"
    @click="openPicker"
    @keydown.enter.prevent="openPicker"
    @keydown.space.prevent="openPicker"
    @dragenter.prevent="onDragEnter"
    @dragover.prevent
    @dragleave.prevent="onDragLeave"
    @drop.prevent.stop="onDrop"
  >
    <input
      ref="input"
      type="file"
      :accept="props.accept"
      :multiple="props.multiple"
      tabindex="-1"
      class="hidden"
      @change="emitFiles($event.target.files)"
    />
    <h2 class="font-display text-3xl leading-tight text-ink">{{ props.dropLabel }}</h2>
    <p class="mt-1 text-sm text-muted">
      or click to choose {{ props.multiple ? 'one or more files' : 'a file' }}
    </p>
    <span
      class="mt-6 inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-colors group-hover:bg-accent"
    >
      <FileUp :size="17" /> {{ props.uploadLabel }}
    </span>
    <p class="mt-5 font-mono text-xs text-muted">
      {{ props.hint }}
    </p>
  </div>
</template>
