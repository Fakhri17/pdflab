<script setup>
import { ref } from 'vue'
import { FileUp, UploadCloud } from '@lucide/vue'

const props = defineProps({
  multiple: { type: Boolean, default: true },
  accept: { type: String, default: 'application/pdf,.pdf' },
  dropLabel: { type: String, default: 'Tarik dan lepas file PDF di sini' },
  uploadLabel: { type: String, default: 'Pilih file PDF' },
  hint: { type: String, default: 'Maksimal 20 MB per file · 100% client-side · File tidak pernah meninggalkan perangkat Anda' },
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
    class="group relative cursor-pointer overflow-hidden rounded-3xl border-2 border-dashed border-slate-300 bg-white p-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30 sm:p-12"
    :class="{ 'border-indigo-500 bg-indigo-50': isDragging }"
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
    <div
      class="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 transition group-hover:scale-105"
    >
      <UploadCloud :size="30" stroke-width="1.7" />
    </div>
    <h2 class="text-lg font-semibold text-slate-900">{{ props.dropLabel }}</h2>
    <p class="mt-2 text-sm text-slate-500">
      atau klik untuk memilih {{ props.multiple ? 'beberapa file sekaligus' : 'satu file' }}
    </p>
    <span
      class="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white"
    >
      <FileUp :size="17" /> {{ props.uploadLabel }}
    </span>
    <p class="mt-5 text-xs text-slate-400">
      {{ props.hint }}
    </p>
  </div>
</template>
