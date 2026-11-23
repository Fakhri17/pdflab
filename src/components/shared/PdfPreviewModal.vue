<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, Loader, RotateCw, Trash2, X } from '@lucide/vue'
import { usePdfRender } from '@/composables/usePdfRender'

const props = defineProps({
  open: Boolean,
  file: { type: Object, default: null },
  page: { type: Number, default: 1 },
  title: { type: String, default: 'Preview PDF' },
  rotation: { type: Number, default: 0 },
  canRotate: { type: Boolean, default: true },
  canDelete: { type: Boolean, default: true },
  deleteLabel: { type: String, default: 'Hapus item' },
})
const emit = defineEmits(['close', 'rotate', 'remove', 'page-change'])
const { renderPage } = usePdfRender()
const image = ref('')
const loading = ref(false)
const error = ref('')
const pageCount = ref(0)
const currentPage = ref(props.page)
let imageUrl = ''

function clearImage() {
  if (imageUrl.startsWith('blob:')) URL.revokeObjectURL(imageUrl)
  imageUrl = ''
  image.value = ''
}

async function loadPage() {
  clearImage()
  if (!props.file) return
  loading.value = true
  error.value = ''
  try {
    const result = await renderPage(props.file, currentPage.value, 1400)
    imageUrl = result.image
    image.value = imageUrl
    pageCount.value = result.pageCount
  } catch (caught) {
    error.value = caught?.message || 'Preview halaman gagal dibuat.'
  } finally {
    loading.value = false
  }
}

function close() {
  clearImage()
  emit('close')
}
function changePage(delta) {
  currentPage.value = Math.min(pageCount.value, Math.max(1, currentPage.value + delta))
  emit('page-change', currentPage.value)
  loadPage()
}
function rotate() {
  emit('rotate')
}
function remove() {
  emit('remove')
  close()
}
function handleKeydown(event) {
  if (event.key === 'Escape') close()
  if (event.key === 'ArrowLeft' && currentPage.value > 1) changePage(-1)
  if (event.key === 'ArrowRight' && currentPage.value < pageCount.value) changePage(1)
}

watch(
  () => [props.open, props.file, props.page],
  () => {
    if (props.open) {
      currentPage.value = props.page
      loadPage()
    }
  },
  { immediate: true },
)
onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  clearImage()
})
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 px-4 py-8"
    role="dialog"
    aria-modal="true"
    @click="close"
  >
    <button
      class="absolute right-5 top-5 text-white transition hover:scale-110 hover:text-slate-200"
      title="Tutup"
      aria-label="Tutup preview"
      @click="close"
    >
      <X :size="28" :stroke-width="1.8" />
    </button>
    <div class="flex max-h-full w-full max-w-6xl flex-col gap-4" @click.stop>
      <div class="relative grid min-h-0 flex-1 place-items-center overflow-auto">
        <Loader v-if="loading" label="Memuat preview..." />
        <p v-else-if="error" class="text-sm text-red-200">{{ error }}</p>
        <img
          v-else-if="image"
          :src="image"
          :alt="`${title}, halaman ${currentPage}`"
          class="max-h-[calc(100vh-9rem)] max-w-full object-contain transition-transform duration-200"
          :style="{ transform: `rotate(${rotation}deg)` }"
        />
      </div>
      <div class="mx-auto flex items-center gap-2 text-white">
        <button
          class="rounded-lg p-2 transition hover:bg-white/15 disabled:opacity-30"
          :disabled="currentPage <= 1 || loading"
          title="Halaman sebelumnya"
          @click="changePage(-1)"
        >
          <ChevronLeft :size="20" />
        </button>
        <span class="min-w-20 text-center text-sm font-medium"
          >{{ currentPage }} / {{ pageCount || '—' }}</span
        >
        <button
          class="rounded-lg p-2 transition hover:bg-white/15 disabled:opacity-30"
          :disabled="!pageCount || currentPage >= pageCount || loading"
          title="Halaman berikutnya"
          @click="changePage(1)"
        >
          <ChevronRight :size="20" />
        </button>
        <button
          v-if="canRotate"
          class="rounded-lg p-2 transition hover:bg-white/15"
          title="Putar 90 derajat"
          @click="rotate"
        >
          <RotateCw :size="20" />
        </button>
        <button
          v-if="canDelete"
          class="rounded-lg p-2 text-red-200 transition hover:bg-red-400/20 hover:text-red-100"
          :title="deleteLabel"
          @click="remove"
        >
          <Trash2 :size="20" />
        </button>
      </div>
    </div>
  </div>
</template>
