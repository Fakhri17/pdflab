<script setup>
import { ref } from 'vue'
import { FileUp } from '@lucide/vue'

const props = defineProps({
  multiple: { type: Boolean, default: true },
  accept: { type: String, default: 'application/pdf,.pdf' },
  dropLabel: { type: String, default: 'Taruh file PDF di sini' },
  uploadLabel: { type: String, default: 'Pilih file PDF' },
  hint: { type: String, default: 'Maksimal 20 MB per file' },
})

const emit = defineEmits(['files'])
const input = ref(null)
const isDragging = ref(false)
const dragDepth = ref(0)

function emitFiles(fileList) {
  const files = Array.from(fileList || [])
  if (files.length) emit('files', files)
  if (input.value) input.value.value = ''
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
</script>

<template>
  <div
    class="group relative cursor-pointer overflow-hidden rounded-md border border-dashed bg-sheet px-6 py-12 text-center transition-colors sm:py-16"
    :class="isDragging ? 'border-accent bg-accent/5' : 'border-muted/50 hover:border-ink'"
    @click="input?.click()"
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
      class="hidden"
      @change="emitFiles($event.target.files)"
    />
    <h2 class="font-display text-3xl leading-tight text-ink">{{ props.dropLabel }}</h2>
    <p class="mt-1 text-sm text-muted">
      atau klik untuk pilih {{ props.multiple ? 'satu atau beberapa file' : 'file' }}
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
