<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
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
  deleteLabel: { type: String, default: 'Delete item' },
})
const emit = defineEmits(['close', 'rotate', 'remove', 'page-change'])
const { openPdf, renderLoadedPage } = usePdfRender()
const image = ref('')
const loading = ref(false)
const error = ref('')
const pageCount = ref(0)
const currentPage = ref(props.page)
const closeButton = ref(null)
let imageUrl = ''
let activePdf = null
let activeFile = null
let loadRequest = 0
let previousFocus = null
let previousOverflow = ''
let scrollLocked = false

function lockBodyScroll() {
  if (scrollLocked) return
  previousFocus = document.activeElement
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  scrollLocked = true
  nextTick(() => closeButton.value?.focus())
}

function unlockBodyScroll() {
  if (!scrollLocked) return
  document.body.style.overflow = previousOverflow
  scrollLocked = false
  if (previousFocus instanceof HTMLElement) {
    nextTick(() => previousFocus.focus())
  }
  previousFocus = null
}

function clearImage() {
  if (imageUrl.startsWith('blob:')) URL.revokeObjectURL(imageUrl)
  imageUrl = ''
  image.value = ''
}

async function destroyActivePdf() {
  const doc = activePdf
  activePdf = null
  activeFile = null
  if (doc) {
    try {
      await doc.loadingTask.destroy()
    } catch {
      // Ignore cleanup errors on already-closed documents.
    }
  }
}

async function loadPage() {
  const request = ++loadRequest
  clearImage()
  if (!props.file) return
  loading.value = true
  error.value = ''
  try {
    if (!activePdf || activeFile !== props.file) {
      await destroyActivePdf()
      const opened = await openPdf(props.file)
      if (request !== loadRequest) {
        await opened.loadingTask.destroy()
        return
      }
      activePdf = opened
      activeFile = props.file
    }

    const result = await renderLoadedPage(activePdf, currentPage.value, 1400)
    if (request !== loadRequest) {
      URL.revokeObjectURL(result.image)
      return
    }
    imageUrl = result.image
    image.value = imageUrl
    pageCount.value = result.pageCount
  } catch (caught) {
    if (request === loadRequest) {
      error.value = caught?.message || 'Failed to render the page preview.'
    }
  } finally {
    if (request === loadRequest) loading.value = false
  }
}

function close() {
  loadRequest += 1
  clearImage()
  destroyActivePdf()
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
  if (!props.open) return
  if (event.key === 'Escape') close()
  if (event.key === 'ArrowLeft' && currentPage.value > 1) changePage(-1)
  if (event.key === 'ArrowRight' && currentPage.value < pageCount.value) changePage(1)
}

watch(
  () => [props.open, props.file, props.page],
  ([isOpen]) => {
    if (isOpen) {
      lockBodyScroll()
      currentPage.value = props.page
      loadPage()
    } else {
      unlockBodyScroll()
      loadRequest += 1
      clearImage()
      destroyActivePdf()
    }
  },
  { immediate: true },
)
onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => {
  unlockBodyScroll()
  loadRequest += 1
  window.removeEventListener('keydown', handleKeydown)
  clearImage()
  destroyActivePdf()
})
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 px-4 py-8"
    role="dialog"
    aria-modal="true"
    :aria-label="title"
    @click="close"
  >
    <button
      ref="closeButton"
      type="button"
      class="absolute right-5 top-5 text-paper transition hover:text-paper/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      title="Close"
      aria-label="Close preview"
      @click="close"
    >
      <X :size="28" :stroke-width="1.8" />
    </button>
    <div class="flex max-h-full w-full max-w-6xl flex-col gap-4" @click.stop>
      <div class="relative grid min-h-0 flex-1 place-items-center overflow-auto">
        <Loader v-if="loading" label="Loading preview..." />
        <p v-else-if="error" class="text-sm text-red-200">{{ error }}</p>
        <img
          v-else-if="image"
          :src="image"
          :alt="`${title}, page ${currentPage}`"
          class="max-h-[calc(100vh-9rem)] max-w-full object-contain transition-transform duration-200"
          :style="{ transform: `rotate(${rotation}deg)` }"
        />
      </div>
      <div class="mx-auto flex items-center gap-2 text-paper">
        <button
          type="button"
          class="rounded-md p-2 transition hover:bg-paper/15 disabled:opacity-30"
          :disabled="currentPage <= 1 || loading"
          title="Previous page"
          aria-label="Previous page"
          @click="changePage(-1)"
        >
          <ChevronLeft :size="20" />
        </button>
        <span class="min-w-20 text-center text-sm font-medium"
          >{{ currentPage }} / {{ pageCount || '—' }}</span
        >
        <button
          type="button"
          class="rounded-md p-2 transition hover:bg-paper/15 disabled:opacity-30"
          :disabled="!pageCount || currentPage >= pageCount || loading"
          title="Next page"
          aria-label="Next page"
          @click="changePage(1)"
        >
          <ChevronRight :size="20" />
        </button>
        <button
          v-if="canRotate"
          type="button"
          class="rounded-md p-2 transition hover:bg-paper/15"
          title="Rotate 90°"
          aria-label="Rotate 90 degrees"
          @click="rotate"
        >
          <RotateCw :size="20" />
        </button>
        <button
          v-if="canDelete"
          type="button"
          class="rounded-md p-2 text-red-200 transition hover:bg-red-400/20 hover:text-red-100"
          :title="deleteLabel"
          :aria-label="deleteLabel"
          @click="remove"
        >
          <Trash2 :size="20" />
        </button>
      </div>
    </div>
  </div>
</template>
